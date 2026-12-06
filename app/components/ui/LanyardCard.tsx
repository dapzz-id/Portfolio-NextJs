"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import { ShieldCheck, GripHorizontal } from "lucide-react";

interface LanyardCardProps {
  fullName: string;
  avatarUrl: string;
  location: string;
}

export default function LanyardCard({
  fullName,
  avatarUrl,
  location,
}: LanyardCardProps) {
  const [isDragging, setIsDragging] = useState(false);

  // Raw drag offsets from card rest position
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  // Smooth spring physics for pendulum swing & snap-back
  const springConfig = { stiffness: 210, damping: 15, mass: 0.85 };
  const x = useSpring(rawX, springConfig);
  const y = useSpring(rawY, springConfig);

  // Subtle initial drop-in swing when page loads
  useEffect(() => {
    rawY.set(-36);
    rawX.set(18);
    const timer = setTimeout(() => {
      rawY.set(0);
      rawX.set(0);
    }, 120);
    return () => clearTimeout(timer);
  }, [rawX, rawY]);

  // Pendulum rotation coupled to horizontal displacement
  const rotateZ = useTransform(x, [-160, 0, 160], [14, 0, -14]);
  const rotateX = useTransform(y, [-60, 0, 160], [8, 0, -10]);
  const rotateY = useTransform(x, [-160, 0, 160], [-12, 0, 12]);

  // SVG Lanyard coordinates (viewBox 0 0 400 180; anchor at 200,0; rest clasp at 200,118)
  const claspX = useTransform(x, (v) => 200 + v);
  const claspY = useTransform(y, (v) => 118 + v);

  const leftStrapPath = useTransform([claspX, claspY], ([cx, cy]) => {
    const tx = Number(cx);
    const ty = Number(cy);
    const ctrlX = 168 + (tx - 200) * 0.35;
    const ctrlY = ty * 0.55;
    return `M 164 0 Q ${ctrlX} ${ctrlY} ${tx - 8} ${ty}`;
  });

  const rightStrapPath = useTransform([claspX, claspY], ([cx, cy]) => {
    const tx = Number(cx);
    const ty = Number(cy);
    const ctrlX = 232 + (tx - 200) * 0.35;
    const ctrlY = ty * 0.55;
    return `M 236 0 Q ${ctrlX} ${ctrlY} ${tx + 8} ${ty}`;
  });

  return (
    <div
      className="hidden lg:flex flex-col items-center justify-start relative select-none w-96 pt-0 pb-6"
      style={{ perspective: 1100 }}
    >
      {/* Ambient glow behind lanyard card */}
      <div className="pointer-events-none absolute top-24 w-72 h-80 rounded-full bg-linear-to-tr from-blue-600/25 via-indigo-500/20 to-cyan-400/25 blur-3xl" />

      {/* Top Lanyard Anchor Mount + Dynamic Physics SVG Straps */}
      <div className="pointer-events-none relative w-100 h-30 -mb-2 z-20 overflow-visible">
        {/* Ceiling Anchor Pin */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-2.5 rounded-b-full bg-slate-300 dark:bg-slate-700 border-x border-b border-slate-400/50 dark:border-slate-600 shadow-sm" />

        <svg
          viewBox="0 0 400 140"
          className="w-full h-full overflow-visible drop-shadow-md"
          fill="none"
        >
          <defs>
            <linearGradient id="lanyardGradientLeft" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="55%" stopColor="#2563eb" />
              <stop offset="100%" stopColor="#1d4ed8" />
            </linearGradient>
            <linearGradient id="lanyardGradientRight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="55%" stopColor="#1d4ed8" />
              <stop offset="100%" stopColor="#1e40af" />
            </linearGradient>
          </defs>

          {/* Right back strap */}
          <motion.path
            d={rightStrapPath}
            stroke="url(#lanyardGradientRight)"
            strokeWidth="15"
            strokeLinecap="round"
          />
          <motion.path
            d={rightStrapPath}
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            strokeLinecap="round"
          />

          {/* Left front strap */}
          <motion.path
            d={leftStrapPath}
            stroke="url(#lanyardGradientLeft)"
            strokeWidth="15"
            strokeLinecap="round"
          />
          <motion.path
            d={leftStrapPath}
            stroke="rgba(255,255,255,0.24)"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Draggable 3D ID Card */}
      <motion.div
        drag
        dragConstraints={{ left: -110, right: 110, top: -30, bottom: 130 }}
        dragElastic={0.2}
        dragSnapToOrigin
        onDragStart={() => setIsDragging(true)}
        onDragEnd={() => setIsDragging(false)}
        style={{
          x,
          y,
          rotateZ,
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.99 }}
        className={`relative z-30 w-78 rounded-[1.85rem] bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-[0_28px_65px_-12px_rgba(15,23,42,0.28)] dark:shadow-[0_28px_65px_-12px_rgba(0,0,0,0.75)] p-4 pt-6 transition-shadow ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        {/* Metallic Lanyard Clasp & Badge Slot */}
        <div className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 flex flex-col items-center">
          {/* Metal Swivel Ring */}
          <div className="w-7 h-5 rounded-t-xl border-[3px] border-slate-400 dark:border-slate-500 bg-linear-to-b from-slate-200 to-slate-400 dark:from-slate-600 dark:to-slate-800 shadow-sm" />
          {/* Clasp Clip */}
          <div className="w-10 h-3.5 rounded-md bg-linear-to-r from-slate-300 via-white to-slate-300 dark:from-slate-700 dark:via-slate-500 dark:to-slate-700 border border-slate-400/70 dark:border-slate-600 shadow" />
        </div>

        {/* Badge Punch Slot */}
        <div className="mx-auto mb-3.5 w-14 h-2.5 rounded-full bg-slate-200/90 dark:bg-slate-950 border border-slate-300/80 dark:border-slate-800 shadow-inner" />

        {/* ID Card Top Header */}
        <div className="flex items-center justify-between px-1 mb-3">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-400" />
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
              ENG-ID // 2026
            </span>
          </div>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/70">
            <ShieldCheck className="w-3 h-3" />
            VERIFIED
          </span>
        </div>

        {/* Portrait Photo Frame */}
        <div className="relative w-full aspect-4/4 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-800 shadow-inner">
          <Image
            src={avatarUrl || "/me.jpg"}
            alt={fullName}
            fill
            sizes="320px"
            priority
            draggable={false}
            className="object-cover pointer-events-none select-none"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-linear-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
          <div className="absolute bottom-3 left-3.5 right-3.5 text-left">
            <p className="text-white font-extrabold text-base leading-tight drop-shadow-sm">
              {fullName}
            </p>
            <p className="text-blue-200 text-[11px] font-medium mt-0.5">
              Full-Stack Engineer &amp; Architect
            </p>
          </div>
        </div>

        {/* ID Card Footer Specs & Micro Barcode */}
        <div className="mt-3.5 pt-3 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="text-left">
            <p className="text-[10px] uppercase tracking-wider font-bold text-slate-600 dark:text-slate-400">
              Base
            </p>
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate max-w-40">
              {location}
            </p>
          </div>

          {/* Decorative Security Barcode Bars */}
          <div className="flex items-center gap-[2px] h-6 opacity-65" aria-hidden="true">
            {[2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 3, 1].map((w, idx) => (
              <span
                key={idx}
                style={{ width: `${w * 2}px` }}
                className="h-full bg-slate-800 dark:bg-slate-300 rounded-[0.5px]"
              />
            ))}
          </div>
        </div>
      </motion.div>

      {/* Interactive Drag Hint */}
      <div className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-400">
        <GripHorizontal className="w-3.5 h-3.5" />
        <span>Tarik &amp; ayunkan kartu ID</span>
      </div>
    </div>
  );
}
