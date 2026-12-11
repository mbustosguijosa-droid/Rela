import type { NextRequest } from "next/server";

// Sirve imágenes de sitios de confianza desde nuestro dominio para poder dibujarlas
// en las tarjetas para compartir (el navegador no deja usar imágenes de otros dominios sin permiso).
// Solo acepta el proyecto de Supabase de Rela (no cualquier *.supabase.co), Deezer y fotos de perfil de Google,
// y solo formatos de imagen que no pueden llevar código (nada de SVG).
const OWN_SUPABASE = (() => {
  try { return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname; } catch { return ""; }
})();
const isAllowedHost = (h: string) =>
  (!!OWN_SUPABASE && h === OWN_SUPABASE) || /^[a-z0-9-]+\.dzcdn\.net$/.test(h) || /^lh\d\.googleusercontent\.com$/.test(h);
const TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_BYTES = 5 * 1024 * 1024;

const fail = (msg: string, status: number) => new Response(msg, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("u");
  if (!raw) return fail("Falta u", 400);
  let url: URL;
  try { url = new URL(raw); } catch { return fail("URL no válida", 400); }
  if (url.protocol !== "https:" || url.port || url.username || url.password || !isAllowedHost(url.hostname)) return fail("Host no permitido", 403);
  let res: Response;
  try { res = await fetch(url, { redirect: "error", next: { revalidate: 86400 } }); } catch { return fail("No encontrada", 404); }
  const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (!res.ok || !TYPES.has(type)) return fail("No encontrada", 404);
  const declared = Number(res.headers.get("content-length") ?? 0);
  if (declared > MAX_BYTES) return fail("Demasiado grande", 413);
  const buf = await res.arrayBuffer();
  if (buf.byteLength > MAX_BYTES) return fail("Demasiado grande", 413);
  return new Response(buf, {
    headers: {
      "content-type": type,
      "cache-control": "public, max-age=86400, s-maxage=86400",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; sandbox",
    },
  });
}
