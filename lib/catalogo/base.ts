import "server-only";
// MusicBrainz conectado a la base de datos de Rela (tablas de 017): números propios, caché, turnos y la copia de cada ficha.
import { SITE } from "../site";
import { supabaseAdmin } from "../supabase/admin";
import { creaCliente, type Cache } from "./cola";
import { creaMusicBrainz } from "./musicbrainz";
import type { Album, Clase, Proveedor, Registro, ReleaseType } from "./tipos";

type Sb = NonNullable<ReturnType<typeof supabaseAdmin>>;
const falla = (e: { message: string } | null) => { if (e) throw new Error(`catálogo: ${e.message}`); };

/**
 * MusicBrainz pide que cada aplicación diga quién es y cómo avisarla. Aquí no va ningún dato del dueño: antes de activarlo de verdad
 * hay que poner en CATALOGO_AGENTE el nombre de la app y una dirección de contacto de la app, no personal.
 */
const agente = () => process.env.CATALOGO_AGENTE || `RelaCatalogo/1.0 ( ${SITE} )`;

const registroDe = (sb: Sb): Registro => ({
  async aRela(clase, externos) {
    if (!externos.length) return new Map();
    const { data, error } = await sb.rpc("catalog_ids", { p_kind: clase, p_provider: "musicbrainz", p_external: externos }); falla(error);
    return new Map((data as { external_id: string; id: number }[]).map((x) => [x.external_id, Number(x.id)]));
  },
  async aExternos(clase, ids) {
    const { data, error } = await sb.from("catalog_links").select("rela_id, external_id").eq("kind", clase).eq("provider", "musicbrainz").in("rela_id", ids); falla(error);
    return new Map((data ?? []).map((x) => [Number(x.rela_id), x.external_id as string]));
  },
  async aExterno(clase: Clase, id: number) {
    const { data, error } = await sb.from("catalog_links").select("external_id, edition").eq("kind", clase).eq("provider", "musicbrainz").eq("rela_id", id).maybeSingle(); falla(error);
    return data ? { externo: data.external_id as string, edicion: data.edition as string | null } : null;
  },
});

const cacheDe = (sb: Sb): Cache => ({
  async lee(key, vieja) {
    const { data } = await sb.from("catalog_cache").select("body, expires_at").eq("key", key).maybeSingle();
    return data && (vieja || new Date(data.expires_at).getTime() > Date.now()) ? data.body : undefined;
  },
  async guarda(key, body, segundos) { await sb.from("catalog_cache").upsert({ key, body, expires_at: new Date(Date.now() + segundos * 1000).toISOString() }); },
});

type Guardada = {
  id: number; title: string; artist_id: number; artist_name: string; artist_listeners: number | null; cover_url: string | null; record_type: string; release_date: string | null;
  provider: string; tracks: { id: number; title: string; ext?: string }[]; catalog_tracks: { position: number | null; duration: number | null }[];
};
export const portadaDe = (id: number, artista = false) => `/api/portada/${artista ? "a" : ""}${id}`;

/** La ficha que ya tiene Rela. Un disco puntuado se abre siempre, aunque el proveedor no conteste o no lo tenga. */
function deGuardada(r: Guardada): Album {
  const dura = new Map(r.catalog_tracks.map((t) => [t.position, t.duration ?? 0]));
  const pistas = r.tracks.map((t, i) => ({ id: Number(t.id), title: t.title, duration: dura.get(i) ?? 0, track_position: i + 1, ext: t.ext }));
  return {
    id: Number(r.id), title: r.title, cover_medium: portadaDe(r.id), cover_big: portadaDe(r.id), record_type: r.record_type as ReleaseType, release_date: r.release_date ?? "",
    artist: { id: Number(r.artist_id), name: r.artist_name, oyentes: r.artist_listeners ?? undefined }, nb_tracks: pistas.length, duration: pistas.reduce((s, p) => s + p.duration, 0), tracks: { data: pistas }, link: "",
  };
}

export function musicbrainz(): Proveedor {
  const sb = supabaseAdmin();
  if (!sb) throw new Error("CATALOGO=musicbrainz necesita SUPABASE_SERVICE_ROLE_KEY y la migración 017");
  const cache = cacheDe(sb);
  const turno = (p: string, ms: number, max: number) => async () => { const { data, error } = await sb.rpc("catalog_turn", { p_provider: p, p_interval: ms, p_max: max }); return error ? null : Number(data); };
  const pide = creaCliente({ quien: "MusicBrainz", agente: agente(), intervalo: 1100, intentos: 6, maximo: 6000, plazo: 5000, total: 9000, cache, turnoGlobal: turno("musicbrainz", 1100, 6000) });
  const pideLB = creaCliente({ quien: "ListenBrainz", agente: agente(), intervalo: 400, intentos: 1, maximo: 1000, plazo: 2000, descanso: 300_000, cache });
  const registro = registroDe(sb), mb = creaMusicBrainz({ pide, pideLB, registro, portada: portadaDe });
  const guardada = async (id: number) => {
    const { data } = await sb.from("releases").select("*, catalog_tracks(position, duration)").eq("id", id).maybeSingle<Guardada>();
    return data?.tracks?.length ? deGuardada(data) : null;
  };
  return {
    ...mb,
    // Primero lo nuestro: cada disco se pide fuera una sola vez y desde entonces es de Rela (datos CC0)
    async disco(id, estricto) {
      const mio = await guardada(Number(id)); if (mio) return mio;
      const a = await mb.disco(id, estricto); if (!a?.tracks.data.length) return a;
      // La edición queda escrita: la próxima vez salen las mismas canciones, en el mismo orden
      if (a.edicion) await sb.from("catalog_links").update({ edition: a.edicion }).eq("kind", "disco").eq("provider", "musicbrainz").eq("rela_id", a.id);
      const { error } = await sb.from("releases").upsert({
        id: a.id, title: a.title, artist_id: a.artist.id, artist_name: a.artist.name, artist_fans: null, cover_url: a.cover_big, record_type: a.record_type, release_date: a.release_date || null,
        provider: "musicbrainz", edition: a.edicion ?? null, tracks: a.tracks.data.map((t) => ({ id: t.id, ext: t.ext, title: t.title, duration: t.duration })), cached_at: new Date().toISOString(),
      });
      if (error) console.warn(`catálogo: no se pudo guardar ${a.id}: ${error.message}`);
      return a;
    },
    // El nombre ya lo sabemos por sus discos: solo se pregunta fuera por artistas que nadie ha abierto
    async artista(id, estricto) {
      const n = await nombre(Number(id)); if (!n) return mb.artista(id, estricto);
      const e = await registro.aExterno("artista", Number(id));
      return { id: Number(id), name: n, picture_medium: portadaDe(Number(id), true), picture_big: portadaDe(Number(id), true), oyentes: e ? (await mb.oyentes([e.externo])).get(e.externo) : undefined };
    },
  };
  async function nombre(id: number) { const { data } = await sb!.from("releases").select("artist_name").eq("artist_id", id).limit(1).maybeSingle(); return data?.artist_name as string | undefined; }
}
