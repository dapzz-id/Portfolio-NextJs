import { GraduationCap } from "lucide-react";
import type { educations } from "@/src/db/schema";

export default function Education({ items }: { items: (typeof educations.$inferSelect)[] }) {
  return (
    <section id="education" className="scroll-mt-32">
      <div className="text-center max-w-2xl mx-auto mb-10 md:mb-12">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-blue-400 mb-2">
          Fondasi Akademik
        </p>
        <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
          Riwayat Pendidikan
        </h2>
      </div>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
          Belum ada riwayat pendidikan di database.
        </div>
      ) : (
        <div className="max-w-4xl mx-auto space-y-6">
          {items.map((edu) => (
            <div
              key={edu.id}
              className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-7 sm:p-8 shadow-lg flex flex-col sm:flex-row gap-6 items-start"
            >
              <div className="w-14 h-14 rounded-2xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <GraduationCap className="w-7 h-7" />
              </div>

              <div className="flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                    {edu.highlight}
                  </span>
                  <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                    {edu.period}
                  </span>
                </div>

                <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mb-2.5">
                  {edu.institution}
                </h3>

                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
                  {edu.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
