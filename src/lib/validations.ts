import { z } from "zod";
import { employmentTypes } from "./experience-options";
import { galleryAspectRatios, MAX_GALLERY_ALBUM_IMAGES } from "./gallery-options";
import { stackBadgeTones, stackGradientOptions } from "./stack-options";

const safeUrlSchema = z
  .string()
  .trim()
  .max(512)
  .refine(
    (val) =>
      val === "" ||
      val.startsWith("/") ||
      val.startsWith("https://") ||
      val.startsWith("mailto:"),
    { message: "URL wajib menggunakan skema https://, mailto:, atau path relatif internal." },
  );

export function isStrictWebpAssetUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value) return false;

  if (value.startsWith("/") && !value.startsWith("//")) {
    const parsed = URL.parse(value, "https://internal.invalid");
    if (!parsed || parsed.origin !== "https://internal.invalid") return false;
    const lowerSearch = parsed.search.toLowerCase();
    if (/\.(xml|svg|html?|py|php|phtml|js|mjs|sh|exe)\b/.test(lowerSearch)) {
      return false;
    }
    return parsed.pathname.toLowerCase().endsWith(".webp");
  }

  if (value.startsWith("https://")) {
    try {
      const parsed = new URL(value);
      return (
        parsed.protocol === "https:" &&
        Boolean(parsed.hostname) &&
        !parsed.username &&
        !parsed.password &&
        parsed.pathname.toLowerCase().endsWith(".webp")
      );
    } catch {
      return false;
    }
  }

  return false;
}

export const adminLoginSchema = z
  .object({
    email: z.email("Format email tidak valid.").trim().toLowerCase().max(255),
    password: z.string().min(8, "Password minimal 8 karakter.").max(128),
    turnstileToken: z.string().trim().min(8, "Verifikasi keamanan Turnstile wajib diselesaikan.").max(2048),
  })
  .strict();

export const mfaVerifySchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(6, "Masukkan kode 6 digit TOTP atau Recovery Code.")
      .max(24)
      .regex(/^[A-Za-z0-9-]+$/, "Format kode tidak valid."),
    useRecoveryCode: z.boolean().default(false),
  })
  .strict();

export const mfaActivateSchema = z
  .object({
    code: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "Kode TOTP wajib 6 digit angka."),
  })
  .strict();

export const publicInquirySchema = z
  .object({
    senderName: z.string().trim().min(2, "Nama minimal 2 karakter.").max(120),
    senderEmail: z.email("Format email tidak valid.").trim().toLowerCase().max(255),
    companyOrOrg: z.string().trim().max(160).optional().default(""),
    inquiryType: z.enum(["HIRING_HR", "PROJECT_PACKAGE", "CONSULTATION"]),
    packageId: z.uuid().optional().nullable(),
    message: z.string().trim().min(10, "Pesan minimal 10 karakter.").max(2500),
    turnstileToken: z.string().trim().min(8, "Verifikasi Turnstile wajib diselesaikan.").max(2048),
  })
  .strict();

export const servicePackageInputSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .min(3)
      .max(120)
      .regex(/^[a-z0-9-]+$/, "Slug hanya boleh huruf kecil, angka, dan tanda hubung (-)."),
    name: z.string().trim().min(3).max(140),
    tagline: z.string().trim().min(5).max(220),
    category: z.string().trim().min(2).max(80),
    priceLabel: z.string().trim().min(2).max(100),
    estimatedDuration: z.string().trim().min(2).max(80),
    description: z.string().trim().min(10).max(2000),
    features: z
      .array(z.string().trim().min(2, "Setiap fitur minimal 2 karakter.").max(200, "Setiap fitur maksimal 200 karakter."))
      .min(1, "Minimal 1 fitur harus diisi.")
      .max(30, "Maksimal 30 fitur per paket."),
    techHighlights: z
      .array(z.string().trim().min(1, "Nama teknologi tidak boleh kosong.").max(60, "Nama teknologi maksimal 60 karakter."))
      .min(1, "Minimal 1 teknologi harus diisi.")
      .max(30, "Maksimal 30 teknologi per paket."),
    whatsappTemplate: z.string().trim().min(10).max(1000),
    badgeText: z.string().trim().max(60).optional().nullable(),
    isHighlighted: z.boolean().default(false),
    isPublished: z.boolean().default(true),
    sortOrder: z.number().int().min(0).max(9999).default(0),
  })
  .strict();

export const PROJECT_IMPACT_MAX_LENGTH = 160;

export const projectInputSchema = z
  .object({
    title: z.string().trim().min(3).max(160),
    category: z.string().trim().min(2).max(100),
    status: z.enum(["PRODUCTION", "IN_PROGRESS", "CASE_STUDY"]).default("PRODUCTION"),
    summary: z.string().trim().min(10).max(2500),
    impactMetric: z.string().trim().max(PROJECT_IMPACT_MAX_LENGTH).optional().nullable(),
    techStack: z
      .array(z.string().trim().min(1, "Nama teknologi tidak boleh kosong.").max(60, "Nama teknologi maksimal 60 karakter."))
      .min(1, "Minimal 1 teknologi harus diisi.")
      .max(30, "Maksimal 30 teknologi per proyek."),
    gradient: z.string().trim().min(3).max(100).default("from-blue-500 to-cyan-400"),
    thumbnailUrl: safeUrlSchema.optional().nullable(),
    githubUrl: safeUrlSchema.optional().nullable(),
    liveDemoUrl: safeUrlSchema.optional().nullable(),
    isFeatured: z.boolean().default(true),
    isPublished: z.boolean().default(true),
    sortOrder: z.number().int().min(0).max(9999).default(0),
  })
  .strict();

export const certificationInputSchema = z
  .object({
    title: z.string().trim().min(3).max(200),
    issuer: z.string().trim().min(2).max(140),
    issuedYear: z.string().trim().min(4).max(20),
    description: z.string().trim().min(10).max(1500),
    imageUrl: z
      .string()
      .trim()
      .min(2)
      .max(1024)
      .refine((v) => v.startsWith("/") || v.startsWith("https://"), {
        message: "URL sertifikat wajib https:// atau path internal.",
      }),
    credentialUrl: safeUrlSchema.optional().nullable(),
    accent: z
      .enum(["emerald", "blue", "teal", "orange", "indigo", "rose"])
      .default("blue"),
    sortOrder: z.number().int().min(0).max(9999).default(0),
  })
  .strict();

export const educationInputSchema = z
  .object({
    institution: z.string().trim().min(3).max(180),
    highlight: z.string().trim().min(3).max(160),
    period: z.string().trim().min(2).max(60),
    isCurrent: z.boolean().default(false),
    logoUrl: safeUrlSchema.optional().nullable(),
    description: z.string().trim().min(10).max(1500),
    sortOrder: z.number().int().min(0).max(9999).default(0),
  })
  .strict();

export const workExperienceInputSchema = z
  .object({
    roleTitle: z.string().trim().min(2, "Posisi minimal 2 karakter.").max(160, "Posisi maksimal 160 karakter."),
    companyName: z.string().trim().min(2, "Nama perusahaan minimal 2 karakter.").max(160, "Nama perusahaan maksimal 160 karakter."),
    employmentType: z.enum(employmentTypes),
    location: z.string().trim().min(2, "Lokasi minimal 2 karakter.").max(140, "Lokasi maksimal 140 karakter."),
    period: z.string().trim().min(2, "Periode minimal 2 karakter.").max(80, "Periode maksimal 80 karakter."),
    isCurrent: z.boolean().default(false),
    summary: z.string().trim().min(10, "Deskripsi peran minimal 10 karakter.").max(2000, "Deskripsi peran maksimal 2000 karakter."),
    highlights: z
      .array(z.string().trim().min(2, "Setiap poin minimal 2 karakter.").max(240, "Setiap poin maksimal 240 karakter."))
      .max(15, "Maksimal 15 poin pencapaian.")
      .default([]),
    techStack: z
      .array(z.string().trim().min(1, "Nama teknologi tidak boleh kosong.").max(60, "Nama teknologi maksimal 60 karakter."))
      .max(25, "Maksimal 25 teknologi.")
      .default([]),
    companyUrl: safeUrlSchema.optional().nullable(),
    logoUrl: safeUrlSchema.optional().nullable(),
    sortOrder: z.number().int().min(0).max(9999).default(0),
  })
  .strict();

export const techStackInputSchema = z
  .object({
    title: z.string().trim().min(2).max(120),
    description: z.string().trim().min(5).max(800),
    gradient: z.enum(stackGradientOptions.map((option) => option.value)).optional(),
    items: z
      .array(
        z
          .object({
            name: z.string().trim().min(1).max(60),
            tone: z.enum(stackBadgeTones),
          })
          .strict(),
      )
      .min(1)
      .max(20),
    sortOrder: z.number().int().min(0).max(9999).default(0),
  })
  .strict();

export const socialLinksInputSchema = z.array(
  z.object({
    platform: z.string().trim().min(1).max(40),
    label: z.string().trim().min(1).max(60),
    url: safeUrlSchema.refine((value) => {
      if (value.startsWith("mailto:")) {
        return z.email().safeParse(value.slice("mailto:".length).split("?")[0]).success;
      }
      if (value.startsWith("/")) {
        return !value.startsWith("//") &&
          URL.parse(value, "https://internal.invalid")?.origin === "https://internal.invalid";
      }
      try {
        const url = new URL(value);
        return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password;
      } catch {
        return false;
      }
    }, { message: "Masukkan URL HTTPS, alamat mailto: yang valid, atau path internal." }),
  }).strict(),
).max(12);

export const siteProfileUpdateSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120),
    headline: z.string().trim().min(5).max(180),
    subheadline: z.string().trim().min(5).max(280),
    bio: z.string().trim().min(20).max(3000),
    location: z.string().trim().min(2).max(120),
    availabilityText: z.string().trim().min(3).max(140),
    isAvailable: z.boolean(),
    yearsExperience: z.number().int().min(0).max(50),
    avatarUrl: safeUrlSchema,
    cvUrl: safeUrlSchema.optional().nullable(),
    whatsappNumber: z
      .string()
      .trim()
      .max(24)
      .regex(/^[0-9]*$/, "Nomor WhatsApp hanya boleh berisi angka kode negara (misal 62812...)."),
    whatsappGreeting: z.string().trim().min(5).max(280),
    emailPublic: z.email("Email publik tidak valid.").trim().max(255),
    socialLinks: socialLinksInputSchema.optional(),
    managedDomains: z
      .array(
        z
          .object({
            name: z.string().trim().min(2).max(120),
            url: z
              .string()
              .trim()
              .max(255)
              .refine((v) => v.startsWith("https://"), {
                message: "Domain wajib menggunakan https://",
              }),
          })
          .strict(),
      )
      .max(20)
      .optional(),
  })
  .strict();

export const uuidParamSchema = z.uuid("ID tidak valid.");

export const galleryImageItemSchema = z
  .object({
    url: z
      .string()
      .trim()
      .min(2, "Foto wajib diunggah.")
      .max(1024)
      .refine(isStrictWebpAssetUrl, {
        message: "Setiap foto galeri wajib berformat .webp hasil unggahan terverifikasi.",
      }),
    aspectRatio: z.enum(galleryAspectRatios).default("4:3"),
  })
  .strict();

export const galleryPhotoInputSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, "Judul foto minimal 2 karakter.")
      .max(160, "Judul foto maksimal 160 karakter."),
    category: z
      .string()
      .trim()
      .min(2, "Kategori minimal 2 karakter.")
      .max(80, "Kategori maksimal 80 karakter."),
    caption: z.string().trim().max(2500, "Caption maksimal 2500 karakter.").optional().nullable(),
    location: z.string().trim().max(140, "Lokasi maksimal 140 karakter.").optional().nullable(),
    takenAt: z.string().trim().max(60, "Waktu maksimal 60 karakter.").optional().nullable(),
    imageUrl: z
      .string()
      .trim()
      .min(2, "Foto wajib diunggah.")
      .max(1024)
      .refine(isStrictWebpAssetUrl, {
        message: "Foto galeri wajib berformat .webp hasil unggahan terverifikasi.",
      })
      .optional(),
    aspectRatio: z.enum(galleryAspectRatios).default("4:3"),
    images: z
      .array(galleryImageItemSchema)
      .min(1, "Minimal 1 foto wajib diunggah.")
      .max(
        MAX_GALLERY_ALBUM_IMAGES,
        `Maksimal ${MAX_GALLERY_ALBUM_IMAGES} foto per entri galeri.`,
      )
      .optional(),
    isFeatured: z.boolean().default(false),
    isPublished: z.boolean().default(true),
    sortOrder: z.number().int().min(0).max(9999).default(0),
  })
  .strict()
  .refine((d) => (d.images && d.images.length > 0) || Boolean(d.imageUrl), {
    message: "Minimal 1 foto wajib diunggah.",
    path: ["images"],
  });
