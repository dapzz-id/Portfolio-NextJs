import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { asc, count, desc } from "drizzle-orm";
import { getDb } from "@/src/db";
import { PORTFOLIO_CACHE_TAG } from "@/src/db/queries";
import { projects } from "@/src/db/schema";
import { getVerifiedSessionContext } from "@/src/lib/security/auth";
import { getOrCreateRequestId, getTrustedClientIp, logSecurityEvent } from "@/src/lib/security/logger";
import {
  parseStrictJson,
  safeErrorResponse,
  verifyMutationOrigin,
} from "@/src/lib/security/request-guard";
import { assertSafePublicHrefUrl } from "@/src/lib/security/ssrf";
import { projectInputSchema } from "@/src/lib/validations";
import { projectFieldLabels, type ProjectFieldErrors } from "@/src/lib/project-validation";
import { projectErrorResponse, projectValidationResponse } from "./validation";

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
        .from(projects)
        .orderBy(asc(projects.sortOrder), desc(projects.createdAt))
        .limit(pageSize)
        .offset(offset),
      db.select({ total: count() }).from(projects),
    ]);

    return NextResponse.json(
      { ok: true, items, pagination: { page, pageSize, total } },
      { headers: { "X-Request-Id": requestId, "Cache-Control": "no-store" } },
    );
  } catch {
    return safeErrorResponse("Gagal memuat data proyek.", 500, requestId);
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

  const parsed = await parseStrictJson(req, projectInputSchema, {
    maxBytes: 16_384, requestId, onValidationError: projectValidationResponse,
  });
  if (!parsed.ok) {
    return parsed.response;
  }

  const d = parsed.data;

  const urlErrors: ProjectFieldErrors = {};
  for (const field of ["githubUrl", "liveDemoUrl"] as const) {
    const candidateUrl = d[field];
    if (candidateUrl && candidateUrl.startsWith("https://")) {
      try {
        assertSafePublicHrefUrl(candidateUrl);
      } catch {
        urlErrors[field] = "Masukkan URL HTTPS publik yang valid.";
      }
    }
  }
  const badUrlField = urlErrors.githubUrl ? "githubUrl" : "liveDemoUrl";
  if (urlErrors[badUrlField]) {
    return projectErrorResponse({
      error: `${projectFieldLabels[badUrlField]}: ${urlErrors[badUrlField]}`,
      fieldErrors: urlErrors,
    }, requestId);
  }

  try {
    const db = getDb();
    const [created] = await db
      .insert(projects)
      .values({
        createdById: actor.userId,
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
      })
      .returning();

    revalidateTag(PORTFOLIO_CACHE_TAG, "max");
    revalidatePath("/");

    await logSecurityEvent({
      event: "ADMIN_MUTATION",
      ipAddress,
      requestId,
      userId: actor.userId,
      metadata: { entity: "project", action: "create", id: created.id },
    });

    return NextResponse.json(
      { ok: true, item: created },
      { status: 201, headers: { "X-Request-Id": requestId } },
    );
  } catch {
    return safeErrorResponse("Gagal menambahkan proyek.", 500, requestId);
  }
}
