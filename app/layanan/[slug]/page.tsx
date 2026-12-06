import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaWhatsapp } from "react-icons/fa";
import { ArrowLeft, Check, ChevronRight, Clock, ArrowUpRight } from "lucide-react";
import Navbar from "@/app/components/Navbar";
import Footer from "@/app/components/Footer";
import { getPublicPortfolioData, getPublishedPackageBySlug } from "@/src/db/queries";
import { getCanonicalSiteUrl, serializeSafeJsonLd } from "@/src/lib/seo";

const siteUrl = getCanonicalSiteUrl();

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const pkg = await getPublishedPackageBySlug(slug);

  if (!pkg) {
    return {
      title: "Layanan Tidak Ditemukan",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `${pkg.name} — ${pkg.category}`,
    description: `${pkg.tagline} ${pkg.priceLabel}, estimasi ${pkg.estimatedDuration}. Konsultasi langsung via WhatsApp.`,
    alternates: {
      canonical: `/layanan/${pkg.slug}`,
    },
    openGraph: {
      title: `${pkg.name} | Layanan ${pkg.category}`,
      description: pkg.tagline,
      url: `${siteUrl}/layanan/${pkg.slug}`,
      type: "website",
      locale: "id_ID",
    },
  };
}

export default async function PackageDetailSeoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [pkg, portfolio] = await Promise.all([
    getPublishedPackageBySlug(slug),
    getPublicPortfolioData(),
  ]);

  if (!pkg) {
    notFound();
  }

  const cleanWa = (portfolio.profile?.whatsappNumber ?? "").replace(/[^\d]/g, "");
  const waText = `${pkg.whatsappTemplate}\n\nEstimasi Paket: ${pkg.priceLabel} (${pkg.estimatedDuration})`;
  const waHref = cleanWa
    ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(waText)}`
    : "/#contact";

  const otherPackages = portfolio.packages.filter((item) => item.id !== pkg.id).slice(0, 2);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Beranda", item: `${siteUrl}/` },
          { "@type": "ListItem", position: 2, name: "Layanan", item: `${siteUrl}/layanan` },
          {
            "@type": "ListItem",
            position: 3,
            name: pkg.name,
            item: `${siteUrl}/layanan/${pkg.slug}`,
          },
        ],
      },
      {
        "@type": "Service",
        name: pkg.name,
        serviceType: pkg.category,
        description: pkg.description,
        provider: {
          "@type": "Person",
          name: portfolio.profile?.fullName ?? "Kadavi Raditya Alvino",
          url: siteUrl,
        },
        areaServed: "Indonesia",
        url: `${siteUrl}/layanan/${pkg.slug}`,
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

      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-12 pt-28 md:pt-36 pb-16 max-w-5xl space-y-12">
        <div className="space-y-4">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400"
          >
            <Link href="/" className="hover:text-blue-600 dark:hover:text-blue-400">
              Beranda
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link href="/layanan" className="hover:text-blue-600 dark:hover:text-blue-400">
              Layanan
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-slate-900 dark:text-white">{pkg.name}</span>
          </nav>

          <Link
            href="/layanan"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali ke Semua Paket Layanan
          </Link>
        </div>

        <article className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-7 sm:p-10 shadow-xl space-y-8">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 border-b border-slate-200 dark:border-slate-800 pb-7">
            <div className="space-y-2.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  {pkg.category}
                </span>
                {pkg.badgeText && (
                  <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-blue-600 text-white">
                    {pkg.badgeText}
                  </span>
                )}
              </div>
              <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
                {pkg.name}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                {pkg.tagline}
              </p>
            </div>

            <div className="shrink-0 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-5 min-w-60">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Estimasi Investasi
              </p>
              <p className="text-2xl font-black text-slate-900 dark:text-white">{pkg.priceLabel}</p>
              <p className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-2">
                <Clock className="w-3.5 h-3.5" />
                Estimasi {pkg.estimatedDuration}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Gambaran Solusi
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {pkg.description}
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Yang Anda Dapatkan dalam Paket Ini
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {pkg.features.map((feat, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300"
                >
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Teknologi Pendukung
            </h2>
            <div className="flex flex-wrap gap-2">
              {pkg.techHighlights.map((tech) => (
                <span
                  key={tech}
                  className="px-3 py-1.5 rounded-xl text-xs font-mono font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center gap-4">
            <a
              href={waHref}
              target={cleanWa ? "_blank" : undefined}
              rel={cleanWa ? "noopener noreferrer" : undefined}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-2xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-sm sm:text-base shadow-xl shadow-emerald-700/25 transition-all"
            >
              <FaWhatsapp className="text-xl" />
              <span>Pesan &amp; Konsultasi Paket Ini via WhatsApp</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
            <Link
              href="/#contact"
              className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-4 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-sm transition-colors"
            >
              Atau Kirim Pesan lewat Formulir
            </Link>
          </div>
        </article>

        {otherPackages.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Paket Layanan Lainnya
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {otherPackages.map((other) => (
                <Link
                  key={other.id}
                  href={`/layanan/${other.slug}`}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 p-5 transition-all shadow-sm"
                >
                  <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                    {other.category}
                  </span>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mt-1">
                    {other.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {other.priceLabel} • {other.estimatedDuration}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      <Footer
        fullName={portfolio.profile?.fullName}
        headline={portfolio.profile?.headline}
      />
    </main>
  );
}
