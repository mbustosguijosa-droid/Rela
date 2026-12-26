"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/* Avisos de toda la web: uno solo se ve normal; varios se apilan como papeles y se abren
   al pasar el ratón, enfocar o tocar. Se descartan deslizando o tocando. CSS en styles/oficio.css. */

type Opciones = {
  /** Algo no ha salido: se distingue a la vista y dura más. */
  fallo?: boolean;
  /** Un botón dentro del aviso, para «Deshacer». Con teclado, `foco` lleva el foco hasta él. */
  accion?: { texto: string; hacer: () => void; foco?: boolean };
  /** Al irse el aviso sin haber usado su botón. */
  alIrse?: () => void;
};
type Aviso = Opciones & { id: number; texto: string; fuera?: boolean };
let lista: Aviso[] = [];
let serie = 0;
const oyentes = new Set<() => void>();
const pon = (l: Aviso[]) => { lista = l; oyentes.forEach((f) => f()); };
const VACIA: Aviso[] = [];

export function aviso(texto: string, op: Opciones = {}): number {
  // El mismo mensaje dos veces seguidas no apila copias. Los que llevan botón son cada uno de lo suyo.
  const resto = lista.filter((a) => a.texto !== texto || a.fuera || a.accion);
  const sobran = resto.filter((a) => !a.fuera).slice(0, -3);
  const id = ++serie;
  pon([...resto.filter((a) => !sobran.includes(a)), { ...op, id, texto }]);
  sobran.forEach((a) => a.alIrse?.());
  return id;
}
export function quitaAviso(id: number, usado = false) {
  const a = lista.find((x) => x.id === id && !x.fuera);
  if (!a) return;
  pon(lista.map((x) => (x.id === id ? { ...x, fuera: true } : x)));
  setTimeout(() => pon(lista.filter((x) => x.id !== id)), 220);
  if (!usado) a.alIrse?.();
}

function Papel({ a, puesto, y, parado, alto, toca }: { a: Aviso; puesto: number; y: number; parado: boolean; alto: (id: number, h: number) => void; toca: (id: number, dedo: boolean) => void }) {
  const el = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const dedo = useRef<{ x: number; t: number; dx: number } | null>(null);
  const queda = useRef((a.fallo || a.accion ? 5000 : 2600) + a.texto.length * 35);
  useEffect(() => { alto(a.id, el.current!.offsetHeight); }, [a.id, alto]);
  useEffect(() => { if (a.accion?.foco) boton.current?.focus({ preventScroll: true }); }, [a.accion]);
  useEffect(() => {
    if (parado || a.fuera) return;
    const t0 = performance.now();
    const id = setTimeout(() => quitaAviso(a.id), queda.current);
    return () => { clearTimeout(id); queda.current = Math.max(900, queda.current - (performance.now() - t0)); };
  }, [parado, a.id, a.fuera]);
  const suelta = (e: React.PointerEvent, cortado = false) => {
    const d = dedo.current; dedo.current = null;
    const n = el.current; if (!d || !n) return;
    n.style.transition = "";
    const v = Math.abs(d.dx) / Math.max(1, performance.now() - d.t);
    if (!cortado && (Math.abs(d.dx) > 70 || (v > 0.35 && Math.abs(d.dx) > 14))) { n.style.setProperty("--dx", `${Math.sign(d.dx) * 120}%`); quitaAviso(a.id); return; }
    n.style.setProperty("--dx", "0px");
    if (!cortado && Math.abs(d.dx) < 6) toca(a.id, e.pointerType !== "mouse");
  };
  return (
    <div ref={el} className="aviso" data-fallo={a.fallo || undefined} data-fuera={a.fuera || undefined} data-tapado={puesto > 2 || undefined} data-detras={puesto > 0 || undefined}
      style={{ ["--p" as string]: puesto, ["--y" as string]: `${-y}px`, zIndex: 10 - puesto }}
      onPointerDown={(e) => { if (e.button || (e.target as Element).closest("button")) return; dedo.current = { x: e.clientX, t: performance.now(), dx: 0 }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { const d = dedo.current; if (!d) return; d.dx = e.clientX - d.x; e.currentTarget.style.transition = "none"; e.currentTarget.style.setProperty("--dx", `${d.dx}px`); }}
      onPointerUp={suelta} onPointerCancel={(e) => suelta(e, true)}>
      <span>{a.texto}</span>
      {a.accion && <button ref={boton} type="button" onKeyDown={(e) => { if (e.key === "Escape") quitaAviso(a.id); }} onClick={() => { const { hacer } = a.accion!; quitaAviso(a.id, true); hacer(); }}>{a.accion.texto}</button>}
    </div>
  );
}

export function Avisos() {
  const l = useSyncExternalStore((f) => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => lista, () => VACIA);
  const [abierta, setAbierta] = useState(false);
  const [oculta, setOculta] = useState(false);
  const [altos, setAltos] = useState<Record<number, number>>({});
  const mide = useRef((id: number, h: number) => setAltos((x) => ({ ...x, [id]: h }))).current;
  useEffect(() => { const f = () => setOculta(document.hidden); document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, []);
  const vivos = l.filter((a) => !a.fuera);
  // Con uno o ninguno ya no hay pila que tener abierta: si no, con el dedo el último no se iría nunca
  const dentro = useRef(false); // ratón encima o foco dentro
  useEffect(() => { if (vivos.length < 2 && !(dentro.current && vivos.length)) setAbierta(false); }, [vivos.length]);
  useEffect(() => {
    if (!abierta) return;
    const f = (e: PointerEvent) => { if (!(e.target as Element).closest?.(".avisos")) setAbierta(false); };
    document.addEventListener("pointerdown", f); return () => document.removeEventListener("pointerdown", f);
  }, [abierta]);
  // Con el dedo: el primer toque abre la pila; con ella abierta, o si solo hay uno, tocar un aviso lo quita
  const toca = (id: number, dedo: boolean) => { if (dedo && !abierta && vivos.length > 1) setAbierta(true); else quitaAviso(id); };
  let y = 0;
  const puestos = new Map<number, { p: number; y: number }>();
  [...vivos].reverse().forEach((a, p) => { puestos.set(a.id, { p, y }); y += (altos[a.id] ?? 42) + 8; });
  return (
    <div className="avisos" role="status" aria-live="polite" data-abierta={(abierta && vivos.length > 1) || undefined} style={{ ["--total" as string]: `${y}px`, ["--alto" as string]: `${altos[vivos.at(-1)?.id ?? -1] ?? 42}px` }}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") { dentro.current = true; setAbierta(true); } }} onPointerLeave={(e) => { if (e.pointerType === "mouse") { dentro.current = false; setAbierta(false); } }}
      onFocus={() => { dentro.current = true; setAbierta(true); }} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) { dentro.current = false; setAbierta(false); } }}>
      {l.map((a) => { const s = puestos.get(a.id) ?? { p: 0, y: 0 }; return <Papel key={a.id} a={a} puesto={s.p} y={s.y} parado={abierta || oculta} alto={mide} toca={toca} />; })}
    </div>
  );
}
