/**
 * Nombre de la marca en un solo sitio. Para cambiarlo (por ejemplo al publicar la app),
 * basta con tocar este archivo y, si quieres, los textos de lib/i18n.ts que dicen "en Rela".
 */
export const BRAND = {
  name: "Rela Music",   // nombre completo: título de la web, app, invitaciones
  short: "Rela",        // nombre corto: logo, icono del móvil, frases ("en Rela")
  sub: "Music",         // segunda palabra que acompaña al logo
};

/** Dibuja la marca de la web (NoteMark: una corchea cuya cabeza es un vinilo) en un canvas,
 *  dentro del cuadrado (x, y, size). Mismas rutas que components/Logo.tsx. */
export function drawLogoTile(c: CanvasRenderingContext2D, x: number, y: number, size: number, ink = "#1b1814", accent = "#ff6a3d") {
  const k = size / 34;
  c.save(); c.translate(x, y); c.scale(k, k);
  c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = ink; c.lineWidth = 2.6;
  c.stroke(new Path2D("M21.6 4.2c0 4.6 7.2 6.1 7.2 12.2 0 1.6-.5 3-1.3 4.1"));
  c.stroke(new Path2D("M21.6 23.4V4.2"));
  const disc = (r: number) => { c.beginPath(); c.arc(13.6, 23.4, r, 0, Math.PI * 2); };
  disc(8.4); c.fillStyle = accent; c.fill(); c.lineWidth = 2.2; c.stroke();
  disc(5.2); c.globalAlpha = 0.35; c.lineWidth = 0.8; c.stroke(); c.globalAlpha = 1;
  disc(2.6); c.fillStyle = ink; c.fill();
  disc(0.9); c.fillStyle = accent; c.fill();
  c.restore();
}
