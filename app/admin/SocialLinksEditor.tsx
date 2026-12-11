import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { SocialLinkItem } from "@/src/db/schema";
import { adminCard, adminCardGrid } from "./AdminSectionHeader";

const platforms = [
  { value: "github", label: "GitHub" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "email", label: "Email" },
  { value: "instagram", label: "Instagram" },
  { value: "x", label: "X (Twitter)" },
  { value: "tiktok", label: "TikTok" },
];

export type SocialLinkDraft = SocialLinkItem & { key: string };

interface SocialLinksEditorProps {
  links: SocialLinkDraft[];
  disabled: boolean;
  onChange: (links: SocialLinkDraft[]) => void;
}

const inputClass = "w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800";
const actionClass = "p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-40";

export function SocialLinksEditor({ links, disabled, onChange }: SocialLinksEditorProps) {
  function updateLink(key: string, fields: Partial<SocialLinkItem>) {
    onChange(links.map((link) => link.key === key ? { ...link, ...fields } : link));
  }

  function moveLink(index: number, offset: number) {
    const next = [...links];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    onChange(next);
  }

  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold">Tautan Sosial</h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Tautan mengikuti urutan di bawah. Gunakan mailto: untuk tautan email.
          </p>
        </div>
        <button
          type="button"
          disabled={links.length >= 12}
          onClick={() => {
            const key = crypto.randomUUID();
            onChange([...links, { key, platform: "github", label: "", url: "" }]);
            requestAnimationFrame(() => document.getElementById(`social-label-${key}`)?.focus());
          }}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold hover:bg-slate-100 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 cursor-pointer"
        >
          <Plus className="size-4" /> Tambah Tautan
        </button>
      </div>
      {links.length === 0 && <p className={`${adminCard} text-sm text-slate-600 dark:text-slate-400`}>Belum ada tautan sosial.</p>}
      <div className={adminCardGrid}>
      {links.map((link, index) => (
        <div key={link.key} className={`${adminCard} space-y-3`}>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold">
              Platform
              <select className={`mt-1 ${inputClass}`} value={link.platform} onChange={(event) => updateLink(link.key, { platform: event.target.value })}>
                {!platforms.some((platform) => platform.value === link.platform) && (
                  <option value={link.platform}>{link.platform}</option>
                )}
                {platforms.map((platform) => <option key={platform.value} value={platform.value}>{platform.label}</option>)}
              </select>
            </label>
            <label className="block text-xs font-semibold">
              Label tombol
              <input id={`social-label-${link.key}`} className={`mt-1 scroll-mt-60 ${inputClass}`} maxLength={60} value={link.label}
                onChange={(event) => updateLink(link.key, { label: event.target.value })} />
            </label>
          </div>
          <label className="block text-xs font-semibold">
            Alamat tautan
            <input className={`mt-1 ${inputClass}`} maxLength={512} value={link.url}
              placeholder={link.platform === "email" ? "mailto:nama@domain.id" : "https://..."}
              onChange={(event) => updateLink(link.key, { url: event.target.value })} />
          </label>
          <div className="flex gap-1">
            <button type="button" className={actionClass} disabled={index === 0}
              aria-label={`Naikkan tautan ${index + 1}`} onClick={() => moveLink(index, -1)}>
              <ArrowUp className="size-4" />
            </button>
            <button type="button" className={actionClass} disabled={index === links.length - 1}
              aria-label={`Turunkan tautan ${index + 1}`} onClick={() => moveLink(index, 1)}>
              <ArrowDown className="size-4" />
            </button>
            <button type="button" className={`${actionClass} text-rose-600 dark:text-rose-400`}
              aria-label={`Hapus tautan ${index + 1}`}
              onClick={() => onChange(links.filter((item) => item.key !== link.key))}>
              <Trash2 className="size-4" />
            </button>
          </div>
        </div>
      ))}
      </div>
    </fieldset>
  );
}
