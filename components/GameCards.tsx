import Link from "next/link";
import type { Dict } from "@/lib/i18n";

export type GameKey = "aux" | "bets" | "ears" | "passport" | "twins" | "freq";
const HREF: Record<GameKey, string> = { aux: "/quiz", bets: "/apuestas", ears: "/oidos", passport: "/pasaporte", twins: "/gemelos", freq: "/frecuencias" };

/** Dibujo propio de cada juego. Cada uno tiene una animación en reposo (suave) y otra al pasar el cursor o enfocar la tarjeta. */
const ART: Record<GameKey, React.ReactNode> = {
  // Tocadiscos: el disco gira siempre; al pasar el cursor el brazo cae sobre el surco y salen notas
  aux: (
    <svg viewBox="0 0 160 120" aria-hidden="true">
      <rect x="14" y="10" width="132" height="102" rx="10" fill="#2a241f" stroke="#0d0b09" strokeWidth="2" />
      <g className="ga-spin">
        <circle cx="66" cy="61" r="44" fill="#141210" />
        {[37, 31, 25].map((r) => <circle key={r} cx="66" cy="61" r={r} fill="none" stroke="#2e2924" strokeWidth="1.5" />)}
        <path d="M66 21 A40 40 0 0 1 104 50" fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="3" strokeLinecap="round" />
        <circle cx="66" cy="61" r="14" fill="var(--accent)" /><circle cx="61" cy="56" r="3" fill="rgba(255,255,255,.35)" /><circle cx="66" cy="61" r="2.5" fill="#141210" />
      </g>
      <g className="ga-arm">
        <circle cx="128" cy="24" r="8" fill="#cfc6b5" stroke="#0d0b09" strokeWidth="2" />
        <path d="M128 24 L124 76 L108 92" fill="none" stroke="#f1e8d6" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="100" y="88" width="14" height="9" rx="2" transform="rotate(-42 107 92)" fill="#f1e8d6" stroke="#0d0b09" strokeWidth="1.5" />
      </g>
      <g className="ga-notes" fill="#f1e8d6">
        <text x="112" y="40" fontSize="14" style={{ ["--d" as string]: "0ms" }}>♪</text>
        <text x="20" y="34" fontSize="12" style={{ ["--d" as string]: "400ms" }}>♫</text>
      </g>
    </svg>
  ),
  // Boleto: se traza la línea de subida, y el sello ×5 cae encima
  bets: (
    <svg viewBox="0 0 160 120" aria-hidden="true">
      <g className="ga-tilt">
        <path d="M22 30 H138 V50 A10 10 0 0 0 138 70 V90 H22 V70 A10 10 0 0 0 22 50 Z" fill="#fffaf0" stroke="#1b1814" strokeWidth="2.5" />
        <path d="M58 30 V90" stroke="#1b1814" strokeWidth="2" strokeDasharray="3 4" />
        <text x="40" y="66" textAnchor="middle" fontFamily="DM Mono, monospace" fontSize="15" fill="#1b1814" transform="rotate(-90 40 60)">XP</text>
        <path d="M70 80 H130" stroke="#1b1814" strokeOpacity=".18" strokeWidth="1.5" />
        <path d="M72 76 L88 64 L100 70 L124 46" fill="none" stroke="#c4372a" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="ga-draw" pathLength={100} />
        <path d="M116 46 H124 V54" fill="none" stroke="#c4372a" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="ga-head" />
      </g>
      <g className="ga-mult"><circle cx="122" cy="28" r="15" fill="#1b1814" /><text x="122" y="33" textAnchor="middle" fontFamily="Fraunces, serif" fontWeight="800" fontSize="14" fill="#ffd84a">×5</text></g>
    </svg>
  ),
  // Barras que crecen como un ecualizador; la última (la tuya) llega más alto
  ears: (
    <svg viewBox="0 0 160 120" aria-hidden="true">
      <path d="M18 97 H142" stroke="#10341f" strokeWidth="2" strokeLinecap="round" />
      {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} className="ga-bar" style={{ ["--d" as string]: `${i * 110}ms` }} x={24 + i * 20} y={96 - (14 + i * i * 2.6)} width="13" height={14 + i * i * 2.6} rx="2" fill={i === 5 ? "#1b1814" : "#1c8a50"} />)}
      <g className="ga-pin"><circle cx="130" cy="18" r="7" fill="#fffaf0" stroke="#1b1814" strokeWidth="2" /><path d="M130 25 V31" stroke="#1b1814" strokeWidth="2" /><text x="130" y="21.5" textAnchor="middle" fontFamily="DM Mono, monospace" fontSize="8" fill="#1b1814">1</text></g>
    </svg>
  ),
  // Pasaporte: el sello sube y baja, aplastándose, y deja su tinta
  passport: (
    <svg viewBox="0 0 160 120" aria-hidden="true">
      <rect x="36" y="16" width="80" height="96" rx="5" fill="#7a1e14" /><rect x="42" y="22" width="68" height="84" rx="3" fill="none" stroke="#e6b56b" strokeWidth="1.5" />
      <circle cx="76" cy="52" r="12" fill="none" stroke="#e6b56b" strokeWidth="1.5" /><path d="M64 52 H88 M76 40 C70 46 70 58 76 64 C82 58 82 46 76 40" fill="none" stroke="#e6b56b" strokeWidth="1.2" />
      <g className="ga-ink"><circle cx="104" cy="80" r="22" fill="rgba(255,250,240,.92)" stroke="#c4372a" strokeWidth="3" /><circle cx="104" cy="80" r="17" fill="none" stroke="#c4372a" strokeWidth="1" strokeDasharray="2 2" /><text x="104" y="78" textAnchor="middle" fontFamily="DM Mono, monospace" fontSize="7.5" fill="#c4372a">LO VI</text><text x="104" y="88" textAnchor="middle" fontFamily="DM Mono, monospace" fontSize="7.5" fill="#c4372a">EN SALA</text></g>
      <g className="ga-stamp"><rect x="94" y="20" width="20" height="16" rx="3" fill="#1b1814" /><rect x="100" y="36" width="8" height="10" fill="#1b1814" /><rect x="88" y="46" width="32" height="9" rx="2" fill="#c4372a" stroke="#1b1814" strokeWidth="2" /></g>
    </svg>
  ),
  // Dos círculos que se buscan y se funden; el % aparece al coincidir
  twins: (
    <svg viewBox="0 0 160 120" aria-hidden="true">
      <circle className="ga-l" cx="62" cy="60" r="34" fill="#5d8be8" fillOpacity=".85" stroke="#1b1814" strokeWidth="2.5" />
      <circle className="ga-r" cx="98" cy="60" r="34" fill="#ffb38f" fillOpacity=".8" stroke="#1b1814" strokeWidth="2.5" style={{ mixBlendMode: "multiply" }} />
      <text className="ga-pct" x="80" y="66" textAnchor="middle" fontFamily="Fraunces, serif" fontWeight="800" fontSize="17" fill="#1b1814">92%</text>
    </svg>
  ),
  // Antena que emite ondas sin parar
  freq: (
    <svg viewBox="0 0 160 120" aria-hidden="true">
      {[22, 38, 54].map((r, i) => <path key={r} className="ga-wave" style={{ ["--d" as string]: `${i * 260}ms` }} d={`M${80 - r} ${74 - r * 0.4} A ${r} ${r} 0 0 1 ${80 + r} ${74 - r * 0.4}`} fill="none" stroke="#24185a" strokeWidth="3" strokeLinecap="round" />)}
      <path d="M80 83 L68 110 M80 83 L92 110 M72 100 H88" stroke="#1b1814" strokeWidth="3" strokeLinecap="round" />
      <circle className="ga-tip" cx="80" cy="74" r="9" fill="#7b5cff" stroke="#1b1814" strokeWidth="2.5" />
    </svg>
  ),
};

/** Dibujo de un juego suelto (cabeceras de cada juego y estados vacíos). */
export function GameArt({ k }: { k: GameKey }) { return <span className={`game-art ga-${k}-art`}>{ART[k]}</span>; }

/**
 * Los juegos como una pared de carteles de conciertos pegados con cinta: el primero es el cabeza de cartel
 * y ocupa todo el ancho; el resto, carteles impresos en tinta plana (risografía) con su entrada para cortar.
 * Sin rejilla «bento», sin degradados ni focos de luz que siguen al cursor.
 */
export function GameCards({ t, only }: { t: Dict; only?: GameKey[] }) {
  const keys = only ?? (Object.keys(HREF) as GameKey[]);
  return (
    <div className="cartel" data-n={keys.length}>
      {keys.map((k, i) => { const [title, line, cta] = t.play.games[k]; const head = i === 0; return (
        <Link key={k} href={HREF[k]} className={`cp cp-${k} ${head ? "cp-head" : ""}`} style={{ ["--i" as string]: i }}>
          <span className="cp-top" aria-hidden="true"><span>Rela {t.play.presents}</span><span>Nº {String(i + 1).padStart(2, "0")}</span></span>
          <span className="game-art cp-art">{ART[k]}</span>
          <span className="cp-txt">
            {head && <span className="cp-tag">{t.play.featured}</span>}
            <b>{title}</b><small>{line}</small>
            {head && k === "aux" && <span className="cp-rules">{t.quiz.rules.map((r) => <span key={r}>{r}</span>)}</span>}
          </span>
          <span className="cp-stub">{cta}</span>
        </Link>
      ); })}
    </div>
  );
}
