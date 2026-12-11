import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/src/db";
import { PORTFOLIO_CACHE_TAG } from "@/src/db/queries";
import { educations, techStacks } from "@/src/db/schema";
import { canAccessOwnedResource, getVerifiedSessionContext } from "@/src/lib/security/auth";
import { getOrCreateRequestId, getTrustedClientIp, logSecurityEvent } from "@/src/lib/security/logger";
import { parseStrictJson, safeErrorResponse, verifyMutationOrigin } from "@/src/lib/security/request-guard";
import { stackGradientOptions } from "@/src/lib/stack-options";
import { educationInputSchema, techStackInputSchema, uuidParamSchema } from "@/src/lib/validations";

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
    action: z.literal("delete"),
    section: z.enum(["education", "tech-stack"]),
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
  const section = input.action === "delete"
    ? input.section
    : input.action === "save-education" ? "education" : "tech-stack";
  const table = section === "education" ? educations : techStacks;
  const entity = section === "education" ? "education" : "tech_stack";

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
          ? await db.update(educations).set({ ...input.data, updatedAt: new Date() })
            .where(eq(educations.id, input.id)).returning({ id: educations.id })
          : await db.insert(educations).values({ ...input.data, createdById: actor.userId })
            .returning({ id: educations.id });
        break;
      case "save-tech-stack":
        [changed] = input.id
          ? await db.update(techStacks).set({ ...input.data, updatedAt: new Date() })
            .where(eq(techStacks.id, input.id)).returning({ id: techStacks.id })
          : await db.insert(techStacks).values({
            ...input.data,
            gradient: input.data.gradient ?? stackGradientOptions[0].value,
            createdById: actor.userId,
          }).returning({ id: techStacks.id });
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

    return NextResponse.json({ ok: true }, {
      status: input.id ? 200 : 201,
      headers: { "X-Request-Id": requestId },
    });
  } catch {
    return safeErrorResponse("Gagal menyimpan perubahan konten.", 500, requestId);
  }
}
