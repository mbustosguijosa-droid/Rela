"use client";

import { PreviewButton } from "./Preview";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { saveRating, setLoop, toggleTop4 } from "@/app/actions";
import { cls, f1 as fmt1 } from "@/lib/format";
import { cambiosDe, juntaCambios, type Cambios, type Notas } from "@/lib/notas";
import { trackOnce } from "./Analytics";
import { useT } from "./I18n";
import { Cambio, Hecho, Rueda } from "./Oficio";
import { aviso } from "./Avisos";
import { intenta, useAlMomento } from "./alMomento";
import { ShareRating } from "./ShareRating";
import { AlbumCurve, ScoreStrip } from "./ScoreStrip";
import { Cierre } from "./Cierre";
import { Lomo, type DiscoCerrado } from "./Funda";
import { leeCurva } from "@/lib/cierre";
import { quieto } from "@/lib/tonos";

export type RatingState = Notas;
/** Lo que se guarda en el navegador sin cuenta: las notas y lo justo para enseñar el disco en la portada. */
export type SavedRating = RatingState & { at?: number; card?: { title: string; artist: string; cover: string; total: number } };
const empty: RatingState = { tracks: {}, overall: null, fav: null, listened: false, liked: false };
const pct = (v: number) => `${((v - 1) / 9) * 100}%`;

type Props = {
  albumId: number;
  tracks: { id: number; title: string; preview?: string | null }[];
  links: { spotify: string; deezer: string; genius: string; trackGenius: string[] };
  initial: RatingState | null;
  loggedIn: boolean;
  sobres: boolean; // ¿está lista la base de datos para mandar discos cerrados?
  inTop4: boolean;
  inLoop: boolean;
  album: { title: string; artist: string; year: string; cover: string };
  viewer: { handle: string; name: string; avatar_url: string | null; accent: string } | null;
  children?: React.ReactNode; // contenido extra de la columna principal (reseñas, amigos…)
  focus?: string; // canción que vienes de escuchar: se resalta y se lleva a la vista
};

const norm = (s: string) => s.toLowerCase().replace(/\s*[\(\[].*?[\)\]]/g, "").replace(/\s+-\s+.*$/, "").replace(/[^\p{L}\p{N}]+/gu, "");

export function TrackRater({ albumId, tracks, links, initial, loggedIn, sobres, inTop4, inLoop, album, viewer, children, focus }: Props) {
  const { t, lang } = useT();
  const f1 = (x: number | null | undefined) => fmt1(x, lang);
  const key = `rela:rating:${albumId}`;
  const [r, setR] = useState<RatingState>(initial ?? empty);
  const [status, setStatus] = useState<"" | "saving" | "saved" | "error">("");
  // Responden al tocar; si el servidor dice que no, vuelven a lo que hay guardado y se explica por qué
  const [top4, setTop4] = useAlMomento(inTop4, () => toggleTop4(albumId), (v) => aviso(v ? t.rater.addedTop4 : t.rater.removedTop4));
  const [sharing, setSharing] = useState(false);
  const [loop, setLoopState] = useAlMomento(inLoop, (v) => setLoop(v ? albumId : null), (v) => aviso(v ? t.rater.addedLoop : t.rater.removedLoop));
  const [touched, setTouched] = useState(-1); // última canción tocada: su nota da un pequeño salto
  const [cierre, setCierre] = useState<false | true | "mandar">(false); // el momento final: ventana del disco cerrado
  const dirty = useRef(false);
  const myRef = useRef<HTMLDivElement>(null);
  const [panelSeen, setPanelSeen] = useState(false); // el panel «Tu nota» está a la vista o ya lo has pasado: la barra fija sobra
  useEffect(() => {
    // Con un salto de scroll el panel puede pasar de «debajo» a «encima» sin cruzar la pantalla: se mide en cada scroll
    let raf = 0;
    const check = () => { raf = 0; const el = myRef.current; if (el) setPanelSeen(el.getBoundingClientRect().top < window.innerHeight * 0.85); };
    const on = () => { if (!raf) raf = requestAnimationFrame(check); };
    check(); addEventListener("scroll", on, { passive: true }); addEventListener("resize", on);
    return () => { removeEventListener("scroll", on); removeEventListener("resize", on); if (raf) cancelAnimationFrame(raf); };
  }, []);
  const focusIdx = focus ? tracks.findIndex((x) => norm(x.title) === norm(focus) || (norm(focus).length > 3 && norm(x.title).startsWith(norm(focus)))) : -1;
  useEffect(() => {
    if (focusIdx < 0) return;
    const el = document.getElementById(`pista-${focusIdx}`);
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [focusIdx]);

  // Sin sesión: se guarda en el navegador
  useEffect(() => {
    if (loggedIn) return;
    const lee = () => {
      try { const v = localStorage.getItem(key); if (v) { const { tracks, overall, fav, listened, liked } = { ...empty, ...JSON.parse(v) } as SavedRating; setR({ tracks, overall, fav, listened, liked }); } } catch {}
    };
    lee();
    // Otra pestaña con el mismo disco: las notas de una aparecen en la otra, y así ninguna pisa a la otra
    const on = (e: StorageEvent) => { if (e.key === key) { dirty.current = false; lee(); } };
    addEventListener("storage", on);
    return () => removeEventListener("storage", on);
  }, [key, loggedIn]);

  // Con sesión: guardado automático en la cuenta (agrupa cambios seguidos). Lo que no se ha podido guardar
  // se queda pendiente y se vuelve a intentar con el siguiente cambio, al volver la conexión o al salir.
  const pendiente = useRef<Cambios | null>(null);
  const visto = useRef(r); // hasta dónde se han apuntado los cambios
  const enCurso = useRef(false); // va una petición detrás de otra: si no, un reintento podría pisar algo más nuevo
  const sinRed = t.rater.saveError;
  const guarda = useCallback(async () => {
    if (enCurso.current) return;
    enCurso.current = true;
    let va: Cambios | null;
    while ((va = pendiente.current)) {
      pendiente.current = null;
      const res = await intenta(saveRating(albumId, va), sinRed);
      if (res.ok) { setStatus(pendiente.current ? "saving" : "saved"); continue; }
      aviso(res.error, { fallo: true }); setStatus("error");
      if (!("parcial" in res)) { pendiente.current = juntaCambios(va, pendiente.current); break; }
    }
    enCurso.current = false;
  }, [albumId, sinRed]);
  useEffect(() => {
    if (!dirty.current) return;
    if (!loggedIn) { try { const saved: SavedRating = { ...r, at: Date.now(), card: { title: album.title, artist: album.artist, cover: album.cover, total: tracks.length } }; localStorage.setItem(key, JSON.stringify(saved)); } catch {} return; }
    setStatus("saving");
    pendiente.current = juntaCambios(pendiente.current, cambiosDe(visto.current, r)); visto.current = r;
    const id = setTimeout(guarda, 700);
    return () => clearTimeout(id);
  }, [r, albumId, key, loggedIn, guarda]);
  // Si puntúas y te vas enseguida, la última nota se guarda igual
  useEffect(() => {
    const ya = () => { if (document.hidden) void guarda(); };
    document.addEventListener("visibilitychange", ya); addEventListener("online", guarda);
    return () => { document.removeEventListener("visibilitychange", ya); removeEventListener("online", guarda); void guarda(); };
  }, [guarda]);

  const update = (fn: (x: RatingState) => RatingState) => { dirty.current = true; setR(fn); };
  const vals = Object.values(r.tracks);
  const rated = vals.length, many = tracks.length > 1;
  // Regla del pico y el final: al poner la última nota, el disco se cierra. Se espera a que levantes el dedo y dejes de
  // ajustar; pasa una vez, y luego está el botón. Con una sola canción no se abre solo: la nota se acaba de poner.
  const complete = rated >= tracks.length;
  const wasComplete = useRef(complete), porCerrar = useRef(false);
  useEffect(() => {
    if (complete && !wasComplete.current && dirty.current) { trackOnce("album_done", albumId); porCerrar.current = many; }
    if (!complete) porCerrar.current = false;
    wasComplete.current = complete;
    if (!porCerrar.current) return;
    let dedo = false, id = 0;
    const cierra = () => { clearTimeout(id); id = window.setTimeout(() => { if (dedo) return; porCerrar.current = false; setCierre(true); }, 900); };
    const baja = () => { dedo = true; clearTimeout(id); }, sube = () => { dedo = false; cierra(); };
    addEventListener("pointerdown", baja); addEventListener("pointerup", sube); addEventListener("pointercancel", sube); cierra();
    return () => { clearTimeout(id); removeEventListener("pointerdown", baja); removeEventListener("pointerup", sube); removeEventListener("pointercancel", sube); };
  }, [complete, r.tracks, many, albumId]);
  // Primera nota de este disco (de una canción o la final): solo si la acaba de poner la persona
  const hasScore = rated > 0 || r.overall != null, hadScore = useRef(hasScore);
  useEffect(() => {
    if (hasScore && !hadScore.current && dirty.current) trackOnce("first_score", albumId);
    hadScore.current = hasScore;
  }, [hasScore, albumId]);
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  const score = r.overall ?? avg;

  const cerrado: DiscoCerrado | null = complete ? { id: albumId, title: album.title, artist: album.artist, notas: tracks.map((_, i) => r.tracks[i] ?? null), nota: f1(score) } : null;
  const forma = cerrado && leeCurva(cerrado.notas.map((v) => v ?? 0))?.forma;
  const siguiente = complete ? -1 : tracks.findIndex((_, i) => r.tracks[i] == null);
  const irA = (i: number) => {
    const el = document.getElementById(`pista-${i}`);
    el?.scrollIntoView({ block: "center", behavior: quieto() ? "auto" : "smooth" });
    el?.querySelector<HTMLElement>('[role="slider"]')?.focus({ preventScroll: true });
  };
  const flash = aviso;

  return (
    <div className="album-body">
      <div className="col-main">
        <section>
          <header className="panel-head">
            {tracks.length > 1 ? <><h2>{t.rater.rateTracks}</h2><p>{t.rater.rateTracksSub}</p></>
              : <><h2>{t.rater.rateTrack}</h2><p>{t.rater.rateTrackSub}</p></>}
            {/* Efecto de meta cercana: ver cuánto falta anima a terminar el disco */}
            {many && (
              <div className={`rate-progress ${rated >= tracks.length ? "full" : ""}`} role="progressbar" aria-valuemin={0} aria-valuemax={tracks.length} aria-valuenow={rated} aria-label={t.rater.progress(rated, tracks.length)}>
                <span className="rp-bar"><i style={{ transform: `scaleX(${rated / tracks.length})` }} /></span>
                <span className="rp-txt">{t.rater.progress(rated, tracks.length)}</span>
              </div>
            )}
          </header>
          <ol className="tracks">
            {tracks.map((tr, i) => {
              const v = r.tracks[i];
              return (
                <li className={`track ${i === focusIdx ? "focus" : ""}`} key={tr.id} id={`pista-${i}`}>
                  <PreviewButton src={tr.preview} n={i + 1} label={t.rater.listen(tr.title)} />
                  <span className="tt" title={tr.title}>{tr.title}</span>
                  <a className="icon-btn" href={links.trackGenius[i]} target="_blank" rel="noopener" aria-label={t.rater.lyricsOf(tr.title)} title={t.rater.lyrics}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 6h16M4 11h12M4 16h9" /><path d="M18 14v6m0 0a2 2 0 1 1-2-2" /></svg>
                  </a>
                  <button className={`star ${r.fav === i ? "on" : ""}`} aria-label={t.rater.favOf(tr.title)} aria-pressed={r.fav === i}
                    onClick={() => update((x) => ({ ...x, fav: x.fav === i ? null : i }))}>★</button>
                  <ScoreStrip value={v ?? null} label={t.rater.scoreOf(tr.title)} hint={t.rater.tapToRate} clearLabel={t.rater.clearScore}
                    onChange={(val) => { setTouched(i); update((x) => { const tracks = { ...x.tracks }; if (val == null) delete tracks[i]; else tracks[i] = val; return { ...x, listened: true, tracks }; }); }} />
                  <output key={touched === i ? `t-${v}` : "s"} className={`score s-${cls(v)} ${touched === i && v != null ? "pop" : ""}`}>{f1(v)}</output>
                </li>
              );
            })}
          </ol>
          {cerrado && (
            <div className="cerrado">
              <button type="button" className="cerrado-l" onClick={() => setCierre(true)} aria-label={t.destape.replay}><Lomo d={cerrado} /></button>
              <div><b>{t.destape.closed}</b>{forma && <p>{t.destape.forma[forma]}</p>}</div>
              <span className="cerrado-b">
                <button type="button" className="btn primary" onClick={() => setCierre(true)}>{many ? t.destape.replay : t.destape.closeRecord}</button>
                {sobres && <button type="button" className="btn" onClick={() => setCierre("mandar")}>{t.destape.send}</button>}
                <button type="button" className="btn" onClick={() => setSharing(true)}>{t.destape.shareCurve}</button>
              </span>
            </div>
          )}
        </section>
        {children}
      </div>
      <aside className="col-side">
        <div className="my" ref={myRef} id="tu-nota" tabIndex={-1}>
          <span className="lbl">{t.rater.yourScore}</span>
          <div className="my-score"><span className={`score s-${cls(score)}`}><Rueda v={f1(score)} /></span><span className="of">/10</span></div>
          <p className="sub">{vals.length ? <>{t.rater.avgOf(vals.length, tracks.length)} <b>{f1(avg)}</b></> : t.rater.rateToAvg}
            {r.overall != null && vals.length > 0 && <> · <button className="linkbtn" onClick={() => update((x) => ({ ...x, overall: null }))}>{t.rater.useAvg}</button></>}</p>
          <AlbumCurve scores={r.tracks} count={tracks.length} fav={r.fav} label={t.rater.curve} />
          <label className="lbl" htmlFor="overall">{t.rater.final}</label>
          <input id="overall" type="range" min={1} max={10} step={0.1} value={score ?? 1} className={score == null ? "unset" : ""} aria-valuetext={score == null ? t.rater.rateToAvg : undefined}
            style={{ ["--p" as string]: score == null ? "0%" : pct(score) }}
            onChange={(e) => { const val = +e.target.value; update((x) => ({ ...x, listened: true, overall: val })); }} />
          <div className="actions">
            <button className={`btn ${r.listened ? "on" : ""}`} aria-pressed={r.listened} onClick={() => update((x) => ({ ...x, listened: !x.listened }))}>{t.rater.listened}</button>
            <button className={`btn like ${r.liked ? "on" : ""}`} aria-pressed={r.liked} onClick={() => update((x) => ({ ...x, liked: !x.liked }))}><Cambio on={r.liked} si="♥" no="♡" /> {t.rater.liked}</button>
            {loggedIn && <>
              <button className={`btn ${top4 ? "on" : ""}`} aria-pressed={top4} onClick={() => setTop4(!top4)}>{top4 ? t.rater.inTop4 : t.rater.addTop4}</button>
              <button className={`btn ${loop ? "on" : ""}`} aria-pressed={loop} onClick={() => setLoopState(!loop)}>{loop ? t.rater.inLoop : t.rater.setLoop}</button>
            </>}
            <button className="btn primary wide" onClick={() => { if (score == null) { flash(t.share.noScore); return; } setSharing(true); }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 15V3m0 0 4 4m-4-4L8 7" /><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>{t.share.button}</button>
          </div>
          <div className="out-links">
            <a href={links.spotify} target="_blank" rel="noopener">Spotify ↗</a>
            <a href={links.deezer} target="_blank" rel="noopener">Deezer ↗</a>
            <a href={links.genius} target="_blank" rel="noopener">{t.rater.lyricsGenius}</a>
          </div>
          {loggedIn
            ? <p className="notice" aria-live="polite">{status === "saving" ? t.rater.saving : status === "saved" ? <><Hecho /> {t.rater.saved}</> : status === "error" ? t.rater.saveError : t.rater.autosave}</p>
            : <p className="notice"><Link href={`/entrar?next=/album/${albumId}`} className="linkbtn">{t.rater.enter}</Link> {t.rater.enterToSave}</p>}
        </div>
      </aside>
      {/* Móvil: mientras puntúas, cuánto llevas y un salto a la siguiente; al acabar, cerrar el disco */}
      {many && rated > 0 && !panelSeen && !sharing && !cierre && (
        <div className="rate-dock" role="region" aria-label={t.rater.yourScore}>
          {complete ? <>
            <a href="#tu-nota" className="rd-sum"><span className={`score s-${cls(score)}`}><Rueda v={f1(score)} /></span><small>{t.rater.yourScore}</small></a>
            <button type="button" className="btn primary" onClick={() => setCierre(true)}>{t.destape.closeRecord}</button>
          </> : <>
            <span className="rd-sum"><b>{t.destape.progress(rated, tracks.length)}</b><span className="rp-bar"><i style={{ transform: `scaleX(${rated / tracks.length})` }} /></span></span>
            <button type="button" className="btn" onClick={() => irA(siguiente)} aria-label={t.destape.nextOf(tracks[siguiente].title)}>{t.destape.next}</button>
          </>}
        </div>
      )}
      {cierre && cerrado && <Cierre d={cerrado} media={score} titulos={tracks.map((x) => x.title)} loggedIn={loggedIn} sobres={sobres} aMandar={cierre === "mandar"} onClose={() => setCierre(false)}
        onShare={() => { setCierre(false); setSharing(true); }} />}
      {sharing && <ShareRating album={{ id: albumId, ...album, tracks: tracks.map((x) => x.title) }} r={r} viewer={viewer} onClose={() => setSharing(false)} />}
    </div>
  );
}
