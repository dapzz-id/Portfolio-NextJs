import { ArrowLeft, Plus } from "lucide-react";
import type { ReactNode } from "react";

export const adminPrimaryAction = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer";
export const adminCard = "min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900";
export const adminCardGrid = "grid gap-4 sm:grid-cols-2 xl:grid-cols-3";

interface AdminSectionHeaderProps {
  title: string;
  count?: number;
  add?: { label: string; onClick: () => void; disabled?: boolean };
  back?: { onClick: () => void; disabled?: boolean };
  secondaryAction?: ReactNode;
}

export function AdminSectionHeader({ title, count, add, back, secondaryAction }: AdminSectionHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
      <div className="min-w-0">
        {back && (
          <button type="button" disabled={back.disabled} onClick={back.onClick}
            className="mb-2 inline-flex min-h-9 items-center gap-2 rounded-lg text-sm font-semibold text-slate-600 hover:text-blue-700 disabled:opacity-50 dark:text-slate-300 dark:hover:text-blue-300 cursor-pointer">
            <ArrowLeft className="size-4" /> Kembali ke daftar
          </button>
        )}
        <h2 id="admin-section-heading" tabIndex={-1} className="text-xl font-bold tracking-tight sm:text-2xl">
          {title}
          {count !== undefined && (
            <span className="ml-2 inline-flex rounded-md bg-slate-200/70 px-2 py-0.5 align-middle text-xs font-semibold tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {count}
            </span>
          )}
        </h2>
      </div>
      {(secondaryAction || add) && (
        <div className="flex flex-wrap gap-2">
          {secondaryAction}
          {add && (
            <button type="button" disabled={add.disabled} onClick={add.onClick} className={adminPrimaryAction}>
              <Plus className="size-4" /> {add.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
