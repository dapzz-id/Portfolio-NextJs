import "server-only";
import { unstable_cache } from "next/cache";
import { and, asc, desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "./index";
import {
  siteProfiles,
  servicePackages,
  projects,
  techStacks,
  certifications,
  educations,
  workExperiences,
  galleryPhotos,
} from "./schema";

export const PORTFOLIO_CACHE_TAG = "portfolio-public-data";

export interface PublicPortfolioData {
  dbReady: boolean;
  profile: typeof siteProfiles.$inferSelect | null;
  packages: (typeof servicePackages.$inferSelect)[];
  projects: (typeof projects.$inferSelect)[];
  stacks: (typeof techStacks.$inferSelect)[];
  certifications: (typeof certifications.$inferSelect)[];
  educations: (typeof educations.$inferSelect)[];
  experiences: (typeof workExperiences.$inferSelect)[];
  galleryPhotos: (typeof galleryPhotos.$inferSelect)[];
}

const fetchPortfolioFromPostgres = unstable_cache(
  async (): Promise<PublicPortfolioData> => {
    if (!isDatabaseConfigured()) {
      return {
        dbReady: false,
        profile: null,
        packages: [],
        projects: [],
        stacks: [],
        certifications: [],
        educations: [],
        experiences: [],
        galleryPhotos: [],
      };
    }

    try {
      const db = getDb();
      const [
        profileRows,
        packageRows,
        projectRows,
        stackRows,
        certRows,
        eduRows,
        expRows,
        galleryRows,
      ] = await Promise.all([
          db
            .select()
            .from(siteProfiles)
            .where(eq(siteProfiles.profileKey, "primary"))
            .limit(1),
          db
            .select()
            .from(servicePackages)
            .where(eq(servicePackages.isPublished, true))
            .orderBy(asc(servicePackages.sortOrder), desc(servicePackages.createdAt))
            .limit(24),
          db
            .select()
            .from(projects)
            .where(eq(projects.isPublished, true))
            .orderBy(asc(projects.sortOrder), desc(projects.createdAt))
            .limit(24),
          db.select().from(techStacks).orderBy(asc(techStacks.sortOrder)).limit(20),
          db
            .select()
            .from(certifications)
            .orderBy(asc(certifications.sortOrder), desc(certifications.createdAt))
            .limit(24),
          db.select().from(educations).orderBy(asc(educations.sortOrder)).limit(12),
          db
            .select()
            .from(workExperiences)
            .orderBy(asc(workExperiences.sortOrder), desc(workExperiences.createdAt))
            .limit(24)
            .catch(() => []),
          db
            .select()
            .from(galleryPhotos)
            .where(eq(galleryPhotos.isPublished, true))
            .orderBy(
              desc(galleryPhotos.isFeatured),
              asc(galleryPhotos.sortOrder),
              desc(galleryPhotos.createdAt),
            )
            .limit(48)
            .catch(() => []),
        ]);

      return {
        dbReady: true,
        profile: profileRows[0] ?? null,
        packages: packageRows,
        projects: projectRows,
        stacks: stackRows,
        certifications: certRows,
        educations: eduRows,
        experiences: expRows,
        galleryPhotos: galleryRows,
      };
    } catch {
      // Safe fallback to empty state without leaking SQL/connection details
      return {
        dbReady: false,
        profile: null,
        packages: [],
        projects: [],
        stacks: [],
        certifications: [],
        educations: [],
        experiences: [],
        galleryPhotos: [],
      };
    }
  },
  ["public-portfolio-v1"],
  {
    revalidate: 120,
    tags: [PORTFOLIO_CACHE_TAG],
  },
);

export async function getPublicPortfolioData(): Promise<PublicPortfolioData> {
  return fetchPortfolioFromPostgres();
}

export async function getPublishedPackageBySlug(slug: string) {
  if (!isDatabaseConfigured()) {
    return null;
  }

  try {
    const db = getDb();
    const rows = await db
      .select()
      .from(servicePackages)
      .where(and(eq(servicePackages.slug, slug), eq(servicePackages.isPublished, true)))
      .limit(1);
    return rows[0] ?? null;
  } catch {
    return null;
  }
}
