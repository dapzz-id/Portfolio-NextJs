import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE_NAME,
  verifySignedSessionCookieValue,
} from "@/src/lib/security/session-cookie";

/**
 * Next.js 16 Centralized Route-Prefix Guard (OWASP A01).
 * Protects /admin/** and /api/admin/** before reaching Server Components / Route Handlers.
 * Every Server Component & Route Handler ALSO re-verifies session state against PostgreSQL.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-request-id", requestId);

  const isPublicAuthPage = pathname === "/admin/login";
  const isMfaPage = pathname === "/admin/mfa";
  const isProtectedAdminPage = pathname.startsWith("/admin") && !isPublicAuthPage;
  const isProtectedAdminApi = pathname.startsWith("/api/admin");

  if (isProtectedAdminPage || isProtectedAdminApi || isPublicAuthPage) {
    const rawCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = verifySignedSessionCookieValue(rawCookie);

    if (isPublicAuthPage && session && !session.mfaPending) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }

    if (isProtectedAdminApi) {
      const isMfaVerifyEndpoint = pathname === "/api/admin/mfa/verify";
      if (!session || (session.mfaPending && !isMfaVerifyEndpoint)) {
        return NextResponse.json(
          { ok: false, error: "Unauthorized access.", requestId },
          {
            status: 401,
            headers: {
              "X-Request-Id": requestId,
              "Cache-Control": "no-store",
            },
          },
        );
      }
    }

    if (isProtectedAdminPage) {
      if (!session) {
        const loginUrl = new URL("/admin/login", request.url);
        return NextResponse.redirect(loginUrl);
      }

      if (session.mfaPending && !isMfaPage) {
        return NextResponse.redirect(new URL("/admin/mfa", request.url));
      }

      if (!session.mfaPending && isMfaPage) {
        return NextResponse.redirect(new URL("/admin", request.url));
      }
    }
  }

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
  response.headers.set("X-Request-Id", requestId);
  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/api/:path*"],
};
