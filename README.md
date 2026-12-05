# Portfolioku — Executive Portfolio, Package Ordering & Secure CMS

Aplikasi portofolio eksekutif & pemesanan paket layanan berbasis **Next.js 16.5.0 Standalone**, **React 19.3.1**, **PostgreSQL 16 (Drizzle ORM)**, **Redis**, **Cloudflare Turnstile**, dan **Cloudflare R2** yang dirancang sesuai standar keamanan **OWASP Top 10 (A01–A10)** untuk target VPS Ubuntu 24.04 LTS (`maisarinalvin`).

## Fitur Utama
1. **Executive HR & Client UI/UX**: Hero berorientasi dampak dengan metrik dinamis dari PostgreSQL, tombol unduh CV, filter studi kasus proyek dengan metrik bisnis, sertifikasi berdokumen, dan form kolaborasi aman.
2. **Fitur Paket Layanan -> WhatsApp**: Daftar paket pengembangan Web App Custom / Sistem Informasi & ERP yang terkelola dari Admin CMS. Pengunjung dapat langsung mengklik paket atau menambahkan catatan kebutuhan sebelum diarahkan otomatis ke WhatsApp Anda.
3. **Autentikasi Standar Big Tech**:
   - Password di-hash menggunakan `bcrypt` (`cost = 12`) + proteksi *timing side-channel* & *account lockout* otomatis.
   - Sesi stateful di PostgreSQL dengan cookie `__Host-portfolioku_session` (`HttpOnly`, `Secure`, `SameSite=Lax`) bertanda tangan HMAC-SHA256.
   - **2FA TOTP (RFC 6238)** terenkripsi **AES-256-GCM** + **8 Single-Use Recovery Codes**.
   - **Cloudflare Turnstile** dengan *Fail-Closed*, *Hostname Pinning*, *Action Pinning*, & *Atomic Single-Use Replay Lock* di Redis.
   - Proteksi Anti-IDOR, RBAC (`SUPER_ADMIN` / `EDITOR`), Anti-JSON DoS, Validasi Zod ketat, dan Anti-SSRF.

## Persiapan Lokal & Produksi
1. Salin `.env.example` menjadi `.env` dan isi variabel `DATABASE_URL`, `REDIS_URL`, `SESSION_SECRET`, `TOTP_ENCRYPTION_KEY`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, serta `SEED_WHATSAPP_NUMBER` (format `628...`).
2. Jalankan migrasi & seeder PostgreSQL 16:
   ```bash
   pnpm db:migrate
   pnpm db:seed
   ```
3. Build & jalankan mode standalone:
   ```bash
   NODE_OPTIONS="--max-old-space-size=1536" pnpm build
   NODE_OPTIONS="--max-old-space-size=512" HOSTNAME=127.0.0.1 PORT=3000 pnpm start
   ```
4. Akses Dashboard Admin di `/admin/login` untuk memperbarui nomor WhatsApp, menambah paket layanan, mengunggah aset ke Cloudflare R2, dan mengaktifkan 2FA TOTP.
