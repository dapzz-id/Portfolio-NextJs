"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { FaGithub } from "react-icons/fa";
import { ExternalLink, TrendingUp, ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import InteractiveCard from "./ui/InteractiveCard";
import ModalPortal from "./ui/ModalPortal";
import type { projects } from "@/src/db/schema";

type ProjectRow = typeof projects.$inferSelect;

interface ProjectProps {
  items: ProjectRow[];
}

const PAGE_SIZE = 4;

export default function Project({ items }: ProjectProps) {
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [page, setPage] = useState(1);
  const [previewProject, setPreviewProject] = useState<ProjectRow | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewProject(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const categories = ["ALL", ...Array.from(new Set(items.map((p) => p.category)))];
  const filtered =
    selectedCategory === "ALL" ? items : items.filter((p) => p.category === selectedCategory);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <section id="projects" className="scroll-mt-32">
      <div className="text-center max-w-3xl mx-auto mb-10 md:mb-12">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-blue-400 mb-2">
          Rekam Jejak Engineering
        </p>
        <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white mb-3">
          Studi Kasus &amp; Sistem Produksi
        </h2>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
          Bukti nyata perancangan arsitektur backend, antarmuka lintas platform, dan dampak
          efisiensi operasional.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 p-12 text-center text-sm text-slate-500">
          Belum ada proyek yang dipublikasikan.
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => {
                    setSelectedCategory(cat);
                    setPage(1);
                  }}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                      : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-blue-400"
                  }`}
                >
                  {cat === "ALL" ? `Semua (${items.length})` : cat}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            {paginated.map((p, idx) => (
              <InteractiveCard key={p.id} delay={idx * 0.06} gradient={p.gradient}>
                <div className="flex flex-col h-full justify-between">
                  <div>
                    {p.thumbnailUrl && (
                      <button
                        type="button"
                        onClick={() => setPreviewProject(p)}
                        aria-label={`Perbesar pratinjau ${p.title}`}
                        className="group/thumb relative block w-full aspect-16/9 rounded-2xl overflow-hidden mb-5 border border-slate-200/80 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 cursor-zoom-in"
                      >
                        <Image
                          src={p.thumbnailUrl}
                          alt={p.title}
                          fill
                          sizes="(max-width: 768px) 100vw, 50vw"
                          className="object-cover transition-transform duration-300 group-hover/thumb:scale-[1.03]"
                        />
                        <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-slate-950/75 px-3 py-1 text-[11px] font-semibold text-white opacity-0 transition-opacity duration-200 group-hover/thumb:opacity-100">
                          <ZoomIn className="size-3.5" />
                          Perbesar
                        </span>
                      </button>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <span
                        className={`text-xs font-bold uppercase tracking-wider bg-linear-to-r ${p.gradient} text-transparent bg-clip-text`}
                      >
                        {p.category}
                      </span>

                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          p.status === "PRODUCTION"
                            ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60"
                            : "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60"
                        }`}
                      >
                        {p.status === "PRODUCTION" ? "Production Ready" : "Active Development"}
                      </span>
                    </div>

                    <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-3">
                      {p.title}
                    </h3>

                    <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                      {p.summary}
                    </p>

                    {p.impactMetric && (
                      <div className="mb-5 p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900/50 flex items-start gap-2.5">
                        <TrendingUp className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                        <p className="text-xs font-semibold text-blue-900 dark:text-blue-200">
                          {p.impactMetric}
                        </p>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1.5 mb-6">
                      {p.techStack.map((tech) => (
                        <span
                          key={tech}
                          className="text-xs font-mono px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-200/80 dark:border-slate-800">
                    {p.githubUrl && (
                      <a
                        href={p.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Kode Sumber ${p.title}`}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 transition-colors"
                      >
                        <FaGithub className="text-base" />
                        <span>Kode Sumber</span>
                      </a>
                    )}

                    {p.liveDemoUrl && (
                      <a
                        href={p.liveDemoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Lihat Live Sistem ${p.title}`}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs sm:text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>Lihat Live Sistem</span>
                      </a>
                    )}
                  </div>
                </div>
              </InteractiveCard>
            ))}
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

      {previewProject?.thumbnailUrl && (
        <ModalPortal>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Pratinjau ${previewProject.title}`}
            className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md"
            onClick={() => setPreviewProject(null)}
          >
            <div
              className="relative max-w-4xl w-full rounded-3xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    {previewProject.title}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {previewProject.category}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewProject(null)}
                  className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                  aria-label="Tutup pratinjau"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="relative w-full aspect-16/10 bg-slate-100 dark:bg-slate-950">
                <Image
                  src={previewProject.thumbnailUrl}
                  alt={previewProject.title}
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
