"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { findArtists } from "@/app/actions";
import { NoteMark } from "./Logo";
import { useT } from "./I18n";
import { intenta } from "./alMomento";

type Hit = { id: number; name: string; picture: string | null; fans: number };
export type SearchMode = "any" | "aux" | "bet";

const BET_MIN = 300, BET_MAX = 100_000;

/**
 * Buscador de artistas de los juegos: sugerencias mientras escribes, con teclado,
 * y atajos directos a su perfil, a la AUX Battle o a apostar por él.
 */
export function ArtistSearch({ mode = "any", autoFocus = false, big = false }: { mode?: SearchMode; autoFocus?: boolean; big?: boolean }) {
  const { t, locale } = useT();
  const router = useRouter();
  const id = useId();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [no, setNo] = useState(""); // por qué no se ha podido buscar
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(0);
  const [loading, setLoading] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const seq = useRef(0);

  useEffect(() => {
    const query = q.trim();
    if (query.length < 2) { setHits([]); setLoading(false); return; }
    setLoading(true);
    const n = ++seq.current;
    const tm = setTimeout(async () => {
      const r = await intenta(findArtists(query, 7), t.errors.offline);
      if (n === seq.current) { setHits("list" in r ? r.list : []); setNo(r.error ?? ""); setSel(0); setLoading(false); setOpen(true); }
    }, 180);
    return () => clearTimeout(tm);
  }, [q, t]);

  useEffect(() => {
    const off = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", off); return () => document.removeEventListener("pointerdown", off);
  }, []);

  const fans = (n: number) => new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(n);
  const canBet = (h: Hit) => h.fans >= BET_MIN && h.fans <= BET_MAX;
  const main = (h: Hit) => mode === "aux" ? `/quiz/${h.id}` : mode === "bet" && canBet(h) ? `/artista/${h.id}?apostar=1#apostar` : `/artista/${h.id}`;
  const go = (h: Hit) => { setOpen(false); router.push(main(h)); };

  const onKey = (e: React.KeyboardEvent) => {
    if (!hits.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setSel((s) => (s + 1) % hits.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => (s - 1 + hits.length) % hits.length); }
    else if (e.key === "Enter") { e.preventDefault(); go(hits[sel]); }
    else if (e.key === "Escape") setOpen(false);
  };

  const ph = mode === "aux" ? t.play.phAux : mode === "bet" ? t.play.phBet : t.play.ph;
  const show = open && q.trim().length >= 2;
  return (
    <div ref={box} className={`asearch ${big ? "big" : ""} ${show ? "open" : ""}`}>
      <label className="as-field" htmlFor={id}>
        <span className="as-logo"><NoteMark size={big ? 34 : 28} /></span>
        <input id={id} type="search" value={q} autoFocus={autoFocus} autoComplete="off" spellCheck={false} placeholder={ph}
          role="combobox" aria-expanded={show} aria-controls={`${id}-l`} aria-autocomplete="list"
          aria-activedescendant={show && hits[sel] ? `${id}-${hits[sel].id}` : undefined}
          onChange={(e) => setQ(e.target.value)} onFocus={() => setOpen(true)} onKeyDown={onKey} />
        {loading && <span className="as-spin" aria-hidden="true" />}
      </label>
      {show && (
        <ul id={`${id}-l`} role="listbox" className="as-list">
          {!loading && !hits.length && <li className="as-empty" role={no ? "alert" : undefined}>{no || t.play.none(q.trim())}</li>}
          {hits.map((h, k) => (
            <li key={h.id} id={`${id}-${h.id}`} role="option" aria-selected={k === sel} className={k === sel ? "on" : ""} onMouseEnter={() => setSel(k)}>
              <button type="button" className="as-main" onClick={() => go(h)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {h.picture ? <img src={h.picture} alt="" /> : <span className="as-ph" aria-hidden="true">{h.name[0]}</span>}
                <span className="as-txt"><b>{h.name}</b><small>{t.play.fans(fans(h.fans))}{canBet(h) && <em>{t.play.under}</em>}</small></span>
              </button>
              <span className="as-acts">
                <Link href={`/artista/${h.id}`} onClick={() => setOpen(false)}>{t.play.profile}</Link>
                <Link href={`/quiz/${h.id}`} onClick={() => setOpen(false)}>AUX</Link>
                {canBet(h) && <Link href={`/artista/${h.id}?apostar=1#apostar`} onClick={() => setOpen(false)}>{t.play.bet}</Link>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
