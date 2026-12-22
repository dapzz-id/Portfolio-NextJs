import type { NextConfig } from "next";

const r2PublicHost = process.env.R2_PUBLIC_HOSTNAME?.trim();
const isProd = process.env.NODE_ENV === "production";

const imgSources = [
  "'self'",
  "data:",
  "blob:",
  "https://media.licdn.com",
  ...(r2PublicHost && /^[a-z0-9.-]+$/i.test(r2PublicHost) ? [`https://${r2PublicHost}`] : []),
].join(" ");

const cspDirectives = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline'",
  `img-src ${imgSources}`,
  "font-src 'self' data:",
  "frame-src https://challenges.cloudflare.com",
  "connect-src 'self' https://challenges.cloudflare.com https://cloudflareinsights.com https://*.cloudflareinsights.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(isProd ? ["upgrade-insecure-requests"] : []),
].join("; ");

const remotePatterns: NonNullable<NextConfig["images"]>["remotePatterns"] = [
  {
    protocol: "https",
    hostname: "media.licdn.com",
    pathname: "/**",
  },
];

if (r2PublicHost && /^[a-z0-9.-]+$/i.test(r2PublicHost)) {
  remotePatterns.push({
    protocol: "https",
    hostname: r2PublicHost,
    pathname: "/**",
  });
}

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  compress: true,
  experimental: {
    inlineCss: true,
    optimizePackageImports: ["lucide-react", "react-icons", "framer-motion"],
  },
  serverExternalPackages: ["pg", "ioredis", "sharp", "bcryptjs"],
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "Content-Security-Policy",
            value: cspDirectives,
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), browsing-topics=(), payment=(), usb=()",
          },
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin",
          },
          {
            key: "X-DNS-Prefetch-Control",
            value: "off",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
