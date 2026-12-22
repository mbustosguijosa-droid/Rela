type Err = { code?: string; message: string } | null | undefined;

/** Avisos para quien mantiene la web: van al registro del servidor, nunca a la pantalla. */
export function logTech(where: string, detail: string | Err) {
  if (!detail) return;
  const text = typeof detail === "string" ? detail : `${detail.code ?? ""} ${detail.message}`.trim();
  const missing = typeof detail !== "string" && isMissingTable(detail) ? " · Falta ejecutar en Supabase un archivo de la carpeta supabase/ (la página /estado dice cuál)." : "";
  console.error(`[rela] ${where}: ${text}${missing}`);
}
export const isMissingTable = (e: Err) => e?.code === "42P01" || e?.code === "PGRST205";
