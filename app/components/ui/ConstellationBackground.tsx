"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

interface StarNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  twinkleSpeed: number;
  isAnchor: boolean;
  tint: 0 | 1 | 2;
}

const DARK_STAR_RGB: readonly [string, string, string] = [
  "186, 230, 253", // sky-200
  "56, 189, 248",  // sky-400
  "165, 180, 252", // indigo-300
];

const LIGHT_STAR_RGB: readonly [string, string, string] = [
  "37, 99, 235",   // blue-600
  "79, 70, 229",   // indigo-600
  "14, 116, 144",  // cyan-700
];

/**
 * Lightweight HTML5 Canvas Constellation Background (Light & Dark Mode).
 * - Adaptive star count & DPR cap so mobile devices stay cool & smooth
 * - Squared-distance culling & zero per-frame object allocations
 * - Auto-pauses when browser tab is hidden; static single-frame render on prefers-reduced-motion
 */
export default function ConstellationBackground() {
  const pathname = usePathname();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isAdminRoute = pathname?.startsWith("/admin") ?? false;

  useEffect(() => {
    if (isAdminRoute || typeof window === "undefined") return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = 1;
    let linkDist = 145;
    let mouseLinkDist = 170;
    let stars: StarNode[] = [];

    const pointer = {
      x: -9999,
      y: -9999,
      active: false,
    };

    const buildStars = () => {
      const targetCount = width < 640 ? 32 : width < 1024 ? 50 : 76;
      linkDist = width < 640 ? 130 : width < 1024 ? 155 : 175;
      mouseLinkDist = width < 1024 ? 160 : 195;

      const next: StarNode[] = [];
      for (let i = 0; i < targetCount; i++) {
        const isAnchor = i % 5 === 0;
        const speedBase = coarsePointer ? 0.16 : 0.22;
        const angle = Math.random() * Math.PI * 2;
        const speed = speedBase * (0.55 + Math.random() * 0.85);
        next.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: isAnchor ? 1.9 + Math.random() * 0.9 : 1.05 + Math.random() * 0.75,
          phase: Math.random() * Math.PI * 2,
          twinkleSpeed: 0.012 + Math.random() * 0.02,
          isAnchor,
          tint: (i % 3) as 0 | 1 | 2,
        });
      }
      stars = next;
    };

    const resize = () => {
      const maxDpr = coarsePointer ? 1.5 : 1.75;
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildStars();
    };

    resize();

    let rafId: number | null = null;
    let lastTs = 0;
    const minFrameInterval = coarsePointer ? 32 : 15; // ~30fps on mobile touch, ~60fps on desktop

    const drawScene = (dt: number, animatePositions: boolean) => {
      ctx.clearRect(0, 0, width, height);

      const isDark = document.documentElement.classList.contains("dark");
      const palette = isDark ? DARK_STAR_RGB : LIGHT_STAR_RGB;
      const lineRgb = isDark ? "125, 211, 252" : "37, 99, 235";
      const pointerLineRgb = isDark ? "186, 230, 253" : "67, 56, 202";
      const maxLineAlpha = isDark ? 0.58 : 0.42;
      const maxPointerAlpha = isDark ? 0.75 : 0.58;

      const pad = 24;
      const count = stars.length;

      if (animatePositions) {
        for (let i = 0; i < count; i++) {
          const s = stars[i];
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.phase += s.twinkleSpeed * dt;

          if (s.x < -pad) s.x = width + pad;
          else if (s.x > width + pad) s.x = -pad;

          if (s.y < -pad) s.y = height + pad;
          else if (s.y > height + pad) s.y = -pad;
        }
      }

      const linkDistSq = linkDist * linkDist;
      const mouseDistSq = mouseLinkDist * mouseLinkDist;

      ctx.lineWidth = isDark ? 1.15 : 1.1;

      // Draw constellation edges between nearby stars
      for (let i = 0; i < count; i++) {
        const a = stars[i];

        for (let j = i + 1; j < count; j++) {
          const b = stars[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;

          if (distSq < linkDistSq) {
            const ratio = 1 - Math.sqrt(distSq) / linkDist;
            const alpha = Math.pow(ratio, 1.2) * maxLineAlpha;
            ctx.strokeStyle = `rgba(${lineRgb}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        // Connect nearby stars subtly to desktop pointer
        if (pointer.active) {
          const mdx = a.x - pointer.x;
          const mdy = a.y - pointer.y;
          const mDistSq = mdx * mdx + mdy * mdy;
          if (mDistSq < mouseDistSq) {
            const mRatio = 1 - Math.sqrt(mDistSq) / mouseLinkDist;
            const mAlpha = mRatio * maxPointerAlpha;
            ctx.lineWidth = isDark ? 1.35 : 1.25;
            ctx.strokeStyle = `rgba(${pointerLineRgb}, ${mAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
            ctx.lineWidth = isDark ? 1.15 : 1.1;
          }
        }
      }

      // Draw stars & anchor starlight halos
      for (let i = 0; i < count; i++) {
        const s = stars[i];
        const rgb = palette[s.tint];
        const twinkle = 0.65 + 0.35 * Math.sin(s.phase);
        const coreAlpha = (isDark ? 0.95 : 0.85) * twinkle;

        if (s.isAnchor) {
          const haloAlpha = (isDark ? 0.28 : 0.2) * twinkle;
          ctx.fillStyle = `rgba(${rgb}, ${haloAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.radius * 3.1, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = `rgba(${rgb}, ${coreAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const tick = (ts: number) => {
      if (document.hidden || reducedMotionQuery.matches) {
        rafId = null;
        return;
      }

      if (lastTs && ts - lastTs < minFrameInterval) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const dt = lastTs ? Math.min((ts - lastTs) / 16.67, 2.5) : 1;
      lastTs = ts;

      drawScene(dt, true);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (reducedMotionQuery.matches) {
        drawScene(1, false);
        return;
      }
      if (!document.hidden && rafId === null) {
        lastTs = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    const onResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const prevWidth = width;
        const nextWidth = window.innerWidth;
        const nextHeight = window.innerHeight;
        // Ignore minor mobile URL-bar height shifts to avoid regenerating star positions while scrolling
        if (Math.abs(nextWidth - prevWidth) < 4 && Math.abs(nextHeight - height) < 90) {
          height = nextHeight;
          canvas.height = Math.floor(height * dpr);
          canvas.style.height = `${height}px`;
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          if (reducedMotionQuery.matches) drawScene(1, false);
          return;
        }
        resize();
        if (reducedMotionQuery.matches) drawScene(1, false);
      }, 120);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (coarsePointer) return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    const onReducedMotionChange = () => {
      if (reducedMotionQuery.matches) {
        stopLoop();
        drawScene(1, false);
      } else {
        startLoop();
      }
    };

    // Redraw immediately when light/dark class toggles (especially noticeable in reduced-motion mode)
    const themeObserver = new MutationObserver(() => {
      if (reducedMotionQuery.matches) {
        drawScene(1, false);
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", onPointerLeave, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    reducedMotionQuery.addEventListener("change", onReducedMotionChange);

    startLoop();

    return () => {
      stopLoop();
      if (resizeTimer) clearTimeout(resizeTimer);
      themeObserver.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("mouseleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      reducedMotionQuery.removeEventListener("change", onReducedMotionChange);
    };
  }, [isAdminRoute]);

  if (isAdminRoute) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-1"
    />
  );
}
