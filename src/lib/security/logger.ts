import "server-only";
import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import { getDb, isDatabaseConfigured } from "@/src/db";
import { securityAuditLogs } from "@/src/db/schema";

const SENSITIVE_KEY_PATTERN =
  /password|secret|token|cookie|authorization|totp|recovery|hash|private|credential|key/i;

export function getOrCreateRequestId(req?: NextRequest | Request): string {
  const incoming = req?.headers.get("x-request-id")?.trim();
  if (incoming && /^[a-zA-Z0-9_-]{8,64}$/.test(incoming)) {
    return incoming;
  }
  return crypto.randomUUID();
}

/**
 * OWASP A05: Only trust proxy IP headers injected by local Nginx reverse proxy (127.0.0.1).
 * In deployment, Nginx sets `proxy_set_header X-Real-IP $remote_addr;` overwriting client input.
 */
export function getTrustedClientIp(req: NextRequest | Request): string {
  const trustLocalProxy = process.env.TRUST_LOCAL_PROXY !== "false";
  if (!trustLocalProxy) {
    return "127.0.0.1";
  }

  const xRealIp = req.headers.get("x-real-ip")?.trim();
  if (xRealIp && isValidIpLiteral(xRealIp)) {
    return xRealIp;
  }

  const xForwardedFor = req.headers.get("x-forwarded-for");
  if (xForwardedFor) {
    // Take rightmost hop added by local Nginx to prevent client left-hand XFF spoofing
    const parts = xForwardedFor
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const rightmost = parts[parts.length - 1];
    if (rightmost && isValidIpLiteral(rightmost)) {
      return rightmost;
    }
  }

  return "127.0.0.1";
}

function isValidIpLiteral(ip: string): boolean {
  if (ip.length > 45) return false;
  const ipv4 = /^(?:\d{1,3}\.){3}\d{1,3}$/;
  const ipv6 = /^[0-9a-fA-F:]+$/;
  return ipv4.test(ip) || ipv6.test(ip);
}

function sanitizeMetadata(
  meta?: Record<string, unknown>,
): Record<string, string | number | boolean | null> {
  if (!meta) return {};
  const clean: Record<string, string | number | boolean | null> = {};
  for (const [k, v] of Object.entries(meta)) {
    if (SENSITIVE_KEY_PATTERN.test(k)) {
      clean[k] = "[REDACTED]";
      continue;
    }
    if (typeof v === "string") {
      clean[k] = v.replace(/[\r\n\0]/g, " ").slice(0, 200);
    } else if (typeof v === "number" || typeof v === "boolean" || v === null) {
      clean[k] = v;
    }
  }
  return clean;
}

export type SecurityEventType =
  | "LOGIN_SUCCESS"
  | "LOGIN_FAILED"
  | "LOGIN_LOCKED"
  | "LOGOUT"
  | "TURNSTILE_REJECTED"
  | "RATE_LIMIT_EXCEEDED"
  | "CSRF_ORIGIN_BLOCKED"
  | "JSON_DOS_BLOCKED"
  | "MFA_SETUP_INITIATED"
  | "MFA_ENABLED"
  | "MFA_CHALLENGE_SUCCESS"
  | "MFA_CHALLENGE_FAILED"
  | "RECOVERY_CODE_USED"
  | "RBAC_DENIED"
  | "IDOR_BLOCKED"
  | "SSRF_BLOCKED"
  | "UPLOAD_SUCCESS"
  | "MALICIOUS_UPLOAD_BLOCKED"
  | "INQUIRY_SUBMITTED"
  | "ADMIN_MUTATION";

export async function logSecurityEvent(params: {
  event: SecurityEventType;
  ipAddress: string;
  requestId: string;
  userId?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const safeMeta = sanitizeMetadata(params.metadata);
  const entry = {
    ts: new Date().toISOString(),
    level: "SECURITY",
    event: params.event,
    requestId: params.requestId,
    ip: params.ipAddress,
    userId: params.userId ?? null,
    meta: safeMeta,
  };

  console.info(JSON.stringify(entry));

  if (isDatabaseConfigured()) {
    try {
      const db = getDb();
      await db.insert(securityAuditLogs).values({
        userId: params.userId ?? null,
        event: params.event,
        ipAddress: params.ipAddress.slice(0, 64),
        requestId: params.requestId.slice(0, 64),
        metadata: safeMeta,
      });
    } catch {
      // Do not crash request flow if audit table is not migrated yet
    }
  }
}
