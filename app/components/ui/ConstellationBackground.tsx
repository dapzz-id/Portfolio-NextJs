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
  /** Smooth 0..1 tether bond strength to the cursor */
  linkStrength: number;
  /** Subtle elastic pull offset toward the cursor */
  pullX: number;
  pullY: number;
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
 * Responsive HTML5 Canvas Constellation Background (Light & Dark Mode).
 * - Native refresh-rate (60/120/144Hz) on desktop; ~30fps cap on coarse touch devices
 * - Stars smoothly bind/tether (linkStrength 0->1), brighten, and gently pull toward the cursor
 * - Moves independently in empty space so the comet cursor stays clean until stars are in range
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
    let linkDist = 155;
    let mouseLinkDist = 195;
    let stars: StarNode[] = [];

    const pointer = {
      targetX: -9999,
      targetY: -9999,
      x: -9999,
      y: -9999,
      active: false,
      presence: 0,
    };

    const buildStars = () => {
      const targetCount = width < 640 ? 32 : width < 1024 ? 50 : 76;
      linkDist = width < 640 ? 130 : width < 1024 ? 155 : 175;
      mouseLinkDist = width < 1024 ? 165 : 205;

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
          linkStrength: 0,
          pullX: 0,
          pullY: 0,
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
    const minFrameInterval = coarsePointer ? 32 : 0; // Native 60/120/144Hz on desktop

    const drawScene = (dt: number, animatePositions: boolean) => {
      ctx.clearRect(0, 0, width, height);

      const isDark = document.documentElement.classList.contains("dark");
      const palette = isDark ? DARK_STAR_RGB : LIGHT_STAR_RGB;
      const lineRgb = isDark ? "125, 211, 252" : "37, 99, 235";
      const pointerLineRgb = isDark ? "186, 230, 253" : "67, 56, 202";
      const maxLineAlpha = isDark ? 0.58 : 0.42;
      const maxPointerAlpha = isDark ? 0.8 : 0.62;

      const pad = 24;
      const count = stars.length;

      // Smoothly track pointer for fluid constellation tethering (zero snapping)
      if (animatePositions) {
        const followRate = Math.min(1, 0.34 * dt);
        if (pointer.active) {
          pointer.x += (pointer.targetX - pointer.x) * followRate;
          pointer.y += (pointer.targetY - pointer.y) * followRate;
          pointer.presence = Math.min(1, pointer.presence + 0.14 * dt);
        } else {
          pointer.presence = Math.max(0, pointer.presence - 0.08 * dt);
        }
      }

      const linkDistSq = linkDist * linkDist;
      const mouseDistSq = mouseLinkDist * mouseLinkDist;

      // Advance positions & compute smooth elastic cursor bond per star
      if (animatePositions) {
        const bondEaseIn = Math.min(1, 0.22 * dt);
        const bondEaseOut = Math.min(1, 0.12 * dt);
        const pullEase = Math.min(1, 0.14 * dt);

        for (let i = 0; i < count; i++) {
          const s = stars[i];
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.phase += s.twinkleSpeed * dt;

          if (s.x < -pad) {
            s.x = width + pad;
            s.linkStrength = 0;
            s.pullX = 0;
            s.pullY = 0;
          } else if (s.x > width + pad) {
            s.x = -pad;
            s.linkStrength = 0;
            s.pullX = 0;
            s.pullY = 0;
          }

          if (s.y < -pad) {
            s.y = height + pad;
            s.linkStrength = 0;
            s.pullX = 0;
            s.pullY = 0;
          } else if (s.y > height + pad) {
            s.y = -pad;
            s.linkStrength = 0;
            s.pullX = 0;
            s.pullY = 0;
          }

          let targetStrength = 0;
          let targetPullX = 0;
          let targetPullY = 0;

          if (pointer.presence > 0.02) {
            const mdx = pointer.x - s.x;
            const mdy = pointer.y - s.y;
            const mDistSq = mdx * mdx + mdy * mdy;
            if (mDistSq < mouseDistSq) {
              const dist = Math.sqrt(mDistSq);
              const ratio = 1 - dist / mouseLinkDist;
              targetStrength = Math.pow(ratio, 0.85) * pointer.presence;
              // Gentle gravitational pull toward the cursor so linked stars feel alive
              const maxPull = Math.min(16, dist * 0.14) * ratio * pointer.presence;
              if (dist > 1) {
                targetPullX = (mdx / dist) * maxPull;
                targetPullY = (mdy / dist) * maxPull;
              }
            }
          }

          const ease = targetStrength > s.linkStrength ? bondEaseIn : bondEaseOut;
          s.linkStrength += (targetStrength - s.linkStrength) * ease;
          if (s.linkStrength < 0.005) s.linkStrength = 0;

          s.pullX += (targetPullX - s.pullX) * pullEase;
          s.pullY += (targetPullY - s.pullY) * pullEase;
        }
      }

      // Draw constellation edges between nearby stars
      ctx.lineWidth = isDark ? 1.15 : 1.1;

      for (let i = 0; i < count; i++) {
        const a = stars[i];
        const ax = a.x + a.pullX;
        const ay = a.y + a.pullY;

        for (let j = i + 1; j < count; j++) {
          const b = stars[j];
          const bx = b.x + b.pullX;
          const by = b.y + b.pullY;
          const dx = ax - bx;
          const dy = ay - by;
          const distSq = dx * dx + dy * dy;

          if (distSq < linkDistSq) {
            const ratio = 1 - Math.sqrt(distSq) / linkDist;
            const bondBoost = 1 + Math.min(a.linkStrength, b.linkStrength) * 0.75;
            const alpha = Math.min(0.85, Math.pow(ratio, 1.2) * maxLineAlpha * bondBoost);
            ctx.strokeStyle = `rgba(${lineRgb}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }

        // Smoothly animated tether line from star toward cursor when in range
        if (a.linkStrength > 0.01 && pointer.presence > 0.01) {
          const reach = Math.min(1, a.linkStrength * 1.35);
          const endX = ax + (pointer.x - ax) * reach;
          const endY = ay + (pointer.y - ay) * reach;
          const alpha = a.linkStrength * maxPointerAlpha;

          ctx.lineWidth = (isDark ? 1.1 : 1.0) + a.linkStrength * 0.65;
          ctx.strokeStyle = `rgba(${pointerLineRgb}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(endX, endY);
          ctx.stroke();
          ctx.lineWidth = isDark ? 1.15 : 1.1;
        }
      }

      // Draw stars & dynamic halo brightening when tethered to the cursor
      for (let i = 0; i < count; i++) {
        const s = stars[i];
        const sx = s.x + s.pullX;
        const sy = s.y + s.pullY;
        const rgb = palette[s.tint];
        const twinkle = 0.65 + 0.35 * Math.sin(s.phase);
        const coreAlpha = Math.min(1, (isDark ? 0.95 : 0.85) * twinkle + s.linkStrength * 0.25);
        const drawRadius = s.radius + s.linkStrength * 0.9;

        if (s.isAnchor || s.linkStrength > 0.08) {
          const haloAlpha = Math.min(
            0.42,
            (isDark ? 0.28 : 0.2) * twinkle + s.linkStrength * (isDark ? 0.2 : 0.16),
          );
          const haloScale = s.isAnchor ? 3.1 + s.linkStrength * 1.1 : 2.6 * s.linkStrength;
          ctx.fillStyle = `rgba(${rgb}, ${haloAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(2, drawRadius * haloScale), 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = `rgba(${rgb}, ${coreAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, drawRadius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const tick = (ts: number) => {
      if (document.hidden || reducedMotionQuery.matches) {
        rafId = null;
        return;
      }

      if (minFrameInterval > 0 && lastTs && ts - lastTs < minFrameInterval) {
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
      if (coarsePointer || e.pointerType === "touch") return;
      if (!pointer.active && pointer.presence <= 0.02) {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
      }
      pointer.targetX = e.clientX;
      pointer.targetY = e.clientY;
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
