// La migración 017 sobre un Postgres de verdad. Solo se ejecuta si hay uno desechable:
//   RELA_PG=postgres://postgres@127.0.0.1:5495 npm test
// Crea y borra sus propias bases (`rela_prueba_*`); nunca apuntes a una con datos reales.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const PG = process.env.RELA_PG, skip = PG ? false : "sin RELA_PG";
const raiz = join(import.meta.dirname, ".."), sup = join(raiz, "supabase"), db = "rela_prueba_" + process.pid;
const psql = (bd: string, sql: string) => execFileSync("psql", ["-qAtX", "-v", "ON_ERROR_STOP=1", "-F", "|", "-d", `${PG}/${bd}`, "-f", "-"], { input: sql, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }).trim();
const q = (sql: string) => psql(db, sql);
const falla = (sql: string, que: RegExp) => assert.throws(() => q(sql), (e: { stderr: string }) => que.test(e.stderr));
const como = (id: string, sql: string) => q(`set role authenticated; set request.jwt.claim.sub='${id}'; ${sql}`);
const m017 = readFileSync(join(sup, "017_catalogo_propio.sql"), "utf8"), deshaz = readFileSync(join(sup, "deshacer", "017_deshacer.sql"), "utf8");
const A = "11111111-2222-3333-4444-555555555555", B = "22222222-2222-3333-4444-555555555555";

/** Todas las notas dichas por el título de su canción: lo que nunca puede cambiar. */
const porTitulo = () => q(`select t.user_id, t.release_id, c.title, t.score from track_ratings t join catalog_tracks c on c.id = t.track_id order by 1,2,3,4`);
const fotoAntes = `select user_id, release_id, track_index, score from track_ratings order by 1,2,3; select user_id, release_id, overall, fav_track, listened, liked, manual, updated_at, fans_at from ratings order by 1,2; select id, title, artist_id, artist_name, artist_fans, cover_url, record_type, release_date, tracks, cached_at from releases order by 1`;
const pistas = (xs: [number | string, string][]) => `'${JSON.stringify(xs.map(([id, title]) => (typeof id === "string" ? { id: 1, ext: id, title } : { id, title })))}'::jsonb`;
let antes = "";

before(() => {
  if (!PG) return;
  let falso = readFileSync(join(raiz, "tests/muestras/supabase-falso.sql"), "utf8");
  if (psql("postgres", "select count(*) from pg_roles where rolname='anon'") === "1") falso = falso.replace(/create role \w+ nologin[a-z ]*;/g, "");
  psql("postgres", `create database ${db}`);
  q(falso); q(readFileSync(join(sup, "schema.sql"), "utf8"));
  for (const f of readdirSync(sup).filter((x) => /^0(0[2-9]|1[0-6])_.*\.sql$/.test(x)).sort()) q(readFileSync(join(sup, f), "utf8"));
  q(`insert into auth.users(id,email) values ('${A}','a@x.test'),('${B}','b@x.test');
    insert into releases(id,title,artist_id,artist_name,artist_fans,cover_url,record_type,release_date,tracks) values
      (100,'Uno',7,'Artista',500,'https://cdn-images.dzcdn.net/a.jpg','album','2020-01-02',${pistas([[1, "Alba"], [2, "Bruma"], [3, "Interludio"], [4, "Calma"], [5, "Interludio"]])}),
      (200,'Vacío',7,'Artista',500,null,'album',null,'[]'), (300,'Nadie',8,'Otra',10,null,'single',null,${pistas([[9, "Sola"]])});
    insert into ratings(user_id,release_id,overall,fav_track,updated_at) values ('${A}',100,8,1,'2025-05-05'),('${B}',100,6,4,'2025-06-06'),('${A}',200,7,null,'2025-07-07');
    insert into track_ratings values ('${A}',100,0,9),('${A}',100,1,10),('${A}',100,2,5),('${A}',100,3,7),('${A}',100,4,6),('${B}',100,0,3),('${B}',100,3,4);
    insert into bets(user_id,artist_id,artist_name,fans_start,multiplier,target,stake,deadline) values ('${A}',7,'Artista',500,2,1000,50,now()+interval '9 day');`);
  antes = q(fotoAntes);
  q(m017);
});
after(() => { if (PG) psql("postgres", `drop database if exists ${db} with (force)`); });

test("017: ninguna nota, favorita ni ficha cambia, y todas tienen su canción", { skip }, () => {
  assert.equal(q(fotoAntes), antes);
  assert.equal(q("select count(*) from track_ratings where track_id is null"), "0");
  assert.equal(q(`select c.title from ratings r join catalog_tracks c on c.id=r.fav_track_id order by r.user_id`), "Bruma\nInterludio");
  assert.equal(q(`select first_rated_at = updated_at from ratings where user_id='${A}' and release_id=100`), "t");
  assert.equal(q("select min(id) >= 9000000000000 from catalog_tracks"), "t");
});

test("017 se puede ejecutar dos veces", { skip }, () => {
  const x = q("select * from catalog_tracks order by id") + porTitulo();
  q(m017); assert.equal(q("select * from catalog_tracks order by id") + porTitulo(), x); assert.equal(q(fotoAntes), antes);
});

test("si el disco se reordena, pierde y gana canciones, cada nota sigue a la suya", { skip }, () => {
  const t = porTitulo();
  // Bruma pasa a la primera, Calma desaparece, el segundo Interludio adelanta al primero y entra Nueva
  q(`update releases set tracks=${pistas([[2, "Bruma"], [5, "Interludio"], [1, "Alba"], [6, "Nueva"], [3, "Interludio"]])} where id=100`);
  assert.equal(porTitulo(), t);
  assert.equal(q(`select track_index, score from track_ratings where user_id='${A}' order by 1`), "0|10.0\n1|6.0\n2|9.0\n4|5.0\n300|7.0");
  assert.equal(q(`select fav_track from ratings where user_id='${A}' and release_id=100`), "0");
  // Vuelve el orden de antes: vuelven las posiciones, también la de Calma
  q(`update releases set tracks=${pistas([[1, "Alba"], [2, "Bruma"], [3, "Interludio"], [4, "Calma"], [5, "Interludio"]])} where id=100`);
  assert.equal(q(fotoAntes), antes);
});

test("si cambia el número pero no el título, es la misma canción; con dos títulos iguales no adivina", { skip }, () => {
  q(`begin; update releases set tracks=${pistas([[11, "Alba"], [12, "Bruma"], [13, "Interludio"], [4, "Calma"], [15, "Interludio"]])} where id=100; do $$ begin
    if (select count(*) from track_ratings t join catalog_tracks c on c.id=t.track_id where c.title='Alba' and t.track_index=0) <> 2 then raise 'alba'; end if;
    if exists (select 1 from track_ratings t join catalog_tracks c on c.id=t.track_id where c.title='Interludio' and t.track_index < 5) then raise 'interludio'; end if;
    if (select count(*) from track_ratings) <> 7 then raise 'perdidas'; end if; end $$; rollback;`);
  assert.equal(q(fotoAntes), antes);
});

test("una ficha vacía no toca nada", { skip }, () => { q(`begin; update releases set tracks='[]' where id=100; do $$ begin if (select count(*) from catalog_tracks where release_id=100 and position is not null) <> 5 then raise 'x'; end if; end $$; rollback`); });

test("la web de hoy sigue guardando por posición, y nadie elige el identificador de la canción", { skip }, () => {
  como(B, `insert into track_ratings(user_id,release_id,track_index,score,track_id) values ('${B}',100,1,8,(select id from catalog_tracks where release_id=300)) on conflict (user_id,release_id,track_index) do update set score=excluded.score`);
  assert.equal(q(`select c.title from track_ratings t join catalog_tracks c on c.id=t.track_id where t.user_id='${B}' and t.track_index=1`), "Bruma");
  falla(`set role authenticated; set request.jwt.claim.sub='${B}'; insert into track_ratings values ('${B}',100,5,8)`, /track_index/);
  como(B, `delete from track_ratings where user_id='${B}' and release_id=100 and track_index=1`);
  como(B, `insert into ratings(user_id,release_id,overall,fav_track) values ('${B}',100,6,2) on conflict (user_id,release_id) do update set fav_track=excluded.fav_track`);
  assert.equal(q(`select c.position, r.first_rated_at::date from ratings r join catalog_tracks c on c.id=r.fav_track_id where user_id='${B}'`), "2|2025-06-06");
  como(B, `update ratings set fav_track=4 where user_id='${B}' and release_id=100`);
  assert.equal(q(fotoAntes), antes);
});

test("nadie de fuera toca el catálogo", { skip }, () => {
  for (const s of ["select catalog_swap_release(100,'x','x',null,'{}','[]')", "select catalog_undo_release(100)", "select catalog_retire_deezer(true)", "select * from catalog_ids('disco','x','{a}')", "select catalog_turn('x',1)", "select * from catalog_links", "select * from catalog_backup", "select * from catalog_cache", "insert into catalog_tracks(release_id,title) values (100,'x')", "select nextval('catalog_id_seq')"])
    for (const rol of ["anon", "authenticated"]) falla(`set role ${rol}; ${s}`, /permission denied/);
  assert.equal(q("set role anon; select count(*) from catalog_tracks"), "7");
});

test("los números nuevos no se repiten ni chocan con los de Deezer", { skip }, () => {
  const a = q("set role service_role; select * from catalog_ids('disco','musicbrainz',array['m1','m2','m1',null]) order by 1"); assert.equal(a.split("\n").length, 2);
  assert.equal(q("select * from catalog_ids('disco','musicbrainz',array['m2','m1']) order by 1"), a);
  assert.equal(q("select bool_and(rela_id >= 9000000000000) from catalog_links"), "t");
  assert.notEqual(q("select id from catalog_ids('artista','musicbrainz',array['m1'])"), a.split("\n")[0].split("|")[1]);
});

test("los turnos se reparten de uno en uno entre todos los servidores", { skip }, () => {
  const [a, b, c] = q("select catalog_turn('p',1000); select catalog_turn('p',1000); select catalog_turn('p',1000,100); select catalog_turn('p',1000)").split("\n").map(Number);
  assert.ok(a < 60 && b > 800 && b <= 1000 && c > 1700, `${a} ${b} ${c}`);
});

const FICHA = `'${JSON.stringify({ title: "Uno", artist_name: "Artista", record_type: "album", release_date: "2020-01-02", cover_url: "/api/portada/100", tracks: [["b", "Bruma"], ["a", "Alba"], ["i1", "Interludio"], ["c", "Calma"], ["i2", "Interludio"], ["x", "Extra"]].map(([ext, title], i) => ({ id: i, ext, title, duration: 100 })) })}'`;
const PAREJAS = `'${JSON.stringify([[0, "a"], [1, "b"], [2, "i1"], [3, "c"], [4, "i2"]].map(([de, ext]) => ({ de, ext })))}'`;
const cambia = (parejas = PAREJAS) => `set role service_role; select catalog_swap_release(100,'musicbrainz','grupo','edicion',${FICHA},${parejas},'mbid-artista','auto',0.98)`;

test("cambiar un disco de proveedor conserva cada nota, y si una se quedara sin canción no cambia nada", { skip }, () => {
  const t = porTitulo();
  falla(cambia(`'${JSON.stringify([{ de: 0, ext: "a" }])}'`), /sin pareja/); assert.equal(q(fotoAntes), antes);
  q(cambia());
  assert.equal(porTitulo(), t);
  assert.equal(q(`select track_index, score from track_ratings where user_id='${A}' order by 1`), "0|10.0\n1|9.0\n2|5.0\n3|7.0\n4|6.0");
  assert.equal(q("select provider, cover_url, artist_fans, artist_id from releases where id=100"), "musicbrainz|/api/portada/100||7");
  assert.equal(q("select id from catalog_ids('disco','musicbrainz',array['grupo'])"), "100");
  assert.equal(q("select id from catalog_ids('artista','musicbrainz',array['mbid-artista'])"), "7");
});

test("y se puede volver, un disco suelto o todo entero", { skip }, () => {
  assert.equal(q("select catalog_undo_release(100)"), "t"); assert.equal(q(fotoAntes), antes);
  assert.equal(q("select catalog_undo_release(100)"), "f");
  q(cambia());
  q(`create database ${db}_b template ${db}`);
  try {
    psql(`${db}_b`, deshaz); assert.equal(psql(`${db}_b`, fotoAntes), antes);
    assert.equal(psql(`${db}_b`, "select count(*) from pg_class where relname like 'catalog%'"), "0");
    psql(`${db}_b`, m017); assert.equal(psql(`${db}_b`, fotoAntes), antes); // y se puede volver a poner
  } finally { psql("postgres", `drop database ${db}_b with (force)`); }
});

test("retirar Deezer: primero cuenta, se niega si queda algo en uso y al final no deja rastro", { skip }, () => {
  assert.match(q("select catalog_retire_deezer()"), /"discos_en_uso_sin_cambiar": 1/);
  falla("select catalog_retire_deezer(true)", /quedan 1 discos/);
  const t = porTitulo();
  q(`delete from ratings where release_id=200; set role service_role; select catalog_retire_deezer(true)`);
  assert.equal(porTitulo(), t);
  assert.equal(q("select (select count(*) from releases where provider='deezer') + (select count(*) from catalog_track_links where provider='deezer') + (select count(*) from catalog_backup) + (select count(*) from ratings where fans_at is not null) + (select count(*) from bets where status='open')"), "0");
  assert.equal(q("select status from bets"), "void");
});
