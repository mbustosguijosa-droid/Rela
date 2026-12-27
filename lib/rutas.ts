// Direcciones que llegan de fuera (?next=…, ?q=…). Sin dependencias, para poder probarlas con `npm test`.

const AQUI = "http://rela.invalid";

/**
 * Solo una ruta de esta web, ya limpia. «//otra.com», «/\otra.com» o «/<tabulador>/otra.com» son, para el navegador, otra web,
 * y «/.//otra.com» o «/a/..//otra.com» se convierten en «//otra.com» al limpiarlas: por eso se mira el resultado y no el texto.
 * Tampoco vale volver a /entrar, que con la sesión abierta se manda a sí misma.
 */
export function rutaSegura(x: unknown, si_no = "/"): string {
  const r = uno(x);
  if (!r || !/^\/(?![/\\])/.test(r) || /[\\\u0000-\u001f]/.test(r)) return si_no;
  try {
    const u = new URL(r, AQUI);
    if (u.origin !== AQUI || u.pathname.startsWith("//") || /^\/entrar\/?$/.test(u.pathname)) return si_no;
    return u.pathname + u.search + u.hash;
  } catch { return si_no; }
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
