-- Rela Music · Apuestas de oído
-- Apuestas a que un artista pequeño multiplicará sus fans en 90 días. Se juega experiencia (XP), nunca dinero.
-- Solo el servidor (con la clave secreta) crea y resuelve apuestas con los fans reales de Deezer: nadie puede
-- inventarse los números desde la web. Todo el mundo puede ver las apuestas (para compartirlas y presumir).
-- Cómo usarlo: Supabase → SQL Editor → pega este archivo → Run.

create table if not exists public.bets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  artist_id bigint not null,
  artist_name text not null,
  picture_url text,
  fans_start int not null check (fans_start between 300 and 99999),
  multiplier int not null check (multiplier in (2, 3, 5)),
  target int not null,
  stake int not null check (stake between 10 and 500),
  deadline timestamptz not null,
  status text not null default 'open' check (status in ('open', 'won', 'lost')),
  fans_end int,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, artist_id)
);
create index if not exists bets_open_idx on public.bets (status, deadline);
create index if not exists bets_user_idx on public.bets (user_id, created_at desc);

alter table public.bets enable row level security;
drop policy if exists "ver apuestas" on public.bets;
create policy "ver apuestas" on public.bets for select using (true);
-- Sin políticas de escritura: solo el servidor crea y resuelve.

-- Avisos de apuestas ganadas y perdidas
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in ('like','react','reply','follow','fav_rated','bet_won','bet_lost'));
