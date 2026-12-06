"use client";

import { useEffect, useRef } from "react";

/**
 * GPU-accelerated ambient cursor spotlight + subtle interactive halo.
 * - Zero React re-renders on pointermove (direct transform: translate3d via rAF)
 * - Auto-pauses rAF loop when cursor is idle (0% idle CPU)
 * - Disabled automatically on touch devices & prefers-reduced-motion
 */
export default function CursorGlow() {
  const auraRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const finePointer = window.matchMedia("(pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reducedMotion.matches) {
      return;
    }

    const aura = auraRef.current;
    const ring = ringRef.current;
    if (!aura || !ring) return;

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let auraX = targetX;
    let auraY = targetY;
    let ringX = targetX;
    let ringY = targetY;
    let visible = false;
    let isInteractive = false;
    let rafId: number | null = null;

    const tick = () => {
      auraX += (targetX - auraX) * 0.12;
      auraY += (targetY - auraY) * 0.12;
      ringX += (targetX - ringX) * 0.28;
      ringY += (targetY - ringY) * 0.28;

      aura.style.transform = `translate3d(${auraX - 240}px, ${auraY - 240}px, 0)`;
      ring.style.transform = `translate3d(${ringX - 18}px, ${ringY - 18}px, 0) scale(${isInteractive ? 1.55 : 1})`;

      const settled =
        Math.abs(targetX - auraX) < 0.35 &&
        Math.abs(targetY - auraY) < 0.35 &&
        Math.abs(targetX - ringX) < 0.25 &&
        Math.abs(targetY - ringY) < 0.25;

      if (!settled) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const scheduleTick = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      targetX = e.clientX;
      targetY = e.clientY;

      if (!visible) {
        visible = true;
        auraX = targetX;
        auraY = targetY;
        ringX = targetX;
        ringY = targetY;
        aura.style.opacity = "1";
        ring.style.opacity = "1";
      }

      const el = e.target as HTMLElement | null;
      const interactiveNow = Boolean(
        el?.closest("a, button, [role='button'], input, select, textarea, summary, label"),
      );
      if (interactiveNow !== isInteractive) {
        isInteractive = interactiveNow;
        ring.style.borderColor = isInteractive
          ? "rgba(37, 99, 235, 0.55)"
          : "rgba(59, 130, 246, 0.28)";
        ring.style.backgroundColor = isInteractive
          ? "rgba(59, 130, 246, 0.08)"
          : "transparent";
      }

      scheduleTick();
    };

    const onPointerLeave = () => {
      visible = false;
      aura.style.opacity = "0";
      ring.style.opacity = "0";
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", onPointerLeave, { passive: true });

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("mouseleave", onPointerLeave);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  return (
    <>
      {/* Ambient radial light aura following cursor */}
      <div
        ref={auraRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-1 hidden lg:block w-120 h-120 rounded-full opacity-0 transition-opacity duration-300 will-change-transform"
        style={{
          background:
            "radial-gradient(circle, rgba(59,130,246,0.14) 0%, rgba(99,102,241,0.07) 38%, rgba(59,130,246,0) 70%)",
        }}
      />

      {/* Subtle trailing focus ring (OS cursor remains fully visible & crisp) */}
      <div
        ref={ringRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-50 hidden lg:block w-9 h-9 rounded-full border border-blue-500/30 opacity-0 transition-[opacity,border-color,background-color] duration-200 will-change-transform"
      />
    </>
  );
}
