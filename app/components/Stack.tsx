"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import InteractiveCard from "./ui/InteractiveCard";
import type { StackBadgeItem, techStacks } from "@/src/db/schema";

const TONE_MAP: Record<StackBadgeItem["tone"], string> = {
  blue: "bg-blue-100/80 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200/70 dark:border-blue-800/60",
  indigo:
    "bg-indigo-100/80 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border-indigo-200/70 dark:border-indigo-800/60",
  purple:
    "bg-purple-100/80 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-200/70 dark:border-purple-800/60",
  sky: "bg-sky-100/80 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300 border-sky-200/70 dark:border-sky-800/60",
  emerald:
    "bg-emerald-100/80 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-800/60",
  teal: "bg-teal-100/80 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 border-teal-200/70 dark:border-teal-800/60",
  amber:
    "bg-amber-100/80 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 border-amber-200/70 dark:border-amber-800/60",
  rose: "bg-rose-100/80 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 border-rose-200/70 dark:border-rose-800/60",
  slate:
    "bg-slate-200/80 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300/70 dark:border-slate-700",
};

interface StackProps {
  stacks: (typeof techStacks.$inferSelect)[];
}

export default function Stack({ stacks }: StackProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const safeActive = Math.min(activeIndex, Math.max(0, stacks.length - 1));

  const scrollToCard = (index: number) => {
    const clamped = Math.max(0, Math.min(index, stacks.length - 1));
    setActiveIndex(clamped);
    cardRefs.current[clamped]?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  };

  const handleTrackScroll = () => {
    const track = trackRef.current;
    if (!track || stacks.length <= 1) return;
    const center = track.scrollLeft + track.clientWidth / 2;
    let closest = 0;
    let closestDist = Number.POSITIVE_INFINITY;
    for (let i = 0; i < stacks.length; i++) {
      const card = cardRefs.current[i];
      if (!card) continue;
      const cardCenter = card.offsetLeft + card.offsetWidth / 2;
      const dist = Math.abs(center - cardCenter);
      if (dist < closestDist) {
        closestDist = dist;
        closest = i;
      }
    }
    if (closest !== activeIndex) {
      setActiveIndex(closest);
    }
  };

  return (
    <section id="tech-stack" className="scroll-mt-32">
      <div className="text-center max-w-2xl mx-auto mb-6 md:mb-12">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-blue-400 mb-2">
          Engineering Arsenal
        </p>
        <h2 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white">
          Arsitektur &amp; Tech Stack Produksi
        </h2>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 md:hidden">
          Geser atau pilih kategori untuk menjelajahi keahlian teknis produksi.
        </p>
      </div>

      {stacks.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
          Data Tech Stack belum tersedia di database.
        </div>
      ) : (
        <>
          {/* Mobile Quick-Jump Category Pills */}
          {stacks.length > 1 && (
            <div className="md:hidden flex items-center gap-1.5 overflow-x-auto pb-1 mb-3.5 -mx-4 px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>*:first-child]:ml-auto [&>*:last-child]:mr-auto">
              {stacks.map((stack, index) => {
                const isActive = index === safeActive;
                return (
                  <button
                    key={stack.id}
                    type="button"
                    onClick={() => scrollToCard(index)}
                    className={`shrink-0 min-h-8 px-3 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                      isActive
                        ? "bg-blue-600 border-blue-600 text-white shadow-sm shadow-blue-600/20"
                        : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {stack.title}
                  </button>
                );
              })}
            </div>
          )}

          {/* Unified Horizontal Snap Carousel (mobile) -> Centered / Multi-column Grid (md+) */}
          <div
            ref={trackRef}
            onScroll={handleTrackScroll}
            className={
              stacks.length === 1
                ? "flex justify-center"
                : stacks.length === 2
                  ? "flex overflow-x-auto snap-x snap-mandatory gap-3.5 pb-2 -mx-4 px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>*:first-child]:ml-auto [&>*:last-child]:mr-auto md:[&>*:first-child]:ml-0 md:[&>*:last-child]:mr-0 md:mx-auto md:max-w-4xl md:px-0 md:pb-0 md:grid md:grid-cols-2 md:gap-6 md:overflow-visible"
                  : "flex overflow-x-auto snap-x snap-mandatory gap-3.5 pb-2 -mx-4 px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-2 xl:grid-cols-3 md:gap-6 md:overflow-visible"
            }
          >
            {stacks.map((stack, index) => (
              <div
                key={stack.id}
                ref={(el) => {
                  cardRefs.current[index] = el;
                }}
                className={
                  stacks.length === 1
                    ? "w-full max-w-[23rem] sm:max-w-md mx-auto"
                    : "w-[84vw] max-w-[20.5rem] shrink-0 snap-center md:w-auto md:max-w-none md:shrink"
                }
              >
                <InteractiveCard gradient={stack.gradient} delay={index * 0.06}>
                  <h3 className="text-base sm:text-xl font-bold mb-2 text-slate-900 dark:text-white">
                    {stack.title}
                  </h3>

                  <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm mb-4 sm:mb-5 leading-relaxed flex-1">
                    {stack.description}
                  </p>

                  <div className="flex flex-wrap gap-1.5 sm:gap-2">
                    {stack.items.map((item) => (
                      <span
                        key={item.name}
                        className={`px-2.5 sm:px-3 py-1 rounded-xl text-[11px] sm:text-xs font-semibold border ${
                          TONE_MAP[item.tone] ?? TONE_MAP.slate
                        }`}
                      >
                        {item.name}
                      </span>
                    ))}
                  </div>
                </InteractiveCard>
              </div>
            ))}
          </div>

          {/* Mobile Progress Indicator Bar */}
          {stacks.length > 1 && (
            <div className="md:hidden mt-3 flex items-center gap-3">
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => scrollToCard(safeActive - 1)}
                  disabled={safeActive === 0}
                  aria-label="Kategori keahlian sebelumnya"
                  className="grid size-9 place-items-center rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-35 cursor-pointer"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToCard(safeActive + 1)}
                  disabled={safeActive >= stacks.length - 1}
                  aria-label="Kategori keahlian berikutnya"
                  className="grid size-9 place-items-center rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-35 cursor-pointer"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>

              <div className="flex-1 h-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-blue-600 dark:bg-blue-400 transition-all duration-300"
                  style={{ width: `${((safeActive + 1) / stacks.length) * 100}%` }}
                />
              </div>

              <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-slate-600 dark:text-slate-300">
                {String(safeActive + 1).padStart(2, "0")}
                <span className="text-slate-400"> / {String(stacks.length).padStart(2, "0")}</span>
              </span>
            </div>
          )}
        </>
      )}
    </section>
  );
}
