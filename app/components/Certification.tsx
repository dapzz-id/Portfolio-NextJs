"use client";

import { useRef, useState, useEffect } from "react";
import Image from "next/image";
import { Award, Eye, X, ChevronLeft, ChevronRight } from "lucide-react";
import ModalPortal from "./ui/ModalPortal";
import type { certifications } from "@/src/db/schema";

type CertRow = typeof certifications.$inferSelect;

const ACCENT_STYLES: Record<string, { iconBox: string; badge: string }> = {
  emerald: {
    iconBox: "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400",
    badge: "text-emerald-700 dark:text-emerald-400",
  },
  blue: {
    iconBox: "bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400",
    badge: "text-blue-700 dark:text-blue-400",
  },
  teal: {
    iconBox: "bg-teal-100 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400",
    badge: "text-teal-700 dark:text-teal-400",
  },
  orange: {
    iconBox: "bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400",
    badge: "text-amber-700 dark:text-amber-400",
  },
  indigo: {
    iconBox: "bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400",
    badge: "text-indigo-700 dark:text-indigo-400",
  },
  rose: {
    iconBox: "bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400",
    badge: "text-rose-700 dark:text-rose-400",
  },
};

const PAGE_SIZE = 4;

export default function Certification({ items }: { items: CertRow[] }) {
  const [page, setPage] = useState(1);
  const [mobileIndex, setMobileIndex] = useState(0);
  const [selectedCert, setSelectedCert] = useState<CertRow | null>(null);
  const mobileTrackRef = useRef<HTMLDivElement | null>(null);
  const mobileCardRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedCert(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = items.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const safeMobileIndex = Math.min(mobileIndex, Math.max(0, items.length - 1));

  const scrollToCert = (index: number) => {
    const clamped = Math.max(0, Math.min(index, items.length - 1));
    setMobileIndex(clamped);
    mobileCardRefs.current[clamped]?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  };

  const handleMobileScroll = () => {
    const track = mobileTrackRef.current;
    if (!track || items.length <= 1) return;
    const center = track.scrollLeft + track.clientWidth / 2;
    let closest = 0;
    let closestDist = Number.POSITIVE_INFINITY;
    for (let i = 0; i < items.length; i++) {
      const card = mobileCardRefs.current[i];
      if (!card) continue;
      const cardCenter = card.offsetLeft + card.offsetWidth / 2;
      const dist = Math.abs(center - cardCenter);
      if (dist < closestDist) {
        closestDist = dist;
        closest = i;
      }
    }
    if (closest !== mobileIndex) {
      setMobileIndex(closest);
    }
  };

  const renderCard = (cert: CertRow) => {
    const style = ACCENT_STYLES[cert.accent] ?? ACCENT_STYLES.blue;
    return (
      <div className="h-full rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-7 shadow-lg hover:shadow-xl transition-all flex flex-row gap-3.5 sm:gap-5 items-start">
        <div
          className={`size-11 sm:size-13 rounded-2xl flex items-center justify-center shrink-0 ${style.iconBox}`}
        >
          <Award className="w-5 h-5 sm:w-6 sm:h-6" />
        </div>

        <div className="min-w-0 flex-1 flex flex-col h-full">
          <span className={`text-[11px] sm:text-xs font-bold ${style.badge}`}>
            {cert.issuer} • {cert.issuedYear}
          </span>
          <h3 className="text-base sm:text-xl font-extrabold text-slate-900 dark:text-white mt-0.5 sm:mt-1 mb-1.5 sm:mb-2 leading-snug">
            {cert.title}
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-3.5 sm:mb-4 max-sm:line-clamp-2 flex-1">
            {cert.description}
          </p>
          <button
            type="button"
            onClick={() => setSelectedCert(cert)}
            className="self-start inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <Eye className="w-4 h-4 shrink-0" />
            <span className="sm:hidden">Lihat Sertifikat</span>
            <span className="hidden sm:inline">Pratinjau Dokumen Sertifikat</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <section id="certifications" className="scroll-mt-32">
      <div className="text-center max-w-2xl mx-auto mb-6 md:mb-12">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-blue-400 mb-2">
          Validasi Kompetensi Resmi
        </p>
        <h2 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white">
          Sertifikasi &amp; Penghargaan
        </h2>
      </div>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
          Belum ada data sertifikasi di database.
        </div>
      ) : (
        <>
          {/* Mobile Horizontal Snap Carousel */}
          <div className="md:hidden">
            {items.length === 1 ? (
              <div className="flex justify-center">
                <div className="w-full max-w-[23rem] mx-auto">{renderCard(items[0])}</div>
              </div>
            ) : (
              <div
                ref={mobileTrackRef}
                onScroll={handleMobileScroll}
                className="flex overflow-x-auto snap-x snap-mandatory gap-3.5 pb-2 -mx-4 px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {items.map((cert, index) => (
                  <div
                    key={cert.id}
                    ref={(el) => {
                      mobileCardRefs.current[index] = el;
                    }}
                    className="w-[84vw] max-w-[20.5rem] shrink-0 snap-center"
                  >
                    {renderCard(cert)}
                  </div>
                ))}
              </div>
            )}

            {items.length > 1 && (
              <div className="mt-3 flex items-center gap-3">
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => scrollToCert(safeMobileIndex - 1)}
                    disabled={safeMobileIndex === 0}
                    aria-label="Sertifikat sebelumnya"
                    className="grid size-9 place-items-center rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToCert(safeMobileIndex + 1)}
                    disabled={safeMobileIndex >= items.length - 1}
                    aria-label="Sertifikat berikutnya"
                    className="grid size-9 place-items-center rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>

                <div className="flex-1 h-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-600 dark:bg-blue-400 transition-all duration-300"
                    style={{ width: `${((safeMobileIndex + 1) / items.length) * 100}%` }}
                  />
                </div>

                <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-slate-600 dark:text-slate-300">
                  {String(safeMobileIndex + 1).padStart(2, "0")}
                  <span className="text-slate-400"> / {String(items.length).padStart(2, "0")}</span>
                </span>
              </div>
            )}
          </div>

          {/* Desktop Paginated 2-Column Grid */}
          <div className="hidden md:block">
            {paginated.length === 1 ? (
              <div className="max-w-xl mx-auto">{renderCard(paginated[0])}</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {paginated.map((cert) => (
                  <div key={cert.id}>{renderCard(cert)}</div>
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-3 mt-8">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage === 1}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Sebelumnya
                </button>
                <span className="text-xs font-mono text-slate-500">
                  Halaman {safePage} / {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage === totalPages}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Berikutnya
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {selectedCert && (
        <ModalPortal>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Pratinjau ${selectedCert.title}`}
            className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md"
            onClick={() => setSelectedCert(null)}
          >
            <div
              className="relative max-w-4xl w-full max-h-[90dvh] flex flex-col rounded-3xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 dark:border-slate-800">
                <div className="min-w-0">
                  <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                    {selectedCert.title}
                  </h4>
                  <p className="text-xs text-slate-500">
                    {selectedCert.issuer} ({selectedCert.issuedYear})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCert(null)}
                  className="shrink-0 p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                  aria-label="Tutup pratinjau"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="relative w-full aspect-16/10 bg-slate-100 dark:bg-slate-950 shrink-0">
                <Image
                  src={selectedCert.imageUrl}
                  alt={selectedCert.title}
                  fill
                  className="object-contain"
                  unoptimized
                />
              </div>
              {selectedCert.description && (
                <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 overflow-y-auto">
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {selectedCert.description}
                  </p>
                </div>
              )}
            </div>
          </div>
        </ModalPortal>
      )}
    </section>
  );
}
