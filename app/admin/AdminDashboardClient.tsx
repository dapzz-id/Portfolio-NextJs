"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  Package,
  FolderKanban,
  Award,
  Inbox,
  ShieldCheck,
  UserCog,
  LogOut,
  ExternalLink,
  Plus,
  Trash2,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import type { AuthenticatedAdminContext } from "@/src/lib/security/auth";
import type {
  siteProfiles,
  servicePackages,
  projects,
  certifications,
  contactInquiries,
  securityAuditLogs,
} from "@/src/db/schema";

type TabId = "packages" | "projects" | "certifications" | "inquiries" | "profile" | "security";

interface AdminDashboardClientProps {
  actor: AuthenticatedAdminContext;
  initialProfile: typeof siteProfiles.$inferSelect | null;
  initialPackages: (typeof servicePackages.$inferSelect)[];
  initialProjects: (typeof projects.$inferSelect)[];
  initialCertifications: (typeof certifications.$inferSelect)[];
  initialInquiries: (typeof contactInquiries.$inferSelect)[];
  initialAuditLogs: (typeof securityAuditLogs.$inferSelect)[];
}

export default function AdminDashboardClient({
  actor,
  initialProfile,
  initialPackages,
  initialProjects,
  initialCertifications,
  initialInquiries,
  initialAuditLogs,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabId>("packages");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Profile state
  const [fullName, setFullName] = useState(initialProfile?.fullName ?? "Kadavi Raditya Alvino");
  const [headline, setHeadline] = useState(
    initialProfile?.headline ?? "Full-Stack Software Engineer & System Architect",
  );
  const [subheadline, setSubheadline] = useState(initialProfile?.subheadline ?? "");
  const [bio, setBio] = useState(initialProfile?.bio ?? "");
  const [location, setLocation] = useState(initialProfile?.location ?? "Bekasi, Indonesia");
  const [availabilityText, setAvailabilityText] = useState(
    initialProfile?.availabilityText ?? "Open for Full-Time & Enterprise Projects",
  );
  const [isAvailable, setIsAvailable] = useState(initialProfile?.isAvailable ?? true);
  const [yearsExperience, setYearsExperience] = useState(initialProfile?.yearsExperience ?? 3);
  const [avatarUrl, setAvatarUrl] = useState(initialProfile?.avatarUrl ?? "/me.jpg");
  const [cvUrl, setCvUrl] = useState(initialProfile?.cvUrl ?? "");
  const [whatsappNumber, setWhatsappNumber] = useState(initialProfile?.whatsappNumber ?? "");
  const [whatsappGreeting, setWhatsappGreeting] = useState(
    initialProfile?.whatsappGreeting ??
      "Halo Kadavi, saya tertarik berdiskusi mengenai kolaborasi / pengembangan sistem.",
  );
  const [emailPublic, setEmailPublic] = useState(
    initialProfile?.emailPublic ?? "kadaviradityaa@gmail.com",
  );

  // New Package form
  const [pkgName, setPkgName] = useState("");
  const [pkgSlug, setPkgSlug] = useState("");
  const [pkgCategory, setPkgCategory] = useState("Sistem Informasi & ERP");
  const [pkgTagline, setPkgTagline] = useState("");
  const [pkgPrice, setPkgPrice] = useState("");
  const [pkgDuration, setPkgDuration] = useState("4–8 Minggu");
  const [pkgDesc, setPkgDesc] = useState("");
  const [pkgFeatures, setPkgFeatures] = useState("");
  const [pkgTech, setPkgTech] = useState("Next.js, PostgreSQL 16, Redis, Nginx");
  const [pkgWaTemplate, setPkgWaTemplate] = useState("");
  const [pkgBadge, setPkgBadge] = useState("");
  const [pkgHighlight, setPkgHighlight] = useState(false);

  // New Project form
  const [projTitle, setProjTitle] = useState("");
  const [projCategory, setProjCategory] = useState("Platform ERP");
  const [projStatus, setProjStatus] = useState<"PRODUCTION" | "IN_PROGRESS" | "CASE_STUDY">(
    "PRODUCTION",
  );
  const [projSummary, setProjSummary] = useState("");
  const [projImpact, setProjImpact] = useState("");
  const [projTech, setProjTech] = useState("Go, Next.js, PostgreSQL 16, Redis");
  const [projGithub, setProjGithub] = useState("");
  const [projDemo, setProjDemo] = useState("");

  // New Certification form
  const [certTitle, setCertTitle] = useState("");
  const [certIssuer, setCertIssuer] = useState("");
  const [certYear, setCertYear] = useState("2026");
  const [certDesc, setCertDesc] = useState("");
  const [certImageUrl, setCertImageUrl] = useState("");

  // 2FA TOTP Setup state
  const [mfaQr, setMfaQr] = useState<string | null>(null);
  const [mfaManualKey, setMfaManualKey] = useState<string | null>(null);
  const [mfaCodeInput, setMfaCodeInput] = useState("");
  const [issuedRecoveryCodes, setIssuedRecoveryCodes] = useState<string[] | null>(null);

  const notify = (type: "ok" | "err", text: string) => {
    setFeedback({ type, text });
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const handleUploadR2 = async (
    file: File,
    folder: "images" | "documents",
    onUrl: (url: string) => void,
  ) => {
    setBusy(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.set("file", file);
      fd.set("folder", folder);
      fd.set("isPrivate", "false");

      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        asset?: { publicUrl: string | null; objectKey: string };
      };
      if (!res.ok || !data.ok || !data.asset) {
        notify("err", data.error ?? "Upload R2 gagal.");
        return;
      }
      if (data.asset.publicUrl) {
        onUrl(data.asset.publicUrl);
        notify("ok", "File berhasil dikompresi & diunggah ke Cloudflare R2.");
      } else {
        notify("ok", `Tersimpan di R2 (${data.asset.objectKey}). Set R2_PUBLIC_HOSTNAME untuk URL publik.`);
      }
    } catch {
      notify("err", "Gagal mengunggah ke R2.");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          headline,
          subheadline,
          bio,
          location,
          availabilityText,
          isAvailable,
          yearsExperience: Number(yearsExperience),
          avatarUrl,
          cvUrl: cvUrl || null,
          whatsappNumber: whatsappNumber.replace(/[^\d]/g, ""),
          whatsappGreeting,
          emailPublic,
          socialLinks: initialProfile?.socialLinks ?? [],
          managedDomains: initialProfile?.managedDomains ?? [],
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        notify("err", data.error ?? "Gagal menyimpan profil.");
        return;
      }
      notify("ok", "Profil utama & nomor WhatsApp berhasil diperbarui.");
      router.refresh();
    } catch {
      notify("err", "Kesalahan jaringan saat menyimpan profil.");
    } finally {
      setBusy(false);
    }
  };

  const handleCreatePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const featuresArr = pkgFeatures
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      const techArr = pkgTech
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch("/api/admin/packages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: pkgSlug,
          name: pkgName,
          tagline: pkgTagline,
          category: pkgCategory,
          priceLabel: pkgPrice,
          estimatedDuration: pkgDuration,
          description: pkgDesc,
          features: featuresArr,
          techHighlights: techArr,
          whatsappTemplate: pkgWaTemplate,
          badgeText: pkgBadge || null,
          isHighlighted: pkgHighlight,
          isPublished: true,
          sortOrder: initialPackages.length + 1,
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        notify("err", data.error ?? "Gagal menambahkan paket.");
        return;
      }
      notify("ok", "Paket layanan baru berhasil ditambahkan.");
      setPkgName("");
      setPkgSlug("");
      setPkgTagline("");
      setPkgPrice("");
      setPkgDesc("");
      setPkgFeatures("");
      setPkgWaTemplate("");
      setPkgBadge("");
      router.refresh();
    } catch {
      notify("err", "Gagal menyimpan paket.");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteItem = async (endpoint: string, label: string) => {
    if (!window.confirm(`Hapus ${label} ini secara permanen?`)) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(endpoint, { method: "DELETE" });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        notify("err", data.error ?? "Gagal menghapus data.");
        return;
      }
      notify("ok", `${label} berhasil dihapus.`);
      router.refresh();
    } catch {
      notify("err", "Kesalahan jaringan.");
    } finally {
      setBusy(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const techStack = projTech
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch("/api/admin/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: projTitle,
          category: projCategory,
          status: projStatus,
          summary: projSummary,
          impactMetric: projImpact || null,
          techStack,
          gradient: "from-blue-500 to-cyan-400",
          githubUrl: projGithub || null,
          liveDemoUrl: projDemo || null,
          isFeatured: true,
          isPublished: true,
          sortOrder: initialProjects.length + 1,
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        notify("err", data.error ?? "Gagal menambahkan proyek.");
        return;
      }
      notify("ok", "Proyek baru berhasil ditambahkan.");
      setProjTitle("");
      setProjSummary("");
      setProjImpact("");
      setProjGithub("");
      setProjDemo("");
      router.refresh();
    } catch {
      notify("err", "Gagal menyimpan proyek.");
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCertification = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/certifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: certTitle,
          issuer: certIssuer,
          issuedYear: certYear,
          description: certDesc,
          imageUrl: certImageUrl,
          accent: "blue",
          sortOrder: initialCertifications.length + 1,
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        notify("err", data.error ?? "Gagal menyimpan sertifikasi.");
        return;
      }
      notify("ok", "Sertifikasi baru berhasil disimpan.");
      setCertTitle("");
      setCertIssuer("");
      setCertDesc("");
      setCertImageUrl("");
      router.refresh();
    } catch {
      notify("err", "Kesalahan jaringan.");
    } finally {
      setBusy(false);
    }
  };

  const handleToggleInquiryRead = async (id: string, isRead: boolean) => {
    await fetch("/api/admin/inquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isRead }),
    });
    router.refresh();
  };

  const handleStartMfaSetup = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/mfa/setup", { method: "POST" });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        qrDataUrl?: string;
        manualKey?: string;
      };
      if (!res.ok || !data.ok || !data.qrDataUrl) {
        notify("err", data.error ?? "Gagal membuat kunci 2FA.");
        return;
      }
      setMfaQr(data.qrDataUrl);
      setMfaManualKey(data.manualKey ?? null);
    } catch {
      notify("err", "Gagal memulai setup 2FA.");
    } finally {
      setBusy(false);
    }
  };

  const handleActivateMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/mfa/setup", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: mfaCodeInput.trim() }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        recoveryCodes?: string[];
      };
      if (!res.ok || !data.ok) {
        notify("err", data.error ?? "Aktivasi 2FA gagal.");
        return;
      }
      setIssuedRecoveryCodes(data.recoveryCodes ?? []);
      setMfaQr(null);
      setMfaCodeInput("");
      notify("ok", "2FA TOTP berhasil diaktifkan! Simpan Recovery Codes Anda di tempat aman.");
      router.refresh();
    } catch {
      notify("err", "Gagal mengaktifkan 2FA.");
    } finally {
      setBusy(false);
    }
  };

  const unreadCount = initialInquiries.filter((i) => !i.isRead).length;

  const tabs: { id: TabId; label: string; icon: typeof Package; badge?: number }[] = [
    { id: "packages", label: "Paket Layanan (WA)", icon: Package, badge: initialPackages.length },
    { id: "projects", label: "Proyek", icon: FolderKanban, badge: initialProjects.length },
    { id: "certifications", label: "Sertifikasi", icon: Award, badge: initialCertifications.length },
    { id: "inquiries", label: "Pesan HR/Client", icon: Inbox, badge: unreadCount || undefined },
    { id: "profile", label: "Profil & Nomor WA", icon: UserCog },
    { id: "security", label: "2FA & Security Audit", icon: ShieldCheck },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white font-bold flex items-center justify-center shadow-md">
              KR
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold">Portfolioku CMS &amp; Security Center</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Masuk sebagai <span className="font-semibold">{actor.email}</span> ({actor.role}) •{" "}
                {actor.totpEnabled ? "2FA Aktif" : "2FA Belum Aktif"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Lihat Web Publik
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/50 hover:bg-rose-100 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {feedback && (
          <div
            className={`mb-6 flex items-center gap-2.5 rounded-2xl p-4 text-sm border ${
              feedback.type === "ok"
                ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
                : "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300"
            }`}
          >
            {feedback.type === "ok" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-2 mb-8">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  active
                    ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                    : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* TAB: PAKET LAYANAN WHATSAPP */}
        {activeTab === "packages" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Plus className="w-5 h-5 text-blue-600" />
                Tambah Paket Layanan Baru
              </h2>
              <form onSubmit={handleCreatePackage} className="space-y-3.5 text-sm">
                <input
                  required
                  placeholder="Nama Paket (misal: Sistem Informasi HRIS)"
                  value={pkgName}
                  onChange={(e) => {
                    setPkgName(e.target.value);
                    setPkgSlug(
                      e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/^-|-$/g, ""),
                    );
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="slug-paket"
                    value={pkgSlug}
                    onChange={(e) => setPkgSlug(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-xs"
                  />
                  <input
                    required
                    placeholder="Kategori (Sistem Informasi & ERP)"
                    value={pkgCategory}
                    onChange={(e) => setPkgCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  />
                </div>
                <input
                  required
                  placeholder="Tagline singkat memikat klien"
                  value={pkgTagline}
                  onChange={(e) => setPkgTagline(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="Label Harga (Mulai Rp 10 Jt)"
                    value={pkgPrice}
                    onChange={(e) => setPkgPrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  />
                  <input
                    required
                    placeholder="Estimasi Durasi (4–8 Minggu)"
                    value={pkgDuration}
                    onChange={(e) => setPkgDuration(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  />
                </div>
                <textarea
                  required
                  rows={3}
                  placeholder="Deskripsi nilai bisnis paket..."
                  value={pkgDesc}
                  onChange={(e) => setPkgDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
                <textarea
                  required
                  rows={4}
                  placeholder={"Daftar fitur (satu baris per fitur)\nContoh:\nMulti-role RBAC\nIntegrasi PostgreSQL 16"}
                  value={pkgFeatures}
                  onChange={(e) => setPkgFeatures(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
                <input
                  required
                  placeholder="Tech Highlights (pisahkan koma: Go, Next.js, PostgreSQL 16)"
                  value={pkgTech}
                  onChange={(e) => setPkgTech(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
                <textarea
                  required
                  rows={2}
                  placeholder="Template pesan otomatis ke WhatsApp saat diklik klien..."
                  value={pkgWaTemplate}
                  onChange={(e) => setPkgWaTemplate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
                <div className="flex items-center justify-between gap-3">
                  <input
                    placeholder="Badge (opsional: Paling Diminati)"
                    value={pkgBadge}
                    onChange={(e) => setPkgBadge(e.target.value)}
                    className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  />
                  <label className="flex items-center gap-2 text-xs font-medium">
                    <input
                      type="checkbox"
                      checked={pkgHighlight}
                      onChange={(e) => setPkgHighlight(e.target.checked)}
                    />
                    Highlight Utama
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "Simpan Paket Layanan"}
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 space-y-4">
              {initialPackages.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
                  Belum ada paket layanan di PostgreSQL. Tambahkan lewat form di kiri atau jalankan{" "}
                  <code className="font-mono">pnpm db:seed</code>.
                </div>
              ) : (
                initialPackages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex items-start justify-between gap-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                          {pkg.category}
                        </span>
                        {pkg.badgeText && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
                            {pkg.badgeText}
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-bold">{pkg.name}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {pkg.priceLabel} • Estimasi {pkg.estimatedDuration}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-2">
                        {pkg.tagline}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDeleteItem(`/api/admin/packages/${pkg.id}`, pkg.name)}
                      className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                      aria-label="Hapus paket"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB: PROYEK */}
        {activeTab === "projects" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Plus className="w-5 h-5 text-blue-600" />
                Tambah Proyek Portofolio
              </h2>
              <form onSubmit={handleCreateProject} className="space-y-3.5 text-sm">
                <input
                  required
                  placeholder="Judul Proyek"
                  value={projTitle}
                  onChange={(e) => setProjTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="Kategori"
                    value={projCategory}
                    onChange={(e) => setProjCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  />
                  <select
                    value={projStatus}
                    onChange={(e) =>
                      setProjStatus(e.target.value as "PRODUCTION" | "IN_PROGRESS" | "CASE_STUDY")
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  >
                    <option value="PRODUCTION">Production</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="CASE_STUDY">Case Study</option>
                  </select>
                </div>
                <textarea
                  required
                  rows={3}
                  placeholder="Ringkasan arsitektur & solusi..."
                  value={projSummary}
                  onChange={(e) => setProjSummary(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
                <input
                  placeholder="Metrik Dampak HR/Bisnis (misal: Memangkas waktu presensi 70%)"
                  value={projImpact}
                  onChange={(e) => setProjImpact(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
                <input
                  required
                  placeholder="Tech Stack (pisahkan koma: Go, PostgreSQL 16, Next.js)"
                  value={projTech}
                  onChange={(e) => setProjTech(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
                <input
                  placeholder="GitHub URL (https://github.com/...)"
                  value={projGithub}
                  onChange={(e) => setProjGithub(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
                <input
                  placeholder="Live Demo URL (https://...)"
                  value={projDemo}
                  onChange={(e) => setProjDemo(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer"
                >
                  Simpan Proyek
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 space-y-4">
              {initialProjects.map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex items-start justify-between gap-4"
                >
                  <div>
                    <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                      {p.category} • {p.status}
                    </span>
                    <h3 className="text-base font-bold">{p.title}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{p.summary}</p>
                  </div>
                  <button
                    onClick={() => handleDeleteItem(`/api/admin/projects/${p.id}`, p.title)}
                    className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: SERTIFIKASI & UPLOAD R2 */}
        {activeTab === "certifications" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Plus className="w-5 h-5 text-blue-600" />
                Tambah Sertifikasi (Cloudflare R2 WebP)
              </h2>
              <form onSubmit={handleCreateCertification} className="space-y-3.5 text-sm">
                <input
                  required
                  placeholder="Nama Sertifikasi"
                  value={certTitle}
                  onChange={(e) => setCertTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
                <div className="grid grid-cols-3 gap-3">
                  <input
                    required
                    placeholder="Penerbit (BNSP / AWS)"
                    value={certIssuer}
                    onChange={(e) => setCertIssuer(e.target.value)}
                    className="col-span-2 w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  />
                  <input
                    required
                    placeholder="Tahun"
                    value={certYear}
                    onChange={(e) => setCertYear(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  />
                </div>
                <textarea
                  required
                  rows={3}
                  placeholder="Deskripsi kompetensi..."
                  value={certDesc}
                  onChange={(e) => setCertDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
                <div className="space-y-2">
                  <input
                    required
                    placeholder="URL Gambar Sertifikat (atau upload ke R2 di bawah)"
                    value={certImageUrl}
                    onChange={(e) => setCertImageUrl(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  />
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700">
                    <Upload className="w-3.5 h-3.5" />
                    Upload &amp; Kompres WebP ke R2
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadR2(f, "images", (url) => setCertImageUrl(url));
                      }}
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer"
                >
                  Simpan Sertifikasi
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 space-y-4">
              {initialCertifications.map((c) => (
                <div
                  key={c.id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex items-start justify-between gap-4"
                >
                  <div>
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      {c.issuer} • {c.issuedYear}
                    </span>
                    <h3 className="text-base font-bold">{c.title}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{c.description}</p>
                  </div>
                  <button
                    onClick={() =>
                      handleDeleteItem(`/api/admin/certifications/${c.id}`, c.title)
                    }
                    className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: PESAN MASUK HR / CLIENT */}
        {activeTab === "inquiries" && (
          <div className="space-y-4">
            {initialInquiries.length === 0 ? (
              <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-12 text-center text-sm text-slate-500">
                Belum ada pesan masuk dari HR atau Klien.
              </div>
            ) : (
              initialInquiries.map((inq) => (
                <div
                  key={inq.id}
                  className={`rounded-2xl border p-6 ${
                    inq.isRead
                      ? "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                      : "bg-blue-50/40 dark:bg-blue-950/20 border-blue-300 dark:border-blue-800"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                    <div>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 mr-2">
                        {inq.inquiryType}
                      </span>
                      <strong className="text-sm">{inq.senderName}</strong>{" "}
                      <span className="text-xs text-slate-500">
                        ({inq.senderEmail}
                        {inq.companyOrOrg ? ` • ${inq.companyOrOrg}` : ""})
                      </span>
                    </div>
                    <button
                      onClick={() => handleToggleInquiryRead(inq.id, !inq.isRead)}
                      className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      {inq.isRead ? "Tandai Belum Dibaca" : "Tandai Sudah Dibaca"}
                    </button>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line">
                    {inq.message}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB: PROFIL & NOMOR WHATSAPP */}
        {activeTab === "profile" && (
          <form
            onSubmit={handleSaveProfile}
            className="max-w-3xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-4 text-sm"
          >
            <h2 className="text-lg font-bold mb-2">Pengaturan Profil Eksekutif &amp; WhatsApp</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Nama Lengkap</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Nomor WhatsApp Tujuan Paket (Format 628...)
                </label>
                <input
                  placeholder="6281234567890"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-emerald-400/60 dark:border-emerald-700 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Headline Utama (HR &amp; Client)</label>
              <input
                required
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Sub-headline</label>
              <input
                required
                value={subheadline}
                onChange={(e) => setSubheadline(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Ringkasan Profesional</label>
              <textarea
                required
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Lokasi</label>
                <input
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Tahun Pengalaman</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={yearsExperience}
                  onChange={(e) => setYearsExperience(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Email Publik</label>
                <input
                  type="email"
                  required
                  value={emailPublic}
                  onChange={(e) => setEmailPublic(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Teks Badge Ketersediaan</label>
                <input
                  required
                  value={availabilityText}
                  onChange={(e) => setAvailabilityText(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">URL Foto Profil / Avatar (R2)</label>
                <div className="flex gap-2">
                  <input
                    required
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  />
                  <label className="px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold cursor-pointer flex items-center">
                    <Upload className="w-4 h-4" />
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadR2(f, "images", (url) => setAvatarUrl(url));
                      }}
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">URL CV / Resume PDF (R2)</label>
                <div className="flex gap-2">
                  <input
                    placeholder="https://... atau upload PDF"
                    value={cvUrl}
                    onChange={(e) => setCvUrl(e.target.value)}
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  />
                  <label className="px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold cursor-pointer flex items-center">
                    <Upload className="w-4 h-4" />
                    <input
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadR2(f, "documents", (url) => setCvUrl(url));
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Pesan Sapaan Umum WhatsApp</label>
              <input
                required
                value={whatsappGreeting}
                onChange={(e) => setWhatsappGreeting(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
              />
              Tampilkan indikator hijau &ldquo;Available for Hire / Projects&rdquo; di Hero
            </label>

            <div className="pt-2">
              <button
                type="submit"
                disabled={busy}
                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer"
              >
                Simpan Perubahan Profil
              </button>
            </div>
          </form>
        )}

        {/* TAB: 2FA TOTP & SECURITY AUDIT LOGS */}
        {activeTab === "security" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <h2 className="text-lg font-bold">Autentikasi Dua Faktor (RFC 6238 TOTP)</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Status saat ini:{" "}
                <strong
                  className={
                    actor.totpEnabled
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-amber-600 dark:text-amber-400"
                  }
                >
                  {actor.totpEnabled ? "Aktif (Terenkripsi AES-256-GCM)" : "Belum Diaktifkan"}
                </strong>
              </p>

              {!mfaQr && (
                <button
                  onClick={handleStartMfaSetup}
                  disabled={busy}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  {actor.totpEnabled ? "Konfigurasi Ulang 2FA & Recovery Codes" : "Aktifkan 2FA TOTP Sekarang"}
                </button>
              )}

              {mfaQr && (
                <form onSubmit={handleActivateMfa} className="space-y-4 pt-2">
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col items-center">
                    <Image
                      src={mfaQr}
                      alt="TOTP QR Code"
                      width={200}
                      height={200}
                      unoptimized
                      className="rounded-xl"
                    />
                    {mfaManualKey && (
                      <p className="mt-2 text-[11px] font-mono text-slate-500 break-all text-center">
                        Manual Key: {mfaManualKey}
                      </p>
                    )}
                  </div>
                  <input
                    required
                    maxLength={6}
                    placeholder="Masukkan 6-digit kode dari Google Authenticator"
                    value={mfaCodeInput}
                    onChange={(e) => setMfaCodeInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center font-mono tracking-widest"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Verifikasi &amp; Aktifkan 2FA
                  </button>
                </form>
              )}

              {issuedRecoveryCodes && (
                <div className="p-4 rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 space-y-2">
                  <p className="text-xs font-bold text-amber-900 dark:text-amber-300">
                    SIMPAN 8 SINGLE-USE RECOVERY CODES INI SEKARANG (Hanya ditampilkan satu kali):
                  </p>
                  <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                    {issuedRecoveryCodes.map((rc) => (
                      <div
                        key={rc}
                        className="px-2.5 py-1.5 rounded bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 text-center"
                      >
                        {rc}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
              <h2 className="text-lg font-bold mb-4">Log Audit Keamanan Terbaru (OWASP A09)</h2>
              <div className="space-y-2.5 max-h-120 overflow-y-auto pr-1">
                {initialAuditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 text-xs flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                        {log.event}
                      </span>
                      <span className="text-slate-500 ml-2">IP: {log.ipAddress}</span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">
                      {new Date(log.createdAt).toLocaleString("id-ID")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
