"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";

type Tab = { k: string; href: string; label: string };
const KEY = "rela:ears-tab";

/**
 * Pestañas con una píldora que se desliza hasta la activa (y sigue al cursor al pasar por encima).
 * Idea de «Animated Tabs» / «Sliding pill tabs» de 21st.dev, en CSS propio. Al cambiar de página la píldora
 * sale de la pestaña anterior (se recuerda en sessionStorage), así se ve el viaje entre juegos.
 * En el móvil la fila se desliza con imán y centra la pestaña activa.
 */
export function EarsTabs({ tabs, on, label }: { tabs: Tab[]; on: string; label: string }) {
  const nav = useRef<HTMLElement>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [pill, setPill] = useState<{ x: number; w: number; ready: boolean } | null>(null);

  const measure = (k: string) => {
    const el = nav.current?.querySelector<HTMLElement>(`[data-k="${k}"]`);
    return el ? { x: el.offsetLeft, w: el.offsetWidth } : null;
  };

  useLayoutEffect(() => {
    let prev: string | null = null;
    try { prev = sessionStorage.getItem(KEY); sessionStorage.setItem(KEY, on); } catch { /* sin almacenamiento */ }
    const from = prev && prev !== on ? measure(prev) : null;
    const to = measure(on);
    if (!to) return;
    const el = nav.current?.querySelector<HTMLElement>(`[data-k="${on}"]`);
    // Centra la activa en el móvil sin mover la página
    const n = nav.current;
    if (n && el && n.scrollWidth > n.clientWidth) n.scrollLeft = el.offsetLeft - (n.clientWidth - el.offsetWidth) / 2;
    if (from) {
      setPill({ ...from, ready: false });
      const id = requestAnimationFrame(() => requestAnimationFrame(() => setPill({ ...to, ready: true })));
      return () => cancelAnimationFrame(id);
    }
    setPill({ ...to, ready: true });
  }, [on]);

  useLayoutEffect(() => {
    const onResize = () => { const m = measure(hover ?? on); if (m) setPill({ ...m, ready: true }); };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [hover, on]);

  const target = hover ?? on;
  const show = (k: string | null) => { setHover(k); const m = measure(k ?? on); if (m) setPill({ ...m, ready: true }); };

  return (
    <nav ref={nav} className={`ears-nav tabs-pill ${pill ? "has-pill" : ""}`} aria-label={label} onPointerLeave={() => show(null)}>
      {pill && <span className={`ears-pill ${pill.ready ? "go" : ""} ${target !== on ? "peek" : ""}`} aria-hidden="true" style={{ translate: `${pill.x}px 0`, width: pill.w }} />}
      {tabs.map((tb) => (
        <Link key={tb.k} data-k={tb.k} href={tb.href} className={tb.k === on ? "on" : ""} aria-current={tb.k === on ? "page" : undefined}
          onPointerEnter={(e) => { if (e.pointerType === "mouse") show(tb.k); }} onFocus={() => show(tb.k)} onBlur={() => show(null)}>
          {tb.label}
        </Link>
      ))}
    </nav>
  );
}
