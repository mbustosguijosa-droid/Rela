import type { SupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";
import { betXp, type Bet } from "./bets";

/**
 * Experiencia (XP): sale de lo que haces en Rela, no de estar conectado.
 * Puntuar suma, puntuar canción a canción suma más, escribir y recibir reacciones también,
 * y lo que más vale es completar retos y descubrir artistas antes de que despeguen.
 */
export const XP = { rating: 10, track: 2, review: 30, reply: 5, reactionReceived: 3, challenge: 150, discovery: 120, concert: 40, smallRoom: 40, quizCorrect: 5 } as const;

/** Rangos: de oyente a leyenda de la escena. Umbral de XP para entrar en cada uno. */
export const RANKS = [0, 100, 300, 650, 1200, 2000, 3200, 5000, 7500, 11000, 16000, 23000] as const;

export type XpInfo = {
  xp: number; level: number; floor: number; next: number | null; progress: number;
  parts: { ratings: number; tracks: number; reviews: number; replies: number; reactions: number; challenges: number; discoveries: number; bets: number; concerts: number; quiz: number };
};

const count = async (q: PromiseLike<{ count: number | null; error: unknown }>) => { const r = await q; return r.error ? 0 : r.count ?? 0; };

/** XP de una persona. `discoveryPoints` viene de "Lo escuché primero" (si ya se ha calculado). */
export const getXp = cache(async (sb: SupabaseClient, userId: string, discoveryPoints = 0): Promise<XpInfo> => {
  const head = { count: "exact" as const, head: true };
  const { data: myReviews } = await sb.from("reviews").select("id").eq("user_id", userId).limit(1000);
  const ids = (myReviews ?? []).map((r) => r.id);
  const [ratings, tracks, replies, reactions, challenges, betsXp, concertsXp, quizXp] = await Promise.all([
    count(sb.from("ratings").select("user_id", head).eq("user_id", userId).not("overall", "is", null)),
    count(sb.from("track_ratings").select("user_id", head).eq("user_id", userId)),
    count(sb.from("replies").select("id", head).eq("user_id", userId)),
    ids.length ? count(sb.from("review_reactions").select("review_id", head).in("review_id", ids).neq("user_id", userId)) : Promise.resolve(0),
    count(sb.from("challenges_done").select("user_id", head).eq("user_id", userId)),
    // Apuestas de oído resueltas: lo ganado suma, lo perdido resta
    sb.from("bets").select("status, stake, multiplier").eq("user_id", userId).neq("status", "open").then((r) => (r.error ? 0 : (r.data as Pick<Bet, "status" | "stake" | "multiplier">[]).reduce((a, b) => a + betXp(b), 0))),
    // Pasaporte: cada concierto suma, y más si era un artista pequeño ("Lo vi en sala")
    sb.from("concerts").select("fans_at").eq("user_id", userId).limit(1000).then((r) => (r.error ? 0 : (r.data ?? []).reduce((a, c) => a + XP.concert + (c.fans_at != null && c.fans_at < 100_000 ? XP.smallRoom : 0), 0))),
    // Quiz: aciertos de tu mejor partida en cada artista
    sb.from("quiz_scores").select("correct").eq("user_id", userId).limit(1000).then((r) => (r.error ? 0 : (r.data ?? []).reduce((a, q) => a + q.correct * XP.quizCorrect, 0))),
  ]);
  const parts = { ratings, tracks, reviews: ids.length, replies, reactions, challenges, discoveries: discoveryPoints, bets: betsXp, concerts: concertsXp, quiz: quizXp };
  const xp = Math.round(ratings * XP.rating + tracks * XP.track + ids.length * XP.review + replies * XP.reply + reactions * XP.reactionReceived + challenges * XP.challenge + discoveryPoints * XP.discovery + betsXp + concertsXp + quizXp);
  const xpSafe = Math.max(0, xp);
  let level = 0; while (level + 1 < RANKS.length && xpSafe >= RANKS[level + 1]) level++;
  const floor = RANKS[level], next = RANKS[level + 1] ?? null;
  return { xp: xpSafe, level, floor, next, progress: next ? (xpSafe - floor) / (next - floor) : 1, parts };
});
