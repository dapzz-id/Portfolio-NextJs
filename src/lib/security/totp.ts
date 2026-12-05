import "server-only";
import crypto from "node:crypto";
import QRCode from "qrcode";
import { acquireSingleUseLock } from "@/src/lib/redis";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const TOTP_STEP_SECONDS = 30;
const TOTP_DIGITS = 6;

function getDerivedEncryptionKey(): Buffer {
  const raw = process.env.TOTP_ENCRYPTION_KEY?.trim() || process.env.SESSION_SECRET?.trim();
  if (!raw || raw.length < 32) {
    throw new Error("TOTP_ENCRYPTION_KEY (minimal 32 karakter) belum dikonfigurasi.");
  }
  return crypto.scryptSync(raw, "portfolioku-totp-aes256gcm-v1", 32);
}

export function encryptTotpSecret(plainBase32: string): string {
  const key = getDerivedEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plainBase32, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptTotpSecret(payload: string): string {
  const parts = payload.split(":");
  if (parts.length !== 3) {
    throw new Error("Invalid encrypted TOTP format.");
  }
  const [ivHex, tagHex, dataHex] = parts;
  const key = getDerivedEncryptionKey();
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, "hex")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

export function generateBase32Secret(byteLength = 20): string {
  const bytes = crypto.randomBytes(byteLength);
  let bits = 0;
  let value = 0;
  let output = "";

  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function decodeBase32(base32Input: string): Buffer {
  const cleaned = base32Input.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const out: number[] = [];

  for (const ch of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

function computeHotp(secretKey: Buffer, counter: bigint): string {
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(counter, 0);
  const hmac = crypto.createHmac("sha1", secretKey).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binaryCode =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  const otp = binaryCode % 10 ** TOTP_DIGITS;
  return String(otp).padStart(TOTP_DIGITS, "0");
}

/**
 * RFC 6238 TOTP verification with ±1 window tolerance and single-use step replay lock.
 */
export async function verifyTotpCode(params: {
  userId: string;
  base32Secret: string;
  code: string;
}): Promise<boolean> {
  const normalizedCode = params.code.trim();
  if (!/^\d{6}$/.test(normalizedCode)) {
    return false;
  }

  const secretBuf = decodeBase32(params.base32Secret);
  if (secretBuf.length === 0) {
    return false;
  }

  const currentStep = BigInt(Math.floor(Date.now() / 1000 / TOTP_STEP_SECONDS));
  const candidateBuf = Buffer.from(normalizedCode, "utf8");

  for (const offset of [BigInt(0), BigInt(-1), BigInt(1)]) {
    const step = currentStep + offset;
    const expected = computeHotp(secretBuf, step);
    const expectedBuf = Buffer.from(expected, "utf8");

    if (
      candidateBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(candidateBuf, expectedBuf)
    ) {
      // Prevent TOTP replay within the valid window
      const locked = await acquireSingleUseLock(`totp:${params.userId}:${step.toString()}`, 95);
      return locked;
    }
  }

  return false;
}

export async function buildTotpProvisioningQr(params: {
  accountEmail: string;
  issuer?: string;
  base32Secret: string;
}): Promise<{ otpauthUri: string; qrDataUrl: string }> {
  const issuer = params.issuer ?? "Portfolioku Admin";
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(params.accountEmail)}`;
  const otpauthUri = `otpauth://totp/${label}?secret=${params.base32Secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
  const qrDataUrl = await QRCode.toDataURL(otpauthUri, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 240,
  });
  return { otpauthUri, qrDataUrl };
}

export function generateRecoveryCodes(count = 8): {
  plainCodes: string[];
  codeHashes: string[];
} {
  const plainCodes: string[] = [];
  const codeHashes: string[] = [];
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  for (let i = 0; i < count; i++) {
    const bytes = crypto.randomBytes(12);
    let raw = "";
    for (const b of bytes) {
      raw += alphabet[b % alphabet.length];
    }
    const formatted = `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
    plainCodes.push(formatted);
    codeHashes.push(hashRecoveryCode(formatted));
  }

  return { plainCodes, codeHashes };
}

export function hashRecoveryCode(codeInput: string): string {
  const normalized = codeInput.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const pepper = process.env.SESSION_SECRET?.trim() ?? "portfolioku-recovery-pepper";
  return crypto.createHmac("sha256", pepper).update(normalized).digest("hex");
}
