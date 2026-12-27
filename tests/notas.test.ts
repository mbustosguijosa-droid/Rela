import { test } from "node:test";
import assert from "node:assert/strict";
import { cambiosDe, fichaDudosa, fichaVale, juntaCambios, mejorFicha, notaFinal, repartoNotas, type Notas } from "../lib/notas.ts";

const n = (x: number) => Array.from({ length: x }, (_, i) => ({ id: i }));
const hace = (dias: number) => new Date(Date.now() - dias * 864e5).toISOString();

test("una ficha con 0 o 25 canciones es dudosa; con 24, 26 o 107 no", () => {
  assert.deepEqual([0, 24, 25, 26, 107].map((x) => fichaDudosa(n(x))), [true, false, true, false, false]);
  assert.equal(fichaDudosa(null), true);
});

test("la ficha dudosa se revisa al día y la buena a la semana", () => {
  assert.equal(fichaVale({ tracks: n(25), cached_at: hace(2) }), false);
  assert.equal(fichaVale({ tracks: n(25), cached_at: hace(0.5) }), true);
  assert.equal(fichaVale({ tracks: n(30), cached_at: hace(2) }), true);
  assert.equal(fichaVale({ tracks: n(30), cached_at: hace(8) }), false);
  assert.equal(fichaVale({ tracks: [], cached_at: hace(0) }), false);
});

test("una respuesta a medias nunca pisa una ficha más completa", () => {
  assert.equal(mejorFicha(n(25), n(30)).length, 30);
  assert.equal(mejorFicha(n(30), n(25)).length, 30);
  assert.equal(mejorFicha(n(14), null).length, 14);
});

test("las notas de canciones que no existen se cuentan, no se pierden en silencio", () => {
  assert.deepEqual(repartoNotas({ 0: 8, 24: 7, 25: 9.5 }, 25), { buenas: [[0, 8], [24, 7]], fuera: 1 });
  assert.deepEqual(repartoNotas({ 0: 0, 1: 11, 2: "9", [-1]: 5, 3: NaN } as Record<number, unknown>, 25), { buenas: [], fuera: 0 });
  assert.deepEqual(repartoNotas(null, 10), { buenas: [], fuera: 0 });
});

test("la nota final: a mano, media con un decimal o nada", () => {
  assert.equal(notaFinal(null, [5, 5.5, 6]), 5.5);
  assert.equal(notaFinal(null, [7, 7, 8]), 7.3);
  assert.equal(notaFinal(9.2, [1, 1]), 9.2);
  assert.equal(notaFinal(null, []), null);
  assert.equal(notaFinal(0, [4]), 4);
});

const base: Notas = { tracks: { 0: 5, 1: 6 }, overall: null, fav: null, listened: true, liked: false };

test("a la cuenta va solo lo que ha cambiado", () => {
  assert.deepEqual(cambiosDe(base, base), { tracks: {} });
  assert.deepEqual(cambiosDe(base, { ...base, tracks: { 1: 6, 2: 8 } }), { tracks: { 0: null, 2: 8 } });
  assert.deepEqual(cambiosDe(base, { ...base, fav: 0, liked: true }), { tracks: {}, fav: 0, liked: true });
  assert.deepEqual(cambiosDe({ ...base, overall: 9 }, base), { tracks: {}, overall: null });
});

test("al juntar cambios gana el más nuevo: una nota quitada no vuelve", () => {
  assert.deepEqual(juntaCambios({ tracks: { 3: 8 }, fav: 3 }, { tracks: { 3: null } }), { tracks: { 3: null }, fav: 3 });
  assert.deepEqual(juntaCambios(null, { tracks: { 1: 2 } }), { tracks: { 1: 2 } });
  assert.equal(juntaCambios(null, null), null);
});

test("en discos enormes se guarda lo que cabe y se avisa del resto", () => {
  assert.deepEqual(repartoNotas({ 0: 5, 300: 6, 301: 7 }, 350), { buenas: [[0, 5], [300, 6]], fuera: 1 });
});
