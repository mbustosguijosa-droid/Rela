import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { withLive, type Bet } from "@/lib/bets";
import { getArtist, pool } from "@/lib/deezer";
import { weeklyDigest } from "@/lib/push";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

/**
 * Tarea diaria (Vercel Cron, ver vercel.json):
 * 1. Resuelve las apuestas abiertas (ganadas si llegaron al objetivo; perdidas si pasó el plazo).
 * 2. Actualiza los fans de los artistas que alguien puntuó (para «Lo escuché primero»).
 * 3. Avisa a quien descubrió un artista cuando este duplica, quintuplica o multiplica por 10 sus fans.
 * 4. Tira las cuentas caducadas del límite de búsquedas (huellas de IP y de cuenta).
 * 5. Los lunes, manda el resumen semanal por correo (solo si RESEND_API_KEY está configurada).
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "no" }, { status: 401 });
  const admin = supabaseAdmin();
  if (!admin) return NextResponse.json({ error: "falta SUPABASE_SERVICE_ROLE_KEY" }, { status: 503 });
  const out: Record<string, number> = { bets: 0, artists: 0, notices: 0 };

  // Primero, para que un fallo más abajo no deje huellas guardadas más de un día. Sin 018_cuenta.sql no hace nada
  await admin.from("limites").delete().lte("caduca", new Date().toISOString());

  // 1) Apuestas
  const { data: open } = await admin.from("bets").select("*").eq("status", "open").order("deadline").limit(80);
  if (open?.length) { const res = await withLive(open as Bet[]); out.bets = res.filter((b) => b.status !== "open").length; }

  // 2) Fans de artistas puntuados pronto (los datos más viejos primero)
  const { data: rels } = await admin.from("releases").select("artist_id, artist_fans, cached_at").lt("artist_fans", 100_000).order("cached_at").limit(400);
  const artists = [...new Map((rels ?? []).map((r) => [Number(r.artist_id), r])).keys()].slice(0, 90);
  const fresh = await pool(artists, 4, (id) => getArtist(id));
  const now = new Map<number, number>();
  await pool(artists.map((id, i) => [id, fresh[i]?.nb_fan] as const).filter(([, n]) => n != null), 4, async ([id, n]) => {
    now.set(id, n!); out.artists++;
    await admin.from("releases").update({ artist_fans: n, cached_at: new Date().toISOString() }).eq("artist_id", id);
  });

  // 3) Avisos de descubrimiento (×2, ×5, ×10), una sola vez por umbral
  if (now.size) {
    const { data: rs } = await admin.from("ratings").select("user_id, fans_at, releases!inner(artist_id, artist_name)").in("releases.artist_id", [...now.keys()]).not("fans_at", "is", null).limit(3000);
    for (const r of (rs ?? []) as unknown as { user_id: string; fans_at: number; releases: { artist_id: number; artist_name: string } }[]) {
      const g = (now.get(r.releases.artist_id) ?? 0) / Math.max(1, r.fans_at);
      const step = g >= 10 ? 10 : g >= 5 ? 5 : g >= 2 ? 2 : 0;
      if (!step) continue;
      const detail = `${r.releases.artist_name}|${r.releases.artist_id}|${step}`;
      const { count } = await admin.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", r.user_id).eq("kind", "early").eq("detail", detail);
      if (count) continue;
      await admin.from("notifications").insert({ user_id: r.user_id, actor_id: r.user_id, kind: "early", detail });
      out.notices++;
    }
  }
  // 4) Resumen semanal por correo
  if (new Date().getUTCDay() === 1) out.emails = await weeklyDigest(admin);
  // 5) Limpieza de rondas de AUX Battle de hace más de un día
  await admin.from("aux_answers").delete().lt("created_at", new Date(Date.now() - 86400_000).toISOString());
  return NextResponse.json({ ok: true, ...out });
}
