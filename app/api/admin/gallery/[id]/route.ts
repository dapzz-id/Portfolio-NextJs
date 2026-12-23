import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { getDb } from "@/src/db";
import { PORTFOLIO_CACHE_TAG } from "@/src/db/queries";
import { galleryPhotos } from "@/src/db/schema";
import { canAccessOwnedResource, getVerifiedSessionContext } from "@/src/lib/security/auth";
import { getOrCreateRequestId, getTrustedClientIp, logSecurityEvent } from "@/src/lib/security/logger";
import {
  parseStrictJson,
  safeErrorResponse,
  verifyMutationOrigin,
} from "@/src/lib/security/request-guard";
import { assertSafePublicHrefUrl } from "@/src/lib/security/ssrf";
import { resolveGalleryImages } from "@/src/lib/gallery-options";
import { galleryPhotoInputSchema, uuidParamSchema } from "@/src/lib/validations";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getOrCreateRequestId(req);
  const ipAddress = getTrustedClientIp(req);

  if (!verifyMutationOrigin(req)) {
    return safeErrorResponse("Origin tidak valid.", 403, requestId);
  }

  const actor = await getVerifiedSessionContext();
  if (!actor) {
    return safeErrorResponse("Unauthorized.", 401, requestId);
  }

  const { id } = await context.params;
  const idCheck = uuidParamSchema.safeParse(id);
  if (!idCheck.success) {
    return safeErrorResponse("ID foto tidak valid.", 400, requestId);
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
    const [existing] = await db
      .select()
      .from(galleryPhotos)
      .where(eq(galleryPhotos.id, idCheck.data))
      .limit(1);

    if (!existing) {
      return safeErrorResponse("Foto tidak ditemukan.", 404, requestId);
    }

    if (!canAccessOwnedResource(actor, existing.createdById)) {
      await logSecurityEvent({
        event: "IDOR_BLOCKED",
        ipAddress,
        requestId,
        userId: actor.userId,
        metadata: { entity: "gallery_photo", targetId: existing.id },
      });
      return safeErrorResponse("Forbidden.", 403, requestId);
    }

    const [updated] = await db
      .update(galleryPhotos)
      .set({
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
        updatedAt: new Date(),
      })
      .where(eq(galleryPhotos.id, existing.id))
      .returning();

    revalidateTag(PORTFOLIO_CACHE_TAG, "max");
    revalidatePath("/");

    await logSecurityEvent({
      event: "ADMIN_MUTATION",
      ipAddress,
      requestId,
      userId: actor.userId,
      metadata: { entity: "gallery_photo", action: "update", id: existing.id },
    });

    return NextResponse.json(
      { ok: true, item: updated },
      { headers: { "X-Request-Id": requestId } },
    );
  } catch {
    return safeErrorResponse("Gagal memperbarui foto galeri.", 500, requestId);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getOrCreateRequestId(req);
  const ipAddress = getTrustedClientIp(req);

  if (!verifyMutationOrigin(req)) {
    return safeErrorResponse("Origin tidak valid.", 403, requestId);
  }

  const actor = await getVerifiedSessionContext();
  if (!actor) {
    return safeErrorResponse("Unauthorized.", 401, requestId);
  }

  const { id } = await context.params;
  const idCheck = uuidParamSchema.safeParse(id);
  if (!idCheck.success) {
    return safeErrorResponse("ID foto tidak valid.", 400, requestId);
  }

  try {
    const db = getDb();
    const [existing] = await db
      .select()
      .from(galleryPhotos)
      .where(eq(galleryPhotos.id, idCheck.data))
      .limit(1);

    if (!existing) {
      return safeErrorResponse("Foto tidak ditemukan.", 404, requestId);
    }

    if (!canAccessOwnedResource(actor, existing.createdById)) {
      await logSecurityEvent({
        event: "IDOR_BLOCKED",
        ipAddress,
        requestId,
        userId: actor.userId,
        metadata: { entity: "gallery_photo", targetId: existing.id },
      });
      return safeErrorResponse("Forbidden.", 403, requestId);
    }

    await db.delete(galleryPhotos).where(eq(galleryPhotos.id, existing.id));

    revalidateTag(PORTFOLIO_CACHE_TAG, "max");
    revalidatePath("/");

    await logSecurityEvent({
      event: "ADMIN_MUTATION",
      ipAddress,
      requestId,
      userId: actor.userId,
      metadata: { entity: "gallery_photo", action: "delete", id: existing.id },
    });

    return NextResponse.json({ ok: true }, { headers: { "X-Request-Id": requestId } });
  } catch {
    return safeErrorResponse("Gagal menghapus foto galeri.", 500, requestId);
  }
}
