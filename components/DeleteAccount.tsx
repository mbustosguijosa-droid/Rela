"use client";

import { useState, useTransition } from "react";
import { deleteAccount } from "@/app/actions";
import { useT } from "./I18n";
import { intenta } from "./alMomento";

/** Para borrar hay que escribir el propio @usuario: ni un toque sin querer ni una ventana que se acepta sin leer. */
export function DeleteAccount({ handle }: { handle: string }) {
  const { t } = useT();
  const [escrito, setEscrito] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const [hecho, setHecho] = useState(false);
  const coincide = escrito.trim().toLowerCase().replace(/^@/, "") === handle;
  const enviar = (e: React.FormEvent) => {
    e.preventDefault(); if (pending || hecho) return;
    if (!coincide) { setError(t.cuenta.noCoincide); return; }
    setError("");
    start(async () => {
      const r = await intenta(deleteAccount(escrito), t.errors.offline);
      if (!r.ok) { setError(r.error); return; }
      setHecho(true);
      location.replace("/borrar-cuenta?hecho=1"); // carga entera: no queda nada de la sesión en memoria
    });
  };
  const ocupado = pending || hecho;
  return (
    <form className="borrar" onSubmit={enviar}>
      <label className="lbl" htmlFor="borrar-h">{t.cuenta.confirma(handle)}</label>
      <input id="borrar-h" value={escrito} onChange={(e) => { setEscrito(e.target.value); setError(""); }} disabled={ocupado} aria-invalid={!!error} aria-describedby={error ? "borrar-e" : undefined}
        autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={40} />
      <button className="btn peligro" disabled={ocupado} data-listo={coincide || undefined} aria-busy={ocupado}>{ocupado ? t.cuenta.borrando : t.cuenta.boton}</button>
      {error && <p id="borrar-e" className="form-error" role="alert">{error}</p>}
    </form>
  );
}
