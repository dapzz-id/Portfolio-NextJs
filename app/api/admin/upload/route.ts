import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/src/db";
import { uploadedAssets } from "@/src/db/schema";
import { AssetSecurityError, uploadOptimizedAssetToR2 } from "@/src/lib/r2";
import { checkRateLimit } from "@/src/lib/redis";
import { getVerifiedSessionContext } from "@/src/lib/security/auth";
import { getOrCreateRequestId, getTrustedClientIp, logSecurityEvent } from "@/src/lib/security/logger";
import { safeErrorResponse, verifyMutationOrigin } from "@/src/lib/security/request-guard";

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

  const rl = await checkRateLimit({
    namespace: "r2_upload",
    identifier: actor.userId,
    limit: 30,
    windowSeconds: 300,
  });

  if (!rl.allowed) {
    return safeErrorResponse("Batas upload tercapai. Tunggu beberapa saat.", 429, requestId, {
      "Retry-After": String(rl.retryAfterSeconds),
    });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return safeErrorResponse("Form data multipart tidak valid.", 400, requestId);
  }

  const fileEntry = formData.get("file");
  if (!(fileEntry instanceof File)) {
    return safeErrorResponse("File wajib disertakan.", 422, requestId);
  }

  const folderRaw = String(formData.get("folder") ?? "images");
  const folder = folderRaw === "documents" ? "documents" : "images";
  const isPrivate = String(formData.get("isPrivate") ?? "false") === "true";

  try {
    const arrayBuffer = await fileEntry.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploaded = await uploadOptimizedAssetToR2({
      buffer,
      originalName: fileEntry.name.slice(0, 200),
      declaredMime: fileEntry.type,
      folder,
      isPrivate,
    });

    const db = getDb();
    const [asset] = await db
      .insert(uploadedAssets)
      .values({
        ownerId: actor.userId,
        objectKey: uploaded.objectKey,
        originalName: fileEntry.name.slice(0, 200),
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
        isPrivate,
        publicUrl: uploaded.publicUrl,
      })
      .returning();

    await logSecurityEvent({
      event: "UPLOAD_SUCCESS",
      ipAddress,
      requestId,
      userId: actor.userId,
      metadata: {
        assetId: asset.id,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
        isPrivate,
      },
    });

    return NextResponse.json(
      { ok: true, asset },
      { status: 201, headers: { "X-Request-Id": requestId, "Cache-Control": "no-store" } },
    );
  } catch (err) {
    if (err instanceof AssetSecurityError) {
      await logSecurityEvent({
        event: "MALICIOUS_UPLOAD_BLOCKED",
        ipAddress,
        requestId,
        userId: actor.userId,
        metadata: {
          reason: err.reasonCode,
          fileName: fileEntry.name.slice(0, 120),
          declaredMime: fileEntry.type.slice(0, 80),
          sizeBytes: fileEntry.size,
        },
      });
      return safeErrorResponse(err.message, 422, requestId);
    }

    const msg =
      err instanceof Error && err.message.length < 140
        ? err.message
        : "Gagal mengunggah file ke Cloudflare R2.";
    return safeErrorResponse(msg, 400, requestId);
  }
}
