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
  Pencil,
  Trash2,
  Upload,
  Loader2,
  ChevronDown,
  Search,
  BriefcaseBusiness,
  Images,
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
  workExperiences,
  galleryPhotos,
} from "@/src/db/schema";
import { EducationEditor, ExperienceEditor, TechStackEditor } from "./PortfolioContentEditor";
import GalleryEditor from "./GalleryEditor";
import { SocialLinksEditor, type SocialLinkDraft } from "./SocialLinksEditor";
import { ManagedDomainsEditor, type ManagedDomainDraft } from "./ManagedDomainsEditor";
import { ProjectTextField } from "./ProjectTextField";
import { describeProjectValidation, isProjectField, type ProjectFieldErrors } from "@/src/lib/project-validation";
import { PROJECT_IMPACT_MAX_LENGTH, projectInputSchema } from "@/src/lib/validations";
import { AdminSectionHeader, adminCard, adminCardGrid, adminPrimaryAction } from "./AdminSectionHeader";
import { ServiceSeoEditor } from "./ServiceSeoEditor";
import { getPackageSeoDefaults, serviceLandingSeo, type ServiceSeoOverrides } from "@/src/lib/service-seo";
import { validateBrowserImageFile } from "@/src/lib/client-image-guard";

type TabId = "packages" | "projects" | "experience" | "certifications" | "gallery" | "inquiries" | "profile" | "security"
  | "education" | "tech-stack";
type ContentTab = "packages" | "projects" | "certifications";
type ProfileSection = "details" | "social" | "domains";

const profileSections: { id: ProfileSection; label: string }[] = [
  { id: "details", label: "Profil & WA" },
  { id: "social", label: "Tautan Sosial" },
  { id: "domains", label: "Domain Produksi" },
];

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
  initialExperiences: (typeof workExperiences.$inferSelect)[];
  initialGalleryPhotos: (typeof galleryPhotos.$inferSelect)[];
  initialServiceSeo: (ServiceSeoOverrides & { packageId: string | null })[];
  siteUrl: string;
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
  initialExperiences,
  initialGalleryPhotos,
  initialServiceSeo,
  siteUrl,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabId>("packages");
  const [contentEditor, setContentEditor] = useState<ContentTab | null>(null);
  const [seoTarget, setSeoTarget] = useState<{ packageId: string | null } | null>(null);
  const [profileSection, setProfileSection] = useState<ProfileSection>("details");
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
  const [projectErrors, setProjectErrors] = useState<ProjectFieldErrors>({});

  // Image Cropper modal state
  const [cropState, setCropState] = useState<{
    file: File;
    preset: CropPreset;
    onComplete: (url: string) => void;
    requirePublicUrl: boolean;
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

  const goToSectionHeading = () => {
    window.scrollTo({ top: 0, behavior: "instant" });
    requestAnimationFrame(() => document.getElementById("admin-section-heading")?.focus({ preventScroll: true }));
  };

  const openSeoEditor = (packageId: string | null) => {
    setSeoTarget({ packageId });
    goToSectionHeading();
  };

  const changeTab = (tab: TabId) => {
    setActiveTab(tab);
    goToSectionHeading();
  };

  const openContentEditor = (tab: ContentTab) => {
    setContentEditor(tab);
    goToSectionHeading();
  };

  const closeContentEditor = () => {
    setContentEditor(null);
    goToSectionHeading();
  };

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
    openContentEditor("packages");
  };

  const resetProjectForm = () => {
    setProjectErrors({});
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
    setProjectErrors({});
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
    openContentEditor("projects");
  };

  const resetCertificationForm = () => {
    setCertTitle("");
    setCertIssuer("");
    setCertDesc("");
    setCertImageUrl("");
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
    requirePublicUrl = false,
  ) => {
    const check = await validateBrowserImageFile(file);
    if (!check.ok) {
      await showErrorAlert("File Ditolak Sistem Keamanan", check.error);
      return;
    }
    setCropState({ file, preset, onComplete, requirePublicUrl });
  };

  const handleUploadFile = async (
    file: File,
    folder: "images" | "documents",
    onUrl: (url: string) => void,
    requirePublicUrl = false,
    options?: { silent?: boolean },
  ): Promise<string | null> => {
    if (folder === "images") {
      const check = await validateBrowserImageFile(file);
      if (!check.ok) {
        await showErrorAlert("File Ditolak Sistem Keamanan", check.error);
        return null;
      }
    }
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
        return null;
      }
      if (data.asset.publicUrl) {
        onUrl(data.asset.publicUrl);
        if (!options?.silent) {
          await showSuccessAlert("Upload Berhasil", "File berhasil diunggah dan siap disimpan.");
        }
        return data.asset.publicUrl;
      } else if (requirePublicUrl) {
        await showErrorAlert("Gambar Belum Bisa Dipakai", "Cloudflare R2 belum mengembalikan URL publik untuk gambar ini.");
        return null;
      } else {
        if (!options?.silent) {
          await showSuccessAlert("File Tersimpan", "File berhasil diunggah ke penyimpanan cloud.");
        }
        return null;
      }
    } catch {
      await showErrorAlert("Koneksi Bermasalah", "Gagal mengunggah file. Silakan coba lagi.");
      return null;
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const invalid = e.currentTarget.querySelector<HTMLInputElement | HTMLTextAreaElement>("input:invalid, textarea:invalid");
    if (invalid) {
      setProfileSection("details");
      requestAnimationFrame(() => {
        invalid.focus();
        invalid.reportValidity();
      });
      return;
    }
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
        if (data.error?.includes("managedDomains") || data.error?.startsWith("URL domain")) {
          setProfileSection("domains");
        } else if (data.error?.includes("socialLinks")) {
          setProfileSection("social");
        } else if (data.error?.startsWith("Validasi gagal")) {
          setProfileSection("details");
        }
        await showErrorAlert("Gagal Menyimpan", data.error ?? "Perubahan profil belum tersimpan.");
        return;
      }
      setSocialLinksDirty(false);
      setManagedDomainsDirty(false);
      await showSuccessAlert("Profil Diperbarui", "Perubahan berhasil disimpan.");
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
      closeContentEditor();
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

  const handleSubmitProject = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const showProjectErrors = (errors: ProjectFieldErrors) => {
      setProjectErrors(errors);
      requestAnimationFrame(() => {
        const firstInvalid = Array.from(form.elements).find((element) =>
          element instanceof HTMLElement && element.getAttribute("aria-invalid") === "true",
        );
        if (firstInvalid instanceof HTMLElement) firstInvalid.focus();
      });
    };
    const isEdit = Boolean(editingProjId);
    const payload = {
      title: projTitle,
      category: projCategory,
      status: projStatus,
      summary: projSummary,
      impactMetric: projImpact || null,
      techStack: projTech.split(",").map((s) => s.trim()).filter(Boolean),
      gradient: "from-blue-500 to-cyan-400",
      thumbnailUrl: projThumbnailUrl || null,
      githubUrl: projGithub || null,
      liveDemoUrl: projDemo || null,
      isFeatured: true,
      isPublished: true,
      sortOrder: isEdit ? 1 : initialProjects.length + 1,
    };
    const parsed = projectInputSchema.safeParse(payload);
    if (!parsed.success) {
      const { fieldErrors, error } = describeProjectValidation(parsed.error, payload);
      showProjectErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) await showErrorAlert("Data Proyek Tidak Valid", error);
      return;
    }

    setProjectErrors({});
    setBusy(true);
    try {
      const endpoint = isEdit ? `/api/admin/projects/${editingProjId}` : "/api/admin/projects";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = (await res.json()) as { ok: boolean; error?: string; fieldErrors?: ProjectFieldErrors };
      if (!res.ok || !data.ok) {
        if (data.fieldErrors && Object.keys(data.fieldErrors).length > 0) {
          showProjectErrors(data.fieldErrors);
          return;
        }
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
      closeContentEditor();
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
      resetCertificationForm();
      closeContentEditor();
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
  const seoPackage = seoTarget?.packageId
    ? initialPackages.find((pkg) => pkg.id === seoTarget.packageId)
    : undefined;
  const seoPath = seoPackage ? `/layanan/${seoPackage.slug}` : "/layanan";

  const tabs: { id: TabId; label: string; icon: typeof Package; badge?: number }[] = [
    { id: "packages", label: "Paket Layanan", icon: Package, badge: initialPackages.length },
    { id: "projects", label: "Proyek", icon: FolderKanban, badge: initialProjects.length },
    { id: "experience", label: "Pengalaman Kerja", icon: BriefcaseBusiness, badge: initialExperiences.length },
    { id: "certifications", label: "Sertifikasi", icon: Award, badge: initialCertifications.length },
    { id: "gallery", label: "Galeri Foto", icon: Images, badge: initialGalleryPhotos.length },
    { id: "education", label: "Pendidikan", icon: GraduationCap, badge: initialEducations.length },
    { id: "tech-stack", label: "Tech Stack", icon: Layers, badge: initialStacks.length },
    { id: "inquiries", label: "Pesan Masuk", icon: Inbox, badge: unreadCount || undefined },
    { id: "profile", label: "Profil & Nomor WA", icon: UserCog },
    { id: "security", label: "Keamanan Akun", icon: ShieldCheck },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <header className="sticky top-0 z-30 h-16 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex h-full max-w-[100rem] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="min-w-0">
            <h1 className="text-sm font-bold tracking-tight sm:text-lg">Pengelola Portofolio</h1>
            <p className="hidden text-xs text-slate-500 sm:block dark:text-slate-400">
              Masuk sebagai <span className="font-semibold">{actor.email}</span> •{" "}
              {actor.totpEnabled ? "Verifikasi 2 Langkah Aktif" : "Verifikasi 2 Langkah Belum Aktif"}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/"
              target="_blank"
              aria-label="Lihat Website"
              className="inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold hover:bg-slate-100 dark:border-slate-800 dark:hover:bg-slate-800"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Lihat Website</span>
            </Link>
            <button
              onClick={handleLogout}
              aria-label="Keluar"
              className="inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[100rem] items-start lg:grid-cols-[14rem_minmax(0,1fr)] lg:px-6">
        <div className="sticky top-16 z-20 flex h-14 items-center border-b border-slate-200 bg-slate-50 px-4 sm:px-6 lg:hidden dark:border-slate-800 dark:bg-slate-950">
          <div className="relative w-full">
            <select aria-label="Bagian admin" value={activeTab} onChange={(event) => changeTab(event.target.value as TabId)}
              className="w-full appearance-none rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-9 text-sm font-semibold dark:border-slate-800 dark:bg-slate-900">
              {tabs.map((tab) => <option key={tab.id} value={tab.id}>{tab.label}</option>)}
            </select>
            <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
          </div>
        </div>
        <nav aria-label="Bagian admin" className="sticky top-16 hidden max-h-[calc(100dvh-4rem)] space-y-1 overflow-y-auto border-r border-slate-200 py-6 pr-4 lg:block dark:border-slate-800">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => changeTab(tab.id)}
                className={`flex min-h-10 w-full items-center gap-2.5 rounded-lg border-l-2 px-3 py-2 text-left text-sm font-semibold cursor-pointer ${
                  active
                    ? "border-blue-600 bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200"
                    : "border-transparent text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900"
                }`}
              >
                <Icon className="size-4 shrink-0" />
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`ml-auto rounded-md px-1.5 py-0.5 text-[11px] tabular-nums ${
                      active
                        ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                        : "bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
        <main className="min-w-0 space-y-5 px-4 py-5 sm:px-6 sm:py-6 lg:pl-6 lg:pr-0">

        {/* TAB: PAKET LAYANAN WHATSAPP */}
        {activeTab === "packages" && (
          seoTarget && (seoTarget.packageId === null || seoPackage) ? (
            <ServiceSeoEditor
              key={seoTarget.packageId ?? "landing"}
              packageId={seoTarget.packageId}
              label={seoPackage?.name ?? "Halaman Layanan"}
              path={seoPath}
              canonical={new URL(seoPath, siteUrl).href}
              defaults={seoPackage ? getPackageSeoDefaults(seoPackage) : serviceLandingSeo}
              initialSettings={initialServiceSeo.find((settings) => settings.packageId === seoTarget.packageId) ?? null}
              imageBusy={busy || cropState !== null}
              onPickImage={(file, onUploaded) => void openImageCropper(file, CROP_PRESETS.socialShare, onUploaded, true)}
              onClose={() => {
                setSeoTarget(null);
                goToSectionHeading();
              }}
            />
          ) : contentEditor === "packages" ? (
            <section className="space-y-4">
              <AdminSectionHeader title={editingPkgId ? "Edit Paket Layanan" : "Tambah Paket Layanan"}
                back={{ disabled: busy, onClick: () => { resetPackageForm(); closeContentEditor(); } }} />
              <form onSubmit={handleSubmitPackage} className={`${adminCard} space-y-3.5 text-sm sm:grid sm:grid-cols-2 sm:gap-4 sm:space-y-0 sm:[&>textarea]:col-span-2`}>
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
                <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                  <input
                    placeholder="Label Unggulan (opsional: Paling Diminati)"
                    value={pkgBadge}
                    onChange={(e) => setPkgBadge(e.target.value)}
                    className="min-w-0 flex-1 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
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
                <div className="sticky bottom-0 flex justify-end border-t border-slate-200 bg-white py-3 sm:col-span-2 dark:border-slate-800 dark:bg-slate-900">
                  <button
                  type="submit"
                  disabled={busy}
                  className={adminPrimaryAction}
                >
                  {busy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : editingPkgId ? (
                    "Simpan Perubahan Paket"
                  ) : (
                    "Tambah Paket Layanan"
                  )}
                  </button>
                </div>
              </form>
            </section>
          ) : (
            <section className="space-y-4">
              <AdminSectionHeader title="Paket Layanan" count={initialPackages.length}
                secondaryAction={actor.role === "SUPER_ADMIN" && (
                  <button type="button" disabled={busy} onClick={() => openSeoEditor(null)}
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold hover:bg-slate-100 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 cursor-pointer">
                    <Search className="size-4" /> SEO Settings
                  </button>
                )}
                add={{ label: "Tambah Paket", disabled: busy, onClick: () => {
                  resetPackageForm();
                  openContentEditor("packages");
                } }} />
              {initialPackages.length === 0 ? (
                <div className={`${adminCard} text-center text-sm text-slate-600 dark:text-slate-400`}>
                  Belum ada paket layanan.
                </div>
              ) : (
                <div className={adminCardGrid}>{initialPackages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className={`${adminCard} flex flex-col gap-3`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">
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
                    <div className="mt-auto flex items-center gap-1 border-t border-slate-100 pt-2 dark:border-slate-800">
                      <button
                        disabled={busy}
                        onClick={() => startEditPackage(pkg)}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950/50 cursor-pointer"
                        aria-label="Edit paket"
                        title="Edit paket"
                      >
                        <Pencil className="w-4 h-4" />
                        Edit
                      </button>
                      {(actor.role === "SUPER_ADMIN" || actor.userId === pkg.createdById) && (
                        <button type="button" disabled={busy} onClick={() => openSeoEditor(pkg.id)}
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                          aria-label={`SEO paket ${pkg.name}`}>
                          <Search className="size-4" /> SEO
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteItem(`/api/admin/packages/${pkg.id}`, pkg.name)}
                        className="ml-auto grid size-10 place-items-center rounded-lg text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50 cursor-pointer"
                        aria-label="Hapus paket"
                        title="Hapus paket"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}</div>
              )}
            </section>
          )
        )}

        {/* TAB: PROYEK */}
        {activeTab === "projects" && (
          contentEditor === "projects" ? (
            <section className="space-y-4">
              <AdminSectionHeader title={editingProjId ? "Edit Proyek" : "Tambah Proyek"}
                back={{ disabled: busy, onClick: () => { resetProjectForm(); closeContentEditor(); } }} />
              <form
                noValidate
                onSubmit={handleSubmitProject}
                onChange={(event) => {
                  const field = event.target.getAttribute("name");
                  if (isProjectField(field) && projectErrors[field]) {
                    setProjectErrors((errors) => ({ ...errors, [field]: undefined }));
                  }
                }}
                className={`${adminCard} space-y-4 text-sm`}
              >
                {Object.values(projectErrors).some(Boolean) && (
                  <p role="alert" className="text-sm font-semibold text-rose-600 dark:text-rose-400">
                    Periksa kolom yang ditandai.
                  </p>
                )}
                <div className="grid items-start gap-5 md:grid-cols-2 md:divide-x md:divide-slate-200 dark:md:divide-slate-800">
                  <div className="min-w-0 space-y-3.5 md:pr-5">
                    <h3 className="text-sm font-bold">Informasi Proyek</h3>
                    <ProjectTextField
                  field="title"
                  required
                  value={projTitle}
                  onChange={setProjTitle}
                  error={projectErrors.title}
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <ProjectTextField
                    field="category"
                    required
                    value={projCategory}
                    onChange={setProjCategory}
                    error={projectErrors.category}
                  />
                  <div className="min-w-0 space-y-1">
                    <label htmlFor="project-status" className="block text-xs font-semibold">Status Proyek</label>
                    <select
                      id="project-status"
                      name="status"
                      value={projStatus}
                      onChange={(e) =>
                        setProjStatus(e.target.value as "PRODUCTION" | "IN_PROGRESS" | "CASE_STUDY")
                      }
                      aria-invalid={Boolean(projectErrors.status)}
                      aria-describedby={projectErrors.status ? "project-status-error" : undefined}
                      className={`w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border ${
                        projectErrors.status ? "border-rose-500" : "border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      <option value="PRODUCTION">Selesai / Live</option>
                      <option value="IN_PROGRESS">Dalam Pengembangan</option>
                      <option value="CASE_STUDY">Studi Kasus</option>
                    </select>
                    {projectErrors.status && (
                      <p id="project-status-error" className="text-xs text-rose-600 dark:text-rose-400">{projectErrors.status}</p>
                    )}
                  </div>
                </div>
                <ProjectTextField
                  field="summary"
                  required
                  rows={3}
                  placeholder="Ringkasan solusi & fitur utama..."
                  value={projSummary}
                  onChange={setProjSummary}
                  error={projectErrors.summary}
                />
                <ProjectTextField
                  field="impactMetric"
                  placeholder="Misal: Mempercepat proses absensi 70%"
                  value={projImpact}
                  onChange={setProjImpact}
                  error={projectErrors.impactMetric}
                  characterLimit={PROJECT_IMPACT_MAX_LENGTH}
                />
                  </div>
                  <div className="min-w-0 space-y-3.5">
                    <h3 className="text-sm font-bold">Teknologi &amp; Tautan</h3>
                <ProjectTextField
                  field="techStack"
                  required
                  placeholder="Pisahkan dengan koma: Go, Next.js, PostgreSQL"
                  value={projTech}
                  onChange={setProjTech}
                  error={projectErrors.techStack}
                />
                <ProjectTextField
                  field="githubUrl"
                  placeholder="https://github.com/..."
                  value={projGithub}
                  onChange={setProjGithub}
                  error={projectErrors.githubUrl}
                />
                <ProjectTextField
                  field="liveDemoUrl"
                  placeholder="https://..."
                  value={projDemo}
                  onChange={setProjDemo}
                  error={projectErrors.liveDemoUrl}
                />
                <div className="space-y-2">
                  <ProjectTextField
                    field="thumbnailUrl"
                    placeholder="Opsional, atau potong & unggah di bawah"
                    value={projThumbnailUrl}
                    onChange={setProjThumbnailUrl}
                    error={projectErrors.thumbnailUrl}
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
                          void openImageCropper(f, CROP_PRESETS.projectThumbnail, (url) => {
                            setProjThumbnailUrl(url);
                            setProjectErrors((errors) => ({ ...errors, thumbnailUrl: undefined }));
                          });
                        }
                      }}
                    />
                  </label>
                </div>
                  </div>
                </div>
                <div className="sticky bottom-0 flex justify-end border-t border-slate-200 bg-white py-3 dark:border-slate-800 dark:bg-slate-900">
                  <button
                  type="submit"
                  disabled={busy}
                  className={adminPrimaryAction}
                >
                  {busy ? "Menyimpan..." : editingProjId ? "Simpan Perubahan Proyek" : "Simpan Proyek"}
                  </button>
                </div>
              </form>
            </section>
          ) : (
            <section className="space-y-4">
              <AdminSectionHeader title="Proyek" count={initialProjects.length}
                add={{ label: "Tambah Proyek", disabled: busy, onClick: () => {
                  resetProjectForm();
                  openContentEditor("projects");
                } }} />
              {initialProjects.length === 0 && <p className={`${adminCard} text-sm text-slate-600 dark:text-slate-400`}>Belum ada proyek.</p>}
              <div className={adminCardGrid}>
              {initialProjects.map((p) => (
                <div
                  key={p.id}
                  className={`${adminCard} flex flex-col gap-3`}
                >
                  <div>
                    <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                      {p.category} • {p.status === "PRODUCTION" ? "Selesai" : "Berjalan"}
                    </span>
                    <h3 className="text-base font-bold">{p.title}</h3>
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{p.summary}</p>
                  </div>
                  <div className="mt-auto flex items-center gap-1 border-t border-slate-100 pt-2 dark:border-slate-800">
                    <button
                      disabled={busy}
                      onClick={() => startEditProject(p)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950/50 cursor-pointer"
                      aria-label="Edit proyek"
                      title="Edit proyek"
                    >
                      <Pencil className="w-4 h-4" />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteItem(`/api/admin/projects/${p.id}`, p.title)}
                      className="ml-auto grid size-10 place-items-center rounded-lg text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50 cursor-pointer"
                      aria-label="Hapus proyek"
                      title="Hapus proyek"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              </div>
            </section>
          )
        )}

        {/* TAB: SERTIFIKASI */}
        {activeTab === "certifications" && (
          contentEditor === "certifications" ? (
            <section className="space-y-4">
              <AdminSectionHeader title="Tambah Sertifikasi"
                back={{ disabled: busy, onClick: () => { resetCertificationForm(); closeContentEditor(); } }} />
              <form onSubmit={handleCreateCertification} className={`${adminCard} space-y-3.5 text-sm sm:grid sm:grid-cols-2 sm:gap-4 sm:space-y-0`}>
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
                  className={`${adminPrimaryAction} sm:col-span-2 sm:justify-self-end`}
                >
                  Simpan Sertifikasi
                </button>
              </form>
            </section>
          ) : (
            <section className="space-y-4">
              <AdminSectionHeader title="Sertifikasi" count={initialCertifications.length}
                add={{ label: "Tambah Sertifikasi", disabled: busy, onClick: () => {
                  resetCertificationForm();
                  openContentEditor("certifications");
                } }} />
              {initialCertifications.length === 0 && <p className={`${adminCard} text-sm text-slate-600 dark:text-slate-400`}>Belum ada sertifikasi.</p>}
              <div className={adminCardGrid}>
              {initialCertifications.map((c) => (
                <div
                  key={c.id}
                  className={`${adminCard} flex flex-col gap-3`}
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
                    className="mt-auto grid size-10 place-items-center self-end rounded-lg text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50 cursor-pointer"
                    aria-label="Hapus sertifikasi"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              </div>
            </section>
          )
        )}

        {/* TAB: PESAN MASUK */}
        {activeTab === "inquiries" && (
          <section className="space-y-4">
            <AdminSectionHeader title="Pesan Masuk" count={initialInquiries.length} />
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
          </section>
        )}

        {/* TAB: PROFIL & NOMOR WHATSAPP */}
        {activeTab === "profile" && (
          <form
            noValidate
            onSubmit={handleSaveProfile}
            className="space-y-4 text-sm"
          >
            <div className="sticky top-[7.5rem] z-10 space-y-2 border-b border-slate-200 bg-slate-50 py-3 lg:top-16 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center justify-between gap-2">
                <h2 id="admin-section-heading" tabIndex={-1} className="text-lg font-bold tracking-tight sm:text-2xl">Pengaturan Profil</h2>
                <button type="submit" disabled={busy} className={`${adminPrimaryAction} shrink-0 px-3`}>
                  {busy ? "Menyimpan..." : "Simpan Profil"}
                </button>
              </div>
              {actor.role === "SUPER_ADMIN" && (
                <nav aria-label="Bagian profil" className="grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-white p-1 sm:inline-grid dark:border-slate-800 dark:bg-slate-900">
                  {profileSections.map(({ id, label }) => (
                    <button key={id} type="button" aria-pressed={profileSection === id}
                      aria-controls={`profile-panel-${id}`}
                      onClick={() => {
                        setProfileSection(id);
                        window.scrollTo({ top: 0, behavior: "instant" });
                      }}
                      className={`min-h-9 rounded-md px-1.5 py-1.5 text-xs font-semibold sm:px-3 sm:text-sm cursor-pointer ${
                        profileSection === id
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200"
                          : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                      }`}>
                      {label}
                    </button>
                  ))}
                </nav>
              )}
            </div>
            <div id="profile-panel-details" hidden={profileSection !== "details"} className={adminCard}>
              <div className="grid min-w-0 gap-4 sm:grid-cols-2 [&_input]:scroll-mt-60 [&_textarea]:scroll-mt-60">
                  <div>
                    <label htmlFor="profile-fullName" className="block text-xs font-semibold mb-1">Nama Lengkap</label>
                    <input
                      required
                      id="profile-fullName"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                    />
                  </div>
                  <div>
                    <label htmlFor="profile-whatsappNumber" className="block text-xs font-semibold mb-1">
                      Nomor WhatsApp Tujuan (Format 628...)
                    </label>
                    <input
                      placeholder="6281234567890"
                      id="profile-whatsappNumber"
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-emerald-400/60 dark:border-emerald-700 font-mono"
                    />
                  </div>

                <div>
                  <label htmlFor="profile-headline" className="block text-xs font-semibold mb-1">Jabatan / Keahlian Utama</label>
                  <input
                    required
                    id="profile-headline"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  />
                </div>

                <div>
                  <label htmlFor="profile-subheadline" className="block text-xs font-semibold mb-1">Slogan Singkat</label>
                  <input
                    required
                    id="profile-subheadline"
                    value={subheadline}
                    onChange={(e) => setSubheadline(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="profile-bio" className="block text-xs font-semibold mb-1">Tentang Saya</label>
                  <textarea
                    required
                    rows={4}
                    id="profile-bio"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:col-span-2 sm:grid-cols-3">
                  <div>
                    <label htmlFor="profile-location" className="block text-xs font-semibold mb-1">Lokasi</label>
                    <input
                      required
                      id="profile-location"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                    />
                  </div>
                  <div>
                    <label htmlFor="profile-yearsExperience" className="block text-xs font-semibold mb-1">Tahun Pengalaman</label>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      id="profile-yearsExperience"
                      value={yearsExperience}
                      onChange={(e) => setYearsExperience(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                    />
                  </div>
                  <div>
                    <label htmlFor="profile-emailPublic" className="block text-xs font-semibold mb-1">Email Publik</label>
                    <input
                      type="email"
                      required
                      id="profile-emailPublic"
                      value={emailPublic}
                      onChange={(e) => setEmailPublic(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:col-span-2 sm:grid-cols-2">
                  <div>
                    <label htmlFor="profile-avatarUrl" className="block text-xs font-semibold mb-1">
                      Foto Profil (Potong 1:1 untuk Kartu Lanyard)
                    </label>
                    <div className="flex gap-2">
                      <input
                        required
                        id="profile-avatarUrl"
                        value={avatarUrl}
                        onChange={(e) => setAvatarUrl(e.target.value)}
                        className="min-w-0 flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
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
                    <label htmlFor="profile-cvUrl" className="block text-xs font-semibold mb-1">File CV / Resume (PDF)</label>
                    <div className="flex gap-2">
                      <input
                        placeholder="https://... atau unggah PDF"
                        id="profile-cvUrl"
                        value={cvUrl}
                        onChange={(e) => setCvUrl(e.target.value)}
                        className="min-w-0 flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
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

                <div className="sm:col-span-2">
                  <label htmlFor="profile-whatsappGreeting" className="block text-xs font-semibold mb-1">Pesan Sapaan Umum WhatsApp</label>
                  <input
                    required
                    id="profile-whatsappGreeting"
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

              </div>
            </div>
            {actor.role === "SUPER_ADMIN" && (
              <>
                <div id="profile-panel-social" hidden={profileSection !== "social"}>
                  <SocialLinksEditor
                    links={socialLinks}
                    disabled={busy}
                    onChange={(links) => {
                      setSocialLinks(links);
                      setSocialLinksDirty(true);
                    }}
                  />
                </div>
                <div id="profile-panel-domains" hidden={profileSection !== "domains"}>
                  <ManagedDomainsEditor
                    domains={managedDomains}
                    disabled={busy}
                    onChange={(domains) => {
                      setManagedDomains(domains);
                      setManagedDomainsDirty(true);
                    }}
                  />
                </div>
              </>
            )}
          </form>
        )}

        {activeTab === "experience" && (
          <ExperienceEditor
            items={initialExperiences}
            actor={actor}
            imageBusy={busy || cropState !== null}
            onPickLogo={(file, onUploaded) =>
              void openImageCropper(file, CROP_PRESETS.entityLogo, onUploaded, true)
            }
          />
        )}
        {activeTab === "gallery" && (
          <GalleryEditor
            items={initialGalleryPhotos}
            actor={actor}
            imageBusy={busy || cropState !== null}
            onCropAndUpload={(file, preset, onUploaded) =>
              void openImageCropper(file, preset, onUploaded, true)
            }
            onDirectUploadSilent={(file) =>
              handleUploadFile(file, "images", () => undefined, true, { silent: true })
            }
          />
        )}
        {activeTab === "education" && (
          <EducationEditor
            items={initialEducations}
            actor={actor}
            imageBusy={busy || cropState !== null}
            onPickLogo={(file, onUploaded) =>
              void openImageCropper(file, CROP_PRESETS.entityLogo, onUploaded, true)
            }
          />
        )}
        {activeTab === "tech-stack" && <TechStackEditor items={initialStacks} actor={actor} />}

        {/* TAB: KEAMANAN AKUN & VERIFIKASI 2 LANGKAH */}
        {activeTab === "security" && (
          <section className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
            <div className={`${adminCard} space-y-4 xl:col-span-5`}>
              <h2 id="admin-section-heading" tabIndex={-1} className="text-lg font-bold">Verifikasi 2 Langkah</h2>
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
                        className="break-all px-2.5 py-1.5 rounded bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 text-center"
                      >
                        {rc}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className={`${adminCard} xl:col-span-7`}>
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
          </section>
        )}
        </main>
      </div>
      {cropState && (
        <ImageCropperModal
          file={cropState.file}
          preset={cropState.preset}
          onCancel={() => setCropState(null)}
          onConfirm={(croppedFile) => {
            const { onComplete, requirePublicUrl } = cropState;
            setCropState(null);
            void handleUploadFile(croppedFile, "images", onComplete, requirePublicUrl);
          }}
        />
      )}
    </div>
  );
}
