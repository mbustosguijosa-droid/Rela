import Link from "next/link";
import type { AlbumSummary } from "@/lib/deezer";
import type { Dict } from "@/lib/i18n";

/**
 * Las cinco primeras del top como «acordeón de portadas» (idea de «Interactive Image Accordion» de 21st.dev).
 * Solo CSS: la que tienes encima (o enfocada con el teclado) se abre; si no, la nº 1.
 * En el móvil no hay «encima», así que ahí se ve como una fila normal (lo resuelve el CSS).
 */
export function CoverAccordion({ items, t }: { items: AlbumSummary[]; t: Dict }) {
  return (
    <ol className="cover-acc">
      {items.map((a, i) => (
        <li key={a.id}>
          <Link href={`/album/${a.id}`} className="ca-i" aria-label={`${i + 1}. ${a.title} · ${a.artist?.name ?? ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={a.cover_big ?? a.cover_medium} alt={t.common.coverOf(a.title)} loading="lazy" />
            <span className="ca-n" aria-hidden="true">{i + 1}</span>
            <span className="ca-txt" aria-hidden="true"><b>{a.title}</b><small>{a.artist?.name}</small></span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
