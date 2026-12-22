"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addConcert } from "@/app/actions";
import { ArtistPicker, type PickedArtist } from "./ArtistPicker";
import { useT } from "./I18n";
import { intenta } from "./alMomento";

/** Sellar un concierto: artista, fecha, sala y ciudad. */
export function PassportForm() {
  const { t } = useT();
  const router = useRouter();
  const [artist, setArtist] = useState<PickedArtist | null>(null);
  const [date, setDate] = useState("");
  const [venue, setVenue] = useState(""); const [city, setCity] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const today = new Date().toISOString().slice(0, 10);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!artist) { setErr(t.passport.pick); return; }
    start(async () => {
      const r = await intenta(addConcert({ artistId: artist.id, seenOn: date, venue, city }), t.errors.offline);
      if (r.ok) { setArtist(null); setDate(""); setVenue(""); setErr(null); router.refresh(); } else setErr(r.error);
    });
  };
  return (
    <form className="passport-form" onSubmit={submit}>
      <label><span>{t.passport.artist}</span><ArtistPicker value={artist} onChange={setArtist} placeholder={t.passport.artistPh} /></label>
      <label><span>{t.passport.date}</span><input type="date" required max={today} value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <label><span>{t.passport.venue}</span><input value={venue} maxLength={80} onChange={(e) => setVenue(e.target.value)} placeholder={t.passport.venuePh} /></label>
      <label><span>{t.passport.city}</span><input value={city} maxLength={60} onChange={(e) => setCity(e.target.value)} /></label>
      <button className="btn primary" disabled={pending}>{pending ? t.passport.saving : t.passport.save}</button>
      {err && <p className="bet-err" role="alert">{err}</p>}
    </form>
  );
}
