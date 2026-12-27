import type { CSSProperties } from "react";
import { cls } from "@/lib/format";
import { tinta } from "@/lib/cierre";

/** Un disco cerrado, listo para dibujar: no lleva portada de nadie, solo sus letras y las notas de quien lo puntuó. */
export type DiscoCerrado = { id: number; title: string; artist: string; notas: (number | null)[]; nota: string };

/** La curva: una barra por canción. `--v` es la nota entre 0 y 1; el CSS decide si crecen hacia arriba (funda) o de lado (lomo). */
export function Barras({ notas }: { notas: (number | null)[] }) {
  const techo = Math.max(...notas.map((x) => x ?? 0));
  return (
    <span className={`bs ${notas.length > 30 ? "bs-muchas" : ""}`} aria-hidden="true">
      {notas.map((v, i) => <i key={i} className={v != null && v === techo ? "alta" : undefined} style={{ "--v": (v ?? 0) / 10, "--i": i } as CSSProperties} />)}
    </span>
  );
}

/** El lomo: el canto de la funda lleva la curva. Con las mismas notas y el mismo disco sale siempre el mismo. */
export function Lomo({ d }: { d: DiscoCerrado }) {
  return (
    <span className={`lomo tinta-${tinta(d.id)}`} aria-hidden="true">
      <Barras notas={d.notas} />
      <span className="lomo-t"><b>{d.title}</b></span>
      <span className="lomo-n">{d.nota}</span>
    </span>
  );
}

/** Las letras de la funda. Un título largo encoge por tramos para no comerse la curva. */
export function Letras({ title, artist }: { title: string; artist: string }) {
  const largo = title.length > 42 ? "l3" : title.length > 22 ? "l2" : title.length > 11 ? "l1" : "";
  return <span className={`fd-letras ${largo}`}><b>{title}</b><small>{artist}</small></span>;
}

/** La funda en tres dimensiones: por delante, la curva; en el canto, el lomo. El ángulo lo pone `--g` (0 = de frente, 90 = de canto). */
export function Funda({ d, media, children }: { d: DiscoCerrado; media: number | null; children?: React.ReactNode }) {
  return (
    <span className={`fd tinta-${tinta(d.id)}`} aria-hidden="true">
      <span className="fd-suelo" />
      <span className="fd-giro">
        <span className="fd-frente">
          <Letras title={d.title} artist={d.artist} />
          <span className={`fd-nota s-${cls(media)}`}>{d.nota}</span>
          <Barras notas={d.notas} />
        </span>
        {children}
        <span className="fd-canto"><Lomo d={d} /></span>
      </span>
    </span>
  );
}
