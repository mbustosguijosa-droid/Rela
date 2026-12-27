import { test } from "node:test";
import assert from "node:assert/strict";
import { puedeDenunciar, TABLA_OCULTABLE } from "../lib/denuncias.ts";

test("denunciar en un club: con sesión, mensajes ajenos y solo si la base de datos ya lo admite", () => {
  assert.equal(puedeDenunciar({ user_id: "leo", hidden: false }, "marina"), true);
  assert.equal(puedeDenunciar({ user_id: "leo", hidden: false }, null), false);
  assert.equal(puedeDenunciar({ user_id: "marina", hidden: false }, "marina"), false);
  assert.equal(puedeDenunciar({ user_id: "leo", hidden: true }, "marina"), false);
  assert.equal(puedeDenunciar({ user_id: "leo" }, "marina"), false); // sin 016 no hay columna
});
test("solo se ocultan reseñas, respuestas, mensajes de club y frases de un sobre", () => {
  assert.deepEqual(Object.keys(TABLA_OCULTABLE).sort(), ["club_message", "reply", "review", "sobre"]);
});
