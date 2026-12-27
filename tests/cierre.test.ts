import { test } from "node:test";
import assert from "node:assert/strict";
import { leeCurva, pasoMs, tinta, TINTAS, tono } from "../lib/cierre.ts";
import { DESTAPE } from "../lib/i18n-destape.ts";

test("la curva se cuenta como la contaría una persona", () => {
  const f = (...n: number[]) => leeCurva(n)?.forma;
  assert.equal(leeCurva([]), null);
  assert.equal(f(8), "una");
  assert.equal(f(8, 8.5, 9, 8), "llana");
  assert.equal(f(2, 9), "libre");
  assert.equal(f(10, 3, 9, 2, 10, 4), "sierra");
  assert.equal(f(5, 6, 6, 7, 8, 9), "sube");
  assert.equal(f(9, 8, 7, 6, 6, 5), "baja");
  assert.equal(f(6, 6, 6, 9, 6, 6, 6.5), "cima");
  const l = leeCurva([8, 10, 7, 7.5, 10])!;
  assert.deepEqual([l.cima, l.valle, l.suelo, l.sinSaltos], [1, 2, 7, true]);
  assert.equal(leeCurva([8, 9, 8, 8])!.sinSaltos, false); // con cuatro canciones no tiene mérito
});
test("sesenta canciones no eternizan el cierre y una canción no lo atropella", () => {
  assert.equal(pasoMs(1), 120); assert.equal(pasoMs(14), 120); assert.ok(pasoMs(60) * 60 <= 1800);
});
test("cada disco tiene siempre la misma tinta, y las notas altas suenan más agudas", () => {
  assert.equal(tinta(302127), tinta("302127"));
  assert.equal(new Set(Array.from({ length: 200 }, (_, i) => tinta(i))).size, TINTAS);
  for (let n = 1; n < 10; n++) assert.ok(tono(n + 1) > tono(n));
});
test("los textos del cierre y del sobre están completos en los seis idiomas", () => {
  const claves = (o: object, pre = ""): string[] => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? claves(v, `${pre}${k}.`) : [`${pre}${k}:${typeof v}${typeof v === "string" && !v ? " vacío" : ""}`])).sort();
  for (const [l, d] of Object.entries(DESTAPE)) assert.deepEqual(claves(d), claves(DESTAPE.es), l);
});
