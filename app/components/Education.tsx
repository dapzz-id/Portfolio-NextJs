"use client";

import { useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, GraduationCap } from "lucide-react";
import type { educations } from "@/src/db/schema";
import {
  JourneyFlowConnector,
  JourneyLogoBox,
  useJourneyReveal,
} from "./ui/JourneyFlow";

type EducationRow = typeof educations.$inferSelect;

const PAGE_SIZE = 5;

export default function Education({ items }: { items: EducationRow[] }) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const slice = items.slice(startIndex, startIndex + PAGE_SIZE);
  const containerRef = useJourneyReveal(safePage);

  return (
    <section id="education" className="relative z-10 w-full py-20 lg:py-28">
      <div className="mx-auto max-w-4xl px-6">
        <div className="mb-14 text-center">
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-blue-700 dark:text-blue-400">
            Fondasi Akademik
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white md:text-4xl">
            Riwayat Pendidikan
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            Alur perjalanan akademik dari fondasi awal hingga spesialisasi rekayasa perangkat lunak saat ini.
          </p>
        </div>

        {items.length === 0 ? (
          <p className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-600 dark:text-slate-400">
            Data pendidikan belum ditambahkan di dashboard admin.
          </p>
        ) : (
          <div ref={containerRef} className="space-y-0">
            {slice.map((edu, index) => {
              const globalIndex = startIndex + index;
              const stepLabel = `Tahap ${String(globalIndex + 1).padStart(2, "0")}`;
              const nextEdu = items[globalIndex + 1];

              return (
                <div key={edu.id}>
                  <article
                    data-journey-step
                    style={{ "--reveal-delay": `${index * 70}ms` } as CSSProperties}
                    className="group relative overflow-hidden rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-500/5 dark:hover:border-blue-700/80"
                  >
                    <div
                      className={`h-1 w-full bg-gradient-to-r ${
                        edu.isCurrent
                          ? "from-emerald-500 via-teal-500 to-sky-500"
                          : "from-blue-600 via-sky-500 to-indigo-500"
                      }`}
                    />

                    <div className="p-6 sm:p-8">
                      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                        <JourneyLogoBox
                          logoUrl={edu.logoUrl}
                          alt={`Logo ${edu.institution}`}
                          fallbackIcon={<GraduationCap className="size-6 sm:size-7" />}
                          toneClass={
                            edu.isCurrent
                              ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/70"
                              : "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800/70"
                          }
                        />

                        <div className="min-w-0 flex-1 space-y-2.5">
                          <div className="flex flex-wrap items-start justify-between gap-2.5">
                            <div className="min-w-0">
                              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                                <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-slate-700 dark:text-slate-300">
                                  {stepLabel}
                                </span>
                                {edu.isCurrent && (
                                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                    <span className="size-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 animate-pulse" />
                                    Sedang Ditempuh
                                  </span>
                                )}
                              </div>
                              <p className="text-sm font-semibold text-blue-700 dark:text-blue-400">
                                {edu.highlight}
                              </p>
                              <h3 className="text-lg font-bold text-slate-900 dark:text-white sm:text-xl">
                                {edu.institution}
                              </h3>
                            </div>

                            <span className="shrink-0 rounded-full border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/80 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                              {edu.period}
                            </span>
                          </div>

                          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                            {edu.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  </article>

                  {nextEdu && (
                    <JourneyFlowConnector
                      verb="Melanjutkan ke"
                      nextTarget={nextEdu.institution}
                      accentClass="via-blue-600 dark:via-blue-400"
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="size-4" /> Sebelumnya
            </button>
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Halaman {safePage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition cursor-pointer disabled:cursor-not-allowed"
            >
              Berikutnya <ChevronRight className="size-4" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
