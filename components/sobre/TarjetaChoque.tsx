"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { drawLogoTile } from "@/lib/brand";
import type { Nota } from "@/lib/choque";
import { tinta } from "@/lib/cierre";
import { f1 } from "@/lib/format";
import { SITE } from "@/lib/site";
import type { Respuesta, Vista } from "@/lib/sobres";
import { track } from "../Analytics";
import { useT } from "../I18n";
import { useVentana } from "../ventana";

const DISP = "'Fraunces', Georgia, serif", BODY = "'Figtree', Arial, sans-serif";

/** Parte un texto en líneas que caben; la última se corta si sobra. */
function lineas(c: CanvasRenderingContext2D, texto: string, ancho: number, max: number) {
  const out: string[] = []; let l = "";
  for (const w of texto.split(" ")) { const n = l ? `${l} ${w}` : w; if (l && c.measureText(n).width > ancho) { out.push(l); l = w; } else l = n; }
  out.push(l);
  const r = out.slice(0, max); let u = r[r.length - 1];
  if (out.length > max || c.measureText(u).width > ancho) { while (u.length > 2 && c.measureText(u + "…").width > ancho) u = u.slice(0, -1); r[r.length - 1] = u.trimEnd() + "…"; }
  return r;
}

/** La tarjeta del choque: la canción, las dos notas y la pregunta. Sin portada: el disco va con su funda dibujada. */
export function TarjetaChoque({ v, r, mias, otras, otro, i, onClose }: { v: Vista; r: Respuesta; mias: Nota[]; otras: Nota[]; otro: string; i: number; onClose: () => void }) {
  const { t, lang } = useT(), x = t.destape;
  const [fmt, setFmt] = useState<"story" | "square">("story");
  const cv = useRef<HTMLCanvasElement>(null), box = useVentana<HTMLDivElement>(onClose), clase = useRef<HTMLSpanElement>(null);

  const yo_ = v.soy === "emisor" ? v.de.nombre : r.quien?.nombre ?? r.mote?.texto ?? x.you; // la va a ver gente que no sabe quién es «tú»

  const pinta = useCallback(async () => {
    const el = cv.current; if (!el) return;
    await Promise.all([document.fonts.load(`800 90px ${DISP}`), document.fonts.load(`600 30px ${BODY}`)]).catch(() => {});
    const W = 1080, alto = fmt === "story", A = alto ? 1920 : 1080; el.width = W; el.height = A;
    const c = el.getContext("2d")!, m = 84;
    // Los colores salen del tema: se leen ya resueltos de un elemento con la tinta de este disco
    const probe = document.createElement("i"); clase.current!.append(probe);
    const color = (k: string) => { probe.style.color = `var(${k})`; return getComputedStyle(probe).color; };
    const [papel, letra, yo, tu, fondo, tinta_] = ["--t", "--ti", "--tb", "--tc", "--bg", "--fg"].map(color); probe.remove();
    const D = (px: number) => `800 ${px}px ${DISP}`, B = (px: number) => `600 ${px}px ${BODY}`;
    c.fillStyle = papel; c.fillRect(0, 0, W, A); c.fillStyle = letra;
    let y = alto ? 260 : 118; // en vertical se deja libre lo que tapan Instagram y TikTok
    c.font = B(36); c.fillText(x.clash, m, y); y += alto ? 118 : 88;
    const cancion = v.canciones[i]; let px = alto ? 124 : 92; c.font = D(px);
    let ls = lineas(c, cancion, W - m * 2, 3); while (ls.length > 2 && px > 72) { px -= 8; c.font = D(px); ls = lineas(c, cancion, W - m * 2, 3); }
    for (const l of ls) { c.fillText(l, m, y); y += px * 1.02; }
    c.font = B(34); c.fillText(lineas(c, `${v.titulo} · ${v.artista}`, W - m * 2, 1)[0], m, y + 4 - px * 0.2);
    // Las dos curvas
    const g0 = y + (alto ? 70 : 24), g1 = alto ? 1110 : 720, n = mias.length, an = (W - m * 2) / n, R = Math.min(alto ? 17 : 14, an * 0.42), Y = (s: number) => g1 - (s / 10) * (g1 - g0);
    for (let k = 0; k < n; k++) {
      const a = mias[k], b = otras[k], cx = m + an * (k + 0.5); if (a == null && b == null) continue;
      if (a != null && b != null) { c.globalAlpha = k === i ? 1 : 0.4; c.strokeStyle = letra; c.lineWidth = k === i ? Math.max(6, R * 0.6) : 3; c.beginPath(); c.moveTo(cx, Y(a)); c.lineTo(cx, Y(b)); c.stroke(); c.globalAlpha = 1; }
      const q = k === i ? R * 1.35 : R;
      if (a != null) { c.fillStyle = yo; c.beginPath(); c.arc(cx, Y(a), q, 0, 7); c.fill(); }
      if (b != null) { c.fillStyle = tu; c.fillRect(cx - q * 0.9, Y(b) - q * 0.9, q * 1.8, q * 1.8); }
    }
    // El duelo, sobre una tira de papel
    const f0 = g1 + (alto ? 70 : 44), fh = alto ? 300 : 210; c.fillStyle = fondo; c.fillRect(0, f0, W, fh); c.fillStyle = tinta_; c.fillRect(0, f0, W, 5); c.fillRect(0, f0 + fh - 5, W, 5);
    const lado = (s: Nota, quien: string, xx: number, marca: "yo" | "tu") => {
      c.fillStyle = tinta_; c.font = B(34); const q = lineas(c, quien, W / 2 - m - 80, 1)[0]; c.fillText(q, xx + 40, f0 + (alto ? 78 : 58));
      c.fillStyle = marca === "yo" ? yo : tu; c.strokeStyle = tinta_; c.lineWidth = 4; c.beginPath(); if (marca === "yo") c.arc(xx + 13, f0 + (alto ? 67 : 47), 13, 0, 7); else c.rect(xx, f0 + (alto ? 54 : 34), 26, 26); c.fill(); c.stroke();
      c.fillStyle = tinta_; c.font = D(alto ? 176 : 124); c.fillText(f1(s, lang), xx - 6, f0 + (alto ? 246 : 176));
    };
    lado(mias[i], yo_, m, "yo"); lado(otras[i], otro, W / 2 + 30, "tu");
    c.fillStyle = letra; c.font = D(alto ? 68 : 50); const base = alto ? 1690 : A - 60;
    if (alto) { let yy = f0 + fh + 92; for (const l of lineas(c, x.cardAsk, W - m * 2, 2)) { c.fillText(l, m, yy); yy += 74; } }
    else c.fillText(lineas(c, x.cardAsk, W - m * 2 - 230, 1)[0], m, base);
    const sitio = SITE.replace(/^https?:\/\//, ""); const s = alto ? 46 : 38; c.font = D(s); const ax = alto ? m : W - m - c.measureText("rela").width - s * 1.4;
    drawLogoTile(c, ax, base - s * 1.12, s * 1.3, letra); c.fillStyle = letra; c.font = D(s); c.fillText("rela", ax + s * 1.4, base);
    if (alto) { c.font = B(30); c.textAlign = "right"; c.fillText(sitio, W - m, base); c.textAlign = "left"; }
  }, [fmt, v, mias, otras, otro, yo_, i, lang, x]);
  useEffect(() => { pinta(); }, [pinta]);

  const sale = async (comparte: boolean) => {
    const b = await new Promise<Blob | null>((ok) => cv.current!.toBlob(ok, "image/png")); if (!b) return;
    const f = new File([b], "rela-choque.png", { type: "image/png" });
    if (comparte && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], text: `${x.cardText(v.canciones[i])} ${SITE}` }); track("share", { kind: "clash" }); } catch { /* cancelado */ } return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); track("share", { kind: "clash" });
  };
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="tc-t" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet tc" ref={box}>
        <div className="tc-alto"><h2 id="tc-t">{x.card}</h2><button type="button" className="ci-icono" onClick={onClose} aria-label={x.close}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button></div>
        <span ref={clase} className={`tinta-${tinta(v.semilla)}`} hidden />
        <canvas ref={cv} role="img" aria-label={`${x.vs(v.canciones[i], f1(mias[i], lang), otro, f1(otras[i], lang))} ${x.cardAsk}`} />
        <div className="tc-fmt" role="group">{(["story", "square"] as const).map((k) => <button key={k} type="button" className={`chip ${fmt === k ? "on" : ""}`} aria-pressed={fmt === k} onClick={() => setFmt(k)}>{x[k]}</button>)}</div>
        <div className="tc-pie"><button type="button" className="btn primary" onClick={() => sale(true)}>{x.cardShare}</button><button type="button" className="btn" onClick={() => sale(false)}>{x.cardSave}</button></div>
      </div>
    </div>
  );
}
