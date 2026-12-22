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

const SECTION_LABELS: Record<string, string> = {
  home: "Beranda",
  experience: "Pengalaman",
  projects: "Proyek",
  "tech-stack": "Keahlian",
  packages: "Paket",
  certifications: "Sertifikasi",
  education: "Pendidikan",
  gallery: "Galeri",
  contact: "Kontak",
};

const OBSERVED_SECTION_IDS = Object.keys(SECTION_LABELS);

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("home");

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const elements = OBSERVED_SECTION_IDS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => el !== null,
    );
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: "-30% 0px -55% 0px", threshold: [0.1, 0.35, 0.6] },
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const activeSectionLabel = SECTION_LABELS[activeSection] ?? "Beranda";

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

      {/* Mobile / Tablet Clean Island Navbar */}
      <header
        data-site-navbar
        className="fixed top-3.5 left-1/2 -translate-x-1/2 z-30 lg:hidden w-[calc(100%-1.5rem)] max-w-md transition-opacity duration-200"
      >
        <div
          className={`flex items-center justify-between gap-2 pl-3.5 pr-2 py-2 rounded-full border transition-all ${
            scrolled
              ? "bg-white/92 dark:bg-slate-900/92 backdrop-blur-2xl border-slate-200/90 dark:border-slate-700/80 shadow-xl"
              : "bg-white/75 dark:bg-slate-900/75 backdrop-blur-xl border-slate-200/70 dark:border-slate-800/70 shadow-md"
          }`}
        >
          <Link
            href="/#home"
            onClick={() => setMobileOpen(false)}
            className="flex min-w-0 items-center gap-2 text-left"
          >
            <span className="size-2 shrink-0 rounded-full bg-blue-600 animate-pulse" />
            <span className="text-sm font-black tracking-tight text-slate-900 dark:text-white shrink-0">
              Alvinzz
            </span>
            <span className="truncate text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              • {activeSectionLabel}
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-1">
            <Link
              href="/#packages"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center gap-1 rounded-full bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm shadow-blue-600/25 transition-colors"
            >
              <Sparkles className="w-3 h-3" />
              <span>Paket</span>
            </Link>

            <ThemeToggle />

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="p-2 rounded-full text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Buka navigasi"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="mt-2 p-3 rounded-3xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border border-slate-200 dark:border-slate-800 shadow-2xl">
            <nav aria-label="Navigasi seluler" className="grid grid-cols-2 gap-1.5">
              {NAV_LINKS.map((link) => {
                const isActive =
                  link.href.startsWith("/#") && link.href.slice(2) === activeSection;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold text-center transition-colors ${
                      isActive
                        ? "bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/60"
                        : "bg-slate-50/80 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <Link
                href="/layanan#packages"
                onClick={() => setMobileOpen(false)}
                className="col-span-2 mt-1 inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-blue-600 text-white text-center text-xs font-bold shadow-md shadow-blue-600/20"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Lihat Paket &amp; Konsultasi WA</span>
              </Link>
            </nav>
          </div>
        )}
      </header>
    </>
  );
}
