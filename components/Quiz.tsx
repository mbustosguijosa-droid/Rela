"use client";

import { track } from "./Analytics";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { answerQuiz, startQuiz } from "@/app/actions";
import type { AuxSummary, Round } from "@/lib/quiz";
import { useT } from "./I18n";
import { stopPreview } from "./Preview";

const CLIP = 5;
const REVEAL = 1600;
// Audio en silencio para «desbloquear» el sonido en el móvil con el primer toque
const SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";

type Reveal = { pick: number; answer: number; ok: boolean; pts: number; cover: string; title: string };
type Done = { summary: AuxSummary; saved: boolean };

/** AUX Battle: 10 rondas, 5 segundos de canción, 3 opciones. Gana quien más acierta y más rápido. */
export function Quiz({ artist, loggedIn }: { artist: { id: number; name: string }; loggedIn: boolean }) {
  const { t } = useT();
  const router = useRouter();
  const audio = useRef<HTMLAudioElement | null>(null);
  const [token, setToken] = useState("");
  const [round, setRound] = useState<Round | null>(null);
  const [i, setI] = useState(0); const [total, setTotal] = useState(10);
  const [score, setScore] = useState(0); const [streak, setStreak] = useState(0);
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [prog, setProg] = useState(0); // 0..1 del trozo de 5 s
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  const play = useCallback((r: Round) => {
    const a = audio.current; if (!a) return;
    a.pause(); a.src = r.clip; a.preload = "auto";
    const go = () => { try { a.currentTime = r.start; } catch { /* ya está */ } a.play().catch(() => null); };
    if (a.readyState >= 1) go(); else a.addEventListener("loadedmetadata", go, { once: true });
  }, []);

  // Corta el trozo a los 5 s y mueve el anillo de cuenta atrás
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const a = audio.current; const r = round;
      if (a && r && !a.paused) {
        const p = Math.min(1, Math.max(0, (a.currentTime - r.start) / CLIP)); setProg(p);
        if (p >= 1) a.pause();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [round]);
  useEffect(() => () => { audio.current?.pause(); }, []);

  const begin = () => {
    stopPreview();
    if (!audio.current) audio.current = new Audio();
    const a = audio.current; a.src = SILENT; a.play().catch(() => null); // desbloqueo en iOS
    setErr(null); setDone(null); setReveal(null); setScore(0); setStreak(0); setI(0); setProg(0);
    start(async () => {
      const r = await startQuiz(artist.id);
      if (!r.ok) { setErr(t.quiz.notEnough); return; }
      setToken(r.token); setTotal(r.total); setRound(r.round); play(r.round); track("quiz_start");
    });
  };

  const choose = (k: number) => {
    if (!round || reveal || pending) return;
    audio.current?.pause();
    navigator.vibrate?.(12);
    start(async () => {
      const r = await answerQuiz(token, k);
      if (!r.ok) { setErr(t.quiz.error); setRound(null); return; }
      setReveal({ pick: k, answer: r.answer, ok: r.correct, pts: r.pts, cover: r.cover, title: r.title });
      setScore(r.score); setStreak(r.streak);
      if (r.correct) navigator.vibrate?.([10, 40, 10]);
      if (r.summary) {
        setTimeout(() => { setDone({ summary: r.summary!, saved: r.saved }); setRound(null); setReveal(null); track("quiz_done"); router.refresh(); }, REVEAL);
        return;
      }
      setToken(r.token!);
      // Precarga la siguiente mientras se ve el resultado
      if (r.next) { const pre = new Audio(); pre.preload = "auto"; pre.src = r.next.clip; }
      setTimeout(() => { setReveal(null); setI((x) => x + 1); setProg(0); setRound(r.next); if (r.next) play(r.next); }, REVEAL);
    });
  };

  const share = async () => {
    if (!done) return;
    const url = `${location.origin}/quiz/${artist.id}`;
    const text = t.quiz.shareText(artist.name, done.summary.correct, done.summary.total);
    try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); setCopied(true); setTimeout(() => setCopied(false), 1800); } } catch { /* cancelado */ }
  };

  if (err) return (
    <div className="aux"><p className="empty">{err}</p><button type="button" className="btn primary" onClick={begin}>{t.quiz.again}</button></div>
  );

  if (done) {
    const s = done.summary; const [title, line] = t.quiz.grades[s.grade];
    return (
      <div className="aux aux-done">
        <div className="aux-grade">
          <span className={`aux-stamp g-${s.grade}`}>{s.grade}</span>
          <div><b>{title}</b><small>{line}</small></div>
        </div>
        <dl className="aux-stats">
          <div><dt>{s.correct}/{s.total}</dt><dd>{t.quiz.stat[0]}</dd></div>
          <div><dt>{t.quiz.time(s.seconds)}</dt><dd>{t.quiz.stat[1]}</dd></div>
          <div><dt>{s.score.toLocaleString()}</dt><dd>{t.quiz.stat[2]}</dd></div>
        </dl>
        <ol className="aux-recap">{s.recap.map((r, k) => (
          <li key={k} className={r.ok ? "ok" : "ko"} title={r.title}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={r.cover} alt="" /><span>{r.title}</span><i>{r.ok ? `${(r.ms / 1000).toFixed(1)} s` : "✕"}</i>
          </li>
        ))}</ol>
        <p className="muted small">{loggedIn ? (done.saved ? t.quiz.saved : t.quiz.error) : <><Link className="linkbtn" href={`/entrar?next=/quiz/${artist.id}`}>{t.nav.enter}</Link> · {t.quiz.notSaved}</>}</p>
        <div className="aux-actions">
          <button type="button" className="btn primary" disabled={pending} onClick={begin}>{t.quiz.again}</button>
          <button type="button" className="btn" onClick={share}>{copied ? t.quiz.copied : t.quiz.challenge}</button>
        </div>
      </div>
    );
  }

  if (!round) return (
    <div className="aux aux-start">
      <div className="aux-jack" aria-hidden="true"><i /><b>AUX</b></div>
      <p className="aux-kicker">{t.quiz.kicker}</p>
      <p className="muted">{t.quiz.sub}</p>
      <ul className="aux-rules">{t.quiz.rules.map((r) => <li key={r}>{r}</li>)}</ul>
      <button type="button" className="btn primary aux-go" disabled={pending} onClick={begin}>{pending ? t.quiz.loading : t.quiz.start}</button>
      {!loggedIn && <p className="muted small"><Link className="linkbtn" href={`/entrar?next=/quiz/${artist.id}`}>{t.nav.enter}</Link> · {t.quiz.login}</p>}
    </div>
  );

  const C = 2 * Math.PI * 46;
  return (
    <div className={`aux aux-play ${reveal ? (reveal.ok ? "is-ok" : "is-ko") : ""}`}>
      <div className="aux-top">
        <span>{t.quiz.round(i + 1, total)}</span>
        {streak > 1 && <span className="aux-streak">{t.quiz.streak(streak)}</span>}
        <b className="aux-score">{score.toLocaleString()}</b>
      </div>
      <div className="aux-dots" aria-hidden="true">{Array.from({ length: total }, (_, k) => <i key={k} className={k < i ? "done" : k === i ? "on" : ""} />)}</div>

      <button type="button" className={`aux-disc ${reveal ? "stop" : ""}`} onClick={() => !reveal && play(round)} aria-label={t.quiz.replay} disabled={!!reveal}>
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="46" className="aux-ring-bg" />
          <circle cx="50" cy="50" r="46" className="aux-ring" style={{ strokeDasharray: C, strokeDashoffset: C * prog }} />
        </svg>
        {reveal ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={reveal.cover} alt="" className="aux-cover" />
        ) : (
          <span className="aux-vinyl"><span className="eq-big"><i /><i /><i /><i /><i /></span></span>
        )}
        {reveal && <span className={`aux-pts ${reveal.ok ? "" : "zero"}`}>{reveal.ok ? t.quiz.pts(reveal.pts) : "0"}</span>}
      </button>
      <p className="aux-q">{reveal ? (reveal.ok ? t.quiz.ok : t.quiz.ko) : t.quiz.which}{!reveal && <button type="button" className="aux-replay" onClick={() => play(round)}>↻ {t.quiz.replay}</button>}</p>

      <div className="aux-opts">{round.options.map((o, k) => {
        const st = reveal ? (k === reveal.answer ? "right" : k === reveal.pick ? "wrong" : "dim") : "";
        return <button key={k} type="button" className={st} disabled={pending || !!reveal} onClick={() => choose(k)}><span>{"ABC"[k]}</span>{o}</button>;
      })}</div>
    </div>
  );
}
