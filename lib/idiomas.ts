// Lo que la web necesita de los idiomas sin cargar ningún diccionario: así el navegador no baja los seis.
import type { DeepPartial, Dict } from "./i18n";

export type Lang = "es" | "en" | "fr" | "pt" | "it" | "de";
export const LANGS: Lang[] = ["es", "en", "fr", "pt", "it", "de"];
export const LANG_NAMES: Record<Lang, string> = { es: "Español", en: "English", fr: "Français", pt: "Português", it: "Italiano", de: "Deutsch" };
export const LOCALE: Record<Lang, string> = { es: "es-ES", en: "en-GB", fr: "fr-FR", pt: "pt-BR", it: "it-IT", de: "de-DE" };
export const isLang = (v: unknown): v is Lang => typeof v === "string" && (LANGS as string[]).includes(v);

/** Una traducción parcial encima de otra entera: lo que falte se queda como estaba. */
export function mezcla<T>(base: T, over: DeepPartial<T>): T {
  const out = { ...base } as Record<string, unknown>;
  for (const [k, v] of Object.entries(over as Record<string, unknown>)) {
    const b = (base as Record<string, unknown>)[k];
    out[k] = v && typeof v === "object" && !Array.isArray(v) && b && typeof b === "object" && !Array.isArray(b) ? mezcla(b, v as DeepPartial<typeof b>) : v;
  }
  return out as T;
}

export function timeAgoT(t: Dict, iso: string) {
  const h = (Date.now() - new Date(iso).getTime()) / 3.6e6;
  if (h < 1) { const m = Math.round(h * 60); return m < 2 ? t.time.now : t.time.m(m); }
  if (h < 24) return t.time.h(Math.round(h));
  const d = Math.round(h / 24);
  return d < 30 ? t.time.d(d) : d < 365 ? t.time.mo(Math.round(d / 30)) : t.time.y(Math.round(d / 365));
}

export const translateUrl = (text: string, lang: Lang) =>
  `https://translate.google.com/?sl=auto&tl=${lang}&op=translate&text=${encodeURIComponent(text.slice(0, 4500))}`;
