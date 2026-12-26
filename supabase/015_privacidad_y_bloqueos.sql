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

-- Tampoco cambiar lo que ya dejó allí antes del bloqueo. Quien modera sí puede.
drop policy if exists "bloqueados no editan respuestas" on public.replies;
create policy "bloqueados no editan respuestas" on public.replies as restrictive for update to authenticated using (true) with check (public.is_admin() or public.can_touch_review(review_id));
drop policy if exists "bloqueados no cambian reacciones" on public.review_reactions;
create policy "bloqueados no cambian reacciones" on public.review_reactions as restrictive for update to authenticated using (true) with check (public.can_touch_review(review_id));
drop policy if exists "bloqueados no cambian ondas" on public.ear_waves;
create policy "bloqueados no cambian ondas" on public.ear_waves as restrictive for update to authenticated using (true) with check (not public.is_blocked(to_id, auth.uid()));

-- Lo ya publicado no se puede mover a otro sitio: era la forma de saltarse el bloqueo (y el ocultado del punto 4).
-- Va sin "security definer" a propósito: así current_user dice quién escribe.
create or replace function public.fixed_target() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('anon', 'authenticated') and to_jsonb(new) -> tg_argv[0] is distinct from to_jsonb(old) -> tg_argv[0] then
    raise exception 'fixed_target' using errcode = '42501';
  end if;
  return new;
end $$;
revoke execute on function public.fixed_target() from public, anon, authenticated;
drop trigger if exists fixed_target on public.reviews;
create trigger fixed_target before update on public.reviews for each row execute function public.fixed_target('release_id');
drop trigger if exists fixed_target on public.replies;
create trigger fixed_target before update on public.replies for each row execute function public.fixed_target('review_id');
drop trigger if exists fixed_target on public.review_reactions;
create trigger fixed_target before update on public.review_reactions for each row execute function public.fixed_target('review_id');
drop trigger if exists fixed_target on public.follows;
create trigger fixed_target before update on public.follows for each row execute function public.fixed_target('followee_id');
drop trigger if exists fixed_target on public.ear_waves;
create trigger fixed_target before update on public.ear_waves for each row execute function public.fixed_target('to_id');

-- Al bloquear, esa persona deja de seguirte
create or replace function public.on_block() returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from follows where follower_id = new.blocked_id and followee_id = new.user_id;
  return new;
end $$;
revoke execute on function public.on_block() from public, anon, authenticated;
drop trigger if exists unfollow_on_block on public.blocks;
create trigger unfollow_on_block after insert on public.blocks for each row execute function public.on_block();

/* ---------- 4. Lo ocultado no vuelve por borrarlo y publicarlo otra vez ---------- */
-- Se apunta en el momento de ocultar. Si quien modera lo vuelve a mostrar, se olvida.
-- Reseñas: se recuerda la persona y el disco (solo hay una reseña por disco).
create table if not exists public.hidden_reviews (
  user_id uuid not null references public.profiles(id) on delete cascade,
  release_id bigint not null,
  created_at timestamptz not null default now(),
  primary key (user_id, release_id)
);
alter table public.hidden_reviews enable row level security; -- sin políticas: solo la usa la base de datos

-- Respuestas: puede haber varias, así que se recuerda el texto, sin contar mayúsculas, espacios ni signos.
-- No se guarda el texto, solo su huella. Con otras palabras es una respuesta nueva, que se puede denunciar.
create table if not exists public.hidden_replies (
  user_id uuid not null references public.profiles(id) on delete cascade,
  mark text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, mark)
);
alter table public.hidden_replies enable row level security;

create or replace function public.text_mark(body text) returns text language sql immutable set search_path = public as $$
  select md5(coalesce(nullif(regexp_replace(lower(body), '[^[:alnum:]]+', '', 'g'), ''), body))
$$;
revoke execute on function public.text_mark(text) from public, anon, authenticated;

create or replace function public.remember_hidden() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_when = 'BEFORE' then
    if exists (select 1 from hidden_reviews where user_id = new.user_id and release_id = new.release_id) then new.hidden := true; end if;
  elsif new.hidden and not old.hidden then
    insert into hidden_reviews (user_id, release_id) values (new.user_id, new.release_id) on conflict do nothing;
  elsif old.hidden and not new.hidden then
    delete from hidden_reviews where user_id = new.user_id and release_id = new.release_id;
  end if;
  return new;
end $$;
revoke execute on function public.remember_hidden() from public, anon, authenticated;
drop trigger if exists remember_hidden_del on public.reviews;
drop trigger if exists remember_hidden_in on public.reviews;
create trigger remember_hidden_in before insert on public.reviews for each row execute function public.remember_hidden();
drop trigger if exists remember_hidden_show on public.reviews;
create trigger remember_hidden_show after update of hidden on public.reviews for each row execute function public.remember_hidden();

create or replace function public.remember_hidden_reply() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_when = 'BEFORE' then
    if exists (select 1 from hidden_replies where user_id = new.user_id and mark = text_mark(new.body)) then new.hidden := true; end if;
  elsif new.hidden and not old.hidden then
    insert into hidden_replies (user_id, mark) values (new.user_id, text_mark(new.body)) on conflict do nothing;
  elsif old.hidden and not new.hidden then
    delete from hidden_replies where user_id = new.user_id and mark = text_mark(new.body);
  end if;
  return new;
end $$;
revoke execute on function public.remember_hidden_reply() from public, anon, authenticated;
drop trigger if exists remember_hidden_in on public.replies;
create trigger remember_hidden_in before insert or update of body on public.replies for each row execute function public.remember_hidden_reply();
drop trigger if exists remember_hidden_show on public.replies;
create trigger remember_hidden_show after update of hidden on public.replies for each row execute function public.remember_hidden_reply();

-- Lo que ya estaba oculto antes de ejecutar este archivo también cuenta
insert into public.hidden_reviews (user_id, release_id) select user_id, release_id from public.reviews where hidden on conflict do nothing;
insert into public.hidden_replies (user_id, mark) select user_id, public.text_mark(body) from public.replies where hidden on conflict do nothing;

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
