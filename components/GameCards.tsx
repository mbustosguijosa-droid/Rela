import Link from "next/link";
import type { Dict } from "@/lib/i18n";

export type GameKey = "aux" | "bets" | "ears" | "passport" | "twins" | "freq";
const HREF: Record<GameKey, string> = { aux: "/quiz", bets: "/apuestas", ears: "/oidos", passport: "/pasaporte", twins: "/gemelos", freq: "/frecuencias" };

/** Dibujo propio de cada juego (se anima al pasar el cursor). */
const ART: Record<GameKey, React.ReactNode> = {
  aux: (
    <svg viewBox="0 0 160 120" aria-hidden="true">
      <g className="ga-spin"><circle cx="70" cy="60" r="46" fill="#141210" />{[38, 31, 24].map((r) => <circle key={r} cx="70" cy="60" r={r} fill="none" stroke="#2e2924" strokeWidth="1.5" />)}<circle cx="70" cy="60" r="15" fill="var(--accent)" /><circle cx="70" cy="60" r="2.5" fill="#141210" /></g>
      <g className="ga-plug"><path d="M160 92 H132" stroke="#f1e8d6" strokeWidth="4" strokeLinecap="round" /><rect x="114" y="85" width="20" height="14" rx="3" fill="#f1e8d6" /><path d="M114 92 H100" stroke="#cfc6b5" strokeWidth="4" strokeLinecap="round" /></g>
    </svg>
  ),
  bets: (
    <svg viewBox="0 0 160 120" aria-hidden="true">
      <g className="ga-tilt"><path d="M22 30 H138 V50 A10 10 0 0 0 138 70 V90 H22 V70 A10 10 0 0 0 22 50 Z" fill="#fffaf0" stroke="#1b1814" strokeWidth="2.5" /><path d="M58 30 V90" stroke="#1b1814" strokeWidth="2" strokeDasharray="3 4" /><text x="40" y="66" textAnchor="middle" fontFamily="DM Mono, monospace" fontSize="15" fill="#1b1814" transform="rotate(-90 40 60)">×5</text><path d="M72 74 L88 62 L100 68 L124 44" fill="none" stroke="#c4372a" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="ga-draw" /><path d="M116 44 H124 V52" fill="none" stroke="#c4372a" strokeWidth="3.5" strokeLinecap="round" /></g>
    </svg>
  ),
  ears: (
    <svg viewBox="0 0 160 120" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} className="ga-bar" style={{ ["--d" as string]: `${i * 70}ms` }} x={24 + i * 20} y={96 - (14 + i * i * 2.6)} width="13" height={14 + i * i * 2.6} rx="2" fill={i === 5 ? "#1b1814" : "#1c8a50"} />)}
      <circle cx="30" cy="40" r="7" fill="#fffaf0" stroke="#1b1814" strokeWidth="2" /><path d="M30 47 V70" stroke="#1b1814" strokeWidth="2" strokeDasharray="2 3" />
    </svg>
  ),
  passport: (
    <svg viewBox="0 0 160 120" aria-hidden="true">
      <rect x="40" y="16" width="80" height="96" rx="5" fill="#7a1e14" /><rect x="46" y="22" width="68" height="84" rx="3" fill="none" stroke="#e6b56b" strokeWidth="1.5" />
      <g className="ga-stamp"><circle cx="104" cy="74" r="24" fill="rgba(255,250,240,.9)" stroke="#c4372a" strokeWidth="3" strokeDasharray="0" /><text x="104" y="71" textAnchor="middle" fontFamily="DM Mono, monospace" fontSize="8.5" fill="#c4372a">LO VI</text><text x="104" y="83" textAnchor="middle" fontFamily="DM Mono, monospace" fontSize="8.5" fill="#c4372a">EN SALA</text></g>
    </svg>
  ),
  twins: (
    <svg viewBox="0 0 160 120" aria-hidden="true">
      <circle className="ga-l" cx="62" cy="60" r="34" fill="#5d8be8" fillOpacity=".85" stroke="#1b1814" strokeWidth="2.5" />
      <circle className="ga-r" cx="98" cy="60" r="34" fill="#ffb38f" fillOpacity=".8" stroke="#1b1814" strokeWidth="2.5" />
      <text x="80" y="66" textAnchor="middle" fontFamily="Fraunces, serif" fontWeight="800" fontSize="17" fill="#1b1814">92%</text>
    </svg>
  ),
  freq: (
    <svg viewBox="0 0 160 120" aria-hidden="true">
      <circle cx="80" cy="74" r="9" fill="#7b5cff" stroke="#1b1814" strokeWidth="2.5" /><path d="M80 83 V108" stroke="#1b1814" strokeWidth="3" strokeLinecap="round" />
      {[22, 38, 54].map((r, i) => <path key={r} className="ga-wave" style={{ ["--d" as string]: `${i * 180}ms` }} d={`M${80 - r} ${74 - r * 0.4} A ${r} ${r} 0 0 1 ${80 + r} ${74 - r * 0.4}`} fill="none" stroke="#1b1814" strokeWidth="3" strokeLinecap="round" />)}
    </svg>
  ),
};

/** Dibujo de un juego suelto (cabeceras de cada juego). */
export function GameArt({ k }: { k: GameKey }) { return <span className="game-art">{ART[k]}</span>; }

/** Tarjetas de los juegos, cada una con su color y su dibujo. */
export function GameCards({ t, only }: { t: Dict; only?: GameKey[] }) {
  const keys = only ?? (Object.keys(HREF) as GameKey[]);
  return (
    <div className="games">
      {keys.map((k) => { const [title, line, cta] = t.play.games[k]; return (
        <Link key={k} href={HREF[k]} className={`game g-${k}`}>
          <span className="game-art">{ART[k]}</span>
          <span className="game-txt"><b>{title}</b><small>{line}</small></span>
          <span className="game-cta">{cta} →</span>
        </Link>
      ); })}
    </div>
  );
}
