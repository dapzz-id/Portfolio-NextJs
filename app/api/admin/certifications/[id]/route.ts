import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { getDb } from "@/src/db";
import { PORTFOLIO_CACHE_TAG } from "@/src/db/queries";
import { certifications } from "@/src/db/schema";
import { canAccessOwnedResource, getVerifiedSessionContext } from "@/src/lib/security/auth";
import { getOrCreateRequestId, getTrustedClientIp, logSecurityEvent } from "@/src/lib/security/logger";
import { safeErrorResponse, verifyMutationOrigin } from "@/src/lib/security/request-guard";
import { uuidParamSchema } from "@/src/lib/validations";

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
    return safeErrorResponse("ID sertifikasi tidak valid.", 400, requestId);
  }

  try {
    const db = getDb();
    const [existing] = await db
      .select()
      .from(certifications)
      .where(eq(certifications.id, idCheck.data))
      .limit(1);

    if (!existing) {
      return safeErrorResponse("Sertifikasi tidak ditemukan.", 404, requestId);
    }

    if (!canAccessOwnedResource(actor, existing.createdById)) {
      await logSecurityEvent({
        event: "IDOR_BLOCKED",
        ipAddress,
        requestId,
        userId: actor.userId,
        metadata: { entity: "certification", targetId: existing.id },
      });
      return safeErrorResponse("Forbidden.", 403, requestId);
    }

    await db.delete(certifications).where(eq(certifications.id, existing.id));

    revalidateTag(PORTFOLIO_CACHE_TAG, "max");
    revalidatePath("/");

    await logSecurityEvent({
      event: "ADMIN_MUTATION",
      ipAddress,
      requestId,
      userId: actor.userId,
      metadata: { entity: "certification", action: "delete", id: existing.id },
    });

    return NextResponse.json({ ok: true }, { headers: { "X-Request-Id": requestId } });
  } catch {
    return safeErrorResponse("Gagal menghapus sertifikasi.", 500, requestId);
  }
}
