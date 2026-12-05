import "server-only";
import crypto from "node:crypto";
import sharp from "sharp";
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_DOCUMENT_BYTES = 8 * 1024 * 1024; // 8 MB (e.g. CV PDF)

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

function hasImageMagicBytes(buf: Buffer): boolean {
  if (buf.length < 12) return false;
  // JPEG FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
  // PNG 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return true;
  }
  // WEBP RIFF....WEBP
  if (
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  ) {
    return true;
  }
  return false;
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
    if (params.buffer.byteLength > MAX_IMAGE_BYTES) {
      throw new Error("Ukuran gambar melebihi batas maksimal 5 MB.");
    }
    if (!hasImageMagicBytes(params.buffer)) {
      throw new Error("Format file gambar tidak valid (hanya JPEG, PNG, atau WebP asli).");
    }

    // Compress & strip EXIF metadata to WebP for lean bandwidth & privacy
    finalBuffer = await sharp(params.buffer, { limitInputPixels: 40_000_000 })
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();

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
