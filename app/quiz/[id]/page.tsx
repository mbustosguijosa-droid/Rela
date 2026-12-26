import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";
import { getArtist } from "@/lib/deezer";
import { Quiz } from "@/components/Quiz";
import { EarsNav } from "@/components/EarsNav";
import { Avatar } from "@/components/Avatar";

type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params; const [ar, { t }] = await Promise.all([getArtist(id), getT()]);
  return { title: ar ? t.quiz.title(ar.name) : t.quiz.nav };
}

export default async function QuizPage({ params }: Props) {
  const { id } = await params; if (!/^\d+$/.test(id)) notFound();
  const [ar, { sb, user }, { t, locale }] = await Promise.all([getArtist(id, true), getViewer(), getT()]);
  if (!ar) notFound();
  const { data: rows } = sb ? await sb.from("quiz_scores").select("user_id, score, correct, total, seconds").eq("artist_id", ar.id).order("correct", { ascending: false }).order("seconds", { ascending: true }).order("score", { ascending: false }).limit(10) : { data: [] };
  const { data: people } = sb && rows?.length ? await sb.from("profiles").select("id, handle, name, avatar_url, accent").in("id", rows.map((r) => r.user_id)) : { data: [] };
  const P = new Map((people ?? []).map((p) => [p.id, p]));
  return (
    <div className="wrap oidos">
      <EarsNav t={t} on="quiz" />
      <section className="quiz-head">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={ar.picture_big ?? ar.picture_medium} alt="" />
        <div><span className="kicker">{t.quiz.nav}</span><h1>{ar.name}</h1></div>
      </section>
      <div className="oidos-cols">
        <Quiz artist={{ id: ar.id, name: ar.name }} loggedIn={!!user} />
        <aside className="oidos-side">
          <section className="section">
            <div className="sec-head"><h2>{t.quiz.board}</h2></div>
            {rows?.length ? (
              <ol className="ears">{rows.map((r, i) => { const p = P.get(r.user_id); if (!p) return null; return (
                <li key={r.user_id} className={i < 3 ? `podium p${i + 1}` : ""}>
                  <span className="ear-pos">{i + 1}</span>
                  <Link href={`/u/${p.handle}`} className="ear-who"><Avatar p={p} size={34} /><span><b>{p.name || p.handle}</b><small>{t.quiz.boardRow(r.correct, r.total, r.seconds)}</small></span></Link>
                  <span className="ear-score"><b>{r.score.toLocaleString(locale)}</b></span>
                </li>
              ); })}</ol>
            ) : <p className="empty">{t.quiz.boardEmpty}</p>}
          </section>
          <p><Link className="linkbtn" href={`/artista/${ar.id}`}>← {ar.name}</Link></p>
        </aside>
      </div>
    </div>
  );
}
