import type { NextRequest } from "next/server";

// Sirve los fragmentos de 30 s de Deezer desde nuestro dominio: así el sonido de la entrada puede pasar
// por el filtro del fader (el navegador no deja procesar audio de otro dominio sin permiso).
// Solo acepta el CDN de Deezer y solo devuelve audio.
const ALLOWED = /(^|\.)dzcdn\.net$/;

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("u");
  if (!raw) return new Response("Falta u", { status: 400 });
  let url: URL;
  try { url = new URL(raw); } catch { return new Response("URL no válida", { status: 400 }); }
  if (url.protocol !== "https:" || !ALLOWED.test(url.hostname)) return new Response("Host no permitido", { status: 403 });
  // Safari pide el audio por trozos (Range): se pasa la petición tal cual y se devuelve la respuesta parcial
  const range = req.headers.get("range");
  let res: Response;
  try { res = await fetch(url, { headers: range ? { range } : {}, cache: "no-store", signal: AbortSignal.timeout(8000) }); }
  catch { return new Response("No disponible", { status: 502 }); }
  const type = res.headers.get("content-type") ?? "";
  if (!res.ok || !(type.startsWith("audio/") || type === "application/octet-stream")) return new Response("No encontrado", { status: 404 });
  const headers = new Headers({ "content-type": type.startsWith("audio/") ? type : "audio/mpeg", "cache-control": "private, max-age=1800", "accept-ranges": "bytes" });
  for (const h of ["content-length", "content-range"]) { const v = res.headers.get(h); if (v) headers.set(h, v); }
  return new Response(res.body, { status: res.status, headers });
}
