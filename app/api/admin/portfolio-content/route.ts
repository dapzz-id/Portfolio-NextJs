import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/src/db";
import { PORTFOLIO_CACHE_TAG } from "@/src/db/queries";
import { educations, techStacks, workExperiences } from "@/src/db/schema";
import { canAccessOwnedResource, getVerifiedSessionContext } from "@/src/lib/security/auth";
import { getOrCreateRequestId, getTrustedClientIp, logSecurityEvent } from "@/src/lib/security/logger";
import { parseStrictJson, safeErrorResponse, verifyMutationOrigin } from "@/src/lib/security/request-guard";
import { assertSafePublicHrefUrl } from "@/src/lib/security/ssrf";
import { stackGradientOptions } from "@/src/lib/stack-options";
import {
  educationInputSchema,
  techStackInputSchema,
  uuidParamSchema,
  workExperienceInputSchema,
} from "@/src/lib/validations";

const contentMutationSchema = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("save-education"),
    id: uuidParamSchema.optional(),
    data: educationInputSchema,
  }),
  z.strictObject({
    action: z.literal("save-tech-stack"),
    id: uuidParamSchema.optional(),
    data: techStackInputSchema,
  }),
  z.strictObject({
    action: z.literal("save-experience"),
    id: uuidParamSchema.optional(),
    data: workExperienceInputSchema,
  }),
  z.strictObject({
    action: z.literal("delete"),
    section: z.enum(["education", "tech-stack", "experience"]),
    id: uuidParamSchema,
  }),
]);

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

  const parsed = await parseStrictJson(req, contentMutationSchema, { maxBytes: 16_384, requestId });
  if (!parsed.ok) {
    return parsed.response;
  }

  const input = parsed.data;
  const section =
    input.action === "delete"
      ? input.section
      : input.action === "save-education"
        ? "education"
        : input.action === "save-experience"
          ? "experience"
          : "tech-stack";
  const table =
    section === "education"
      ? educations
      : section === "experience"
        ? workExperiences
        : techStacks;
  const entity =
    section === "education"
      ? "education"
      : section === "experience"
        ? "work_experience"
        : "tech_stack";

  const actorId = actor.userId;

  async function validateOptionalHttpsUrl(
    urlStr: string | null | undefined,
    fieldLabel: string,
    targetEntity: string,
  ) {
    if (!urlStr) return null;
    if (!urlStr.startsWith("https://")) {
      return safeErrorResponse(`${fieldLabel} wajib menggunakan skema https://.`, 422, requestId);
    }
    try {
      assertSafePublicHrefUrl(urlStr);
      return null;
    } catch {
      await logSecurityEvent({
        event: "SSRF_BLOCKED",
        ipAddress,
        requestId,
        userId: actorId,
        metadata: { entity: targetEntity, targetUrl: urlStr },
      });
      return safeErrorResponse(`${fieldLabel} tidak valid atau mengarah ke jaringan internal.`, 422, requestId);
    }
  }

  if (input.action === "save-education" && input.data.logoUrl) {
    const blocked = await validateOptionalHttpsUrl(input.data.logoUrl, "URL ikon institusi", "education");
    if (blocked) return blocked;
  }

  if (input.action === "save-experience") {
    const companyErr = await validateOptionalHttpsUrl(
      input.data.companyUrl,
      "Website perusahaan",
      "work_experience",
    );
    if (companyErr) return companyErr;

    const logoErr = await validateOptionalHttpsUrl(
      input.data.logoUrl,
      "URL ikon perusahaan",
      "work_experience",
    );
    if (logoErr) return logoErr;
  }

  try {
    const db = getDb();
    if (input.id) {
      const [existing] = await db
        .select({ createdById: table.createdById })
        .from(table)
        .where(eq(table.id, input.id))
        .limit(1);

      if (!existing) {
        return safeErrorResponse("Entri tidak ditemukan.", 404, requestId);
      }
      if (!canAccessOwnedResource(actor, existing.createdById)) {
        await logSecurityEvent({
          event: "IDOR_BLOCKED",
          ipAddress,
          requestId,
          userId: actor.userId,
          metadata: { entity, targetId: input.id },
        });
        return safeErrorResponse("Forbidden.", 403, requestId);
      }
    }

    let changed: { id: string } | undefined;
    switch (input.action) {
      case "delete":
        [changed] = await db.delete(table).where(eq(table.id, input.id)).returning({ id: table.id });
        break;
      case "save-education":
        [changed] = input.id
          ? await db
              .update(educations)
              .set({
                ...input.data,
                logoUrl: input.data.logoUrl || null,
                updatedAt: new Date(),
              })
              .where(eq(educations.id, input.id))
              .returning({ id: educations.id })
          : await db
              .insert(educations)
              .values({
                ...input.data,
                logoUrl: input.data.logoUrl || null,
                createdById: actor.userId,
              })
              .returning({ id: educations.id });
        break;
      case "save-tech-stack":
        [changed] = input.id
          ? await db
              .update(techStacks)
              .set({ ...input.data, updatedAt: new Date() })
              .where(eq(techStacks.id, input.id))
              .returning({ id: techStacks.id })
          : await db
              .insert(techStacks)
              .values({
                ...input.data,
                gradient: input.data.gradient ?? stackGradientOptions[0].value,
                createdById: actor.userId,
              })
              .returning({ id: techStacks.id });
        break;
      case "save-experience":
        [changed] = input.id
          ? await db
              .update(workExperiences)
              .set({
                ...input.data,
                companyUrl: input.data.companyUrl || null,
                logoUrl: input.data.logoUrl || null,
                updatedAt: new Date(),
              })
              .where(eq(workExperiences.id, input.id))
              .returning({ id: workExperiences.id })
          : await db
              .insert(workExperiences)
              .values({
                ...input.data,
                companyUrl: input.data.companyUrl || null,
                logoUrl: input.data.logoUrl || null,
                createdById: actor.userId,
              })
              .returning({ id: workExperiences.id });
        break;
    }

    if (!changed) {
      return safeErrorResponse("Entri tidak ditemukan.", 404, requestId);
    }

    revalidateTag(PORTFOLIO_CACHE_TAG, "max");
    revalidatePath("/");

    await logSecurityEvent({
      event: "ADMIN_MUTATION",
      ipAddress,
      requestId,
      userId: actor.userId,
      metadata: {
        entity,
        action: input.action === "delete" ? "delete" : input.id ? "update" : "create",
        id: changed.id,
      },
    });

    return NextResponse.json(
      { ok: true },
      {
        status: input.id ? 200 : 201,
        headers: { "X-Request-Id": requestId },
      },
    );
  } catch {
    return safeErrorResponse("Gagal menyimpan perubahan konten.", 500, requestId);
  }
}
