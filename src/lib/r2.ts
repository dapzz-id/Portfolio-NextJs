import "server-only";
import crypto from "node:crypto";
import sharp, { type Metadata } from "sharp";
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { inspectImagePayload, isWebpMagicBytes } from "./image-security";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB (safely below Nginx 10m limit)
const MAX_DOCUMENT_BYTES = 8 * 1024 * 1024; // 8 MB (e.g. CV PDF)

export class AssetSecurityError extends Error {
  readonly reasonCode: string;

  constructor(message: string, reasonCode: string) {
    super(message);
    this.name = "AssetSecurityError";
    this.reasonCode = reasonCode;
  }
}

function getR2Client(): { client: S3Client; bucket: string } {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET_NAME?.trim();

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error("Konfigurasi Cloudflare R2 belum lengkap di environment server.");
  }

  const client = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });

  return { client, bucket };
}

function hasPdfMagicBytes(buf: Buffer): boolean {
  return (
    buf.length >= 5 &&
    buf[0] === 0x25 && // %
    buf[1] === 0x50 && // P
    buf[2] === 0x44 && // D
    buf[3] === 0x46 && // F
    buf[4] === 0x2d // -
  );
}

export async function uploadOptimizedAssetToR2(params: {
  buffer: Buffer;
  originalName: string;
  declaredMime: string;
  folder: "images" | "documents";
  isPrivate: boolean;
}): Promise<{
  objectKey: string;
  mimeType: string;
  sizeBytes: number;
  publicUrl: string | null;
}> {
  const { client, bucket } = getR2Client();
  const datePrefix = new Date().toISOString().slice(0, 10).replace(/-/g, "/");
  const randomId = crypto.randomUUID();

  let finalBuffer: Buffer;
  let finalMime: string;
  let extension: string;

  if (params.folder === "images") {
    const inspection = inspectImagePayload({
      bytes: params.buffer,
      fileName: params.originalName,
      declaredMime: params.declaredMime,
      maxBytes: MAX_IMAGE_BYTES,
    });
    if (!inspection.ok) {
      throw new AssetSecurityError(inspection.error, inspection.reasonCode);
    }

    let meta: Metadata;
    try {
      meta = await sharp(params.buffer, {
        failOn: "warning",
        limitInputPixels: 40_000_000,
        limitInputChannels: 4,
        unlimited: false,
        sequentialRead: true,
      }).metadata();
    } catch {
      throw new AssetSecurityError(
        "Keamanan: Struktur piksel gambar rusak atau palsu (bukan foto valid).",
        "CORRUPT_OR_FAKE_IMAGE_PIXELS",
      );
    }

    if (
      (meta.format !== "jpeg" && meta.format !== "png" && meta.format !== "webp") ||
      meta.format !== inspection.detectedFormat
    ) {
      throw new AssetSecurityError(
        "Keamanan: Format piksel gambar tidak cocok dengan header file.",
        "FORMAT_MISMATCH",
      );
    }

    const width = meta.width ?? 0;
    const height = meta.height ?? 0;
    if (
      width < 16 ||
      width > 12_000 ||
      height < 16 ||
      height > 12_000 ||
      width * height > 40_000_000
    ) {
      throw new AssetSecurityError(
        "Keamanan: Dimensi gambar di luar batas aman (16–12000 px, maksimal 40 MP).",
        "INVALID_DIMENSIONS",
      );
    }

    if ((meta.pages ?? 1) !== 1) {
      throw new AssetSecurityError(
        "Keamanan: Gambar animasi atau multi-halaman tidak diizinkan.",
        "ANIMATED_OR_MULTIPAGE_REJECTED",
      );
    }

    // Re-encode strictly from raw decoded pixels to visually lossless WebP (EXIF/XMP/GPS/comments stripped)
    try {
      finalBuffer = await sharp(params.buffer, {
        failOn: "warning",
        limitInputPixels: 40_000_000,
        limitInputChannels: 4,
        unlimited: false,
      })
        .rotate()
        .resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
        .webp({
          quality: 92,
          alphaQuality: 95,
          smartSubsample: true,
          preset: "photo",
          effort: 6,
        })
        .toBuffer();
    } catch {
      throw new AssetSecurityError(
        "Keamanan: Gagal mendekode piksel gambar. File kemungkinan rusak atau bukan foto asli.",
        "PIXEL_DECODE_FAILED",
      );
    }

    if (!isWebpMagicBytes(finalBuffer)) {
      throw new AssetSecurityError(
        "Gagal memverifikasi hasil konversi foto ke format .webp.",
        "WEBP_OUTPUT_INVALID",
      );
    }

    finalMime = "image/webp";
    extension = "webp";
  } else {
    if (params.buffer.byteLength > MAX_DOCUMENT_BYTES) {
      throw new Error("Ukuran dokumen melebihi batas maksimal 8 MB.");
    }
    if (params.declaredMime !== "application/pdf" || !hasPdfMagicBytes(params.buffer)) {
      throw new Error("Hanya dokumen PDF valid yang diizinkan.");
    }
    finalBuffer = params.buffer;
    finalMime = "application/pdf";
    extension = "pdf";
  }

  const visibilitySegment = params.isPrivate ? "private" : "public";
  const objectKey = `${visibilitySegment}/${params.folder}/${datePrefix}/${randomId}.${extension}`;

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: objectKey,
      Body: finalBuffer,
      ContentType: finalMime,
      ContentDisposition: "inline",
      CacheControl: params.isPrivate
        ? "private, no-store"
        : "public, max-age=31536000, immutable",
    }),
  );

  const publicHost = process.env.R2_PUBLIC_HOSTNAME?.trim();
  const publicUrl =
    !params.isPrivate && publicHost ? `https://${publicHost}/${objectKey}` : null;

  return {
    objectKey,
    mimeType: finalMime,
    sizeBytes: finalBuffer.byteLength,
    publicUrl,
  };
}

export async function createPrivateAssetPresignedUrl(
  objectKey: string,
  expiresInSeconds = 300,
): Promise<string> {
  const { client, bucket } = getR2Client();
  const boundedExpiry = Math.min(Math.max(60, expiresInSeconds), 900);
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: objectKey,
  });
  return getSignedUrl(client, command, { expiresIn: boundedExpiry });
}

export async function deleteAssetFromR2(objectKey: string): Promise<void> {
  const { client, bucket } = getR2Client();
  await client.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: objectKey,
    }),
  );
}
