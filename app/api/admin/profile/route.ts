import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { getDb } from "@/src/db";
import { PORTFOLIO_CACHE_TAG } from "@/src/db/queries";
import { siteProfiles } from "@/src/db/schema";
import { canAccessOwnedResource, getVerifiedSessionContext } from "@/src/lib/security/auth";
import { getOrCreateRequestId, getTrustedClientIp, logSecurityEvent } from "@/src/lib/security/logger";
import {
  parseStrictJson,
  safeErrorResponse,
  verifyMutationOrigin,
} from "@/src/lib/security/request-guard";
import { assertSafePublicHrefUrl } from "@/src/lib/security/ssrf";
import { siteProfileUpdateSchema } from "@/src/lib/validations";

export async function PUT(req: NextRequest) {
  const requestId = getOrCreateRequestId(req);
  const ipAddress = getTrustedClientIp(req);

  if (!verifyMutationOrigin(req)) {
    return safeErrorResponse("Origin tidak valid.", 403, requestId);
  }

  const actor = await getVerifiedSessionContext();
  if (!actor) {
    return safeErrorResponse("Unauthorized.", 401, requestId);
  }

  if (actor.role !== "SUPER_ADMIN") {
    await logSecurityEvent({
      event: "RBAC_DENIED",
      ipAddress,
      requestId,
      userId: actor.userId,
      metadata: { route: "/api/admin/profile" },
    });
    return safeErrorResponse("Forbidden: hanya SUPER_ADMIN yang dapat mengubah profil utama.", 403, requestId);
  }

  const parsed = await parseStrictJson(req, siteProfileUpdateSchema, { maxBytes: 24_576, requestId });
  if (!parsed.ok) {
    return parsed.response;
  }

  const data = parsed.data;

  // Validate public HTTPS href domains (blocks private IPs, localhost, & non-HTTPS schemes)
  for (const domain of data.managedDomains ?? []) {
    try {
      assertSafePublicHrefUrl(domain.url);
    } catch {
      await logSecurityEvent({
        event: "SSRF_BLOCKED",
        ipAddress,
        requestId,
        userId: actor.userId,
        metadata: { targetUrl: domain.url },
      });
      return safeErrorResponse(`URL domain tidak aman atau mengarah ke jaringan internal: ${domain.name}`, 422, requestId);
    }
  }

  try {
    const db = getDb();
    const [existing] = await db
      .select()
      .from(siteProfiles)
      .where(eq(siteProfiles.profileKey, "primary"))
      .limit(1);

    if (existing && !canAccessOwnedResource(actor, existing.ownerId)) {
      await logSecurityEvent({
        event: "IDOR_BLOCKED",
        ipAddress,
        requestId,
        userId: actor.userId,
      });
      return safeErrorResponse("Forbidden.", 403, requestId);
    }

    if (existing) {
      await db
        .update(siteProfiles)
        .set({
          fullName: data.fullName,
          headline: data.headline,
          subheadline: data.subheadline,
          bio: data.bio,
          location: data.location,
          availabilityText: data.availabilityText,
          isAvailable: data.isAvailable,
          yearsExperience: data.yearsExperience,
          avatarUrl: data.avatarUrl,
          cvUrl: data.cvUrl || null,
          whatsappNumber: data.whatsappNumber,
          whatsappGreeting: data.whatsappGreeting,
          emailPublic: data.emailPublic,
          socialLinks: data.socialLinks,
          managedDomains: data.managedDomains,
          updatedAt: new Date(),
        })
        .where(eq(siteProfiles.id, existing.id));
    } else {
      await db.insert(siteProfiles).values({
        ownerId: actor.userId,
        profileKey: "primary",
        fullName: data.fullName,
        headline: data.headline,
        subheadline: data.subheadline,
        bio: data.bio,
        location: data.location,
        availabilityText: data.availabilityText,
        isAvailable: data.isAvailable,
        yearsExperience: data.yearsExperience,
        avatarUrl: data.avatarUrl,
        cvUrl: data.cvUrl || null,
        whatsappNumber: data.whatsappNumber,
        whatsappGreeting: data.whatsappGreeting,
        emailPublic: data.emailPublic,
        socialLinks: data.socialLinks,
        managedDomains: data.managedDomains,
      });
    }

    revalidateTag(PORTFOLIO_CACHE_TAG, "max");
    revalidatePath("/");
    revalidatePath("/layanan");

    await logSecurityEvent({
      event: "ADMIN_MUTATION",
      ipAddress,
      requestId,
      userId: actor.userId,
      metadata: { entity: "site_profile", action: "update" },
    });

    return NextResponse.json({ ok: true }, { headers: { "X-Request-Id": requestId } });
  } catch {
    return safeErrorResponse("Gagal memperbarui profil.", 500, requestId);
  }
}
