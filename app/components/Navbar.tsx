"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, Sparkles } from "lucide-react";
import ThemeToggle from "./themes/Toggle";

const NAV_LINKS = [
  { label: "Beranda", href: "#home" },
  { label: "Keahlian", href: "#tech-stack" },
  { label: "Proyek", href: "#projects" },
  { label: "Paket Jasa", href: "#packages" },
  { label: "Sertifikasi", href: "#certifications" },
  { label: "Kontak", href: "#contact" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      {/* Desktop Floating Glass Navbar */}
      <header className="fixed top-5 left-1/2 -translate-x-1/2 z-40 hidden lg:block w-auto max-w-[95vw]">
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className={`flex items-center gap-3 px-4 py-2 rounded-full border transition-all duration-300 ${
            scrolled
              ? "bg-white/85 dark:bg-slate-900/85 backdrop-blur-2xl border-slate-200/80 dark:border-slate-700/70 shadow-xl shadow-slate-900/5 dark:shadow-black/40"
              : "bg-white/60 dark:bg-slate-900/60 backdrop-blur-xl border-slate-200/50 dark:border-slate-800/60 shadow-md"
          }`}
        >
          <a
            href="#home"
            className="flex items-center gap-2 pl-2 pr-3 py-1 font-bold tracking-tight text-slate-900 dark:text-white text-sm"
          >
            <span className="w-7 h-7 rounded-full bg-linear-to-tr from-blue-600 to-indigo-600 text-white text-xs font-black flex items-center justify-center shadow-sm">
              KR
            </span>
            <span>Kadavi.dev</span>
          </a>

          <div className="h-4 w-px bg-slate-200 dark:bg-slate-800" />

          <nav className="flex items-center gap-0.5">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="h-4 w-px bg-slate-200 dark:bg-slate-800" />

          <div className="flex items-center gap-2">
            <a
              href="#packages"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm shadow-blue-600/25 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Pilih Paket
            </a>
            <ThemeToggle />
          </div>
        </motion.div>
      </header>

      {/* Mobile / Tablet Floating Navbar */}
      <header className="fixed top-4 left-1/2 -translate-x-1/2 z-50 lg:hidden w-[calc(100%-2rem)] max-w-lg">
        <div
          className={`flex items-center justify-between px-4 py-2.5 rounded-full border transition-all ${
            scrolled
              ? "bg-white/90 dark:bg-slate-900/90 backdrop-blur-2xl border-slate-200 dark:border-slate-800 shadow-xl"
              : "bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border-slate-200/60 dark:border-slate-800/60 shadow-md"
          }`}
        >
          <a
            href="#home"
            className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white"
          >
            <span className="w-7 h-7 rounded-full bg-linear-to-tr from-blue-600 to-indigo-600 text-white text-xs font-black flex items-center justify-center">
              KR
            </span>
            <span>Kadavi Raditya</span>
          </a>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              onClick={() => setMobileOpen((prev) => !prev)}
              className="p-2 rounded-full text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Buka navigasi"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="mt-2.5 p-4 rounded-3xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border border-slate-200 dark:border-slate-800 shadow-2xl"
            >
              <nav className="flex flex-col gap-1">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    {link.label}
                  </a>
                ))}
                <a
                  href="#packages"
                  onClick={() => setMobileOpen(false)}
                  className="mt-2 px-4 py-3 rounded-xl bg-blue-600 text-white text-center text-sm font-bold shadow-md shadow-blue-600/20"
                >
                  Lihat Paket &amp; Konsultasi WA
                </a>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
