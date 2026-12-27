import { test } from "node:test";
import assert from "node:assert/strict";
import { codigoBaja, leeBaja } from "../lib/baja.ts";
import { clavesDeFirma } from "../lib/firma.ts";
import { memoria } from "../lib/limite-memoria.ts";

const A = "11111111-2222-3333-4444-555555555555", PROPIO = "p".repeat(32);
const con = (e: Record<string, string>, f: () => void) => {
  const N = ["APP_SIGNING_SECRET", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEY"], antes = N.map((n) => process.env[n]);
  N.forEach((n) => { delete process.env[n]; }); Object.assign(process.env, e);
  try { f(); } finally { N.forEach((n, i) => { if (antes[i] === undefined) delete process.env[n]; else process.env[n] = antes[i]; }); }
};

test("sin secreto propio se firma como siempre, y uno corto no se usa", () => {
  con({ SUPABASE_SERVICE_ROLE_KEY: "s" }, () => assert.equal(codigoBaja(A), codigoBaja(A, "s")));
  con({ SUPABASE_SERVICE_ROLE_KEY: "s", APP_SIGNING_SECRET: "corto" }, () => assert.deepEqual(clavesDeFirma(), ["s"]));
  con({}, () => { assert.equal(codigoBaja(A), null); assert.equal(leeBaja(codigoBaja(A, "s")), null); });
});
test("al poner el secreto propio, los enlaces de baja antiguos siguen valiendo", () => {
  con({ SUPABASE_SERVICE_ROLE_KEY: "s", APP_SIGNING_SECRET: PROPIO }, () => {
    assert.equal(codigoBaja(A), codigoBaja(A, PROPIO));
    assert.equal(leeBaja(codigoBaja(A)), A);
    assert.equal(leeBaja(codigoBaja(A, "s")), A);
    assert.equal(leeBaja(codigoBaja(A, "ajena")), null);
  });
});
test("la petición 31 no pasa, y al caducar la ventana se vuelve a empezar", () => {
  const t = 1e12;
  for (let i = 1; i <= 30; i++) assert.equal(memoria("a", 30, 60, t + i), true);
  assert.equal(memoria("a", 30, 60, t + 31), false);
  assert.equal(memoria("b", 30, 60, t + 31), true, "otra persona no se ve afectada");
  assert.equal(memoria("a", 30, 60, t + 59_000), false, "insistir no alarga la espera");
  assert.equal(memoria("a", 30, 60, t + 60_001), true);
});
