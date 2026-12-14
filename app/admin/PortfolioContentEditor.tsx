"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ImageIcon, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { showConfirmDelete, showErrorAlert, showSuccessAlert } from "@/app/lib/swal";
import type { educations, techStacks, workExperiences } from "@/src/db/schema";
import {
  EMPLOYMENT_TYPE_LABELS,
  employmentTypes,
  type EmploymentType,
} from "@/src/lib/experience-options";
import type { AuthenticatedAdminContext } from "@/src/lib/security/auth";
import { stackBadgeTones, stackGradientOptions } from "@/src/lib/stack-options";
import { AdminSectionHeader, adminCard, adminCardGrid, adminPrimaryAction } from "./AdminSectionHeader";

type Education = typeof educations.$inferSelect;
type TechStack = typeof techStacks.$inferSelect;
type WorkExperience = typeof workExperiences.$inferSelect;
type Section = "education" | "tech-stack" | "experience";
type EditorProps<Item> = {
  items: Item[];
  actor: AuthenticatedAdminContext;
  imageBusy?: boolean;
  onPickLogo?: (file: File, onUploaded: (url: string) => void) => void;
};

const inputClass = "mt-1 w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-normal text-sm";
const labelClass = "block text-xs font-semibold";
const secondaryButtonClass = "inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-sm font-semibold cursor-pointer disabled:opacity-50";

function LogoUploadField({
  label,
  initialUrl,
  imageBusy,
  onPickLogo,
}: {
  label: string;
  initialUrl?: string | null;
  imageBusy?: boolean;
  onPickLogo?: (file: File, onUploaded: (url: string) => void) => void;
}) {
  const [logoUrl, setLogoUrl] = useState(initialUrl ?? "");

  return (
    <div className="sm:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5">
      <input type="hidden" name="logoUrl" value={logoUrl} />
      <p className={labelClass}>{label}</p>
      <div className="mt-2.5 flex flex-wrap items-center gap-3.5">
        <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <ImageIcon className="size-5 text-slate-400" />
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <label
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                imageBusy || !onPickLogo
                  ? "cursor-not-allowed bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-500"
                  : "cursor-pointer bg-blue-600 text-white hover:bg-blue-700"
              }`}
            >
              <Upload className="size-3.5" />
              {imageBusy ? "Mengunggah..." : logoUrl ? "Ganti Ikon" : "Upload Ikon"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                disabled={imageBusy || !onPickLogo}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file && onPickLogo) {
                    onPickLogo(file, (url) => setLogoUrl(url));
                  }
                }}
              />
            </label>
            {logoUrl && (
              <button
                type="button"
                disabled={imageBusy}
                onClick={() => setLogoUrl("")}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="size-3.5" />
                Hapus Ikon
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Format JPG/PNG/WebP rasio 1:1 (otomatis dipotong rapi &amp; dikompresi).
          </p>
        </div>
      </div>
    </div>
  );
}

interface ContentEditorProps<Item> extends EditorProps<Item> {
  section: Section;
  heading: string;
  singular: string;
  visibleLimit: number;
  itemTitle: (item: Item) => string;
  itemDetail: (item: Item) => string;
  itemLogo?: (item: Item) => string | null | undefined;
  fields: (item: Item | undefined) => ReactNode;
  readFields: (form: FormData) => object;
}

function ContentEditor<Item extends { id: string; createdById: string; sortOrder: number }>({
  section, heading, singular, visibleLimit, items, actor, itemTitle, itemDetail, itemLogo, fields, readFields,
}: ContentEditorProps<Item>) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const selected = items.find((item) => item.id === selectedId);
  const canEdit = (item: Item) => actor.role === "SUPER_ADMIN" || item.createdById === actor.userId;
  const nextOrder = Math.min(9999, Math.max(-1, ...items.map((item) => item.sortOrder)) + 1);

  function showEditor(id: string | null) {
    setSelectedId(id);
    window.scrollTo({ top: 0, behavior: "instant" });
    requestAnimationFrame(() => document.getElementById("admin-section-heading")?.focus({ preventScroll: true }));
  }

  async function mutate(payload: object, title: string, closeEditor: boolean) {
    setBusy(true);
    try {
      const response = await fetch("/api/admin/portfolio-content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { ok: boolean; error?: string };
      if (!response.ok || !result.ok) {
        await showErrorAlert("Perubahan Gagal", result.error ?? "Perubahan belum tersimpan.");
        return;
      }

      if (closeEditor) {
        showEditor(null);
      }
      router.refresh();
      await showSuccessAlert(title);
    } catch {
      await showErrorAlert("Koneksi Bermasalah", "Tidak dapat terhubung ke server.");
    } finally {
      setBusy(false);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void mutate({
      action: `save-${section}`,
      id: selected?.id,
      data: { ...readFields(form), sortOrder: Number(form.get("sortOrder")) },
    }, `${singular} Tersimpan`, true);
  }

  async function remove(item: Item) {
    if (await showConfirmDelete(itemTitle(item))) {
      await mutate({ action: "delete", section, id: item.id }, `${singular} Dihapus`, item.id === selectedId);
    }
  }

  if (selectedId === "" || selected) {
    return (
      <section className="space-y-4">
        <AdminSectionHeader title={`${selected ? "Edit" : "Tambah"} ${singular}`}
          back={{ onClick: () => showEditor(null), disabled: busy }} />
        <form key={selectedId} className={adminCard} onSubmit={save}>
          <fieldset disabled={busy} className="min-w-0 space-y-4 sm:grid sm:grid-cols-2 sm:gap-4 sm:space-y-0">
            {fields(selected)}
            <label className={labelClass}>
              Urutan tampil (awal → lanjutan)
              <input type="number" name="sortOrder" min={0} max={9999} required
                defaultValue={selected?.sortOrder ?? nextOrder} className={inputClass} />
              <span className="mt-1 block text-[11px] font-normal text-slate-500 dark:text-slate-400">
                Angka kecil muncul lebih dulu di alur perjalanan (misal: 0 → 1 → 2).
              </span>
            </label>
            <div className="sticky bottom-0 flex flex-wrap justify-end gap-2 border-t border-slate-200 bg-white py-3 sm:col-span-2 dark:border-slate-800 dark:bg-slate-900">
              <button type="button" className={secondaryButtonClass} onClick={() => showEditor(null)}>Batal</button>
              <button type="submit" className={adminPrimaryAction}>
                {busy ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </fieldset>
        </form>
      </section>
    );
  }

  return (
      <section className="space-y-4">
        <AdminSectionHeader title={heading} count={items.length}
          add={{ label: `Tambah ${singular}`, disabled: busy, onClick: () => showEditor("") }} />
        {items.length >= visibleLimit && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Situs publik menampilkan {visibleLimit} entri pertama berdasarkan urutan tampil.
          </p>
        )}
        {items.length === 0 && <p className={`${adminCard} text-sm text-slate-600 dark:text-slate-400`}>Belum ada entri.</p>}
        <ul className={adminCardGrid}>
          {items.map((item) => {
            const logoUrl = itemLogo?.(item);
            return (
            <li key={item.id} className={`${adminCard} flex flex-col gap-3`}>
              <div className="flex items-start gap-3 min-w-0">
                {logoUrl && (
                  <div className="size-10 shrink-0 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={logoUrl} alt="" className="h-full w-full object-cover" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold break-words">{itemTitle(item)}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 break-words">{itemDetail(item)}</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Urutan {item.sortOrder}</p>
                </div>
              </div>
              {canEdit(item) && (
                <div className="mt-auto flex gap-1 border-t border-slate-100 pt-2 dark:border-slate-800">
                  <button type="button" aria-label={`Edit ${itemTitle(item)}`} disabled={busy}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950/50 cursor-pointer disabled:opacity-50"
                    onClick={() => showEditor(item.id)}>
                    <Pencil className="size-4" />
                    Edit
                  </button>
                  <button type="button" aria-label={`Hapus ${itemTitle(item)}`} disabled={busy}
                    className="ml-auto grid size-10 place-items-center rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer disabled:opacity-50"
                    onClick={() => void remove(item)}>
                    <Trash2 className="size-4" />
                  </button>
                </div>
              )}
            </li>
            );
          })}
        </ul>
      </section>
  );
}

export function EducationEditor(props: EditorProps<Education>) {
  return (
    <ContentEditor {...props} section="education" heading="Riwayat Pendidikan" singular="Pendidikan"
      visibleLimit={12} itemTitle={(item) => item.institution}
      itemDetail={(item) => `${item.highlight} • ${item.period}${item.isCurrent ? " • Sedang Ditempuh" : ""}`}
      itemLogo={(item) => item.logoUrl}
      fields={(item) => (
        <>
          <LogoUploadField
            label="Ikon / Logo Sekolah atau Universitas (opsional)"
            initialUrl={item?.logoUrl}
            imageBusy={props.imageBusy}
            onPickLogo={props.onPickLogo}
          />
          <label className={labelClass}>
            Institusi
            <input name="institution" required minLength={3} maxLength={180}
              defaultValue={item?.institution} className={inputClass} />
          </label>
          <label className={labelClass}>
            Program / lokasi
            <input name="highlight" required minLength={3} maxLength={160}
              defaultValue={item?.highlight} className={inputClass} />
          </label>
          <label className={labelClass}>
            Periode atau predikat
            <input name="period" required minLength={2} maxLength={60}
              defaultValue={item?.period} className={inputClass} />
          </label>
          <label className="flex items-center gap-2.5 pt-1 text-xs font-semibold sm:col-span-2 cursor-pointer">
            <input
              type="checkbox"
              name="isCurrent"
              defaultChecked={item?.isCurrent ?? false}
              className="size-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            Masih aktif menempuh pendidikan di sini
          </label>
          <label className={`${labelClass} sm:col-span-2`}>
            Deskripsi
            <textarea name="description" required minLength={10} maxLength={1500} rows={4}
              defaultValue={item?.description} className={inputClass} />
          </label>
        </>
      )}
      readFields={(form) => {
        const logoUrlRaw = String(form.get("logoUrl") ?? "").trim();
        return {
          institution: form.get("institution"),
          highlight: form.get("highlight"),
          period: form.get("period"),
          isCurrent: form.get("isCurrent") === "on",
          logoUrl: logoUrlRaw || null,
          description: form.get("description"),
        };
      }}
    />
  );
}

function StackFields({ item }: { item?: TechStack }) {
  const [badges, setBadges] = useState(() =>
    (item?.items.length ? item.items : [{ name: "", tone: "blue" as const }])
      .map((badge, index) => ({ ...badge, key: String(index) })),
  );
  const gradient = item?.gradient ?? stackGradientOptions[0].value;
  const knownGradient = stackGradientOptions.some((option) => option.value === gradient);

  return (
    <>
      <label className={labelClass}>
        Judul kartu
        <input name="title" required minLength={2} maxLength={120} defaultValue={item?.title} className={inputClass} />
      </label>
      <label className={labelClass}>
        Deskripsi
        <textarea name="description" required minLength={5} maxLength={800} rows={4}
          defaultValue={item?.description} className={inputClass} />
      </label>
      <label className={labelClass}>
        Gradien kartu
        <select name="gradient" defaultValue={knownGradient ? gradient : ""} className={inputClass}>
          {!knownGradient && <option value="">Pertahankan gradien saat ini</option>}
          {stackGradientOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </label>
      <div className="min-w-0 space-y-2.5 sm:col-span-2">
        <h4 className="text-sm font-semibold">Badge Teknologi</h4>
        {badges.map((badge, index) => (
          <div key={badge.key} className="flex items-end gap-2">
            <label className={`${labelClass} min-w-0 flex-1`}>
              Nama
              <input aria-label={`Nama badge ${index + 1}`} name="badgeName" required maxLength={60}
                defaultValue={badge.name} className={inputClass} />
            </label>
            <label className={labelClass}>
              Warna
              <select aria-label={`Warna badge ${index + 1}`} name="badgeTone" defaultValue={badge.tone} className={inputClass}>
                {stackBadgeTones.map((tone) => <option key={tone} value={tone}>{tone}</option>)}
              </select>
            </label>
            <button type="button" disabled={badges.length === 1} aria-label={`Hapus badge ${index + 1}`}
              className="p-2.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer disabled:opacity-50"
              onClick={() => setBadges(badges.filter((entry) => entry.key !== badge.key))}>
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
        <button type="button" disabled={badges.length >= 20} className={secondaryButtonClass}
          onClick={() => setBadges([...badges, { key: crypto.randomUUID(), name: "", tone: "blue" }])}>
          <Plus className="size-4" /> Tambah Badge
        </button>
      </div>
    </>
  );
}

export function TechStackEditor(props: EditorProps<TechStack>) {
  return (
    <ContentEditor {...props} section="tech-stack" heading="Arsitektur & Tech Stack Produksi" singular="Tech Stack"
      visibleLimit={20} itemTitle={(item) => item.title} itemDetail={(item) => item.items.map((badge) => badge.name).join(", ")}
      fields={(item) => <StackFields item={item} />}
      readFields={(form) => {
        const tones = form.getAll("badgeTone");
        return {
          title: form.get("title"),
          description: form.get("description"),
          gradient: form.get("gradient") || undefined,
          items: form.getAll("badgeName").map((name, index) => ({ name, tone: tones[index] })),
        };
      }}
    />
  );
}

export function ExperienceEditor(props: EditorProps<WorkExperience>) {
  return (
    <ContentEditor
      {...props}
      section="experience"
      heading="Pengalaman Kerja"
      singular="Pengalaman Kerja"
      visibleLimit={24}
      itemTitle={(item) => `${item.roleTitle} — ${item.companyName}`}
      itemDetail={(item) =>
        `${EMPLOYMENT_TYPE_LABELS[item.employmentType as EmploymentType] ?? item.employmentType} • ${item.period} • ${item.location}`
      }
      itemLogo={(item) => item.logoUrl}
      fields={(item) => (
        <>
          <LogoUploadField
            label="Ikon / Logo Perusahaan (opsional)"
            initialUrl={item?.logoUrl}
            imageBusy={props.imageBusy}
            onPickLogo={props.onPickLogo}
          />
          <label className={labelClass}>
            Posisi / Jabatan
            <input
              name="roleTitle"
              required
              minLength={2}
              maxLength={160}
              placeholder="Contoh: Full-Stack Software Engineer"
              defaultValue={item?.roleTitle}
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Perusahaan / Organisasi
            <input
              name="companyName"
              required
              minLength={2}
              maxLength={160}
              placeholder="Contoh: PT Teknologi Nusantara"
              defaultValue={item?.companyName}
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Jenis Pekerjaan
            <select
              name="employmentType"
              defaultValue={item?.employmentType ?? "FULL_TIME"}
              className={inputClass}
            >
              {employmentTypes.map((type) => (
                <option key={type} value={type}>
                  {EMPLOYMENT_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            Lokasi &amp; Mode Kerja
            <input
              name="location"
              required
              minLength={2}
              maxLength={140}
              placeholder="Contoh: Jakarta • Hybrid / Remote"
              defaultValue={item?.location}
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Periode Kerja
            <input
              name="period"
              required
              minLength={2}
              maxLength={80}
              placeholder="Contoh: Jan 2025 – Sekarang"
              defaultValue={item?.period}
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Website Perusahaan (opsional)
            <input
              name="companyUrl"
              type="url"
              maxLength={512}
              placeholder="https://..."
              defaultValue={item?.companyUrl ?? ""}
              className={inputClass}
            />
          </label>
          <label className="flex items-center gap-2.5 pt-1 text-xs font-semibold sm:col-span-2 cursor-pointer">
            <input
              type="checkbox"
              name="isCurrent"
              defaultChecked={item?.isCurrent ?? false}
              className="size-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            Masih aktif bekerja di posisi ini
          </label>
          <label className={`${labelClass} sm:col-span-2`}>
            Ringkasan Peran &amp; Tanggung Jawab
            <textarea
              name="summary"
              required
              minLength={10}
              maxLength={2000}
              rows={3}
              placeholder="Jelaskan tanggung jawab utama dan skala sistem yang ditangani..."
              defaultValue={item?.summary}
              className={inputClass}
            />
          </label>
          <label className={`${labelClass} sm:col-span-2`}>
            Poin Pencapaian / Kontribusi Utama (opsional, satu baris per poin)
            <textarea
              name="highlights"
              rows={4}
              placeholder={"Contoh:\nMemangkas waktu proses absensi hingga 70%\nMerancang arsitektur API dengan RBAC dan audit log"}
              defaultValue={item?.highlights.join("\n") ?? ""}
              className={inputClass}
            />
          </label>
          <label className={`${labelClass} sm:col-span-2`}>
            Teknologi yang Digunakan (opsional, pisahkan dengan koma)
            <input
              name="techStack"
              placeholder="Contoh: Next.js, Go, PostgreSQL, Redis, Nginx"
              defaultValue={item?.techStack.join(", ") ?? ""}
              className={inputClass}
            />
          </label>
        </>
      )}
      readFields={(form) => {
        const companyUrlRaw = String(form.get("companyUrl") ?? "").trim();
        const logoUrlRaw = String(form.get("logoUrl") ?? "").trim();
        const highlightsRaw = String(form.get("highlights") ?? "");
        const techStackRaw = String(form.get("techStack") ?? "");
        return {
          roleTitle: form.get("roleTitle"),
          companyName: form.get("companyName"),
          employmentType: form.get("employmentType"),
          location: form.get("location"),
          period: form.get("period"),
          isCurrent: form.get("isCurrent") === "on",
          summary: form.get("summary"),
          highlights: highlightsRaw
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean),
          techStack: techStackRaw
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean),
          companyUrl: companyUrlRaw || null,
          logoUrl: logoUrlRaw || null,
        };
      }}
    />
  );
}
