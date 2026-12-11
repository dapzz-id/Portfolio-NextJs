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
  GraduationCap,
  Layers,
  LogOut,
  ExternalLink,
  Plus,
  Pencil,
  Trash2,
  Upload,
  Loader2,
  X,
} from "lucide-react";
import { showConfirmDelete, showErrorAlert, showSuccessAlert } from "@/app/lib/swal";
import ImageCropperModal, {
  CROP_PRESETS,
  type CropPreset,
} from "@/app/components/ui/ImageCropperModal";
import type { AuthenticatedAdminContext } from "@/src/lib/security/auth";
import type {
  siteProfiles,
  servicePackages,
  projects,
  certifications,
  contactInquiries,
  securityAuditLogs,
  educations,
  techStacks,
} from "@/src/db/schema";
import { EducationEditor, TechStackEditor } from "./PortfolioContentEditor";
import { SocialLinksEditor, type SocialLinkDraft } from "./SocialLinksEditor";
import { ManagedDomainsEditor, type ManagedDomainDraft } from "./ManagedDomainsEditor";

type TabId = "packages" | "projects" | "certifications" | "inquiries" | "profile" | "security"
  | "education" | "tech-stack";

interface AdminDashboardClientProps {
  actor: AuthenticatedAdminContext;
  initialProfile: typeof siteProfiles.$inferSelect | null;
  initialPackages: (typeof servicePackages.$inferSelect)[];
  initialProjects: (typeof projects.$inferSelect)[];
  initialCertifications: (typeof certifications.$inferSelect)[];
  initialInquiries: (typeof contactInquiries.$inferSelect)[];
  initialAuditLogs: (typeof securityAuditLogs.$inferSelect)[];
  initialEducations: (typeof educations.$inferSelect)[];
  initialStacks: (typeof techStacks.$inferSelect)[];
}

export default function AdminDashboardClient({
  actor,
  initialProfile,
  initialPackages,
  initialProjects,
  initialCertifications,
  initialInquiries,
  initialAuditLogs,
  initialEducations,
  initialStacks,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabId>("packages");
  const [socialLinks, setSocialLinks] = useState<SocialLinkDraft[]>(() =>
    (initialProfile?.socialLinks ?? []).map((link, index) => ({ ...link, key: String(index) })),
  );
  const [socialLinksDirty, setSocialLinksDirty] = useState(false);
  const [managedDomains, setManagedDomains] = useState<ManagedDomainDraft[]>(() =>
    (initialProfile?.managedDomains ?? []).map((domain, index) => ({ ...domain, key: String(index) })),
  );
  const [managedDomainsDirty, setManagedDomainsDirty] = useState(false);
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
    initialProfile?.availabilityText ?? "Tersedia untuk Rekrutmen & Proyek",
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

  // Package Add/Edit form
  const [editingPkgId, setEditingPkgId] = useState<string | null>(null);
  const [pkgName, setPkgName] = useState("");
  const [pkgSlug, setPkgSlug] = useState("");
  const [pkgCategory, setPkgCategory] = useState("Sistem Informasi & ERP");
  const [pkgTagline, setPkgTagline] = useState("");
  const [pkgPrice, setPkgPrice] = useState("");
  const [pkgDuration, setPkgDuration] = useState("4–8 Minggu");
  const [pkgDesc, setPkgDesc] = useState("");
  const [pkgFeatures, setPkgFeatures] = useState("");
  const [pkgTech, setPkgTech] = useState("Next.js, PostgreSQL, Go, Nginx");
  const [pkgWaTemplate, setPkgWaTemplate] = useState("");
  const [pkgBadge, setPkgBadge] = useState("");
  const [pkgHighlight, setPkgHighlight] = useState(false);

  // Project Add/Edit form
  const [editingProjId, setEditingProjId] = useState<string | null>(null);
  const [projTitle, setProjTitle] = useState("");
  const [projCategory, setProjCategory] = useState("Platform ERP");
  const [projStatus, setProjStatus] = useState<"PRODUCTION" | "IN_PROGRESS" | "CASE_STUDY">(
    "PRODUCTION",
  );
  const [projSummary, setProjSummary] = useState("");
  const [projImpact, setProjImpact] = useState("");
  const [projTech, setProjTech] = useState("Go, Next.js, PostgreSQL");
  const [projGithub, setProjGithub] = useState("");
  const [projDemo, setProjDemo] = useState("");
  const [projThumbnailUrl, setProjThumbnailUrl] = useState("");

  // Image Cropper modal state
  const [cropState, setCropState] = useState<{
    file: File;
    preset: CropPreset;
    onComplete: (url: string) => void;
  } | null>(null);

  // Certification Add form
  const [certTitle, setCertTitle] = useState("");
  const [certIssuer, setCertIssuer] = useState("");
  const [certYear, setCertYear] = useState("2026");
  const [certDesc, setCertDesc] = useState("");
  const [certImageUrl, setCertImageUrl] = useState("");

  // 2FA Setup state
  const [mfaQr, setMfaQr] = useState<string | null>(null);
  const [mfaManualKey, setMfaManualKey] = useState<string | null>(null);
  const [mfaCodeInput, setMfaCodeInput] = useState("");
  const [issuedRecoveryCodes, setIssuedRecoveryCodes] = useState<string[] | null>(null);

  const resetPackageForm = () => {
    setEditingPkgId(null);
    setPkgName("");
    setPkgSlug("");
    setPkgCategory("Sistem Informasi & ERP");
    setPkgTagline("");
    setPkgPrice("");
    setPkgDuration("4–8 Minggu");
    setPkgDesc("");
    setPkgFeatures("");
    setPkgTech("Next.js, PostgreSQL, Go, Nginx");
    setPkgWaTemplate("");
    setPkgBadge("");
    setPkgHighlight(false);
  };

  const startEditPackage = (pkg: typeof servicePackages.$inferSelect) => {
    setEditingPkgId(pkg.id);
    setPkgName(pkg.name);
    setPkgSlug(pkg.slug);
    setPkgCategory(pkg.category);
    setPkgTagline(pkg.tagline);
    setPkgPrice(pkg.priceLabel);
    setPkgDuration(pkg.estimatedDuration);
    setPkgDesc(pkg.description);
    setPkgFeatures(pkg.features.join("\n"));
    setPkgTech(pkg.techHighlights.join(", "));
    setPkgWaTemplate(pkg.whatsappTemplate);
    setPkgBadge(pkg.badgeText ?? "");
    setPkgHighlight(pkg.isHighlighted);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetProjectForm = () => {
    setEditingProjId(null);
    setProjTitle("");
    setProjCategory("Platform ERP");
    setProjStatus("PRODUCTION");
    setProjSummary("");
    setProjImpact("");
    setProjTech("Go, Next.js, PostgreSQL");
    setProjGithub("");
    setProjDemo("");
    setProjThumbnailUrl("");
  };

  const startEditProject = (p: typeof projects.$inferSelect) => {
    setEditingProjId(p.id);
    setProjTitle(p.title);
    setProjCategory(p.category);
    setProjStatus(
      p.status === "IN_PROGRESS" || p.status === "CASE_STUDY" ? p.status : "PRODUCTION",
    );
    setProjSummary(p.summary);
    setProjImpact(p.impactMetric ?? "");
    setProjTech(p.techStack.join(", "));
    setProjGithub(p.githubUrl ?? "");
    setProjDemo(p.liveDemoUrl ?? "");
    setProjThumbnailUrl(p.thumbnailUrl ?? "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    await showSuccessAlert("Berhasil Keluar", "Sesi Anda telah diakhiri dengan aman.");
    router.push("/admin/login");
    router.refresh();
  };

  const openImageCropper = async (
    file: File,
    preset: CropPreset,
    onComplete: (url: string) => void,
  ) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      await showErrorAlert("Format Tidak Didukung", "Gunakan gambar berformat JPG, PNG, atau WebP.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      await showErrorAlert("Ukuran Terlalu Besar", "Ukuran gambar maksimal 10 MB sebelum dipotong.");
      return;
    }
    setCropState({ file, preset, onComplete });
  };

  const handleUploadFile = async (
    file: File,
    folder: "images" | "documents",
    onUrl: (url: string) => void,
  ) => {
    setBusy(true);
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
        await showErrorAlert("Upload Gagal", data.error ?? "File gagal diunggah. Coba lagi.");
        return;
      }
      if (data.asset.publicUrl) {
        onUrl(data.asset.publicUrl);
        await showSuccessAlert("Upload Berhasil", "File berhasil diunggah dan siap disimpan.");
      } else {
        await showSuccessAlert("File Tersimpan", "File berhasil diunggah ke penyimpanan cloud.");
      }
    } catch {
      await showErrorAlert("Koneksi Bermasalah", "Gagal mengunggah file. Silakan coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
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
          socialLinks: socialLinksDirty
            ? socialLinks.map(({ platform, label, url }) => ({ platform, label, url }))
            : undefined,
          managedDomains: managedDomainsDirty
            ? managedDomains.map(({ name, url }) => ({ name, url }))
            : undefined,
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        await showErrorAlert("Gagal Menyimpan", data.error ?? "Perubahan profil belum tersimpan.");
        return;
      }
      setSocialLinksDirty(false);
      setManagedDomainsDirty(false);
      await showSuccessAlert("Profil Diperbarui", "Perubahan profil & nomor WhatsApp berhasil disimpan.");
      router.refresh();
    } catch {
      await showErrorAlert("Koneksi Bermasalah", "Tidak dapat terhubung ke server.");
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const featuresArr = pkgFeatures
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      const techArr = pkgTech
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const isEdit = Boolean(editingPkgId);
      const endpoint = isEdit ? `/api/admin/packages/${editingPkgId}` : "/api/admin/packages";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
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
          sortOrder: isEdit ? 1 : initialPackages.length + 1,
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        await showErrorAlert(
          isEdit ? "Gagal Memperbarui Paket" : "Gagal Menambahkan Paket",
          data.error ?? "Mohon periksa kembali isian formulir Anda.",
        );
        return;
      }
      await showSuccessAlert(
        isEdit ? "Paket Diperbarui" : "Paket Ditambahkan",
        isEdit
          ? `Paket "${pkgName}" berhasil diperbarui.`
          : `Paket "${pkgName}" berhasil ditambahkan ke halaman utama.`,
      );
      resetPackageForm();
      router.refresh();
    } catch {
      await showErrorAlert("Koneksi Bermasalah", "Gagal menyimpan data paket.");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteItem = async (endpoint: string, label: string) => {
    const confirmed = await showConfirmDelete(label);
    if (!confirmed) return;

    setBusy(true);
    try {
      const res = await fetch(endpoint, { method: "DELETE" });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        await showErrorAlert("Gagal Menghapus", data.error ?? "Data tidak dapat dihapus.");
        return;
      }
      await showSuccessAlert("Berhasil Dihapus", `"${label}" telah dihapus.`);
      router.refresh();
    } catch {
      await showErrorAlert("Koneksi Bermasalah", "Gagal menghubungi server.");
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const techStack = projTech
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const isEdit = Boolean(editingProjId);
      const endpoint = isEdit ? `/api/admin/projects/${editingProjId}` : "/api/admin/projects";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: projTitle,
          category: projCategory,
          status: projStatus,
          summary: projSummary,
          impactMetric: projImpact || null,
          techStack,
          gradient: "from-blue-500 to-cyan-400",
          thumbnailUrl: projThumbnailUrl || null,
          githubUrl: projGithub || null,
          liveDemoUrl: projDemo || null,
          isFeatured: true,
          isPublished: true,
          sortOrder: isEdit ? 1 : initialProjects.length + 1,
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        await showErrorAlert(
          isEdit ? "Gagal Memperbarui Proyek" : "Gagal Menambahkan Proyek",
          data.error ?? "Mohon periksa kembali isian formulir Anda.",
        );
        return;
      }
      await showSuccessAlert(
        isEdit ? "Proyek Diperbarui" : "Proyek Ditambahkan",
        isEdit
          ? `Proyek "${projTitle}" berhasil diperbarui.`
          : `Proyek "${projTitle}" berhasil ditambahkan.`,
      );
      resetProjectForm();
      router.refresh();
    } catch {
      await showErrorAlert("Koneksi Bermasalah", "Gagal menyimpan data proyek.");
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCertification = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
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
        await showErrorAlert("Gagal Menyimpan Sertifikasi", data.error ?? "Periksa kembali isian Anda.");
        return;
      }
      await showSuccessAlert("Sertifikasi Ditambahkan", `"${certTitle}" berhasil disimpan.`);
      setCertTitle("");
      setCertIssuer("");
      setCertDesc("");
      setCertImageUrl("");
      router.refresh();
    } catch {
      await showErrorAlert("Koneksi Bermasalah", "Gagal menyimpan sertifikasi.");
    } finally {
      setBusy(false);
    }
  };

  const handleToggleInquiryRead = async (id: string, isRead: boolean) => {
    const res = await fetch("/api/admin/inquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isRead }),
    });
    if (res.ok) {
      await showSuccessAlert(
        "Status Diperbarui",
        isRead ? "Pesan ditandai sudah dibaca." : "Pesan ditandai belum dibaca.",
      );
      router.refresh();
    } else {
      await showErrorAlert("Gagal Memperbarui", "Tidak dapat mengubah status pesan.");
    }
  };

  const handleStartMfaSetup = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/mfa/setup", { method: "POST" });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        qrDataUrl?: string;
        manualKey?: string;
      };
      if (!res.ok || !data.ok || !data.qrDataUrl) {
        await showErrorAlert("Gagal Menyiapkan Verifikasi", data.error ?? "Silakan coba lagi.");
        return;
      }
      setMfaQr(data.qrDataUrl);
      setMfaManualKey(data.manualKey ?? null);
    } catch {
      await showErrorAlert("Koneksi Bermasalah", "Gagal memulai pengaturan verifikasi 2 langkah.");
    } finally {
      setBusy(false);
    }
  };

  const handleActivateMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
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
        await showErrorAlert("Aktivasi Gagal", data.error ?? "Kode 6-digit tidak cocok.");
        return;
      }
      setIssuedRecoveryCodes(data.recoveryCodes ?? []);
      setMfaQr(null);
      setMfaCodeInput("");
      await showSuccessAlert(
        "Verifikasi 2 Langkah Aktif!",
        "Simpan 8 kode pemulihan cadangan yang tampil di layar di tempat yang aman.",
      );
      router.refresh();
    } catch {
      await showErrorAlert("Koneksi Bermasalah", "Gagal mengaktifkan verifikasi 2 langkah.");
    } finally {
      setBusy(false);
    }
  };

  const unreadCount = initialInquiries.filter((i) => !i.isRead).length;

  const tabs: { id: TabId; label: string; icon: typeof Package; badge?: number }[] = [
    { id: "packages", label: "Paket Layanan (WA)", icon: Package, badge: initialPackages.length },
    { id: "projects", label: "Proyek", icon: FolderKanban, badge: initialProjects.length },
    { id: "certifications", label: "Sertifikasi", icon: Award, badge: initialCertifications.length },
    { id: "inquiries", label: "Pesan Masuk", icon: Inbox, badge: unreadCount || undefined },
    { id: "profile", label: "Profil & Nomor WA", icon: UserCog },
    { id: "security", label: "Keamanan Akun", icon: ShieldCheck },
    { id: "education", label: "Pendidikan", icon: GraduationCap, badge: initialEducations.length },
    { id: "tech-stack", label: "Tech Stack", icon: Layers, badge: initialStacks.length },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-base sm:text-lg font-bold">Dashboard Pengelola Portofolio</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Masuk sebagai <span className="font-semibold">{actor.email}</span> •{" "}
              {actor.totpEnabled ? "Verifikasi 2 Langkah Aktif" : "Verifikasi 2 Langkah Belum Aktif"}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Lihat Website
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
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  {editingPkgId ? (
                    <Pencil className="w-5 h-5 text-amber-500" />
                  ) : (
                    <Plus className="w-5 h-5 text-blue-600" />
                  )}
                  {editingPkgId ? "Edit Paket Layanan" : "Tambah Paket Layanan Baru"}
                </h2>
                {editingPkgId && (
                  <button
                    type="button"
                    onClick={resetPackageForm}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    Batal Edit
                  </button>
                )}
              </div>

              <form onSubmit={handleSubmitPackage} className="space-y-3.5 text-sm">
                <input
                  required
                  placeholder="Nama Paket (misal: Sistem Informasi HRIS)"
                  value={pkgName}
                  onChange={(e) => {
                    setPkgName(e.target.value);
                    if (!editingPkgId) {
                      setPkgSlug(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, "-")
                          .replace(/^-|-$/g, ""),
                      );
                    }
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
                    placeholder="Kategori"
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
                  placeholder="Deskripsi manfaat paket..."
                  value={pkgDesc}
                  onChange={(e) => setPkgDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
                <textarea
                  required
                  rows={4}
                  placeholder={"Daftar fitur (satu baris per fitur)\nContoh:\nHak akses multi-peran\nLaporan otomatis & ekspor Excel"}
                  value={pkgFeatures}
                  onChange={(e) => setPkgFeatures(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
                <input
                  required
                  placeholder="Teknologi utama (pisahkan koma)"
                  value={pkgTech}
                  onChange={(e) => setPkgTech(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
                <textarea
                  required
                  rows={2}
                  placeholder="Pesan otomatis ke WhatsApp saat klien mengklik paket ini..."
                  value={pkgWaTemplate}
                  onChange={(e) => setPkgWaTemplate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
                <div className="flex items-center justify-between gap-3">
                  <input
                    placeholder="Label Unggulan (opsional: Paling Diminati)"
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
                    Tandai Utama
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  {busy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : editingPkgId ? (
                    "Simpan Perubahan Paket"
                  ) : (
                    "Tambah Paket Layanan"
                  )}
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 space-y-4">
              {initialPackages.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
                  Belum ada paket layanan. Tambahkan paket pertama Anda lewat formulir di sebelah kiri.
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
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => startEditPackage(pkg)}
                        className="p-2 rounded-xl text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 cursor-pointer"
                        aria-label="Edit paket"
                        title="Edit paket"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteItem(`/api/admin/packages/${pkg.id}`, pkg.name)}
                        className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                        aria-label="Hapus paket"
                        title="Hapus paket"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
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
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  {editingProjId ? (
                    <Pencil className="w-5 h-5 text-amber-500" />
                  ) : (
                    <Plus className="w-5 h-5 text-blue-600" />
                  )}
                  {editingProjId ? "Edit Proyek" : "Tambah Proyek Portofolio"}
                </h2>
                {editingProjId && (
                  <button
                    type="button"
                    onClick={resetProjectForm}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    Batal Edit
                  </button>
                )}
              </div>

              <form onSubmit={handleSubmitProject} className="space-y-3.5 text-sm">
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
                    <option value="PRODUCTION">Selesai / Live</option>
                    <option value="IN_PROGRESS">Dalam Pengembangan</option>
                    <option value="CASE_STUDY">Studi Kasus</option>
                  </select>
                </div>
                <textarea
                  required
                  rows={3}
                  placeholder="Ringkasan solusi & fitur utama..."
                  value={projSummary}
                  onChange={(e) => setProjSummary(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
                <input
                  placeholder="Hasil / Dampak Bisnis (misal: Mempercepat proses absensi 70%)"
                  value={projImpact}
                  onChange={(e) => setProjImpact(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
                <input
                  required
                  placeholder="Teknologi (pisahkan koma: Go, Next.js, PostgreSQL)"
                  value={projTech}
                  onChange={(e) => setProjTech(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
                <input
                  placeholder="Link GitHub (https://github.com/...)"
                  value={projGithub}
                  onChange={(e) => setProjGithub(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
                <input
                  placeholder="Link Demo Website (https://...)"
                  value={projDemo}
                  onChange={(e) => setProjDemo(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
                <div className="space-y-2">
                  <input
                    placeholder="Link Gambar Proyek (opsional, atau potong & unggah di bawah)"
                    value={projThumbnailUrl}
                    onChange={(e) => setProjThumbnailUrl(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  />
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700">
                    <Upload className="w-3.5 h-3.5" />
                    Potong &amp; Unggah Gambar Proyek (16:9)
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (f) {
                          void openImageCropper(f, CROP_PRESETS.projectThumbnail, (url) =>
                            setProjThumbnailUrl(url),
                          );
                        }
                      }}
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer"
                >
                  {editingProjId ? "Simpan Perubahan Proyek" : "Tambah Proyek"}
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
                      {p.category} • {p.status === "PRODUCTION" ? "Selesai" : "Berjalan"}
                    </span>
                    <h3 className="text-base font-bold">{p.title}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{p.summary}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => startEditProject(p)}
                      className="p-2 rounded-xl text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 cursor-pointer"
                      aria-label="Edit proyek"
                      title="Edit proyek"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteItem(`/api/admin/projects/${p.id}`, p.title)}
                      className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                      aria-label="Hapus proyek"
                      title="Hapus proyek"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: SERTIFIKASI */}
        {activeTab === "certifications" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Plus className="w-5 h-5 text-blue-600" />
                Tambah Sertifikasi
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
                  placeholder="Deskripsi sertifikasi..."
                  value={certDesc}
                  onChange={(e) => setCertDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
                <div className="space-y-2">
                  <input
                    required
                    placeholder="Link Gambar Sertifikat (atau unggah file di bawah)"
                    value={certImageUrl}
                    onChange={(e) => setCertImageUrl(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  />
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700">
                    <Upload className="w-3.5 h-3.5" />
                    Potong &amp; Unggah Gambar Sertifikat (16:10)
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (f) {
                          void openImageCropper(f, CROP_PRESETS.certification, (url) =>
                            setCertImageUrl(url),
                          );
                        }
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
                    aria-label="Hapus sertifikasi"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: PESAN MASUK */}
        {activeTab === "inquiries" && (
          <div className="space-y-4">
            {initialInquiries.length === 0 ? (
              <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-12 text-center text-sm text-slate-500">
                Belum ada pesan masuk dari pengunjung.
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
                        {inq.inquiryType === "HIRING_HR"
                          ? "Rekrutmen HR"
                          : inq.inquiryType === "PROJECT_PACKAGE"
                            ? "Pemesanan Paket"
                            : "Konsultasi"}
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
            <h2 className="text-lg font-bold mb-2">Pengaturan Profil &amp; WhatsApp</h2>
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
                  Nomor WhatsApp Tujuan (Format 628...)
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
              <label className="block text-xs font-semibold mb-1">Jabatan / Keahlian Utama</label>
              <input
                required
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Slogan Singkat</label>
              <input
                required
                value={subheadline}
                onChange={(e) => setSubheadline(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Tentang Saya</label>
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
                <label className="block text-xs font-semibold mb-1">
                  Foto Profil (Potong 1:1 untuk Kartu Lanyard)
                </label>
                <div className="flex gap-2">
                  <input
                    required
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  />
                  <label
                    className="px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold cursor-pointer flex items-center gap-1.5"
                    title="Pilih & potong foto profil (1:1)"
                  >
                    <Upload className="w-4 h-4" />
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (f) {
                          void openImageCropper(f, CROP_PRESETS.profileLanyard, (url) =>
                            setAvatarUrl(url),
                          );
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">File CV / Resume (PDF)</label>
                <div className="flex gap-2">
                  <input
                    placeholder="https://... atau unggah PDF"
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
                        if (f) handleUploadFile(f, "documents", (url) => setCvUrl(url));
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

            <div className="hidden">
              <input
                value={availabilityText}
                onChange={(e) => setAvailabilityText(e.target.value)}
              />
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
              />
            </div>

            {actor.role === "SUPER_ADMIN" && (
              <>
                <SocialLinksEditor
                  links={socialLinks}
                  disabled={busy}
                  onChange={(links) => {
                    setSocialLinks(links);
                    setSocialLinksDirty(true);
                  }}
                />
                <ManagedDomainsEditor
                  domains={managedDomains}
                  disabled={busy}
                  onChange={(domains) => {
                    setManagedDomains(domains);
                    setManagedDomainsDirty(true);
                  }}
                />
              </>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={busy}
                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer"
              >
                {busy ? "Menyimpan..." : "Simpan Perubahan Profil"}
              </button>
            </div>
          </form>
        )}

        {activeTab === "education" && <EducationEditor items={initialEducations} actor={actor} />}
        {activeTab === "tech-stack" && <TechStackEditor items={initialStacks} actor={actor} />}

        {/* TAB: KEAMANAN AKUN & VERIFIKASI 2 LANGKAH */}
        {activeTab === "security" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <h2 className="text-lg font-bold">Verifikasi 2 Langkah</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Status saat ini:{" "}
                <strong
                  className={
                    actor.totpEnabled
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-amber-600 dark:text-amber-400"
                  }
                >
                  {actor.totpEnabled ? "Aktif" : "Belum Diaktifkan"}
                </strong>
              </p>

              {!mfaQr && (
                <button
                  onClick={handleStartMfaSetup}
                  disabled={busy}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  {actor.totpEnabled
                    ? "Atur Ulang Verifikasi 2 Langkah"
                    : "Aktifkan Verifikasi 2 Langkah"}
                </button>
              )}

              {mfaQr && (
                <form onSubmit={handleActivateMfa} className="space-y-4 pt-2">
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col items-center">
                    <Image
                      src={mfaQr}
                      alt="QR Code Verifikasi 2 Langkah"
                      width={200}
                      height={200}
                      unoptimized
                      className="rounded-xl"
                    />
                    {mfaManualKey && (
                      <p className="mt-2 text-[11px] font-mono text-slate-500 break-all text-center">
                        Kode Manual: {mfaManualKey}
                      </p>
                    )}
                  </div>
                  <input
                    required
                    maxLength={6}
                    placeholder="Masukkan 6-digit kode dari aplikasi Authenticator"
                    value={mfaCodeInput}
                    onChange={(e) => setMfaCodeInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center font-mono tracking-widest"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Verifikasi &amp; Aktifkan
                  </button>
                </form>
              )}

              {issuedRecoveryCodes && (
                <div className="p-4 rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 space-y-2">
                  <p className="text-xs font-bold text-amber-900 dark:text-amber-300">
                    SIMPAN 8 KODE CADANGAN INI SEKARANG (Hanya ditampilkan satu kali):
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
              <h2 className="text-lg font-bold mb-4">Riwayat Aktivitas Keamanan</h2>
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
      {cropState && (
        <ImageCropperModal
          file={cropState.file}
          preset={cropState.preset}
          onCancel={() => setCropState(null)}
          onConfirm={(croppedFile) => {
            const callback = cropState.onComplete;
            setCropState(null);
            void handleUploadFile(croppedFile, "images", callback);
          }}
        />
      )}
    </div>
  );
}
