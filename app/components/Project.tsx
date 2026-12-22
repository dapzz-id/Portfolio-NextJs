"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { FaGithub } from "react-icons/fa";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Layers,
  RotateCcw,
  TrendingUp,
  X,
  ZoomIn,
} from "lucide-react";
import type { projects } from "@/src/db/schema";
import ModalPortal from "./ui/ModalPortal";

type ProjectRow = typeof projects.$inferSelect;

interface ProjectProps {
  items: ProjectRow[];
}

const PAGE_SIZE = 2;

export default function Project({ items }: ProjectProps) {
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [page, setPage] = useState(1);
  const [direction, setDirection] = useState<"next" | "prev">("next");
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(null);
  const [previewProject, setPreviewProject] = useState<ProjectRow | null>(null);
  const touchStartX = useRef<number | null>(null);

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

  const activeProject =
    paginated.find((p) => p.id === selectedProjectId) ?? paginated[0] ?? null;

  function selectCategory(cat: string) {
    setSelectedCategory(cat);
    setDirection("next");
    setPage(1);
    setSelectedProjectId(null);
  }

  function goToPage(targetPage: number, dir: "next" | "prev") {
    const nextFiltered = filtered.slice((targetPage - 1) * PAGE_SIZE, targetPage * PAGE_SIZE);
    setDirection(dir);
    setPage(targetPage);
    setSelectedProjectId(nextFiltered[0]?.id ?? null);
  }

  function goPrevPage() {
    if (totalPages <= 1) return;
    const prevPage = safePage <= 1 ? totalPages : safePage - 1;
    goToPage(prevPage, "prev");
  }

  function goNextPage() {
    if (totalPages <= 1) return;
    const nextPage = safePage >= totalPages ? 1 : safePage + 1;
    goToPage(nextPage, "next");
  }

  return (
    <section id="projects" className="scroll-mt-32">
      <div className="text-center max-w-3xl mx-auto mb-10 md:mb-12">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-700 dark:text-blue-400 mb-2">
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
          <div className="flex items-center gap-2 overflow-x-auto pb-1 mb-6 sm:mb-8 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap sm:justify-center [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>*:first-child]:ml-auto [&>*:last-child]:mr-auto sm:[&>*:first-child]:ml-0 sm:[&>*:last-child]:mr-0">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => selectCategory(cat)}
                  className={`shrink-0 min-h-9 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                      : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-blue-400"
                  }`}
                >
                  {cat === "ALL" ? `Semua (${items.length})` : cat}
                </button>
              );
            })}
          </div>

          {activeProject && (
            <div className="relative overflow-hidden rounded-[2rem] border border-slate-200/80 dark:border-slate-800 bg-slate-950 text-white shadow-2xl">
              {/* Dynamic Stage Backdrop */}
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                {activeProject.thumbnailUrl ? (
                  <Image
                    key={`bg-${activeProject.id}`}
                    src={activeProject.thumbnailUrl}
                    alt=""
                    fill
                    sizes="100vw"
                    className="object-cover scale-105 blur-[3px] opacity-30 transition-opacity duration-500"
                  />
                ) : (
                  <div
                    className={`absolute -top-24 -right-24 size-96 rounded-full bg-linear-to-br ${activeProject.gradient} blur-3xl opacity-25`}
                  />
                )}
                <div className="absolute inset-0 bg-linear-to-br from-slate-950/95 via-slate-950/84 to-slate-950/96" />
              </div>

              {/* Split Stage Content */}
              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-8 lg:gap-10 p-5 sm:p-8 lg:p-11 items-end">
                {/* Left Column on Desktop, Below Cards on Mobile: Active Project Spotlight */}
                <div
                  key={`spot-${activeProject.id}`}
                  className="project-spotlight-anim order-2 lg:order-1 lg:col-span-5 space-y-5"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="h-0.5 w-8 rounded-full bg-sky-400" />
                    <span className="text-xs font-bold uppercase tracking-widest text-sky-300">
                      {activeProject.category}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                        activeProject.status === "PRODUCTION"
                          ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/35"
                          : "bg-amber-500/15 text-amber-300 border-amber-400/35"
                      }`}
                    >
                      {activeProject.status === "PRODUCTION"
                        ? "Production Ready"
                        : "Active Development"}
                    </span>
                  </div>

                  <h3 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-tight text-white">
                    {activeProject.title}
                  </h3>

                  <div>
                    <p
                      className={`text-sm sm:text-base text-slate-300 leading-relaxed ${
                        expandedProjectId === activeProject.id ? "" : "max-sm:line-clamp-3"
                      }`}
                    >
                      {activeProject.summary}
                    </p>
                    {activeProject.summary.length > 150 && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedProjectId((prev) =>
                            prev === activeProject.id ? null : activeProject.id,
                          )
                        }
                        aria-expanded={expandedProjectId === activeProject.id}
                        className="sm:hidden mt-1.5 text-xs font-semibold text-sky-400 hover:text-sky-300 cursor-pointer"
                      >
                        {expandedProjectId === activeProject.id ? "Ringkas" : "Baca selengkapnya"}
                      </button>
                    )}
                  </div>

                  {activeProject.impactMetric && (
                    <div className="p-3.5 rounded-2xl bg-white/8 border border-white/15 backdrop-blur-md flex items-start gap-2.5">
                      <TrendingUp className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                      <p className="text-xs font-semibold text-slate-100 leading-relaxed">
                        {activeProject.impactMetric}
                      </p>
                    </div>
                  )}

                  {activeProject.techStack.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {activeProject.techStack.map((tech, idx) => (
                        <span
                          key={tech}
                          className={`text-xs font-mono px-2.5 py-1 rounded-lg bg-white/10 text-slate-200 border border-white/15 ${
                            expandedProjectId !== activeProject.id && idx >= 4
                              ? "hidden sm:inline-flex"
                              : ""
                          }`}
                        >
                          {tech}
                        </span>
                      ))}
                      {expandedProjectId !== activeProject.id && activeProject.techStack.length > 4 && (
                        <span className="sm:hidden text-xs font-mono font-semibold px-2.5 py-1 rounded-lg bg-white/10 text-slate-300 border border-white/15">
                          +{activeProject.techStack.length - 4}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 pt-2">
                    {(activeProject.liveDemoUrl || activeProject.githubUrl) && (
                      <div className="flex w-full items-center gap-2.5 sm:contents">
                        {activeProject.liveDemoUrl && (
                          <a
                            href={activeProject.liveDemoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Lihat Live Sistem ${activeProject.title}`}
                            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap px-3 sm:px-4 py-2.5 rounded-full bg-blue-600 hover:bg-blue-500 text-xs sm:text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                            <span>Lihat Live Sistem</span>
                          </a>
                        )}

                        {activeProject.githubUrl && (
                          <a
                            href={activeProject.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Kode Sumber ${activeProject.title}`}
                            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap px-3 sm:px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/18 border border-white/20 text-xs sm:text-sm font-semibold text-white transition-colors"
                          >
                            <FaGithub className="text-sm sm:text-base shrink-0" />
                            <span>Kode Sumber</span>
                          </a>
                        )}
                      </div>
                    )}

                    {activeProject.thumbnailUrl && (
                      <button
                        type="button"
                        onClick={() => setPreviewProject(activeProject)}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border border-white/25 hover:border-white/50 hover:bg-white/10 text-xs sm:text-sm font-semibold text-slate-100 transition-colors cursor-pointer"
                      >
                        <ZoomIn className="w-4 h-4 shrink-0" />
                        <span>Perbesar Gambar</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Right Column on Desktop, Top on Mobile: 2-by-2 Interactive Card Deck & Bottom Reference Bar */}
                <div className="order-1 lg:order-2 lg:col-span-7 space-y-5 sm:space-y-6">
                  <div
                    key={`deck-${selectedCategory}-${safePage}`}
                    onTouchStart={(e) => {
                      touchStartX.current = e.touches[0]?.clientX ?? null;
                    }}
                    onTouchEnd={(e) => {
                      const startX = touchStartX.current;
                      const endX = e.changedTouches[0]?.clientX ?? null;
                      touchStartX.current = null;
                      if (startX === null || endX === null) return;
                      const delta = endX - startX;
                      if (Math.abs(delta) < 45) return;
                      if (delta < 0) goNextPage();
                      else goPrevPage();
                    }}
                    className={`${
                      paginated.length === 1 && totalPages === 1
                        ? "grid grid-cols-1 max-w-[15rem] sm:max-w-xs mx-auto"
                        : "grid grid-cols-2 gap-3 sm:gap-5"
                    } ${direction === "next" ? "project-deck-next" : "project-deck-prev"}`}
                  >
                    {paginated.map((p) => {
                      const isActive = p.id === activeProject.id;

                      return (
                        <div
                          key={p.id}
                          className={`group/card relative aspect-[4/5] sm:aspect-[3/4] rounded-2xl sm:rounded-3xl overflow-hidden border transition-all duration-300 ${
                            isActive
                              ? "border-sky-400/90 ring-2 ring-sky-400/70 shadow-2xl shadow-sky-500/20 -translate-y-1"
                              : "border-white/15 opacity-80 hover:opacity-100 hover:-translate-y-1 hover:border-white/35"
                          }`}
                        >
                          {p.thumbnailUrl ? (
                            <Image
                              src={p.thumbnailUrl}
                              alt={p.title}
                              fill
                              sizes="(max-width: 640px) 50vw, 33vw"
                              className="object-cover transition-transform duration-500 group-hover/card:scale-105"
                            />
                          ) : (
                            <div
                              className={`absolute inset-0 bg-linear-to-br ${p.gradient} opacity-75 flex items-center justify-center`}
                            >
                              <Layers className="size-10 sm:size-12 text-white/30" />
                            </div>
                          )}

                          <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-slate-950 via-slate-950/35 to-slate-950/15" />

                          {/* Full-card selection button (sibling to Zoom button to avoid nested buttons) */}
                          <button
                            type="button"
                            onClick={() => setSelectedProjectId(p.id)}
                            aria-pressed={isActive}
                            aria-label={`Tampilkan detail ${p.title}`}
                            className="absolute inset-0 z-10 cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                          />

                          {/* Top status / active indicator */}
                          <div className="pointer-events-none absolute top-2.5 left-2.5 sm:top-3.5 sm:left-3.5 z-10 flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full text-[10px] font-bold backdrop-blur-md border ${
                                isActive
                                  ? "bg-sky-500/90 text-white border-sky-300/60"
                                  : "bg-slate-950/70 text-slate-200 border-white/15"
                              }`}
                            >
                              <span className="sm:hidden">{isActive ? "Aktif" : "Pilih"}</span>
                              <span className="hidden sm:inline">
                                {isActive ? "Sedang Dipilih" : "Klik untuk Detail"}
                              </span>
                            </span>
                          </div>

                          {p.thumbnailUrl && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPreviewProject(p);
                              }}
                              aria-label={`Perbesar gambar ${p.title}`}
                              className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 z-20 inline-flex size-8 sm:size-9 items-center justify-center rounded-full bg-slate-950/75 text-white border border-white/20 backdrop-blur-md opacity-90 sm:opacity-0 sm:group-hover/card:opacity-100 hover:bg-blue-600 transition cursor-pointer"
                            >
                              <ZoomIn className="size-3.5 sm:size-4" />
                            </button>
                          )}

                          {/* Card Bottom Caption */}
                          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 p-3 sm:p-5">
                            <span className="mb-1 sm:mb-1.5 block h-0.5 w-5 sm:w-6 rounded-full bg-sky-400" />
                            <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-sky-300 truncate">
                              {p.category}
                            </p>
                            <h4 className="mt-0.5 text-xs sm:text-lg font-extrabold leading-snug text-white line-clamp-2">
                              {p.title}
                            </h4>
                          </div>
                        </div>
                      );
                    })}

                    {/* Keep balanced 2-column grid when the final page has 1 project */}
                    {paginated.length === 1 && totalPages > 1 && (
                      <button
                        type="button"
                        onClick={() => goToPage(1, "next")}
                        className="aspect-[4/5] sm:aspect-[3/4] rounded-2xl sm:rounded-3xl border border-dashed border-white/20 bg-white/4 hover:bg-white/8 hover:border-sky-400/50 p-4 sm:p-6 flex flex-col items-center justify-center text-center gap-2.5 sm:gap-3 transition cursor-pointer"
                      >
                        <span className="grid size-10 sm:size-12 place-items-center rounded-full border border-white/20 bg-white/10 text-sky-300">
                          <RotateCcw className="size-4 sm:size-5" />
                        </span>
                        <div>
                          <p className="text-xs sm:text-sm font-bold text-white">
                            Kembali ke Halaman 01
                          </p>
                          <p className="mt-1 text-[11px] sm:text-xs text-slate-400">
                            Lihat ulang studi kasus pertama
                          </p>
                        </div>
                      </button>
                    )}
                  </div>

                  {/* Reference-style Bottom Carousel Controls: < > ---- 01 */}
                  <div className="flex items-center gap-4 pt-1">
                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={goPrevPage}
                        disabled={totalPages <= 1}
                        aria-label="Halaman studi kasus sebelumnya"
                        className="grid size-11 place-items-center rounded-full border border-white/25 bg-white/5 text-white hover:bg-white/15 hover:border-white/50 disabled:opacity-35 transition cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ChevronLeft className="size-5" />
                      </button>
                      <button
                        type="button"
                        onClick={goNextPage}
                        disabled={totalPages <= 1}
                        aria-label="Halaman studi kasus berikutnya"
                        className="grid size-11 place-items-center rounded-full border border-white/25 bg-white/5 text-white hover:bg-white/15 hover:border-white/50 disabled:opacity-35 transition cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ChevronRight className="size-5" />
                      </button>
                    </div>

                    <div className="flex-1 flex flex-col gap-2 min-w-0">
                      <div className="h-0.5 w-full rounded-full bg-white/15 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-sky-400 transition-all duration-500 ease-out"
                          style={{ width: `${(safePage / totalPages) * 100}%` }}
                        />
                      </div>
                      {totalPages > 1 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {Array.from({ length: totalPages }, (_, idx) => {
                            const pageNum = idx + 1;
                            const isCurrentPage = pageNum === safePage;
                            return (
                              <button
                                key={pageNum}
                                type="button"
                                onClick={() =>
                                  goToPage(pageNum, pageNum >= safePage ? "next" : "prev")
                                }
                                aria-label={`Halaman ${pageNum}`}
                                aria-current={isCurrentPage ? "page" : undefined}
                                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                                  isCurrentPage
                                    ? "w-6 bg-sky-400"
                                    : "w-2 bg-white/25 hover:bg-white/50"
                                }`}
                              />
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="flex items-baseline gap-1 shrink-0 font-mono">
                      <span className="text-2xl sm:text-3xl font-black tabular-nums text-white">
                        {String(safePage).padStart(2, "0")}
                      </span>
                      <span className="text-xs text-slate-400 tabular-nums">
                        / {String(totalPages).padStart(2, "0")}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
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
