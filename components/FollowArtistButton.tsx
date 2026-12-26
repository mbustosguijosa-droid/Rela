"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toggleArtistFollow } from "@/app/actions";
import { useT } from "./I18n";
import { aviso } from "./Avisos";
import { useAlMomento } from "./alMomento";
import { Hecho } from "./Oficio";

type A = { id: number; name: string; picture: string | null; fans: number | null };

export function FollowArtistButton({ artist, initial, loggedIn, small = false }: { artist: A; initial: boolean; loggedIn: boolean; small?: boolean }) {
  const { t } = useT();
  const router = useRouter();
  const [recien, setRecien] = useState(false);
  const [on, setOn] = useAlMomento(initial, (v) => toggleArtistFollow(artist, v), (v) => { aviso(v ? t.artist.followed(artist.name) : t.artist.unfollowed(artist.name)); router.refresh(); });
  return (
    <button className={`btn ${small ? "sm" : ""} ${on ? "" : "primary"} ${on && recien ? "pulso" : ""}`} aria-pressed={on}
      onClick={() => { if (!loggedIn) { router.push(`/entrar?next=${encodeURIComponent(location.pathname)}`); return; } setRecien(!on); setOn(!on); }}>
      {on && recien && <Hecho />}{on ? t.artist.following : t.artist.follow}
    </button>
  );
}
