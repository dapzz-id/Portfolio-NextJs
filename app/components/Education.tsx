"use client";

import { useRef, useState, type CSSProperties } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, GraduationCap } from "lucide-react";
import type { educations } from "@/src/db/schema";
import {
  JourneyCardFlowFooter,
  JourneyFlowConnector,
  JourneyHorizontalBridge,
  JourneyLogoBox,
  useJourneyReveal,
} from "./ui/JourneyFlow";

type EducationRow = typeof educations.$inferSelect;

const PAGE_SIZE = 2;

function getEducationFlowCopy(items: EducationRow[], fromIndex: number) {
  const curr = items[fromIndex];
  const next = items[fromIndex + 1];
  const hasPriorActive = items.slice(0, fromIndex).some((entry) => entry.isCurrent);

  let verb = "Melanjutkan ke";
  if (curr.isCurrent && next.isCurrent) {
    verb = "Menempuh studi juga di";
  } else if (curr.isCurrent && !next.isCurrent) {
    verb = "Pernah menempuh studi di";
  } else if (!curr.isCurrent && next.isCurrent) {
    verb = hasPriorActive ? "Melanjutkan & aktif juga di" : "Melanjutkan & kini aktif di";
  }

  return {
    verb,
    nextTarget: next.institution,
  };
}

export default function Education({ items }: { items: EducationRow[] }) {
  const [page, setPage] = useState(1);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const touchStartX = useRef<number | null>(null);

  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const slice = items.slice(startIndex, startIndex + PAGE_SIZE);
  const containerRef = useJourneyReveal(safePage);

  function toggleExpand(id: string) {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function renderCard(
    edu: EducationRow,
    localIndex: number,
    horizontalFlow?: { verb: string; nextTarget: string },
  ) {
    const isExpanded = Boolean(expandedIds[edu.id]);
    const hasCollapsibleContent = edu.description.length > 140;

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

        <div className="flex flex-1 flex-col p-4 sm:p-7 space-y-3">
          {/* Header Row: Logo stays inline on mobile */}
          <div className="flex items-start gap-3.5 sm:gap-4">
            <JourneyLogoBox
              logoUrl={edu.logoUrl}
              alt={`Logo ${edu.institution}`}
              fallbackIcon={<GraduationCap className="size-5 sm:size-7" />}
              toneClass={
                edu.isCurrent
                  ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/70"
                  : "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800/70"
              }
            />

            <div className="min-w-0 flex-1">
              {edu.isCurrent && (
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    <span className="size-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 animate-pulse" />
                    Sedang Ditempuh
                  </span>
                </div>
              )}

              <p className="text-xs sm:text-sm font-semibold text-blue-700 dark:text-blue-400">
                {edu.highlight}
              </p>

              <h3 className="text-base sm:text-xl font-bold leading-snug text-slate-900 dark:text-white">
                {edu.institution}
              </h3>

              <div className="mt-2">
                <span className="inline-block rounded-full border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/80 px-2.5 py-0.5 text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {edu.period}
                </span>
              </div>
            </div>
          </div>

          <p
            className={`text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400 ${
              isExpanded ? "" : "max-lg:line-clamp-2"
            }`}
          >
            {edu.description}
          </p>

          {hasCollapsibleContent && (
            <button
              type="button"
              onClick={() => toggleExpand(edu.id)}
              aria-expanded={isExpanded}
              className="lg:hidden inline-flex items-center gap-1.5 self-start rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300 transition cursor-pointer"
            >
              {isExpanded ? (
                <>
                  <ChevronUp className="size-3.5" />
                  <span>Ringkas tampilan</span>
                </>
              ) : (
                <>
                  <ChevronDown className="size-3.5" />
                  <span>Baca selengkapnya</span>
                </>
              )}
            </button>
          )}

          {horizontalFlow && (
            <JourneyCardFlowFooter
              verb={horizontalFlow.verb}
              nextTarget={horizontalFlow.nextTarget}
            />
          )}
        </div>
      </article>
    );
  }

  const leftItem = slice[0];
  const rightItem = slice[1];
  const pairFlow = leftItem && rightItem ? getEducationFlowCopy(items, startIndex) : null;
  const lastVisibleGlobalIndex = startIndex + slice.length - 1;
  const nextPageFlow = items[lastVisibleGlobalIndex + 1]
    ? getEducationFlowCopy(items, lastVisibleGlobalIndex)
    : null;

  return (
    <section id="education" className="scroll-mt-32">
      <div className="mx-auto max-w-3xl text-center mb-8 md:mb-12">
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
      ) : (
        <div
          ref={containerRef}
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (totalPages <= 1) return;
            const startX = touchStartX.current;
            const endX = e.changedTouches[0]?.clientX ?? null;
            touchStartX.current = null;
            if (startX === null || endX === null) return;
            const delta = endX - startX;
            if (Math.abs(delta) < 48) return;
            if (delta < 0 && safePage < totalPages) setPage(safePage + 1);
            else if (delta > 0 && safePage > 1) setPage(safePage - 1);
          }}
        >
          {slice.length === 1 ? (
            <div className="mx-auto max-w-4xl">
              {renderCard(leftItem, 0)}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_2.75rem_minmax(0,1fr)] lg:items-stretch">
              {renderCard(leftItem, 0, pairFlow ?? undefined)}
              {pairFlow && (
                <div className="lg:hidden">
                  <JourneyFlowConnector
                    verb={pairFlow.verb}
                    nextTarget={pairFlow.nextTarget}
                    accentClass="via-blue-600 dark:via-blue-400"
                  />
                </div>
              )}
              <JourneyHorizontalBridge accentClass="via-blue-600 dark:via-blue-400" />
              {renderCard(rightItem, 1)}
            </div>
          )}

          {nextPageFlow && (
            <JourneyFlowConnector
              centered
              verb={nextPageFlow.verb}
              nextTarget={nextPageFlow.nextTarget}
              accentClass="via-blue-600 dark:via-blue-400"
              onClick={() => setPage(safePage + 1)}
            />
          )}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={safePage === 1}
            className="flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="size-4" /> Sebelumnya
          </button>
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 tabular-nums">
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
