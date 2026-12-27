import { test } from "node:test";
import assert from "node:assert/strict";
import { fotosQueSobran } from "../lib/fotos-viejas.ts";

const HOY = 1_800_000_000_000, url = (n: string) => `https://x.supabase.co/storage/v1/object/public/media/uid/${n}`;
const vieja = `avatar-${HOY - 9e7}.jpg`, recien = `avatar-${HOY - 1000}.jpg`, enUso = `avatar-${HOY}.jpg`, cabecera = `banner-${HOY - 9e8}.jpg`;
test("se va la foto sustituida y lo abandonado hace más de un día; lo que se usa y lo reciente se queda", () => {
  assert.deepEqual(fotosQueSobran([vieja, recien, enUso, cabecera], [url(enUso), url(cabecera)], [url(vieja), url(cabecera)], HOY), [vieja]);
  assert.deepEqual(fotosQueSobran([recien, enUso], [url(enUso), null], [url(recien), null], HOY), [recien], "sustituida hoy mismo");
  assert.deepEqual(fotosQueSobran([vieja, enUso], [url(enUso)], [], HOY), [vieja], "se subió y no se guardó");
  assert.deepEqual(fotosQueSobran(["otra-cosa.jpg", recien], [null], [null], HOY), []);
});
test("quitar la foto también la borra, y una de Google no confunde", () => {
  assert.deepEqual(fotosQueSobran([enUso], [null], [url(enUso)], HOY), [enUso]);
  assert.deepEqual(fotosQueSobran([enUso], [url(enUso)], ["https://lh3.googleusercontent.com/a/abc=s96-c"], HOY), []);
});
