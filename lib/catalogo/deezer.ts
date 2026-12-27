// Deezer. Solo se usa detrás de `lib/catalogo`. Sus condiciones (27-10-2026) piden aprobación y prohíben cobrar,
// guardar copia de su contenido y usar el audio fuera de su widget: hay que salir de aquí antes de cobrar o ir a tiendas.
import type { Album, AlbumSummary, Artist, Proveedor, TopTrack, Track } from "./tipos.ts";

const API = "https://api.deezer.com";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Cola para Deezer: como mucho 40 peticiones cada 5 s y 6 a la vez desde este servidor.
 * Sin ella, el inicio pedía de golpe más de lo que Deezer permite y las listas llegaban vacías.
 */
const sent: number[] = [];
let inFlight = 0;
async function slot() {
  for (;;) {
    const now = Date.now();
    while (sent.length && now - sent[0] > 5000) sent.shift();
    if (sent.length < 40 && inFlight < 6) { sent.push(now); inFlight++; return; }
    await wait(sent.length >= 40 ? 5000 - (now - sent[0]) + 20 : 40);
  }
}
async function deezerFetch(url: string, init: RequestInit & { next?: { revalidate: number } }) {
  await slot();
  try { return await fetch(url, init); } finally { inFlight--; }
}

/**
 * Pide algo a Deezer. Si Deezer está saturado (límite de 50 peticiones cada 5 s) responde con un error
 * que antes se quedaba guardado en caché una hora y hacía desaparecer artistas y discos: ahora se reintenta
 * sin caché, con esperas cortas, y los errores nunca se dan por buenos.
 */
async function get<T>(path: string, revalidate = 3600, estricto = false): Promise<T | null> {
  let lentas = 0;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await deezerFetch(API + path, { ...(attempt === 0 ? { next: { revalidate } } : { cache: "no-store" as const }), signal: AbortSignal.timeout(6000) });
      if (!res.ok) { await wait(300 * (attempt + 1)); continue; }
      const data = await res.json();
      if (data && typeof data === "object" && "error" in data) {
        const code = (data as { error?: { code?: number } }).error?.code;
        if (code === 800) return null; // no existe de verdad
        await wait(400 * (attempt + 1)); continue; // saturado u otro fallo temporal: reintentar
      }
      return data as T;
    } catch (e) {
      if ((e as Error)?.name === "TimeoutError" && ++lentas > 1) break; // no contesta: no se deja a la persona esperando más
      await wait(300 * (attempt + 1));
    }
  }
  // «No responde» no es «no existe»: la página enseña un error con reintento en vez de decir que el disco no está
  if (estricto) throw new Error("Deezer no responde");
  return null;
}

const lista = async <T>(path: string, revalidate?: number, estricto = false) => (await get<{ data: T[] }>(path, revalidate, estricto))?.data ?? [];

/* ---------- Escuchas de Spotify y Last.fm: buscar su disco ---------- */
const clean = (s: string) => s.replace(/\s*[\(\[](feat|with|con|prod|remaster|deluxe)[^\)\]]*[\)\]]/gi, "").replace(/\s+-\s+(remaster|single|ep).*$/i, "").trim();
const first = (s: string) => s.split(/,|&| feat\.? | x /i)[0].trim();
async function dz<T>(path: string): Promise<T | null> {
  try { const r = await fetch(API + path, { next: { revalidate: 86400 } }); if (!r.ok) return null; const j = await r.json(); return j?.error ? null : (j as T); } catch { return null; }
}

export const deezer: Proveedor = {
  nombre: "deezer",
  tiene: { audio: true, fans: true, relacionados: true, portadas: true },
  buscaDiscos: (q, limite, estricto) => lista<AlbumSummary>(`/search/album?q=${encodeURIComponent(q)}&limit=${limite}`, 600, estricto),
  buscaArtistas: (q, limite) => lista<Artist>(`/search/artist?q=${encodeURIComponent(q)}&limit=${limite}`, 600),

  /** La ficha de un disco con todas sus canciones: dentro del disco Deezer solo manda las 25 primeras. */
  async disco(id, estricto = false) {
    const a = await get<Album>(`/album/${id}`, 3600, estricto);
    if (!a?.tracks?.data) return a;
    if (a.nb_tracks > a.tracks.data.length) {
      const all = await get<{ data: Track[] }>(`/album/${id}/tracks?limit=500`);
      if (all && all.data.length > a.tracks.data.length) return { ...a, tracks: { data: all.data } };
    }
    return a;
  },
  artista: (id, estricto = false) => get<Artist>(`/artist/${id}`, 3600, estricto),
  discosDe: (id) => lista<AlbumSummary>(`/artist/${id}/albums?limit=100`),
  relacionados: (id, limite) => lista<Artist>(`/artist/${id}/related?limit=${limite}`, 86400),
  destacadas: (id, limite) => lista<TopTrack>(`/artist/${id}/top?limit=${limite}`, 86400),
  rankingDiscos: (limite, genero) => lista<AlbumSummary>(`/chart/${genero}/albums?limit=${limite}`),
  // El ranking por género de Deezer devuelve el global; para un género se usan sus artistas destacados
  rankingArtistas: async (limite, genero) => (await lista<Artist>(genero ? `/genre/${genero}/artists` : `/chart/0/artists?limit=${limite}`)).slice(0, limite),

  async encuentraDisco(artist, album, track) {
    const a = first(artist);
    type T = { data: { album: { id: number; cover_medium: string }; artist: { name: string } }[] };
    const q = async (query: string) => (await dz<T>(`/search/track?q=${encodeURIComponent(query)}&limit=5`))?.data ?? [];
    // 1) la canción dentro de ese disco, 2) la canción, 3) el disco, 4) búsqueda normal (la avanzada falla con algunas tildes)
    if (track && album) { const r = await q(`artist:"${a}" track:"${clean(track)}" album:"${clean(album)}"`); if (r[0]) return { id: r[0].album.id, cover: r[0].album.cover_medium }; }
    if (track) { const r = await q(`artist:"${a}" track:"${clean(track)}"`); if (r[0]) return { id: r[0].album.id, cover: r[0].album.cover_medium }; }
    if (album) {
      const r = await dz<{ data: { id: number; cover_medium: string }[] }>(`/search/album?q=${encodeURIComponent(`artist:"${a}" album:"${clean(album)}"`)}&limit=3`);
      if (r?.data?.[0]) return { id: r.data[0].id, cover: r.data[0].cover_medium };
    }
    const norm = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const loose = await q(`${a} ${clean(track || album)}`);
    const hit = loose.find((d) => norm(d.artist.name).includes(norm(a)) || norm(a).includes(norm(d.artist.name)));
    return hit ? { id: hit.album.id, cover: hit.album.cover_medium } : null;
  },
  async encuentraArtista(name) {
    const r = await dz<{ data: { id: number; picture_medium: string }[] }>(`/search/artist?q=${encodeURIComponent(first(name))}&limit=1`);
    return r?.data?.[0] ? { id: r.data[0].id, picture: r.data[0].picture_medium } : null;
  },
};
