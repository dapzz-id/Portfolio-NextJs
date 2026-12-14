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
import DesktopLanyardSlot from "./ui/DesktopLanyardSlot";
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
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mb-3">
          Konten Sedang Disiapkan
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
          Informasi profil sedang diperbarui. Silakan kembali beberapa saat lagi.
        </p>
      </section>
    );
  }

  return (
    <section id="home" className="scroll-mt-32 space-y-12">
      <div className="flex flex-col lg:flex-row items-center justify-between gap-10 lg:gap-14">
        <div className="flex-1 text-center lg:text-left max-w-2xl lg:max-w-none">
          <div className="mb-6 flex justify-center lg:hidden">
            <div className="size-32 sm:size-36 rounded-3xl p-1 bg-linear-to-br from-blue-600 via-indigo-500 to-cyan-400 shadow-xl shadow-blue-600/20">
              <div className="h-full w-full overflow-hidden rounded-[1.35rem] bg-slate-100 dark:bg-slate-800">
                <Image
                  src={profile.avatarUrl || "/me.jpg"}
                  alt={profile.fullName}
                  width={144}
                  height={144}
                  sizes="(max-width: 640px) 128px, 144px"
                  priority
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>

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
                <span>Unduh CV</span>
              </a>
            )}
          </div>
        </div>

        {/* Interactive Animated Lanyard Card — Desktop Only (0 KB JS on mobile) */}
        <DesktopLanyardSlot
          fullName={profile.fullName}
          avatarUrl={profile.avatarUrl || "/me.jpg"}
          location={profile.location}
        />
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
          <div className="flex items-center gap-2.5 text-emerald-700 dark:text-emerald-400 mb-1.5">
            <Award className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider">Kredensial</span>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            {certCount} Sertifikasi
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            BNSP Nasional, Cloud, &amp; Juara LKS
          </p>
        </div>

        <div className="rounded-2xl bg-white/80 dark:bg-slate-900/80 backdrop-blur border border-slate-200/80 dark:border-slate-800 p-5">
          <div className="flex items-center gap-2.5 text-cyan-700 dark:text-cyan-400 mb-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider">Solusi Siap Pakai</span>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            {packageCount} Paket Jasa
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Konsultasi langsung via WhatsApp
          </p>
        </div>
      </div>
    </section>
  );
}
