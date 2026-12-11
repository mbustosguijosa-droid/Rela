"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useT } from "./I18n";

/**
 * Fila horizontal de discos con flechas (solo con ratón) y un fundido en el borde que indica que hay más.
 * Con el dedo o el teclado se desplaza sola: al enfocar una portada, el navegador la trae a la vista.
 */
export function Row({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const { t } = useT();
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const measure = useCallback(() => {
    const n = ref.current; if (!n) return;
    const max = n.scrollWidth - n.clientWidth;
    setEdge({ start: n.scrollLeft <= 4, end: max <= 4 || n.scrollLeft >= max - 4 });
  }, []);
  useEffect(() => {
    measure();
    const n = ref.current; if (!n) return;
    const ro = new ResizeObserver(measure); ro.observe(n);
    return () => ro.disconnect();
  }, [measure]);
  const go = (dir: 1 | -1) => {
    const n = ref.current; if (!n) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    n.scrollBy({ left: dir * n.clientWidth * 0.8, behavior: smooth ? "smooth" : "auto" });
  };
  return (
    <div className="row-wrap" data-start={edge.start} data-end={edge.end}>
      <div ref={ref} className={`row ${className}`} onScroll={measure}>{children}</div>
      <button type="button" className="row-nav prev" tabIndex={-1} aria-hidden="true" onClick={() => go(-1)} title={t.common.rowPrev}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
      </button>
      <button type="button" className="row-nav next" tabIndex={-1} aria-hidden="true" onClick={() => go(1)} title={t.common.rowNext}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg>
      </button>
    </div>
  );
}
