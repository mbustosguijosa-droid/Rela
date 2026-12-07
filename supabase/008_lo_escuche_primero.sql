-- Rela Music · "Lo escuché primero"
-- Cada nota guarda cuántos fans tenía el artista el día que la pusiste. Así sabemos quién llegó antes
-- a los artistas que luego despegan. Cómo usarlo: Supabase → SQL Editor → pega este archivo → Run.

alter table public.ratings add column if not exists fans_at int;

-- Al puntuar por primera vez se apunta el número de fans; al cambiar la nota, se conserva el original
create or replace function public.set_fans_at() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.fans_at is null then select artist_fans into new.fans_at from releases where id = new.release_id; end if;
  else
    new.fans_at := coalesce(old.fans_at, new.fans_at);
  end if;
  return new;
end $$;
drop trigger if exists ratings_fans_at on public.ratings;
create trigger ratings_fans_at before insert or update on public.ratings for each row execute function public.set_fans_at();

-- Las notas que ya existían toman como punto de partida los fans de hoy
update public.ratings r set fans_at = x.artist_fans from public.releases x where x.id = r.release_id and r.fans_at is null;

create index if not exists ratings_fans_at_idx on public.ratings (fans_at) where fans_at is not null;

/* ============================ RANGOS ============================ */
-- Retos semanales completados (dan experiencia). Una fila por persona, semana y reto.
create table if not exists public.challenges_done (
  user_id uuid references public.profiles(id) on delete cascade,
  week int not null check (week between 2900 and 6000),
  kind text not null check (kind in ('culto','tracks','year','review','under')),
  created_at timestamptz not null default now(),
  primary key (user_id, week)
);
alter table public.challenges_done enable row level security;
drop policy if exists "ver retos" on public.challenges_done;
create policy "ver retos" on public.challenges_done for select using (true);
drop policy if exists "mis retos" on public.challenges_done;
create policy "mis retos" on public.challenges_done for insert to authenticated with check (auth.uid() = user_id);
