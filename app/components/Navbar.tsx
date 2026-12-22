"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, X, Sparkles } from "lucide-react";
import ThemeToggle from "./themes/Toggle";

const NAV_LINKS = [
  { label: "Beranda", href: "/#home" },
  { label: "Pengalaman", href: "/#experience" },
  { label: "Proyek", href: "/#projects" },
  { label: "Keahlian", href: "/#tech-stack" },
  { label: "Layanan", href: "/layanan" },
  { label: "Sertifikasi", href: "/#certifications" },
  { label: "Galeri", href: "/#gallery" },
  { label: "Kontak", href: "/#contact" },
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
      {/* Desktop Clean Island Navbar */}
      <header
        data-site-navbar
        className="fixed top-5 left-1/2 -translate-x-1/2 z-30 hidden lg:block w-auto max-w-[95vw] transition-opacity duration-200"
      >
        <div
          className={`flex items-center gap-2 px-3 py-2 rounded-full border transition-all duration-300 ${
            scrolled
              ? "bg-white/85 dark:bg-slate-900/85 backdrop-blur-2xl border-slate-200/80 dark:border-slate-700/70 shadow-xl shadow-slate-900/5 dark:shadow-black/40"
              : "bg-white/60 dark:bg-slate-900/60 backdrop-blur-xl border-slate-200/50 dark:border-slate-800/60 shadow-md"
          }`}
        >
          <nav aria-label="Navigasi utama" className="flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="whitespace-nowrap px-2 xl:px-3 py-1.5 rounded-full text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-1" />

          <div className="flex items-center gap-2">
            <Link
              href="/layanan#packages"
              className="whitespace-nowrap inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm shadow-blue-600/25 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Pilih Paket</span>
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Click-outside backdrop when mobile menu is open */}
      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-20 lg:hidden"
        />
      )}

      {/* Mobile / Tablet Clean Compact Island Navbar */}
      <header
        data-site-navbar
        className="fixed top-3.5 left-1/2 -translate-x-1/2 z-30 lg:hidden flex flex-col items-center transition-opacity duration-200"
      >
        <div
          className={`inline-flex items-center gap-1 p-1.5 rounded-full border transition-all ${
            scrolled
              ? "bg-white/92 dark:bg-slate-900/92 backdrop-blur-2xl border-slate-200/90 dark:border-slate-700/80 shadow-xl"
              : "bg-white/75 dark:bg-slate-900/75 backdrop-blur-xl border-slate-200/70 dark:border-slate-800/70 shadow-md"
          }`}
        >
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label={mobileOpen ? "Tutup navigasi" : "Buka navigasi"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={16} /> : <Menu size={16} />}
            <span>{mobileOpen ? "Tutup" : "Menu"}</span>
          </button>

          <div className="h-4 w-px bg-slate-200 dark:bg-slate-800" />

          <Link
            href="/layanan#packages"
            onClick={() => setMobileOpen(false)}
            className="whitespace-nowrap px-3.5 py-1.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
          >
            Pilih Paket
          </Link>

          <ThemeToggle />
        </div>

        {mobileOpen && (
          <div className="mt-2 w-[min(18.5rem,calc(100vw-2rem))] p-2 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border border-slate-200 dark:border-slate-800 shadow-2xl">
            <nav aria-label="Navigasi seluler" className="grid grid-cols-2 gap-1">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        )}
      </header>
    </>
  );
}
