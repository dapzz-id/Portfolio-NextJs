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

export const GALLERY_CATEGORY_SUGGESTIONS = [
  "Kegiatan",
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
