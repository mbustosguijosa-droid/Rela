// El catálogo de música de Rela. La web solo conoce este archivo: el proveedor se elige con CATALOGO.
// Sin nada puesto es Deezer, como hasta ahora. `lib/deezer.ts` reexporta esto para no tocar todos los archivos a la vez.
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { deezer } from "./deezer";
import type { Album, AlbumSummary, Artist, Proveedor, TopTrack } from "./tipos";

export type { Album, AlbumSummary, Artist, ReleaseType, TopTrack, Track } from "./tipos";

export const NOMBRE: Proveedor["nombre"] = process.env.CATALOGO === "musicbrainz" ? "musicbrainz" : "deezer";
/** Los textos nombran a Deezer; con otro catálogo nombran al que toca (los rankings los da ListenBrainz). */
export const conFuente = (texto: string, ranking = false) => (NOMBRE === "deezer" ? texto : texto.replace("Deezer", ranking ? "ListenBrainz" : "MusicBrainz"));
let elegido: Promise<Proveedor> | null = null;
/** El proveedor en uso. El de MusicBrainz se carga solo si se usa. */
export const catalogo = () => (elegido ??= NOMBRE === "musicbrainz" ? import("./base").then((m) => m.musicbrainz()) : Promise.resolve(deezer));

/** Guarda una hora un resultado caro; si sale vacío (Deezer falló), no lo guarda y lo reintenta la próxima vez. */
export function cached<A extends unknown[], R>(fn: (...a: A) => Promise<R[]>, key: string, revalidate = 3600) {
  const c = unstable_cache(async (...a: A) => { const r = await fn(...a); if (!r.length) throw new Error("empty"); return r; }, [key], { revalidate });
  return async (...a: A): Promise<R[]> => { try { return await c(...a); } catch { return []; } };
}

export const searchAlbums = async (q: string, limit = 24, estricto = false) => (await catalogo()).buscaDiscos(q, limit, estricto);
export const searchArtists = async (q: string, limit = 8) => (await catalogo()).buscaArtistas(q, limit);
export const getAlbum = async (id: string | number, estricto = false): Promise<Album | null> => (await catalogo()).disco(id, estricto);
export const getArtist = async (id: string | number, estricto = false) => (await catalogo()).artista(id, estricto);

/** Para la página y su layout, que preguntan lo mismo: una sola vez por visita. Si el catálogo no responde, falla. */
export const fichaDisco = cache((id: string) => getAlbum(id, true));
export const fichaArtista = cache((id: string) => getArtist(id, true));

/** Los fans de un artista, o null si el catálogo no los tiene. No pregunta fuera si ya se sabe que no los da. */
export const fansDe = async (id: string | number) => ((await catalogo()).tiene.fans ? (await getArtist(id))?.nb_fan ?? null : null);
/** Apuestas, «lo escuché primero», quiz y audio de Deezer solo existen con Deezer. */
export const TIENE_FANS = NOMBRE === "deezer", TIENE_AUDIO = NOMBRE === "deezer";

export const getArtistReleases = async (id: string | number) => (await catalogo()).discosDe(id);
export const getRelated = async (id: string | number, limit = 6) => (await catalogo()).relacionados(id, limit);
export const getTopTracks = async (id: string | number, limit = 3) => (await catalogo()).destacadas(id, limit);
export const getChartAlbums = async (limit = 12, genre = 0) => (await catalogo()).rankingDiscos(limit, genre);
export const getChartArtists = async (limit = 12, genre = 0) => (await catalogo()).rankingArtistas(limit, genre);

/** Géneros del catálogo (id de Deezer) para Explorar. */
export const GENRES: { id: number; k: string }[] = [
  { id: 0, k: "all" }, { id: 116, k: "rap" }, { id: 132, k: "pop" }, { id: 197, k: "latin" }, { id: 165, k: "rnb" },
  { id: 106, k: "electro" }, { id: 85, k: "alt" }, { id: 152, k: "rock" }, { id: 113, k: "dance" }, { id: 129, k: "jazz" }, { id: 464, k: "metal" }, { id: 98, k: "classical" },
];

/** Ejecuta tareas de pocas en pocas para no pasar el límite de Deezer (50 peticiones cada 5 s). */
export async function pool<T, R>(items: T[], size: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (i < items.length) { const k = i++; out[k] = await fn(items[k]); }
  }));
  return out;
}

const NOISE = /\b(live|en vivo|directo|demo|tour|tiny desk|first take|remix|version|versión)\b/i;

/** Lanzamientos más recientes de una lista de artistas (para "Novedades"). */
async function getLatestFromRaw(artistIds: number[], perArtist = 1) {
  const cat = await catalogo();
  // Con una petición por segundo no se puede preguntar artista a artista: quien sabe hacerlo de una vez, lo hace
  if (cat.novedadesDe) return (await cat.novedadesDe(artistIds, perArtist)).filter((a) => !NOISE.test(a.title));
  const today = new Date().toISOString().slice(0, 10);
  const lists = await pool(artistIds, 4, async (id) => {
    const [artist, releases] = await Promise.all([getArtist(id), getArtistReleases(id)]);
    return releases
      .filter((a) => a.release_date && a.release_date <= today && !NOISE.test(a.title))
      .sort((x, y) => (y.release_date ?? "").localeCompare(x.release_date ?? ""))
      .slice(0, perArtist)
      .map((a) => ({ ...a, artist: a.artist ?? artist ?? undefined }));
  });
  return lists.flat().sort((x, y) => (y.release_date ?? "").localeCompare(x.release_date ?? ""));
}

export const KIND: Record<string, string> = { album: "Álbum", single: "Single", ep: "EP", compile: "Recopilatorio" };

export function tier(fans = 0) {
  if (fans < 10_000) return { k: "under", l: "Underground" } as const;
  if (fans < 100_000) return { k: "culto", l: "De culto" } as const;
  if (fans < 1_000_000) return { k: "conocido", l: "Conocido" } as const;
  return { k: "main", l: "Mainstream" } as const;
}
/**
 * El nivel de un artista según lo que sepa el catálogo. ListenBrainz tiene muchos menos oyentes que fans tiene Deezer, así que
 * lleva sus propios cortes. ESTIMADOS (1 oyente ≈ 50 fans): hay que ajustarlos con datos en cuanto se pueda preguntar allí.
 * null = no se sabe: es mejor no poner etiqueta que llamar «underground» a cualquiera cuando el servicio no contesta.
 */
export function nivel(a: Pick<Artist, "nb_fan" | "oyentes"> | null | undefined) {
  if (a?.nb_fan != null) return tier(a.nb_fan);
  if (a?.oyentes != null) return tier(a.oyentes * 50);
  return NOMBRE === "deezer" ? tier(0) : null;
}

export const cleanTitle = (t: string) => t.replace(/\s*[\(\[](feat|with|con|prod)[^\)\]]*[\)\]]/gi, "").trim();
export const geniusUrl = (artist: string, title: string) =>
  "https://genius.com/search?q=" + encodeURIComponent(`${artist} ${cleanTitle(title)}`);
export const spotifyUrl = (artist: string, title: string) =>
  "https://open.spotify.com/search/" + encodeURIComponent(`${artist} ${cleanTitle(title)}`);

export type Recommendation = { track: TopTrack; because: Artist };

/**
 * Recomendaciones "de tu nicho": artistas parecidos a los que sigues (que aún no sigues)
 * y una canción destacada de cada uno, alternando entre los artistas de origen.
 */
async function getRecommendationsRaw(followed: { artist_id: number; artist_name: string }[], limit = 12): Promise<Recommendation[]> {
  const sources = followed.slice(0, 8);
  const followedIds = new Set(followed.map((f) => Number(f.artist_id)));
  const relatedLists = await pool(sources, 4, async (f) => (await getRelated(f.artist_id, 6)).map((a) => ({ a, because: { id: Number(f.artist_id), name: f.artist_name } as Artist })));
  const picked: { a: Artist; because: Artist }[] = [];
  const seen = new Set<number>();
  for (let round = 0; picked.length < limit && round < 6; round++) {
    for (const list of relatedLists) {
      const cand = list[round];
      if (cand && !followedIds.has(cand.a.id) && !seen.has(cand.a.id)) { seen.add(cand.a.id); picked.push(cand); }
      if (picked.length >= limit) break;
    }
  }
  const tracks = await pool(picked, 4, async (p) => (await getTopTracks(p.a.id, 1))[0] ?? null);
  return picked.map((p, i) => (tracks[i] ? { track: tracks[i]!, because: p.because } : null)).filter(Boolean) as Recommendation[];
}

/** Lanzamientos recientes de artistas parecidos a los que sigues ("nuevo en tu nicho"). */
async function getNicheDropsRaw(followed: { artist_id: number }[], limit = 6) {
  const followedIds = new Set(followed.map((f) => Number(f.artist_id)));
  const related = await pool(followed.slice(0, 6), 3, (f) => getRelated(f.artist_id, 4));
  const ids: number[] = [];
  for (let round = 0; round < 4; round++) for (const list of related) { const a = list[round]; if (a && !followedIds.has(a.id) && !ids.includes(a.id)) ids.push(a.id); }
  const latest = await getLatestFrom(ids.slice(0, 12), 1);
  return latest.slice(0, limit);
}

/** Generador pseudoaleatorio estable (misma semilla → mismo orden), para que la selección cambie cada día y no en cada visita. */
export function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}
export const dayKey = (d = new Date()) => Math.floor(d.getTime() / 864e5);

export type CultPick = AlbumSummary & { artist: Artist & { nb_fan: number } };

/**
 * "Hoy en De culto": artistas con menos de 100.000 fans (y más de 300, para evitar perfiles vacíos)
 * sacados de los relacionados de una semilla, con su último disco. La selección rota cada día.
 * maxFans = 10_000 para quedarse solo con lo underground.
 */
async function getCultPicksRaw(seedIds: number[], limit = 10, opts: { maxFans?: number; minFans?: number; day?: number } = {}): Promise<CultPick[]> {
  const maxFans = opts.maxFans ?? 100_000, minFans = opts.minFans ?? 300;
  const rnd = seeded((opts.day ?? dayKey()) * 7919 + seedIds.length);
  const seeds = [...new Set(seedIds)].sort(() => rnd() - 0.5).slice(0, 6);
  const exclude = new Set(seedIds);
  let all = (await pool(seeds, 4, (id) => getRelated(id, 20))).flat();
  const small = (a: Artist) => (a.nb_fan ?? 0) >= minFans && (a.nb_fan ?? 0) < maxFans;
  if (all.filter(small).length < limit) {
    // Semillas muy famosas: se baja un escalón más, desde sus relacionados más pequeños
    const step = [...new Map(all.map((a) => [a.id, a])).values()].sort((x, y) => (x.nb_fan ?? 0) - (y.nb_fan ?? 0)).slice(0, 3).map((a) => a.id);
    all = all.concat((await pool(step, 4, (id) => getRelated(id, 20))).flat());
  }
  const seen = new Set<number>();
  const cands = all.filter((a) => {
    const f = a.nb_fan ?? 0;
    if (f < minFans || f >= maxFans || exclude.has(a.id) || seen.has(a.id)) return false;
    seen.add(a.id); return true;
  }).sort(() => rnd() - 0.5).slice(0, limit + 2);
  const today = new Date().toISOString().slice(0, 10);
  const picks = await pool(cands, 4, async (ar) => {
    const rel = (await getArtistReleases(ar.id))
      .filter((x) => x.release_date && x.release_date <= today && !NOISE.test(x.title))
      .sort((x, y) => (y.release_date ?? "").localeCompare(x.release_date ?? ""));
    const best = rel.find((x) => x.record_type === "album" || x.record_type === "ep") ?? rel[0];
    return best ? ({ ...best, artist: { ...ar, nb_fan: ar.nb_fan ?? 0 } } as CultPick) : null;
  });
  return picks.filter((p): p is CultPick => !!p).slice(0, limit);
}

export const getLatestFrom = cached(getLatestFromRaw, "getLatestFrom");
export const getRecommendations = cached(getRecommendationsRaw, "getRecommendations");
export const getNicheDrops = cached(getNicheDropsRaw, "getNicheDrops");
export const getCultPicks = cached(getCultPicksRaw, "getCultPicks");
