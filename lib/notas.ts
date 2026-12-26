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

/** Canciones que tenían nota en este navegador y ya no: solo esas se borran de la cuenta. */
export const notasQuitadas = (antes: Record<number, number>, ahora: Record<number, number>) =>
  Object.keys(antes).map(Number).filter((i) => ahora[i] == null);
