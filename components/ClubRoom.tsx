"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { joinClub, sendClubMessage, findAlbums, setClubAlbum } from "@/app/actions";
import { supabaseBrowser } from "@/lib/supabase/client";
import { puedeDenunciar } from "@/lib/denuncias";
import { Avatar } from "./Avatar";
import { ReportButton } from "./ReportButton";
import { useT } from "./I18n";
import { aviso } from "./Avisos";
import { intenta } from "./alMomento";
import { timeAgoT } from "@/lib/idiomas";

type Person = { id: string; handle: string; name: string; avatar_url: string | null; accent: string };
type Msg = { id: string; club_id: string; channel: string; user_id: string; body: string; created_at: string; hidden?: boolean };
type Props = {
  club: { id: string; slug: string; name: string; description: string; owner_id: string };
  channel: string; initial: Msg[]; members: Person[]; authors: Person[]; me: string | null; isMember: boolean;
  album: { id: number; title: string; artist: string; cover: string | null; avg: string | null; n: number } | null;
};
const CHANNELS = ["general", "disco", "recos"] as const;

/** Sala del club: canales, mensajes en directo, miembros y disco de la semana. */
export function ClubRoom({ club, channel, initial, members, authors, me, isMember, album }: Props) {
  const { t } = useT();
  const router = useRouter();
  const [msgs, setMsgs] = useState<Msg[]>(initial);
  const [text, setText] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const end = useRef<HTMLDivElement>(null);
  const people = new Map(authors.map((m) => [m.id, m]));
  const owner = me === club.owner_id;

  useEffect(() => { setMsgs(initial); }, [initial]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs.length]);
  // En directo (Supabase Realtime) y, por si acaso, un repaso cada 8 s
  useEffect(() => {
    const sb = supabaseBrowser(); if (!sb) return;
    const add = (m: Msg) => { if (m.channel === channel) setMsgs((cur) => (cur.some((x) => x.id === m.id) ? cur : [...cur, m])); };
    const ch = sb.channel(`club-${club.id}`).on("postgres_changes", { event: "INSERT", schema: "public", table: "club_messages", filter: `club_id=eq.${club.id}` }, (p) => add(p.new as Msg)).subscribe();
    const iv = setInterval(async () => {
      const { data } = await sb.from("club_messages").select("*").eq("club_id", club.id).eq("channel", channel).order("created_at", { ascending: false }).limit(20);
      (data as Msg[] | null)?.reverse().forEach(add);
    }, 8000);
    return () => { clearInterval(iv); sb.removeChannel(ch); };
  }, [club.id, channel]);

  const entra = (si: boolean) => start(async () => { const r = await intenta(joinClub(club.id, si), t.errors.offline); if (r.ok) router.refresh(); else aviso(r.error, { fallo: true }); });
  const send = (e: React.FormEvent) => {
    e.preventDefault(); const body = text.trim(); if (!body) return;
    start(async () => { const r = await intenta(sendClubMessage(club.id, channel, body), t.errors.offline); if (r.ok) { setText(""); setErr(null); setMsgs((c) => (c.some((x) => x.id === r.message.id) ? c : [...c, r.message as Msg])); } else setErr(r.error); });
  };

  return (
    <div className="club">
      <aside className="club-side">
        <div className="club-name"><b>{club.name}</b><small>{t.clubs.members(members.length)}</small></div>
        <nav className="club-channels" aria-label={club.name}>
          {CHANNELS.map((c) => <Link key={c} href={`/club/${club.slug}?c=${c}`} className={c === channel ? "on" : ""} aria-current={c === channel ? "page" : undefined}># {t.clubs.channels[c]}</Link>)}
        </nav>
        {me && (isMember
          ? (!owner && <button type="button" className="linkbtn club-leave" onClick={() => entra(false)}>{t.clubs.leave}</button>)
          : <button type="button" className="btn primary" onClick={() => entra(true)}>{t.clubs.join}</button>)}
      </aside>

      <section className="club-main">
        <header className="club-head"><b># {t.clubs.channels[channel]}</b>{club.description && <span>{club.description}</span>}</header>
        <div className="club-msgs">
          {msgs.length ? msgs.map((m, i) => {
            const p = people.get(m.user_id); const prev = msgs[i - 1];
            const grouped = prev && prev.user_id === m.user_id && new Date(m.created_at).getTime() - new Date(prev.created_at).getTime() < 5 * 60_000;
            return (
              <div key={m.id} className={`cmsg ${grouped ? "grouped" : ""}`}>
                {!grouped && <Avatar p={p ?? null} size={34} />}
                <div>{!grouped && <p className="cmsg-head"><b>{p?.name || p?.handle || "·"}</b><small suppressHydrationWarning>{timeAgoT(t, m.created_at)}</small></p>}<p className="cmsg-body">{m.body}</p>{m.hidden && <small className="cmsg-note">{t.clubs.hiddenNote}</small>}{puedeDenunciar(m, me) && <ReportButton type="club_message" id={m.id} done={t.clubs.reported} />}</div>
              </div>
            );
          }) : <p className="muted club-empty">{t.clubs.noMessages}</p>}
          <div ref={end} />
        </div>
        {isMember ? (
          <form className="club-compose" onSubmit={send}>
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder={t.clubs.write(t.clubs.channels[channel])} aria-label={t.clubs.write(t.clubs.channels[channel])} />
            <button className="btn primary" disabled={pending || !text.trim()}>{t.clubs.send}</button>
          </form>
        ) : <p className="muted club-join-note">{me ? t.clubs.joinToWrite : <><Link className="linkbtn" href={`/entrar?next=/club/${club.slug}`}>{t.nav.enter}</Link> · {t.clubs.joinToWrite}</>}</p>}
        {err && <p className="bet-err">{err}</p>}
      </section>

      <aside className="club-right">
        <div className="club-album">
          <small>{t.clubs.album}</small>
          {album ? (
            <Link href={`/album/${album.id}`} className="club-album-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={album.cover ?? ""} alt="" />
              <span><b>{album.title}</b><span className="muted">{album.artist}</span>{album.avg && <em>{t.clubs.clubAvg(album.avg, album.n)}</em>}<i>{t.clubs.rateIt}</i></span>
            </Link>
          ) : <p className="muted small">{t.clubs.noAlbum}</p>}
          {owner && <AlbumSetter clubId={club.id} />}
        </div>
        <div className="club-members">
          <small>{t.clubs.members(members.length)}</small>
          {members.map((m) => <Link key={m.id} href={`/u/${m.handle}`}><Avatar p={m} size={26} /><span>{m.name || m.handle}</span>{m.id === club.owner_id && <em>★</em>}</Link>)}
        </div>
      </aside>
    </div>
  );
}

function AlbumSetter({ clubId }: { clubId: string }) {
  const { t } = useT(); const router = useRouter();
  const [q, setQ] = useState(""); const [list, setList] = useState<{ id: number; title: string; artist: string; cover: string }[]>([]); const [no, setNo] = useState("");
  useEffect(() => { if (q.trim().length < 2) { setList([]); setNo(""); return; } const id = setTimeout(async () => { const r = await intenta(findAlbums(q), t.errors.offline); setList("list" in r ? r.list : []); setNo(r.error ?? ""); }, 250); return () => clearTimeout(id); }, [q, t]);
  return (
    <details className="album-setter"><summary>{t.clubs.setAlbum}</summary>
      <div className="picker"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.clubs.albumPh} aria-label={t.clubs.albumPh} />
        {no && <p className="form-error" role="alert">{no}</p>}
        {list.length > 0 && <ul role="listbox">{list.map((a) => (
          <li key={a.id}><button type="button" onClick={async () => { const r = await intenta(setClubAlbum(clubId, a.id), t.errors.offline); if (r.ok) { setQ(""); router.refresh(); } else aviso(r.error, { fallo: true }); }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={a.cover} alt="" /><b>{a.title}</b><small>{a.artist}</small>
          </button></li>
        ))}</ul>}
      </div>
    </details>
  );
}
