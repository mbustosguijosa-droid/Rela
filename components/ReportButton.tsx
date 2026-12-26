"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { report } from "@/app/actions";
import type { Denunciable } from "@/lib/denuncias";
import { useT } from "./I18n";
import { aviso } from "./Avisos";
import { intenta } from "./alMomento";

/** Denunciar con motivo: abre un pequeño menú, envía y avisa. Una denuncia por persona y contenido. */
export function ReportButton({ type, id, label, done }: { type: Denunciable; id: string; label?: string; done?: string }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const menu = useRef<HTMLSpanElement>(null);
  // Al final de un club el menú se abre por debajo de lo que se ve
  useEffect(() => { if (open) menu.current?.scrollIntoView({ block: "nearest" }); }, [open]);
  const send = (reason: string) => start(async () => {
    const r = await intenta(report(type, id, reason), t.errors.offline);
    setOpen(false); aviso(r.ok ? done ?? t.reviews.reported : r.error, { fallo: !r.ok });
  });
  return (
    <span className="report">
      <button type="button" className="linkbtn report-btn" aria-expanded={open} onClick={() => setOpen(!open)}>{label ?? t.grow.report}</button>
      {open && (
        <span ref={menu} className="report-pop" role="menu" aria-label={t.grow.reportWhy}>
          <small>{t.grow.reportWhy}</small>
          {Object.entries(t.grow.reasons).map(([k, l]) => <button key={k} type="button" role="menuitem" disabled={pending} onClick={() => send(k)}>{l}</button>)}
          <button type="button" className="muted" onClick={() => setOpen(false)}>{t.grow.cancel}</button>
        </span>
      )}
    </span>
  );
}
