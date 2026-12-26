"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform, type MotionValue } from "motion/react";

/* Adaptado de la idea «3D CD Disc Carousel» de 21st.dev: portadas impresas
   en CDs que ruedan sobre una línea inclinada. Sin Tailwind: CSS propio en
   globals.css (.dcar*). Arrastra, usa las flechas o deja que pase solo. */

export type DiscItem = { key: string; href: string; cover: string | null; alt: string; title: string; artist?: string; meta?: string };
type Labels = { region: string; prev: string; next: string; hint: string; open: string };

const AUTO_MS = 3800;

/** Desplazamiento circular más corto de i respecto a p (en -n/2..n/2). */
function wrapOffset(i: number, p: number, n: number) {
  let o = (i - p) % n;
  if (o > n / 2) o -= n;
  if (o < -n / 2) o += n;
  return o;
}

function Disc({ item, i, n, pos, active, onPick, dragMoved }: { item: DiscItem; i: number; n: number; pos: MotionValue<number>; active: boolean; onPick: (i: number) => void; dragMoved: React.RefObject<boolean> }) {
  const off = useTransform(pos, (p) => wrapOffset(i, p, n));
  const x = useTransform(off, (o) => `${o * 50}%`);
  const y = useTransform(off, (o) => `${o * -15}%`);
  const scale = useTransform(off, (o) => 1 - Math.min(Math.abs(o), 3) * 0.2);
  const rotate = useTransform(off, (o) => o * 96);
  const opacity = useTransform(off, (o) => Math.max(0, 1 - Math.max(0, Math.abs(o) - 1.6) * 1.4));
  const zIndex = useTransform(off, (o) => 50 - Math.round(Math.abs(o) * 10));
  const near = Math.abs(wrapOffset(i, pos.get(), n)) < 2.5;

  return (
    <motion.div className={`dcar-slot${active ? " on" : ""}`} style={{ x, y, scale, opacity, zIndex }}>
      <Link
        href={item.href}
        className="dcar-disc"
        draggable={false}
        tabIndex={active ? 0 : -1}
        aria-hidden={active ? undefined : true}
        aria-label={[`#${i + 1}`, item.title, item.artist].filter(Boolean).join(" · ")}
        onClick={(e) => {
          if (dragMoved.current || !active) { e.preventDefault(); if (!dragMoved.current) onPick(i); }
        }}
      >
        <motion.span className="dcar-face" style={{ rotate }}>
          {item.cover && (near || active) ? <img src={item.cover} alt="" draggable={false} loading="lazy" /> : <span className="dcar-ph">♪</span>}
          <span className="dcar-hub" aria-hidden="true" />
        </motion.span>
        <span className="dcar-shine" aria-hidden="true" />
      </Link>
    </motion.div>
  );
}

export function DiscCarousel({ items, labels }: { items: DiscItem[]; labels: Labels }) {
  const n = items.length;
  const reduce = useReducedMotion();
  const pos = useMotionValue(0);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [tick, setTick] = useState(0);
  const target = useRef(0);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; p: number; t: number; v: number; id: number } | null>(null);
  const dragMoved = useRef(false);

  useMotionValueEvent(pos, "change", (p) => {
    const a = ((Math.round(p) % n) + n) % n;
    setActive((cur) => (cur === a ? cur : a));
  });

  function go(t: number) {
    target.current = t;
    setTick((k) => k + 1);
    animate(pos, t, reduce ? { duration: 0 } : { type: "spring", stiffness: 170, damping: 24, mass: 0.9 });
  }
  const step = (d: number) => go(Math.round(target.current) + d);
  function pick(i: number) {
    const o = wrapOffset(i, pos.get(), n);
    go(Math.round(pos.get() + o));
  }

  // Pasa solo cada AUTO_MS mientras nadie lo toque y la pestaña esté visible.
  useEffect(() => {
    if (reduce || paused || n < 2) return;
    const id = window.setTimeout(() => { if (document.visibilityState === "visible") step(1); else setTick((k) => k + 1); }, AUTO_MS);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, paused, reduce, n]);

  function onDown(e: React.PointerEvent) {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, p: pos.get(), t: performance.now(), v: 0, id: e.pointerId };
    dragMoved.current = false;
    pos.stop();
  }
  function onMove(e: React.PointerEvent) {
    const d = drag.current;
    if (!d || !stage.current) return;
    const dx = e.clientX - d.x;
    if (!dragMoved.current && Math.abs(dx) > 6) { dragMoved.current = true; stage.current.setPointerCapture(d.id); stage.current.dataset.lleva = ""; }
    if (!dragMoved.current) return;
    const w = stage.current.clientWidth * 0.32;
    const now = performance.now();
    const np = d.p - dx / w;
    d.v = (np - pos.get()) / Math.max(1, now - d.t);
    d.t = now;
    pos.set(np);
  }
  function onUp() {
    const d = drag.current;
    drag.current = null;
    if (stage.current) delete stage.current.dataset.lleva;
    if (!d || !dragMoved.current) return;
    go(Math.round(pos.get() + Math.max(-1, Math.min(1, d.v * 90))));
    window.setTimeout(() => { dragMoved.current = false; }, 0);
  }

  const it = items[active];
  return (
    <div
      className={`dcar${paused ? " paused" : ""}`}
      role="region"
      aria-roledescription="carrusel"
      aria-label={labels.region}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setPaused(false); }}
    >
      <div
        ref={stage}
        className="dcar-stage"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
          if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
        }}
      >
        <span className="dcar-big" aria-hidden="true">{String(active + 1).padStart(2, "0")}</span>
        <span className="dcar-rail" aria-hidden="true" />
        {items.map((d, i) => <Disc key={d.key} item={d} i={i} n={n} pos={pos} active={i === active} onPick={pick} dragMoved={dragMoved} />)}
      </div>

      <div className="dcar-info">
        <motion.div key={it.key} className="dcar-copy" initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}>
          <span className="dcar-rank">#{active + 1}</span>
          <h3><Link href={it.href}>{it.title}</Link></h3>
          {it.artist && <p className="dcar-artist">{it.artist}</p>}
          {it.meta && <p className="dcar-meta">{it.meta}</p>}
        </motion.div>
        <div className="dcar-ctl">
          <button type="button" className="dcar-btn" onClick={() => step(-1)} aria-label={labels.prev}>←</button>
          <span className="dcar-count" aria-live={paused ? "polite" : "off"} aria-atomic="true">
            <b>{String(active + 1).padStart(2, "0")}</b> / {String(n).padStart(2, "0")}
            <span className="sr-only"> · {it.title}{it.artist ? ` · ${it.artist}` : ""}</span>
          </span>
          <button type="button" className="dcar-btn" onClick={() => step(1)} aria-label={labels.next}>→</button>
          <Link href={it.href} className="btn primary sm dcar-open">{labels.open}</Link>
        </div>
        <div className="dcar-prog" aria-hidden="true"><i key={tick} style={{ animationDuration: `${AUTO_MS}ms` }} /></div>
        <p className="dcar-hint" aria-hidden="true">{labels.hint}</p>
      </div>
    </div>
  );
}
