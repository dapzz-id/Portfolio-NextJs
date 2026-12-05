import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { asc, count, desc } from "drizzle-orm";
import { getDb } from "@/src/db";
import { PORTFOLIO_CACHE_TAG } from "@/src/db/queries";
import { servicePackages } from "@/src/db/schema";
import { getVerifiedSessionContext } from "@/src/lib/security/auth";
import { getOrCreateRequestId, getTrustedClientIp, logSecurityEvent } from "@/src/lib/security/logger";
import {
  parseStrictJson,
  safeErrorResponse,
  verifyMutationOrigin,
} from "@/src/lib/security/request-guard";
import { servicePackageInputSchema } from "@/src/lib/validations";

export async function GET(req: NextRequest) {
  const requestId = getOrCreateRequestId(req);
  const actor = await getVerifiedSessionContext();
  if (!actor) {
    return safeErrorResponse("Unauthorized.", 401, requestId);
  }

  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") ?? "1") || 1);
  const pageSize = Math.min(50, Math.max(1, Number(req.nextUrl.searchParams.get("limit") ?? "20") || 20));
  const offset = (page - 1) * pageSize;

  try {
    const db = getDb();
    const [items, [{ total }]] = await Promise.all([
      db
        .select()
        .from(servicePackages)
        .orderBy(asc(servicePackages.sortOrder), desc(servicePackages.createdAt))
        .limit(pageSize)
        .offset(offset),
      db.select({ total: count() }).from(servicePackages),
    ]);

    return NextResponse.json(
      { ok: true, items, pagination: { page, pageSize, total } },
      { headers: { "X-Request-Id": requestId, "Cache-Control": "no-store" } },
    );
  } catch {
    return safeErrorResponse("Gagal memuat paket layanan.", 500, requestId);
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

  const parsed = await parseStrictJson(req, servicePackageInputSchema, { maxBytes: 16_384, requestId });
  if (!parsed.ok) {
    return parsed.response;
  }

  const d = parsed.data;

  try {
    const db = getDb();
    const [created] = await db
      .insert(servicePackages)
      .values({
        createdById: actor.userId,
        slug: d.slug,
        name: d.name,
        tagline: d.tagline,
        category: d.category,
        priceLabel: d.priceLabel,
        estimatedDuration: d.estimatedDuration,
        description: d.description,
        features: d.features,
        techHighlights: d.techHighlights,
        whatsappTemplate: d.whatsappTemplate,
        badgeText: d.badgeText || null,
        isHighlighted: d.isHighlighted,
        isPublished: d.isPublished,
        sortOrder: d.sortOrder,
      })
      .returning();

    revalidateTag(PORTFOLIO_CACHE_TAG, "max");
    revalidatePath("/");
    revalidatePath("/layanan");
    revalidatePath("/sitemap.xml");

    await logSecurityEvent({
      event: "ADMIN_MUTATION",
      ipAddress,
      requestId,
      userId: actor.userId,
      metadata: { entity: "service_package", action: "create", id: created.id },
    });

    return NextResponse.json(
      { ok: true, item: created },
      { status: 201, headers: { "X-Request-Id": requestId } },
    );
  } catch {
    return safeErrorResponse("Gagal membuat paket (pastikan slug unik).", 409, requestId);
  }
}
