import Link from "next/link";
import { GameArt } from "@/components/GameCards";
import { ArtistSearch } from "@/components/ArtistSearch";
import type { Metadata } from "next";
import { metaDesc } from "@/lib/meta";
import { getViewer } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";
import { getEarRanking } from "@/lib/early";
import { growthLabel } from "@/components/EarlyFinds";
import { Avatar } from "@/components/Avatar";
import { RANKS } from "@/lib/xp";
import { HowSteps } from "@/components/HowSteps";
import { EarsNav } from "@/components/EarsNav";
import { GameEmpty } from "@/components/GameEmpty";

export async function generateMetadata(): Promise<Metadata> { const { t, lang } = await getT(); return { title: t.early.rankTitle, description: metaDesc(lang, "oidos") }; }

/** Los mejores oídos: quién llega antes a los artistas que despegan, y los artistas que despegan. */
export default async function Oidos() {
  const [{ sb, user }, { t, locale }] = await Promise.all([getViewer(), getT()]);
  const data = sb ? await getEarRanking(sb, !!user) : null;
  const { data: people } = sb && data?.ears.length ? await sb.from("profiles").select("id, handle, name, avatar_url, accent").in("id", data.ears.map((e) => e.user_id)) : { data: [] };
  const P = new Map((people ?? []).map((p) => [p.id, p]));
  const compact = (n: number) => new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(n);
  return (
    <div className="wrap oidos">
      <EarsNav t={t} on="oidos" />
      <section className="game-hero g-ears">
        <div className="gh-txt"><span className="kicker">{t.early.nav}</span><h1>{t.early.rankTitle}</h1><p>{t.early.rankSub}</p><ArtistSearch /></div>
        <GameArt k="ears" />
      </section>
      <HowSteps t={t} steps={t.how.ears} />

      {data === null ? <GameEmpty k="ears" tone="setup" title={t.play.setupTitle} text={t.play.setupText} cta={{ href: "/jugar", label: t.play.otherGames }} note={t.early.setup} /> : (
        <div className="oidos-cols">
          <section className="section">
            <div className="sec-head"><h2>{t.early.rankTitle}</h2></div>
            {data.ears.length ? (
              <ol className="ears">
                {data.ears.map((e, i) => { const p = P.get(e.user_id); if (!p) return null; return (
                  <li key={e.user_id} className={i < 3 ? `podium p${i + 1}` : ""}>
                    <span className="ear-pos">{i + 1}</span>
                    <Link href={`/u/${p.handle}`} className="ear-who"><Avatar p={p} size={40} /><span><b>{p.name || p.handle}</b><small>@{p.handle}{e.top ? ` · ${t.early.best(e.top.artist_name, growthLabel(e.top.growth))}` : ""}</small></span></Link>
                    <span className="ear-score"><b>{t.early.points(String(e.score))}</b><small>{t.early.finds(e.finds)}</small></span>
                  </li>
                ); })}
              </ol>
            ) : <p className="empty">{t.early.rankEmpty}</p>}
          </section>

          <aside className="oidos-side">
            <section className="section">
              <div className="sec-head"><div><h2>{t.early.risers}</h2><span>{t.early.risersSub}</span></div></div>
              {data.risers.length ? (
                <ul className="risers">
                  {data.risers.map((r) => (
                    <li key={r.artist_id}><Link href={`/artista/${r.artist_id}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={r.cover_url ?? ""} alt="" loading="lazy" />
                      <span><b>{r.artist_name}</b><small>{compact(r.fans_at)} → {compact(r.fans_now)}</small></span>
                      <em>×{growthLabel(r.growth)}</em>
                    </Link></li>
                  ))}
                </ul>
              ) : <p className="empty">{t.early.rankEmpty}</p>}
            </section>
            <section className="section how-box">
              <h3>{t.xp.title}</h3><p>{t.xp.sub}</p>
              <ul className="xp-how">{t.xp.how.map(([a, b]) => <li key={a}><span>{a}</span><b>{b}</b></li>)}</ul>
              <ol className="rank-ladder">{t.xp.ranks.map((r, i) => <li key={r}><span className="rank-stamp sm">{i + 1}</span>{r}<small>{RANKS[i].toLocaleString(locale)} XP</small></li>)}</ol>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}
