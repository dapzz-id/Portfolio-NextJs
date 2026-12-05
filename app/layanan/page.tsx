import type { Metadata } from "next";
import Link from "next/link";
import { FaWhatsapp } from "react-icons/fa";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock,
  Layers,
  ShieldCheck,
  Sparkles,
  Zap,
  Headphones,
} from "lucide-react";
import Navbar from "@/app/components/Navbar";
import Packages from "@/app/components/Packages";
import Footer from "@/app/components/Footer";
import { getPublicPortfolioData } from "@/src/db/queries";
import { getCanonicalSiteUrl, serializeSafeJsonLd } from "@/src/lib/seo";

const siteUrl = getCanonicalSiteUrl();

export const metadata: Metadata = {
  title: "Jasa Pembuatan Web App Custom, Sistem Informasi & ERP",
  description:
    "Layanan profesional pembuatan aplikasi web custom, sistem informasi perusahaan/sekolah, LMS, presensi cerdas, dan ERP multi-peran siap pakai. Konsultasi gratis langsung via WhatsApp.",
  keywords: [
    "Jasa Pembuatan Web App Custom",
    "Jasa Pembuatan Sistem Informasi",
    "Jasa Pembuatan ERP Indonesia",
    "Jasa Pembuatan Aplikasi Sekolah",
    "Jasa Pembuatan Aplikasi HRIS",
    "Jasa Pembuatan Aplikasi Perusahaan",
    "Developer Full-Stack Indonesia",
  ],
  alternates: {
    canonical: "/layanan",
  },
  openGraph: {
    title: "Jasa Pembuatan Web App Custom, Sistem Informasi & ERP | Kadavi Raditya Alvino",
    description:
      "Pilih paket pembuatan aplikasi web & sistem informasi sesuai kebutuhan bisnis Anda. Transparan, aman, dan konsultasi gratis via WhatsApp.",
    url: `${siteUrl}/layanan`,
    type: "website",
    locale: "id_ID",
  },
};

const SERVICE_FAQS = [
  {
    q: "Apakah fitur aplikasi bisa disesuaikan dengan alur kerja perusahaan atau instansi kami?",
    a: "Ya, seluruh sistem dikembangkan secara custom mengikuti proses bisnis nyata di organisasi Anda—mulai dari pembagian peran pengguna, alur persetujuan (approval), hingga format laporan yang dibutuhkan.",
  },
  {
    q: "Berapa lama estimasi pengerjaan satu proyek aplikasi web atau sistem informasi?",
    a: "Untuk paket Starter Custom Web App berkisar 2–4 minggu, Sistem Informasi & Mini-ERP berkisar 4–8 minggu, sedangkan sistem skala besar dengan integrasi lintas platform berkisar 8–16 minggu tergantung ruang lingkup fitur.",
  },
  {
    q: "Apakah saya mendapatkan dukungan dan perbaikan setelah aplikasi diluncurkan?",
    a: "Tentu. Setiap paket sudah mencakup pendampingan peluncuran ke server, pelatihan penggunaan singkat bagi tim Anda, serta garansi perbaikan bug pasca rilis.",
  },
  {
    q: "Bagaimana cara memulai konsultasi dan mendapatkan estimasi biaya yang tepat?",
    a: "Cukup klik tombol WhatsApp pada paket yang paling mendekati kebutuhan Anda. Ceritakan gambaran singkat masalah atau fitur yang diinginkan, lalu saya akan membantu menyusun rancangan solusi serta estimasi biayanya tanpa biaya konsultasi.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Diskusi & Pemetaan Kebutuhan",
    desc: "Memahami alur kerja bisnis Anda, peran pengguna, serta target efisiensi yang ingin dicapai.",
  },
  {
    step: "02",
    title: "Rancangan Solusi & Estimasi Jelas",
    desc: "Penyusunan daftar fitur, jadwal pengerjaan bertahap, dan rincian biaya yang transparan sejak awal.",
  },
  {
    step: "03",
    title: "Pengembangan & Uji Coba Berkala",
    desc: "Pembangunan sistem secara terstruktur dengan pembaruan progres rutin agar hasil sesuai ekspektasi.",
  },
  {
    step: "04",
    title: "Peluncuran & Pendampingan",
    desc: "Pemasangan ke domain resmi, pengujian keamanan menyeluruh, dan garansi pendampingan pasca rilis.",
  },
];

export default async function LayananSeoPage() {
  const data = await getPublicPortfolioData();
  const cleanWa = (data.profile?.whatsappNumber ?? "").replace(/[^\d]/g, "");
  const generalWaHref = cleanWa
    ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(
        "Halo Kadavi, saya datang dari halaman Layanan dan ingin berkonsultasi mengenai pembuatan aplikasi / sistem untuk bisnis kami.",
      )}`
    : "/#contact";

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Beranda", item: `${siteUrl}/` },
          { "@type": "ListItem", position: 2, name: "Layanan", item: `${siteUrl}/layanan` },
        ],
      },
      {
        "@type": "Service",
        name: "Jasa Pembuatan Web App Custom, Sistem Informasi & ERP",
        provider: {
          "@type": "Person",
          name: data.profile?.fullName ?? "Kadavi Raditya Alvino",
          url: siteUrl,
        },
        areaServed: "Indonesia",
        url: `${siteUrl}/layanan`,
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Daftar Paket Pengembangan Sistem",
          itemListElement: data.packages.map((pkg) => ({
            "@type": "Offer",
            name: pkg.name,
            description: pkg.tagline,
            url: `${siteUrl}/layanan/${pkg.slug}`,
          })),
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: SERVICE_FAQS.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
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
        <div className="absolute -bottom-40 -right-40 w-[55vw] h-[55vw] md:w-[38vw] md:h-[38vw] rounded-full bg-emerald-500/12 dark:bg-indigo-600/15 blur-3xl" />
      </div>

      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-12 pt-28 md:pt-36 pb-16 space-y-20 md:space-y-28">
        {/* Breadcrumb + Commercial SEO Hero */}
        <section className="max-w-4xl mx-auto text-center space-y-6">
          <nav
            aria-label="Breadcrumb"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400"
          >
            <Link href="/" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
              Beranda
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-slate-900 dark:text-white">Layanan &amp; Paket</span>
          </nav>

          <div>
            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/70">
              <Sparkles className="w-3.5 h-3.5" />
              Solusi Digital Khusus Bisnis &amp; Instansi
            </span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.08] text-slate-900 dark:text-white">
            Jasa Pembuatan{" "}
            <span className="text-transparent bg-clip-text bg-linear-to-r from-blue-600 via-indigo-600 to-cyan-500 dark:from-blue-400 dark:via-indigo-400 dark:to-cyan-300">
              Web App Custom, Sistem Informasi, &amp; ERP
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl mx-auto">
            Tinggalkan pencatatan manual dan spreadsheet yang rawan kesalahan. Saya membantu
            perusahaan, sekolah, dan UMKM membangun sistem operasional terpadu yang cepat, aman,
            dan mudah digunakan oleh seluruh tim Anda.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
            <a
              href={generalWaHref}
              target={cleanWa ? "_blank" : undefined}
              rel={cleanWa ? "noopener noreferrer" : undefined}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm sm:text-base shadow-xl shadow-emerald-600/25 transition-all"
            >
              <FaWhatsapp className="text-lg" />
              <span>Konsultasi Gratis via WhatsApp</span>
            </a>
            <a
              href="#packages"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-2xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-white font-bold text-sm sm:text-base border border-slate-200 dark:border-slate-800 shadow-sm transition-all"
            >
              <span>Bandingkan Paket</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </section>

        {/* 4 Core Advantages */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: Zap,
              title: "Cepat & Ringan Diakses",
              desc: "Dirancang agar tetap responsif dibuka dari komputer kantor maupun ponsel karyawan.",
            },
            {
              icon: Layers,
              title: "100% Sesuai Alur Bisnis",
              desc: "Bukan template kaku—setiap peran, menu, dan laporan mengikuti cara kerja tim Anda.",
            },
            {
              icon: ShieldCheck,
              title: "Keamanan Data Terjaga",
              desc: "Dilengkapi hak akses bertingkat, perlindungan login, dan pencatatan aktivitas otomatis.",
            },
            {
              icon: Headphones,
              title: "Pendampingan Penuh",
              desc: "Mulai dari diskusi awal, pemasangan ke server & domain, hingga garansi perbaikan pasca rilis.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-3xl bg-white/85 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 p-6 shadow-sm"
              >
                <div className="w-11 h-11 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white mb-2">
                  {item.title}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </section>

        {/* Live PostgreSQL Packages Catalog */}
        <Packages
          packages={data.packages}
          whatsappNumber={data.profile?.whatsappNumber ?? ""}
        />

        {/* 4-Step Transparent Workflow */}
        <section className="space-y-10">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-blue-400 mb-2">
              Alur Kerja Transparan
            </p>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
              Bagaimana Proyek Anda Dikerjakan?
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {WORKFLOW_STEPS.map((w) => (
              <div
                key={w.step}
                className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm"
              >
                <span className="inline-block font-mono text-xs font-black px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 mb-4">
                  Langkah {w.step}
                </span>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{w.title}</h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {w.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Featured Proof from Real PostgreSQL Projects */}
        {data.projects.length > 0 && (
          <section className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-blue-400 mb-2">
                  Bukti Karya Nyata
                </p>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                  Sistem yang Telah Dibangun
                </h2>
              </div>
              <Link
                href="/#projects"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline"
              >
                Lihat Semua Studi Kasus
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {data.projects.slice(0, 3).map((proj) => (
                <div
                  key={proj.id}
                  className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between shadow-sm"
                >
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                      {proj.category}
                    </span>
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mt-1 mb-2">
                      {proj.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                      {proj.summary}
                    </p>
                  </div>
                  {proj.impactMetric && (
                    <div className="flex items-start gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{proj.impactMetric}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* SEO FAQ Section */}
        <section className="max-w-3xl mx-auto space-y-6">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-blue-400 mb-2">
              Pertanyaan Umum
            </p>
            <h2 className="text-3xl font-black text-slate-900 dark:text-white">
              Hal yang Sering Ditanyakan Klien
            </h2>
          </div>

          <div className="space-y-3">
            {SERVICE_FAQS.map((faq) => (
              <details
                key={faq.q}
                className="group rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm"
              >
                <summary className="list-none cursor-pointer flex items-center justify-between gap-4 font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                  <span>{faq.q}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 transition-transform group-open:rotate-90" />
                </summary>
                <p className="mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Final Conversion CTA Banner */}
        <section className="rounded-3xl bg-slate-900 dark:bg-slate-900 border border-slate-800 p-8 sm:p-12 text-center text-white shadow-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-400 mb-3">
            <Clock className="w-4 h-4" />
            <span>Konsultasi Awal Gratis &amp; Tanpa Komitmen</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-black mb-3">
            Siap Mendigitalkan Operasional Bisnis Anda?
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto mb-7">
            Ceritakan kebutuhan sistem Anda secara singkat dan dapatkan saran arsitektur serta
            estimasi pengerjaan langsung dari saya.
          </p>
          <a
            href={generalWaHref}
            target={cleanWa ? "_blank" : undefined}
            rel={cleanWa ? "noopener noreferrer" : undefined}
            className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm sm:text-base shadow-xl shadow-emerald-600/30 transition-all"
          >
            <FaWhatsapp className="text-xl" />
            <span>Hubungi via WhatsApp Sekarang</span>
          </a>
        </section>
      </div>

      <Footer
        fullName={data.profile?.fullName}
        headline={data.profile?.headline}
      />
    </main>
  );
}
