"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Icon } from "./Icon";
import { NoteMark } from "./Logo";
import { useRouter } from "next/navigation";
import { useT } from "./I18n";
import { useOnline } from "@/lib/presence";
import { supabaseBrowser } from "@/lib/supabase/client";
import { introSound, type IntroTrack } from "@/lib/introSound";
import type { Album, Scene3D, ScreenAction, ScreenInfo } from "./scene3d";

/** Cuándo se vio la intro entera por última vez: durante 30 días, las visitas siguientes ven la versión de 1 segundo. */
const FULL_KEY = "rela:intro:full";
const SHORT_DAYS = 30;
/** Al soltar el fader por encima de esto, se entra (no hace falta clavarlo arriba del todo). */
const SNAP = 0.82;
const GL_KEY = "rela:intro:gl";

type Me = { id: string; name: string; handle: string; avatar_url: string | null; accent: string } | null;
type Friend = { id: string; handle: string; name: string; avatar_url: string | null; accent: string };

const html = () => document.documentElement;
const sound = () => introSound();

/** Botón para volver a ver la entrada (siempre la versión entera, y con sonido: el clic ya es un gesto). */
export function ReplayIntro({ label }: { label: string }) {
  return (
    <button type="button" className="q" onClick={() => {
      html().classList.remove("intro-short");
      html().classList.add("show-intro");
      introSound(true)?.unlock();
      window.dispatchEvent(new Event("rela:intro"));
    }}>
      <span className="qi"><Icon name="play" filled size={14} /></span>{label}
    </button>
  );
}

/** Equipos modestos: ahorro de datos, poca memoria o pocos núcleos, o una gráfica por software. */
function detectLite() {
  // Para probar: localStorage "rela:intro:gl" = "full" o "lite" fuerza una versión (y la escena no se degrada sola)
  try { const f = localStorage.getItem(GL_KEY); if (f === "full" || f === "lite") return f === "lite"; } catch { /* nada */ }
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return true;
  if (nav.deviceMemory !== undefined && nav.deviceMemory <= 3) return true;
  if ((nav.hardwareConcurrency ?? 8) <= 2) return true;
  try {
    const gl = document.createElement("canvas").getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "";
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /swiftshader|llvmpipe|software|mali-4|adreno \(tm\) [23]\d\d/i.test(name);
  } catch { return false; }
}

type Note = { id: number; y: number; c: string; d: number; r: number; k: number };
const NOTE_CHARS = ["♪", "♫", "♬", "♩"];

/**
 * Volumen gigante: un raíl que ocupa toda la altura de la pantalla y un mando con cara y cascos.
 * Dormido a cero (Zz), abre los ojos y la boca según subes y arriba grita. Al arrastrarlo se aplasta,
 * se inclina con la velocidad y suelta notas que cruzan toda la pantalla volando.
 * Tocas en cualquier punto del raíl y el mando salta ahí; desde el mando, se arrastra desde donde está.
 * Con el teclado: flechas, Re Pág/Av Pág, Inicio y Fin.
 */
function VolRail({ level, onChange, label, bubble, nudge, hot }: { level: number; onChange: (x: number, final: boolean) => void; label: string; bubble: string; nudge: boolean; hot: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLSpanElement>(null);
  const drag = useRef<{ id: number; y0: number; l0: number; ly: number; lt: number } | null>(null);
  const spawnAt = useRef(0);
  const nid = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [tilt, setTilt] = useState(0);
  const [notes, setNotes] = useState<Note[]>([]);
  const kh = () => knob.current?.offsetHeight ?? 70;
  const travel = () => Math.max(60, (ref.current?.clientHeight ?? 300) - kh());
  const levelAt = (clientY: number) => { const r = ref.current!.getBoundingClientRect(); return (r.bottom - kh() / 2 - clientY) / travel(); };
  const keys: Record<string, (l: number) => number> = {
    ArrowUp: (l) => l + 0.1, ArrowRight: (l) => l + 0.1, ArrowDown: (l) => l - 0.1, ArrowLeft: (l) => l - 0.1,
    PageUp: (l) => l + 0.25, PageDown: (l) => l - 0.25, Home: () => 0, End: () => 1,
  };
  /** Cada vez que sube un poco, una nota sale del mando y cruza la pantalla. */
  const spawn = (l: number) => {
    if (l < spawnAt.current + 0.045) { if (l < spawnAt.current) spawnAt.current = l; return; }
    spawnAt.current = l;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = ++nid.current;
    const n: Note = { id, y: l, c: NOTE_CHARS[id % NOTE_CHARS.length], d: 1.4 + Math.random() * 0.8, r: (Math.random() - 0.5) * 80, k: 0.8 + Math.random() * 0.9 };
    setNotes((ns) => [...ns.slice(-16), n]);
  };
  const move = (l: number, final: boolean) => { const v = Math.max(0, Math.min(1, l)); spawn(v); onChange(v, final); };
  const eye = 0.6 + level * 4.2; // de una raya (dormido) a ojos como platos
  const mouth = level * 9;
  return (
    <div
      ref={ref}
      // Etapas del volumen (como en la escena): 1 asiente al ritmo, 2 baila con los cascos latiendo, 3 a tope
      className={`vrail st${level < 0.05 ? 0 : level < 0.4 ? 1 : hot ? 3 : 2} ${nudge ? "nudge" : ""} ${dragging ? "drag" : ""} ${hot ? "hot" : ""} ${level < 0.02 ? "asleep" : ""}`}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(level * 100)}
      aria-valuetext={`${Math.round(level * 100)} % · ${bubble}`}
      style={{ "--lv": level, "--tilt": `${tilt}deg` } as CSSProperties}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        const onKnob = !!knob.current?.contains(e.target as Node);
        const l0 = onKnob ? level : Math.max(0, Math.min(1, levelAt(e.clientY)));
        drag.current = { id: e.pointerId, y0: e.clientY, l0, ly: e.clientY, lt: performance.now() };
        setDragging(true);
        if (!onKnob) move(l0, false);
      }}
      onPointerMove={(e) => {
        const d = drag.current; if (!d || d.id !== e.pointerId) return;
        const now = performance.now(), v = (d.ly - e.clientY) / Math.max(8, now - d.lt); // px/ms, + hacia arriba
        d.ly = e.clientY; d.lt = now;
        setTilt(Math.max(-16, Math.min(16, -v * 9)));
        move(d.l0 + (d.y0 - e.clientY) / travel(), false);
      }}
      onPointerUp={(e) => { const d = drag.current; if (d && d.id === e.pointerId) { drag.current = null; setDragging(false); setTilt(0); move(d.l0 + (d.y0 - e.clientY) / travel(), true); } }}
      onPointerCancel={() => { drag.current = null; setDragging(false); setTilt(0); }}
      onKeyDown={(e) => { const k = keys[e.key]; if (k) { e.preventDefault(); e.stopPropagation(); move(k(level), true); } }}
    >
      <span className="vr-track" aria-hidden="true"><span className="vr-fill" /></span>
      <span className="vr-goal" aria-hidden="true">MAX</span>
      <span className="vr-min" aria-hidden="true">MIN</span>
      <span ref={knob} className="vr-knob" aria-hidden="true">
        <span className="vr-bob">
          {/* El mando es la marca de Rela: una corchea cuya cabeza es un vinilo con cara.
              El vinilo gira más rápido cuanto más subes y el corchete ondea al ritmo. */}
          <svg viewBox="0 0 80 80" className="vr-face vr-logo">
            <path className="vr-stem" d="M62 50 V8" />
            <path className="vr-flag" d="M62 8 c0 11 17 14 17 29 0 4 -1.2 7.2 -3.2 9.8" />
            <g className="vr-disc">
              <circle className="vr-head" cx="39" cy="52" r="23" />
              <g className="vr-spin">
                <circle className="vr-groove" cx="39" cy="52" r="17.5" />
                <circle className="vr-groove" cx="39" cy="52" r="12.5" />
                <path className="vr-shine" d="M39 32 A20 20 0 0 1 57.5 44" />
                <path className="vr-shine" d="M39 72 A20 20 0 0 1 20.5 60" />
              </g>
              {hot ? (
                <g className="vr-eyes"><path d="M27 44 l7 4.5 -7 4.5" /><path d="M51 44 l-7 4.5 7 4.5" /></g>
              ) : (
                <g className="vr-eyes"><ellipse cx="31.5" cy="49" rx="3.6" ry={Math.min(eye, 4.4)} /><ellipse cx="46.5" cy="49" rx="3.6" ry={Math.min(eye, 4.4)} /></g>
              )}
              {mouth < 0.6 ? <path className="vr-line" d="M35 60 q4 2.6 8 0" /> : <ellipse className="vr-mouth" cx="39" cy="60" rx={3 + mouth * 0.5} ry={Math.min(mouth * 0.75, 6)} />}
              {level > 0.25 && <g className="vr-cheeks"><circle cx="25" cy="57" r="3" /><circle cx="53" cy="57" r="3" /></g>}
            </g>
          </svg>
          <span className="vr-zz">z<i>z</i><b>Z</b></span>
        </span>
        <span className="vr-bubble">{bubble}</span>
      </span>
      {notes.map((n) => (
        <span key={n.id} className="vr-note" style={{ "--ny": n.y, "--nd": `${n.d}s`, "--nr": `${n.r}deg`, "--nk": n.k } as CSSProperties}
          onAnimationEnd={() => setNotes((ns) => ns.filter((x) => x.id !== n.id))} aria-hidden="true">{n.c}</span>
      ))}
    </div>
  );
}

/** Altavoz con o sin ondas. */
function Speaker({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
      {on ? <><path d="M15.5 9a4.2 4.2 0 0 1 0 6" /><path d="M18.3 6.4a8 8 0 0 1 0 11.2" /></> : <path d="m16 9.5 5 5m0-5-5 5" />}
    </svg>
  );
}

/**
 * Entrada de Rela: un estudio de papel que se despliega a golpes. Subes el volumen (deslizando hacia arriba en
 * la escena, con el fader o con la rueda) y, al llegar arriba, la pantalla del móvil se despega como una hoja
 * y se convierte en la web. Suena solo después de tocar algo, y el silencio se recuerda.
 * Si ya la viste entera hace menos de 30 días, se ve una versión de un segundo sin 3D.
 */
export function Intro({ me, friends = [], top4 = [], wall = [], wallMine = false }: { me: Me; friends?: Friend[]; top4?: Album[]; wall?: Album[]; wallMine?: boolean }) {
  const { t } = useT();
  const router = useRouter();
  const holder = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene3D | null>(null);
  const [visible, setVisible] = useState(false);
  const [short, setShort] = useState(false);
  const [go, setGo] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [noGL, setNoGL] = useState(false);
  const [level, setLevel] = useState(0);
  const [muted, setMuted] = useState(false);
  const [touched, setTouched] = useState(false);
  const [track, setTrack] = useState<IntroTrack | null>(null);
  const going = useRef(false);
  const tween = useRef(0);
  const online = useOnline(me);

  const info: ScreenInfo = useMemo(() => {
    const others = online.filter((u) => !u.anon && u.key !== me?.id);
    const onlineIds = new Set(online.map((u) => u.key));
    return {
      me: me ? { name: me.name || me.handle, handle: me.handle, avatar_url: me.avatar_url, accent: me.accent } : null,
      online: others.map((u) => ({ name: u.name, handle: u.handle, avatar_url: u.avatar_url, accent: u.accent })),
      friends: [...friends].sort((a, b) => Number(onlineIds.has(b.id)) - Number(onlineIds.has(a.id))).map((f) => ({ ...f, online: onlineIds.has(f.id) })),
      top4,
      wall,
      playing: track ? { id: 0, cover: track.cover, title: `${track.title} · ${track.artist}` } : null,
      onlineCount: online.length,
      labels: {
        online: t.home.online(online.length), onlineNow: t.home.onlineNow, you: t.intro.you, google: t.intro.google, email: t.intro.email,
        enter: t.intro.enter, messages: t.dm.nav, friends: t.nav.friends, explore: t.intro.explore, nobody: t.intro.nobody,
        top4: t.intro.top4, noFriends: t.intro.noFriends, profile: t.intro.profile, hi: t.home.hi((me?.name || me?.handle || "").split(" ")[0]),
        wall: wallMine ? t.intro.wallMine : t.intro.wallTrend, nowPlaying: t.intro.nowPlaying,
      },
      bg: typeof window === "undefined" ? "#121016" : getComputedStyle(html()).getPropertyValue("--bg").trim() || "#121016",
    };
  }, [online, me, t, friends, top4, wall, wallMine, track]);

  /** Quita la entrada del todo. */
  const finish = useCallback(() => {
    if (!html().classList.contains("intro-short")) { try { localStorage.setItem(FULL_KEY, String(Date.now())); } catch { /* sin almacenamiento */ } }
    html().classList.remove("show-intro", "intro-short");
    cancelAnimationFrame(tween.current);
    setVisible(false); setGo(false); setLeaving(false); setLevel(0); setTouched(false);
    going.current = false;
    scene.current?.dispose(); scene.current = null;
    sound()?.close();
  }, []);

  /** La capa se funde (la escena ya acaba con el color de la página, así que no se nota el cambio). */
  const leave = useCallback((ms = 320) => {
    setLeaving(true);
    setTimeout(finish, ms);
  }, [finish]);

  /** La hoja se despega y se convierte en la página; después, opcionalmente, ir a otra. */
  const enter = useCallback((to?: string) => {
    if (going.current) return;
    going.current = true;
    setGo(true);
    let ended = false;
    const done = () => {
      if (ended) return; ended = true; clearTimeout(safety);
      if (to) router.push(to);
      setTimeout(() => leave(), to ? 140 : 0);
    };
    // Red de seguridad: si la animación no acaba (gráfica muy lenta, pestaña en segundo plano), se entra igual
    let slow = 1;
    try { slow = Math.max(1, Number(localStorage.getItem("rela:intro:slow")) || 1); } catch { /* nada */ }
    const safety = setTimeout(done, 2600 * slow);
    if (!scene.current) { setTimeout(done, 200); return; }
    scene.current.enter(done);
  }, [router, leave]);

  /** Fader arriba: entra el tema entero y se despega la hoja. */
  const complete = useCallback(() => {
    if (going.current) return;
    sound()?.drop();
    enter();
  }, [enter]);

  /** Un cambio de volumen, venga de donde venga (escena, fader, rueda o teclado). */
  const applyLevel = useCallback((x: number, final: boolean, fromScene = false) => {
    if (going.current) return;
    const l = Math.max(0, Math.min(1, x));
    if (l > 0) setTouched(true);
    setLevel(l);
    sound()?.setLevel(l);
    if (!fromScene) scene.current?.setLevel(l);
    if (l >= 0.999) { complete(); return; }
    if (final && l >= SNAP) {
      // Lo que falta sube solo, rápido, para que se vea el gesto acabado
      cancelAnimationFrame(tween.current);
      const t0 = performance.now(), from = l;
      const step = (now: number) => {
        const k = Math.min(1, (now - t0) / 240), v = from + (1 - from) * (1 - (1 - k) ** 3);
        setLevel(v); sound()?.setLevel(v); scene.current?.setLevel(v);
        if (k < 1) tween.current = requestAnimationFrame(step); else complete();
      };
      tween.current = requestAnimationFrame(step);
    }
  }, [complete]);

  const onAction = useCallback(async (a: ScreenAction) => {
    if (a === "enter") { complete(); return; }
    if (a === "google") {
      const sb = supabaseBrowser();
      if (!sb) { enter("/entrar"); return; }
      // Al volver de Google se ve la versión corta: la entera ya la has visto
      try { localStorage.setItem(FULL_KEY, String(Date.now())); } catch { /* nada */ }
      const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/auth/callback?next=/` } });
      if (error) enter("/entrar");
      return;
    }
    const routes: Record<string, string> = { email: "/entrar", profile: "/perfil", messages: "/mensajes", friends: "/amigos", explore: "/buscar" };
    if (a.startsWith("person:")) { enter(`/u/${a.slice(7)}`); return; }
    if (a.startsWith("album:")) { enter(`/album/${a.slice(6)}`); return; }
    enter(routes[a]);
  }, [enter, complete]);

  // Mostrar si toca (al abrir la web o al pulsar "Ver la intro") y en qué versión
  useEffect(() => {
    const check = () => {
      const on = html().classList.contains("show-intro");
      setVisible(on);
      setShort(html().classList.contains("intro-short"));
      setMuted(!!sound()?.muted);
      if (on && !html().classList.contains("intro-short")) import("./scene3d"); // descarga cuanto antes
      // El foco entra en la entrada: si se queda en "Ver la intro" (debajo), Intro volvería a pulsarlo
      if (on) requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
    };
    check();
    window.addEventListener("rela:intro", check);
    return () => window.removeEventListener("rela:intro", check);
  }, []);

  // Si la página cambia a mitad de la entrada, que no se quede la web bloqueada debajo
  useEffect(() => () => {
    if (going.current) { html().classList.remove("show-intro", "intro-short"); sound()?.close(0); }
  }, []);

  // Versión corta: un sello y la hoja se despega en ~1 s, sin 3D ni descargas
  useEffect(() => {
    if (!visible || !short) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = setTimeout(finish, reduce ? 420 : 1080);
    return () => clearTimeout(id);
  }, [visible, short, finish]);

  // La canción de la entrada: tu top 4 o lo último que escuchaste (o algo en tendencia). Llega en segundo plano;
  // solo se descarga el audio cuando tocas algo (antes, el navegador no dejaría sonar nada).
  useEffect(() => {
    if (!visible || short) return;
    let off = false;
    fetch("/api/intro-track").then((r) => (r.ok ? r.json() : null)).then((x: IntroTrack | null) => {
      if (off || !x?.src) return;
      setTrack(x); sound()?.setTrack(x);
    }).catch(() => {});
    return () => { off = true; };
  }, [visible, short]);

  // Versión entera: la escena 3D, solo cuando se muestra
  const actionRef = useRef(onAction);
  actionRef.current = onAction;
  const levelRef = useRef(applyLevel);
  levelRef.current = applyLevel;
  useEffect(() => {
    if (!visible || short || scene.current || !holder.current) return;
    let cancelled = false;
    const lite = detectLite();
    let forced = false;
    try { forced = !!localStorage.getItem(GL_KEY); } catch { /* nada */ }
    import("./scene3d").then(({ createScene }) => {
      if (cancelled || !holder.current) return;
      try {
        scene.current = createScene(holder.current, info, (a) => actionRef.current(a), {
          lite, forced,
          onLevel: (l, final) => levelRef.current(l, final, true),
          cue: (k) => { const s = sound(); if (k === "pop") s?.pop(); else if (k === "lamp") s?.click(); else s?.peel(); },
        });
      } catch { setNoGL(true); }
    }).catch(() => setNoGL(true));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, short]);

  // Sin WebGL: la versión corta en lugar de una pantalla vacía
  useEffect(() => { if (noGL && visible && !short) { html().classList.add("intro-short"); setShort(true); } }, [noGL, visible, short]);

  useEffect(() => { scene.current?.update(info); }, [info]);

  // Teclado: Intro/Espacio entra, flechas mueven el volumen, Escape salta. Cualquier tecla activa el sonido.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!html().classList.contains("show-intro") || e.defaultPrevented) return;
      if (e.key === "Escape") { finish(); return; }
      const el = e.target as HTMLElement | null;
      if (short) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); finish(); } return; }
      if (el?.closest?.(".intro") && el.closest("button, [role=slider], a, input")) return;
      sound()?.unlock();
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); complete(); }
      else if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); applyLevel(level + (e.key === "ArrowUp" ? 0.1 : -0.1), true); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [complete, applyLevel, finish, level, short]);

  const toggleSound = () => {
    const s = sound(); if (!s) return;
    s.setMuted(!s.muted);
    if (!s.muted) s.setLevel(level);
    setMuted(s.muted);
  };

  const label = level >= SNAP ? t.intro.faderGo : level > 0.04 ? t.intro.faderMore : t.intro.fader;
  const lit = Math.round(level * 10);

  return (
    <>
      {/* Decide antes de pintar si se muestra y en qué versión (evita parpadeos) */}
      <script dangerouslySetInnerHTML={{ __html: `(function(){var d=document.documentElement;d.classList.add("show-intro");try{var s=+localStorage.getItem("${FULL_KEY}")||0;if(Date.now()-s<${SHORT_DAYS * 864e5})d.classList.add("intro-short")}catch(e){}})()` }} />
      <div
        ref={root}
        tabIndex={-1}
        className={`intro ${go ? "go" : ""} ${leaving ? "leaving" : ""} ${noGL ? "nogl" : ""}`}
        role="dialog"
        aria-label="Rela Music"
        // El primer toque en cualquier sitio (menos "Saltar" y el altavoz) enciende el sonido
        onPointerDownCapture={(e) => { if (!short && !(e.target as Element).closest(".intro-ctl")) sound()?.unlock(); }}
        onPointerDown={() => { if (short) finish(); }}
      >
        {short ? (
          <div className="intro-sting" aria-hidden="true">
            <div className="sting-sheet"><span className="sting-mark"><NoteMark size={84} /><b>rela</b></span></div>
            <div className="sting-flap"><span /></div>
          </div>
        ) : (
          <>
            <div ref={holder} className="intro-3d" />
            <div className="intro-copy">
              <span className="il il1">{t.intro.l1}</span>
              <span className="il il2"><span>{t.intro.l2}</span></span>
              <span className="il il3">{t.intro.l3}</span>
            </div>
            <VolRail level={level} onChange={(x, f) => applyLevel(x, f)} label={t.intro.volume} bubble={label} nudge={!touched} hot={level >= SNAP} />
            <div className="intro-cta">
              <div className={`intro-mixer ${level >= SNAP ? "hot" : ""}`}>
                <div className="mixer-copy">
                  <span className="mixer-vu" aria-hidden="true">VOL{Array.from({ length: 10 }, (_, i) => <i key={i} className={i < lit ? "on" : ""} />)}</span>
                  <small><span className="hint-touch">{t.intro.faderHint}</span><span className="hint-mouse">{t.intro.faderHintMouse}</span></small>
                  {track && (
                    <span className={`mixer-track ${level > 0.04 && !muted ? "on" : ""}`} title={`${track.title} · ${track.artist}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/api/img?u=${encodeURIComponent(track.cover)}`} alt="" width={22} height={22} />
                      <span className="eq" aria-hidden="true"><i /><i /><i /></span>
                      <span className="mt-txt"><em>{t.intro.from[track.kind]}</em> {track.title} · {track.artist}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
        {!short && (
          <div className="intro-ctl">
            <button type="button" className="intro-mute" aria-pressed={muted} aria-label={muted ? t.intro.soundOn : t.intro.soundOff} title={muted ? t.intro.soundOn : t.intro.soundOff} onClick={toggleSound}>
              <Speaker on={!muted} />
            </button>
            <button type="button" className="intro-skip" onClick={() => leave(220)}>{t.intro.skip}</button>
          </div>
        )}
      </div>
    </>
  );
}
