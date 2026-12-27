import { NextResponse } from "next/server";
import { getViewer } from "@/lib/auth";
import { TIENE_AUDIO } from "@/lib/catalogo";

export const dynamic = "force-dynamic";

/**
 * La canción de la entrada.
 * - Si has entrado: al azar entre tu top 4 del perfil y lo último que has escuchado (Spotify/Last.fm).
 * - Si no (o no hay nada que sirva): una de lo más escuchado hoy en Deezer.
 * Devuelve el fragmento de 30 s servido desde nuestro dominio (así el fader puede filtrarlo).
 */
type DzTrack = { id: number; title: string; preview?: string; artist?: { name: string }; album?: { title: string; cover_medium?: string; cover_big?: string } };
type DzAlbum = { title: string; cover_medium?: string; cover_big?: string; artist?: { name: string }; tracks?: { data: DzTrack[] } };
type Pick = { title: string; artist: string; cover: string; preview: string; kind: "top4" | "recent" | "trend" };

// Sin caché: los enlaces de los fragmentos de Deezer caducan
async function dz<T>(path: string): Promise<T | null> {
  try {
    const r = await fetch(`https://api.deezer.com${path}`, { cache: "no-store", signal: AbortSignal.timeout(3500) });
    if (!r.ok) return null;
    const j = await r.json();
    return j?.error ? null : (j as T);
  } catch { return null; }
}
const any = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
// "Canción (Remastered 2011 / Edited Version)" → "Canción"
const tidy = (t: string) => t.replace(/\s*[([][^)\]]*(remaster|version|versión|edit|mix|mono|stereo|live|en vivo|deluxe)[^)\]]*[)\]]/gi, "").trim() || t;
const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

async function fromAlbum(id: number): Promise<Pick | null> {
  const a = await dz<DzAlbum>(`/album/${id}`);
  const ok = (a?.tracks?.data ?? []).filter((t) => t.preview);
  if (!a || !ok.length) return null;
  const t = any(ok);
  return { title: t.title, artist: t.artist?.name ?? a.artist?.name ?? "", cover: a.cover_big ?? a.cover_medium ?? "", preview: t.preview!, kind: "top4" };
}

async function fromPlay(track: string, artist: string): Promise<Pick | null> {
  const q = encodeURIComponent(`artist:"${artist.split(/,|&| feat\.? /i)[0].trim()}" track:"${track.replace(/\s*[([].*?[)\]]/g, "").trim()}"`);
  const r = await dz<{ data: DzTrack[] }>(`/search/track?q=${q}&limit=3`);
  const t = r?.data?.find((x) => x.preview);
  if (!t) return null;
  return { title: t.title, artist: t.artist?.name ?? artist, cover: t.album?.cover_big ?? t.album?.cover_medium ?? "", preview: t.preview!, kind: "recent" };
}

async function trending(): Promise<Pick | null> {
  const r = await dz<{ data: DzTrack[] }>(`/chart/0/tracks?limit=25`);
  const ok = (r?.data ?? []).filter((t) => t.preview);
  if (!ok.length) return null;
  const t = any(ok);
  return { title: t.title, artist: t.artist?.name ?? "", cover: t.album?.cover_big ?? t.album?.cover_medium ?? "", preview: t.preview!, kind: "trend" };
}

export async function GET() {
  // Sin permiso para el audio no hay canción de entrada: la portada ya sabe abrirse en silencio
  if (!TIENE_AUDIO) return NextResponse.json(null, { headers: { "Cache-Control": "no-store" } });
  const { sb, user, profile } = await getViewer();
  let pick: Pick | null = null;
  if (sb && user) {
    const tries: (() => Promise<Pick | null>)[] = (profile?.favorites ?? []).slice(0, 4).map((id) => () => fromAlbum(Number(id)));
    const { data: snap } = await sb.from("music_snapshots").select("recent").eq("user_id", user.id).maybeSingle<{ recent: { track: string; artist: string }[] | null }>();
    const seen = new Set<string>();
    for (const p of snap?.recent ?? []) {
      const k = `${p.artist}|${p.track}`.toLowerCase();
      if (!p.track || !p.artist || seen.has(k)) continue;
      seen.add(k); tries.push(() => fromPlay(p.track, p.artist));
      if (seen.size >= 8) break;
    }
    // Hasta tres intentos al azar (un disco sin fragmentos o una escucha que Deezer no encuentra no deja sin canción)
    for (const t of shuffle(tries).slice(0, 3)) { pick = await t(); if (pick) break; }
  }
  pick ??= await trending();
  if (!pick) return NextResponse.json(null, { headers: { "Cache-Control": "no-store" } });
  return NextResponse.json(
    { title: tidy(pick.title), artist: pick.artist, cover: pick.cover, kind: pick.kind, src: `/api/preview?u=${encodeURIComponent(pick.preview)}` },
    { headers: { "Cache-Control": "no-store" } },
  );
}
