import { test } from "node:test";
import assert from "node:assert/strict";
import { acierto, choque, CODIGO, conEnlace, destapadas, limpia, minimo, notasDeFuera } from "../lib/choque.ts";

test("lo que no has puntuado sigue cerrado, y sin puntuar se ve todo", () => {
  assert.deepEqual(destapadas([9, 4, 7], [8, null, 7]), [9, null, 7]);
  assert.deepEqual(destapadas([9, 4, 7], null), [9, 4, 7]);
});
test("chocan en la canción que más los separa; a igual distancia, la primera", () => {
  assert.deepEqual(choque([9, 4, 7, 8], [4, 9, 7.5, 8]), { i: 0, dif: 5, comunes: 4, coinciden: 2 });
  assert.deepEqual(choque([9, null, 7], [9, 2, 7]), { i: null, dif: 0, comunes: 2, coinciden: 2 });
  assert.deepEqual(choque([8], [3]), { i: 0, dif: 5, comunes: 1, coinciden: 0 });
});
test("se acierta también con un empate, nunca si no chocan ni con una canción que sigue cerrada", () => {
  assert.equal(acierto(1, [9, 4], [4, 9]), true);
  assert.equal(acierto(1, [9, 4], [4, 5]), false);
  assert.equal(acierto(0, [9], [9]), false);
  assert.equal(acierto(1, [9, null], [4, 9]), false);
  assert.equal(acierto(null, [9], [4]), false);
});
test("las notas de fuera se comprueban: tamaño, rango, medios puntos y al menos la mitad", () => {
  assert.deepEqual(notasDeFuera([9, 4.3, null, 8], 4), [9, 4.5, null, 8]);
  assert.equal(notasDeFuera([9, null, null, null], 4), null);
  assert.equal(notasDeFuera([9, 9], 4), null);
  assert.equal(notasDeFuera([99, "8", NaN, {}], 4), null);
  assert.equal(notasDeFuera({ length: 4 }, 4), null);
  assert.deepEqual([minimo(1), minimo(14), minimo(15)], [1, 7, 8]);
});
test("el texto libre se limpia: ni saltos, ni letras invisibles, ni texto dado la vuelta, ni enlaces", () => {
  assert.equal(limpia("  hola\n\n  que\u202Etal\u200b ", 140), "hola que tal");
  assert.equal([...limpia("🎧".repeat(50), 20)].length, 20);
  assert.equal(limpia({ a: 1 }, 20), "");
  assert.equal(limpia("<b>hola</b>", 140), "<b>hola</b>"); // React lo escapa; aquí no se toca
  for (const t of ["mira https://x", "www.algo", "entra en Mala-Web.com ya"]) assert.equal(conEnlace(t), true, t);
  for (const t of ["vale.no me gusta", "un 9.5", "Sr. Chinarro"]) assert.equal(conEnlace(t), false, t);
});
test("el código del enlace tiene siempre la misma forma", () => {
  assert.ok(CODIGO.test("aB3_-xYz01234567")); assert.ok(!CODIGO.test("corto")); assert.ok(!CODIGO.test("aB3_-xYz01234567|"));
});
