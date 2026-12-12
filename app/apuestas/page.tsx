import Link from "next/link";
import { GameArt } from "@/components/GameCards";
import { ArtistSearch } from "@/components/ArtistSearch";
import type { Metadata } from "next";
import { metaDesc } from "@/lib/meta";
import { getViewer } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";
import { getBetsBoard, getUserBets, type BetView } from "@/lib/bets";
import { BetTicket } from "@/components/BetTicket";
import { EarsNav } from "@/components/EarsNav";
import { HowSteps } from "@/components/HowSteps";
import { Avatar } from "@/components/Avatar";
import { GameEmpty } from "@/components/GameEmpty";

export async function generateMetadata(): Promise<Metadata> { const { t, lang } = await getT(); return { title: t.bets.title, description: metaDesc(lang, "apuestas") }; }

export default async function Apuestas() {
  const [{ sb, user }, { t, locale }] = await Promise.all([getViewer(), getT()]);
  const [mine, board] = sb ? await Promise.all([user ? getUserBets(sb, user.id) : Promise.resolve([]), getBetsBoard(sb)]) : [null, null];
  const ids = [...new Set([...(board?.open ?? []).map((b) => b.user_id), ...(board?.wins ?? []).map((b) => b.user_id), ...(board?.best ?? []).map((b) => b.user_id)])];
  const { data: people } = sb && ids.length ? await sb.from("profiles").select("id, handle, name, avatar_url, accent").in("id", ids) : { data: [] };
  const P = new Map((people ?? []).map((p) => [p.id, p]));
  const winsView = (board?.wins ?? []).map((b) => ({ ...b, fans_now: b.fans_end ?? b.target, progress: 1, daysLeft: 0 }) as BetView);
  return (
    <div className="wrap oidos">
      <EarsNav t={t} on="apuestas" />
      <section className="game-hero g-bets">
        <div className="gh-txt"><span className="kicker">{t.play.kicker}</span><h1>{t.bets.title}</h1><p>{t.bets.sub}</p><ArtistSearch mode="bet" /></div>
        <GameArt k="bets" />
      </section>
      <HowSteps t={t} steps={t.how.bets} />
      {board === null ? <GameEmpty k="bets" tone="setup" title={t.play.setupTitle} text={t.play.setupText} cta={{ href: "/jugar", label: t.play.otherGames }} note={t.bets.setup} /> : (
        <div className="oidos-cols">
          <div>
            {user && (
              <section className="section">
                <div className="sec-head"><h2>{t.bets.mine}</h2></div>
                {mine?.length ? <div className="tickets">{mine.map((b) => <BetTicket key={b.id} b={b} t={t} locale={locale} />)}</div>
                  : <p className="empty">{t.bets.mineEmpty}</p>}
              </section>
            )}
            <section className="section">
              <div className="sec-head"><h2>{t.bets.live}</h2></div>
              {board.open.length ? <div className="tickets">{board.open.map((b) => <BetTicket key={b.id} b={b} t={t} locale={locale} who={P.get(b.user_id) ?? null} />)}</div> : <p className="empty">{t.bets.liveEmpty}</p>}
            </section>
            {winsView.length > 0 && (
              <section className="section">
                <div className="sec-head"><h2>{t.bets.recentWins}</h2></div>
                <div className="tickets">{winsView.map((b) => <BetTicket key={b.id} b={b} t={t} locale={locale} who={P.get(b.user_id) ?? null} />)}</div>
              </section>
            )}
          </div>
          <aside className="oidos-side">
            <section className="section">
              <div className="sec-head"><h2>{t.bets.best}</h2></div>
              {board.best.length ? (
                <ol className="ears">{board.best.map((e, i) => { const p = P.get(e.user_id); if (!p) return null; return (
                  <li key={e.user_id} className={i < 3 ? `podium p${i + 1}` : ""}>
                    <span className="ear-pos">{i + 1}</span>
                    <Link href={`/u/${p.handle}`} className="ear-who"><Avatar p={p} size={36} /><span><b>{p.name || p.handle}</b><small>{t.bets.bestRow(e.won, e.lost)}</small></span></Link>
                    <span className="ear-score"><b>{t.bets.gain(e.xp.toLocaleString(locale))}</b></span>
                  </li>
                ); })}</ol>
              ) : <p className="empty">{t.bets.liveEmpty}</p>}
            </section>
            <section className="section how-box">
              <h3>{t.bets.rules}</h3>
              <ul className="xp-how">{t.bets.rulesList.map((r) => <li key={r}><span>{r}</span></li>)}</ul>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}
