import { logTech } from "@/lib/log";
import type { SupabaseClient } from "@supabase/supabase-js";
import { fansDe, pool } from "./deezer";
import { supabaseAdmin } from "./supabase/admin";

/** Reglas de las apuestas de oído. */
export const BET = {
  minFans: 300, maxFans: 100_000, days: 90, openLimit: 3, openLimitPro: 6, minStake: 10, maxStake: 500,
  /** Lo que se gana (además de recuperar lo apostado) según el objetivo: más difícil, más premio. */
  payout: { 2: 2, 3: 4, 5: 9 } as Record<number, number>,
} as const;
export const MULTIPLIERS = [2, 3, 5] as const;

export type Bet = {
  id: string; user_id: string; artist_id: number; artist_name: string; picture_url: string | null;
  fans_start: number; multiplier: number; target: number; stake: number; deadline: string;
  status: "open" | "won" | "lost"; fans_end: number | null; resolved_at: string | null; created_at: string;
};
export type BetView = Bet & { fans_now: number; progress: number; daysLeft: number };

/** Cuánta XP se puede apostar: mínimo 10, hasta una cuarta parte de tu XP (máximo 500). */
export const maxStake = (xp: number) => Math.max(BET.minStake, Math.min(BET.maxStake, Math.floor(xp * 0.25)));
/** XP que deja una apuesta resuelta: lo ganado o lo perdido. */
export const betXp = (b: Pick<Bet, "status" | "stake" | "multiplier">) => (b.status === "won" ? b.stake * (BET.payout[b.multiplier] ?? 1) : b.status === "lost" ? -b.stake : 0);

const DAY = 864e5;

/**
 * Comprueba las apuestas abiertas con los fans de hoy (Deezer, caché de una hora) y, si hay clave de servidor,
 * las cierra: ganada en cuanto llega al objetivo; perdida si pasa el plazo sin llegar. Avisa a quien apostó.
 */
export async function withLive(bets: Bet[]): Promise<BetView[]> {
  const open = bets.filter((b) => b.status === "open");
  const fans = await pool(open, 4, (b) => fansDe(b.artist_id));
  const now = new Map(open.map((b, i) => [b.id, fans[i]]));
  const admin = supabaseAdmin();
  const out: BetView[] = [];
  for (const b of bets) {
    let cur = b;
    const f = now.get(b.id);
    if (b.status === "open" && f != null) {
      const expired = Date.now() > new Date(b.deadline).getTime();
      const status = f >= b.target ? "won" : expired ? "lost" : null;
      if (status && admin) {
        const patch = { status, fans_end: f, resolved_at: new Date().toISOString() };
        const { data } = await admin.from("bets").update(patch).eq("id", b.id).eq("status", "open").select("id");
        if (data?.length) {
          cur = { ...b, ...patch } as Bet;
          await admin.from("notifications").insert({ user_id: b.user_id, actor_id: b.user_id, kind: status === "won" ? "bet_won" : "bet_lost", detail: `${b.artist_name}|${b.id}` });
        }
      }
    }
    const fn = cur.fans_end ?? now.get(b.id) ?? cur.fans_start;
    const span = Math.max(1, cur.target - cur.fans_start);
    out.push({ ...cur, fans_now: fn, progress: Math.max(0, Math.min(1, (fn - cur.fans_start) / span)), daysLeft: Math.max(0, Math.ceil((new Date(cur.deadline).getTime() - Date.now()) / DAY)) });
  }
  return out;
}

/** Apuestas de una persona (null si la tabla aún no existe). */
export async function getUserBets(sb: SupabaseClient, userId: string): Promise<BetView[] | null> {
  const { data, error } = await sb.from("bets").select("*").eq("user_id", userId).neq("status", "void").order("created_at", { ascending: false }).limit(60);
  if (error) return null;
  return withLive(data as Bet[]);
}

export async function getBet(sb: SupabaseClient, id: string): Promise<BetView | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await sb.from("bets").select("*").eq("id", id).maybeSingle();
  return data ? (await withLive([data as Bet]))[0] : null;
}

/** Lo que pasa en la comunidad: apuestas abiertas recientes, aciertos recientes y quién acierta más. */
export async function getBetsBoard(sb: SupabaseClient) {
  const { data, error } = await sb.from("bets").select("*").neq("status", "void").order("created_at", { ascending: false }).limit(400);
  if (error || !data) { logTech("apuestas", error); return null; }
  const all = data as Bet[];
  const open = await withLive(all.filter((b) => b.status === "open").slice(0, 12));
  const wins = all.filter((b) => b.status === "won").sort((a, b) => (b.resolved_at ?? "").localeCompare(a.resolved_at ?? "")).slice(0, 8);
  const per = new Map<string, { won: number; lost: number; xp: number }>();
  for (const b of all) {
    if (b.status === "open") continue;
    const p = per.get(b.user_id) ?? { won: 0, lost: 0, xp: 0 };
    if (b.status === "won") p.won++; else p.lost++;
    p.xp += betXp(b); per.set(b.user_id, p);
  }
  const best = [...per.entries()].map(([user_id, p]) => ({ user_id, ...p, rate: p.won / Math.max(1, p.won + p.lost) }))
    .filter((p) => p.won > 0).sort((a, b) => b.xp - a.xp || b.rate - a.rate).slice(0, 10);
  return { open, wins, best };
}
