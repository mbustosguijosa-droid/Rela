"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DOODLES, type Doodle } from "@/lib/doodles";
import { Avatar } from "./Avatar";
import { useT } from "./I18n";

type Me = { handle: string; name: string; avatar_url: string | null; accent: string } | null;
type Item = { href: string; label: string; line: string; doodle: Doodle; badge?: number };

/**
 * Botón de menú: tres rayas con cabezas de nota (como un pentagrama tumbado).
 * Al tocarlo, el menú se abre como tinta que se extiende desde el botón, con todo Rela agrupado.
 */
export function MenuButton({ me, unread = 0, notifs = 0 }: { me: Me; unread?: number; notifs?: number }) {
  const { t } = useT();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [origin, setOrigin] = useState({ x: 36, y: 34 });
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
      if (e.key === "Tab" && panel.current) { // mantener el foco dentro del menú
        const f = panel.current.querySelectorAll<HTMLElement>("a, button"); if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", onKey);
    setTimeout(() => panel.current?.querySelector<HTMLElement>(".mn-item")?.focus(), 60);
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
  let n = 0;

  return (
    <>
      <button ref={btn} type="button" className={`burger ${open && !closing ? "x" : ""}`} aria-label={open ? t.menu.close : t.menu.open} aria-expanded={open} aria-controls="rela-menu" onClick={() => { if (open) { close(); return; } const r = btn.current?.getBoundingClientRect(); if (r) setOrigin({ x: r.left + r.width / 2, y: r.top + r.height / 2 }); setOpen(true); }}>
        <svg viewBox="0 0 32 24" aria-hidden="true">
          <g className="bl b1"><path d="M3 5h26" /><ellipse cx="23" cy="5" rx="3.6" ry="2.6" transform="rotate(-22 23 5)" /></g>
          <g className="bl b2"><path d="M3 12h26" /><ellipse cx="10" cy="12" rx="3.6" ry="2.6" transform="rotate(-22 10 12)" /></g>
          <g className="bl b3"><path d="M3 19h26" /><ellipse cx="17" cy="19" rx="3.6" ry="2.6" transform="rotate(-22 17 19)" /></g>
        </svg>
      </button>
      {open && createPortal(
        <div className={`mn ${closing ? "closing" : ""}`} style={{ ["--ox" as string]: `${origin.x}px`, ["--oy" as string]: `${origin.y}px` }}>
          <div className="mn-scrim" onClick={close} aria-hidden="true" />
          <div ref={panel} id="rela-menu" className="mn-panel" role="dialog" aria-modal="true" aria-label={t.menu.open}>
            <div className="mn-top">
              {me ? (
                <Link href={`/u/${me.handle}`} className="mn-me"><Avatar p={me} size={40} /><span><b>{t.menu.hello(me.name || me.handle)}</b><small>@{me.handle}</small></span></Link>
              ) : (
                <span className="mn-me"><span><b>{t.menu.guest}</b><Link href="/entrar" className="mn-join">{t.menu.join} →</Link></span></span>
              )}
              <button type="button" className="mn-close" onClick={close} aria-label={t.menu.close}>×</button>
            </div>
            <div className="mn-groups">
              {groups.map((g) => (
                <section key={g.k} className="mn-group">
                  <h3>{t.menu.groups[g.k]}</h3>
                  <ul>
                    {g.items.map((it) => { const i = n++; return (
                      <li key={it.href} style={{ ["--i" as string]: i }}>
                        <Link href={it.href} className={`mn-item ${isOn(it.href) ? "on" : ""}`} aria-current={isOn(it.href) ? "page" : undefined}>
                          <svg className="mn-doodle" viewBox="0 0 100 100" aria-hidden="true"><path d={DOODLES[it.doodle]} /></svg>
                          <span className="mn-txt"><b>{it.label}{!!it.badge && <i className="badge-n">{it.badge}</i>}</b><small>{it.line}</small></span>
                        </Link>
                      </li>
                    ); })}
                  </ul>
                </section>
              ))}
            </div>
            <p className="mn-motto">Rela Music · {t.menu.motto}</p>
          </div>
        </div>, document.body
      )}
    </>
  );
}
