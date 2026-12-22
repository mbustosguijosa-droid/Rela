"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toggleArtistFollow } from "@/app/actions";
import { useT } from "./I18n";
import { aviso } from "./Avisos";
import { Hecho } from "./Oficio";

type A = { id: number; name: string; picture: string | null; fans: number | null };

export function FollowArtistButton({ artist, initial, loggedIn, small = false }: { artist: A; initial: boolean; loggedIn: boolean; small?: boolean }) {
  const { t } = useT();
  const [on, setOn] = useState(initial);
  const [recien, setRecien] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <>
      <button className={`btn ${small ? "sm" : ""} ${on ? "" : "primary"} ${on && recien ? "pulso" : ""}`} aria-busy={pending} aria-pressed={on}
        onClick={() => {
          if (!loggedIn) { router.push(`/entrar?next=/artista/${artist.id}`); return; }
          if (pending) return;
          const next = !on; setOn(next); setRecien(next);
          start(async () => {
            const r = await toggleArtistFollow(artist, next);
            if (!r.ok) { setOn(!next); aviso(r.error); }
            else { aviso(next ? t.artist.followed(artist.name) : t.artist.unfollowed(artist.name)); router.refresh(); }
          });
        }}>
        {on && recien && <Hecho />}{on ? t.artist.following : t.artist.follow}
      </button>
    </>
  );
}
