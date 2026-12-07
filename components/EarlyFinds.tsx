import Link from "next/link";
import type { Dict } from "@/lib/i18n";
import type { EarlyFind } from "@/lib/early";

const compact = (n: number, locale: string) => new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(n);
export const growthLabel = (g: number) => (g >= 10 ? Math.round(g).toString() : g.toFixed(1).replace(/\.0$/, ""));

/** Tarjetas de descubrimientos: portada, artista, fans de entonces → de hoy y el multiplicador en grande. */
export function EarlyFinds({ finds, t, locale, limit = 8 }: { finds: EarlyFind[]; t: Dict; locale: string; limit?: number }) {
  return (
    <div className="early-grid">
      {finds.slice(0, limit).map((f) => (
        <Link key={f.artist_id} href={`/artista/${f.artist_id}`} className={`early-card ${f.growth >= 10 ? "gold" : f.growth >= 2 ? "up" : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={f.picture ?? f.release.cover_url ?? ""} alt="" loading="lazy" />
          <span className="early-txt">
            <b>{f.artist_name}</b>
            <small>{t.early.then(compact(f.fans_at, locale))}</small>
            <small>{t.early.now(compact(f.fans_now, locale))}</small>
          </span>
          <span className="early-x" aria-label={`×${growthLabel(f.growth)}`}>{t.early.growth(growthLabel(f.growth))}</span>
        </Link>
      ))}
    </div>
  );
}
