import type { Metadata } from "next";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseEnv } from "@/lib/supabase/env";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAlbum } from "@/lib/deezer";
import { haySobres } from "@/lib/sobres";
import { headers } from "next/headers";

export const metadata: Metadata = { title: "Estado", robots: { index: false } };
export const dynamic = "force-dynamic";

type Check = { name: string; ok: boolean; detail: string };

async function runChecks(): Promise<Check[]> {
  const checks: Check[] = [];
  const env = supabaseEnv();
  checks.push({
    name: "Variables de Supabase en Vercel",
    ok: !!env,
    detail: env ? `URL: ${env.url}` : "Faltan NEXT_PUBLIC_SUPABASE_URL o la clave pública. Revisa Settings → Environment Variables y haz Redeploy.",
  });
  if (env) {
    const sb = await supabaseServer();
    try {
      const { error } = await sb!.from("profiles").select("id", { count: "exact", head: true });
      checks.push({
        name: "Conexión con la base de datos",
        ok: !error,
        detail: error
          ? error.message.includes("does not exist") || error.code === "42P01" || error.code === "PGRST205"
            ? "Conecta, pero faltan las tablas. Ejecuta supabase/schema.sql en el SQL Editor de Supabase."
            : `Error: ${error.message}`
          : "Conecta y las tablas existen.",
      });
      const tables = ["releases", "ratings", "track_ratings", "reviews", "review_reactions", "replies", "follows", "reports", "artist_follows", "messages", "blocks", "music_links", "now_playing", "music_snapshots", "notifications", "admins", "subscriptions", "billing", "pro_interest", "challenges_done", "bets", "concerts", "quiz_scores", "clubs", "club_members", "club_messages", "push_subs", "ear_waves"];
      const missing: string[] = [];
      for (const t of tables) {
        const { error: e } = await sb!.from(t).select("*").limit(0); // con «head» la librería calla los 404: una tabla que falta parecía creada
        if (e) missing.push(t);
      }
      checks.push({ name: "Tablas de Rela", ok: missing.length === 0, detail: missing.length ? `Faltan: ${missing.join(", ")}. Ejecuta en Supabase los archivos SQL que falten (schema.sql y después los numerados de la carpeta supabase, en orden).` : `Las ${tables.length + 1} tablas están creadas.` });
      const { error: sin016 } = await sb!.from("club_messages").select("hidden", { head: true }).limit(1);
      checks.push({ name: "Denunciar mensajes de los clubes", ok: !sin016, detail: sin016 ? "Falta ejecutar supabase/016_denuncias_clubes.sql. Mientras tanto, el botón no se enseña." : "Activado." });
    } catch (e) {
      checks.push({ name: "Conexión con la base de datos", ok: false, detail: `No se pudo conectar: ${(e as Error).message}` });
    }
  }
  if (env) {
    try {
      const res = await fetch(`${env.url}/auth/v1/settings`, { headers: { apikey: env.key }, cache: "no-store" });
      const st = await res.json();
      checks.push({ name: "Inicio de sesión con email", ok: !!st?.external?.email, detail: st?.external?.email ? "Activado." : "Desactivado en Supabase (Authentication → Sign In / Providers → Email)." });
      checks.push({ name: "Inicio de sesión con Google", ok: !!st?.external?.google, detail: st?.external?.google
        ? "Activado en este proyecto de Supabase. Si aún falla, revisa la URI de redireccionamiento en Google y los usuarios de prueba."
        : `Desactivado en el proyecto ${env.url}. Actívalo en Authentication → Sign In / Providers → Google y pulsa Save (comprueba que es este mismo proyecto).` });
    } catch {
      checks.push({ name: "Ajustes de inicio de sesión", ok: false, detail: "No se pudieron leer." });
    }
  }
  const adm = !!(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY);
  const sp = !!(process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET);
  checks.push({ name: "Spotify directo (opcional)", ok: true, detail: sp ? "Claves configuradas. El botón solo aparece si pones SPOTIFY_DIRECT = 1 en Vercel." : "No hace falta: la música se conecta con Last.fm." });
  {
    const s = process.env.APP_SIGNING_SECRET?.trim() ?? "";
    checks.push({ name: "Secreto de firma propio", ok: s.length >= 32, detail: s.length >= 32 ? "APP_SIGNING_SECRET configurado."
      : `${s ? "APP_SIGNING_SECRET es demasiado corto y no se usa" : "Falta APP_SIGNING_SECRET en Vercel"}: pon un texto aleatorio de 32 caracteres o más (por ejemplo, el que da «openssl rand -base64 48»). Mientras tanto se firma con la clave de Supabase, y si la cambias dejan de valer los enlaces de baja ya enviados.` });
    const { error } = await supabaseAdmin()?.from("limites").select("n").limit(0) ?? { error: true };
    checks.push({ name: "Límite de búsquedas y borrado de cuenta", ok: !error, detail: !error ? "Activado."
      : adm ? "Falta ejecutar supabase/018_cuenta.sql. Mientras tanto, el límite se cuenta en la memoria de cada servidor." : "Falta SUPABASE_SERVICE_ROLE_KEY en Vercel: sin ella nadie puede borrar su cuenta desde la web y el límite se cuenta en la memoria de cada servidor." });
  }
  checks.push(await haySobres() ? { name: "Mandar discos cerrados", ok: true, detail: "Activado." } : { name: "Mandar discos cerrados", ok: false, detail: "Falta ejecutar supabase/019_sobres.sql (o SUPABASE_SERVICE_ROLE_KEY en Vercel). Mientras tanto, el botón no aparece y lo demás funciona igual." });
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const redirect = process.env.SPOTIFY_REDIRECT_URI || `https://${host}/api/spotify/callback`;
  checks.push({ name: "Redirect URI para Spotify (cópiala tal cual)", ok: true, detail: redirect });
  const lfKey = (process.env.LASTFM_API_KEY ?? "").trim();
  if (!lfKey) {
    checks.push({ name: "Last.fm", ok: false, detail: "Falta LASTFM_API_KEY en Vercel (Settings → Environment Variables) y después Redeploy." });
  } else {
    let detail = "", ok = false;
    try {
      const r = await fetch(`https://ws.audioscrobbler.com/2.0/?method=user.getinfo&user=rj&format=json&api_key=${encodeURIComponent(lfKey)}`, { cache: "no-store" });
      const j = await r.json();
      ok = !!j?.user;
      detail = ok ? "LASTFM_API_KEY configurada y funcionando."
        : j?.error === 10 ? "La clave no es válida. Copia la línea «API key» de Last.fm (no el «Shared secret»), sin espacios, y haz Redeploy."
        : `Last.fm responde con un error: ${j?.message ?? r.status}.`;
    } catch { detail = "No se pudo contactar con Last.fm ahora mismo."; }
    checks.push({ name: "Last.fm", ok, detail });
  }
  checks.push({ name: "Escuchas de amigos en directo (Spotify)", ok: true, detail: adm ? "Clave secreta configurada: se actualiza aunque tus amigos no tengan Rela abierto." : "Sin clave secreta: lo que escuchan tus amigos en Spotify se actualiza cuando ellos abren Rela (opcional)." });
  const a = await getAlbum(302867697);
  {
    const miss = ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "STRIPE_PRICE_PRO_MONTH", "STRIPE_PRICE_PRO_YEAR", "STRIPE_PRICE_ARTIST_MONTH", "STRIPE_PRICE_ARTIST_YEAR", "SUPABASE_SERVICE_ROLE_KEY"]
      .filter((k) => !(process.env[k] || (k === "SUPABASE_SERVICE_ROLE_KEY" && process.env.SUPABASE_SECRET_KEY)));
    checks.push({ name: "Pagos (Rela Pro y Artist Pro)", ok: miss.length === 0, detail: miss.length ? `Aún sin activar: faltan ${miss.join(", ")} en Vercel. Mientras tanto, quien pulsa «Comprar» queda apuntado en la lista de espera.` : "Stripe configurado: se puede cobrar." });
  }
  {
    const has = (...k: string[]) => k.every((x) => !!process.env[x]);
    const cron = has("CRON_SECRET") && adm;
    checks.push({ name: "Tarea diaria (apuestas, fans, descubrimientos)", ok: cron, detail: cron ? "CRON_SECRET y clave secreta configuradas: se ejecuta cada día a las 04:17 (UTC)." : "Falta CRON_SECRET (cualquier texto largo y aleatorio) o SUPABASE_SERVICE_ROLE_KEY en Vercel. Sin ella, las apuestas no se cierran solas." });
    const push = has("NEXT_PUBLIC_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "NOTIFY_WEBHOOK_SECRET") && adm;
    checks.push({ name: "Avisos al móvil (opcional)", ok: true, detail: push ? "Activados. Recuerda el webhook de Supabase en la tabla notifications hacia /api/notify." : "Sin activar: faltan NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY y NOTIFY_WEBHOOK_SECRET (ver NOCHE.md)." });
    checks.push({ name: "Resumen semanal por correo (opcional)", ok: true, detail: has("RESEND_API_KEY") ? `Activado (remitente: ${process.env.EMAIL_FROM || "onboarding@resend.dev, solo para pruebas"}).` : "Sin activar: falta RESEND_API_KEY." });
    checks.push({ name: "Analítica (opcional)", ok: true, detail: has("NEXT_PUBLIC_POSTHOG_KEY") ? "PostHog activado." : "Sin activar: falta NEXT_PUBLIC_POSTHOG_KEY." });
    checks.push({ name: "Moderación automática con Claude (opcional)", ok: true, detail: has("ANTHROPIC_API_KEY") ? "Activada: las reseñas y respuestas dudosas pasan a /moderacion." : "Sin activar: falta ANTHROPIC_API_KEY." });
  }
  checks.push({ name: "Catálogo de Deezer", ok: !!a, detail: a ? `Responde (ejemplo: ${a.title})` : "No responde ahora mismo." });
  return checks;
}

export default async function Estado() {
  const checks = await runChecks();
  const allOk = checks.every((c) => c.ok);
  return (
    <div className="wrap" data-estado>
      <section className="hello">
        <h1>{allOk ? <>Todo <em>en orden</em></> : "Hay algo por revisar"}</h1>
        <p>Comprobación de la configuración de Rela.</p>
      </section>
      <section className="section">
        {checks.map((c) => (
          <div key={c.name} className="size-note" style={{ marginBottom: 12 }}>
            <span className={`tier ${c.ok ? "under" : "main"}`} style={{ color: c.ok ? "var(--hi)" : "var(--lo)" }}>{c.ok ? "OK" : "Revisar"}</span>
            <div><b>{c.name}</b><span className="muted">{c.detail}</span></div>
          </div>
        ))}
      </section>
    </div>
  );
}
