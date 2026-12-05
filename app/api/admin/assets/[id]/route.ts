import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/src/db";
import { uploadedAssets } from "@/src/db/schema";
import { createPrivateAssetPresignedUrl, deleteAssetFromR2 } from "@/src/lib/r2";
import { canAccessOwnedResource, getVerifiedSessionContext } from "@/src/lib/security/auth";
import { getOrCreateRequestId, getTrustedClientIp, logSecurityEvent } from "@/src/lib/security/logger";
import { safeErrorResponse, verifyMutationOrigin } from "@/src/lib/security/request-guard";
import { uuidParamSchema } from "@/src/lib/validations";

/**
 * GET /api/admin/assets/[id] -> Issues short-lived (5 min) R2 Presigned URL after verifying ownership (Anti-IDOR).
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getOrCreateRequestId(req);
  const ipAddress = getTrustedClientIp(req);

  const actor = await getVerifiedSessionContext();
  if (!actor) {
    return safeErrorResponse("Unauthorized.", 401, requestId);
  }

  const { id } = await context.params;
  const idCheck = uuidParamSchema.safeParse(id);
  if (!idCheck.success) {
    return safeErrorResponse("ID aset tidak valid.", 400, requestId);
  }

  try {
    const db = getDb();
    const [asset] = await db
      .select()
      .from(uploadedAssets)
      .where(eq(uploadedAssets.id, idCheck.data))
      .limit(1);

    if (!asset) {
      return safeErrorResponse("Aset tidak ditemukan.", 404, requestId);
    }

    if (!canAccessOwnedResource(actor, asset.ownerId)) {
      await logSecurityEvent({
        event: "IDOR_BLOCKED",
        ipAddress,
        requestId,
        userId: actor.userId,
        metadata: { entity: "uploaded_asset", targetId: asset.id },
      });
      return safeErrorResponse("Forbidden.", 403, requestId);
    }

    const signedUrl = await createPrivateAssetPresignedUrl(asset.objectKey, 300);

    return NextResponse.json(
      { ok: true, signedUrl, expiresInSeconds: 300 },
      { headers: { "X-Request-Id": requestId, "Cache-Control": "no-store" } },
    );
  } catch {
    return safeErrorResponse("Gagal membuat tautan unduhan sementara.", 500, requestId);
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
    return safeErrorResponse("ID aset tidak valid.", 400, requestId);
  }

  try {
    const db = getDb();
    const [asset] = await db
      .select()
      .from(uploadedAssets)
      .where(eq(uploadedAssets.id, idCheck.data))
      .limit(1);

    if (!asset) {
      return safeErrorResponse("Aset tidak ditemukan.", 404, requestId);
    }

    if (!canAccessOwnedResource(actor, asset.ownerId)) {
      await logSecurityEvent({
        event: "IDOR_BLOCKED",
        ipAddress,
        requestId,
        userId: actor.userId,
        metadata: { entity: "uploaded_asset", targetId: asset.id },
      });
      return safeErrorResponse("Forbidden.", 403, requestId);
    }

    await deleteAssetFromR2(asset.objectKey);
    await db.delete(uploadedAssets).where(eq(uploadedAssets.id, asset.id));

    await logSecurityEvent({
      event: "ADMIN_MUTATION",
      ipAddress,
      requestId,
      userId: actor.userId,
      metadata: { entity: "uploaded_asset", action: "delete", id: asset.id },
    });

    return NextResponse.json({ ok: true }, { headers: { "X-Request-Id": requestId } });
  } catch {
    return safeErrorResponse("Gagal menghapus aset dari R2.", 500, requestId);
  }
}
