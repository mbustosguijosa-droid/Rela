import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { DICTS } from "./i18n";
import { SITE } from "./site";
import { avisoPermitido } from "./imagenes";

/* Avisos fuera de la web: al móvil (Web Push) y por correo (Resend).
   Cada uno se activa solo si su clave está en Vercel; si falta, no hace nada. */

export const pushConfigured = () => !!(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
export const emailConfigured = () => !!process.env.RESEND_API_KEY;

type N = { user_id: string; actor_id: string | null; kind: string; release_id: number | null; detail: string | null };

/** Texto corto del aviso para la notificación del móvil (en español: aún no guardamos el idioma de cada persona). */
export async function notifText(sb: SupabaseClient, n: N): Promise<{ title: string; body: string; url: string } | null> {
  const t = DICTS.es;
  const [actor, rel] = await Promise.all([
    n.actor_id ? sb.from("profiles").select("name, handle").eq("id", n.actor_id).maybeSingle() : Promise.resolve({ data: null }),
    n.release_id ? sb.from("releases").select("title, artist_name").eq("id", n.release_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const who = actor.data ? actor.data.name || "@" + actor.data.handle : "Alguien";
  const disc = rel.data ? `${rel.data.title} · ${rel.data.artist_name}` : "";
  const album = n.release_id ? `/album/${n.release_id}` : "/avisos";
  const [a, id, x] = (n.detail ?? "||").split("|");
  switch (n.kind) {
    case "like": return { title: who, body: `${t.grow.nLike} ${disc}`, url: album };
    case "react": return { title: who, body: `${t.grow.nReact} ${disc}`, url: album };
    case "reply": return { title: who, body: `${t.grow.nReply} ${disc}${n.detail ? ` — “${n.detail.slice(0, 80)}”` : ""}`, url: album };
    case "follow": return { title: who, body: t.grow.nFollow, url: actor.data ? `/u/${actor.data.handle}` : "/avisos" };
    case "fav_rated": return { title: who, body: `${t.grow.nFavRated(n.detail ?? "")} ${disc}`, url: album };
    case "wave": return { title: who, body: t.freq.notifWave(t.freq.waves[(n.detail ?? "oido") as "oido"] ?? ""), url: actor.data ? `/u/${actor.data.handle}` : "/frecuencias" };
    case "wave_match": return { title: "¡Conexión!", body: `${who} ${t.freq.notifMatch}`, url: actor.data ? `/u/${actor.data.handle}` : "/frecuencias" };
    case "early": return { title: "Lo escuchaste primero", body: t.early.notif(a, x), url: `/artista/${id}` };
    case "bet_won": return { title: "Apuesta ganada", body: t.bets.notifWon(a), url: `/apuesta/${id}` };
    case "bet_lost": return { title: "Apuesta cerrada", body: t.bets.notifLost(a), url: `/apuesta/${id}` };
    default: return null;
  }
}

/** Manda un aviso a todos los dispositivos de una persona. Borra las suscripciones que ya no existen. */
export async function sendPush(admin: SupabaseClient, userId: string, msg: { title: string; body: string; url: string }) {
  if (!pushConfigured()) return 0;
  const webpush = (await import("web-push")).default;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || SITE, process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
  const { data: subs } = await admin.from("push_subs").select("endpoint, p256dh, auth").eq("user_id", userId);
  let sent = 0;
  for (const s of subs ?? []) {
    if (!avisoPermitido(s.endpoint)) continue; // guardada antes de comprobar las direcciones
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(msg), { TTL: 86400, urgency: "normal" });
      sent++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await admin.from("push_subs").delete().eq("endpoint", s.endpoint);
    }
  }
  return sent;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Correo con Resend. Remitente configurable con EMAIL_FROM (dominio verificado en Resend). */
export async function sendEmail(to: string, subject: string, lines: { text: string; url: string }[]) {
  const key = process.env.RESEND_API_KEY; if (!key) return false;
  const items = lines.map((l) => `<li style="margin:0 0 10px"><a href="${SITE}${l.url}" style="color:#1a1a1a">${esc(l.text)}</a></li>`).join("");
  const html = `<div style="font-family:Georgia,serif;background:#f4efe4;padding:28px;color:#1a1a1a">
<h1 style="font-family:Helvetica,Arial,sans-serif;font-size:22px;margin:0 0 6px">Rela Music</h1>
<p style="margin:0 0 18px;color:#555">${esc(subject)}</p><ul style="padding-left:18px">${items}</ul>
<p style="margin-top:22px"><a href="${SITE}/avisos" style="background:#1a1a1a;color:#f4efe4;padding:10px 16px;border-radius:99px;text-decoration:none">Ver todo en Rela</a></p>
<p style="font-size:12px;color:#777;margin-top:26px">Puedes dejar de recibir este correo en ${esc(SITE)}/avisos.</p></div>`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM || "Rela Music <onboarding@resend.dev>", to: [to], subject, html }),
  }).catch(() => null);
  return !!r?.ok;
}

/** Resumen semanal: a quien tenga avisos sin leer de los últimos 7 días y no lo haya desactivado. */
export async function weeklyDigest(admin: SupabaseClient) {
  if (!emailConfigured()) return 0;
  const since = new Date(Date.now() - 7 * 864e5).toISOString();
  const { data: rows } = await admin.from("notifications").select("user_id, actor_id, kind, release_id, detail").eq("read", false).gte("created_at", since).order("created_at", { ascending: false }).limit(2000);
  const byUser = new Map<string, N[]>();
  for (const n of rows ?? []) { const l = byUser.get(n.user_id) ?? []; if (l.length < 8) l.push(n); byUser.set(n.user_id, l); }
  if (!byUser.size) return 0;
  const { data: off } = await admin.from("profiles").select("id").in("id", [...byUser.keys()]).eq("email_digest", false);
  for (const p of off ?? []) byUser.delete(p.id);
  let sent = 0;
  for (const [uid, list] of [...byUser].slice(0, 200)) {
    const { data: u } = await admin.auth.admin.getUserById(uid);
    const email = u?.user?.email; if (!email) continue;
    const lines = (await Promise.all(list.map((n) => notifText(admin, n)))).filter((x): x is NonNullable<typeof x> => !!x).map((m) => ({ text: `${m.title}: ${m.body}`, url: m.url }));
    if (lines.length && await sendEmail(email, `Tienes ${list.length} aviso${list.length > 1 ? "s" : ""} esta semana`, lines)) sent++;
  }
  return sent;
}
