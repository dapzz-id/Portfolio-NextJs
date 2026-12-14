"use client";

import { useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, GraduationCap } from "lucide-react";
import type { educations } from "@/src/db/schema";
import {
  JourneyCardFlowFooter,
  JourneyFlowConnector,
  JourneyHorizontalBridge,
  JourneyLogoBox,
  useJourneyReveal,
} from "./ui/JourneyFlow";

type EducationRow = typeof educations.$inferSelect;

const PAGE_SIZE = 4;

function pairRows<T>(list: T[]): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < list.length; i += 2) {
    rows.push(list.slice(i, i + 2));
  }
  return rows;
}

export default function Education({ items }: { items: EducationRow[] }) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const slice = items.slice(startIndex, startIndex + PAGE_SIZE);
  const containerRef = useJourneyReveal(safePage);

  function renderCard(
    edu: EducationRow,
    localIndex: number,
    horizontalNextTarget?: string,
  ) {
    return (
      <article
        key={edu.id}
        data-journey-step
        style={{ "--reveal-delay": `${localIndex * 70}ms` } as CSSProperties}
        className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-500/5 dark:hover:border-blue-700/80"
      >
        <div
          className={`h-1 w-full bg-gradient-to-r ${
            edu.isCurrent
              ? "from-emerald-500 via-teal-500 to-sky-500"
              : "from-blue-600 via-sky-500 to-indigo-500"
          }`}
        />

        <div className="flex flex-1 flex-col p-6 sm:p-7">
          <div className="flex flex-1 flex-col gap-4 sm:flex-row sm:items-start">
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

            <div className="min-w-0 flex-1 flex flex-col space-y-2.5">
              <div className="flex flex-wrap items-start justify-between gap-2.5">
                <div className="min-w-0">
                  {edu.isCurrent && (
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                        <span className="size-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 animate-pulse" />
                        Sedang Ditempuh
                      </span>
                    </div>
                  )}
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

              {horizontalNextTarget && (
                <JourneyCardFlowFooter
                  verb="Melanjutkan ke"
                  nextTarget={horizontalNextTarget}
                />
              )}
            </div>
          </div>
        </div>
      </article>
    );
  }

  const rows = pairRows(slice);

  return (
    <section id="education" className="scroll-mt-32">
      <div className="mx-auto max-w-3xl text-center mb-10 md:mb-12">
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
        <p className="mx-auto max-w-4xl rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-600 dark:text-slate-400">
          Data pendidikan belum ditambahkan di dashboard admin.
        </p>
      ) : slice.length === 1 ? (
        <div ref={containerRef} className="mx-auto max-w-4xl">
          {renderCard(slice[0], 0)}
          {items[startIndex + 1] && (
            <JourneyFlowConnector
              centered
              verb="Melanjutkan ke"
              nextTarget={items[startIndex + 1].institution}
              accentClass="via-blue-600 dark:via-blue-400"
            />
          )}
        </div>
      ) : (
        <div ref={containerRef} className="space-y-1">
          {rows.map((row, rowIndex) => {
            const left = row[0];
            const right = row[1];
            const rowEndGlobalIndex = startIndex + rowIndex * 2 + row.length - 1;
            const nextRowTarget = items[rowEndGlobalIndex + 1];

            return (
              <div key={left.id}>
                {right ? (
                  <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_2.75rem_minmax(0,1fr)] lg:items-stretch">
                    {renderCard(left, rowIndex * 2, right.institution)}
                    <div className="lg:hidden">
                      <JourneyFlowConnector
                        verb="Melanjutkan ke"
                        nextTarget={right.institution}
                        accentClass="via-blue-600 dark:via-blue-400"
                      />
                    </div>
                    <JourneyHorizontalBridge accentClass="via-blue-600 dark:via-blue-400" />
                    {renderCard(right, rowIndex * 2 + 1)}
                  </div>
                ) : (
                  <div className="mx-auto w-full lg:max-w-[calc(50%-1.375rem)]">
                    {renderCard(left, rowIndex * 2)}
                  </div>
                )}

                {nextRowTarget && (
                  <JourneyFlowConnector
                    centered
                    verb="Melanjutkan ke"
                    nextTarget={nextRowTarget.institution}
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
    </section>
  );
}
