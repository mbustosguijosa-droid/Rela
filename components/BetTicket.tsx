import Link from "next/link";
import type { Dict } from "@/lib/i18n";
import type { BetView } from "@/lib/bets";
import { BET } from "@/lib/bets";

const compact = (n: number, locale: string) => new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(n);

/**
 * Boleto impreso de una apuesta (siempre en XP): matriz con el multiplicador, número y código de barras;
 * línea perforada; cuerpo con el artista, la barra de fans y un sello de goma con el estado.
 * `fresh` lo imprime y lo sella al entrar (justo después de apostar).
 */
export function BetTicket({ b, t, locale, who, link = true, fresh = false }: { b: BetView; t: Dict; locale: string; who?: { handle: string } | null; link?: boolean; fresh?: boolean }) {
  const prize = (b.stake * (BET.payout[b.multiplier] ?? 1)).toLocaleString(locale);
  const outcome = b.status === "won" ? t.bets.gain(prize) : b.status === "lost" ? t.bets.loss(b.stake.toLocaleString(locale)) : t.bets.prize(prize);
  const code = b.id.replace(/-/g, "").slice(0, 6).toUpperCase();
  const pct = Math.round(b.progress * 100);
  const label = b.status === "open" ? t.bets.open : b.status === "won" ? t.bets.won : t.bets.lost;
  const inner = (
    <>
      <span className="ticket-stub">
        <small>{t.bets.multLbl}</small>
        <b>×{b.multiplier}</b>
        <span className="ticket-stake">{b.stake.toLocaleString(locale)} XP</span>
        <span className="ticket-code">{t.bets.ticketNo(code)}</span>
        <i className="ticket-barcode" aria-hidden="true" />
      </span>
      <span className="ticket-main">
        <span className="ticket-top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={b.picture_url ?? ""} alt="" loading="lazy" />
          <span className="ticket-who"><b>{b.artist_name}</b><small>{who ? `${t.bets.by(who.handle)} · ` : ""}{t.bets.startedAt(compact(b.fans_start, locale))}</small></span>
        </span>
        <span className="ticket-bar" role="progressbar" aria-label={t.bets.progress(compact(b.fans_now, locale), compact(b.target, locale))} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
          <i style={{ ["--w" as string]: `${Math.max(2, Math.min(100, pct))}%` }} />
          {b.status === "open" && <em aria-hidden="true">{pct}%</em>}
        </span>
        <span className="ticket-foot"><span>{t.bets.progress(compact(b.fans_now, locale), compact(b.target, locale))}</span><span>{b.status === "open" ? t.bets.daysLeft(b.daysLeft) : ""}</span><b>{outcome}</b></span>
      </span>
      <span className={`ticket-stamp ${b.status}`}>{label}{b.status === "won" ? ` ×${b.multiplier}` : ""}</span>
    </>
  );
  const cls = `ticket ${b.status} ${fresh ? "fresh" : ""}`;
  return link ? <Link href={`/apuesta/${b.id}`} className={cls}>{inner}</Link> : <div className={cls}>{inner}</div>;
}
