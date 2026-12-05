/**
 * Safely serializes structured data for <script type="application/ld+json">,
 * escaping characters that could break out of a script tag (OWASP A03 Anti-XSS).
 */
export function serializeSafeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function getCanonicalSiteUrl(): string {
  const configured = process.env.APP_ORIGIN?.trim();
  if (configured && configured.startsWith("https://")) {
    return configured.replace(/\/+$/, "");
  }
  return "https://alvinzz.my.id";
}
