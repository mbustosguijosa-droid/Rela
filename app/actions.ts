"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { ensureRelease } from "@/lib/releases";
import { getT } from "@/lib/i18n-server";

const E = async () => (await getT()).t.errors;

type Result = { ok: true } | { ok: false; error: string };
const needLogin = async () => ({ ok: false, error: (await E()).login }) as const;
/** Texto de error para la persona: el límite anti-spam de la base de datos se traduce. */
const errText = async (e: { message: string } | null | undefined, fallback = "") =>
  e?.message?.includes("rate_limit") ? (await getT()).t.grow.tooFast : e?.message || fallback;

async function viewerOrNull() {
  const v = await getViewer();
  return v.sb && v.user ? { sb: v.sb, user: v.user, profile: v.profile } : null;
}

/* ---------- Notas ---------- */
export async function saveRating(releaseId: number, r: { tracks: Record<number, number>; overall: number | null; fav: number | null; listened: boolean; liked: boolean }): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const rel = await ensureRelease(v.sb, releaseId); if (!rel) return { ok: false, error: (await E()).noRecord };
  const vals = Object.values(r.tracks).filter((x) => x >= 1 && x <= 10);
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  const final = r.overall ?? avg;
  const { error } = await v.sb.from("ratings").upsert({
    user_id: v.user.id, release_id: releaseId, overall: final == null ? null : Math.round(final * 10) / 10,
    manual: r.overall != null, fav_track: r.fav, listened: r.listened, liked: r.liked, updated_at: new Date().toISOString(),
  });
  if (error) return { ok: false, error: await errText(error) };
  await v.sb.from("track_ratings").delete().eq("user_id", v.user.id).eq("release_id", releaseId);
  const rows = Object.entries(r.tracks).filter(([, s]) => s >= 1 && s <= 10).map(([i, s]) => ({ user_id: v.user.id, release_id: releaseId, track_index: +i, score: s }));
  if (rows.length) { const { error: e2 } = await v.sb.from("track_ratings").insert(rows); if (e2) return { ok: false, error: e2.message }; }
  revalidatePath(`/album/${releaseId}`);
  return { ok: true };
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
    const { error } = await v.sb.from("reviews").upsert({ user_id: v.user.id, release_id: releaseId, body: text, updated_at: new Date().toISOString() }, { onConflict: "user_id,release_id" });
    if (error) return { ok: false, error: await errText(error) };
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
  return { ok: true, reply: data };
}

const REASONS = ["spam", "odio", "sexual", "suplanta", "otro"];
export async function report(targetType: "review" | "reply" | "profile" | "conversation", targetId: string, reason = ""): Promise<Result> {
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
  return error ? { ok: false, error: error.message } : { ok: true };
}

/* ---------- Moderación (solo admins; la base de datos lo vuelve a comprobar) ---------- */
export async function moderate(targetType: "review" | "reply" | "profile" | "conversation", targetId: string, action: "hide" | "restore" | "dismiss"): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const table = targetType === "review" ? "reviews" : targetType === "reply" ? "replies" : null;
  if (table && action !== "dismiss") {
    const { error } = await v.sb.from(table).update({ hidden: action === "hide" }).eq("id", targetId);
    if (error) return { ok: false, error: error.message };
  }
  const { error } = await v.sb.from("reports").update({ status: action === "hide" ? "hidden" : "dismissed" }).eq("target_type", targetType).eq("target_id", targetId);
  revalidatePath("/moderacion");
  return error ? { ok: false, error: error.message } : { ok: true };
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
  if (error) return { ok: false, error: error.code === "42P01" || error.message.includes("artist_follows") ? (await E()).sql003 : error.message };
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
    const msg = error?.code === "42P01" || error?.code === "PGRST205" || /messages.*(does not exist|not find)/i.test(m) ? t.dm.sql004
      : error?.code === "42501" || /row-level security/i.test(m) ? t.dm.cantSend : await errText(error, t.dm.cantSend);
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
  const { error } = on
    ? await v.sb.from("blocks").upsert({ user_id: v.user.id, blocked_id: userId })
    : await v.sb.from("blocks").delete().eq("user_id", v.user.id).eq("blocked_id", userId);
  return error ? { ok: false, error: await errText(error) } : { ok: true };
}

/* ---------- Spotify / Last.fm ---------- */
export async function connectLastfm(username: string): Promise<Result> {
  const v = await viewerOrNull(); if (!v) return needLogin();
  const t = (await getT()).t.music;
  const u = username.trim().replace(/^@/, "").replace(/^https?:\/\/(www\.)?last\.fm\/user\//i, "").replace(/\/.*$/, "");
  if (!/^[A-Za-z0-9_-]{2,15}$/.test(u)) return { ok: false, error: t.lfmBad };
  const { lastfmConfigured, lastfmUserExists } = await import("@/lib/music");
  if (!lastfmConfigured()) return { ok: false, error: t.lfmNoKey };
  const name = await lastfmUserExists(u);
  if (!name) return { ok: false, error: t.lfmNotFound(u) };
  const { error } = await v.sb.from("music_links").upsert({ user_id: v.user.id, lastfm_user: name, updated_at: new Date().toISOString() });
  if (error) return { ok: false, error: error.code === "42P01" || error.code === "PGRST205" ? t.sql005 : error.message };
  await v.sb.from("music_snapshots").delete().eq("user_id", v.user.id);
  revalidatePath("/", "layout");
  return { ok: true };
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
  if (input.avatar_url !== undefined) patch.avatar_url = input.avatar_url;
  if (input.banner_url !== undefined) patch.banner_url = input.banner_url;
  const { error } = await v.sb.from("profiles").update(patch).eq("id", v.user.id);
  if (error) return { ok: false, error: error.code === "23505" ? (await E()).handleTaken : error.message };
  revalidatePath("/", "layout");
  return { ok: true, handle };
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
  if (!admin) return { ok: false, error: t.bets.off };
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
  if (error || !data) return { ok: false, error: error?.message ?? t.bets.bad };
  revalidatePath(`/artista/${ar.id}`);
  return { ok: true, id: data.id };
}
