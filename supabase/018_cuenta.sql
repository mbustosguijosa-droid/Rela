-- Rela Music · Límite de búsquedas y partidas, y borrar la cuenta sin romper lo de los demás
-- Cómo usarlo: Supabase → SQL Editor → pega este archivo → Run. Se puede ejecutar varias veces.
-- Funciona con 014, 015 y 016 ejecutados o sin ejecutar, en cualquier orden. No borra datos de nadie.
-- La web funciona igual sin este archivo: el límite se cuenta en la memoria de cada servidor, que es menos exacto,
-- y al borrar una cuenta desde la web los clubes se traspasan igual.

/* ---------- 1. Límite de peticiones por persona o por conexión ---------- */
-- `clave` es una huella (HMAC) hecha con un secreto del servidor: aquí nunca se escribe una IP ni de quién es la cuenta.
create table if not exists public.limites (
  clave text primary key,
  n int not null,
  caduca timestamptz not null
);
create index if not exists limites_caduca_idx on public.limites (caduca);
alter table public.limites enable row level security; -- sin políticas: solo la usa el servidor
revoke all on public.limites from public, anon, authenticated;
grant select, insert, update, delete on public.limites to service_role;

-- Suma una petición y dice si todavía cabe. Es una sola orden: dos peticiones a la vez no se cuelan por el mismo hueco.
create or replace function public.consume_limite(p_clave text, p_max int, p_segundos int) returns boolean
language plpgsql set search_path = public as $$
declare v_n int;
begin
  insert into limites as l (clave, n, caduca) values (p_clave, 1, now() + make_interval(secs => p_segundos))
  on conflict (clave) do update set
    n = case when l.caduca <= now() then 1 else l.n + 1 end,
    caduca = case when l.caduca <= now() then excluded.caduca else l.caduca end
  returning n into v_n;
  -- Quien estrena cuenta barre unas cuantas caducadas; la tarea diaria se lleva el resto
  if v_n = 1 then
    delete from limites where clave in (select clave from limites where caduca <= now() limit 20 for update skip locked);
  end if;
  return v_n <= p_max;
end $$;
revoke execute on function public.consume_limite(text, int, int) from public, anon, authenticated;
grant execute on function public.consume_limite(text, int, int) to service_role;

/* ---------- 2. Al borrar una cuenta no se rompe lo de los demás ---------- */
-- La web ya traspasa los clubes antes de borrar. Esto hace lo mismo si la cuenta se borra desde el panel de Supabase,
-- o si la persona crea un club justo en ese momento: sin ello, el club desaparecería con los mensajes de todos.
create or replace function public.al_borrar_cuenta() returns trigger language plpgsql security definer set search_path = public as $$
declare v_club uuid; v_hereda uuid;
begin
  for v_club in select id from clubs where owner_id = old.id for update loop
    -- Quien lleva más tiempo. Si no queda nadie, el club se va con su dueño
    select user_id into v_hereda from club_members where club_id = v_club and user_id <> old.id order by joined_at, user_id limit 1;
    if v_hereda is not null then
      update club_members set role = 'owner' where club_id = v_club and user_id = v_hereda;
      update clubs set owner_id = v_hereda where id = v_club;
    end if;
  end loop;
  -- Las denuncias sobre esta persona y lo que publicó: reports guarda a quién apuntan como texto y no se irían solas
  delete from reports where (target_type in ('profile', 'conversation') and target_id = old.id::text)
    or (target_type = 'review' and target_id in (select id::text from reviews where user_id = old.id))
    or (target_type = 'reply' and target_id in (select p.id::text from replies p left join reviews r on r.id = p.review_id where p.user_id = old.id or r.user_id = old.id))
    or (target_type = 'club_message' and target_id in (select id::text from club_messages where user_id = old.id));
  return old;
end $$;
revoke execute on function public.al_borrar_cuenta() from public, anon, authenticated;
drop trigger if exists al_borrar_cuenta on public.profiles;
create trigger al_borrar_cuenta before delete on public.profiles for each row execute function public.al_borrar_cuenta();
