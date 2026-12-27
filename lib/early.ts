import { logTech } from "@/lib/log";
import type { SupabaseClient } from "@supabase/supabase-js";
import { fansDe, getArtist, pool, TIENE_FANS } from "./deezer";
import { catalogWriter } from "./releases";

/** Un artista que alguien puntuó pronto, con sus fans de entonces y de ahora. */
export type EarlyFind = {
  artist_id: number; artist_name: string; picture: string | null;
  release: { id: number; title: string; cover_url: string | null };
  fans_at: number; fans_now: number; growth: number; rated_at: string;
};

type Row = { release_id: number; fans_at: number | null; updated_at: string; releases: { id: number; title: string; cover_url: string | null; artist_id: number; artist_name: string; artist_fans: number | null } | null };

/** Solo cuenta como descubrimiento si el artista era pequeño (menos de 100.000 fans) cuando lo puntuaste. */
export const EARLY_MAX = 100_000;

/**
 * Descubrimientos de una persona, del que más ha crecido al que menos.
 * Con live, los fans de hoy se piden a Deezer (caché de una hora); si no, se usan los guardados.
 */
export async function getEarlyFinds(sb: SupabaseClient, userId: string, opts: { live?: boolean; max?: number } = {}): Promise<EarlyFind[]> {
  const { data, error } = await sb.from("ratings").select("release_id, fans_at, updated_at, releases(id, title, cover_url, artist_id, artist_name, artist_fans)")
    .eq("user_id", userId).not("fans_at", "is", null).lt("fans_at", EARLY_MAX).limit(500);
  if (error || !data) return [];
  // Por artista, la nota en la que tenía menos fans (la más temprana)
  const best = new Map<number, Row>();
  for (const r of data as unknown as Row[]) {
    if (!r.releases || r.fans_at == null) continue;
    const cur = best.get(r.releases.artist_id);
    if (!cur || (r.fans_at ?? 0) < (cur.fans_at ?? 0)) best.set(r.releases.artist_id, r);
  }
  const rows = [...best.values()].sort((a, b) => (a.fans_at ?? 0) - (b.fans_at ?? 0)).slice(0, opts.max ?? 30);
  const live = opts.live && TIENE_FANS ? await pool(rows, 4, (r) => getArtist(r.releases!.artist_id)) : [];
  return rows.map((r, i) => {
    const a = live[i], now = a?.nb_fan ?? r.releases!.artist_fans ?? r.fans_at ?? 0;
    const at = Math.max(1, r.fans_at ?? 1);
    return {
      artist_id: r.releases!.artist_id, artist_name: r.releases!.artist_name, picture: a?.picture_medium ?? null,
      release: { id: r.releases!.id, title: r.releases!.title, cover_url: r.releases!.cover_url },
      fans_at: r.fans_at ?? 0, fans_now: now, growth: now / at, rated_at: r.updated_at,
    };
  }).sort((a, b) => b.growth - a.growth);
}

/** Insignias de buen oído. */
export function earlyBadges(finds: EarlyFind[]) {
  const out: ("gold" | "hunter" | "first")[] = [];
  if (finds.some((f) => f.growth >= 10)) out.push("gold");
  if (finds.filter((f) => f.growth >= 2).length >= 3) out.push("hunter");
  if (finds.some((f) => f.fans_at < 1000)) out.push("first");
  return out;
}

/** Puntos de descubrimiento: cada vez que un artista duplica sus fans desde tu nota, sumas uno. */
export const earScore = (finds: { growth: number }[]) => Math.round(finds.reduce((s, f) => s + (f.growth > 1 ? Math.log2(f.growth) : 0), 0) * 10) / 10;

export type Ear = { user_id: string; score: number; finds: number; top: { artist_name: string; growth: number } | null };
export type Riser = { artist_id: number; artist_name: string; release_id: number; cover_url: string | null; fans_at: number; fans_now: number; growth: number; earliest: number };

/**
 * Clasificación de "mejores oídos" y artistas que despegan, con los fans guardados en la base de datos.
 * Si hay sesión, refresca primero (en Deezer) los fans de los artistas con datos más viejos.
 */
export async function getEarRanking(sb: SupabaseClient, canRefresh: boolean) {
  const { data, error } = await sb.from("ratings").select("user_id, fans_at, release_id, releases(id, cover_url, artist_id, artist_name, artist_fans, cached_at)")
    .not("fans_at", "is", null).lt("fans_at", EARLY_MAX).limit(5000);
  if (error || !data) { logTech("Oídos", error); return null; }
  type R = { user_id: string; fans_at: number; release_id: number; releases: { id: number; cover_url: string | null; artist_id: number; artist_name: string; artist_fans: number | null; cached_at: string } | null };
  const rows = (data as unknown as R[]).filter((r) => r.releases);

  const fansNow = new Map<number, number>();
  rows.forEach((r) => fansNow.set(r.releases!.artist_id, r.releases!.artist_fans ?? r.fans_at));
  if (canRefresh) {
    const stale = [...new Map(rows.filter((r) => Date.now() - new Date(r.releases!.cached_at).getTime() > 3 * 864e5).map((r) => [r.releases!.artist_id, r])).values()].slice(0, 15);
    const fresh = await pool(stale, 4, (r) => fansDe(r.releases!.artist_id));
    await Promise.all(stale.map(async (r, i) => {
      const n = fresh[i]; if (n == null) return;
      fansNow.set(r.releases!.artist_id, n);
      await catalogWriter(sb).from("releases").update({ artist_fans: n, cached_at: new Date().toISOString() }).eq("artist_id", r.releases!.artist_id);
    }));
  }

  // Por persona y artista, su nota más temprana
  const perUser = new Map<string, Map<number, { fans_at: number; name: string }>>();
  const perArtist = new Map<number, Riser>();
  for (const r of rows) {
    const a = r.releases!; const now = fansNow.get(a.artist_id) ?? r.fans_at;
    const m = perUser.get(r.user_id) ?? new Map(); const cur = m.get(a.artist_id);
    if (!cur || r.fans_at < cur.fans_at) m.set(a.artist_id, { fans_at: r.fans_at, name: a.artist_name });
    perUser.set(r.user_id, m);
    const ar = perArtist.get(a.artist_id);
    if (!ar || r.fans_at < ar.earliest) perArtist.set(a.artist_id, { artist_id: a.artist_id, artist_name: a.artist_name, release_id: a.id, cover_url: a.cover_url, fans_at: r.fans_at, fans_now: now, growth: now / Math.max(1, r.fans_at), earliest: r.fans_at });
  }
  const ears: Ear[] = [...perUser.entries()].map(([user_id, m]) => {
    const finds = [...m.entries()].map(([id, v]) => ({ artist_name: v.name, growth: (fansNow.get(id) ?? v.fans_at) / Math.max(1, v.fans_at) }));
    const top = finds.sort((a, b) => b.growth - a.growth)[0] ?? null;
    return { user_id, score: earScore(finds), finds: finds.filter((f) => f.growth >= 1.5).length, top: top && top.growth > 1 ? top : null };
  }).filter((e) => e.score > 0).sort((a, b) => b.score - a.score).slice(0, 25);
  const risers = [...perArtist.values()].filter((r) => r.growth > 1.05).sort((a, b) => b.growth - a.growth).slice(0, 12);
  return { ears, risers };
}
