"use client";

import { useEffect, useRef } from "react";

const MARCA = "relaVentana";
const marcada = () => !!(history.state as Record<string, unknown> | null)?.[MARCA];
let pendiente: ReturnType<typeof setTimeout> | undefined;

/**
 * Con la ventana abierta, Atrás la cierra en vez de salir de la página. Al abrirse deja una entrada en el historial
 * con la misma dirección; si se cierra de otra forma, esa entrada se quita para no tener que dar dos veces a Atrás.
 * Next conserva lo que se guarda aquí en `history.state` (guía «Linking and Navigating», Native History API).
 */
export function useAtrasCierra(cierra: () => void) {
  const fn = useRef(cierra);
  useEffect(() => { fn.current = cierra; });
  useEffect(() => {
    clearTimeout(pendiente); // en desarrollo React monta dos veces: la entrada de la primera vale para la segunda
    if (!marcada()) history.pushState({ [MARCA]: true }, "");
    const aqui = location.href;
    const vuelve = () => { if (!marcada()) fn.current(); };
    addEventListener("popstate", vuelve);
    return () => {
      removeEventListener("popstate", vuelve);
      // Si ya se ha ido a otra página no se toca nada: volver atrás la desharía
      pendiente = setTimeout(() => { if (marcada() && location.href === aqui) history.back(); }, 0);
    };
  }, []);
}
