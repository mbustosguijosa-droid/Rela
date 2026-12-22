"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Analítica con PostHog, solo si NEXT_PUBLIC_POSTHOG_KEY está configurada.
 * Sin cookies ni almacenamiento (persistencia en memoria) y sin grabar sesiones: no hace falta banner de cookies.
 */
const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
type PH = typeof import("posthog-js").default;
let ph: PH | null = null;
type Props = Record<string, string | number | boolean | null>;
/** Lo que pasa antes de que PostHog termine de cargar espera aquí, en memoria. */
const waiting: [string, Props | undefined][] = [];

export function track(event: string, props?: Props) {
  if (ph) ph.capture(event, props);
  else if (KEY && waiting.length < 20) waiting.push([event, props]);
}

/** El recorrido básico: primera nota, disco completo, compartir y registro. */
const CORE = new Set(["first_score", "album_done", "share", "signup_done"]);
const sent = new Set<string>();
/** Como `track`, pero una sola vez por disco mientras la página siga abierta. */
export function trackOnce(event: "first_score" | "album_done", album: number) {
  const k = `${event}:${album}`; if (sent.has(k)) return;
  sent.add(k); track(event, { album });
}

export function Analytics() {
  const path = usePathname();
  useEffect(() => {
    if (!KEY || ph) return;
    import("posthog-js").then(({ default: p }) => {
      p.init(KEY, {
        api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://eu.i.posthog.com",
        persistence: "memory", disable_session_recording: true, person_profiles: "identified_only",
        capture_pageview: false, capture_pageleave: true, autocapture: true,
        // PostHog añade solo la dirección de la página, que puede llevar un @usuario (?de=…, /u/…): en estos eventos se quita
        before_send: (e) => {
          if (e && CORE.has(e.event)) for (const o of [e.properties, e.$set, e.$set_once]) for (const k of Object.keys(o ?? {})) if (/url|pathname|referr|title/i.test(k)) delete o![k];
          return e;
        },
      });
      ph = p;
      p.capture("$pageview");
      waiting.splice(0).forEach(([event, props]) => p.capture(event, props));
    });
  }, []);
  useEffect(() => { ph?.capture("$pageview"); }, [path]);
  return null;
}
