"use client";

import Link from "next/link";
import { useState } from "react";
import { borra } from "@/app/s/acciones";
import { choque } from "@/lib/choque";
import { timeAgoT } from "@/lib/i18n";
import type { Vista } from "@/lib/sobres";
import { Avatar } from "../Avatar";
import { aviso } from "../Avisos";
import { useT } from "../I18n";
import { intenta } from "../alMomento";
import { Choque } from "./Choque";
import { FundaCerrada, useEnviar } from "./comun";

/** El sobre visto por quien lo mandó: volver a enviarlo, quién lo ha abierto y en qué chocáis. */
export function MiSobre({ v0, abierta }: { v0: Extract<Vista, { soy: "emisor" }>; abierta: string | null }) {
  const { t } = useT(), x = t.destape;
  const [v, setV] = useState(v0), [ido, setIdo] = useState(false), [va, setVa] = useState(false);
  const { envia, copia } = useEnviar(v.codigo, v.titulo, v.canciones.length);
  const quita = async (que: "sobre" | "respuesta", id?: string) => {
    setVa(true); const r = await intenta(borra(v.codigo, que, id), t.errors.offline); setVa(false);
    if (!r.ok) { aviso(r.error, { fallo: true }); return; }
    if (que === "sobre") { setIdo(true); aviso(x.deleted); } else if (r.vista?.soy === "emisor") { setV(r.vista); aviso(x.removed); }
  };
  if (ido) return <div className="sb"><h1>{x.deleted}</h1><p><Link className="btn" href="/buscar">{x.goneCta}</Link></p></div>;
  return (
    <div className="sb mio">
      <h1>{x.yourEnvelope}</h1>
      <FundaCerrada semilla={v.semilla} titulo={v.titulo} artista={v.artista} clase="chica" />
      <p className="sb-sub">{x.sealedSub} {x.honest}</p>
      <div className="sb-dos"><button type="button" className="btn primary" onClick={envia}>{v.respuestas.length ? x.again : x.sendLink}</button><button type="button" className="btn" onClick={copia}>{x.copy}</button></div>
      <section className="mio-r">
        <h2>{v.respuestas.length ? x.answers(v.respuestas.length) : x.nobody}</h2>
        {v.ciegos > 0 && <p className="muted">{x.peeked(v.ciegos)}</p>}
        {v.respuestas.map((r) => {
          const quien = r.quien?.nombre ?? r.mote?.texto ?? x.someone, c = choque(r.suyas, r.notas);
          return (
            <details key={r.id} open={abierta === r.id || v.respuestas.length === 1}>
              <summary><Avatar p={r.quien ? { name: quien, avatar_url: r.quien.avatar, accent: r.quien.acento } : { name: quien }} size={40} /><span><b>{quien}</b><small>{c.i == null ? x.none : `${x.clash} ${v.canciones[c.i]}`} · <span suppressHydrationWarning>{timeAgoT(t, r.at)}</span></small></span></summary>
              <Choque v={v} r={r} h={3} onVista={(y) => { if (y?.soy === "emisor") setV(y); }} />
              <button type="button" className="linkbtn" disabled={va} onClick={() => quita("respuesta", r.id)}>{x.delAnswer}</button>
            </details>
          );
        })}
      </section>
      <details className="sb-ciego"><summary>{x.del}</summary><p>{x.delAsk}</p><button type="button" className="btn" disabled={va} onClick={() => quita("sobre")}>{x.delYes}</button></details>
    </div>
  );
}
