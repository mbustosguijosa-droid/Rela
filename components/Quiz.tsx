"use client";

import { track } from "./Analytics";
import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startQuiz, submitQuiz } from "@/app/actions";
import type { Question } from "@/lib/quiz";
import { useT } from "./I18n";
import { playPreview, stopPreview } from "./Preview";

type Result = { correct: number; total: number; score: number; seconds: number; answers: number[]; saved: boolean; best: number };

/** El quiz: empezar → 8 preguntas de 4 opciones con cronómetro → resultado con las respuestas correctas. */
export function Quiz({ artist, loggedIn }: { artist: { id: number; name: string }; loggedIn: boolean }) {
  const { t } = useT();
  const router = useRouter();
  const [qs, setQs] = useState<Question[] | null>(null);
  const [token, setToken] = useState("");
  const [i, setI] = useState(0);
  const [picks, setPicks] = useState<number[]>([]);
  const [res, setRes] = useState<Result | null>(null);
  const [err, setErr] = useState(false);
  const [t0, setT0] = useState(0); const [now, setNow] = useState(0);
  const [pending, start] = useTransition();

  useEffect(() => { if (!qs || res) return; const id = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(id); }, [qs, res]);

  const begin = () => start(async () => {
    setErr(false); setRes(null); setPicks([]); setI(0);
    const r = await startQuiz(artist.id);
    if (!r.ok) { setErr(true); return; }
    setQs(r.questions); setToken(r.token); setT0(Date.now()); setNow(Date.now());
  });
  // En las preguntas de audio, la canción suena sola al aparecer (8 segundos)
  useEffect(() => { const q = qs?.[i]; if (q?.kind === "listen" && !res) playPreview(q.arg, 8); else stopPreview(); }, [qs, i, res]);
  useEffect(() => () => stopPreview(), []);
  const choose = (k: number) => {
    const next = [...picks, k]; setPicks(next);
    if (next.length < (qs?.length ?? 0)) { setI(i + 1); return; }
    start(async () => { const r = await submitQuiz(token, next); if (r.ok) { track("quiz_done"); setRes(r); router.refresh(); } else setErr(true); });
  };
  const text = (q: Question) => q.kind === "listen" ? t.quiz.listen : q.kind === "year" ? t.quiz.year(q.arg) : q.kind === "fromAlbum" ? t.quiz.fromAlbum(q.arg) : q.kind === "first" ? t.quiz.first : q.kind === "whose" ? t.quiz.whose(q.arg) : t.quiz.popular(q.arg);
  const secs = Math.floor((now - t0) / 1000);

  if (err) return <div className="quiz-box"><p className="empty">{t.quiz.notEnough}</p></div>;
  if (!qs) return (
    <div className="quiz-box quiz-start">
      <p className="muted">{t.quiz.sub}</p>
      <button type="button" className="btn primary quiz-go" disabled={pending} onClick={begin}>{t.quiz.start}</button>
      {!loggedIn && <p className="muted small"><Link className="linkbtn" href={`/entrar?next=/quiz/${artist.id}`}>{t.nav.enter}</Link> · {t.quiz.login}</p>}
    </div>
  );
  if (res) return (
    <div className="quiz-box quiz-res">
      <div className="quiz-score"><b>{res.score.toLocaleString()}</b><span>{t.quiz.result(res.correct, res.total)} · {res.seconds}s</span></div>
      {loggedIn && <p className="muted small">{res.saved ? `${t.quiz.saved} ${t.quiz.best}: ${res.best.toLocaleString()}` : t.quiz.notSaved}</p>}
      <ol className="quiz-recap">{qs.map((q, k) => (
        <li key={k} className={picks[k] === res.answers[k] ? "ok" : "ko"}><span>{text(q)}</span><b>{q.options[res.answers[k]]}</b></li>
      ))}</ol>
      <button type="button" className="btn primary" disabled={pending} onClick={begin}>{t.quiz.again}</button>
    </div>
  );
  const q = qs[i];
  return (
    <div className="quiz-box">
      <div className="quiz-top"><span>{t.quiz.q(i + 1, qs.length)}</span><span className="quiz-time">{secs}s</span></div>
      <div className="quiz-dots" aria-hidden="true">{qs.map((_, k) => <i key={k} className={k < i ? "done" : k === i ? "on" : ""} />)}</div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {q.cover && <img className="quiz-cover" src={q.cover} alt="" />}
      {q.kind === "listen" && <button type="button" className="quiz-listen" onClick={() => playPreview(q.arg, 8)} aria-label={t.quiz.replay}><span className="eq-big" aria-hidden="true"><i /><i /><i /><i /><i /></span>{t.quiz.replay}</button>}
      <h2 className="quiz-q">{text(q)}</h2>
      <div className="quiz-opts">{q.options.map((o, k) => <button key={k} type="button" disabled={pending} onClick={() => choose(k)}><span>{"ABCD"[k]}</span>{o}</button>)}</div>
    </div>
  );
}
