import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/src/db";
import { recoveryCodes, users } from "@/src/db/schema";
import { getVerifiedSessionContext } from "@/src/lib/security/auth";
import { getOrCreateRequestId, getTrustedClientIp, logSecurityEvent } from "@/src/lib/security/logger";
import {
  parseStrictJson,
  safeErrorResponse,
  verifyMutationOrigin,
} from "@/src/lib/security/request-guard";
import {
  buildTotpProvisioningQr,
  decryptTotpSecret,
  encryptTotpSecret,
  generateBase32Secret,
  generateRecoveryCodes,
  verifyTotpCode,
} from "@/src/lib/security/totp";
import { mfaActivateSchema } from "@/src/lib/validations";

/**
 * POST /api/admin/mfa/setup -> Generate encrypted pending TOTP secret + QR Data URL
 */
export async function POST(req: NextRequest) {
  const requestId = getOrCreateRequestId(req);
  const ipAddress = getTrustedClientIp(req);

  if (!verifyMutationOrigin(req)) {
    return safeErrorResponse("Origin tidak valid.", 403, requestId);
  }

  const ctx = await getVerifiedSessionContext();
  if (!ctx) {
    return safeErrorResponse("Unauthorized.", 401, requestId);
  }

  try {
    const db = getDb();
    const base32Secret = generateBase32Secret(20);
    const encryptedPending = encryptTotpSecret(base32Secret);

    await db
      .update(users)
      .set({
        totpPendingSecretEncrypted: encryptedPending,
        updatedAt: new Date(),
      })
      .where(eq(users.id, ctx.userId));

    const { qrDataUrl } = await buildTotpProvisioningQr({
      accountEmail: ctx.email,
      base32Secret,
    });

    await logSecurityEvent({
      event: "MFA_SETUP_INITIATED",
      ipAddress,
      requestId,
      userId: ctx.userId,
    });

    return NextResponse.json(
      {
        ok: true,
        qrDataUrl,
        manualKey: base32Secret,
      },
      {
        status: 200,
        headers: {
          "X-Request-Id": requestId,
          "Cache-Control": "no-store",
        },
      },
    );
  } catch {
    return safeErrorResponse(
      "Gagal menyiapkan 2FA. Pastikan TOTP_ENCRYPTION_KEY atau SESSION_SECRET minimal 32 karakter.",
      500,
      requestId,
    );
  }
}

/**
 * PUT /api/admin/mfa/setup -> Verify 6-digit TOTP against pending secret, activate 2FA, and issue single-use recovery codes
 */
export async function PUT(req: NextRequest) {
  const requestId = getOrCreateRequestId(req);
  const ipAddress = getTrustedClientIp(req);

  if (!verifyMutationOrigin(req)) {
    return safeErrorResponse("Origin tidak valid.", 403, requestId);
  }

  const ctx = await getVerifiedSessionContext();
  if (!ctx) {
    return safeErrorResponse("Unauthorized.", 401, requestId);
  }

  const parsed = await parseStrictJson(req, mfaActivateSchema, { maxBytes: 4_096, requestId });
  if (!parsed.ok) {
    return parsed.response;
  }

  try {
    const db = getDb();
    const [user] = await db.select().from(users).where(eq(users.id, ctx.userId)).limit(1);
    if (!user || !user.totpPendingSecretEncrypted) {
      return safeErrorResponse("Belum ada sesi setup 2FA yang aktif.", 400, requestId);
    }

    const pendingPlain = decryptTotpSecret(user.totpPendingSecretEncrypted);
    const valid = await verifyTotpCode({
      userId: user.id,
      base32Secret: pendingPlain,
      code: parsed.data.code,
    });

    if (!valid) {
      return safeErrorResponse("Kode 6 digit TOTP tidak cocok. Periksa waktu perangkat Anda.", 422, requestId);
    }

    const { plainCodes, codeHashes } = generateRecoveryCodes(8);

    await db.transaction(async (tx) => {
      await tx
        .update(users)
        .set({
          totpEnabled: true,
          totpSecretEncrypted: user.totpPendingSecretEncrypted,
          totpPendingSecretEncrypted: null,
          updatedAt: new Date(),
        })
        .where(eq(users.id, user.id));

      await tx.delete(recoveryCodes).where(eq(recoveryCodes.userId, user.id));

      await tx.insert(recoveryCodes).values(
        codeHashes.map((codeHash) => ({
          userId: user.id,
          codeHash,
        })),
      );
    });

    await logSecurityEvent({
      event: "MFA_ENABLED",
      ipAddress,
      requestId,
      userId: user.id,
    });

    return NextResponse.json(
      {
        ok: true,
        recoveryCodes: plainCodes,
      },
      {
        status: 200,
        headers: {
          "X-Request-Id": requestId,
          "Cache-Control": "no-store",
        },
      },
    );
  } catch {
    return safeErrorResponse("Gagal mengaktifkan 2FA.", 500, requestId);
  }
}
