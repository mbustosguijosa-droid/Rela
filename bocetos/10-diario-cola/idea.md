# 10 · Diario y «Por escuchar»

**En una frase:** guardas discos para escuchar luego, el viernes te avisamos de los que salen, y tu perfil se convierte en un cuaderno con los discos de cada mes.

## Problema y para quién
- **Para quién:** quien descubre más discos de los que puede escuchar y quiere llevar la cuenta de lo que ha oído.
- **El problema:**
  - Hoy no hay forma de decir «este lo escucho luego».
  - El historial está en el estante ordenado por nota, no por fechas.
  - Es el complemento natural de la vuelta del día siguiente (boceto 2) para la retención.

## Competencia y cómo lo hacemos mejor
- **Letterboxd:** la Watchlist y el Diary son dos de sus funciones más queridas.
- **Musicboard:** tiene una lista de pendientes, pero sin avisos.
- **Rela:**
  - el aviso de estrenos del viernes cruza tu lista «Por escuchar» con los artistas que puntúas alto (de Deezer);
  - el diario parece un cuaderno, con la nota en el margen;
  - la tarjeta mensual amplía el «Top del mes» que ya existe.

## Recorrido
1. En cualquier disco, el botón «Por escuchar» lo guarda en esa lista. Un aviso lo confirma. Se usa un solo nombre, «Por escuchar», en botón, pestaña y avisos.
2. El viernes (por defecto a las 9:00, con la hora configurable y la opción de desactivarlo), si hay algo tuyo, llega un aviso: «Hoy salen 2 discos de artistas que puntúas alto».
3. En el perfil, la pestaña «Diario» enseña los discos agrupados por mes, con el día y la nota en el margen.
4. A fin de mes, «Mi diciembre en discos» genera una tarjeta.
5. Al puntuar un disco de «Por escuchar», sale de la lista solo.

## Variantes
- **A · Lista privada:** solo la ves tú. Es más simple y no tiene presión social.
- **B · Lista pública:** tus amigos la ven y pueden recomendarte uno. Es más social, pero hay que moderar.
- **Recomendación:** A.

## Cambios
- **Pantallas:**
  - la página del disco lleva un botón más;
  - el perfil, la pestaña «Diario» (encaja con las pestañas del boceto 3);
  - el aviso del viernes.
- **Componentes:** `QueueButton`, `Diary` y `ShareMonth.tsx`.
- **Datos:**
  - la tabla `listen_later` (`user_id`, `release_id`, `created_at`), distinta de «Para mañana» del boceto 2;
  - el diario sale de `ratings`. Hoy solo tiene `updated_at`, así que al repuntuar un disco se movería de mes: hace falta añadir una columna `first_rated_at` (migración pequeña);
  - el aviso, de `artist_follows` o de las notas altas, más una consulta semanal a Deezer.

## Esfuerzo, riesgos y qué necesito de ti
- **Esfuerzo:** M, unos 3-4 días.
- **Riesgos:**
  - El aviso del viernes necesita una tarea programada (cron de Vercel) y consultas a Deezer, sujetas a sus límites.
  - Con avisos push, hay que pedir el permiso en buen momento.
- **Necesito de ti:**
  - aprobar la tarea programada semanal (el plan gratuito de Vercel incluye crons diarios);
  - elegir A o B.
