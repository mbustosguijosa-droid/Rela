import type { Dict } from "./i18n";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** El resumen semanal, listo para mandar a Resend. `baja` es el código firmado de lib/baja.ts. */
export function correoResumen({ to, from, site, t, n, lines, baja }: { to: string; from: string; site: string; t: Dict; n: number; lines: { text: string; url: string }[]; baja: string | null }) {
  const subject = t.mail.subject(n), codigo = baja && encodeURIComponent(baja);
  const items = lines.map((l) => `<li style="margin:0 0 10px"><a href="${site}${esc(l.url)}" style="color:#1a1a1a">${esc(l.text)}</a></li>`).join("");
  const html = `<div style="font-family:Georgia,serif;background:#f4efe4;padding:28px;color:#1a1a1a">
<h1 style="font-family:Helvetica,Arial,sans-serif;font-size:22px;margin:0 0 6px">Rela Music</h1>
<p style="margin:0 0 18px;color:#555">${esc(subject)}</p><ul style="padding-left:18px">${items}</ul>
<p style="margin-top:22px"><a href="${site}/avisos" style="background:#1a1a1a;color:#f4efe4;padding:10px 16px;border-radius:99px;text-decoration:none">${esc(t.mail.seeAll)}</a></p>
<p style="font-size:12px;color:#666;margin-top:26px">${esc(t.mail.why)} <a href="${site}${codigo ? `/baja?t=${codigo}` : "/avisos"}" style="color:#666">${esc(t.mail.stop)}</a></p></div>`;
  return {
    from, to: [to], subject, html,
    // Botón «Cancelar suscripción» de Gmail, Apple Mail… (RFC 8058): el programa de correo manda un POST, nunca un clic suelto
    ...(codigo ? { headers: { "List-Unsubscribe": `<${site}/api/baja?t=${codigo}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } } : {}),
  };
}
