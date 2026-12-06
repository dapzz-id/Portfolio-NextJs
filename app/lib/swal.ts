"use client";

function getSwalTheme() {
  const isDark =
    typeof document !== "undefined" && document.documentElement.classList.contains("dark");
  return isDark
    ? {
        background: "#0f172a",
        color: "#f8fafc",
      }
    : {
        background: "#ffffff",
        color: "#0f172a",
      };
}

async function getSwal() {
  const mod = await import("sweetalert2");
  return mod.default;
}

export async function showSuccessAlert(title: string, text?: string): Promise<void> {
  const Swal = await getSwal();
  const theme = getSwalTheme();
  await Swal.fire({
    icon: "success",
    title,
    text,
    confirmButtonText: "OK",
    confirmButtonColor: "#2563eb",
    timer: 2600,
    timerProgressBar: true,
    ...theme,
  });
}

export async function showErrorAlert(title: string, text?: string): Promise<void> {
  const Swal = await getSwal();
  const theme = getSwalTheme();
  await Swal.fire({
    icon: "error",
    title,
    text,
    confirmButtonText: "Mengerti",
    confirmButtonColor: "#e11d48",
    ...theme,
  });
}

export async function showConfirmDelete(itemName: string): Promise<boolean> {
  const Swal = await getSwal();
  const theme = getSwalTheme();
  const result = await Swal.fire({
    icon: "warning",
    title: "Hapus Data?",
    text: `Apakah Anda yakin ingin menghapus "${itemName}"? Data yang dihapus tidak dapat dikembalikan.`,
    showCancelButton: true,
    confirmButtonText: "Ya, Hapus",
    cancelButtonText: "Batal",
    confirmButtonColor: "#e11d48",
    cancelButtonColor: "#64748b",
    reverseButtons: true,
    ...theme,
  });
  return result.isConfirmed;
}
