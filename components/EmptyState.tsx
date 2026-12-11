import Link from "next/link";

type Icon = "disc" | "review" | "people" | "search" | "key" | "club";

/**
 * Caja vacía que invita a hacer algo: un pequeño dibujo, una frase y un botón.
 * Idea de «Empty State» (@serafimcloud) de 21st.dev: tres fundas apiladas que se abren en abanico
 * al pasar el ratón; aquí son fundas de disco de papel con tinta, sin Tailwind.
 */
export function EmptyState({ icon = "disc", title, text, cta, compact = false }: {
  icon?: Icon; title: React.ReactNode; text?: React.ReactNode; cta?: { href: string; label: string } | null; compact?: boolean;
}) {
  return (
    <div className={`es${compact ? " es-compact" : ""}`}>
      <div className="es-art" aria-hidden="true">
        <span className="es-sleeve es-l"><Glyph k="disc" /></span>
        <span className="es-sleeve es-r"><Glyph k={icon === "disc" ? "note" : "disc"} /></span>
        <span className="es-sleeve es-c"><Glyph k={icon} /></span>
      </div>
      <div className="es-txt">
        <b className="es-title">{title}</b>
        {text && <p>{text}</p>}
      </div>
      {cta && <Link className="btn primary sm es-cta" href={cta.href}>{cta.label}<span aria-hidden="true">→</span></Link>}
    </div>
  );
}

function Glyph({ k }: { k: Icon | "note" }) {
  const p = { viewBox: "0 0 40 40", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (k) {
    case "disc": return <svg {...p}><circle cx="20" cy="20" r="13" /><circle cx="20" cy="20" r="4" fill="currentColor" stroke="none" /><path d="M11.5 15a10 10 0 0 1 4-4" /></svg>;
    case "note": return <svg {...p}><path d="M16 28V11l13-3v16" /><circle cx="12.5" cy="28" r="3.5" fill="currentColor" stroke="none" /><circle cx="25.5" cy="24" r="3.5" fill="currentColor" stroke="none" /></svg>;
    case "review": return <svg {...p}><path d="M8 11a3 3 0 0 1 3-3h18a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H17l-6 5v-5h0a3 3 0 0 1-3-3Z" /><path d="M14 15h12M14 20h8" /></svg>;
    case "people": return <svg {...p}><circle cx="15" cy="15" r="5" /><path d="M6 31c0-5 4-8 9-8s9 3 9 8" /><circle cx="27" cy="13" r="4" /><path d="M27 21c4 0 7 2.5 7 7" /></svg>;
    case "search": return <svg {...p}><circle cx="18" cy="18" r="9" /><path d="m25 25 7 7" /><path d="M15 16.5h.01M21 16.5h.01M15 21.5q3 -2 6 0" /></svg>;
    case "key": return <svg {...p}><circle cx="14" cy="20" r="6" /><path d="M20 20h13M28 20v5M32 20v4" /></svg>;
    case "club": return <svg {...p}><path d="M10 9h20v22H10z" /><path d="M15 9v22" /><path d="M19 16h7M19 21h5" /></svg>;
  }
}
