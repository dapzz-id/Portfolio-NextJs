import "server-only";
import dns from "node:dns/promises";
import net from "node:net";

function ipv4ToInt(ip: string): number {
  const parts = ip.split(".").map((p) => Number(p));
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

function inCidrV4(ipInt: number, baseIp: string, prefix: number): boolean {
  const mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0;
  return (ipInt & mask) === (ipv4ToInt(baseIp) & mask);
}

export function isPrivateOrReservedIp(ipRaw: string): boolean {
  const ip = ipRaw.trim().toLowerCase();

  if (ip.startsWith("::ffff:")) {
    const mappedV4 = ip.slice(7);
    if (net.isIPv4(mappedV4)) {
      return isPrivateOrReservedIp(mappedV4);
    }
  }

  const version = net.isIP(ip);
  if (version === 4) {
    const num = ipv4ToInt(ip);
    return (
      inCidrV4(num, "0.0.0.0", 8) ||
      inCidrV4(num, "10.0.0.0", 8) ||
      inCidrV4(num, "100.64.0.0", 10) ||
      inCidrV4(num, "127.0.0.0", 8) ||
      inCidrV4(num, "169.254.0.0", 16) || // Cloud metadata 169.254.169.254 & link-local
      inCidrV4(num, "172.16.0.0", 12) ||
      inCidrV4(num, "192.0.0.0", 24) ||
      inCidrV4(num, "192.168.0.0", 16) ||
      inCidrV4(num, "198.18.0.0", 15) ||
      inCidrV4(num, "224.0.0.0", 4) ||
      inCidrV4(num, "240.0.0.0", 4)
    );
  }

  if (version === 6) {
    return (
      ip === "::" ||
      ip === "::1" ||
      ip.startsWith("fc") ||
      ip.startsWith("fd") ||
      ip.startsWith("fe8") ||
      ip.startsWith("fe9") ||
      ip.startsWith("fea") ||
      ip.startsWith("feb") ||
      ip.startsWith("ff")
    );
  }

  return true;
}

/**
 * Validates public HTTPS links stored for display (<a href>) without failing when a parked/upcoming domain has no A record yet,
 * while still blocking non-HTTPS schemes, credentials, localhost, and private/metadata IP literals.
 */
export function assertSafePublicHrefUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid URL format.");
  }

  if (parsed.protocol !== "https:") {
    throw new Error("Only https:// URLs are permitted.");
  }

  if (parsed.username || parsed.password) {
    throw new Error("URL credentials are forbidden.");
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    !hostname.includes(".") ||
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".internal") ||
    hostname.endsWith(".local")
  ) {
    throw new Error("Internal hostnames are forbidden.");
  }

  if (net.isIP(hostname) && isPrivateOrReservedIp(hostname)) {
    throw new Error("Private, loopback, or metadata IP addresses are forbidden.");
  }

  return parsed;
}

/**
 * OWASP A10: Validates user-supplied external URLs before server-side fetch() (HTTPS-only + live DNS anti-rebinding/private IP block).
 */
export async function assertSafeExternalHttpsUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid URL format.");
  }

  if (parsed.protocol !== "https:") {
    throw new Error("Only https:// URLs are permitted.");
  }

  if (parsed.username || parsed.password) {
    throw new Error("URL credentials are forbidden.");
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".internal") ||
    hostname.endsWith(".local")
  ) {
    throw new Error("Internal hostnames are forbidden.");
  }

  if (net.isIP(hostname)) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new Error("Private, loopback, or metadata IP addresses are forbidden.");
    }
    return parsed;
  }

  const records = await dns.lookup(hostname, { all: true, verbatim: true });
  if (!records || records.length === 0) {
    throw new Error("Unable to resolve external hostname.");
  }

  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error("Resolved IP address points to a restricted network range.");
    }
  }

  return parsed;
}

export async function safeExternalFetch(
  rawUrl: string,
  init?: Omit<RequestInit, "redirect">,
): Promise<Response> {
  const safeUrl = await assertSafeExternalHttpsUrl(rawUrl);
  return fetch(safeUrl.toString(), {
    ...init,
    redirect: "error",
    signal: init?.signal ?? AbortSignal.timeout(5_000),
  });
}
