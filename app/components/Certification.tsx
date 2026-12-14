"use client";

import { useState, useEffect } from "react";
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
  const [selectedCert, setSelectedCert] = useState<CertRow | null>(null);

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

  return (
    <section id="certifications" className="scroll-mt-32">
      <div className="text-center max-w-2xl mx-auto mb-10 md:mb-12">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-blue-400 mb-2">
          Validasi Kompetensi Resmi
        </p>
        <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
          Sertifikasi &amp; Penghargaan
        </h2>
      </div>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
          Belum ada data sertifikasi di database.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {paginated.map((cert) => {
              const style = ACCENT_STYLES[cert.accent] ?? ACCENT_STYLES.blue;
              return (
                <div
                  key={cert.id}
                  className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 shadow-lg hover:shadow-xl transition-all flex flex-col sm:flex-row gap-5 items-start"
                >
                  <div
                    className={`w-13 h-13 rounded-2xl flex items-center justify-center shrink-0 ${style.iconBox}`}
                  >
                    <Award className="w-6 h-6" />
                  </div>

                  <div className="flex-1">
                    <span className={`text-xs font-bold ${style.badge}`}>
                      {cert.issuer} • {cert.issuedYear}
                    </span>
                    <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white mt-1 mb-2">
                      {cert.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                      {cert.description}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSelectedCert(cert)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Pratinjau Dokumen Sertifikat</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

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
              className="relative max-w-4xl w-full rounded-3xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    {selectedCert.title}
                  </h4>
                  <p className="text-xs text-slate-500">
                    {selectedCert.issuer} ({selectedCert.issuedYear})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCert(null)}
                  className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                  aria-label="Tutup pratinjau"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="relative w-full aspect-16/10 bg-slate-100 dark:bg-slate-950">
                <Image
                  src={selectedCert.imageUrl}
                  alt={selectedCert.title}
                  fill
                  className="object-contain"
                  unoptimized
                />
              </div>
            </div>
          </div>
        </ModalPortal>
      )}
    </section>
  );
}
