"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toggleFollow } from "@/app/actions";
import { useT } from "./I18n";
import { useAlMomento } from "./alMomento";
import { Hecho } from "./Oficio";

export function FollowButton({ userId, initial, loggedIn, small = false }: { userId: string; initial: boolean; loggedIn: boolean; small?: boolean }) {
  const { t } = useT();
  const router = useRouter();
  const [recien, setRecien] = useState(false); // acabas de seguir: el visto se dibuja y el botón da un pulso
  const [on, setOn] = useAlMomento(initial, (v) => toggleFollow(userId, v), () => router.refresh());
  return (
    <button className={`btn ${small ? "sm" : ""} ${on ? "" : "primary"} ${on && recien ? "pulso" : ""}`} aria-pressed={on}
      onClick={() => { if (!loggedIn) { router.push(`/entrar?next=${encodeURIComponent(location.pathname)}`); return; } setRecien(!on); setOn(!on); }}>
      {on && recien && <Hecho />}{on ? t.follow.following : t.follow.follow}
    </button>
  );
}
