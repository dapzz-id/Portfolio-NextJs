import { redirect } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/src/db";
import {
  certifications,
  contactInquiries,
  educations,
  galleryPhotos,
  projects,
  securityAuditLogs,
  servicePackages,
  serviceSeoSettings,
  siteProfiles,
  techStacks,
  workExperiences,
} from "@/src/db/schema";
import { getVerifiedSessionContext } from "@/src/lib/security/auth";
import { getCanonicalSiteUrl } from "@/src/lib/seo";
import AdminDashboardClient from "./AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  // OWASP A01: Server Component re-verifies session against PostgreSQL (defense in depth)
  const actor = await getVerifiedSessionContext();
  if (!actor) {
    redirect("/admin/login");
  }

  const db = getDb();
  const [
    profileRows,
    packageRows,
    projectRows,
    certRows,
    inquiryRows,
    auditRows,
    educationRows,
    stackRows,
    seoRows,
    experienceRows,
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
        .orderBy(asc(servicePackages.sortOrder), desc(servicePackages.createdAt))
        .limit(30),
      db
        .select()
        .from(projects)
        .orderBy(asc(projects.sortOrder), desc(projects.createdAt))
        .limit(30),
      db
        .select()
        .from(certifications)
        .orderBy(asc(certifications.sortOrder), desc(certifications.createdAt))
        .limit(30),
      db
        .select()
        .from(contactInquiries)
        .orderBy(desc(contactInquiries.createdAt))
        .limit(30),
      db
        .select()
        .from(securityAuditLogs)
        .orderBy(desc(securityAuditLogs.createdAt))
        .limit(25),
      db.select().from(educations).orderBy(asc(educations.sortOrder)),
      db.select().from(techStacks).orderBy(asc(techStacks.sortOrder)),
      db.select({
        packageId: serviceSeoSettings.packageId,
        title: serviceSeoSettings.title,
        description: serviceSeoSettings.description,
        imageUrl: serviceSeoSettings.imageUrl,
      }).from(serviceSeoSettings),
      db
        .select()
        .from(workExperiences)
        .orderBy(asc(workExperiences.sortOrder), desc(workExperiences.createdAt))
        .catch(() => []),
      db
        .select()
        .from(galleryPhotos)
        .orderBy(asc(galleryPhotos.sortOrder), desc(galleryPhotos.createdAt))
        .limit(60)
        .catch(() => []),
    ]);

  return (
    <AdminDashboardClient
      actor={actor}
      initialProfile={profileRows[0] ?? null}
      initialPackages={packageRows}
      initialProjects={projectRows}
      initialCertifications={certRows}
      initialInquiries={inquiryRows}
      initialAuditLogs={auditRows}
      initialEducations={educationRows}
      initialStacks={stackRows}
      initialExperiences={experienceRows}
      initialGalleryPhotos={galleryRows}
      initialServiceSeo={seoRows}
      siteUrl={getCanonicalSiteUrl()}
    />
  );
}
