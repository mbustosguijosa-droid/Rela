import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { textoAviso } from "../lib/avisoTexto.ts";

// Los diccionarios se importan entre sí sin extensión, como pide Next; Node la necesita
registerHooks({ resolve: (s, c, sigue) => { try { return sigue(s, c); } catch (e) { if (s.startsWith("./")) return sigue(`${s}.ts`, c); throw e; } } });
const { DICTS, LANGS } = await import("../lib/i18n.ts");

const quien = { name: "Leo", handle: "leo" }, disco = { title: "Discovery", artist_name: "Daft Punk" };
const casos: [string, string | null][] = [["like", null], ["react", "fuego"], ["reply", "hola"], ["follow", null], ["fav_rated", "8.5"], ["wave", "fuego"], ["wave_match", "oido"], ["early", "Sen Senra|123|5"], ["bet_won", "Sen Senra|9"], ["bet_lost", "Sen Senra|9"]];
const texto = (l: (typeof LANGS)[number], kind: string, detail: string | null) => textoAviso(DICTS[l], { user_id: "a", actor_id: "b", kind, release_id: 1, detail }, quien, disco, (x) => String(x))!;

test("cada aviso sale en los 6 idiomas, sin huecos y sin quedarse en inglés", () => {
  for (const [kind, detail] of casos) {
    const todos = LANGS.map((l) => { const m = texto(l, kind, detail); assert.ok(m.title && m.body && !/undefined|NaN/.test(m.title + m.body), `${kind} ${l}`); return m.title + m.body; });
    assert.equal(new Set(todos).size, LANGS.length, `${kind}: hay idiomas repetidos`);
  }
});
test("el correo y su página de baja están en los 6 idiomas", () => {
  for (const k of ["seeAll", "why", "stop", "offText", "doneTitle", "doneText", "badText", "settings"] as const) assert.equal(new Set(LANGS.map((l) => DICTS[l].mail[k])).size, LANGS.length, k);
  assert.equal(new Set(LANGS.map((l) => DICTS[l].mail.subject(2))).size, LANGS.length);
});
test("los enlaces no cambian y un tipo desconocido no manda nada", () => {
  assert.equal(texto("de", "early", "Sen Senra|123|5").url, "/artista/123"); assert.equal(texto("fr", "bet_won", "Sen Senra|9").url, "/apuesta/9"); assert.equal(texto("it", "follow", null).url, "/u/leo");
  assert.equal(texto("es", "otro", null), null);
});
test("el aviso de un sobre lleva a su choque, aunque conteste alguien sin cuenta o el título tenga una barra", () => {
  const n = { user_id: "a", kind: "sobre", release_id: null, detail: "abcdefghijklmnop|r1|Sí | No" };
  const con = textoAviso(DICTS.es, { ...n, actor_id: "b" }, quien, null, String)!, sin = textoAviso(DICTS.es, { ...n, actor_id: null }, null, null, String)!;
  assert.equal(con.url, "/s/abcdefghijklmnop?r=r1"); assert.match(con.body, /«Sí \| No»/); assert.equal(con.title, "Leo");
  assert.doesNotMatch(sin.title + sin.body, /undefined|null|Leo/);
  assert.equal(new Set(LANGS.map((l) => textoAviso(DICTS[l], { ...n, actor_id: null }, null, null, String)!.body)).size, LANGS.length);
});
