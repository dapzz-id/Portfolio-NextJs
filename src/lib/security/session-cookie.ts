import crypto from "node:crypto";

export const SESSION_COOKIE_NAME =
  process.env.NODE_ENV === "production" ? "__Host-portfolioku_session" : "portfolioku_session";

export interface SignedCookiePayload {
  sessionId: string;
  rawToken: string;
  role: "SUPER_ADMIN" | "EDITOR";
  mfaPending: boolean;
  expUnix: number;
}

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim();
  if (!secret || secret.length < 32) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SESSION_SECRET minimal 32 karakter wajib dikonfigurasi di produksi.");
    }
    return "dev-only-ephemeral-session-secret-minimum-32-chars";
  }
  return secret;
}

export function signSessionCookieValue(payload: SignedCookiePayload): string {
  const mfaFlag = payload.mfaPending ? "1" : "0";
  const body = `${payload.sessionId}.${payload.rawToken}.${payload.role}.${mfaFlag}.${payload.expUnix}`;
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(body)
    .digest("base64url");
  return `${body}.${sig}`;
}

export function verifySignedSessionCookieValue(cookieValue?: string): SignedCookiePayload | null {
  if (!cookieValue || cookieValue.length > 512) {
    return null;
  }

  const parts = cookieValue.split(".");
  if (parts.length !== 6) {
    return null;
  }

  const [sessionId, rawToken, role, mfaFlag, expStr, providedSig] = parts;
  if (role !== "SUPER_ADMIN" && role !== "EDITOR") {
    return null;
  }

  const expUnix = Number(expStr);
  if (!Number.isFinite(expUnix) || expUnix * 1000 <= Date.now()) {
    return null;
  }

  const body = `${sessionId}.${rawToken}.${role}.${mfaFlag}.${expStr}`;
  let expectedSig: string;
  try {
    expectedSig = crypto
      .createHmac("sha256", getSessionSecret())
      .update(body)
      .digest("base64url");
  } catch {
    return null;
  }

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  return {
    sessionId,
    rawToken,
    role,
    mfaPending: mfaFlag === "1",
    expUnix,
  };
}
