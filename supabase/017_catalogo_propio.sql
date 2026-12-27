-- Rela Music · Catálogo propio: cada canción tiene su identificador y Rela deja de depender de un proveedor
-- Cómo usarlo: haz antes una copia de seguridad. Supabase → SQL Editor → pega este archivo → Run. Se puede ejecutar varias veces.
-- Necesita 014. No borra ni cambia ninguna nota, y la web funciona igual con él y sin él.
-- Si algún día vuelves a ejecutar 014, ejecuta este otra vez después.
-- Marcha atrás: supabase/deshacer/017_deshacer.sql (las posiciones se mantienen siempre al día, así que no se pierde nada).
--
-- Qué hace:
--  1. El número de disco y de artista que ya usaba Rela se queda para siempre. Los nuevos que no vengan de Deezer empiezan en 9.000.000.000.000.
--  2. `catalog_tracks`: una fila por canción de cada disco. Las notas y la favorita apuntan a ella, además de a su posición.
--  3. Si un disco cambia de orden, pierde o gana canciones, cada nota se va con su canción. La de una canción retirada se conserva.
--  4. Un disco puede pasar de Deezer a otro catálogo y volver, de una vez y sin perder notas.

begin;

/* ---------- 1. Discos: de dónde sale la ficha ---------- */
alter table public.releases add column if not exists provider text not null default 'deezer';
alter table public.releases add column if not exists edition text;              -- edición elegida (MusicBrainz): se queda fija
alter table public.releases add column if not exists artist_listeners int;      -- oyentes en ListenBrainz; nunca se mezcla con artist_fans
create sequence if not exists public.catalog_id_seq as bigint start 9000000000000 minvalue 9000000000000 maxvalue 9007199254740991;

/* ---------- 2. Canciones con identificador propio ---------- */
create table if not exists public.catalog_tracks (
  id bigint primary key default nextval('public.catalog_id_seq'),
  release_id bigint not null references public.releases(id) on delete cascade,
  position int,                                -- desde 0; vacía si la canción ya no está en el disco
  title text not null,
  duration int,
  created_at timestamptz not null default now()
);
create index if not exists catalog_tracks_release_idx on public.catalog_tracks (release_id, position);

-- Cómo llama cada proveedor a cada canción
create table if not exists public.catalog_track_links (
  track_id bigint not null references public.catalog_tracks(id) on delete cascade,
  provider text not null,
  external_id text not null,
  primary key (track_id, provider, external_id)
);
create index if not exists catalog_track_links_ext_idx on public.catalog_track_links (provider, external_id);

alter table public.track_ratings add column if not exists track_id bigint references public.catalog_tracks(id);
alter table public.ratings add column if not exists fav_track_id bigint references public.catalog_tracks(id);
-- Cuándo se puso la nota por primera vez: «lo escuché primero» deja de depender de los fans de Deezer
alter table public.ratings add column if not exists first_rated_at timestamptz;

/* ---------- 3. Discos y artistas en otros catálogos ---------- */
create table if not exists public.catalog_links (
  kind text not null check (kind in ('disco','artista')),
  rela_id bigint not null,
  provider text not null,
  external_id text not null,
  edition text,
  main boolean not null default true,          -- si dos discos de Rela son el mismo allí, a cuál lleva una búsqueda
  method text not null default 'nuevo',        -- nuevo | auto | manual
  score numeric(4,2),
  created_at timestamptz not null default now(),
  primary key (kind, rela_id, provider)
);
create unique index if not exists catalog_links_main_idx on public.catalog_links (kind, provider, external_id) where main;

-- La ficha que había antes de cambiar de proveedor, para poder volver
create table if not exists public.catalog_backup (
  release_id bigint primary key references public.releases(id) on delete cascade,
  row jsonb not null,
  saved_at timestamptz not null default now()
);
create table if not exists public.catalog_cache (key text primary key, body jsonb, expires_at timestamptz not null);
create index if not exists catalog_cache_exp_idx on public.catalog_cache (expires_at);
create table if not exists public.catalog_turns (provider text primary key, next_at timestamptz not null);

-- Las canciones las ve todo el mundo, como los discos. El resto es solo del servidor.
alter table public.catalog_tracks enable row level security;
alter table public.catalog_track_links enable row level security;
alter table public.catalog_links enable row level security;
alter table public.catalog_backup enable row level security;
alter table public.catalog_cache enable row level security;
alter table public.catalog_turns enable row level security;
drop policy if exists "leer canciones" on public.catalog_tracks;
create policy "leer canciones" on public.catalog_tracks for select using (true);

/* ---------- 4. Las notas siguen a su canción ---------- */
-- Junta la lista de canciones de la ficha con las que ya conocía Rela y recoloca las notas. Todo o nada.
create or replace function public.catalog_sync_tracks(p_release bigint) returns void
language plpgsql security definer set search_path = public as $$
declare
  r releases%rowtype; n int; i int; k bigint; ids bigint[]; exts text[]; titles text[]; durs int[]; notas track_ratings[];
begin
  select * into r from releases where id = p_release for update;
  if not found or jsonb_typeof(r.tracks) <> 'array' then return; end if;
  n := jsonb_array_length(r.tracks);
  if n = 0 then return; end if;                 -- una ficha vacía es un fallo del proveedor, no un disco sin canciones
  select array_agg(coalesce(nullif(t->>'ext',''), t->>'id') order by o), array_agg(coalesce(t->>'title','') order by o),
         array_agg(case when t->>'duration' ~ '^\d{1,6}$' then (t->>'duration')::int end order by o)
    into exts, titles, durs from jsonb_array_elements(r.tracks) with ordinality x(t, o);
  ids := array_fill(null::bigint, array[n]);

  -- a) por el identificador del proveedor
  for i in 1..n loop
    select c.id into k from catalog_tracks c join catalog_track_links l on l.track_id = c.id
      where c.release_id = p_release and l.provider = r.provider and l.external_id = exts[i] and not (c.id = any(array_remove(ids, null)))
      order by c.position nulls last, c.id limit 1;
    if found then ids[i] := k; end if;
  end loop;
  -- b) por título idéntico, solo si no hay duda: uno que falta y uno que sobra con ese título
  for i in 1..n loop
    continue when ids[i] is not null or titles[i] = '';
    continue when (select count(*) from generate_series(1, n) g where ids[g] is null and lower(trim(titles[g])) = lower(trim(titles[i]))) > 1;
    if (select count(*) from catalog_tracks c where c.release_id = p_release and lower(trim(c.title)) = lower(trim(titles[i])) and not (c.id = any(array_remove(ids, null)))) = 1 then
      select c.id into k from catalog_tracks c where c.release_id = p_release and lower(trim(c.title)) = lower(trim(titles[i])) and not (c.id = any(array_remove(ids, null))); ids[i] := k;
    end if;
  end loop;
  -- c) las demás son nuevas
  for i in 1..n loop
    if ids[i] is null then
      insert into catalog_tracks (release_id, position, title, duration) values (p_release, null, titles[i], durs[i]) returning id into k; ids[i] := k;
    end if;
  end loop;

  update catalog_tracks c set position = x.pos, title = coalesce(nullif(titles[x.pos + 1], ''), c.title), duration = coalesce(durs[x.pos + 1], c.duration)
    from (select id, o::int - 1 as pos from unnest(ids) with ordinality u(id, o)) x
    where c.id = x.id and (c.position, c.title, c.duration) is distinct from (x.pos, coalesce(nullif(titles[x.pos + 1], ''), c.title), coalesce(durs[x.pos + 1], c.duration));
  update catalog_tracks set position = null where release_id = p_release and position is not null and not (id = any(ids));
  insert into catalog_track_links (track_id, provider, external_id)
    select ids[g], r.provider, exts[g] from generate_series(1, n) g where exts[g] is not null on conflict do nothing;

  -- Recoloca las notas. Las de canciones retiradas van al final del hueco permitido (300, 299…): se conservan y cuentan en la media.
  with sitio as (
    select id, coalesce(position, 301 - row_number() over (partition by (position is null) order by id)::int) as pos from catalog_tracks where release_id = p_release
  )
  select array_agg(row(t.user_id, t.release_id, s.pos, t.score, t.track_id)::track_ratings) into notas
    from track_ratings t join sitio s on s.id = t.track_id where t.release_id = p_release and t.track_index <> s.pos;
  if notas is not null then
    -- Sin sitio para guardarlas no se toca nada: falla entero y la ficha se queda como estaba
    if n + (select count(*) from catalog_tracks where release_id = p_release and position is null) > 301 then raise exception 'catalog_full: el disco % tiene demasiadas canciones', p_release; end if;
    delete from track_ratings t using unnest(notas) x where t.release_id = p_release and t.user_id = x.user_id and t.track_id = x.track_id;
    insert into track_ratings (user_id, release_id, track_index, score, track_id) select user_id, release_id, track_index, score, track_id from unnest(notas);
  end if;
  -- Notas que esperaban a que la ficha estuviera completa
  update track_ratings t set track_id = c.id from catalog_tracks c
    where t.release_id = p_release and t.track_id is null and c.release_id = p_release and c.position = t.track_index
      and not exists (select 1 from track_ratings o where o.user_id = t.user_id and o.track_id = c.id);

  update ratings x set fav_track = c.position from catalog_tracks c where x.release_id = p_release and x.fav_track_id = c.id and x.fav_track is distinct from c.position;
  update ratings x set fav_track_id = c.id from catalog_tracks c where x.release_id = p_release and x.fav_track_id is null and c.release_id = p_release and c.position = x.fav_track;
end $$;

-- Una nota solo entra en una canción del disco. Espera a que termine un cambio de ficha en marcha.
create or replace function public.check_track_index() returns trigger language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if pg_trigger_depth() > 1 then return new; end if;  -- lo mueve catalog_sync_tracks, no una persona
  select jsonb_array_length(tracks) into n from releases where id = new.release_id for share;
  if n is not null and new.track_index >= n then raise exception 'track_index' using errcode = '22023'; end if;
  -- El identificador lo pone siempre la base de datos: nadie lo elige desde fuera
  select id into new.track_id from catalog_tracks where release_id = new.release_id and position = new.track_index;
  return new;
end $$;
drop trigger if exists check_track_index on public.track_ratings;
create trigger check_track_index before insert or update on public.track_ratings for each row execute function public.check_track_index();

create or replace function public.catalog_rating_extra() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then new.first_rated_at := now(); else new.first_rated_at := old.first_rated_at; end if;
  if pg_trigger_depth() > 1 then return new; end if;
  if tg_op = 'UPDATE' and new.fav_track is null and old.fav_track is null then new.fav_track_id := old.fav_track_id; return new; end if;
  new.fav_track_id := null;
  if new.fav_track is not null then select id into new.fav_track_id from catalog_tracks where release_id = new.release_id and position = new.fav_track; end if;
  return new;
end $$;

create or replace function public.catalog_on_release() returns trigger language plpgsql security definer set search_path = public as $$
begin perform catalog_sync_tracks(new.id); return null; end $$;

-- Primer relleno: solo lo que esté vacío
drop trigger if exists catalog_rating_extra on public.ratings;
update public.ratings set first_rated_at = updated_at where first_rated_at is null;
do $$ declare x record; begin
  for x in select id from public.releases loop perform public.catalog_sync_tracks(x.id); end loop;
end $$;
create trigger catalog_rating_extra before insert or update on public.ratings for each row execute function public.catalog_rating_extra();
drop trigger if exists catalog_on_release on public.releases;
create trigger catalog_on_release after insert or update of tracks, provider on public.releases for each row execute function public.catalog_on_release();
create unique index if not exists track_ratings_track_idx on public.track_ratings (user_id, release_id, track_id) where track_id is not null;
create index if not exists track_ratings_track_fk_idx on public.track_ratings (track_id) where track_id is not null;
create index if not exists ratings_fav_track_idx on public.ratings (fav_track_id) where fav_track_id is not null;

/* ---------- 5. Números nuevos, turnos y cambio de proveedor (solo el servidor) ---------- */
create or replace function public.catalog_ids(p_kind text, p_provider text, p_external text[]) returns table (external_id text, id bigint)
language plpgsql security definer set search_path = public as $$
begin
  insert into catalog_links (kind, rela_id, provider, external_id)
    select p_kind, nextval('catalog_id_seq'), p_provider, e from (select distinct unnest(p_external[1:200]) e) x
    where e is not null and not exists (select 1 from catalog_links l where l.kind = p_kind and l.provider = p_provider and l.external_id = e and l.main)
    on conflict do nothing;
  return query select l.external_id, l.rela_id from catalog_links l where l.kind = p_kind and l.provider = p_provider and l.main and l.external_id = any(p_external);
end $$;

-- Un turno para todos los servidores de Rela: devuelve cuántos milisegundos hay que esperar
create or replace function public.catalog_turn(p_provider text, p_interval int, p_max int default 2147483647) returns int
language plpgsql security definer set search_path = public as $$
declare t timestamptz; a timestamptz := clock_timestamp();
begin
  insert into catalog_turns values (p_provider, a) on conflict do nothing;
  select next_at into t from catalog_turns where provider = p_provider for update;
  t := greatest(t, clock_timestamp());
  -- Quien no va a esperar tanto no gasta turno
  if extract(epoch from (t - a)) * 1000 <= p_max then update catalog_turns set next_at = t + make_interval(secs => p_interval / 1000.0) where provider = p_provider; end if;
  return ceil(extract(epoch from (t - a)) * 1000)::int;
end $$;

/*
 Pasa un disco a otro catálogo. p_ficha: {title, artist_name, record_type, release_date, cover_url, tracks:[{id,ext,title,duration}]}.
 p_parejas: [{"de": posición de hoy, "ext": identificador nuevo}]. Si una canción con notas o favorita se queda sin pareja, no cambia nada y avisa.
*/
create or replace function public.catalog_swap_release(p_release bigint, p_provider text, p_external text, p_edition text, p_ficha jsonb, p_parejas jsonb,
  p_artist_external text default null, p_method text default 'auto', p_score numeric default null) returns void
language plpgsql security definer set search_path = public as $$
declare r releases%rowtype; sueltas int;
begin
  select * into r from releases where id = p_release for update;
  if not found then raise exception 'catalog: no existe el disco %', p_release; end if;
  if coalesce(jsonb_array_length(p_ficha->'tracks'), 0) = 0 then raise exception 'catalog: ficha sin canciones'; end if;
  if r.provider = p_provider then return; end if;
  select count(distinct c.id) into sueltas from catalog_tracks c
    where c.release_id = p_release and c.position is not null
      and (exists (select 1 from track_ratings t where t.track_id = c.id) or exists (select 1 from ratings x where x.fav_track_id = c.id))
      and not exists (select 1 from jsonb_array_elements(p_parejas) p join jsonb_array_elements(p_ficha->'tracks') t on t->>'ext' = p->>'ext' where (p->>'de')::int = c.position);
  if sueltas > 0 then raise exception 'catalog: % canciones con notas se quedarían sin pareja', sueltas using errcode = '22023'; end if;

  insert into catalog_backup (release_id, row) values (p_release, to_jsonb(r)) on conflict (release_id) do nothing;
  insert into catalog_links (kind, rela_id, provider, external_id, edition, main, method, score)
    values ('disco', p_release, p_provider, p_external, p_edition, not exists (select 1 from catalog_links l where l.kind = 'disco' and l.provider = p_provider and l.external_id = p_external and l.main and l.rela_id <> p_release), p_method, p_score)
    on conflict (kind, rela_id, provider) do update set external_id = excluded.external_id, edition = excluded.edition, main = excluded.main, method = excluded.method, score = excluded.score;
  if p_artist_external is not null then
    insert into catalog_links (kind, rela_id, provider, external_id, main, method)
      values ('artista', r.artist_id, p_provider, p_artist_external, not exists (select 1 from catalog_links l where l.kind = 'artista' and l.provider = p_provider and l.external_id = p_artist_external and l.main), p_method)
      on conflict (kind, rela_id, provider) do nothing;
  end if;
  insert into catalog_track_links (track_id, provider, external_id)
    select c.id, p_provider, p->>'ext' from jsonb_array_elements(p_parejas) p join catalog_tracks c on c.release_id = p_release and c.position = (p->>'de')::int on conflict do nothing;
  update releases set provider = p_provider, edition = p_edition, title = p_ficha->>'title', artist_name = p_ficha->>'artist_name', record_type = p_ficha->>'record_type',
    release_date = nullif(p_ficha->>'release_date','')::date, cover_url = p_ficha->>'cover_url', artist_fans = null, tracks = p_ficha->'tracks', cached_at = now() where id = p_release;
end $$;

-- Devuelve un disco a como estaba. Las notas vuelven a su posición de antes.
create or replace function public.catalog_undo_release(p_release bigint) returns boolean
language plpgsql security definer set search_path = public as $$
declare b jsonb;
begin
  select row into b from catalog_backup where release_id = p_release for update;
  if not found then return false; end if;
  delete from catalog_links where kind = 'disco' and rela_id = p_release and provider = (select provider from releases where id = p_release);
  update releases set provider = b->>'provider', edition = b->>'edition', title = b->>'title', artist_name = b->>'artist_name', record_type = b->>'record_type',
    release_date = (b->>'release_date')::date, cover_url = b->>'cover_url', artist_fans = (b->>'artist_fans')::int, tracks = b->'tracks', cached_at = (b->>'cached_at')::timestamptz where id = p_release;
  delete from catalog_backup where release_id = p_release;
  return true;
end $$;

/* ---------- 6. Apuestas de oído: se pueden anular sin que nadie pierda experiencia ---------- */
alter table public.bets drop constraint if exists bets_status_check;
alter table public.bets add constraint bets_status_check check (status in ('open','won','lost','void'));

/*
 Último paso, cuando todos los discos con notas hayan cambiado. Sin argumentos solo cuenta; con `true`, borra lo que queda de Deezer:
 copias de fichas, equivalencias, fans, fotos y portadas, y anula las apuestas abiertas. Después ya no se puede volver a Deezer disco a disco.
*/
create or replace function public.catalog_retire_deezer(p_apply boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare pendientes int; res jsonb;
begin
  select count(*) into pendientes from releases r where r.provider = 'deezer' and (
    exists (select 1 from ratings x where x.release_id = r.id) or exists (select 1 from reviews x where x.release_id = r.id)
    or exists (select 1 from profiles p where r.id = any(p.favorites) or p.loop_release_id = r.id or p.banner_release_id = r.id)
    or exists (select 1 from clubs c where c.album_id = r.id));
  res := jsonb_build_object('discos_en_uso_sin_cambiar', pendientes,
    'discos_sin_uso', (select count(*) from releases where provider = 'deezer') - pendientes,
    'copias', (select count(*) from catalog_backup), 'apuestas_abiertas', (select count(*) from bets where status = 'open'));
  if not p_apply then return res; end if;
  if pendientes > 0 then raise exception 'catalog: quedan % discos en uso con ficha de Deezer', pendientes; end if;
  delete from releases where provider = 'deezer';           -- nadie los usa: ni notas, ni reseñas, ni perfiles, ni clubes
  delete from catalog_track_links where provider = 'deezer';
  delete from catalog_backup;
  update releases set artist_fans = null where artist_fans is not null;
  alter table ratings disable trigger user;
  update ratings set fans_at = null where fans_at is not null;
  alter table ratings enable trigger user;
  update concerts set fans_at = null, picture_url = null where fans_at is not null or picture_url is not null;
  update artist_follows set picture_url = null, fans = null where picture_url is not null or fans is not null;
  update bets set status = 'void', resolved_at = now() where status = 'open';
  update bets set picture_url = null where picture_url is not null;
  return res || '{"hecho": true}';
end $$;

/* ---------- 7. Nada de esto se puede llamar desde fuera ---------- */
do $$ declare f text; begin
  foreach f in array array['catalog_sync_tracks(bigint)','catalog_rating_extra()','catalog_on_release()','check_track_index()','catalog_ids(text,text,text[])','catalog_turn(text,int,int)',
    'catalog_swap_release(bigint,text,text,text,jsonb,jsonb,text,text,numeric)','catalog_undo_release(bigint)','catalog_retire_deezer(boolean)'] loop
    execute 'revoke execute on function public.' || f || ' from public, anon, authenticated';
    execute 'grant execute on function public.' || f || ' to service_role';
  end loop;
end $$;
revoke all on public.catalog_track_links, public.catalog_links, public.catalog_backup, public.catalog_cache, public.catalog_turns from anon, authenticated;
revoke insert, update, delete, truncate on public.catalog_tracks from anon, authenticated;
revoke all on sequence public.catalog_id_seq from anon, authenticated;

commit;
