-- Rela Music · Sobres: mandar un disco cerrado y abrirlo cuando el otro pone sus notas
-- Cómo usarlo: Supabase → SQL Editor → pega este archivo → Run. Se puede ejecutar varias veces.
-- Necesita schema.sql y 006. Funciona con 014 a 018 ejecutados o sin ejecutar, en cualquier orden. No borra datos de nadie.
-- La web funciona igual sin este archivo: el botón «Mandar cerrado» no aparece.
-- Si algún día vuelves a ejecutar 006, 009, 011, 012 o 016, ejecuta este otra vez después.

/* ---------- 1. Las tablas ---------- */
-- El sobre es una copia congelada: títulos y notas del momento de cerrarlo. No depende de que el disco siga en el catálogo.
create table if not exists public.sobres (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique check (codigo ~ '^[A-Za-z0-9_-]{16}$'),          -- va en el enlace; imposible de adivinar
  user_id uuid not null references public.profiles(id) on delete cascade,      -- quien lo manda, siempre con cuenta
  release_id bigint,                                                           -- a qué disco volver, si sigue existiendo
  titulo text not null check (char_length(titulo) between 1 and 300),
  artista text not null check (char_length(artista) between 1 and 300),
  canciones jsonb not null check (jsonb_typeof(canciones) = 'array' and jsonb_array_length(canciones) between 1 and 301), -- [{id, title}]; id = canción del catálogo, o null
  notas jsonb not null check (jsonb_typeof(notas) = 'array' and jsonb_array_length(notas) = jsonb_array_length(canciones)),
  created_at timestamptz not null default now()
);
create index if not exists sobres_user_idx on public.sobres (user_id, created_at desc);

-- Una respuesta por persona. Quien no tiene cuenta se reconoce por una huella de un número al azar guardado en su navegador:
-- ni correo, ni IP, ni nada que diga quién es, y la huella es distinta en cada sobre.
create table if not exists public.sobre_respuestas (
  id uuid primary key default gen_random_uuid(),
  sobre_id uuid not null references public.sobres(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  huella text check (huella ~ '^[0-9a-f]{64}$'),
  notas jsonb check (notas is null or jsonb_typeof(notas) = 'array'),          -- null: lo abrió sin puntuar
  apuesta int check (apuesta between 0 and 300),                               -- en qué canción creía que chocaban
  created_at timestamptz not null default now(),
  check (user_id is not null or huella is not null)
);
create unique index if not exists sobre_una_por_persona on public.sobre_respuestas (sobre_id, user_id);
create unique index if not exists sobre_una_por_navegador on public.sobre_respuestas (sobre_id, huella);
create index if not exists sobre_respuestas_user_idx on public.sobre_respuestas (user_id);

-- Todo lo que alguien escribe va aquí, de uno en uno, para poder denunciarlo, ocultarlo y borrarlo por separado.
create table if not exists public.sobre_textos (
  id uuid primary key default gen_random_uuid(),
  respuesta_id uuid not null references public.sobre_respuestas(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  clase text not null check (clase in ('mote', 'defensa', 'replica')),
  body text not null check (char_length(body) between 1 and 140),
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  unique (respuesta_id, clase)
);
create index if not exists sobre_textos_user_idx on public.sobre_textos (user_id);

/* ---------- 2. Nadie lee un sobre por la API ---------- */
-- Sin políticas ni permisos: solo la web, con su clave secreta, y solo devuelve lo que ya se puede ver.
alter table public.sobres enable row level security;
alter table public.sobre_respuestas enable row level security;
alter table public.sobre_textos enable row level security;
revoke all on public.sobres, public.sobre_respuestas, public.sobre_textos from public, anon, authenticated;
grant select, insert, update, delete on public.sobres, public.sobre_respuestas, public.sobre_textos to service_role;
-- Quien modera ve y oculta los textos, nunca las notas
grant select on public.sobre_textos to authenticated;
grant update (hidden) on public.sobre_textos to authenticated;
drop policy if exists "moderar sobres: ver" on public.sobre_textos;
create policy "moderar sobres: ver" on public.sobre_textos for select to authenticated using (public.is_admin());
drop policy if exists "moderar sobres: ocultar" on public.sobre_textos;
create policy "moderar sobres: ocultar" on public.sobre_textos for update to authenticated using (public.is_admin()) with check (public.is_admin());

/* ---------- 3. Límites ---------- */
create or replace function public.limite_sobres() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from sobres where user_id = new.user_id and created_at > now() - interval '1 day') >= 20 then
    raise exception 'rate_limit' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke execute on function public.limite_sobres() from public, anon, authenticated;
drop trigger if exists limite_sobres on public.sobres;
create trigger limite_sobres before insert on public.sobres for each row execute function public.limite_sobres();

create or replace function public.limite_respuestas() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform 1 from sobres where id = new.sobre_id for update; -- de una en una: dos a la vez no se cuelan por el último hueco
  if (select count(*) from sobre_respuestas where sobre_id = new.sobre_id) >= 100 then
    raise exception 'sobre_lleno' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke execute on function public.limite_respuestas() from public, anon, authenticated;
drop trigger if exists limite_respuestas on public.sobre_respuestas;
create trigger limite_respuestas before insert on public.sobre_respuestas for each row execute function public.limite_respuestas();

/* ---------- 4. Aviso a quien lo mandó ---------- */
do $$
declare v_tipos text[];
begin
  -- Se conservan los tipos que ya hubiera, también los de archivos posteriores a este
  select array_agg(distinct m[1]) into v_tipos from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''', 'g') m
    where c.conrelid = 'public.notifications'::regclass and c.conname = 'notifications_kind_check';
  v_tipos := (select array_agg(distinct x) from unnest(coalesce(v_tipos, '{}') || array['like','react','reply','follow','fav_rated','bet_won','bet_lost','early','wave','wave_match','sobre']) x);
  alter table public.notifications drop constraint if exists notifications_kind_check;
  execute format('alter table public.notifications add constraint notifications_kind_check check (kind = any (%L::text[]))', v_tipos);

  select array_agg(distinct m[1]) into v_tipos from pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''', 'g') m
    where c.conrelid = 'public.reports'::regclass and c.conname = 'reports_target_type_check';
  v_tipos := (select array_agg(distinct x) from unnest(coalesce(v_tipos, '{}') || array['review','reply','profile','conversation','club_message','sobre']) x);
  alter table public.reports drop constraint if exists reports_target_type_check;
  execute format('alter table public.reports add constraint reports_target_type_check check (target_type = any (%L::text[]))', v_tipos);
end $$;

create or replace function public.avisa_sobre() returns trigger language plpgsql security definer set search_path = public as $$
declare s record;
begin
  if new.notas is null then return new; end if; -- abrir sin puntuar no es una respuesta
  select codigo, user_id, titulo into s from sobres where id = new.sobre_id;
  if s.user_id = new.user_id then return new; end if;
  insert into notifications (user_id, actor_id, kind, detail) values (s.user_id, new.user_id, 'sobre', s.codigo || '|' || new.id || '|' || s.titulo);
  return new;
end $$;
revoke execute on function public.avisa_sobre() from public, anon, authenticated;
drop trigger if exists avisa_sobre on public.sobre_respuestas;
create trigger avisa_sobre after insert on public.sobre_respuestas for each row execute function public.avisa_sobre();

/* ---------- 5. Denunciar ---------- */
-- Solo quien lo mandó o quien lo abrió, y nunca lo propio
create or replace function public.puede_denunciar_sobre(p_texto text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from sobre_textos t join sobre_respuestas r on r.id = t.respuesta_id join sobres s on s.id = r.sobre_id
    where t.id::text = p_texto and t.user_id is distinct from auth.uid() and auth.uid() in (s.user_id, r.user_id));
$$;
revoke execute on function public.puede_denunciar_sobre(text) from public, anon;
grant execute on function public.puede_denunciar_sobre(text) to authenticated;
drop policy if exists "denunciar en un sobre" on public.reports;
create policy "denunciar en un sobre" on public.reports as restrictive for insert to authenticated
  with check (target_type <> 'sobre' or public.puede_denunciar_sobre(target_id));

-- Lo ven dos personas: con que una lo denuncie, se oculta hasta que alguien lo revise
create or replace function public.on_sobre_report() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update sobre_textos set hidden = true where id::text = new.target_id;
  return new;
end $$;
revoke execute on function public.on_sobre_report() from public, anon, authenticated;
drop trigger if exists auto_hide_sobre on public.reports;
create trigger auto_hide_sobre after insert on public.reports for each row when (new.target_type = 'sobre') execute function public.on_sobre_report();

-- reports apunta con texto y no se iría sola: al borrar un texto, sus denuncias también. Al borrar el sobre, sus avisos
create or replace function public.limpia_sobre_texto() returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from reports where target_type = 'sobre' and target_id = old.id::text; return old;
end $$;
revoke execute on function public.limpia_sobre_texto() from public, anon, authenticated;
drop trigger if exists limpia_sobre_texto on public.sobre_textos;
create trigger limpia_sobre_texto after delete on public.sobre_textos for each row execute function public.limpia_sobre_texto();

create or replace function public.limpia_sobre() returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from notifications where kind = 'sobre' and user_id = old.user_id and detail like old.codigo || '|%'; return old;
end $$;
revoke execute on function public.limpia_sobre() from public, anon, authenticated;
drop trigger if exists limpia_sobre on public.sobres;
create trigger limpia_sobre after delete on public.sobres for each row execute function public.limpia_sobre();
