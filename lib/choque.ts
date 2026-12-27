// Las reglas del sobre: qué se puede ver, en qué canción chocan y qué texto vale. Sin dependencias, para probarlas con `npm test`.

export type Nota = number | null;
export const CODIGO = /^[A-Za-z0-9_-]{16}$/;
export const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const MAX_MOTE = 20, MAX_FRASE = 140;

/** Con la mitad de las canciones ya se puede abrir: nadie se queda fuera por no saberse la 7. */
export const minimo = (n: number) => Math.ceil(n / 2);

/** Notas que llegan del navegador: medios puntos entre 1 y 10, una por canción, y al menos la mitad. */
export function notasDeFuera(x: unknown, n: number): Nota[] | null {
  if (!Array.isArray(x) || x.length !== n) return null;
  const out = x.map((v) => (typeof v === "number" && v >= 1 && v <= 10 ? Math.round(v * 2) / 2 : null));
  return out.filter((v) => v != null).length >= minimo(n) ? out : null;
}

/** Lo que se enseña de las notas del otro: solo donde tú has puesto la tuya. Las demás siguen cerradas. */
export const destapadas = (suyas: Nota[], mias: Nota[] | null): Nota[] => (mias ? suyas.map((v, i) => (mias[i] == null ? null : v)) : suyas);

export type Choque = {
  /** La canción que más los separa; a igual distancia, la primera. null si no se separan en ninguna. */
  i: number | null; dif: number;
  /** Canciones puntuadas por los dos, y en cuántas los separa un punto o menos. */
  comunes: number; coinciden: number;
};
export function choque(a: Nota[], b: Nota[]): Choque {
  let i: number | null = null, dif = 0, comunes = 0, coinciden = 0;
  a.forEach((x, k) => {
    const y = b[k]; if (x == null || y == null) return;
    const d = Math.abs(x - y); comunes++; if (d <= 1) coinciden++;
    if (d > dif) { dif = d; i = k; }
  });
  return { i, dif, comunes, coinciden };
}
/** ¿Acertó? También vale otra canción con la misma distancia que la del choque. */
export function acierto(apuesta: number | null, a: Nota[], b: Nota[]) {
  const c = choque(a, b);
  return apuesta != null && c.i != null && a[apuesta] != null && b[apuesta] != null && Math.abs(a[apuesta]! - b[apuesta]!) === c.dif;
}

/** Texto libre: sin saltos, sin caracteres invisibles que lo disfracen o le den la vuelta, y corto. */
export function limpia(x: unknown, max: number) {
  if (typeof x !== "string") return "";
  const t = x.slice(0, 2000).normalize("NFC").replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}\p{Zl}\p{Zp}]/gu, (c) => (c === "\u200d" ? c : " ")).replace(/\s+/g, " ").trim();
  return [...t].slice(0, max).join("").trim();
}
/** Enlaces fuera: el sobre lo abre cualquiera que tenga el código. «vale.no me gusta» no es un enlace. */
export const conEnlace = (t: string) => /https?:|www\.|\b[a-z0-9-]+\.(com|net|org|es|io|co|me|app|link|ly|gg|xyz|info|ru|tv|top|shop)\b/i.test(t);
