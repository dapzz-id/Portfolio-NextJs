import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { getDb } from "@/src/db";
import { PORTFOLIO_CACHE_TAG } from "@/src/db/queries";
import { servicePackages } from "@/src/db/schema";
import { canAccessOwnedResource, getVerifiedSessionContext } from "@/src/lib/security/auth";
import { getOrCreateRequestId, getTrustedClientIp, logSecurityEvent } from "@/src/lib/security/logger";
import {
  parseStrictJson,
  safeErrorResponse,
  verifyMutationOrigin,
} from "@/src/lib/security/request-guard";
import { servicePackageInputSchema, uuidParamSchema } from "@/src/lib/validations";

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
    return safeErrorResponse("ID paket tidak valid.", 400, requestId);
  }

  const parsed = await parseStrictJson(req, servicePackageInputSchema, { maxBytes: 16_384, requestId });
  if (!parsed.ok) {
    return parsed.response;
  }

  try {
    const db = getDb();
    const [existing] = await db
      .select()
      .from(servicePackages)
      .where(eq(servicePackages.id, idCheck.data))
      .limit(1);

    if (!existing) {
      return safeErrorResponse("Paket tidak ditemukan.", 404, requestId);
    }

    if (!canAccessOwnedResource(actor, existing.createdById)) {
      await logSecurityEvent({
        event: "IDOR_BLOCKED",
        ipAddress,
        requestId,
        userId: actor.userId,
        metadata: { entity: "service_package", targetId: existing.id },
      });
      return safeErrorResponse("Forbidden.", 403, requestId);
    }

    const d = parsed.data;
    const [updated] = await db
      .update(servicePackages)
      .set({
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
        updatedAt: new Date(),
      })
      .where(eq(servicePackages.id, existing.id))
      .returning();

    revalidateTag(PORTFOLIO_CACHE_TAG, "max");
    revalidatePath("/");
    revalidatePath("/layanan");
    revalidatePath(`/layanan/${existing.slug}`);
    revalidatePath("/sitemap.xml");

    await logSecurityEvent({
      event: "ADMIN_MUTATION",
      ipAddress,
      requestId,
      userId: actor.userId,
      metadata: { entity: "service_package", action: "update", id: existing.id },
    });

    return NextResponse.json(
      { ok: true, item: updated },
      { headers: { "X-Request-Id": requestId } },
    );
  } catch {
    return safeErrorResponse("Gagal memperbarui paket.", 500, requestId);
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
    return safeErrorResponse("ID paket tidak valid.", 400, requestId);
  }

  try {
    const db = getDb();
    const [existing] = await db
      .select()
      .from(servicePackages)
      .where(eq(servicePackages.id, idCheck.data))
      .limit(1);

    if (!existing) {
      return safeErrorResponse("Paket tidak ditemukan.", 404, requestId);
    }

    if (!canAccessOwnedResource(actor, existing.createdById)) {
      await logSecurityEvent({
        event: "IDOR_BLOCKED",
        ipAddress,
        requestId,
        userId: actor.userId,
        metadata: { entity: "service_package", targetId: existing.id },
      });
      return safeErrorResponse("Forbidden.", 403, requestId);
    }

    await db.delete(servicePackages).where(eq(servicePackages.id, existing.id));

    revalidateTag(PORTFOLIO_CACHE_TAG, "max");
    revalidatePath("/");
    revalidatePath("/layanan");
    revalidatePath(`/layanan/${existing.slug}`);
    revalidatePath("/sitemap.xml");

    await logSecurityEvent({
      event: "ADMIN_MUTATION",
      ipAddress,
      requestId,
      userId: actor.userId,
      metadata: { entity: "service_package", action: "delete", id: existing.id },
    });

    return NextResponse.json({ ok: true }, { headers: { "X-Request-Id": requestId } });
  } catch {
    return safeErrorResponse("Gagal menghapus paket.", 500, requestId);
  }
}
