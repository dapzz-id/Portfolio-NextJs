export const galleryAspectRatios = ["4:3", "3:4", "1:1", "16:9"] as const;
export type GalleryAspectRatio = (typeof galleryAspectRatios)[number];

export const GALLERY_ASPECT_LABELS: Record<GalleryAspectRatio, string> = {
  "4:3": "4:3 Lanskap",
  "3:4": "3:4 Potret (HP)",
  "1:1": "1:1 Persegi",
  "16:9": "16:9 Layar Lebar",
};

export const GALLERY_ASPECT_CLASSES: Record<GalleryAspectRatio, string> = {
  "4:3": "aspect-[4/3]",
  "3:4": "aspect-[3/4]",
  "1:1": "aspect-square",
  "16:9": "aspect-video",
};

export const MAX_GALLERY_ALBUM_IMAGES = 12;

export interface GalleryImageItem {
  url: string;
  aspectRatio: GalleryAspectRatio;
}

export function isGalleryAspectRatio(value: string): value is GalleryAspectRatio {
  return (galleryAspectRatios as readonly string[]).includes(value);
}

export function resolveGalleryImages(item: {
  imageUrl: string;
  aspectRatio?: string | null;
  images?: readonly { url?: string | null; aspectRatio?: string | null }[] | null;
}): GalleryImageItem[] {
  const defaultRatio: GalleryAspectRatio =
    item.aspectRatio && isGalleryAspectRatio(item.aspectRatio) ? item.aspectRatio : "4:3";

  const list = Array.isArray(item.images) ? item.images : [];
  const normalized = list
    .filter((entry): entry is { url: string; aspectRatio?: string | null } =>
      Boolean(entry && typeof entry.url === "string" && entry.url.trim().length > 0),
    )
    .slice(0, MAX_GALLERY_ALBUM_IMAGES)
    .map((entry) => ({
      url: entry.url.trim(),
      aspectRatio:
        entry.aspectRatio && isGalleryAspectRatio(entry.aspectRatio)
          ? entry.aspectRatio
          : defaultRatio,
    }));

  if (normalized.length > 0) {
    return normalized;
  }

  return item.imageUrl.trim().length > 0
    ? [{ url: item.imageUrl.trim(), aspectRatio: defaultRatio }]
    : [];
}

export const GALLERY_CATEGORY_SUGGESTIONS = [
  "Kegiatan",
  "Organisasi",
  "Kompetisi",
  "Konferensi",
  "Tim & Kantor",
  "Proyek",
  "Momen",
] as const;

const ASPECT_RATIO_VALUES: { key: GalleryAspectRatio; value: number }[] = [
  { key: "4:3", value: 4 / 3 },
  { key: "3:4", value: 3 / 4 },
  { key: "1:1", value: 1 },
  { key: "16:9", value: 16 / 9 },
];

export function detectClosestGalleryAspectRatio(
  width: number,
  height: number,
): GalleryAspectRatio {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return "4:3";
  }

  const ratio = width / height;
  let closest: GalleryAspectRatio = "4:3";
  let smallestDiff = Number.POSITIVE_INFINITY;

  for (const candidate of ASPECT_RATIO_VALUES) {
    const diff = Math.abs(Math.log(ratio / candidate.value));
    if (diff < smallestDiff) {
      smallestDiff = diff;
      closest = candidate.key;
    }
  }

  return closest;
}
