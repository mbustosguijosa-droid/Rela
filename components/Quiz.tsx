"use client";

import { track } from "./Analytics";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { answerQuiz, startQuiz } from "@/app/actions";
import type { AuxSummary, Round } from "@/lib/quiz";
import { useT } from "./I18n";
import { intenta } from "./alMomento";
import { stopPreview } from "./Preview";

const CLIP = 5;
const REVEAL = 1600; // igual que REVEAL_MS del servidor: no tocar (cuenta para el tiempo)
const COUNT_MS = 600; // cada número de la cuenta atrás (antes de pedir la partida: no suma tiempo)
// Audio en silencio para «desbloquear» el sonido en el móvil con el primer toque
const SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";
const KEYS = ["1", "2", "3"];

type Reveal = { pick: number; answer: number; ok: boolean; pts: number; cover: string; title: string };
type Done = { summary: AuxSummary; saved: boolean };

const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Número que sube hasta su valor (idea de «Number Ticker» de 21st.dev). */
function Ticker({ to, ms = 700, fmt = (n: number) => n.toLocaleString() }: { to: number; ms?: number; fmt?: (n: number) => string }) {
  const [v, setV] = useState(to);
  const from = useRef(to);
  useEffect(() => {
    const a = from.current; from.current = to;
    if (a === to || calm()) { setV(to); return; }
    const t0 = performance.now(); let raf = 0;
    const step = (now: number) => { const k = Math.min(1, (now - t0) / ms); setV(Math.round(a + (to - a) * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return <>{fmt(v)}</>;
}

/** Ráfaga de notas que salen del disco al acertar. */
function Burst({ n = 10, big = false }: { n?: number; big?: boolean }) {
  return <span className={`aux-burst ${big ? "big" : ""}`} aria-hidden="true">{Array.from({ length: n }, (_, z) => <i key={z} style={{ ["--z" as string]: z, ["--n" as string]: n }}>{z % 3 === 0 ? "♪" : z % 3 === 1 ? "✦" : "♫"}</i>)}</span>;
}

/** AUX Battle: 10 rondas, 5 segundos de canción, 3 opciones. Gana quien más acierta y más rápido. */
export function Quiz({ artist, loggedIn }: { artist: { id: number; name: string }; loggedIn: boolean }) {
  const { t } = useT();
  const router = useRouter();
  const audio = useRef<HTMLAudioElement | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const [token, setToken] = useState("");
  const [round, setRound] = useState<Round | null>(null);
  const [i, setI] = useState(0); const [total, setTotal] = useState(10);
  const [score, setScore] = useState(0); const [streak, setStreak] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [prog, setProg] = useState(0); // 0..1 del trozo de 5 s
  const [count, setCount] = useState(0); // 3, 2, 1 antes de empezar
  const [say, setSay] = useState(""); // texto para lectores de pantalla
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

  // Cuenta atrás 3-2-1 y, al llegar a 0, se pide la partida (el reloj del servidor empieza entonces)
  useEffect(() => {
    if (count <= 0) return;
    const id = setTimeout(() => {
      if (count > 1) { setCount(count - 1); return; }
      setCount(0);
      start(async () => {
        const r = await intenta(startQuiz(artist.id), t.errors.offline);
        if (!r.ok) { setErr(("error" in r && r.error) || t.quiz.notEnough); return; }
        setToken(r.token); setTotal(r.total); setRound(r.round); play(r.round); track("quiz_start");
        setSay(t.quiz.round(1, r.total));
      });
    }, COUNT_MS);
    return () => clearTimeout(id);
  }, [count, artist.id, play, t]);

  const begin = () => {
    stopPreview();
    if (!audio.current) audio.current = new Audio();
    const a = audio.current; a.src = SILENT; a.play().catch(() => null); // desbloqueo en iOS
    setErr(null); setDone(null); setReveal(null); setScore(0); setStreak(0); setI(0); setProg(0); setResults([]);
    setCount(3);
  };

  const choose = useCallback((k: number) => {
    if (!round || reveal || pending) return;
    audio.current?.pause();
    navigator.vibrate?.(12);
    const hadFocus = !!root.current?.contains(document.activeElement);
    start(async () => {
      const r = await intenta(answerQuiz(token, k), t.errors.offline);
      if (!r.ok) { setErr(t.quiz.error); setRound(null); return; }
      setReveal({ pick: k, answer: r.answer, ok: r.correct, pts: r.pts, cover: r.cover, title: r.title });
      setResults((x) => [...x, r.correct]);
      setScore(r.score); setStreak(r.streak);
      setSay(r.correct ? `${t.quiz.ok} ${t.quiz.pts(r.pts)}` : t.quiz.wasIt(r.title));
      navigator.vibrate?.(r.correct ? [10, 40, 10] : [60]);
      if (r.summary) {
        setTimeout(() => { setDone({ summary: r.summary!, saved: r.saved }); setRound(null); setReveal(null); track("quiz_done"); router.refresh(); setSay(t.quiz.result(r.summary!.correct, r.summary!.total)); }, REVEAL);
        return;
      }
      setToken(r.token!);
      // Precarga la siguiente mientras se ve el resultado
      if (r.next) { const pre = new Audio(); pre.preload = "auto"; pre.src = r.next.clip; }
      setTimeout(() => {
        setReveal(null); setI((x) => x + 1); setProg(0); setRound(r.next); if (r.next) play(r.next);
        if (hadFocus) requestAnimationFrame(() => root.current?.querySelector<HTMLButtonElement>(".aux-opts button")?.focus({ preventScroll: true }));
      }, REVEAL);
    });
  }, [round, reveal, pending, token, t, router, play]);

  // Teclado: 1, 2, 3 (o A, B, C) para responder; R para volver a oír
  useEffect(() => {
    if (!round) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement)?.tagName; if (tag === "INPUT" || tag === "TEXTAREA") return;
      const k = e.key.toLowerCase();
      const n = KEYS.indexOf(k) >= 0 ? KEYS.indexOf(k) : "abc".indexOf(k);
      if (n >= 0 && n < round.options.length) { e.preventDefault(); choose(n); }
      else if (k === "r" && !reveal) { e.preventDefault(); play(round); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [round, reveal, choose, play]);

  const share = async () => {
    if (!done) return;
    const url = `${location.origin}/quiz/${artist.id}`;
    const text = t.quiz.shareText(artist.name, done.summary.correct, done.summary.total);
    try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); setCopied(true); setTimeout(() => setCopied(false), 1800); } } catch { /* cancelado */ }
  };

  const live = <p className="sr-only" aria-live="polite" role="status">{say}</p>;

  if (err) return (
    <div className="aux aux-err">
      <div className="aux-jack" aria-hidden="true"><i /><b>AUX</b></div>
      <p className="aux-kicker">{t.quiz.cut}</p>
      <p className="muted">{err}</p>
      <button type="button" className="btn primary" onClick={begin}>{t.quiz.again}</button>
    </div>
  );

  if (done) {
    const s = done.summary; const [title, line] = t.quiz.grades[s.grade];
    let best = 0, run = 0; for (const r of s.recap) { run = r.ok ? run + 1 : 0; best = Math.max(best, run); }
    const fastest = s.recap.filter((r) => r.ok).reduce((m, r) => Math.min(m, r.ms), Infinity);
    const top = s.grade === "S" || s.grade === "A";
    return (
      <div className={`aux aux-done grade-${s.grade}`} ref={root}>
        {live}
        <div className="aux-card">
          {top && <Burst n={14} big />}
          <span className="aux-card-kicker">AUX Battle · {artist.name}</span>
          <div className="aux-grade">
            <span className={`aux-stamp g-${s.grade}`} aria-label={t.quiz.gradeLabel(s.grade)}>{s.grade}</span>
            <div><b>{title}</b><small>{line}</small></div>
          </div>
          <dl className="aux-stats">
            <div><dt><Ticker to={s.correct} />/{s.total}</dt><dd>{t.quiz.stat[0]}</dd></div>
            <div><dt>{t.quiz.time(s.seconds)}</dt><dd>{t.quiz.stat[1]}</dd></div>
            <div><dt><Ticker to={s.score} ms={1100} /></dt><dd>{t.quiz.stat[2]}</dd></div>
          </dl>
          <p className="aux-chips">
            {best > 1 && <span>{t.quiz.bestStreak(best)}</span>}
            {Number.isFinite(fastest) && <span>{t.quiz.fastest((fastest / 1000).toFixed(1))}</span>}
          </p>
          <ol className="aux-recap" aria-label={t.quiz.recap}>{s.recap.map((r, k) => (
            <li key={k} className={r.ok ? "ok" : "ko"} title={r.title} style={{ ["--k" as string]: k }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.cover} alt="" /><span>{r.title}</span><i>{r.ok ? `${(r.ms / 1000).toFixed(1)} s` : "✕"}</i>
            </li>
          ))}</ol>
          <span className="aux-card-foot" aria-hidden="true">rela · AUX Battle</span>
        </div>
        <p className="muted small">{loggedIn ? (done.saved ? t.quiz.saved : t.quiz.error) : <><Link className="linkbtn" href={`/entrar?next=/quiz/${artist.id}`}>{t.nav.enter}</Link> · {t.quiz.notSaved}</>}</p>
        <div className="aux-actions">
          <button type="button" className="btn primary" disabled={pending} onClick={begin}>{t.quiz.again}</button>
          <button type="button" className="btn" onClick={share}>{copied ? t.quiz.copied : t.quiz.challenge}</button>
        </div>
      </div>
    );
  }

  if (!round) {
    const counting = count > 0;
    return (
      <div className={`aux aux-start ${counting || pending ? "is-count" : ""}`}>
        {live}
        <div className="aux-jack" aria-hidden="true"><i /><b>AUX</b></div>
        <p className="aux-kicker">{t.quiz.kicker}</p>
        <p className="muted">{t.quiz.sub}</p>
        <ul className="aux-rules">{t.quiz.rules.map((r) => <li key={r}>{r}</li>)}</ul>
        <button type="button" className="btn primary aux-go" disabled={pending || counting} onClick={begin}>{pending ? t.quiz.loading : counting ? t.quiz.ready : t.quiz.start}</button>
        <p className="aux-keys muted small" aria-hidden="true">{t.quiz.keys}</p>
        {!loggedIn && <p className="muted small"><Link className="linkbtn" href={`/entrar?next=/quiz/${artist.id}`}>{t.nav.enter}</Link> · {t.quiz.login}</p>}
        {(counting || pending) && (
          <div className="aux-count" role="status" aria-live="assertive">
            <span key={count} className="aux-count-n">{counting ? count : "♪"}</span>
            <small>{counting ? t.quiz.ready : t.quiz.loading}</small>
          </div>
        )}
      </div>
    );
  }

  const C = 2 * Math.PI * 46;
  const left = Math.max(0, Math.ceil(CLIP * (1 - prog) - 0.001));
  const ended = prog >= 1;
  return (
    <div ref={root} className={`aux aux-play ${reveal ? (reveal.ok ? "is-ok" : "is-ko") : ""} ${!reveal && left <= 2 && prog > 0 ? "is-late" : ""}`}>
      {live}
      <div className="aux-top">
        <span>{t.quiz.round(i + 1, total)}</span>
        {streak > 1 && <span key={streak} className={`aux-streak ${streak >= 3 ? "hot" : ""}`}>{t.quiz.streak(streak)}</span>}
        <b className="aux-score"><Ticker to={score} ms={600} /></b>
      </div>
      <div className="aux-dots" aria-hidden="true">{Array.from({ length: total }, (_, k) => <i key={k} className={k < results.length ? (results[k] ? "done ok" : "done ko") : k === i ? "on" : ""} />)}</div>

      <div className="aux-stage">
        <button type="button" className={`aux-disc ${reveal || ended ? "stop" : ""}`} onClick={() => !reveal && play(round)} aria-label={t.quiz.replay} disabled={!!reveal}>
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
          {!reveal && <span className="aux-left" aria-hidden="true"><b key={left}>{left}</b><small>s</small></span>}
          {reveal && <span className={`aux-pts ${reveal.ok ? "" : "zero"}`}>{reveal.ok ? t.quiz.pts(reveal.pts) : "0"}</span>}
          {reveal?.ok && <Burst />}
        </button>
      </div>
      <p className="aux-q">
        <span key={reveal ? (reveal.ok ? "ok" : "ko") : "q"} className="aux-q-txt">{reveal ? (reveal.ok ? t.quiz.ok : t.quiz.ko) : ended ? t.quiz.which2 : t.quiz.which}</span>
        {!reveal && <button type="button" className={`aux-replay ${ended ? "call" : ""}`} onClick={() => play(round)}>↻ {t.quiz.replay}</button>}
      </p>

      <div className="aux-opts" role="group" aria-label={t.quiz.which}>{round.options.map((o, k) => {
        const st = reveal ? (k === reveal.answer ? "right" : k === reveal.pick ? "wrong" : "dim") : "";
        return (
          <button key={`${i}-${k}`} type="button" className={st} disabled={pending || !!reveal} onClick={() => choose(k)} style={{ ["--k" as string]: k }}>
            <span className="aux-key" aria-hidden="true">{KEYS[k]}</span><span className="aux-opt">{o}</span>
            {st === "right" && <em aria-hidden="true">✓</em>}{st === "wrong" && <em aria-hidden="true">✕</em>}
          </button>
        );
      })}</div>
    </div>
  );
}
