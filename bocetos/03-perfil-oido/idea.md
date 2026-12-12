# 3 · Perfil «Tu oído»

**En una frase:** la primera pantalla del perfil dice qué clase de oyente eres (etiqueta, top 4, cuatro cifras y cómo puntúas), y el resto del perfil pasa a pestañas.

## Problema y para quién
- **Para quién:** quien ya tiene unas cuantas notas y quien visita un perfil ajeno.
- **El problema:** la auditoría (`investigacion/auditoria.md`) dice que hoy el perfil apila unas 8 secciones seguidas. Al entrar no se entiende quién es esa persona, y no hay nada que dé ganas de compartirlo.

## Competencia y cómo lo hacemos mejor
- **Letterboxd:** tiene el top 4 de películas, que funciona muy bien como carta de presentación.
- **Spotify Wrapped:** pone etiquetas de oyente, pero solo una vez al año y sin notas.
- **Musicboard / RYM:** tienen estadísticas, pero son tablas frías.
- **Rela:** junta las tres cosas, todo sacado de notas por canción, y da una tarjeta para stories en cualquier momento del año.

## Recorrido
1. Entras en `/u/handle`.
2. Ves el avatar y el nombre, la etiqueta grande (por ejemplo, «Oído de culto», sacada de las insignias que ya existen) y el top 4. Las etiquetas son neutras, sin género («Oído de culto», no «Cazadora»).
3. Debajo, 4 cifras: discos, media, canciones puntuadas y % de culto.
4. Sigue «Cómo puntúa»: el histograma que ya existe y una frase («Exigente: casi nunca pasa del 9»). En la tarjeta para compartir, todo va en primera persona («Soy exigente…»).
5. El botón «Compartir mi oído» genera una tarjeta de 1080×1920.
6. Más abajo, en pestañas: Estante · Reseñas · Oídos · Pasaporte.
7. Con menos de 5 discos se ve «Puntúa 5 discos para ver tu oído», con una barra de progreso.

## Variantes
- **A · Carné de socio:** una ficha inclinada con número de socio y un sello. Es más de club y tiene más personalidad.
- **B · Portada de fanzine:** un titular grande («Lucía, oído de culto») con un dato debajo. Es más editorial y se lee al instante.
- **Recomendación:** B para el perfil y A para la tarjeta de compartir. Se pueden mezclar.

## Cambios
- **Pantallas:** `app/u/[handle]/page.tsx` se reordena y lleva pestañas (con `?tab=`, para que funcione sin JS).
- **Componentes:**
  - `ListenerTag`, nuevo;
  - `ProfileStats`, que reutiliza el histograma;
  - `ShareEar.tsx`, nuevo.
- **Datos:** ninguna tabla nueva. Las cifras salen de `ratings` y `track_ratings`, y el % de culto del número de fans de Deezer que ya se guarda. El top 4 lo elige la persona en un campo `top4` de `profiles`, o salen sus 4 notas más altas.

## Esfuerzo, riesgos y qué necesito de ti
- **Esfuerzo:** M, unos 3 días.
- **Riesgos:**
  - Las etiquetas tienen que ser halagadoras, verdaderas y sin género. Si no, molestan.
  - Pasar a pestañas cambia enlaces internos (anclas): hay que mantener las antiguas.
- **Necesito de ti:**
  - aprobar la lista de etiquetas de oyente (la propongo yo, a partir de las insignias);
  - elegir el tono (A o B).
