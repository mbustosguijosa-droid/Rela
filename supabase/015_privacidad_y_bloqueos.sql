-- Rela Music · Privacidad, bloqueos y moderación (crítica del 26 de diciembre de 2026)
-- Cómo usarlo: Supabase → SQL Editor → pega este archivo → Run. Se puede ejecutar varias veces.
-- Va después de 014_seguridad.sql, pero no lo necesita: funciona antes y después. No borra datos de nadie.
-- La web funciona igual con este archivo ejecutado o sin ejecutar.

/* ---------- 1. «No mostrar lo que escucho» también esconde tu usuario de Last.fm y de Spotify ---------- */
-- Antes cualquiera, hasta sin cuenta, podía leer music_links entera y ver tus escuchas en Last.fm.
drop policy if exists "music_links leer" on public.music_links;
create policy "music_links leer" on public.music_links for select using (public.can_see_listening(user_id));

/* ---------- 2. Nadie puede averiguar quién bloquea a quién ---------- */
-- is_blocked() contestaba sobre cualquier pareja de personas. Ahora solo si tú eres una de las dos.
create or replace function public.is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select (auth.uid() is null or auth.uid() in (a, b))
    and exists (select 1 from public.blocks where user_id = a and blocked_id = b)
$$;
revoke all on function public.is_blocked(uuid, uuid) from public, anon;
grant execute on function public.is_blocked(uuid, uuid) to authenticated;

/* ---------- 3. Bloquear a alguien lo frena en todo, no solo en los mensajes ---------- */
-- Quien está bloqueado no puede responder ni reaccionar a tus reseñas, ni seguirte.
create or replace function public.can_touch_review(rid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.reviews r join public.blocks b on b.user_id = r.user_id and b.blocked_id = auth.uid() where r.id = rid)
$$;
revoke all on function public.can_touch_review(uuid) from public, anon;
grant execute on function public.can_touch_review(uuid) to authenticated;

drop policy if exists "bloqueados no responden" on public.replies;
create policy "bloqueados no responden" on public.replies as restrictive for insert to authenticated with check (public.can_touch_review(review_id));
drop policy if exists "bloqueados no reaccionan" on public.review_reactions;
create policy "bloqueados no reaccionan" on public.review_reactions as restrictive for insert to authenticated with check (public.can_touch_review(review_id));
drop policy if exists "bloqueados no siguen" on public.follows;
create policy "bloqueados no siguen" on public.follows as restrictive for insert to authenticated with check (not public.is_blocked(followee_id, auth.uid()));

-- Al bloquear, esa persona deja de seguirte
create or replace function public.on_block() returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from follows where follower_id = new.blocked_id and followee_id = new.user_id;
  return new;
end $$;
revoke execute on function public.on_block() from public, anon, authenticated;
drop trigger if exists unfollow_on_block on public.blocks;
create trigger unfollow_on_block after insert on public.blocks for each row execute function public.on_block();

/* ---------- 4. Una reseña ocultada no vuelve por borrarla y publicarla otra vez ---------- */
create table if not exists public.hidden_reviews (
  user_id uuid not null references public.profiles(id) on delete cascade,
  release_id bigint not null,
  created_at timestamptz not null default now(),
  primary key (user_id, release_id)
);
alter table public.hidden_reviews enable row level security; -- sin políticas: solo la usa la base de datos

create or replace function public.remember_hidden() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if exists (select 1 from hidden_reviews where user_id = new.user_id and release_id = new.release_id) then new.hidden := true; end if;
    return new;
  elsif tg_op = 'UPDATE' then -- quien modera la vuelve a mostrar: se olvida
    if old.hidden and not new.hidden then delete from hidden_reviews where user_id = new.user_id and release_id = new.release_id; end if;
    return new;
  end if;
  -- Al borrar la cuenta entera el perfil ya no está, y no hay nada que recordar
  if old.hidden and exists (select 1 from profiles where id = old.user_id) then
    insert into hidden_reviews (user_id, release_id) values (old.user_id, old.release_id) on conflict do nothing;
  end if;
  return old;
end $$;
revoke execute on function public.remember_hidden() from public, anon, authenticated;
drop trigger if exists remember_hidden_in on public.reviews;
create trigger remember_hidden_in before insert on public.reviews for each row execute function public.remember_hidden();
drop trigger if exists remember_hidden_show on public.reviews;
create trigger remember_hidden_show after update of hidden on public.reviews for each row execute function public.remember_hidden();
drop trigger if exists remember_hidden_del on public.reviews;
create trigger remember_hidden_del before delete on public.reviews for each row execute function public.remember_hidden();

/* ---------- 5. Las denuncias entran siempre abiertas ---------- */
-- Desde la API se podía mandar una denuncia ya «descartada», que nadie veía en la cola.
create or replace function public.report_opens() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('anon', 'authenticated') then new.status := 'open'; new.created_at := now(); new.note := null; end if;
  return new;
end $$;
revoke execute on function public.report_opens() from public, anon, authenticated;
alter table public.reports add column if not exists note text;
drop trigger if exists a_report_opens on public.reports;
create trigger a_report_opens before insert on public.reports for each row execute function public.report_opens();

/* ---------- 6. Perfiles dentro de sus límites también si se escribe directamente en la API ---------- */
-- Recorta en vez de fallar, para no romper nunca un registro.
create or replace function public.tidy_profile() returns trigger language plpgsql set search_path = public as $$
begin
  new.name := left(new.name, 40);
  new.city := left(new.city, 40);
  if new.accent !~ '^#[0-9A-Fa-f]{6}$' then new.accent := '#a77bff'; end if;
  if new.avatar_url !~ '^https?://' or length(new.avatar_url) > 1000 then new.avatar_url := null; end if;
  if new.banner_url !~ '^https?://' or length(new.banner_url) > 1000 then new.banner_url := null; end if;
  return new;
end $$;
revoke execute on function public.tidy_profile() from public, anon, authenticated;
drop trigger if exists tidy_profile on public.profiles;
create trigger tidy_profile before insert or update on public.profiles for each row execute function public.tidy_profile();
