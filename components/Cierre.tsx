"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { cls, f1 as fmt1 } from "@/lib/format";
import { leeCurva, pasoMs } from "@/lib/cierre";
import { conSonido, golpe, papel, ponSonido, quieto, toca, vibra } from "@/lib/tonos";
import { track } from "./Analytics";
import { Balda, useLomos } from "./Balda";
import { Funda, type DiscoCerrado } from "./Funda";
import { creaSobre } from "@/app/s/acciones";
import { useT } from "./I18n";
import { intenta } from "./alMomento";
import { Faja, useEnviar } from "./sobre/comun";
import { Cambio } from "./Oficio";
import { useVentana } from "./ventana";

type Fase = "notas" | "giro" | "listo" | "balda" | "sobre";
type Vuelo = { x: number; y: number; dx: number; dy: number };
const REPOSO = 38; // grados: se ve la funda y también el lomo

const Altavoz = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9.500h3.500L12 5.500v13l-4.5-4H4z" /><path d="M15.5 9a4 4 0 0 1 0 6M18 6.500a7.5 7.5 0 0 1 0 11" /></svg>;
const Mudo = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9.500h3.500L12 5.500v13l-4.5-4H4z" /><path d="m16 9.5 5 5m0-5-5 5" /></svg>;
export function BotonSonido({ alPoner }: { alPoner?: () => void }) {
  const { t } = useT();
  const [on, setOn] = useState(false);
  useEffect(() => setOn(conSonido()), []);
  return <button type="button" className="ci-icono" aria-pressed={on} aria-label={on ? t.destape.soundOff : t.destape.soundOn} title={on ? t.destape.soundOff : t.destape.soundOn}
    onClick={() => { ponSonido(!on); setOn(!on); if (!on) alPoner?.(); }}><Cambio on={on} si={<Altavoz />} no={<Mudo />} /></button>;
}

/**
 * El cierre: las notas saltan de la lista a la funda, se hacen curva, la funda gira y enseña su lomo.
 * Es el final de quien puntúa a solas. Desde ahí se guarda o se manda.
 */
export function Cierre({ d, media, titulos, loggedIn, onClose, onShare, sobres, aMandar = false }: {
  d: DiscoCerrado; media: number | null; titulos: string[]; loggedIn: boolean; onClose: () => void; onShare: () => void;
  /** ¿Se pueden mandar sobres? Sin ellos, la segunda salida es compartir la curva. `aMandar`: abrir ya en ese paso. */
  sobres: boolean; aMandar?: boolean;
}) {
  const { t, lang } = useT(), x = t.destape;
  const f1 = (v: number) => fmt1(v, lang);
  const box = useVentana<HTMLDivElement>(onClose);
  const lomos = useLomos(loggedIn, d.id);
  const [fase, setFase] = useState<Fase>(() => (aMandar ? "sobre" : quieto() ? "listo" : "notas"));
  const [vuelos, setVuelos] = useState<Vuelo[]>([]);
  const [posado, setPosado] = useState(false);
  const escena = useRef<HTMLDivElement>(null), sitio = useRef<HTMLSpanElement>(null), salidas = useRef<HTMLDivElement>(null);
  const notas = useMemo(() => d.notas.map((v) => v ?? 0), [d.notas]);
  const paso = pasoMs(notas.length), lee = useMemo(() => leeCurva(notas), [notas]);

  // Cada nota sale de su sitio en la lista (o del borde, si no se ve) y aterriza donde nacerá su barra
  useLayoutEffect(() => {
    if (fase !== "notas") return;
    const barras = Array.from(escena.current?.querySelectorAll<HTMLElement>(".fd-frente .bs i") ?? []);
    setVuelos(barras.map((b, i) => {
      const a = b.getBoundingClientRect(), o = document.querySelector(`#pista-${i} output`)?.getBoundingClientRect();
      const y0 = Math.min(innerHeight + 40, Math.max(-40, o ? o.top + o.height / 2 : innerHeight + 40)), x0 = o ? o.left + o.width / 2 : innerWidth / 2;
      const x1 = a.left + a.width / 2, y1 = a.bottom;
      return { x: x1, y: y1, dx: x0 - x1, dy: y0 - y1 };
    }));
  }, []);

  const melodia = useCallback(() => notas.forEach((v, i) => toca(v, (i * paso) / 1000)), [notas, paso]);
  const relojes = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    if (fase !== "notas") return;
    const llega = 520, fin = llega + notas.length * paso;
    relojes.current = [
      ...notas.map((v, i) => setTimeout(() => { toca(v); if (notas.length <= 24 || i % 3 === 0) vibra(5); }, llega + i * paso)),
      setTimeout(() => { setFase("giro"); papel(0.35, 0.12, 1500); }, fin + 360),
      setTimeout(() => { golpe(0.3); vibra([14, 30, 22]); setFase("listo"); }, fin + 1250),
    ];
    return () => relojes.current.forEach(clearTimeout);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const salta = () => { if (fase === "notas" || fase === "giro") { relojes.current.forEach(clearTimeout); setFase("listo"); } };
  // Al terminar, el teclado se encuentra las dos salidas
  useEffect(() => { if (fase === "listo" || (fase === "balda" && posado)) salidas.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true }); }, [fase, posado]);

  // La funda se puede girar con el dedo, como un disco en la mano; al soltarla vuelve
  const mano = useRef<{ x: number; fd: HTMLElement } | null>(null);
  const coge = (e: React.PointerEvent) => { if (fase !== "listo") return; const fd = escena.current?.querySelector<HTMLElement>(".fd"); if (!fd) return; mano.current = { x: e.clientX, fd }; fd.dataset.mano = ""; e.currentTarget.setPointerCapture(e.pointerId); };
  const gira = (e: React.PointerEvent) => { const m = mano.current; if (!m) return; const g = REPOSO + (e.clientX - m.x) * 0.45, tope = Math.min(90, Math.max(0, g)); m.fd.style.setProperty("--g", String(tope + (g - tope) * 0.12)); };
  const suelta = () => { const m = mano.current; if (!m) return; mano.current = null; delete m.fd.dataset.mano; m.fd.style.removeProperty("--g"); };

  // Guardar: la funda se pone de canto y baja a su hueco de la balda. Es el mismo lomo que se queda allí
  const guarda = () => { setFase("balda"); track("shelf", { album: d.id }); };
  useLayoutEffect(() => {
    if (fase !== "balda") return;
    const cae = () => { setPosado(true); golpe(); vibra(24); };
    const fd = escena.current?.querySelector<HTMLElement>(".fd"), s = sitio.current;
    if (!fd || !s || quieto()) { setPosado(true); return; }
    const a = fd.getBoundingClientRect(), b = s.getBoundingClientRect(), lado = fd.offsetWidth;
    fd.style.setProperty("--tx", `${b.left + b.width / 2 - (a.left + a.width / 2)}px`);
    fd.style.setProperty("--ty", `${b.top + b.height / 2 - (a.top + a.height / 2)}px`);
    fd.style.setProperty("--ts", String(b.height / (lado * (4 / 3.5)))); // 4/3,5: lo que agranda la perspectiva al canto
    const id = setTimeout(cae, 960);
    return () => clearTimeout(id);
  }, [fase]);

  // Mandar: la faja envuelve la funda y tapa la curva. El sobre se crea en el servidor con las notas que hay guardadas
  const [codigo, setCodigo] = useState<string | null>(null), [error, setError] = useState("");
  const cierra = useCallback(async () => {
    setError("");
    const r = await intenta(creaSobre(d.id), t.errors.offline);
    if (!r.ok) { setError(r.error); return; }
    setCodigo(r.codigo); papel(0.3, 0.3, 900); vibra(18);
  }, [d.id, t]);
  const { envia, copia } = useEnviar(codigo ?? "", d.title, d.notas.length);
  const mandar = () => { setPosado(false); setFase("sobre"); };
  useEffect(() => { if (fase === "sobre" && loggedIn && !codigo) cierra(); }, [fase]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (codigo || error) salidas.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true }); }, [codigo, error]);

  const van = (lomos?.length ?? 0) + 1;
  return (
    <div className={`cierre f-${fase} ${posado ? "posado" : ""}`} ref={box} role="dialog" aria-modal="true" aria-labelledby="ci-t" style={{ "--paso": `${paso}ms` } as CSSProperties} onClick={salta}>
      <div className="ci-alto">
        <button type="button" className="ci-icono" onClick={onClose} aria-label={x.close}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
        <span className="ci-k">{fase === "balda" ? x.shelf : fase === "sobre" && codigo ? x.sealed : x.kicker}</span>
        <BotonSonido alPoner={() => { if (fase !== "notas") melodia(); }} />
      </div>
      <div className="ci-escena" ref={escena} onPointerDown={coge} onPointerMove={gira} onPointerUp={suelta} onPointerCancel={suelta}>
        {fase === "balda" && <Balda lomos={lomos ?? []} nuevo={d} hueco={!posado} sitio={sitio} />}
        {!posado && <Funda d={d} media={media}>{codigo && fase === "sobre" && <Faja kicker={x.kicker} lema={x.guessTitle} />}</Funda>}
      </div>
      {fase === "notas" && <div className="ci-vuelos" aria-hidden="true">
        {vuelos.map((v, i) => <span key={i} style={{ left: v.x, top: v.y, "--dx": `${v.dx}px`, "--dy": `${v.dy}px`, "--i": i } as CSSProperties}><i className={`s-${cls(notas[i])}`}>{f1(notas[i])}</i></span>)}
      </div>}
      <div className="ci-pie">
        <div className="ci-txt" key={fase === "balda" ? "b" : fase === "sobre" ? `s${codigo ?? ""}` : "a"}>
          {fase === "sobre" ? (
            !loggedIn ? <><h2 id="ci-t">{x.needAccount}</h2><p>{x.needAccountSub}</p></>
              : <><h2 id="ci-t" role="status">{codigo ? x.sealed : error || x.sealing}</h2>{codigo && <><p>{x.sealedSub}</p><p className="ci-poco">{x.honest}</p></>}</>
          ) : fase === "balda" ? <>
            <h2 id="ci-t">{x.kept}</h2>
            <p>{van === 1 ? x.keptOne : x.keptN(van)}</p>
            {!loggedIn && <p className="ci-poco">{x.keptGuest} <Link className="linkbtn" href={`/entrar?next=/album/${d.id}`}>{x.keptGuestCta}</Link></p>}
          </> : <>
            <h2 id="ci-t">{lee ? x.forma[lee.forma] : x.closed}</h2>
            {lee?.sinSaltos && <p>{x.noSkips(f1(lee.suelo))}</p>}
            {lee && lee.forma !== "una" && lee.forma !== "llana" && <dl className="ci-datos">
              <div><dt>{x.peak}</dt><dd><span>{titulos[lee.cima]}</span> <b>{f1(notas[lee.cima])}</b></dd></div>
              <div><dt>{x.low}</dt><dd><span>{titulos[lee.valle]}</span> <b>{f1(notas[lee.valle])}</b></dd></div>
            </dl>}
          </>}
        </div>
        <div className="ci-salidas" ref={salidas} onClick={(e) => e.stopPropagation()}>
          {fase === "sobre" ? <>
            {!loggedIn ? <Link className="btn primary" href={`/entrar?next=/album/${d.id}`}>{x.needAccountCta}</Link>
              : codigo ? <button type="button" className="btn primary" onClick={envia}>{x.sendLink}</button>
              : <button type="button" className="btn primary" disabled={!error} onClick={cierra}>{x.retry}</button>}
            {codigo ? <button type="button" className="btn" onClick={copia}>{x.copy}</button> : <button type="button" className="btn" onClick={() => setFase("listo")}>{x.back}</button>}
          </> : fase === "balda" ? <>
            <button type="button" className="btn primary" onClick={onClose}>{x.done}</button>
            <button type="button" className="btn" onClick={sobres ? mandar : onShare}>{sobres ? x.send : x.shareCurve}</button>
          </> : <>
            <button type="button" className="ci-salida" onClick={guarda}><b>{x.keep}</b><small>{x.keepSub}</small></button>
            <button type="button" className="ci-salida" onClick={sobres ? mandar : onShare}><b>{sobres ? x.send : x.shareCurve}</b><small>{sobres ? x.sendSub : x.shareSub}</small></button>
          </>}
        </div>
        {fase === "sobre" ? codigo && <Link className="linkbtn ci-mas" href={`/s/${codigo}`}>{x.seeEnvelope}</Link>
          : sobres && fase !== "balda" && <button type="button" className="linkbtn ci-mas" onClick={(e) => { e.stopPropagation(); onShare(); }}>{x.shareCurve}</button>}
      </div>
    </div>
  );
}
