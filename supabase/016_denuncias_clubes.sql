-- Rela Music · Denunciar mensajes de los clubes, y avisos y correos en el idioma de cada persona
-- Cómo usarlo: Supabase → SQL Editor → pega este archivo → Run. Se puede ejecutar varias veces.
-- Necesita 006 y 010. Funciona con 014 y 015 ejecutados o sin ejecutar, en cualquier orden. No borra datos de nadie.
-- La web funciona igual sin este archivo: no enseña el botón de denunciar en los clubes y los avisos salen en español.
-- Si algún día vuelves a ejecutar 004 o 006, ejecuta este otra vez después.

/* ---------- 1. Los mensajes de los clubes se pueden ocultar ---------- */
alter table public.club_messages add column if not exists hidden boolean not null default false;

-- Oculto: lo siguen viendo su autor y quien modera, como las reseñas y las respuestas
drop policy if exists "leer club" on public.club_messages;
create policy "leer club" on public.club_messages for select using (not hidden or auth.uid() = user_id or public.is_admin());
drop policy if exists "moderar club" on public.club_messages;
create policy "moderar club" on public.club_messages for update to authenticated using (public.is_admin()) with check (public.is_admin());

/* ---------- 2. Se pueden denunciar ---------- */
alter table public.reports drop constraint if exists reports_target_type_check;
alter table public.reports add constraint reports_target_type_check
  check (target_type in ('review','reply','profile','conversation','club_message'));

-- Solo quien puede ver el mensaje, y nunca el propio. La consulta de dentro respeta «leer club».
drop policy if exists "denunciar lo que se ve en un club" on public.reports;
create policy "denunciar lo que se ve en un club" on public.reports as restrictive for insert to authenticated with check (
  case
    when target_type <> 'club_message' then true
    when target_id ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
      then exists (select 1 from public.club_messages m where m.id = target_id::uuid and m.user_id <> auth.uid())
    else false
  end
);

-- Con 3 denuncias de personas distintas se oculta solo hasta que alguien lo revise.
-- Va aparte de on_report() para no pisar esa función.
create or replace function public.on_club_report() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(distinct reporter_id) from reports where target_type = 'club_message' and target_id = new.target_id and status = 'open') >= 3 then
    update club_messages set hidden = true where id::text = new.target_id;
  end if;
  return new;
end $$;
revoke execute on function public.on_club_report() from public, anon, authenticated;
drop trigger if exists auto_hide_club on public.reports;
create trigger auto_hide_club after insert on public.reports for each row
  when (new.target_type = 'club_message') execute function public.on_club_report();

/* ---------- 3. Avisos al móvil y correos en el idioma de cada persona ---------- */
-- Vacío = todavía no se sabe, y salen en español como hasta ahora. La web lo rellena sola la próxima vez que la persona entra.
alter table public.profiles add column if not exists lang text;
alter table public.profiles drop constraint if exists profiles_lang_check;
alter table public.profiles add constraint profiles_lang_check check (lang in ('es','en','fr','pt','it','de'));
