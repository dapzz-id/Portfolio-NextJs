import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { getDb } from "@/src/db";
import { PORTFOLIO_CACHE_TAG } from "@/src/db/queries";
import { projects } from "@/src/db/schema";
import { canAccessOwnedResource, getVerifiedSessionContext } from "@/src/lib/security/auth";
import { getOrCreateRequestId, getTrustedClientIp, logSecurityEvent } from "@/src/lib/security/logger";
import {
  parseStrictJson,
  safeErrorResponse,
  verifyMutationOrigin,
} from "@/src/lib/security/request-guard";
import { projectInputSchema, uuidParamSchema } from "@/src/lib/validations";
import { projectValidationResponse } from "../validation";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getOrCreateRequestId(req);
  const ipAddress = getTrustedClientIp(req);

  if (!verifyMutationOrigin(req)) {
    return safeErrorResponse("Origin tidak valid.", 403, requestId);
  }

  const actor = await getVerifiedSessionContext();
  if (!actor) {
    return safeErrorResponse("Unauthorized.", 401, requestId);
  }

  const { id } = await context.params;
  const idCheck = uuidParamSchema.safeParse(id);
  if (!idCheck.success) {
    return safeErrorResponse("ID proyek tidak valid.", 400, requestId);
  }

  const parsed = await parseStrictJson(req, projectInputSchema, {
    maxBytes: 16_384, requestId, onValidationError: projectValidationResponse,
  });
  if (!parsed.ok) {
    return parsed.response;
  }

  try {
    const db = getDb();
    const [existing] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, idCheck.data))
      .limit(1);

    if (!existing) {
      return safeErrorResponse("Proyek tidak ditemukan.", 404, requestId);
    }

    if (!canAccessOwnedResource(actor, existing.createdById)) {
      await logSecurityEvent({
        event: "IDOR_BLOCKED",
        ipAddress,
        requestId,
        userId: actor.userId,
        metadata: { entity: "project", targetId: existing.id },
      });
      return safeErrorResponse("Forbidden.", 403, requestId);
    }

    const d = parsed.data;
    const [updated] = await db
      .update(projects)
      .set({
        title: d.title,
        category: d.category,
        status: d.status,
        summary: d.summary,
        impactMetric: d.impactMetric || null,
        techStack: d.techStack,
        gradient: d.gradient,
        thumbnailUrl: d.thumbnailUrl || null,
        githubUrl: d.githubUrl || null,
        liveDemoUrl: d.liveDemoUrl || null,
        isFeatured: d.isFeatured,
        isPublished: d.isPublished,
        sortOrder: d.sortOrder,
        updatedAt: new Date(),
      })
      .where(eq(projects.id, existing.id))
      .returning();

    revalidateTag(PORTFOLIO_CACHE_TAG, "max");
    revalidatePath("/");

    await logSecurityEvent({
      event: "ADMIN_MUTATION",
      ipAddress,
      requestId,
      userId: actor.userId,
      metadata: { entity: "project", action: "update", id: existing.id },
    });

    return NextResponse.json(
      { ok: true, item: updated },
      { headers: { "X-Request-Id": requestId } },
    );
  } catch {
    return safeErrorResponse("Gagal memperbarui proyek.", 500, requestId);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getOrCreateRequestId(req);
  const ipAddress = getTrustedClientIp(req);

  if (!verifyMutationOrigin(req)) {
    return safeErrorResponse("Origin tidak valid.", 403, requestId);
  }

  const actor = await getVerifiedSessionContext();
  if (!actor) {
    return safeErrorResponse("Unauthorized.", 401, requestId);
  }

  const { id } = await context.params;
  const idCheck = uuidParamSchema.safeParse(id);
  if (!idCheck.success) {
    return safeErrorResponse("ID proyek tidak valid.", 400, requestId);
  }

  try {
    const db = getDb();
    const [existing] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, idCheck.data))
      .limit(1);

    if (!existing) {
      return safeErrorResponse("Proyek tidak ditemukan.", 404, requestId);
    }

    if (!canAccessOwnedResource(actor, existing.createdById)) {
      await logSecurityEvent({
        event: "IDOR_BLOCKED",
        ipAddress,
        requestId,
        userId: actor.userId,
        metadata: { entity: "project", targetId: existing.id },
      });
      return safeErrorResponse("Forbidden.", 403, requestId);
    }

    await db.delete(projects).where(eq(projects.id, existing.id));

    revalidateTag(PORTFOLIO_CACHE_TAG, "max");
    revalidatePath("/");

    await logSecurityEvent({
      event: "ADMIN_MUTATION",
      ipAddress,
      requestId,
      userId: actor.userId,
      metadata: { entity: "project", action: "delete", id: existing.id },
    });

    return NextResponse.json({ ok: true }, { headers: { "X-Request-Id": requestId } });
  } catch {
    return safeErrorResponse("Gagal menghapus proyek.", 500, requestId);
  }
}
