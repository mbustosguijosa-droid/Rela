"use client";

import { useRef, useState } from "react";
import { aviso } from "./Avisos";
import { useT } from "./I18n";

type No = { ok: false; error: string };

/** Espera a una acción del servidor. Si se corta la red devuelve un «no» con su texto, en vez de tumbar la página entera. */
export const intenta = <T,>(p: Promise<T>, sinRed: string): Promise<T | No> => p.catch(() => ({ ok: false as const, error: sinRed }));

/**
 * Un valor que cambia al tocar, sin esperar al servidor (detalle 20).
 * Con muchos toques seguidos va una petición detrás de otra y solo cuenta el último estado que quieres.
 * Si el servidor dice que no, o no hay red, vuelve a lo último que sí se guardó y un aviso explica por qué.
 */
export function useAlMomento<T, R extends { ok: true }>(inicial: T, enviar: (v: T) => Promise<R | No>, hecho?: (v: T, r: R) => void) {
  const { t } = useT();
  const [v, setV] = useState(inicial);
  const quiere = useRef(inicial), guardado = useRef(inicial), enCurso = useRef(false);
  const cambia = async (nuevo: T) => {
    quiere.current = nuevo; setV(nuevo);
    if (enCurso.current) return;
    enCurso.current = true;
    let ultimo: R | null = null;
    while (quiere.current !== guardado.current) {
      const va = quiere.current;
      const r = await intenta(enviar(va), t.errors.offline);
      if (!r.ok) { quiere.current = guardado.current; setV(guardado.current); aviso(r.error, { fallo: true }); break; }
      guardado.current = va; ultimo = r;
    }
    enCurso.current = false;
    if (ultimo) hecho?.(guardado.current, ultimo);
  };
  return [v, cambia] as const;
}
