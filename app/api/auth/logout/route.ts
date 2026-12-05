import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/src/db";
import { sessions } from "@/src/db/schema";
import { getVerifiedSessionContext } from "@/src/lib/security/auth";
import { getOrCreateRequestId, getTrustedClientIp, logSecurityEvent } from "@/src/lib/security/logger";
import { safeErrorResponse, verifyMutationOrigin } from "@/src/lib/security/request-guard";
import { SESSION_COOKIE_NAME } from "@/src/lib/security/session-cookie";

export async function POST(req: NextRequest) {
  const requestId = getOrCreateRequestId(req);
  const ipAddress = getTrustedClientIp(req);

  if (!verifyMutationOrigin(req)) {
    return safeErrorResponse("Origin tidak valid.", 403, requestId);
  }

  const ctx = await getVerifiedSessionContext({ allowMfaPending: true });
  if (ctx && isDatabaseConfigured()) {
    try {
      const db = getDb();
      await db
        .update(sessions)
        .set({ revokedAt: new Date() })
        .where(eq(sessions.id, ctx.sessionId));

      await logSecurityEvent({
        event: "LOGOUT",
        ipAddress,
        requestId,
        userId: ctx.userId,
      });
    } catch {
      // Proceed to clear cookie even if DB update encounters transient failure
    }
  }

  const response = NextResponse.json(
    { ok: true, redirectTo: "/admin/login" },
    {
      status: 200,
      headers: {
        "X-Request-Id": requestId,
        "Cache-Control": "no-store",
      },
    },
  );

  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  return response;
}
