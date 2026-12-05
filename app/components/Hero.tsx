import Image from "next/image";
import {
  ArrowRight,
  Download,
  MapPin,
  ShieldCheck,
  BriefcaseBusiness,
  Layers,
  Award,
} from "lucide-react";
import type { siteProfiles } from "@/src/db/schema";

interface HeroProps {
  profile: typeof siteProfiles.$inferSelect | null;
  projectCount: number;
  certCount: number;
  packageCount: number;
}

export default function Hero({ profile, projectCount, certCount, packageCount }: HeroProps) {
  if (!profile) {
    return (
      <section
        id="home"
        className="scroll-mt-32 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 p-10 md:p-16 text-center"
      >
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 mb-4">
          PostgreSQL 16 Ready • Menunggu Seeding Data
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mb-3">
          Portofolio Eksekutif Belum Diinisialisasi
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
          Seluruh konten portofolio ini bersumber 100% dari PostgreSQL 16 tanpa data dummy statis.
          Jalankan <code className="font-mono px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800">pnpm db:migrate</code>{" "}
          dan <code className="font-mono px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800">pnpm db:seed</code>{" "}
          untuk menampilkan profil utama.
        </p>
      </section>
    );
  }

  return (
    <section id="home" className="scroll-mt-32 space-y-12">
      <div className="flex flex-col-reverse lg:flex-row items-center justify-between gap-12 lg:gap-16">
        <div className="flex-1 text-center lg:text-left max-w-2xl lg:max-w-none">
          {profile.isAvailable && (
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-emerald-50/90 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300 text-xs sm:text-sm font-semibold mb-6">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
              </span>
              <span>{profile.availabilityText}</span>
            </div>
          )}

          <p className="text-xs sm:text-sm font-bold uppercase tracking-widest text-blue-600 dark:text-blue-400 mb-3">
            {profile.headline}
          </p>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-black tracking-tight leading-[1.08] text-slate-900 dark:text-white mb-5">
            Membangun Sistem{" "}
            <span className="text-transparent bg-clip-text bg-linear-to-r from-blue-600 via-indigo-600 to-cyan-500 dark:from-blue-400 dark:via-indigo-400 dark:to-cyan-300">
              Cepat, Aman, &amp; Terukur
            </span>{" "}
            untuk Bisnis Modern.
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed mb-4 max-w-2xl mx-auto lg:mx-0 font-medium">
            Halo, saya <strong className="text-slate-900 dark:text-white">{profile.fullName}</strong>.{" "}
            {profile.bio}
          </p>

          <div className="flex items-center justify-center lg:justify-start gap-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-8">
            <MapPin className="w-4 h-4 text-blue-500 shrink-0" />
            <span>{profile.location}</span>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center lg:justify-start gap-3.5">
            <a
              href="#packages"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm sm:text-base shadow-xl shadow-blue-600/25 hover:-translate-y-0.5 transition-all"
            >
              <span>Lihat Paket Layanan</span>
              <ArrowRight className="w-4 h-4" />
            </a>

            <a
              href="#projects"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-2xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-white font-bold text-sm sm:text-base border border-slate-200 dark:border-slate-800 shadow-sm hover:-translate-y-0.5 transition-all"
            >
              <span>Studi Kasus Proyek</span>
            </a>

            {profile.cvUrl && (
              <a
                href={profile.cvUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-sm sm:text-base transition-all"
              >
                <Download className="w-4 h-4" />
                <span>Unduh CV (HR)</span>
              </a>
            )}
          </div>
        </div>

        {/* Executive Portrait Card */}
        <div className="shrink-0 flex justify-center">
          <div className="relative w-64 h-64 sm:w-76 sm:h-76 lg:w-92 lg:h-92">
            <div className="absolute -inset-3 rounded-[2.5rem] bg-linear-to-tr from-blue-600/30 via-indigo-500/25 to-cyan-400/30 blur-2xl" />
            <div className="relative w-full h-full rounded-[2.25rem] overflow-hidden border-2 border-white/80 dark:border-slate-800 shadow-2xl bg-slate-200 dark:bg-slate-900">
              <Image
                src={profile.avatarUrl || "/me.jpg"}
                alt={profile.fullName}
                fill
                sizes="(max-width: 768px) 280px, 380px"
                className="object-cover"
                priority
              />
            </div>
            <div className="absolute -bottom-4 -left-4 sm:-left-6 px-4 py-2.5 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200 dark:border-slate-800 shadow-xl flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0" />
              <div className="text-left">
                <p className="text-[11px] font-bold text-slate-900 dark:text-white leading-tight">
                  Security-First Engineer
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  OWASP Top 10 &amp; PostgreSQL 16
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* HR & Client Value Highlights Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white/80 dark:bg-slate-900/80 backdrop-blur border border-slate-200/80 dark:border-slate-800 p-5">
          <div className="flex items-center gap-2.5 text-blue-600 dark:text-blue-400 mb-1.5">
            <BriefcaseBusiness className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider">Pengalaman</span>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            {profile.yearsExperience}+ Tahun
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Full-Stack Web, Mobile &amp; Server
          </p>
        </div>

        <div className="rounded-2xl bg-white/80 dark:bg-slate-900/80 backdrop-blur border border-slate-200/80 dark:border-slate-800 p-5">
          <div className="flex items-center gap-2.5 text-indigo-600 dark:text-indigo-400 mb-1.5">
            <Layers className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider">Portofolio Sistem</span>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            {projectCount} Proyek
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            ERP, Biometrik AI, LMS &amp; E-Commerce
          </p>
        </div>

        <div className="rounded-2xl bg-white/80 dark:bg-slate-900/80 backdrop-blur border border-slate-200/80 dark:border-slate-800 p-5">
          <div className="flex items-center gap-2.5 text-emerald-600 dark:text-emerald-400 mb-1.5">
            <Award className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider">Kredensial</span>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            {certCount} Sertifikasi
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            BNSP Nasional, Cloud, &amp; Juara LKS
          </p>
        </div>

        <div className="rounded-2xl bg-white/80 dark:bg-slate-900/80 backdrop-blur border border-slate-200/80 dark:border-slate-800 p-5">
          <div className="flex items-center gap-2.5 text-cyan-600 dark:text-cyan-400 mb-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider">Solusi Siap Pakai</span>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            {packageCount} Paket Jasa
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Konsultasi langsung via WhatsApp
          </p>
        </div>
      </div>
    </section>
  );
}
