"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { FaWhatsapp } from "react-icons/fa";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import ModalPortal from "./ui/ModalPortal";
import type { servicePackages } from "@/src/db/schema";

type PackageItem = typeof servicePackages.$inferSelect;

interface PackagesProps {
  packages: PackageItem[];
  whatsappNumber: string;
}

export default function Packages({ packages, whatsappNumber }: PackagesProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [expandedPkgIds, setExpandedPkgIds] = useState<Record<string, boolean>>({});
  const [activeModalPkg, setActiveModalPkg] = useState<PackageItem | null>(null);
  const [clientName, setClientName] = useState("");
  const [clientOrg, setClientOrg] = useState("");
  const [clientNotes, setClientNotes] = useState("");
  const trackRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const cleanWa = whatsappNumber.replace(/[^\d]/g, "");

  const categories = ["ALL", ...Array.from(new Set(packages.map((p) => p.category)))];
  const filtered =
    selectedCategory === "ALL"
      ? packages
      : packages.filter((p) => p.category === selectedCategory);

  const safeActiveIndex = Math.min(activeCardIndex, Math.max(0, filtered.length - 1));

  const scrollToPackage = (index: number) => {
    const clamped = Math.max(0, Math.min(index, filtered.length - 1));
    setActiveCardIndex(clamped);
    cardRefs.current[clamped]?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  };

  const handleTrackScroll = () => {
    const track = trackRef.current;
    if (!track || filtered.length <= 1) return;
    const center = track.scrollLeft + track.clientWidth / 2;
    let closest = 0;
    let closestDist = Number.POSITIVE_INFINITY;
    for (let i = 0; i < filtered.length; i++) {
      const card = cardRefs.current[i];
      if (!card) continue;
      const cardCenter = card.offsetLeft + card.offsetWidth / 2;
      const dist = Math.abs(center - cardCenter);
      if (dist < closestDist) {
        closestDist = dist;
        closest = i;
      }
    }
    if (closest !== activeCardIndex) {
      setActiveCardIndex(closest);
    }
  };

  const selectCategory = (cat: string) => {
    setSelectedCategory(cat);
    setActiveCardIndex(0);
    trackRef.current?.scrollTo({ left: 0, behavior: "instant" });
  };

  const toggleExpandPkg = (id: string) => {
    setExpandedPkgIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const buildWhatsappHref = (pkg: PackageItem, customDetails?: boolean) => {
    const lines = [pkg.whatsappTemplate];
    if (customDetails) {
      if (clientName.trim()) lines.push(`\nNama: ${clientName.trim()}`);
      if (clientOrg.trim()) lines.push(`Perusahaan/Instansi: ${clientOrg.trim()}`);
      if (clientNotes.trim()) lines.push(`Catatan Kebutuhan: ${clientNotes.trim()}`);
    }
    lines.push(`\nEstimasi Paket: ${pkg.priceLabel} (${pkg.estimatedDuration})`);
    const encoded = encodeURIComponent(lines.join("\n"));
    return `https://wa.me/${cleanWa}?text=${encoded}`;
  };

  const handleDirectOrder = (pkg: PackageItem) => {
    if (!cleanWa) {
      const contactEl = document.getElementById("contact");
      contactEl?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    window.open(buildWhatsappHref(pkg, false), "_blank", "noopener,noreferrer");
  };

  const handleModalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModalPkg) return;
    if (!cleanWa) {
      setActiveModalPkg(null);
      document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    window.open(buildWhatsappHref(activeModalPkg, true), "_blank", "noopener,noreferrer");
    setActiveModalPkg(null);
  };

  return (
    <section id="packages" className="scroll-mt-32">
      <div className="text-center max-w-3xl mx-auto mb-6 sm:mb-10 md:mb-14">
        <span className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800/70 mb-2.5 sm:mb-3">
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          Paket Pengembangan Sistem &amp; Solusi Bisnis
        </span>
        <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-900 dark:text-white mb-2.5 sm:mb-4">
          Pilih Paket Sesuai Skala Kebutuhan Anda
        </h2>
        <p className="text-xs sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
          Transparan, terstruktur, dan dirancang siap pakai untuk mendukung pertumbuhan bisnis Anda.
          Klik paket pilihan Anda untuk langsung berkonsultasi via WhatsApp.
        </p>
      </div>

      {packages.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 p-12 text-center">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            Daftar paket layanan belum tersedia saat ini. Silakan hubungi saya melalui bagian Kontak di bawah.
          </p>
        </div>
      ) : (
        <>
          {categories.length > 2 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 mb-4 sm:mb-10 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap sm:justify-center [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => selectCategory(cat)}
                    className={`shrink-0 min-h-9 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                      active
                        ? "bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-md"
                        : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-blue-400"
                    }`}
                  >
                    {cat === "ALL" ? "Semua Paket" : cat}
                  </button>
                );
              })}
            </div>
          )}

          {/* Mobile Package Quick-Jump Pills */}
          {filtered.length > 1 && (
            <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto pb-1 mb-1 -mx-4 px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {filtered.map((pkg, index) => {
                const isActive = index === safeActiveIndex;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => scrollToPackage(index)}
                    className={`shrink-0 inline-flex items-center gap-1.5 min-h-8 px-3 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                      isActive
                        ? "bg-blue-600 border-blue-600 text-white shadow-sm shadow-blue-600/20"
                        : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {pkg.isHighlighted && (
                      <span
                        className={`size-1.5 rounded-full ${
                          isActive ? "bg-amber-300" : "bg-blue-500"
                        }`}
                      />
                    )}
                    <span className="max-w-[11rem] truncate">{pkg.name}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Unified Horizontal Snap Carousel (mobile/tablet) -> 3-column Grid (lg+) */}
          <div
            ref={trackRef}
            onScroll={handleTrackScroll}
            className="flex overflow-x-auto snap-x snap-mandatory gap-4 pt-4 pb-3 -mx-4 px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:mx-0 lg:px-0 lg:pt-2 lg:pb-0 lg:grid lg:grid-cols-3 lg:gap-6 xl:gap-8 lg:overflow-visible items-stretch"
          >
            {filtered.map((pkg, index) => {
              const isExpanded = Boolean(expandedPkgIds[pkg.id]);
              const hiddenFeatureCount = Math.max(0, pkg.features.length - 3);
              const hiddenTechCount = Math.max(0, pkg.techHighlights.length - 4);
              return (
                <div
                  key={pkg.id}
                  ref={(el) => {
                    cardRefs.current[index] = el;
                  }}
                  className={`relative w-[86vw] max-w-[22rem] shrink-0 snap-center sm:w-[23rem] lg:w-auto lg:max-w-none lg:shrink rounded-3xl p-5 sm:p-7 xl:p-8 flex flex-col justify-between transition-all duration-300 lg:hover:-translate-y-1.5 ${
                    pkg.isHighlighted
                      ? "bg-slate-900 dark:bg-slate-900 text-white border-2 border-blue-500 shadow-2xl shadow-blue-600/20"
                      : "bg-white dark:bg-slate-900/80 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 shadow-xl"
                  }`}
                >
                  {pkg.badgeText && (
                    <div className="absolute -top-3.5 right-5 px-3 py-1 rounded-full text-[11px] font-bold bg-linear-to-r from-blue-600 to-indigo-600 text-white shadow-md whitespace-nowrap">
                      {pkg.badgeText}
                    </div>
                  )}

                  <div>
                    <span
                      className={`text-[11px] sm:text-xs font-bold uppercase tracking-wider ${
                        pkg.isHighlighted
                          ? "text-blue-400"
                          : "text-blue-600 dark:text-blue-400"
                      }`}
                    >
                      {pkg.category}
                    </span>

                    <h3 className="text-xl sm:text-2xl font-extrabold mt-1 mb-1.5 sm:mb-2 leading-snug">
                      {pkg.name}
                    </h3>

                    <p
                      className={`text-xs sm:text-sm leading-relaxed mb-4 sm:mb-5 ${
                        pkg.isHighlighted
                          ? "text-slate-300"
                          : "text-slate-600 dark:text-slate-400"
                      } ${isExpanded ? "" : "max-lg:line-clamp-2"}`}
                    >
                      {pkg.tagline}
                    </p>

                    <div
                      className={`p-3.5 sm:p-4 rounded-2xl mb-4 sm:mb-6 border ${
                        pkg.isHighlighted
                          ? "bg-slate-800/80 border-slate-700"
                          : "bg-slate-50 dark:bg-slate-950/60 border-slate-200/70 dark:border-slate-800"
                      }`}
                    >
                      <p className="text-lg sm:text-2xl font-black tracking-tight">
                        {pkg.priceLabel}
                      </p>
                      <div
                        className={`flex items-center gap-1.5 text-[11px] sm:text-xs mt-1 ${
                          pkg.isHighlighted ? "text-slate-300" : "text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>Estimasi pengerjaan: {pkg.estimatedDuration}</span>
                      </div>
                    </div>

                    <ul className="space-y-2 sm:space-y-2.5 mb-3 lg:mb-6">
                      {pkg.features.map((feat, idx) => (
                        <li
                          key={idx}
                          className={`items-start gap-2.5 text-xs sm:text-sm ${
                            !isExpanded && idx >= 3 ? "hidden lg:flex" : "flex"
                          }`}
                        >
                          <Check
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              pkg.isHighlighted ? "text-emerald-400" : "text-emerald-600 dark:text-emerald-400"
                            }`}
                          />
                          <span
                            className={
                              pkg.isHighlighted
                                ? "text-slate-200"
                                : "text-slate-700 dark:text-slate-300"
                            }
                          >
                            {feat}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {hiddenFeatureCount > 0 && (
                      <button
                        type="button"
                        onClick={() => toggleExpandPkg(pkg.id)}
                        aria-expanded={isExpanded}
                        className={`lg:hidden mb-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                          pkg.isHighlighted
                            ? "bg-slate-800 hover:bg-slate-700 text-sky-300"
                            : "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-blue-700 dark:text-blue-300"
                        }`}
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="size-3.5" />
                            <span>Ringkas fitur</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="size-3.5" />
                            <span>
                              Lihat semua {pkg.features.length} fitur (+{hiddenFeatureCount} lainnya)
                            </span>
                          </>
                        )}
                      </button>
                    )}

                    <div className="flex flex-wrap gap-1.5 mb-5 lg:mb-7">
                      {pkg.techHighlights.map((tech, idx) => (
                        <span
                          key={tech}
                          className={`px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg text-[10px] sm:text-[11px] font-mono font-semibold ${
                            pkg.isHighlighted
                              ? "bg-slate-800 text-blue-300 border border-slate-700"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                          } ${!isExpanded && idx >= 4 ? "hidden lg:inline-flex" : ""}`}
                        >
                          {tech}
                        </span>
                      ))}
                      {!isExpanded && hiddenTechCount > 0 && (
                        <span
                          className={`lg:hidden px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold ${
                            pkg.isHighlighted
                              ? "bg-slate-800 text-slate-300 border border-slate-700"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                          }`}
                        >
                          +{hiddenTechCount}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 pt-3.5 border-t border-slate-200/20">
                    <button
                      type="button"
                      onClick={() => handleDirectOrder(pkg)}
                      className="w-full py-3 sm:py-3.5 px-4 sm:px-5 rounded-2xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs sm:text-sm shadow-lg shadow-emerald-700/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <FaWhatsapp className="text-base sm:text-lg shrink-0" />
                      <span>{cleanWa ? "Pilih Paket via WhatsApp" : "Konsultasikan Paket Ini"}</span>
                      <ArrowUpRight className="w-4 h-4 shrink-0" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveModalPkg(pkg)}
                      className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        pkg.isHighlighted
                          ? "bg-slate-800 hover:bg-slate-700 text-slate-200"
                          : "bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>Tambah Catatan Kebutuhan</span>
                    </button>

                    <Link
                      href={`/layanan/${pkg.slug}`}
                      aria-label={`Baca rincian lengkap paket ${pkg.name}`}
                      className={`block w-full text-center py-1 text-xs font-semibold hover:underline ${
                        pkg.isHighlighted
                          ? "text-blue-300"
                          : "text-blue-700 dark:text-blue-400"
                      }`}
                    >
                      Baca Rincian Lengkap Paket &rarr;
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Mobile/Tablet Progress Indicator Bar */}
          {filtered.length > 1 && (
            <div className="lg:hidden mt-3 flex items-center gap-3">
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => scrollToPackage(safeActiveIndex - 1)}
                  disabled={safeActiveIndex === 0}
                  aria-label="Paket sebelumnya"
                  className="grid size-9 place-items-center rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-35 cursor-pointer"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToPackage(safeActiveIndex + 1)}
                  disabled={safeActiveIndex >= filtered.length - 1}
                  aria-label="Paket berikutnya"
                  className="grid size-9 place-items-center rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-35 cursor-pointer"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>

              <div className="flex-1 h-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-blue-600 dark:bg-blue-400 transition-all duration-300"
                  style={{ width: `${((safeActiveIndex + 1) / filtered.length) * 100}%` }}
                />
              </div>

              <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-slate-600 dark:text-slate-300">
                {String(safeActiveIndex + 1).padStart(2, "0")}
                <span className="text-slate-400"> / {String(filtered.length).padStart(2, "0")}</span>
              </span>
            </div>
          )}
        </>
      )}

      {/* Interactive Package Customization -> WhatsApp Modal */}
      {activeModalPkg && (
        <ModalPortal>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Kustomisasi ${activeModalPkg.name}`}
            className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md"
            onClick={() => setActiveModalPkg(null)}
          >
            <div
              className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setActiveModalPkg(null)}
                className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                aria-label="Tutup modal"
              >
                <X className="w-5 h-5" />
              </button>

              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                {activeModalPkg.category}
              </span>
              <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
                {activeModalPkg.name}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                {activeModalPkg.description}
              </p>

              <form onSubmit={handleModalSubmit} className="mt-5 space-y-3.5 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Nama Anda (Opsional)
                  </label>
                  <input
                    maxLength={100}
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Nama Perusahaan / Instansi (Opsional)
                  </label>
                  <input
                    maxLength={120}
                    value={clientOrg}
                    onChange={(e) => setClientOrg(e.target.value)}
                    placeholder="Contoh: PT Maju Teknologi"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Gambaran Singkat Fitur yang Diinginkan (Opsional)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={clientNotes}
                    onChange={(e) => setClientNotes(e.target.value)}
                    placeholder="Contoh: Butuh modul presensi, manajemen pegawai, dan laporan bulanan..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 px-6 rounded-2xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-700/25 cursor-pointer"
                >
                  <FaWhatsapp className="text-lg" />
                  <span>
                    {cleanWa
                      ? "Kirim Rincian ke WhatsApp Sekarang"
                      : "Lanjutkan ke Form Kontak Resmi"}
                  </span>
                </button>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}
    </section>
  );
}
