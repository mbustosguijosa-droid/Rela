import type { SupabaseClient } from "@supabase/supabase-js";
import { releasesByIds, type ReleaseRow } from "./releases";

export type Twin = { user_id: string; match: number; common: number; agree: ReleaseRow[] };

/**
 * Gemelos de oído: gente que puntúa como tú (no solo que escucha lo mismo).
 * Se compara la diferencia media de nota en los discos que tenéis en común; con más discos, más fiable.
 */
export async function getTwins(sb: SupabaseClient, userId: string, limit = 12): Promise<{ twins: Twin[]; opposite: Twin | null; mine: number }> {
  const { data: mine } = await sb.from("ratings").select("release_id, overall").eq("user_id", userId).not("overall", "is", null).limit(1000);
  const M = new Map((mine ?? []).map((r) => [Number(r.release_id), Number(r.overall)]));
  if (M.size < 2) return { twins: [], opposite: null, mine: M.size };
  const { data: others } = await sb.from("ratings").select("user_id, release_id, overall").in("release_id", [...M.keys()].slice(0, 300)).neq("user_id", userId).not("overall", "is", null).limit(8000);
  const per = new Map<string, { diff: number; n: number; close: { id: number; d: number }[] }>();
  for (const r of others ?? []) {
    const mineScore = M.get(Number(r.release_id)); if (mineScore == null) continue;
    const d = Math.abs(mineScore - Number(r.overall));
    const p = per.get(r.user_id) ?? { diff: 0, n: 0, close: [] };
    p.diff += d; p.n++; p.close.push({ id: Number(r.release_id), d }); per.set(r.user_id, p);
  }
  const scored = [...per.entries()].filter(([, p]) => p.n >= 2).map(([user_id, p]) => {
    const avg = p.diff / p.n;
    const match = Math.round(Math.max(5, Math.min(99, 100 - avg * 16)));
    // Orden: parecido, pero premiando tener más discos en común
    return { user_id, match, common: p.n, rank: match * Math.min(1, 0.55 + p.n / 10), close: p.close.sort((a, b) => a.d - b.d).slice(0, 3).map((c) => c.id) };
  });
  const best = [...scored].sort((a, b) => b.rank - a.rank).slice(0, limit);
  const opp = scored.filter((s) => s.common >= 3).sort((a, b) => a.match - b.match)[0] ?? null;
  const rels = await releasesByIds(sb, [...new Set([...best, ...(opp ? [opp] : [])].flatMap((s) => s.close))]);
  const view = (s: (typeof scored)[number]): Twin => ({ user_id: s.user_id, match: s.match, common: s.common, agree: s.close.map((id) => rels.get(id)).filter(Boolean) as ReleaseRow[] });
  return { twins: best.map(view), opposite: opp && opp.match < 60 ? view(opp) : null, mine: M.size };
}
