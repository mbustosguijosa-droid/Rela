import { test } from "node:test";
import assert from "node:assert/strict";
import { rutaRota, rutaSegura, uno, vueltaDeSupabase } from "../lib/rutas.ts";

test("rutaSegura deja pasar rutas de la web", () => {
  for (const r of ["/", "/album/302127", "/perfil/editar?nuevo=1", "/buscar?q=a%5Cb"]) assert.equal(rutaSegura(r), r);
});
test("rutaSegura frena los saltos a otra web", () => {
  for (const r of ["//x.example", "/\\x.example", "/\t/x.example", "/\n/x.example", "https://x.example", "javascript:alert(1)", "", null, undefined, 3]) assert.equal(rutaSegura(r), "/");
  assert.equal(rutaSegura(["/a", "//x.example"]), "/a");
});
test("rutaSegura frena los saltos escondidos con puntos y la vuelta a /entrar", () => {
  for (const r of ["/..//x.example", "/.//x.example", "/a/..//x.example", "/%2e%2e//x.example", "/%2E//x.example", "/a/b/../..//x.example", "/entrar", "/entrar?next=/entrar", "/./entrar/"]) assert.equal(rutaSegura(r), "/", r);
  for (const r of ["/pro?plan=fan", "/club/indie%20raro", "/album/1#resenas", "/buscar?q=//x"]) assert.equal(rutaSegura(r), r);
});
test("uno se queda con el primero", () => {
  assert.equal(uno(["a", "b"]), "a"); assert.equal(uno("a"), "a"); assert.equal(uno(undefined), undefined);
});
test("solo se reconduce lo que manda Supabase", () => {
  const v = (r: string) => { const u = new URL(r, "http://x"); return vueltaDeSupabase(u.pathname, u.searchParams); };
  assert.deepEqual(v("/?code=abc"), { codigo: "abc" });
  assert.deepEqual(v("/?error=access_denied&error_description=Expired"), { error: "Expired" });
  for (const r of ["/api/spotify/callback?code=a&state=b", "/pro?error=pago", "/pro?error=portal", "/entrar?error=1&msg=x", "/auth/callback?code=a", "/"]) assert.equal(v(r), null);
});
test("una dirección mal codificada se reconoce; las normales y con tildes, no", () => {
  for (const r of ["/u/%E0%A4%A", "/album/%", "/%zz"]) assert.equal(rutaRota(r), true, r);
  for (const r of ["/", "/u/leo", "/buscar", "/club/indie%20raro", "/u/jos%C3%A9", "/u/josé"]) assert.equal(rutaRota(r), false, r);
});
