import { nivel, type Artist } from "@/lib/deezer";
import type { Dict } from "@/lib/i18n";

/** Etiqueta de tamaño del artista. Si el catálogo no lo sabe, no se inventa: no sale nada. */
export function Nivel({ de, t }: { de: Artist; t: Dict }) {
  const n = nivel(de);
  return n && <span className={`tier ${n.k}`}>{t.tier[n.k]}</span>;
}
