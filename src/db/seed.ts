import "dotenv/config";
import bcrypt from "bcryptjs";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq, count } from "drizzle-orm";
import * as schema from "./schema";

const BCRYPT_COST = 12;

async function runSeed() {
  const connectionString = process.env.DATABASE_URL;
  const adminEmailRaw = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const whatsappNumberRaw = (process.env.SEED_WHATSAPP_NUMBER ?? "").replace(/[^\d]/g, "");

  if (!connectionString) {
    console.error("[db:seed] ERROR: DATABASE_URL wajib diisi di file .env.");
    process.exit(1);
  }

  if (!adminEmailRaw || !adminPassword || adminPassword.length < 12) {
    console.error(
      "[db:seed] ERROR: SEED_ADMIN_EMAIL dan SEED_ADMIN_PASSWORD (minimal 12 karakter) wajib diisi di .env (Zero Hardcoded Secrets).",
    );
    process.exit(1);
  }

  const pool = new Pool({ connectionString, max: 2 });
  const db = drizzle(pool, { schema });

  try {
    console.log("[db:seed] Memulai seeding PostgreSQL 16...");

    const passwordHash = await bcrypt.hash(adminPassword, BCRYPT_COST);

    let [adminUser] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, adminEmailRaw))
      .limit(1);

    if (!adminUser) {
      [adminUser] = await db
        .insert(schema.users)
        .values({
          email: adminEmailRaw,
          name: "Kadavi Raditya Alvino",
          passwordHash,
          role: "SUPER_ADMIN",
        })
        .returning();
      console.log(`[db:seed] Super Admin dibuat: ${adminUser.email}`);
    } else {
      console.log(`[db:seed] Super Admin sudah ada: ${adminUser.email}`);
    }

    const existingProfile = await db
      .select()
      .from(schema.siteProfiles)
      .where(eq(schema.siteProfiles.profileKey, "primary"))
      .limit(1);

    if (existingProfile.length === 0) {
      await db.insert(schema.siteProfiles).values({
        ownerId: adminUser.id,
        profileKey: "primary",
        fullName: "Kadavi Raditya Alvino",
        headline: "Full-Stack Software Engineer & System Architect",
        subheadline:
          "Merancang Sistem Informasi, ERP Multi-Role, & Aplikasi Web Berperforma Tinggi dengan Standar Keamanan Enterprise.",
        bio: "Menerjemahkan kebutuhan bisnis kompleks menjadi sistem produksi yang cepat, aman, dan skalabel menggunakan Go, Next.js, Laravel, dan PostgreSQL 16. Berpengalaman membangun ekosistem ERP pendidikan, presensi biometrik berbasis AI & RFID, aplikasi mobile lintas platform, hingga pengelolaan infrastruktur server Linux terisolasi.",
        location: "Bekasi, Jawa Barat, Indonesia",
        availabilityText: "Tersedia untuk Rekrutmen Full-Time & Proyek Sistem Custom",
        isAvailable: true,
        yearsExperience: 3,
        avatarUrl: "/me.jpg",
        cvUrl: null,
        whatsappNumber: whatsappNumberRaw,
        whatsappGreeting:
          "Halo Kadavi, saya tertarik berdiskusi mengenai kolaborasi / pengembangan sistem.",
        emailPublic: "kadaviradityaa@gmail.com",
        socialLinks: [
          { platform: "github", label: "GitHub", url: "https://github.com/dapzz-id" },
          { platform: "linkedin", label: "LinkedIn", url: "https://linkedin.com/in/ditzzyaa" },
          { platform: "email", label: "Email", url: "mailto:kadaviradityaa@gmail.com" },
          { platform: "instagram", label: "Instagram", url: "https://instagram.com/x.dapzz" },
          { platform: "x", label: "X (Twitter)", url: "https://x.com/kadaviradityaa" },
          { platform: "tiktok", label: "TikTok", url: "https://tiktok.com/@xnoname.com" },
        ],
        managedDomains: [
          { name: "syntx.id", url: "https://syntx.id" },
          {
            name: "smktelekomunikasitelesandi.sch.id",
            url: "https://smktelekomunikasitelesandi.sch.id",
          },
          { name: "akarvana.id", url: "https://akarvana.id" },
        ],
      });
      console.log("[db:seed] Profil utama berhasil di-seed.");
    }

    const [{ value: pkgCount }] = await db.select({ value: count() }).from(schema.servicePackages);
    if (pkgCount === 0) {
      await db.insert(schema.servicePackages).values([
        {
          createdById: adminUser.id,
          slug: "starter-custom-webapp",
          name: "Starter Custom Web App",
          tagline: "Portal bisnis internal, booking system, atau dashboard operasional siap produksi.",
          category: "Web App Custom",
          priceLabel: "Mulai Rp 5.500.000",
          estimatedDuration: "2–4 Minggu",
          description:
            "Solusi ideal untuk perusahaan atau instansi yang membutuhkan aplikasi web custom modern pengganti proses manual/spreadsheet dengan keamanan autentikasi berlapis dan database relasional PostgreSQL 16.",
          features: [
            "Arsitektur Full-Stack Next.js Standalone + PostgreSQL 16",
            "Autentikasi aman (RBAC, proteksi anti-bot, & session terenkripsi)",
            "Dashboard manajemen data responsif + ekspor laporan",
            "Optimasi SEO, performa tinggi, & keamanan standar OWASP Top 10",
            "Deployment langsung ke VPS Linux + konfigurasi SSL/HTTPS",
            "Garansi bug-fix & pendampingan pasca rilis 30 hari",
          ],
          techHighlights: ["Next.js", "TypeScript", "PostgreSQL 16", "Redis", "Nginx"],
          whatsappTemplate:
            "Halo Kadavi, saya tertarik dengan paket *Starter Custom Web App* (Web App Custom). Saya ingin berkonsultasi mengenai kebutuhan aplikasi bisnis kami.",
          badgeText: "Cepat & Efisien",
          isHighlighted: false,
          isPublished: true,
          sortOrder: 1,
        },
        {
          createdById: adminUser.id,
          slug: "sistem-informasi-mini-erp",
          name: "Sistem Informasi & Mini-ERP",
          tagline: "Ekosistem multi-role terintegrasi untuk operasional bisnis, pendidikan, atau HRIS.",
          category: "Sistem Informasi & ERP",
          priceLabel: "Mulai Rp 12.500.000",
          estimatedDuration: "4–8 Minggu",
          description:
            "Dirancang khusus untuk alur bisnis multi-peran yang kompleks (seperti LMS, Sistem Akademik, Presensi Pintar, Inventory, atau Keuangan) dengan kontrol akses granular, audit log, dan penyimpanan objek cloud.",
          features: [
            "Multi-Role Access Control (Admin, Staff, Manager, User) anti-IDOR",
            "Modul workflow terintegrasi, approval bertingkat, & analitik real-time",
            "Integrasi Object Storage Cloudflare R2 / S3 dengan kompresi otomatis",
            "Keamanan tingkat tinggi: 2FA TOTP, Rate Limiting Redis, & Audit Log",
            "REST API tervalidasi ketat untuk ekspansi masa depan",
            "Dokumentasi teknis + sesi training penggunaan tim internal",
          ],
          techHighlights: ["Go / Next.js", "PostgreSQL 16", "Redis", "Cloudflare R2", "Systemd / Linux"],
          whatsappTemplate:
            "Halo Kadavi, saya tertarik dengan paket *Sistem Informasi & Mini-ERP*. Kami membutuhkan pengembangan sistem terintegrasi dan ingin mendiskusikan ruang lingkup fiturnya.",
          badgeText: "Paling Diminati",
          isHighlighted: true,
          isPublished: true,
          sortOrder: 2,
        },
        {
          createdById: adminUser.id,
          slug: "enterprise-erp-custom-ecosystem",
          name: "Enterprise ERP & Integrasi Lanjut",
          tagline: "Arsitektur skala besar, trafik tinggi, integrasi AI Biometrik / IoT RFID & lintas platform.",
          category: "Enterprise ERP",
          priceLabel: "Custom / Konsultasi",
          estimatedDuration: "8–16 Minggu",
          description:
            "Pengembangan end-to-end tingkat enterprise untuk organisasi yang membutuhkan performa tinggi menggunakan Go & Next.js, aplikasi pendamping Mobile/Desktop, integrasi hardware (RFID/Biometrik), serta hardening server penuh.",
          features: [
            "Backend High-Concurrency (Go Fiber + Next.js) & PostgreSQL 16 teroptimasi",
            "Opsional integrasi Mobile (Flutter/React Native), Desktop (Electron), RFID, atau AI",
            "Hardening penuh VPS Linux, Nginx Reverse Proxy, & monitoring produksi",
            "Audit keamanan komprehensif mengacu OWASP Top 10 & API Security",
            "Skema Immutable Database Migration & backup terjadwal",
            "SLA prioritas & pendampingan arsitektur jangka panjang",
          ],
          techHighlights: ["Golang", "Next.js", "PostgreSQL 16", "Flutter / Electron", "AWS / R2"],
          whatsappTemplate:
            "Halo Kadavi, saya ingin menjadwalkan konsultasi untuk paket *Enterprise ERP & Integrasi Lanjut*. Berikut gambaran singkat kebutuhan sistem di organisasi kami:",
          badgeText: "Enterprise Grade",
          isHighlighted: false,
          isPublished: true,
          sortOrder: 3,
        },
      ]);
      console.log("[db:seed] 3 Paket Layanan (Web App & ERP) berhasil di-seed.");
    }

    const [{ value: projCount }] = await db.select({ value: count() }).from(schema.projects);
    if (projCount === 0) {
      await db.insert(schema.projects).values([
        {
          createdById: adminUser.id,
          title: "SeHadir v2 (Smart Biometric E-Presence)",
          category: "Otomatisasi Sistem & AI",
          status: "PRODUCTION",
          summary:
            "Sistem presensi cerdas yang dibangun dari nol dengan mengintegrasikan pembaca kartu RFID dan kecerdasan buatan AWS Rekognition untuk verifikasi wajah anti-titip absen.",
          impactMetric: "Memangkas waktu antrean presensi drastis dengan verifikasi biometrik ganda",
          techStack: [
            "Go",
            "PostgreSQL 16",
            "Redis",
            "Electron.js",
            "Java & XML",
            "AWS S3",
            "AWS Rekognition",
            "Nginx",
          ],
          gradient: "from-blue-500 to-cyan-400",
          githubUrl: "https://github.com/dapzz-id/SeHadir.git",
          liveDemoUrl: "https://demo.alvinzz.my.id/sehadir-v2/",
          isFeatured: true,
          isPublished: true,
          sortOrder: 1,
        },
        {
          createdById: adminUser.id,
          title: "Satu Sekolah (Centralized School ERP)",
          category: "Platform ERP Pendidikan",
          status: "IN_PROGRESS",
          summary:
            "Platform ERP manajemen sekolah terpusat dengan arsitektur multi-peran presisi agar Guru, Siswa, Staff TU, BKK, dan Admin berkolaborasi aman dalam satu ekosistem terpadu.",
          impactMetric: "Menyatukan 5 peran operasional sekolah dalam satu arsitektur terpusat",
          techStack: [
            "Go",
            "Flutter",
            "PostgreSQL 16",
            "Redis",
            "AWS S3",
            "AWS Rekognition",
            "Nginx",
          ],
          gradient: "from-purple-500 to-pink-500",
          githubUrl: "https://github.com/dapzz-id/SatuSekolah.git",
          liveDemoUrl: null,
          isFeatured: true,
          isPublished: true,
          sortOrder: 2,
        },
        {
          createdById: adminUser.id,
          title: "Akarvana Craft Marketplace",
          category: "Marketplace Digital",
          status: "PRODUCTION",
          summary:
            "Platform e-commerce modern untuk memasarkan produk kriya bernilai tinggi dari pemanfaatan akar pohon, dilengkapi arsitektur backend Go yang responsif dan antarmuka Next.js.",
          impactMetric: "Live production dengan waktu muat halaman cepat & transaksi terstruktur",
          techStack: ["Go", "Next.js", "PostgreSQL 16", "Nginx"],
          gradient: "from-orange-400 to-red-500",
          githubUrl: null,
          liveDemoUrl: "https://akarvana.id",
          isFeatured: true,
          isPublished: true,
          sortOrder: 3,
        },
        {
          createdById: adminUser.id,
          title: "Learning Management System (LMS Tels)",
          category: "Platform ERP Pendidikan",
          status: "PRODUCTION",
          summary:
            "Platform pembelajaran digital interaktif dengan manajemen kelas, materi, tugas, dan evaluasi multi-peran yang mulus bagi tenaga pendidik dan siswa.",
          impactMetric: "Mendukung alur akademik terstruktur antara guru dan ratusan siswa",
          techStack: ["Laravel", "React.js", "TypeScript", "Inertia.js", "PostgreSQL"],
          gradient: "from-indigo-500 to-blue-500",
          githubUrl: "https://github.com/dapzz-id/LMS-Tels.git",
          liveDemoUrl: "https://demo.alvinzz.my.id/lms-tels/",
          isFeatured: true,
          isPublished: true,
          sortOrder: 4,
        },
        {
          createdById: adminUser.id,
          title: "Aku Sehat (Health Monitoring Platform)",
          category: "Platform Kesehatan",
          status: "PRODUCTION",
          summary:
            "Ekosistem pemantauan kesehatan pengguna yang memadukan RESTful backend tangguh dengan aplikasi mobile lintas platform React Native yang intuitif.",
          impactMetric: "Sinkronisasi riwayat indikator kesehatan pengguna secara real-time",
          techStack: ["Laravel", "React Native", "PostgreSQL", "Nginx"],
          gradient: "from-emerald-500 to-teal-400",
          githubUrl: "https://github.com/dapzz-id/AkuSehat.git",
          liveDemoUrl: "https://demo.alvinzz.my.id/aku-sehat/",
          isFeatured: false,
          isPublished: true,
          sortOrder: 5,
        },
        {
          createdById: adminUser.id,
          title: "Ipenpoto (Vendor & Photographer Hub)",
          category: "Marketplace Digital",
          status: "IN_PROGRESS",
          summary:
            "Platform penghubung fotografer profesional, vendor kreatif, dan klien dengan fokus pada keamanan autentikasi dan ketahanan server menghadapi lonjakan trafik.",
          impactMetric: "Dirancang dengan isolasi layanan autentikasi berkeamanan tinggi",
          techStack: ["Go", "PostgreSQL 16", "Redis", "Nginx"],
          gradient: "from-emerald-400 to-cyan-500",
          githubUrl: null,
          liveDemoUrl: null,
          isFeatured: false,
          isPublished: true,
          sortOrder: 6,
        },
        {
          createdById: adminUser.id,
          title: "E-Presence v1 (RFID Attendance Engine)",
          category: "Otomatisasi Sistem",
          status: "PRODUCTION",
          summary:
            "Generasi pertama mesin presensi berbasis pembaca kartu RFID, aplikasi desktop pendamping, dan penyimpanan objek cloud yang menjadi fondasi SeHadir.",
          impactMetric: "Otomatisasi pencatatan kehadiran harian berbasis hardware RFID",
          techStack: ["Laravel", "C#", "Electron.js", "Java & XML", "AWS S3", "PostgreSQL", "Nginx"],
          gradient: "from-sky-500 to-blue-600",
          githubUrl: "https://github.com/dapzz-id/E-Presence-RFID.git",
          liveDemoUrl: "https://demo.alvinzz.my.id/sehadir-v1/",
          isFeatured: false,
          isPublished: true,
          sortOrder: 7,
        },
      ]);
      console.log("[db:seed] 7 Proyek berhasil di-seed.");
    }

    const [{ value: stackCount }] = await db.select({ value: count() }).from(schema.techStacks);
    if (stackCount === 0) {
      await db.insert(schema.techStacks).values([
        {
          createdById: adminUser.id,
          title: "High-Performance Backend",
          description:
            "Merancang arsitektur API dan logika bisnis yang cepat, aman, serta tahan lonjakan beban.",
          gradient: "from-blue-500 to-cyan-400",
          items: [
            { name: "Go (Fiber)", tone: "blue" },
            { name: "Node.js 22 LTS", tone: "emerald" },
            { name: "Laravel", tone: "rose" },
            { name: "REST API & RBAC", tone: "indigo" },
          ],
          sortOrder: 1,
        },
        {
          createdById: adminUser.id,
          title: "Modern Frontend & UI",
          description:
            "Membangun antarmuka pengguna berbasis Server Components yang responsif, aksesibel, dan cepat.",
          gradient: "from-purple-500 to-pink-500",
          items: [
            { name: "Next.js 16", tone: "slate" },
            { name: "React 19", tone: "sky" },
            { name: "TypeScript", tone: "blue" },
            { name: "Tailwind CSS v4", tone: "teal" },
          ],
          sortOrder: 2,
        },
        {
          createdById: adminUser.id,
          title: "PostgreSQL, Cache & Storage",
          description:
            "Pengelolaan basis data relasional ACID, in-memory cache berkecepatan tinggi, dan S3 object storage.",
          gradient: "from-emerald-400 to-teal-500",
          items: [
            { name: "PostgreSQL 16", tone: "emerald" },
            { name: "Drizzle ORM", tone: "teal" },
            { name: "Redis (LRU)", tone: "rose" },
            { name: "Cloudflare R2 / S3", tone: "amber" },
          ],
          sortOrder: 3,
        },
        {
          createdById: adminUser.id,
          title: "Cross-Platform Mobile & Desktop",
          description:
            "Ekspansi ekosistem perangkat lunak ke perangkat Android, iOS, hingga terminal desktop & pembaca RFID.",
          gradient: "from-amber-400 to-orange-500",
          items: [
            { name: "Flutter", tone: "sky" },
            { name: "React Native", tone: "blue" },
            { name: "Electron.js", tone: "slate" },
            { name: "Java & C#", tone: "indigo" },
          ],
          sortOrder: 4,
        },
        {
          createdById: adminUser.id,
          title: "Infrastructure, Cloud & Security",
          description:
            "Deployment VPS Ubuntu terisolasi, reverse proxy hardening, perlindungan OWASP Top 10, & AI Cloud.",
          gradient: "from-orange-400 to-rose-500",
          items: [
            { name: "Ubuntu LTS & Systemd", tone: "amber" },
            { name: "Nginx Reverse Proxy", tone: "emerald" },
            { name: "Cloudflare Turnstile", tone: "amber" },
            { name: "AWS Rekognition", tone: "purple" },
          ],
          sortOrder: 5,
        },
      ]);
      console.log("[db:seed] 5 Kategori Tech Stack berhasil di-seed.");
    }

    const [{ value: certCount }] = await db.select({ value: count() }).from(schema.certifications);
    if (certCount === 0) {
      await db.insert(schema.certifications).values([
        {
          createdById: adminUser.id,
          title: "BNSP Certificate — Junior Web Programmer",
          issuer: "Badan Nasional Sertifikasi Profesi (BNSP)",
          issuedYear: "2025",
          description:
            "Sertifikasi kompetensi negara bidang pengembangan perangkat lunak web standar industri nasional.",
          imageUrl:
            "https://media.licdn.com/dms/image/v2/D562DAQH_dF_0uE5uLw/profile-treasury-document-cover-images_480/B56Zlq0saYI0BI-/0/1758433828553?e=1778097600&v=beta&t=rgkgXnRWDuOijLDJ747kpWwPUYcaNFThYTk8yZNbfpA",
          accent: "emerald",
          sortOrder: 1,
        },
        {
          createdById: adminUser.id,
          title: "3rd Place — LKS IT Software Solution for Business",
          issuer: "Lomba Kompetensi Siswa (Kabupaten Bekasi)",
          issuedYear: "2025",
          description:
            "Meraih Juara 3 dalam merancang dan membangun solusi sistem perangkat lunak end-to-end untuk kebutuhan proses bisnis.",
          imageUrl: "/cert-lks.webp",
          accent: "blue",
          sortOrder: 2,
        },
        {
          createdById: adminUser.id,
          title: "Certified Cloud Developer PHP (CCDP)",
          issuer: "Dewaweb / Dewacloud",
          issuedYear: "2025",
          description:
            "Validasi kompetensi dalam merancang, mengamankan, dan men-deploy aplikasi web modern di atas infrastruktur cloud.",
          imageUrl:
            "https://media.licdn.com/dms/image/v2/D562DAQFSIA4eiQ8QbA/profile-treasury-document-cover-images_1920/B56ZWFwg5bHQBI-/0/1741705845421?e=1778097600&v=beta&t=osI6s4HHap8sBSY1eenzC65zBYdI4C66-woODk98bgw",
          accent: "teal",
          sortOrder: 3,
        },
        {
          createdById: adminUser.id,
          title: "Introduction to Cyber Security & Career Awareness",
          issuer: "Digital Talent Scholarship — Komdigi",
          issuedYear: "2025",
          description:
            "Penguasaan fondasi keamanan siber, mitigasi ancaman aplikasi web, dan praktik pertahanan sistem informasi.",
          imageUrl:
            "https://media.licdn.com/dms/image/v2/D562DAQHcnzOzwAaj_Q/profile-treasury-document-images_1280/B56ZrN4zqZIYAU-/1/1764390814101?e=1778112000&v=beta&t=PORfu-gn_Kp-uBe_2s6BdvucHVrlmmU4rPy_3JEbBbc",
          accent: "orange",
          sortOrder: 4,
        },
        {
          createdById: adminUser.id,
          title: "Belajar Dasar Cloud dan Gen AI di AWS",
          issuer: "Dicoding Indonesia & AWS",
          issuedYear: "2025",
          description:
            "Pemahaman arsitektur komputasi awan AWS serta implementasi layanan kecerdasan buatan generatif terkelola.",
          imageUrl:
            "https://media.licdn.com/dms/image/v2/D562DAQHIcTvNs9mjMQ/profile-treasury-document-cover-images_1920/B56ZccZ3gWHEBM-/0/1748528237438?e=1778097600&v=beta&t=gARXbOM3305Lm5O37qXg-7Yb7L9SH2aOOMjP4E-BWl0",
          accent: "indigo",
          sortOrder: 5,
        },
        {
          createdById: adminUser.id,
          title: "Chinese for HSK 1",
          issuer: "Peking University (Coursera)",
          issuedYear: "2026",
          description:
            "Kompetensi komunikasi bahasa Mandarin dasar untuk menunjang kolaborasi lintas budaya dan ekosistem teknologi global.",
          imageUrl:
            "https://media.licdn.com/dms/image/v2/D562DAQHJGW6yrMAtwg/profile-treasury-image-shrink_800_800/B56Zu1eJ_5H0AY-/0/1768276144475?e=1778097600&v=beta&t=MMibEmqv5_75KYEq4zuLmq9UBbFn68Z49mu_sH1qmsk",
          accent: "rose",
          sortOrder: 6,
        },
      ]);
      console.log("[db:seed] 6 Sertifikasi berhasil di-seed.");
    }

    const [{ value: eduCount }] = await db.select({ value: count() }).from(schema.educations);
    if (eduCount === 0) {
      await db.insert(schema.educations).values([
        {
          createdById: adminUser.id,
          institution: "SMKS Telekomunikasi Telesandi Bekasi",
          highlight: "Rekayasa Perangkat Lunak & Infrastruktur (Bekasi, Indonesia)",
          period: "Lulusan Terbaik / Kompetitor LKS & IT Fest",
          description:
            "Fondasi rekayasa perangkat lunak, arsitektur basis data, dan jaringan komputer terbentuk secara mendalam. Aktif mewakili institusi dalam kompetisi solusi perangkat lunak bisnis tingkat daerah serta ajang IT Fest Reborn bersama tim DevSpark.",
          sortOrder: 1,
        },
      ]);
      console.log("[db:seed] Data Pendidikan berhasil di-seed.");
    }

    const [{ value: expCount }] = await db.select({ value: count() }).from(schema.workExperiences);
    if (expCount === 0) {
      await db.insert(schema.workExperiences).values([
        {
          createdById: adminUser.id,
          roleTitle: "Full-Stack Software Engineer",
          companyName: "Independen & Proyek Klien / Instansi",
          employmentType: "FREELANCE",
          location: "Bekasi, Indonesia (Hybrid / Remote)",
          period: "2023 – Sekarang",
          isCurrent: true,
          summary:
            "Merancang, membangun, dan mengoperasikan sistem informasi produksi, ERP multi-peran, serta aplikasi web & lintas platform yang aman bagi instansi pendidikan dan mitra bisnis.",
          highlights: [
            "Mengembangkan sistem presensi biometrik & RFID (SeHadir) menggunakan Go, PostgreSQL, dan AWS Rekognition.",
            "Merancang platform ERP sekolah terpadu (Satu Sekolah) dan Learning Management System (LMS) multi-peran.",
            "Mengelola infrastruktur VPS Linux, Nginx reverse proxy, SSL, serta penyimpanan objek cloud secara aman.",
          ],
          techStack: ["Go", "Next.js", "TypeScript", "Laravel", "PostgreSQL 16", "Redis", "Nginx"],
          companyUrl: null,
          sortOrder: 1,
        },
      ]);
      console.log("[db:seed] Data Pengalaman Kerja awal berhasil di-seed.");
    }

    console.log("[db:seed] Seeding PostgreSQL 16 selesai dengan sukses.");
  } finally {
    await pool.end();
  }
}

runSeed().catch((err) => {
  console.error("[db:seed] Seeding gagal:", err instanceof Error ? err.message : "Unknown error");
  process.exit(1);
});
