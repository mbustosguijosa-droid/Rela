"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { cuerpoSuelto, sinPersonas, uuid7, type Espera } from "@/lib/analitica";

/**
 * Analítica con PostHog, solo si NEXT_PUBLIC_POSTHOG_KEY está configurada.
 * Sin cookies ni almacenamiento (persistencia en memoria) y sin grabar sesiones: no hace falta banner de cookies.
 */
const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY, HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://eu.i.posthog.com";
type PH = typeof import("posthog-js").default;
let ph: PH | null = null;
type Props = Record<string, string | number | boolean | null>;
/** PostHog pesa y no hace falta para ver la página: se pide con el primer toque o a los 5 s. Lo que pase antes
    espera aquí, con su hora y su página, y sale en cuanto carga (o al irse, si no dio tiempo). */
const cola: Espera[] = [];
let ids: { visita: string; sesion: string } | null = null;
const quien = () => (ids ??= { visita: uuid7(), sesion: uuid7() });

export function track(event: string, props?: Props) {
  if (ph) ph.capture(event, props);
  else if (KEY) cola.push({ event, props, t: new Date(), url: location.href });
}

/** PostHog apunta solo los toques en botones, enlaces y campos, pero únicamente desde que está listo. Los de antes se guardan
    igual que él, sin textos ni atributos: qué etiqueta es y en qué puesto está. */
const toques: Espera[] = [];
function apunta(e: Event) {
  const el = e.target;
  if (!(el instanceof Element) || !el.closest("a,button,input,select,textarea,label,form") || el.closest(".ph-no-capture,input[type=password]")) return;
  let cadena = "";
  for (let n: Element | null = el; n && n !== document.documentElement; n = n.parentElement) {
    const h = [...(n.parentElement?.children ?? [])], tag = n.localName;
    cadena += `${cadena && ";"}${tag}:nth-child="${h.indexOf(n) + 1}"nth-of-type="${h.filter((x) => x.localName === tag).indexOf(n) + 1}"`;
  }
  toques.push({ event: "$autocapture", props: { $event_type: e.type, $elements_chain: cadena }, t: new Date(), url: location.href });
}
const TIPOS = ["click", "change", "submit"];
const suelta = (p: PH, cola: Espera[]) => { for (const e of cola.splice(0)) p.capture(e.event, { ...e.props, $current_url: e.url, $pathname: new URL(e.url).pathname }, { timestamp: e.t }); };
/** Cuando PostHog ya escucha los toques, se le pasan los guardados y se deja de apuntar. Si en su panel están apagados, se tiran. */
function relevo(p: PH, vez = 0) {
  const listo = p.autocapture?.isEnabled;
  if (!listo && vez < 100) { setTimeout(relevo, 100, p, vez + 1); return; }
  TIPOS.forEach((x) => document.removeEventListener(x, apunta, true));
  if (listo) suelta(p, toques);
}

let cargando = false;
function carga() {
  if (!KEY || cargando) return;
  cargando = true;
  import("posthog-js").then(({ default: p }) => {
    p.init(KEY, {
      api_host: HOST,
      persistence: "memory", disable_session_recording: true, person_profiles: "identified_only",
      bootstrap: { distinctID: quien().visita, sessionID: quien().sesion },
      capture_pageview: false, capture_pageleave: true, autocapture: true,
      mask_all_text: true, mask_all_element_attributes: true,
      // PostHog añade solo la dirección y el título de la página, que llevan @usuarios (/u/…, /mensajes/…, ?de=…) y búsquedas:
      // la privacidad promete analítica anónima, así que se quitan de todos los eventos antes de salir
      before_send: (e) => {
        // Si PostHog ya ha apuntado este toque por su cuenta, el nuestro sobra
        if (e?.event === "$autocapture" && toques.length && toques.at(-1)!.props!.$elements_chain === e.properties.$elements_chain && toques.at(-1)!.props!.$event_type === e.properties.$event_type) toques.pop();
        if (e) for (const o of [e.properties, e.$set, e.$set_once]) sinPersonas(o);
        return e;
      },
    });
    ph = p;
    suelta(p, cola); relevo(p);
  }).catch(() => { cargando = false; }); // sin red: se vuelve a intentar con el siguiente toque
}

/** La visita se va (o esconde la pestaña) sin PostHog cargado: lo que esperaba sale por su cuenta. */
function sinEsperar() {
  if (!KEY || ph || !cola.length || navigator.webdriver || /bot|crawl|spider|headless/i.test(navigator.userAgent)) return;
  const de = document.referrer, listos = cola.splice(0);
  const comunes = { distinct_id: quien().visita, $device_id: quien().visita, $session_id: quien().sesion, $lib: "web", $raw_user_agent: navigator.userAgent,
    $browser_language: navigator.language, $screen_width: screen.width, $screen_height: screen.height, $viewport_width: innerWidth, $viewport_height: innerHeight,
    $referring_domain: de ? new URL(de).host : "$direct" };
  if (!navigator.sendBeacon(`${HOST}/e/?compression=base64`, new Blob([cuerpoSuelto(listos, KEY, comunes)], { type: "text/plain" }))) cola.unshift(...listos);
}

const sent = new Set<string>();
/** Como `track`, pero una sola vez por disco mientras la página siga abierta. */
export function trackOnce(event: "first_score" | "album_done", album: number) {
  const k = `${event}:${album}`; if (sent.has(k)) return;
  sent.add(k); track(event, { album });
}

export function Analytics() {
  const path = usePathname();
  useEffect(() => { track("$pageview"); }, [path]);
  useEffect(() => {
    if (!KEY || ph) return;
    const toque = () => { if ("requestIdleCallback" in window) requestIdleCallback(carga, { timeout: 1500 }); else setTimeout(carga, 200); };
    const plazo = setTimeout(carga, 5000);
    TIPOS.forEach((x) => document.addEventListener(x, apunta, true));
    const tapada = () => { if (document.visibilityState === "hidden") sinEsperar(); };
    const fuera = () => { if (!ph) { track("$pageleave"); sinEsperar(); } };
    addEventListener("pointerdown", toque, { passive: true }); addEventListener("keydown", toque);
    document.addEventListener("visibilitychange", tapada); addEventListener("pagehide", fuera);
    return () => { clearTimeout(plazo); removeEventListener("pointerdown", toque); removeEventListener("keydown", toque); document.removeEventListener("visibilitychange", tapada); removeEventListener("pagehide", fuera); TIPOS.forEach((x) => document.removeEventListener(x, apunta, true)); };
  }, []);
  return null;
}
