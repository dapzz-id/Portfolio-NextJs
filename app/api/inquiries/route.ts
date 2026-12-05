import { NextResponse, type NextRequest } from "next/server";
import { getDb, isDatabaseConfigured } from "@/src/db";
import { contactInquiries } from "@/src/db/schema";
import { checkRateLimit } from "@/src/lib/redis";
import { getOrCreateRequestId, getTrustedClientIp, logSecurityEvent } from "@/src/lib/security/logger";
import {
  parseStrictJson,
  safeErrorResponse,
  verifyMutationOrigin,
} from "@/src/lib/security/request-guard";
import { verifyTurnstileToken } from "@/src/lib/security/turnstile";
import { publicInquirySchema } from "@/src/lib/validations";

export async function POST(req: NextRequest) {
  const requestId = getOrCreateRequestId(req);
  const ipAddress = getTrustedClientIp(req);

  if (!verifyMutationOrigin(req)) {
    await logSecurityEvent({
      event: "CSRF_ORIGIN_BLOCKED",
      ipAddress,
      requestId,
      metadata: { route: "/api/inquiries" },
    });
    return safeErrorResponse("Permintaan tidak diizinkan. Silakan muat ulang halaman.", 403, requestId);
  }

  if (!isDatabaseConfigured()) {
    return safeErrorResponse("Layanan penyimpanan pesan belum aktif.", 503, requestId);
  }

  const parsed = await parseStrictJson(req, publicInquirySchema, { maxBytes: 12_288, requestId });
  if (!parsed.ok) {
    return parsed.response;
  }

  const data = parsed.data;

  const [ipRl, emailRl] = await Promise.all([
    checkRateLimit({
      namespace: "inquiry_ip",
      identifier: ipAddress,
      limit: 4,
      windowSeconds: 900,
    }),
    checkRateLimit({
      namespace: "inquiry_email",
      identifier: data.senderEmail,
      limit: 3,
      windowSeconds: 900,
    }),
  ]);

  if (!ipRl.allowed || !emailRl.allowed) {
    const retryAfter = Math.max(ipRl.retryAfterSeconds, emailRl.retryAfterSeconds);
    await logSecurityEvent({
      event: "RATE_LIMIT_EXCEEDED",
      ipAddress,
      requestId,
      metadata: { route: "/api/inquiries" },
    });
    return safeErrorResponse(
      "Terlalu banyak pengiriman pesan dalam waktu singkat. Silakan coba lagi nanti.",
      429,
      requestId,
      { "Retry-After": String(retryAfter) },
    );
  }

  const turnstile = await verifyTurnstileToken({
    token: data.turnstileToken,
    expectedAction: "public_inquiry",
    remoteIp: ipAddress,
  });

  if (!turnstile.ok) {
    await logSecurityEvent({
      event: "TURNSTILE_REJECTED",
      ipAddress,
      requestId,
      metadata: { reason: turnstile.reason ?? "failed", action: "public_inquiry" },
    });
    return safeErrorResponse(
      "Verifikasi keamanan gagal atau kedaluwarsa. Silakan coba lagi.",
      403,
      requestId,
    );
  }

  try {
    const db = getDb();
    await db.insert(contactInquiries).values({
      senderName: data.senderName,
      senderEmail: data.senderEmail,
      companyOrOrg: data.companyOrOrg || null,
      inquiryType: data.inquiryType,
      packageId: data.packageId ?? null,
      message: data.message,
      ipAddress,
    });

    await logSecurityEvent({
      event: "INQUIRY_SUBMITTED",
      ipAddress,
      requestId,
      metadata: { inquiryType: data.inquiryType },
    });

    return NextResponse.json(
      { ok: true, message: "Pesan Anda berhasil terkirim dan tercatat di sistem." },
      {
        status: 201,
        headers: {
          "X-Request-Id": requestId,
          "Cache-Control": "no-store",
        },
      },
    );
  } catch {
    return safeErrorResponse("Gagal menyimpan pesan. Silakan coba lagi.", 500, requestId);
  }
}
