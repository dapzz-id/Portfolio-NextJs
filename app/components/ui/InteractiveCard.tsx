"use client";
import { motion } from "framer-motion";
import { ReactNode } from "react";

interface InteractiveCardProps {
  children: ReactNode;
  gradient?: string;
  delay?: number;
}

export default function InteractiveCard({
  children,
  gradient = "from-blue-500 to-purple-500",
  delay = 0,
}: InteractiveCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay, type: "spring", stiffness: 100 }}
      viewport={{ once: true, margin: "-50px" }}
      whileHover={{ y: -12 }} // Sedikit lebih tinggi agar shadow terlihat dinamis
      className={`
        relative rounded-3xl p-8 h-full flex flex-col
        bg-white dark:bg-slate-900 
        border border-slate-200 dark:border-slate-800
        shadow-xl hover:shadow-[0_20px_50px_rgba(0,0,0,0.15)] 
        dark:hover:shadow-[0_20px_50px_rgba(0,0,0,0.4)]
        hover:shadow-black/2 shadow-black/0
        transition-shadow duration-300
        group
      `}
    >
      <div className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none">
        <div
          className={`absolute -top-24 -right-24 w-48 h-48 bg-linear-to-br ${gradient} rounded-full blur-3xl opacity-10 group-hover:opacity-40 group-hover:scale-150 transition-all duration-700`}
        />
      </div>

      <div className="relative z-10 flex-1 flex flex-col">
        {children}
      </div>
    </motion.div>
  );
}