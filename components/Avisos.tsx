"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/* Avisos de toda la web: uno solo se ve normal; varios se apilan como papeles y se abren
   al pasar el ratón, enfocar o tocar. Se descartan deslizando. CSS en styles/oficio.css. */

type Aviso = { id: number; texto: string; fuera?: boolean };
let lista: Aviso[] = [];
let serie = 0;
const oyentes = new Set<() => void>();
const pon = (l: Aviso[]) => { lista = l; oyentes.forEach((f) => f()); };
const VACIA: Aviso[] = [];

export function aviso(texto: string) {
  // El mismo mensaje dos veces seguidas no apila copias
  const resto = lista.filter((a) => a.texto !== texto || a.fuera);
  pon([...resto.slice(-3), { id: ++serie, texto }]);
}
function quita(id: number) {
  if (!lista.some((a) => a.id === id && !a.fuera)) return;
  pon(lista.map((a) => (a.id === id ? { ...a, fuera: true } : a)));
  setTimeout(() => pon(lista.filter((a) => a.id !== id)), 220);
}

function Papel({ a, puesto, y, parado, alto }: { a: Aviso; puesto: number; y: number; parado: boolean; alto: (id: number, h: number) => void }) {
  const el = useRef<HTMLDivElement>(null);
  const dedo = useRef<{ x: number; t: number; dx: number } | null>(null);
  const queda = useRef(2600 + a.texto.length * 35);
  useEffect(() => { alto(a.id, el.current!.offsetHeight); }, [a.id, alto]);
  useEffect(() => {
    if (parado || a.fuera) return;
    const t0 = performance.now();
    const id = setTimeout(() => quita(a.id), queda.current);
    return () => { clearTimeout(id); queda.current = Math.max(900, queda.current - (performance.now() - t0)); };
  }, [parado, a.id, a.fuera]);
  const suelta = () => {
    const d = dedo.current; dedo.current = null;
    const n = el.current; if (!d || !n) return;
    n.style.transition = "";
    const v = Math.abs(d.dx) / Math.max(1, performance.now() - d.t);
    if (Math.abs(d.dx) > 70 || (v > 0.35 && Math.abs(d.dx) > 14)) { n.style.setProperty("--dx", `${Math.sign(d.dx) * 120}%`); quita(a.id); }
    else n.style.setProperty("--dx", "0px");
  };
  return (
    <div ref={el} className="aviso" data-fuera={a.fuera || undefined} data-tapado={puesto > 2 || undefined} data-detras={puesto > 0 || undefined}
      style={{ ["--p" as string]: puesto, ["--y" as string]: `${-y}px`, zIndex: 10 - puesto }}
      onPointerDown={(e) => { if (e.button) return; dedo.current = { x: e.clientX, t: performance.now(), dx: 0 }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { const d = dedo.current; if (!d) return; d.dx = e.clientX - d.x; e.currentTarget.style.transition = "none"; e.currentTarget.style.setProperty("--dx", `${d.dx}px`); }}
      onPointerUp={suelta} onPointerCancel={suelta}>
      <span>{a.texto}</span>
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
  useEffect(() => { if (vivos.length === 0) setAbierta(false); }, [vivos.length]);
  useEffect(() => {
    if (!abierta) return;
    const f = (e: PointerEvent) => { if (!(e.target as Element).closest?.(".avisos")) setAbierta(false); };
    document.addEventListener("pointerdown", f); return () => document.removeEventListener("pointerdown", f);
  }, [abierta]);
  let y = 0;
  const puestos = new Map<number, { p: number; y: number }>();
  [...vivos].reverse().forEach((a, p) => { puestos.set(a.id, { p, y }); y += (altos[a.id] ?? 42) + 8; });
  return (
    <div className="avisos" role="status" aria-live="polite" data-abierta={(abierta && vivos.length > 1) || undefined} style={{ ["--total" as string]: `${y}px`, ["--alto" as string]: `${altos[vivos.at(-1)?.id ?? -1] ?? 42}px` }}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") setAbierta(true); }} onPointerLeave={(e) => { if (e.pointerType === "mouse") setAbierta(false); }}
      onClick={() => setAbierta(true)}>
      {l.map((a) => { const s = puestos.get(a.id) ?? { p: 0, y: 0 }; return <Papel key={a.id} a={a} puesto={s.p} y={s.y} parado={abierta || oculta} alto={mide} />; })}
    </div>
  );
}
