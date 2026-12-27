// La portada propia de Rela: el disco dibujado con las notas de la gente. Reglas puras; el dibujo está en app/api/portada.
// No usa ninguna imagen de terceros, así que sirve en rejillas, tarjetas, tiendas y capturas.

/** Papel, tinta y realce: los del fanzine de Rela, que no compiten con el naranja de los botones. */
export const PAPELES = [
  { papel: "#f2ecdf", tinta: "#1b1814", realce: "#ff6a3d" },
  { papel: "#ffcf4a", tinta: "#1b1814", realce: "#d0392b" },
  { papel: "#1b1814", tinta: "#f2ecdf", realce: "#ff6a3d" },
  { papel: "#ff6a3d", tinta: "#1b1814", realce: "#fbf7ee" },
  { papel: "#1c8a50", tinta: "#fbf7ee", realce: "#ffcf4a" },
  { papel: "#e9b7b0", tinta: "#1b1814", realce: "#d0392b" },
] as const;

/** Reparte los números sin que discos seguidos salgan del mismo color. */
export const papelDe = (id: number) => PAPELES[Math.floor(Math.abs(Math.sin(id % 1e9 + 1) * 1e4) % 1 * PAPELES.length)];

export type Barra = { alto: number; pico: boolean; nota: boolean };
/**
 * Una barra por canción. Con notas, su media; sin ellas, lo que dura (dibujo del disco antes de que nadie lo puntúe).
 * La mejor canción va del color de realce. Los discos muy largos se agrupan para que las barras se sigan viendo.
 */
export function barrasDe(canciones: { duracion?: number | null; nota?: number | null }[], tope = 28): Barra[] {
  if (!canciones.length) return [];
  const hayNotas = canciones.some((c) => c.nota != null), larga = Math.max(1, ...canciones.map((c) => c.duracion ?? 0));
  const una = canciones.map((c) => ({ nota: c.nota != null, v: hayNotas ? (c.nota != null ? c.nota / 10 : 0.06) : c.duracion ? 0.15 + 0.6 * (c.duracion / larga) : 0.4 }));
  const cada = Math.ceil(una.length / tope), out: { nota: boolean; v: number }[] = [];
  for (let i = 0; i < una.length; i += cada) { const g = una.slice(i, i + cada); out.push({ nota: g.some((x) => x.nota), v: g.reduce((s, x) => s + x.v, 0) / g.length }); }
  const mejor = hayNotas ? Math.max(...out.map((x) => x.v)) : Infinity, cual = out.findIndex((x) => x.v === mejor);
  return out.map((x, i) => ({ alto: Math.min(1, Math.max(0.06, x.v)), pico: i === cual, nota: x.nota }));
}

/** El título, tan grande como quepa: ni la palabra más ancha se sale, ni un título largo llega a las barras. */
export function cuerpoTitulo(t: string) {
  const ancho = (p: string) => [...p].reduce((s, c) => s + (/[MW]/.test(c) ? 0.95 : /[mw]/.test(c) ? 0.9 : c === c.toLowerCase() ? 0.58 : 0.74), 0);
  const n = t.length;
  return Math.round(Math.min(112, 520 / Math.max(1, ...t.split(/\s+/).map(ancho)), n < 12 ? 112 : n < 24 ? 84 : n < 44 ? 62 : 46));
}
