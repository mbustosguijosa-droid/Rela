-- Rela Music · AUX Battle
-- Cómo usarlo: Supabase → SQL Editor → pega este archivo → Run. Se puede ejecutar más de una vez.

-- Cada ronda de una partida solo se puede responder una vez. Solo lo escribe el servidor (clave secreta).
create table if not exists public.aux_answers (
  game text not null,
  round int not null,
  created_at timestamptz not null default now(),
  primary key (game, round)
);
alter table public.aux_answers enable row level security;

-- Clasificación: primero aciertos, luego menos tiempo
create index if not exists quiz_board_idx on public.quiz_scores (artist_id, correct desc, seconds asc);
