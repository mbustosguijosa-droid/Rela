// Orden de los resultados del buscador. Sin dependencias, para poder probarlo con `npm test`.

/** «Motomami (Deluxe)», «MOTOMAMI» y «motomami» son lo mismo para quien busca. */
const llano = (x: string) => x.replace(/\s*[([].*$/, "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export const mismoNombre = (a: string, b: string) => { const x = llano(a); return x !== "" && x === llano(b); };

/** Sube los discos que se llaman justo así, y entre ellos los álbumes. Lo demás se queda en el orden en que llegó. */
export function exactosPrimero<T extends { title: string; record_type?: string }>(discos: T[], busca: string): T[] {
  const peso = (d: T) => (mismoNombre(d.title, busca) ? (d.record_type === "album" ? 0 : 1) : 2);
  return [...discos].sort((a, b) => peso(a) - peso(b));
}
