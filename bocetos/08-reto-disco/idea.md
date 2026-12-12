# 8 · Reto del disco

**En una frase:** retas a un amigo a puntuar el mismo disco. Tu curva queda oculta hasta que él puntúa, y después se ven las dos superpuestas con vuestro % de sintonía.

## Problema y para quién
- **Para quién:** parejas de amigos que discuten de música y grupos de WhatsApp.
- **El problema:** Rela ya tiene Gemelos y Frecuencias, que comparan gustos, pero necesitan que los dos tengan cuenta y muchas notas. No hay un gesto concreto («puntúa este disco y lo hablamos») que traiga a alguien nuevo.

## Competencia y cómo lo hacemos mejor
- **Spotify Blend:** mezcla gustos, pero sin opinión ni notas.
- **Letterboxd:** permite comparar valoraciones, pero sin reto ni nada oculto.
- **Rela:**
  - el reto es sobre un disco concreto y canción a canción;
  - la curva oculta engancha («quiero ver lo que puso»);
  - tu amigo entra sin cuenta (sus notas se importan al registrarse, con la mejora A3 de esta noche).

## Recorrido
1. Al acabar de puntuar: «Retar a un amigo».
2. Se crea `/album/[id]?reto=<código>` y se comparte por WhatsApp o como story.
3. Tu amigo ve el disco y tu curva tapada con barras grises iguales (no se adivina nada), con el sello «Oculta».
4. Puntúa las canciones, sin cuenta.
5. Se desbloquea el resultado: las dos curvas, el % de sintonía y «vuestra discusión pendiente» (la canción con más distancia).
6. Comparte la tarjeta del resultado (post 1080×1080; la versión story respeta las zonas seguras) y puede devolver el reto con otro disco.

## Variantes
- **A · Uno contra uno:** es el caso base.
- **B · Disco del club:** el club propone un disco a la semana y el domingo se ven todas las curvas. Aprovecha los Clubes que ya existen.
- **Recomendación:** A. B, cuando los clubes tengan uso.

## Cambios
- **Pantallas:**
  - el panel de «Tu nota» lleva un botón más;
  - en la página del disco, una cabecera de reto con la curva oculta y el resultado.
- **Componentes:**
  - `ChallengeBanner` y `CurveCompare`, nuevos (la sintonía reutiliza el cálculo de Gemelos);
  - `ShareRating.tsx`, con el contenido «reto».
- **Datos:** la tabla `album_challenges`: `code`, `release_id`, `owner_id`, `created_at`, `opened_at` y `answered_by`.

## Esfuerzo, riesgos y qué necesito de ti
- **Esfuerzo:** M-L, unos 4-5 días.
- **Riesgos:**
  - Se solapa con el reto de AUX Battle (boceto 5). Conviene compartir la misma pieza de «enlace de reto».
  - Sin cuenta, el reto vive en el navegador del amigo. Si cambia de móvil, lo pierde.
- **Necesito de ti:** decidir si se hace junto con el boceto 5, que comparte infraestructura, o por separado.
