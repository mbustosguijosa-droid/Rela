// Lo que se le quita a cada evento antes de mandarlo a PostHog. Sin dependencias, para probarlo con `npm test`.

/** La página, sin decir de quién: /u/leo es /u/[persona], y nada de lo que va detrás de ? o #. */
export function rutaAnonima(ruta: string) {
  const limpia = ruta.split(/[?#]/)[0];
  return limpia.replace(/^\/(u|mensajes)\/[^/]+/, "/$1/[persona]").replace(/^\/club\/[^/]+/, "/club/[club]").replace(/^\/apuesta\/[^/]+/, "/apuesta/[apuesta]").replace(/^\/s\/[^/]+/, "/s/[sobre]");
}
const urlAnonima = (x: string) => { try { const u = new URL(x); return u.origin + rutaAnonima(u.pathname); } catch { return rutaAnonima(x); } };

/** Direcciones sin nombres ni búsquedas; títulos, textos pulsados y enlaces, fuera. Cambia el objeto. */
export function sinPersonas(props: Record<string, unknown> | undefined | null) {
  for (const [k, v] of Object.entries(props ?? {})) {
    if (/referrer|title|el_text|href|external_click|elements_chain_(texts|href)/i.test(k) && !/referring_domain/i.test(k)) delete props![k];
    else if (/(_url|pathname)$/i.test(k)) { if (typeof v === "string") props![k] = urlAnonima(v); else delete props![k]; }
    else if (/^\$?(utm_term|search|q)$/i.test(k)) delete props![k];
  }
  return props;
}
