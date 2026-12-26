import { logTech } from "@/lib/log";
import Link from "next/link";
import { GameArt } from "@/components/GameCards";
import { ArtistSearch } from "@/components/ArtistSearch";
import type { Metadata } from "next";
import { metaDesc } from "@/lib/meta";
import { getViewer } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";
import { HowSteps } from "@/components/HowSteps";
import { EarsNav } from "@/components/EarsNav";
import { Avatar } from "@/components/Avatar";
import { GameEmpty } from "@/components/GameEmpty";

export async function generateMetadata(): Promise<Metadata> { const { t, lang } = await getT(); return { title: t.quiz.global, description: metaDesc(lang, "quiz") }; }

/** Clasificación general del quiz: suma de la mejor partida en cada artista. */
export default async function QuizBoard() {
  const [{ sb }, { t, locale }] = await Promise.all([getViewer(), getT()]);
  const { data, error } = sb ? await sb.from("quiz_scores").select("user_id, artist_id, artist_name, score, correct, seconds").limit(5000) : { data: null, error: true as const };
  if (error) logTech("AUX Battle", error === true ? "faltan las variables de Supabase en Vercel." : error);
  const per = new Map<string, { total: number; artists: number; correct: number; seconds: number }>();
  const hot = new Map<number, { name: string; plays: number }>();
  for (const r of data ?? []) {
    const p = per.get(r.user_id) ?? { total: 0, artists: 0, correct: 0, seconds: 0 }; p.total += r.score; p.correct += r.correct; p.seconds += r.seconds; p.artists++; per.set(r.user_id, p);
    const h = hot.get(r.artist_id) ?? { name: r.artist_name, plays: 0 }; h.plays++; hot.set(r.artist_id, h);
  }
  const top = [...per.entries()].sort((a, b) => b[1].correct - a[1].correct || a[1].seconds - b[1].seconds || b[1].total - a[1].total).slice(0, 20);
  const { data: people } = sb && top.length ? await sb.from("profiles").select("id, handle, name, avatar_url, accent").in("id", top.map(([id]) => id)) : { data: [] };
  const P = new Map((people ?? []).map((p) => [p.id, p]));
  const popular = [...hot.entries()].sort((a, b) => b[1].plays - a[1].plays).slice(0, 12);
  return (
    <div className="wrap oidos">
      <EarsNav t={t} on="quiz" />
      <section className="game-hero g-aux">
        <div className="gh-txt"><span className="kicker">{t.quiz.kicker}</span><h1>{t.quiz.global}</h1><p>{t.quiz.globalSub}</p><ArtistSearch mode="aux" /></div>
        <GameArt k="aux" />
      </section>
      <HowSteps t={t} steps={t.how.quiz} />
      {error ? <GameEmpty k="aux" tone="setup" title={t.play.setupTitle} text={t.play.setupText} cta={{ href: "/jugar", label: t.play.otherGames }} /> : (
        <div className="oidos-cols">
          <section className="section">
            {top.length ? <ol className="ears">{top.map(([id, s], i) => { const p = P.get(id); if (!p) return null; return (
              <li key={id} className={i < 3 ? `podium p${i + 1}` : ""}>
                <span className="ear-pos">{i + 1}</span>
                <Link href={`/u/${p.handle}`} className="ear-who"><Avatar p={p} size={38} /><span><b>{p.name || p.handle}</b><small>{t.quiz.globalRow(s.artists)} · {t.quiz.time(s.seconds)}</small></span></Link>
                <span className="ear-score"><b>{s.correct.toLocaleString(locale)}</b><small>{t.quiz.stat[0]}</small></span>
              </li>
            ); })}</ol> : <p className="empty">{t.quiz.boardEmpty}</p>}
          </section>
          {popular.length > 0 && <aside className="oidos-side"><section className="section"><div className="sec-head"><h2>{t.quiz.nav}</h2></div>
            <div className="chips-list">{popular.map(([id, h]) => <Link key={id} className="chip" href={`/quiz/${id}`}>{h.name}</Link>)}</div></section></aside>}
        </div>
      )}
    </div>
  );
}
