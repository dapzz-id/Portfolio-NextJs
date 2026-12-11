import type { Metadata } from "next";
import { getCanonicalSiteUrl } from "./seo";

export const serviceSeoLimits = { title: 120, description: 320, imageUrl: 512 } as const;

export interface ServiceSeoOverrides {
  title: string | null;
  description: string | null;
  imageUrl: string | null;
}

export const serviceLandingSeo = {
  title: "Jasa Pembuatan Web App Custom, Sistem Informasi & ERP",
  description: "Layanan profesional pembuatan aplikasi web custom, sistem informasi perusahaan/sekolah, LMS, presensi cerdas, dan ERP multi-peran siap pakai. Konsultasi gratis langsung via WhatsApp.",
  socialTitle: "Jasa Pembuatan Web App Custom, Sistem Informasi & ERP | Kadavi Raditya Alvino",
  socialDescription: "Pilih paket pembuatan aplikasi web & sistem informasi sesuai kebutuhan bisnis Anda. Transparan, aman, dan konsultasi gratis via WhatsApp.",
};

export function getPackageSeoDefaults(pkg: {
  name: string;
  category: string;
  tagline: string;
  priceLabel: string;
  estimatedDuration: string;
}) {
  return {
    title: `${pkg.name} — ${pkg.category}`,
    description: `${pkg.tagline} ${pkg.priceLabel}, estimasi ${pkg.estimatedDuration}. Konsultasi langsung via WhatsApp.`,
    socialTitle: `${pkg.name} | Layanan ${pkg.category}`,
    socialDescription: pkg.tagline,
  };
}

export function buildServiceMetadata(
  path: string,
  defaults: typeof serviceLandingSeo,
  overrides: ServiceSeoOverrides | null,
): Metadata {
  const siteUrl = getCanonicalSiteUrl();
  const socialTitle = overrides?.title ?? defaults.socialTitle;
  const socialDescription = overrides?.description ?? defaults.socialDescription;
  const image = overrides?.imageUrl ? new URL(overrides.imageUrl, siteUrl).href : undefined;
  const hasOverrides = overrides?.title || overrides?.description || image;

  return {
    title: overrides?.title ?? defaults.title,
    description: overrides?.description ?? defaults.description,
    alternates: { canonical: path },
    openGraph: {
      title: socialTitle,
      description: socialDescription,
      url: new URL(path, siteUrl).href,
      type: "website",
      locale: "id_ID",
      ...(image ? { images: [image] } : {}),
    },
    ...(hasOverrides ? {
      twitter: {
        card: "summary_large_image",
        title: socialTitle,
        description: socialDescription,
        images: [image ?? "/me.jpg"],
      },
    } : {}),
  };
}
