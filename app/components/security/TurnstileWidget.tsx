"use client";

import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          action: string;
          size?: "normal" | "flexible" | "compact";
          theme?: "light" | "dark" | "auto";
          callback: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        },
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

interface TurnstileWidgetProps {
  action: "admin_login" | "public_inquiry";
  onVerify: (token: string) => void;
  onExpire?: () => void;
  resetSignal?: number;
}

const TURNSTILE_SCRIPT_ID = "cf-turnstile-explicit-script";

export default function TurnstileWidget({
  action,
  onVerify,
  onExpire,
  resetSignal = 0,
}: TurnstileWidgetProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [inViewport, setInViewport] = useState(action === "admin_login");
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();

  // Lazy-activate Turnstile on public page only when user scrolls near the Contact form
  useEffect(() => {
    if (inViewport) return;
    const el = wrapperRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      const id = requestAnimationFrame(() => setInViewport(true));
      return () => cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "240px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [inViewport]);

  useEffect(() => {
    if (!inViewport) return;

    if (!siteKey) {
      if (process.env.NODE_ENV !== "production") {
        onVerify("dev-bypass-local");
      }
      return;
    }

    let cancelled = false;

    const mountWidget = () => {
      if (cancelled || !containerRef.current || !window.turnstile) return;
      if (widgetIdRef.current) {
        window.turnstile.remove(widgetIdRef.current);
      }
      const width = containerRef.current.clientWidth;
      const widgetSize = width > 0 && width < 296 ? "compact" : "flexible";
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        action,
        size: widgetSize,
        theme: "auto",
        callback: (token: string) => {
          onVerify(token);
        },
        "expired-callback": () => {
          onVerify("");
          onExpire?.();
        },
        "error-callback": () => {
          onVerify("");
          onExpire?.();
        },
      });
    };

    if (window.turnstile) {
      mountWidget();
    } else {
      let script = document.getElementById(TURNSTILE_SCRIPT_ID) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement("script");
        script.id = TURNSTILE_SCRIPT_ID;
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", mountWidget);
      return () => {
        cancelled = true;
        script?.removeEventListener("load", mountWidget);
        if (widgetIdRef.current && window.turnstile) {
          window.turnstile.remove(widgetIdRef.current);
          widgetIdRef.current = null;
        }
      };
    }

    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [action, inViewport, onExpire, onVerify, siteKey]);

  useEffect(() => {
    if (resetSignal > 0 && widgetIdRef.current && window.turnstile) {
      window.turnstile.reset(widgetIdRef.current);
    }
  }, [resetSignal]);

  if (!siteKey) {
    return (
      <div
        ref={wrapperRef}
        className="rounded-xl border border-amber-300/60 dark:border-amber-700/60 bg-amber-50/80 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300"
      >
        {process.env.NODE_ENV === "production"
          ? "Verifikasi keamanan sedang tidak tersedia. Silakan muat ulang halaman."
          : "Mode Lokal: Verifikasi keamanan otomatis dilewati saat pengembangan."}
      </div>
    );
  }

  return (
    <div ref={wrapperRef} className="w-full min-h-[68px]">
      <div ref={containerRef} className="block w-full min-h-[65px]" />
    </div>
  );
}
