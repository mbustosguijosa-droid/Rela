import type { Dict } from "@/lib/i18n";
import type { XpInfo } from "@/lib/xp";

/** Sello de rango: número de nivel, nombre del rango y barra hasta el siguiente. */
export function RankBadge({ x, t, locale, compact = false }: { x: XpInfo; t: Dict; locale: string; compact?: boolean }) {
  const nf = (n: number) => n.toLocaleString(locale);
  const name = t.xp.ranks[x.level] ?? t.xp.ranks[0];
  const nextName = t.xp.ranks[x.level + 1];
  return (
    <div className={`rank ${compact ? "compact" : ""}`} title={x.next ? t.xp.toNext(nf(x.next - x.xp), nextName) : t.xp.max}>
      <span className="rank-stamp" aria-hidden="true">{x.level + 1}</span>
      <span className="rank-body">
        <span className="rank-name"><b>{name}</b><small>{t.xp.xp(nf(x.xp))}</small></span>
        <span className="rank-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(x.progress * 100)} aria-label={t.xp.yours}><i style={{ width: `${Math.max(3, x.progress * 100)}%` }} /></span>
        {!compact && <small className="rank-next">{x.next ? t.xp.toNext(nf(x.next - x.xp), nextName) : t.xp.max}</small>}
      </span>
    </div>
  );
}
