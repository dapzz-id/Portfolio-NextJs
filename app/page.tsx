import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import WorkExperience from "./components/WorkExperience";
import Stack from "./components/Stack";
import Project from "./components/Project";
import Packages from "./components/Packages";
import Education from "./components/Education";
import Certification from "./components/Certification";
import PhotoGallery from "./components/PhotoGallery";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import { getPublicPortfolioData } from "@/src/db/queries";
import { getCanonicalSiteUrl, serializeSafeJsonLd } from "@/src/lib/seo";

export default async function Home() {
  const data = await getPublicPortfolioData();
  const siteUrl = getCanonicalSiteUrl();

  const sameAs = (data.profile?.socialLinks ?? [])
    .map((s) => s.url)
    .filter((u) => u.startsWith("https://"));

  const latestExperience = data.experiences[0];

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: data.profile?.fullName ?? "Kadavi Raditya Alvino",
        inLanguage: "id-ID",
      },
      {
        "@type": "Person",
        "@id": `${siteUrl}/#person`,
        name: data.profile?.fullName ?? "Kadavi Raditya Alvino",
        jobTitle: data.profile?.headline ?? "Full-Stack Software Engineer",
        description: data.profile?.bio ?? "",
        url: siteUrl,
        image: `${siteUrl}${data.profile?.avatarUrl?.startsWith("/") ? data.profile.avatarUrl : "/me.jpg"}`,
        sameAs,
        ...(latestExperience
          ? {
              worksFor: {
                "@type": "Organization",
                name: latestExperience.companyName,
              },
            }
          : {}),
      },
      {
        "@type": "ProfessionalService",
        "@id": `${siteUrl}/#service`,
        name: `Layanan Pengembangan Sistem — ${data.profile?.fullName ?? "Kadavi Raditya Alvino"}`,
        url: `${siteUrl}/layanan`,
        areaServed: "Indonesia",
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Paket Pengembangan Web App & Sistem Informasi",
          itemListElement: data.packages.map((pkg) => ({
            "@type": "Offer",
            name: pkg.name,
            description: pkg.tagline,
            url: `${siteUrl}/layanan/${pkg.slug}`,
          })),
        },
      },
    ],
  };

  return (
    <main className="relative min-h-screen overflow-x-hidden selection:bg-blue-600 selection:text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeSafeJsonLd(structuredData) }}
      />

      <Navbar />

      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute -top-40 -left-40 w-[55vw] h-[55vw] md:w-[38vw] md:h-[38vw] rounded-full bg-blue-500/15 dark:bg-blue-600/15 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-[55vw] h-[55vw] md:w-[38vw] md:h-[38vw] rounded-full bg-indigo-500/15 dark:bg-purple-600/15 blur-3xl" />
      </div>

      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-12 pt-22 sm:pt-28 md:pt-36 pb-12 md:pb-16 space-y-14 sm:space-y-20 md:space-y-28">
        <Hero
          profile={data.profile}
          projectCount={data.projects.length}
          certCount={data.certifications.length}
          packageCount={data.packages.length}
        />
        <WorkExperience items={data.experiences} />
        <Project items={data.projects} />
        <Stack stacks={data.stacks} />
        <Packages
          packages={data.packages}
          whatsappNumber={data.profile?.whatsappNumber ?? ""}
        />
        <Certification items={data.certifications} />
        <Education items={data.educations} />
        <PhotoGallery items={data.galleryPhotos} />
        <Contact profile={data.profile} packages={data.packages} />
      </div>

      <Footer
        fullName={data.profile?.fullName}
        headline={data.profile?.headline}
      />
    </main>
  );
}
