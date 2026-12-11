import { projectFieldLabels, type ProjectFieldName } from "@/src/lib/project-validation";

interface ProjectTextFieldProps {
  field: Exclude<ProjectFieldName, "status">;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  required?: boolean;
  rows?: number;
  characterLimit?: number;
}

export function ProjectTextField({
  field, value, onChange, placeholder, error, required, rows, characterLimit,
}: ProjectTextFieldProps) {
  const id = `project-${field}`;
  const length = value.trim().length;
  const isOverLimit = characterLimit !== undefined && length > characterLimit;
  const props = {
    id,
    name: field,
    value,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(event.target.value),
    placeholder,
    required,
    "aria-invalid": Boolean(error || isOverLimit),
    "aria-describedby": [
      characterLimit !== undefined ? `${id}-count` : null,
      error ? `${id}-error` : null,
    ].filter(Boolean).join(" ") || undefined,
    className: `w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border ${
      error || isOverLimit ? "border-rose-500" : "border-slate-200 dark:border-slate-800"
    }`,
  };

  return (
    <div className="min-w-0 space-y-1">
      <label htmlFor={id} className="block text-xs font-semibold">
        {projectFieldLabels[field]}{required ? " *" : ""}
      </label>
      {rows ? <textarea {...props} rows={rows} /> : <input {...props} />}
      {characterLimit !== undefined && (
        <p id={`${id}-count`} className={`text-xs ${isOverLimit ? "text-rose-600 dark:text-rose-400" : "text-slate-500 dark:text-slate-400"}`}>
          {length}/{characterLimit} karakter
        </p>
      )}
      {error && <p id={`${id}-error`} className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  );
}
