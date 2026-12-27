import { test } from "node:test";
import assert from "node:assert/strict";
import { avisoPermitido, colorSeguro, fotoSegura, portada } from "../lib/imagenes.ts";
import { cuerpoSuelto, rutaAnonima, sinPersonas, uuid7 } from "../lib/analitica.ts";

const SB = "https://rela.supabase.co";
test("fotos: solo de Rela, Deezer y Google", () => {
  for (const ok of [`${SB}/storage/v1/object/public/media/a/avatar-1.jpg`, "https://cdn-images.dzcdn.net/images/cover/x/500x500.jpg", "https://lh3.googleusercontent.com/a/foto=s96-c"]) assert.equal(fotoSegura(ok, SB), ok);
  for (const no of ["https://espia.example/p.gif", "https://otro.supabase.co/x.jpg", "http://rela.supabase.co/x.jpg", "https://rela.supabase.co:8443/x.jpg", "https://a@rela.supabase.co/x", "javascript:alert(1)", "data:image/svg+xml,<svg/>", "//espia.example/x", "", null]) assert.equal(fotoSegura(no, SB), null, String(no));
});
test("fotos: no se pueden escapar de url('…')", () => {
  assert.ok(!/['()]/.test(fotoSegura(`${SB}/a'),url('https://espia.example/x`, SB)!));
});
test("fotos: Supabase en local", () => {
  assert.equal(fotoSegura("http://localhost:3999/a.jpg", "http://localhost:3999"), "http://localhost:3999/a.jpg");
});
test("color: solo #rrggbb", () => {
  assert.equal(colorSeguro("#a77bff"), "#a77bff"); assert.equal(colorSeguro("url(https://espia.example)"), "var(--accent)"); assert.equal(colorSeguro(null, "#000000"), "#000000");
});
test("avisos: solo servidores de avisos de los navegadores", () => {
  for (const ok of ["https://fcm.googleapis.com/fcm/send/x", "https://updates.push.services.mozilla.com/wpush/v2/x", "https://web.push.apple.com/x", "https://db5p.notify.windows.com/w/?token=x"]) assert.ok(avisoPermitido(ok), ok);
  for (const no of ["https://169.254.169.254/latest", "https://localhost/x", "https://push.apple.com.espia.example/x", "http://fcm.googleapis.com/x", "https://fcm.googleapis.com:444/x", "nada"]) assert.ok(!avisoPermitido(no), no);
});
test("analítica: sin nombres de usuario ni búsquedas", () => {
  assert.equal(rutaAnonima("/u/leo?x=1"), "/u/[persona]"); assert.equal(rutaAnonima("/mensajes/leo"), "/mensajes/[persona]"); assert.equal(rutaAnonima("/album/302127"), "/album/302127");
  const p = sinPersonas({ $current_url: "https://rela.example/u/leo?de=marina", $pathname: "/u/leo", $prev_pageview_pathname: "/mensajes/leo", $session_entry_url: "https://rela.example/buscar?q=secreto", title: "Leo (@leo)", $referrer: "https://rela.example/u/leo", $referring_domain: "rela.example", $el_text: "Leo", album: 3 });
  assert.ok(!/leo|marina|secreto/i.test(JSON.stringify(p)));
  assert.equal(p!.$pathname, "/u/[persona]"); assert.equal(p!.album, 3); assert.equal(p!.$referring_domain, "rela.example");
});
test("analítica: lo que sale antes de cargar PostHog conserva hora y página, y va sin nombres", () => {
  const t = new Date("2026-01-02T03:04:05.678Z");
  assert.match(uuid7(t.getTime()), /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(parseInt(uuid7(t.getTime()).replace(/-/g, "").slice(0, 12), 16), t.getTime());
  const b64 = cuerpoSuelto([{ event: "$pageview", t, url: "https://rela.example/u/leo?de=marina" }, { event: "first_score", props: { album: 3 }, t, url: "https://rela.example/album/3" }], "clave", { distinct_id: "x" });
  const o = JSON.parse(Buffer.from(b64, "base64").toString());
  assert.ok(!/leo|marina/.test(JSON.stringify(o)));
  assert.deepEqual(o.batch.map((e: { event: string }) => e.event), ["$pageview", "first_score"]);
  assert.equal(o.batch[0].timestamp, t.toISOString()); assert.equal(o.batch[0].properties.$pathname, "/u/[persona]"); assert.equal(o.batch[1].properties.album, 3);
});
test("portadas: Deezer al tamaño pedido, el resto igual", () => {
  assert.equal(portada("https://cdn-images.dzcdn.net/images/cover/abc/500x500-000000-80-0-0.jpg", 300), "https://cdn-images.dzcdn.net/images/cover/abc/300x300-000000-80-0-0.jpg");
  for (const u of ["", "https://lh3.googleusercontent.com/a/500x500", `${SB}/storage/500x500.jpg`]) assert.equal(portada(u, 300), u);
});
