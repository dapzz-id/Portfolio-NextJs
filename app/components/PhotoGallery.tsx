"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  ImageIcon,
  Images,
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
  resolveGalleryImages,
} from "@/src/lib/gallery-options";
import ModalPortal from "./ui/ModalPortal";

type GalleryPhotoRow = typeof galleryPhotos.$inferSelect;

const INITIAL_VISIBLE = 4;
const LOAD_MORE_STEP = 8;

interface GalleryLightboxStageProps {
  imageUrl: string;
  alt: string;
  canSwipeNextPrev: boolean;
  failed: boolean;
  onImageError: (url: string) => void;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  zoom: 1 | 2;
  onToggleZoom: () => void;
  onResetZoom: () => void;
}

function GalleryLightboxStage({
  imageUrl,
  alt,
  canSwipeNextPrev,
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

    if (canSwipeNextPrev && Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 45) {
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

  return (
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
        className="absolute inset-2 sm:inset-x-14 sm:inset-y-4 lg:inset-x-16 lg:inset-y-6 flex items-center justify-center"
      >
        {failed ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-white/15 bg-slate-900/80 px-8 py-10 text-slate-400">
            <ImageIcon className="size-10" />
            <p className="text-sm font-medium">Gambar tidak dapat dimuat.</p>
          </div>
        ) : (
          <Image
            src={imageUrl}
            alt={alt}
            fill
            unoptimized
            sizes="(max-width: 1024px) 100vw, 65vw"
            draggable={false}
            onError={() => onImageError(imageUrl)}
            className="object-contain pointer-events-none"
          />
        )}
      </div>
    </div>
  );
}

interface GalleryLightboxModalProps {
  photos: GalleryPhotoRow[];
  activeIndex: number;
  failedUrls: Record<string, boolean>;
  onImageError: (url: string) => void;
  onSelectIndex: (index: number) => void;
  onClose: () => void;
}

function GalleryLightboxModal({
  photos,
  activeIndex,
  failedUrls,
  onImageError,
  onSelectIndex,
  onClose,
}: GalleryLightboxModalProps) {
  const [zoom, setZoom] = useState<1 | 2>(1);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [mobileCaptionExpanded, setMobileCaptionExpanded] = useState(false);
  const mobileThumbRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const totalEntries = photos.length;
  const safeIndex = Math.max(0, Math.min(activeIndex, totalEntries - 1));
  const activeEntry = photos[safeIndex];
  const entryImages = activeEntry ? resolveGalleryImages(activeEntry) : [];
  const albumCount = entryImages.length;
  const safePhotoIdx = albumCount > 0 ? Math.max(0, Math.min(photoIndex, albumCount - 1)) : 0;
  const activePhoto = entryImages[safePhotoIdx];
  const hasMultipleAlbumPhotos = albumCount > 1;
  const canStageNavigate = hasMultipleAlbumPhotos || totalEntries > 1;

  const selectEntry = (nextEntryIdx: number) => {
    setZoom(1);
    setPhotoIndex(0);
    setMobileCaptionExpanded(false);
    onSelectIndex(nextEntryIdx);
  };

  const selectAlbumPhoto = (nextPhotoIdx: number) => {
    setZoom(1);
    setPhotoIndex(nextPhotoIdx);
  };

  const goStagePrev = () => {
    setZoom(1);
    if (hasMultipleAlbumPhotos) {
      setPhotoIndex((safePhotoIdx - 1 + albumCount) % albumCount);
    } else if (totalEntries > 1) {
      setPhotoIndex(0);
      setMobileCaptionExpanded(false);
      onSelectIndex((safeIndex - 1 + totalEntries) % totalEntries);
    }
  };

  const goStageNext = () => {
    setZoom(1);
    if (hasMultipleAlbumPhotos) {
      setPhotoIndex((safePhotoIdx + 1) % albumCount);
    } else if (totalEntries > 1) {
      setPhotoIndex(0);
      setMobileCaptionExpanded(false);
      onSelectIndex((safeIndex + 1) % totalEntries);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft") {
        if (albumCount > 1) {
          setZoom(1);
          setPhotoIndex((safePhotoIdx - 1 + albumCount) % albumCount);
        } else if (totalEntries > 1) {
          setZoom(1);
          setPhotoIndex(0);
          setMobileCaptionExpanded(false);
          onSelectIndex((safeIndex - 1 + totalEntries) % totalEntries);
        }
      } else if (e.key === "ArrowRight") {
        if (albumCount > 1) {
          setZoom(1);
          setPhotoIndex((safePhotoIdx + 1) % albumCount);
        } else if (totalEntries > 1) {
          setZoom(1);
          setPhotoIndex(0);
          setMobileCaptionExpanded(false);
          onSelectIndex((safeIndex + 1) % totalEntries);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [albumCount, onClose, onSelectIndex, safeIndex, safePhotoIdx, totalEntries]);

  useEffect(() => {
    if (!activeEntry) return;
    mobileThumbRefs.current[`${activeEntry.id}-${safePhotoIdx}`]?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [activeEntry, safePhotoIdx]);

  if (!activeEntry || !activePhoto) return null;

  const hasLongMobileCaption = Boolean(activeEntry.caption && activeEntry.caption.length > 130);

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Galeri foto: ${activeEntry.title}`}
        className="fixed inset-0 z-100 flex h-dvh w-screen flex-col bg-slate-950/96 backdrop-blur-md text-white lg:p-5 xl:p-8"
        onClick={onClose}
      >
        <div
          className="mx-auto flex h-full w-full max-w-[1440px] flex-col overflow-hidden bg-slate-950 lg:grid lg:grid-cols-12 lg:rounded-3xl lg:border lg:border-white/12 lg:shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* RIGHT PANEL ON DESKTOP (Photo Stage & Zoom/Close Toolbar) / TOP+CENTER ON MOBILE */}
          <div className="flex min-h-0 flex-1 flex-col lg:order-2 lg:col-span-7 xl:col-span-8 lg:bg-black/35">
            {/* Stage Top Bar */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 px-3 py-2.5 sm:px-6 sm:py-3.5">
              {/* Mobile left info pills */}
              <div className="flex min-w-0 items-center gap-2 lg:hidden">
                <span className="shrink-0 font-mono text-xs sm:text-sm font-bold tabular-nums text-white">
                  {hasMultipleAlbumPhotos ? (
                    <>
                      {String(safePhotoIdx + 1).padStart(2, "0")}
                      <span className="text-slate-400">
                        {" "}
                        / {String(albumCount).padStart(2, "0")}
                      </span>
                    </>
                  ) : (
                    <>
                      {String(safeIndex + 1).padStart(2, "0")}
                      <span className="text-slate-400">
                        {" "}
                        / {String(totalEntries).padStart(2, "0")}
                      </span>
                    </>
                  )}
                </span>
                <span className="truncate rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300">
                  {activeEntry.category}
                </span>
                {activeEntry.isFeatured && (
                  <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-amber-500/90 px-2.5 py-0.5 text-[11px] font-bold text-white">
                    <Star className="size-3 fill-current" />
                    Unggulan
                  </span>
                )}
              </div>

              {/* Desktop right-pane photo counter / zoom hint */}
              <div className="hidden lg:flex items-center gap-2.5 text-xs text-slate-300">
                {hasMultipleAlbumPhotos ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 font-semibold text-white tabular-nums">
                    <Images className="size-3.5 text-sky-400" />
                    Foto {safePhotoIdx + 1} dari {albumCount}
                  </span>
                ) : (
                  <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-medium text-slate-300">
                    Klik 2x pada foto untuk memperbesar
                  </span>
                )}
              </div>

              {/* Toolbar Actions (Always Top-Right) */}
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setZoom((z) => (z === 1 ? 2 : 1))}
                  aria-label={zoom === 1 ? "Perbesar foto 2x" : "Kembalikan ukuran foto"}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-white/10 px-3.5 hover:bg-white/20 text-xs font-semibold text-white transition cursor-pointer"
                >
                  {zoom === 1 ? <ZoomIn className="size-4" /> : <ZoomOut className="size-4" />}
                  <span className="hidden sm:inline">{zoom === 1 ? "Perbesar" : "1x"}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup galeri"
                  className="grid size-10 place-items-center rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                >
                  <X className="size-5" />
                </button>
              </div>
            </div>

            {/* Interactive Zoomable / Swipeable Stage */}
            <div className="relative flex min-h-0 flex-1 flex-col">
              {canStageNavigate && (
                <>
                  <button
                    type="button"
                    onClick={goStagePrev}
                    aria-label={hasMultipleAlbumPhotos ? "Foto album sebelumnya" : "Kegiatan sebelumnya"}
                    className="hidden sm:grid absolute left-4 top-1/2 -translate-y-1/2 z-20 size-11 place-items-center rounded-full border border-white/20 bg-slate-900/75 text-white hover:bg-white/20 backdrop-blur-md transition cursor-pointer"
                  >
                    <ChevronLeft className="size-6" />
                  </button>
                  <button
                    type="button"
                    onClick={goStageNext}
                    aria-label={hasMultipleAlbumPhotos ? "Foto album berikutnya" : "Kegiatan berikutnya"}
                    className="hidden sm:grid absolute right-4 top-1/2 -translate-y-1/2 z-20 size-11 place-items-center rounded-full border border-white/20 bg-slate-900/75 text-white hover:bg-white/20 backdrop-blur-md transition cursor-pointer"
                  >
                    <ChevronRight className="size-6" />
                  </button>
                </>
              )}

              <GalleryLightboxStage
                key={`${activeEntry.id}-${safePhotoIdx}`}
                imageUrl={activePhoto.url}
                alt={`${activeEntry.title} (${safePhotoIdx + 1}/${albumCount})`}
                canSwipeNextPrev={canStageNavigate}
                failed={Boolean(failedUrls[activePhoto.url])}
                onImageError={onImageError}
                onPrev={goStagePrev}
                onNext={goStageNext}
                onClose={onClose}
                zoom={zoom}
                onToggleZoom={() => setZoom((z) => (z === 1 ? 2 : 1))}
                onResetZoom={() => setZoom(1)}
              />
            </div>

            {/* Desktop subtle photo dots footer when album has multiple photos */}
            {hasMultipleAlbumPhotos && (
              <div className="hidden lg:flex shrink-0 items-center justify-center gap-1.5 border-t border-white/5 px-4 py-3">
                {entryImages.map((img, idx) => {
                  const active = idx === safePhotoIdx;
                  return (
                    <button
                      key={`${img.url}-${idx}`}
                      type="button"
                      onClick={() => selectAlbumPhoto(idx)}
                      aria-label={`Tampilkan foto ke-${idx + 1}`}
                      aria-current={active ? "true" : undefined}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        active ? "w-6 bg-sky-400" : "w-2 bg-white/30 hover:bg-white/55"
                      }`}
                    />
                  );
                })}
              </div>
            )}
          </div>

          {/* LEFT PANEL ON DESKTOP (Title, Full Explanation, Album Thumbnails) / BOTTOM ON MOBILE */}
          <aside className="flex shrink-0 flex-col border-t border-white/10 bg-slate-950/95 lg:order-1 lg:col-span-5 xl:col-span-4 lg:min-h-0 lg:border-t-0 lg:border-r lg:border-white/10 lg:bg-slate-900/55">
            {/* Desktop Meta Header */}
            <div className="hidden lg:flex shrink-0 flex-wrap items-center gap-2 border-b border-white/10 px-6 py-4">
              <span className="font-mono text-xs font-bold tabular-nums text-white">
                {String(safeIndex + 1).padStart(2, "0")}
                <span className="text-slate-400"> / {String(totalEntries).padStart(2, "0")}</span>
              </span>
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-0.5 text-[11px] font-semibold text-sky-300">
                {activeEntry.category}
              </span>
              {activeEntry.isFeatured && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/90 px-2.5 py-0.5 text-[11px] font-bold text-white">
                  <Star className="size-3 fill-current" />
                  Unggulan
                </span>
              )}
            </div>

            {/* Scrollable Detail Text (+ Desktop Thumbnail Grid) */}
            <div className="max-h-[42dvh] overflow-y-auto px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] space-y-3 lg:max-h-none lg:flex-1 lg:px-6 lg:py-6 lg:space-y-5">
              <div>
                <h3 className="text-sm sm:text-base lg:text-xl xl:text-2xl font-extrabold leading-snug text-white">
                  {activeEntry.title}
                </h3>

                {(activeEntry.location || activeEntry.takenAt) && (
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-[13px] text-slate-300">
                    {activeEntry.location && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="size-3.5 shrink-0 text-sky-400" />
                        {activeEntry.location}
                      </span>
                    )}
                    {activeEntry.takenAt && (
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="size-3.5 shrink-0 text-sky-400" />
                        {activeEntry.takenAt}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {activeEntry.caption && (
                <div>
                  {/* Mobile collapsible caption */}
                  <div className="lg:hidden">
                    <p
                      className={`text-xs sm:text-sm leading-relaxed text-slate-300 whitespace-pre-line ${
                        mobileCaptionExpanded ? "" : "line-clamp-2"
                      }`}
                    >
                      {activeEntry.caption}
                    </p>
                    {hasLongMobileCaption && (
                      <button
                        type="button"
                        onClick={() => setMobileCaptionExpanded((prev) => !prev)}
                        className="mt-1 text-xs font-semibold text-sky-400 hover:text-sky-300 cursor-pointer"
                      >
                        {mobileCaptionExpanded ? "Sembunyikan" : "Selengkapnya"}
                      </button>
                    )}
                  </div>

                  {/* Desktop full explanation text */}
                  <p className="hidden lg:block text-sm leading-relaxed text-slate-300 whitespace-pre-line">
                    {activeEntry.caption}
                  </p>
                </div>
              )}

              {/* Album Thumbnails inside current activity (when > 1 photo) */}
              {hasMultipleAlbumPhotos && (
                <div className="space-y-2 border-t border-white/10 pt-3 lg:pt-4">
                  <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <span>Foto Kegiatan Ini</span>
                    <span className="tabular-nums text-sky-300">
                      {safePhotoIdx + 1} / {albumCount}
                    </span>
                  </div>

                  {/* Mobile horizontal strip + Desktop thumbnail grid */}
                  <div className="flex items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:grid-cols-4 lg:gap-2.5 lg:overflow-visible">
                    {entryImages.map((img, idx) => {
                      const isActive = idx === safePhotoIdx;
                      return (
                        <button
                          key={`${activeEntry.id}-thumb-${idx}`}
                          ref={(el) => {
                            mobileThumbRefs.current[`${activeEntry.id}-${idx}`] = el;
                          }}
                          type="button"
                          onClick={() => selectAlbumPhoto(idx)}
                          aria-label={`Lihat foto ke-${idx + 1} dari ${activeEntry.title}`}
                          aria-current={isActive ? "true" : undefined}
                          className={`relative size-12 sm:size-14 lg:size-auto lg:aspect-square shrink-0 overflow-hidden rounded-xl border-2 transition cursor-pointer ${
                            isActive
                              ? "border-sky-400 opacity-100 ring-2 ring-sky-400/30"
                              : "border-white/10 opacity-55 hover:opacity-90"
                          }`}
                        >
                          {failedUrls[img.url] ? (
                            <div className="grid h-full w-full place-items-center bg-slate-800 text-slate-400">
                              <ImageIcon className="size-4" />
                            </div>
                          ) : (
                            <Image
                              src={img.url}
                              alt=""
                              fill
                              unoptimized
                              sizes="96px"
                              onError={() => onImageError(img.url)}
                              className="object-cover"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Mobile Navigation Buttons (< sm) */}
              {canStageNavigate && (
                <div className="flex items-center justify-between gap-2 pt-1 sm:hidden">
                  <button
                    type="button"
                    onClick={goStagePrev}
                    className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 text-xs font-semibold text-white active:bg-white/20 cursor-pointer"
                  >
                    <ChevronLeft className="size-4" />
                    <span>Sebelumnya</span>
                  </button>
                  <button
                    type="button"
                    onClick={goStageNext}
                    className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 text-xs font-semibold text-white active:bg-white/20 cursor-pointer"
                  >
                    <span>Berikutnya</span>
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Entry-to-Entry Footer when multiple gallery entries exist */}
            {totalEntries > 1 && (
              <div className="flex shrink-0 items-center justify-between gap-2 border-t border-white/10 bg-slate-950/60 px-4 py-2.5 lg:px-6 lg:py-3.5">
                <button
                  type="button"
                  onClick={() => selectEntry((safeIndex - 1 + totalEntries) % totalEntries)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-white/12 bg-white/5 px-3 text-xs font-semibold text-slate-200 hover:bg-white/15 transition cursor-pointer"
                >
                  <ChevronLeft className="size-3.5" />
                  <span>Kegiatan Sebelumnya</span>
                </button>
                <span className="hidden sm:inline font-mono text-[11px] text-slate-400 tabular-nums">
                  {safeIndex + 1} / {totalEntries}
                </span>
                <button
                  type="button"
                  onClick={() => selectEntry((safeIndex + 1) % totalEntries)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-white/12 bg-white/5 px-3 text-xs font-semibold text-slate-200 hover:bg-white/15 transition cursor-pointer"
                >
                  <span>Kegiatan Berikutnya</span>
                  <ChevronRight className="size-3.5" />
                </button>
              </div>
            )}
          </aside>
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
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const categories = ["ALL", ...Array.from(new Set(items.map((photo) => photo.category)))];
  const filtered =
    selectedCategory === "ALL"
      ? items
      : items.filter((photo) => photo.category === selectedCategory);

  const visiblePhotos = filtered.slice(0, visibleCount);
  const remainingCount = Math.max(0, filtered.length - visiblePhotos.length);

  const markImageFailed = (url: string) => {
    setFailedUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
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
          {/* Category Filter Chips */}
          {categories.length > 2 && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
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
                    className={`px-3 py-1.5 sm:px-4 sm:py-2 rounded-full text-[11px] sm:text-sm font-semibold transition-all cursor-pointer ${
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
              {filtered.length} dokumentasi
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
                const entryImages = resolveGalleryImages(photo);
                const cover = entryImages[0];
                const coverUrl = cover?.url ?? photo.imageUrl;
                const ratio = cover?.aspectRatio ?? "4:3";
                const isFailed = Boolean(failedUrls[coverUrl]);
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
                          src={coverUrl}
                          alt={photo.title}
                          fill
                          unoptimized
                          sizes="100vw"
                          onError={() => markImageFailed(coverUrl)}
                          className="object-cover"
                        />
                      )}
                      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                        {photo.isFeatured && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/95 px-2.5 py-0.5 text-[10px] font-bold text-white shadow">
                            <Star className="size-3 fill-current" />
                            Unggulan
                          </span>
                        )}
                        {entryImages.length > 1 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/75 border border-white/20 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                            <Images className="size-3 text-sky-300" />
                            {entryImages.length} Foto
                          </span>
                        )}
                      </div>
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
              const entryImages = resolveGalleryImages(photo);
              const coverUrl = entryImages[0]?.url ?? photo.imageUrl;
              const isFailed = Boolean(failedUrls[coverUrl]);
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
                      src={coverUrl}
                      alt={photo.title}
                      fill
                      unoptimized
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                      onError={() => markImageFailed(coverUrl)}
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  )}

                  {/* Always-legible gradient overlay */}
                  <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-slate-950/90 via-slate-950/25 to-slate-950/10" />

                  {/* Top Badges */}
                  <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1.5">
                    {photo.isFeatured && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/95 px-2 py-0.5 text-[10px] font-bold text-white shadow">
                        <Star className="size-2.5 fill-current" />
                        <span>Unggulan</span>
                      </span>
                    )}
                    {entryImages.length > 1 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/75 border border-white/20 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                        <Images className="size-2.5 text-sky-300" />
                        <span>{entryImages.length} Foto</span>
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
          failedUrls={failedUrls}
          onImageError={markImageFailed}
          onSelectIndex={setActiveIndex}
          onClose={() => setActiveIndex(null)}
        />
      )}
    </section>
  );
}
