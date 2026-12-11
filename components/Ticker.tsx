import Link from "next/link";
import type { AlbumSummary } from "@/lib/deezer";

/**
 * Cinta de «ahora suena» (idea de las marquesinas de 21st.dev, en versión cinta adhesiva de fanzine).
 * Solo CSS. La segunda copia existe para que el bucle no tenga costura: se oculta a lectores y al tabulador.
 * Se para al pasar el ratón o al enfocar, y con «reducir movimiento» se queda quieta.
 */
export function Ticker({ label, items }: { label: string; items: AlbumSummary[] }) {
  if (items.length < 3) return null;
  const list = (copy: boolean) => (
    <ul className="tk-list" aria-hidden={copy || undefined}>
      {items.map((a) => (
        <li key={a.id}>
          <Link href={`/album/${a.id}`} tabIndex={copy ? -1 : undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={a.cover_medium} alt="" loading="lazy" width={28} height={28} />
            <b>{a.title}</b> <span>{a.artist?.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
  return (
    <section className="ticker" aria-label={label}>
      <span className="tk-label">{label}</span>
      <div className="tk-track">{list(false)}{list(true)}</div>
    </section>
  );
}
