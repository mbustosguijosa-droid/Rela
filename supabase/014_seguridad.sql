-- Rela Music · Arreglos de seguridad (auditoría de diciembre de 2026)
-- Cómo usarlo: Supabase → SQL Editor → pega este archivo → Run. Se puede ejecutar varias veces.
-- Antes de ejecutarlo, despliega el código de la misma rama: a partir de aquí el catálogo de discos
-- y los retos completados los escribe el servidor con SUPABASE_SERVICE_ROLE_KEY.

/* ---------- C1. Nadie puede crear avisos falsos llamando a notify() ---------- */
-- La función solo la usan los disparadores (que se ejecutan como su dueño), así que se quita a todos los demás.
revoke execute on function public.notify(uuid, uuid, text, bigint, uuid, text) from public, anon, authenticated;

/* ---------- A1. Los usuarios ya no escriben en el catálogo de discos ---------- */
drop policy if exists "cachear releases" on public.releases;
drop policy if exists "actualizar releases" on public.releases;
-- Queda solo "leer releases". El servidor escribe con la clave secreta, que se salta RLS.

/* ---------- A3. La fecha de creación la pone siempre la base de datos ---------- */
-- Los límites anti-spam cuentan filas por created_at; si el cliente lo manda en el pasado, se los salta.
create or replace function public.force_created_at() returns trigger language plpgsql set search_path = public as $$
begin
  new.created_at := now();
  return new;
end $$;
revoke execute on function public.force_created_at() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['reviews', 'replies', 'messages', 'concerts', 'club_messages', 'ear_waves'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists a_force_created_at on public.%I', t);
      -- El nombre empieza por "a_" para que corra antes que los límites (los disparadores van en orden alfabético).
      execute format('create trigger a_force_created_at before insert on public.%I for each row execute function public.force_created_at()', t);
    end if;
  end loop;
end $$;

/* ---------- A4. La experiencia no se puede inflar desde el navegador ---------- */
-- 1) Retos completados: solo los guarda el servidor.
drop policy if exists "mis retos" on public.challenges_done;

-- 2) Notas por canción: el índice tiene un tope y debe existir en el disco.
delete from public.track_ratings where track_index < 0 or track_index > 300;
alter table public.track_ratings drop constraint if exists track_ratings_index_range;
alter table public.track_ratings add constraint track_ratings_index_range check (track_index between 0 and 300);

create or replace function public.check_track_index() returns trigger language plpgsql security definer set search_path = public as $$
declare n int;
begin
  select jsonb_array_length(tracks) into n from releases where id = new.release_id;
  if n is not null and new.track_index >= n then raise exception 'track_index' using errcode = '22023'; end if;
  return new;
end $$;
revoke execute on function public.check_track_index() from public, anon, authenticated;
drop trigger if exists check_track_index on public.track_ratings;
create trigger check_track_index before insert or update on public.track_ratings for each row execute function public.check_track_index();

-- 3) "Lo escuché primero": los fans del artista los pone siempre la base de datos, nunca el cliente.
create or replace function public.set_fans_at() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    select artist_fans into new.fans_at from releases where id = new.release_id;
  else
    new.fans_at := old.fans_at;
  end if;
  return new;
end $$;

/* ---------- Moderación: ocultar reseñas y respuestas vuelve a funcionar ---------- */
-- keep_hidden() impedía que el autor se des-ocultara, pero también deshacía el ocultado automático
-- (3 denuncias, o el servidor), porque ninguno de los dos es "admin". Ahora solo frena a quien escribe
-- directamente desde la web. Va sin "security definer" a propósito: así current_user dice quién escribe.
create or replace function public.keep_hidden() returns trigger language plpgsql set search_path = public as $$
begin
  if new.hidden is distinct from old.hidden and current_user in ('anon', 'authenticated') and not public.is_admin() then
    new.hidden := old.hidden;
  end if;
  return new;
end $$;

/* ---------- Marcha atrás ----------
   Solo si hay que volver a la versión anterior de la web (que guardaba los discos como usuario):
     create policy "cachear releases" on public.releases for insert to authenticated with check (true);
     create policy "actualizar releases" on public.releases for update to authenticated using (true);
     create policy "mis retos" on public.challenges_done for insert to authenticated with check (auth.uid() = user_id);
   Al volver a publicar la versión nueva, ejecuta otra vez este archivo entero. */
