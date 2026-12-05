import "server-only";
import crypto from "node:crypto";
import { acquireSingleUseLock } from "@/src/lib/redis";

export type TurnstileAction = "admin_login" | "public_inquiry";

interface TurnstileVerifyApiResponse {
  success: boolean;
  hostname?: string;
  action?: string;
  "error-codes"?: string[];
}

export interface TurnstileVerificationResult {
  ok: boolean;
  reason?: string;
}

/**
 * OWASP A04: Cloudflare Turnstile server-side verification with:
 * - Fail-Closed semantics
 * - Atomic Single-Use Replay Lock (Redis NX TTL)
 * - Hostname Pinning
 * - Action Pinning (`admin_login` !== `public_inquiry`)
 */
export async function verifyTurnstileToken(params: {
  token: string;
  expectedAction: TurnstileAction;
  remoteIp: string;
}): Promise<TurnstileVerificationResult> {
  const secretKey = process.env.TURNSTILE_SECRET_KEY?.trim();
  const isProd = process.env.NODE_ENV === "production";

  if (!secretKey) {
    if (!isProd && params.token === "dev-bypass-local") {
      return { ok: true };
    }
    // Fail-Closed when secret is missing
    return { ok: false, reason: "missing_turnstile_secret" };
  }

  const trimmedToken = params.token.trim();
  if (!trimmedToken || trimmedToken.length < 16 || trimmedToken.length > 2048) {
    return { ok: false, reason: "invalid_token_length" };
  }

  // Atomic Single-Use Replay Lock before hitting siteverify to prevent race replay
  const tokenDigest = crypto.createHash("sha256").update(trimmedToken).digest("hex");
  const lockAcquired = await acquireSingleUseLock(`turnstile:${tokenDigest}`, 600);
  if (!lockAcquired) {
    return { ok: false, reason: "token_replayed_or_lock_unavailable" };
  }

  try {
    const formData = new URLSearchParams();
    formData.set("secret", secretKey);
    formData.set("response", trimmedToken);
    formData.set("remoteip", params.remoteIp);
    formData.set("idempotency_key", crypto.randomUUID());

    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData.toString(),
      redirect: "error",
      signal: AbortSignal.timeout(5_000),
    });

    if (!response.ok) {
      return { ok: false, reason: "siteverify_http_error" };
    }

    const payload = (await response.json()) as TurnstileVerifyApiResponse;
    if (payload.success !== true) {
      return { ok: false, reason: "siteverify_rejected" };
    }

    // Action Pinning
    if (payload.action !== params.expectedAction) {
      return { ok: false, reason: "action_mismatch" };
    }

    // Hostname Pinning
    const expectedHostname = process.env.APP_HOSTNAME?.trim().toLowerCase();
    if (expectedHostname) {
      if ((payload.hostname ?? "").toLowerCase() !== expectedHostname) {
        return { ok: false, reason: "hostname_mismatch" };
      }
    } else if (isProd) {
      return { ok: false, reason: "missing_app_hostname_pin" };
    }

    return { ok: true };
  } catch {
    // Fail-Closed on network/timeout errors
    return { ok: false, reason: "siteverify_exception" };
  }
}
