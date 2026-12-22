"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

/* La portada que tocas es la misma que encabeza el disco: vuela de la tarjeta a su sitio
   en vez de desaparecer y salir otra. Mientras el disco carga ya está puesta. */

type Viaje = { ruta: string; src: string; de: DOMRect; t: number; ficha?: HTMLImageElement; vuelo?: Animation };
let viaje: Viaje | null = null;
const CURVA = "cubic-bezier(.3,.72,0,1)", DURA = 420;
const quieto = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const vigente = (ruta: string) => (viaje && viaje.ruta === ruta && performance.now() - viaje.t < 8000 ? viaje : null);

/** Escucha los toques en portadas que llevan a un disco. Va una vez, en la plantilla. */
export function OyePortadas() {
  useEffect(() => {
    const f = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || quieto()) return;
      const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="/album/"]');
      const img = a?.querySelector<HTMLImageElement>("img.cover");
      if (!a || !img || !img.complete || !img.naturalWidth || a.target) return;
      viaje = { ruta: a.pathname, src: img.currentSrc || img.src, de: img.getBoundingClientRect(), t: performance.now() };
    };
    document.addEventListener("click", f, true);
    return () => document.removeEventListener("click", f, true);
  }, []);
  return null;
}

/** Lleva la portada volando hasta `el`. Si ya iba de camino (de la carga a la página), sigue sin cortarse. */
function aterriza(el: HTMLElement, v: Viaje) {
  const r = el.getBoundingClientRect();
  const a = { x: r.left, y: r.top + scrollY, w: r.width }; // la página nueva empieza arriba del todo
  if (!a.w) return;
  let n = v.ficha;
  const pasos = [{ transform: `translate(${v.de.left - a.x}px, ${v.de.top - a.y}px) scale(${v.de.width / a.w})` }, { transform: "none" }];
  const sitio = `left:${a.x}px;top:${a.y}px;width:${a.w}px;height:${a.w}px;border-radius:${getComputedStyle(el).borderRadius}`;
  if (n) { n.style.cssText = sitio; (v.vuelo?.effect as KeyframeEffect | null)?.setKeyframes(pasos); }
  else {
    n = document.createElement("img");
    n.src = v.src; n.alt = ""; n.className = "portada-viajera"; n.setAttribute("aria-hidden", "true");
    document.body.appendChild(n);
    v.ficha = n;
    n.style.cssText = sitio;
    const an = v.vuelo = n.animate(pasos, { duration: DURA, easing: CURVA });
    const fin = () => { n!.remove(); if (viaje === v) viaje = null; document.querySelectorAll<HTMLElement>("[data-espera-portada]").forEach((x) => { x.removeAttribute("data-espera-portada"); }); };
    an.onfinish = fin; an.oncancel = fin;
  }
  el.setAttribute("data-espera-portada", "");
}

/** Portada del disco. */
export function PortadaDisco({ src, alt }: { src: string; alt: string }) {
  const ruta = usePathname(), el = useRef<HTMLImageElement>(null);
  useLayoutEffect(() => { const v = vigente(ruta); if (v && el.current) aterriza(el.current, v); }, [ruta]);
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={el} className="cover" src={src} alt={alt} />;
}

/** Hueco de la portada mientras el disco carga: si vienes de tocarla, ya se ve. */
export function PortadaCargando() {
  const ruta = usePathname(), el = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  useLayoutEffect(() => { const v = vigente(ruta); if (v && el.current) { setSrc(v.src); aterriza(el.current, v); } }, [ruta]);
  // eslint-disable-next-line @next/next/no-img-element
  return <div ref={el} className="sk sk-cover">{src && <img src={src} alt="" />}</div>;
}
