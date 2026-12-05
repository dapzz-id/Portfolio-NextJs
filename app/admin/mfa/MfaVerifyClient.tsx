"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2 } from "lucide-react";
import { showErrorAlert, showSuccessAlert } from "@/app/lib/swal";

export default function MfaVerifyClient({ email }: { email: string }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [useRecoveryCode, setUseRecoveryCode] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/admin/mfa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim(),
          useRecoveryCode,
        }),
      });

      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        redirectTo?: string;
      };

      if (!res.ok || !data.ok) {
        await showErrorAlert("Verifikasi Gagal", data.error ?? "Kode verifikasi tidak cocok.");
        return;
      }

      await showSuccessAlert("Verifikasi Berhasil", "Selamat datang kembali di Dashboard Admin.");
      router.push(data.redirectTo ?? "/admin");
      router.refresh();
    } catch {
      await showErrorAlert("Koneksi Bermasalah", "Tidak dapat terhubung ke server. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-12 bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <KeyRound className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Verifikasi 2 Langkah
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-64">
              {email}
            </p>
          </div>
        </div>

        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label
              htmlFor="mfa-code"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5"
            >
              {useRecoveryCode ? "Kode Pemulihan Cadangan" : "Kode 6-Digit Aplikasi Authenticator"}
            </label>
            <input
              id="mfa-code"
              type="text"
              inputMode={useRecoveryCode ? "text" : "numeric"}
              autoComplete="one-time-code"
              required
              maxLength={useRecoveryCode ? 20 : 6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={useRecoveryCode ? "XXXX-XXXX-XXXX" : "123456"}
              className="w-full px-4 py-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center font-mono text-lg tracking-widest text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-sm shadow-lg shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Memeriksa Kode...
              </>
            ) : (
              "Konfirmasi Kode"
            )}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 text-center">
          <button
            type="button"
            onClick={() => {
              setUseRecoveryCode((v) => !v);
              setCode("");
            }}
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
          >
            {useRecoveryCode
              ? "Gunakan kode 6-digit dari aplikasi Authenticator"
              : "Tidak membawa perangkat? Gunakan Kode Cadangan"}
          </button>
        </div>
      </div>
    </main>
  );
}
