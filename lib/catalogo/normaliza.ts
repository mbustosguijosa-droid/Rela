// Comparar títulos y nombres de dos catálogos distintos. Sin dependencias, para probarlo con `npm test`.

/** Coletillas que cambian de un catálogo a otro y no hacen que la canción sea otra. */
const COLA = /\b(feat|ft|featuring|with|con la colaboracion de|prod|produced by|remaster(ed|izado)?|\d{4} remaster|album version|version album|explicit|bonus track|mono|stereo)\b/;
/** Estas sí la hacen distinta: una versión en directo no hereda la nota de la de estudio. */
const VERSION = /\b(live|en vivo|(?:en |en el )?directo|remix|acoustic|acustic[ao]|instrumental|demo|karaoke|sped up|slowed|unplugged|radio edit|extended|orquestal|orchestral)\b/g;
const EDICION = /\b(deluxe|expanded|edicion|edition|remaster(ed|izado)?|anniversary|aniversario|bonus|explicit|reissue|reedicion|version)\b/;

const plano = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’‘´`]/g, "'").replace(/ß/g, "ss").replace(/ø/g, "o").replace(/æ/g, "ae").replace(/ł/g, "l");
const palabras = (s: string) => s.replace(/'/g, "").replace(/\s*(&|\+)\s*/g, " y ").replace(/\b(and|e)\b/g, "y").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Quita paréntesis, corchetes y colas tras guion que solo sean coletillas (y, si se pide, las de edición). */
function sinColetillas(s: string, edicion: boolean) {
  const sobra = (x: string) => COLA.test(x) || (edicion && EDICION.test(x));
  return s
    .replace(/[([]([^()[\]]*)[)\]]/g, (todo, dentro: string) => (sobra(dentro) ? " " : todo))
    .replace(/\s+[-–—]\s+([^-–—]*)$/, (todo, cola: string) => (sobra(cola) ? " " : todo))
    .replace(/\s(?:feat|ft|featuring)\.?\s.*$/, " ");
}

/** Clave para comparar títulos de canción. Si el título son solo signos («???», «*»), se queda tal cual. */
export function claveCancion(t: string) { const p = plano(t); return palabras(sinColetillas(p, false)) || palabras(p) || p.trim(); }
/** Clave para comparar títulos de disco: «Motomami +» y «Motomami (Deluxe)» no son iguales, pero sí parecidos. */
export function claveDisco(t: string) { const p = plano(t); return palabras(sinColetillas(p, true)) || palabras(p) || p.trim(); }
export const claveArtista = (t: string) => palabras(plano(t)).replace(/^(the|los|las|el|la) /, "") || plano(t).trim();
/** Qué versión es (en directo, remix…): dos canciones con versiones distintas nunca son la misma. */
export const versionDe = (t: string) => [...new Set((plano(t).match(VERSION) ?? []).map((x) => x.replace(/^(en el |en )/, "").replace(/^vivo$|^directo$/, "live").replace(/^acustic[ao]$/, "acoustic")))].sort().join("+");

/** Parecido entre dos textos ya normalizados, de 0 a 1 (Levenshtein sobre el más largo). */
export function parecido(a: string, b: string) {
  if (a === b) return 1;
  if (!a || !b) return 0;
  let fila = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const nueva = [i];
    for (let j = 1; j <= b.length; j++) nueva[j] = Math.min(fila[j] + 1, nueva[j - 1] + 1, fila[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    fila = nueva;
  }
  return 1 - fila[b.length] / Math.max(a.length, b.length);
}

/** ¿Es el mismo artista? «Rosalía» y «ROSALÍA», «Bad Bunny, Feid» y «Bad Bunny». */
export function mismoArtista(a: string, b: string) {
  const partes = (s: string) => s.split(/,|;| feat\.? | ft\.? | & | x | y | con | and /i).map(claveArtista).filter(Boolean);
  const x = claveArtista(a), y = claveArtista(b);
  if (parecido(x, y) >= 0.88) return true;
  const px = partes(a), py = partes(b);
  return px[0] === y || py[0] === x || px.some((p) => p.length > 1 && py.includes(p)); // «Rubén Blades» en «Willie Colón & Rubén Blades»
}

export type Pista = { title: string; duration?: number };

/**
 * Empareja las canciones de dos listas del mismo disco. Devuelve, para cada una de `a`, la posición en `b` o null.
 * Ante la duda no empareja: es mejor una nota sin mover que una nota en la canción equivocada.
 */
export function emparejaCanciones(a: Pista[], b: Pista[]): (number | null)[] {
  const out: (number | null)[] = a.map(() => null);
  const libres = new Set(b.keys());
  const ka = a.map((x) => claveCancion(x.title)), kb = b.map((x) => claveCancion(x.title));
  const va = a.map((x) => versionDe(x.title)), vb = b.map((x) => versionDe(x.title));
  const cuadraDuracion = (i: number, j: number, margen: number) => !a[i].duration || !b[j].duration || Math.abs(a[i].duration! - b[j].duration!) <= margen;
  const pasada = (vale: (i: number, j: number) => boolean) => {
    for (const i of a.keys()) {
      if (out[i] != null) continue;
      const c = [...libres].filter((j) => vale(i, j));
      if (!c.length) continue;
      // Títulos repetidos en el mismo disco («Interludio»): la de duración más cercana y, si empata, la posición
      const dist = (j: number) => (a[i].duration && b[j].duration ? Math.abs(a[i].duration! - b[j].duration!) : 0) * 100 + Math.abs(i - j);
      const j = c.sort((x, y) => dist(x) - dist(y))[0];
      out[i] = j; libres.delete(j);
    }
  };
  pasada((i, j) => va[i] === vb[j] && ka[i] === kb[j] && cuadraDuracion(i, j, 12));
  pasada((i, j) => va[i] === vb[j] && ka[i] === kb[j]);
  // «Título - Subtítulo» frente a «Título (Subtítulo)» ya coincide; aquí entran erratas y títulos recortados
  pasada((i, j) => va[i] === vb[j] && cuadraDuracion(i, j, 6) && (parecido(ka[i], kb[j]) >= 0.85
    || (!!a[i].duration && !!b[j].duration && Math.min(ka[i].length, kb[j].length) >= 5 && (ka[i].startsWith(kb[j] + " ") || kb[j].startsWith(ka[i] + " ")))));
  return out;
}

export type FichaCorta = { title: string; artist: string; year?: string | null; tracks: Pista[] };
export type Veredicto = { estado: "auto" | "revisar" | "no"; puntos: number; canciones: (number | null)[] };

/** ¿Son el mismo disco? Solo «auto» se cambia sin que lo mire nadie. */
export function comparaDiscos(ref: FichaCorta, cand: FichaCorta): Veredicto {
  const canciones = emparejaCanciones(ref.tracks, cand.tracks);
  const casadas = canciones.filter((x) => x != null).length;
  const cubiertas = ref.tracks.length ? casadas / ref.tracks.length : 0;
  const sobran = cand.tracks.length ? (cand.tracks.length - casadas) / cand.tracks.length : 1;
  const titulo = parecido(claveDisco(ref.title), claveDisco(cand.title));
  const artista = mismoArtista(ref.artist, cand.artist);
  const puntos = Math.round(100 * (0.3 * titulo + 0.2 * +artista + 0.4 * cubiertas + 0.1 * (1 - sobran))) / 100;
  // «auto» exige que TODAS las canciones de Rela tengan pareja: ninguna nota puede quedarse sin su canción
  const estado = artista && titulo >= 0.85 && cubiertas === 1 && sobran <= 0.35 ? "auto" : puntos >= 0.55 && artista ? "revisar" : "no";
  return { estado, puntos, canciones };
}
