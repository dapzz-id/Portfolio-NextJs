"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  ImageIcon,
  LayoutGrid,
  MapPin,
  Maximize2,
  Rows3,
  Star,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { galleryPhotos } from "@/src/db/schema";
import {
  GALLERY_ASPECT_CLASSES,
  galleryAspectRatios,
  type GalleryAspectRatio,
} from "@/src/lib/gallery-options";
import ModalPortal from "./ui/ModalPortal";

type GalleryPhotoRow = typeof galleryPhotos.$inferSelect;

const INITIAL_VISIBLE = 4;
const LOAD_MORE_STEP = 8;

function isGalleryAspectRatio(value: string): value is GalleryAspectRatio {
  return (galleryAspectRatios as readonly string[]).includes(value);
}

interface GalleryLightboxStageProps {
  photo: GalleryPhotoRow;
  total: number;
  index: number;
  failed: boolean;
  onImageError: (id: string) => void;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  zoom: 1 | 2;
  onToggleZoom: () => void;
  onResetZoom: () => void;
}

function GalleryLightboxStage({
  photo,
  total,
  failed,
  onImageError,
  onPrev,
  onNext,
  onClose,
  zoom,
  onToggleZoom,
  onResetZoom,
}: GalleryLightboxStageProps) {
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false });
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [captionExpanded, setCaptionExpanded] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number; origPanX: number; origPanY: number } | null>(
    null,
  );
  const lastTapRef = useRef<number>(0);

  const clampPan = (nextX: number, nextY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    const maxX = rect ? rect.width * 0.45 : 220;
    const maxY = rect ? rect.height * 0.45 : 220;
    return {
      x: Math.min(maxX, Math.max(-maxX, nextX)),
      y: Math.min(maxY, Math.max(-maxY, nextY)),
    };
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      lastTapRef.current = 0;
      if (zoom === 2) {
        setPan({ x: 0, y: 0 });
        onResetZoom();
      } else {
        onToggleZoom();
      }
      touchStartRef.current = null;
      return;
    }
    lastTapRef.current = now;
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
    };
    setDrag({ x: 0, y: 0, active: true });
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    if (!start || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    if (zoom === 2) {
      setPan(clampPan(start.origPanX + dx, start.origPanY + dy));
      return;
    }

    if (Math.abs(dx) >= Math.abs(dy)) {
      setDrag({ x: dx * 0.85, y: 0, active: true });
    } else if (dy > 0) {
      setDrag({ x: 0, y: dy * 0.9, active: true });
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) {
      setDrag({ x: 0, y: 0, active: false });
      return;
    }

    if (zoom === 2) {
      setDrag({ x: 0, y: 0, active: false });
      return;
    }

    const endTouch = e.changedTouches[0];
    const dx = (endTouch?.clientX ?? start.x) - start.x;
    const dy = (endTouch?.clientY ?? start.y) - start.y;

    setDrag({ x: 0, y: 0, active: false });

    if (Math.abs(dy) > Math.abs(dx) && dy > 85) {
      onClose();
      return;
    }

    if (total > 1 && Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 45) {
      if (dx < 0) onNext();
      else onPrev();
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || zoom !== 2) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    touchStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || zoom !== 2 || !touchStartRef.current) return;
    const dx = e.clientX - touchStartRef.current.x;
    const dy = e.clientY - touchStartRef.current.y;
    setPan(clampPan(touchStartRef.current.origPanX + dx, touchStartRef.current.origPanY + dy));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    touchStartRef.current = null;
  };

  const activePanX = zoom === 2 ? pan.x : 0;
  const activePanY = zoom === 2 ? pan.y : 0;
  const hasLongCaption = Boolean(photo.caption && photo.caption.length > 120);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Main Interactive Stage */}
      <div
        ref={stageRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={() => {
          touchStartRef.current = null;
          setDrag({ x: 0, y: 0, active: false });
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={(e) => {
          e.stopPropagation();
          if (zoom === 2) {
            setPan({ x: 0, y: 0 });
            onResetZoom();
          } else {
            onToggleZoom();
          }
        }}
        style={{ touchAction: "none" }}
        className={`relative flex min-h-0 flex-1 items-center justify-center overflow-hidden select-none ${
          zoom === 2 ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"
        }`}
      >
        <div
          style={{
            transform:
              zoom === 2
                ? `translate3d(${activePanX}px, ${activePanY}px, 0) scale(2)`
                : `translate3d(${drag.x}px, ${drag.y}px, 0) scale(1)`,
            opacity: drag.y > 0 ? Math.max(0.4, 1 - drag.y / 280) : 1,
            transition: drag.active
              ? "none"
              : "transform 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease",
          }}
          className="absolute inset-2 sm:inset-x-16 sm:inset-y-3 flex items-center justify-center"
        >
          {failed ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-white/15 bg-slate-900/80 px-8 py-10 text-slate-400">
              <ImageIcon className="size-10" />
              <p className="text-sm font-medium">Gambar tidak dapat dimuat.</p>
            </div>
          ) : (
            <Image
              src={photo.imageUrl}
              alt={photo.title}
              fill
              unoptimized
              sizes="100vw"
              draggable={false}
              onError={() => onImageError(photo.id)}
              className="object-contain pointer-events-none"
            />
          )}
        </div>
      </div>

      {/* Caption & Metadata */}
      <div className="mx-auto w-full max-w-3xl px-4 pt-2 pb-1 text-center sm:text-left">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-white leading-snug">
              {photo.title}
            </h3>
            {(photo.location || photo.takenAt) && (
              <div className="mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] sm:text-xs text-slate-300 sm:justify-start">
                {photo.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5 text-sky-400 shrink-0" />
                    {photo.location}
                  </span>
                )}
                {photo.takenAt && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="size-3.5 text-sky-400 shrink-0" />
                    {photo.takenAt}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {photo.caption && (
          <div className="mt-1.5">
            <p
              className={`text-xs sm:text-sm leading-relaxed text-slate-300 whitespace-pre-line ${
                captionExpanded ? "max-h-36 overflow-y-auto" : "line-clamp-2"
              }`}
            >
              {photo.caption}
            </p>
            {hasLongCaption && (
              <button
                type="button"
                onClick={() => setCaptionExpanded((prev) => !prev)}
                className="mt-1 text-xs font-semibold text-sky-400 hover:text-sky-300 cursor-pointer"
              >
                {captionExpanded ? "Sembunyikan" : "Selengkapnya"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

interface GalleryLightboxModalProps {
  photos: GalleryPhotoRow[];
  activeIndex: number;
  failedIds: Record<string, boolean>;
  onImageError: (id: string) => void;
  onSelectIndex: (index: number) => void;
  onClose: () => void;
}

function GalleryLightboxModal({
  photos,
  activeIndex,
  failedIds,
  onImageError,
  onSelectIndex,
  onClose,
}: GalleryLightboxModalProps) {
  const [zoom, setZoom] = useState<1 | 2>(1);
  const thumbRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const safeIndex = Math.max(0, Math.min(activeIndex, photos.length - 1));
  const activePhoto = photos[safeIndex];
  const total = photos.length;

  const goPrev = () => {
    setZoom(1);
    onSelectIndex((safeIndex - 1 + total) % total);
  };

  const goNext = () => {
    setZoom(1);
    onSelectIndex((safeIndex + 1) % total);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft" && total > 1) {
        setZoom(1);
        onSelectIndex((safeIndex - 1 + total) % total);
      } else if (e.key === "ArrowRight" && total > 1) {
        setZoom(1);
        onSelectIndex((safeIndex + 1) % total);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, onSelectIndex, safeIndex, total]);

  useEffect(() => {
    if (!activePhoto) return;
    thumbRefs.current[activePhoto.id]?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [activePhoto]);

  if (!activePhoto) return null;

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Galeri foto: ${activePhoto.title}`}
        className="fixed inset-0 z-100 flex h-dvh w-screen flex-col bg-slate-950/96 backdrop-blur-md text-white"
        onClick={onClose}
      >
        <div
          className="flex h-full w-full flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Bar */}
          <div className="flex shrink-0 items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3.5 border-b border-white/10">
            <div className="flex min-w-0 items-center gap-2">
              <span className="shrink-0 font-mono text-xs sm:text-sm font-bold tabular-nums text-white">
                {String(safeIndex + 1).padStart(2, "0")}
                <span className="text-slate-400"> / {String(total).padStart(2, "0")}</span>
              </span>
              <span className="truncate rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300">
                {activePhoto.category}
              </span>
              {activePhoto.isFeatured && (
                <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-amber-500/90 px-2.5 py-0.5 text-[11px] font-bold text-white">
                  <Star className="size-3 fill-current" />
                  Unggulan
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => (z === 1 ? 2 : 1))}
                aria-label={zoom === 1 ? "Perbesar foto 2x" : "Kembalikan ukuran foto"}
                className="grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              >
                {zoom === 1 ? <ZoomIn className="size-5" /> : <ZoomOut className="size-5" />}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup galeri"
                className="grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>
          </div>

          {/* Center Gesture Stage + Desktop Floating Arrows */}
          <div className="relative flex min-h-0 flex-1 flex-col">
            {total > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Foto sebelumnya"
                  className="hidden sm:grid absolute left-4 top-1/2 -translate-y-1/2 z-20 size-12 place-items-center rounded-full border border-white/20 bg-slate-900/75 text-white hover:bg-white/20 backdrop-blur-md transition cursor-pointer"
                >
                  <ChevronLeft className="size-6" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Foto berikutnya"
                  className="hidden sm:grid absolute right-4 top-1/2 -translate-y-1/2 z-20 size-12 place-items-center rounded-full border border-white/20 bg-slate-900/75 text-white hover:bg-white/20 backdrop-blur-md transition cursor-pointer"
                >
                  <ChevronRight className="size-6" />
                </button>
              </>
            )}

            <GalleryLightboxStage
              key={activePhoto.id}
              photo={activePhoto}
              total={total}
              index={safeIndex}
              failed={Boolean(failedIds[activePhoto.id])}
              onImageError={onImageError}
              onPrev={goPrev}
              onNext={goNext}
              onClose={onClose}
              zoom={zoom}
              onToggleZoom={() => setZoom((z) => (z === 1 ? 2 : 1))}
              onResetZoom={() => setZoom(1)}
            />
          </div>

          {/* Ergonomic Bottom Thumb Bar */}
          <div className="shrink-0 border-t border-white/10 bg-slate-950/90 px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] space-y-2.5">
            {total > 1 && (
              <div className="flex items-center justify-between gap-2 sm:hidden">
                <button
                  type="button"
                  onClick={goPrev}
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 text-xs font-semibold text-white active:bg-white/20 cursor-pointer"
                >
                  <ChevronLeft className="size-4" />
                  <span>Sebelumnya</span>
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 text-xs font-semibold text-white active:bg-white/20 cursor-pointer"
                >
                  <span>Berikutnya</span>
                  <ChevronRight className="size-4" />
                </button>
              </div>
            )}

            {total > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5 sm:justify-center [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {photos.map((thumb, idx) => {
                  const isActive = idx === safeIndex;
                  return (
                    <button
                      key={thumb.id}
                      ref={(el) => {
                        thumbRefs.current[thumb.id] = el;
                      }}
                      type="button"
                      onClick={() => {
                        setZoom(1);
                        onSelectIndex(idx);
                      }}
                      aria-label={`Lihat foto ${idx + 1}: ${thumb.title}`}
                      aria-current={isActive ? "true" : undefined}
                      className={`relative size-12 sm:size-14 shrink-0 overflow-hidden rounded-xl border-2 transition cursor-pointer ${
                        isActive
                          ? "border-sky-400 opacity-100 scale-105"
                          : "border-transparent opacity-50 hover:opacity-85"
                      }`}
                    >
                      {failedIds[thumb.id] ? (
                        <div className="grid h-full w-full place-items-center bg-slate-800 text-slate-400">
                          <ImageIcon className="size-4" />
                        </div>
                      ) : (
                        <Image
                          src={thumb.imageUrl}
                          alt=""
                          fill
                          unoptimized
                          sizes="64px"
                          onError={() => onImageError(thumb.id)}
                          className="object-cover"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}

export default function PhotoGallery({ items }: { items: GalleryPhotoRow[] }) {
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [mobileLayout, setMobileLayout] = useState<"grid" | "feed">("grid");
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});

  const categories = ["ALL", ...Array.from(new Set(items.map((photo) => photo.category)))];
  const filtered =
    selectedCategory === "ALL"
      ? items
      : items.filter((photo) => photo.category === selectedCategory);

  const visiblePhotos = filtered.slice(0, visibleCount);
  const remainingCount = Math.max(0, filtered.length - visiblePhotos.length);

  const markImageFailed = (id: string) => {
    setFailedIds((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  };

  const selectCategory = (cat: string) => {
    setSelectedCategory(cat);
    setVisibleCount(INITIAL_VISIBLE);
    setActiveIndex(null);
  };

  return (
    <section id="gallery" className="scroll-mt-32">
      <div className="text-center max-w-3xl mx-auto mb-8 md:mb-12">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-700 dark:text-blue-400 mb-2">
          Dokumentasi &amp; Momen
        </p>
        <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white mb-3">
          Galeri Foto &amp; Aktivitas
        </h2>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
          Potret kegiatan profesional, kompetisi, kolaborasi tim, dan dokumentasi di balik layar
          pengembangan sistem.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
          Belum ada foto yang dipublikasikan di galeri.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Swipeable Category Chips */}
          {categories.length > 2 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap sm:justify-center [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>*:first-child]:ml-auto [&>*:last-child]:mr-auto sm:[&>*:first-child]:ml-0 sm:[&>*:last-child]:mr-0">
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                const count =
                  cat === "ALL"
                    ? items.length
                    : items.filter((photo) => photo.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => selectCategory(cat)}
                    className={`shrink-0 min-h-10 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                      active
                        ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                        : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-blue-400"
                    }`}
                  >
                    {cat === "ALL" ? `Semua (${count})` : `${cat} (${count})`}
                  </button>
                );
              })}
            </div>
          )}

          {/* Mobile Layout Switcher (Grid vs Feed) */}
          <div className="flex items-center justify-between gap-3 sm:hidden">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              {filtered.length} foto
            </span>
            <div
              role="group"
              aria-label="Mode tampilan galeri"
              className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1"
            >
              <button
                type="button"
                aria-pressed={mobileLayout === "grid"}
                onClick={() => setMobileLayout("grid")}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition cursor-pointer ${
                  mobileLayout === "grid"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                <LayoutGrid className="size-3.5" />
                <span>Grid</span>
              </button>
              <button
                type="button"
                aria-pressed={mobileLayout === "feed"}
                onClick={() => setMobileLayout("feed")}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition cursor-pointer ${
                  mobileLayout === "feed"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                <Rows3 className="size-3.5" />
                <span>Feed</span>
              </button>
            </div>
          </div>

          {/* Mobile Feed View */}
          {mobileLayout === "feed" && (
            <div className="grid grid-cols-1 gap-4 sm:hidden">
              {visiblePhotos.map((photo, idx) => {
                const ratio: GalleryAspectRatio = isGalleryAspectRatio(photo.aspectRatio)
                  ? photo.aspectRatio
                  : "4:3";
                const isFailed = Boolean(failedIds[photo.id]);
                return (
                  <article
                    key={photo.id}
                    className="mx-auto w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-md"
                  >
                    <button
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`Buka foto ${photo.title} dalam layar penuh`}
                      className={`group relative block w-full overflow-hidden bg-slate-100 dark:bg-slate-950 cursor-pointer ${GALLERY_ASPECT_CLASSES[ratio]}`}
                    >
                      {isFailed ? (
                        <div className="grid h-full w-full place-items-center text-slate-400">
                          <ImageIcon className="size-10" />
                        </div>
                      ) : (
                        <Image
                          src={photo.imageUrl}
                          alt={photo.title}
                          fill
                          unoptimized
                          sizes="100vw"
                          onError={() => markImageFailed(photo.id)}
                          className="object-cover"
                        />
                      )}
                      {photo.isFeatured && (
                        <span className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-amber-500/95 px-2.5 py-0.5 text-[10px] font-bold text-white shadow">
                          <Star className="size-3 fill-current" />
                          Unggulan
                        </span>
                      )}
                      <span className="pointer-events-none absolute top-3 right-3 grid size-8 place-items-center rounded-full bg-slate-950/65 text-white border border-white/20 backdrop-blur-sm">
                        <Maximize2 className="size-3.5" />
                      </span>
                    </button>

                    <div className="p-4 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                          {photo.category}
                        </span>
                        {photo.takenAt && (
                          <span className="text-[11px] text-slate-400">• {photo.takenAt}</span>
                        )}
                      </div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                        {photo.title}
                      </h3>
                      {photo.caption && (
                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 whitespace-pre-line">
                          {photo.caption}
                        </p>
                      )}
                      {photo.location && (
                        <p className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          <MapPin className="size-3.5 text-blue-500 shrink-0" />
                          {photo.location}
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Responsive Grid View (Always on sm+, default on mobile) */}
          <div
            className={`${
              mobileLayout === "feed" ? "hidden sm:grid" : "grid"
            } ${
              visiblePhotos.length === 1
                ? "grid-cols-1 max-w-[17rem] sm:max-w-sm mx-auto"
                : visiblePhotos.length === 2
                  ? "grid-cols-2 max-w-2xl mx-auto"
                  : visiblePhotos.length === 3
                    ? "grid-cols-2 lg:grid-cols-3 lg:max-w-5xl lg:mx-auto"
                    : "grid-cols-2 lg:grid-cols-4"
            } gap-2.5 sm:gap-4 lg:gap-5`}
          >
            {visiblePhotos.map((photo, idx) => {
              const isFailed = Boolean(failedIds[photo.id]);
              const centerOddThird =
                visiblePhotos.length === 3 && idx === 2
                  ? "col-span-2 max-w-[calc(50%-0.3125rem)] mx-auto sm:max-w-[calc(50%-0.5rem)] lg:col-span-1 lg:max-w-none lg:mx-0"
                  : "";
              return (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Lihat foto ${photo.title}`}
                  className={`group relative aspect-[4/5] sm:aspect-[4/3] w-full overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 text-left shadow-sm hover:shadow-xl hover:border-blue-400/60 transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${centerOddThird}`}
                >
                  {isFailed ? (
                    <div className="grid h-full w-full place-items-center bg-slate-100 dark:bg-slate-900 text-slate-400">
                      <ImageIcon className="size-9" />
                    </div>
                  ) : (
                    <Image
                      src={photo.imageUrl}
                      alt={photo.title}
                      fill
                      unoptimized
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                      onError={() => markImageFailed(photo.id)}
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  )}

                  {/* Always-legible gradient overlay */}
                  <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-slate-950/90 via-slate-950/25 to-slate-950/10" />

                  {/* Top Badges */}
                  <div className="pointer-events-none absolute top-2.5 left-2.5 flex items-center gap-1.5">
                    {photo.isFeatured && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/95 px-2 py-0.5 text-[10px] font-bold text-white shadow">
                        <Star className="size-2.5 fill-current" />
                        <span>Unggulan</span>
                      </span>
                    )}
                  </div>

                  <span className="pointer-events-none absolute top-2.5 right-2.5 grid size-7 sm:size-8 place-items-center rounded-full bg-slate-950/60 border border-white/20 text-white backdrop-blur-sm opacity-90 sm:opacity-80 sm:group-hover:opacity-100 sm:group-hover:bg-blue-600 transition">
                    <Maximize2 className="size-3.5" />
                  </span>

                  {/* Bottom Caption */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 p-2.5 sm:p-4">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-sky-300 truncate max-w-full">
                      {photo.category}
                    </span>
                    <h3 className="mt-0.5 text-xs sm:text-sm font-extrabold leading-snug text-white line-clamp-2">
                      {photo.title}
                    </h3>
                    {(photo.location || photo.takenAt) && (
                      <p className="mt-1 flex items-center gap-1 text-[10px] sm:text-[11px] text-slate-300 truncate">
                        <MapPin className="size-3 shrink-0 text-sky-400" />
                        <span className="truncate">
                          {[photo.location, photo.takenAt].filter(Boolean).join(" • ")}
                        </span>
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Progressive Load More / Collapse */}
          {filtered.length > INITIAL_VISIBLE && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {remainingCount > 0 && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + LOAD_MORE_STEP)}
                  className="inline-flex min-h-11 items-center justify-center rounded-full bg-blue-600 hover:bg-blue-700 px-6 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition cursor-pointer"
                >
                  Tampilkan Lebih Banyak Foto (+{remainingCount})
                </button>
              )}
              {visibleCount > INITIAL_VISIBLE && (
                <button
                  type="button"
                  onClick={() => setVisibleCount(INITIAL_VISIBLE)}
                  className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-5 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer"
                >
                  Ringkas Tampilan
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {activeIndex !== null && (
        <GalleryLightboxModal
          photos={filtered}
          activeIndex={activeIndex}
          failedIds={failedIds}
          onImageError={markImageFailed}
          onSelectIndex={setActiveIndex}
          onClose={() => setActiveIndex(null)}
        />
      )}
    </section>
  );
}
