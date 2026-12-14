"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  motion,
  useMotionValue,
  useTransform,
} from "framer-motion";
import {
  Calendar,
  GripHorizontal,
  Mail,
  MapPin,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  User,
} from "lucide-react";

interface LanyardCardProps {
  fullName: string;
  avatarUrl: string;
  location: string;
}

function calculateDynamicAge(year: number, month: number, day: number): number {
  const now = new Date();
  let age = now.getFullYear() - year;
  const currentMonth = now.getMonth() + 1;
  if (currentMonth < month || (currentMonth === month && now.getDate() < day)) {
    age -= 1;
  }
  return Math.max(0, age);
}

function rubberBand(offset: number, maxStretch: number): number {
  const abs = Math.abs(offset);
  if (abs === 0) return 0;
  return Math.sign(offset) * maxStretch * Math.tanh(abs / maxStretch);
}

const IDENTITY_BACK = {
  fullName: "Kadavi Raditya Alvino",
  birthPlace: "Bogor",
  birthDateLabel: "12-11-2007",
  birthYear: 2007,
  birthMonth: 11,
  birthDay: 12,
  domicile: "Tambun Selatan, Kab. Bekasi, Jawa Barat",
  email: "kadaviradityaa@gmail.com",
  whatsappDisplay: "+62 895-3831-07479",
  whatsappHref: "https://wa.me/62895383107479",
} as const;

export default function LanyardCard({
  fullName,
  avatarUrl,
  location,
}: LanyardCardProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isBackSide, setIsBackSide] = useState(false);

  const dynamicAge = calculateDynamicAge(
    IDENTITY_BACK.birthYear,
    IDENTITY_BACK.birthMonth,
    IDENTITY_BACK.birthDay,
  );
  const currentYear = new Date().getFullYear();

  // Motion values driven at 60fps+ without React re-renders
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateZ = useMotionValue(0);
  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);

  // Subtle vertical scale stretch when card drops back down, settled at 1
  const scale = useMotionValue(1);

  const physicsRef = useRef({
    x: 24,
    y: -44,
    vx: -40,
    vy: 140,
    ry: -28,
    omegaY: 220,
    rz: 4,
    omegaZ: 0,
    rx: 8,
    omegaX: 0,
    flipTurns: 0,
    dragging: false,
    pointerId: -1,
    startClientX: 0,
    startClientY: 0,
    lastClientX: 0,
    lastClientY: 0,
    lastMoveTime: 0,
    releaseVx: 0,
    releaseVy: 0,
    maxDragTravel: 0,
    dragStartRy: 0,
    rafId: null as number | null,
    lastFrameTime: 0,
    reducedMotion: false,
  });

  const startLoopRef = useRef<() => void>(() => {});

  const runSimulation = useCallback(() => {
    const p = physicsRef.current;

    const tick = (now: number) => {
      const dt = p.lastFrameTime
        ? Math.min(0.032, Math.max(0.004, (now - p.lastFrameTime) / 1000))
        : 0.016;
      p.lastFrameTime = now;

      if (!p.dragging) {
        if (p.reducedMotion) {
          p.x = 0;
          p.y = 0;
          p.vx = 0;
          p.vy = 0;
          p.rz = 0;
          p.rx = 0;
          p.ry = p.flipTurns * 180;
          p.omegaY = 0;
          p.omegaZ = 0;
          p.omegaX = 0;
        } else {
          // Under-damped horizontal pendulum spring
          const kX = 135;
          const dX = 5.8;
          const ax = -kX * p.x - dX * p.vx;
          p.vx += ax * dt;
          p.x += p.vx * dt;

          // Under-damped vertical elastic strap bounce ("mantul")
          const kY = 235;
          const dY = 7.6;
          const ay = -kY * p.y - dY * p.vy;
          p.vy += ay * dt;
          p.y += p.vy * dt;

          // Swivel torsion spring toward starting/target 180-deg face (twists backward mid-air, untwists back with bounce)
          const targetRy = p.flipTurns * 180;
          const kRy = 74;
          const dRy = 4.9;
          const aRy = -kRy * (p.ry - targetRy) - dRy * p.omegaY;
          p.omegaY += aRy * dt;
          p.ry += p.omegaY * dt;

          // Pendulum tilt coupled to horizontal displacement & velocity
          const targetRz = Math.max(-24, Math.min(24, -p.x * 0.1 - p.vx * 0.014));
          const kRz = 195;
          const dRz = 9.5;
          const aRz = -kRz * (p.rz - targetRz) - dRz * p.omegaZ;
          p.omegaZ += aRz * dt;
          p.rz += p.omegaZ * dt;

          // Forward/backward pitch coupled to vertical bounce
          const targetRx = Math.max(-20, Math.min(20, p.y * 0.085 + p.vy * 0.014));
          const kRx = 165;
          const dRx = 7.5;
          const aRx = -kRx * (p.rx - targetRx) - dRx * p.omegaX;
          p.omegaX += aRx * dt;
          p.rx += p.omegaX * dt;
        }
      }

      x.set(p.x);
      y.set(p.y);
      rotateZ.set(p.rz);
      rotateX.set(p.rx);
      rotateY.set(p.ry);

      // Subtle squash/stretch perception during fast vertical bounce
      const stretch = 1 + Math.min(0.035, Math.abs(p.vy) * 0.00004);
      scale.set(p.dragging ? 1.015 : stretch);

      const targetRy = p.flipTurns * 180;
      const settled =
        !p.dragging &&
        Math.abs(p.x) < 0.08 &&
        Math.abs(p.y) < 0.08 &&
        Math.abs(p.vx) < 0.4 &&
        Math.abs(p.vy) < 0.4 &&
        Math.abs(p.ry - targetRy) < 0.12 &&
        Math.abs(p.omegaY) < 0.6 &&
        Math.abs(p.rz) < 0.08 &&
        Math.abs(p.rx) < 0.08;

      if (settled) {
        p.x = 0;
        p.y = 0;
        p.vx = 0;
        p.vy = 0;
        p.rz = 0;
        p.rx = 0;
        p.ry = targetRy;
        p.omegaY = 0;
        p.omegaZ = 0;
        p.omegaX = 0;
        x.set(0);
        y.set(0);
        rotateZ.set(0);
        rotateX.set(0);
        rotateY.set(targetRy);
        scale.set(1);
        p.rafId = null;
        p.lastFrameTime = 0;
        return;
      }

      p.rafId = window.requestAnimationFrame(tick);
    };

    if (p.rafId === null) {
      p.lastFrameTime = 0;
      p.rafId = window.requestAnimationFrame(tick);
    }
  }, [rotateX, rotateY, rotateZ, scale, x, y]);

  useEffect(() => {
    startLoopRef.current = runSimulation;
  }, [runSimulation]);

  useEffect(() => {
    const p = physicsRef.current;
    p.reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (p.reducedMotion) {
      p.x = 0;
      p.y = 0;
      p.ry = 0;
      p.rz = 0;
      p.rx = 0;
    }

    runSimulation();

    return () => {
      if (p.rafId !== null) {
        window.cancelAnimationFrame(p.rafId);
        p.rafId = null;
      }
    };
  }, [runSimulation]);

  const flipWithBounce = useCallback((dir = 1) => {
    const p = physicsRef.current;
    p.flipTurns += dir;
    p.omegaY += dir * 680;
    p.vy += 180;
    p.omegaZ += dir * 45;
    setIsBackSide(Math.abs(p.flipTurns) % 2 === 1);
    startLoopRef.current();
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const p = physicsRef.current;
    e.currentTarget.setPointerCapture(e.pointerId);
    p.dragging = true;
    p.pointerId = e.pointerId;
    p.startClientX = e.clientX;
    p.startClientY = e.clientY;
    p.lastClientX = e.clientX;
    p.lastClientY = e.clientY;
    p.lastMoveTime = performance.now();
    p.releaseVx = 0;
    p.releaseVy = 0;
    p.maxDragTravel = 0;
    p.dragStartRy = p.flipTurns * 180;
    setIsDragging(true);
    startLoopRef.current();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = physicsRef.current;
    if (!p.dragging || p.pointerId !== e.pointerId) return;

    const now = performance.now();
    const dt = Math.max(0.004, (now - p.lastMoveTime) / 1000);
    const stepVx = (e.clientX - p.lastClientX) / dt;
    const stepVy = (e.clientY - p.lastClientY) / dt;
    p.releaseVx = p.releaseVx * 0.45 + stepVx * 0.55;
    p.releaseVy = p.releaseVy * 0.45 + stepVy * 0.55;
    p.lastClientX = e.clientX;
    p.lastClientY = e.clientY;
    p.lastMoveTime = now;

    const rawDx = e.clientX - p.startClientX;
    const rawDy = e.clientY - p.startClientY;
    const travel = Math.hypot(rawDx, rawDy);
    if (travel > p.maxDragTravel) {
      p.maxDragTravel = travel;
    }

    p.x = rubberBand(rawDx, 165);
    p.y = rawDy < 0 ? rubberBand(rawDy, 58) : rubberBand(rawDy, 195);
    p.rz = Math.max(-26, Math.min(26, -p.x * 0.12));
    p.rx = Math.max(-20, Math.min(20, p.y * 0.085));
    // Natural swivel twist while pulling the card sideways
    p.ry = p.dragStartRy + Math.max(-85, Math.min(85, rawDx * 0.45));
    p.omegaY = Math.max(-700, Math.min(700, stepVx * 0.25));
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = physicsRef.current;
    if (!p.dragging || p.pointerId !== e.pointerId) return;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    p.dragging = false;
    p.pointerId = -1;
    setIsDragging(false);

    const dx = e.clientX - p.startClientX;
    const dy = e.clientY - p.startClientY;
    const speed = Math.hypot(p.releaseVx, p.releaseVy);
    const clampedVx = Math.max(-1250, Math.min(1250, p.releaseVx * 0.58));
    const clampedVy = Math.max(-1150, Math.min(1150, p.releaseVy * 0.58));

    if (p.maxDragTravel < 7) {
      // Clean click/tap -> hop & flip card permanently to inspect the other side
      flipWithBounce(1);
      return;
    }

    p.vx = clampedVx;
    p.vy = clampedVy;
    // Elastic snap kick upward after stretching down so bounce feels snappy
    if (p.y > 24) {
      p.vy -= Math.min(360, p.y * 2.1);
      p.omegaX -= Math.min(180, p.y * 0.9);
    }

    // Pulling or flicking whips the swivel backward mid-air ("kebalik") then untwists back to starting face
    const pulledForSpin = p.maxDragTravel > 38 || Math.abs(dy) > 32 || speed > 210;
    if (pulledForSpin) {
      const spinDir =
        Math.abs(dx) > 12
          ? Math.sign(dx)
          : Math.abs(p.releaseVx) > 20
            ? Math.sign(p.releaseVx)
            : 1;
      const impulse = Math.min(2100, 980 + speed * 0.65 + p.maxDragTravel * 4.5);
      p.omegaY += spinDir * impulse;
    }

    startLoopRef.current();
  };

  // SVG Lanyard coordinates (viewBox 0 0 400 140; anchor at 200,0; rest clasp at 200,118)
  const claspX = useTransform(x, (v) => 200 + v);
  const claspY = useTransform(y, (v) => 118 + v);

  const leftStrapPath = useTransform([claspX, claspY, rotateY], ([cx, cy, ry]) => {
    const tx = Number(cx);
    const ty = Number(cy);
    const offsetY = ty - 118;
    const halfSpread = 8 * Math.cos((Number(ry) * Math.PI) / 180);
    const tension = offsetY > 0 ? Math.min(1, offsetY / 130) : 0;
    const slack = offsetY < 0 ? Math.min(26, -offsetY * 0.55) : 0;
    const tautMidX = (164 + (tx - halfSpread)) * 0.5;
    const relaxedCtrlX = 168 + (tx - 200) * 0.34 - slack;
    const ctrlX = relaxedCtrlX + (tautMidX - relaxedCtrlX) * tension;
    const ctrlY = Math.max(8, ty * (0.54 - tension * 0.04) + slack * 0.35);
    return `M 164 0 Q ${ctrlX} ${ctrlY} ${tx - halfSpread} ${ty}`;
  });

  const rightStrapPath = useTransform([claspX, claspY, rotateY], ([cx, cy, ry]) => {
    const tx = Number(cx);
    const ty = Number(cy);
    const offsetY = ty - 118;
    const halfSpread = 8 * Math.cos((Number(ry) * Math.PI) / 180);
    const tension = offsetY > 0 ? Math.min(1, offsetY / 130) : 0;
    const slack = offsetY < 0 ? Math.min(26, -offsetY * 0.55) : 0;
    const tautMidX = (236 + (tx + halfSpread)) * 0.5;
    const relaxedCtrlX = 232 + (tx - 200) * 0.34 + slack;
    const ctrlX = relaxedCtrlX + (tautMidX - relaxedCtrlX) * tension;
    const ctrlY = Math.max(8, ty * (0.54 - tension * 0.04) + slack * 0.35);
    return `M 236 0 Q ${ctrlX} ${ctrlY} ${tx + halfSpread} ${ty}`;
  });

  return (
    <div
      className="hidden lg:flex flex-col items-center justify-start relative select-none w-96 pt-0 pb-6"
      style={{ perspective: 1200 }}
    >
      {/* Ambient glow behind lanyard card */}
      <div className="pointer-events-none absolute top-24 w-72 h-80 rounded-full bg-linear-to-tr from-blue-600/25 via-indigo-500/20 to-cyan-400/25 blur-3xl" />

      {/* Top Lanyard Anchor Mount + Dynamic Physics SVG Straps */}
      <div className="pointer-events-none relative w-100 h-30 -mb-2 z-20 overflow-visible">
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

      {/* Double-sided Draggable 3D ID Card */}
      <motion.div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        style={{
          x,
          y,
          rotateZ,
          rotateX,
          rotateY,
          scale,
          transformOrigin: "50% 0%",
          transformStyle: "preserve-3d",
          touchAction: "none",
        }}
        className={`relative z-30 w-80 ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        {/* Metallic Lanyard Swivel Clasp */}
        <div
          className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center"
          style={{ transform: "translateZ(6px)" }}
        >
          <div className="w-7 h-5 rounded-t-xl border-[3px] border-slate-400 dark:border-slate-500 bg-linear-to-b from-slate-200 to-slate-400 dark:from-slate-600 dark:to-slate-800 shadow-sm" />
          <div className="w-10 h-3.5 rounded-md bg-linear-to-r from-slate-300 via-white to-slate-300 dark:from-slate-700 dark:via-slate-500 dark:to-slate-700 border border-slate-400/70 dark:border-slate-600 shadow" />
        </div>

        {/* FRONT FACE */}
        <div
          style={{
            backfaceVisibility: "hidden",
            transform: "rotateY(0deg) translateZ(1px)",
          }}
          className="relative rounded-[1.85rem] bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-[0_28px_65px_-12px_rgba(15,23,42,0.28)] dark:shadow-[0_28px_65px_-12px_rgba(0,0,0,0.75)] p-4 pt-6"
        >
          {/* Badge Punch Slot */}
          <div className="mx-auto mb-3.5 w-14 h-2.5 rounded-full bg-slate-200/90 dark:bg-slate-950 border border-slate-300/80 dark:border-slate-800 shadow-inner" />

          {/* ID Card Top Header */}
          <div className="flex items-center justify-between px-1 mb-3">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-400" />
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-600 dark:text-slate-400">
                ENG-ID // {currentYear}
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
            <div className="text-left min-w-0">
              <p className="text-[10px] uppercase tracking-wider font-bold text-slate-600 dark:text-slate-400">
                Base
              </p>
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate max-w-44">
                {location}
              </p>
            </div>

            <div className="flex items-center gap-[2px] h-6 opacity-65 shrink-0" aria-hidden="true">
              {[2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 3, 1].map((w, idx) => (
                <span
                  key={idx}
                  style={{ width: `${w * 2}px` }}
                  className="h-full bg-slate-800 dark:bg-slate-300 rounded-[0.5px]"
                />
              ))}
            </div>
          </div>
        </div>

        {/* BACK FACE (Personal Identity) */}
        <div
          style={{
            backfaceVisibility: "hidden",
            transform: "rotateY(180deg) translateZ(1px)",
          }}
          className="absolute inset-0 flex flex-col justify-between rounded-[1.85rem] bg-linear-to-br from-slate-50 via-white to-blue-50/70 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950 border border-slate-200/90 dark:border-slate-700/80 shadow-[0_28px_65px_-12px_rgba(15,23,42,0.28)] dark:shadow-[0_28px_65px_-12px_rgba(0,0,0,0.75)] p-4 pt-6"
        >
          <div>
            {/* Badge Punch Slot */}
            <div className="mx-auto mb-3.5 w-14 h-2.5 rounded-full bg-slate-200/90 dark:bg-slate-950 border border-slate-300/80 dark:border-slate-800 shadow-inner" />

            {/* Back Header */}
            <div className="flex items-center justify-between px-1 mb-3 pb-2.5 border-b border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-600 dark:text-slate-400">
                  IDENTITAS RESMI
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                BACK ID
              </span>
            </div>

            {/* Identity Rows */}
            <dl className="space-y-2.5 text-left px-0.5">
              <div className="rounded-xl bg-white/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 px-3 py-2">
                <dt className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <User className="size-3 text-blue-600 dark:text-blue-400" />
                  Nama
                </dt>
                <dd className="mt-0.5 text-xs font-bold text-slate-900 dark:text-white">
                  {IDENTITY_BACK.fullName}
                </dd>
              </div>

              <div className="rounded-xl bg-white/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 px-3 py-2">
                <dt className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <Calendar className="size-3 text-blue-600 dark:text-blue-400" />
                  Tempat, Tanggal Lahir
                </dt>
                <dd className="mt-0.5 text-xs font-semibold text-slate-900 dark:text-white">
                  {IDENTITY_BACK.birthPlace}, {IDENTITY_BACK.birthDateLabel}{" "}
                  <span className="text-blue-700 dark:text-blue-400 font-bold">
                    ({dynamicAge} tahun)
                  </span>
                </dd>
              </div>

              <div className="rounded-xl bg-white/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 px-3 py-2">
                <dt className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <MapPin className="size-3 text-blue-600 dark:text-blue-400" />
                  Domisili
                </dt>
                <dd className="mt-0.5 text-xs font-semibold leading-snug text-slate-800 dark:text-slate-200">
                  {IDENTITY_BACK.domicile}
                </dd>
              </div>

              <div className="grid grid-cols-1 gap-2">
                <a
                  href={`mailto:${IDENTITY_BACK.email}`}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => e.stopPropagation()}
                  className="group/link flex items-center gap-2 rounded-xl bg-white/90 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-600 px-3 py-2 transition-colors"
                >
                  <Mail className="size-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Email
                    </p>
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 group-hover/link:text-blue-700 dark:group-hover/link:text-blue-400 truncate">
                      {IDENTITY_BACK.email}
                    </p>
                  </div>
                </a>

                <a
                  href={IDENTITY_BACK.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => e.stopPropagation()}
                  className="group/wa flex items-center gap-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 hover:border-emerald-400 px-3 py-2 transition-colors"
                >
                  <MessageCircle className="size-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                      WhatsApp
                    </p>
                    <p className="text-xs font-bold text-slate-900 dark:text-white group-hover/wa:text-emerald-700 dark:group-hover/wa:text-emerald-300">
                      {IDENTITY_BACK.whatsappDisplay}
                    </p>
                  </div>
                </a>
              </div>
            </dl>
          </div>

          <div className="mt-2 pt-2 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
            <span>ENG-ID // {currentYear}</span>
            <span>KLIK UNTUK BALIK</span>
          </div>
        </div>
      </motion.div>

      {/* Interactive Drag & Flip Hint */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-400">
          <GripHorizontal className="w-3.5 h-3.5" />
          <span>Tarik untuk mantul</span>
        </div>
        <button
          type="button"
          onClick={() => flipWithBounce(1)}
          className="inline-flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 hover:border-blue-400 px-2.5 py-1 text-[11px] font-semibold text-blue-700 dark:text-blue-400 transition cursor-pointer"
        >
          <RefreshCw className="w-3 h-3" />
          <span>{isBackSide ? "Lihat Sisi Depan" : "Lihat Identitas Belakang"}</span>
        </button>
      </div>
    </div>
  );
}
