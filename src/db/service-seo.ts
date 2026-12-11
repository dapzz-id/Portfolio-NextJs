import "server-only";
import { unstable_cache } from "next/cache";
import { eq, isNull } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "./index";
import { serviceSeoSettings } from "./schema";
import type { ServiceSeoOverrides } from "@/src/lib/service-seo";

export const SERVICE_SEO_CACHE_TAG = "service-seo-settings";

export const getServiceSeoSettings = unstable_cache(
  async (packageId: string | null): Promise<ServiceSeoOverrides | null> => {
    if (!isDatabaseConfigured()) return null;

    try {
      const [settings] = await getDb()
        .select({
          title: serviceSeoSettings.title,
          description: serviceSeoSettings.description,
          imageUrl: serviceSeoSettings.imageUrl,
        })
        .from(serviceSeoSettings)
        .where(packageId === null ? isNull(serviceSeoSettings.packageId) : eq(serviceSeoSettings.packageId, packageId))
        .limit(1);
      return settings ?? null;
    } catch {
      return null;
    }
  },
  ["service-seo-v1"],
  { revalidate: 120, tags: [SERVICE_SEO_CACHE_TAG] },
);
