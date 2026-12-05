import type { MetadataRoute } from "next";
import { getPublicPortfolioData } from "@/src/db/queries";
import { getCanonicalSiteUrl } from "@/src/lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getCanonicalSiteUrl();
  const data = await getPublicPortfolioData();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: data.profile?.updatedAt ?? now,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/layanan`,
      lastModified: data.packages[0]?.updatedAt ?? now,
      changeFrequency: "weekly",
      priority: 0.95,
    },
  ];

  const packageRoutes: MetadataRoute.Sitemap = data.packages.map((pkg) => ({
    url: `${baseUrl}/layanan/${encodeURIComponent(pkg.slug)}`,
    lastModified: pkg.updatedAt ?? now,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  return [...staticRoutes, ...packageRoutes];
}
