import { NextResponse, type NextRequest } from "next/server";
import { count, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/src/db";
import { contactInquiries } from "@/src/db/schema";
import { getVerifiedSessionContext } from "@/src/lib/security/auth";
import { getOrCreateRequestId } from "@/src/lib/security/logger";
import {
  parseStrictJson,
  safeErrorResponse,
  verifyMutationOrigin,
} from "@/src/lib/security/request-guard";

const markReadSchema = z
  .object({
    id: z.uuid(),
    isRead: z.boolean(),
  })
  .strict();

export async function GET(req: NextRequest) {
  const requestId = getOrCreateRequestId(req);
  const actor = await getVerifiedSessionContext();
  if (!actor) {
    return safeErrorResponse("Unauthorized.", 401, requestId);
  }

  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") ?? "1") || 1);
  const pageSize = Math.min(50, Math.max(1, Number(req.nextUrl.searchParams.get("limit") ?? "20") || 20));
  const offset = (page - 1) * pageSize;

  try {
    const db = getDb();
    const [items, [{ total }]] = await Promise.all([
      db
        .select()
        .from(contactInquiries)
        .orderBy(desc(contactInquiries.createdAt))
        .limit(pageSize)
        .offset(offset),
      db.select({ total: count() }).from(contactInquiries),
    ]);

    return NextResponse.json(
      { ok: true, items, pagination: { page, pageSize, total } },
      { headers: { "X-Request-Id": requestId, "Cache-Control": "no-store" } },
    );
  } catch {
    return safeErrorResponse("Gagal memuat pesan masuk.", 500, requestId);
  }
}

export async function PATCH(req: NextRequest) {
  const requestId = getOrCreateRequestId(req);

  if (!verifyMutationOrigin(req)) {
    return safeErrorResponse("Origin tidak valid.", 403, requestId);
  }

  const actor = await getVerifiedSessionContext();
  if (!actor) {
    return safeErrorResponse("Unauthorized.", 401, requestId);
  }

  const parsed = await parseStrictJson(req, markReadSchema, { maxBytes: 4_096, requestId });
  if (!parsed.ok) {
    return parsed.response;
  }

  try {
    const db = getDb();
    await db
      .update(contactInquiries)
      .set({ isRead: parsed.data.isRead })
      .where(eq(contactInquiries.id, parsed.data.id));

    return NextResponse.json({ ok: true }, { headers: { "X-Request-Id": requestId } });
  } catch {
    return safeErrorResponse("Gagal memperbarui status pesan.", 500, requestId);
  }
}
