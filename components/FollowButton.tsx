"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toggleFollow } from "@/app/actions";
import { useT } from "./I18n";
import { Hecho } from "./Oficio";

export function FollowButton({ userId, initial, loggedIn, small = false }: { userId: string; initial: boolean; loggedIn: boolean; small?: boolean }) {
  const { t } = useT();
  const [on, setOn] = useState(initial);
  const [recien, setRecien] = useState(false); // acabas de seguir: el visto se dibuja y el botón da un pulso
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button className={`btn ${small ? "sm" : ""} ${on ? "" : "primary"} ${on && recien ? "pulso" : ""}`} aria-busy={pending} aria-pressed={on}
      onClick={() => {
        if (!loggedIn) { router.push("/entrar?next=/amigos"); return; }
        if (pending) return;
        const next = !on; setOn(next); setRecien(next);
        start(async () => { const r = await toggleFollow(userId, next); if (!r.ok) setOn(!next); else router.refresh(); });
      }}>
      {on && recien && <Hecho />}{on ? t.follow.following : t.follow.follow}
    </button>
  );
}
