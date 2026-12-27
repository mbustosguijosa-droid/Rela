"use client";

import { useEffect } from "react";

/**
 * Las animaciones que no acaban (abanico, trama del pie, vinilos…) solo corren mientras se ven: fuera de la pantalla
 * se quedan en pausa donde estaban y siguen al volver. Las de entrada, que sí acaban, no se tocan.
 */
export function Quietas() {
  useEffect(() => {
    // Se vigila el recuadro que contiene lo animado, no lo animado: si se mueve o entra desde fuera, no se quedaría parado para siempre
    const cajas = new WeakMap<Element, { ve: boolean; dentro: Set<Element> }>();
    // Las suyas y las de sus ::before y ::after
    const suyas = (el: Element) => el.getAnimations({ subtree: true }).filter((a) => (a.effect as KeyframeEffect | null)?.target === el);
    const pon = (el: Element, c: { ve: boolean }) => {
      if (c.ve || !el.isConnected) el.removeAttribute("data-quieta");
      else if (suyas(el).some((a) => a.effect?.getComputedTiming().iterations !== Infinity && a.playState === "running")) setTimeout(pon, 1000, el, c); // aún está entrando
      else el.setAttribute("data-quieta", "");
    };
    const io = new IntersectionObserver((es) => {
      for (const e of es) {
        const c = cajas.get(e.target); if (!c) continue;
        if (!e.target.isConnected) { io.unobserve(e.target); cajas.delete(e.target); continue; }
        c.ve = e.isIntersecting; c.dentro.forEach((el) => (el.isConnected ? pon(el, c) : c.dentro.delete(el)));
      }
    }, { rootMargin: "300px" });
    const apunta = (a: Animation) => {
      const ef = a.effect;
      if (!(a instanceof CSSAnimation) || !(ef instanceof KeyframeEffect) || !ef.target || ef.getComputedTiming().iterations !== Infinity) return;
      const el = ef.target, caja = el.closest("svg")?.parentElement ?? el.parentElement; if (!caja) return;
      const c = cajas.get(caja);
      if (c) { if (!c.dentro.has(el)) { c.dentro.add(el); pon(el, c); } }
      else { cajas.set(caja, { ve: true, dentro: new Set([el]) }); io.observe(caja); }
    };
    const empieza = (e: AnimationEvent) => suyas(e.target as Element).forEach(apunta);
    document.getAnimations().forEach(apunta);
    document.addEventListener("animationstart", empieza);
    return () => { document.removeEventListener("animationstart", empieza); io.disconnect(); document.querySelectorAll("[data-quieta]").forEach((el) => el.removeAttribute("data-quieta")); };
  }, []);
  return null;
}
