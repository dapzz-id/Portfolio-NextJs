"use client";

import { useEffect, useRef } from "react";

interface TrailPoint {
  x: number;
  y: number;
  life: number;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
}

/**
 * Fluid 60/120fps HTML5 Canvas Meteor-Tail Cursor.
 * - Uses smooth quadratic midpoint curves & per-frame interpolation for silky responsiveness
 * - Auto-pauses requestAnimationFrame when idle (0% idle CPU)
 * - Disabled automatically on touch devices & prefers-reduced-motion
 */
export default function CursorGlow() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const finePointer = window.matchMedia("(pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reducedMotion.matches) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const trail: TrailPoint[] = [];
    const sparks: SparkParticle[] = [];
    const MAX_TRAIL_POINTS = 30;
    const MAX_SPARKS = 22;

    let targetX = 0;
    let targetY = 0;
    let headX = 0;
    let headY = 0;
    let pointerInside = false;
    let rafId: number | null = null;
    let lastFrameTs = 0;

    const renderFrame = (ts: number) => {
      const dt = lastFrameTs ? Math.min((ts - lastFrameTs) / 16.67, 2.5) : 1;
      lastFrameTs = ts;

      ctx.clearRect(0, 0, width, height);

      const isDark = document.documentElement.classList.contains("dark");

      // Smoothly interpolate head toward latest pointer coordinate every frame
      if (pointerInside) {
        const prevX = headX;
        const prevY = headY;
        const follow = Math.min(1, 0.58 * dt);
        headX += (targetX - headX) * follow;
        headY += (targetY - headY) * follow;

        const stepDist = Math.hypot(headX - prevX, headY - prevY);
        if (stepDist > 0.6) {
          trail.push({ x: headX, y: headY, life: 1 });
          if (trail.length > MAX_TRAIL_POINTS) {
            trail.shift();
          }
        }
      }

      // Decay trail points smoothly
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].life -= 0.052 * dt;
        if (trail[i].life <= 0) {
          trail.splice(i, 1);
        }
      }

      // Draw fluid curved meteor comet ribbon
      if (trail.length >= 2) {
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        for (let i = 1; i < trail.length; i++) {
          const prev = trail[i - 1];
          const curr = trail[i];
          const next = trail[Math.min(trail.length - 1, i + 1)];
          const midX = (curr.x + next.x) * 0.5;
          const midY = (curr.y + next.y) * 0.5;
          const progress = i / trail.length;
          const alpha = Math.max(0, curr.life) * progress;

          // Outer glow ribbon
          ctx.beginPath();
          ctx.moveTo((prev.x + curr.x) * 0.5, (prev.y + curr.y) * 0.5);
          ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
          ctx.lineWidth = Math.max(0.8, progress * 7.8 * curr.life);
          ctx.strokeStyle = isDark
            ? `rgba(56, 189, 248, ${alpha * 0.52})`
            : `rgba(37, 99, 235, ${alpha * 0.38})`;
          ctx.stroke();

          // Bright inner meteor core
          ctx.beginPath();
          ctx.moveTo((prev.x + curr.x) * 0.5, (prev.y + curr.y) * 0.5);
          ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
          ctx.lineWidth = Math.max(0.5, progress * 2.7 * curr.life);
          ctx.strokeStyle = isDark
            ? `rgba(224, 242, 254, ${alpha * 0.95})`
            : `rgba(99, 102, 241, ${alpha * 0.82})`;
          ctx.stroke();
        }

        // Luminous meteor head glow
        const head = trail[trail.length - 1];
        if (head && head.life > 0.04) {
          const headRadius = 13 * head.life;
          const grad = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, headRadius);
          if (isDark) {
            grad.addColorStop(0, `rgba(255, 255, 255, ${head.life * 0.95})`);
            grad.addColorStop(0.35, `rgba(125, 211, 252, ${head.life * 0.6})`);
            grad.addColorStop(1, "rgba(56, 189, 248, 0)");
          } else {
            grad.addColorStop(0, `rgba(255, 255, 255, ${head.life * 0.95})`);
            grad.addColorStop(0.35, `rgba(37, 99, 235, ${head.life * 0.48})`);
            grad.addColorStop(1, "rgba(37, 99, 235, 0)");
          }
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(head.x, head.y, headRadius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Update & draw subtle stardust sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= 0.045 * dt;

        if (sp.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }

        ctx.fillStyle = isDark
          ? `rgba(186, 230, 253, ${sp.life * 0.88})`
          : `rgba(37, 99, 235, ${sp.life * 0.68})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * sp.life, 0, Math.PI * 2);
        ctx.fill();
      }

      const stillMoving = pointerInside && Math.hypot(targetX - headX, targetY - headY) > 0.4;
      if (trail.length > 0 || sparks.length > 0 || stillMoving) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        rafId = null;
        lastFrameTs = 0;
      }
    };

    const startLoop = () => {
      if (rafId === null) {
        lastFrameTs = 0;
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const x = e.clientX;
      const y = e.clientY;

      const dx = pointerInside ? x - targetX : 0;
      const dy = pointerInside ? y - targetY : 0;
      const speed = Math.hypot(dx, dy);

      if (!pointerInside) {
        headX = x;
        headY = y;
        trail.push({ x, y, life: 1 });
      }

      targetX = x;
      targetY = y;
      pointerInside = true;

      // Spawn subtle meteor sparks only on faster movement
      if (speed > 7 && sparks.length < MAX_SPARKS && Math.random() < 0.45) {
        sparks.push({
          x: x + (Math.random() - 0.5) * 6,
          y: y + (Math.random() - 0.5) * 6,
          vx: -dx * 0.06 + (Math.random() - 0.5) * 0.9,
          vy: -dy * 0.06 + (Math.random() - 0.5) * 0.9,
          size: 1.2 + Math.random() * 1.4,
          life: 0.92,
        });
      }

      startLoop();
    };

    const onPointerLeave = () => {
      pointerInside = false;
    };

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", onPointerLeave, { passive: true });

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("mouseleave", onPointerLeave);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-110 hidden lg:block"
    />
  );
}
