// Fotos y colores que cada persona pone en su perfil. Llegan de la base de datos (y del canal de «conectados»),
// donde se puede escribir cualquier cosa: aquí se decide qué se pinta. Sin dependencias, para probarlo con `npm test`.

/** Solo el proyecto de Supabase de Rela (no cualquier *.supabase.co), Deezer y las fotos de Google. */
export function hostPermitido(host: string, supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "") {
  let propio = ""; try { propio = new URL(supabase).hostname; } catch { /* sin configurar */ }
  return (!!propio && host === propio) || /^[a-z0-9-]+\.dzcdn\.net$/.test(host) || /^lh\d\.googleusercontent\.com$/.test(host);
}

/** Una foto en otro servidor le daría a su dueño la IP de quien visita el perfil: solo se cargan las de sitios conocidos. */
export function fotoSegura(url: string | null | undefined, supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""): string | null {
  if (!url) return null;
  let u: URL; try { u = new URL(url); } catch { return null; }
  let local = ""; try { const s = new URL(supabase); if (s.protocol === "http:") local = s.origin; } catch { /* sin configurar */ } // Supabase en local
  if (u.origin !== local && (u.protocol !== "https:" || u.port || !hostPermitido(u.hostname, supabase))) return null;
  if (u.username || u.password) return null;
  return u.href.replace(/'/g, "%27").replace(/\(/g, "%28").replace(/\)/g, "%29"); // también va dentro de url('…')
}

/** El color del perfil acaba dentro de un estilo: solo vale #rrggbb. */
export const colorSeguro = (c: string | null | undefined, si_no = "var(--accent)") => (c && /^#[0-9a-f]{6}$/i.test(c) ? c : si_no);

/** Servidores de avisos de los navegadores. Rela manda peticiones a estas direcciones: no puede ser cualquiera. */
export function avisoPermitido(endpoint: string) {
  let u: URL; try { u = new URL(endpoint); } catch { return false; }
  if (u.protocol !== "https:" || u.port || u.username || u.password) return false;
  return ["fcm.googleapis.com", "android.googleapis.com", "updates.push.services.mozilla.com"].includes(u.hostname) || /\.(push\.apple\.com|notify\.windows\.com|push\.services\.mozilla\.com)$/.test(u.hostname);
}

/** Una portada de Deezer al tamaño que se va a ver (el tamaño va en la dirección). Las de otros sitios se quedan igual. */
export const portada = (url: string, px: number) => url.replace(/^(https:\/\/[a-z0-9-]+\.dzcdn\.net\/images\/cover\/[^/]*\/)\d+x\d+/, `$1${px}x${px}`);
