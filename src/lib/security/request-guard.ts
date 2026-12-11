import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import type { z } from "zod";
import { getOrCreateRequestId, getTrustedClientIp, logSecurityEvent } from "./logger";

const MAX_JSON_DEPTH = 16;
const MAX_ARRAY_ITEMS_RAW = 100;
const FORBIDDEN_KEYS = new Set(["", "__proto__", "constructor", "prototype"]);

function validateJsonStructure(value: unknown, depth = 0): string | null {
  if (depth > MAX_JSON_DEPTH) {
    return "JSON payload exceeds maximum nesting depth (16).";
  }

  if (value === null || typeof value !== "object") {
    return null;
  }

  if (Array.isArray(value)) {
    if (value.length > MAX_ARRAY_ITEMS_RAW) {
      return "JSON array exceeds maximum allowed elements.";
    }
    for (const item of value) {
      const err = validateJsonStructure(item, depth + 1);
      if (err) return err;
    }
    return null;
  }

  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length > 64) {
    return "JSON object contains too many keys.";
  }

  for (const [key, nested] of entries) {
    if (FORBIDDEN_KEYS.has(key) || key.includes("\0")) {
      return "JSON object contains forbidden or empty key.";
    }
    const err = validateJsonStructure(nested, depth + 1);
    if (err) return err;
  }

  return null;
}

/**
 * OWASP A05: Verify Origin / Host header on state-mutating requests to prevent CSRF.
 */
export function verifyMutationOrigin(req: NextRequest | Request): boolean {
  const originHeader = req.headers.get("origin");
  if (!originHeader) {
    return false;
  }

  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(originHeader);
  } catch {
    return false;
  }

  const configuredOrigin = process.env.APP_ORIGIN?.trim();
  if (configuredOrigin) {
    try {
      const expected = new URL(configuredOrigin);
      if (parsedOrigin.origin === expected.origin) {
        return true;
      }
    } catch {
      // Continue to host check fallback in non-production
    }
    if (process.env.NODE_ENV === "production") {
      return false;
    }
  }

  const hostHeader = req.headers.get("host")?.trim();
  if (!hostHeader) {
    return false;
  }

  return parsedOrigin.host === hostHeader;
}

export async function parseStrictJson<TSchema extends z.ZodType>(
  req: NextRequest | Request,
  schema: TSchema,
  options?: {
    maxBytes?: number;
    requestId?: string;
    onValidationError?: (error: z.ZodError, input: unknown, requestId: string) => NextResponse;
  },
): Promise<
  | { ok: true; data: z.infer<TSchema>; requestId: string }
  | { ok: false; response: NextResponse }
> {
  const maxBytes = options?.maxBytes ?? 32_768;
  const requestId = options?.requestId ?? getOrCreateRequestId(req);
  const ipAddress = getTrustedClientIp(req);

  const contentType = req.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return {
      ok: false,
      response: safeErrorResponse("Content-Type wajib application/json.", 415, requestId),
    };
  }

  const contentLengthHeader = req.headers.get("content-length");
  if (contentLengthHeader && Number(contentLengthHeader) > maxBytes) {
    await logSecurityEvent({
      event: "JSON_DOS_BLOCKED",
      ipAddress,
      requestId,
      metadata: { reason: "content_length_exceeded" },
    });
    return {
      ok: false,
      response: safeErrorResponse("Ukuran payload melebihi batas aman.", 413, requestId),
    };
  }

  let rawBody: string;
  try {
    rawBody = await req.text();
  } catch {
    return {
      ok: false,
      response: safeErrorResponse("Gagal membaca payload request.", 400, requestId),
    };
  }

  if (Buffer.byteLength(rawBody, "utf8") > maxBytes) {
    await logSecurityEvent({
      event: "JSON_DOS_BLOCKED",
      ipAddress,
      requestId,
      metadata: { reason: "byte_length_exceeded" },
    });
    return {
      ok: false,
      response: safeErrorResponse("Ukuran payload melebihi batas aman.", 413, requestId),
    };
  }

  if (rawBody.includes("\0")) {
    await logSecurityEvent({
      event: "JSON_DOS_BLOCKED",
      ipAddress,
      requestId,
      metadata: { reason: "null_byte_detected" },
    });
    return {
      ok: false,
      response: safeErrorResponse("Payload mengandung karakter ilegal.", 400, requestId),
    };
  }

  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(rawBody);
  } catch {
    return {
      ok: false,
      response: safeErrorResponse("Format JSON tidak valid.", 400, requestId),
    };
  }

  const structureErr = validateJsonStructure(parsedRaw);
  if (structureErr) {
    await logSecurityEvent({
      event: "JSON_DOS_BLOCKED",
      ipAddress,
      requestId,
      metadata: { reason: structureErr },
    });
    return {
      ok: false,
      response: safeErrorResponse(structureErr, 400, requestId),
    };
  }

  const validated = schema.safeParse(parsedRaw);
  if (!validated.success) {
    if (options?.onValidationError) {
      return { ok: false, response: options.onValidationError(validated.error, parsedRaw, requestId) };
    }
    const firstIssue = validated.error.issues[0];
    const fieldPath = firstIssue?.path?.join(".") || "input";
    return {
      ok: false,
      response: safeErrorResponse(
        `Validasi gagal pada '${fieldPath}': ${firstIssue?.message ?? "Format tidak sesuai"}`,
        422,
        requestId,
      ),
    };
  }

  return {
    ok: true,
    data: validated.data,
    requestId,
  };
}

export function safeErrorResponse(
  publicMessage: string,
  status: number,
  requestId: string,
  extraHeaders?: Record<string, string>,
): NextResponse {
  return NextResponse.json(
    {
      ok: false,
      error: publicMessage,
      requestId,
    },
    {
      status,
      headers: {
        "X-Request-Id": requestId,
        "Cache-Control": "no-store",
        ...extraHeaders,
      },
    },
  );
}
