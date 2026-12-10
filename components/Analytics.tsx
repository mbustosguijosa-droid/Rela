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

export function track(event: string, props?: Record<string, string | number | boolean | null>) {
  ph?.capture(event, props);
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
      });
      ph = p;
      p.capture("$pageview");
    });
  }, []);
  useEffect(() => { ph?.capture("$pageview"); }, [path]);
  return null;
}
