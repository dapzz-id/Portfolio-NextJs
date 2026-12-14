"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";

/**
 * Lightweight GPU-only IntersectionObserver reveal hook.
 * Mutates `data-reveal` directly on DOM nodes to avoid React re-renders
 * and eliminate framer-motion JS overhead on mobile devices.
 */
export function useJourneyReveal(depsKey: number | string) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const nodes = Array.from(root.querySelectorAll<HTMLElement>("[data-journey-step]"));
    if (nodes.length === 0) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced || typeof IntersectionObserver === "undefined") {
      for (const node of nodes) {
        node.dataset.reveal = "shown";
      }
      return;
    }

    for (const node of nodes) {
      const rect = node.getBoundingClientRect();
      const alreadyVisible = rect.top < window.innerHeight * 0.92;
      node.dataset.reveal = alreadyVisible ? "shown" : "pending";
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const target = entry.target as HTMLElement;
            target.dataset.reveal = "shown";
            observer.unobserve(target);
          }
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -36px 0px" },
    );

    for (const node of nodes) {
      if (node.dataset.reveal !== "shown") {
        observer.observe(node);
      }
    }

    return () => observer.disconnect();
  }, [depsKey]);

  return containerRef;
}

export function JourneyLogoBox({
  logoUrl,
  alt,
  fallbackIcon,
  toneClass = "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 border-blue-200/70 dark:border-blue-800/60",
}: {
  logoUrl?: string | null;
  alt: string;
  fallbackIcon: ReactNode;
  toneClass?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(logoUrl) && failedUrl !== logoUrl;

  return (
    <div
      className={`grid size-11 sm:size-14 shrink-0 place-items-center overflow-hidden rounded-xl sm:rounded-2xl border shadow-sm transition-transform duration-300 group-hover:scale-105 ${
        showImage
          ? "bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800"
          : toneClass
      }`}
    >
      {showImage && logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoUrl}
          alt={alt}
          width={56}
          height={56}
          loading="lazy"
          decoding="async"
          onError={() => setFailedUrl(logoUrl)}
          className="h-full w-full object-cover"
        />
      ) : (
        fallbackIcon
      )}
    </div>
  );
}

export function JourneyFlowConnector({
  verb,
  nextTarget,
  accentClass = "via-blue-600 dark:via-blue-400",
  centered = false,
  onClick,
}: {
  verb: string;
  nextTarget: string;
  accentClass?: string;
  centered?: boolean;
  onClick?: () => void;
}) {
  const pillClasses = `inline-flex max-w-full items-center gap-1.5 sm:gap-2 rounded-full border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 px-3 py-1 text-[11px] sm:text-xs font-medium text-slate-600 dark:text-slate-400 shadow-xs ${
    onClick ? "cursor-pointer hover:border-blue-400 dark:hover:border-blue-600 transition-colors" : ""
  }`;

  const pillContent = (
    <>
      <ArrowDown className="size-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
      <span className="truncate">
        {verb}{" "}
        <strong className="font-semibold text-slate-800 dark:text-slate-200">
          {nextTarget}
        </strong>
      </span>
    </>
  );

  if (centered) {
    return (
      <div
        aria-hidden={onClick ? undefined : true}
        className="relative flex flex-col items-center justify-center gap-1 py-2 sm:py-2.5"
      >
        <div className="relative h-4 sm:h-5 w-0.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className={`journey-flow-drop absolute inset-x-0 top-0 h-3 bg-gradient-to-b from-transparent ${accentClass} to-transparent`}
          />
        </div>
        {onClick ? (
          <button type="button" onClick={onClick} className={pillClasses}>
            {pillContent}
          </button>
        ) : (
          <div className={pillClasses}>{pillContent}</div>
        )}
        <div className="relative h-4 sm:h-5 w-0.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className={`journey-flow-drop absolute inset-x-0 top-0 h-3 bg-gradient-to-b from-transparent ${accentClass} to-transparent`}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      aria-hidden={onClick ? undefined : true}
      className="relative flex items-center gap-2.5 py-1.5 sm:py-2.5 pl-4 sm:pl-9"
    >
      <div className="relative flex w-7 sm:w-8 justify-center shrink-0">
        <div className="relative h-6 sm:h-8 w-0.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className={`journey-flow-drop absolute inset-x-0 top-0 h-3.5 bg-gradient-to-b from-transparent ${accentClass} to-transparent`}
          />
        </div>
      </div>

      {onClick ? (
        <button type="button" onClick={onClick} className={`${pillClasses} min-w-0`}>
          {pillContent}
        </button>
      ) : (
        <div className={`${pillClasses} min-w-0`}>{pillContent}</div>
      )}
    </div>
  );
}

export function JourneyHorizontalBridge({
  accentClass = "via-blue-600 dark:via-blue-400",
}: {
  accentClass?: string;
}) {
  return (
    <div aria-hidden="true" className="hidden lg:flex items-center justify-center relative px-1">
      <div className="relative h-0.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className={`journey-flow-right absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-transparent ${accentClass} to-transparent`}
        />
      </div>
      <span className="absolute grid size-7 place-items-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs">
        <ArrowRight className="size-3.5" />
      </span>
    </div>
  );
}

export function JourneyCardFlowFooter({
  verb,
  nextTarget,
}: {
  verb: string;
  nextTarget: string;
}) {
  return (
    <div
      aria-hidden="true"
      className="hidden lg:flex mt-auto pt-4 border-t border-slate-100 dark:border-slate-800/80 items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400"
    >
      <span className="truncate">
        {verb}{" "}
        <strong className="font-semibold text-slate-800 dark:text-slate-200">
          {nextTarget}
        </strong>
      </span>
      <ArrowRight className="size-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
    </div>
  );
}
