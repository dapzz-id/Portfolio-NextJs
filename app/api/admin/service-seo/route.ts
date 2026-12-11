import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/src/db";
import { servicePackages, serviceSeoSettings, uploadedAssets } from "@/src/db/schema";
import { SERVICE_SEO_CACHE_TAG } from "@/src/db/service-seo";
import { canAccessOwnedResource, getVerifiedSessionContext } from "@/src/lib/security/auth";
import { getOrCreateRequestId, getTrustedClientIp, logSecurityEvent } from "@/src/lib/security/logger";
import { parseStrictJson, safeErrorResponse, verifyMutationOrigin } from "@/src/lib/security/request-guard";
import { assertSafePublicHrefUrl } from "@/src/lib/security/ssrf";
import { serviceSeoLimits } from "@/src/lib/service-seo";

const serviceSeoSchema = z.strictObject({
  packageId: z.uuid().nullable(),
  title: z.string().trim().max(serviceSeoLimits.title, `Judul SEO maksimal ${serviceSeoLimits.title} karakter.`),
  description: z.string().trim().max(serviceSeoLimits.description, `Deskripsi meta maksimal ${serviceSeoLimits.description} karakter.`),
  imageUrl: z.string().trim().max(serviceSeoLimits.imageUrl, `URL gambar maksimal ${serviceSeoLimits.imageUrl} karakter.`),
});

function isPublicImageUrl(value: string): boolean {
  try {
    if (value.startsWith("/") && !value.startsWith("//")) {
      const base = "https://internal.invalid";
      return new URL(value, base).origin === base;
    }
    if (!value.startsWith("https://")) return false;
    assertSafePublicHrefUrl(value);
    return true;
  } catch {
    return false;
  }
}

export async function PUT(req: NextRequest) {
  const requestId = getOrCreateRequestId(req);
  if (!verifyMutationOrigin(req)) {
    return safeErrorResponse("Origin tidak valid.", 403, requestId);
  }

  const actor = await getVerifiedSessionContext();
  if (!actor) {
    return safeErrorResponse("Unauthorized.", 401, requestId);
  }

  const parsed = await parseStrictJson(req, serviceSeoSchema, { maxBytes: 8_192, requestId });
  if (!parsed.ok) return parsed.response;

  const { packageId, title, description, imageUrl } = parsed.data;
  const ipAddress = getTrustedClientIp(req);
  if (imageUrl && !isPublicImageUrl(imageUrl)) {
    return safeErrorResponse("Gambar saat dibagikan harus memakai URL HTTPS publik atau path gambar di situs ini.", 422, requestId);
  }

  try {
    const db = getDb();
    let path = "/layanan";
    if (packageId === null) {
      if (actor.role !== "SUPER_ADMIN") {
        return safeErrorResponse("Hanya Super Admin yang dapat mengubah SEO halaman Layanan.", 403, requestId);
      }
    } else {
      const [pkg] = await db.select({ slug: servicePackages.slug, ownerId: servicePackages.createdById })
        .from(servicePackages).where(eq(servicePackages.id, packageId)).limit(1);
      if (!pkg) return safeErrorResponse("Paket tidak ditemukan.", 404, requestId);
      if (!canAccessOwnedResource(actor, pkg.ownerId)) {
        return safeErrorResponse("Anda tidak memiliki akses untuk mengubah SEO paket ini.", 403, requestId);
      }
      path = `/layanan/${pkg.slug}`;
    }

    if (imageUrl) {
      const [existing] = await db.select({ imageUrl: serviceSeoSettings.imageUrl })
        .from(serviceSeoSettings)
        .where(packageId === null ? isNull(serviceSeoSettings.packageId) : eq(serviceSeoSettings.packageId, packageId))
        .limit(1);

      if (imageUrl !== existing?.imageUrl) {
        const [asset] = await db.select({
          isPrivate: uploadedAssets.isPrivate,
          mimeType: uploadedAssets.mimeType,
          objectKey: uploadedAssets.objectKey,
          ownerId: uploadedAssets.ownerId,
        }).from(uploadedAssets).where(eq(uploadedAssets.publicUrl, imageUrl)).limit(1);

        if (!asset || asset.isPrivate || !asset.mimeType.startsWith("image/") ||
            !asset.objectKey.startsWith("public/images/") || !canAccessOwnedResource(actor, asset.ownerId)) {
          return safeErrorResponse("Pilih dan unggah gambar ke Cloudflare R2 dari formulir SEO.", 422, requestId);
        }
      }
    }

    const changes = {
      title: title || null,
      description: description || null,
      imageUrl: imageUrl || null,
      updatedAt: new Date(),
    };
    await db.insert(serviceSeoSettings).values({ packageId, ...changes })
      .onConflictDoUpdate({ target: serviceSeoSettings.packageId, set: changes });

    revalidateTag(SERVICE_SEO_CACHE_TAG, { expire: 0 });
    revalidatePath(path);

    await logSecurityEvent({
      event: "ADMIN_MUTATION",
      ipAddress,
      requestId,
      userId: actor.userId,
      metadata: { entity: "service_seo", action: "update", packageId, path },
    });

    return NextResponse.json({ ok: true }, { headers: { "X-Request-Id": requestId } });
  } catch {
    return safeErrorResponse("Gagal menyimpan pengaturan SEO.", 500, requestId);
  }
}
