import "server-only";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/src/db";
import { sessions, users } from "@/src/db/schema";
import {
  SESSION_COOKIE_NAME,
  signSessionCookieValue,
  verifySignedSessionCookieValue,
} from "./session-cookie";

export const BCRYPT_COST_FACTOR = 12;
const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours full session
const MFA_PENDING_TTL_SECONDS = 60 * 5; // 5 minutes for 2FA step-up completion
export const MAX_FAILED_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

// Constant-time dummy bcrypt cost-12 hash to mitigate user enumeration timing side-channels
const DUMMY_BCRYPT_HASH = "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4oL2z8eF2K";

export function hashOpaqueSessionToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export async function verifyPasswordTimingSafe(
  plainPassword: string,
  storedHash?: string | null,
): Promise<boolean> {
  const targetHash = storedHash || DUMMY_BCRYPT_HASH;
  const matched = await bcrypt.compare(plainPassword, targetHash);
  return Boolean(storedHash && matched);
}

export async function createStatefulSession(params: {
  userId: string;
  role: "SUPER_ADMIN" | "EDITOR";
  mfaVerified: boolean;
  ipAddress: string;
  userAgent: string;
}): Promise<{ cookieValue: string; maxAgeSeconds: number; sessionId: string }> {
  const db = getDb();
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashOpaqueSessionToken(rawToken);
  const ttlSeconds = params.mfaVerified ? SESSION_TTL_SECONDS : MFA_PENDING_TTL_SECONDS;
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000);

  const [created] = await db
    .insert(sessions)
    .values({
      userId: params.userId,
      tokenHash,
      mfaVerified: params.mfaVerified,
      ipAddress: params.ipAddress.slice(0, 64),
      userAgent: params.userAgent.slice(0, 512),
      expiresAt,
    })
    .returning({ id: sessions.id });

  const cookieValue = signSessionCookieValue({
    sessionId: created.id,
    rawToken,
    role: params.role,
    mfaPending: !params.mfaVerified,
    expUnix: Math.floor(expiresAt.getTime() / 1000),
  });

  return {
    cookieValue,
    maxAgeSeconds: ttlSeconds,
    sessionId: created.id,
  };
}

export function buildCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

export interface AuthenticatedAdminContext {
  sessionId: string;
  userId: string;
  email: string;
  name: string;
  role: "SUPER_ADMIN" | "EDITOR";
  totpEnabled: boolean;
  mfaVerified: boolean;
}

/**
 * OWASP A01: Server-side session & RBAC verification (never rely on middleware or UI alone).
 */
export async function getVerifiedSessionContext(options?: {
  allowMfaPending?: boolean;
}): Promise<AuthenticatedAdminContext | null> {
  if (!isDatabaseConfigured()) {
    return null;
  }

  const cookieStore = await cookies();
  const rawCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const signed = verifySignedSessionCookieValue(rawCookie);
  if (!signed) {
    return null;
  }

  if (!options?.allowMfaPending && signed.mfaPending) {
    return null;
  }

  try {
    const db = getDb();
    const tokenHash = hashOpaqueSessionToken(signed.rawToken);
    const now = new Date();

    const rows = await db
      .select({
        sessionId: sessions.id,
        mfaVerified: sessions.mfaVerified,
        userId: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
        totpEnabled: users.totpEnabled,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(
        and(
          eq(sessions.id, signed.sessionId),
          eq(sessions.tokenHash, tokenHash),
          isNull(sessions.revokedAt),
          gt(sessions.expiresAt, now),
        ),
      )
      .limit(1);

    const record = rows[0];
    if (!record) {
      return null;
    }

    if (record.totpEnabled && !record.mfaVerified && !options?.allowMfaPending) {
      return null;
    }

    return {
      sessionId: record.sessionId,
      userId: record.userId,
      email: record.email,
      name: record.name,
      role: record.role,
      totpEnabled: record.totpEnabled,
      mfaVerified: record.mfaVerified,
    };
  } catch {
    return null;
  }
}

export function canAccessOwnedResource(
  actor: AuthenticatedAdminContext,
  resourceOwnerId: string,
): boolean {
  if (actor.role === "SUPER_ADMIN") {
    return true;
  }
  return actor.userId === resourceOwnerId;
}
