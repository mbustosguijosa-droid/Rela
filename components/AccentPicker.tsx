"use client";

import { useEffect, useRef, useState } from "react";
import { ACCENT_COOKIE, ACCENT_PRESETS, DEFAULT_ACCENT, inkFor, isHex } from "@/lib/accent";
import { useT } from "./I18n";

function apply(hex: string) {
  const r = document.documentElement.style;
  r.setProperty("--accent", hex); r.setProperty("--accent-ink", inkFor(hex));
  document.cookie = `${ACCENT_COOKIE}=${encodeURIComponent(hex)}; path=/; max-age=31536000; samesite=lax`;
}

/** Estilo de la web: "auto" (sigue al sistema, por defecto), "paper" (papel claro) o "noche" (el mismo fanzine en negro). */
type Theme = "auto" | "paper" | "noche";
const ESTILOS: Theme[] = ["auto", "paper", "noche"];
const DARK = "(prefers-color-scheme: dark)";
function applyTheme(th: Theme) {
  const dark = th === "noche" || (th === "auto" && matchMedia(DARK).matches);
  const h = document.documentElement; h.classList.add("paper"); h.classList.toggle("noche", dark);
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", dark ? "#15120f" : "#f2ecdf"));
  document.cookie = th === "auto" ? "theme=; path=/; max-age=0; samesite=lax" : `theme=${th}; path=/; max-age=31536000; samesite=lax`;
}

/** El tema nuevo se extiende desde el botón que tocas, como tinta en el papel. Sin soporte o con movimiento reducido, cambia sin más.
 *  (Idea de «Animated Theme Toggler» de 21st.dev.) */
let pedido: Theme | null = null, corre = false;
function entinta(th: Theme, desde: HTMLElement) {
  const h = document.documentElement;
  // Con la tinta ya corriendo no se empieza otra: el tema nuevo entra en la misma. (Cortar un círculo a medias cierra la pestaña en Chrome.)
  if (corre) { if (pedido) pedido = th; else applyTheme(th); return; }
  const dark = th === "noche" || (th === "auto" && matchMedia(DARK).matches);
  if (dark === h.classList.contains("noche") || !document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) { applyTheme(th); return; }
  pedido = th; corre = true;
  const r = desde.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const radio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  h.classList.add("vt-tinta");
  const vt = document.startViewTransition(() => { if (pedido) applyTheme(pedido); pedido = null; });
  vt.ready.then(() => h.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radio}px at ${x}px ${y}px)`] }, { duration: 560, easing: "cubic-bezier(.5,0,.15,1)", pseudoElement: "::view-transition-new(root)" })).catch(() => {});
  vt.finished.finally(() => { corre = false; h.classList.remove("vt-tinta"); });
}

/** Botón con el color actual: abre una paleta para cambiar el color secundario de toda la web. */
export function AccentPicker({ initial }: { initial: string }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [color, setColor] = useState(isHex(initial) ? initial : DEFAULT_ACCENT);
  const [theme, setTheme] = useState<Theme>("auto");
  useEffect(() => { const c = document.cookie.match(/(?:^|; )theme=(paper|noche)/); setTheme(c ? (c[1] as Theme) : "auto"); }, []);
  // En "auto", si el sistema cambia de claro a oscuro (o al revés), la web cambia con él
  useEffect(() => {
    if (theme !== "auto") return;
    const m = matchMedia(DARK); const on = () => applyTheme("auto");
    m.addEventListener("change", on); return () => m.removeEventListener("change", on);
  }, [theme]);
  const box = useRef<HTMLDivElement>(null), boton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { if (box.current?.contains(document.activeElement)) boton.current?.focus(); setOpen(false); } };
    document.addEventListener("pointerdown", close); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  const elige = (th: Theme, desde: HTMLElement) => { setTheme(th); entinta(th, desde); };
  // Un grupo de opciones se recorre con las flechas; el tabulador entra y sale de una vez
  const flechas = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const i = (ESTILOS.indexOf(theme) + d + ESTILOS.length) % ESTILOS.length, b = e.currentTarget.children[i] as HTMLElement;
    b.focus(); elige(ESTILOS[i], b);
  };
  const pick = (hex: string) => { setColor(hex); apply(hex); };
  return (
    <div className="accent-pick" ref={box}>
      <button ref={boton} type="button" className="accent-btn" aria-label={t.theme.pick} aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)}>
        <span className="accent-dot" style={{ background: color }} />
      </button>
      {open && (
        <div className="accent-pop" role="dialog" aria-label={t.theme.pick}>
          <b>{t.theme.mode}</b>
          <div className="theme-seg" role="radiogroup" aria-label={t.theme.mode} onKeyDown={flechas}>
            {ESTILOS.map((th) => (
              <button key={th} type="button" role="radio" aria-checked={theme === th} tabIndex={theme === th ? 0 : -1} className={`theme-opt ${th} ${theme === th ? "on" : ""}`} onClick={(e) => elige(th, e.currentTarget)}>
                <span aria-hidden="true" />{th === "auto" ? t.theme.auto : th === "paper" ? t.theme.paper : t.theme.night}
              </button>
            ))}
          </div>
          <b>{t.theme.pick}</b>
          <div className="accent-grid">
            {ACCENT_PRESETS.map((p) => (
              <button key={p.hex} type="button" className={`accent-sw ${p.hex === color ? "on" : ""}`} style={{ background: p.hex }}
                aria-label={t.theme.names[p.k]} aria-pressed={p.hex === color} title={t.theme.names[p.k]} onClick={() => pick(p.hex)} />
            ))}
          </div>
          <label className="accent-custom">
            <input type="color" value={color} onChange={(e) => pick(e.target.value)} />
            <span>{t.theme.custom}</span>
          </label>
          {color !== DEFAULT_ACCENT && <button type="button" className="linkbtn accent-reset" onClick={() => pick(DEFAULT_ACCENT)}>{t.theme.reset}</button>}
        </div>
      )}
    </div>
  );
}
