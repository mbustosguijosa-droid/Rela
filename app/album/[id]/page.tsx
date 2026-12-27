import { JsonLd } from "@/components/JsonLd";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { fichaDisco, getArtist, geniusUrl, spotifyUrl, tier } from "@/lib/deezer";
import { haySobres } from "@/lib/sobres";
import { TrackRater, type RatingState } from "@/components/TrackRater";
import { ReviewCard } from "@/components/ReviewCard";
import { ReviewComposer } from "@/components/ReviewComposer";
import { Avatar } from "@/components/Avatar";
import { PortadaDisco } from "@/components/PortadaViajera";
import { getViewer } from "@/lib/auth";
import { getFollowedArtists, getFollowing, getReviews, SORTS, type Sort } from "@/lib/reviews";
import { FollowArtistButton } from "@/components/FollowArtistButton";
import { cls, f1, nf } from "@/lib/format";
import { uno } from "@/lib/rutas";
import { getT } from "@/lib/i18n-server";
import { EmptyState } from "@/components/EmptyState";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ orden?: string; de?: string; pista?: string }> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { id } = await params;
  const de = uno((await searchParams).de);
  const [a, { t, lang }] = await Promise.all([fichaDisco(id).catch(() => null), getT()]);
  if (!a) return { title: t.album.notFound };
  return {
    title: `${a.title} · ${a.artist.name}`,
    description: t.album.metaDesc(a.title, a.artist.name),
    ...(de && /^[a-z0-9._]{3,24}$/i.test(de)
      ? { openGraph: { images: [{ url: `/api/og?r=${a.id}&u=${encodeURIComponent(de.toLowerCase())}&l=${lang}`, width: 1200, height: 630 }] }, twitter: { card: "summary_large_image" as const } }
      : { openGraph: { images: [{ url: `/api/og?r=${a.id}&l=${lang}`, width: 1200, height: 630 }] }, twitter: { card: "summary_large_image" as const } }),
  };
}

export default async function AlbumPage({ params, searchParams }: Props) {
  const { id } = await params;
  const p = await searchParams, orden = uno(p.orden), pista = uno(p.pista);
  const sort: Sort = (["hot", "new", "top", "debate"] as const).includes(orden as Sort) ? (orden as Sort) : "hot";
  if (!/^\d+$/.test(id)) notFound();
  const a = await fichaDisco(id);
  if (!a) notFound();
  const releaseId = a.id;
  const [{ sb, user, profile }, { t, locale, lang }] = await Promise.all([getViewer(), getT()]);
  const [artist, following, followedArtists] = await Promise.all([getArtist(a.artist.id), sb ? getFollowing(sb, user?.id) : Promise.resolve([]), sb ? getFollowedArtists(sb, user?.id) : Promise.resolve([])]);

  // Datos de la comunidad (solo si Supabase está configurado)
  let initial: RatingState | null = null;
  let community: { overall: number | null; user_id: string }[] = [];
  let reviews: Awaited<ReturnType<typeof getReviews>> = [];
  let friends: { profile: { id: string; handle: string; name: string; avatar_url: string | null; accent: string }; overall: number | null; liked: boolean }[] = [];
  let myReview = "";
  if (sb) {
    const [{ data: ratings }, revs] = await Promise.all([
      sb.from("ratings").select("user_id, overall, liked").eq("release_id", releaseId).limit(5000),
      getReviews(sb, { releaseId, sort, viewerId: user?.id, following, limit: 40 }),
    ]);
    community = (ratings ?? []) as typeof community;
    reviews = revs;
    if (user) {
      const [{ data: mine }, { data: tr }, { data: rv }] = await Promise.all([
        sb.from("ratings").select("*").eq("user_id", user.id).eq("release_id", releaseId).maybeSingle(),
        sb.from("track_ratings").select("track_index, score").eq("user_id", user.id).eq("release_id", releaseId),
        sb.from("reviews").select("body").eq("user_id", user.id).eq("release_id", releaseId).maybeSingle(),
      ]);
      myReview = rv?.body ?? "";
      if (mine) initial = {
        tracks: Object.fromEntries((tr ?? []).map((t) => [t.track_index, Number(t.score)])),
        overall: mine.manual ? Number(mine.overall) : null, fav: mine.fav_track, listened: mine.listened, liked: mine.liked,
      };
      const friendRatings = (ratings ?? []).filter((r) => following.includes(r.user_id));
      if (friendRatings.length) {
        const { data: ps } = await sb.from("profiles").select("id, handle, name, avatar_url, accent").in("id", friendRatings.map((r) => r.user_id));
        friends = friendRatings.map((r) => ({ profile: ps!.find((p) => p.id === r.user_id)!, overall: r.overall, liked: r.liked })).filter((f) => f.profile);
      }
    }
  }

  const scores = community.map((c) => Number(c.overall)).filter((x) => x >= 1);
  const avg = scores.length ? scores.reduce((x, y) => x + y, 0) / scores.length : null;
  const buckets = Array(10).fill(0) as number[];
  scores.forEach((s) => buckets[Math.min(9, Math.max(0, Math.round(s) - 1))]++);
  const peak = Math.max(1, ...buckets);
  const featured = sort === "hot" ? reviews[0] : null;
  const fans = artist?.nb_fan ?? 0;
  const ti = tier(fans);
  // Hay discos sin fecha en Deezer (vacía o «0000-00-00»): entonces no se enseña ninguna
  const cuando = new Date(a.release_date + "T12:00"), date = isNaN(+cuando) ? "" : ` · ${cuando.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" })}`;
  const viewer = user && profile ? { id: user.id, name: profile.name, handle: profile.handle, avatar_url: profile.avatar_url, accent: profile.accent } : null;

  return (
    <>
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "MusicAlbum", name: a.title, image: a.cover_big, datePublished: a.release_date || undefined,
        numTracks: a.nb_tracks, byArtist: { "@type": "MusicGroup", name: a.artist.name },
        track: a.tracks.data.slice(0, 40).map((x, i) => ({ "@type": "MusicRecording", position: i + 1, name: x.title, duration: `PT${Math.floor(x.duration / 60)}M${x.duration % 60}S` })),
        ...(avg != null && scores.length ? { aggregateRating: { "@type": "AggregateRating", ratingValue: Math.round(avg * 10) / 10, ratingCount: scores.length, bestRating: 10, worstRating: 1 } } : {}),
      }} />
      <section className="album-hero">
        <div className="wash" style={{ backgroundImage: `url('${a.cover_medium}')` }} aria-hidden="true" />
        <div className="wrap album-head disc-head">
          <PortadaDisco src={a.cover_big} alt={t.common.coverOf(a.title)} />
          <div style={{ minWidth: 0 }}>
            <p className="eyebrow"><span>{t.kind[a.record_type] ?? t.kind.disc}{date}{a.genres?.data?.[0] ? ` · ${a.genres.data[0].name}` : ""}</span><span className={`tier ${ti.k}`}>{t.tier[ti.k]}</span></p>
            <h1>{a.title}</h1>
            <p className="byline" style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}><Link href={`/artista/${a.artist.id}`}>{a.artist.name}</Link>
              <FollowArtistButton small artist={{ id: a.artist.id, name: a.artist.name, picture: artist?.picture_medium ?? null, fans: artist?.nb_fan ?? null }} initial={followedArtists.some((f) => Number(f.artist_id) === a.artist.id)} loggedIn={!!user} /></p>
            <div className="community">
              <div>
                {scores.length
                  ? <div className="avg"><span className={`num score s-${cls(avg)}`}>{f1(avg, lang)}</span><span className="of">/10</span></div>
                  : <p className="avg-none">{t.album.nobody}</p>}
                <span className="muted" style={{ fontSize: 13 }}>{scores.length > 0 && <>{t.album.avgOf(scores.length.toLocaleString(locale), scores.length === 1)} · </>}{t.common.songs(a.nb_tracks)}</span>
                <div style={{ marginTop: 6 }}><a className="linkbtn" href="#resenas">💬 {t.album.reviewsN(reviews.length)}</a></div>
              </div>
              {scores.length > 0 && (
                <div aria-label={t.album.distribution}>
                  <div className="bars">{buckets.map((b, i) => <i key={i} className={b === peak ? "peak" : ""} style={{ height: `${Math.max(4, (b / peak) * 100)}%` }} />)}</div>
                  <div className="axis"><span>1</span><span>10</span></div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
      <div className="wrap">
        {(ti.k === "under" || ti.k === "culto") && (
          <div className="size-note" style={{ marginTop: 24 }}>
            <span className={`tier ${ti.k}`} style={{ marginTop: 2 }}>{t.tier[ti.k]}</span>
            <div><b>{a.artist.name} · {t.common.fansDeezer(fans.toLocaleString(locale))}.</b><span className="muted">{t.common.yourVoteCounts}</span></div>
          </div>
        )}
        <TrackRater
          focus={pista}
          albumId={releaseId}
          tracks={a.tracks.data.map((x) => ({ id: x.id, title: x.title, preview: x.preview || null }))}
          links={{ spotify: spotifyUrl(a.artist.name, a.title), deezer: a.link, genius: geniusUrl(a.artist.name, a.title), trackGenius: a.tracks.data.map((x) => geniusUrl(a.artist.name, x.title)) }}
          initial={initial}
          loggedIn={!!user}
          sobres={await haySobres()}
          inTop4={!!profile?.favorites?.map(Number).includes(releaseId)}
          inLoop={Number(profile?.loop_release_id) === releaseId}
          album={{ title: a.title, artist: a.artist.name, year: isNaN(+cuando) ? "" : a.release_date.slice(0, 4), cover: a.cover_big }}
          viewer={viewer ? { handle: viewer.handle, name: viewer.name, avatar_url: viewer.avatar_url, accent: viewer.accent } : null}
        >
          {featured && (
            <div className="featured"><span className="lbl">{t.album.featured}</span><ReviewCard rv={featured} viewer={viewer} /></div>
          )}
          <section id="resenas">
            <header className="panel-head"><h2>{t.album.reviewsTitle}</h2><p>{t.album.reviewsIntro}</p></header>
            <ReviewComposer releaseId={releaseId} initial={myReview} viewer={viewer} />
            {(reviews.length >= 3 || sort !== "hot") && <><div className="sorttabs">{SORTS.map(([k]) => <Link key={k} className={`chip ${k === sort ? "on" : ""}`} href={`/album/${releaseId}?orden=${k}#resenas`} scroll={false}>{t.reviews.sorts[k]}</Link>)}</div>
            <p className="sort-note">{t.reviews.notes[sort]}</p></>}
            {reviews.length ? reviews.map((rv) => <ReviewCard key={rv.id} rv={rv} viewer={viewer} />)
              : <EmptyState icon="review" title={t.empty.albumTitle} text={t.empty.albumText} />}
          </section>
          {user && (
            <section>
              <div className="sec-head"><h2>{t.album.yourFriends}</h2><span>{t.album.friendsRated(friends.length, following.length)}</span></div>
              {friends.length ? friends.map((f) => (
                <Link key={f.profile.id} className="fs" href={`/u/${f.profile.handle}`}>
                  <Avatar p={f.profile} size={34} />
                  <span className="nm"><b>{f.profile.name || f.profile.handle}</b><small>@{f.profile.handle}</small>{f.liked && <span style={{ color: "var(--like)" }}> ♥</span>}</span>
                  <span className={`score s-${cls(f.overall)}`}>{f1(f.overall, lang)}</span>
                </Link>
              )) : <EmptyState icon="people" compact title={following.length ? t.empty.friendsRatedTitle : t.empty.friendsTitle} text={following.length ? t.album.noFriendRated : undefined} cta={following.length ? null : { href: "/amigos", label: t.home.findFriends }} />}
            </section>
          )}
        </TrackRater>
      </div>
    </>
  );
}
