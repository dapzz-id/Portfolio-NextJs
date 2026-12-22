"use client";

import { useEffect, useId, useRef, useState, useCallback } from "react";
import { X, ZoomIn, ZoomOut, RotateCcw, Crop, Move, Loader2 } from "lucide-react";
import ModalPortal from "./ModalPortal";

export interface CropPreset {
  title: string;
  subtitle: string;
  aspectRatio: number; // width / height
  outputWidth: number;
  outputHeight: number;
}

export const CROP_PRESETS = {
  profileLanyard: {
    title: "Potong Foto Profil (Kartu Lanyard)",
    subtitle: "Geser dan perbesar agar posisi wajah pas di tengah bingkai 1:1.",
    aspectRatio: 1,
    outputWidth: 1000,
    outputHeight: 1000,
  },
  certification: {
    title: "Potong Gambar Sertifikat",
    subtitle: "Sesuaikan dokumen sertifikat ke bingkai lanskap 16:10.",
    aspectRatio: 16 / 10,
    outputWidth: 2000,
    outputHeight: 1250,
  },
  projectThumbnail: {
    title: "Potong Gambar Proyek",
    subtitle: "Sesuaikan tampilan proyek ke bingkai layar lebar 16:9.",
    aspectRatio: 16 / 9,
    outputWidth: 1920,
    outputHeight: 1080,
  },
  socialShare: {
    title: "Potong Gambar untuk Dibagikan",
    subtitle: "Atur posisi gambar untuk pratinjau tautan.",
    aspectRatio: 1200 / 630,
    outputWidth: 1200,
    outputHeight: 630,
  },
  entityLogo: {
    title: "Potong Ikon / Logo (1:1)",
    subtitle: "Gunakan rasio persegi 1:1 agar logo sekolah atau perusahaan tampil rapi.",
    aspectRatio: 1,
    outputWidth: 512,
    outputHeight: 512,
  },
  galleryLandscape: {
    title: "Potong Foto Galeri (4:3)",
    subtitle: "Bingkai lanskap standar 4:3 untuk foto kegiatan & dokumentasi.",
    aspectRatio: 4 / 3,
    outputWidth: 2000,
    outputHeight: 1500,
  },
  galleryPortrait: {
    title: "Potong Foto Galeri (3:4)",
    subtitle: "Bingkai potret vertikal 3:4 ramah tampilan layar HP.",
    aspectRatio: 3 / 4,
    outputWidth: 1500,
    outputHeight: 2000,
  },
  gallerySquare: {
    title: "Potong Foto Galeri (1:1)",
    subtitle: "Bingkai persegi 1:1 rapi dan seimbang di semua layar.",
    aspectRatio: 1,
    outputWidth: 1600,
    outputHeight: 1600,
  },
  galleryWide: {
    title: "Potong Foto Galeri (16:9)",
    subtitle: "Bingkai layar lebar sinematik 16:9.",
    aspectRatio: 16 / 9,
    outputWidth: 2048,
    outputHeight: 1152,
  },
} satisfies Record<string, CropPreset>;

interface ImageCropperModalProps {
  file: File;
  preset: CropPreset;
  onCancel: () => void;
  onConfirm: (croppedFile: File) => void;
}

export default function ImageCropperModal({
  file,
  preset,
  onCancel,
  onConfirm,
}: ImageCropperModalProps) {
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const titleId = useId();

  const imgRef = useRef<HTMLImageElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null);

  // Frame size in CSS pixels matching target aspect ratio
  const maxFrameWidth = preset.aspectRatio < 1 ? 256 : preset.aspectRatio === 1 ? 300 : 384;
  const [frameWidth, setFrameWidth] = useState(maxFrameWidth);
  const frameHeight = frameWidth / preset.aspectRatio;

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    let lastWidth = maxFrameWidth;
    const observer = new ResizeObserver(([entry]) => {
      const width = Math.min(maxFrameWidth, entry.contentRect.width);
      if (width <= 0 || width === lastWidth) return;
      const ratio = width / lastWidth;
      lastWidth = width;
      setFrameWidth(width);
      setOffset((position) => ({ x: position.x * ratio, y: position.y * ratio }));
    });
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [maxFrameWidth]);

  useEffect(() => {
    const img = imgRef.current;
    if (!img) return;

    const imageUrl = URL.createObjectURL(file);
    img.src = imageUrl;
    return () => {
      img.removeAttribute("src");
      URL.revokeObjectURL(imageUrl);
    };
  }, [file]);

  const baseScale = naturalSize
    ? Math.max(frameWidth / naturalSize.w, frameHeight / naturalSize.h)
    : 1;

  const dispW = naturalSize ? naturalSize.w * baseScale * zoom : frameWidth;
  const dispH = naturalSize ? naturalSize.h * baseScale * zoom : frameHeight;

  const clampOffset = useCallback(
    (nextX: number, nextY: number, currentZoom: number) => {
      if (!naturalSize) return { x: 0, y: 0 };
      const curW = naturalSize.w * baseScale * currentZoom;
      const curH = naturalSize.h * baseScale * currentZoom;
      const maxX = Math.max(0, (curW - frameWidth) / 2);
      const maxY = Math.max(0, (curH - frameHeight) / 2);
      return {
        x: Math.min(maxX, Math.max(-maxX, nextX)),
        y: Math.min(maxY, Math.max(-maxY, nextY)),
      };
    },
    [baseScale, frameHeight, frameWidth, naturalSize],
  );

  const handleZoomChange = (newZoom: number) => {
    const clampedZoom = Math.min(3, Math.max(1, Number(newZoom.toFixed(2))));
    setZoom(clampedZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, clampedZoom));
  };

  const handleReset = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setOffset(clampOffset(dragStartRef.current.origX + dx, dragStartRef.current.origY + dy, zoom));
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleApplyCrop = async () => {
    const img = imgRef.current;
    if (!img || !naturalSize) return;

    setProcessing(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = preset.outputWidth;
      canvas.height = preset.outputHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        onCancel();
        return;
      }

      const ratio = preset.outputWidth / frameWidth;
      const drawX = ((frameWidth - dispW) / 2 + offset.x) * ratio;
      const drawY = ((frameHeight - dispH) / 2 + offset.y) * ratio;
      const drawW = dispW * ratio;
      const drawH = dispH * ratio;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, drawX, drawY, drawW, drawH);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/webp", 0.98),
      );

      if (!blob) {
        onCancel();
        return;
      }

      const baseName = file.name.replace(/\.[^.]+$/, "") || "cropped-image";
      const croppedFile = new File([blob], `${baseName}.webp`, { type: "image/webp" });
      onConfirm(croppedFile);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md"
        onClick={onCancel}
      >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="max-h-full w-full max-w-lg overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 id={titleId} className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Crop className="w-5 h-5 text-blue-600" />
              {preset.title}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{preset.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Interactive Crop Viewport */}
        <div ref={viewportRef} className="flex min-w-0 flex-col items-center">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{
              width: frameWidth,
              height: frameHeight,
              maxWidth: "100%",
              touchAction: "none",
            }}
            className={`relative overflow-hidden rounded-2xl bg-slate-950 ring-2 ring-inset ring-blue-500 select-none ${
              isDragging ? "cursor-grabbing" : "cursor-grab"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              alt="Pratinjau potong gambar"
              draggable={false}
              onError={() => setLoadFailed(true)}
              onLoad={(e) => {
                const target = e.currentTarget;
                setNaturalSize({ w: target.naturalWidth, h: target.naturalHeight });
                setLoadFailed(false);
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
              style={{
                width: dispW,
                height: dispH,
                maxWidth: "none",
                position: "absolute",
                left: (frameWidth - dispW) / 2 + offset.x,
                top: (frameHeight - dispH) / 2 + offset.y,
              }}
              className="pointer-events-none select-none"
            />

            {/* Rule-of-thirds visual grid */}
            <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
              {Array.from({ length: 9 }).map((_, idx) => (
                <div key={idx} className="border border-white/20" />
              ))}
            </div>
          </div>

          {loadFailed && (
            <p role="alert" className="mt-2 text-sm text-rose-700 dark:text-rose-400">
              Gambar tidak bisa dibuka. Coba pilih file JPG, PNG, atau WebP lain.
            </p>
          )}

          <p className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <Move className="w-3.5 h-3.5" />
            <span>
              Geser gambar untuk mengatur posisi • Hasil akhir {preset.outputWidth} ×{" "}
              {preset.outputHeight} px
            </span>
          </p>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-3 px-2">
          <button
            type="button"
            onClick={() => handleZoomChange(zoom - 0.15)}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            aria-label="Perkecil"
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          <input
            type="range"
            aria-label="Perbesaran gambar"
            min={1}
            max={3}
            step={0.02}
            value={zoom}
            onChange={(e) => handleZoomChange(Number(e.target.value))}
            className="flex-1 accent-blue-600 cursor-pointer"
          />

          <button
            type="button"
            onClick={() => handleZoomChange(zoom + 0.15)}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            aria-label="Perbesar"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            aria-label="Reset posisi"
            title="Reset posisi"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onCancel}
            disabled={processing}
            className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleApplyCrop}
            disabled={processing || !naturalSize}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold shadow-lg shadow-blue-600/20 flex items-center gap-2 cursor-pointer"
          >
            {processing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Memotong...
              </>
            ) : (
              <>
                <Crop className="w-4 h-4" />
                Potong &amp; Unggah
              </>
            )}
          </button>
        </div>
      </div>
    </div>
    </ModalPortal>
  );
}
