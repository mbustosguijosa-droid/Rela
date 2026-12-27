"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { saveRating } from "@/app/actions";
import { contesta } from "@/app/s/acciones";
import { MAX_MOTE, minimo, type Nota } from "@/lib/choque";
import { cls, f1 as fmt1 } from "@/lib/format";
import type { Vista } from "@/lib/sobres";
import { golpe, papel, quieto, vibra } from "@/lib/tonos";
import { track } from "../Analytics";
import { Avatar } from "../Avatar";
import { aviso } from "../Avisos";
import { BotonSonido } from "../Cierre";
import { useT } from "../I18n";
import { ScoreStrip } from "../ScoreStrip";
import { intenta } from "../alMomento";
import { Choque } from "./Choque";
import { Faja, FundaCerrada } from "./comun";

type Fuera = Extract<Vista, { soy: "fuera" }>;
type Dentro = Extract<Vista, { soy: "dentro" }>;
type Paso = "portada" | "luego" | "notas" | "apuesta" | "rasga";

/** Lo que ve quien recibe el sobre, de la funda cerrada al choque. Las notas del otro no están aquí hasta que se contesta. */
export function Sobre({ v0 }: { v0: Fuera | Dentro }) {
  const { t, lang } = useT(), x = t.destape;
  const [v, setV] = useState<Fuera | Dentro>(v0);
  const [paso, setPaso] = useState<Paso>("portada");
  const [notas, setNotas] = useState<Nota[]>(() => (v0.soy === "fuera" && v0.previas) || v0.canciones.map(() => null));
  const [apuesta, setApuesta] = useState<number | null>(null);
  const [mote, setMote] = useState("");
  const [llega, setLlega] = useState<Dentro | null>(null); // ya contestado, a falta de rasgar
  const [va, setVa] = useState(false), [error, setError] = useState(""), [recien, setRecien] = useState(false), [guardadas, setGuardadas] = useState(false);
  const clave = `rela:sobre:${v.codigo}`, n = v.canciones.length, puestas = notas.filter((y) => y != null).length, faltan = minimo(n) - puestas;
  const arriba = useRef<HTMLDivElement>(null), primero = useRef(true);

  // Lo que llevabas puesto sigue aquí si cierras o se corta la red
  useEffect(() => {
    if (v0.soy !== "fuera") return;
    try { const b = JSON.parse(localStorage.getItem(clave) ?? "null") as Nota[] | null; if (Array.isArray(b) && b.length === n) setNotas(b.map((y) => (typeof y === "number" && y >= 1 && y <= 10 ? y : null))); } catch {}
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const pon = (i: number, y: Nota) => setNotas((a) => { const b = a.map((z, k) => (k === i ? y : z)); try { localStorage.setItem(clave, JSON.stringify(b)); } catch {} return b; });
  const ve = (p: Paso) => { setError(""); setPaso(p); };
  useEffect(() => { if (primero.current) { primero.current = false; return; } window.scrollTo({ top: 0 }); arriba.current?.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true }); }, [paso]);

  const manda = async (ciego: boolean) => {
    setVa(true); setError("");
    const r = await intenta(contesta(v.codigo, ciego ? "ciego" : { notas, apuesta, mote }), x.offline); setVa(false);
    if (!r.ok) { setError(r.error); return; }
    if (r.vista.soy !== "dentro") return;
    try {
      localStorage.removeItem(clave);
      // Sin cuenta, sus notas quedan como cualquier otro disco puntuado aquí: al entrar se le ofrece llevárselas
      const k = `rela:rating:${v.discoId}`;
      if (!ciego && !v.conCuenta && v.discoId && !localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ tracks: Object.fromEntries(notas.flatMap((y, i) => (y == null ? [] : [[i, y]]))), overall: null, fav: null, listened: true, liked: false, at: Date.now() }));
    } catch {}
    track("envelope_answered", { blind: ciego });
    if (r.vista.respuesta.ciego) { setV(r.vista); return; }
    setLlega(r.vista); ve("rasga");
  };

  if (v.soy === "dentro") return (
    <div className="sb">
      <Choque extra={<BotonSonido />} v={v} r={v.respuesta} anima={recien} onVista={(y) => { if (y?.soy === "dentro") setV(y); }} />
      {!v.respuesta.ciego && <div className="sb-cuenta">
        {v.conCuenta ? recien && v.discoId && !guardadas && <button type="button" className="btn" onClick={async () => {
          const r = await intenta(saveRating(v.discoId!, { tracks: Object.fromEntries(v.respuesta.notas.flatMap((y, i) => (y == null ? [] : [[i, y]]))) }), t.errors.offline);
          if (r.ok) setGuardadas(true); aviso(r.ok ? x.savedMine : r.error, { fallo: !r.ok });
        }}>{x.saveMine}</button>
          : <Link className="linkbtn" href={`/entrar?next=/s/${v.codigo}`}>{x.keepGuest}</Link>}
      </div>}
    </div>
  );

  const funda = { semilla: v.semilla, titulo: v.titulo, artista: v.artista };
  return (
    <div className={`sb p-${paso}`} ref={arriba}>
      {paso === "portada" && <>
        <p className="sb-de"><Avatar p={{ name: v.de.nombre, avatar_url: v.de.avatar, accent: v.de.acento }} size={44} /></p>
        <h1 tabIndex={-1}>{x.sends(v.de.nombre)}</h1>
        <FundaCerrada {...funda} />
        <p className="sb-sub"><b>{v.titulo}</b>, {v.artista}. {x.songs(n)}.<br />{x.inside(v.de.nombre)}</p>
        <div className="sb-dos">
          <button type="button" className="ci-salida" onClick={() => { track("envelope_opened"); ve("notas"); }}><b>{x.know}</b><small>{x.knowSub}</small></button>
          <button type="button" className="ci-salida" onClick={() => ve("luego")}><b>{x.notYet}</b><small>{x.notYetSub}</small></button>
        </div>
      </>}

      {paso === "luego" && <>
        <h1 tabIndex={-1}>{x.listenTitle}</h1>
        <FundaCerrada {...funda} clase="chica" />
        <p className="sb-sub">{x.listenSub}</p>
        <div className="sb-col">
          <a className="btn" href={`https://open.spotify.com/search/${encodeURIComponent(`${v.artista} ${v.titulo}`)}`} target="_blank" rel="noopener noreferrer">{x.listenOn("Spotify")}</a>
          <a className="btn" href={`https://music.apple.com/search?term=${encodeURIComponent(`${v.artista} ${v.titulo}`)}`} target="_blank" rel="noopener noreferrer">{x.listenOn("Apple Music")}</a>
          <button type="button" className="btn primary" onClick={() => ve("notas")}>{x.imBack}</button>
          <details className="sb-ciego"><summary>{x.openBlind}</summary><p>{x.openBlindAsk}</p><button type="button" className="btn" disabled={va} onClick={() => manda(true)}>{va ? x.opening : x.openBlindYes}</button></details>
        </div>
      </>}

      {paso === "notas" && <>
        <button type="button" className="linkbtn sb-atras" onClick={() => ve("portada")}>{x.back}</button>
        <h1 tabIndex={-1}>{x.yours}</h1>
        <p className="sb-sub">{v.soy === "fuera" && v.previas ? x.already : x.yoursSub}</p>
        <ol className="sb-pistas">{v.canciones.map((s, i) => (
          <li key={i}><span className="sb-n">{i + 1}</span><span className="sb-s">{s}</span><output className={`score s-${cls(notas[i])}`}>{fmt1(notas[i], lang)}</output>
            <ScoreStrip value={notas[i]} onChange={(y) => pon(i, y)} label={t.rater.scoreOf(s)} hint={t.rater.tapToRate} clearLabel={t.rater.clearScore} /></li>
        ))}</ol>
        {faltan <= 0 && puestas < n && <p className="sb-sub">{x.partNote}</p>}
        <div className="sb-barra">
          <span><b>{x.progress(puestas, n)}</b>{faltan > 0 && <small>{x.half(faltan)}</small>}</span>
          <button type="button" className="btn primary" disabled={faltan > 0} onClick={() => ve("apuesta")}>{puestas < n && faltan <= 0 ? x.finishPart(puestas) : x.finish}</button>
        </div>
      </>}

      {paso === "apuesta" && <form onSubmit={(e) => { e.preventDefault(); manda(false); }}>
        <button type="button" className="linkbtn sb-atras" onClick={() => ve("notas")}>{x.back}</button>
        {n > 1 ? <>
          <h1 tabIndex={-1}>{x.guessTitle}</h1>
          <p className="sb-sub">{x.guessSub(v.de.nombre)}</p>
          <div className="sb-apuesta" role="radiogroup" aria-label={x.guessTitle}>
            {v.canciones.map((s, i) => notas[i] != null && <label key={i}><input type="radio" name="apuesta" checked={apuesta === i} onChange={() => { setApuesta(i); vibra(6); }} /><span>{s}</span></label>)}
          </div>
        </> : <h1 tabIndex={-1}>{x.tearTitle}</h1>}
        {!v.conCuenta && <label className="sb-mote"><b>{x.nick}</b><input type="text" value={mote} maxLength={MAX_MOTE} placeholder={x.nickPh} autoComplete="off" onChange={(e) => setMote(e.target.value)} /><small>{x.nickHint}</small></label>}
        {error && <p className="sb-error" role="alert">{error}</p>}
        <div className="sb-barra sola"><button className="btn primary" disabled={va}>{va ? x.opening : error ? x.retry : n > 1 && apuesta == null ? x.guessSkip : x.ready}</button></div>
      </form>}
      {paso === "luego" && error && <p className="sb-error" role="alert">{error}</p>}

      {paso === "rasga" && llega && <><div className="sb-son"><BotonSonido /></div>
        <h1 tabIndex={-1}>{x.tearTitle}</h1><p className="sb-sub">{x.tearSub}</p>
        <Rasga {...funda} onAbre={() => { setRecien(true); setV(llega); window.scrollTo({ top: 0 }); }} />
      </>}
    </div>
  );
}

/** El precinto: la tirilla se despega con el dedo de izquierda a derecha. Pasada la mitad larga, o con un tirón, se va sola. El botón hace lo mismo. */
function Rasga({ semilla, titulo, artista, onAbre }: { semilla: number; titulo: string; artista: string; onAbre: () => void }) {
  const { t } = useT(), x = t.destape;
  const tira = useRef<HTMLSpanElement>(null), d = useRef<{ x: number; t: number; v: number; ult: number } | null>(null);
  const [fin, setFin] = useState(false), abierto = useRef(false);
  const pon = (p: number) => tira.current?.style.setProperty("--p", String(p));
  const acaba = () => {
    if (abierto.current) return; abierto.current = true;
    const lento = !quieto(); tira.current?.classList.add("suelta"); pon(1); papel(0.42, 0.5, 2300); vibra([10, 20, 10, 20, 40]);
    setTimeout(() => { setFin(true); golpe(0.45); }, lento ? 260 : 0); setTimeout(onAbre, lento ? 900 : 0);
  };
  const baja = (e: React.PointerEvent) => { if (abierto.current) return; e.currentTarget.setPointerCapture(e.pointerId); d.current = { x: e.clientX, t: e.timeStamp, v: 0, ult: 0 }; tira.current?.classList.remove("suelta"); };
  const mueve = (e: React.PointerEvent) => {
    const k = d.current; if (!k || abierto.current) return;
    const w = tira.current!.offsetWidth, p = Math.min(1, Math.max(0, (e.clientX - k.x) / (w * 0.86)));
    k.v = (p - k.ult) / Math.max(1, e.timeStamp - k.t); k.t = e.timeStamp;
    if (Math.floor(p * 14) > Math.floor(k.ult * 14)) { papel(0.05, 0.18, 1900 + p * 900); vibra(4); } // cada diente de la tirilla
    k.ult = p; pon(p); if (p > 0.97) acaba();
  };
  const suelta = () => { const k = d.current; d.current = null; if (!k || abierto.current) return; if (k.ult > 0.6 || k.v > 0.0022) acaba(); else { tira.current!.classList.add("suelta"); pon(0); } };
  return <>
    <FundaCerrada semilla={semilla} titulo={titulo} artista={artista} clase={fin ? "abriendo" : ""}>
      <Faja kicker={x.kicker} lema={x.guessTitle}>
        <span className="faja-tira viva" ref={tira} onPointerDown={baja} onPointerMove={mueve} onPointerUp={suelta} onPointerCancel={suelta} aria-hidden="true">
          <span className="ft-ve"><span className="ft-papel" /></span><span className="ft-rizo" />
        </span>
      </Faja>
    </FundaCerrada>
    <button type="button" className="btn primary sb-rasgar" onClick={acaba}>{x.tear}</button>
  </>;
}
