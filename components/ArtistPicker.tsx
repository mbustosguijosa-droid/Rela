"use client";

import { useEffect, useState } from "react";
import { findArtists } from "@/app/actions";
import { useT } from "./I18n";
import { intenta } from "./alMomento";

export type PickedArtist = { id: number; name: string; picture: string | null; fans: number };

/** Buscador de artistas con resultados mientras escribes. */
export function ArtistPicker({ value, onChange, placeholder }: { value: PickedArtist | null; onChange: (a: PickedArtist | null) => void; placeholder: string }) {
  const [q, setQ] = useState("");
  const { t } = useT();
  const [list, setList] = useState<PickedArtist[]>([]);
  const [no, setNo] = useState(""); // por qué no se ha podido buscar
  useEffect(() => {
    if (value || q.trim().length < 2) { setList([]); setNo(""); return; }
    const id = setTimeout(async () => { const r = await intenta(findArtists(q), t.errors.offline); setList("list" in r ? r.list : []); setNo(r.error ?? ""); }, 250);
    return () => clearTimeout(id);
  }, [q, value, t]);
  if (value) return (
    <button type="button" className="picked" onClick={() => { onChange(null); setQ(""); }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {value.picture && <img src={value.picture} alt="" />}<b>{value.name}</b><span aria-hidden="true">×</span>
    </button>
  );
  return (
    <div className="picker">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label={placeholder} autoComplete="off" />
      {no && <p className="form-error" role="alert">{no}</p>}
      {list.length > 0 && (
        <ul role="listbox">{list.map((a) => (
          <li key={a.id}><button type="button" role="option" aria-selected={false} onClick={() => onChange(a)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {a.picture && <img src={a.picture} alt="" />}<b>{a.name}</b><small>{a.fans.toLocaleString()} fans</small>
          </button></li>
        ))}</ul>
      )}
    </div>
  );
}
