import assert from "node:assert/strict";
import test from "node:test";
import { exactosPrimero, mismoNombre } from "../lib/busqueda.ts";

test("mismoNombre no mira mayúsculas, acentos ni «(Deluxe)»", () => {
  assert.ok(mismoNombre("ROSALÍA", "rosalia"));
  assert.ok(mismoNombre("MOTOMAMI (Deluxe)", "motomami"));
  assert.ok(!mismoNombre("La Motomami", "motomami"));
  assert.ok(!mismoNombre("", ""));
  assert.ok(!mismoNombre("(What's the Story)", "[x]"));
  assert.ok(mismoNombre("宇多田ヒカル", "宇多田ヒカル"));
});

test("el disco que se llama justo así va el primero, y el álbum antes que el single", () => {
  const d = [{ title: "La Motomami", record_type: "single" }, { title: "Motomami", record_type: "single" }, { title: "Otro", record_type: "album" }, { title: "MOTOMAMI", record_type: "album" }];
  assert.deepEqual(exactosPrimero(d, "motomami").map((x) => x.title), ["MOTOMAMI", "Motomami", "La Motomami", "Otro"]);
});
