"use client";

import { useState } from "react";
import {
  BriefcaseBusiness,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MapPin,
} from "lucide-react";
import {
  EMPLOYMENT_TYPE_BADGE_CLASSES,
  EMPLOYMENT_TYPE_LABELS,
  type EmploymentType,
} from "@/src/lib/experience-options";
import type { workExperiences } from "@/src/db/schema";

type ExperienceRow = typeof workExperiences.$inferSelect;

const PAGE_SIZE = 5;

export default function WorkExperience({ items }: { items: ExperienceRow[] }) {
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = items.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <section id="experience" className="scroll-mt-32">
      <div className="text-center max-w-3xl mx-auto mb-10 md:mb-12">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-700 dark:text-blue-400 mb-2">
          Jejak Karier Profesional
        </p>
        <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white mb-3">
          Pengalaman Kerja
        </h2>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
          Rekam jejak kontribusi nyata dalam membangun, mengelola, dan mengembangkan sistem
          perangkat lunak di berbagai skema kerja.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="max-w-4xl mx-auto rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 p-10 text-center text-sm text-slate-600 dark:text-slate-400">
          Belum ada riwayat pengalaman kerja yang ditampilkan.
        </div>
      ) : (
        <>
          <div className="max-w-5xl mx-auto relative">
            <div
              aria-hidden="true"
              className="hidden sm:block absolute left-7 top-4 bottom-4 w-px bg-slate-200 dark:bg-slate-800"
            />

            <div className="space-y-6">
              {paginated.map((exp) => {
                const empType = exp.employmentType as EmploymentType;
                const badgeLabel = EMPLOYMENT_TYPE_LABELS[empType] ?? exp.employmentType;
                const badgeClass =
                  EMPLOYMENT_TYPE_BADGE_CLASSES[empType] ?? EMPLOYMENT_TYPE_BADGE_CLASSES.FULL_TIME;

                return (
                  <article key={exp.id} className="relative sm:pl-18">
                    <div
                      aria-hidden="true"
                      className={`hidden sm:flex absolute left-3 top-7 size-8 rounded-xl items-center justify-center border shadow-sm ${
                        exp.isCurrent
                          ? "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/70 dark:border-emerald-800 dark:text-emerald-400"
                          : "bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950/70 dark:border-blue-800 dark:text-blue-400"
                      }`}
                    >
                      <BriefcaseBusiness className="w-4 h-4" />
                    </div>

                    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-lg hover:shadow-xl transition-shadow duration-300">
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 mb-4">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${badgeClass}`}
                            >
                              {badgeLabel}
                            </span>
                            {exp.isCurrent && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-900 border border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800/70">
                                <span className="size-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                                Saat Ini
                              </span>
                            )}
                          </div>

                          <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                            {exp.roleTitle}
                          </h3>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold text-slate-700 dark:text-slate-300">
                            {exp.companyUrl ? (
                              <a
                                href={exp.companyUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Kunjungi situs ${exp.companyName}`}
                                className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline"
                              >
                                <span>{exp.companyName}</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            ) : (
                              <span>{exp.companyName}</span>
                            )}

                            <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400">
                              <MapPin className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                              {exp.location}
                            </span>
                          </div>
                        </div>

                        <div className="inline-flex items-center gap-1.5 self-start px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-mono font-semibold text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 shrink-0">
                          <Calendar className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                          <span>{exp.period}</span>
                        </div>
                      </div>

                      <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                        {exp.summary}
                      </p>

                      {exp.highlights.length > 0 && (
                        <ul className="space-y-2 mb-5">
                          {exp.highlights.map((point, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300"
                            >
                              <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                              <span>{point}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {exp.techStack.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-4 border-t border-slate-200/80 dark:border-slate-800">
                          {exp.techStack.map((tech) => (
                            <span
                              key={tech}
                              className="text-xs font-mono px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-8">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage === 1}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Sebelumnya
              </button>
              <span className="text-xs font-mono text-slate-600 dark:text-slate-400">
                Halaman {safePage} / {totalPages}
              </span>
              <button
                type="button"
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
    </section>
  );
}
