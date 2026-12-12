import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";
import { releasesByIds } from "@/lib/releases";
import { ClubRoom } from "@/components/ClubRoom";
import { f1 } from "@/lib/format";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ c?: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { slug } = await params; return { title: `#${slug}` }; }

export default async function ClubPage({ params, searchParams }: Props) {
  const [{ slug }, { c }] = await Promise.all([params, searchParams]);
  const channel = c === "disco" || c === "recos" ? c : "general";
  const [{ sb, user }, { lang }] = await Promise.all([getViewer(), getT()]);
  if (!sb) notFound();
  const { data: club } = await sb.from("clubs").select("*").eq("slug", slug).maybeSingle();
  if (!club) notFound();
  const [{ data: mem }, { data: msgs }] = await Promise.all([
    sb.from("club_members").select("user_id, role").eq("club_id", club.id).limit(500),
    sb.from("club_messages").select("*").eq("club_id", club.id).eq("channel", channel).order("created_at", { ascending: false }).limit(60),
  ]);
  const ids = [...new Set([...(mem ?? []).map((m) => m.user_id), ...(msgs ?? []).map((m) => m.user_id)])];
  const { data: people } = ids.length ? await sb.from("profiles").select("id, handle, name, avatar_url, accent").in("id", ids) : { data: [] };
  const memberIds = new Set((mem ?? []).map((m) => m.user_id));
  let album = null;
  if (club.album_id) {
    const rel = (await releasesByIds(sb, [Number(club.album_id)])).get(Number(club.album_id));
    const { data: rs } = memberIds.size ? await sb.from("ratings").select("overall").eq("release_id", club.album_id).in("user_id", [...memberIds]).not("overall", "is", null) : { data: [] };
    const vals = (rs ?? []).map((r) => Number(r.overall));
    if (rel) album = { id: rel.id, title: rel.title, artist: rel.artist_name, cover: rel.cover_url, avg: vals.length ? f1(vals.reduce((a, b) => a + b, 0) / vals.length, lang) : null, n: vals.length };
  }
  return (
    <div className="wrap">
      <ClubRoom club={{ id: club.id, slug: club.slug, name: club.name, description: club.description, owner_id: club.owner_id }} channel={channel}
        initial={(msgs ?? []).reverse()} members={(people ?? []).filter((p) => memberIds.has(p.id))} authors={people ?? []}
        me={user?.id ?? null} isMember={!!user && memberIds.has(user.id)} album={album} />
    </div>
  );
}
