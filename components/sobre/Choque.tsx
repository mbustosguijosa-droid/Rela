"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { borra, escribe } from "@/app/s/acciones";
import { acierto, choque, MAX_FRASE, type Nota } from "@/lib/choque";
import { pasoMs, tinta } from "@/lib/cierre";
import { cls, f1 as fmt1 } from "@/lib/format";
import type { Respuesta, Texto, Vista } from "@/lib/sobres";
import { golpe, quieto, toca, vibra } from "@/lib/tonos";
import { aviso } from "../Avisos";
import { Letras } from "../Funda";
import { useT } from "../I18n";
import { ReportButton } from "../ReportButton";
import { intenta } from "../alMomento";
import { TarjetaChoque } from "./TarjetaChoque";

/** Las dos curvas, canción a canción: tu punto, el del otro y la distancia que hay entre los dos. */
function Pares({ mias, suyas, i, anima }: { mias: Nota[]; suyas: Nota[]; i: number | null; anima: boolean }) {
  const paso = pasoMs(mias.length), fin = 500 + mias.length * paso;
  return (
    <span className={`pares ${anima ? "anima" : ""} ${mias.length > 24 ? "muchos" : ""}`} aria-hidden="true">
      {mias.map((a, k) => {
        const b = suyas[k], dos = a != null && b != null;
        return (
          <span key={k} className={k === i ? "choca" : undefined} style={{ "--a": (a ?? 0) / 10, "--b": (b ?? 0) / 10, "--baja": Math.min(a ?? 0, b ?? 0) / 10, "--dif": dos ? Math.abs(a - b) / 10 : 0, "--r": `${k === i ? fin + 500 : 500 + k * paso}ms` } as CSSProperties}>
            {dos && <i className="hilo" />}{a != null && <i className="yo" />}{b != null && <i className="tu" />}
          </span>
        );
      })}
    </span>
  );
}

/** El choque entero: la funda ya abierta, la canción que os separa, la lista y las frases. Lo ven igual quien contesta y quien manda. */
export function Choque({ v, r, anima = false, onVista, h = 1, extra }: { v: Vista; r: Respuesta; anima?: boolean; onVista: (v: Vista | null) => void; h?: 1 | 3; extra?: React.ReactNode }) {
  const { t, lang } = useT(), x = t.destape;
  const f1 = (n: Nota) => fmt1(n, lang);
  const emisor = v.soy === "emisor";
  const mias = emisor ? r.suyas : r.notas, otras = emisor ? r.notas : r.suyas;
  const otro = emisor ? r.quien?.nombre ?? r.mote?.texto ?? x.someone : v.de.nombre;
  const c = useMemo(() => choque(mias, otras), [mias, otras]);
  const [dicho, setDicho] = useState(!anima); // el titular sale cuando la canción del choque ya se ha visto en la curva
  const [tarjeta, setTarjeta] = useState(false);
  const H = h === 1 ? "h1" : "h3";

  useEffect(() => {
    if (!anima) return;
    if (quieto()) { setDicho(true); return; }
    const paso = pasoMs(mias.length), fin = 500 + mias.length * paso;
    const ts = [
      ...otras.map((n, k) => (n == null || k === c.i ? 0 : setTimeout(() => toca(n, 0, 0.7), 500 + k * paso))),
      setTimeout(() => { if (c.i != null) { toca(mias[c.i]!, 0, 1); toca(otras[c.i]!, 0.16, 1); } golpe(0.6); vibra([20, 60, 34]); }, fin + 500),
      setTimeout(() => setDicho(true), fin + 760),
    ];
    return () => ts.forEach((id) => id && clearTimeout(id));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (r.ciego) return (
    <div className="ch">
      <H className="ch-t">{x.blindTitle(otro)}</H><p className="muted">{x.blindSub}</p>
      <ol className="ch-lista">{v.canciones.map((s, i) => <li key={i}><span>{s}</span><b className={`s-${cls(otras[i])}`}>{f1(otras[i])}</b></li>)}</ol>
      <Turno x={x} />
    </div>
  );

  const una = v.canciones.length === 1, clavado = !emisor && !una && acierto(r.apuesta, mias, otras);
  const fallo = !emisor && !una && r.apuesta != null && !clavado && c.i != null;
  return (
    <div className={`ch ${dicho ? "dicho" : ""}`}>
      <span className={`fc abierta tinta-${tinta(v.semilla)}`}>
        <span className="fd-suelo" aria-hidden="true" />
        <span className="fc-frente"><Letras title={v.titulo} artist={v.artista} /><Pares mias={mias} suyas={otras} i={c.i} anima={anima} /></span>
        {clavado && <span className="ch-sello" aria-hidden="true">{x.hit}</span>}
      </span>
      <p className="ch-leyenda"><span className="yo">{x.you}</span><span className="tu">{otro}</span>{extra}</p>
      <div className="ch-dicho" role="status">
        {dicho && (c.i == null ? <><H className="ch-t">{x.none}</H><p className="muted">{x.noneSub}</p></> : <>
          <p className="ch-k">{x.clash}</p>
          <H className="ch-t">{v.canciones[c.i]}</H>
          <p className="sr-only">{x.vs(v.canciones[c.i], f1(mias[c.i]), otro, f1(otras[c.i]))}</p>
          <p className="ch-duo" aria-hidden="true"><span><small>{x.you}</small><b>{f1(mias[c.i])}</b></span><i /><span><small>{otro}</small><b>{f1(otras[c.i])}</b></span></p>
          {!una && <p>{clavado && <b>{x.hit}. {x.hitSub} </b>}{x.agree(c.coinciden, c.comunes)}</p>}
          {fallo && <p className="muted">{x.miss(v.canciones[r.apuesta!], x.points(f1(Math.abs(mias[r.apuesta!]! - otras[r.apuesta!]!)).replace(/[.,]0$/, "")))}</p>}
        </>)}
      </div>
      <div className="ch-resto">
        <Frases v={v} r={r} otro={otro} onVista={onVista} />
        {c.i != null && <button type="button" className="btn primary ch-compartir" onClick={() => setTarjeta(true)}>{x.card}</button>}
        {!una && <details className="ch-todas"><summary>{x.all}</summary>
          <table><thead><tr><td /><th scope="col">{x.you}</th><th scope="col">{otro}</th></tr></thead>
            <tbody>{v.canciones.map((s, i) => <tr key={i} className={i === c.i ? "choca" : undefined}><th scope="row">{s}</th><td className={`s-${cls(mias[i])}`}>{f1(mias[i])}</td>
              <td className={`s-${cls(otras[i])}`}>{(emisor ? otras[i] : mias[i]) == null ? <small>{emisor ? "–" : x.stillClosed}</small> : f1(otras[i])}</td></tr>)}</tbody></table>
        </details>}
        {!emisor && <Turno x={x} />}
      </div>
      {tarjeta && c.i != null && <TarjetaChoque v={v} r={r} mias={mias} otras={otras} otro={otro} i={c.i} onClose={() => setTarjeta(false)} />}
    </div>
  );
}

const Turno = ({ x }: { x: ReturnType<typeof useT>["t"]["destape"] }) => (
  <Link href="/buscar" className="ch-turno"><b>{x.yourTurn}</b><small>{x.yourTurnSub}</small></Link>
);

function Frases({ v, r, otro, onVista }: { v: Vista; r: Respuesta; otro: string; onVista: (v: Vista | null) => void }) {
  const { t } = useT(), x = t.destape, emisor = v.soy === "emisor";
  const [texto, setTexto] = useState(""), [va, setVa] = useState(false);
  const mia = emisor ? r.replica : r.defensa, suya = emisor ? r.defensa : r.replica;
  const campo = useRef<HTMLTextAreaElement>(null);
  const hace = async (p: ReturnType<typeof escribe> | ReturnType<typeof borra>, bien?: string) => {
    setVa(true); const res = await intenta<{ ok: true; vista: Vista | null } | { ok: false; error: string }>(p, t.errors.offline); setVa(false);
    if (!res.ok) { aviso(res.error, { fallo: true }); return; }
    setTexto(""); if (bien) aviso(bien); onVista(res.vista);
  };
  const Frase = ({ f, propia }: { f: Texto; propia: boolean }) => (
    <figure className={`ch-frase ${propia ? "propia" : ""}`}>
      <figcaption>{propia ? x.mine : x.said(otro)}</figcaption>
      {f.texto == null ? <p className="muted">{x.hidden}</p> : <blockquote>{f.texto}</blockquote>}
      {propia ? <button type="button" className="linkbtn" disabled={va} onClick={() => hace(borra(v.codigo, "texto", f.id), x.removed)}>{x.remove}</button>
        : f.texto != null && v.conCuenta && <ReportButton type="sobre" id={f.id} />}
    </figure>
  );
  const titulo = emisor ? x.replyTo(otro) : x.defend;
  return (
    <section className="ch-frases" aria-label={titulo}>
      {!emisor && mia && <Frase f={mia} propia />}
      {suya && <Frase f={suya} propia={false} />}
      {emisor && mia && <Frase f={mia} propia />}
      {!mia && <form onSubmit={(e) => { e.preventDefault(); if (!texto.trim()) { campo.current?.focus(); return; } hace(escribe(v.codigo, r.id, texto)); }}>
        <label htmlFor={`d-${r.id}`}><b>{titulo}</b><small>{x.defendSub(otro)}</small></label>
        <textarea id={`d-${r.id}`} ref={campo} rows={2} maxLength={MAX_FRASE} value={texto} placeholder={emisor ? undefined : x.defendPh} onChange={(e) => setTexto(e.target.value)} />
        <span className="ch-pie"><small>{x.defendTerms} <Link href="/terminos">{x.terms}</Link></small><button className="btn" disabled={va}>{x.defendSend}</button></span>
      </form>}
    </section>
  );
}
