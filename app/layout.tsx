import type { Metadata } from "next";
import { Space_Grotesk } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "./components/themes/Provider";
import ConstellationBackground from "./components/ui/ConstellationBackground";
import CursorGlow from "./components/ui/CursorGlow";
import { getCanonicalSiteUrl } from "@/src/lib/seo";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  display: "swap",
});

const siteUrl = getCanonicalSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Kadavi Raditya Alvino | Full-Stack Software Engineer & Jasa Pembuatan Web App / ERP",
    template: "%s | Kadavi Raditya Alvino",
  },
  description:
    "Portofolio resmi dan layanan pengembangan aplikasi bisnis Kadavi Raditya Alvino — jasa pembuatan Web App Custom, Sistem Informasi, ERP Multi-Role, aplikasi mobile, dan konsultasi teknologi untuk perusahaan & instansi di Indonesia.",
  keywords: [
    "Kadavi Raditya Alvino",
    "Full-Stack Software Engineer Indonesia",
    "Jasa Pembuatan Web App Custom",
    "Jasa Pembuatan Sistem Informasi",
    "Jasa Pembuatan ERP",
    "Jasa Pembuatan Aplikasi Bisnis",
    "Developer Next.js Go Indonesia",
    "Jasa Pembuatan Website Bekasi",
  ],
  authors: [{ name: "Kadavi Raditya Alvino", url: siteUrl }],
  creator: "Kadavi Raditya Alvino",
  publisher: "Kadavi Raditya Alvino",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: siteUrl,
    siteName: "Kadavi Raditya Alvino",
    title: "Kadavi Raditya Alvino | Full-Stack Software Engineer & Jasa Web App / ERP",
    description:
      "Membangun sistem web custom, sistem informasi multi-peran, dan solusi ERP cepat serta terukur untuk perusahaan dan instansi.",
    images: [
      {
        url: "/me.jpg",
        width: 800,
        height: 800,
        alt: "Kadavi Raditya Alvino — Full-Stack Software Engineer",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kadavi Raditya Alvino | Full-Stack Software Engineer & Jasa Web App / ERP",
    description:
      "Portofolio proyek nyata dan paket layanan pembuatan Web App Custom, Sistem Informasi, & ERP.",
    images: ["/me.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/site-icon.png", type: "image/png", sizes: "256x256" },
    ],
    shortcut: ["/favicon.ico"],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body
        className={`${spaceGrotesk.className} antialiased transition-colors duration-300 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50`}
      >
        <ThemeProvider>
          <ConstellationBackground />
          <CursorGlow />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
