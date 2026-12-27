import { notFound } from "next/navigation";
import { BRAND } from "@/lib/brand";
import type { Metadata } from "next";
import { fichaArtista, getArtistReleases, nivel, TIENE_AUDIO, TIENE_FANS } from "@/lib/deezer";
import { Poster } from "@/components/Poster";
import { FollowArtistButton } from "@/components/FollowArtistButton";
import { getViewer } from "@/lib/auth";
import { getFollowedArtists } from "@/lib/reviews";
import { Nivel } from "@/components/Nivel";
import { getRelated } from "@/lib/deezer";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { getT } from "@/lib/i18n-server";
import { BET, maxStake, withLive, type Bet } from "@/lib/bets";
import { BetPanel } from "@/components/BetPanel";
import { BetTicket } from "@/components/BetTicket";
import { getXp } from "@/lib/xp";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { EmptyState } from "@/components/EmptyState";

type Props = { params: Promise<{ id: string }>; searchParams?: Promise<{ apostar?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const [ar, { t }] = await Promise.all([fichaArtista(id).catch(() => null), getT()]);
  if (!ar) return { title: t.artist.label };
  const img = ar.picture_big ? [{ url: ar.picture_big, width: 500, height: 500, alt: ar.name }] : undefined;
  const description = t.artist.metaDesc(ar.name);
  return {
    title: ar.name, description,
    openGraph: { siteName: BRAND.name, type: "profile", title: `${ar.name} · ${BRAND.name}`, description, ...(img ? { images: img } : {}) },
    twitter: { card: img ? "summary" : "summary_large_image" },
  };
}

export default async function ArtistPage({ params, searchParams }: Props) {
  const betOpen = !!(await searchParams)?.apostar;
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const [ar, releases, related, viewer] = await Promise.all([fichaArtista(id), getArtistReleases(id), getRelated(id, 12), getViewer()]);
  const { t, locale } = await getT();
  if (!ar) notFound();
  const followed = viewer.sb ? await getFollowedArtists(viewer.sb, viewer.user?.id) : [];
  let followers = 0;
  if (viewer.sb) { const { count } = await viewer.sb.from("artist_follows").select("*", { count: "exact", head: true }).eq("artist_id", ar.id); followers = count ?? 0; }
  const ti = nivel(ar);
  // Apuestas de oído: tu apuesta por este artista (si la hay) y cuánta XP puedes jugarte
  const fans = ar.nb_fan ?? 0;
  const eligible = fans >= BET.minFans && fans < BET.maxFans;
  const [myBetRow, xp] = viewer.sb && viewer.user ? await Promise.all([
    viewer.sb.from("bets").select("*").eq("user_id", viewer.user.id).eq("artist_id", ar.id).neq("status", "void").maybeSingle().then((r) => (r.error ? null : (r.data as Bet | null))),
    getXp(viewer.sb, viewer.user.id),
  ]) : [null, null];
  const myBet = myBetRow ? (await withLive([myBetRow]))[0] : null;
  const byDate = [...releases].sort((x, y) => (y.release_date ?? "").localeCompare(x.release_date ?? ""));
  const albums = byDate.filter((a) => a.record_type === "album");
  const singles = byDate.filter((a) => a.record_type === "single" || a.record_type === "ep");
  const withArtist = (list: typeof releases) => list.map((a) => ({ ...a, artist: a.artist ?? ar }));
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "MusicGroup", name: ar.name, image: ar.picture_big,
        album: albums.slice(0, 20).map((x) => ({ "@type": "MusicAlbum", name: x.title, datePublished: x.release_date || undefined })) }} />
      <section className="album-hero">
        <div className="wash" style={{ backgroundImage: `url('${ar.picture_medium}')` }} aria-hidden="true" />
        <div className="wrap album-head" style={{ gridTemplateColumns: "clamp(104px, 30vw, 200px) minmax(0,1fr)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="artist-pic" src={ar.picture_big} alt={ar.name} />
          <div style={{ minWidth: 0 }}>
            <p className="eyebrow"><span>{t.artist.label}</span>{ti && <span className={`tier ${ti.k}`}>{t.tier[ti.k]}</span>}</p>
            <h1>{ar.name}</h1>
            <p className="facts">{TIENE_FANS && <>{t.common.fansDeezer((ar.nb_fan ?? 0).toLocaleString(locale))} · </>}{t.artist.followersRela(followers.toLocaleString(locale), followers === 1)} · {t.artist.albumsN(albums.length)} · {t.artist.singlesN(singles.length)}</p>
            <div style={{ marginTop: 16 }}>
              <FollowArtistButton artist={{ id: ar.id, name: ar.name, picture: ar.picture_medium ?? null, fans: ar.nb_fan ?? null }} initial={followed.some((f) => Number(f.artist_id) === ar.id)} loggedIn={!!viewer.user} />
            </div>
          </div>
        </div>
      </section>
      <div className="wrap">
        {myBet && <section className="section bet-sec"><div className="sec-head"><h2>{t.bets.yourBet}</h2><Link href="/apuestas">{t.bets.title}</Link></div><BetTicket b={myBet} t={t} locale={locale} /></section>}
        <div className="teasers artist-teasers">
          {TIENE_AUDIO && <Link href={`/quiz/${ar.id}`} className="teaser"><i aria-hidden="true" /><span><b>{t.quiz.invite(ar.name)}</b><small>{t.quiz.inviteSub}</small></span></Link>}
          <Link href={viewer.user ? "/pasaporte" : "/entrar?next=/pasaporte"} className="teaser"><i aria-hidden="true" /><span><b>{t.clubs.seenLive(ar.name)}</b><small>{t.clubs.seenLiveSub}</small></span></Link>
          {eligible && !myBet && (
            <details className="invite" id="apostar" open={betOpen}><summary><i aria-hidden="true" /><span className="inv-txt"><b>{t.bets.place}</b><small>{t.bets.inviteLine(ar.name)}</small></span></summary>
              <BetPanel artist={{ id: ar.id, name: ar.name, fans }} loggedIn={!!viewer.user} maxStake={maxStake(xp?.xp ?? 0)} days={BET.days} eligible={eligible} enabled={!!supabaseAdmin()} /></details>
          )}
        </div>
        <section className="section">
          <div className="sec-head"><h2>{t.artist.albums}</h2><span>{albums.length}</span></div>
          {albums.length ? <div className="grid">{withArtist(albums).map((a) => <Poster key={a.id} a={a} />)}</div> : <EmptyState icon="disc" compact title={t.artist.noAlbums} />}
        </section>
        {singles.length > 0 && (
          <section className="section">
            <div className="sec-head"><h2>{t.artist.singles}</h2><span>{singles.length}</span></div>
            <div className="grid">{withArtist(singles).map((a) => <Poster key={a.id} a={a} />)}</div>
          </section>
        )}
        {related.length > 0 && (
          <section className="section">
            <div className="sec-head"><h2>{t.artist.niche}</h2><span>{t.artist.ifYouLike(ar.name)}</span></div>
            <div className="grid">
              {related.map((r) => (
                <Link key={r.id} className="artist-card" href={`/artista/${r.id}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.picture_medium} alt="" loading="lazy" />
                  <b>{r.name}</b>
                  <Nivel de={r} t={t} />
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
