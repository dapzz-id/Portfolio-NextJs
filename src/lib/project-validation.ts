import type { z } from "zod";

export const projectFieldLabels = {
  title: "Judul Proyek",
  category: "Kategori",
  status: "Status Proyek",
  summary: "Ringkasan Proyek",
  impactMetric: "Hasil / Dampak Bisnis",
  techStack: "Teknologi",
  githubUrl: "Link GitHub",
  liveDemoUrl: "Link Demo Website",
  thumbnailUrl: "Link Gambar Proyek",
} as const;

export type ProjectFieldName = keyof typeof projectFieldLabels;
export type ProjectFieldErrors = Partial<Record<ProjectFieldName, string>>;

export function isProjectField(name: unknown): name is ProjectFieldName {
  return typeof name === "string" && Object.hasOwn(projectFieldLabels, name);
}

function readInput(input: unknown, path: PropertyKey[]): unknown {
  let value = input;
  for (const key of path) {
    if (!value || typeof value !== "object" || !Object.hasOwn(value, key)) return undefined;
    value = (value as Record<PropertyKey, unknown>)[key];
  }
  return value;
}

function describeIssue(issue: z.ZodIssue, input: unknown): string {
  const value = readInput(input, issue.path);
  if (issue.code === "too_small" || issue.code === "too_big") {
    const tooSmall = issue.code === "too_small";
    const limit = tooSmall ? issue.minimum : issue.maximum;
    if (issue.origin === "string") {
      const length = typeof value === "string" ? value.trim().length : 0;
      const index = issue.path[1];
      const prefix = typeof index === "number" ? `Teknologi ke-${index + 1}: ` : "";
      if (tooSmall && length === 0) return `${prefix}Wajib diisi.`;
      return `${prefix}${tooSmall ? "Minimal" : "Maksimal"} ${limit} karakter. Diisi ${length} karakter.`;
    }
    if (issue.origin === "array") {
      const length = Array.isArray(value) ? value.length : 0;
      if (tooSmall && length === 0) return "Isi minimal satu teknologi. Pisahkan dengan koma jika lebih dari satu.";
      return `${tooSmall ? "Minimal" : "Maksimal"} ${limit} teknologi. Diisi ${length} teknologi.`;
    }
  }
  if (issue.code === "invalid_type" && (value === undefined || value === null)) return "Wajib diisi.";
  if (issue.path[0] === "status") return "Pilih salah satu status yang tersedia.";
  if (issue.code === "custom") return issue.message;
  return "Format isian tidak valid.";
}

export function describeProjectValidation(error: z.ZodError, input: unknown) {
  const fieldErrors: ProjectFieldErrors = {};
  let firstMessage: string | undefined;
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (!isProjectField(field) || fieldErrors[field]) continue;
    const message = describeIssue(issue, input);
    fieldErrors[field] = message;
    firstMessage ??= `${projectFieldLabels[field]}: ${message}`;
  }
  return { error: firstMessage ?? "Data formulir proyek tidak valid.", fieldErrors };
}
