"use server";

import { logTech } from "@/lib/log";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { screen } from "@/lib/moderation";
import { TABLA_OCULTABLE, type Denunciable } from "@/lib/denuncias";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { ensureRelease } from "@/lib/releases";
import { avisoPermitido, fotoSegura } from "@/lib/imagenes";
import { MAX_CANCIONES, notaFinal, notaValida, repartoNotas, type Cambios, type Notas } from "@/lib/notas";
import { getT } from "@/lib/i18n-server";
import { dentroDelLimite } from "@/lib/limite";
import { tiraFotosViejas } from "@/lib/fotos";

const E = async () => (await getT()).t.errors;

type Result = { ok: true } | { ok: false; error: string };
const needLogin = async () => ({ ok: false, error: (await E()).login }) as const;
/** Texto de error para la persona: el límite anti-spam se explica; lo demás es técnico y va al registro del servidor. */
const errText = async (e: { code?: string; message: string } | null | undefined, fallback = "") => {
  if (e?.message?.includes("rate_limit")) return (await getT()).t.grow.tooFast;
  logTech("base de datos", e);
  return fallback || (await E()).later;
};

async function viewerOrNull() {
  const v = await getViewer();
  return v.sb && v.user ? { sb: v.sb, user: v.user, profile: v.profile } : null;
}

/* ---------- Notas ---------- */
type Viewer = NonNullable<Awaited<ReturnType<typeof viewerOrNull>>>;

/** Guarda solo lo que ha cambiado. `parcial`: lo demás está guardado, pero alguna nota apunta a una canción que el disco no tiene. */
export async function saveRating(releaseId: number, r: Cambios): Promise<Result | { ok: false; error: string; parcial: true }> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const res = await saveRatingFor(v, releaseId, r);
  if (res.ok || "parcial" in res) revalidatePath(`/album/${releaseId}`);
  return res;
}

/** Guarda la nota de un disco para una persona ya autenticada. Solo acepta canciones que existen en el disco. */
async function saveRatingFor(v: Viewer, releaseId: number, r: Cambios): Promise<Result | { ok: false; error: string; parcial: true }> {
  // La ficha guardada puede estar a medias (Deezer manda 25 canciones por disco): si falta alguna que se ha puntuado, se pide otra vez
  const ultima = Math.max(-1, r.fav ?? -1, ...Object.keys(r.tracks ?? {}).map(Number).filter(Number.isInteger));
  const rel = await ensureRelease(v.sb, releaseId, Math.min(ultima + 1, 300)); if (!rel) return { ok: false, error: (await E()).noRecord };
  const n = Math.min(rel.tracks?.length || 200, MAX_CANCIONES);
  const okIdx = (i: number) => Number.isInteger(i) && i >= 0 && i < n;
  const { buenas, fuera } = repartoNotas(r.tracks, n);
  const mias = () => v.sb.from("track_ratings");
  // Primero se guarda y luego se borra lo que la persona ha quitado: un fallo a medias no deja el disco sin notas
  if (buenas.length) {
    const { error } = await mias().upsert(buenas.map(([i, s]) => ({ user_id: v.user.id, release_id: releaseId, track_index: i, score: s })));
    if (error) return { ok: false, error: await errText(error) };
  }
  const quitadas = Object.entries(r.tracks ?? {}).filter(([, s]) => s === null).map(([i]) => +i).filter((i) => Number.isInteger(i) && i >= 0 && i < MAX_CANCIONES);
  if (quitadas.length) {
    const { error } = await mias().delete().eq("user_id", v.user.id).eq("release_id", releaseId).in("track_index", quitadas);
    if (error) return { ok: false, error: await errText(error) };
  }
  // La nota final sale de lo que hay en la cuenta, no de lo que cree tener este navegador
  const [{ data: todas, error: e1 }, { data: antes, error: e2 }] = await Promise.all([
    mias().select("score").eq("user_id", v.user.id).eq("release_id", releaseId),
    v.sb.from("ratings").select("overall, manual").eq("user_id", v.user.id).eq("release_id", releaseId).maybeSingle(),
  ]);
  if (e1 || e2) return { ok: false, error: await errText(e1 ?? e2) };
  const pedida = r.overall === undefined && antes?.manual ? Number(antes.overall) : r.overall;
  const aMano = notaValida(pedida) ? pedida : null;
  const { error } = await v.sb.from("ratings").upsert({
    user_id: v.user.id, release_id: releaseId, overall: notaFinal(aMano, (todas ?? []).map((x) => Number(x.score))), manual: aMano != null, updated_at: new Date().toISOString(),
    ...(r.fav !== undefined ? { fav_track: r.fav != null && okIdx(r.fav) ? r.fav : null } : {}),
    ...(r.listened !== undefined || !antes ? { listened: !!r.listened } : {}),
    ...(r.liked !== undefined ? { liked: !!r.liked } : {}),
  });
  if (error) return { ok: false, error: await errText(error) };
  // Nunca decir «guardado» si alguna nota no ha entrado
  return fuera ? { ok: false, error: (await E()).noTrack, parcial: true } : { ok: true };
}

/** Notas puestas sin cuenta (guardadas en el navegador): al entrar, y solo si la persona acepta, pasan al perfil.
 *  Nunca pisan una nota que ya exista en la cuenta. Devuelve los discos importados y los descartados
 *  (ya puntuados, vacíos o que ya no están en el catálogo) para que el navegador borre ambos. */
export async function importLocalRatings(items: { id: number; r: Notas }[]): Promise<{ ok: true; imported: number[]; skipped: number[] } | { ok: false; error: string }> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const list = (Array.isArray(items) ? items : []).filter((x) => Number.isInteger(x?.id) && x.id > 0 && x.r?.tracks && typeof x.r.tracks === "object").slice(0, 30);
  if (!list.length) return { ok: true, imported: [], skipped: [] };
  const { data: have, error } = await v.sb.from("ratings").select("release_id").eq("user_id", v.user.id).in("release_id", list.map((x) => x.id));
  if (error) return { ok: false, error: await errText(error) };
  const taken = new Set((have ?? []).map((x: { release_id: number }) => Number(x.release_id)));
  const imported: number[] = [], skipped: number[] = [];
  const gone = (await E()).noRecord;
  const todo = list.filter(({ id, r }) => {
    const empty = !Object.values(r.tracks).some((s) => typeof s === "number" && s >= 1 && s <= 10) && !(typeof r.overall === "number");
    if (taken.has(id) || empty) { skipped.push(id); return false; }
    return true;
  });
  // En tandas de 5, para no pasarse del tiempo máximo de la función
  for (let k = 0; k < todo.length; k += 5) {
    const batch = todo.slice(k, k + 5);
    const res = await Promise.all(batch.map(({ id, r }) => saveRatingFor(v, id, r).catch(() => ({ ok: false as const, error: "" }))));
    // Si falla por otra cosa (red, límite anti-spam) no se marca: se queda en el navegador para otra vez
    res.forEach((x, j) => { if (x.ok) imported.push(batch[j].id); else if (x.error === gone) skipped.push(batch[j].id); });
  }
  if (imported.length) revalidatePath("/perfil");
  return { ok: true, imported, skipped };
}

/** Tus últimos discos puntuados enteros, con todas sus notas: los lomos de tu balda. Sin contar `menos`. */
export async function misLomos(menos: number) {
  const v = await viewerOrNull(); if (!v) return [];
  const { data: ds } = await v.sb.from("ratings").select("release_id, overall").eq("user_id", v.user.id).neq("release_id", Number(menos) || 0).order("updated_at", { ascending: false }).limit(18);
  const ids = (ds ?? []).map((d) => Number(d.release_id)); if (!ids.length) return [];
  const [{ data: ns }, { data: rs }] = await Promise.all([
    v.sb.from("track_ratings").select("release_id, track_index, score").eq("user_id", v.user.id).in("release_id", ids),
    v.sb.from("releases").select("id, title, artist_name, tracks").in("id", ids),
  ]);
  return (ds ?? []).flatMap((d) => {
    const r = rs?.find((x) => Number(x.id) === Number(d.release_id)), n = r?.tracks?.length ?? 0; if (!r || !n) return [];
    const notas = Array<number | null>(n).fill(null);
    for (const x of ns ?? []) if (Number(x.release_id) === Number(r.id) && x.track_index < n) notas[x.track_index] = Number(x.score);
    return notas.includes(null) ? [] : [{ id: Number(r.id), title: r.title as string, artist: r.artist_name as string, notas, media: Number(d.overall) }];
  }).slice(0, 14).reverse();
}

/** Título y portada de discos puntuados sin cuenta (para «Tus discos» de la portada). */
export async function discCards(ids: number[]): Promise<Record<number, { title: string; artist: string; cover: string; total: number }>> {
  const list = (Array.isArray(ids) ? ids : []).filter((x) => Number.isInteger(x) && x > 0).slice(0, 12);
  const { getAlbum } = await import("@/lib/deezer");
  const found = await Promise.all(list.map((id) => getAlbum(id).catch(() => null)));
  return Object.fromEntries(found.flatMap((a) => a ? [[a.id, { title: a.title, artist: a.artist.name, cover: a.cover_big, total: a.tracks.data.length }]] : []));
}

/* ---------- Top 4 y "en bucle" ---------- */
export async function toggleTop4(releaseId: number): Promise<Result> {
  const v = await viewerOrNull(); if (!v || !v.profile) return needLogin();
  await ensureRelease(v.sb, releaseId);
  const favs = (v.profile.favorites ?? []).map(Number);
  let next: number[];
  if (favs.includes(releaseId)) next = favs.filter((x) => x !== releaseId);
  else { if (favs.length >= 4) return { ok: false, error: (await E()).top4Full }; next = [...favs, releaseId]; }
  const { error } = await v.sb.from("profiles").update({ favorites: next }).eq("id", v.user.id);
  if (error) return { ok: false, error: await errText(error) };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setTop4(ids: number[]): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const { error } = await v.sb.from("profiles").update({ favorites: ids.slice(0, 4) }).eq("id", v.user.id);
  if (error) return { ok: false, error: await errText(error) };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setLoop(releaseId: number | null): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  if (releaseId) await ensureRelease(v.sb, releaseId);
  const { error } = await v.sb.from("profiles").update({ loop_release_id: releaseId }).eq("id", v.user.id);
  if (error) return { ok: false, error: await errText(error) };
  revalidatePath("/", "layout");
  return { ok: true };
}

/* ---------- Reseñas, reacciones y respuestas ---------- */
export async function saveReview(releaseId: number, body: string): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const text = body.trim();
  if (!text) {
    await v.sb.from("reviews").delete().eq("user_id", v.user.id).eq("release_id", releaseId);
  } else {
    if (text.length > 5000) return { ok: false, error: (await E()).reviewLong };
    await ensureRelease(v.sb, releaseId);
    const { data: prev } = await v.sb.from("reviews").select("body").eq("user_id", v.user.id).eq("release_id", releaseId).maybeSingle<{ body: string }>();
    const { data: saved, error } = await v.sb.from("reviews").upsert({ user_id: v.user.id, release_id: releaseId, body: text, updated_at: new Date().toISOString() }, { onConflict: "user_id,release_id" }).select("id").single();
    if (error) return { ok: false, error: await errText(error) };
    // Solo se vuelve a moderar si el texto ha cambiado (guardar sin cambios no gasta una llamada a Claude).
    if (saved && prev?.body !== text) after(() => screen("review", saved.id, text, v.user.id));
  }
  revalidatePath(`/album/${releaseId}`);
  return { ok: true };
}

const KINDS = ["like", "fuego", "acuerdo", "discrepo"] as const;
export async function toggleReaction(reviewId: string, kind: string, on: boolean): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  if (!KINDS.includes(kind as (typeof KINDS)[number])) return { ok: false, error: (await E()).badReaction };
  const q = on
    ? v.sb.from("review_reactions").upsert({ review_id: reviewId, user_id: v.user.id, kind })
    : v.sb.from("review_reactions").delete().eq("review_id", reviewId).eq("user_id", v.user.id).eq("kind", kind);
  const { error } = await q;
  return error ? { ok: false, error: await errText(error) } : { ok: true };
}

export async function addReply(reviewId: string, body: string): Promise<{ ok: true; reply: { id: string; body: string; created_at: string } } | { ok: false; error: string }> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const text = body.trim();
  if (!text) return { ok: false, error: (await E()).writeSomething };
  if (text.length > 1000) return { ok: false, error: (await E()).replyLong };
  const { data, error } = await v.sb.from("replies").insert({ review_id: reviewId, user_id: v.user.id, body: text }).select("id, body, created_at").single();
  if (error || !data) return { ok: false, error: await errText(error, (await E()).cantPublish) };
  after(() => screen("reply", data.id, text, v.user.id));
  return { ok: true, reply: data };
}

const REASONS = ["spam", "odio", "sexual", "suplanta", "otro"];
export async function report(targetType: Denunciable, targetId: string, reason = ""): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const { error } = await v.sb.from("reports").insert({ reporter_id: v.user.id, target_type: targetType, target_id: targetId, reason: REASONS.includes(reason) ? reason : "" });
  if (error?.code === "23505") return { ok: false, error: (await getT()).t.grow.alreadyReported };
  return error ? { ok: false, error: await errText(error) } : { ok: true };
}

/* ---------- Avisos ---------- */
export async function markNotifsRead(): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const { error } = await v.sb.from("notifications").update({ read: true }).eq("user_id", v.user.id).eq("read", false);
  if (!error) revalidatePath("/", "layout");
  return error ? { ok: false, error: await errText(error) } : { ok: true };
}

/* ---------- Moderación (solo admins; la base de datos lo vuelve a comprobar) ---------- */
export async function moderate(targetType: Denunciable, targetId: string, action: "hide" | "restore" | "dismiss"): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const table = TABLA_OCULTABLE[targetType];
  if (table && action !== "dismiss") {
    const { error } = await v.sb.from(table).update({ hidden: action === "hide" }).eq("id", targetId);
    if (error) return { ok: false, error: await errText(error) };
  }
  const { error } = await v.sb.from("reports").update({ status: action === "hide" ? "hidden" : "dismissed" }).eq("target_type", targetType).eq("target_id", targetId);
  revalidatePath("/moderacion");
  return error ? { ok: false, error: await errText(error) } : { ok: true };
}

/* ---------- Amigos ---------- */
export async function toggleFollow(userId: string, on: boolean): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  if (userId === v.user.id) return { ok: false, error: (await E()).selfFollow };
  const { error } = on
    ? await v.sb.from("follows").upsert({ follower_id: v.user.id, followee_id: userId })
    : await v.sb.from("follows").delete().eq("follower_id", v.user.id).eq("followee_id", userId);
  if (error) return { ok: false, error: await errText(error) };
  revalidatePath("/", "layout");
  return { ok: true };
}

/* ---------- Seguir artistas ---------- */
export async function toggleArtistFollow(artist: { id: number; name: string; picture: string | null; fans: number | null }, on: boolean): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const { error } = on
    ? await v.sb.from("artist_follows").upsert({ user_id: v.user.id, artist_id: artist.id, artist_name: artist.name, picture_url: artist.picture, fans: artist.fans })
    : await v.sb.from("artist_follows").delete().eq("user_id", v.user.id).eq("artist_id", artist.id);
  if (error) return { ok: false, error: await errText(error) };
  revalidatePath("/", "layout");
  return { ok: true };
}

/* ---------- Mensajes ---------- */
export async function sendMessage(toId: string, body: string): Promise<{ ok: true; message: { id: string; body: string; created_at: string; sender_id: string; recipient_id: string; read_at: string | null } } | { ok: false; error: string }> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const t = (await getT()).t;
  const text = body.trim();
  if (!text) return { ok: false, error: (await E()).writeSomething };
  if (text.length > 2000) return { ok: false, error: t.dm.tooLong };
  if (toId === v.user.id) return { ok: false, error: t.dm.cantSend };
  const { data, error } = await v.sb.from("messages").insert({ sender_id: v.user.id, recipient_id: toId, body: text }).select("*").single();
  if (error || !data) {
    const m = error?.message ?? "";
    const msg = error?.code === "42501" || /row-level security/i.test(m) ? t.dm.cantSend : await errText(error);
    return { ok: false, error: msg };
  }
  return { ok: true, message: data };
}

export async function markRead(otherId: string): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  await v.sb.from("messages").update({ read_at: new Date().toISOString() }).eq("recipient_id", v.user.id).eq("sender_id", otherId).is("read_at", null);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function toggleBlock(userId: string, on: boolean): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  if (userId === v.user.id) return { ok: false, error: (await E()).later };
  const { error } = on
    ? await v.sb.from("blocks").upsert({ user_id: v.user.id, blocked_id: userId })
    : await v.sb.from("blocks").delete().eq("user_id", v.user.id).eq("blocked_id", userId);
  if (error) return { ok: false, error: await errText(error) };
  // La otra persona deja de seguirte con 015_privacidad_y_bloqueos.sql; tú dejas de seguirla aquí
  if (on) await v.sb.from("follows").delete().eq("follower_id", v.user.id).eq("followee_id", userId);
  revalidatePath("/", "layout");
  return { ok: true };
}

/* ---------- Spotify / Last.fm ---------- */
export async function connectLastfm(username: string): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const t = (await getT()).t.music;
  const u = username.trim().replace(/^@/, "").replace(/^https?:\/\/(www\.)?last\.fm\/user\//i, "").replace(/\/.*$/, "");
  if (!/^[A-Za-z0-9_-]{2,15}$/.test(u)) return { ok: false, error: t.lfmBad };
  const { lastfmConfigured, lastfmUserExists } = await import("@/lib/music");
  if (!lastfmConfigured()) { logTech("Last.fm", "falta LASTFM_API_KEY en Vercel."); return { ok: false, error: t.lfmNoKey }; }
  const name = await lastfmUserExists(u);
  if (!name) return { ok: false, error: t.lfmNotFound(u) };
  const { error } = await v.sb.from("music_links").upsert({ user_id: v.user.id, lastfm_user: name, updated_at: new Date().toISOString() });
  if (error) return { ok: false, error: await errText(error) };
  await v.sb.from("music_snapshots").delete().eq("user_id", v.user.id);
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Trae a Rela los discos que más has escuchado en Last.fm, marcados como escuchados y sin nota. No toca lo que ya tenías. */
export async function importLastfm(): Promise<{ ok: true; added: number; found: number } | { ok: false; error: string }> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const t = (await getT()).t.music;
  const { data: link } = await v.sb.from("music_links").select("lastfm_user").eq("user_id", v.user.id).maybeSingle();
  if (!link?.lastfm_user) return { ok: false, error: t.importNeed };
  const { lastfmTopAlbums, matchAlbum } = await import("@/lib/music");
  const { pool } = await import("@/lib/deezer");
  const tops = await lastfmTopAlbums(link.lastfm_user, 40);
  const ids = [...new Set((await pool(tops, 4, (a) => matchAlbum(a.artist, a.album))).map((m) => m?.id).filter((x): x is number => !!x))];
  if (!ids.length) return { ok: true, added: 0, found: 0 };
  const { data: had } = await v.sb.from("ratings").select("release_id").eq("user_id", v.user.id).in("release_id", ids);
  const fresh = ids.filter((id) => !(had ?? []).some((h) => h.release_id === id));
  const ok = (await pool(fresh, 3, (id) => ensureRelease(v.sb, id))).map((r, i) => (r ? fresh[i] : null)).filter((x): x is number => !!x);
  if (ok.length) {
    const now = new Date().toISOString();
    const { error } = await v.sb.from("ratings").upsert(ok.map((id) => ({ user_id: v.user.id, release_id: id, overall: null, listened: true, liked: false, updated_at: now })), { onConflict: "user_id,release_id", ignoreDuplicates: true });
    if (error) return { ok: false, error: await errText(error) };
  }
  revalidatePath("/", "layout");
  return { ok: true, added: ok.length, found: ids.length };
}

export async function disconnectMusic(source: "spotify" | "lastfm"): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  if (source === "spotify") {
    await v.sb.from("spotify_tokens").delete().eq("user_id", v.user.id);
    await v.sb.from("music_links").update({ spotify_id: null, spotify_name: null }).eq("user_id", v.user.id);
  } else {
    await v.sb.from("music_links").update({ lastfm_user: null }).eq("user_id", v.user.id);
  }
  await v.sb.from("music_snapshots").delete().eq("user_id", v.user.id);
  await v.sb.from("now_playing").delete().eq("user_id", v.user.id);
  revalidatePath("/", "layout");
  return { ok: true };
}

/* ---------- Frecuencias: reaccionar a una persona ---------- */
export async function waveAt(toId: string, kind: "oido" | "fuego" | "choca" | null): Promise<{ ok: true; mutual: boolean } | { ok: false; error: string }> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  if (!/^[0-9a-f-]{36}$/.test(toId) || toId === v.user.id) return { ok: false, error: "bad" };
  if (kind === null) {
    await v.sb.from("ear_waves").delete().eq("from_id", v.user.id).eq("to_id", toId);
    return { ok: true, mutual: false };
  }
  if (!["oido", "fuego", "choca"].includes(kind)) return { ok: false, error: "bad" };
  const { error } = await v.sb.from("ear_waves").upsert({ from_id: v.user.id, to_id: toId, kind }, { onConflict: "from_id,to_id" });
  if (error) return { ok: false, error: await errText(error) };
  const { count } = await v.sb.from("ear_waves").select("from_id", { count: "exact", head: true }).eq("from_id", toId).eq("to_id", v.user.id);
  return { ok: true, mutual: !!count };
}

/* ---------- Avisos al móvil y por correo ---------- */
export async function savePushSub(sub: { endpoint: string; p256dh: string; auth: string }): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  if (typeof sub?.endpoint !== "string" || !avisoPermitido(sub.endpoint) || sub.endpoint.length > 1000 || !sub.p256dh || !sub.auth || sub.p256dh.length > 200 || sub.auth.length > 100) return { ok: false, error: (await E()).later };
  // Mismo navegador, otra cuenta: los avisos pasan a quien los activa ahora y dejan de llegar los de la anterior
  const { supabaseAdmin } = await import("@/lib/supabase/admin");
  await supabaseAdmin()?.from("push_subs").delete().eq("endpoint", sub.endpoint).neq("user_id", v.user.id);
  const { error } = await v.sb.from("push_subs").upsert({ endpoint: sub.endpoint, user_id: v.user.id, p256dh: sub.p256dh, auth: sub.auth });
  return error ? { ok: false, error: await errText(error) } : { ok: true };
}

export async function removePushSub(endpoint: string): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  await v.sb.from("push_subs").delete().eq("user_id", v.user.id).eq("endpoint", endpoint);
  return { ok: true };
}

export async function setEmailDigest(on: boolean): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const { error } = await v.sb.from("profiles").update({ email_digest: on }).eq("id", v.user.id);
  return error ? { ok: false, error: await errText(error) } : { ok: true };
}

export async function setShareListening(on: boolean): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const { error } = await v.sb.from("music_links").upsert({ user_id: v.user.id, share_listening: on, updated_at: new Date().toISOString() });
  if (error) return { ok: false, error: await errText(error) };
  revalidatePath("/", "layout");
  return { ok: true };
}

/* ---------- Perfil ---------- */
export async function updateProfile(input: {
  name: string; handle: string; bio: string; city: string; accent: string;
  avatar_url?: string | null; banner_url?: string | null;
}): Promise<Result & { handle?: string }> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const handle = input.handle.trim().toLowerCase().replace(/^@/, "");
  if (!/^[a-z0-9._]{3,24}$/.test(handle)) return { ok: false, error: (await E()).handleFormat };
  if (handle.startsWith("user_")) return { ok: false, error: (await E()).handleOwn };
  if (input.bio.length > 160) return { ok: false, error: (await E()).bioLong };
  const patch: Record<string, unknown> = {
    name: input.name.trim().slice(0, 40), handle, bio: input.bio.trim(), city: input.city.trim().slice(0, 40),
    accent: /^#[0-9a-f]{6}$/i.test(input.accent) ? input.accent : "#a77bff",
  };
  if (input.avatar_url !== undefined) patch.avatar_url = fotoSegura(input.avatar_url);
  if (input.banner_url !== undefined) patch.banner_url = fotoSegura(input.banner_url);
  const { error } = await v.sb.from("profiles").update(patch).eq("id", v.user.id);
  if (error) return { ok: false, error: error.code === "23505" ? (await E()).handleTaken : await errText(error) };
  if ("avatar_url" in patch || "banner_url" in patch) {
    const antes = [v.profile?.avatar_url, v.profile?.banner_url], id = v.user.id;
    after(() => tiraFotosViejas(id, antes));
  }
  revalidatePath("/", "layout");
  return { ok: true, handle };
}

/** Borra la cuenta de quien tiene la sesión. `escrito` es el @usuario que ha tecleado para confirmarlo. */
export async function deleteAccount(escrito: string): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const { t } = await getT();
  if (!v.profile || String(escrito).trim().toLowerCase().replace(/^@/, "") !== v.profile.handle) return { ok: false, error: t.cuenta.noCoincide };
  const { borraCuenta } = await import("@/lib/cuenta");
  const r = await borraCuenta(v.user.id);
  if (!r.ok) return { ok: false, error: t.cuenta.fallo[r.paso] };
  await v.sb.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function signOut() {
  const v = await getViewer();
  await v.sb?.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

/* ---------- Apuestas de oído (las crea el servidor con los fans reales de Deezer) ---------- */
export async function placeBet(artistId: number, multiplier: number, stake: number): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const { t } = await getT();
  const { BET, maxStake } = await import("@/lib/bets");
  const { supabaseAdmin } = await import("@/lib/supabase/admin");
  const { getArtist } = await import("@/lib/deezer");
  const { getXp } = await import("@/lib/xp");
  const { activePlans } = await import("@/lib/billing");
  const admin = supabaseAdmin();
  if (!admin) { logTech("apuestas", "falta SUPABASE_SERVICE_ROLE_KEY en Vercel."); return { ok: false, error: t.bets.offSoon }; }
  if (![2, 3, 5].includes(multiplier)) return { ok: false, error: t.bets.bad };
  const ar = await getArtist(artistId);
  const fans = ar?.nb_fan ?? 0;
  if (!ar || fans < BET.minFans || fans >= BET.maxFans) return { ok: false, error: t.bets.notEligible };
  const [xp, plans, { count: open }] = await Promise.all([
    getXp(v.sb, v.user.id),
    activePlans(v.sb, v.user.id),
    v.sb.from("bets").select("id", { count: "exact", head: true }).eq("user_id", v.user.id).eq("status", "open"),
  ]);
  const limit = plans.length ? BET.openLimitPro : BET.openLimit;
  if ((open ?? 0) >= limit) return { ok: false, error: t.bets.limit(limit) };
  const s = Math.round(stake);
  if (!(s >= BET.minStake && s <= maxStake(xp.xp))) return { ok: false, error: t.bets.stakeRange(BET.minStake, maxStake(xp.xp)) };
  const { data, error } = await admin.from("bets").insert({
    user_id: v.user.id, artist_id: ar.id, artist_name: ar.name, picture_url: ar.picture_medium ?? null,
    fans_start: fans, multiplier, target: fans * multiplier, stake: s,
    deadline: new Date(Date.now() + BET.days * 864e5).toISOString(),
  }).select("id").single();
  if (error?.code === "23505") return { ok: false, error: t.bets.already };
  if (error || !data) { logTech("apuestas", error); return { ok: false, error: t.bets.bad }; }
  revalidatePath(`/artista/${ar.id}`);
  return { ok: true, id: data.id };
}

/* ---------- Buscar artistas (para formularios) ---------- */
/** Lo encontrado o, si no se ha podido buscar, por qué (demasiadas búsquedas seguidas). */
type Hallado<T> = { list: T[]; error?: string };
const demasiado = async () => ({ list: [], error: (await E()).tooMany });

export async function findArtists(q: string, limit = 6): Promise<Hallado<{ id: number; name: string; picture: string | null; fans: number }>> {
  const query = String(q).trim().slice(0, 100); if (query.length < 2) return { list: [] };
  if (!(await dentroDelLimite("buscar"))) return demasiado();
  const { searchArtists } = await import("@/lib/deezer");
  return { list: (await searchArtists(query, Math.min(10, Math.max(1, Number(limit) || 6)))).map((a) => ({ id: a.id, name: a.name, picture: a.picture_medium ?? null, fans: a.nb_fan ?? 0 })) };
}

/* ---------- Pasaporte de conciertos ---------- */
export async function addConcert(input: { artistId: number; seenOn: string; venue: string; city: string }): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const { t } = await getT();
  const { getArtist } = await import("@/lib/deezer");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.seenOn) || input.seenOn > new Date().toISOString().slice(0, 10)) return { ok: false, error: t.passport.badDate };
  const ar = await getArtist(input.artistId); if (!ar) return { ok: false, error: t.passport.noArtist };
  const { error } = await v.sb.from("concerts").insert({
    user_id: v.user.id, artist_id: ar.id, artist_name: ar.name, picture_url: ar.picture_medium ?? null, fans_at: ar.nb_fan ?? null,
    venue: input.venue.trim().slice(0, 80), city: input.city.trim().slice(0, 60), seen_on: input.seenOn,
  });
  if (error?.code === "23505") return { ok: false, error: t.passport.dup };
  if (error) return { ok: false, error: await errText(error) };
  revalidatePath("/pasaporte");
  return { ok: true };
}
export async function deleteConcert(id: string): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const { error } = await v.sb.from("concerts").delete().eq("id", id).eq("user_id", v.user.id);
  revalidatePath("/pasaporte");
  return error ? { ok: false, error: await errText(error) } : { ok: true };
}

/* ---------- AUX Battle (quiz de artistas) ---------- */
export async function startQuiz(artistId: number) {
  if (!(await dentroDelLimite("quiz"))) return { ok: false as const, error: (await E()).tooMany };
  const v = await viewerOrNull();
  const { startAux } = await import("@/lib/quiz");
  const r = await startAux(artistId, v?.user.id ?? "");
  if (!r || !r.ok) return { ok: false as const };
  return { ok: true as const, total: r.total, round: r.round, token: r.token };
}

export async function answerQuiz(token: string, pick: number) {
  const { answerAux, better } = await import("@/lib/quiz");
  const { supabaseAdmin } = await import("@/lib/supabase/admin");
  const r = answerAux(token, pick);
  if (!r) return { ok: false as const };
  const s = r.state;
  const v = await viewerOrNull(); const admin = supabaseAdmin();
  const mine = !!(v && admin && s.u && s.u === v.user.id);
  // Cada ronda solo se puede responder una vez (evita repetir la misma ronda con otra opción)
  if (mine) {
    const { error } = await admin!.from("aux_answers").insert({ game: s.g, round: r.round });
    if (error?.code === "23505") return { ok: false as const };
  }
  let saved = false, best: { correct: number; seconds: number; score: number } | null = null;
  if (r.summary && mine) {
    const sum = r.summary;
    const { data: prev } = await admin!.from("quiz_scores").select("score, correct, seconds").eq("user_id", s.u).eq("artist_id", s.ar).maybeSingle();
    if (better(sum, prev)) {
      const { error } = await admin!.from("quiz_scores").upsert({ user_id: s.u, artist_id: s.ar, artist_name: s.name, score: sum.score, correct: sum.correct, total: sum.total, seconds: sum.seconds, played_at: new Date().toISOString() });
      saved = !error; best = { correct: sum.correct, seconds: sum.seconds, score: sum.score };
    } else { saved = true; best = prev; }
    revalidatePath(`/quiz/${s.ar}`); revalidatePath("/quiz");
  }
  return { ok: true as const, correct: r.ok, answer: r.answer, pts: r.pts, score: r.score, streak: r.streak, cover: r.cover, title: r.title, next: r.next, token: r.token, summary: r.summary, saved, best };
}

/* ---------- Clubs de escucha ---------- */
const slugify = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);

export async function createClub(name: string, description: string): Promise<{ ok: true; slug: string } | { ok: false; error: string }> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const { t } = await getT();
  const n = name.trim(); if (n.length < 3 || n.length > 50) return { ok: false, error: t.clubs.badName };
  const slug = slugify(n); if (slug.length < 3) return { ok: false, error: t.clubs.badName };
  const { data, error } = await v.sb.from("clubs").insert({ slug, name: n, description: description.trim().slice(0, 200), owner_id: v.user.id }).select("id, slug").single();
  if (error?.code === "23505") return { ok: false, error: t.clubs.taken };
  if (error || !data) return { ok: false, error: await errText(error) };
  await v.sb.from("club_members").insert({ club_id: data.id, user_id: v.user.id, role: "owner" });
  revalidatePath("/clubes");
  return { ok: true, slug: data.slug };
}

export async function joinClub(clubId: string, join: boolean): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const q = join ? v.sb.from("club_members").insert({ club_id: clubId, user_id: v.user.id, role: "member" })
    : v.sb.from("club_members").delete().eq("club_id", clubId).eq("user_id", v.user.id);
  const { error } = await q;
  revalidatePath("/clubes");
  return error && error.code !== "23505" ? { ok: false, error: await errText(error) } : { ok: true };
}

export async function sendClubMessage(clubId: string, channel: string, body: string) {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const text = body.trim(); if (!text || text.length > 1000 || !["general", "disco", "recos"].includes(channel)) return { ok: false as const, error: (await E()).writeSomething };
  const { data, error } = await v.sb.from("club_messages").insert({ club_id: clubId, channel, user_id: v.user.id, body: text }).select("*").single();
  if (error || !data) return { ok: false as const, error: await errText(error) };
  return { ok: true as const, message: data };
}

export async function findAlbums(q: string): Promise<Hallado<{ id: number; title: string; artist: string; cover: string }>> {
  const query = String(q).trim().slice(0, 100); if (query.length < 2) return { list: [] };
  if (!(await dentroDelLimite("buscar"))) return demasiado();
  const { searchAlbums } = await import("@/lib/deezer");
  return { list: (await searchAlbums(query, 6)).map((a) => ({ id: a.id, title: a.title, artist: a.artist?.name ?? "", cover: a.cover_medium })) };
}

export async function setClubAlbum(clubId: string, albumId: number): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  await ensureRelease(v.sb, albumId);
  const { error } = await v.sb.from("clubs").update({ album_id: albumId, album_set_at: new Date().toISOString() }).eq("id", clubId).eq("owner_id", v.user.id);
  revalidatePath("/clubes");
  return error ? { ok: false, error: await errText(error) } : { ok: true };
}
