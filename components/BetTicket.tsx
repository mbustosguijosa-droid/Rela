import Link from "next/link";
import type { Dict } from "@/lib/i18n";
import type { BetView } from "@/lib/bets";
import { BET } from "@/lib/bets";

const compact = (n: number, locale: string) => new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(n);

/** Boleto de una apuesta: artista, sello de estado y barra desde los fans de salida hasta el objetivo. */
export function BetTicket({ b, t, locale, who, link = true }: { b: BetView; t: Dict; locale: string; who?: { handle: string } | null; link?: boolean }) {
  const outcome = b.status === "won" ? t.bets.gain((b.stake * (BET.payout[b.multiplier] ?? 1)).toLocaleString(locale)) : b.status === "lost" ? t.bets.loss(b.stake.toLocaleString(locale)) : `${b.stake.toLocaleString(locale)} XP`;
  const inner = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={b.picture_url ?? ""} alt="" loading="lazy" />
      <span className="ticket-main">
        <span className="ticket-top"><b>{b.artist_name}</b><span className={`stamp ${b.status}`}>{b.status === "open" ? t.bets.open : b.status === "won" ? t.bets.won : t.bets.lost}</span></span>
        <small>{who ? `${t.bets.by(who.handle)} · ` : ""}{t.bets.startedAt(compact(b.fans_start, locale))} · ×{b.multiplier}</small>
        <span className="ticket-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(b.progress * 100)}><i style={{ width: `${Math.max(2, b.progress * 100)}%` }} /></span>
        <span className="ticket-foot"><span>{t.bets.progress(compact(b.fans_now, locale), compact(b.target, locale))}</span><span>{b.status === "open" ? t.bets.daysLeft(b.daysLeft) : ""}</span><b>{outcome}</b></span>
      </span>
    </>
  );
  return link ? <Link href={`/apuesta/${b.id}`} className={`ticket ${b.status}`}>{inner}</Link> : <div className={`ticket ${b.status}`}>{inner}</div>;
}
