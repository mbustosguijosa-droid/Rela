-- Rela Music · Límite de búsquedas y partidas
-- Cómo usarlo: Supabase → SQL Editor → pega este archivo → Run. Se puede ejecutar varias veces.
-- Funciona con 014, 015 y 016 ejecutados o sin ejecutar, en cualquier orden. No borra datos de nadie.
-- La web funciona igual sin este archivo: el límite se cuenta en la memoria de cada servidor, que es menos exacto.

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
