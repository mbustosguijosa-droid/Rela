"use client";

import { useState } from "react";
import { drawLogoTile } from "@/lib/brand";
import { useT } from "./I18n";

type B = { id: string; artist_name: string; picture_url: string | null; fans_start: number; fans_now: number; target: number; multiplier: number; deadline: string; status: "open" | "won" | "lost" };

const proxied = (u: string) => (u.startsWith("/") ? u : `/api/img?u=${encodeURIComponent(u)}`);
const load = (src: string) => new Promise<HTMLImageElement | null>((res) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => res(i); i.onerror = () => res(null); i.src = proxied(src); });

/** Boleto de la apuesta como story 9:16, más el enlace a la página pública de la apuesta. */
export function ShareBet({ b, handle }: { b: B; handle: string }) {
  const { t, locale } = useT();
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const link = typeof window !== "undefined" ? `${window.location.origin}/apuesta/${b.id}` : "";
  const nf = (n: number) => n.toLocaleString(locale);
  const text = b.status === "won" ? t.bets.shareWonText(b.artist_name, b.multiplier) : t.bets.shareText(b.artist_name, b.multiplier);
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(null), 3000); };

  async function make() {
    setBusy(true);
    try {
      await Promise.all(["800 90px Fraunces", "500 40px 'DM Mono'", "600 30px 'Figtree'"].map((f) => document.fonts?.load(f).catch(() => null)));
      const W = 1080, H = 1920, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      const c = cv.getContext("2d")!;
      const css = getComputedStyle(document.documentElement);
      const accent = css.getPropertyValue("--accent").trim() || "#ff6a3d";
      const ink = "#1b1814", paper = "#f2ecdf", disp = "Fraunces, Georgia, serif", mono = "'DM Mono', monospace", body = "'Figtree', sans-serif";
      // Papel con grano (antes una trama de puntos)
      c.fillStyle = paper; c.fillRect(0, 0, W, H);
      { const g = document.createElement("canvas"); g.width = g.height = 160; const gc = g.getContext("2d")!; const im = gc.createImageData(160, 160); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() < 0.5 ? 0 : 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = Math.random() * 16; } gc.putImageData(im, 0, 0); c.fillStyle = c.createPattern(g, "repeat")!; c.fillRect(0, 0, W, H); }
      // Cabecera
      drawLogoTile(c, 80, 90, 60); c.fillStyle = ink; c.font = `800 50px ${disp}`; c.fillText("rela", 158, 138);
      c.fillStyle = ink; c.fillRect(80, 210, 470, 60); c.fillStyle = paper; c.font = `700 30px ${mono}`; c.fillText(t.bets.card.kicker, 100, 251);
      // Boleto
      const bx = 80, by = 320, bw = W - 160, bh = 1250;
      c.fillStyle = ink; c.fillRect(bx + 14, by + 14, bw, bh);
      c.fillStyle = "#fbf7ee"; c.fillRect(bx, by, bw, bh); c.strokeStyle = ink; c.lineWidth = 6; c.strokeRect(bx, by, bw, bh);
      const pic = b.picture_url ? await load(b.picture_url) : null;
      if (pic) { c.save(); c.beginPath(); c.arc(W / 2, by + 260, 190, 0, 7); c.clip(); c.drawImage(pic, W / 2 - 190, by + 70, 380, 380); c.restore(); }
      c.beginPath(); c.arc(W / 2, by + 260, 190, 0, 7); c.lineWidth = 8; c.stroke();
      c.fillStyle = ink; c.textAlign = "center"; c.font = `800 86px ${disp}`;
      let name = b.artist_name; while (c.measureText(name).width > bw - 80 && name.length > 3) name = name.slice(0, -2); if (name !== b.artist_name) name += "…";
      c.fillText(name, W / 2, by + 580);
      c.font = `600 40px ${body}`; c.fillStyle = "#6a6158"; c.fillText(t.bets.card.bet(nf(b.fans_start)), W / 2, by + 650);
      // Línea perforada
      c.setLineDash([18, 14]); c.lineWidth = 4; c.strokeStyle = ink; c.beginPath(); c.moveTo(bx + 30, by + 710); c.lineTo(bx + bw - 30, by + 710); c.stroke(); c.setLineDash([]);
      const date = new Date(b.deadline).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
      c.fillStyle = ink; c.font = `700 40px ${mono}`; c.fillText(t.bets.card.goal(b.multiplier, nf(b.target), date), W / 2, by + 790);
      // Barra
      const px = bx + 70, pw = bw - 140, py = by + 850, p = Math.max(0.02, Math.min(1, (b.fans_now - b.fans_start) / Math.max(1, b.target - b.fans_start)));
      c.fillStyle = "#e8e0cf"; c.fillRect(px, py, pw, 50); c.fillStyle = accent; c.fillRect(px, py, pw * p, 50); c.lineWidth = 5; c.strokeRect(px, py, pw, 50);
      c.fillStyle = ink; c.font = `700 38px ${mono}`; c.fillText(t.bets.card.now(nf(b.fans_now)), W / 2, by + 970);
      // Sello
      const label = b.status === "won" ? t.bets.card.won : b.status === "lost" ? t.bets.card.lost : t.bets.card.open;
      const col = b.status === "won" ? "#1c8a50" : b.status === "lost" ? "#d0392b" : accent;
      c.save(); c.translate(W / 2, by + 1110); c.rotate(-0.08); c.strokeStyle = col; c.lineWidth = 10; c.font = `800 96px ${disp}`;
      const lw = c.measureText(label).width + 80; c.strokeRect(-lw / 2, -80, lw, 130); c.fillStyle = col; c.fillText(label + (b.status === "won" ? ` ×${b.multiplier}` : ""), 0, 20); c.restore();
      c.textAlign = "left";
      // Pie
      c.fillStyle = ink; c.font = `700 40px ${body}`; c.fillText("@" + handle, 80, 1700);
      c.fillStyle = "#6a6158"; c.font = `600 32px ${body}`; c.fillText(t.bets.card.cta, 80, 1760);
      c.fillStyle = accent; c.fillRect(80, 1800, 920, 12);
      const blob = await new Promise<Blob | null>((r) => cv.toBlob(r, "image/png")); if (!blob) return;
      const file = new File([blob], `rela-apuesta-${b.id.slice(0, 8)}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text: `${text} ${link}` }); } catch { /* cancelado */ } return; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } finally { setBusy(false); }
  }
  return (
    <div className="share-bet">
      <button type="button" className="btn primary" disabled={busy} onClick={make}>{b.status === "won" ? t.bets.shareWon : t.bets.share}</button>
      <button type="button" className="btn" onClick={async () => { try { await navigator.clipboard.writeText(`${text} ${link}`); flash(t.bets.copied); } catch { flash(link); } }}>{t.bets.copy}</button>
      {msg && <span className="toast" role="status">{msg}</span>}
    </div>
  );
}
