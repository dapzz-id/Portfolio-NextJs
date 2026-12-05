import { NextResponse, type NextRequest } from "next/server";
import { eq, sql } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/src/db";
import { users } from "@/src/db/schema";
import { checkRateLimit } from "@/src/lib/redis";
import {
  buildCookieOptions,
  createStatefulSession,
  LOCKOUT_DURATION_MS,
  MAX_FAILED_ATTEMPTS,
  verifyPasswordTimingSafe,
} from "@/src/lib/security/auth";
import { getOrCreateRequestId, getTrustedClientIp, logSecurityEvent } from "@/src/lib/security/logger";
import {
  parseStrictJson,
  safeErrorResponse,
  verifyMutationOrigin,
} from "@/src/lib/security/request-guard";
import { SESSION_COOKIE_NAME } from "@/src/lib/security/session-cookie";
import { verifyTurnstileToken } from "@/src/lib/security/turnstile";
import { adminLoginSchema } from "@/src/lib/validations";

export async function POST(req: NextRequest) {
  const requestId = getOrCreateRequestId(req);
  const ipAddress = getTrustedClientIp(req);

  if (!verifyMutationOrigin(req)) {
    await logSecurityEvent({
      event: "CSRF_ORIGIN_BLOCKED",
      ipAddress,
      requestId,
      metadata: { route: "/api/auth/login" },
    });
    return safeErrorResponse("Permintaan tidak diizinkan. Silakan muat ulang halaman.", 403, requestId);
  }

  if (!isDatabaseConfigured()) {
    return safeErrorResponse("Layanan autentikasi belum siap.", 503, requestId);
  }

  const parsed = await parseStrictJson(req, adminLoginSchema, { maxBytes: 8_192, requestId });
  if (!parsed.ok) {
    return parsed.response;
  }

  const { email, password, turnstileToken } = parsed.data;

  // Dual Rate Limiting via Redis: per IP and per IP+Email
  const [ipLimit, accountLimit] = await Promise.all([
    checkRateLimit({
      namespace: "auth_login_ip",
      identifier: ipAddress,
      limit: 8,
      windowSeconds: 600,
    }),
    checkRateLimit({
      namespace: "auth_login_email",
      identifier: `${ipAddress}:${email}`,
      limit: 5,
      windowSeconds: 600,
    }),
  ]);

  if (!ipLimit.allowed || !accountLimit.allowed) {
    const retryAfter = Math.max(ipLimit.retryAfterSeconds, accountLimit.retryAfterSeconds);
    await logSecurityEvent({
      event: "RATE_LIMIT_EXCEEDED",
      ipAddress,
      requestId,
      metadata: { route: "/api/auth/login", email },
    });
    return safeErrorResponse(
      "Terlalu banyak percobaan login. Silakan coba beberapa saat lagi.",
      429,
      requestId,
      { "Retry-After": String(retryAfter) },
    );
  }

  // Cloudflare Turnstile Verification (Fail-Closed + Hostname Pin + Action Pin + Single-Use Lock)
  const turnstile = await verifyTurnstileToken({
    token: turnstileToken,
    expectedAction: "admin_login",
    remoteIp: ipAddress,
  });

  if (!turnstile.ok) {
    await logSecurityEvent({
      event: "TURNSTILE_REJECTED",
      ipAddress,
      requestId,
      metadata: { reason: turnstile.reason ?? "failed", action: "admin_login" },
    });
    return safeErrorResponse(
      "Verifikasi keamanan gagal atau kedaluwarsa. Silakan muat ulang dan coba lagi.",
      403,
      requestId,
    );
  }

  try {
    const db = getDb();
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

    const now = new Date();
    if (user?.lockedUntil && user.lockedUntil > now) {
      await verifyPasswordTimingSafe(password, null);
      await logSecurityEvent({
        event: "LOGIN_LOCKED",
        ipAddress,
        requestId,
        userId: user.id,
        metadata: { email },
      });
      return safeErrorResponse(
        "Akun dikunci sementara karena percobaan gagal berulang. Coba lagi dalam 15 menit.",
        423,
        requestId,
      );
    }

    const passwordValid = await verifyPasswordTimingSafe(password, user?.passwordHash ?? null);

    if (!user || !passwordValid) {
      if (user) {
        const nextAttempts = user.failedLoginAttempts + 1;
        const shouldLock = nextAttempts >= MAX_FAILED_ATTEMPTS;
        await db
          .update(users)
          .set({
            failedLoginAttempts: shouldLock ? 0 : nextAttempts,
            lockedUntil: shouldLock ? new Date(Date.now() + LOCKOUT_DURATION_MS) : null,
            updatedAt: now,
          })
          .where(eq(users.id, user.id));
      }

      await logSecurityEvent({
        event: "LOGIN_FAILED",
        ipAddress,
        requestId,
        userId: user?.id ?? null,
        metadata: { email },
      });

      return safeErrorResponse("Email atau password tidak valid.", 401, requestId);
    }

    // Reset failed attempts & record login timestamp
    await db
      .update(users)
      .set({
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLoginAt: sql`now()`,
        updatedAt: sql`now()`,
      })
      .where(eq(users.id, user.id));

    const mfaVerified = !user.totpEnabled;
    const userAgent = req.headers.get("user-agent") ?? "unknown";

    const sessionResult = await createStatefulSession({
      userId: user.id,
      role: user.role,
      mfaVerified,
      ipAddress,
      userAgent,
    });

    await logSecurityEvent({
      event: "LOGIN_SUCCESS",
      ipAddress,
      requestId,
      userId: user.id,
      metadata: { mfaRequired: user.totpEnabled },
    });

    const response = NextResponse.json(
      {
        ok: true,
        mfaRequired: user.totpEnabled,
        redirectTo: user.totpEnabled ? "/admin/mfa" : "/admin",
      },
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
      sessionResult.cookieValue,
      buildCookieOptions(sessionResult.maxAgeSeconds),
    );

    return response;
  } catch {
    return safeErrorResponse("Terjadi kesalahan pada server autentikasi.", 500, requestId);
  }
}
