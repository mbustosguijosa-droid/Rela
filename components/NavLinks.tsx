"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";

type Item = { href: string; label: string; badge?: number; icon?: React.ReactNode };

/**
 * Enlaces de navegación que marcan la sección en la que estás.
 * La marca (subrayado de rotulador arriba, piloto en la barra del móvil) se desliza de un enlace a otro.
 */
export function NavLinks({ items, className }: { items: Item[]; className: string }) {
  const path = usePathname();
  const reduce = useReducedMotion();
  const games = ["/jugar", "/quiz", "/apuestas", "/apuesta/", "/oidos", "/pasaporte"];
  const active = (href: string) => (href === "/" ? path === "/" : href === "/jugar" ? games.some((g) => path.startsWith(g)) : path.startsWith(href) || (href === "/perfil" && path.startsWith("/u/")));
  return (
    <>
      {items.map((it) => { const on = active(it.href); return (
        <Link key={it.href} href={it.href} className={`${className} ${on ? "on" : ""}`} aria-current={on ? "page" : undefined}>
          {on && <motion.span layoutId={`${className}-ind`} className="nav-ind" aria-hidden="true" transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 480, damping: 34 }} />}
          {it.icon}
          <span>{it.label}</span>
          {!!it.badge && <span className="badge-n">{it.badge}</span>}
        </Link>
      ); })}
    </>
  );
}
