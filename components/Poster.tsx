import Link from "next/link";
import type { AlbumSummary } from "@/lib/deezer";
import { getT } from "@/lib/i18n-server";

/** Tarjeta de disco: al pasar el ratón se levanta, la portada se acerca y sube la etiqueta «Puntuar»
 *  (idea de las tarjetas con barra deslizante de «Hover Effect» en 21st.dev). Al tocarla se hunde un poco. */
export async function Poster({ a, meta }: { a: AlbumSummary; meta?: React.ReactNode }) {
  const { t, locale } = await getT();
  const kind = a.record_type !== "album" ? `${t.kind[a.record_type] ?? ""} · ` : "";
  return (
    <Link className="poster" href={`/album/${a.id}`}>
      <span className="pf">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="cover" src={a.cover_big ?? a.cover_medium} alt={t.common.coverOf(a.title)} loading="lazy" />
        <span className="pf-cta" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="M10 2.5l2.2 4.6 5 .6-3.7 3.4 1 5-4.5-2.5-4.5 2.5 1-5L2.8 7.7l5-.6z" fill="currentColor" /></svg>{t.music.rate}</span>
      </span>
      <div>
        <div className="t">{a.title}</div>
        <div className="a">{kind}{a.artist?.name}</div>
      </div>
      {meta ?? (a.release_date ? <div className="m">{fmtDate(a.release_date, locale)}</div> : null)}
    </Link>
  );
}

export function fmtDate(d: string, locale = "es-ES") {
  return new Date(d + "T12:00").toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
}
