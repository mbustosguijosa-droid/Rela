"use client";

import { drawLogoTile } from "@/lib/brand";
import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "./Analytics";
import { useT } from "./I18n";
import { Hecho } from "./Oficio";
import { aviso } from "./Avisos";
import { useAtrasCierra } from "./atrasCierra";
import type { RatingState } from "./TrackRater";
import { f1 as fmt1 } from "@/lib/format";
import { SITE } from "@/lib/site";

type Album = { id: number; title: string; artist: string; year: string; cover: string; tracks: string[] };
type Viewer = { handle: string; name: string; avatar_url: string | null; accent: string } | null;
type Fmt = "story" | "post";
type Content = "all" | "summary" | "curve";

/** Vídeo de la tarjeta: 1 s de entrada, las notas una a una y 3 s con el resultado. */
const VIDEO_IN = 1, VIDEO_HOLD = 3, GROW = 0.35;
const stepOf = (n: number) => Math.min(0.8, 7 / n);
const videoLen = (n: number) => VIDEO_IN + stepOf(n) * n + GROW + VIDEO_HOLD;
/** MP4 primero (es lo que aceptan Instagram y TikTok); WebM solo si el navegador no sabe hacer otra cosa. */
const videoMime = () => typeof MediaRecorder === "undefined" || !("captureStream" in HTMLCanvasElement.prototype) ? null
  : ["video/mp4;codecs=avc1.640028", "video/mp4;codecs=avc1.42E028", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find((m) => MediaRecorder.isTypeSupported(m)) ?? null;

const proxied = (u: string) => (u.startsWith("/") || u.startsWith("data:") ? u : `/api/img?u=${encodeURIComponent(u)}`);
const cache = new Map<string, Promise<HTMLImageElement | null>>();
function loadImg(src: string) {
  if (!cache.has(src)) cache.set(src, new Promise((res) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => res(i); i.onerror = () => res(null); i.src = proxied(src); }));
  return cache.get(src)!;
}
const scoreCol = (s: number | null) => s == null ? "#6b6458" : s >= 8 ? "#1d8a57" : s >= 6 ? "#a06400" : "#c63a3a";
/** Grano de papel: se genera una vez y se reutiliza (si no, la vista previa «parpadea» al cambiar de opción). */
let grainTile: HTMLCanvasElement | null = null;
function grain() {
  if (grainTile) return grainTile;
  const g = document.createElement("canvas"); g.width = g.height = 160; const gc = g.getContext("2d")!; const im = gc.createImageData(160, 160);
  for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() < 0.5 ? 0 : 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = Math.random() * 16; }
  gc.putImageData(im, 0, 0); return (grainTile = g);
}
function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function fit(c: CanvasRenderingContext2D, text: string, maxW: number) { if (c.measureText(text).width <= maxW) return text; let t = text; while (c.measureText(t + "…").width > maxW && t.length > 3) t = t.slice(0, -1); return t.trimEnd() + "…"; }
function wrap(c: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number, max = 2) {
  const words = text.split(" "); let line = ""; const lines: string[] = [];
  for (const w of words) { const tt = line ? line + " " + w : w; if (c.measureText(tt).width > maxW && line) { lines.push(line); line = w; } else line = tt; }
  lines.push(line);
  const out = lines.slice(0, max); if (lines.length > max) out[max - 1] = fit(c, out[max - 1] + "…", maxW);
  out.forEach((l, i) => c.fillText(l, x, y + i * lh)); return y + out.length * lh;
}

export function ShareRating({ album, r, viewer, onClose }: { album: Album; r: RatingState; viewer: Viewer; onClose: () => void }) {
  const { t, lang } = useT();
  const f1 = (x: number | null | undefined) => fmt1(x, lang);
  const cv = useRef<HTMLCanvasElement>(null);
  const drawSeq = useRef(0);
  const [fmt, setFmt] = useState<Fmt>("story");
  const [content, setContent] = useState<Content>(album.tracks.length > 1 ? "all" : "summary");
  const [busy, setBusy] = useState(false);
  const vals = Object.values(r.tracks);
  const score = r.overall ?? (vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null);
  const handle = viewer?.handle ?? "rela";
  const link = typeof window !== "undefined" ? `${window.location.origin}/album/${album.id}${viewer ? `?de=${viewer.handle}` : ""}` : "";
  const flash = aviso;
  const [copiado, setCopiado] = useState(false);
  const finCopia = useRef(0);

  /** Dibuja la tarjeta. Con `at` (segundos) dibuja ese instante del vídeo; sin él, la tarjeta terminada. */
  const paint = useCallback(async (fmt: Fmt, content: Content, at?: number) => {
    const n = album.tracks.length;
    const shown = (i: number) => at == null ? 1 : Math.max(0, Math.min(1, (at - VIDEO_IN - i * stepOf(n)) / GROW));
    const grow = (i: number) => 1 - (1 - shown(i)) ** 3;
    const done = at == null || shown(n - 1) === 1;
    const target = cv.current; if (!target) return;
    // Se dibuja fuera de pantalla y solo se copia si sigue siendo el último dibujo: al cambiar de opción
    // rápido, dos dibujos a medias (esperan fuentes e imágenes) se mezclaban en el mismo canvas
    const token = ++drawSeq.current; const canvas = document.createElement("canvas");
    await Promise.all(["700 60px 'Fraunces'", "800 60px 'Fraunces'", "500 30px 'Figtree'", "700 30px 'Figtree'", "600 40px 'Figtree'", "400 30px 'DM Mono'", "500 30px 'DM Mono'"].map((f) => document.fonts?.load(f).catch(() => null)));
    const W = 1080, H = fmt === "story" ? 1920 : 1080; canvas.width = W; canvas.height = H;
    const c = canvas.getContext("2d")!;
    const ink = "#1b1814", mute = "#6b6458";
    const disp = "'Fraunces', Georgia, serif", body = "'Figtree', Arial, sans-serif", mono = "'DM Mono', ui-monospace, monospace";
    const cover = await loadImg(album.cover);
    // Un solo estilo, el de la web: papel con grano y tinta plana
    c.fillStyle = "#f2ecdf"; c.fillRect(0, 0, W, H);
    c.fillStyle = c.createPattern(grain(), "repeat")!; c.fillRect(0, 0, W, H);
    // Story: todo dentro de la zona segura de Instagram y TikTok (libres los ~200 px de arriba y ~240 de abajo)
    if (fmt === "story") { c.save(); c.translate(81, 100); c.scale(0.85, 0.85); }
    // Portada con marco de tinta y sombra dura desplazada, como un recorte pegado
    const coverAt = (x: number, y: number, s: number, off: number) => {
      if (!cover) return;
      c.fillStyle = "#1b1814"; c.fillRect(x + off, y + off, s, s);
      c.drawImage(cover, x, y, s, s); c.strokeStyle = "#1b1814"; c.lineWidth = Math.max(3, s / 110); c.strokeRect(x, y, s, s);
    };
    c.textBaseline = "alphabetic";

    const logo = (x: number, y: number, size: number) => {
drawLogoTile(c, x, y - size * 1.12, size * 1.3, ink);
      c.fillStyle = ink; c.font = `800 ${size}px ${disp}`; c.fillText("rela", x + size * 1.4, y);
    };
    const avatar = async (x: number, y: number, size: number) => {
      const accent = viewer?.accent ?? "#ff6a3d";
      c.save(); c.beginPath(); c.arc(x + size / 2, y + size / 2, size / 2, 0, 7); c.clip();
      const im = viewer?.avatar_url ? await loadImg(viewer.avatar_url) : null;
      if (im) c.drawImage(im, x, y, size, size);
      else { c.fillStyle = accent; c.fillRect(x, y, size, size); c.fillStyle = "#1b1424"; c.font = `800 ${size * 0.5}px ${disp}`; c.textAlign = "center"; c.fillText((viewer?.name || handle)[0].toUpperCase(), x + size / 2, y + size * 0.68); c.textAlign = "left"; }
      c.restore(); c.strokeStyle = accent; c.lineWidth = size * 0.05; c.beginPath(); c.arc(x + size / 2, y + size / 2, size / 2 + size * 0.04, 0, 7); c.stroke();
    };
    const site = SITE.replace(/^https?:\/\//, "");
    // `right` es donde empieza la llamada de la derecha: un @usuario largo encoge un poco y, si aún no cabe, se corta
    const sign = async (x: number, y: number, size: number, fs: number, tx: number, ty: number, right: number) => {
      if (viewer) {
        await avatar(x, y, size); const room = right - 28 - tx;
        c.fillStyle = ink; c.font = `700 ${fs}px ${body}`;
        c.font = `700 ${fs * Math.max(0.75, Math.min(1, room / c.measureText("@" + handle).width))}px ${body}`;
        c.fillText(fit(c, "@" + handle, room), tx, ty); return;
      }
      c.fillStyle = ink; c.font = `500 ${fs * 0.85}px ${mono}`; c.fillText(site, x, ty);
    };
    // Llamada de la derecha. Con sesión, a la izquierda va el @usuario: la dirección de la web tiene que salir aquí.
    const call = (txt: string, x: number, y: number, fs: number) => {
      c.textAlign = "right"; c.fillStyle = mute; c.font = `500 ${fs}px ${body}`; c.fillText(txt, x, viewer ? y - fs * 1.35 : y);
      if (viewer) { c.fillStyle = ink; c.font = `700 ${fs * 1.1}px ${body}`; c.fillText(site, x, y); }
      c.textAlign = "left";
    };
    /** Dónde empieza (por la izquierda) lo que pinta `call`. */
    const callLeft = (txt: string, x: number, fs: number) => {
      c.font = `500 ${fs}px ${body}`; const a = c.measureText(txt).width;
      c.font = `700 ${fs * 1.1}px ${body}`; return x - Math.max(a, c.measureText(site).width);
    };
    const total = done ? f1(score) : "?", totalCol = done ? scoreCol(score) : mute;
    // La nota grande, con un poco de aire: en Fraunces 800 la cola de la coma toca la cifra siguiente.
    const bigNum = (txt: string, x: number, y: number) => {
      c.save(); (c as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "0.05em"; c.fillText(txt, x, y); c.restore();
    };
    // Ancho de la nota grande con ese mismo aire (para colocar «/10» detrás).
    const bigW = (txt: string) => c.measureText(txt).width + txt.length * 0.05 * parseFloat(c.font.split(" ")[1]);
    const rated = Object.entries(r.tracks).map(([i, v]) => [+i, v] as [number, number]);
    const favR: [number, number] | null = r.fav != null && r.tracks[r.fav] != null ? [r.fav, r.tracks[r.fav]] : null;
    const best = !done ? null : favR ?? (rated.length > 1 ? rated.reduce((m, x) => (x[1] > m[1] ? x : m)) : null);
    const worst = done && rated.length > 1 ? rated.reduce((m, x) => (x[1] < m[1] ? x : m)) : null;
    const top = !done ? [] : [...rated].sort((a, b) => b[1] - a[1]).slice(0, 3);
    const full = content === "all" && album.tracks.length > 1;
    const curve = content === "curve" && album.tracks.length > 1;

    /** La curva del disco: una barra por canción, alta según la nota, la favorita con estrella. */
    const curveChart = (x0: number, y0: number, w: number, h: number) => {
      const n = album.tracks.length, gap = Math.max(4, Math.min(16, (w / n) * 0.22)), bw = (w - gap * (n - 1)) / n, base = y0 + h;
      c.strokeStyle = "rgba(27,24,20,.14)"; c.lineWidth = 2;
      c.fillStyle = mute; c.font = `500 22px ${mono}`; c.textAlign = "right";
      [10, 8, 6, 4, 2].forEach((g) => { const y = base - (g / 10) * h; c.beginPath(); c.setLineDash([6, 10]); c.moveTo(x0, y); c.lineTo(x0 + w, y); c.stroke(); c.setLineDash([]); c.fillText(String(g), x0 - 14, y + 8); });
      c.textAlign = "left";
      album.tracks.forEach((_, i) => {
        const v = shown(i) ? r.tracks[i] ?? null : null, x = x0 + i * (bw + gap), bh = v == null ? 8 : (v / 10) * h * grow(i);
        c.fillStyle = v == null ? "rgba(27,24,20,.15)" : scoreCol(v);
        roundRect(c, x, base - bh, bw, bh, Math.min(3, bh / 2)); c.fill();
        if (v != null) { c.strokeStyle = "#1b1814"; c.lineWidth = 2; c.strokeRect(x, base - bh, bw, bh); }
        const isFav = best?.[0] === i;
        if (v != null && bw > 34) { c.fillStyle = ink; c.font = `700 ${Math.min(30, bw * 0.42)}px ${mono}`; c.textAlign = "center"; c.fillText(f1(v), x + bw / 2, base - bh - 14); }
        if (isFav) { c.fillStyle = scoreCol(10); c.font = `700 ${Math.min(40, bw * 0.6)}px ${body}`; c.textAlign = "center"; c.fillText("★", x + bw / 2, base - bh - (bw > 34 ? 52 : 14)); }
        // En discos muy largos los números no caben bajo cada barra: uno de cada diez
        if (bw > 26 || (i + 1) % 10 === 0 || i === 0) { c.fillStyle = mute; c.font = `500 ${bw > 26 ? Math.min(24, bw * 0.45) : 18}px ${mono}`; c.textAlign = "center"; c.fillText(String(i + 1), x + bw / 2, base + 34); }
         c.textAlign = "left";
      });
    };

    const trackList = (x0: number, y0: number, w: number, h: number, cols: number) => {
      const n = album.tracks.length, rows = Math.ceil(n / cols), gap = 24, cw = (w - (cols - 1) * gap) / cols;
      const rh = Math.min(86, h / rows), apretada = rh < 41;
      const fs = apretada ? Math.min(20, rh * 0.55) : Math.min(32, rh * 0.44), barra = apretada ? Math.max(2, rh * 0.09) : Math.max(5, rh * 0.09);
      album.tracks.forEach((tr, i) => {
        const col = Math.floor(i / rows), x = x0 + col * (cw + gap), y = y0 + (i % rows) * rh, v = shown(i) ? r.tracks[i] ?? null : null;
        const isBest = !!best && best[0] === i && (!!favR || best[1] !== worst?.[1]);
        const isWorst = !!worst && worst[0] === i && worst[0] !== best?.[0] && best?.[1] !== worst[1];
        c.fillStyle = "#fbf7ee"; c.fillRect(x, y + 3, cw, rh - 6); c.strokeStyle = ink; c.lineWidth = 2; c.strokeRect(x, y + 3, cw, rh - 6);
        if (v != null) { c.fillStyle = scoreCol(v); c.fillRect(x + 2, y + rh - 4 - barra, Math.max(8, ((cw - 4) * v * grow(i)) / 10), barra); }
        const base = y + rh / 2 + fs * 0.36 - (apretada ? 1 : 0);
        c.fillStyle = mute; c.font = `500 ${fs * 0.72}px ${mono}`; c.fillText(String(i + 1).padStart(2, "0"), x + 14, base);
        const short = cw < 600;
        const tag = isBest ? (short ? "★" : favR ? t.share.fav : t.share.best) : isWorst ? (short ? "▼" : t.share.worst) : "";
        c.font = `700 ${fs * 0.6}px ${body}`; const tagW = tag ? c.measureText(tag).width + 18 : 0;
        c.font = `600 ${fs}px ${mono}`; const scoreW = c.measureText("10,0").width + 4;
        c.fillStyle = ink; c.font = `${isBest || isWorst ? 700 : 500} ${fs}px ${body}`;
        c.fillText(fit(c, tr, cw - fs * 2.6 - scoreW - tagW - 30), x + 14 + fs * 1.9, base);
        if (tag) { c.font = `700 ${fs * 0.6}px ${body}`; c.fillStyle = isBest ? scoreCol(10) : scoreCol(1); c.textAlign = "right"; c.fillText(tag, x + cw - scoreW - 36, base - 1); }
        c.font = `500 ${fs}px ${mono}`; const sv = v == null ? "–" : f1(v), pw = c.measureText("10,0").width + 20; c.fillStyle = v == null ? "rgba(27,24,20,.12)" : scoreCol(v); c.fillRect(x + cw - pw - 8, y + rh * 0.18, pw, Math.max(rh * 0.64 - 6, base + fs * 0.26 - y - rh * 0.18));
        c.textAlign = "center"; c.fillStyle = v == null ? mute : "#fbf7ee"; c.fillText(sv, x + cw - 8 - pw / 2, base); c.textAlign = "left";
      });
    };

    if (fmt === "story") {
      logo(80, 130, 44);
      c.fillStyle = mute; c.font = `600 26px ${body}`; c.textAlign = "right"; c.fillText(full ? t.share.trackByTrack : t.share.myScore, W - 80, 122); c.textAlign = "left";
      if (curve) {
        coverAt(80, 190, 310, 13);
        c.fillStyle = ink; c.font = `800 58px ${disp}`; const y = wrap(c, album.title, 420, 250, 580, 62, 2);
        c.fillStyle = mute; c.font = `500 32px ${body}`; c.fillText(fit(c, album.artist, 580), 420, y + 2);
        c.fillStyle = totalCol; c.font = `800 120px ${disp}`; bigNum(total, 412, 492);
        const sw = bigW(total); c.fillStyle = mute; c.font = `500 36px ${mono}`; c.fillText("/10", 412 + sw + 8, 492);
        c.fillStyle = mute; c.font = `700 26px ${body}`; c.fillText(t.share.curveTitle, 80, 640);
        c.font = `500 26px ${body}`; c.fillText(t.share.curveHint, 80, 680);
        curveChart(124, 790, W - 204, 640);
        if (top.length) {
          c.fillStyle = mute; c.font = `700 24px ${body}`; c.fillText(t.share.topTracks, 80, 1560);
          top.slice(0, 2).forEach(([i, v], k) => { c.fillStyle = ink; c.font = `500 32px ${body}`; c.fillText(fit(c, `${k + 1}. ${album.tracks[i]}`, 760), 80, 1610 + k * 50); c.fillStyle = scoreCol(v); c.font = `600 32px ${mono}`; c.textAlign = "right"; c.fillText(f1(v), W - 80, 1610 + k * 50); c.textAlign = "left"; });
        }
        await sign(80, 1790, 72, 32, 172, 1838, callLeft(t.share.cta, W - 80, 26));
        call(t.share.cta, W - 80, 1838, 26);
      } else if (full) {
        coverAt(80, 190, 310, 13);
        c.fillStyle = ink; c.font = `800 58px ${disp}`; const y = wrap(c, album.title, 420, 250, 580, 62, 2);
        c.fillStyle = mute; c.font = `500 32px ${body}`; c.fillText(fit(c, album.artist, 580), 420, y + 2);
        c.fillStyle = totalCol; c.font = `800 120px ${disp}`; bigNum(total, 412, 492);
        const sw = bigW(total); c.fillStyle = mute; c.font = `500 36px ${mono}`; c.fillText("/10", 412 + sw + 8, 492);
        trackList(80, 560, W - 160, 1740 - 560, album.tracks.length > 56 ? 3 : album.tracks.length > 34 ? 2 : 1);
        await sign(80, 1790, 72, 32, 172, 1838, callLeft(t.share.cta, W - 80, 26));
        call(t.share.cta, W - 80, 1838, 26);
      } else {
        coverAt(140, 230, 800, 20);
        c.fillStyle = ink; c.font = `800 76px ${disp}`; const y = wrap(c, album.title, 90, 1150, 900, 80, 2);
        c.fillStyle = mute; c.font = `500 40px ${body}`; c.fillText(fit(c, [album.artist, album.year].filter(Boolean).join(" · "), 900), 90, y + 10);
        c.fillStyle = totalCol; c.font = `800 200px ${disp}`; bigNum(total, 80, 1520);
        const sw = bigW(total); c.fillStyle = mute; c.font = `500 52px ${mono}`; c.fillText("/10", 80 + sw + 10, 1520);
        if (top.length && album.tracks.length > 1) {
          c.fillStyle = mute; c.font = `700 24px ${body}`; c.fillText(t.share.topTracks, 90, 1610);
          top.forEach(([i, v], k) => { c.fillStyle = ink; c.font = `500 34px ${body}`; c.fillText(fit(c, `${k + 1}. ${album.tracks[i]}`, 740), 90, 1665 + k * 54); c.fillStyle = scoreCol(v); c.font = `600 32px ${mono}`; c.textAlign = "right"; c.fillText(f1(v), W - 90, 1665 + k * 54); c.textAlign = "left"; });
        }
        await sign(90, 1815, 70, 32, 180, 1862, callLeft(t.share.ctaShort, W - 90, 26));
        call(t.share.ctaShort, W - 90, 1860, 26);
      }
    } else if (curve) {
      coverAt(60, 60, 210, 10);
      c.fillStyle = ink; c.font = `800 48px ${disp}`; const y = wrap(c, album.title, 300, 112, 470, 52, 2);
      c.fillStyle = mute; c.font = `500 28px ${body}`; c.fillText(fit(c, album.artist, 470), 300, y);
      c.fillStyle = totalCol; c.font = `800 96px ${disp}`; c.textAlign = "right"; bigNum(total, W - 60, 190); c.textAlign = "left";
      logo(W - 200, 252, 28);
      c.fillStyle = mute; c.font = `700 22px ${body}`; c.fillText(t.share.curveTitle, 60, 340);
      curveChart(100, 456, W - 160, 424);
      await sign(60, 985, 60, 28, 136, 1025, callLeft(t.share.cta, W - 60, 22));
      call(t.share.cta, W - 60, 1025, 22);
    } else if (full) {
      coverAt(60, 60, 210, 10);
      c.fillStyle = ink; c.font = `800 48px ${disp}`; const y = wrap(c, album.title, 300, 112, 470, 52, 2);
      c.fillStyle = mute; c.font = `500 28px ${body}`; c.fillText(fit(c, album.artist, 470), 300, y);
      c.fillStyle = totalCol; c.font = `800 96px ${disp}`; c.textAlign = "right"; bigNum(total, W - 60, 190); c.textAlign = "left";
      logo(W - 200, 252, 28);
      trackList(60, 300, W - 120, 960 - 300, album.tracks.length > 75 ? 4 : album.tracks.length > 40 ? 3 : album.tracks.length > 10 ? 2 : 1);
      await sign(60, 985, 60, 28, 136, 1025, callLeft(t.share.cta, W - 60, 22));
      call(t.share.cta, W - 60, 1025, 22);
    } else {
      coverAt(80, 80, 520, 13);
      logo(660, 130, 34);
      c.fillStyle = ink; c.font = `800 54px ${disp}`; const y = wrap(c, album.title, 660, 250, 360, 58, 3);
      c.fillStyle = mute; c.font = `500 28px ${body}`; c.fillText(fit(c, album.artist, 360), 660, y + 6);
      c.fillStyle = totalCol; c.font = `800 132px ${disp}`; bigNum(total, 650, 580);
      if (top.length && album.tracks.length > 1) {
        c.fillStyle = mute; c.font = `700 22px ${body}`; c.fillText(t.share.topTracks, 80, 700);
        top.forEach(([i, v], k) => { c.fillStyle = ink; c.font = `500 36px ${body}`; c.fillText(fit(c, `${k + 1}. ${album.tracks[i]}`, 800), 80, 762 + k * 64); c.fillStyle = scoreCol(v); c.font = `600 34px ${mono}`; c.textAlign = "right"; c.fillText(f1(v), W - 80, 762 + k * 64); c.textAlign = "left"; });
      }
      await sign(80, 965, 64, 30, 164, 1008, callLeft(t.share.ctaShort, W - 80, 24));
      call(t.share.ctaShort, W - 80, 1008, 24);
    }
    if (fmt === "story") c.restore();
    if (token !== drawSeq.current) return;
    if (target.width !== W || target.height !== H) { target.width = W; target.height = H; }
    target.getContext("2d")!.drawImage(canvas, 0, 0);
  }, [album, r, viewer, score, handle, t, lang]);

  // Mientras se graba no se redibuja la tarjeta terminada: se colaría en el vídeo con la nota ya puesta
  const recording = useRef(false);
  useEffect(() => { if (!recording.current) paint(fmt, content); }, [paint, fmt, content]);

  // Vídeo: se graba el propio canvas mientras se dibuja, en tiempo real y dentro del navegador.
  // Compartir va en un segundo toque, porque el permiso del primero caduca mientras se graba.
  const [mime] = useState(videoMime);
  const [rec, setRec] = useState<number | null>(null);
  const [video, setVideo] = useState<{ file: File; of: string } | null>(null);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const moving: Content = content === "curve" ? "curve" : "all";
  // El vídeo solo vale para lo que se ve ahora: si cambian una nota, la opción o el idioma, hay que hacer otro
  const videoKey = JSON.stringify([moving, album.id, r.tracks, r.overall, r.fav, handle, lang]);
  const ready = video?.of === videoKey ? video.file : null;
  const shareBtn = useRef<HTMLButtonElement>(null);
  // Al terminar, el botón «Crear vídeo» desaparece: el foco del teclado pasa a «Compartir vídeo»
  useEffect(() => { if (video && (document.activeElement === document.body || !document.activeElement)) shareBtn.current?.focus({ preventScroll: true }); }, [video]);
  async function record() {
    const canvas = cv.current; if (!canvas || !mime || recording.current) return;
    if (score == null) { flash(t.share.noScore); return; }
    recording.current = true; setRec(0);
    // En segundo plano el navegador frena o congela el dibujo y el vídeo saldría cortado: mejor avisar.
    // Se escucha el cambio porque un móvil puede congelar la página entera y volver sin que el bucle lo note.
    let hidden = document.hidden; const onHide = () => { if (document.hidden) hidden = true; };
    document.addEventListener("visibilitychange", onHide);
    let recorder: MediaRecorder | null = null, stream: MediaStream | null = null;
    try {
      await paint("story", moving, 0);
      stream = canvas.captureStream(30);
      recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8_000_000 });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      const stopped = new Promise<void>((res, rej) => { recorder!.onstop = () => res(); recorder!.onerror = () => rej(new Error("recorder")); });
      stopped.catch(() => null);
      recorder.start(1000);
      const len = videoLen(album.tracks.length), t0 = performance.now();
      for (let at = 0; at < len; at = (performance.now() - t0) / 1000) {
        if (!alive.current) return;
        if (hidden) throw new Error("hidden");
        await paint("story", moving, at);
        setRec(Math.round((at / len) * 20) * 5);
        await new Promise((res) => setTimeout(res, 15));
      }
      if (hidden) throw new Error("hidden");
      recorder.stop(); await stopped;
      const type = mime.split(";")[0];
      if (!chunks.length) throw new Error("empty");
      if (alive.current) { setVideo({ file: new File(chunks, `rela-${album.id}.${type === "video/mp4" ? "mp4" : "webm"}`, { type }), of: videoKey }); flash(t.share.videoReady); }
    } catch { if (alive.current) flash(t.share.videoFailed); }
    finally {
      document.removeEventListener("visibilitychange", onHide); recording.current = false;
      if (recorder && recorder.state !== "inactive") recorder.stop();
      stream?.getTracks().forEach((x) => x.stop());
      if (alive.current) { setRec(null); paint(fmt, content); }
    }
  }
  /** Se cuenta solo cuando sale de verdad: si cancelan el menú de compartir, no. */
  const shared = (kind: "image" | "video" | "link") => track("share", { kind, album: album.id });
  async function shareVideo(file: File) {
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text: `${text} ${link}` }); shared("video"); } catch { /* cancelado */ } return; }
    save(file); shared("video");
  }
  // Ventana accesible: el foco entra al abrir, no se escapa con Tab y vuelve al botón que la abrió al cerrar.
  const box = useRef<HTMLDivElement>(null);
  useAtrasCierra(onClose);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const focusables = () => Array.from(box.current?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input, select, [tabindex]:not([tabindex="-1"])') ?? []);
    focusables()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { closeRef.current(); return; }
      if (e.key !== "Tab") return;
      const f = focusables(); if (!f.length) return;
      const first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (e.shiftKey && (a === first || !box.current?.contains(a))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (a === last || !box.current?.contains(a))) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); if (opener?.isConnected) opener.focus(); };
  }, []);

  const toFile = () => new Promise<File | null>((res) => cv.current!.toBlob((b) => res(b ? new File([b], `rela-${album.id}.png`, { type: "image/png" }) : null), "image/png"));
  const text = t.share.text(album.title, album.artist, f1(score));

  async function nativeShare(): Promise<boolean> {
    const file = await toFile();
    if (file && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], text: `${text} ${link}` }); shared("image"); } catch { /* cancelado */ }
      return true;
    }
    return false;
  }
  function save(file: File) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  async function download(app?: string) {
    const file = await toFile(); if (!file) return;
    save(file); shared("image");
    if (app) flash(t.share.downloaded(app));
  }
  async function shareTo(app: "instagram" | "tiktok" | "whatsapp" | "any") {
    if (score == null) { flash(t.share.noScore); return; }
    setBusy(true);
    try {
      if (await nativeShare()) return;
      if (app === "whatsapp") { window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${link}`)}`, "_blank", "noopener"); shared("link"); return; }
      await download(app === "instagram" ? "Instagram" : app === "tiktok" ? "TikTok" : undefined);
    } catch { flash(t.share.shareFailed); } finally { setBusy(false); }
  }

  const missing = album.tracks.length > 1 && vals.length < album.tracks.length;
  const chip = <T extends string>(cur: T, set: (v: T) => void, v: T, label: string) => <button type="button" className={`chip ${cur === v ? "on" : ""}`} aria-pressed={cur === v} disabled={rec != null} onClick={() => set(v)}>{label}</button>;

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="share-title" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet share" ref={box}>
        <canvas ref={cv} width={1080} height={1920} role="img" aria-label={`${album.title} · ${score == null ? "–" : f1(score)}/10`} />
        <div className="opts">
          <h2 id="share-title">{t.share.title}</h2>
          <p>{t.share.intro}</p>
          {album.tracks.length > 1 && <div><div className="lbl">{t.share.content}</div><div className="seg">{chip(content, setContent, "all", t.share.allTracks)}{chip(content, setContent, "summary", t.share.summary)}{chip(content, setContent, "curve", t.share.curveOpt)}</div>
            {missing && content !== "summary" && <p style={{ fontSize: 12, marginTop: 8 }}>{t.share.missing}</p>}</div>}
          <div><div className="lbl">{t.share.format}</div><div className="seg">{chip(fmt, setFmt, "story", t.share.story)}{chip(fmt, setFmt, "post", t.share.post)}</div></div>
          <div className="share-to">
            <button type="button" className="btn primary wide" disabled={busy || rec != null} onClick={() => shareTo("any")}>{t.share.share}</button>
            <button type="button" className="btn brand ig" disabled={busy || rec != null} onClick={() => shareTo("instagram")}>{t.share.instagram}</button>
            <button type="button" className="btn brand tt" disabled={busy || rec != null} onClick={() => shareTo("tiktok")}>{t.share.tiktok}</button>
            <button type="button" className="btn brand wa" disabled={busy || rec != null} onClick={() => shareTo("whatsapp")}>{t.share.whatsapp}</button>
            <button type="button" className="btn" disabled={rec != null} onClick={() => download()}>{t.share.download}</button>
            <button type="button" className={`btn wide ${copiado ? "pulso" : ""}`} onClick={async () => { try { await navigator.clipboard.writeText(link); shared("link"); setCopiado(true); clearTimeout(finCopia.current); finCopia.current = window.setTimeout(() => setCopiado(false), 2400); } catch { flash(link); } }}>{copiado && <Hecho />}<span aria-live="polite">{copiado ? t.share.copied : t.share.copy}</span></button>
          </div>
          {mime && album.tracks.length > 1 && <div>
            <div className="lbl">{t.share.video}</div>
            <div className="share-to" style={{ marginTop: 8 }}>
              {ready ? <>
                <button ref={shareBtn} type="button" className="btn primary wide" onClick={() => shareVideo(ready)}>{t.share.shareVideo}</button>
                <button type="button" className="btn wide" onClick={() => { save(ready); shared("video"); }}>{t.share.downloadVideo}</button>
              </> : <button type="button" className="btn wide" disabled={busy} aria-disabled={rec != null} onClick={record}>{rec != null ? t.share.making(rec) : t.share.makeVideo}</button>}
            </div>
            <p style={{ fontSize: 12, marginTop: 8 }}>{ready?.type === "video/webm" ? t.share.webm : t.share.videoHint(Math.round(videoLen(album.tracks.length)))}</p>
          </div>}
          <p style={{ fontSize: 12 }}>{t.share.tipMobile}</p>
          <button type="button" className="btn" onClick={onClose}>{t.share.close}</button>
        </div>
      </div>
    </div>
  );
}
