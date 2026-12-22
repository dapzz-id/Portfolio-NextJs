import Link from "next/link";
import { Lock } from "lucide-react";

interface FooterProps {
  fullName?: string;
  headline?: string;
}

export default function Footer({ fullName, headline }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/50 py-10 mt-16">
      <div className="container mx-auto px-4 sm:px-6 lg:px-12 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
        <div>
          <p className="text-base font-bold text-slate-900 dark:text-white">
            {fullName ?? "Kadavi Raditya Alvino"}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {headline ?? "Full-Stack Software Engineer & System Architect"}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-500 dark:text-slate-400">
          <Link href="/" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
            Beranda
          </Link>
          <Link
            href="/layanan"
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            Layanan &amp; Paket
          </Link>
          <Link
            href="/#experience"
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            Pengalaman
          </Link>
          <Link
            href="/#projects"
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            Proyek
          </Link>
          <Link
            href="/#gallery"
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            Galeri
          </Link>
          <span className="hidden sm:inline text-slate-300 dark:text-slate-700">|</span>
          <span>&copy; {year} Hak Cipta Dilindungi.</span>
          <span className="hidden sm:inline text-slate-300 dark:text-slate-700">|</span>
          <Link
            href="/admin/login"
            className="inline-flex items-center gap-1 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            <Lock className="w-3 h-3" />
            <span>Admin</span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
