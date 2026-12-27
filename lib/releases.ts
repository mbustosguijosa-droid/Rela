import type { SupabaseClient } from "@supabase/supabase-js";
import { getAlbum, getArtist, NOMBRE } from "./deezer";
import { fichaVale, mejorFicha } from "./notas";
import { supabaseAdmin } from "./supabase/admin";

/**
 * Cliente para escribir en el catálogo de discos. Desde la migración 014 los usuarios ya no pueden
 * escribir en `releases`: lo hace el servidor con la clave secreta. Si no está configurada (por ejemplo
 * en las vistas previas), se usa el cliente del usuario, que solo funciona antes de aplicar la 014.
 */
export const catalogWriter = (sb: SupabaseClient): SupabaseClient => supabaseAdmin() ?? sb;

export type ReleaseRow = {
  id: number; title: string; artist_id: number; artist_name: string; artist_fans: number | null;
  cover_url: string | null; record_type: string; release_date: string | null; tracks: { id: number; title: string }[];
};

/** Guarda (o refresca) en la base de datos la ficha de un disco. Con `minimo`, una ficha más corta se pide otra vez. */
export async function ensureRelease(sb: SupabaseClient, id: number, minimo = 0): Promise<ReleaseRow | null> {
  const { data: existing } = await sb.from("releases").select("*").eq("id", id).maybeSingle<ReleaseRow & { cached_at: string }>();
  // Fuera de Deezer la ficha es nuestra y no caduca; si falta, el propio catálogo la guarda al pedirla
  if (NOMBRE !== "deezer") {
    if (existing?.tracks?.length || !(await getAlbum(id))) return existing ?? null;
    return (await sb.from("releases").select("*").eq("id", id).maybeSingle<ReleaseRow>()).data;
  }
  if (existing && fichaVale(existing) && existing.tracks.length >= minimo) return existing;
  const a = await getAlbum(id);
  if (!a) return existing ?? null;
  const ar = await getArtist(a.artist.id);
  const row = {
    id: a.id, title: a.title, artist_id: a.artist.id, artist_name: a.artist.name, artist_fans: ar?.nb_fan ?? null,
    cover_url: a.cover_big, record_type: a.record_type, release_date: a.release_date || null,
    tracks: mejorFicha(a.tracks.data.map((t) => ({ id: t.id, title: t.title })), existing?.tracks), cached_at: new Date().toISOString(),
  };
  const { error } = await catalogWriter(sb).from("releases").upsert(row);
  if (error) { console.warn(`releases: no se pudo guardar ${id}: ${error.message}`); return existing ?? null; }
  return row;
}

export async function releasesByIds(sb: SupabaseClient, ids: number[]) {
  if (!ids.length) return new Map<number, ReleaseRow>();
  const { data } = await sb.from("releases").select("*").in("id", ids);
  return new Map((data ?? []).map((r: ReleaseRow) => [r.id, r]));
}
