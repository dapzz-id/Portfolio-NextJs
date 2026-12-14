"use client";

import { useRef, useState, type CSSProperties } from "react";
import {
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  MapPin,
} from "lucide-react";
import type { workExperiences } from "@/src/db/schema";
import {
  EMPLOYMENT_TYPE_BADGE_CLASSES,
  EMPLOYMENT_TYPE_LABELS,
  type EmploymentType,
} from "@/src/lib/experience-options";
import {
  JourneyCardFlowFooter,
  JourneyFlowConnector,
  JourneyHorizontalBridge,
  JourneyLogoBox,
  useJourneyReveal,
} from "./ui/JourneyFlow";

type WorkExperienceRow = typeof workExperiences.$inferSelect;

const PAGE_SIZE = 2;

function getExperienceFlowCopy(items: WorkExperienceRow[], fromIndex: number) {
  const curr = items[fromIndex];
  const next = items[fromIndex + 1];
  const hasPriorActive = items.slice(0, fromIndex).some((entry) => entry.isCurrent);

  let verb = "Berlanjut ke";
  if (curr.isCurrent && next.isCurrent) {
    verb = "Aktif juga di";
  } else if (curr.isCurrent && !next.isCurrent) {
    verb = "Pernah berperan juga di";
  } else if (!curr.isCurrent && next.isCurrent) {
    verb = hasPriorActive ? "Beralih & aktif juga di" : "Saat ini aktif di";
  }

  return {
    verb,
    nextTarget: `${next.companyName} (${next.roleTitle})`,
  };
}

export default function WorkExperience({ items }: { items: WorkExperienceRow[] }) {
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
    exp: WorkExperienceRow,
    localIndex: number,
    horizontalFlow?: { verb: string; nextTarget: string },
  ) {
    const empType = exp.employmentType as EmploymentType;
    const typeLabel = EMPLOYMENT_TYPE_LABELS[empType] ?? exp.employmentType;
    const typeBadgeClass =
      EMPLOYMENT_TYPE_BADGE_CLASSES[empType] ??
      "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700";

    const isExpanded = Boolean(expandedIds[exp.id]);
    const hasCollapsibleContent =
      exp.highlights.length > 0 || exp.summary.length > 140 || exp.techStack.length > 4;
    const hiddenTechCount = Math.max(0, exp.techStack.length - 4);

    return (
      <article
        key={exp.id}
        data-journey-step
        style={{ "--reveal-delay": `${localIndex * 70}ms` } as CSSProperties}
        className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-500/5 dark:hover:border-blue-700/80"
      >
        <div
          className={`h-1 w-full bg-gradient-to-r ${
            exp.isCurrent
              ? "from-emerald-500 via-teal-500 to-sky-500"
              : "from-blue-600 via-indigo-500 to-sky-500"
          }`}
        />

        <div className="flex flex-1 flex-col p-4 sm:p-7 space-y-3">
          {/* Header Row: Logo stays inline on mobile */}
          <div className="flex items-start gap-3.5 sm:gap-4">
            <JourneyLogoBox
              logoUrl={exp.logoUrl}
              alt={`Logo ${exp.companyName}`}
              fallbackIcon={<Briefcase className="size-5 sm:size-6" />}
              toneClass={
                exp.isCurrent
                  ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/70"
                  : "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800/70"
              }
            />

            <div className="min-w-0 flex-1">
              <div className="mb-1 flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] sm:text-[11px] font-semibold ${typeBadgeClass}`}
                >
                  {typeLabel}
                </span>
                {exp.isCurrent && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    <span className="size-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 animate-pulse" />
                    Saat Ini
                  </span>
                )}
              </div>

              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base sm:text-xl font-bold leading-snug text-slate-900 dark:text-white">
                  {exp.roleTitle}
                </h3>
                {exp.companyUrl && (
                  <a
                    href={exp.companyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Kunjungi situs ${exp.companyName}`}
                    className="inline-flex size-7 sm:size-8 shrink-0 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 text-slate-600 hover:text-blue-700 hover:border-blue-300 dark:text-slate-400 dark:hover:text-blue-400 transition"
                  >
                    <ExternalLink className="size-3.5" />
                  </a>
                )}
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="size-3.5 sm:size-4 text-blue-700 dark:text-blue-400 shrink-0" />
                  {exp.companyName}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400">
                  <MapPin className="size-3 sm:size-3.5 shrink-0" />
                  {exp.location}
                </span>
              </div>

              <div className="mt-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/80 px-2.5 py-0.5 text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <Calendar className="size-3 text-slate-500 dark:text-slate-400" />
                  {exp.period}
                </span>
              </div>
            </div>
          </div>

          <p
            className={`text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400 ${
              isExpanded ? "" : "max-lg:line-clamp-2"
            }`}
          >
            {exp.summary}
          </p>

          {exp.highlights.length > 0 && (
            <ul
              className={`space-y-1.5 border-t border-slate-100 dark:border-slate-800/80 pt-3 ${
                isExpanded ? "block" : "hidden lg:block"
              }`}
            >
              {exp.highlights.map((point, idx) => (
                <li
                  key={`${exp.id}-hl-${idx}`}
                  className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300"
                >
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          )}

          {exp.techStack.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {exp.techStack.map((tech, idx) => (
                <span
                  key={`${exp.id}-tech-${idx}`}
                  className={`rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[11px] sm:text-xs font-medium text-slate-700 dark:text-slate-300 ${
                    !isExpanded && idx >= 4 ? "hidden lg:inline-flex" : ""
                  }`}
                >
                  {tech}
                </span>
              ))}
              {!isExpanded && hiddenTechCount > 0 && (
                <span className="lg:hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  +{hiddenTechCount}
                </span>
              )}
            </div>
          )}

          {hasCollapsibleContent && (
            <button
              type="button"
              onClick={() => toggleExpand(exp.id)}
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
                  <span>
                    {exp.highlights.length > 0
                      ? `Lihat rincian lengkap (${exp.highlights.length} poin)`
                      : "Baca selengkapnya"}
                  </span>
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
  const pairFlow = leftItem && rightItem ? getExperienceFlowCopy(items, startIndex) : null;
  const lastVisibleGlobalIndex = startIndex + slice.length - 1;
  const nextPageFlow = items[lastVisibleGlobalIndex + 1]
    ? getExperienceFlowCopy(items, lastVisibleGlobalIndex)
    : null;

  return (
    <section id="experience" className="scroll-mt-32">
      <div className="mx-auto max-w-3xl text-center mb-8 md:mb-12">
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-blue-700 dark:text-blue-400">
          Rekam Jejak Profesional
        </p>
        <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white md:text-4xl">
          Pengalaman Kerja
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
          Perjalanan karier dan kontribusi nyata pada proyek full-time, kontrak, magang, part-time, serta freelance.
        </p>
      </div>

      {items.length === 0 ? (
        <p className="mx-auto max-w-4xl rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-600 dark:text-slate-400">
          Pengalaman kerja belum ditambahkan di dashboard admin.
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
                    accentClass="via-indigo-600 dark:via-indigo-400"
                  />
                </div>
              )}
              <JourneyHorizontalBridge accentClass="via-indigo-600 dark:via-indigo-400" />
              {renderCard(rightItem, 1)}
            </div>
          )}

          {nextPageFlow && (
            <JourneyFlowConnector
              centered
              verb={nextPageFlow.verb}
              nextTarget={nextPageFlow.nextTarget}
              accentClass="via-indigo-600 dark:via-indigo-400"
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
