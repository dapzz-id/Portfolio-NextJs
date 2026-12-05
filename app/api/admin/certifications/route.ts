import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { asc, count, desc } from "drizzle-orm";
import { getDb } from "@/src/db";
import { PORTFOLIO_CACHE_TAG } from "@/src/db/queries";
import { certifications } from "@/src/db/schema";
import { getVerifiedSessionContext } from "@/src/lib/security/auth";
import { getOrCreateRequestId, getTrustedClientIp, logSecurityEvent } from "@/src/lib/security/logger";
import {
  parseStrictJson,
  safeErrorResponse,
  verifyMutationOrigin,
} from "@/src/lib/security/request-guard";
import { certificationInputSchema } from "@/src/lib/validations";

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
        .from(certifications)
        .orderBy(asc(certifications.sortOrder), desc(certifications.createdAt))
        .limit(pageSize)
        .offset(offset),
      db.select({ total: count() }).from(certifications),
    ]);

    return NextResponse.json(
      { ok: true, items, pagination: { page, pageSize, total } },
      { headers: { "X-Request-Id": requestId, "Cache-Control": "no-store" } },
    );
  } catch {
    return safeErrorResponse("Gagal memuat sertifikasi.", 500, requestId);
  }
}

export async function POST(req: NextRequest) {
  const requestId = getOrCreateRequestId(req);
  const ipAddress = getTrustedClientIp(req);

  if (!verifyMutationOrigin(req)) {
    return safeErrorResponse("Origin tidak valid.", 403, requestId);
  }

  const actor = await getVerifiedSessionContext();
  if (!actor) {
    return safeErrorResponse("Unauthorized.", 401, requestId);
  }

  const parsed = await parseStrictJson(req, certificationInputSchema, { maxBytes: 12_288, requestId });
  if (!parsed.ok) {
    return parsed.response;
  }

  const d = parsed.data;

  try {
    const db = getDb();
    const [created] = await db
      .insert(certifications)
      .values({
        createdById: actor.userId,
        title: d.title,
        issuer: d.issuer,
        issuedYear: d.issuedYear,
        description: d.description,
        imageUrl: d.imageUrl,
        credentialUrl: d.credentialUrl || null,
        accent: d.accent,
        sortOrder: d.sortOrder,
      })
      .returning();

    revalidateTag(PORTFOLIO_CACHE_TAG, "max");
    revalidatePath("/");

    await logSecurityEvent({
      event: "ADMIN_MUTATION",
      ipAddress,
      requestId,
      userId: actor.userId,
      metadata: { entity: "certification", action: "create", id: created.id },
    });

    return NextResponse.json(
      { ok: true, item: created },
      { status: 201, headers: { "X-Request-Id": requestId } },
    );
  } catch {
    return safeErrorResponse("Gagal menambahkan sertifikasi.", 500, requestId);
  }
}
