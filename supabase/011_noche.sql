-- Rela Music · tareas automáticas, avisos de descubrimientos, moderación automática y avisos al móvil
-- Cómo usarlo: Supabase → SQL Editor → pega este archivo → Run. Se puede ejecutar más de una vez.

-- Nuevos tipos de aviso: un artista que descubriste ha crecido; aviso de moderación
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('like','react','reply','follow','fav_rated','bet_won','bet_lost','early'));

-- Denuncias automáticas (las hace el sistema, sin persona detrás)
alter table public.reports alter column reporter_id drop not null;
alter table public.reports add column if not exists note text;   -- explicación de la moderación automática

-- Suscripciones a avisos en el móvil (Web Push). Cada persona ve y borra solo las suyas.
create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
drop policy if exists "mis avisos push" on public.push_subs;
create policy "mis avisos push" on public.push_subs for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Correo semanal: cada persona puede desactivarlo
alter table public.profiles add column if not exists email_digest boolean not null default true;
