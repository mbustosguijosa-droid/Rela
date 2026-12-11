"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

/**
 * Frase que va cambiando (idea de «Text Rotate» de 21st.dev, rehecha sin Tailwind).
 * Todas las frases ocupan la misma celda de la rejilla, así el titular no salta al cambiar.
 * Los lectores de pantalla solo oyen la primera; con «reducir movimiento» no rota.
 */
export function TextRotate({ texts, every = 2600, className }: { texts: string[]; every?: number; className?: string }) {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce || texts.length < 2) return;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") setI((n) => (n + 1) % texts.length);
    }, every);
    return () => clearInterval(id);
  }, [reduce, texts.length, every]);
  const text = texts[i];
  const chars = Array.from(text);
  return (
    <span className={`trot ${className ?? ""}`}>
      <span className="sr-only">{texts[0]}</span>
      {texts.map((t) => <span key={t} className="trot-size" aria-hidden="true">{t}</span>)}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={text} className="trot-now" aria-hidden="true">
          {chars.map((c, k) => (
            <span key={k} className="trot-mask">
              <motion.span
                className="trot-c"
                initial={{ y: "105%" }}
                animate={{ y: 0 }}
                exit={{ y: "-115%" }}
                transition={{ type: "spring", damping: 30, stiffness: 400, delay: (chars.length - 1 - k) * 0.022 }}
              >{c === " " ? " " : c}</motion.span>
            </span>
          ))}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
