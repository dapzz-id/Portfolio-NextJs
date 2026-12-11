import { Plus, Trash2 } from "lucide-react";
import type { ManagedDomainItem } from "@/src/db/schema";
import { adminCard } from "./AdminSectionHeader";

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
    <fieldset disabled={disabled} className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold">Infrastruktur &amp; Domain Produksi</h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">Domain tampil di bagian Kontak.</p>
        </div>
        <button
          type="button"
          disabled={domains.length >= 20}
          onClick={() => {
            const key = crypto.randomUUID();
            onChange([...domains, { key, name: "", url: "" }]);
            requestAnimationFrame(() => document.getElementById(`domain-name-${key}`)?.focus());
          }}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold hover:bg-slate-100 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 cursor-pointer"
        >
          <Plus className="size-4" /> Tambah Domain
        </button>
      </div>
      {domains.length === 0 && <p className={`${adminCard} text-sm text-slate-600 dark:text-slate-400`}>Belum ada domain.</p>}
      <div className="grid gap-3 sm:grid-cols-2">
      {domains.map((domain, index) => (
        <div key={domain.key} className={`${adminCard} grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3`}>
          <label className="col-span-full min-w-0 text-xs font-semibold">
            Nama tampilan
            <input id={`domain-name-${domain.key}`} className={`${inputClass} scroll-mt-60`} maxLength={120} value={domain.name}
              onChange={(event) => updateDomain(domain.key, { name: event.target.value })} />
          </label>
          <label className="min-w-0 text-xs font-semibold">
            URL domain
            <input className={inputClass} maxLength={255} value={domain.url} placeholder="https://contoh.id"
              onChange={(event) => updateDomain(domain.key, { url: event.target.value })} />
          </label>
          <button type="button" aria-label={`Hapus domain ${index + 1}`}
            className="grid size-10 place-items-center rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
            onClick={() => onChange(domains.filter((item) => item.key !== domain.key))}>
            <Trash2 className="size-4" />
          </button>
        </div>
      ))}
      </div>
    </fieldset>
  );
}
