import Link from "next/link";
import { GameArt, type GameKey } from "./GameCards";

type Cta = { href: string; label: string };

/** Clavija desenchufada: el dibujo de «falta configurar» (las chispas parpadean entre la clavija y el enchufe). */
const Plug = (
  <span className="game-art"><svg viewBox="0 0 160 120" aria-hidden="true">
    <path d="M0 78 C24 78 26 60 48 60" fill="none" stroke="#1b1814" strokeWidth="5" strokeLinecap="round" />
    <g className="gx-plug"><rect x="46" y="48" width="26" height="24" rx="4" fill="#f1e8d6" stroke="#1b1814" strokeWidth="2.5" /><path d="M72 54 H84 M72 66 H84" stroke="#1b1814" strokeWidth="3.5" strokeLinecap="round" /></g>
    <g className="gx-spark" stroke="var(--brand)" strokeWidth="3" strokeLinecap="round"><path d="M96 46 L100 40" /><path d="M98 60 H106" /><path d="M96 74 L100 80" /></g>
    <rect x="112" y="36" width="34" height="48" rx="6" fill="#fffaf0" stroke="#1b1814" strokeWidth="2.5" /><path d="M120 54 H128 M120 66 H128" stroke="#1b1814" strokeWidth="4" strokeLinecap="round" />
  </svg></span>
);

/**
 * Estado vacío de los juegos (invitado, sin datos o sin configurar): dibujo animado, una frase y una acción clara.
 * Idea de «Empty State» de 21st.dev (ilustración + titular + una sola acción), rehecha como cartel de fanzine.
 */
export function GameEmpty({ k, title, text, cta, alt, note, kicker, h1 = false, tone = "plain" }: {
  k: GameKey; title: string; text: string; cta?: Cta; alt?: Cta; note?: string; kicker?: string; h1?: boolean; tone?: "plain" | "setup";
}) {
  const H = h1 ? "h1" : "h2";
  return (
    <section className={`gx g-${k} ${tone === "setup" ? "gx-setup" : ""} ${h1 ? "gx-lead" : ""}`}>
      <div className="gx-art" aria-hidden="true">{tone === "setup" ? Plug : <GameArt k={k} />}</div>
      <div className="gx-txt">
        {kicker && <span className="kicker">{kicker}</span>}
        <H>{title}</H>
        <p>{text}</p>
        {(cta || alt) && <div className="gx-acts">
          {cta && <Link className="btn primary" href={cta.href}>{cta.label}</Link>}
          {alt && <Link className="btn" href={alt.href}>{alt.label}</Link>}
        </div>}
        {/* La nota técnica (migración SQL o clave que falta) es para quien mantiene la web, no para el público. */}
        {note && process.env.NODE_ENV !== "production" && <p className="gx-note"><code>{note}</code></p>}
      </div>
    </section>
  );
}
