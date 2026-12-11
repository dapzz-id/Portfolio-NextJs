"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, ImagePlus, Trash2 } from "lucide-react";
import { serviceSeoLimits, type ServiceSeoOverrides } from "@/src/lib/service-seo";
import { AdminSectionHeader, adminCard, adminPrimaryAction } from "./AdminSectionHeader";

interface ServiceSeoEditorProps {
  packageId: string | null;
  label: string;
  path: string;
  canonical: string;
  defaults: { title: string; description: string };
  initialSettings: ServiceSeoOverrides | null;
  imageBusy: boolean;
  onPickImage: (file: File, onUploaded: (url: string) => void) => void;
  onClose: () => void;
}

const fields = [
  { name: "title", label: "Judul SEO" },
  { name: "description", label: "Deskripsi meta" },
] as const;

export function ServiceSeoEditor({
  packageId, label, path, canonical, defaults, initialSettings, imageBusy, onPickImage, onClose,
}: ServiceSeoEditorProps) {
  const router = useRouter();
  const [draft, setDraft] = useState({
    title: initialSettings?.title ?? "",
    description: initialSettings?.description ?? "",
    imageUrl: initialSettings?.imageUrl ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const exceedsLimit = fields.some(({ name }) => draft[name].trim().length > serviceSeoLimits[name]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || imageBusy || exceedsLimit) return;
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/service-seo", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageId, ...draft }),
      });
      const result = (await response.json()) as { ok: boolean; error?: string };
      if (!response.ok || !result.ok) {
        setMessage({ error: true, text: result.error ?? "Pengaturan SEO gagal disimpan." });
        return;
      }
      setMessage({ error: false, text: "Pengaturan SEO tersimpan." });
      router.refresh();
    } catch {
      setMessage({ error: true, text: "Tidak dapat terhubung ke server. Coba simpan lagi." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4">
      <AdminSectionHeader title={`SEO Settings · ${label}`} back={{ onClick: onClose, disabled: busy || imageBusy }} />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <form onSubmit={save} className={adminCard}>
          <fieldset disabled={busy || imageBusy} className="min-w-0 space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Kosongkan kolom untuk memakai pengaturan bawaan. Judul dan deskripsi ini juga digunakan saat tautan dibagikan.
            </p>
            {fields.map(({ name, label: fieldLabel }) => {
              const id = `service-seo-${name}`;
              const limit = serviceSeoLimits[name];
              const count = draft[name].trim().length;
              const over = count > limit;
              const input = {
                id,
                name,
                value: draft[name],
                placeholder: defaults[name],
                "aria-invalid": over,
                "aria-describedby": `${id}-count`,
                onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
                  const value = event.target.value;
                  setDraft((previous) => ({ ...previous, [name]: value }));
                  setMessage(null);
                },
                className: `mt-1 w-full rounded-lg border bg-slate-50 px-3 py-2.5 text-sm dark:bg-slate-950 ${
                  over ? "border-rose-500" : "border-slate-200 dark:border-slate-800"
                }`,
              };

              return (
                <div key={name}>
                  <label htmlFor={id} className="block text-sm font-semibold">{fieldLabel}</label>
                  {name === "description" ? <textarea {...input} rows={4} /> : <input {...input} />}
                  <p id={`${id}-count`} className={`mt-1 text-xs ${
                    over ? "text-rose-700 dark:text-rose-400" : "text-slate-600 dark:text-slate-400"
                  }`}>
                    {count}/{limit} karakter{over ? ` · Kurangi ${count - limit} karakter.` : ""}
                  </p>
                </div>
              );
            })}
            <div className="space-y-2">
              <p className="text-sm font-semibold">Gambar saat dibagikan</p>
              {draft.imageUrl ? (
                <ShareImagePreview key={draft.imageUrl} url={draft.imageUrl} />
              ) : (
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Menggunakan gambar bawaan. Pilih JPG, PNG, atau WebP untuk menggantinya.
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-semibold hover:bg-slate-50 focus-within:outline-2 focus-within:outline-blue-600 dark:border-slate-700 dark:hover:bg-slate-800">
                  <ImagePlus className="size-4" aria-hidden="true" />
                  {imageBusy ? "Memproses gambar..." : draft.imageUrl ? "Ganti dan potong gambar" : "Pilih dan potong gambar"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (!file) return;
                      onPickImage(file, (url) => {
                        setDraft((previous) => ({ ...previous, imageUrl: url }));
                        setMessage(null);
                      });
                    }}
                  />
                </label>
                {draft.imageUrl && (
                  <button type="button" className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-semibold text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
                    onClick={() => {
                      setDraft((previous) => ({ ...previous, imageUrl: "" }));
                      setMessage(null);
                    }}>
                    <Trash2 className="size-4" aria-hidden="true" /> Gunakan gambar bawaan
                  </button>
                )}
              </div>
            </div>
            {message && (
              <p role={message.error ? "alert" : "status"} className={`text-sm ${
                message.error ? "text-rose-700 dark:text-rose-400" : "text-emerald-700 dark:text-emerald-400"
              }`}>{message.text}</p>
            )}
            <div className="flex justify-end border-t border-slate-200 pt-3 dark:border-slate-800">
              <button type="submit" disabled={busy || imageBusy || exceedsLimit} className={adminPrimaryAction}>
                {busy ? "Menyimpan..." : "Simpan SEO"}
              </button>
            </div>
          </fieldset>
        </form>
        <aside className={`${adminCard} space-y-3`} aria-label="Pratinjau SEO">
          <h3 className="text-sm font-bold">Pratinjau cuplikan pencarian</h3>
          <a href={path} target="_blank" rel="noopener noreferrer"
            className="inline-flex max-w-full items-center gap-1.5 text-xs text-slate-600 hover:underline dark:text-slate-400">
            <span className="break-all">{canonical}</span>
            <ExternalLink className="size-3.5 shrink-0" />
          </a>
          <p className="break-words text-lg font-semibold text-blue-700 dark:text-blue-300">
            {draft.title.trim() || defaults.title} | Kadavi Raditya Alvino
          </p>
          <p className="break-words text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {draft.description.trim() || defaults.description}
          </p>
        </aside>
      </div>
    </section>
  );
}

function ShareImagePreview({ url }: { url: string }) {
  const [unavailable, setUnavailable] = useState(false);

  if (unavailable) {
    return <p className="text-xs text-slate-600 dark:text-slate-400">Gambar sudah dipilih. Pratinjau belum bisa ditampilkan.</p>;
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element -- R2 images are already optimized on upload. */
    <img src={url} alt="Pratinjau gambar saat dibagikan" onError={() => setUnavailable(true)}
      className="aspect-[40/21] w-full max-w-xs rounded-lg border border-slate-200 bg-slate-50 object-contain dark:border-slate-800 dark:bg-slate-950" />
  );
}
