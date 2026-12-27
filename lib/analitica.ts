// Lo que se le quita a cada evento antes de mandarlo a PostHog. Sin dependencias, para probarlo con `npm test`.

/** La página, sin decir de quién: /u/leo es /u/[persona], y nada de lo que va detrás de ? o #. */
export function rutaAnonima(ruta: string) {
  const limpia = ruta.split(/[?#]/)[0];
  return limpia.replace(/^\/(u|mensajes)\/[^/]+/, "/$1/[persona]").replace(/^\/club\/[^/]+/, "/club/[club]").replace(/^\/apuesta\/[^/]+/, "/apuesta/[apuesta]");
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

/** Identificador UUIDv7, el que pide PostHog para visitas y sesiones: empieza por la hora. */
export function uuid7(ahora = Date.now()) {
  const b = crypto.getRandomValues(new Uint8Array(16));
  for (let i = 5, t = ahora; i >= 0; i--, t = Math.floor(t / 256)) b[i] = t % 256;
  b[6] = (b[6] & 15) | 112; b[8] = (b[8] & 63) | 128;
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("").replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");
}

export type Espera = { event: string; props?: Record<string, unknown>; t: Date; url: string };

/** Lo que se manda si la visita se va antes de que PostHog cargue: el mismo formato que usa él al cerrar, y sin datos de personas. */
export function cuerpoSuelto(cola: Espera[], clave: string, comunes: Record<string, unknown>) {
  const json = JSON.stringify({
    api_key: clave, sent_at: new Date().toISOString(),
    batch: cola.map((e) => {
      const u = new URL(e.url);
      return { uuid: uuid7(e.t.getTime()), event: e.event, timestamp: e.t.toISOString(),
        properties: sinPersonas({ ...comunes, token: clave, $current_url: e.url, $host: u.host, $pathname: u.pathname, $is_identified: false, $process_person_profile: false, ...e.props }) };
    }),
  });
  let bin = ""; for (const x of new TextEncoder().encode(json)) bin += String.fromCharCode(x);
  return btoa(bin);
}
