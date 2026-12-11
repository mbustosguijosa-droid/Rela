"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { createPortal } from "react-dom";
import { DOODLES, type Doodle } from "@/lib/doodles";
import { Avatar } from "./Avatar";
import { useT } from "./I18n";

type Me = { handle: string; name: string; avatar_url: string | null; accent: string } | null;
type Item = { href: string; label: string; line: string; doodle: Doodle; badge?: number };

/** Color de cada grupo: tiñe el resalte, el número de pista y la galleta del vinilo. */
const GROUP_COLOR: Record<string, string> = { discover: "#ff6a3d", games: "#ffd84d", community: "#b3a2ff", you: "#62d39a" };

/** Letras que ruedan al pasar el cursor (idea de «Text roll navigation» de 21st.dev). */
function Roll({ text }: { text: string }) {
  let c = 0;
  return (
    <span className="mn-roll" aria-hidden="true">
      {text.split(" ").map((w, k) => <span key={k} className="mn-roll-w">{[...w].map((ch) => { const i = c++; return <i key={i} data-c={ch} style={{ ["--c" as string]: i }}>{ch}</i>; })}</span>)}
    </span>
  );
}

/**
 * Botón de menú: tres rayas con cabezas de nota (como un pentagrama tumbado).
 * Al tocarlo, el menú se abre a pantalla completa como tinta que se extiende desde el botón
 * (idea de «Immersive Full Screen Navigation» de 21st.dev). A la izquierda, las pistas de Rela;
 * a la derecha, un tocadiscos que «pincha» la pista que señalas.
 */
export function MenuButton({ me, unread = 0, notifs = 0 }: { me: Me; unread?: number; notifs?: number }) {
  const { t } = useT();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [origin, setOrigin] = useState({ x: 36, y: 34 });
  const [hot, setHot] = useState<string | null>(null);
  const reduce = useReducedMotion();
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    if (!open) return;
    setClosing(true);
    setTimeout(() => { setOpen(false); setClosing(false); btn.current?.focus(); }, 320);
  }, [open]);

  useEffect(() => { if (open) close(); /* cerrar al cambiar de página */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement; const prev = root.style.overflow; root.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && panel.current) { // flechas: de pista en pista
        const its = [...panel.current.querySelectorAll<HTMLElement>(".mn-item")]; if (!its.length) return;
        const at = its.indexOf(document.activeElement as HTMLElement);
        e.preventDefault(); its[(at + (e.key === "ArrowDown" ? 1 : -1) + its.length) % its.length].focus();
      }
      if (e.key === "/" && !(document.activeElement instanceof HTMLInputElement)) { e.preventDefault(); panel.current?.querySelector<HTMLInputElement>(".mn-search input")?.focus(); }
      if (e.key === "Tab" && panel.current) { // mantener el foco dentro del menú
        const f = panel.current.querySelectorAll<HTMLElement>("a, button, input"); if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", onKey);
    setTimeout(() => (panel.current?.querySelector<HTMLElement>(".mn-item.on") ?? panel.current?.querySelector<HTMLElement>(".mn-item"))?.focus({ preventScroll: true }), 60);
    return () => { root.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [open, close]);

  const L = t.menu.lines;
  const groups: { k: string; items: Item[] }[] = [
    { k: "discover", items: [
      { href: "/", label: t.nav.home, line: L.home, doodle: "waves" },
      { href: "/buscar", label: t.nav.explore, line: L.explore, doodle: "compass" },
      { href: "/buscar?nivel=culto", label: t.grow.cultToday, line: L.culto, doodle: "vinyl" },
    ] },
    { k: "games", items: [
      { href: "/apuestas", label: t.bets.title, line: L.bets, doodle: "ticket" },
      { href: "/quiz", label: t.quiz.nav, line: L.quiz, doodle: "question" },
      { href: "/oidos", label: t.early.rankTitle, line: L.ears, doodle: "ear" },
    ] },
    { k: "community", items: [
      { href: "/frecuencias", label: t.freq.menu, line: t.freq.menuSub, doodle: "waves" },
      { href: "/amigos", label: t.nav.friends, line: L.friends, doodle: "user" },
      { href: "/gemelos", label: t.twins.nav, line: L.twins, doodle: "twins" },
      { href: "/clubes", label: t.clubs.title, line: L.clubs, doodle: "bubbles" },
      ...(me ? [{ href: "/mensajes", label: t.dm.nav, line: L.messages, doodle: "bubbles" as Doodle, badge: unread }] : []),
    ] },
    { k: "you", items: [
      ...(me ? [{ href: `/u/${me.handle}`, label: t.nav.myProfile, line: L.profile, doodle: "user" as Doodle }] : []),
      { href: "/pasaporte", label: t.passport.title, line: L.passport, doodle: "stamp" },
      ...(me ? [{ href: "/avisos", label: t.grow.notifs, line: L.notifs, doodle: "bell" as Doodle, badge: notifs }] : []),
      { href: "/pro", label: t.pro.proName, line: L.pro, doodle: "sparkle" },
    ] },
  ];
  const isOn = (href: string) => (href === "/" ? path === "/" : path === href.split("?")[0] && !href.includes("?"));
  const flat = groups.flatMap((g) => g.items.map((it) => ({ ...it, g: g.k })));
  const cur = flat.find((it) => it.href === hot) ?? flat.find((it) => isOn(it.href)) ?? flat[0];
  const curN = flat.indexOf(cur) + 1;
  const pad = (x: number) => String(x).padStart(2, "0");
  let n = 0;

  return (
    <>
      <button ref={btn} type="button" className={`burger ${open && !closing ? "x" : ""}`} aria-label={open ? t.menu.close : t.menu.open} aria-expanded={open} aria-controls="rela-menu" onClick={() => { if (open) { close(); return; } const r = btn.current?.getBoundingClientRect(); if (r) setOrigin({ x: r.left + r.width / 2, y: r.top + r.height / 2 }); setHot(null); setOpen(true); }}>
        <svg viewBox="0 0 32 24" aria-hidden="true">
          <g className="bl b1"><path d="M3 5h26" /><ellipse cx="23" cy="5" rx="3.6" ry="2.6" transform="rotate(-22 23 5)" /></g>
          <g className="bl b2"><path d="M3 12h26" /><ellipse cx="10" cy="12" rx="3.6" ry="2.6" transform="rotate(-22 10 12)" /></g>
          <g className="bl b3"><path d="M3 19h26" /><ellipse cx="17" cy="19" rx="3.6" ry="2.6" transform="rotate(-22 17 19)" /></g>
        </svg>
      </button>
      {open && createPortal(
        <div className={`mn ${closing ? "closing" : ""}`} style={{ ["--ox" as string]: `${origin.x}px`, ["--oy" as string]: `${origin.y}px` }}>
          <div ref={panel} id="rela-menu" className="mn-panel" role="dialog" aria-modal="true" aria-label={t.menu.open}>
            <div className="mn-top">
              {me ? (
                <Link href={`/u/${me.handle}`} className="mn-me"><Avatar p={me} size={40} /><span><b>{t.menu.hello(me.name || me.handle)}</b><small>@{me.handle}</small></span></Link>
              ) : (
                <span className="mn-me"><span><b>{t.menu.guest}</b><Link href="/entrar" className="mn-join">{t.menu.join} →</Link></span></span>
              )}
              <form className="mn-search" action="/buscar" role="search">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" strokeLinecap="round" /></svg>
                <input name="q" type="search" placeholder={t.nav.searchPh} aria-label={t.nav.searchLabel} autoComplete="off" />
                <kbd aria-hidden="true">/</kbd>
              </form>
              <button type="button" className="mn-close" onClick={close} aria-label={t.menu.close}><span aria-hidden="true">×</span></button>
            </div>

            <div className="mn-body">
              <nav className="mn-groups" aria-label={t.nav.main} onMouseLeave={() => setHot(null)}>
                {groups.map((g) => (
                  <section key={g.k} className="mn-group" style={{ ["--gc" as string]: GROUP_COLOR[g.k] }}>
                    <h3><i aria-hidden="true" />{t.menu.groups[g.k]}</h3>
                    <ul>
                      {g.items.map((it) => { const i = n++; const on = isOn(it.href); const isHot = cur.href === it.href; return (
                        <li key={it.href} style={{ ["--i" as string]: i }}>
                          <Link href={it.href} className={`mn-item ${on ? "on" : ""} ${isHot ? "hot" : ""}`} aria-current={on ? "page" : undefined} aria-label={`${it.label}. ${it.line}${it.badge ? ` (${it.badge})` : ""}`}
                            onMouseEnter={() => setHot(it.href)} onFocus={() => setHot(it.href)}>
                            {isHot && <motion.span layoutId="mn-hl" className="mn-hl" transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 38 }} />}
                            <span className="mn-num" aria-hidden="true">{pad(i + 1)}</span>
                            <svg className="mn-doodle" viewBox="0 0 100 100" aria-hidden="true"><path d={DOODLES[it.doodle]} /></svg>
                            <span className="mn-txt" aria-hidden="true"><b><Roll text={it.label} />{!!it.badge && <i className="badge-n">{it.badge}</i>}</b><small>{it.line}</small></span>
                            <span className="mn-go" aria-hidden="true">→</span>
                          </Link>
                        </li>
                      ); })}
                    </ul>
                  </section>
                ))}
              </nav>

              {/* El tocadiscos: pincha la pista que señalas (solo en pantallas anchas) */}
              <aside className="mn-stage" aria-hidden="true" style={{ ["--gc" as string]: GROUP_COLOR[cur.g] }}>
                <div className="mn-deck">
                  <div key={cur.href} className="mn-scratch">
                    <div className="mn-vinyl">
                      <span className="mn-label"><svg viewBox="0 0 100 100"><path d={DOODLES[cur.doodle]} /></svg></span>
                    </div>
                  </div>
                  <svg className="mn-arm" viewBox="0 0 120 200"><circle cx="92" cy="26" r="15" /><path d="M92 26 L58 150" /><rect x="40" y="146" width="30" height="20" rx="4" transform="rotate(16 55 156)" /></svg>
                  <span className="mn-eq">{[0, 1, 2, 3, 4].map((k) => <i key={k} style={{ ["--k" as string]: k }} />)}</span>
                </div>
                <div key={cur.href + "t"} className="mn-now">
                  <span className="mn-track">{t.menu.track} {pad(curN)} / {pad(flat.length)} · {t.menu.groups[cur.g]}</span>
                  <b>{cur.label}</b>
                  <small>{cur.line}</small>
                </div>
              </aside>
            </div>

            <p className="mn-motto"><span>Rela Music · {t.menu.motto}</span><span className="mn-keys">{t.menu.keys}</span></p>
          </div>
        </div>, document.body
      )}
    </>
  );
}
