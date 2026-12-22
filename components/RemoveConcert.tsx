"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteConcert } from "@/app/actions";

export function RemoveConcert({ id, label }: { id: string; label: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  // El sello se pliega y los demás cierran el hueco, sin esperar al servidor. Si falla, vuelve a su sitio.
  const quita = (x: HTMLElement) => {
    const el = x.closest<HTMLElement>(".stamp-card"), zona = el?.parentElement;
    if (!el || !zona) return;
    const otros = [...zona.children].filter((n): n is HTMLElement => n !== el && n instanceof HTMLElement);
    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cierra = () => {
      const antes = otros.map((n) => ({ x: n.offsetLeft, y: n.offsetTop }));
      const foco = el.contains(document.activeElement);
      el.style.display = "none";
      if (foco) (otros[0]?.querySelector<HTMLElement>("a") ?? zona).focus({ preventScroll: true });
      if (!quieto) otros.forEach((n, i) => { const dx = antes[i].x - n.offsetLeft, dy = antes[i].y - n.offsetTop; if (dx || dy) n.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], { duration: 300, easing: "cubic-bezier(.23,1,.32,1)" }); });
    };
    if (quieto) cierra();
    else el.animate([{ transform: "none", opacity: 1 }, { transform: "scale(.8) rotate(-5deg)", opacity: 0 }], { duration: 160, easing: "ease-out" }).onfinish = cierra;
    start(async () => {
      const r = await deleteConcert(id).catch(() => null);
      if (r?.ok) router.refresh(); else el.style.display = "";
    });
  };
  return <button type="button" className="stamp-x" aria-label={label} title={label} disabled={pending} onClick={(e) => quita(e.currentTarget)}>×</button>;
}
