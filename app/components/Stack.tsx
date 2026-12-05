"use client";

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
  return (
    <section id="tech-stack" className="scroll-mt-32">
      <div className="text-center max-w-2xl mx-auto mb-10 md:mb-12">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-blue-400 mb-2">
          Engineering Arsenal
        </p>
        <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
          Arsitektur &amp; Tech Stack Produksi
        </h2>
      </div>

      {stacks.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
          Data Tech Stack belum tersedia di database.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {stacks.map((stack, index) => (
            <InteractiveCard key={stack.id} gradient={stack.gradient} delay={index * 0.06}>
              <h3 className="text-lg sm:text-xl font-bold mb-2.5 text-slate-900 dark:text-white">
                {stack.title}
              </h3>

              <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm mb-5 leading-relaxed flex-1">
                {stack.description}
              </p>

              <div className="flex flex-wrap gap-2">
                {stack.items.map((item) => (
                  <span
                    key={item.name}
                    className={`px-3 py-1 rounded-xl text-xs font-semibold border ${
                      TONE_MAP[item.tone] ?? TONE_MAP.slate
                    }`}
                  >
                    {item.name}
                  </span>
                ))}
              </div>
            </InteractiveCard>
          ))}
        </div>
      )}
    </section>
  );
}
