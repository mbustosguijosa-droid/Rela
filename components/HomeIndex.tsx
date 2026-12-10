"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type IndexItem = { href: string; title: string; line: string; doodle: keyof typeof DOODLES };

/** Garabatos hechos "a mano" (trazos algo irregulares a propósito). Se dibujan al pasar por encima. */
const DOODLES = {
  vinyl: "M50 14c20 0 36 16 36 36S70 86 50 86 14 70 14 50 30 14 50 14zm0 26c6 0 10 4 10 10s-4 10-10 10-10-4-10-10 4-10 10-10zM28 30c6-7 14-10 22-10",
  ear: "M36 70c-6-6-8-14-8-24 0-16 11-28 26-28s26 11 26 25c0 10-5 15-11 20-6 5-7 9-8 15-1 8-7 12-14 11M44 46c0-6 4-10 10-10s10 5 10 10c0 4-3 6-6 8",
  ticket: "M18 30h64v12c-5 0-8 4-8 8s3 8 8 8v12H18V58c5 0 8-4 8-8s-3-8-8-8zM40 32v36M52 44l4 4 8-8",
  question: "M36 36c0-11 8-18 16-18 9 0 16 6 16 15 0 12-14 13-14 26M54 74v4",
  bubbles: "M16 26h44v26H34l-10 10V52h-8zM66 40h18v24h-6v8l-9-8H46v-6",
  stamp: "M50 16c19 0 34 15 34 34S69 84 50 84 16 69 16 50 31 16 50 16zm0 10c13 0 24 11 24 24S63 74 50 74 26 63 26 50 37 26 50 26zM40 46l7 8 14-14",
  twins: "M36 30c9 0 15 7 15 16s-6 16-15 16-15-7-15-16 6-16 15-16zM64 30c9 0 15 7 15 16s-6 16-15 16-15-7-15-16 6-16 15-16zM26 76c4-8 10-12 20-12M74 76c-4-8-10-12-20-12",
  star: "M50 14l10 24 26 2-20 17 7 26-23-14-23 14 7-26-20-17 26-2z",
  compass: "M50 14c20 0 36 16 36 36S70 86 50 86 14 70 14 50 30 14 50 14zM60 40l-6 16-14 4 6-16zM50 20v6M50 74v6M20 50h6M74 50h6",
};

/** Índice animado: aparece por líneas al llegar a la pantalla y cada entrada lleva a una zona de Rela. */
export function HomeIndex({ items, kicker, title }: { items: IndexItem[]; kicker: string; title: string }) {
  const box = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el); return () => io.disconnect();
  }, []);
  return (
    <section ref={box} className={`idx ${shown ? "in" : ""}`} aria-label={title}>
      <div className="idx-head"><span className="idx-kicker">{kicker}</span><h2>{title}</h2></div>
      <ol className="idx-list">
        {items.map((it, i) => (
          <li key={it.href} style={{ ["--i" as string]: i }}>
            <Link href={it.href} className="idx-row">
              <span className="idx-n">{String(i + 1).padStart(2, "0")}</span>
              <svg className="idx-doodle" viewBox="0 0 100 100" aria-hidden="true"><path d={DOODLES[it.doodle]} /></svg>
              <span className="idx-txt"><b>{it.title}</b><small>{it.line}</small></span>
              <svg className="idx-arrow" viewBox="0 0 40 20" aria-hidden="true"><path d="M2 11c10-1 22-2 34-1M28 3c3 3 6 5 9 7-3 2-6 5-9 8" /></svg>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
