"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { misLomos } from "@/app/actions";
import { f1 } from "@/lib/format";
import { useT } from "./I18n";
import { Lomo, type DiscoCerrado } from "./Funda";
import type { SavedRating } from "./TrackRater";

type Crudo = Omit<DiscoCerrado, "nota"> & { media: number };

/** Discos enteros guardados en este navegador, del más antiguo al más nuevo. */
function delNavegador(menos: number): Crudo[] {
  const out: (Crudo & { at: number })[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i), m = k?.match(/^rela:rating:(\d+)$/); if (!m || +m[1] === menos) continue;
      try {
        const r = JSON.parse(localStorage.getItem(k!)!) as SavedRating, n = r.card?.total ?? 0, v = Object.values(r.tracks ?? {});
        if (!r.card || !n || v.length < n) continue;
        out.push({ id: +m[1], title: r.card.title, artist: r.card.artist, notas: Array.from({ length: n }, (_, j) => r.tracks[j] ?? null), media: r.overall ?? v.reduce((a, b) => a + b, 0) / v.length, at: r.at ?? 0 });
      } catch {}
    }
  } catch {}
  return out.sort((a, b) => a.at - b.at).slice(-14);
}

/** Los demás discos cerrados de esta persona: de su cuenta o, sin ella, de su navegador. */
export function useLomos(loggedIn: boolean, menos: number) {
  const { lang } = useT();
  const [l, setL] = useState<DiscoCerrado[] | null>(null);
  useEffect(() => {
    let on = true;
    const pon = (x: Crudo[]) => { if (on) setL(x.map(({ media, ...d }) => ({ ...d, nota: f1(media, lang) }))); };
    if (loggedIn) misLomos(menos).then(pon, () => pon([])); else pon(delNavegador(menos));
    return () => { on = false; };
  }, [loggedIn, menos, lang]);
  return l;
}

/** La balda: lomos de pie, el último algo ladeado. `hueco` deja sitio al que está a punto de llegar. */
export function Balda({ lomos, nuevo, hueco, sitio }: { lomos: DiscoCerrado[]; nuevo: DiscoCerrado; hueco: boolean; sitio: React.RefObject<HTMLSpanElement | null> }) {
  const { t } = useT();
  const fila = useRef<HTMLUListElement>(null);
  useEffect(() => { const el = fila.current; if (el) el.scrollLeft = el.scrollWidth; }, [lomos.length]);
  return (
    <ul className={`balda ${hueco ? "hueco" : ""}`} ref={fila} aria-label={t.destape.shelf} tabIndex={0}>
      {lomos.map((d) => <li key={d.id}><Link href={`/album/${d.id}`} aria-label={t.destape.spine(d.title, d.artist, d.nota)}><Lomo d={d} /></Link></li>)}
      <li className="balda-nuevo"><span ref={sitio} role="img" aria-label={t.destape.spine(nuevo.title, nuevo.artist, nuevo.nota)}><Lomo d={nuevo} /></span></li>
      {Array.from({ length: Math.max(0, 3 - lomos.length) }, (_, i) => <li key={i} className="balda-falta" aria-hidden="true" />)}
    </ul>
  );
}
