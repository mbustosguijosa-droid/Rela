import Link from "next/link";
import { ArtistSearch } from "@/components/ArtistSearch";
import { GameCards } from "@/components/GameCards";
import { Icon } from "@/components/Icon";
import { Suspense } from "react";
import { ListenSection, ListenSkeleton } from "@/components/ListenSection";
import { FriendsNow } from "@/components/FriendsNow";
import type { TopArtist } from "@/lib/music";
import { conFuente, getChartAlbums, getLatestFrom } from "@/lib/deezer";
import { SEED_ARTISTS } from "@/lib/seed";
import { Poster, fmtDate } from "@/components/Poster";
import { getViewer } from "@/lib/auth";
import { getFollowedArtists, getFollowing, getReviews } from "@/lib/reviews";
import { getNicheDrops, getRecommendations } from "@/lib/deezer";
import { Fan3D, type FanItem } from "@/components/Fan3D";
import { OnlineNow } from "@/components/OnlineNow";
import { releasesByIds } from "@/lib/releases";
import { ReviewCard } from "@/components/ReviewCard";
import { Avatar } from "@/components/Avatar";
import { cls, f1 } from "@/lib/format";
import { getT } from "@/lib/i18n-server";
import { Intro, ReplayIntro } from "@/components/Intro";
import { unreadCount } from "@/lib/messages";
import { CultRow } from "@/components/CultRow";
import { Weekly } from "@/components/Weekly";
import { getChallenge, getRecordOfWeek } from "@/lib/community";
import { earScore, getEarlyFinds } from "@/lib/early";
import { getXp } from "@/lib/xp";
import { EarlyFinds } from "@/components/EarlyFinds";
import { RankBadge } from "@/components/RankBadge";
import { HowSteps } from "@/components/HowSteps";
import { PaintStain } from "@/components/PaintStain";
import { TextRotate } from "@/components/TextRotate";
import { DiscCarousel } from "@/components/DiscCarousel";
import { EmptyState } from "@/components/EmptyState";
import { Row } from "@/components/Row";
import { MyDiscs, type MyDisc } from "@/components/MyDiscs";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [{ sb, user, profile }, { t, locale, lang }] = await Promise.all([getViewer(), getT()]);
  // Todo lo que depende solo de quién eres va a la vez (antes eran viajes uno tras otro)
  const [following, followedArtists, { data: snapRow }, unread] = sb ? await Promise.all([
    getFollowing(sb, user?.id), getFollowedArtists(sb, user?.id),
    // Tus gustos según lo que escuchas en Spotify/Last.fm (la última foto guardada, sin esperar a Spotify)
    user ? sb.from("music_snapshots").select("top_artists").eq("user_id", user.id).maybeSingle() : Promise.resolve({ data: null }),
    user ? unreadCount(sb, user.id) : Promise.resolve(0),
  ]) : [[], [], { data: null }, 0];
  const followedIds = followedArtists.map((f) => Number(f.artist_id));
  const taste = ((snapRow?.top_artists ?? []) as TopArtist[]).filter((a) => a.deezer && !followedIds.includes(a.deezer)).slice(0, 5)
    .map((a) => ({ artist_id: a.deezer!, artist_name: a.name }));
  const tasteIds = new Set(taste.map((a) => a.artist_id));
  const recSources = [...taste, ...followedArtists.map((f) => ({ artist_id: Number(f.artist_id), artist_name: f.artist_name }))];
  const [fresh, chart, trending, activity, recs, week, challenge, finds] = await Promise.all([
    getLatestFrom([...new Set([...followedIds.slice(0, 12), ...SEED_ARTISTS])].slice(0, 20), 1),
    getChartAlbums(12),
    sb ? getReviews(sb, { sort: "hot", limit: 6, viewerId: user?.id, following }) : Promise.resolve([]),
    sb && following.length
      ? sb.from("ratings").select("user_id, release_id, overall, liked, updated_at").in("user_id", following).order("updated_at", { ascending: false }).limit(12).then((r) => r.data ?? [])
      : Promise.resolve([]),
    recSources.length ? getRecommendations(recSources, 12) : Promise.resolve([]),
    sb ? getRecordOfWeek(sb) : Promise.resolve(null),
    sb && user ? getChallenge(sb, user.id) : Promise.resolve(null),
    sb && user ? getEarlyFinds(sb, user.id, { live: true, max: 16 }) : Promise.resolve([]),
  ]);
  const xp = sb && user ? await getXp(sb, user.id, earScore(finds)) : null;
  const rising = finds.filter((f) => f.growth >= 1.2);
  // Semillas para "Hoy en De culto": lo que sigues y escuchas; si no hay, la escena de Rela
  const cultSeeds = recSources.length >= 3 ? recSources.map((r) => r.artist_id) : [...recSources.map((r) => r.artist_id), ...SEED_ARTISTS];
  // Abanico del inicio: tus favoritos + lo nuevo de tu nicho (o lo recién salido si no has entrado)
  const [favRows, drops, feedParts, { data: friendRows }, myLast] = await Promise.all([
    sb && profile?.favorites?.length ? releasesByIds(sb, profile.favorites.map(Number)) : Promise.resolve(new Map()),
    recSources.length ? getNicheDrops(recSources, 4) : Promise.resolve([]),
    sb && activity.length ? Promise.all([
      releasesByIds(sb, activity.map((a) => Number(a.release_id))),
      sb.from("profiles").select("id, handle, name, avatar_url, accent").in("id", [...new Set(activity.map((a) => a.user_id))]),
    ]) : Promise.resolve(null),
    // Para la pantalla del móvil de la entrada: tus amigos
    sb && following.length ? sb.from("profiles").select("id, handle, name, avatar_url, accent").in("id", following.slice(0, 8)) : Promise.resolve({ data: null }),
    // Lo último que has puntuado: «Tus discos» y los pósters del estudio de la entrada
    sb && user ? sb.from("ratings").select("overall, releases(id, title, artist_name, cover_url)").eq("user_id", user.id).not("overall", "is", null).order("updated_at", { ascending: false }).limit(12).then((r) => r.data ?? []) : Promise.resolve([]),
  ]);
  let feed: { key: string; rel: { id: number; title: string; cover_url: string | null }; who: { handle: string; name: string; avatar_url: string | null; accent: string }; overall: number | null; liked: boolean }[] = [];
  if (feedParts) {
    const [rels, { data: ps }] = feedParts;
    feed = activity.map((a) => ({ key: a.user_id + a.release_id, rel: rels.get(Number(a.release_id))!, who: ps!.find((p) => p.id === a.user_id)!, overall: a.overall, liked: a.liked })).filter((f) => f.rel && f.who);
  }
  const favItems: FanItem[] = (profile?.favorites ?? []).map((id) => favRows.get(Number(id))).filter(Boolean).slice(0, 4)
    .map((r) => ({ id: r.id, cover: r.cover_url ?? "", title: r.title, artist: r.artist_name, tag: t.home.fanFav, kind: "fav" as const }));
  const dropItems: FanItem[] = drops.map((a) => ({ id: a.id, cover: a.cover_big ?? a.cover_medium, title: a.title, artist: a.artist?.name ?? "", tag: t.home.fanDrop, kind: "drop" as const }));
  let fanItems: FanItem[] = [...favItems, ...dropItems];
  if (fanItems.length < 3) fanItems = [...fanItems, ...fresh.slice(0, 6 - fanItems.length).map((a) => ({ id: a.id, cover: a.cover_big ?? a.cover_medium, title: a.title, artist: a.artist?.name ?? "", tag: t.home.fanNew, kind: "new" as const }))];
  fanItems = fanItems.slice(0, 7);
  const introFriends = (friendRows ?? []).map((f: { id: string; handle: string; name: string; avatar_url: string | null; accent: string }) => ({ id: f.id, handle: f.handle, name: f.name || f.handle, avatar_url: f.avatar_url, accent: f.accent }));
  const introTop4 = favItems.map((f) => ({ id: f.id, cover: f.cover, title: f.title }));
  // Pósters de la entrada: tus últimas notas; sin cuenta (o sin notas), lo que más suena hoy
  type WallRel = { id: number; title: string; artist_name: string; cover_url: string | null };
  const myDiscs: MyDisc[] = (myLast as { overall: number; releases: WallRel | WallRel[] | null }[]).flatMap((r) => {
    const rel = Array.isArray(r.releases) ? r.releases[0] : r.releases;
    return rel?.cover_url ? [{ id: rel.id, title: rel.title, artist: rel.artist_name, cover: rel.cover_url, score: Number(r.overall) }] : [];
  });
  const mine = myDiscs.slice(0, 3).map((r) => ({ id: r.id, cover: r.cover, title: r.title }));
  const introWall = mine.length ? mine : chart.slice(0, 3).map((a) => ({ id: a.id, cover: a.cover_big ?? a.cover_medium, title: a.title }));
  const meLite = user && profile ? { id: user.id, name: profile.name, handle: profile.handle, avatar_url: profile.avatar_url, accent: profile.accent } : null;
  const viewer = user && profile ? { id: user.id, name: profile.name, handle: profile.handle, avatar_url: profile.avatar_url, accent: profile.accent } : null;

  return (
    <div className="wrap">
      <Intro me={meLite} friends={introFriends} top4={introTop4} wall={introWall} wallMine={mine.length > 0} />
      <section className="hero">
        <PaintStain seed={new Date().getDate()} />
        <div className="hero-copy">
          {user && profile ? (
            <>
              <p className="hero-kicker"><Avatar p={profile} size={26} /> {t.home.hi(profile.name || profile.handle)}</p>
              <h1>{t.home.whatToday}</h1>
              {xp && <Link href="/oidos" className="hero-rank"><RankBadge x={xp} t={t} locale={locale} /></Link>}
            </>
          ) : (
            <>
              <h1>{t.home.title1} <em className="scribble"><TextRotate texts={t.home.title2s} /><svg viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true"><path d="M3 13c40-6 90-9 140-8 50 0 100 3 154-3M18 17c60-4 140-6 250-3" /></svg></em></h1>
              <p className="hero-sub">{conFuente(t.home.intro)}</p>
            </>
          )}
          <form className="hero-search" action="/buscar" role="search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" strokeLinecap="round" /></svg>
            <input name="q" type="search" placeholder={t.home.searchBig} aria-label={t.nav.searchLabel} autoComplete="off" />
            <button className="btn primary" type="submit">{t.nav.search}</button>
          </form>
          <div style={{ marginTop: 18 }}><OnlineNow me={meLite} /></div>
          <div className="quick-min">
            {user && unread > 0 && <Link href="/mensajes" className="linkbtn">{t.home.qMessages} <span className="badge-n">{unread}</span></Link>}
            {!user && <Link href="/entrar" className="btn primary sm">{t.home.qEnter}</Link>}
            <ReplayIntro label={t.home.replay} />
          </div>
        </div>
        {fanItems.length > 0 && <Fan3D items={fanItems} legend={{ fav: t.home.fanFav, drop: t.home.fanDrop, new: t.home.fanNew }} />}
      </section>
      <MyDiscs items={myDiscs} guest={!user} />
      {!user && <HowSteps t={t} steps={t.how.home} />}

      <section className="section">
        <div className="sec-head"><h2>{t.home.chart}</h2><span>{conFuente(t.home.chartSub, true)}</span></div>
        {chart.length >= 5 && <DiscCarousel
          items={chart.slice(0, 12).map((a) => ({ key: String(a.id), href: `/album/${a.id}`, cover: a.cover_big ?? a.cover_medium, alt: t.common.coverOf(a.title), title: a.title, artist: a.artist?.name }))}
          labels={{ region: t.home.chartCarousel, prev: t.home.chartPrev, next: t.home.chartNext, hint: t.home.chartHint, open: t.home.chartOpen }}
        />}
        {chart.length < 5 && <div className="row chart-rest">{chart.map((a) => <Poster key={a.id} a={a} />)}</div>}
      </section>

      <section className="section">
        <div className="sec-head"><div><h2>{t.home.fresh}</h2><span>{t.home.freshSub}</span></div><Link href="/buscar">{t.nav.explore}</Link></div>
        {fresh.length ? (
          <Row>{fresh.slice(0, 16).map((a) => <Poster key={a.id} a={a} meta={<div className="m">{fmtDate(a.release_date!, locale)}</div>} />)}</Row>
        ) : <p className="empty">{t.home.freshError}</p>}
      </section>

      <section className="section play-sec">
        <div className="sec-head"><div><h2>{t.play.homeTitle}</h2><span>{t.play.homeSub}</span></div><Link href="/jugar">{t.play.nav}</Link></div>
        <ArtistSearch />
        <GameCards t={t} only={["aux", "bets", "ears", "passport"]} />
      </section>

      {user && <Suspense fallback={<ListenSkeleton title={t.music.recent} />}><ListenSection /></Suspense>}

      <Weekly week={week} challenge={challenge} t={t} />

      {rising.length > 0 && (
        <section className="section early-sec">
          <div className="sec-head"><div><h2>{t.early.homeTitle}</h2><span>{t.early.homeSub}</span></div><Link href="/oidos">{t.early.cta}</Link></div>
          <EarlyFinds finds={rising} t={t} locale={locale} limit={6} />
        </section>
      )}

      <Suspense fallback={<ListenSkeleton title={t.grow.cultToday} />}>
        <CultRow seeds={cultSeeds} t={t} locale={locale} title={t.grow.cultToday} sub={t.grow.cultTodaySub} />
      </Suspense>

      {user && (
        <section className="section">
          <div className="sec-head"><h2>{t.home.forYou}</h2><span>{followedArtists.length ? t.home.forYouCount(followedArtists.length) : taste.length ? t.music.becauseListen(taste.map((a) => a.artist_name).slice(0, 2).join(", ")) : t.home.forYouOff}</span></div>
          {recs.length ? (
            <Row>{recs.slice(0, 12).map((r) => (
              <Link key={r.track.id} className="poster" href={`/album/${r.track.album.id}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <span className="pf"><img className="cover" src={r.track.album.cover_big ?? r.track.album.cover_medium} alt={t.common.coverOf(r.track.album.title)} loading="lazy" /></span>
                <div><div className="t">{r.track.title}</div><div className="a">{t.common.song} · {r.track.artist.name}</div></div>
                <div className="m">{tasteIds.has(r.because.id) ? t.music.becauseListen(r.because.name) : t.home.because(r.because.name)}</div>
              </Link>
            ))}</Row>
          ) : (
            <div className="size-note" style={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
              <div><b>{t.home.followArtistsTitle}</b><span className="muted">{t.home.followArtistsText}</span></div>
              <Link className="btn primary sm" href="/buscar">{t.home.searchArtists}</Link>
            </div>
          )}
        </section>
      )}

      {user && <FriendsNow title={t.music.friendsNow} sub={t.music.friendsNowSub} />}

      <section className="section">
        <div className="sec-head"><div><h2>{t.home.trending}</h2><span>{t.home.trendingSub}</span></div></div>
        {trending.length ? trending.map((rv) => <ReviewCard key={rv.id} rv={rv} viewer={viewer} showRelease />)
          : <EmptyState icon="review" title={t.empty.reviewsTitle} text={t.empty.reviewsText} cta={{ href: "/buscar", label: t.empty.exploreCta }} />}
      </section>

      {user && (
        <section className="section">
          <div className="sec-head"><h2>{t.home.friendsNews}</h2><Link href="/amigos">{t.home.manageFriends}</Link></div>
          {feed.length ? (
            <Row>{feed.slice(0, 12).map((f) => (
              <Link key={f.key} className="poster" href={`/album/${f.rel.id}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <span className="pf"><img className="cover" src={f.rel.cover_url ?? ""} alt={t.common.coverOf(f.rel.title)} loading="lazy" /></span>
                <div className="t">{f.rel.title}</div>
                <div className="m" style={{ display: "flex", alignItems: "center", gap: 6 }}><Avatar p={f.who} size={20} /><span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{f.who.handle}</span>{f.liked && <span style={{ color: "var(--like)" }}>♥</span>}<span className={`score s-${cls(f.overall)}`} style={{ marginLeft: "auto" }}>{f1(f.overall, lang)}</span></div>
              </Link>
            ))}</Row>
          ) : <EmptyState icon="people" title={following.length ? t.home.friendsNothing : t.empty.friendsTitle} cta={{ href: "/amigos", label: following.length ? t.home.manageFriends : t.home.findFriends }} compact />}
        </section>
      )}

    </div>
  );
}
