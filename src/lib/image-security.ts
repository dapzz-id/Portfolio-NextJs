export const ALLOWED_IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp"] as const;
export const ALLOWED_IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp"] as const;

export const BLOCKED_DANGEROUS_EXTENSIONS = new Set([
  "xml",
  "svg",
  "svgz",
  "xhtml",
  "html",
  "htm",
  "shtml",
  "py",
  "pyw",
  "pyc",
  "pyo",
  "php",
  "php3",
  "php4",
  "php5",
  "php7",
  "php8",
  "phtml",
  "phar",
  "js",
  "mjs",
  "cjs",
  "jsx",
  "ts",
  "tsx",
  "sh",
  "bash",
  "zsh",
  "fish",
  "ksh",
  "pl",
  "pm",
  "rb",
  "lua",
  "ps1",
  "psm1",
  "bat",
  "cmd",
  "vbs",
  "vbe",
  "wsf",
  "exe",
  "dll",
  "so",
  "dylib",
  "bin",
  "elf",
  "msi",
  "apk",
  "jar",
  "war",
  "class",
  "wasm",
  "sql",
  "htaccess",
  "env",
  "asp",
  "aspx",
  "jsp",
  "cgi",
]);

export type DetectedRasterFormat = "jpeg" | "png" | "webp";

export type ImageSecurityReasonCode =
  | "EMPTY_OR_TOO_SMALL"
  | "FILE_TOO_LARGE"
  | "INVALID_FILENAME"
  | "SUSPICIOUS_EXTENSION"
  | "INVALID_MIME_TYPE"
  | "DISGUISED_XML_OR_SVG"
  | "DISGUISED_HTML_OR_SCRIPT"
  | "DISGUISED_CODE_SCRIPT"
  | "DISGUISED_BINARY_OR_ARCHIVE"
  | "INVALID_MAGIC_BYTES"
  | "MALFORMED_IMAGE_HEADER"
  | "POLYGLOT_SCRIPT_DETECTED";

export type ImageInspectionResult =
  | { ok: true; detectedFormat: DetectedRasterFormat }
  | { ok: false; reasonCode: ImageSecurityReasonCode; error: string };

const XML_OR_SVG_PREFIXES = [
  "<?xml",
  "<svg",
  "<!entity",
  "<!doctype svg",
  "<xml",
  "<rss",
  "<feed",
];

const HTML_OR_SCRIPT_PREFIXES = [
  "<!doctype html",
  "<html",
  "<head",
  "<body",
  "<script",
  "<iframe",
  "javascript:",
];

const CODE_SCRIPT_PREFIXES = [
  "#!",
  "<?php",
  "<?=",
  "import ",
  "from ",
  "def ",
  "eval(",
  "exec(",
  "__import__",
  "os.system",
  "subprocess.",
  "function ",
  "const ",
  "let ",
  "var ",
  "package ",
];

const POLYGLOT_MARKERS = [
  "<?php",
  "<script",
  "<svg",
  "<!entity",
  "<!doctype html",
  "#!/usr/bin/",
  "#!/bin/",
  "__import__(",
  "os.system(",
  "subprocess.popen",
  "eval(base64_decode",
];

const SCAN_WINDOW_BYTES = 64 * 1024;

function decodeLatin1Slice(bytes: Uint8Array, start: number, end: number): string {
  const safeStart = Math.max(0, start);
  const safeEnd = Math.min(bytes.byteLength, end);
  let out = "";
  const chunkSize = 8192;
  for (let i = safeStart; i < safeEnd; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, safeEnd));
    out += String.fromCharCode(...slice);
  }
  return out;
}

function readUint32BE(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]) >>>
    0
  );
}

function readUint32LE(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset] |
      (bytes[offset + 1] << 8) |
      (bytes[offset + 2] << 16) |
      (bytes[offset + 3] << 24)) >>>
    0
  );
}

function containsJpegEoi(bytes: Uint8Array): boolean {
  for (let i = bytes.byteLength - 2; i >= 2; i--) {
    if (bytes[i] === 0xff && bytes[i + 1] === 0xd9) {
      return true;
    }
  }
  return false;
}

function isAllowedExtension(ext: string): boolean {
  return (ALLOWED_IMAGE_EXTENSIONS as readonly string[]).includes(ext);
}

function isAllowedMime(mime: string): boolean {
  return (ALLOWED_IMAGE_MIMES as readonly string[]).includes(mime);
}

export function isWebpMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 12) return false;
  return (
    bytes[0] === 0x52 && // R
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x46 && // F
    bytes[8] === 0x57 && // W
    bytes[9] === 0x45 && // E
    bytes[10] === 0x42 && // B
    bytes[11] === 0x50 // P
  );
}

export function inspectImagePayload(params: {
  bytes: Uint8Array;
  fileName: string;
  declaredMime: string;
  maxBytes: number;
}): ImageInspectionResult {
  const { bytes, fileName, declaredMime, maxBytes } = params;

  // 1. Size & filename sanity
  if (bytes.byteLength < 32) {
    return {
      ok: false,
      reasonCode: "EMPTY_OR_TOO_SMALL",
      error: "File kosong atau terlalu kecil untuk menjadi foto yang valid.",
    };
  }

  if (bytes.byteLength > maxBytes) {
    const maxMb = Math.round((maxBytes / (1024 * 1024)) * 10) / 10;
    return {
      ok: false,
      reasonCode: "FILE_TOO_LARGE",
      error: `Ukuran foto melebihi batas maksimal ${maxMb} MB.`,
    };
  }

  const trimmedName = fileName.trim();
  if (!trimmedName || /[\x00-\x1f]/.test(trimmedName)) {
    return {
      ok: false,
      reasonCode: "INVALID_FILENAME",
      error: "Keamanan: Nama file tidak valid atau mengandung karakter kontrol berbahaya.",
    };
  }

  // 2. Extension & double-extension inspection
  const baseName = trimmedName.split(/[\\/]/).pop() ?? trimmedName;
  const parts = baseName.toLowerCase().split(".");
  if (parts.length >= 2) {
    for (const seg of parts.slice(1)) {
      if (BLOCKED_DANGEROUS_EXTENSIONS.has(seg)) {
        return {
          ok: false,
          reasonCode: "SUSPICIOUS_EXTENSION",
          error:
            "Keamanan: Nama file mengandung ekstensi script/dokumen berbahaya yang tidak diizinkan.",
        };
      }
    }

    const finalExt = parts[parts.length - 1];
    if (!isAllowedExtension(finalExt)) {
      return {
        ok: false,
        reasonCode: "SUSPICIOUS_EXTENSION",
        error: "Hanya file foto berekstensi .jpg, .jpeg, .png, atau .webp yang diizinkan.",
      };
    }
  } else {
    return {
      ok: false,
      reasonCode: "SUSPICIOUS_EXTENSION",
      error: "Hanya file foto berekstensi .jpg, .jpeg, .png, atau .webp yang diizinkan.",
    };
  }

  // 3. Declared MIME check
  const normalizedMime = declaredMime.trim().toLowerCase();
  if (normalizedMime && !isAllowedMime(normalizedMime)) {
    return {
      ok: false,
      reasonCode: "INVALID_MIME_TYPE",
      error:
        "Keamanan: Tipe MIME file tidak diizinkan. Hanya JPEG, PNG, dan WebP asli yang diterima.",
    };
  }

  // 4. Leading-bytes masquerade detection (before magic byte fallback)
  const rawHead = decodeLatin1Slice(bytes, 0, Math.min(512, bytes.byteLength));
  const cleanedHead = rawHead.replace(/^\xef\xbb\xbf/, "").trimStart().toLowerCase();

  if (XML_OR_SVG_PREFIXES.some((prefix) => cleanedHead.startsWith(prefix))) {
    return {
      ok: false,
      reasonCode: "DISGUISED_XML_OR_SVG",
      error:
        "Keamanan: File ditolak karena terdeteksi sebagai dokumen XML/SVG yang menyamar sebagai foto.",
    };
  }

  if (HTML_OR_SCRIPT_PREFIXES.some((prefix) => cleanedHead.startsWith(prefix))) {
    return {
      ok: false,
      reasonCode: "DISGUISED_HTML_OR_SCRIPT",
      error:
        "Keamanan: File ditolak karena terdeteksi sebagai dokumen HTML/JavaScript yang menyamar sebagai foto.",
    };
  }

  if (CODE_SCRIPT_PREFIXES.some((prefix) => cleanedHead.startsWith(prefix))) {
    return {
      ok: false,
      reasonCode: "DISGUISED_CODE_SCRIPT",
      error:
        "Keamanan: File ditolak karena terdeteksi sebagai file script/program (Python/PHP/Shell/JS) yang menyamar sebagai foto.",
    };
  }

  const isMz = bytes[0] === 0x4d && bytes[1] === 0x5a;
  const isElf =
    bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46;
  const isZip =
    bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
  const isPdf =
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d;

  if (isMz || isElf || isZip || isPdf) {
    return {
      ok: false,
      reasonCode: "DISGUISED_BINARY_OR_ARCHIVE",
      error:
        "Keamanan: File ditolak karena terdeteksi sebagai program/arsip biner yang menyamar sebagai foto.",
    };
  }

  // 5. Strict raster container header validation
  let detectedFormat: DetectedRasterFormat | null = null;

  const isJpegMagic = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPngMagic =
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a;
  const isWebpMagic = isWebpMagicBytes(bytes);

  if (isJpegMagic) {
    const marker = bytes[3];
    if (marker < 0xc0 || marker > 0xfe || !containsJpegEoi(bytes)) {
      return {
        ok: false,
        reasonCode: "MALFORMED_IMAGE_HEADER",
        error: "Keamanan: Struktur header atau penutup file JPEG rusak/tidak valid.",
      };
    }
    detectedFormat = "jpeg";
  } else if (isPngMagic) {
    if (bytes.byteLength < 24) {
      return {
        ok: false,
        reasonCode: "MALFORMED_IMAGE_HEADER",
        error: "Keamanan: Struktur header PNG terlalu pendek atau rusak.",
      };
    }
    const ihdrTag = decodeLatin1Slice(bytes, 12, 16);
    const width = readUint32BE(bytes, 16);
    const height = readUint32BE(bytes, 20);
    if (ihdrTag !== "IHDR" || width < 16 || width > 12_000 || height < 16 || height > 12_000) {
      return {
        ok: false,
        reasonCode: "MALFORMED_IMAGE_HEADER",
        error: "Keamanan: Header dimensi IHDR PNG tidak valid atau mencurigakan.",
      };
    }
    detectedFormat = "png";
  } else if (isWebpMagic) {
    if (bytes.byteLength < 16) {
      return {
        ok: false,
        reasonCode: "MALFORMED_IMAGE_HEADER",
        error: "Keamanan: Struktur header WebP terlalu pendek atau rusak.",
      };
    }
    const chunkTag = decodeLatin1Slice(bytes, 12, 16);
    const riffSize = readUint32LE(bytes, 4);
    const expectedTotal = riffSize + 8;
    const validChunk = chunkTag === "VP8 " || chunkTag === "VP8L" || chunkTag === "VP8X";
    const validSize =
      expectedTotal <= bytes.byteLength + 2 && bytes.byteLength - expectedTotal <= 64;
    if (!validChunk || !validSize) {
      return {
        ok: false,
        reasonCode: "MALFORMED_IMAGE_HEADER",
        error:
          "Keamanan: Struktur kontainer WebP tidak valid atau mengandung data tambahan mencurigakan.",
      };
    }
    detectedFormat = "webp";
  } else {
    return {
      ok: false,
      reasonCode: "INVALID_MAGIC_BYTES",
      error:
        "Keamanan: Signature biner file tidak cocok dengan format foto asli (JPEG, PNG, atau WebP).",
    };
  }

  // 6. Embedded polyglot script scan (first 64 KB & last 64 KB)
  const headScan = decodeLatin1Slice(bytes, 0, Math.min(SCAN_WINDOW_BYTES, bytes.byteLength)).toLowerCase();
  const tailStart = Math.max(0, bytes.byteLength - SCAN_WINDOW_BYTES);
  const tailScan =
    tailStart > 0 ? decodeLatin1Slice(bytes, tailStart, bytes.byteLength).toLowerCase() : "";

  for (const marker of POLYGLOT_MARKERS) {
    if (headScan.includes(marker) || (tailScan && tailScan.includes(marker))) {
      return {
        ok: false,
        reasonCode: "POLYGLOT_SCRIPT_DETECTED",
        error:
          "Keamanan: Terdeteksi sisipan kode script/XML berbahaya (polyglot) di dalam file gambar.",
      };
    }
  }

  return { ok: true, detectedFormat };
}
