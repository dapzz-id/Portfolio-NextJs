"use client";

import { useState, useCallback } from "react";
import { FaGithub, FaLinkedin, FaInstagram, FaTiktok, FaWhatsapp } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import {
  Mail,
  Server,
  Send,
  Loader2,
  Globe,
} from "lucide-react";
import TurnstileWidget from "./security/TurnstileWidget";
import { showErrorAlert, showSuccessAlert } from "@/app/lib/swal";
import type { servicePackages, siteProfiles } from "@/src/db/schema";

interface ContactProps {
  profile: typeof siteProfiles.$inferSelect | null;
  packages: (typeof servicePackages.$inferSelect)[];
}

function renderSocialIcon(platform: string) {
  switch (platform.toLowerCase()) {
    case "github":
      return <FaGithub className="text-lg" />;
    case "linkedin":
      return <FaLinkedin className="text-lg text-blue-600" />;
    case "instagram":
      return <FaInstagram className="text-lg text-pink-600" />;
    case "x":
      return <FaXTwitter className="text-lg" />;
    case "tiktok":
      return <FaTiktok className="text-lg" />;
    default:
      return <Mail className="w-4 h-4 text-rose-500" />;
  }
}

export default function Contact({ profile, packages }: ContactProps) {
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [companyOrOrg, setCompanyOrOrg] = useState("");
  const [inquiryType, setInquiryType] = useState<"HIRING_HR" | "PROJECT_PACKAGE" | "CONSULTATION">(
    "HIRING_HR",
  );
  const [packageId, setPackageId] = useState<string>("");
  const [message, setMessage] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [resetCounter, setResetCounter] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const handleTurnstile = useCallback((token: string) => {
    setTurnstileToken(token);
  }, []);

  const cleanWa = (profile?.whatsappNumber ?? "").replace(/[^\d]/g, "");
  const directWaUrl = cleanWa
    ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(
        profile?.whatsappGreeting ?? "Halo Kadavi, saya ingin berdiskusi.",
      )}`
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!turnstileToken) {
      await showErrorAlert("Verifikasi Diperlukan", "Mohon selesaikan verifikasi keamanan terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName,
          senderEmail,
          companyOrOrg,
          inquiryType,
          packageId: packageId || null,
          message,
          turnstileToken,
        }),
      });

      const data = (await res.json()) as { ok: boolean; error?: string; message?: string };
      if (!res.ok || !data.ok) {
        await showErrorAlert("Gagal Mengirim Pesan", data.error ?? "Silakan periksa kembali isian Anda.");
        setTurnstileToken("");
        setResetCounter((c) => c + 1);
        return;
      }

      await showSuccessAlert(
        "Pesan Terkirim!",
        data.message ?? "Terima kasih! Pesan Anda telah diterima dan akan segera saya balas.",
      );
      setSenderName("");
      setSenderEmail("");
      setCompanyOrOrg("");
      setMessage("");
      setPackageId("");
      setTurnstileToken("");
      setResetCounter((c) => c + 1);
    } catch {
      await showErrorAlert("Koneksi Bermasalah", "Tidak dapat terhubung ke server. Silakan coba lagi.");
      setResetCounter((c) => c + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      className="scroll-mt-32 pt-8 sm:pt-12 border-t border-slate-200/80 dark:border-slate-800/80"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-start">
        {/* Left Column: Direct Channels for HR & Clients */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-blue-400 mb-2">
              Mari Berkolaborasi
            </p>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white mb-3">
              Siap Bergabung di Tim Anda atau Membangun Sistem Anda.
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Baik Anda Tim HR/Engineering Manager yang mencari Full-Stack Engineer berstandar
              keamanan tinggi, maupun pemilik bisnis yang membutuhkan sistem custom siap produksi.
            </p>
          </div>

          {directWaUrl && (
            <a
              href={directWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-4 sm:p-5 rounded-2xl bg-emerald-700 hover:bg-emerald-600 text-white shadow-xl shadow-emerald-700/20 transition-all"
            >
              <div className="flex items-center gap-3.5">
                <FaWhatsapp className="text-3xl shrink-0" />
                <div>
                  <p className="text-sm font-extrabold">Chat Langsung via WhatsApp</p>
                  <p className="text-xs text-white/95">Respons cepat untuk HR &amp; Konsultasi Proyek</p>
                </div>
              </div>
              <Send className="w-4 h-4" />
            </a>
          )}

          {profile && profile.socialLinks.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
              {profile.socialLinks.map((social) => {
                const isMail = social.url.startsWith("mailto:");
                return (
                  <a
                    key={social.label}
                    href={social.url}
                    target={isMail ? "_self" : "_blank"}
                    rel={isMail ? undefined : "noopener noreferrer"}
                    className="flex items-center gap-2.5 sm:gap-3 px-3 py-2.5 sm:px-4 sm:py-3.5 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500 shadow-sm hover:-translate-y-0.5 transition-all"
                  >
                    {renderSocialIcon(social.platform)}
                    <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {social.label}
                    </span>
                  </a>
                );
              })}
            </div>
          )}

          {profile && profile.managedDomains.length > 0 && (
            <div className="p-4 sm:p-5 rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                <Server className="w-4 h-4 text-blue-500" />
                <span>Infrastruktur &amp; Domain Produksi yang Dikelola</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {profile.managedDomains.map((dom) => (
                  <a
                    key={dom.name}
                    href={dom.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/50 text-xs font-mono text-slate-700 dark:text-slate-300 transition-colors"
                  >
                    <Globe className="w-3 h-3 text-blue-500" />
                    {dom.name}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Turnstile-Protected Executive Inquiry Form */}
        <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-8 shadow-xl">
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-1">
            Kirim Pesan Langsung
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-5 sm:mb-6">
            Silakan isi formulir di bawah ini untuk kebutuhan rekrutmen, kerja sama, atau konsultasi proyek.
          </p>

          <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label
                  htmlFor="contact-name"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5"
                >
                  Nama Lengkap *
                </label>
                <input
                  id="contact-name"
                  required
                  minLength={2}
                  maxLength={120}
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Nama Anda"
                  className="w-full px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
              </div>
              <div>
                <label
                  htmlFor="contact-email"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5"
                >
                  Email Kerja / Bisnis *
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  maxLength={255}
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  placeholder="nama@perusahaan.com"
                  className="w-full px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label
                  htmlFor="contact-company"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5"
                >
                  Perusahaan / Organisasi
                </label>
                <input
                  id="contact-company"
                  maxLength={160}
                  value={companyOrOrg}
                  onChange={(e) => setCompanyOrOrg(e.target.value)}
                  placeholder="Nama Perusahaan / Tim HR"
                  className="w-full px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                />
              </div>
              <div>
                <label
                  htmlFor="contact-inquiry-type"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5"
                >
                  Tujuan Menghubungi *
                </label>
                <select
                  id="contact-inquiry-type"
                  value={inquiryType}
                  onChange={(e) =>
                    setInquiryType(
                      e.target.value as "HIRING_HR" | "PROJECT_PACKAGE" | "CONSULTATION",
                    )
                  }
                  className="w-full px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                >
                  <option value="HIRING_HR">Rekrutmen / Tawaran Kerja (HR)</option>
                  <option value="PROJECT_PACKAGE">Pemesanan Paket Aplikasi / ERP</option>
                  <option value="CONSULTATION">Konsultasi Teknis &amp; Arsitektur</option>
                </select>
              </div>
            </div>

            {inquiryType === "PROJECT_PACKAGE" && packages.length > 0 && (
              <div>
                <label
                  htmlFor="contact-package-id"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5"
                >
                  Pilih Paket Referensi
                </label>
                <select
                  id="contact-package-id"
                  value={packageId}
                  onChange={(e) => setPackageId(e.target.value)}
                  className="w-full px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                >
                  <option value="">-- Pilih Paket Layanan --</option>
                  {packages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.priceLabel})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label
                htmlFor="contact-message"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Detail Pesan / Deskripsi Posisi / Kebutuhan Sistem *
              </label>
              <textarea
                id="contact-message"
                required
                minLength={10}
                maxLength={2500}
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ceritakan posisi yang ditawarkan atau kebutuhan sistem yang ingin dibangun..."
                className="w-full px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
              />
            </div>

            <TurnstileWidget
              action="public_inquiry"
              onVerify={handleTurnstile}
              resetSignal={resetCounter}
            />

            <button
              type="submit"
              disabled={submitting || !turnstileToken}
              className="w-full py-3.5 px-6 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 transition-all cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Mengirim Pesan...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Kirim Pesan Sekarang</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
