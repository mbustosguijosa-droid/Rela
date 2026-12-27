// Reglas de las notas y de la ficha del disco. Sin dependencias, para poder probarlas con `npm test`.

/** Deezer corta en 25 las canciones que manda dentro de un disco: una ficha con 0 o 25 puede estar a medias. */
export const DEEZER_CORTE = 25;
export const fichaDudosa = (canciones: unknown[] | null | undefined) => !canciones?.length || canciones.length === DEEZER_CORTE;

/** ¿Vale la ficha guardada, o hay que volver a pedirla? Una dudosa se revisa cada día; las demás, cada semana. */
export function fichaVale(ficha: { tracks: unknown[] | null; cached_at: string }, ahora = Date.now()) {
  if (!ficha.tracks?.length) return false;
  const dias = (ahora - new Date(ficha.cached_at).getTime()) / 864e5;
  return dias < (fichaDudosa(ficha.tracks) ? 1 : 7);
}

/** Una ficha nueva más corta que la guardada es una respuesta a medias de Deezer: no puede pisarla. */
export const mejorFicha = <T>(nueva: T[], guardada: T[] | null | undefined) => (guardada && guardada.length > nueva.length ? guardada : nueva);

export const notaValida = (s: unknown): s is number => typeof s === "number" && s >= 1 && s <= 10;

/** Separa las notas que se pueden guardar de las que apuntan a una canción que el disco no tiene. */
export function repartoNotas(notas: Record<number, unknown> | null | undefined, canciones: number) {
  canciones = Math.min(canciones, MAX_CANCIONES);
  const buenas: [number, number][] = []; let fuera = 0;
  for (const [k, s] of Object.entries(notas ?? {})) {
    const i = +k;
    if (!Number.isInteger(i) || i < 0 || !notaValida(s)) continue;
    if (i < canciones) buenas.push([i, s]); else fuera++;
  }
  return { buenas, fuera };
}

/** Nota final: la que pone la persona a mano o, si no, la media de sus canciones, con un decimal. */
export function notaFinal(aMano: number | null, canciones: number[]) {
  const x = notaValida(aMano) ? aMano : canciones.length ? canciones.reduce((a, b) => a + b, 0) / canciones.length : null;
  return x == null ? null : Math.round(x * 10) / 10;
}

/** La base de datos admite como mucho 301 canciones por disco (014_seguridad.sql). */
export const MAX_CANCIONES = 301;

/** Lo que una persona tiene puesto en un disco. */
export type Notas = { tracks: Record<number, number>; overall: number | null; fav: number | null; listened: boolean; liked: boolean };
/** Solo lo que ha cambiado: `null` en una canción es «quitar la nota», y lo que no viene no se toca. */
export type Cambios = { tracks: Record<number, number | null> } & Partial<Omit<Notas, "tracks">>;

/**
 * Qué ha cambiado entre dos momentos. A la cuenta se manda solo esto: así una pestaña abierta desde ayer, o el móvil
 * con el ordenador, no deshacen lo que se cambió en el otro sitio.
 */
export function cambiosDe(antes: Notas, ahora: Notas): Cambios {
  const c: Cambios = { tracks: {} };
  for (const i of new Set([...Object.keys(antes.tracks), ...Object.keys(ahora.tracks)].map(Number)))
    if (antes.tracks[i] !== ahora.tracks[i]) c.tracks[i] = ahora.tracks[i] ?? null;
  if (antes.overall !== ahora.overall) c.overall = ahora.overall;
  if (antes.fav !== ahora.fav) c.fav = ahora.fav;
  if (antes.listened !== ahora.listened) c.listened = ahora.listened;
  if (antes.liked !== ahora.liked) c.liked = ahora.liked;
  return c;
}

/** Une dos tandas de cambios; si chocan, gana la segunda. */
export const juntaCambios = (a: Cambios | null, b: Cambios | null): Cambios | null =>
  a && b ? { ...a, ...b, tracks: { ...a.tracks, ...b.tracks } } : a ?? b;

/**
 * Las notas viajan por posición. Si entre que se abrió el disco y se guarda la lista de canciones ha cambiado de orden,
 * esto las lleva a la posición de hoy usando el identificador de cada canción. Una canción que ya no está se cuenta en
 * `fuera`: nunca se pone su nota a otra. Sin identificadores (webs abiertas de antes) se queda como venía.
 */
export function traduceNotas<T extends Pick<Cambios, "tracks" | "fav">>(r: T, vistas: unknown, hoy: number[]): { cambios: T; fuera: number } {
  if (!Array.isArray(vistas) || !vistas.length || !hoy.length) return { cambios: r, fuera: 0 };
  const sitio = (i: number) => {
    const id = vistas[i];
    if (id === undefined || hoy[i] === id) return i; // más allá de lo que se veía, que decida el tope de canciones
    const j = hoy.indexOf(id);
    return j >= 0 && hoy.indexOf(id, j + 1) < 0 ? j : null;
  };
  let fuera = 0; const tracks: T["tracks"] = {};
  for (const [k, s] of Object.entries(r.tracks ?? {})) { const j = sitio(+k); if (j == null) fuera++; else tracks[j] = s; }
  const cambios = { ...r, tracks };
  if (r.fav != null) { const j = sitio(r.fav); if (j == null) { fuera++; delete cambios.fav; } else cambios.fav = j; }
  return { cambios, fuera };
}
