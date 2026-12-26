"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

/* La portada que tocas es la misma que encabeza el disco: vuela de la tarjeta a su sitio
   en vez de desaparecer y salir otra. Mientras el disco carga ya está puesta. Al ir atrás,
   vuelve a la tarjeta de la que salió. */

type Viaje = { ruta: string; src: string; img: HTMLImageElement; de: DOMRect; t: number; ficha?: HTMLImageElement; vuelo?: Animation; en?: HTMLElement };
let viaje: Viaje | null = null;
let ultima: { ruta: string; src: string; de: DOMRect } | null = null; // la última tocada, para tapar el hueco mientras baja la grande y para saber a qué tarjeta volver
let vuelta: { ruta: string; src: string; de: DOMRect; t: number } | null = null;
const CURVA = "cubic-bezier(.3,.72,0,1)", DURA = 420, DURA_VUELTA = 300;
const quieto = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const vigente = (ruta: string) => (viaje && viaje.ruta === ruta && performance.now() - viaje.t < 8000 ? viaje : null);
const seVe = (r: DOMRect) => r.width > 0 && r.bottom > 60 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
/** Sitio de una portada sin contar el giro que coge al pasar el ratón: el centro no cambia, el ancho es el suyo. */
const derecho = (n: HTMLElement) => { const r = n.getBoundingClientRect(), l = n.offsetWidth; return new DOMRect(r.left + (r.width - l) / 2, r.top + (r.height - l) / 2, l, l); };

function ficha(src: string, estilo: string) {
  const n = document.createElement("img");
  n.src = src; n.alt = ""; n.className = "portada-viajera"; n.setAttribute("aria-hidden", "true");
  n.style.cssText = estilo;
  document.body.appendChild(n);
  return n;
}

/** Escucha los toques en portadas que llevan a un disco, y la vuelta atrás. Va una vez, en la plantilla. */
export function OyePortadas() {
  const ruta = usePathname(), actual = useRef(ruta);
  useEffect(() => {
    const toca = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || quieto()) return;
      const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="/album/"]');
      const img = a?.querySelector<HTMLImageElement>("img.cover");
      if (!a || !img || !img.complete || !img.naturalWidth || a.target) return;
      const src = img.currentSrc || img.src, de = derecho(img);
      viaje = { ruta: a.pathname, src, img, de, t: performance.now() };
      ultima = { ruta: a.pathname, src, de };
    };
    // Con la red lenta da tiempo a mover la página: el vuelo sale de donde está la tarjeta, no de donde estaba
    const mueve = () => { if (viaje && !viaje.ficha && viaje.img.isConnected) viaje.de = derecho(viaje.img); };
    const atras = (e: PopStateEvent) => {
      // Si aún iba de camino, la vuelta sale de donde está en ese momento
      const img = viaje?.ficha ?? document.querySelector<HTMLImageElement>(".disc-head img.cover"), r = img?.getBoundingClientRect();
      viaje?.vuelo?.cancel(); viaje = null; vuelta = null;
      // Si el navegador ya anima el gesto de volver (iPhone), no se anima dos veces
      if (quieto() || (e as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition || !actual.current.startsWith("/album/")) return;
      if (img?.complete && r && seVe(r)) vuelta = { ruta: actual.current, src: img.currentSrc || img.src, de: r, t: performance.now() };
    };
    document.addEventListener("click", toca, true);
    addEventListener("scroll", mueve, { passive: true });
    addEventListener("popstate", atras);
    return () => { document.removeEventListener("click", toca, true); removeEventListener("scroll", mueve); removeEventListener("popstate", atras); };
  }, []);
  useLayoutEffect(() => {
    actual.current = ruta;
    const v = vuelta; vuelta = null;
    if (!v || v.ruta === ruta || performance.now() - v.t > 700) return;
    const n = ficha(v.src, `position:fixed;left:${v.de.left}px;top:${v.de.top}px;width:${v.de.width}px;height:${v.de.width}px`);
    let raf = 0, k = 0, tarjeta: HTMLImageElement | null = null;
    const fin = () => { cancelAnimationFrame(raf); n.remove(); tarjeta?.removeAttribute("data-espera-portada"); };
    // Unos fotogramas para que la página recupere su altura; si la tarjeta no está a la vista, la portada se quita sin más
    const busca = () => {
      const cerca = (r: DOMRect) => (ultima?.ruta === v.ruta ? Math.hypot(r.left - ultima.de.left, r.top - ultima.de.top) : 0);
      const c = [...document.querySelectorAll<HTMLImageElement>(`a[href="${v.ruta}"] img.cover`)].map((img) => ({ img, r: derecho(img) })).filter((x) => seVe(x.r)).sort((x, y) => cerca(x.r) - cerca(y.r))[0];
      if (!c || k < 1) { if (++k > 6) fin(); else raf = requestAnimationFrame(busca); return; }
      tarjeta = c.img; tarjeta.setAttribute("data-espera-portada", "");
      const an = n.animate([{ transform: "none" }, { transform: `translate(${c.r.left - v.de.left}px, ${c.r.top - v.de.top}px) scale(${c.r.width / v.de.width})` }], { duration: DURA_VUELTA, easing: CURVA, fill: "forwards" });
      an.onfinish = fin;
    };
    raf = requestAnimationFrame(busca);
    return fin;
  }, [ruta]);
  return null;
}

/** Lleva la portada volando hasta `el`. Si ya iba de camino (de la carga a la página), sigue sin cortarse. */
function aterriza(el: HTMLElement, v: Viaje) {
  const r = el.getBoundingClientRect();
  const a = { x: r.left, y: r.top + scrollY, w: r.width }; // la página nueva empieza arriba del todo
  if (!a.w) return;
  const pasos = [{ transform: `translate(${v.de.left - a.x}px, ${v.de.top - a.y}px) scale(${v.de.width / a.w})` }, { transform: "none" }];
  const sitio = `left:${a.x}px;top:${a.y}px;width:${a.w}px;height:${a.w}px;border-radius:${getComputedStyle(el).borderRadius}`;
  v.en = el;
  el.setAttribute("data-espera-portada", "");
  if (v.ficha) { v.ficha.style.cssText = sitio; (v.vuelo?.effect as KeyframeEffect | null)?.setKeyframes(pasos); return; }
  const n = v.ficha = ficha(v.src, sitio);
  const an = v.vuelo = n.animate(pasos, { duration: DURA, easing: CURVA });
  an.onfinish = an.oncancel = () => { n.remove(); v.en?.removeAttribute("data-espera-portada"); if (viaje === v) viaje = null; };
}
/** Si te vas a mitad del vuelo, la portada no se queda cruzando otra página. (De la carga a la ficha sí sigue: `en` ya es la nueva.) */
const suelta = () => { const v = viaje; if (v) requestAnimationFrame(() => { if (v.en && !v.en.isConnected) v.vuelo?.cancel(); }); };

/** Portada del disco. */
export function PortadaDisco({ src, alt }: { src: string; alt: string }) {
  const ruta = usePathname(), el = useRef<HTMLImageElement>(null);
  useLayoutEffect(() => {
    const n = el.current; if (!n) return;
    // Mientras baja la portada grande se ve la pequeña, que ya la tienes: sin hueco en blanco
    if (!n.complete && ultima?.ruta === ruta) n.style.background = `center / cover url("${ultima.src}")`;
    const v = vigente(ruta); if (v) aterriza(n, v);
    return suelta;
  }, [ruta]);
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={el} className="cover" src={src} alt={alt} />;
}

/** Hueco de la portada mientras el disco carga: si vienes de tocarla, ya se ve. */
export function PortadaCargando() {
  const ruta = usePathname(), el = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  useLayoutEffect(() => { const v = vigente(ruta); if (v && el.current) { setSrc(v.src); aterriza(el.current, v); } return suelta; }, [ruta]);
  // eslint-disable-next-line @next/next/no-img-element
  return <div ref={el} className="sk sk-cover">{src && <img src={src} alt="" />}</div>;
}
