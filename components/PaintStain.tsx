/**
 * Mancha de pintura animada (SVG puro, sin JavaScript en el navegador): el borde respira cambiando de forma
 * despacio y alrededor hay gotas que salpican. Las formas salen de una semilla, así que siempre es la misma mancha.
 */

function rng(seed: number) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }

/** Contorno cerrado y suave (Catmull-Rom → Bézier) de una mancha irregular. */
function blob(seed: number, n: number, r: number, v: number, cx = 300, cy = 300) {
  const rand = rng(seed);
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + (rand() - 0.5) * 0.35;
    const k = r * (1 + (rand() - 0.5) * v);
    return [cx + Math.cos(a) * k, cy + Math.sin(a) * k];
  });
  const p = (i: number) => pts[(i + n) % n];
  let d = `M${p(0)[0].toFixed(1)},${p(0)[1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d + "Z";
}

export function PaintStain({ seed = 7, className = "" }: { seed?: number; className?: string }) {
  const main = [blob(seed, 13, 190, 0.42), blob(seed + 11, 13, 196, 0.5), blob(seed + 23, 13, 186, 0.38)];
  const inner = [blob(seed + 5, 9, 110, 0.5, 318, 286), blob(seed + 17, 9, 118, 0.45, 312, 294), blob(seed + 29, 9, 104, 0.55, 322, 282)];
  const r = rng(seed * 3);
  const drops = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * Math.PI * 2 + r() * 0.5, dist = 222 + r() * 48, size = 2.5 + r() * 8;
    return { x: 300 + Math.cos(a) * dist, y: 300 + Math.sin(a) * dist, s: size, d: 5 + r() * 6, delay: r() * -6 };
  });
  const loop = (v: string[]) => [...v, v[0]].join(";");
  const ease = "0.45 0 0.55 1;0.45 0 0.55 1;0.45 0 0.55 1";
  return (
    <svg className={`paint ${className}`} viewBox="0 0 600 600" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="paint-body" cx="42%" cy="38%" r="70%">
          <stop offset="0" style={{ stopColor: "color-mix(in srgb, var(--accent) 72%, white)" }} />
          <stop offset=".55" style={{ stopColor: "var(--accent)" }} />
          <stop offset="1" style={{ stopColor: "color-mix(in srgb, var(--accent) 78%, black)" }} />
        </radialGradient>
      </defs>
      <path className="paint-main" d={main[0]} fill="url(#paint-body)">
        <animate attributeName="d" dur="22s" repeatCount="indefinite" values={loop(main)} calcMode="spline" keyTimes="0;0.33;0.66;1" keySplines={ease} />
      </path>
      <path className="paint-inner" d={inner[0]}>
        <animate attributeName="d" dur="17s" repeatCount="indefinite" values={loop(inner)} calcMode="spline" keyTimes="0;0.33;0.66;1" keySplines={ease} />
      </path>
      {drops.map((d, i) => (
        <circle key={i} className="paint-drop" cx={d.x.toFixed(1)} cy={d.y.toFixed(1)} r={d.s.toFixed(1)}>
          <animate attributeName="r" dur={`${d.d.toFixed(1)}s`} begin={`${d.delay.toFixed(1)}s`} repeatCount="indefinite" values={`${d.s.toFixed(1)};${(d.s * 1.25).toFixed(1)};${d.s.toFixed(1)}`} />
        </circle>
      ))}
    </svg>
  );
}
