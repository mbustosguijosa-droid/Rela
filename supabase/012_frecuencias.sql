-- Rela Music · Frecuencias: un scroll de gente que puntúa como tú.
-- Solo se puede reaccionar o entrar al perfil (no hay mensaje directo desde aquí).
-- Cómo usarlo: Supabase → SQL Editor → pega este archivo → Run. Se puede ejecutar más de una vez.

-- Reacciones a una persona: 'oido' (mismo oído), 'fuego' (buen gusto), 'choca' (choca esos cinco)
create table if not exists public.ear_waves (
  from_id uuid not null references public.profiles(id) on delete cascade,
  to_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('oido','fuego','choca')),
  created_at timestamptz not null default now(),
  primary key (from_id, to_id),
  check (from_id <> to_id)
);
create index if not exists ear_waves_to_idx on public.ear_waves (to_id, created_at desc);

alter table public.ear_waves enable row level security;
drop policy if exists "ver mis ondas" on public.ear_waves;
create policy "ver mis ondas" on public.ear_waves for select to authenticated using (auth.uid() = from_id or auth.uid() = to_id);
drop policy if exists "mandar ondas" on public.ear_waves;
create policy "mandar ondas" on public.ear_waves for insert to authenticated with check (auth.uid() = from_id and not public.is_blocked(to_id, from_id));
drop policy if exists "cambiar mis ondas" on public.ear_waves;
create policy "cambiar mis ondas" on public.ear_waves for update to authenticated using (auth.uid() = from_id) with check (auth.uid() = from_id);
drop policy if exists "quitar mis ondas" on public.ear_waves;
create policy "quitar mis ondas" on public.ear_waves for delete to authenticated using (auth.uid() = from_id);

-- Anti-spam: como mucho 60 reacciones a personas por hora
create or replace function public.limit_waves() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from ear_waves where from_id = new.from_id and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'rate_limit' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists limit_waves on public.ear_waves;
create trigger limit_waves before insert on public.ear_waves for each row execute function public.limit_waves();

-- Nuevos tipos de aviso: alguien reaccionó a tu perfil ('wave') y reacción mutua ('wave_match')
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('like','react','reply','follow','fav_rated','bet_won','bet_lost','early','wave','wave_match'));

-- Aviso al recibir una reacción; si ya le habías reaccionado tú, los dos reciben «conexión»
create or replace function public.on_wave() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from ear_waves w where w.from_id = new.to_id and w.to_id = new.from_id) then
    perform public.notify(new.to_id, new.from_id, 'wave_match', null, null, new.kind);
    perform public.notify(new.from_id, new.to_id, 'wave_match', null, null, new.kind);
  else
    perform public.notify(new.to_id, new.from_id, 'wave', null, null, new.kind);
  end if;
  return new;
end $$;
drop trigger if exists notify_wave on public.ear_waves;
create trigger notify_wave after insert on public.ear_waves for each row execute function public.on_wave();
