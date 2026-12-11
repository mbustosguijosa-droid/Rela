// Escena 3D de la entrada de Rela Music (three.js).
// «Estudio de papel»: el mismo estudio de grabación, pero dibujado como el fanzine de la web.
// Sombreado plano en dos o tres bandas (cel shading), contorno de tinta en cada objeto, paleta de
// risografía (papel, tinta, coral y tres tintas planas) y sombras de trama de puntos.
// Al abrirse, la cámara baja en grúa (en curva, ladeándose) desde mirar la mesa desde arriba (como una página)
// hasta la vista de 3/4, mientras los objetos se levantan uno a uno, como un libro desplegable. Después la cámara
// sigue al cursor con un muelle y respira un poco. El volumen despierta el estudio por etapas: los altavoces
// bombean al ritmo (92 BPM), salen ondas de tinta, y a tope llueve confeti de papel y la tinta late con cada golpe.
// En equipos lentos lo ambiental va «a doses» (12 imágenes por segundo, como la animación hecha a mano) y el trazo
// tiembla un poco en cada imagen (line boil). Al entrar, la cámara coge impulso y la pantalla del móvil se despega
// como una hoja de papel que vuela hasta llenar la vista con el color de la web: el paso a la página no tiene corte.

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { OutlineEffect } from "three/examples/jsm/effects/OutlineEffect.js";
import { drawLogoTile } from "@/lib/brand";

export type Person = { id?: string; name: string; handle?: string; avatar_url?: string | null; accent?: string };
export type Album = { id: number; cover: string; title: string };
export type ScreenAction = "enter" | "google" | "email" | "profile" | "messages" | "friends" | "explore" | `person:${string}` | `album:${string}`;
export type ScreenInfo = {
  me: (Person & { handle?: string }) | null;
  friends: (Person & { online: boolean })[];
  top4: Album[];
  online: Person[]; // otras personas conectadas (sin ti)
  onlineCount: number;
  /** Portadas pegadas en el estudio: lo último que has puntuado o, sin cuenta, lo más escuchado hoy. */
  wall: Album[];
  /** La canción que suena en la entrada (se pinta en el monitor); si no hay, la primera portada de la pared. */
  playing?: Album | null;
  labels: {
    online: string; onlineNow: string; you: string; google: string; email: string; enter: string;
    messages: string; friends: string; explore: string; nobody: string; top4: string; noFriends: string; profile: string; hi: string;
    wall: string; nowPlaying: string;
  };
  bg: string;
};
export type SceneOptions = {
  /** Versión ligera para equipos modestos: sin modelos pesados, menos resolución, sin paralaje. */
  lite: boolean;
  /** El fader (0 a 1) cambió con un gesto sobre la escena; `final` al soltar. */
  onLevel: (level: number, final: boolean) => void;
  /** Momentos que suenan: cada objeto que se despliega, el flexo y la hoja al despegarse. */
  cue: (kind: "pop" | "lamp" | "peel") => void;
  /** Versión elegida a mano (para probar): no se degrada sola ni baja la resolución. */
  forced?: boolean;
  /** La escena va lenta incluso en ligero: mejor pasar a la versión corta. */
  tooSlow?: () => void;
};

const ACC = "#ff6a3d"; // coral de Rela
// Paleta de risografía: el papel y la tinta de la web y cuatro tintas planas
const PAPER = "#f2ecdf", PAPER2 = "#fbf7ee", KRAFT = "#e2d3b6", INK = "#1b1814", INK2 = "#3b342d", GREY = "#a99d8b";
const RISO = { coral: ACC, yellow: "#ffd23f", teal: "#2fbfa6", lilac: "#b9a4ff", pink: "#ff8fab" };
const proxied = (u: string) => (u.startsWith("/") ? u : `/api/img?u=${encodeURIComponent(u)}`);
const imgCache = new Map<string, Promise<HTMLImageElement | null>>();
function loadImg(src: string) {
  if (!imgCache.has(src)) imgCache.set(src, new Promise((res) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => res(i); i.onerror = () => res(null); i.src = proxied(src); }));
  return imgCache.get(src)!;
}
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
};
// Ruido determinista (mismo estudio en cada visita)
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/* ---------- Texturas del estudio (dibujadas a tinta sobre papel) ---------- */
/** Paneles de espuma acústica: cuadros alternos con rayado a plumilla. */
const foamTex = () => canvasTex(256, 256, (g) => {
  g.fillStyle = PAPER; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(27,24,20,.55)"; g.lineWidth = 2;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const vertical = (x + y) % 2 === 0;
    for (let k = 0; k < 4; k++) {
      g.beginPath();
      if (vertical) { g.moveTo(x * 64 + k * 16 + 8, y * 64 + 6); g.lineTo(x * 64 + k * 16 + 8, y * 64 + 58); }
      else { g.moveTo(x * 64 + 6, y * 64 + k * 16 + 8); g.lineTo(x * 64 + 58, y * 64 + k * 16 + 8); }
      g.stroke();
    }
  }
}, [8, 3]);
/** Listones de la pared del fondo: papel con una línea de tinta entre listón y listón. */
const slatTex = () => canvasTex(512, 256, (g) => {
  g.fillStyle = PAPER; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 32; i++) { g.fillStyle = i % 2 ? "#ebe3d2" : PAPER; g.fillRect(i * 16, 0, 16, 256); g.fillStyle = "rgba(27,24,20,.4)"; g.fillRect(i * 16, 0, 1.5, 256); }
}, [6, 1]);
/** Tablero de la mesa: cartón kraft con vetas a lápiz. */
const woodTex = () => canvasTex(1024, 512, (g) => {
  g.fillStyle = "#efe3c9"; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(27,24,20,${0.04 + rnd() * 0.08})`; g.lineWidth = 1 + rnd() * 1.5; g.beginPath(); const y = rnd() * 512; g.moveTo(0, y); g.bezierCurveTo(340, y + 8 * (rnd() - 0.5), 680, y - 8 * (rnd() - 0.5), 1024, y + 3); g.stroke(); }
}, [2, 1]);
/** Suelo: baldosas de papel kraft con la junta a tinta. */
const floorTex = () => canvasTex(512, 512, (g) => {
  g.fillStyle = KRAFT; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(27,24,20,${rnd() * 0.05})`; g.fillRect(rnd() * 512, rnd() * 512, 2, 2); }
  g.strokeStyle = "rgba(27,24,20,.35)"; g.lineWidth = 3; g.strokeRect(0, 0, 512, 512);
}, [10, 10]);
/** El programa de música del ordenador, en papel: pistas de colores planos con su contorno. */
const dawTex = (W = 1024) => canvasTex(W, 576, (g) => {
  g.fillStyle = PAPER2; g.fillRect(0, 0, W, 576);
  g.fillStyle = PAPER; g.fillRect(0, 0, W, 40); g.fillRect(0, 40, 170, 536);
  g.fillStyle = INK; g.fillRect(0, 40, W, 2); g.fillRect(170, 40, 2, 536);
  g.font = "500 18px 'DM Mono', monospace"; g.fillText("new_song_v7 · 92 BPM", 190, 27);
  g.fillStyle = ACC; g.fillText("REC ●", W - 94, 27);
  const cols = [RISO.lilac, RISO.pink, RISO.teal, RISO.yellow, ACC, "#8fb8ff", RISO.lilac];
  for (let tr = 0; tr < 7; tr++) {
    const y = 60 + tr * 72, c = cols[tr % cols.length];
    g.fillStyle = c; g.fillRect(12, y + 10, 8, 46); g.fillStyle = "rgba(27,24,20,.5)"; g.fillRect(30, y + 22, 90, 6); g.fillRect(30, y + 38, 60, 5);
    let x = 180 + (tr * 37) % 120;
    while (x < W - 24) {
      const w = 80 + ((tr * 53 + x) % 170);
      g.fillStyle = c; g.fillRect(x, y, w, 62); g.strokeStyle = INK; g.lineWidth = 2.5; g.strokeRect(x, y, w, 62);
      g.lineWidth = 1.5; g.beginPath();
      for (let k = 4; k < w - 4; k += 4) { const a = Math.abs(Math.sin((x + k) * 0.13 + tr)) * Math.abs(Math.sin((x + k) * 0.021)) * 24; g.moveTo(x + k, y + 31 - a); g.lineTo(x + k, y + 31 + a); }
      g.stroke(); x += w + 20 + ((tr * 17) % 60);
    }
  }
});
/** Sombra de contacto en trama de puntos (como en una risografía): los puntos crecen hacia el centro. */
const halftoneTex = () => canvasTex(256, 256, (g) => {
  g.fillStyle = INK;
  for (let y = 4; y < 256; y += 9) for (let x = 4 + ((y / 9) % 2) * 4.5; x < 256; x += 9) {
    const d = Math.hypot(x - 128, y - 128) / 128; const r = Math.max(0, (1 - d * d)) * 3.6;
    if (r > 0.4) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  }
});
/** Interior de la cabina: luz morada que sale de arriba y de detrás. */
const boothRoomTex = () => canvasTex(256, 256, (g) => {
  // Fondo de risografía: amarillo con un sol coral en trama de puntos y cortinas a tinta
  g.fillStyle = RISO.yellow; g.fillRect(0, 0, 256, 256);
  g.fillStyle = ACC;
  for (let y = 3; y < 256; y += 7) for (let x = 3 + ((y / 7) % 2) * 3.5; x < 256; x += 7) { const d = Math.hypot(x - 150, y - 70) / 160; const r = Math.max(0, 1 - d) * 3.3; if (r > 0.3) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
  g.fillStyle = "rgba(27,24,20,.16)"; for (let i = 0; i < 8; i++) g.fillRect(i * 32, 0, 3, 256);
});
/**
 * Siluetas de la cabina (fondo transparente). Cada vez que se abre la entrada sale una distinta:
 * quien canta de perfil al micro, gorra y camiseta de baloncesto con cadenas, rastas largas con
 * chaqueta, y pelo despeinado con sudadera y mochila.
 */
const SILHOUETTES: ((g: CanvasRenderingContext2D) => void)[] = [
  // 1. De perfil cantando al micro, con cascos y la mano en el auricular
  (g) => {
    g.beginPath(); g.moveTo(120, 768); g.bezierCurveTo(110, 560, 170, 470, 260, 455); g.bezierCurveTo(350, 460, 400, 540, 410, 768); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(232, 470); g.lineTo(236, 380); g.lineTo(292, 380); g.lineTo(300, 470); g.closePath(); g.fill();
    g.beginPath(); g.ellipse(262, 318, 64, 78, -0.12, 0, 7); g.fill();
    g.beginPath(); g.moveTo(206, 312); g.quadraticCurveTo(186, 330, 198, 352); g.lineTo(214, 350); g.fill();
    g.beginPath(); g.ellipse(282, 266, 70, 48, 0.3, Math.PI, Math.PI * 2.1); g.fill();
    g.lineWidth = 15; g.beginPath(); g.arc(266, 318, 88, Math.PI * 1.05, Math.PI * 1.98); g.stroke();
    g.beginPath(); g.ellipse(300, 326, 30, 42, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(360, 560); g.quadraticCurveTo(390, 420, 334, 336); g.lineTo(312, 352); g.quadraticCurveTo(350, 440, 330, 560); g.closePath(); g.fill();
  },
  // 2. Gorra con visera, cabeza agachada, camiseta de tirantes y cadenas largas
  (g) => {
    g.beginPath(); g.moveTo(96, 768); g.lineTo(118, 560); g.quadraticCurveTo(130, 470, 196, 452); g.lineTo(316, 452); g.quadraticCurveTo(384, 470, 396, 560); g.lineTo(418, 768); g.closePath(); g.fill();
    // brazos sueltos a los lados
    g.beginPath(); g.moveTo(118, 520); g.quadraticCurveTo(84, 620, 92, 740); g.lineTo(124, 742); g.quadraticCurveTo(122, 640, 146, 560); g.fill();
    g.beginPath(); g.moveTo(396, 520); g.quadraticCurveTo(440, 600, 410, 690); g.lineTo(382, 676); g.quadraticCurveTo(396, 610, 368, 560); g.fill();
    g.beginPath(); g.moveTo(232, 456); g.lineTo(236, 400); g.lineTo(282, 400); g.lineTo(286, 456); g.closePath(); g.fill();
    g.beginPath(); g.ellipse(258, 352, 56, 66, 0.15, 0, 7); g.fill();
    // rastas cortas bajo la gorra
    for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(214 + i * 14, 400 + (i % 2) * 8, 6, 26, 0, 0, 7); g.fill(); }
    // gorra con visera hacia delante-arriba
    g.beginPath(); g.ellipse(258, 312, 66, 50, 0.1, Math.PI * 0.98, Math.PI * 2.04); g.fill(); // copa de la gorra
    g.beginPath(); g.ellipse(196, 318, 74, 13, 0.18, 0, 7); g.fill(); // visera plana hacia un lado
    // cadenas: brillo morado claro sobre la silueta
    g.save(); g.strokeStyle = "rgba(225,200,255,.55)"; g.lineWidth = 4;
    [[60, 70], [78, 104], [96, 150]].forEach(([w, d]) => { g.beginPath(); g.ellipse(258, 456, w, d, 0, 0.15, Math.PI - 0.15); g.stroke(); });
    g.restore();
  },
  // 3. Rastas largas y chaqueta abierta, girado de tres cuartos y sonriendo
  (g) => {
    g.beginPath(); g.moveTo(70, 768); g.quadraticCurveTo(70, 560, 150, 500); g.quadraticCurveTo(210, 470, 258, 476); g.quadraticCurveTo(330, 470, 384, 510); g.quadraticCurveTo(450, 570, 446, 768); g.closePath(); g.fill();
    // solapas de la chaqueta
    g.beginPath(); g.moveTo(150, 500); g.lineTo(96, 560); g.lineTo(140, 600); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(232, 470); g.lineTo(240, 400); g.lineTo(290, 400); g.lineTo(292, 470); g.closePath(); g.fill();
    g.beginPath(); g.ellipse(262, 336, 60, 74, -0.08, 0, 7); g.fill();
    // rastas cayendo a los lados
    for (let i = 0; i < 9; i++) {
      const x = 196 + i * 17, len = 150 + ((i * 37) % 70);
      g.beginPath(); g.moveTo(x, 280); g.quadraticCurveTo(x + (i < 4 ? -30 : 26), 280 + len / 2, x + (i < 4 ? -40 : 38), 280 + len); g.lineWidth = 11; g.lineCap = "round"; g.stroke();
    }
    g.beginPath(); g.ellipse(262, 288, 70, 40, 0, Math.PI, Math.PI * 2); g.fill();
    g.save(); g.strokeStyle = "rgba(225,200,255,.45)"; g.lineWidth = 3; g.beginPath(); g.ellipse(262, 474, 44, 18, 0, 0.2, Math.PI - 0.2); g.stroke(); g.restore();
  },
  // 4. Pelo despeinado, sudadera ancha, mochila y la mano en la cabeza
  (g) => {
    g.beginPath(); g.moveTo(112, 768); g.quadraticCurveTo(100, 600, 150, 520); g.quadraticCurveTo(200, 480, 258, 482); g.quadraticCurveTo(318, 480, 362, 520); g.quadraticCurveTo(410, 600, 400, 768); g.closePath(); g.fill();
    // brazo levantado hasta la cabeza
    g.beginPath(); g.moveTo(150, 530); g.quadraticCurveTo(110, 440, 150, 330); g.quadraticCurveTo(170, 290, 214, 288); g.lineTo(222, 322); g.quadraticCurveTo(186, 330, 180, 360); g.quadraticCurveTo(168, 440, 196, 520); g.closePath(); g.fill();
    // asa de la mochila asomando
    g.beginPath(); g.moveTo(368, 520); g.quadraticCurveTo(420, 560, 424, 680); g.lineTo(398, 690); g.quadraticCurveTo(392, 590, 352, 548); g.fill();
    g.beginPath(); g.moveTo(236, 486); g.lineTo(240, 420); g.lineTo(284, 420); g.lineTo(288, 486); g.closePath(); g.fill();
    g.beginPath(); g.ellipse(262, 362, 56, 68, 0.05, 0, 7); g.fill();
    // melena despeinada: mechones redondeados que caen sobre la frente y las orejas
    g.beginPath(); g.ellipse(266, 318, 78, 60, 0, 0, 7); g.fill();
    [[196, 352, 22, 40, 0.3], [328, 350, 22, 42, -0.3], [222, 372, 18, 30, 0.5], [306, 370, 18, 30, -0.4], [240, 280, 34, 22, -0.4], [298, 276, 36, 22, 0.5], [212, 300, 26, 26, 0], [326, 304, 26, 24, 0]]
      .forEach(([x, y, rx, ry, r]) => { g.beginPath(); g.ellipse(x, y, rx, ry, r, 0, 7); g.fill(); });
  },
  // 5. Rastas largas cayendo sobre la cara, cabeza agachada, camiseta y brazos pegados al cuerpo
  (g) => {
    g.beginPath(); g.moveTo(150, 768); g.lineTo(158, 600); g.quadraticCurveTo(166, 500, 214, 486); g.lineTo(306, 486); g.quadraticCurveTo(352, 500, 360, 600); g.lineTo(366, 768); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(166, 520); g.quadraticCurveTo(138, 620, 150, 748); g.lineTo(174, 748); g.quadraticCurveTo(170, 640, 190, 560); g.fill();
    g.beginPath(); g.moveTo(352, 520); g.quadraticCurveTo(384, 620, 370, 748); g.lineTo(346, 748); g.quadraticCurveTo(350, 640, 330, 560); g.fill();
    g.beginPath(); g.moveTo(240, 490); g.lineTo(244, 432); g.lineTo(282, 432); g.lineTo(288, 490); g.closePath(); g.fill();
    g.beginPath(); g.ellipse(262, 380, 52, 62, 0.1, 0, 7); g.fill();
    g.lineCap = "round";
    for (let i = 0; i < 13; i++) {
      const x = 200 + i * 10.5, len = 120 + ((i * 41) % 60), sway = (i - 6) * 3;
      g.lineWidth = 12; g.beginPath(); g.moveTo(x + 4, 312); g.quadraticCurveTo(x + sway, 312 + len * 0.6, x + sway * 1.6, 312 + len); g.stroke();
    }
    g.beginPath(); g.ellipse(262, 318, 70, 34, 0, Math.PI, Math.PI * 2); g.fill();
  },
  // 6. Capucha puesta, una mano junto a la cara y los brazos cruzados sobre el pecho
  (g) => {
    g.beginPath(); g.moveTo(80, 768); g.quadraticCurveTo(80, 560, 160, 500); g.quadraticCurveTo(210, 470, 262, 470); g.quadraticCurveTo(318, 470, 366, 500); g.quadraticCurveTo(446, 560, 446, 768); g.closePath(); g.fill();
    // capucha
    g.beginPath(); g.moveTo(178, 492); g.quadraticCurveTo(160, 380, 196, 300); g.quadraticCurveTo(262, 232, 330, 300); g.quadraticCurveTo(366, 380, 348, 492); g.closePath(); g.fill();
    // brazos cruzados (bloque horizontal ancho)
    g.beginPath(); g.moveTo(120, 640); g.quadraticCurveTo(262, 590, 410, 640); g.lineTo(410, 700); g.quadraticCurveTo(262, 660, 120, 700); g.closePath(); g.fill();
    // mano levantada junto a la cara
    g.beginPath(); g.moveTo(150, 600); g.quadraticCurveTo(120, 470, 168, 372); g.lineTo(196, 380); g.quadraticCurveTo(170, 470, 190, 590); g.closePath(); g.fill();
    g.beginPath(); g.ellipse(184, 360, 26, 34, 0.3, 0, 7); g.fill();
    // borde de la capucha con brillo
    g.save(); g.strokeStyle = "rgba(225,200,255,.45)"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(178, 492); g.quadraticCurveTo(160, 380, 196, 300); g.quadraticCurveTo(262, 232, 330, 300); g.quadraticCurveTo(366, 380, 348, 492); g.stroke(); // capucha
    g.beginPath(); g.moveTo(120, 640); g.quadraticCurveTo(262, 590, 410, 640); g.stroke(); g.beginPath(); g.moveTo(120, 700); g.quadraticCurveTo(262, 660, 410, 700); g.stroke(); // brazos
    g.beginPath(); g.moveTo(150, 600); g.quadraticCurveTo(120, 470, 168, 372); g.stroke(); g.beginPath(); g.ellipse(184, 360, 26, 34, 0.3, Math.PI * 0.7, Math.PI * 2.1); g.stroke(); // mano
    g.fillStyle = "rgba(0,0,0,.9)"; g.beginPath(); g.ellipse(262, 380, 50, 56, 0, 0, 7); g.fill(); // cara en sombra dentro de la capucha
    g.restore();
  },
];
const singerTex = (variant: number) => canvasTex(512, 768, (g) => {
  g.fillStyle = INK; g.strokeStyle = INK; g.lineJoin = "round";
  SILHOUETTES[variant % SILHOUETTES.length](g);
});
/** Cartel "for real music lovers": letra pintada a tinta con la sombra dura coral de la web. */
const neonCanvas = async (text: string, sub: string) => {
  try { await Promise.all([document.fonts.load("italic 500 120px Fraunces"), document.fonts.load("500 40px 'DM Mono'")]); } catch { /* sin fuentes: serif por defecto */ }
  const c = document.createElement("canvas"); c.width = 1400; c.height = 420;
  const g = c.getContext("2d")!;
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  // banderola de papel con borde de tinta, un poco torcida
  g.save(); g.translate(700, 210); g.rotate(-0.025);
  g.fillStyle = INK; roundRect(g, -628, -168, 1268, 352, 26); g.fill();
  g.fillStyle = PAPER2; roundRect(g, -640, -180, 1268, 352, 26); g.fill();
  g.strokeStyle = INK; g.lineWidth = 8; roundRect(g, -640, -180, 1268, 352, 26); g.stroke();
  g.font = "italic 500 128px Fraunces, Georgia, serif";
  g.fillStyle = ACC; g.fillText(text, -6 + 8, -32 + 8);
  g.fillStyle = INK; g.fillText(text, -6, -32);
  g.font = "500 34px 'DM Mono', monospace"; g.fillStyle = INK;
  g.fillText(sub.split("").join(String.fromCharCode(8202)), -6, 104);
  g.restore();
  return c;
};
/* ---------- Pantalla del móvil ---------- */
type Hit = { x: number; y: number; w: number; h: number; action: ScreenAction };
function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function fitText(g: CanvasRenderingContext2D, t: string, max: number) { let s = t; while (g.measureText(s).width > max && s.length > 2) s = s.slice(0, -2); return s === t ? s : s + "…"; }

async function drawScreen(g: CanvasRenderingContext2D, info: ScreenInfo): Promise<Hit[]> {
  // Se dibuja a 600 px de ancho lógico y se escala a la resolución real del canvas (más nitidez)
  const SC = g.canvas.width / 600; g.setTransform(SC, 0, 0, SC, 0, 0);
  const W = 600, H = g.canvas.height / SC, hits: Hit[] = [];
  const me = info.me;
  const meImg = me?.avatar_url ? await loadImg(me.avatar_url) : null;
  const covers = await Promise.all(info.top4.slice(0, 4).map((a) => loadImg(a.cover)));
  const friends = info.friends.slice(0, 4);
  const friendImgs = await Promise.all(friends.map((p) => (p.avatar_url ? loadImg(p.avatar_url) : Promise.resolve(null))));
  const people = info.online.slice(0, 4);
  const peopleImgs = await Promise.all(people.map((p) => (p.avatar_url ? loadImg(p.avatar_url) : Promise.resolve(null))));

  g.clearRect(0, 0, W, H);
  g.save(); roundRect(g, 0, 0, W, H, 78); g.clip();
  // Papel de la web, con la mancha coral de la portada asomando arriba a la derecha
  g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
  g.fillStyle = "rgba(255,106,61,.28)"; g.beginPath(); g.ellipse(W * 0.92, 40, 210, 170, -0.4, 0, 7); g.fill();
  g.strokeStyle = "rgba(27,24,20,.07)"; g.lineWidth = 2; for (let ly = 120; ly < H; ly += 46) { g.beginPath(); g.moveTo(0, ly); g.lineTo(W, ly); g.stroke(); }
  g.fillStyle = "#000"; roundRect(g, W / 2 - 78, 24, 156, 44, 22); g.fill();
  g.fillStyle = INK; g.font = "700 28px Figtree, sans-serif"; g.textAlign = "left"; g.fillText("9:41", 50, 58);
  g.textAlign = "right"; g.fillText("▮▮▮", W - 46, 58); g.textAlign = "left";

  const avatar = (x: number, y: number, size: number, img: HTMLImageElement | null, name: string, accent?: string, round = true) => {
    g.save(); if (round) { g.beginPath(); g.arc(x + size / 2, y + size / 2, size / 2, 0, 7); } else roundRect(g, x, y, size, size, size * 0.25); g.clip();
    if (img) g.drawImage(img, x, y, size, size);
    else { g.fillStyle = accent ?? "#6a5c7a"; g.fillRect(x, y, size, size); g.fillStyle = "#1b1424"; g.font = `700 ${size * 0.48}px Fraunces, Georgia, serif`; g.textAlign = "center"; g.fillText((name || "?")[0].toUpperCase(), x + size / 2, y + size * 0.66); g.textAlign = "left"; }
    g.restore();
  };
  /** Tarjeta de papel con borde de tinta y sombra dura (como los botones de la web). */
  const card = (x: number, y: number, w: number, h: number, r: number, fill = PAPER2, sh = 6) => {
    g.fillStyle = INK; roundRect(g, x + sh, y + sh, w, h, r); g.fill();
    g.fillStyle = fill; roundRect(g, x, y, w, h, r); g.fill();
    g.strokeStyle = INK; g.lineWidth = 3.5; roundRect(g, x, y, w, h, r); g.stroke();
  };
  const greenDot = (x: number, y: number, r = 9) => { g.fillStyle = INK; g.beginPath(); g.arc(x, y, r + 4, 0, 7); g.fill(); g.fillStyle = "#5fd39b"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const section = (y: number, text: string) => { g.fillStyle = "rgba(27,24,20,.6)"; g.font = "500 20px 'DM Mono', monospace"; g.fillText(text.toUpperCase(), 44, y); };
  const onlinePill = (x: number, y: number) => {
    g.font = "700 22px Figtree, sans-serif"; const w = g.measureText(info.labels.online).width + 58;
    card(x - w, y, w, 44, 22, "#d8f3e4", 3);
    g.fillStyle = "#5fd39b"; g.beginPath(); g.arc(x - w + 24, y + 22, 7, 0, 7); g.fill();
    g.fillStyle = "#14532d"; g.fillText(info.labels.online, x - w + 40, y + 30);
  };

  if (me) {
    avatar(44, 100, 92, meImg, me.name, me.accent);
    g.strokeStyle = me.accent ?? ACC; g.lineWidth = 5; g.beginPath(); g.arc(90, 146, 51, 0, 7); g.stroke();
    hits.push({ x: 40, y: 96, w: 300, h: 100, action: "profile" });
    g.fillStyle = INK; g.font = "800 40px Fraunces, Georgia, serif"; g.fillText(fitText(g, info.labels.hi, W - 380), 156, 140);
    g.fillStyle = "rgba(27,24,20,.6)"; g.font = "500 22px 'DM Mono', monospace"; g.fillText(`@${me.handle ?? ""}`, 158, 174);
    onlinePill(W - 40, 210);

    let y = 290; section(y, info.labels.top4);
    const cs = (W - 88 - 3 * 16) / 4;
    for (let i = 0; i < 4; i++) {
      const x = 44 + i * (cs + 16), yy = y + 18, img = covers[i], alb = info.top4[i];
      g.save(); roundRect(g, x, yy, cs, cs, 14); g.clip();
      if (img) g.drawImage(img, x, yy, cs, cs); else { g.fillStyle = "rgba(27,24,20,.06)"; g.fillRect(x, yy, cs, cs); g.fillStyle = "rgba(27,24,20,.35)"; g.font = "600 40px Figtree, sans-serif"; g.textAlign = "center"; g.fillText("+", x + cs / 2, yy + cs / 2 + 14); g.textAlign = "left"; }
      g.restore();
      g.strokeStyle = INK; g.lineWidth = 3.5; roundRect(g, x, yy, cs, cs, 14); g.stroke();
      g.fillStyle = ACC; g.beginPath(); g.arc(x + 20, yy + 20, 15, 0, 7); g.fill(); g.fillStyle = "#1b1424"; g.font = "700 18px Figtree, sans-serif"; g.textAlign = "center"; g.fillText(String(i + 1), x + 20, yy + 26); g.textAlign = "left";
      hits.push({ x, y: yy, w: cs, h: cs, action: alb ? `album:${alb.id}` : "profile" });
    }

    y = y + cs + 72; section(y, info.labels.friends);
    y += 16;
    if (!friends.length) {
      card(36, y, W - 78, 92, 26);
      g.fillStyle = "rgba(27,24,20,.6)"; g.font = "500 22px Figtree, sans-serif"; g.fillText(fitText(g, info.labels.noFriends, W - 130), 66, y + 54);
      hits.push({ x: 36, y, w: W - 72, h: 92, action: "friends" });
      y += 110;
    }
    friends.forEach((f, i) => {
      const ry = y + i * 92;
      card(36, ry, W - 78, 80, 24);
      avatar(52, ry + 12, 56, friendImgs[i], f.name, f.accent);
      if (f.online) greenDot(52 + 50, ry + 18, 7);
      g.fillStyle = INK; g.font = "700 25px Figtree, sans-serif"; g.fillText(fitText(g, f.name, W - 260), 126, ry + 38);
      g.fillStyle = "rgba(27,24,20,.55)"; g.font = "500 20px Figtree, sans-serif"; g.fillText(fitText(g, `@${f.handle ?? ""}`, W - 260), 126, ry + 64);
      g.fillStyle = INK; g.font = "700 30px Figtree, sans-serif"; g.fillText("›", W - 74, ry + 50);
      if (f.handle) hits.push({ x: 36, y: ry, w: W - 72, h: 80, action: `person:${f.handle}` });
    });
    y += friends.length * 92 + 8;

    const qs: [string, string, string, ScreenAction][] = [["✉", info.labels.messages, RISO.lilac, "messages"], ["♫", info.labels.explore, RISO.yellow, "explore"], ["☺", info.labels.friends, RISO.teal, "friends"], ["◎", info.labels.profile, RISO.pink, "profile"]];
    const qw = (W - 78 - 3 * 14) / 4;
    if (y + 110 < H - 210) qs.forEach(([ic, lb, c, a], i) => {
      const x = 36 + i * (qw + 14);
      card(x, y, qw, 100, 24, c, 5);
      g.fillStyle = INK; g.font = "700 34px Figtree, sans-serif"; g.textAlign = "center"; g.fillText(ic, x + qw / 2, y + 48);
      g.font = "700 18px Figtree, sans-serif"; g.fillText(fitText(g, lb, qw - 10), x + qw / 2, y + 82); g.textAlign = "left";
      hits.push({ x, y, w: qw, h: 100, action: a });
    });
  } else {
    g.fillStyle = INK; g.font = "800 60px Fraunces, Georgia, serif"; g.fillText("rela", 48, 150);
    onlinePill(W - 40, 112);
    const s = 112, gap = (W - 78 - 4 * s) / 3;
    const tile = (i: number, draw: (x: number, y: number) => void, label: string, a: ScreenAction) => {
      const x = 36 + i * (s + gap), y = 220; draw(x, y);
      g.fillStyle = INK; g.font = "600 21px Figtree, sans-serif"; g.textAlign = "center"; g.fillText(fitText(g, label, s + gap - 6), x + s / 2, y + s + 34); g.textAlign = "left";
      hits.push({ x, y, w: s, h: s, action: a });
    };
    tile(0, (x, y) => {
      card(x, y, s, s, 28, "#ffffff", 5);
      const cx = x + s / 2, cy = y + s / 2, r = 32;
      ([["#EA4335", -2.4, -0.7], ["#FBBC05", -0.7 - Math.PI, -2.4], ["#34A853", 0.7, 2.45], ["#4285F4", -0.05, 0.7]] as const).forEach(([c, a0, a1]) => { g.strokeStyle = c; g.lineWidth = 15; g.beginPath(); g.arc(cx, cy, r, a0, a1); g.stroke(); });
      g.fillStyle = "#4285F4"; g.fillRect(cx, cy - 7.5, r + 7, 15);
    }, info.labels.google, "google");
    const plain = (c1: string, ch: string) => (x: number, y: number) => { card(x, y, s, s, 28, c1, 5); g.fillStyle = INK; g.font = "700 52px Figtree, sans-serif"; g.textAlign = "center"; g.fillText(ch, x + s / 2, y + s / 2 + 19); g.textAlign = "left"; };
    tile(1, plain(PAPER2, "@"), info.labels.email, "email");
    tile(2, plain(RISO.yellow, "♫"), info.labels.explore, "explore");
    tile(3, plain(RISO.teal, "☺"), info.labels.friends, "friends");
    let y = 430; section(y, info.labels.onlineNow); y += 18;
    if (!people.length) { g.fillStyle = "rgba(27,24,20,.5)"; g.font = "500 22px Figtree, sans-serif"; g.fillText(info.labels.nobody, 44, y + 40); y += 70; }
    people.forEach((p, i) => {
      const x = 36 + i * (s + gap);
      avatar(x, y, s, peopleImgs[i], p.name, p.accent, false); g.strokeStyle = INK; g.lineWidth = 3.5; roundRect(g, x, y, s, s, s * 0.25); g.stroke(); greenDot(x + s - 8, y + 8);
      g.fillStyle = INK; g.font = "600 21px Figtree, sans-serif"; g.textAlign = "center"; g.fillText(fitText(g, p.name || "Rela", s + gap - 6), x + s / 2, y + s + 30); g.textAlign = "left";
      if (p.handle) hits.push({ x, y, w: s, h: s, action: `person:${p.handle}` });
    });
  }

  const dy = H - 196;
  card(32, dy, W - 70, 156, 50, PAPER2);
  const ix = W / 2 - 62, iy = dy + 18;
  drawLogoTile(g, ix, iy, 124);
  hits.push({ x: 32, y: dy, w: W - 64, h: 156, action: "enter" });
  g.restore();
  return hits;
}


/* ---------- Lo personal: carteles pegados y lo que suena en el ordenador ---------- */
/** Cartel pegado con cinta: la portada sobre papel, con borde de tinta, sombra dura y el título debajo. */
async function posterCanvas(a: Album) {
  const img = await loadImg(a.cover); if (!img) return null;
  const c = document.createElement("canvas"); c.width = 320; c.height = 384;
  const g = c.getContext("2d")!;
  g.fillStyle = INK; g.fillRect(12, 14, 304, 366);
  g.fillStyle = PAPER2; g.fillRect(2, 2, 304, 366);
  g.strokeStyle = INK; g.lineWidth = 5; g.strokeRect(2, 2, 304, 366);
  g.drawImage(img, 20, 22, 268, 268); g.lineWidth = 3; g.strokeRect(20, 22, 268, 268);
  g.fillStyle = INK; g.font = "700 25px Figtree, sans-serif"; g.textAlign = "center"; g.fillText(fitText(g, a.title, 268), 154, 334);
  g.save(); g.translate(154, 10); g.rotate(-0.07); g.fillStyle = "rgba(255,210,63,.82)"; g.fillRect(-58, -12, 116, 28); g.restore();
  return c;
}
/** Tira de papel con el rótulo de la pared ("Tus últimas notas" / "Hoy en tendencia"). */
const labelCanvas = (text: string) => {
  const c = document.createElement("canvas"); c.width = 900; c.height = 120;
  const g = c.getContext("2d")!;
  g.fillStyle = INK; g.fillRect(14, 16, 880, 100);
  g.fillStyle = PAPER2; g.fillRect(4, 4, 880, 100); g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(4, 4, 880, 100);
  g.fillStyle = INK; g.font = "500 48px 'DM Mono', monospace"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(fitText(g, text.toUpperCase(), 820).split("").join(String.fromCharCode(8202)), 444, 58);
  return c;
};
/** En el programa de música del ordenador: la portada que "suena" ahora, en la columna de la izquierda. */
async function paintNowPlaying(tex: THREE.CanvasTexture, a: Album | undefined, label: string) {
  if (!a) return;
  const img = await loadImg(a.cover); if (!img) return;
  const c = tex.image as HTMLCanvasElement, g = c.getContext("2d")!;
  g.fillStyle = PAPER; g.fillRect(0, 42, 170, 250);
  g.drawImage(img, 14, 56, 142, 142); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(14, 56, 142, 142);
  g.fillStyle = ACC; g.font = "500 15px 'DM Mono', monospace"; g.textAlign = "left"; g.fillText(`● ${label.toUpperCase()}`, 14, 224);
  // "Canción · Artista": la canción en negrita y el artista debajo
  const [song, by] = a.title.split(" · ");
  g.fillStyle = INK; g.font = "700 18px Figtree, sans-serif"; g.fillText(fitText(g, song, 146), 14, 250);
  if (by) { g.fillStyle = "#6b6255"; g.font = "500 15px Figtree, sans-serif"; g.fillText(fitText(g, by, 146), 14, 272); }
  tex.needsUpdate = true;
}

/* ---------- Escena ---------- */
export function createScene(container: HTMLElement, initial: ScreenInfo, onAction: (a: ScreenAction) => void, opts: SceneOptions) {
  let info = initial;
  let lite = opts.lite;
  // Reloj de la escena (ms): avanza con cada imagen, con tope por imagen, así un tirón o volver de otra pestaña
  // no hace saltar la animación. Para revisarla a cámara lenta: localStorage "rela:intro:slow" = 4 (4 veces más lenta).
  const TS = (() => { try { const v = Number(localStorage.getItem("rela:intro:slow")); return v > 0 ? 1 / v : 1; } catch { return 1; } })();
  let clock = 0, disposed = false;
  // Presupuesto de píxeles: en pantallas grandes la escena se dibuja a ~2 megapíxeles (antes 1,5x-2x: hasta 5 MP
  // dos veces por imagen, con el trazo). Con el antialias y el trazo grueso no se nota y va mucho más fluido.
  const BUDGET = lite ? 0.9e6 : 2.0e6;
  let cap = lite ? 1.25 : 2; // baja si la gráfica no llega; nunca vuelve a subir (eso causaba tirones al mover el ratón)
  const budgetDpr = () => {
    const w = Math.max(1, container.clientWidth), h = Math.max(1, container.clientHeight);
    return Math.max(lite ? 0.7 : 0.8, Math.min(window.devicePixelRatio || 1, cap, Math.sqrt(BUDGET / (w * h))));
  };
  let dpr = budgetDpr();
  const renderer = new THREE.WebGLRenderer({ antialias: !lite, powerPreference: "high-performance" });
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping; // colores de tinta exactos, como en la web
  renderer.info.autoReset = false;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  // El fondo es el papel de la web: lo lejano se funde con la página, como una ilustración sin marco
  // De noche (estilo «Noche» de la web) el estudio es el mismo, pero con la luz apagada: lo lejano se funde con el negro
  const night = document.documentElement.classList.contains("noche");
  const BG = night ? "#15120f" : PAPER;
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.FogExp2(BG, night ? 0.06 : 0.042);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 60);

  /* Medidas: la mesa está en y=0, el suelo en y=-1.15, el techo en y=4.6 */
  const FLOOR = -1.15, CEIL = 5.2, BACK = -13.5;

  /* Luces (pocas: cuesta poco en móviles) */
  // Cel shading: una luz principal marca las bandas (luz / sombra) y el cielo de papel rellena
  scene.add(night ? new THREE.HemisphereLight("#8f8fb8", "#2a2119", 0.9) : new THREE.HemisphereLight("#fffaf0", "#d8c9ad", 1.55));
  const key = new THREE.DirectionalLight(night ? "#ffd6a6" : "#fff8ec", night ? 1.2 : 2.5); key.position.set(-3.5, 6, 4); scene.add(key);
  const fill = new THREE.DirectionalLight(night ? "#9fb0ff" : "#fff3e6", night ? 0.35 : 0.55); fill.position.set(4, 2.5, 5); scene.add(fill);
  // Flexo sobre la mesa (a la izquierda del móvil): de noche es la luz que da calor a la escena
  const SHADE = new THREE.Vector3(-0.92, 1.92, 0.3), LIT = new THREE.Vector3(-0.45, 0, 1.15);
  const lampLight = night ? new THREE.PointLight("#ffc98f", 0, 7, 1.6) : null;
  if (lampLight) { lampLight.position.copy(SHADE).lerp(LIT, 0.15); scene.add(lampLight); }
  const spot = { target: new THREE.Object3D() }; // (antes un foco; se mantiene el punto al que miraba)

  const glowTex = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.25, "rgba(255,255,255,.35)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const blobTex = halftoneTex(), shadows: THREE.Mesh[] = []; // sombras de trama de puntos, no difuminadas
  const blob = (w: number, h: number, x: number, z: number, y = 0.004, rot = 0, opacity = 0.6) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: opacity * 0.5, depthWrite: false }));
    m.rotation.set(-Math.PI / 2, 0, rot); m.position.set(x, y, z); scene.add(m); shadows.push(m); return m;
  };
  /** Sombra de contacto del tamaño real del objeto (huella en el suelo/mesa), más oscura en el centro. */
  const contactShadow = (o: THREE.Object3D, opacity = 0.65, y = 0) => {
    const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
    blob(s.x * 1.25, s.z * 1.35, c.x, c.z, y + 0.004, 0, opacity);
  };
  /** Halo luminoso falso (sustituye al bloom, que es caro). */
  const halo = (color: string, size: number, pos: THREE.Vector3, opacity = 0.5) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
    s.scale.set(size, size, 1); s.position.copy(pos); s.visible = false; scene.add(s); return s;
  };
  /** Haz de luz volumétrico falso (cono aditivo). */
  const beamTex = canvasTex(64, 256, (g) => { const r = g.createLinearGradient(0, 0, 0, 256); r.addColorStop(0, "rgba(255,255,255,.55)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 256); });
  const beam = (color: string, top: THREE.Vector3, bottom: THREE.Vector3, r0: number, r1: number, opacity: number) => {
    const len = top.distanceTo(bottom);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, len, 32, 1, true), new THREE.MeshBasicMaterial({ map: beamTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    m.position.copy(top).add(bottom).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(bottom).normalize());
    scene.add(m); return m;
  };

  /* ===== Sala amplia ===== */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ map: floorTex(), roughness: 0.32, metalness: 0.25 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, FLOOR, -4); scene.add(floor);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(2.6, 48), new THREE.MeshStandardMaterial({ color: ACC, roughness: 1 }));
  rug.rotation.x = -Math.PI / 2; rug.scale.y = 0.6; rug.position.set(2.4, FLOOR + 0.005, -10.2); scene.add(rug);
  const foamMat = new THREE.MeshStandardMaterial({ map: foamTex(), roughness: 1 });
  const slatMat = new THREE.MeshStandardMaterial({ map: slatTex(), roughness: 0.75 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(22, CEIL - FLOOR), slatMat); back.position.set(0, (CEIL + FLOOR) / 2, BACK); scene.add(back);
  const sideL = new THREE.Mesh(new THREE.PlaneGeometry(21, CEIL - FLOOR), foamMat); sideL.rotation.y = Math.PI / 2; sideL.position.set(-7.5, (CEIL + FLOOR) / 2, -4.5); scene.add(sideL);
  const sideR = sideL.clone(); sideR.rotation.y = -Math.PI / 2; sideR.position.x = 7.5; scene.add(sideR);
  const ceilMat = new THREE.MeshStandardMaterial({ color: "#efe7d6", roughness: 1 }); ceilMat.userData.keepColor = true; // techo de papel (la tinta más cercana era amarilla)
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(22, 21), ceilMat); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, CEIL, -4.5); scene.add(ceil);
  // Tiras de luz en el techo, perdiéndose al fondo (dan profundidad)
  const stripMat = new THREE.MeshBasicMaterial({ color: "#dccfb6", toneMapped: false }); // carriles del techo, en papel
  [-3.2, 3.2].forEach((x) => { const s = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 16), stripMat); s.position.set(x, CEIL - 0.02, -5.5); scene.add(s); });
  // Tira LED morada a ras de suelo en la pared del fondo
  const floorLed = new THREE.Mesh(new THREE.BoxGeometry(20, 0.03, 0.03), new THREE.MeshBasicMaterial({ color: ACC, toneMapped: false })); floorLed.position.set(0, FLOOR + 0.05, BACK + 0.05); scene.add(floorLed);

  /* ===== Cabina de voz elevada, al fondo a la izquierda ===== */
  const BX = -4.3, BZ = -9.6, BY = 0.35; // centro de la cabina, frente de cristal en BZ, suelo de la cabina en BY
  const stage = new THREE.Mesh(new THREE.BoxGeometry(4.8, BY - FLOOR, 3.4), new THREE.MeshStandardMaterial({ color: RISO.lilac, roughness: 0.6 }));
  stage.position.set(BX, (BY + FLOOR) / 2, BZ - 1.4); scene.add(stage);
  const stageLed = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.025, 0.025), new THREE.MeshBasicMaterial({ color: ACC, toneMapped: false })); stageLed.position.set(BX, BY - 0.02, BZ + 0.31); scene.add(stageLed);
  [[1, 0.75], [0.5, 1.15]].forEach(([k, dz]) => { const hgt = (BY - FLOOR) * k; const st = new THREE.Mesh(new THREE.BoxGeometry(1.3, hgt, 0.4), stage.material); st.position.set(BX + 1.5, FLOOR + hgt / 2, BZ + dz - 0.4); scene.add(st); });
  // Interior iluminado
  const roomMat = new THREE.MeshBasicMaterial({ map: boothRoomTex(), side: THREE.BackSide, toneMapped: false, color: "#b9a3cc", fog: false });
  const roomBox = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.2, 2.6), roomMat); roomBox.position.set(BX, BY + 1.6, BZ - 1.32); scene.add(roomBox);
  // Fachada con ventana
  const wallMat = new THREE.MeshStandardMaterial({ color: RISO.lilac, roughness: 0.7 }); // cabina en tinta lila
  const WIN = { x0: BX - 1.5, x1: BX + 1.5, y0: BY + 0.75, y1: BY + 2.55 }, FX0 = BX - 2.4, FX1 = BX + 2.4, FY1 = BY + 3.6;
  const panel = (x0: number, x1: number, y0: number, y1: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.18), wallMat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, BZ); scene.add(m); };
  panel(FX0, FX1, BY, WIN.y0); panel(FX0, FX1, WIN.y1, FY1); panel(FX0, WIN.x0, WIN.y0, WIN.y1); panel(WIN.x1, FX1, WIN.y0, WIN.y1);
  const frameMat = new THREE.MeshStandardMaterial({ color: "#0d0b10", roughness: 0.35, metalness: 0.6 });
  [[0, WIN.y1, 3.1, 0.06], [0, WIN.y0, 3.1, 0.06], [-1.53, (WIN.y0 + WIN.y1) / 2, 0.06, 1.86], [1.53, (WIN.y0 + WIN.y1) / 2, 0.06, 1.86]].forEach(([x, y, w, h]) => { const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.22), frameMat); f.position.set(BX + x, y, BZ + 0.01); scene.add(f); });
  // Cristal con un reflejo diagonal
  const glassTex = canvasTex(256, 160, (g) => { g.fillStyle = "rgba(255,255,255,0)"; g.fillRect(0, 0, 256, 160); const r = g.createLinearGradient(0, 0, 256, 160); r.addColorStop(0.18, "rgba(255,255,255,0)"); r.addColorStop(0.26, "rgba(255,255,255,.22)"); r.addColorStop(0.32, "rgba(255,255,255,0)"); r.addColorStop(0.5, "rgba(255,255,255,0)"); r.addColorStop(0.55, "rgba(255,255,255,.1)"); r.addColorStop(0.6, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 256, 160); });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.8), new THREE.MeshBasicMaterial({ map: glassTex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.8 }));
  glass.position.set(BX, (WIN.y0 + WIN.y1) / 2, BZ + 0.1); scene.add(glass);
  // Quien canta: silueta a contraluz que se balancea al ritmo
  const singerPivot = new THREE.Group(); singerPivot.position.set(BX + 0.35, BY, BZ - 1.15); scene.add(singerPivot);
  const singer = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 2.18), new THREE.MeshBasicMaterial({ map: singerTex(Math.floor(Math.random() * SILHOUETTES.length)), transparent: true, toneMapped: false, fog: false, depthWrite: false }));
  singer.scale.setScalar(1.18); singer.position.y = 1.29; singerPivot.add(singer);
  // Su sombra proyectada en la pared del fondo de la cabina, más grande y difusa
  const shadow = new THREE.Mesh(singer.geometry, new THREE.MeshBasicMaterial({ map: (singer.material as THREE.MeshBasicMaterial).map, color: INK, transparent: true, opacity: 0.18, toneMapped: false, fog: false, depthWrite: false }));
  shadow.scale.setScalar(1.45); shadow.position.set(BX + 0.85, BY + 1.5, BZ - 2.56); scene.add(shadow);
  // Micro con antipop
  const micMat = new THREE.MeshBasicMaterial({ color: INK, fog: false });
  const micStand = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.7, 8), micMat); micStand.position.set(BX - 0.55, BY + 0.85, BZ - 0.8); scene.add(micStand);
  const micArm = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.5, 8), micMat); micArm.rotation.z = Math.PI / 2.6; micArm.position.set(BX - 0.38, BY + 1.72, BZ - 0.85); scene.add(micArm);
  const mic = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.16, 4, 10), micMat); mic.rotation.z = Math.PI / 2; mic.position.set(BX - 0.18, BY + 1.62, BZ - 0.88); scene.add(mic);
  const pop = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.012, 6, 24), micMat); pop.rotation.y = Math.PI / 2; pop.position.set(BX - 0.02, BY + 1.62, BZ - 0.9); scene.add(pop);
  const boothHalo = halo("#ff8a5c", 6.5, new THREE.Vector3(BX, BY + 1.7, BZ + 0.3), 0.32);
  const boothBeam = beam("#b57dff", new THREE.Vector3(BX - 0.2, BY + 3.0, BZ - 1.0), new THREE.Vector3(BX + 0.3, BY + 0.1, BZ - 1.1), 0.25, 1.1, 0.13);

  /* Neón "for real music lovers" encima de la cabina */
  const neonTex = new THREE.CanvasTexture(document.createElement("canvas")); neonTex.colorSpace = THREE.SRGBColorSpace;
  const neonMat = new THREE.MeshBasicMaterial({ map: neonTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false });
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.26), neonMat); neon.position.set(BX, FY1 - 0.5, BZ + 0.11); scene.add(neon);
  const neonHalo = halo("#ffb86b", 5.4, new THREE.Vector3(BX, FY1 - 0.55, BZ + 0.2), 0);
  neonCanvas("for real music lovers", "RELA MUSIC").then((c) => { neonTex.image = c; neonTex.needsUpdate = true; });

  /* Fondo: sofá, guitarra, lámpara y estanterías de vinilos (siluetas con poca luz) */
  const darkMat = new THREE.MeshStandardMaterial({ color: "#1a1620", roughness: 0.8 });
  const sofa = new THREE.Group();
  const seat = new THREE.Mesh(new RoundedBoxGeometry(3.0, 0.45, 1.0, 3, 0.12), darkMat); seat.position.y = 0.32; sofa.add(seat);
  const backrest = new THREE.Mesh(new RoundedBoxGeometry(3.0, 0.8, 0.3, 3, 0.12), darkMat); backrest.position.set(0, 0.75, -0.38); sofa.add(backrest);
  [-1.45, 1.45].forEach((x) => { const arm = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.6, 1.0, 3, 0.1), darkMat); arm.position.set(x, 0.48, 0); sofa.add(arm); });
  sofa.position.set(2.5, FLOOR, -12.2); scene.add(sofa);
  const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.2, 8), frameMat); lampPole.position.set(4.9, FLOOR + 1.1, -12.0); scene.add(lampPole);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 0.36, 24, 1, true), new THREE.MeshBasicMaterial({ color: RISO.yellow, side: THREE.DoubleSide, toneMapped: false }));
  shade.position.set(4.9, FLOOR + 2.25, -12.0); scene.add(shade);
  halo("#ffa45c", 2.6, new THREE.Vector3(4.9, FLOOR + 2.25, -11.9), 0.35);
  // Guitarra en su soporte
  const guitar = new THREE.Group();
  const gBody = new THREE.Mesh(new THREE.LatheGeometry([0, 0.2, 0.3, 0.32, 0.26, 0.2, 0.24, 0.27, 0.22, 0.1, 0].map((r, i) => new THREE.Vector2(r, i * 0.09)), 24), new THREE.MeshStandardMaterial({ color: "#5a2a1c", roughness: 0.35, metalness: 0.1 }));
  gBody.scale.z = 0.3; guitar.add(gBody);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.0, 0.04), darkMat); neck.position.y = 1.35; guitar.add(neck);
  guitar.position.set(0.4, FLOOR + 0.15, -12.9); guitar.rotation.z = 0.12; scene.add(guitar);
  // Estantería con vinilos
  // 42 fundas en una sola llamada de dibujo (antes, 42 mallas y 42 materiales: 84 llamadas con el trazo)
  const shelf = new THREE.Group();
  const sleeves = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.42, 0.38), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.7 }), 42);
  const sleeveO = new THREE.Object3D(), sleeveC = new THREE.Color();
  for (let r = 0; r < 3; r++) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.04, 0.4), frameMat); board.position.y = r * 0.55; shelf.add(board);
    for (let k = 0; k < 14; k++) {
      const h = 0.72 + rnd() * 0.25, l = 0.12 + rnd() * 0.18;
      sleeveO.position.set(-1.1 + k * 0.16 + rnd() * 0.03, r * 0.55 + 0.23, 0); sleeveO.rotation.z = (rnd() - 0.5) * 0.12; sleeveO.updateMatrix();
      sleeves.setMatrixAt(r * 14 + k, sleeveO.matrix); sleeves.setColorAt(r * 14 + k, sleeveC.set(l < 0.13 ? INK2 : h < 0.83 ? RISO.lilac : RISO.pink));
    }
  }
  shelf.add(sleeves);
  shelf.position.set(-0.6, FLOOR + 0.6, BACK + 0.25); scene.add(shelf);
  // Versión ligera: lo del fondo (que casi no se ve con la niebla) no se dibuja
  if (lite) [sofa, guitar, shelf, lampPole, shade].forEach((o) => { o.visible = false; o.userData.gone = true; });

  /* Pared de carteles en la tarima de la cabina: tus últimas notas o, sin cuenta, lo más escuchado hoy */
  const wallGroup = new THREE.Group(); wallGroup.position.set(BX - 0.75, -0.5, BZ + 0.32); wallGroup.scale.setScalar(0.0001); scene.add(wallGroup);
  let wallKey = "", wallAt = 0;
  const clearWall = () => wallGroup.children.slice().forEach((o) => { wallGroup.remove(o); const m = o as THREE.Mesh; m.geometry.dispose(); const mat = m.material as THREE.MeshBasicMaterial; mat.map?.dispose(); mat.dispose(); });
  const buildWall = async (list: Album[], label: string) => {
    const key = list.slice(0, 3).map((a) => a.id).join(",") + "|" + label;
    if (key === wallKey) return; wallKey = key;
    const canv = (await Promise.all(list.slice(0, 3).map(posterCanvas))).filter(Boolean) as HTMLCanvasElement[];
    if (key !== wallKey || disposed) return;
    clearWall();
    if (!canv.length) return;
    const W = 0.72, H = W * 384 / 320, aniso = renderer.capabilities.getMaxAnisotropy();
    canv.forEach((c, i) => {
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = aniso;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.02, toneMapped: false }));
      m.position.set(-0.95 + i * 0.95, -0.05 + (i % 2) * 0.04, i * 0.003); m.rotation.z = [0.05, -0.035, 0.03][i];
      m.userData.outlineParameters = { visible: false }; wallGroup.add(m);
    });
    const lt = new THREE.CanvasTexture(labelCanvas(label)); lt.colorSpace = THREE.SRGBColorSpace; lt.anisotropy = aniso;
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3 * 120 / 900), new THREE.MeshBasicMaterial({ map: lt, transparent: true, alphaTest: 0.02, toneMapped: false }));
    lab.position.set(0, 0.58, 0.01); lab.rotation.z = -0.012; lab.userData.outlineParameters = { visible: false }; wallGroup.add(lab);
    // Se "estampa" en la pared cuando termina de desplegarse el estudio (o en cuanto llega, si ya terminó)
    wallAt = Math.max(clock, t0 + 1100) || 1;
  };

  /* ===== Mesa de producción ===== */
  const desk = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.14, 3.6), new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.42, metalness: 0.08 }));
  desk.position.set(0, -0.07, 0.6); scene.add(desk);
  const deskEdge = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.02, 0.02), new THREE.MeshBasicMaterial({ color: ACC, toneMapped: false })); deskEdge.position.set(0, -0.15, -1.2); scene.add(deskEdge);
  [-3.4, 3.4].forEach((x) => { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 3.2), frameMat); leg.position.set(x, -0.65, 0.6); scene.add(leg); });

  // Controlador / mesa de mezclas con medidores que se mueven
  const mixer = new THREE.Group();
  const mixBody = new THREE.Mesh(new RoundedBoxGeometry(3.0, 0.12, 0.95, 2, 0.03), new THREE.MeshStandardMaterial({ color: "#151319", roughness: 0.4, metalness: 0.5 }));
  mixBody.position.y = 0.06; mixer.add(mixBody);
  const ch = 16, knobGeo = new THREE.CylinderGeometry(0.03, 0.035, 0.045, 12), faderGeo = new THREE.BoxGeometry(0.06, 0.035, 0.1);
  const knobs = new THREE.InstancedMesh(knobGeo, new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.2 }), ch * 3);
  // Los faders van en coral: son lo que se toca para entrar (el mismo color que el fader de la interfaz)
  const faders = new THREE.InstancedMesh(faderGeo, new THREE.MeshStandardMaterial({ color: ACC, roughness: 0.4, metalness: 0.1 }), ch);
  const meters = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 1, 0.012), new THREE.MeshBasicMaterial({ toneMapped: false }), ch);
  const m4 = new THREE.Matrix4(), colorsK = [RISO.lilac, RISO.pink, RISO.teal].map((c) => new THREE.Color(c));
  const chX = (i: number) => -1.35 + i * (2.7 / (ch - 1));
  for (let i = 0; i < ch; i++) {
    for (let r = 0; r < 3; r++) { m4.makeTranslation(chX(i), 0.14, -0.3 + r * 0.14); knobs.setMatrixAt(i * 3 + r, m4); knobs.setColorAt(i * 3 + r, colorsK[r]); }
    m4.makeTranslation(chX(i), 0.135, 0.3 - ((i * 7) % 5) * 0.04); faders.setMatrixAt(i, m4);
    meters.setColorAt(i, new THREE.Color(i % 5 === 4 ? ACC : RISO.teal));
  }
  for (let i = 0; i < ch; i++) { m4.makeScale(1, 0.1, 1).setPosition(chX(i), 0.17, -0.46); meters.setMatrixAt(i, m4); }
  mixer.add(knobs, faders, meters);
  mixer.position.set(0, 0, -0.55); scene.add(mixer); blob(3.6, 1.5, 0, -0.55, 0.004, 0, 0.5);

  // Pantalla del ordenador con la canción produciéndose
  const daw = new THREE.Group();
  const dawScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.07), new THREE.MeshBasicMaterial({ map: dawTex(), toneMapped: false }));
  const dawTexes: THREE.CanvasTexture[] = [(dawScreen.material as THREE.MeshBasicMaterial).map as THREE.CanvasTexture];
  daw.add(dawScreen);
  const bezel = new THREE.Mesh(new RoundedBoxGeometry(2.0, 1.17, 0.06, 2, 0.02), frameMat); bezel.position.z = -0.035; daw.add(bezel);
  const dstand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, 0.06), frameMat); dstand.position.set(0, -0.78, -0.07); daw.add(dstand);
  let phX0 = -0.7, phX1 = 0.9;
  let playhead = new THREE.Mesh(new THREE.PlaneGeometry(0.006, 0.98), new THREE.MeshBasicMaterial({ color: INK, toneMapped: false })); playhead.position.set(0, -0.02, 0.002); daw.add(playhead);
  daw.position.set(2.15, 1.05, -0.95); daw.rotation.y = -0.38; scene.add(daw);
  halo("#8e8cff", 3.2, new THREE.Vector3(2.15, 1.05, -1.0), 0.12);

  // Monitores de estudio
  const speakerMat = new THREE.MeshStandardMaterial({ color: "#121014", roughness: 0.45, metalness: 0.2 });
  const coneMat = new THREE.MeshStandardMaterial({ color: "#2a272e", roughness: 0.35, metalness: 0.4 });
  const ringMat = new THREE.MeshStandardMaterial({ color: ACC, roughness: 0.4, emissive: "#5a2fb0", emissiveIntensity: 0.6 });
  const woofers: THREE.Mesh[] = [], speakerGroups: THREE.Group[] = [];
  /** Lo que bombea al ritmo: los altavoces hechos con formas o, si cargan, los modelos reales. */
  const pumpers: THREE.Object3D[] = [];
  [[-3.0, 0.35], [3.2, -0.5]].forEach(([x, ry]) => {
    const sp = new THREE.Group();
    const box = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.95, 0.66, 3, 0.05), speakerMat); box.position.y = 0.475; sp.add(box);
    const woofer = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.05, 32), coneMat); woofer.rotation.x = Math.PI / 2; woofer.position.set(0, 0.32, 0.34); sp.add(woofer); woofers.push(woofer);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 8, 32), ringMat); ring.position.set(0, 0.32, 0.35); sp.add(ring);
    const tweeter = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.05, 0.04, 24), coneMat); tweeter.rotation.x = Math.PI / 2; tweeter.position.set(0, 0.73, 0.34); sp.add(tweeter);
    sp.position.set(x, 0, -0.8); sp.rotation.y = ry; scene.add(sp); speakerGroups.push(sp); pumpers.push(sp); blob(1.0, 1.0, x, -0.75, 0.004, 0, 0.55);
  });

  /* ===== Objetos cercanos ===== */
  const matte = new THREE.MeshStandardMaterial({ color: "#1a181d", roughness: 0.42, metalness: 0.15 });
  const leather = new THREE.MeshStandardMaterial({ color: "#2a252c", roughness: 0.55 });
  const metal = new THREE.MeshStandardMaterial({ color: "#d4d0da", roughness: 0.2, metalness: 1 });
  const accent = new THREE.MeshStandardMaterial({ color: ACC, roughness: 0.35, metalness: 0.3, emissive: "#3a1a70", emissiveIntensity: 0.3 });
  const rubber = new THREE.MeshStandardMaterial({ color: "#121113", roughness: 0.55 });

  /* Cascos de cerca, a la izquierda */
  const phones = new THREE.Group(), bandR = 0.9;
  const bandGroup = new THREE.Group();
  bandGroup.add(new THREE.Mesh(new THREE.TorusGeometry(bandR, 0.06, 20, 96, Math.PI), matte));
  const pad = new THREE.Mesh(new THREE.TorusGeometry(bandR - 0.045, 0.09, 20, 80, Math.PI * 0.62), leather); pad.rotation.z = Math.PI * 0.19; bandGroup.add(pad);
  const stitch = new THREE.Mesh(new THREE.TorusGeometry(bandR + 0.025, 0.01, 6, 80, Math.PI * 0.62), metal); stitch.rotation.z = Math.PI * 0.19; bandGroup.add(stitch);
  bandGroup.rotation.x = -Math.PI / 2; bandGroup.position.y = 0.29; phones.add(bandGroup);
  [-1, 1].forEach((side) => {
    const cup = new THREE.Group();
    const yoke = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.024, 10, 48, Math.PI), metal); yoke.rotation.x = -Math.PI / 2; yoke.position.set(0, 0.29, 0.04); yoke.rotation.z = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.42, 0.26, 64), matte); shell.scale.z = 1.22; shell.position.y = 0.19;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.39, 64, 16, 0, Math.PI * 2, 0, Math.PI / 2), matte); cap.scale.set(1, 0.18, 1.22); cap.position.y = 0.32;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.018, 8, 72), metal); ring.rotation.x = Math.PI / 2; ring.scale.y = 1.22; ring.position.y = 0.32;
    const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.02, 32), accent); dot.position.y = 0.39;
    const cushion = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.095, 16, 64), leather); cushion.rotation.x = Math.PI / 2; cushion.scale.y = 1.2; cushion.position.y = 0.08;
    cup.add(yoke, shell, cap, ring, dot, cushion); cup.position.set(side * bandR, 0, 0); phones.add(cup);
  });
  phones.scale.setScalar(0.66); phones.position.set(-1.95, 0, 0.8); phones.rotation.y = 0.55; scene.add(phones); const phonesShadow = blob(1.9, 1.3, -1.9, 0.85, 0.004, -0.5, 0.6);

  /* Móvil de pie en su soporte, bajo el foco */
  const phone = new THREE.Group();
  const PW = 0.88, PL = 1.84, PT = 0.07, TILT = 1.12; // inclinación desde la horizontal
  const body = new THREE.Mesh(new RoundedBoxGeometry(PW, PT, PL, 6, 0.14), new THREE.MeshStandardMaterial({ color: "#1d1b21", metalness: 0.85, roughness: 0.2 }));
  body.position.y = PT / 2; phone.add(body);
  const screenCanvas = document.createElement("canvas"); screenCanvas.width = 1200; screenCanvas.height = Math.round(1200 * (PL - 0.08) / (PW - 0.06));
  const sg = screenCanvas.getContext("2d")!;
  const screenTex = new THREE.CanvasTexture(screenCanvas); screenTex.colorSpace = THREE.SRGBColorSpace; screenTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(PW - 0.06, PL - 0.08), new THREE.MeshBasicMaterial({ map: screenTex, transparent: true, toneMapped: false }));
  screen.rotation.x = -Math.PI / 2; screen.position.y = PT + 0.002; phone.add(screen);
  const glassTop = new THREE.Mesh(new THREE.PlaneGeometry(PW - 0.04, PL - 0.04), new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.07, roughness: 0.04, metalness: 0.3, color: "#ffffff" }));
  glassTop.rotation.x = -Math.PI / 2; glassTop.position.y = PT + 0.004; phone.add(glassTop);
  const fadeMat = new THREE.MeshBasicMaterial({ color: info.bg, transparent: true, opacity: 0, toneMapped: false });
  const fade = new THREE.Mesh(new THREE.PlaneGeometry(PW - 0.06, PL - 0.08), fadeMat); fade.rotation.x = -Math.PI / 2; fade.position.y = PT + 0.006; phone.add(fade);
  const PZ = 0.7, lift = Math.sin(TILT) * PL / 2 + 0.06;
  phone.position.set(0, lift, PZ); phone.rotation.x = TILT; scene.add(phone);
  // Soporte
  const dockMat = new THREE.MeshStandardMaterial({ color: "#26232b", roughness: 0.3, metalness: 0.7 });
  const dockBase = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.05, 0.7, 2, 0.02), dockMat); dockBase.position.set(0, 0.025, PZ + 0.05); scene.add(dockBase);
  const bottomZ = PZ + Math.cos(TILT) * PL / 2;
  [-0.32, 0.32].forEach((x) => { const lip = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.1, 0.12, 2, 0.03), dockMat); lip.position.set(x, 0.08, bottomZ + 0.06); scene.add(lip); });
  phone.updateMatrixWorld();
  const pNormal = new THREE.Vector3(0, 1, 0).applyQuaternion(phone.quaternion), pTop = new THREE.Vector3(0, 0, -1).applyQuaternion(phone.quaternion);
  const dockBack = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.95, 0.05, 2, 0.02), dockMat); dockBack.rotation.x = TILT - Math.PI / 2;
  dockBack.position.copy(phone.position).addScaledVector(pNormal, -0.06).addScaledVector(pTop, -0.42); scene.add(dockBack);
  blob(1.6, 1.6, 0, PZ + 0.1, 0.004, 0, 0.7);
  phone.updateMatrixWorld();
  spot.target.position.set(0, 0.8, PZ);
  const poolTex = canvasTex(256, 256, (g) => { const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, "rgba(236,226,255,.3)"); r.addColorStop(1, "rgba(236,226,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.003, PZ + 0.3); pool.visible = false; scene.add(pool);
  const phoneHalo = halo("#a77bff", 3.4, new THREE.Vector3(0, lift, PZ - 0.25), 0.16);

  /* Cable de los cascos a la base del móvil */
  phones.updateMatrixWorld();
  const from = new THREE.Vector3(bandR, 0.1, 0.48).applyMatrix4(phones.matrixWorld);
  const jack = new THREE.Vector3(0, 0.04, bottomZ + 0.2);
  const curve = new THREE.CatmullRomCurve3([from, new THREE.Vector3(from.x + 0.1, 0.03, from.z + 0.6), new THREE.Vector3(-1.2, 0.028, bottomZ + 0.8), new THREE.Vector3(-0.3, 0.028, bottomZ + 0.6), jack]);
  let cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 0.022, 10), rubber); scene.add(cable);
  /** Rehace el cable desde un punto de los cascos hasta el conector del móvil. */
  const buildCable = (start: THREE.Vector3) => {
    scene.remove(cable); cable.geometry.dispose();
    // baja del auricular a la mesa, hace una curva suelta hacia delante y entra por abajo en el móvil
    const c = new THREE.CatmullRomCurve3([start, new THREE.Vector3(start.x + 0.04, 0.03, start.z + 0.12), new THREE.Vector3(start.x + 0.2, 0.024, start.z + 0.55), new THREE.Vector3((start.x + jack.x) / 2, 0.024, bottomZ + 0.8), new THREE.Vector3(-0.2, 0.024, bottomZ + 0.55), jack]);
    cable = new THREE.Mesh(new THREE.TubeGeometry(c, 220, 0.024, 12), rubber); scene.add(cable);
  };
  const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 16), rubber); plug.rotation.x = Math.PI / 2 - 0.35; plug.position.set(0, 0.07, bottomZ + 0.12); scene.add(plug);

  /* ===== Flexo: se enciende al terminar de desplegarse y el polvo flota en su luz ===== */
  const flexo = new THREE.Group(); scene.add(flexo);
  const lampMat = new THREE.MeshStandardMaterial({ color: ACC, roughness: 0.5 }), lampBase = new THREE.MeshStandardMaterial({ color: "#26232b", roughness: 0.5 });
  const UPV = new THREE.Vector3(0, 1, 0), lampDir = LIT.clone().sub(SHADE).normalize();
  const BASE = new THREE.Vector3(-1.72, 0.06, -0.4), ELBOW = new THREE.Vector3(-1.5, 1.14, -0.52), SHADE_TOP = SHADE.clone().addScaledVector(lampDir, -0.17);
  const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 10), lampMat); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UPV, b.clone().sub(a).normalize()); flexo.add(m); };
  const lb = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.06, 28), lampBase); lb.position.set(BASE.x, 0.03, BASE.z); flexo.add(lb);
  rod(BASE, ELBOW, 0.026); rod(ELBOW, SHADE_TOP, 0.026);
  [BASE, ELBOW].forEach((v) => { const j = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), lampBase); j.position.copy(v); flexo.add(j); });
  const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.25, 0.34, 28, 1, true), new THREE.MeshStandardMaterial({ color: RISO.yellow, roughness: 0.6, side: THREE.DoubleSide }));
  lampShade.position.copy(SHADE); lampShade.quaternion.setFromUnitVectors(UPV, lampDir.clone().negate()); flexo.add(lampShade);
  const bulbMat = new THREE.MeshBasicMaterial({ color: "#8a8172", toneMapped: false });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), bulbMat); bulb.position.copy(SHADE).addScaledVector(lampDir, 0.08); flexo.add(bulb);
  { const fb = new THREE.Vector3(BASE.x, 0, BASE.z); flexo.children.forEach((c) => c.position.sub(fb)); flexo.position.copy(fb); }
  blob(0.6, 0.6, BASE.x, BASE.z, 0.004, 0, 0.55);
  // Cono de luz (de día, tinta amarilla translúcida; de noche, luz cálida que suma)
  const MOUTH = SHADE.clone().addScaledVector(lampDir, 0.17), coneLen = MOUTH.distanceTo(LIT), R0 = 0.24, R1 = 0.78;
  const beamMat = new THREE.MeshBasicMaterial({ map: beamTex, color: night ? "#ffcf8a" : RISO.yellow, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false, blending: night ? THREE.AdditiveBlending : THREE.NormalBlending });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(R0, R1, coneLen, 40, 1, true), beamMat);
  cone.position.copy(MOUTH).add(LIT).multiplyScalar(0.5); cone.quaternion.setFromUnitVectors(UPV, lampDir.clone().negate()); scene.add(cone);
  const lampPoolTex = canvasTex(256, 256, (g) => { const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, night ? "rgba(255,200,130,.55)" : "rgba(255,210,63,.5)"); r.addColorStop(0.7, night ? "rgba(255,200,130,.18)" : "rgba(255,210,63,.16)"); r.addColorStop(1, "rgba(255,210,63,0)"); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
  const lampPool = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.0), new THREE.MeshBasicMaterial({ map: lampPoolTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: night ? THREE.AdditiveBlending : THREE.NormalBlending }));
  lampPool.rotation.x = -Math.PI / 2; lampPool.scale.y = 0.8; lampPool.position.set(LIT.x, 0.006, LIT.z); scene.add(lampPool);
  // Motas de polvo dentro del cono: suben despacio y giran, a doses como lo demás
  const dotTex = canvasTex(32, 32, (g) => { g.fillStyle = "#fff"; g.beginPath(); g.arc(16, 16, 13, 0, 7); g.fill(); });
  const DUST = lite ? 45 : 140, dustPos = new Float32Array(DUST * 3), motes = Array.from({ length: DUST }, () => ({ t: rnd(), a: rnd() * 7, r: Math.sqrt(rnd()) * 0.85, v: 0.012 + rnd() * 0.03, w: (rnd() - 0.5) * 0.6 }));
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({ map: night ? glowTex : dotTex, color: night ? "#ffd9a8" : "#fffaf0", size: night ? 0.045 : 0.022, transparent: true, opacity: 0, alphaTest: night ? 0 : 0.3, depthWrite: false, toneMapped: false, fog: false, blending: night ? THREE.AdditiveBlending : THREE.NormalBlending });
  const dust = new THREE.Points(dustGeo, dustMat); dust.frustumCulled = false; scene.add(dust);
  const side1 = new THREE.Vector3().crossVectors(lampDir, new THREE.Vector3(1, 0, 0)).normalize(), side2 = new THREE.Vector3().crossVectors(lampDir, side1).normalize();
  const moveDust = (dt: number) => {
    for (let i = 0; i < DUST; i++) {
      const m = motes[i];
      m.t -= m.v * dt; if (m.t < 0.04) { m.t = 0.96; m.a = rnd() * 7; }
      m.a += m.w * dt;
      const along = 0.05 + m.t * 0.9, rad = (R0 + (R1 - R0) * along) * m.r * 0.8;
      const x = MOUTH.x + lampDir.x * along * coneLen + (side1.x * Math.cos(m.a) + side2.x * Math.sin(m.a)) * rad;
      const y = MOUTH.y + lampDir.y * along * coneLen + (side1.y * Math.cos(m.a) + side2.y * Math.sin(m.a)) * rad;
      const z = MOUTH.z + lampDir.z * along * coneLen + (side1.z * Math.cos(m.a) + side2.z * Math.sin(m.a)) * rad;
      dustPos[i * 3] = x; dustPos[i * 3 + 1] = Math.max(0.02, y); dustPos[i * 3 + 2] = z;
    }
    dustGeo.getAttribute("position").needsUpdate = true;
  };
  moveDust(0);
  let lampAt = 0; // cuándo se encendió (en el reloj de la escena)
  const FLICKER = [1, 0.12, 0.85, 0.3, 1]; // se enciende parpadeando, como un flexo de verdad
  const setLamp = (k: number) => {
    beamMat.opacity = (night ? 0.32 : 0.5) * k; (lampPool.material as THREE.MeshBasicMaterial).opacity = k; dustMat.opacity = (night ? 0.9 : 0.95) * k;
    bulbMat.color.set(k > 0.5 ? "#fff6d8" : "#8a8172"); if (lampLight) lampLight.intensity = 9 * k;
  };

  /* Un vaso de lean (double cup) a la derecha */
  const foam = new THREE.MeshStandardMaterial({ color: "#f6f4f0", roughness: 0.92 }); foam.userData.noInk = true;
  const cupG = new THREE.Group();
  const Hc = 0.95, rb = 0.33, rt = 0.5;
  const prof = [new THREE.Vector2(0, 0), new THREE.Vector2(rb, 0), new THREE.Vector2(rt, Hc), new THREE.Vector2(rt - 0.03, Hc), new THREE.Vector2(rb - 0.03, 0.03), new THREE.Vector2(0, 0.03)];
  const outerCup = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), foam);
  const outerLip = new THREE.Mesh(new THREE.TorusGeometry(rt + 0.004, 0.028, 10, 64), foam); outerLip.rotation.x = Math.PI / 2; outerLip.position.y = Hc;
  const innerCup = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), foam); innerCup.position.y = 0.15;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(rt + 0.008, 0.046, 12, 72), foam); rim.rotation.x = Math.PI / 2; rim.position.y = Hc + 0.15;
  cupG.add(outerCup, outerLip, innerCup, rim);
  const drink = new THREE.Mesh(new THREE.CircleGeometry(rt - 0.05, 64), new THREE.MeshStandardMaterial({ color: "#8a3ad6", emissive: "#4d168f", emissiveIntensity: 0.7, roughness: 0.04, metalness: 0.1 }));
  drink.rotation.x = -Math.PI / 2; drink.position.y = Hc + 0.04; cupG.add(drink);
  const iceMat = new THREE.MeshStandardMaterial({ color: "#efe4ff", transparent: true, opacity: 0.62, roughness: 0.06 });
  const iceGeo = new RoundedBoxGeometry(0.15, 0.12, 0.15, 2, 0.035);
  for (let k = 0; k < 8; k++) { const a = k * 2.4, r = 0.07 + (k % 3) * 0.12; const c = new THREE.Mesh(iceGeo, iceMat); c.position.set(Math.cos(a) * r, Hc + 0.03 + (k % 2) * 0.035, Math.sin(a) * r); c.rotation.set(0.3 * (k % 3), a, 0.2 * (k % 2)); cupG.add(c); }
  cupG.scale.setScalar(0.66); cupG.position.set(1.25, 0, 1.0); scene.add(cupG); blob(1.05, 1.05, 1.3, 1.05, 0.004, 0, 0.6);
  halo("#9a4dff", 1.5, new THREE.Vector3(1.25, 0.8, 1.0), 0.18);

  /* ===== Modelos 3D reales: si cargan, sustituyen a las versiones hechas con formas ===== */
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const loadGLB = (url: string) => new Promise<THREE.Group | null>((res) => loader.load(url, (g) => res(disposed ? null : g.scene), undefined, () => res(null)));
  // En la versión ligera no se descargan los modelos grandes (casi 2 MB): se quedan las versiones hechas con formas
  const heavy = (url: string) => (lite ? Promise.resolve(null) : loadGLB(url));
  const meshesOf = (o: THREE.Object3D) => { const out: THREE.Mesh[] = []; o.traverse((m) => { if ((m as THREE.Mesh).isMesh) out.push(m as THREE.Mesh); }); return out; };
  /** Se queda con los triángulos de un lado (x<0 o x>0) para separar la pareja de altavoces. */
  const half = (geo: THREE.BufferGeometry, left: boolean) => {
    const pos = geo.getAttribute("position"), idx = geo.getIndex();
    const tri = idx ? idx.array : Array.from({ length: pos.count }, (_, i) => i);
    const keep: number[] = [];
    for (let i = 0; i < tri.length; i += 3) { const cx = pos.getX(tri[i]) + pos.getX(tri[i + 1]) + pos.getX(tri[i + 2]); if (left ? cx < 0 : cx >= 0) keep.push(tri[i], tri[i + 1], tri[i + 2]); }
    const g = new THREE.BufferGeometry(); for (const k of Object.keys(geo.attributes)) g.setAttribute(k, geo.getAttribute(k)); g.setIndex(keep); return g;
  };
  const paperMaps = new Set<THREE.Texture | null>(); // texturas que se conservan bajo el sombreado plano
  /* Lo que se levanta al abrirse (cerca, en medio y al fondo); los modelos reales se añaden al cargar */
  const propsNear: THREE.Object3D[] = [phones, cupG, flexo], propsMid: THREE.Object3D[] = [...speakerGroups, daw], propsFar: THREE.Object3D[] = [sofa, guitar, shelf];
  const models = Promise.all([
    // Altavoces: la pareja se separa y cada uno va a un lado de la mesa
    heavy("/models/speakers.glb").then((m) => {
      if (!m) return; m.updateMatrixWorld(true);
      const parts = meshesOf(m);
      speakerGroups.forEach((sp, i) => {
        const g = new THREE.Group();
        parts.forEach((p) => { const mesh = new THREE.Mesh(half(p.geometry, i === 0), p.material); mesh.applyMatrix4(p.matrixWorld); g.add(mesh); const mm = p.material as THREE.MeshStandardMaterial; if (mm.map) paperMaps.add(mm.map); });
        const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3()), k = 0.95 / (box.max.y - box.min.y);
        g.children.forEach((ch) => ch.position.sub(new THREE.Vector3(c.x, box.min.y, c.z)));
        const holder = new THREE.Group(); holder.add(g); g.scale.setScalar(k);
        holder.position.copy(sp.position); holder.rotation.copy(sp.rotation); scene.add(holder); sp.visible = false; sp.userData.gone = true; propsMid.push(holder); pumpers[i] = holder;
      });
    }),
    // Vaso: el modelo doble y encima la bebida morada con hielo
    loadGLB("/models/lean.glb").then((m) => {
      if (!m) return;
      const box = new THREE.Box3().setFromObject(m), sz = box.getSize(new THREE.Vector3()), k = 0.74 / sz.y;
      m.scale.setScalar(k); m.position.set(-(box.min.x + sz.x / 2) * k, -box.min.y * k, -(box.min.z + sz.z / 2) * k);
      meshesOf(m).forEach((p) => {
        const mat = p.material as THREE.MeshStandardMaterial;
        p.material = mat.color.getHex() === 0xe7e7e7 || mat.color.r > 0.85 ? foam : new THREE.MeshStandardMaterial({ color: "#8a3ad6", emissive: "#4d168f", emissiveIntensity: 0.7, roughness: 0.08 });
      });
      const real = new THREE.Group(); real.add(m);
      const rTop = (sz.x / 2) * k, H = sz.y * k;
      const surf = new THREE.Mesh(new THREE.CircleGeometry(rTop * 0.86, 48), drink.material); surf.rotation.x = -Math.PI / 2; surf.position.y = H * 0.9; real.add(surf);
      for (let q = 0; q < 6; q++) { const a = q * 2.4, r = rTop * (0.15 + (q % 3) * 0.22); const c = new THREE.Mesh(iceGeo, iceMat); c.scale.setScalar(0.62); c.position.set(Math.cos(a) * r, H * 0.9 + 0.02, Math.sin(a) * r); c.rotation.set(0.3 * (q % 3), a, 0.2); real.add(c); }
      real.position.copy(cupG.position); scene.add(real); cupG.visible = false; cupG.userData.gone = true; propsNear.push(real);
    }),
    // iPhone: el cuerpo real, con nuestra pantalla (la app) encima
    loadGLB("/models/iphone.glb").then((m) => {
      if (!m) return;
      const box = new THREE.Box3().setFromObject(m), k = (PL - 0.08) / ((box.max.y - box.min.y) * 0.965);
      const holder = new THREE.Group(); holder.add(m);
      m.position.set(-(box.min.x + box.max.x) / 2, -(box.min.y + box.max.y) / 2, -box.max.z);
      holder.scale.setScalar(k); holder.rotation.x = -Math.PI / 2; holder.position.y = PT + 0.001;
      meshesOf(m).forEach((p) => { const mat = p.material as THREE.MeshStandardMaterial; mat.envMapIntensity = 1.4; if (mat.metalness < 0.5 && mat.color.r > 0.5) { mat.metalness = 0.9; mat.roughness = 0.22; } });
      phone.add(holder); body.visible = false; glassTop.visible = false;
    }),
    // Cascos reales tumbados en plano sobre la mesa: los auriculares giran por su articulación (como al dejarlos de verdad)
    heavy("/models/headphones2.glb").then((m) => {
      if (!m) return;
      const bone = (n: string) => m.getObjectByName(n) ?? m.getObjectByName(n.replace(".", ""));
      const L = bone("Shell.L"), R = bone("Shell.R");
      if (L) L.rotation.y += Math.PI / 2;
      if (R) R.rotation.y -= Math.PI / 2;
      // las varillas de ajuste no siguen al giro de los auriculares: se ocultan para que no asomen
      meshesOf(m).forEach((p) => { p.frustumCulled = false; const mat = p.material as THREE.MeshStandardMaterial; mat.envMapIntensity = 1.3; if (p.geometry.getAttribute("position").count <= 40 || /^Cylinder00[23]$/.test(p.name)) p.visible = false; });
      const inner = new THREE.Group(); inner.add(m); inner.rotation.x = -Math.PI / 2; // almohadillas hacia la mesa
      const holder = new THREE.Group(); holder.add(inner);
      holder.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(holder, true), sz = box.getSize(new THREE.Vector3()), k = 1.25 / sz.x;
      inner.position.set(-(box.min.x + sz.x / 2), -box.min.y, -(box.min.z + sz.z / 2));
      holder.scale.setScalar(k); holder.position.set(-1.75, 0, 0.5); holder.rotation.y = -0.35; // diadema hacia el fondo
      scene.add(holder); phones.visible = false; phones.userData.gone = true; phonesShadow.visible = false; propsNear.unshift(holder);
      holder.updateMatrixWorld(true);
      // sombra suave del conjunto y una más oscura bajo cada auricular
      contactShadow(holder, 0.45);
      [-1, 1].forEach((side) => { const c = new THREE.Vector3(side * sz.x * 0.36, 0, sz.z * 0.15 - (box.min.z + sz.z / 2) * 0).applyMatrix4(holder.matrixWorld); blob(0.62, 0.62, c.x, c.z, 0.005, 0, 0.75); });
      // el cable sale del auricular más cercano al móvil
      const cups = [-1, 1].map((side) => new THREE.Vector3(side * sz.x * 0.36, 0.05 / k, 0).applyMatrix4(holder.matrixWorld));
      const start = cups[0].distanceTo(jack) < cups[1].distanceTo(jack) ? cups[0] : cups[1];
      start.y = 0.06;
      buildCable(start);
    }),
    // Monitor ultrapanorámico con la canción produciéndose en pantalla
    heavy("/models/monitor.glb").then((m) => {
      if (!m) return;
      const holder = new THREE.Group(); const inner = new THREE.Group(); inner.add(m); inner.rotation.y = -Math.PI / 2; holder.add(inner);
      holder.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(holder), sz = box.getSize(new THREE.Vector3()), k = 2.5 / sz.x;
      inner.position.set(-(box.min.x + sz.x / 2), -box.min.y, -(box.min.z + sz.z / 2));
      const scr = meshesOf(m).find((p) => (p.material as THREE.Material).name === "Screen");
      if (scr) {
        const tex = dawTex(1280); tex.flipY = false; dawTexes.push(tex); paintNowPlaying(tex, info.playing ?? info.wall[0], info.labels.nowPlaying);
        scr.material = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
        holder.updateMatrixWorld(true);
        const sb = new THREE.Box3().setFromObject(scr);
        playhead = new THREE.Mesh(new THREE.PlaneGeometry(0.02, (sb.max.y - sb.min.y) * 0.8), playhead.material);
        playhead.position.set(0, (sb.min.y + sb.max.y) / 2 - (sb.max.y - sb.min.y) * 0.02, sb.max.z + 0.01);
        phX0 = sb.min.x + (sb.max.x - sb.min.x) * 0.2; phX1 = sb.max.x - (sb.max.x - sb.min.x) * 0.03;
        holder.add(playhead);
      }
      meshesOf(m).forEach((p) => { if (p !== scr) (p.material as THREE.MeshStandardMaterial).envMapIntensity = 1.2; });
      holder.scale.setScalar(k); holder.position.set(2.05, 0, -1.05); holder.rotation.y = -0.38;
      scene.add(holder); daw.visible = false; daw.userData.gone = true; propsMid.push(holder);
      holder.updateMatrixWorld(true); contactShadow(holder, 0.6);
    }),
    // Sofá Chesterfield al fondo
    heavy("/models/sofa.glb").then((m) => {
      if (!m) return;
      const box = new THREE.Box3().setFromObject(m), sz = box.getSize(new THREE.Vector3()), k = 3.2 / sz.x;
      m.position.set(-(box.min.x + sz.x / 2), -box.min.y, -(box.min.z + sz.z / 2));
      const holder = new THREE.Group(); holder.add(m); holder.scale.setScalar(k);
      holder.position.copy(sofa.position); scene.add(holder); sofa.visible = false; sofa.userData.gone = true; propsFar.unshift(holder); if (lite) { holder.visible = false; holder.userData.gone = true; }
      holder.updateMatrixWorld(true); contactShadow(holder, 0.7, FLOOR);
    }),
  ]);

  /* ===== Aspecto de fanzine: materiales planos de risografía y contorno de tinta ===== */
  // Degradado de tres pasos (sombra, medio, luz) con filtro "más cercano": bandas limpias, sin difuminado
  const grad = new THREE.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, THREE.RedFormat);
  grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.generateMipmaps = false; grad.needsUpdate = true;
  const HUES: [number, string][] = [[14, RISO.coral], [47, RISO.yellow], [170, RISO.teal], [255, RISO.lilac], [340, RISO.pink]];
  const hsl = { h: 0, s: 0, l: 0 };
  /** Lleva cualquier color a la tinta de risografía más cercana (o a papel/gris/tinta si es neutro). */
  const riso = (c: THREE.Color) => {
    c.getHSL(hsl, THREE.SRGBColorSpace);
    if (hsl.l < 0.13 || (hsl.s < 0.3 && hsl.l < 0.3)) return INK2;
    if (hsl.s < 0.3) return hsl.l < 0.55 ? GREY : hsl.l < 0.8 ? "#dcd2c0" : PAPER2;
    const h = hsl.h * 360;
    return HUES.reduce((best, cur) => (Math.min(Math.abs(cur[0] - h), 360 - Math.abs(cur[0] - h)) < Math.min(Math.abs(best[0] - h), 360 - Math.abs(best[0] - h)) ? cur : best))[1];
  };
  const OUT = 0.0034; // grosor del trazo (relativo a la pantalla)
  const toonCache = new Map<THREE.Material, THREE.MeshToonMaterial>(), inks: THREE.MeshToonMaterial[] = [];
  /** Texturas propias (papel, kraft, espuma, listones) que se conservan tal cual bajo el sombreado plano. */
  const toonify = (root: THREE.Object3D) => root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const flat = mesh.geometry?.type === "PlaneGeometry" || mesh.geometry?.type === "CircleGeometry";
    const conv = (m: THREE.Material) => {
      if (!(m as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
        // Pantallas, sombras y brillos: sin trazo
        if (!(m as THREE.MeshToonMaterial).isMeshToonMaterial) m.userData.outlineParameters = { visible: false };
        return m;
      }
      const std = m as THREE.MeshStandardMaterial;
      let t = toonCache.get(std);
      if (!t) {
        const keep = paperMaps.has(std.map) || !!std.userData.keepColor;
        t = new THREE.MeshToonMaterial({ color: keep ? std.color : riso(std.color), map: keep ? std.map : null, gradientMap: grad, transparent: std.transparent, opacity: std.opacity, side: std.side, alphaTest: std.alphaTest });
        t.userData.outlineParameters = { thickness: OUT, visible: !std.transparent && !std.userData.noInk };
        toonCache.set(std, t); inks.push(t);
      }
      if (flat) t.userData.outlineParameters.visible = false; // paredes y suelo: el trazo lo ponen los objetos
      return t;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(conv) : conv(mesh.material);
  });
  [foamMat.map, slatMat.map, (floor.material as THREE.MeshStandardMaterial).map, (desk.material as THREE.MeshStandardMaterial).map].forEach((m) => paperMaps.add(m));
  const effect = new OutlineEffect(renderer, { defaultThickness: OUT, defaultColor: new THREE.Color(INK).toArray(), defaultAlpha: 1, defaultKeepAlive: true });

  /* Cámara: empieza mirando la mesa desde arriba (como una página) y entra en grúa hasta la vista de 3/4 */
  const target = new THREE.Vector3(), startPos = new THREE.Vector3(), look = new THREE.Vector3();
  const topPos = new THREE.Vector3(), topLook = new THREE.Vector3(0, 0, 0.35), topUp = new THREE.Vector3(0, 0, -1), UP = new THREE.Vector3(0, 1, 0);
  const camRight = new THREE.Vector3(), camUp = new THREE.Vector3(), crane = new THREE.Vector3();
  let baseFov = 40, fromFov = 40, roll = 0, fromRoll = 0, idleAt = 0;
  const BPM = 92, beatMs = 60000 / BPM;
  const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
  let going: { p: number; ms: number; done: () => void; calm?: boolean; burst?: boolean } | null = null;
  let opening: { at: number } | null = null;
  // Con "reducir movimiento" se omite la apertura (cámara y objetos que saltan) y el final es un fundido
  const calm = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Paralaje con muelle: la cámara sigue al ratón, al dedo o a la inclinación del móvil con algo de inercia
  // (se pasa un pelín y vuelve, como una cámara en mano). Al subir el fader se acerca.
  const par = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
  let level = 0, energy = 0, touched = false, dirty = false, hint = 0;
  // Pulso del ritmo (0-1, sube de golpe y cae), cuánto tiembla la cámara a tope y el «golpe» de lente en cada tiempo
  let pulse = 0, hot = 0, shakeT = 0;
  const setFov = (f: number) => { if (Math.abs(f - camera.fov) > 0.002) { camera.fov = f; camera.updateProjectionMatrix(); } };
  function idleCamera() {
    // Se acerca más cuanto más alto (con curva: al principio poco, al final se mete en la mesa)
    camera.position.copy(startPos).lerp(target, energy * 0.035 + energy * energy * 0.055);
    camera.position.addScaledVector(camRight, par.x * 0.34).addScaledVector(camUp, par.y * 0.18);
    // El punto al que mira se mueve menos que la cámara: así hay paralaje de verdad (lo cercano se desplaza más)
    look.copy(target).addScaledVector(camRight, par.x * 0.12).addScaledVector(camUp, par.y * 0.06);
    if (!calm && !lite) {
      const t = clock, bw = clamp01((t - idleAt) / 1200); // entra poco a poco al acabar la apertura
      // Respiración de cámara en mano, casi imperceptible: la escena nunca está congelada
      camera.position.addScaledVector(camUp, Math.sin(t * 0.0011) * 0.016 * bw).addScaledVector(camRight, Math.sin(t * 0.00071 + 1) * 0.02 * bw);
      // A tope, la cámara vibra con la música (suave, con senos: nada de ruido a saltos)
      if (hot > 0.01) { const a = hot * 0.012; camera.position.addScaledVector(camRight, (Math.sin(t * 0.051) + Math.sin(t * 0.083)) * a).addScaledVector(camUp, (Math.sin(t * 0.067 + 2) + Math.sin(t * 0.029)) * a); }
    }
    camera.up.copy(UP); camera.lookAt(look);
    if (!calm && !lite) {
      // Se inclina un poco hacia el lado del cursor y, a tope, se balancea con el ritmo (plano holandés)
      roll = -par.x * 0.018 + Math.sin((clock - t0) / beatMs * Math.PI) * 0.012 * hot; camera.rotateZ(roll);
      setFov(baseFov - energy * 1.1 - pulse * 0.8 * energy);
    } else { roll = 0; setFov(baseFov); }
  }
  let resizeRaf = 0;
  function fit() {
    const w = container.clientWidth, h = container.clientHeight;
    const d = budgetDpr(); if (Math.abs(d - dpr) > 0.01) { dpr = d; renderer.setPixelRatio(dpr); }
    renderer.setSize(w, h, false); effect.setSize(w, h); camera.aspect = w / h;
    if (camera.aspect < 0.8) { baseFov = 68; startPos.set(0.95, 2.45, 4.25); target.set(-0.95, 0.75, -3.0); }
    else if (camera.aspect < 1.25) { baseFov = 52; startPos.set(-0.05, 2.45, 4.7); target.set(-1.1, 0.7, -3.0); }
    else { baseFov = 40; startPos.set(-0.25, 2.55, 4.85); target.set(-0.7, 0.55, -3.0); }
    topPos.set(0, camera.aspect < 0.8 ? 8.6 : 6.4, 0.55);
    // Punto de control de la grúa de apertura: alto y a la derecha, para que la cámara baje en curva
    crane.set(2.6, topPos.y * 0.95, 3.4);
    camera.fov = baseFov; camera.updateProjectionMatrix();
    const fwd = target.clone().sub(startPos).normalize(); camRight.crossVectors(fwd, UP).normalize(); camUp.crossVectors(camRight, fwd).normalize();
    if (!going && !opening) idleCamera();
  }

  /* Faders de la mesa: suben con tu gesto. Si aún no has tocado nada, se insinúan cada poco. */
  const placeFaders = () => {
    const L = Math.min(1, level + hint);
    for (let i = 0; i < ch; i++) { m4.makeTranslation(chX(i), 0.135, 0.42 - L * 0.32 + ((i * 7) % 5) * 0.012 * (1 - L)); faders.setMatrixAt(i, m4); }
    faders.instanceMatrix.needsUpdate = true;
  };
  placeFaders();
  const setLevelInternal = (x: number) => { level = Math.max(0, Math.min(1, x)); if (level > 0) touched = true; placeFaders(); dirty = true; };

  /* ===== Confeti de papel: a tope sale de los altavoces y al entrar, del móvil. Cae revoloteando y se posa ===== */
  const CONF = lite ? 70 : 220;
  // Papel blanco con borde de tinta: el color de cada trozo tiñe el papel y el borde se queda negro
  const confTex = canvasTex(24, 36, (g) => { g.fillStyle = INK; g.fillRect(0, 0, 24, 36); g.fillStyle = "#fff"; g.fillRect(3, 3, 18, 30); });
  const confMat = new THREE.MeshBasicMaterial({ map: confTex, side: THREE.DoubleSide, toneMapped: false });
  confMat.userData.outlineParameters = { visible: false };
  const confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.06, 0.09), confMat, CONF);
  confetti.frustumCulled = false; confetti.visible = false; confetti.renderOrder = 60;
  const overlay = new THREE.Scene(); overlay.add(confetti);
  const cP = new Float32Array(CONF * 3), cV = new Float32Array(CONF * 3), cR = new Float32Array(CONF * 3), cW = new Float32Array(CONF * 3), cL = new Float32Array(CONF), cK = new Float32Array(CONF);
  const cQ = new THREE.Quaternion(), cE = new THREE.Euler(), cPos = new THREE.Vector3(), cScl = new THREE.Vector3(), cM = new THREE.Matrix4();
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), confCols = [RISO.coral, RISO.yellow, RISO.teal, RISO.lilac, RISO.pink, PAPER2].map((c) => new THREE.Color(c));
  for (let i = 0; i < CONF; i++) { confetti.setMatrixAt(i, ZERO); confetti.setColorAt(i, confCols[i % confCols.length]); }
  let cNext = 0, cAlive = 0;
  /** Lanza n trozos desde `o` hacia `dir` (velocidad en unidades/s y dispersión). */
  const burst = (o: THREE.Vector3, dir: THREE.Vector3, n: number, speed: number, spread: number) => {
    if (calm) return;
    for (let k = 0; k < n; k++) {
      const i = cNext, j = i * 3; cNext = (cNext + 1) % CONF;
      const v = speed * (0.55 + Math.random() * 0.7);
      cP[j] = o.x + (Math.random() - 0.5) * 0.12; cP[j + 1] = o.y + (Math.random() - 0.5) * 0.12; cP[j + 2] = o.z + (Math.random() - 0.5) * 0.12;
      cV[j] = dir.x * v + (Math.random() - 0.5) * spread; cV[j + 1] = dir.y * v + (Math.random() - 0.5) * spread; cV[j + 2] = dir.z * v + (Math.random() - 0.5) * spread;
      cR[j] = Math.random() * 6.28; cR[j + 1] = Math.random() * 6.28; cR[j + 2] = Math.random() * 6.28;
      cW[j] = (Math.random() - 0.5) * 16; cW[j + 1] = (Math.random() - 0.5) * 10; cW[j + 2] = (Math.random() - 0.5) * 16;
      cL[i] = 2.6 + Math.random() * 1.6; cK[i] = 0.75 + Math.random() * 0.6;
    }
    cAlive = CONF; confetti.visible = true;
  };
  function moveConfetti(dts: number) {
    if (!cAlive || dts <= 0) return;
    let alive = 0; const drag = Math.exp(-2.4 * dts);
    for (let i = 0; i < CONF; i++) {
      if (cL[i] <= 0) continue;
      const j = i * 3;
      cL[i] -= dts;
      if (cL[i] <= 0) { confetti.setMatrixAt(i, ZERO); continue; }
      alive++;
      // Encima de la mesa se posa sobre ella; fuera, cae hasta el suelo
      const onDesk = cP[j] > -3.55 && cP[j] < 3.55 && cP[j + 2] > -1.15 && cP[j + 2] < 2.35 && cP[j + 1] > -0.05;
      const ground = onDesk ? 0.008 : FLOOR + 0.008;
      if (cP[j + 1] > ground) {
        // Papel: cae despacio (resistencia del aire fuerte), revolotea de lado a lado y gira
        cV[j] *= drag; cV[j + 2] *= drag; cV[j + 1] = Math.max(-0.9, cV[j + 1] * drag - 5.5 * dts);
        const flutter = Math.sin(cL[i] * 6 + i) * 0.5;
        cP[j] += (cV[j] + flutter) * dts; cP[j + 1] += cV[j + 1] * dts; cP[j + 2] += (cV[j + 2] + flutter * 0.4) * dts;
        cR[j] += cW[j] * dts; cR[j + 1] += cW[j + 1] * dts; cR[j + 2] += cW[j + 2] * dts;
        if (cP[j + 1] <= ground) { cP[j + 1] = ground; cR[j] = -Math.PI / 2; cR[j + 1] = 0; cL[i] = Math.min(cL[i], 1.6); } // se posa plano
      }
      const k = cK[i] * Math.min(1, cL[i] / 0.5); // al final se encoge
      cQ.setFromEuler(cE.set(cR[j], cR[j + 1], cR[j + 2])); cPos.set(cP[j], cP[j + 1], cP[j + 2]); cScl.set(k, k, k);
      confetti.setMatrixAt(i, cM.compose(cPos, cQ, cScl));
    }
    confetti.instanceMatrix.needsUpdate = true;
    cAlive = alive; if (!alive) confetti.visible = false;
  }

  /* ===== Ondas de tinta: a partir de media potencia, cada golpe sale de los altavoces como un círculo dibujado ===== */
  const ringGeo = new THREE.RingGeometry(0.88, 1, 48);
  const rings = Array.from({ length: 8 }, () => {
    const mat = new THREE.MeshBasicMaterial({ color: night ? "#f1e8d6" : INK, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    mat.userData.outlineParameters = { visible: false };
    const m = new THREE.Mesh(ringGeo, mat); m.visible = false; scene.add(m);
    return { m, mat, at: -1e9 };
  });
  let ringNext = 0;
  const RING_MS = beatMs * 1.15, fwdTmp = new THREE.Vector3();
  const spawnRing = (o: THREE.Object3D, strength: number) => {
    const r = rings[ringNext]; ringNext = (ringNext + 1) % rings.length;
    const ry = o.rotation.y; fwdTmp.set(Math.sin(ry), 0, Math.cos(ry));
    r.m.position.copy(o.position).addScaledVector(fwdTmp, 0.36); r.m.position.y = 0.42; r.m.rotation.set(0, ry, 0);
    r.at = clock; r.m.userData.k = strength; r.m.visible = true;
  };
  function moveRings() {
    for (const r of rings) {
      if (!r.m.visible) continue;
      const p = (clock - r.at) / RING_MS;
      if (p >= 1) { r.m.visible = false; continue; }
      const s = 0.14 + (1 - Math.pow(1 - p, 3)) * 0.42; r.m.scale.set(s, s, s);
      r.mat.opacity = (1 - p) * (1 - p) * 0.7 * r.m.userData.k;
    }
  }

  /* Libro desplegable: cada objeto se levanta de la mesa con estirar y encoger (squash & stretch) */
  type Pop = { o: THREE.Object3D; s: THREE.Vector3; at: number; cued?: boolean };
  let pops: Pop[] = [];
  const OPEN_MS = 1750, POP_MS = 460, STEP = 1000 / 12; // "a doses": 12 imágenes por segundo
  const backOut = (x: number, c = 1.9) => 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
  const collectPops = () => {
    const visibleOnes = (list: THREE.Object3D[]) => list.filter((o) => o.visible && o.parent);
    // de delante a atrás y de la mano al fondo: primero lo que vas a tocar
    const order = visibleOnes([phone, dockBase, dockBack, cable, plug, ...propsNear, mixer, ...propsMid, ...propsFar]);
    pops = order.map((o, i) => ({ o, s: o.scale.clone(), at: 180 + i * 56 }));
    pops.forEach((q) => { q.o.visible = false; });
    shadows.forEach((m) => { m.userData.base = m.userData.base ?? (m.material as THREE.MeshBasicMaterial).opacity; (m.material as THREE.MeshBasicMaterial).opacity = 0; });
  };
  const popAt = (el: number) => {
    let busy = false;
    for (const q of pops) {
      const p = Math.min(1, Math.max(0, (el - q.at) / POP_MS));
      if (p < 1) busy = true;
      if (p > 0 && !q.cued) { q.cued = true; opts.cue("pop"); }
      q.o.visible = p > 0 && !q.o.userData.gone;
      // crece con rebote y se estira al subir / se ensancha al caer (estirar y encoger)
      const k = Math.max(0.0001, backOut(p)), w = Math.sin(p * Math.PI) * (1 - p);
      q.o.scale.set(q.s.x * k * (1 - w * 0.25), q.s.y * k * (1 + w * 0.5), q.s.z * k * (1 - w * 0.25));
    }
    // las sombras de trama aparecen cuando ya está todo en su sitio
    const sp = Math.min(1, Math.max(0, (el - 900) / 500));
    shadows.forEach((m) => { (m.material as THREE.MeshBasicMaterial).opacity = m.userData.base * sp; });
    return busy || sp < 1;
  };
  const finishPops = () => { pops.forEach((q) => { q.o.scale.copy(q.s); q.o.visible = !q.o.userData.gone; }); pops = []; shadows.forEach((m) => { if (m.userData.base !== undefined) (m.material as THREE.MeshBasicMaterial).opacity = m.userData.base; }); };
  /** Grúa de apertura: curva desde arriba (la mesa como una página) hasta la vista de 3/4, con un pase final suave. */
  function openingCamera(el: number) {
    const p = Math.min(1, el / OPEN_MS);
    // Arranca despacio, acelera y frena pasándose un 2 % (como una grúa de verdad)
    const u = backOut(1 - Math.cos((p * Math.PI) / 2), 0.55), uc = Math.min(1, u), a = 1 - u, b = u;
    camera.position.set(0, 0, 0).addScaledVector(topPos, a * a).addScaledVector(crane, 2 * a * b).addScaledVector(startPos, b * b);
    camera.up.lerpVectors(topUp, UP, uc).normalize();
    look.lerpVectors(topLook, target, uc); camera.lookAt(look);
    camera.rotateZ(Math.sin(uc * Math.PI) * 0.12); // se ladea en la curva y se endereza al llegar
    setFov(baseFov - 7 * (1 - uc) * (1 - uc)); // de plano (como una página) a la perspectiva del estudio
  }

  /* Bucle: en ordenador todo va fluido; en equipos lentos lo ambiental va a doses (12 fps). El trazo tiembla a 12 fps */
  let ready = false, hits: Hit[] = [], raf = 0, alive = true, last = 0, t0 = 0, frames = 0, slowAcc = 0, slowN = 0;
  let mAcc = 0, mN = 0, cpuAcc = 0, cpuN = 0, cpuAvg = 0;
  let started = false, lastStep = -1, signAt = 0, phT = 0, lastAmb = 0, lastBeat = -1, wasHot = false;
  const render = () => {
    if (!ready || disposed) return;
    renderer.info.reset(); // las cifras de la imagen entera (escena, trazo y capa de encima), no solo del último paso
    effect.render(scene, camera);
    // Capa de encima (sin borrar: usa la profundidad de la escena para que el confeti quede detrás de los objetos)
    if (sheet.visible || confetti.visible) { const ac = renderer.autoClear; renderer.autoClear = false; renderer.render(overlay, camera); renderer.autoClear = ac; }
  };
  const fromPos = new THREE.Vector3(), fromUp = new THREE.Vector3(), fromLook = new THREE.Vector3(), endLook = new THREE.Vector3(), endPos = new THREE.Vector3(), tmp = new THREE.Vector3(), backDir = new THREE.Vector3();
  const switchLamp = () => { if (lampAt) return; lampAt = clock || 1; opts.cue("lamp"); };
  const UPDIR = new THREE.Vector3(0, 1, 0), burstDir = new THREE.Vector3(), burstAt = new THREE.Vector3();
  /** Lluvia de confeti desde arriba, repartida por toda la mesa (se ve entera, no solo en los bordes). */
  const rain = (n: number) => {
    for (let k = 0; k < n; k++) { burstAt.set(-2.6 + Math.random() * 5.2, 2.6 + Math.random() * 0.9, -0.6 + Math.random() * 2.4); burst(burstAt, UPDIR, 1, -0.3, 0.8); }
  };
  /** Cañón de confeti detrás del móvil, hacia arriba y hacia la cámara. */
  const cannon = (n: number) => { burstAt.set(0, 1.5, 0.2); burstDir.set(0, 1, 0.45).normalize(); burst(burstAt, burstDir, n, 4.2, 2.2); };
  /** Confeti desde los altavoces, hacia arriba y hacia la mesa. */
  const speakerBurst = (n: number, speed: number) => {
    for (const o of pumpers) {
      const ry = o.rotation.y;
      burstAt.copy(o.position); burstAt.y = 0.85;
      burstDir.set(Math.sin(ry) * 0.55, 1, Math.cos(ry) * 0.55).normalize();
      burst(burstAt, burstDir, n, speed, 1.1);
    }
  };

  function ambient(now: number, boil = true) {
    // En ordenador va fluido (cada imagen); en equipos lentos, «a doses» como la animación hecha a mano
    const ms = lite ? Math.floor((now - t0) / STEP) * STEP : now - t0, t = ms / 1000, dts = lastAmb ? Math.min(0.25, (ms - lastAmb) / 1000) : 0; lastAmb = ms;
    // El ritmo: sube de golpe (60 ms) y cae; el estudio está "dormido" hasta que subes el volumen
    const ph = (ms % beatMs) / beatMs, env = ph < 0.07 ? ph / 0.07 : Math.pow(1 - (ph - 0.07) / 0.93, 3);
    pulse = env; const beat = env * energy;
    // Por etapas: bombean los altavoces, salen ondas de tinta, y a tope, confeti y la cámara vibra
    const pump = clamp01((energy - 0.1) / 0.35), waves = clamp01((energy - 0.4) / 0.25);
    hot = calm ? 0 : clamp01((energy - 0.78) / 0.14);
    const bi = Math.floor(ms / beatMs);
    if (bi !== lastBeat) {
      lastBeat = bi;
      if (ready && !opening && !calm) {
        if (waves > 0) for (const o of pumpers) spawnRing(o, waves);
        if (hot > 0.5) rain(lite ? 3 : 8);
      }
    }
    if (level >= 0.8 && !wasHot && ready && !opening) { speakerBurst(lite ? 10 : 26, 3.4); cannon(lite ? 16 : 50); } // al llegar arriba: ¡confeti!
    wasHot = level >= 0.8;
    // Cartel: se "estampa" (aparece grande y torcido y cae en su sitio), como un sello
    if (neonTex.image && (neonTex.image as HTMLCanvasElement).width > 0) {
      if (!signAt) signAt = ms + (calm ? 0 : 900);
      const p = Math.min(1, Math.max(0, (ms - signAt) / 330));
      neonMat.opacity = p > 0 ? 1 : 0;
      const k = 1 + (1 - backOut(p)) * 0.35 + beat * 0.035 * waves; neon.scale.set(k, k, 1); neon.rotation.z = (1 - p) * 0.12;
    }
    // Tus carteles se estampan en la pared igual
    if (wallAt && now >= wallAt) { const p = Math.min(1, (now - wallAt) / 330), k = Math.max(0.0001, calm ? 1 : backOut(p)); wallGroup.scale.set(k, k, 1); wallGroup.rotation.z = calm ? 0 : (1 - p) * 0.08; }
    singerPivot.rotation.z = Math.sin(t * (Math.PI * 2) * (BPM / 60) / 2) * 0.05 * (0.2 + 0.8 * energy); singer.position.y = 1.29 + beat * 0.03;
    for (let i = 0; i < ch; i++) {
      const lv = 0.05 + Math.abs(Math.sin(t * (2.1 + i * 0.37) + i)) * 0.5 * (0.6 + beat * 0.6) * (0.15 + 0.85 * energy);
      m4.makeScale(1, lv * 0.32, 1).setPosition(chX(i), 0.12 + lv * 0.16, -0.46); meters.setMatrixAt(i, m4);
    }
    meters.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < woofers.length; i++) woofers[i].scale.y = 1 + beat * 0.6;
    // Los altavoces bombean enteros: se estiran hacia arriba y se ensanchan al caer (como en un dibujo animado)
    if (!opening && !calm) for (const o of pumpers) {
      const sb = (o.userData.s0 ??= o.scale.clone()) as THREE.Vector3, a = env * pump * (0.05 + 0.05 * hot);
      // al golpe se aplasta (más ancho y más bajo) y rebota estirándose mientras cae el sonido
      o.scale.set(sb.x * (1 + a * 0.6), sb.y * (1 - a * 0.25 + (ph < 0.07 ? 0 : a * 0.9)), sb.z * (1 + a * 0.6));
    }
    phT += dts * 0.08 * (0.08 + energy); playhead.position.x = phX0 + (phT % 1) * (phX1 - phX0);
    // Pista para quien no sabe qué hacer: los faders hacen un amago de subir cada 2,6 s
    const hp = (ms % 2600) / 2600, h = !touched && !opening && !going && ready ? (hp < 0.3 ? Math.sin((hp / 0.3) * Math.PI) * 0.22 : 0) : 0;
    if (h !== hint) { hint = h; placeFaders(); }
    // El flexo: parpadea al encenderse y el polvo flota en su luz
    if (lampAt) { const k = Math.floor((now - lampAt) / STEP); setLamp(k < FLICKER.length ? FLICKER[k] : 1); if (k >= 1) moveDust(dts || STEP / 1000); }
    // De noche, la cabina brilla al ritmo
    if (night) { boothHalo.visible = neonHalo.visible = energy > 0.02; (boothHalo.material as THREE.SpriteMaterial).opacity = (0.12 + beat * 0.35) * energy; (neonHalo.material as THREE.SpriteMaterial).opacity = (0.08 + beat * 0.3) * energy; }
    moveRings(); moveConfetti(dts);
    // Line boil: el grosor del trazo cambia un poco a 12 imágenes por segundo, como redibujado a mano;
    // con el volumen alto, además, la tinta "late" con cada golpe
    if (boil) { const throb = 1 + env * (0.22 * waves + 0.4 * hot); for (const m of inks) m.userData.outlineParameters.thickness = OUT * (0.82 + Math.random() * 0.36) * throb; }
  }

  /** Si se despliega a tirones, pasa a la versión ligera sobre la marcha (menos resolución y sin lo del fondo). */
  function degrade() {
    if (lite || opts.forced) return; lite = true;
    cap = Math.min(cap, 0.85); fit();
    [...propsFar, lampPole, shade].forEach((o) => { o.visible = false; o.userData.gone = true; });
    dustGeo.setDrawRange(0, 45); par.tx = par.ty = 0;
  }

  /* ===== Final: la pantalla se despega como una hoja de papel y se convierte en la página ===== */
  const SW = PW - 0.06, SH = PL - 0.08, DIAG = Math.hypot(SW, SH);
  const sheetGeo = new THREE.PlaneGeometry(SW, SH, 20, 40);
  const sheetPos = sheetGeo.getAttribute("position") as THREE.BufferAttribute, sheetArr = sheetPos.array as Float32Array, sheetBase = Float32Array.from(sheetArr);
  const roundTex = canvasTex(256, Math.round(256 * SH / SW), (g) => { g.fillStyle = "#000"; g.fillRect(0, 0, 256, g.canvas.height); g.fillStyle = "#fff"; roundRect(g, 0, 0, 256, g.canvas.height, 256 * 78 / 600); g.fill(); });
  const sheetMats = [
    new THREE.MeshBasicMaterial({ map: screenTex, transparent: true }), // la pantalla
    new THREE.MeshBasicMaterial({ color: night ? "#2a241e" : PAPER2, alphaMap: roundTex, transparent: true, side: THREE.BackSide }), // el dorso: papel
    new THREE.MeshBasicMaterial({ color: info.bg, alphaMap: roundTex, transparent: true, opacity: 0 }), // se vuelve del color de la página
    new THREE.MeshBasicMaterial({ color: info.bg, transparent: true, opacity: 0 }), // y al final llena hasta las esquinas
  ];
  const sheet = new THREE.Group();
  sheetMats.forEach((m, i) => { m.depthTest = false; m.depthWrite = false; m.toneMapped = false; m.fog = false; m.userData.outlineParameters = { visible: false }; const mesh = new THREE.Mesh(sheetGeo, m); mesh.renderOrder = 50 + i; mesh.frustumCulled = false; sheet.add(mesh); });
  // La hoja y el confeti van en una capa aparte que se pinta después del trazo de tinta: si no, las líneas
  // de la escena se veían a través de la hoja (y quedaban fantasmas en la última imagen, ya del color de la página)
  sheet.visible = false; overlay.add(sheet);
  const [, , coverMat, fullMat] = sheetMats;
  // Se levanta la esquina de abajo a la derecha: la hoja se enrolla sobre sí misma alrededor de una línea que avanza
  const NX = -0.55, NY = 0.835, CX = SW / 2, CY = -SH / 2, CURL_R = 0.09;
  function bendSheet(f: number) {
    const line = f * DIAG;
    for (let i = 0; i < sheetArr.length; i += 3) {
      const x = sheetBase[i], y = sheetBase[i + 1], d = (x - CX) * NX + (y - CY) * NY, a = line - d;
      if (f <= 0 || a <= 0) { sheetArr[i] = x; sheetArr[i + 1] = y; sheetArr[i + 2] = 0; continue; }
      let along: number, z: number;
      if (a < Math.PI * CURL_R) { along = line - CURL_R * Math.sin(a / CURL_R); z = CURL_R * (1 - Math.cos(a / CURL_R)); }
      else { along = line + (a - Math.PI * CURL_R); z = 2 * CURL_R; }
      sheetArr[i] = x + NX * (along - d); sheetArr[i + 1] = y + NY * (along - d); sheetArr[i + 2] = z;
    }
    sheetPos.needsUpdate = true;
  }
  const p0 = new THREE.Vector3(), q0 = new THREE.Quaternion(), s0 = new THREE.Vector3(), p1 = new THREE.Vector3(), q1 = new THREE.Quaternion(), s1 = new THREE.Vector3();
  const qSpin = new THREE.Quaternion(), ZAX = new THREE.Vector3(0, 0, 1);
  function peelFrame(p: number) {
    // 1) la esquina se levanta (con un tirón: se pasa y vuelve), 2) la hoja sale volando en arco, girando un poco,
    // 3) se planta delante de la cámara y se vuelve la página
    const curl = backOut(THREE.MathUtils.smoothstep(p, 0, 0.3), 1.2), fly = ease(clamp01((p - 0.2) / 0.8));
    bendSheet(curl * (1 - fly) * 0.6);
    // Destino: un plano justo delante de la cámara que llena la vista (un poco más, para que no asomen bordes)
    camera.updateMatrixWorld();
    const D = 0.6, hh = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * D * 1.04, hw = hh * camera.aspect;
    p1.set(0, 0, -D).applyMatrix4(camera.matrixWorld); q1.copy(camera.quaternion); s1.set((hw * 2) / SW, (hh * 2) / SH, 1);
    const arc = Math.sin(fly * Math.PI);
    sheet.position.lerpVectors(p0, p1, fly).addScaledVector(camUp, arc * 0.32);
    sheet.quaternion.slerpQuaternions(q0, q1, fly).multiply(qSpin.setFromAxisAngle(ZAX, arc * (1 - fly) * 0.9));
    sheet.scale.lerpVectors(s0, s1, fly);
    coverMat.opacity = clamp01((p - 0.45) / 0.3); fullMat.opacity = clamp01((p - 0.76) / 0.14);
  }
  /** Cámara del final: coge impulso hacia atrás (anticipación) y se lanza hacia el móvil con un giro. */
  function launchCamera(p: number) {
    const back = Math.sin(clamp01(p / 0.3) * Math.PI) * (1 - clamp01(p / 0.3) * 0.4);
    const m = ease(clamp01((p - 0.12) / 0.88));
    camera.position.lerpVectors(fromPos, endPos, m).addScaledVector(backDir, back * 0.35);
    camera.up.copy(fromUp); camera.lookAt(tmp.lerpVectors(fromLook, endLook, m));
    camera.rotateZ(fromRoll * (1 - m) - Math.sin(m * Math.PI) * 0.07);
    setFov(fromFov - back * 2.5 + m * m * 9); // aprieta al coger impulso y se abre al lanzarse (sensación de velocidad)
  }

  function loop(now: number) {
    if (!alive || disposed) return;
    raf = requestAnimationFrame(loop);
    if (document.hidden) return;
    const dt = last ? now - last : 16.7;
    // Máximo ~60-75 fps. Con 15 ms se saltaban imágenes al azar (vsync a 14,9 ms) y en monitores de 75/144 Hz
    // iba a 37-48 fps a tirones: con 11 ms un monitor de 60 Hz pinta todas y uno de 120/144 Hz, una de cada dos.
    if (dt < 11) return;
    last = now;
    const c0 = performance.now();
    const fdt = Math.min(dt, 100) * TS;
    clock += fdt;
    if (ready && opening && !lite && frames++ > 2) { slowAcc += dt; slowN++; if (slowN === 24 && slowAcc / slowN > 55) degrade(); }
    // La energía sigue al fader con suavidad: las luces y el ritmo no saltan de golpe
    energy += (level - energy) * (1 - Math.exp(-fdt / 90));
    const step = Math.floor((clock - t0) / STEP), newStep = step !== lastStep;
    if (newStep) lastStep = step;
    if (newStep || !lite) ambient(clock, newStep);
    if (going) {
      // El avance se suma por fotograma con un tope: si el equipo da un tirón, se ralentiza en vez de saltarse
      going.p = Math.min(1, going.p + Math.min(dt, 120) * TS / going.ms);
      const p = going.p;
      if (going.calm) renderer.domElement.style.opacity = String(1 - p);
      else {
        launchCamera(p);
        peelFrame(p);
        // Al despegarse la hoja, el móvil suelta un puñado de confeti hacia la cámara
        if (!going.burst && p > 0.16) { going.burst = true; burstDir.copy(camera.position).sub(p0).normalize().add(UPDIR).normalize(); burstAt.copy(p0).addScaledVector(UPDIR, 0.5); burst(burstAt, burstDir, lite ? 24 : 70, 3.4, 2.6); }
        render();
      }
      // Al terminar se para el bucle: la última imagen (la página) se queda mientras la entrada se funde
      if (p >= 1) { const d = going.done; going = null; alive = false; d(); }
    } else if (opening) {
      const el = clock - opening.at;
      openingCamera(el);
      const busy = popAt(lite ? Math.floor(el / STEP) * STEP : el);
      render();
      if (el >= OPEN_MS && !busy) { opening = null; idleAt = clock; finishPops(); switchLamp(); idleCamera(); }
    } else {
      // Muelle del paralaje (algo menos que crítico: se pasa un pelín y vuelve)
      const sdt = fdt / 1000, K = 38, C = 2 * Math.sqrt(K) * 0.72;
      par.vx += ((par.tx - par.x) * K - par.vx * C) * sdt; par.vy += ((par.ty - par.y) * K - par.vy * C) * sdt;
      par.x += par.vx * sdt; par.y += par.vy * sdt;
      if (!lite) {
        // En ordenador se pinta cada imagen (la cámara respira y todo se mueve con suavidad)
        dirty = false; idleCamera(); render();
        // Si no llega a ~40 fps, menos resolución (una vez cada 20 imágenes como mucho)
        mAcc += dt; mN++; if (mN >= 20) { if (mAcc / mN > 25 && dpr > 0.8 && !opts.forced) { cap = Math.max(0.8, dpr * 0.85); fit(); } mAcc = 0; mN = 0; }
      } else {
        // Ligera: la cámara solo se mueve con el paralaje o el fader; si no, se pinta a doses (gasta mucho menos)
        const moving = dirty || Math.abs(par.tx - par.x) + Math.abs(par.ty - par.y) > 0.002 || Math.abs(level - energy) > 0.002;
        if (moving) { dirty = false; idleCamera(); render(); } else if (newStep) render();
      }
    }
    // Coste en JS de cada imagen (media de las últimas 60), para revisar el rendimiento desde la consola
    cpuAcc += performance.now() - c0; if (++cpuN === 60) { cpuAvg = cpuAcc / 60; cpuAcc = 0; cpuN = 0; }
  }
  (window as unknown as { __relaStats?: () => object }).__relaStats = () => ({ ...renderer.info.render, ...renderer.info.memory, cpuMs: Math.round(cpuAvg * 100) / 100, dpr, w: container.clientWidth, h: container.clientHeight, lite, energy: Math.round(energy * 100) / 100, confetti: cAlive, t: Math.round(clock - t0), phase: going ? `go ${going.p.toFixed(2)}` : opening ? "open" : "idle" });

  fit();
  renderer.domElement.style.opacity = "0";
  renderer.domElement.style.transition = "opacity .5s ease";
  // Filtrado anisótropo al máximo: las texturas inclinadas (mesa, suelo, pantallas) no se emborronan
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const sharpen = () => scene.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    (Array.isArray(m) ? m : m ? [m] : []).forEach((x) => {
      (["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "aoMap"] as const).forEach((k) => {
        const tex = (x as unknown as Record<string, THREE.Texture | null>)[k];
        if (tex && tex.anisotropy !== aniso) { tex.anisotropy = aniso; tex.needsUpdate = true; }
      });
    });
  });
  Promise.race([models, new Promise((r) => setTimeout(r, lite ? 2500 : 5000))]).then(() => { if (disposed) return; sharpen(); toonify(scene); return renderer.compileAsync(scene, camera); }).catch(() => null).then(() => {
    if (started || disposed) return; // ya arrancó al tocar el móvil antes de terminar de cargar
    started = true; ready = true; t0 = clock;
    toonify(scene);
    if (!calm) { collectPops(); opening = { at: clock }; openingCamera(0); }
    else switchLamp();
    renderer.domElement.style.opacity = "1";
    raf = requestAnimationFrame(loop);
  });
  // Si algún modelo llega después de arrancar, también pasa a tinta
  models.then(() => { if (disposed) return; toonify(scene); render(); }).catch(() => null);
  let drawId = 0;
  const redraw = async () => { const id = ++drawId; const h = await drawScreen(sg, info); if (id !== drawId || disposed) return; hits = h; screenTex.needsUpdate = true; render(); };
  redraw();
  buildWall(info.wall, info.labels.wall);
  dawTexes.forEach((t) => paintNowPlaying(t, info.playing ?? info.wall[0], info.labels.nowPlaying));

  // Al cambiar el tamaño, se recoloca una vez por imagen como mucho (arrastrar la ventana manda decenas de eventos)
  const onResize = () => { if (!resizeRaf) resizeRaf = requestAnimationFrame(() => { resizeRaf = 0; if (!disposed) { fit(); render(); } }); };
  window.addEventListener("resize", onResize);
  // En segundo plano no se hace nada; al volver, el bucle sigue sin saltos (el reloj tiene tope por imagen)
  const onVisible = () => { if (document.hidden || disposed || !alive || !started) return; last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); };
  document.addEventListener("visibilitychange", onVisible);
  const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const actionAt = (clientX: number, clientY: number): ScreenAction | null => {
    const r = renderer.domElement.getBoundingClientRect();
    raycaster.setFromCamera(ndc.set(((clientX - r.left) / r.width) * 2 - 1, -(((clientY - r.top) / r.height) * 2 - 1)), camera);
    const onScreen = raycaster.intersectObject(screen)[0];
    if (onScreen?.uv) {
      const k = screenCanvas.width / 600, x = (onScreen.uv.x * screenCanvas.width) / k, y = ((1 - onScreen.uv.y) * screenCanvas.height) / k;
      return hits.find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h)?.action ?? "enter";
    }
    return raycaster.intersectObject(phone, true).length ? "enter" : null;
  };

  /* Gestos: arrastrar hacia arriba en cualquier parte sube el fader; un toque sin arrastrar es un clic normal */
  const el = renderer.domElement;
  let drag: { id: number; x0: number; y0: number; l0: number; on: boolean } | null = null, swallow = false, tilt = false;
  let wheelT: ReturnType<typeof setTimeout> | undefined;
  let hoverAt: { x: number; y: number } | null = null, hoverRaf = 0;
  const onDown = (e: PointerEvent) => { swallow = false; if (going) return; drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, l0: level, on: false }; };
  const onMove = (e: PointerEvent) => {
    if (!lite && !tilt) { const r = el.getBoundingClientRect(); par.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)); par.ty = Math.max(-1, Math.min(1, -(((e.clientY - r.top) / r.height) * 2 - 1))); }
    if (drag && e.pointerId === drag.id && !going) {
      const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (!drag.on && Math.hypot(dx, dy) > 10) { drag.on = true; try { el.setPointerCapture(e.pointerId); } catch { /* nada */ } }
      if (drag.on) { setLevelInternal(drag.l0 - dy / (container.clientHeight * 0.42)); opts.onLevel(level, false); el.style.cursor = "grabbing"; }
      return;
    }
    // El rayo para el cursor, como mucho una vez por imagen (antes, en cada evento del ratón: hasta 1000/s)
    if (!hoverAt) hoverAt = { x: 0, y: 0 };
    hoverAt.x = e.clientX; hoverAt.y = e.clientY;
    if (!hoverRaf) hoverRaf = requestAnimationFrame(() => { hoverRaf = 0; if (hoverAt && !drag?.on && !disposed) el.style.cursor = actionAt(hoverAt.x, hoverAt.y) ? "pointer" : "grab"; });
  };
  // Al salir el ratón de la ventana, la cámara vuelve al centro con su muelle
  const onLeave = () => { if (!tilt) { par.tx = 0; par.ty = 0; } };
  const onUp = (e: PointerEvent) => { if (drag && e.pointerId === drag.id) { if (drag.on) { swallow = true; opts.onLevel(level, true); el.style.cursor = "grab"; } drag = null; } };
  const onClick = (e: MouseEvent) => { if (swallow) { swallow = false; return; } const a = actionAt(e.clientX, e.clientY); if (a) onAction(a); };
  // La rueda (o el trackpad) también sube el volumen, en cualquier dirección
  const onWheel = (e: WheelEvent) => {
    if (going) return; e.preventDefault();
    setLevelInternal(level + Math.abs(e.deltaY || e.deltaX) / (e.deltaMode ? 14 : 650)); opts.onLevel(level, false);
    clearTimeout(wheelT); wheelT = setTimeout(() => opts.onLevel(level, true), 220);
  };
  // Inclinación del móvil (Android y otros que no piden permiso; en iPhone no se pide para no sacar un aviso)
  let tiltBase: { b: number; g: number } | null = null;
  const onTilt = (e: DeviceOrientationEvent) => {
    if (lite || e.beta == null || e.gamma == null) return;
    tilt = true; tiltBase ??= { b: e.beta, g: e.gamma };
    par.tx = Math.max(-1, Math.min(1, (e.gamma - tiltBase.g) / 18)); par.ty = Math.max(-1, Math.min(1, -(e.beta - tiltBase.b) / 18));
  };
  const canTilt = typeof DeviceOrientationEvent !== "undefined" && typeof (DeviceOrientationEvent as unknown as { requestPermission?: unknown }).requestPermission !== "function" && matchMedia("(pointer: coarse)").matches;
  el.addEventListener("pointerdown", onDown);
  el.addEventListener("pointermove", onMove);
  el.addEventListener("pointerleave", onLeave);
  el.addEventListener("pointerup", onUp);
  el.addEventListener("pointercancel", onUp);
  el.addEventListener("click", onClick);
  el.addEventListener("wheel", onWheel, { passive: false });
  if (canTilt) window.addEventListener("deviceorientation", onTilt);

  return {
    update(next: ScreenInfo) {
      const nowOf = (x: ScreenInfo) => x.playing ?? x.wall[0];
      const wallChanged = nowOf(next)?.cover !== nowOf(info)?.cover || nowOf(next)?.title !== nowOf(info)?.title || next.labels.nowPlaying !== info.labels.nowPlaying;
      info = next; fadeMat.color.set(next.bg); coverMat.color.set(next.bg); fullMat.color.set(next.bg); redraw();
      buildWall(next.wall, next.labels.wall);
      if (wallChanged) dawTexes.forEach((t) => paintNowPlaying(t, nowOf(next), next.labels.nowPlaying));
    },
    /** El fader movido desde fuera (el de la interfaz o el teclado). */
    setLevel(x: number) { setLevelInternal(x); },
    /** La pantalla se despega como una hoja y vuela hasta llenar la vista con el color de la página. */
    enter(done: () => void) {
      if (going) return;
      if (opening) { opening = null; finishPops(); switchLamp(); idleCamera(); }
      // Si aún estaba cargando, se arranca ya: mejor entrar con la escena a medias que no responder
      if (!started) { started = true; ready = true; renderer.domElement.style.opacity = "1"; }
      if (calm) going = { p: 0, ms: 380, done, calm: true };
      else {
        phone.updateMatrixWorld(true); screen.updateMatrixWorld(true); screen.matrixWorld.decompose(p0, q0, s0);
        const center = new THREE.Vector3(0, PT, 0).applyMatrix4(phone.matrixWorld);
        fromPos.copy(camera.position); fromUp.copy(UP); fromLook.copy(look); fromFov = camera.fov; fromRoll = roll;
        endPos.copy(fromPos).lerp(center, 0.3); endLook.copy(fromLook).lerp(center, 0.4);
        backDir.copy(fromPos).sub(center).normalize();
        sheet.position.copy(p0); sheet.quaternion.copy(q0); sheet.scale.copy(s0); bendSheet(0); sheet.visible = true;
        coverMat.color.set(info.bg); fullMat.color.set(info.bg); coverMat.opacity = 0; fullMat.opacity = 0;
        fadeMat.opacity = 1; // debajo de la hoja, la pantalla se queda en blanco
        going = { p: 0, ms: 1200, done };
        opts.cue("peel");
      }
      // Arranca siempre el bucle: con "reducir animaciones" la escena está quieta y no había bucle que la moviera
      alive = true; last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    },
    dispose() {
      disposed = true; alive = false; cancelAnimationFrame(raf); cancelAnimationFrame(hoverRaf); cancelAnimationFrame(resizeRaf); clearTimeout(wheelT);
      window.removeEventListener("resize", onResize); document.removeEventListener("visibilitychange", onVisible);
      el.removeEventListener("pointerdown", onDown); el.removeEventListener("pointermove", onMove); el.removeEventListener("pointerleave", onLeave); el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp); el.removeEventListener("click", onClick); el.removeEventListener("wheel", onWheel);
      if (canTilt) window.removeEventListener("deviceorientation", onTilt);
      clearWall();
      // Todo lo que ocupa memoria de la gráfica: geometrías, materiales y cualquier textura (no solo la principal)
      const texes = new Set<THREE.Texture>();
      scene.add(...overlay.children);
      scene.traverse((o) => {
        const m = o as THREE.Mesh; m.geometry?.dispose?.();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => {
          for (const v of Object.values(x)) if ((v as THREE.Texture)?.isTexture) texes.add(v as THREE.Texture);
          x.dispose();
        });
      });
      [grad, ...toonCache.values()].forEach((x) => x.dispose());
      texes.forEach((t) => t.dispose());
      if ((window as unknown as { __relaStats?: unknown }).__relaStats) delete (window as unknown as { __relaStats?: unknown }).__relaStats;
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
    },
  };
}

export type Scene3D = ReturnType<typeof createScene>;
