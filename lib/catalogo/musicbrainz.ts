// MusicBrainz (datos base CC0) y ListenBrainz (oyentes). Aquí solo se pide y se traduce: sin base de datos ni Next,
// para probarlo con respuestas guardadas. Géneros, etiquetas y notas de MusicBrainz NO son CC0 y no se piden.
import { claveArtista, claveDisco, comparaDiscos, mismoArtista, parecido, type FichaCorta } from "./normaliza.ts";
import type { Pide } from "./cola.ts";
import type { Album, AlbumSummary, Artist, Proveedor, Registro, ReleaseType, Track } from "./tipos.ts";

export const MB = "https://musicbrainz.org/ws/2";
export const LB = "https://api.listenbrainz.org/1";
const DIA = 86400;

/* ---------- Lo que manda MusicBrainz (solo lo que se usa) ---------- */
type Credito = { name: string; joinphrase?: string; artist: { id: string; name: string } }[];
export type GrupoMB = { id: string; title: string; "primary-type"?: string | null; "secondary-types"?: string[]; "first-release-date"?: string; "artist-credit"?: Credito; score?: number };
type PistaMB = { id: string; title: string; length?: number | null; position: number; recording?: { id: string; title: string; length?: number | null; video?: boolean } };
export type EdicionMB = {
  id: string; title: string; status?: string | null; date?: string; country?: string | null; "artist-credit"?: Credito;
  "label-info"?: { label?: { name: string } | null }[]; media?: { format?: string | null; position?: number; tracks?: PistaMB[] }[];
};

export const nombreCredito = (c?: Credito) => (c ?? []).map((x) => x.name + (x.joinphrase ?? "")).join("") || "?";

export function tipoDe(g: Pick<GrupoMB, "primary-type" | "secondary-types">): ReleaseType {
  if (g["secondary-types"]?.includes("Compilation")) return "compile";
  return g["primary-type"] === "Single" ? "single" : g["primary-type"] === "EP" ? "ep" : "album";
}

/** «1991» o «1991-09» son fechas válidas en MusicBrainz: se completan para poder ordenar y enseñar. */
export const fechaEntera = (d?: string | null) => (!d || !/^\d{4}/.test(d) ? "" : d.length === 4 ? `${d}-01-01` : d.length === 7 ? `${d}-01` : d.slice(0, 10));

/** Número estable a partir de un MBID (52 bits). Solo sirve de clave en la pantalla: el identificador propio de la canción lo pone la base de datos. */
export function numeroDe(mbid: string) {
  const h = mbid.replace(/-/g, "");
  return Number(BigInt("0x" + h.slice(0, 7) + h.slice(-6)));
}

const VIDEO = /dvd|blu-?ray|vhs|video|laserdisc/i;
/** Las canciones de una edición, seguidas aunque sean varios discos. Los DVD y los vídeos no cuentan. */
export function cancionesDe(e: EdicionMB): Track[] {
  const out: Track[] = [];
  for (const m of e.media ?? []) {
    if (VIDEO.test(m.format ?? "")) continue;
    for (const p of m.tracks ?? []) {
      if (p.recording?.video) continue;
      const ext = p.recording?.id ?? p.id;
      out.push({ id: numeroDe(ext), ext, title: p.title, duration: Math.round((p.length ?? p.recording?.length ?? 0) / 1000), track_position: out.length + 1 });
    }
  }
  return out;
}

/**
 * De todas las ediciones de un disco, cuál es «el disco». Con una ficha de referencia, la que mejor cuadra con ella
 * (así la deluxe de Rela sigue siendo la deluxe). Sin ella, el número de canciones más repetido: ni la deluxe ni la recortada.
 */
export function eligeEdicion(eds: EdicionMB[], ref?: FichaCorta, artista = ""): EdicionMB | null {
  const con = eds.map((e) => ({ e, t: cancionesDe(e) })).filter((x) => x.t.length);
  if (!con.length) return null;
  const veces = new Map<number, number>();
  con.forEach((x) => veces.set(x.t.length, (veces.get(x.t.length) ?? 0) + 1));
  const oficial = (e: EdicionMB) => +(e.status === "Official" || !e.status);
  const cerca = (e: EdicionMB) => (e.country === "ES" ? 3 : e.country === "XE" || e.country === "XW" ? 2 : e.country ? 1 : 0);
  const cuadra = (x: (typeof con)[number]) => ref ? comparaDiscos(ref, { title: x.e.title, artist: nombreCredito(x.e["artist-credit"]) === "?" ? artista : nombreCredito(x.e["artist-credit"]), tracks: x.t }).puntos : 0;
  return con.map((x) => ({ ...x, p: cuadra(x) })).sort((a, b) =>
    b.p - a.p || oficial(b.e) - oficial(a.e) || veces.get(b.t.length)! - veces.get(a.t.length)!
    || cerca(b.e) - cerca(a.e) || (a.e.date || "9999").localeCompare(b.e.date || "9999") || a.e.id.localeCompare(b.e.id))[0].e;
}

const escapa = (s: string) => s.replace(/[+\-&|!(){}[\]^"~*?:\\/]/g, " ").replace(/\b(AND|OR|NOT)\b/g, (x) => x.toLowerCase()).replace(/\s+/g, " ").trim();

/** Las búsquedas de MusicBrainz ordenan por texto: un single con el mismo nombre empata con el disco. Aquí se pone el disco delante. */
export function ordenaGrupos(gs: GrupoMB[], q = "") {
  const k = claveDisco(q);
  const peso = (g: GrupoMB) => {
    const tipo = tipoDe(g), otros = (g["secondary-types"] ?? []).filter((x) => x !== "Compilation").length;
    const nombre = `${claveArtista(nombreCredito(g["artist-credit"]))} ${claveDisco(g.title)}`;
    const exacto = k && (claveDisco(g.title) === k || nombre === k || `${claveDisco(g.title)} ${claveArtista(nombreCredito(g["artist-credit"]))}` === k) ? 25 : 0;
    return (g.score ?? 0) + exacto + (tipo === "album" ? 12 : tipo === "ep" ? 8 : tipo === "compile" ? -4 : 0) - otros * 8;
  };
  return gs.map((g, i) => ({ g, i, p: peso(g) })).sort((a, b) => b.p - a.p || a.i - b.i).map((x) => x.g);
}

export const urlBusca = (q: string, limite: number) => `${MB}/release-group?query=${encodeURIComponent(escapa(q))}&limit=${limite}&fmt=json`;
export const urlBuscaExacta = (artista: string, disco: string, limite = 10) =>
  `${MB}/release-group?query=${encodeURIComponent(`releasegroup:(${escapa(disco)}) AND artist:(${escapa(artista)})`)}&limit=${limite}&fmt=json`;
export const urlEdiciones = (grupo: string) => `${MB}/release?release-group=${grupo}&inc=recordings+artist-credits+media+labels&status=official&limit=100&fmt=json`;
export const urlEdicion = (id: string) => `${MB}/release/${id}?inc=recordings+artist-credits+labels&fmt=json`;

/** El grupo que mejor cuadra con un artista y un título, o null si ninguno se parece bastante. */
export function mejorGrupo(gs: GrupoMB[], artista: string, disco: string): GrupoMB | null {
  const vale = gs.filter((g) => mismoArtista(artista, nombreCredito(g["artist-credit"])) && parecido(claveDisco(g.title), claveDisco(disco)) >= 0.8);
  return ordenaGrupos(vale, disco)[0] ?? null;
}

/** Busca un disco conocido: devuelve su grupo y la edición que cuadra con la ficha de Rela. */
export async function encuentra(pide: Pide, ref: FichaCorta) {
  const q = (u: string) => pide<{ "release-groups": GrupoMB[] }>(u, { segundos: 7 * DIA }).then((r) => r?.["release-groups"] ?? []);
  const g = mejorGrupo(await q(urlBuscaExacta(ref.artist, ref.title)), ref.artist, ref.title)
    ?? mejorGrupo(await q(urlBusca(`${ref.artist} ${claveDisco(ref.title)}`, 15)), ref.artist, ref.title);
  if (!g) return null;
  const eds = (await pide<{ releases: EdicionMB[] }>(urlEdiciones(g.id), { segundos: 7 * DIA }))?.releases ?? [];
  const edicion = eligeEdicion(eds, ref.tracks.length ? ref : undefined, nombreCredito(g["artist-credit"]));
  return { grupo: g, edicion, ediciones: eds.length };
}

/* ---------- El proveedor ---------- */
export function creaMusicBrainz({ pide, pideLB, registro, portada }: { pide: Pide; pideLB: Pide; registro: Registro; portada: (id: number, artista?: boolean) => string }): Proveedor & { oyentes: (mbids: string[]) => Promise<Map<string, number | undefined>> } {
  const artistaDe = (c: Credito | undefined, ids: Map<string, number>): Artist | undefined =>
    c?.[0] ? { id: ids.get(c[0].artist.id) ?? 0, name: nombreCredito(c) } : undefined;

  /** Pasa a la forma de la web, pidiendo de una vez los números de Rela de todos los discos y artistas. */
  async function resume(gs: GrupoMB[]): Promise<AlbumSummary[]> {
    if (!gs.length) return [];
    const [discos, artistas] = await Promise.all([
      registro.aRela("disco", gs.map((g) => g.id)),
      registro.aRela("artista", [...new Set(gs.flatMap((g) => g["artist-credit"]?.[0]?.artist.id ?? []))]),
    ]);
    return gs.flatMap((g) => {
      const id = discos.get(g.id); if (!id) return [];
      return [{ id, title: g.title, cover_medium: portada(id), cover_big: portada(id), record_type: tipoDe(g), release_date: fechaEntera(g["first-release-date"]) || undefined, artist: artistaDe(g["artist-credit"], artistas) }];
    });
  }
  /** Lo que no es imprescindible (buscar, listas) se queda vacío si MusicBrainz está saturado; con `estricto`, falla. */
  const suave = async <T>(p: Promise<T>, vacio: T, estricto = false) => { try { return await p; } catch (e) { if (estricto) throw e; return vacio; } };

  async function oyentes(mbids: string[]) {
    const r = await suave(pideLB<{ artist_mbid: string; total_user_count: number | null }[]>(`${LB}/popularity/artist`, { segundos: DIA, cuerpo: { artist_mbids: mbids } }), null);
    return new Map((r ?? []).map((x) => [x.artist_mbid, x.total_user_count ?? undefined] as const));
  }

  const yo: Proveedor = {
    nombre: "musicbrainz",
    tiene: { audio: false, fans: false, relacionados: false, portadas: false },

    buscaDiscos: (q, limite, estricto) => suave((async () => {
      const r = await pide<{ "release-groups": GrupoMB[] }>(urlBusca(q, 50 /* siempre lo mismo: así todas las búsquedas iguales comparten copia */), { segundos: DIA });
      return resume(ordenaGrupos(r?.["release-groups"] ?? [], q).slice(0, limite));
    })(), [], estricto),

    buscaArtistas: (q, limite) => suave((async () => {
      const r = await pide<{ artists: { id: string; name: string }[] }>(`${MB}/artist?query=${encodeURIComponent(escapa(q))}&limit=${Math.min(100, limite)}&fmt=json`, { segundos: DIA });
      const as = r?.artists ?? []; if (!as.length) return [];
      const [ids, n] = await Promise.all([registro.aRela("artista", as.map((a) => a.id)), oyentes(as.map((a) => a.id))]);
      return as.flatMap((a) => (ids.has(a.id) ? [{ id: ids.get(a.id)!, name: a.name, picture_medium: portada(ids.get(a.id)!, true), oyentes: n.get(a.id) }] : []));
    })(), []),

    async disco(id, estricto) {
      return suave((async (): Promise<Album | null> => {
        const enlace = await registro.aExterno("disco", Number(id)); if (!enlace) return null;
        const g = await pide<GrupoMB>(`${MB}/release-group/${enlace.externo}?inc=artist-credits&fmt=json`, { segundos: 7 * DIA });
        if (!g) return null;
        // La edición elegida se queda fija: si mañana aparece otra con otro orden, las notas no se enteran
        const e = enlace.edicion ? await pide<EdicionMB>(urlEdicion(enlace.edicion), { segundos: 7 * DIA })
          : eligeEdicion((await pide<{ releases: EdicionMB[] }>(urlEdiciones(g.id), { segundos: 7 * DIA }))?.releases ?? []);
        const [r] = await resume([g]); if (!r) return null;
        const pistas = e ? cancionesDe(e) : [];
        return {
          ...r, id: Number(id), cover_big: portada(Number(id)), cover_medium: portada(Number(id)), release_date: r.release_date ?? "", artist: r.artist ?? { id: 0, name: "?" },
          nb_tracks: pistas.length, duration: pistas.reduce((s, p) => s + p.duration, 0), label: e?.["label-info"]?.find((l) => l.label)?.label?.name,
          edicion: e?.id, tracks: { data: pistas }, link: `https://musicbrainz.org/release-group/${g.id}`,
        };
      })(), null, estricto);
    },

    async artista(id, estricto) {
      return suave((async (): Promise<Artist | null> => {
        const enlace = await registro.aExterno("artista", Number(id)); if (!enlace) return null;
        const [a, n] = await Promise.all([pide<{ id: string; name: string }>(`${MB}/artist/${enlace.externo}?fmt=json`, { segundos: 7 * DIA }), oyentes([enlace.externo])]);
        return a ? { id: Number(id), name: a.name, picture_medium: portada(Number(id), true), picture_big: portada(Number(id), true), oyentes: n.get(enlace.externo) } : null;
      })(), null, estricto);
    },

    discosDe: (artista) => suave((async () => {
      const enlace = await registro.aExterno("artista", Number(artista)); if (!enlace) return [];
      const out: GrupoMB[] = [];
      for (let desde = 0; desde < 300; desde += 100) { // tres páginas: más allá son directos y recopilatorios
        const r = await pide<{ "release-groups": GrupoMB[]; "release-group-count": number }>(`${MB}/release-group?artist=${enlace.externo}&type=album|ep|single&inc=artist-credits&limit=100&offset=${desde}&fmt=json`, { segundos: DIA });
        out.push(...(r?.["release-groups"] ?? []));
        if (out.length >= (r?.["release-group-count"] ?? 0)) break;
      }
      return (await resume(out)).sort((a, b) => (b.release_date ?? "").localeCompare(a.release_date ?? ""));
    })(), []),

    relacionados: async () => [], destacadas: async () => [],

    rankingDiscos: (limite) => suave((async () => {
      const r = await pideLB<{ payload: { release_groups: { release_group_mbid?: string; release_group_name: string; artist_name: string; artist_mbids?: string[] }[] } }>(`${LB}/stats/sitewide/release-groups?range=week&count=${Math.min(100, limite * 2)}`, { segundos: DIA });
      const gs = (r?.payload.release_groups ?? []).filter((x) => x.release_group_mbid && x.artist_mbids?.length).slice(0, limite);
      return resume(gs.map((x) => ({ id: x.release_group_mbid!, title: x.release_group_name, "artist-credit": [{ name: x.artist_name, artist: { id: x.artist_mbids![0], name: x.artist_name } }] })));
    })(), []),
    rankingArtistas: (limite) => suave((async () => {
      const r = await pideLB<{ payload: { artists: { artist_mbid?: string; artist_name: string }[] } }>(`${LB}/stats/sitewide/artists?range=week&count=${Math.min(100, limite * 2)}`, { segundos: DIA });
      const as = (r?.payload.artists ?? []).filter((x) => x.artist_mbid).slice(0, limite);
      const ids = await registro.aRela("artista", as.map((a) => a.artist_mbid!));
      return as.flatMap((a) => (ids.has(a.artist_mbid!) ? [{ id: ids.get(a.artist_mbid!)!, name: a.artist_name, picture_medium: portada(ids.get(a.artist_mbid!)!, true) }] : []));
    })(), []),

    novedadesDe: (artistas, porArtista) => suave((async () => {
      const mbids = [...(await registro.aExternos("artista", artistas.slice(0, 60))).values()]; if (!mbids.length) return [];
      const hoy = new Date().toISOString().slice(0, 10), desde = new Date(Date.now() - 200 * DIA * 1000).toISOString().slice(0, 10);
      const q = `arid:(${mbids.join(" OR ")}) AND firstreleasedate:[${desde} TO ${hoy}]`;
      const r = await pide<{ "release-groups": GrupoMB[] }>(`${MB}/release-group?query=${encodeURIComponent(q)}&limit=100&fmt=json`, { segundos: DIA });
      const de = new Map<string, number>();
      return (await resume((r?.["release-groups"] ?? []).filter((g) => (g["first-release-date"] ?? "") <= hoy).sort((a, b) => (b["first-release-date"] ?? "").localeCompare(a["first-release-date"] ?? ""))
        .filter((g) => { const a = g["artist-credit"]?.[0]?.artist.id ?? ""; de.set(a, (de.get(a) ?? 0) + 1); return de.get(a)! <= porArtista; })));
    })(), []),

    encuentraDisco: (artista, disco) => suave((async () => {
      if (!disco) return null; // solo con la canción no se sabe en qué disco sonaba
      const r = await pide<{ "release-groups": GrupoMB[] }>(urlBuscaExacta(artista, disco), { segundos: 7 * DIA });
      const g = mejorGrupo(r?.["release-groups"] ?? [], artista, disco); if (!g) return null;
      const id = (await registro.aRela("disco", [g.id])).get(g.id);
      return id ? { id, cover: portada(id) } : null;
    })(), null),
    encuentraArtista: async (nombre) => {
      const a = (await yo.buscaArtistas(nombre, 5)).find((x) => mismoArtista(nombre, x.name));
      return a ? { id: a.id, picture: portada(a.id, true) } : null;
    },
  };
  return { ...yo, oyentes };
}
