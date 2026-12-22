"use client";

import { inspectImagePayload, type DetectedRasterFormat } from "./image-security";

export const MAX_CLIENT_PICK_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

export type ClientImageValidationResult =
  | { ok: true; width: number; height: number; detectedFormat: DetectedRasterFormat }
  | { ok: false; error: string };

export async function validateBrowserImageFile(
  file: File,
): Promise<ClientImageValidationResult> {
  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch {
    return {
      ok: false,
      error: "Gagal membaca isi file gambar.",
    };
  }

  const inspection = inspectImagePayload({
    bytes,
    fileName: file.name,
    declaredMime: file.type,
    maxBytes: MAX_CLIENT_PICK_IMAGE_BYTES,
  });

  if (!inspection.ok) {
    return { ok: false, error: inspection.error };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const dimensions = await new Promise<{ width: number; height: number }>((resolve, reject) => {
      const img = new window.Image();
      img.onload = () => {
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      };
      img.onerror = () => reject(new Error("decode_failed"));
      img.src = objectUrl;
    });

    if (
      dimensions.width < 16 ||
      dimensions.width > 12_000 ||
      dimensions.height < 16 ||
      dimensions.height > 12_000
    ) {
      return {
        ok: false,
        error: "Dimensi gambar tidak valid (harus antara 16 × 16 px hingga 12000 × 12000 px).",
      };
    }

    return {
      ok: true,
      width: dimensions.width,
      height: dimensions.height,
      detectedFormat: inspection.detectedFormat,
    };
  } catch {
    return {
      ok: false,
      error: "Keamanan: File gagal didekode sebagai gambar piksel asli.",
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
