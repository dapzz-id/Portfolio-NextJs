import type { Metadata } from "next";
import { Space_Grotesk } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "./components/themes/Provider";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Kadavi Raditya Alvino | Full-Stack Software Engineer & System Architect",
  description:
    "Portofolio resmi Kadavi Raditya Alvino — Full-Stack Software Engineer spesialis pengembangan Sistem Informasi, ERP Multi-Role, Next.js, Go, dan PostgreSQL 16 berstandar keamanan OWASP Top 10.",
  icons: {
    icon: "/me2.jpg",
    apple: "/me2.jpg",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body
        className={`${spaceGrotesk.className} antialiased transition-colors duration-300 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50`}
      >
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
