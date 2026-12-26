"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { discCards } from "@/app/actions";
import { cls, f1 } from "@/lib/format";
import { useT } from "./I18n";
import { Row } from "./Row";
import type { SavedRating } from "./TrackRater";

export type MyDisc = { id: number; title: string; artist: string; cover: string; score: number; rated?: number; total?: number };
const MAX = 12;

/** Lo que hay guardado en el navegador, de lo más reciente a lo más antiguo. */
function fromBrowser() {
  const out: { id: number; at: number; score: number; rated: number; card: SavedRating["card"] }[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i), m = k?.match(/^rela:rating:(\d+)$/); if (!m) continue;
      try {
        const r = JSON.parse(localStorage.getItem(k!)!) as SavedRating, v = Object.values(r?.tracks ?? {});
        const score = r?.overall ?? (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);
        if (typeof score === "number") out.push({ id: +m[1], at: r.at ?? 0, score, rated: v.length, card: r.card });
      } catch {}
    }
  } catch {}
  return out.sort((a, b) => b.at - a.at).slice(0, MAX);
}

/** «Tus discos» en la portada. Con sesión llegan del servidor; sin cuenta, de las notas guardadas en este navegador. */
export function MyDiscs({ items, guest }: { items: MyDisc[]; guest: boolean }) {
  const { t, lang } = useT();
  const [local, setLocal] = useState<MyDisc[]>([]);
  useEffect(() => {
    if (!guest) return;
    const saved = fromBrowser(); if (!saved.length) return;
    let on = true;
    const show = (extra: Record<number, SavedRating["card"]>) => {
      if (on) setLocal(saved.flatMap(({ id, score, rated, card }) => { const c = card ?? extra[id]; return c ? [{ id, score, rated, ...c }] : []; }));
    };
    show({});
    // Las notas de antes de este bloque se guardaron sin título ni portada: se piden solo esas
    const bare = saved.filter((x) => !x.card).map((x) => x.id);
    if (bare.length) discCards(bare).then(show, () => {});
    return () => { on = false; };
  }, [guest]);

  const list = guest ? local : items;
  if (!list.length) return null;
  return (
    <section className="section">
      <div className="sec-head"><div><h2>{t.home.mine}</h2><span>{t.home.mineSub}</span></div></div>
      <Row>{list.map((d) => (
        <Link key={d.id} className="poster" href={`/album/${d.id}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <span className="pf"><img className="cover" src={d.cover} alt={t.common.coverOf(d.title)} loading="lazy" /></span>
          <div><div className="t">{d.title}</div><div className="a">{d.artist}</div></div>
          <div className="m" style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
            <span className={`score s-${cls(d.score)}`}>{f1(d.score, lang)}</span>
            {d.rated != null && d.total != null && d.rated > 0 && d.rated < d.total && <span><span aria-hidden="true">{d.rated}/{d.total}</span><span className="sr-only">{t.rater.progress(d.rated, d.total)}</span></span>}
          </div>
        </Link>
      ))}</Row>
    </section>
  );
}
