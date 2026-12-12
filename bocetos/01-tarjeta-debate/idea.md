# 1 · Tarjeta de debate: «la peor canción»

**En una frase:** una story que enseña tu curva del disco y señala tu peor canción con la pregunta «¿Me equivoco?», hecha para que la gente conteste en comentarios.

## Problema y para quién
- **Para quién:** quien acaba de puntuar un disco entero y quiere enseñarlo. Es la persona que más difunde Rela.
- **El problema:** la tarjeta actual cuenta tu nota, pero no provoca respuesta. En TikTok e Instagram lo que se comparte es la opinión discutible: «la 8 sobra», «la peor canción de X».
- **Lo que ya sabemos:**
  - El plan de marketing (`marketing/01-que-promocionar.md`, rama `marketing-2026-12-12`) pone «la peor canción» y la curva entre lo más promocionable.
  - Un ejemplo citado allí: un vídeo de 9 s con 110.405 visualizaciones. **Dato externo**, consultado por el agente de marketing en el vídeo de @kennyfromcobr4ka1 en TikTok (fuente en `marketing/01-que-promocionar.md`). Es un ejemplo suelto, no una media.

## Competencia y cómo lo hacemos mejor
- **Letterboxd y Musicboard:** permiten compartir una nota o una reseña, pero no la nota de cada canción.
- **Mochion** (de pago): sirve para hacer vídeos de «clasificación matemática» de un disco a mano.
- **Lo que hace mejor Rela:**
  - la tarjeta sale sola de tus notas, sin editar nada;
  - lleva el enlace que abre el mismo disco para que el otro puntúe y te conteste con su curva.

## Recorrido
1. Terminas de puntuar.
2. Si entre tu mejor y tu peor canción hay al menos 3 puntos, el panel añade «¿Te atreves? Comparte tu peor canción».
3. Se abre la ventana de compartir de siempre, con el contenido «Debate» ya elegido. Sigue habiendo un solo botón principal: «Subir a stories».
4. La story sale con la curva, la favorita (★), la peor (marcada) y «¿Me equivoco?».
5. «Copiar enlace» guarda `/album/[id]?de=handle`, para pegarlo como sticker de enlace en Instagram.
6. Quien toca el enlace abre el disco con tu curva al lado y puntúa.

## Variantes
- **A · Curva protagonista:** la curva ocupa la tarjeta y las dos canciones van como etiquetas encima. Es más informativa.
- **B · Juicio a la peor:** la peor canción en grande, con un sello («La que sobra»; «CULPABLE» si se quiere más provocación) y tu frase corta si la escribiste. La curva va pequeña debajo. Provoca más.
- **Recomendación:** empezar con B, que es más compartible, y dejar A como el contenido «Curva» que ya existe.

## Cambios
- **Pantallas:** el panel de «Tu nota» lleva un botón más, que solo sale con contraste. Ninguna pantalla nueva.
- **Componentes:**
  - `ShareRating.tsx`: un `content` más, «debate», con su función de dibujo;
  - `TrackRater.tsx`: el botón condicionado.
- **Datos:** ninguno nuevo. Usa `tracks`, `fav` y la reseña corta si existe. `?de=` ya está en la página del disco.
- **Medición:** el evento `share_debate_opened` y, si se puede, las visitas con `?de=`.

## Esfuerzo, riesgos y qué necesito de ti
- **Esfuerzo:** S-M, entre medio día y un día.
- **Riesgos:**
  - «CULPABLE» puede leerse como agresivo con el artista. Por eso el boceto usa «La que sobra» y deja «CULPABLE» como opción.
  - Si el disco tiene 1-2 canciones, la variante no tiene sentido y no se ofrece.
- **Necesito de ti:** elegir A o B, y el tono del sello («La que sobra» o «CULPABLE»).
