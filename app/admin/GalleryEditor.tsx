"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Crop,
  Eye,
  EyeOff,
  ImageIcon,
  Images,
  Loader2,
  MapPin,
  Pencil,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { showConfirmDelete, showErrorAlert, showSuccessAlert } from "@/app/lib/swal";
import { CROP_PRESETS, type CropPreset } from "@/app/components/ui/ImageCropperModal";
import type { galleryPhotos } from "@/src/db/schema";
import { validateBrowserImageFile } from "@/src/lib/client-image-guard";
import {
  detectClosestGalleryAspectRatio,
  GALLERY_ASPECT_CLASSES,
  GALLERY_ASPECT_LABELS,
  GALLERY_CATEGORY_SUGGESTIONS,
  galleryAspectRatios,
  isGalleryAspectRatio,
  MAX_GALLERY_ALBUM_IMAGES,
  resolveGalleryImages,
  type GalleryAspectRatio,
  type GalleryImageItem,
} from "@/src/lib/gallery-options";
import type { AuthenticatedAdminContext } from "@/src/lib/security/auth";
import { AdminSectionHeader, adminCard, adminPrimaryAction } from "./AdminSectionHeader";

type GalleryPhotoRow = typeof galleryPhotos.$inferSelect;
type FrameMode = "auto" | GalleryAspectRatio;

interface GalleryEditorProps {
  items: GalleryPhotoRow[];
  actor: AuthenticatedAdminContext;
  imageBusy: boolean;
  onCropAndUpload: (file: File, preset: CropPreset, onUploaded: (url: string) => void) => void;
  onDirectUploadSilent: (file: File) => Promise<string | null>;
}

const CROP_PRESET_BY_RATIO: Record<GalleryAspectRatio, CropPreset> = {
  "4:3": CROP_PRESETS.galleryLandscape,
  "3:4": CROP_PRESETS.galleryPortrait,
  "1:1": CROP_PRESETS.gallerySquare,
  "16:9": CROP_PRESETS.galleryWide,
};

const inputClass =
  "mt-1 w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500";
const labelClass = "block text-xs font-semibold text-slate-700 dark:text-slate-200";
const secondaryButtonClass =
  "inline-flex min-h-10 items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-50";

const DIRECT_UPLOAD_MAX_BYTES = 7.5 * 1024 * 1024; // 7.5 MB (server sharp handles single-gen .webp up to 8 MB)

async function downscaleLargeImageForUpload(file: File): Promise<File> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new window.Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Gagal membaca file gambar."));
      el.src = objectUrl;
    });

    const natW = img.naturalWidth;
    const natH = img.naturalHeight;

    const maxEdge = 2400;
    const scale = Math.min(1, maxEdge / Math.max(natW, natH));
    const outW = Math.max(1, Math.round(natW * scale));
    const outH = Math.max(1, Math.round(natH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Browser tidak mendukung pemrosesan gambar.");
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, outW, outH);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/webp", 0.98),
    );
    if (!blob) {
      throw new Error("Gagal mengonversi gambar ke WebP.");
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || "gallery-photo";
    return new File([blob], `${baseName}.webp`, { type: "image/webp" });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export default function GalleryEditor({
  items,
  actor,
  imageBusy,
  onCropAndUpload,
  onDirectUploadSilent,
}: GalleryEditorProps) {
  const router = useRouter();
  const [editorMode, setEditorMode] = useState<"list" | "create" | "edit">("list");
  const [editingItem, setEditingItem] = useState<GalleryPhotoRow | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>("ALL");
  const [busy, setBusy] = useState(false);
  const [preparingImage, setPreparingImage] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null);

  // Form states
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>("Kegiatan");
  const [caption, setCaption] = useState("");
  const [location, setLocation] = useState("");
  const [takenAt, setTakenAt] = useState("");
  const [albumImages, setAlbumImages] = useState<GalleryImageItem[]>([]);
  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState(0);
  const [frameMode, setFrameMode] = useState<FrameMode>("auto");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [sortOrder, setSortOrder] = useState(0);
  const [lastPickedFile, setLastPickedFile] = useState<File | null>(null);

  const safeSelectedIdx =
    albumImages.length > 0 ? Math.min(selectedPhotoIdx, albumImages.length - 1) : 0;
  const activeImage = albumImages[safeSelectedIdx] ?? null;
  const previewRatio: GalleryAspectRatio = activeImage
    ? activeImage.aspectRatio
    : frameMode === "auto"
      ? "4:3"
      : frameMode;

  const canEdit = (item: GalleryPhotoRow) =>
    actor.role === "SUPER_ADMIN" || item.createdById === actor.userId;

  const nextOrder = Math.min(9999, Math.max(-1, ...items.map((item) => item.sortOrder)) + 1);
  const categories = ["ALL", ...Array.from(new Set(items.map((item) => item.category)))];
  const filteredItems =
    activeCategory === "ALL"
      ? items
      : items.filter((item) => item.category === activeCategory);

  const focusHeading = () => {
    window.scrollTo({ top: 0, behavior: "instant" });
    requestAnimationFrame(() =>
      document.getElementById("admin-section-heading")?.focus({ preventScroll: true }),
    );
  };

  const resetForm = (order = nextOrder) => {
    setEditingItem(null);
    setTitle("");
    setCategory("Kegiatan");
    setCaption("");
    setLocation("");
    setTakenAt("");
    setAlbumImages([]);
    setSelectedPhotoIdx(0);
    setFrameMode("auto");
    setUploadProgress(null);
    setIsFeatured(false);
    setIsPublished(true);
    setSortOrder(order);
    setLastPickedFile(null);
  };

  const openCreate = () => {
    resetForm(nextOrder);
    setEditorMode("create");
    focusHeading();
  };

  const openEdit = (item: GalleryPhotoRow) => {
    const resolved = resolveGalleryImages(item);
    setEditingItem(item);
    setTitle(item.title);
    setCategory(item.category);
    setCaption(item.caption ?? "");
    setLocation(item.location ?? "");
    setTakenAt(item.takenAt ?? "");
    setAlbumImages(resolved);
    setSelectedPhotoIdx(0);
    setFrameMode("auto");
    setUploadProgress(null);
    setIsFeatured(item.isFeatured);
    setIsPublished(item.isPublished);
    setSortOrder(item.sortOrder);
    setLastPickedFile(null);
    setEditorMode("edit");
    focusHeading();
  };

  const closeEditor = () => {
    setEditorMode("list");
    resetForm(nextOrder);
    focusHeading();
  };

  const handleFilesPicked = async (files: FileList | File[]) => {
    const picked = Array.from(files);
    if (picked.length === 0) return;

    const remainingSlots = MAX_GALLERY_ALBUM_IMAGES - albumImages.length;
    if (remainingSlots <= 0) {
      await showErrorAlert(
        "Batas Maksimal Foto Tercapai",
        `Maksimal ${MAX_GALLERY_ALBUM_IMAGES} foto per entri galeri. Hapus salah satu foto jika ingin menambah lagi.`,
      );
      return;
    }

    const batch = picked.slice(0, remainingSlots);
    if (picked.length > remainingSlots) {
      await showErrorAlert(
        "Sebagian Foto Dilewati",
        `Maksimal ${MAX_GALLERY_ALBUM_IMAGES} foto per album. Hanya ${remainingSlots} foto pertama yang akan diproses.`,
      );
    }

    if (frameMode !== "auto") {
      const file = batch[0];
      if (!file) return;
      setPreparingImage(true);
      let check;
      try {
        check = await validateBrowserImageFile(file);
      } finally {
        setPreparingImage(false);
      }
      if (!check.ok) {
        await showErrorAlert("File Ditolak Sistem Keamanan", check.error);
        return;
      }

      const targetRatio: GalleryAspectRatio = frameMode;
      const targetIndex = albumImages.length;
      setLastPickedFile(file);
      onCropAndUpload(file, CROP_PRESET_BY_RATIO[targetRatio], (url) => {
        setAlbumImages((prev) =>
          prev.length >= MAX_GALLERY_ALBUM_IMAGES
            ? prev
            : [...prev, { url, aspectRatio: targetRatio }],
        );
        setSelectedPhotoIdx(targetIndex);
      });
      return;
    }

    setLastPickedFile(batch.length === 1 ? (batch[0] ?? null) : null);
    setPreparingImage(true);
    setUploadProgress({ done: 0, total: batch.length });

    const uploaded: GalleryImageItem[] = [];
    try {
      for (let i = 0; i < batch.length; i++) {
        const file = batch[i];
        if (!file) continue;
        const check = await validateBrowserImageFile(file);
        if (!check.ok) {
          await showErrorAlert(`File "${file.name}" Ditolak Sistem Keamanan`, check.error);
          setUploadProgress({ done: i + 1, total: batch.length });
          continue;
        }

        const detectedRatio = detectClosestGalleryAspectRatio(check.width, check.height);
        const fileToSend =
          file.size <= DIRECT_UPLOAD_MAX_BYTES ? file : await downscaleLargeImageForUpload(file);

        const publicUrl = await onDirectUploadSilent(fileToSend);
        if (publicUrl) {
          uploaded.push({ url: publicUrl, aspectRatio: detectedRatio });
        }
        setUploadProgress({ done: i + 1, total: batch.length });
      }
    } catch (err) {
      await showErrorAlert(
        "Gagal Memproses Foto",
        err instanceof Error ? err.message : "Silakan pilih foto lain.",
      );
    } finally {
      setPreparingImage(false);
      setUploadProgress(null);
    }

    if (uploaded.length > 0) {
      const firstNewIdx = albumImages.length;
      setAlbumImages((prev) => [...prev, ...uploaded].slice(0, MAX_GALLERY_ALBUM_IMAGES));
      setSelectedPhotoIdx(firstNewIdx);
      await showSuccessAlert(
        "Upload Berhasil",
        uploaded.length === 1
          ? "1 foto berhasil diunggah dan ditambahkan ke album."
          : `${uploaded.length} foto berhasil diunggah dan ditambahkan ke album.`,
      );
    }
  };

  const handleRecrop = () => {
    if (!lastPickedFile) return;
    const targetIndex = safeSelectedIdx;
    const targetRatio: GalleryAspectRatio =
      frameMode === "auto" ? (activeImage?.aspectRatio ?? "4:3") : frameMode;
    onCropAndUpload(lastPickedFile, CROP_PRESET_BY_RATIO[targetRatio], (url) => {
      setAlbumImages((prev) => {
        if (prev.length === 0) return [{ url, aspectRatio: targetRatio }];
        return prev.map((img, i) =>
          i === targetIndex ? { url, aspectRatio: targetRatio } : img,
        );
      });
    });
  };

  const makeCoverPhoto = (idx: number) => {
    if (idx <= 0 || idx >= albumImages.length) return;
    setAlbumImages((prev) => {
      const picked = prev[idx];
      if (!picked) return prev;
      return [picked, ...prev.slice(0, idx), ...prev.slice(idx + 1)];
    });
    setSelectedPhotoIdx(0);
    setLastPickedFile(null);
  };

  const movePhoto = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= albumImages.length) return;
    setAlbumImages((prev) => {
      const next = [...prev];
      const current = next[idx];
      const swapWith = next[target];
      if (!current || !swapWith) return prev;
      next[idx] = swapWith;
      next[target] = current;
      return next;
    });
    setSelectedPhotoIdx(target);
    setLastPickedFile(null);
  };

  const removePhotoAt = (idx: number) => {
    setAlbumImages((prev) => prev.filter((_, i) => i !== idx));
    setSelectedPhotoIdx((prevIdx) => {
      const nextLen = albumImages.length - 1;
      if (nextLen <= 0) return 0;
      if (prevIdx > idx) return prevIdx - 1;
      return Math.min(prevIdx, nextLen - 1);
    });
    setLastPickedFile(null);
  };

  const updateSelectedRatio = (ratio: GalleryAspectRatio) => {
    if (!activeImage) return;
    setAlbumImages((prev) =>
      prev.map((img, i) => (i === safeSelectedIdx ? { ...img, aspectRatio: ratio } : img)),
    );
  };

  const submitForm = async (keepOpenForAnother: boolean) => {
    if (albumImages.length === 0) {
      await showErrorAlert("Foto Belum Diunggah", "Unggah minimal 1 foto terlebih dahulu.");
      return;
    }

    const cover = albumImages[0];
    if (!cover) return;

    const payload = {
      title: title.trim(),
      category: category.trim(),
      caption: caption.trim() || null,
      location: location.trim() || null,
      takenAt: takenAt.trim() || null,
      imageUrl: cover.url,
      aspectRatio: cover.aspectRatio,
      images: albumImages,
      isFeatured,
      isPublished,
      sortOrder: Number(sortOrder) || 0,
    };

    const isEdit = editorMode === "edit" && editingItem !== null;
    setBusy(true);
    try {
      const res = await fetch(
        isEdit ? `/api/admin/gallery/${editingItem.id}` : "/api/admin/gallery",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        await showErrorAlert(
          isEdit ? "Gagal Memperbarui Foto" : "Gagal Menambahkan Foto",
          data.error ?? "Periksa kembali isian formulir Anda.",
        );
        return;
      }

      if (!isEdit && keepOpenForAnother) {
        resetForm(Math.min(9999, (Number(sortOrder) || 0) + 1));
        router.refresh();
        focusHeading();
        await showSuccessAlert("Foto Tersimpan", "Silakan unggah foto berikutnya.");
        return;
      }

      await showSuccessAlert(
        isEdit ? "Foto Diperbarui" : "Foto Ditambahkan",
        `"${payload.title}" berhasil disimpan ke galeri.`,
      );
      closeEditor();
      router.refresh();
    } catch {
      await showErrorAlert("Koneksi Bermasalah", "Tidak dapat terhubung ke server.");
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void submitForm(false);
  };

  const handleTogglePublished = async (item: GalleryPhotoRow) => {
    setBusy(true);
    try {
      const itemImages = resolveGalleryImages(item);
      const cover = itemImages[0];
      const coverRatio: GalleryAspectRatio =
        cover?.aspectRatio ?? (isGalleryAspectRatio(item.aspectRatio) ? item.aspectRatio : "4:3");
      const res = await fetch(`/api/admin/gallery/${item.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: item.title,
          category: item.category,
          caption: item.caption,
          location: item.location,
          takenAt: item.takenAt,
          imageUrl: cover?.url ?? item.imageUrl,
          aspectRatio: coverRatio,
          images: itemImages,
          isFeatured: item.isFeatured,
          isPublished: !item.isPublished,
          sortOrder: item.sortOrder,
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        await showErrorAlert("Gagal Mengubah Status", data.error ?? "Silakan coba lagi.");
        return;
      }
      router.refresh();
      await showSuccessAlert(
        !item.isPublished ? "Foto Dipublikasikan" : "Foto Disembunyikan",
        !item.isPublished
          ? `"${item.title}" kini tampil di halaman utama.`
          : `"${item.title}" disimpan sebagai draft.`,
      );
    } catch {
      await showErrorAlert("Koneksi Bermasalah", "Gagal memperbarui status publikasi foto.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (item: GalleryPhotoRow) => {
    const confirmed = await showConfirmDelete(item.title);
    if (!confirmed) return;

    setBusy(true);
    try {
      const res = await fetch(`/api/admin/gallery/${item.id}`, { method: "DELETE" });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        await showErrorAlert("Gagal Menghapus Foto", data.error ?? "Silakan coba lagi.");
        return;
      }
      router.refresh();
      await showSuccessAlert("Foto Dihapus", `"${item.title}" berhasil dihapus dari galeri.`);
    } catch {
      await showErrorAlert("Koneksi Bermasalah", "Gagal menghapus foto.");
    } finally {
      setBusy(false);
    }
  };

  const uploading = imageBusy || preparingImage;

  if (editorMode !== "list") {
    const isEdit = editorMode === "edit";
    return (
      <section className="space-y-4">
        <AdminSectionHeader
          title={isEdit ? "Edit Foto Galeri" : "Tambah Foto Galeri"}
          back={{ onClick: closeEditor, disabled: busy || uploading }}
        />

        <form onSubmit={handleSubmit} className={adminCard}>
          <fieldset
            disabled={busy}
            className="min-w-0 space-y-5 lg:grid lg:grid-cols-12 lg:gap-6 lg:space-y-0"
          >
            {/* Left column on desktop, top on mobile: Frame Mode + Upload + Live Preview */}
            <div className="space-y-4 lg:col-span-5">
              <div>
                <p className={labelClass}>Mode Bingkai Upload</p>
                <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFrameMode("auto")}
                    className={`min-h-10 rounded-xl border px-3 py-2 text-xs font-semibold text-left transition cursor-pointer ${
                      frameMode === "auto"
                        ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-500"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-900"
                    }`}
                  >
                    Rasio Asli (Otomatis)
                  </button>
                  {galleryAspectRatios.map((ratio) => (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() => setFrameMode(ratio)}
                      className={`min-h-10 rounded-xl border px-3 py-2 text-xs font-semibold text-left transition cursor-pointer ${
                        frameMode === ratio
                          ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-500"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-900"
                      }`}
                    >
                      {GALLERY_ASPECT_LABELS[ratio]}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Mode &ldquo;Rasio Asli&rdquo; mendukung pilih banyak foto sekaligus (maks. {MAX_GALLERY_ALBUM_IMAGES} foto) tanpa memotong gambar. Pilih rasio spesifik untuk membuka cropper satu per satu.
                </p>
              </div>

              {/* Live Preview Box */}
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 space-y-3">
                <div
                  className={`relative mx-auto w-full max-w-sm overflow-hidden rounded-xl bg-slate-200/70 dark:bg-slate-900 ${GALLERY_ASPECT_CLASSES[previewRatio]}`}
                >
                  {activeImage ? (
                    <>
                      <Image
                        src={activeImage.url}
                        alt={title || `Pratinjau foto ${safeSelectedIdx + 1}`}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                      <div className="pointer-events-none absolute top-2 left-2 flex items-center gap-1.5">
                        <span className="rounded-full bg-slate-950/75 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm tabular-nums">
                          {safeSelectedIdx + 1} / {albumImages.length}
                        </span>
                        {safeSelectedIdx === 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-blue-600/95 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
                            Sampul Utama
                          </span>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center text-slate-400">
                      <ImageIcon className="size-8" />
                      <span className="text-xs font-medium">
                        Pratinjau album foto ({GALLERY_ASPECT_LABELS[previewRatio]})
                      </span>
                    </div>
                  )}
                </div>

                {/* Album Organizer Strip */}
                {albumImages.length > 0 && (
                  <div className="space-y-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        <Images className="size-3.5 text-blue-600 dark:text-blue-400" />
                        Album Foto ({albumImages.length} / {MAX_GALLERY_ALBUM_IMAGES})
                      </span>
                      <span className="font-normal text-slate-400">Foto #1 menjadi sampul</span>
                    </div>

                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {albumImages.map((img, idx) => {
                        const selected = idx === safeSelectedIdx;
                        return (
                          <button
                            key={`${img.url}-${idx}`}
                            type="button"
                            onClick={() => {
                              setSelectedPhotoIdx(idx);
                              setLastPickedFile(null);
                            }}
                            aria-label={`Pilih foto ke-${idx + 1}`}
                            className={`relative size-14 shrink-0 overflow-hidden rounded-lg border-2 transition cursor-pointer ${
                              selected
                                ? "border-blue-600 ring-2 ring-blue-500/30"
                                : "border-slate-200 opacity-80 hover:opacity-100 dark:border-slate-700"
                            }`}
                          >
                            <Image
                              src={img.url}
                              alt={`Foto ${idx + 1}`}
                              fill
                              unoptimized
                              sizes="56px"
                              className="object-cover"
                            />
                            {idx === 0 && (
                              <span className="absolute bottom-0.5 left-0.5 rounded bg-blue-600 px-1 text-[9px] font-bold text-white">
                                Sampul
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {activeImage && !uploading && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {safeSelectedIdx > 0 && (
                          <button
                            type="button"
                            onClick={() => makeCoverPhoto(safeSelectedIdx)}
                            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-300 cursor-pointer"
                          >
                            <Star className="size-3" />
                            Jadikan Sampul
                          </button>
                        )}
                        {albumImages.length > 1 && (
                          <>
                            <button
                              type="button"
                              disabled={safeSelectedIdx === 0}
                              onClick={() => movePhoto(safeSelectedIdx, -1)}
                              aria-label="Geser foto ke kiri"
                              className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
                            >
                              <ArrowLeft className="size-3" />
                            </button>
                            <button
                              type="button"
                              disabled={safeSelectedIdx >= albumImages.length - 1}
                              onClick={() => movePhoto(safeSelectedIdx, 1)}
                              aria-label="Geser foto ke kanan"
                              className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
                            >
                              <ArrowRight className="size-3" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => removePhotoAt(safeSelectedIdx)}
                          className="ml-auto inline-flex min-h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="size-3" />
                          <span>Hapus Foto Ini</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <label
                    className={`inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                      uploading || albumImages.length >= MAX_GALLERY_ALBUM_IMAGES
                        ? "cursor-not-allowed bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                        : "cursor-pointer bg-blue-600 text-white hover:bg-blue-700"
                    }`}
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        <span>
                          {uploadProgress
                            ? `Mengunggah ${uploadProgress.done}/${uploadProgress.total}...`
                            : preparingImage
                              ? "Memeriksa & mengompres..."
                              : "Mengunggah..."}
                        </span>
                      </>
                    ) : (
                      <>
                        <Upload className="size-4" />
                        <span>
                          {albumImages.length >= MAX_GALLERY_ALBUM_IMAGES
                            ? `Album Penuh (${MAX_GALLERY_ALBUM_IMAGES}/${MAX_GALLERY_ALBUM_IMAGES})`
                            : albumImages.length > 0
                              ? `Tambah Foto (${albumImages.length}/${MAX_GALLERY_ALBUM_IMAGES})`
                              : frameMode === "auto"
                                ? "Pilih / Upload Foto (Bisa Banyak)"
                                : "Pilih & Potong Foto"}
                        </span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple={frameMode === "auto"}
                      className="sr-only"
                      disabled={uploading || albumImages.length >= MAX_GALLERY_ALBUM_IMAGES}
                      onChange={(e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          void handleFilesPicked(e.target.files);
                        }
                        e.target.value = "";
                      }}
                    />
                  </label>

                  {lastPickedFile && !uploading && (
                    <button
                      type="button"
                      onClick={handleRecrop}
                      className={secondaryButtonClass}
                    >
                      <Crop className="size-3.5" />
                      <span>Potong Ulang</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3 space-y-1.5">
                {activeImage ? (
                  <>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      <ShieldCheck className="size-4 shrink-0" />
                      <span>
                        Terverifikasi • {albumImages.length} foto .webp terkompresi tajam
                      </span>
                    </div>
                    <p className="break-all font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {activeImage.url}
                    </p>
                  </>
                ) : (
                  <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                    Foto otomatis diperiksa keaslian biner &amp; pikselnya (anti XML/SVG/script palsu),
                    dihapus metadata EXIF/GPS-nya, lalu dikonversi ke{" "}
                    <strong className="text-slate-700 dark:text-slate-200">.webp</strong> kualitas tinggi.
                  </p>
                )}
              </div>
            </div>

            {/* Right column on desktop: Metadata Fields */}
            <div className="space-y-4 sm:grid sm:grid-cols-2 sm:gap-4 sm:space-y-0 lg:col-span-7 content-start">
              <label className={`${labelClass} sm:col-span-2`}>
                Judul Foto
                <input
                  required
                  minLength={2}
                  maxLength={160}
                  placeholder="Contoh: Presentasi Final Kompetisi LKS"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={inputClass}
                />
              </label>

              <div className="sm:col-span-2 space-y-2">
                <label className={labelClass}>
                  Kategori
                  <input
                    required
                    minLength={2}
                    maxLength={80}
                    placeholder="Contoh: Kegiatan"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className={inputClass}
                  />
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {GALLERY_CATEGORY_SUGGESTIONS.map((suggestion) => {
                    const selected = category.trim().toLowerCase() === suggestion.toLowerCase();
                    return (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => setCategory(suggestion)}
                        className={`min-h-8 rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
                          selected
                            ? "border-blue-600 bg-blue-600 text-white"
                            : "border-slate-200 bg-white text-slate-600 hover:border-blue-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                        }`}
                      >
                        {suggestion}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className={labelClass}>
                Lokasi (opsional)
                <input
                  maxLength={140}
                  placeholder="Contoh: Jakarta Selatan"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className={inputClass}
                />
              </label>

              <label className={labelClass}>
                Waktu / Tanggal (opsional)
                <input
                  maxLength={60}
                  placeholder="Contoh: Desember 2026"
                  value={takenAt}
                  onChange={(e) => setTakenAt(e.target.value)}
                  className={inputClass}
                />
              </label>

              <label className={`${labelClass} sm:col-span-2`}>
                Cerita / Deskripsi Kegiatan (opsional)
                <textarea
                  rows={5}
                  maxLength={2500}
                  placeholder="Ceritakan konteks kegiatan, peran Anda, atau dokumentasi momen di album ini..."
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className={inputClass}
                />
                <span className="mt-1 block text-right text-[11px] font-normal text-slate-400 tabular-nums">
                  {caption.length} / 2500
                </span>
              </label>

              <label className={labelClass}>
                Urutan Tampil
                <input
                  type="number"
                  min={0}
                  max={9999}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                  className={inputClass}
                />
                <span className="mt-1 block text-[11px] font-normal text-slate-500 dark:text-slate-400">
                  Angka kecil muncul lebih dulu.
                </span>
              </label>

              <label className={labelClass}>
                Rasio Bingkai Foto Aktif
                <select
                  disabled={!activeImage}
                  value={previewRatio}
                  onChange={(e) => updateSelectedRatio(e.target.value as GalleryAspectRatio)}
                  className={`${inputClass} disabled:opacity-50`}
                >
                  {galleryAspectRatios.map((ratio) => (
                    <option key={ratio} value={ratio}>
                      {GALLERY_ASPECT_LABELS[ratio]}
                    </option>
                  ))}
                </select>
              </label>

              <div className="space-y-2 pt-1 sm:col-span-2">
                <label className="flex min-h-10 cursor-pointer items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="size-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>Publikasikan di halaman utama</span>
                </label>

                <label className="flex min-h-10 cursor-pointer items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 px-3.5 py-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="size-4 rounded border-slate-300 text-amber-500 focus:ring-amber-500"
                  />
                  <span>Tandai sebagai Foto Unggulan (muncul di urutan awal)</span>
                </label>
              </div>
            </div>

            {/* Sticky Mobile-Friendly Action Footer */}
            <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-white py-3 lg:col-span-12 dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                disabled={busy || uploading}
                onClick={closeEditor}
                className={secondaryButtonClass}
              >
                Batal
              </button>
              {!isEdit && (
                <button
                  type="button"
                  disabled={busy || uploading}
                  onClick={() => void submitForm(true)}
                  className={secondaryButtonClass}
                >
                  Simpan &amp; Tambah Lagi
                </button>
              )}
              <button
                type="submit"
                disabled={busy || uploading}
                className={adminPrimaryAction}
              >
                {busy ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : isEdit ? (
                  "Simpan Perubahan"
                ) : (
                  "Simpan Foto"
                )}
              </button>
            </div>
          </fieldset>
        </form>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <AdminSectionHeader
        title="Galeri Foto"
        count={items.length}
        add={{ label: "Tambah Foto", disabled: busy, onClick: openCreate }}
      />

      {categories.length > 2 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {categories.map((cat) => {
            const active = activeCategory === cat;
            const countLabel =
              cat === "ALL"
                ? items.length
                : items.filter((item) => item.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`shrink-0 min-h-9 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:border-blue-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                }`}
              >
                {cat === "ALL" ? `Semua (${countLabel})` : `${cat} (${countLabel})`}
              </button>
            );
          })}
        </div>
      )}

      {items.length === 0 ? (
        <div className={`${adminCard} py-12 text-center space-y-3`}>
          <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400">
            <ImageIcon className="size-6" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Belum ada foto di galeri
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Tambahkan foto kegiatan, kompetisi, atau dokumentasi proyek Anda.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredItems.map((item) => {
            const itemImages = resolveGalleryImages(item);
            const cover = itemImages[0];
            const coverUrl = cover?.url ?? item.imageUrl;
            const coverRatio = cover?.aspectRatio ?? item.aspectRatio;
            return (
              <article
                key={item.id}
                className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-950">
                  <Image
                    src={coverUrl}
                    alt={item.title}
                    fill
                    unoptimized
                    sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                    className="object-cover"
                  />
                  <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                    {item.isFeatured && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/95 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
                        <Star className="size-3 fill-current" />
                        Unggulan
                      </span>
                    )}
                    {!item.isPublished && (
                      <span className="rounded-full bg-slate-900/85 px-2.5 py-0.5 text-[10px] font-bold text-slate-100">
                        Draft
                      </span>
                    )}
                  </div>
                  <div className="pointer-events-none absolute top-2.5 right-2.5 flex items-center gap-1">
                    {itemImages.length > 1 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-blue-600/90 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                        <Images className="size-3" />
                        {itemImages.length} Foto
                      </span>
                    )}
                    <span className="rounded-full bg-slate-950/75 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                      {coverRatio}
                    </span>
                    <span className="rounded-full bg-slate-950/75 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-200 backdrop-blur-sm">
                      #{item.sortOrder}
                    </span>
                  </div>
                </div>

              <div className="flex flex-1 flex-col gap-2 p-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                    {item.category}
                  </span>
                  <h3 className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white line-clamp-2">
                    {item.title}
                  </h3>
                  {(item.location || item.takenAt) && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                      {item.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="size-3 shrink-0" />
                          {item.location}
                        </span>
                      )}
                      {item.takenAt && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="size-3 shrink-0" />
                          {item.takenAt}
                        </span>
                      )}
                    </div>
                  )}
                  {item.caption && (
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {item.caption}
                    </p>
                  )}
                </div>

                {canEdit(item) && (
                  <div className="mt-auto flex items-center gap-1 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => openEdit(item)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950/50 cursor-pointer disabled:opacity-50"
                    >
                      <Pencil className="size-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleTogglePublished(item)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                    >
                      {item.isPublished ? (
                        <>
                          <EyeOff className="size-3.5" />
                          Sembunyikan
                        </>
                      ) : (
                        <>
                          <Eye className="size-3.5" />
                          Tampilkan
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDelete(item)}
                      aria-label={`Hapus ${item.title}`}
                      className="ml-auto grid size-10 place-items-center rounded-lg text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                )}
              </div>
            </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
