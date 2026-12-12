# Auditoría de Rela frente a la competencia

Fecha: 12 de diciembre de 2026. Base: las capturas de `capturas/antes/` (25 pantallas en escritorio y móvil), el código de la rama `mejoras-nocturnas-2026-12-12` y `investigacion/competencia.md`.

## Antes de leer: qué es entorno local y qué es un fallo real

En local no hay claves de Supabase, así que muchas pantallas salen vacías o como invitado. **No cuento como fallo:**
- «Las cuentas están en camino» en `/perfil`, `/entrar` y `/amigos` (`perfil-movil.jpg`, `entrar-movil.jpg`, `amigos-movil.jpg`).
- «Este juego aún no está enchufado» en `/oidos` y `/apuestas` (`oidos-movil.jpg`, `apuestas-escritorio.jpg`).
- «Aún no hay reseñas», «Nadie lo ha puntuado aún» y «El hueco de esta semana sigue libre» (`inicio-escritorio.jpg`, `album_302127-*.jpg`).
- Las portadas en blanco de la parte baja de `/buscar` y `/artista/27` (`buscar-movil.jpg`, `artista_27-movil.jpg`). Son imágenes con `loading="lazy"` que la captura de página completa no llega a cargar.
- **La barra de pestañas de abajo cortando el contenido a media página** en todas las capturas de móvil. Es un elemento `position: fixed` que sale «pegado» en una captura de página completa. En un móvil real está abajo. Aun así, conviene comprobar que nada importante queda tapado al final de la página: ver M3.

Cuando algo **sí** es un fallo real, aunque salga en una pantalla vacía, lo marco con **[real]**. Lo que solo se puede confirmar en producción va con **[comprobar en prod]**.

Gravedad: **A** = alta (afecta a puntuar o compartir), **M** = media, **B** = baja.

---

## 1. Lo más importante, en 6 puntos

1. **[real][A] La tarjeta para compartir no tiene la estética de Rela.** El canvas de `components/ShareRating.tsx` (líneas 218-221, 245-256 y 271-272) dibuja:
   - la portada desenfocada a pantalla completa (`blur(60px) saturate(1.4)`);
   - un fondo casi negro `#121016`, tinta lila `#f4f0f7` y un acento por defecto `#a77bff`;
   - barras con degradado (`createLinearGradient`) y esquinas muy redondeadas;
   - sombras difusas (`shadowBlur 40-60`);
   - una «mono» que en realidad es Figtree.

   Es justo la estética de «web hecha con IA» que se quitó de la web: morado sobre negro, degradado y cristal desenfocado. `components/ShareTop.tsx` (líneas 26-29) hace lo mismo con `#0e0b11`, desenfoque y degradado. Lo que más se ve fuera de Rela (la story) contradice lo que se ve dentro. La imagen OG (`app/api/og/route.tsx`, `lib/og.tsx`) sí es de papel y tinta con sombra dura, así que el camino ya está marcado.
2. **[real][A] En el móvil, «Tu nota» y «Compartir mi nota» quedan al final del todo, después de las reseñas** (`album_302127-movil.jpg`). En `app/globals.css`, la línea 98 pone `.col-side { order: -1 }` y la 934 lo devuelve a `order: 0`. Además, las reseñas van dentro de `.col-main`, así que el panel no puede quedar entre las canciones y las reseñas. Quien acaba de puntuar 14 canciones tiene que bajar más allá del debate para ver su media y compartirla. El sello de «disco completo» (`.rate-done` en `TrackRater.tsx`) lo arregla en parte, pero solo sale al puntuar **todas** las canciones.
3. **[real][A] Las notas de un invitado no pasan a su cuenta al registrarse.** `TrackRater.tsx` (líneas 53-61) guarda en `localStorage` (`rela:rating:<id>`) sin sesión, pero nada las sube al entrar: no hay ninguna otra lectura de esa clave en `app/` ni en `lib/`. Es la peor fuga posible: alguien puntúa 3 discos, crea su perfil y aparece vacío.
4. **[real][M] No hay listas, diario ni resumen anual.** Son las tres cosas que la competencia usa para que vuelvas y compartas (ver `competencia.md`, §7). Estamos en diciembre: es la temporada de Wrapped y de las listas de fin de año de AOTY.
5. **[real][M] El perfil no se entiende a la primera** (`app/u/[handle]/page.tsx`). El orden es:
   - cabecera;
   - 5 cifras;
   - **«Oídos»**, el primer bloque, aunque para la mayoría estará vacío;
   - pasaporte;
   - top del mes;
   - compatibilidad;
   - insignias;
   - música;
   - top 4;
   - artistas;
   - reseñas;
   - en común;
   - estante;
   - y, al final del todo, «Cómo puntúa» y «Tamaño de lo que escucha».

   Letterboxd y Musicboard ponen arriba las cuatro favoritas y el histograma. Aquí el top 4, que es la identidad, va en el puesto 9 y las estadísticas en el último.
6. **[real][M] Quedan restos de la estética que se quitó a propósito:**
   - **Flechas**: 29 en `app/` y `components/`, y 16 en `lib/i18n.ts`. Por ejemplo «← Inicio» en la 404, «← Daft Punk» en `/quiz/27`, «← Rela Music» en `/pro`, «Spotify ↗» y «Deezer ↗» en el panel de nota, y «… →» en las cabeceras de sección del perfil.
   - **✓**: en «✓ Guardado en tu perfil», «✓ Siguiendo», «✓ Enlace copiado» y «✓ Escuchado» (`TrackRater.tsx` línea 144, `lib/i18n.ts` líneas 287, 309, 311 y 355).
   - **Icono con degradado y sombra difusa** en la cabecera de `/entrar` y `/perfil` (`entrar-movil.jpg`). Es un azulejo naranja con brillo, muy de plantilla de app.
   - **El logo gigante del pie** sigue con un `mask-image: linear-gradient(...)` que lo funde a transparente (`app/globals.css` líneas 2330 y 2336). `personalidad.css` le quitó el punteado, pero el fundido sigue ahí.

---

## 2. Diseño visual

| # | Hallazgo | Dónde | Grav. |
|---|---|---|---|
| D1 | La tarjeta de compartir (story y post) usa la estética antigua: oscuro y lila, desenfoque, degradados y sombras suaves. Ver §1.1. | `components/ShareRating.tsx`, `components/ShareTop.tsx`, `components/ShareBet.tsx` (revisar) | A |
| D2 | Flechas y ✓ que quedaron. Ver §1.6. | `lib/i18n.ts`, `TrackRater.tsx:144,154-156`, `app/not-found.tsx`, `app/u/[handle]/page.tsx` | M |
| D3 | El azulejo del logo en `/entrar` lleva degradado y una sombra difusa naranja. No pega con la tinta plana. | `entrar-movil.jpg`, `perfil-movil.jpg` | M |
| D4 | El punto naranja fijo arriba a la derecha (≈ x 345, y 140 en el móvil) sale en casi todas las pantallas, a veces encima de un texto. En `amigos-movil.jpg` tapa la «y» de «…qué escuchan y compara». Parece una mancha de tinta, pero se lee como un «orbe» o como un fallo. | `amigos-movil.jpg`, `no-existe-movil.jpg`, `jugar-movil.jpg`. No es `PaintStain`, que solo está en el inicio: es una decoración global sin localizar, así que hay que buscar en `app/globals.css` el pseudo-elemento fijo con `border-radius: 50%` | M |
| D5 | El morado (#5b3df0 aprox.) se usa en muchos sitios: «#1» del carrusel, el «?» de «Tu nota», el contorno de la barra de puntuar activa, el número de sección «01», la sombra de las pestañas de juegos y el borde de «Disco de la semana». Con el naranja y los colores de cada juego hay demasiados acentos. No es morado sobre negro, pero quita fuerza al naranja de la marca. | `inicio-escritorio.jpg`, `album_302127-escritorio.jpg`, `apuestas-escritorio.jpg` | B |
| D6 | La cabecera del disco es floja para ser la pantalla clave. La nota media de la comunidad es un guion gris pequeño («— /10»). Cuando haya datos debería ser el número más grande de la página, con el histograma, como en AOTY y Letterboxd. Comprobar con datos. | `album_302127-escritorio.jpg` | M [comprobar en prod] |
| D7 | En el inicio hay demasiado antes de la acción principal, sobre todo en el móvil: hero, carrusel 3D, tres pasos y novedades. Lo de «Juega» repite `/jugar` entero, con las cuatro fichas grandes. | `inicio-movil.jpg` | B |
| D8 | El pie tiene el logo «Rela» gigante y fundido en todas las páginas. En el móvil ocupa ~280 px al final de cada pantalla y en la 404 es lo que más se ve. | todas las capturas | B |

## 3. Usabilidad y el flujo de puntuar

| # | Hallazgo | Dónde | Grav. |
|---|---|---|---|
| U1 | En el móvil, el panel «Tu nota» y «Compartir» va después de las reseñas. Ver §1.2. | `app/globals.css:98,934`, `TrackRater.tsx` | A |
| U2 | Las notas de invitado no se importan al crear la cuenta. Ver §1.3. | `TrackRater.tsx:53-61`, `app/auth/*`, `app/actions.ts` | A |
| U3 | No hay forma rápida de dar una nota al disco sin puntuar canciones (el «log» de Letterboxd). Existe el deslizador «Nota final», pero está en el panel lateral, lejos en el móvil, y no se ve como alternativa. | `album_302127-movil.jpg` | M |
| U4 | La barra de 10 segmentos es buena (toque, arrastre, teclado y vibración). El texto «Toca para puntuar» solo sale en la primera canción sin nota y en el resto aparece al pasar el ratón o con el foco (`app/globals.css:2269-2270`). Es intencionado, pero en táctil no hay hover, así que las demás se ven como cajas vacías: bastaría con una marca tenue en el 5 o con el número de nota en cada segmento al tocar. Falta la nota media de la comunidad por canción, para comparar después de puntuar. | `album_302127-*.jpg`, `components/ScoreStrip.tsx` | M |
| U5 | El progreso «0 de 14 puntuadas» está arriba y no se ve mientras bajas por la tracklist. Ayudaría que estuviera fijo en el móvil, con la media en directo. | `album_302127-movil.jpg` | M |
| U6 | La ventana de compartir tiene 3 grupos de opciones (contenido, formato y estilo) y 7 botones. Son 3×2×3 = 18 combinaciones antes de compartir. Lo normal en la competencia es **una** tarjeta buena por defecto y, como mucho, un cambio de fondo. | `ShareRating.tsx:400-417` | M |
| U7 | En el paso 3 de compartir pone «Compártelo en stories», pero en el móvil web `navigator.share` con archivos abre la hoja del sistema y no Instagram directamente. Está bien resuelto con el aviso (`t.share.tipMobile`). Solo hay que asegurarse de que el texto explique «guarda la imagen y súbela a tu story» cuando no se puede compartir el archivo. | `ShareRating.tsx:369-391` | B |
| U8 | En `/apuestas` la etiqueta de arriba dice **«OÍDOS»** en vez de «Apuestas». Usa `t.early.nav`. | `apuestas-escritorio.jpg`, `app/apuestas/page.tsx:28` | B [real] |
| U9 | Textos para el desarrollador que ve el público: «Falta ejecutar supabase/009_apuestas_de_oido.sql en Supabase», el aviso de `SUPABASE_SERVICE_ROLE_KEY`, etc. En producción salen si falta una migración. Deberían ir solo a la consola o a `/estado`. | `oidos-movil.jpg`, `apuestas-escritorio.jpg`, `lib/i18n.ts:100,121,362,387,393,416` | M [comprobar en prod] |
| U10 | En `/quiz/27`, en el móvil, sale «Juega con el teclado: 1, 2, 3 · R para repetir». No sirve en táctil. | `quiz_27-movil.jpg`, `components/Quiz.tsx:220` | B |
| U11 | En la cabecera, el botón de color de acento es un punto naranja sin texto. Tiene `aria-label`, pero visualmente no se entiende qué hace y compite con «Entrar». | `inicio-escritorio.jpg`, `components/AccentPicker.tsx` | B |
| U12 | El buscador del hero, el de la cabecera, el de «Juega», el de `/jugar` y el de `/oidos` tienen textos y comportamientos distintos («Busca un disco…», «Álbumes, singles o artistas», «Busca un artista…»). Hay que aclarar cuál busca qué. | `inicio-escritorio.jpg`, `jugar-movil.jpg` | B |

## 4. Móvil

| # | Hallazgo | Dónde | Grav. |
|---|---|---|---|
| M1 | Panel de nota al final. Ver U1. | | A |
| M2 | Las barras de puntuar en el móvil van debajo del título, a lo ancho. Está bien. Pero cada fila mide ~60 px y un disco de 14 canciones son ~850 px de scroll sin ver la media. Ver U5. | `album_302127-movil.jpg` | M |
| M3 | El pie reserva `78px + safe-area` para la barra de pestañas. Está bien hecho. Comprobar en un iPhone real que la ventana de compartir, el toast y el sello «disco completo» no quedan debajo de la barra. | `app/globals.css:2335` | B [comprobar en prod] |
| M4 | El carrusel de pestañas de juegos (JUGAR · AUX BATTLE · APUESTAS…) se corta por los lados sin indicar que se puede deslizar. En `oidos-movil.jpg` empieza en «ATTLE». | `jugar-movil.jpg`, `oidos-movil.jpg`, `components/EarsNav.tsx` | B |
| M5 | `/artista/27` en el móvil tiene una cuadrícula de 2 columnas con ~40 portadas más 16 «artistas de su nicho» en círculos grandes. Es una página de 7.900 px. Haría falta un «Ver más» o un carrusel horizontal. | `artista_27-movil.jpg` | B |

## 5. Velocidad

| # | Hallazgo | Dónde | Grav. |
|---|---|---|---|
| V1 | En la portada hay carrusel 3D de CDs, `Fan3D` y la intro con three.js (`components/Intro.tsx`, `scene3d.ts`, dependencia `three`). Hay que comprobar que three.js **solo** se carga con la intro (import dinámico) y no en el bundle del inicio. | `package.json`, `components/Intro.tsx` | M [comprobar con build] |
| V2 | Las portadas usan `<img>` directo, con `eslint-disable @next/next/no-img-element`, y desde el CDN de Deezer. Ventaja: no gastan optimización de Vercel. Inconveniente: no hay `width` ni `height` en muchas, lo que puede mover el diseño al cargar. Revisar el CLS de `/buscar` y del perfil. | `app/u/[handle]/page.tsx`, `components/Poster.tsx` | B |
| V3 | El perfil hace ~10 consultas en dos tandas, más `releasesByIds` y `getXp` en serie. Se podría paralelizar o meter en `Suspense` por secciones. | `app/u/[handle]/page.tsx:54-62` | B |
| V4 | Hay `loading.tsx` global con esqueleto de portadas. Está bien. Pero el álbum, la pantalla más importante, usa ese mismo esqueleto de cuadrícula y no uno de «cabecera + tracklist». | `app/loading.tsx`, falta `app/album/[id]/loading.tsx` | B |

## 6. Accesibilidad

Según el informe de la noche anterior, axe da 0 fallos automáticos en `/`, `/jugar`, `/quiz`, `/pro`, `/entrar` y las páginas legales. Lo que axe no ve:

| # | Hallazgo | Dónde | Grav. |
|---|---|---|---|
| A1 | `ScoreStrip` tiene `role="slider"` con teclado completo. Está muy bien. Pero cuando no hay nota no tiene `aria-valuenow` y el texto «Toca para puntuar» no menciona el teclado. Añadir al `aria-valuetext` vacío algo como «sin nota; flechas para puntuar». | `components/ScoreStrip.tsx:452` | B |
| A2 | En la tracklist, el número de canción se cambia por el botón de reproducir (`PreviewButton n={i+1}`). Quien usa lector de pantalla oye «Escuchar One More Time», pero se pierde el número. Comprobar que el `ol` lo anuncia. | `TrackRater.tsx:107` | B |
| A3 | La estrella de favorita es el carácter «★» dentro de un botón con `aria-pressed`. Está bien. En las capturas la gris sin marcar tiene poco contraste con el papel: calcular que pase 3:1 como componente de interfaz. | `album_302127-escritorio.jpg` | M |
| A4 | Hay textos pequeños de 10-12 px en gris: «Arrastra los discos», fechas en mono, «Destacadas: me gusta…», los pies de los juegos. Se encuentran 68 declaraciones `font-size` de 10-12 px en los CSS. Revisar el contraste del gris sobre papel (mínimo 4,5:1). | `inicio-escritorio.jpg`, `app/globals.css` | M |
| A5 | La ventana de compartir (`.modal`) cierra con Esc y tiene `aria-modal`. Pero no se ve que **atrape el foco** ni que lo devuelva al botón al cerrar. | `ShareRating.tsx:396-421` | M |
| A6 | Las animaciones de entrada de sección (`animation-timeline: view()`) están bien protegidas con `prefers-reduced-motion`. Se mantiene así. | `app/globals.css:2340-2347` | — |
| A7 | El canvas de la tarjeta no tiene texto alternativo. Si es solo una vista previa, añadir `aria-label` o `role="img"` con un resumen («Story con tu nota 8,4 de Discovery»). | `ShareRating.tsx:399` | B |

## 7. SEO y ser encontrable

| # | Hallazgo | Dónde | Grav. |
|---|---|---|---|
| S1 | Cada álbum tiene título, descripción y OG propios, con la nota de la persona si llega con `?de=`. Muy bien: es la mejor pieza de crecimiento que hay. | `app/album/[id]/page.tsx:19-31`, `app/api/og/route.tsx` | — |
| S2 | En el `sitemap` faltan `/jugar`, `/gemelos`, `/frecuencias` y `/pasaporte`. | `app/sitemap.ts:11` | B |
| S3 | El perfil público `/u/[handle]` no tiene imagen OG propia (no lleva `openGraph.images`). Si alguien pone su perfil en la bio de Instagram, la vista previa es la genérica. | `app/u/[handle]/page.tsx:37-41` | M |
| S4 | Hay `JsonLd`. Comprobar que el disco lleva `MusicAlbum` con `aggregateRating` cuando hay notas: da estrellas en Google. | `components/JsonLd.tsx` | B |

## 8. Funciones que faltan (frente a la competencia)

Por orden de impacto en «más discos puntuados» y «más notas compartidas»:

1. **Una tarjeta de stories con la estética de Rela** y como protagonista del momento final. Ver ideas.md, B1.
2. **Importar las notas de invitado** al crear la cuenta.
3. **Perfil con estadísticas arriba**: top 4, histograma, nota media, «lo que más puntúas» y la etiqueta de tipo de oyente. Además, una tarjeta para compartirlo.
4. **«Mi 2026 en Rela»** (resumen anual), ahora que es diciembre.
5. **Listas** (rankings de discos), con su tarjeta.
6. **Diario o historial con fechas** («puntuado el…»).
7. **Media de la comunidad por canción** en el disco, después de puntuar.
8. **Una cola de «por escuchar»**: lista de deseos o «Escucharé».
9. **Rankings por año y género** («Lo mejor de 2026 según Rela»).
10. **Formato para vídeo**: tarjeta de tracklist con fondo liso para pantalla verde y tier list.

## 9. Cosas que sobran o que se pueden recortar

- **Seis juegos a la vez** (AUX Battle, Apuestas, Oídos, Pasaporte, Gemelos y Frecuencias), más el quiz y los clubes. Para una web en beta son muchos frentes. En el inicio, «Juega» ocupa casi una pantalla entera en escritorio. Propuesta: en el inicio, solo AUX Battle y un enlace «Más juegos». Las fichas grandes, en `/jugar`.
- **El carrusel 3D de CDs y el abanico de portadas del hero** compiten entre sí y con el buscador. Uno de los dos sobra en el móvil.
- **Las opciones de la tarjeta para compartir** (U6). Menos combinaciones y una por defecto muy buena.
- **Los cuatro botones de orden de las reseñas** cuando aún no hay reseñas (`album_302127-*.jpg`). Se pueden ocultar hasta que haya al menos 3.
- **Los textos técnicos** de migraciones y claves de cara al público (U9).
- **El selector de idioma dos veces** (cabecera y pie) en todas las páginas.

## 10. Lo que Rela hace mejor que nadie (y hay que proteger)

- La **barra de 10 segmentos** para puntuar canción a canción con media automática. Es el formato de TikTok convertido en producto.
- El **momento final** (`.rate-done`), con sello y vibración: la regla del pico y el final, bien aplicada.
- La **imagen OG** de papel y tinta con la nota de la persona (`app/api/og`): es el estilo que debería tener la story.
- El **español nativo** y los textos cercanos: «Pagar nunca compra notas» en `/pro` es una gran frase de confianza.
- **De culto y Oídos**: una propuesta de descubrimiento que solo se parece al «Under the Radar» de AOTY.
- Las pantallas vacías **con dibujo y una acción clara** (`EmptyState`): están muy por encima de RYM, AOTY y Musicboard.
