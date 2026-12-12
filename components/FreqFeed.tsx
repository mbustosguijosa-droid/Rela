"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useT } from "./I18n";
import { Avatar } from "./Avatar";
import { playPreview, stopPreview, usePlaying } from "./Preview";
import { waveAt } from "@/app/actions";
import { track } from "./Analytics";
import { DOODLES } from "@/lib/doodles";
import type { FreqCard, WaveKind } from "@/lib/frecuencias";

const WAVES: { k: WaveKind; d: keyof typeof DOODLES }[] = [{ k: "oido", d: "ear" }, { k: "fuego", d: "sparkle" }, { k: "choca", d: "twins" }];
const SOUND_KEY = "rela:freq-sound";
const reduce = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Número que sube hasta el valor cuando la página entra en pantalla. */
function CountUp({ to, on }: { to: number; on: boolean }) {
  const [v, setV] = useState(on ? to : 0);
  const done = useRef(false);
  useEffect(() => {
    if (!on || done.current) return;
    done.current = true;
    if (reduce()) { setV(to); return; }
    const t0 = performance.now(), dur = 900;
    let raf = 0;
    const step = (now: number) => { const k = Math.min(1, (now - t0) / dur); setV(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [on, to]);
  return <>{v}</>;
}

/** Vinilo con la portada de su canción en bucle: al tocarlo suena 30 s y gira. */
function Record({ c, onPlay }: { c: FreqCard; onPlay: () => void }) {
  const { t } = useT();
  const { on, progress } = usePlaying(c.song?.preview ?? "");
  return (
    <div className={`fq-record ${on ? "spin" : ""}`}>
      <button type="button" className="fq-disc" disabled={!c.song} onClick={onPlay} aria-pressed={on}
        aria-label={c.song ? `${on ? "Pausa" : t.rater.listen(c.song.title)}` : t.freq.noSong}>
        <span className="fq-grooves" aria-hidden="true" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {c.song?.cover ? <img className="fq-label" src={c.song.cover} alt="" /> : <span className="fq-label blank" />}
        <span className="fq-face"><Avatar p={c} size={78} /></span>
        <svg className="fq-ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" style={{ strokeDashoffset: 302 - 302 * progress }} /></svg>
        <span className="fq-play" aria-hidden="true">{on ? "❚❚" : "▶"}</span>
      </button>
      <p className="fq-song">
        <small>{t.freq.loop}</small>
        {c.song ? <Link href={`/album/${c.song.albumId}`}><b>{c.song.title}</b> · {c.song.artist}</Link> : <span className="muted">{t.freq.noSong}</span>}
      </p>
    </div>
  );
}

function Page({ c, i, n, active, sound, onSoundLearn, loggedIn, onNext }: {
  c: FreqCard; i: number; n: number; active: boolean; sound: boolean; onSoundLearn: () => void; loggedIn: boolean; onNext: () => void;
}) {
  const { t } = useT();
  const [wave, setWave] = useState<WaveKind | null>(c.waved);
  const [burst, setBurst] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Al llegar a la página con el sonido activado, suena su canción
  useEffect(() => {
    if (active && sound && c.song) playPreview(c.song.preview, 30);
  }, [active, sound, c.song]);

  const react = useCallback(async (k: WaveKind) => {
    if (!loggedIn) { window.location.href = "/entrar?next=/frecuencias"; return; }
    const next = wave === k ? null : k;
    const prev = wave;
    setWave(next); setErr(null);
    if (next) { setBurst((b) => b + 1); try { navigator.vibrate?.(12); } catch {} }
    const r = await waveAt(c.id, next);
    if (!r.ok) { setWave(prev); setErr(r.error); return; }
    if (next) track("wave", { kind: next, mutual: r.mutual });
    if (r.mutual && next) { setToast(t.freq.mutual); setTimeout(() => setToast(null), 3200); }
  }, [wave, loggedIn, c.id, t]);

  const label = c.kind === "opposite" ? t.freq.opposite : t.freq.fresh;
  return (
    <section className={`fq-page k-${c.kind} ${active ? "on" : ""}`} style={{ ["--pa" as string]: c.accent }} aria-roledescription="página" aria-label={`${c.name}, ${t.freq.of(i + 1, n)}`}>
      <svg className="fq-blob" viewBox="0 0 200 200" aria-hidden="true">
        <path d="M43,-58C56,-47,66,-33,70,-17C74,-1,72,17,63,31C54,45,38,55,21,61C4,67,-15,69,-31,62C-47,55,-60,39,-66,21C-72,3,-71,-17,-62,-33C-53,-49,-36,-61,-19,-66C-2,-71,15,-69,29,-64Z" transform="translate(100 100)">
          <animate attributeName="d" dur="14s" repeatCount="indefinite" values="M43,-58C56,-47,66,-33,70,-17C74,-1,72,17,63,31C54,45,38,55,21,61C4,67,-15,69,-31,62C-47,55,-60,39,-66,21C-72,3,-71,-17,-62,-33C-53,-49,-36,-61,-19,-66C-2,-71,15,-69,29,-64Z;M38,-52C51,-44,64,-35,70,-21C76,-7,75,11,67,26C59,41,44,53,27,61C10,69,-9,73,-26,67C-43,61,-58,45,-65,27C-72,9,-71,-11,-62,-27C-53,-43,-36,-55,-19,-61C-2,-67,25,-60,38,-52Z;M43,-58C56,-47,66,-33,70,-17C74,-1,72,17,63,31C54,45,38,55,21,61C4,67,-15,69,-31,62C-47,55,-60,39,-66,21C-72,3,-71,-17,-62,-33C-53,-49,-36,-61,-19,-66C-2,-71,15,-69,29,-64Z" />
        </path>
      </svg>

      <div className="fq-inner">
        <header className="fq-head">
          {c.kind !== "twin" ? <span className="kicker">{label}</span> : <span />}
          <span className="fq-count">{t.freq.of(i + 1, n)}</span>
        </header>

        <div className="fq-main">
          <Record c={c} onPlay={() => { if (c.song) { playPreview(c.song.preview, 30); onSoundLearn(); } }} />

          <div className="fq-who">
            {c.match != null ? (
              <p className="fq-match"><b><CountUp to={c.match} on={active} />%</b><span>{t.freq.match}</span></p>
            ) : <p className="fq-match q"><b>?%</b><span>{t.freq.freshSub}</span></p>}
            <h2 className="fq-name"><Link href={`/u/${c.handle}`}>{c.name}</Link></h2>
            <p className="fq-handle">@{c.handle}{c.city ? ` · ${c.city}` : ""}{c.common ? ` · ${t.freq.common(c.common)}` : ""}</p>
            {c.kind === "opposite" && <p className="fq-note">{t.freq.oppositeSub}</p>}
            {c.bio && <p className="fq-bio">“{c.bio}”</p>}
            {c.wavedBack && <p className="fq-back">✦ {t.freq.waveBack}</p>}
          </div>
        </div>

        {(c.agree.length > 0 || c.clash) && (
          <div className="fq-albums">
            {c.agree.length > 0 && (
              <div className="fq-agree">
                <small>{t.freq.agree}</small>
                <div className="fq-stickers">{c.agree.map((a, j) => (
                  <Link key={a.id} href={`/album/${a.id}`} style={{ ["--r" as string]: `${(j - 1) * 6}deg` }} title={a.title}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={a.cover ?? ""} alt={a.title} loading="lazy" />
                  </Link>
                ))}</div>
              </div>
            )}
            {c.clash && (
              <Link className="fq-clash" href={`/album/${c.clash.id}`}>
                <small>{t.freq.clash}</small>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.clash.cover ?? ""} alt="" loading="lazy" />
                <span><b>{c.clash.title}</b><span className="fq-vs"><em>{t.freq.you} {c.clash.mine.toFixed(1).replace(".", t.dec)}</em><i>vs</i><em>{c.clash.theirs.toFixed(1).replace(".", t.dec)}</em></span></span>
              </Link>
            )}
          </div>
        )}

        {c.top.length > 0 && c.agree.length === 0 && (
          <div className="fq-agree"><small>{t.freq.top}</small><div className="fq-stickers">{c.top.map((a, j) => (
            // eslint-disable-next-line @next/next/no-img-element
            <Link key={a.id} href={`/album/${a.id}`} style={{ ["--r" as string]: `${(j - 1.5) * 5}deg` }}><img src={a.cover ?? ""} alt={a.title} loading="lazy" /></Link>
          ))}</div></div>
        )}

        <div className="fq-actions">
          <div className="fq-waves" role="group" aria-label={t.freq.waveHint}>
            {WAVES.map(({ k, d }) => (
              <button key={k} type="button" className={`fq-wave ${wave === k ? "on" : ""}`} aria-pressed={wave === k} onClick={() => react(k)}>
                <svg viewBox="0 0 100 100" aria-hidden="true"><path d={DOODLES[d]} /></svg>
                <span>{t.freq.waves[k]}</span>
                {wave === k && burst > 0 && <span key={burst} className="fq-burst" aria-hidden="true">{"♪♫♪♬♩".split("").map((n2, z) => <i key={z} style={{ ["--z" as string]: z }}>{n2}</i>)}</span>}
              </button>
            ))}
          </div>
          <Link className="btn fq-profile" href={`/u/${c.handle}`}>{t.freq.profile}</Link>
        </div>
        {err && <p className="form-error" role="alert">{err}</p>}
        {toast && <p className="fq-toast" role="status">{toast}</p>}
        <button type="button" className="fq-next" onClick={onNext} aria-label={t.freq.next}><span aria-hidden="true">↓</span></button>
      </div>
    </section>
  );
}

export function FreqFeed({ cards, loggedIn, mine }: { cards: FreqCard[]; loggedIn: boolean; mine: number }) {
  const { t } = useT();
  const box = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [sound, setSound] = useState(false);
  const [sent, setSent] = useState(cards.filter((c) => c.waved).length);

  useEffect(() => { try { setSound(localStorage.getItem(SOUND_KEY) === "1"); } catch {} }, []);
  useEffect(() => () => stopPreview(), []);
  const setSoundOn = (v: boolean) => { setSound(v); try { localStorage.setItem(SOUND_KEY, v ? "1" : "0"); } catch {} if (!v) stopPreview(); };

  // Qué página está en pantalla
  useEffect(() => {
    const el = box.current; if (!el) return;
    const io = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
    }, { root: el, threshold: 0.6 });
    el.querySelectorAll<HTMLElement>("[data-i]").forEach((p) => io.observe(p));
    return () => io.disconnect();
  }, [cards.length]);

  // Contar reacciones para el resumen final
  useEffect(() => {
    const el = box.current; if (!el) return;
    const f = () => setSent(el.querySelectorAll(".fq-wave.on").length);
    const mo = new MutationObserver(f); mo.observe(el, { subtree: true, attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  // Al llegar al final, que pare la música
  useEffect(() => { if (active === cards.length) stopPreview(); }, [active, cards.length]);

  const go = (i: number) => box.current?.querySelector<HTMLElement>(`[data-i="${i}"]`)?.scrollIntoView({ behavior: reduce() ? "auto" : "smooth" });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input, textarea")) return;
      if (e.key === "j") { e.preventDefault(); go(Math.min(cards.length, active + 1)); }
      if (e.key === "k") { e.preventDefault(); go(Math.max(0, active - 1)); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!cards.length) return null;
  const n = cards.length;
  return (
    <div className="freq">
      <div className="fq-bar">
        <span className="fq-title"><b>{t.freq.title}</b><small>{t.freq.kicker}</small></span>
        <button type="button" className={`fq-sound ${sound ? "on" : ""}`} aria-pressed={sound} onClick={() => setSoundOn(!sound)} title={sound ? t.freq.soundOn : t.freq.soundOff}>
          <span className="eq" aria-hidden="true"><i /><i /><i /></span>{t.freq.sound}
        </button>
      </div>
      <ol className="fq-rail" aria-hidden="true">
        {cards.map((c, i) => <li key={c.id} className={i === active ? "on" : i < active ? "seen" : ""} style={{ ["--pa" as string]: c.accent }} />)}
        <li className={active === n ? "on" : ""} />
      </ol>
      <div className="fq-scroll" ref={box} tabIndex={0} aria-label={t.freq.title}>
        {cards.map((c, i) => (
          <div key={c.id} data-i={i} className="fq-snap">
            <Page c={c} i={i} n={n} active={i === active} sound={sound} loggedIn={loggedIn}
              onSoundLearn={() => { if (!sound) setSoundOn(true); }} onNext={() => go(i + 1)} />
          </div>
        ))}
        <div data-i={n} className="fq-snap">
          <section className={`fq-page fq-end ${active === n ? "on" : ""}`}>
            <div className="fq-inner">
              <svg className="fq-end-mark" viewBox="0 0 100 100" aria-hidden="true"><path d={DOODLES.stamp} /></svg>
              <h2>{t.freq.endTitle}</h2>
              <p>{t.freq.endSub(sent)}</p>
              <div className="fq-end-links">
                <Link className="btn primary" href={mine < 10 ? "/buscar" : "/gemelos"}>{mine < 10 ? t.freq.endRate : t.freq.endTwins}</Link>
                <button type="button" className="btn" onClick={() => go(0)}>↑ {t.freq.again}</button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
