// Direcciones que llegan de fuera (?next=…, ?q=…). Sin dependencias, para poder probarlas con `npm test`.

/** Solo una ruta de esta web. «//otra.com», «/\otra.com» o «/<tabulador>/otra.com» son, para el navegador, otra web. */
export function rutaSegura(x: unknown, si_no = "/"): string {
  const r = uno(x);
  return r && /^\/(?![/\\])/.test(r) && !/[\\\u0000-\u001f]/.test(r) ? r : si_no;
}

/** Un parámetro repetido (?q=a&q=b) llega como lista: se usa el primero. */
export const uno = (x: unknown): string | undefined => { const v = Array.isArray(x) ? x[0] : x; return typeof v === "string" ? v : undefined; };

/**
 * ¿Es la vuelta de Supabase, perdida en otra página? Solo entonces se reconduce a /auth/callback o a /entrar.
 * Las rutas de /api y los errores propios (/pro?error=pago) tienen su `code` y su `error`, y no son para esto.
 */
export function vueltaDeSupabase(ruta: string, q: URLSearchParams): { codigo: string } | { error: string } | null {
  if (ruta === "/auth/callback" || ruta.startsWith("/api/")) return null;
  const codigo = q.get("code"); if (codigo) return { codigo };
  const error = q.get("error_description") || (q.has("error_code") ? q.get("error") : null);
  return error && ruta !== "/entrar" ? { error } : null;
}

/** ¿Está mal escrita la dirección? «/u/%E0%A4%A» no se puede descodificar, y Next responde con un error 500. */
export function rutaRota(ruta: string): boolean { try { decodeURIComponent(ruta); return false; } catch { return true; } }
