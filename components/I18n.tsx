"use client";

import { createContext, use, useContext, useMemo } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import type { Dict } from "@/lib/i18n";
import { LANG_NAMES, LANGS, LOCALE, type Lang } from "@/lib/idiomas";

/* Cada visita baja solo su idioma. `cargar` lo trae; `Anuncio` hace que la página lo pida ya desde el HTML,
   sin esperar al resto del código. La página del servidor sale siempre con sus textos: no hay parpadeo. */
const cargar: Record<Lang, () => Promise<{ t: Dict }>> = {
  es: () => import("./dic/es"), en: () => import("./dic/en"), fr: () => import("./dic/fr"),
  pt: () => import("./dic/pt"), it: () => import("./dic/it"), de: () => import("./dic/de"),
};
const Anuncio: Record<Lang, React.ComponentType> = {
  es: dynamic(() => import("./dic/es")), en: dynamic(() => import("./dic/en")), fr: dynamic(() => import("./dic/fr")),
  pt: dynamic(() => import("./dic/pt")), it: dynamic(() => import("./dic/it")), de: dynamic(() => import("./dic/de")),
};
const pedidos: Partial<Record<Lang, Promise<Dict>>> = {};
/** El diccionario de un idioma. La misma promesa cada vez; si falla la red se olvida, para poder repetir. */
const diccionario = (l: Lang) => (pedidos[l] ??= cargar[l]().then((m) => m.t, (e) => { delete pedidos[l]; throw e; }));

const Ctx = createContext<{ lang: Lang; t: Dict; locale: string } | null>(null);

export function I18nProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const t = use(diccionario(lang)), Aviso = Anuncio[lang];
  const valor = useMemo(() => ({ lang, t, locale: LOCALE[lang] }), [lang, t]);
  return <Ctx.Provider value={valor}><Aviso />{children}</Ctx.Provider>;
}

export function useT() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useT() necesita <I18nProvider>");
  return v;
}

export function LangSwitch() {
  const { lang, t } = useT();
  const router = useRouter();
  const set = async (l: Lang) => {
    document.cookie = `lang=${l}; path=/; max-age=31536000; samesite=lax`;
    // Con el diccionario ya aquí, la página cambia de golpe. Si no se pudo bajar, se recarga entera
    try { await diccionario(l); } catch { location.reload(); return; }
    document.documentElement.lang = l;
    router.refresh();
  };
  return (
    <label className="lang lang-select" title={t.footer.language}>
      <span className="sr-only">{t.footer.language}</span>
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.7" /><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z" fill="none" stroke="currentColor" strokeWidth="1.7" /></svg>
      <b aria-hidden="true">{lang.toUpperCase()}</b>
      <select value={lang} onChange={(e) => set(e.target.value as Lang)} aria-label={t.footer.language}>
        {LANGS.map((l) => <option key={l} value={l}>{LANG_NAMES[l]}</option>)}
      </select>
    </label>
  );
}
