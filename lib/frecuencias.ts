import type { SupabaseClient } from "@supabase/supabase-js";
import { getTwins, type Twin } from "./twins";
import { getAlbum, pool } from "./deezer";
import { releasesByIds } from "./releases";

/* Frecuencias: un scroll de personas que puntúan como tú.
   Cada tarjeta enseña por qué encajáis (y en qué no), su canción en bucle para escucharla,
   y solo deja reaccionar o entrar al perfil: nada de mensajes directos desde aquí. */

export type WaveKind = "oido" | "fuego" | "choca";
export const WAVES: WaveKind[] = ["oido", "fuego", "choca"];

export type FreqCard = {
  id: string; handle: string; name: string; avatar_url: string | null; accent: string; city: string; bio: string;
  match: number | null; common: number; kind: "twin" | "opposite" | "new";
  agree: { id: number; title: string; cover: string | null }[];
  clash: { id: number; title: string; cover: string | null; mine: number; theirs: number } | null;
  top: { id: number; title: string; cover: string | null }[];
  song: { title: string; artist: string; cover: string | null; preview: string; albumId: number } | null;
  waved: WaveKind | null; wavedBack: boolean;
};

const DECK = 12;

/** Gente activa últimamente: para quien aún no tiene notas suficientes o para completar la baraja. */
async function activePeople(sb: SupabaseClient, exclude: Set<string>, n: number) {
  const { data } = await sb.from("ratings").select("user_id").not("overall", "is", null).order("updated_at", { ascending: false }).limit(600);
  const count = new Map<string, number>();
  for (const r of data ?? []) if (!exclude.has(r.user_id)) count.set(r.user_id, (count.get(r.user_id) ?? 0) + 1);
  return [...count.entries()].filter(([, c]) => c >= 3).sort((a, b) => b[1] - a[1]).slice(0, n).map(([id]) => id);
}

/** Una canción para escuchar en la tarjeta: la del disco «en bucle», o la de su primer favorito. */
async function songOf(albumId: number | null) {
  if (!albumId) return null;
  const a = await getAlbum(albumId);
  const tr = a?.tracks?.data?.find((x) => x.preview);
  return a && tr?.preview ? { title: tr.title, artist: a.artist.name, cover: a.cover_medium ?? null, preview: tr.preview, albumId: a.id } : null;
}

export async function getFrequencies(sb: SupabaseClient, me: string | null): Promise<{ cards: FreqCard[]; mine: number }> {
  let twins: Twin[] = [], opposite: Twin | null = null, mine = 0;
  const blocked = new Set<string>();
  if (me) {
    const [t, { data: bl }] = await Promise.all([
      getTwins(sb, me, DECK + 4),
      sb.from("blocks").select("user_id, blocked_id").or(`user_id.eq.${me},blocked_id.eq.${me}`),
    ]);
    ({ twins, opposite, mine } = t);
    for (const b of bl ?? []) blocked.add(b.user_id === me ? b.blocked_id : b.user_id);
  }
  twins = twins.filter((x) => !blocked.has(x.user_id)).slice(0, DECK);
  if (opposite && blocked.has(opposite.user_id)) opposite = null;

  // Completar con gente activa si hay pocos afines (o si no has entrado)
  const taken = new Set([...(me ? [me] : []), ...blocked, ...twins.map((x) => x.user_id), ...(opposite ? [opposite.user_id] : [])]);
  const fresh = twins.length < 6 ? await activePeople(sb, taken, Math.min(8, DECK - twins.length)) : [];

  const ids = [...twins.map((x) => x.user_id), ...(opposite ? [opposite.user_id] : []), ...fresh];
  if (!ids.length) return { cards: [], mine };
  const [{ data: people }, waves] = await Promise.all([
    sb.from("profiles").select("id, handle, name, avatar_url, accent, city, bio, loop_release_id, favorites").in("id", ids),
    me ? sb.from("ear_waves").select("from_id, to_id, kind").or(`from_id.eq.${me},to_id.eq.${me}`).limit(2000) : Promise.resolve({ data: [] as { from_id: string; to_id: string; kind: WaveKind }[] }),
  ]);
  const P = new Map((people ?? []).map((p) => [p.id as string, p]));
  const sent = new Map<string, WaveKind>(), got = new Set<string>();
  for (const w of waves.data ?? []) { if (w.from_id === me) sent.set(w.to_id, w.kind as WaveKind); else got.add(w.from_id); }

  const favIds = [...new Set((people ?? []).flatMap((p) => (p.favorites ?? []) as number[]))];
  const favs = await releasesByIds(sb, favIds);
  const songs = await pool(ids, 4, (id) => { const p = P.get(id); return songOf(p ? (p.loop_release_id ?? p.favorites?.[0] ?? null) : null).catch(() => null); });
  const songMap = new Map(ids.map((id, i) => [id, songs[i]]));

  const card = (id: string, kind: FreqCard["kind"], tw?: Twin | null): FreqCard | null => {
    const p = P.get(id); if (!p) return null;
    return {
      id, handle: p.handle, name: p.name || p.handle, avatar_url: p.avatar_url, accent: p.accent, city: p.city ?? "", bio: p.bio ?? "",
      match: tw?.match ?? null, common: tw?.common ?? 0, kind,
      agree: (tw?.agree ?? []).map((r) => ({ id: r.id, title: r.title, cover: r.cover_url })),
      clash: tw?.clash ? { id: tw.clash.rel.id, title: tw.clash.rel.title, cover: tw.clash.rel.cover_url, mine: tw.clash.mine, theirs: tw.clash.theirs } : null,
      top: ((p.favorites ?? []) as number[]).map((f) => favs.get(f)).filter(Boolean).map((r) => ({ id: r!.id, title: r!.title, cover: r!.cover_url })),
      song: songMap.get(id) ?? null,
      waved: sent.get(id) ?? null, wavedBack: got.has(id),
    };
  };

  const deck: FreqCard[] = twins.map((x) => card(x.user_id, "twin", x)).filter(Boolean) as FreqCard[];
  // La sorpresa: tu antípoda aparece hacia la mitad, no al final (recompensa variable, no predecible)
  const opp = opposite ? card(opposite.user_id, "opposite", opposite) : null;
  if (opp) deck.splice(Math.min(deck.length, 4), 0, opp);
  for (const id of fresh) { const c = card(id, "new"); if (c) deck.push(c); }
  return { cards: deck.slice(0, DECK + 1), mine };
}
