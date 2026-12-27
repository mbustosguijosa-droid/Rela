-- Rela Music · Marcha atrás de 017. Devuelve la base de datos a como estaba con 016, con todas las notas.
-- Cómo usarlo: haz antes una copia de seguridad. Supabase → SQL Editor → pega este archivo → Run.
-- Funciona si no se ha ejecutado `catalog_retire_deezer(true)`: ese paso borra lo que hace falta para volver a Deezer.
-- Para con un aviso si hay discos nuevos que solo existen en MusicBrainz y alguien los ha puntuado: Deezer no los conoce con ese número.

begin;
do $$ declare x record; n int; begin
  select count(*) into n from public.releases r where r.provider <> 'deezer' and not exists (select 1 from public.catalog_backup b where b.release_id = r.id);
  if n > 0 then raise exception 'Hay % discos que no vienen de Deezer. Quita antes sus notas a mano o no vuelvas atrás.', n; end if;
  for x in select release_id from public.catalog_backup loop perform public.catalog_undo_release(x.release_id); end loop;
  update public.bets set status = 'open', resolved_at = null where status = 'void';
end $$;
drop trigger if exists catalog_on_release on public.releases;
drop trigger if exists catalog_rating_extra on public.ratings;
-- Como en 014
create or replace function public.check_track_index() returns trigger language plpgsql security definer set search_path = public as $$
declare n int;
begin
  select jsonb_array_length(tracks) into n from releases where id = new.release_id;
  if n is not null and new.track_index >= n then raise exception 'track_index' using errcode = '22023'; end if;
  return new;
end $$;
drop function if exists public.catalog_sync_tracks(bigint), public.catalog_rating_extra(), public.catalog_on_release(), public.catalog_ids(text,text,text[]), public.catalog_turn(text,int,int),
  public.catalog_swap_release(bigint,text,text,text,jsonb,jsonb,text,text,numeric), public.catalog_undo_release(bigint), public.catalog_retire_deezer(boolean);
alter table public.track_ratings drop column if exists track_id;
alter table public.ratings drop column if exists fav_track_id, drop column if exists first_rated_at;
drop table if exists public.catalog_track_links, public.catalog_tracks, public.catalog_links, public.catalog_backup, public.catalog_cache, public.catalog_turns;
drop sequence if exists public.catalog_id_seq;
alter table public.releases drop column if exists provider, drop column if exists edition, drop column if exists artist_listeners;
alter table public.bets drop constraint if exists bets_status_check;
alter table public.bets add constraint bets_status_check check (status in ('open','won','lost'));
commit;
