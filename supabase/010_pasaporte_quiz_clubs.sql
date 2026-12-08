-- Rela Music · Pasaporte de conciertos, quiz de artistas y clubs de escucha
-- Cómo usarlo: Supabase → SQL Editor → pega este archivo → Run. Se puede ejecutar más de una vez.

/* ===================== PASAPORTE DE CONCIERTOS ===================== */
create table if not exists public.concerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  artist_id bigint not null,
  artist_name text not null,
  picture_url text,
  fans_at int,                        -- fans del artista cuando lo viste (sello "Lo vi en sala" si era pequeño)
  venue text not null default '' check (char_length(venue) <= 80),
  city text not null default '' check (char_length(city) <= 60),
  seen_on date not null check (seen_on <= current_date + 1 and seen_on >= date '1950-01-01'),
  created_at timestamptz not null default now(),
  unique (user_id, artist_id, seen_on)
);
create index if not exists concerts_user_idx on public.concerts (user_id, seen_on desc);
alter table public.concerts enable row level security;
drop policy if exists "ver conciertos" on public.concerts;
create policy "ver conciertos" on public.concerts for select using (true);
drop policy if exists "mis conciertos" on public.concerts;
create policy "mis conciertos" on public.concerts for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "borrar mis conciertos" on public.concerts;
create policy "borrar mis conciertos" on public.concerts for delete to authenticated using (auth.uid() = user_id);
-- Como mucho 10 sellos al día por persona
create or replace function public.limit_concerts() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from concerts where user_id = new.user_id and created_at > now() - interval '1 day') >= 10 then raise exception 'rate_limit'; end if;
  return new;
end $$;
drop trigger if exists limit_concerts on public.concerts;
create trigger limit_concerts before insert on public.concerts for each row execute function public.limit_concerts();

/* ===================== QUIZ DE ARTISTAS ===================== */
-- Mejor partida de cada persona por artista. Solo la guarda el servidor tras comprobar las respuestas.
create table if not exists public.quiz_scores (
  user_id uuid references public.profiles(id) on delete cascade,
  artist_id bigint not null,
  artist_name text not null,
  score int not null check (score >= 0),
  correct int not null check (correct >= 0),
  total int not null check (total > 0),
  seconds int not null,
  played_at timestamptz not null default now(),
  primary key (user_id, artist_id)
);
create index if not exists quiz_artist_idx on public.quiz_scores (artist_id, score desc);
alter table public.quiz_scores enable row level security;
drop policy if exists "ver quiz" on public.quiz_scores;
create policy "ver quiz" on public.quiz_scores for select using (true);

/* ===================== CLUBS DE ESCUCHA ===================== */
create table if not exists public.clubs (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9-]{3,40}$'),
  name text not null check (char_length(name) between 3 and 50),
  description text not null default '' check (char_length(description) <= 200),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  album_id bigint,
  album_set_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.club_members (
  club_id uuid references public.clubs(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','member')),
  joined_at timestamptz not null default now(),
  primary key (club_id, user_id)
);
create table if not exists public.club_messages (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  channel text not null default 'general' check (channel in ('general','disco','recos')),
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists club_messages_idx on public.club_messages (club_id, channel, created_at desc);

alter table public.clubs enable row level security;
alter table public.club_members enable row level security;
alter table public.club_messages enable row level security;

create or replace function public.is_club_member(c uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from club_members where club_id = c and user_id = auth.uid());
$$;

drop policy if exists "ver clubs" on public.clubs;
create policy "ver clubs" on public.clubs for select using (true);
drop policy if exists "crear club" on public.clubs;
create policy "crear club" on public.clubs for insert to authenticated with check (auth.uid() = owner_id);
drop policy if exists "editar mi club" on public.clubs;
create policy "editar mi club" on public.clubs for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "borrar mi club" on public.clubs;
create policy "borrar mi club" on public.clubs for delete to authenticated using (auth.uid() = owner_id);

drop policy if exists "ver miembros" on public.club_members;
create policy "ver miembros" on public.club_members for select using (true);
drop policy if exists "unirme" on public.club_members;
create policy "unirme" on public.club_members for insert to authenticated with check (auth.uid() = user_id and (role = 'member' or exists (select 1 from clubs where id = club_id and owner_id = auth.uid())));
drop policy if exists "salirme" on public.club_members;
create policy "salirme" on public.club_members for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "leer club" on public.club_messages;
create policy "leer club" on public.club_messages for select using (true);
drop policy if exists "escribir en mi club" on public.club_messages;
create policy "escribir en mi club" on public.club_messages for insert to authenticated with check (auth.uid() = user_id and public.is_club_member(club_id));
drop policy if exists "borrar mis mensajes de club" on public.club_messages;
create policy "borrar mis mensajes de club" on public.club_messages for delete to authenticated using (auth.uid() = user_id or exists (select 1 from clubs where id = club_id and owner_id = auth.uid()));

-- Anti-spam: 15 mensajes por minuto
create or replace function public.limit_club_messages() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from club_messages where user_id = new.user_id and created_at > now() - interval '1 minute') >= 15 then raise exception 'rate_limit'; end if;
  return new;
end $$;
drop trigger if exists limit_club_messages on public.club_messages;
create trigger limit_club_messages before insert on public.club_messages for each row execute function public.limit_club_messages();

-- Mensajes en directo
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'club_messages') then
    alter publication supabase_realtime add table public.club_messages;
  end if;
exception when others then null; end $$;
