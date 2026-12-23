import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { asc, count, desc } from "drizzle-orm";
import { getDb } from "@/src/db";
import { PORTFOLIO_CACHE_TAG } from "@/src/db/queries";
import { galleryPhotos } from "@/src/db/schema";
import { getVerifiedSessionContext } from "@/src/lib/security/auth";
import { getOrCreateRequestId, getTrustedClientIp, logSecurityEvent } from "@/src/lib/security/logger";
import {
  parseStrictJson,
  safeErrorResponse,
  verifyMutationOrigin,
} from "@/src/lib/security/request-guard";
import { assertSafePublicHrefUrl } from "@/src/lib/security/ssrf";
import { resolveGalleryImages } from "@/src/lib/gallery-options";
import { galleryPhotoInputSchema } from "@/src/lib/validations";

export async function GET(req: NextRequest) {
  const requestId = getOrCreateRequestId(req);
  const actor = await getVerifiedSessionContext();
  if (!actor) {
    return safeErrorResponse("Unauthorized.", 401, requestId);
  }

  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") ?? "1") || 1);
  const pageSize = Math.min(60, Math.max(1, Number(req.nextUrl.searchParams.get("limit") ?? "30") || 30));
  const offset = (page - 1) * pageSize;

  try {
    const db = getDb();
    const [items, [{ total }]] = await Promise.all([
      db
        .select()
        .from(galleryPhotos)
        .orderBy(asc(galleryPhotos.sortOrder), desc(galleryPhotos.createdAt))
        .limit(pageSize)
        .offset(offset),
      db.select({ total: count() }).from(galleryPhotos),
    ]);

    return NextResponse.json(
      { ok: true, items, pagination: { page, pageSize, total } },
      { headers: { "X-Request-Id": requestId, "Cache-Control": "no-store" } },
    );
  } catch {
    return safeErrorResponse("Gagal memuat galeri foto.", 500, requestId);
  }
}

export async function POST(req: NextRequest) {
  const requestId = getOrCreateRequestId(req);
  const ipAddress = getTrustedClientIp(req);

  if (!verifyMutationOrigin(req)) {
    return safeErrorResponse("Origin tidak valid.", 403, requestId);
  }

  const actor = await getVerifiedSessionContext();
  if (!actor) {
    return safeErrorResponse("Unauthorized.", 401, requestId);
  }

  const parsed = await parseStrictJson(req, galleryPhotoInputSchema, {
    maxBytes: 24_576,
    requestId,
  });
  if (!parsed.ok) {
    return parsed.response;
  }

  const d = parsed.data;
  const normalizedImages = resolveGalleryImages({
    imageUrl: d.imageUrl ?? "",
    aspectRatio: d.aspectRatio,
    images: d.images,
  });
  const cover = normalizedImages[0];
  if (!cover) {
    return safeErrorResponse("Minimal 1 foto wajib diunggah.", 422, requestId);
  }

  for (const img of normalizedImages) {
    if (img.url.startsWith("https://")) {
      try {
        assertSafePublicHrefUrl(img.url);
      } catch {
        await logSecurityEvent({
          event: "SSRF_BLOCKED",
          ipAddress,
          requestId,
          userId: actor.userId,
          metadata: { entity: "gallery_photo", targetUrl: img.url },
        });
        return safeErrorResponse(
          "URL foto tidak valid atau mengarah ke jaringan internal.",
          422,
          requestId,
        );
      }
    }
  }

  try {
    const db = getDb();
    const [created] = await db
      .insert(galleryPhotos)
      .values({
        createdById: actor.userId,
        title: d.title,
        category: d.category,
        caption: d.caption || null,
        location: d.location || null,
        takenAt: d.takenAt || null,
        imageUrl: cover.url,
        aspectRatio: cover.aspectRatio,
        images: normalizedImages,
        isFeatured: d.isFeatured,
        isPublished: d.isPublished,
        sortOrder: d.sortOrder,
      })
      .returning();

    revalidateTag(PORTFOLIO_CACHE_TAG, "max");
    revalidatePath("/");

    await logSecurityEvent({
      event: "ADMIN_MUTATION",
      ipAddress,
      requestId,
      userId: actor.userId,
      metadata: { entity: "gallery_photo", action: "create", id: created.id },
    });

    return NextResponse.json(
      { ok: true, item: created },
      { status: 201, headers: { "X-Request-Id": requestId } },
    );
  } catch {
    return safeErrorResponse("Gagal menambahkan foto galeri.", 500, requestId);
  }
}
