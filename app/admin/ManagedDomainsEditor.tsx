import { Plus, Trash2 } from "lucide-react";
import type { ManagedDomainItem } from "@/src/db/schema";

export type ManagedDomainDraft = ManagedDomainItem & { key: string };

interface ManagedDomainsEditorProps {
  domains: ManagedDomainDraft[];
  disabled: boolean;
  onChange: (domains: ManagedDomainDraft[]) => void;
}

const inputClass = "mt-1 w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800";

export function ManagedDomainsEditor({ domains, disabled, onChange }: ManagedDomainsEditorProps) {
  function updateDomain(key: string, fields: Partial<ManagedDomainItem>) {
    onChange(domains.map((domain) => domain.key === key ? { ...domain, ...fields } : domain));
  }

  return (
    <fieldset disabled={disabled} className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
      <h3 className="text-base font-bold">Infrastruktur &amp; Domain Produksi</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Domain tampil di bagian Kontak. Klik Simpan Perubahan Profil untuk menerapkan perubahan.
      </p>
      {domains.map((domain, index) => (
        <div key={domain.key} className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 p-3">
          <label className="min-w-36 flex-1 text-xs font-semibold">
            Nama tampilan
            <input className={inputClass} maxLength={120} value={domain.name}
              onChange={(event) => updateDomain(domain.key, { name: event.target.value })} />
          </label>
          <label className="min-w-48 flex-1 text-xs font-semibold">
            URL domain
            <input className={inputClass} maxLength={255} value={domain.url} placeholder="https://contoh.id"
              onChange={(event) => updateDomain(domain.key, { url: event.target.value })} />
          </label>
          <button type="button" aria-label={`Hapus domain ${index + 1}`}
            className="p-2.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
            onClick={() => onChange(domains.filter((item) => item.key !== domain.key))}>
            <Trash2 className="size-4" />
          </button>
        </div>
      ))}
      <button
        type="button"
        disabled={domains.length >= 20}
        onClick={() => onChange([...domains, { key: crypto.randomUUID(), name: "", url: "" }])}
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold cursor-pointer disabled:opacity-50"
      >
        <Plus className="size-4" /> Tambah Domain
      </button>
    </fieldset>
  );
}
