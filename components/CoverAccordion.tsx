import Link from "next/link";

export type AccItem = { key: string; href: string; cover: string | null; alt: string; title: string; sub?: string; badge?: React.ReactNode; tag?: React.ReactNode };

/**
 * Portadas en acordeón (idea de «Interactive Image Accordion» de 21st.dev).
 * Solo CSS: la que tienes encima (o enfocada con el teclado) se abre; si no, la primera.
 * En el móvil no hay «encima», así que ahí se ve como una fila de tarjetas grandes (lo resuelve el CSS).
 * Se usa en el top del inicio (con el puesto) y en tus últimas escuchas (con tu nota).
 */
export function CoverAccordion({ items }: { items: AccItem[] }) {
  return (
    <ol className="cover-acc">
      {items.map((a) => (
        <li key={a.key}>
          <Link href={a.href} className="ca-i" aria-label={[a.title, a.sub].filter(Boolean).join(" · ")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {a.cover ? <img src={a.cover} alt={a.alt} loading="lazy" /> : <span className="ca-ph" aria-hidden="true">♪</span>}
            {a.badge != null && <span className="ca-n" aria-hidden="true">{a.badge}</span>}
            {a.tag != null && <span className="ca-tag">{a.tag}</span>}
            <span className="ca-txt" aria-hidden="true"><b>{a.title}</b>{a.sub && <small>{a.sub}</small>}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
