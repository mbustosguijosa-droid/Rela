# 2 · La vuelta del día siguiente

**En una frase:** cuando terminas un disco, Rela te deja preparado el de mañana, y el domingo te da tu semana de escucha en una tarjeta. Sin rachas que castiguen.

## Problema y para quién
- **Para quién:** quien entra, puntúa un disco y no tiene motivo para volver.
- **El problema:** el plan de marketing (`marketing/04-impacto.md`) dice que el mayor riesgo es que la gente no vuelva después del primer día. Hoy no hay ninguna razón para volver mañana ni forma de medirlo.

## Competencia y cómo lo hacemos mejor
- **Duolingo:** retiene con la racha, pero la racha castiga. Al primer fallo, mucha gente lo deja.
- **1001 Albums Generator:** te da un disco al día y funciona muy bien en su nicho, pero no tiene notas por canción ni comunidad.
- **Letterboxd:** tiene el diario semanal, pero no te propone qué ver.
- **Rela:** te propone un solo disco (o tres) a partir de lo que acabas de puntuar, cuenta tu semana sin castigarte y te da una tarjeta para compartirla.

## Recorrido
1. Terminas un disco. Debajo del sello sale «Mañana: tu siguiente disco», con una sola propuesta (o tres, en B).
2. Eliges si quieres un aviso y a qué hora. Por defecto, las 19:00.
3. Al día siguiente, el inicio abre con ese disco arriba y el botón «Puntuar ahora». En la cabecera, «3 de 7 días».
4. El domingo por la tarde llega «Tu semana de escucha»: discos, media, mejor canción, la que sobra y días puntuados. Se comparte con un toque.
5. El lunes empieza otra semana. No se pierde nada.

## Variantes
- **A · Disco del día:** uno para toda la comunidad, el mismo día. Así hay debate y un contador de cuánta gente lo puntúa, que solo se enseña a partir de 20 personas. Necesita masa crítica.
- **B · Para mañana (3 discos):** personal, sacada de tus notas altas (mismo artista, sello, género o gente con tu oído). Funciona desde el primer usuario.
- **Recomendación:** B ahora y A cuando haya unas 300 personas activas a la semana.

## Cambios
- **Pantallas:**
  - el panel de «disco completo» lleva un bloque más;
  - el inicio, con sesión, abre con «tu siguiente disco»;
  - la tarjeta semanal es nueva.
- **Componentes:**
  - `TrackRater.tsx` (el bloque final);
  - `app/page.tsx` (la cabecera con sesión);
  - `ShareWeek.tsx`, nuevo, con el mismo estilo de tarjeta.
- **Datos:**
  - la tabla `next_up` (`user_id`, `release_id`, `pos`, `created_at`), distinta de «Por escuchar» del boceto 10, que guarda lo que eliges tú;
  - el aviso con su hora, en `notify_prefs`;
  - la tarjeta semanal, que se calcula de `ratings` y `track_ratings`.
- **Medición (PostHog):** `next_album_shown` → `next_album_accepted` → `return_d1` → `album_rated` (del disco propuesto) → `weekly_card_shared`.

## Esfuerzo, riesgos y qué necesito de ti
- **Esfuerzo:** M, unos 3-4 días.
- **Riesgos:**
  - Los avisos push piden permiso: hay que pedirlo después del primer disco completo, no al entrar.
  - La propuesta tiene que ser buena. Si es mala, se pierde la confianza.
- **Necesito de ti:**
  - la clave de PostHog en Vercel, sin la que no se mide nada;
  - elegir A o B;
  - decidir la hora por defecto del aviso.
