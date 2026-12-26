"use client";

import { useState } from "react";
import { drawLogoTile } from "@/lib/brand";
import { useT } from "./I18n";
import { f1 as fmt1 } from "@/lib/format";

type Item = { id: number; title: string; artist: string; cover: string; score: number };
const proxied = (u: string) => (u.startsWith("/") ? u : `/api/img?u=${encodeURIComponent(u)}`);
const load = (src: string) => new Promise<HTMLImageElement | null>((res) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => res(i); i.onerror = () => res(null); i.src = proxied(src); });
const col = (s: number) => (s >= 8 ? "#1d8a57" : s >= 6 ? "#a06400" : "#c63a3a");
function fit(c: CanvasRenderingContext2D, text: string, maxW: number) { let t = text; while (c.measureText(t).width > maxW && t.length > 3) t = t.slice(0, -2); return t === text ? t : t + "…"; }

/** "Tu top del mes" como story 9:16 lista para Instagram / TikTok. */
export function ShareTop({ items, month, handle }: { items: Item[]; month: string; handle: string }) {
  const { t, lang } = useT();
  const f1 = (x: number | null | undefined) => fmt1(x, lang);
  const [busy, setBusy] = useState(false);
  async function make() {
    setBusy(true);
    try {
      await Promise.all(["800 80px 'Fraunces'", "600 40px 'Figtree'", "500 40px 'DM Mono'"].map((f) => document.fonts?.load(f).catch(() => null)));
      const W = 1080, H = 1920, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      const c = cv.getContext("2d")!;
      const ink = "#1b1814", mute = "#6b6458", disp = "'Fraunces', Georgia, serif", mono = "'DM Mono', ui-monospace, monospace", body = "'Figtree', Arial, sans-serif";
      const covers = await Promise.all(items.map((i) => load(i.cover)));
      // Papel con grano y tinta plana, como la web (antes: fondo oscuro, portada desenfocada y degradado)
      c.fillStyle = "#f2ecdf"; c.fillRect(0, 0, W, H);
      { const g = document.createElement("canvas"); g.width = g.height = 160; const gc = g.getContext("2d")!; const im = gc.createImageData(160, 160);
        for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() < 0.5 ? 0 : 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = Math.random() * 16; }
        gc.putImageData(im, 0, 0); c.fillStyle = c.createPattern(g, "repeat")!; c.fillRect(0, 0, W, H); }
      drawLogoTile(c, 80, 84, 56); c.fillStyle = ink; c.font = `800 48px ${disp}`; c.fillText("rela", 154, 128);
      c.fillStyle = "#ff6a3d"; c.fillRect(80, 214, 620, 50); c.fillStyle = ink; c.font = `500 28px ${mono}`; c.fillText(t.grow.monthTopOf(month).toUpperCase(), 96, 249);
      c.fillStyle = ink; c.font = `800 92px ${disp}`; c.fillText(fit(c, "@" + handle, W - 160), 80, 360);
      c.fillRect(80, 400, W - 160, 4);
      const rowH = 250, y0 = 450;
      items.forEach((it, k) => {
        const y = y0 + k * rowH, im = covers[k];
        c.fillStyle = ink; c.font = `800 72px ${disp}`; c.fillText(String(k + 1), 80, y + 130);
        if (im) { c.fillStyle = ink; c.fillRect(182, y + 12, 200, 200); c.drawImage(im, 170, y, 200, 200); c.strokeStyle = ink; c.lineWidth = 4; c.strokeRect(170, y, 200, 200); }
        c.fillStyle = ink; c.font = `700 44px ${body}`; c.fillText(fit(c, it.title, 450), 410, y + 82);
        c.fillStyle = mute; c.font = `500 34px ${body}`; c.fillText(fit(c, it.artist, 450), 410, y + 132);
        c.fillStyle = col(it.score); c.font = `500 64px ${mono}`; c.textAlign = "right"; c.fillText(f1(it.score), W - 80, y + 120); c.textAlign = "left";
      });
      c.fillStyle = mute; c.font = `500 30px ${body}`; c.textAlign = "center"; c.fillText(t.grow.monthTopCta, W / 2, H - 90); c.textAlign = "left";
      const blob = await new Promise<Blob | null>((r) => cv.toBlob(r, "image/png")); if (!blob) return;
      const file = new File([blob], `rela-top-${month}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text: `${t.grow.monthTopOf(month)} · @${handle}` }); } catch { /* cancelado */ } return; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } finally { setBusy(false); }
  }
  return <button type="button" className="btn sm primary" disabled={busy || !items.length} onClick={make}>{t.grow.shareTop}</button>;
}
