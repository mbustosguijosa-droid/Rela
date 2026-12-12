/**
 * Nombre de la marca en un solo sitio. Para cambiarlo (por ejemplo al publicar la app),
 * basta con tocar este archivo y, si quieres, los textos de lib/i18n.ts que dicen "en Rela".
 */
export const BRAND = {
  name: "Rela Music",   // nombre completo: título de la web, app, invitaciones
  short: "Rela",        // nombre corto: logo, icono del móvil, frases ("en Rela")
  sub: "Music",         // segunda palabra que acompaña al logo
};

/** Dibuja la marca (el vinilo con la etiqueta naranja del logo actual) en un canvas, en (x, y) con lado `size`. */
export function drawLogoTile(c: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const r = size / 2, cx = x + r, cy = y + r;
  c.save();
  c.fillStyle = "#1b1814"; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill();
  c.strokeStyle = "rgba(242,236,223,.22)"; c.lineWidth = Math.max(1, size / 60);
  for (const k of [0.82, 0.68, 0.56]) { c.beginPath(); c.arc(cx, cy, r * k, 0, 7); c.stroke(); }
  c.fillStyle = "#ff6a3d"; c.beginPath(); c.arc(cx, cy, r * 0.4, 0, 7); c.fill();
  c.fillStyle = "#1b1814"; c.beginPath(); c.arc(cx, cy, r * 0.09, 0, 7); c.fill();
  c.restore();
}
