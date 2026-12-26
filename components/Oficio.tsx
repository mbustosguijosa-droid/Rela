"use client";

import { useEffect, useRef, useState } from "react";

/* Piezas pequeñas de movimiento que se repiten por la web. CSS en styles/oficio.css.
   Criterio completo en .claude/skills/detalles-de-oficio/SKILL.md */

/** Cifras que ruedan hasta su sitio, nunca cambian de golpe. El valor real lo lee el lector de pantalla. (Idea de «Number Flow» de 21st.dev.) */
export function Rueda({ v }: { v: string }) {
  const c = [...v];
  if (!/\d/.test(v)) return <>{v}</>;
  return (
    <span className="rueda">
      <span className="sr-only">{v}</span>
      {c.map((x, i) => {
        const k = c.length - i; // la clave cuenta desde la derecha: las unidades siguen siendo las unidades
        return /\d/.test(x)
          ? <span key={k} className="rueda-d" aria-hidden="true"><span className="rueda-m">{x}</span><span className="rueda-t" style={{ transform: `translateY(${-Number(x) * 10}%)`, transitionDelay: `${(k - 1) * 35}ms` }}>{"0123456789".split("").map((n) => <span key={n}>{n}</span>)}</span></span>
          : <span key={`s${k}`} aria-hidden="true">{x}</span>;
      })}
    </span>
  );
}

/** El círculo se cierra y el visto se dibuja solo. */
export function Hecho() {
  return <svg className="hecho" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" pathLength="1" /><path d="m7.4 12.6 3.2 3.2 6-7" pathLength="1" /></svg>;
}

/** Dos símbolos en la misma casilla: uno se deshace en desenfoque mientras el otro se forma. */
export function Cambio({ on, si, no }: { on: boolean; si: React.ReactNode; no: React.ReactNode }) {
  return <span className="cambio" data-on={on} aria-hidden="true"><span>{no}</span><span>{si}</span></span>;
}

const quieto = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const SIGNOS = "♪♫♬♩#/*+<>=~";

/** El nombre se «sintoniza»: letras revueltas que se resuelven de izquierda a derecha. Una sola vez, menos de 700 ms. */
export function Sintoniza({ texto, on }: { texto: string; on: boolean }) {
  const [ruido, setRuido] = useState<string | null>(null);
  const hecho = useRef(false);
  useEffect(() => {
    if (!on || hecho.current) return;
    hecho.current = true;
    if (quieto()) return;
    const l = [...texto], t0 = performance.now(), dura = Math.min(660, 260 + l.length * 28);
    let raf = 0, antes = 0;
    const paso = (t: number) => {
      const k = (t - t0) / dura;
      if (k >= 1) { setRuido(null); return; }
      if (t - antes > 45) { antes = t; setRuido(l.map((x, i) => (x === " " || i / l.length < k * 1.15 - 0.15 ? x : SIGNOS[Math.floor(Math.random() * SIGNOS.length)])).join("")); }
      raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => { cancelAnimationFrame(raf); setRuido(null); };
  }, [on, texto]);
  return <span className="sintoniza" data-ruido={ruido != null || undefined}><span>{texto}</span>{ruido != null && <span aria-hidden="true">{ruido}</span>}</span>;
}
