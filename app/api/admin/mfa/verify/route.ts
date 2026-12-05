import { NextResponse, type NextRequest } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/src/db";
import { recoveryCodes, sessions, users } from "@/src/db/schema";
import { checkRateLimit } from "@/src/lib/redis";
import {
  buildCookieOptions,
  createStatefulSession,
  getVerifiedSessionContext,
} from "@/src/lib/security/auth";
import { getOrCreateRequestId, getTrustedClientIp, logSecurityEvent } from "@/src/lib/security/logger";
import {
  parseStrictJson,
  safeErrorResponse,
  verifyMutationOrigin,
} from "@/src/lib/security/request-guard";
import { SESSION_COOKIE_NAME } from "@/src/lib/security/session-cookie";
import {
  decryptTotpSecret,
  hashRecoveryCode,
  verifyTotpCode,
} from "@/src/lib/security/totp";
import { mfaVerifySchema } from "@/src/lib/validations";

export async function POST(req: NextRequest) {
  const requestId = getOrCreateRequestId(req);
  const ipAddress = getTrustedClientIp(req);

  if (!verifyMutationOrigin(req)) {
    return safeErrorResponse("Origin tidak valid.", 403, requestId);
  }

  const ctx = await getVerifiedSessionContext({ allowMfaPending: true });
  if (!ctx) {
    return safeErrorResponse("Sesi tidak valid atau telah berakhir.", 401, requestId);
  }

  const rl = await checkRateLimit({
    namespace: "mfa_verify",
    identifier: `${ctx.userId}:${ipAddress}`,
    limit: 5,
    windowSeconds: 300,
  });

  if (!rl.allowed) {
    await logSecurityEvent({
      event: "RATE_LIMIT_EXCEEDED",
      ipAddress,
      requestId,
      userId: ctx.userId,
      metadata: { route: "/api/admin/mfa/verify" },
    });
    return safeErrorResponse(
      "Terlalu banyak percobaan 2FA. Silakan tunggu beberapa menit.",
      429,
      requestId,
      { "Retry-After": String(rl.retryAfterSeconds) },
    );
  }

  const parsed = await parseStrictJson(req, mfaVerifySchema, { maxBytes: 4_096, requestId });
  if (!parsed.ok) {
    return parsed.response;
  }

  try {
    const db = getDb();
    const [user] = await db.select().from(users).where(eq(users.id, ctx.userId)).limit(1);

    if (!user || !user.totpEnabled || !user.totpSecretEncrypted) {
      return safeErrorResponse("Konfigurasi 2FA tidak ditemukan.", 400, requestId);
    }

    let verified = false;

    if (parsed.data.useRecoveryCode) {
      const candidateHash = hashRecoveryCode(parsed.data.code);
      const updated = await db
        .update(recoveryCodes)
        .set({ usedAt: new Date() })
        .where(
          and(
            eq(recoveryCodes.userId, user.id),
            eq(recoveryCodes.codeHash, candidateHash),
            isNull(recoveryCodes.usedAt),
          ),
        )
        .returning({ id: recoveryCodes.id });

      if (updated.length > 0) {
        verified = true;
        await logSecurityEvent({
          event: "RECOVERY_CODE_USED",
          ipAddress,
          requestId,
          userId: user.id,
        });
      }
    } else {
      const plainSecret = decryptTotpSecret(user.totpSecretEncrypted);
      verified = await verifyTotpCode({
        userId: user.id,
        base32Secret: plainSecret,
        code: parsed.data.code,
      });
    }

    if (!verified) {
      await logSecurityEvent({
        event: "MFA_CHALLENGE_FAILED",
        ipAddress,
        requestId,
        userId: user.id,
      });
      return safeErrorResponse("Kode autentikasi dua faktor tidak valid.", 401, requestId);
    }

    // Rotate session ID to prevent session fixation upon privilege elevation
    await db
      .update(sessions)
      .set({ revokedAt: new Date() })
      .where(eq(sessions.id, ctx.sessionId));

    const rotated = await createStatefulSession({
      userId: user.id,
      role: user.role,
      mfaVerified: true,
      ipAddress,
      userAgent: req.headers.get("user-agent") ?? "unknown",
    });

    await logSecurityEvent({
      event: "MFA_CHALLENGE_SUCCESS",
      ipAddress,
      requestId,
      userId: user.id,
    });

    const response = NextResponse.json(
      { ok: true, redirectTo: "/admin" },
      {
        status: 200,
        headers: {
          "X-Request-Id": requestId,
          "Cache-Control": "no-store",
        },
      },
    );

    response.cookies.set(
      SESSION_COOKIE_NAME,
      rotated.cookieValue,
      buildCookieOptions(rotated.maxAgeSeconds),
    );

    return response;
  } catch {
    return safeErrorResponse("Gagal memverifikasi 2FA.", 500, requestId);
  }
}
