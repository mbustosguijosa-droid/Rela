"use client";

import { track } from "./Analytics";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { placeBet } from "@/app/actions";
import { useT } from "./I18n";
import { intenta } from "./alMomento";

const MULTS = [2, 3, 5] as const;
const PAYOUT: Record<number, number> = { 2: 2, 3: 4, 5: 9 };

/**
 * "¿Va a petar?": eliges objetivo (×2, ×3, ×5) y cuánta XP te juegas; el servidor registra la apuesta.
 * Mientras se apuesta, la máquina «imprime» el boleto (solo presentación; siempre es experiencia, nunca dinero).
 */
export function BetPanel({ artist, loggedIn, maxStake, days, eligible, enabled }: {
  artist: { id: number; name: string; fans: number }; loggedIn: boolean; maxStake: number; days: number; eligible: boolean; enabled: boolean;
}) {
  const { t, locale } = useT();
  const router = useRouter();
  const [mult, setMult] = useState<number>(2);
  const [stake, setStake] = useState(Math.min(50, maxStake));
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const nf = (n: number) => n.toLocaleString(locale);
  const deadline = new Date(Date.now() + days * 864e5).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
  const go = () => start(async () => {
    setErr(null);
    const r = await intenta(placeBet(artist.id, mult, stake), t.errors.offline);
    if (r.ok) { track("bet_placed", { mult, stake }); router.push(`/apuesta/${r.id}?nueva=1`); } else setErr(r.error);
  });

  if (!eligible) return <div className="bet-panel off"><b>{t.bets.place}</b><p className="muted">{t.bets.notEligible}</p></div>;
  return (
    <div className={`bet-panel ${pending ? "is-printing" : ""}`}>
      <div className="bet-head"><span className="bet-kicker">{t.bets.title}</span><b>{t.bets.place}</b></div>
      <p className="muted bet-sub">{t.bets.placeSub(deadline)}</p>
      <div className="bet-label">{t.bets.target}</div>
      <div className="bet-mults" role="radiogroup" aria-label={t.bets.target}>
        {MULTS.map((m) => (
          <button key={m} type="button" role="radio" aria-checked={mult === m} className={`bet-mult ${mult === m ? "on" : ""}`} onClick={() => setMult(m)}>
            <b>×{m}</b><small>{nf(artist.fans * m)} fans</small><em>{t.bets.reward(nf(stake * PAYOUT[m]))}</em>
          </button>
        ))}
      </div>
      <label className="bet-stake">
        <span className="bet-label">{t.bets.stake} <b>{nf(stake)} XP</b></span>
        <input type="range" min={10} max={maxStake} step={10} value={stake} onChange={(e) => setStake(Number(e.target.value))} style={{ ["--p" as string]: `${((stake - 10) / Math.max(1, maxStake - 10)) * 100}%` }} />
      </label>
      {/* Vista previa del boleto que se va a imprimir */}
      <div className="bet-preview" aria-hidden="true">
        <span className="bp-stub"><small>{t.bets.multLbl}</small><b key={mult}>×{mult}</b></span>
        <span className="bp-main"><b>{artist.name}</b><small>{t.bets.stakeLbl}: {nf(stake)} XP · {t.bets.until(deadline)}</small><em key={stake * PAYOUT[mult]}>{t.bets.prize(nf(stake * PAYOUT[mult]))}</em></span>
      </div>
      {!loggedIn ? <Link className="btn primary wide" href={`/entrar?next=/artista/${artist.id}`}>{t.bets.login}</Link>
        : !enabled ? <p className="muted bet-off">{t.bets.offSoon}</p>
        : <button type="button" className="btn primary wide bet-go" disabled={pending} onClick={go}>{pending ? t.bets.placing : t.bets.confirm(nf(stake))}</button>}
      {err && <p className="bet-err" role="alert">{err}</p>}
    </div>
  );
}
