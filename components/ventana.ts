"use client";

import { useEffect, useRef } from "react";
import { useAtrasCierra } from "./atrasCierra";

/** Ventana accesible: el foco entra al abrir, no se escapa con Tab, Escape y Atrás la cierran, y al cerrar vuelve al botón que la abrió. */
export function useVentana<T extends HTMLElement>(onClose: () => void) {
  const box = useRef<T>(null);
  useAtrasCierra(onClose);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const focusables = () => Array.from(box.current?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])') ?? []).filter((x) => x.checkVisibility?.() ?? true);
    focusables()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { closeRef.current(); return; }
      if (e.key !== "Tab") return;
      const f = focusables(); if (!f.length) return;
      const first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (e.shiftKey && (a === first || !box.current?.contains(a))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (a === last || !box.current?.contains(a))) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); if (opener?.isConnected) opener.focus(); };
  }, []);
  return box;
}
