"use client";

import { useEffect, useState } from "react";
import { findArtists } from "@/app/actions";

export type PickedArtist = { id: number; name: string; picture: string | null; fans: number };

/** Buscador de artistas con resultados mientras escribes. */
export function ArtistPicker({ value, onChange, placeholder }: { value: PickedArtist | null; onChange: (a: PickedArtist | null) => void; placeholder: string }) {
  const [q, setQ] = useState("");
  const [list, setList] = useState<PickedArtist[]>([]);
  useEffect(() => {
    if (value || q.trim().length < 2) { setList([]); return; }
    const id = setTimeout(async () => setList(await findArtists(q).catch(() => [])), 250);
    return () => clearTimeout(id);
  }, [q, value]);
  if (value) return (
    <button type="button" className="picked" onClick={() => { onChange(null); setQ(""); }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {value.picture && <img src={value.picture} alt="" />}<b>{value.name}</b><span aria-hidden="true">×</span>
    </button>
  );
  return (
    <div className="picker">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label={placeholder} autoComplete="off" />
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
