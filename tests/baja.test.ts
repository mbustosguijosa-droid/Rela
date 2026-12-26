import { test } from "node:test";
import assert from "node:assert/strict";
import { codigoBaja, leeBaja } from "../lib/baja.ts";
import { correoResumen } from "../lib/correo.ts";
import type { Dict } from "../lib/i18n.ts";

const A = "11111111-2222-3333-4444-555555555555", B = "22222222-2222-3333-4444-555555555555", K = "clave";
test("el enlace de baja solo vale para su dueño y con nuestra firma", () => {
  const c = codigoBaja(A, K)!;
  assert.equal(leeBaja(c, K), A);
  for (const no of [c.replace(A, B), c.slice(0, -1), c + "x", c + ".x", A, `${A}.`, "", null, undefined, 3, ["a"]]) assert.equal(leeBaja(no, K), null, String(no));
  assert.equal(leeBaja(c, "otra"), null);
});
test("sin clave secreta no se firma ni se acepta nada", () => {
  assert.equal(codigoBaja(A, ""), null);
  assert.equal(leeBaja(codigoBaja(A, K), ""), null);
});
const t = { mail: { subject: (n: number) => `${n} avisos`, seeAll: "Ver", why: "Porque sí.", stop: "Dejarlo" } } as unknown as Dict;
const base = { to: "a@x.test", from: "Rela", site: "https://rela.example", t, n: 2, lines: [{ text: "<b>Leo</b> & co", url: "/u/leo" }] };
test("el correo lleva la baja de un clic y no deja pasar HTML de nadie", () => {
  const c = correoResumen({ ...base, baja: codigoBaja(A, K) });
  assert.match(c.headers!["List-Unsubscribe"], /^<https:\/\/rela\.example\/api\/baja\?t=[\w.-]+>$/);
  assert.equal(c.headers!["List-Unsubscribe-Post"], "List-Unsubscribe=One-Click");
  assert.ok(c.html.includes("https://rela.example/baja?t=" + A)); assert.ok(!c.html.includes("<b>Leo")); assert.ok(c.html.includes("&lt;b&gt;Leo&lt;/b&gt; &amp; co"));
});
test("sin firma, el correo manda a los ajustes y no promete la baja de un clic", () => {
  const c = correoResumen({ ...base, baja: null });
  assert.equal(c.headers, undefined); assert.ok(c.html.includes("https://rela.example/avisos\" style=\"color:#666\""));
});
