import { cp, access, mkdir } from "node:fs/promises";
import path from "node:path";

async function exists(targetPath) {
  try {
    await access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const rootDir = process.cwd();
  const standaloneDir = path.join(rootDir, ".next", "standalone");

  if (!(await exists(standaloneDir))) {
    console.warn("[postbuild-standalone] .next/standalone not found. Ensure output: 'standalone' is enabled.");
    process.exit(1);
  }

  const publicSrc = path.join(rootDir, "public");
  const publicDest = path.join(standaloneDir, "public");
  if (await exists(publicSrc)) {
    await mkdir(publicDest, { recursive: true });
    await cp(publicSrc, publicDest, { recursive: true, force: true });
    console.log("[postbuild-standalone] Copied public/ -> .next/standalone/public/");
  }

  const staticSrc = path.join(rootDir, ".next", "static");
  const staticDest = path.join(standaloneDir, ".next", "static");
  if (await exists(staticSrc)) {
    await mkdir(staticDest, { recursive: true });
    await cp(staticSrc, staticDest, { recursive: true, force: true });
    console.log("[postbuild-standalone] Copied .next/static/ -> .next/standalone/.next/static/");
  }
}

main().catch((err) => {
  console.error("[postbuild-standalone] Failed:", err);
  process.exit(1);
});
