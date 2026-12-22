import type { ReactNode } from "react";

interface InteractiveCardProps {
  children: ReactNode;
  gradient?: string;
  delay?: number;
}

export default function InteractiveCard({
  children,
  gradient = "from-blue-500 to-purple-500",
}: InteractiveCardProps) {
  return (
    <div
      className="relative rounded-3xl p-5 sm:p-7 lg:p-8 h-full flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 group"
    >
      <div className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none">
        <div
          className={`absolute -top-24 -right-24 w-48 h-48 bg-linear-to-br ${gradient} rounded-full blur-3xl opacity-10 group-hover:opacity-35 group-hover:scale-125 transition-all duration-500`}
        />
      </div>

      <div className="relative z-10 flex-1 flex flex-col">{children}</div>
    </div>
  );
}
