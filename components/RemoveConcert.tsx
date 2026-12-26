"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { deleteConcert } from "@/app/actions";
import { aviso, quitaAviso } from "./Avisos";
import { useT } from "./I18n";
import { intenta } from "./alMomento";

export function RemoveConcert({ id, label }: { id: string; label: string }) {
  const { t } = useT();
  const router = useRouter();
  const x = useRef<HTMLButtonElement>(null);
  const espera = useRef<(() => void) | null>(null); // borrado que aún se puede deshacer
  // Si te vas de la página con el «Deshacer» a la vista, el sello se borra ya
  useEffect(() => () => espera.current?.(), []);

  const quita = (teclado: boolean) => {
    const el = x.current?.closest<HTMLElement>(".stamp-card"), zona = el?.parentElement;
    if (!el || !zona || espera.current) return;
    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Los demás sellos van de donde estaban a su sitio nuevo
    const recoloca = (cambia: () => void) => {
      const otros = [...zona.children].filter((n): n is HTMLElement => n !== el && n instanceof HTMLElement);
      const antes = otros.map((n) => ({ x: n.offsetLeft, y: n.offsetTop }));
      cambia();
      if (!quieto) otros.forEach((n, i) => { const dx = antes[i].x - n.offsetLeft, dy = antes[i].y - n.offsetTop; if (dx || dy) n.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], { duration: 300, easing: "cubic-bezier(.23,1,.32,1)" }); });
    };
    // El foco no se pierde: pasa a otro sello o, si era el último, a la zona donde estaban
    const vecino = () => {
      const otro = [...zona.querySelectorAll<HTMLElement>(".stamp-card")].find((n) => n !== el && n.style.display !== "none")?.querySelector<HTMLElement>("a");
      if (!otro) zona.tabIndex = -1;
      (otro ?? zona).focus({ preventScroll: true });
    };
    // El sello se pliega y los demás cierran el hueco
    const pliega = quieto ? null : el.animate([{ transform: "none", opacity: 1 }, { transform: "scale(.8) rotate(-5deg)", opacity: 0 }], { duration: 160, easing: "ease-out" });
    const fuera = () => {
      const foco = el.contains(document.activeElement);
      recoloca(() => { el.style.display = "none"; });
      if (foco) vecino();
    };
    if (pliega) pliega.onfinish = fuera; else fuera();
    const vuelve = () => {
      if (pliega) { pliega.onfinish = null; pliega.cancel(); }
      if (el.style.display === "none") { recoloca(() => { el.style.display = ""; }); if (!quieto) el.animate([{ transform: "scale(.8) rotate(-5deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 220, easing: "cubic-bezier(.23,1,.32,1)" }); }
    };
    // No se borra de verdad hasta que se va el aviso: mientras, se puede deshacer
    const borra = async () => {
      if (!espera.current) return;
      espera.current = null;
      if (document.activeElement?.closest(".avisos")) vecino();
      quitaAviso(n, true);
      const r = await intenta(deleteConcert(id), t.errors.offline);
      if (r.ok) router.refresh(); else { vuelve(); aviso(r.error, { fallo: true }); }
    };
    espera.current = borra;
    const n = aviso(t.passport.removed, { alIrse: borra, accion: { texto: t.passport.undo, foco: teclado, hacer: () => { espera.current = null; vuelve(); if (teclado) x.current?.focus(); } } });
  };
  return <button ref={x} type="button" className="stamp-x" aria-label={label} title={label} onClick={(e) => quita(e.detail === 0)}>×</button>;
}
