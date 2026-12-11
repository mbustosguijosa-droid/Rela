"use client";

import { useEffect, useRef } from "react";

/**
 * Efectos de puntero de las tarjetas de juegos: un foco de luz que sigue al cursor y una inclinación leve.
 * Idea de «Spotlight Card» / «3D Tilt Card» de 21st.dev, sin dependencias: solo escribe variables CSS
 * (--mx, --my, --rx, --ry) en cada tarjeta. En táctil o con movimiento reducido no hace nada.
 */
export function GamesFx() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const grid = ref.current?.parentElement;
    if (!grid) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      const card = (e.target as HTMLElement).closest<HTMLElement>(".game");
      if (!card || !grid.contains(card)) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
        card.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
        if (!calm.matches) {
          card.style.setProperty("--rx", `${((0.5 - y) * 6).toFixed(2)}deg`);
          card.style.setProperty("--ry", `${((x - 0.5) * 8).toFixed(2)}deg`);
        }
      });
    };
    const leave = (e: PointerEvent) => {
      const card = (e.target as HTMLElement).closest<HTMLElement>(".game");
      if (!card || card.contains(e.relatedTarget as Node | null)) return;
      card.style.setProperty("--rx", "0deg"); card.style.setProperty("--ry", "0deg");
    };
    grid.addEventListener("pointermove", move);
    grid.addEventListener("pointerout", leave);
    return () => { cancelAnimationFrame(raf); grid.removeEventListener("pointermove", move); grid.removeEventListener("pointerout", leave); };
  }, []);
  return <span ref={ref} hidden />;
}
