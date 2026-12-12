# 7 · Opinión impopular

**En una frase:** después de puntuar, ves al lado de cada canción la media de Rela y cuál es tu nota más a contracorriente, con una tarjeta para defenderla.

## Problema y para quién
- **Para quién:** quien puntúa y quiere saber si piensa como los demás. Es decir, casi todo el mundo.
- **El problema:** hoy la media de la comunidad solo se ve por disco, y puntuar se vive en solitario. El «¿soy el único que…?» es uno de los formatos de conversación musical que más se comparten, y encaja con la tarjeta de debate (boceto 1).

## Competencia y cómo lo hacemos mejor
- **RYM y Musicboard:** enseñan medias por disco, y algunas por canción, pero siempre antes de que puntúes, así que te influyen.
- **Letterboxd:** enseña la media después de valorar, pero no te señala dónde discrepas.
- **Rela:**
  - la media de Rela solo aparece después de tu nota, para no influirte;
  - detecta sola tu mayor discrepancia;
  - la convierte en una tarjeta.

## Recorrido
1. Mientras puntúas, no ves la media de Rela de esa canción.
2. Al puntuar una canción, aparece al lado «Rela 7,6», con tu diferencia si es grande.
3. Al acabar, el panel enseña «A contracorriente», con la canción en la que más te separas de la media (al menos 2,5 puntos y 5 notas ajenas).
4. «Defender mi opinión» abre la tarjeta «Opinión impopular» (yo frente a Rela, % real y «¿Me equivoco?»). El porcentaje solo sale con 20 notas o más.
5. El enlace lleva a la canción, donde otros pueden puntuar.

## Variantes
No hacen falta: es un añadido a pantallas que ya existen.

## Cambios
- **Pantallas:** la tracklist del disco y el panel de «Tu nota», que lleva un bloque más.
- **Componentes:** `TrackRater.tsx` (la media por canción tras puntuar y el bloque) y `ShareRating.tsx` (el contenido «opinión impopular»).
- **Datos:**
  - una vista `track_stats(release_id, track_index, avg, n, pct_below_5)` calculada de la tabla `track_ratings(user_id, release_id, track_index, score)`;
  - se cachea por disco, igual que la media del disco.

## Esfuerzo, riesgos y qué necesito de ti
- **Esfuerzo:** M, unos 2-3 días.
- **Riesgos:**
  - Con pocos usuarios casi no habrá canciones con 5 notas. El bloque simplemente no saldrá, pero hay que asumirlo.
  - Enseñar la media después de puntuar puede hacer que la gente cambie su nota. Es aceptable; se puede medir.
- **Necesito de ti:** aprobar los umbrales: 5 notas ajenas para enseñar la media, 20 para el porcentaje y 2,5 puntos de diferencia.
