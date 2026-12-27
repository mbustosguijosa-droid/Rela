// El cierre del disco: qué cuenta su curva, de qué color es su lomo y cómo suena. Sin dependencias, para probarlo con `npm test`.

/** Colores de las fundas (clases .tinta-0 … .tinta-5 en destape.css). Un disco tiene siempre el mismo. */
export const TINTAS = 6;
export function tinta(semilla: number | string) {
  let h = 7; for (const c of String(semilla)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % TINTAS;
}

export type Forma = "una" | "llana" | "sierra" | "sube" | "baja" | "cima" | "libre";
export type Lectura = {
  media: number; forma: Forma;
  /** Posición de la canción más alta y de la más baja. */
  cima: number; valle: number;
  /** Ninguna canción baja de aquí. */
  suelo: number;
  /** «Sin saltos»: hay al menos cinco canciones y todas llegan al 7. */
  sinSaltos: boolean;
};

const media = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;

/** Lee la curva como la contaría una persona. Sale de sus notas y de nada más. */
export function leeCurva(notas: number[]): Lectura | null {
  if (!notas.length) return null;
  const m = media(notas), techo = Math.max(...notas), suelo = Math.min(...notas);
  const cima = notas.indexOf(techo), valle = notas.indexOf(suelo);
  const base = { media: m, cima, valle, suelo, sinSaltos: notas.length >= 5 && suelo >= 7 };
  if (notas.length === 1) return { ...base, forma: "una" };
  if (techo - suelo <= 1) return { ...base, forma: "llana" };
  if (notas.length < 4) return { ...base, forma: "libre" };
  const mitad = Math.floor(notas.length / 2), a = media(notas.slice(0, mitad)), b = media(notas.slice(-mitad));
  const saltos = media(notas.slice(1).map((x, i) => Math.abs(x - notas[i])));
  if (saltos >= 2.5) return { ...base, forma: "sierra" };
  if (b - a >= 1) return { ...base, forma: "sube" };
  if (a - b >= 1) return { ...base, forma: "baja" };
  if (techo - m >= 2 && notas.filter((x) => x === techo).length === 1) return { ...base, forma: "cima" };
  return { ...base, forma: "libre" };
}

/** Milisegundos entre barra y barra: despacio en un disco normal, sin eternizarse en uno de sesenta canciones. */
export const pasoMs = (n: number, tope = 1700, max = 120) => Math.round(Math.min(max, tope / Math.max(1, n)));

/** Cada nota, un sonido: escala pentatónica, para que ninguna curva desafine. */
const PENTA = [0, 2, 4, 7, 9];
export function tono(nota: number) {
  const g = Math.round(((Math.min(10, Math.max(1, nota)) - 1) / 9) * 11);
  return 196 * 2 ** ((Math.floor(g / 5) * 12 + PENTA[g % 5]) / 12);
}
