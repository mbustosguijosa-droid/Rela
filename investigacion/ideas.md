# Ideas de mejora para Rela

Fecha: 12 de diciembre de 2026. Se apoya en `competencia.md` y `auditoria.md`. Los códigos de hallazgo (U1, D1…) remiten a la auditoría.

**Criterio de prioridad:** primero lo que hace que la gente **puntúe más discos** y **comparta sus notas en Instagram y TikTok**. Después, lo que retiene y lo que pule. Ninguna idea trae de vuelta degradados, orbes, bento, cristal, ✓, flechas, hover que escala ni morado sobre negro.

Impacto y esfuerzo: 1 = mínimo, 5 = máximo.

## Tabla de ideas

| id | Idea | Impacto | Esfuerzo | Riesgo | Nota |
|---|---|---|---|---|---|
| I01 | **Tarjeta de story 1080×1920 con la estética de fanzine** (papel, tinta plana, sombra dura, cinta, Fraunces y una mono de verdad) en lugar de oscuro, desenfoque y degradado | 5 | 3 | bajo | D1. Es la pieza que más se ve fuera de Rela. La imagen OG ya marca el estilo |
| I02 | **Importar las notas de invitado** de `localStorage` a la cuenta al entrar por primera vez | 5 | 2 | medio | U2. Hay que fusionar con cuidado si ya existe una nota en la cuenta |
| I03 | En el móvil, **panel de nota justo después de la tracklist**, antes de las reseñas | 5 | 1 | bajo | U1. Es CSS: `display: contents` en `.col-main` y `order` |
| I04 | **Barra fija en el móvil mientras puntúas**: «7 de 14 · media 7,8 · Compartir» | 5 | 2 | bajo | U5 y M2. Meta cercana y compartir siempre a mano |
| I05 | **El momento final también al puntuar a medias**: el sello sale al completar el disco, pero también un «Compartir lo que llevas» a partir de 3 canciones | 4 | 1 | bajo | Hoy el pico solo llega con el 100 % |
| I06 | **Una tarjeta por defecto muy buena** y menos opciones: quitar «estilo» y dejar contenido y formato | 4 | 1 | bajo | U6. Menos decisiones, más compartir |
| I07 | **Formato «tracklist para TikTok»**: fondo liso de un color o pantalla verde, la lista con las notas y la zona de la cara libre | 4 | 2 | bajo | Es el formato «rating every song» |
| I08 | **Tier list del disco** (S/A/B/C/D) generada con tus notas, como tarjeta | 4 | 2 | bajo | Las tier lists son un formato nativo de TikTok |
| I09 | **Perfil con estadísticas arriba**: top 4, nota media, histograma, «tu tipo de oyente» y discos este año | 5 | 3 | medio | Hallazgo 1.5 de la auditoría. Al estilo Letterboxd |
| I10 | **Tarjeta para compartir el perfil**: «Mi oído en Rela», con top 4, media, etiqueta y QR o handle | 4 | 2 | bajo | Para la bio y las stories |
| I11 | **«Mi 2026 en Rela»** (resumen anual): 6-8 tarjetas tipo Wrapped con tus datos | 5 | 4 | medio | Es diciembre. Pide decidir fechas y textos |
| I12 | **Etiqueta de tipo de oyente** («Exigente», «Cazador de culto», «Fan de los singles»…) calculada con las notas | 4 | 2 | bajo | Ya existen insignias en el perfil: se pueden reutilizar como etiqueta grande |
| I13 | **Listas** («Mis 10 de 2026», «Discografía de X ordenada») con su tarjeta | 4 | 4 | medio | Requiere tabla nueva en Supabase |
| I14 | **Diario**: fecha en cada nota y una vista «Este mes he puntuado…» | 3 | 3 | bajo | Ya existe `updated_at`; falta presentarlo |
| I15 | **Media de la comunidad por canción** al lado de la tuya, después de puntuar | 4 | 3 | medio | Ver si coincides con la gente invita a puntuar más |
| I16 | **«Por escuchar»**: guardar un disco para luego | 3 | 3 | bajo | Engancha con «Novedades» y con los viernes |
| I17 | **Viernes de estrenos**: aviso con los discos nuevos de los artistas que sigues | 4 | 3 | medio | Ya existen push (`lib/push.ts`) y seguir artistas |
| I18 | **Rankings «Lo mejor de 2026 en Rela»** por género o año | 3 | 3 | medio | Necesita volumen de notas para no quedar vacío |
| I19 | **Nota rápida del disco sin puntuar canciones** («Solo la nota»), visible en la cabecera del disco | 3 | 2 | medio | U3. Riesgo: que se diluya la seña de identidad canción a canción |
| I20 | **Enlace de story con «?de=handle»** también en la imagen: el código o la URL corta impresa en la tarjeta | 3 | 1 | bajo | Que quien vea la story sepa dónde ir |
| I21 | **Quitar los últimos ✓ y flechas** de `lib/i18n.ts` y los componentes | 2 | 1 | bajo | D2. Coherencia con la limpieza anterior |
| I22 | **Corregir la etiqueta «OÍDOS» en `/apuestas`** | 1 | 1 | bajo | U8 |
| I23 | **Ocultar al público los avisos técnicos** de SQL o claves (dejarlos en `/estado`) | 2 | 1 | bajo | U9 |
| I24 | **Esconder la pista de teclado del quiz** en pantallas táctiles | 1 | 1 | bajo | U10. Con `@media (hover: none)` |
| I25 | **Esqueleto de carga propio para el disco** (cabecera y tracklist) | 2 | 1 | bajo | V4. `app/album/[id]/loading.tsx` |
| I26 | **Atrapar el foco en la ventana de compartir** y devolverlo al cerrar, y `aria-label` en el canvas | 2 | 1 | bajo | A5 y A7 |
| I27 | **Rutas que faltan en el sitemap** (`/jugar`, `/gemelos`, `/frecuencias`, `/pasaporte`) | 1 | 1 | bajo | S2 |
| I28 | **Imagen OG del perfil** (`/u/[handle]`) con top 4 y media | 3 | 2 | bajo | S3. Para cuando alguien pone su perfil en la bio |
| I29 | **Menos juegos en el inicio**: AUX Battle y «Más juegos» | 2 | 1 | bajo | Sección 9 de la auditoría. Deja sitio a «Novedades» y «De culto» |
| I30 | **Marcas suaves en las barras vacías** (en táctil, sin hover) para que se entienda que todas se tocan | 2 | 1 | bajo | U4 |
| I31 | **Ocultar los órdenes de reseñas** hasta que haya 3 o más reseñas | 1 | 1 | bajo | Sección 9 de la auditoría |
| I32 | **Contraste de los grises pequeños** (texto de 10-12 px) y de la estrella sin marcar | 2 | 1 | bajo | A3 y A4 |
| I33 | **Quitar el fundido del logo del pie** y el degradado del azulejo de `/entrar` | 1 | 1 | bajo | D3 y D8 |
| I34 | **«Reto del disco» entre amigos**: puntúa el mismo disco que yo y comparamos curvas | 4 | 3 | medio | Social y viral. Reutiliza la compatibilidad del perfil |
| I35 | **«Disco contra disco»**: comparar dos discos del mismo artista por media y curva, con tarjeta | 3 | 3 | bajo | Formato TikTok «album battle» |
| I36 | **Vídeo corto exportable** (las notas apareciendo canción a canción, MP4 de 10-15 s) | 4 | 5 | alto | WebCodecs o MediaRecorder sobre el canvas. Compatibilidad irregular en iOS |
| I37 | **Nota de la crítica al lado** (como AOTY) | 2 | 4 | alto | Derechos y fuentes. Solo si el dueño lo quiere |

---

## A) Mejoras pequeñas y seguras para implementar esta noche

Todas se pueden hacer en el código que ya existe, sin cambiar el stack, sin claves, sin servicios de pago y sin tocar la identidad visual. Van de más impacto y menos esfuerzo a menos.

1. **Panel de nota justo después de la tracklist en el móvil** (I03 · U1)
   - En `≤900px`, hacer que `.col-main` sea `display: contents` y ordenar: tracklist → `.col-side` → reseñas. También se puede sacar `children` de `col-main` y pintarlo después del `aside`.
   - Comprobar que `.my` deja de ser `sticky` en el móvil.
   - Archivos: `app/globals.css` (líneas ~97-98, 120 y 934), quizá `components/TrackRater.tsx` (líneas 88-131).
2. **Barra fija de progreso y media en el móvil mientras puntúas** (I04 + I05)
   - Una franja fija encima de la barra de pestañas: «7 de 14 · 7,8 · Compartir».
   - Sale con al menos 1 nota y se oculta cuando el panel «Tu nota» está a la vista (IntersectionObserver).
   - «Compartir» abre la `ShareRating` que ya existe.
   - Sin animaciones de escala. Sombra dura y tinta plana.
   - Archivos: `components/TrackRater.tsx`, `app/globals.css` o `app/styles/cajas.css`, `lib/i18n.ts` (más los otros idiomas: `i18n-de/fr/it/pt.ts`).
3. **Importar las notas de invitado al entrar** (I02)
   - Al cargar un disco con sesión, si hay `rela:rating:<id>` en `localStorage` y la cuenta **no** tiene nota para ese disco, se guarda con `saveRating` y se borra la clave.
   - Versión mínima: solo en el disco que se abre.
   - Versión mejor: un componente cliente en el layout que, con sesión, recorre las claves `rela:rating:*`, las sube una vez y avisa con un toast («Hemos pasado 3 discos a tu perfil»).
   - Nunca sobrescribir una nota que ya existe en la cuenta.
   - Archivos: `components/TrackRater.tsx` (líneas 53-61), `app/actions.ts` (`saveRating`), quizá un `components/ImportLocal.tsx` nuevo y `app/layout.tsx`, y `app/cookies/page.tsx`, para mencionar el uso.
4. **La tarjeta de story con la estética de Rela** (I01, versión mínima, sin cambiar la composición)
   - Cambiar solo la paleta y los acabados del canvas:
     - fondo de papel `#f2ecdf` con grano, o tinta `#15120f` en «noche», sin portada desenfocada;
     - portada con borde de tinta y **sombra dura** desplazada, sin `shadowBlur`;
     - barras de tinta plana sin `createLinearGradient`;
     - esquinas rectas o de 2-4 px;
     - una **mono de verdad** para las cifras (la de la web);
     - un trozo de cinta sobre la portada.
   - Reducir los estilos a «Papel» y «Noche».
   - Archivos: `components/ShareRating.tsx` (líneas 187, 217-221, 247-256, 271-272, 290, 305, 314…), `components/ShareTop.tsx`, `lib/brand.ts` (`drawLogoTile`), y `lib/og.tsx` como referencia de colores.
   - El rediseño completo va en la lista B (B1).
5. **Menos opciones al compartir** (I06 · U6)
   - Quitar el grupo «Estilo», o dejar solo «Papel / Noche».
   - Por defecto, story y «Todas las canciones».
   - Mover «Descargar» y «Copiar enlace» a una fila secundaria.
   - Archivos: `components/ShareRating.tsx` (líneas 400-417), `lib/i18n.ts`.
6. **Quitar los últimos ✓ y flechas** (I21 · D2)
   - «✓ Guardado» → «Guardado en tu perfil».
   - «✓ Siguiendo» → «Siguiendo».
   - «Spotify ↗» → «Spotify» (con subrayado de rotulador, como el resto de enlaces).
   - «← Inicio» → «Volver al inicio».
   - «… →» en las cabeceras del perfil → texto solo.
   - Revisar también el sello de `.rate-done`, que dibuja una ✓ dentro del círculo: sustituirla por la nota o por un «★».
   - Archivos: `lib/i18n.ts` y los 4 idiomas, `components/TrackRater.tsx:126,144,154-156`, `app/not-found.tsx`, `app/u/[handle]/page.tsx`, `app/quiz/[id]/page.tsx`, `app/pro/page.tsx`.
7. **Marcas suaves en las barras vacías en táctil** (I30 · U4)
   - Con `@media (hover: none)`, mostrar en cada barra vacía la rayita del 5 y los números 1 y 10 muy tenues, para que se entienda que todas se tocan.
   - Archivos: `app/globals.css` (líneas ~920-922 y 2268-2270), `components/ScoreStrip.tsx`.
8. **Accesibilidad de la ventana de compartir y de la barra** (I26 + A1)
   - Atrapar el foco en `.modal` y devolverlo al botón que la abrió.
   - `role="img"` y `aria-label` en el canvas con el resumen.
   - `aria-valuetext` vacío: «Sin nota. Usa las flechas para puntuar».
   - Archivos: `components/ShareRating.tsx`, `components/ScoreStrip.tsx`, `lib/i18n.ts`.
9. **Esqueleto de carga propio del disco** (I25)
   - Cabecera (portada y título) y 8 filas de tracklist con la barra vacía.
   - Archivos: `app/album/[id]/loading.tsx` (nuevo), `app/globals.css` (reutilizar `.sk`).
10. **Avisos técnicos fuera de la vista del público** (I23 · U9)
    - Las cadenas `setup`, `sql00X` y `off` solo se muestran si `process.env.NODE_ENV !== "production"` o en `/estado`.
    - En producción, el `GameEmpty` se queda con el texto amable.
    - Archivos: `components/GameEmpty.tsx`, `app/oidos/page.tsx`, `app/apuestas/page.tsx`, `components/ProfileMusic.tsx` o `MusicSettings.tsx`, `lib/i18n.ts`.
11. **Arreglos menores de una línea:**
    - Etiqueta de `/apuestas`: usar «Apuestas» o «Juegos de oído» en vez de `t.early.nav` (I22).
    - Ocultar `.aux-keys` con `@media (hover: none)` (I24).
    - Añadir `/jugar`, `/gemelos`, `/frecuencias` y `/pasaporte` al sitemap (I27).
    - Ocultar los órdenes de reseñas cuando hay menos de 3 (I31).
    - Archivos: `app/apuestas/page.tsx:28`, `app/styles/juegos.css`, `app/sitemap.ts:11`, `app/album/[id]/page.tsx`.
12. **Contraste de grises pequeños y de la estrella sin marcar** (I32)
    - Medir `--muted` sobre `--bg` en papel y en noche, y subirlo a 4,5:1 si no llega.
    - La estrella sin marcar, al menos 3:1.
    - Archivos: `app/globals.css` (variables de `:root`, `.paper` y `.noche`), `app/styles/personalidad.css`.

> Para revisar luego (Encargo 2): en todas, comprobar el móvil a 390 px, el modo «Noche», los 5 idiomas de `lib/i18n*.ts`, que no reaparezca ningún rasgo prohibido y que axe siga a 0.

---

## B) Ideas grandes para bocetar (no se implementan esta noche)

### B1. Tarjeta «Mi nota» para stories (1080×1920), la de verdad

**En una frase:** una tarjeta vertical que se reconozca como «de Rela» de un vistazo y que la gente quiera subir a stories o usar de fondo en un TikTok.

**Problema que resuelve.** Hoy la tarjeta tiene la estética antigua (D1), demasiadas opciones (U6) y no está pensada para la interfaz de Instagram ni para vídeo. Es el principal canal para conseguir gente nueva y se desaprovecha.

**Cómo lo hace la competencia.**
- Letterboxd pone «Compartir en Instagram Stories» en el menú principal, con una tarjeta fija y reconocible.
- Spotify hace una tarjeta por dato, con colores de la portada y un enlace que se convierte en «sticker».
- En TikTok, el formato «rating every song» es la tracklist con la nota de cada canción y la media con decimales.

**Flujo:**
1. Terminas de puntuar, o tocas «Compartir» en la barra fija.
2. Se abre una hoja con la tarjeta grande y **un** botón principal: «Subir a stories». En el móvil abre la hoja del sistema con la imagen; si no se puede, la descarga y te dice «ya está en tu galería».
3. Debajo, solo un selector de 3 diseños: «Tracklist», «Nota grande» y «Curva». Más un interruptor «Papel / Noche».
4. Un toque a «Copiar enlace», para pegarlo como sticker de enlace en Instagram.

**Composición** (zonas seguras: 250 px libres arriba y 300 abajo, por la interfaz de Instagram y TikTok):
- Arriba: una cinta con «RELA · MI NOTA» en mono y la fecha.
- La portada con borde de tinta, sombra dura y cinta en una esquina.
- El título en Fraunces y el artista.
- **La nota enorme** en mono con un decimal y «/10» pequeño, como un sello de tinta.
- La tracklist, con la nota de cada canción como una barrita de 10 segmentos (la misma de la web), ★ en la favorita y una marca de «la peor».
- Abajo: avatar, @usuario y «rela-pink.vercel.app/album/…» impreso. Sin código QR, que en una story no se escanea.

**Pantallas, componentes y datos que cambiarían.** `components/ShareRating.tsx` (rehecho), `lib/brand.ts`, `lib/i18n*.ts` y la fuente mono cargada en el canvas. No hay datos nuevos.

**Esfuerzo:** M. **Riesgos:** que los textos largos (títulos de 3 líneas, discos de 25 canciones) rompan la composición; que la fuente no cargue antes de dibujar; Safari iOS y `canShare` con archivos.

**Qué necesitaría del dueño:** aprobar el boceto y decidir si se imprime la URL (hace falta un dominio definitivo y corto).

**Variantes A/B:**
- **A «Ficha de fanzine»:** papel, portada pegada con cinta y la tracklist como una lista mecanografiada.
- **B «Póster de concierto»:** fondo de un color plano de risografía sacado de la portada, título enorme y la nota como un sello en rojo.

Medir cuál se comparte más con `posthog`, que ya está instalado.

### B2. Perfil con estadísticas («Tu oído»)

**En una frase:** que el perfil diga quién eres como oyente en la primera pantalla, y que se pueda compartir.

**Problema que resuelve.** El perfil actual tiene muchos bloques en un orden que no ayuda (auditoría §1.5). La identidad (top 4) y las estadísticas quedan abajo. No hay nada que dé ganas de enseñarlo.

**Cómo lo hace la competencia.**
- Letterboxd pone las cuatro favoritas arriba y el histograma de notas al lado.
- El Pro de Musicboard ofrece estadísticas de géneros y de volumen por mes y año.
- AOTY muestra la tendencia de tu nota media.
- Spotify te pone una etiqueta de identidad.

**Flujo:**
1. Entras en `/u/handle`.
2. Primera pantalla: avatar y nombre, **etiqueta de oyente** grande («Cazador de culto», sacada de las insignias que ya existen) y **top 4**.
3. Una fila de 4 cifras: discos, nota media, canciones puntuadas y «% underground».
4. «Cómo puntúa» (el histograma que ya existe) y «Lo que más puntúa» (artistas y géneros) suben arriba.
5. Botón «Compartir mi oído», que genera una tarjeta 1080×1920.
6. Después, en pestañas: Estante · Reseñas · Oídos · Pasaporte · Música. Se acaba el scroll infinito de secciones.

**Pantallas, componentes y datos que cambiarían.**
- `app/u/[handle]/page.tsx` (reordenar y añadir pestañas).
- Un `components/ShareProfile.tsx` nuevo.
- `lib/i18n*.ts`.
- Datos: los géneros se pueden sacar de Deezer al cachear `releases`. Hay que ver si `releases` guarda el género (la ficha del disco lo muestra: «ELECTRO»).
- La OG del perfil (I28).

**Esfuerzo:** M. **Riesgos:** perfiles con pocas notas, que se ven pobres (hace falta un estado de «Puntúa 5 discos para ver tu oído»); el rendimiento de la página (V3).

**Qué necesitaría del dueño:** decidir qué estadísticas son gratis y cuáles Pro (en `/pro` ya se promete «Estadísticas de tu oído», marcado como PRONTO) y los nombres de las etiquetas de oyente.

**Variantes A/B:**
- **A «Ficha de socio»:** el perfil como un carné de club, con sellos.
- **B «Portada de fanzine»:** el perfil como la portada de un número, con tu top 4 como «los temas de este número».

### B3. «Mi 2026 en Rela» (resumen anual)

**En una frase:** un resumen de fin de año en 6-8 tarjetas verticales que se comparten una a una.

**Problema que resuelve.** No hay ningún momento del año que reúna a la comunidad ni que provoque compartir en masa. Estamos en diciembre.

**Cómo lo hace la competencia.** Spotify Wrapped: una tarjeta por dato, etiqueta de identidad, Listening Age, clubes y fiesta con amigos. Letterboxd tiene su Year in Review público y personal. AOTY, la lista de fin de año de la comunidad con imágenes para compartir.

**Flujo:**
1. Un aviso en el inicio: «Tu 2026 está listo».
2. Pantallas a pantalla completa que se pasan tocando:
   - discos puntuados;
   - tu disco del año;
   - la canción mejor puntuada;
   - tu nota media frente a la de Rela;
   - el artista más pequeño que descubriste («Oídos»);
   - tu gemelo de oído;
   - tu etiqueta de oyente.
3. Cada una con «Compartir esta».
4. Al final, «Tu top 10 del año», que se guarda como lista (si se hace B5).

**Pantallas, componentes y datos que cambiarían.** Una ruta `/2026` nueva y un componente de tarjetas que reutilice el motor de canvas de B1. Consultas agregadas sobre `ratings` y `track_ratings` por año. Quizá una vista materializada en Supabase.

**Esfuerzo:** L. **Riesgos:** llega tarde si no se lanza antes de Navidad; con pocos datos queda pobre (hace falta un mínimo, como Spotify con sus 30 canciones); rendimiento de las consultas.

**Qué necesitaría del dueño:** fecha de lanzamiento, el mínimo de discos, los textos y si es público o solo para ti.

**Variantes A/B:**
- **A:** tarjetas sueltas, como stories.
- **B:** un único póster largo «Mi año en discos» que se trocea en 3 stories.

### B4. Barra de puntuar «en directo» y momento final

**En una frase:** puntuar un disco en el móvil como un juego corto, con la meta siempre a la vista y el compartir en el pico.

**Problema que resuelve.** U1, U5 y M2: en el móvil no ves tu media mientras puntúas, el compartir está al final y el momento final solo llega con el 100 %.

**Cómo lo hace la competencia.** Letterboxd hace el registro en una hoja de dos toques. Los formatos de TikTok enseñan la nota de cada canción conforme cae y la media al final.

**Flujo:**
1. Abres el disco.
2. La barra fija enseña «0 de 14».
3. Cada nota actualiza la media con un pequeño salto, ya hecho con `.pop`.
4. Al llegar a la mitad: «¡Vas por la mitad! Media 7,6».
5. Al acabar, el sello actual y, **en el mismo sitio**, la vista previa de la story con «Subir a stories».
6. Opción «Saltar canciones»: marcar interludios como «sin nota» para que no bloqueen el 100 %.

**Pantallas, componentes y datos que cambiarían.** `components/TrackRater.tsx`, `components/ScoreStrip.tsx`, CSS. Datos: opcionalmente, guardar las «canciones saltadas».

**Esfuerzo:** S-M. **Riesgos:** taparle contenido a la barra de pestañas; demasiado movimiento (respetar `prefers-reduced-motion`).

**Qué necesitaría del dueño:** aprobar el texto de los hitos y si los interludios cuentan para la media.

**Variantes A/B:**
- **A:** una barra fija abajo.
- **B:** un «marcador» pegado a la cabecera del disco (portada pequeña y media) que se encoge al hacer scroll.

### B5. Listas

**En una frase:** rankings de discos con nombre («Mis 10 de 2026», «Daft Punk ordenado»), con su tarjeta.

**Problema que resuelve.** Falta el objeto social número uno de RYM, AOTY, Musicboard y Letterboxd. Las listas generan debate y búsquedas en Google.

**Cómo lo hace la competencia.**
- RYM tiene más de 819.000 listas.
- Letterboxd permite listas numeradas, con notas y clonables.
- AOTY tiene las listas de fin de año con imagen para compartir.

**Flujo:**
1. Desde un disco: «Añadir a una lista».
2. Crear una lista: título, si va numerada o no, y una descripción corta.
3. Ordenar arrastrando.
4. Compartir, en tarjeta 1080×1920 (cuadrícula de portadas numeradas) o con enlace.
5. «Discografía ordenada»: se genera sola con tus notas de un artista.

**Pantallas, componentes y datos que cambiarían.**
- Tablas `lists` y `list_items` en Supabase, con RLS.
- Rutas `/listas/[id]` y una pestaña en el perfil.
- Componentes `ListEditor` y `ShareList`.
- El sitemap.

**Esfuerzo:** L. **Riesgos:** la moderación de títulos; arrastrar y ordenar con accesibilidad (hacen falta botones de subir y bajar).

**Qué necesitaría del dueño:** aprobar la migración SQL y decidir si las listas son gratis.

**Variantes A/B:**
- **A:** listas libres.
- **B:** solo «plantillas» guiadas (Top 10 del año, Discografía ordenada, Discos para empezar con X), más fáciles y con más ganas de compartir.

### B6. Formatos para TikTok: tracklist con pantalla verde y tier list

**En una frase:** que quien graba un «rating every song» use Rela como fondo o como plantilla, sin editar nada.

**Problema que resuelve.** Los creadores ya hacen este contenido a mano o con generadores de pago como Mochion. Rela tiene los datos pero no el formato.

**Cómo lo hace la competencia.** Mochion genera vídeos MP4 de «album battle» y «track rating». TierMaker se usa como fondo con pantalla verde.

**Flujo:**
1. En la ventana de compartir: «Para vídeo».
2. Se elige entre:
   - **Tracklist**: fondo liso y la lista ocupando el 60 % de abajo, con la parte de arriba libre para la cara;
   - **Tier list**: S/A/B/C/D con las canciones colocadas según tu nota;
   - **Revelación**: una imagen por canción, para el modo foto o carrusel de TikTok.
3. Se descarga.

**Pantallas, componentes y datos que cambiarían.** Ampliar `ShareRating.tsx` o crear `ShareVideo.tsx`. No hay datos nuevos.

**Esfuerzo:** M (imágenes); L si se exporta vídeo (I36).

**Riesgos:**
- El vídeo en iOS (MediaRecorder sobre el canvas) es irregular.
- Los cortes de la tier list (¿qué nota es S?) pueden generar quejas: hay que permitir mover canciones.

**Qué necesitaría del dueño:** si se quiere entrar en vídeo y qué umbrales tiene la tier list.

**Variantes A/B:**
- **A:** solo imágenes (seguro).
- **B:** un MP4 de 10-15 s con las notas cayendo (más viral, pero más arriesgado).

### B7. Reto del disco entre amigos

**En una frase:** «Puntúa este disco y comparamos»: un enlace que invita a un amigo a puntuar el mismo disco y luego enseña las dos curvas juntas.

**Problema que resuelve.** Compartir hoy es de uno a muchos. Falta un motivo de uno a uno que traiga gente nueva y haga puntuar más.

**Cómo lo hace la competencia.**
- Spotify tiene Wrapped Party y Blend.
- Rela ya tiene «Gemelos de oído» y la compatibilidad del perfil, pero solo entre gente que ya está.

**Flujo:**
1. Después de puntuar: «Retar a un amigo».
2. Se genera un enlace `?reto=handle` y una tarjeta con tu curva y la del amigo en blanco.
3. El amigo puntúa, sin cuenta: se guarda en su navegador e I02 lo importa después.
4. Pantalla de resultado: las dos curvas superpuestas, la canción en la que más chocáis («vuestra discusión pendiente», que ya existe en Frecuencias) y el % de sintonía.
5. Se comparte el resultado.

**Pantallas, componentes y datos que cambiarían.** `TrackRater` (modo reto), una pantalla de resultado, la tarjeta y una tabla `challenges` sencilla, o hacerlo todo por URL. Avisos (`lib/push.ts`).

**Esfuerzo:** M-L. **Riesgos:** abuso o spam; la privacidad de enseñar notas (que solo se vean con el consentimiento de los dos).

**Qué necesitaría del dueño:** decidir si el invitado sin cuenta puede participar.

**Variantes A/B:**
- **A:** reto uno contra uno.
- **B:** un «disco del club» semanal, con todos los del club puntuando el mismo disco (reutiliza `ClubRoom`).

### B8. Diario y «Por escuchar»

**En una frase:** un historial con fechas («diciembre: 12 discos») y una cola de discos guardados para luego, conectada con los estrenos de los viernes.

**Problema que resuelve.** Falta hábito. Sin diario ni cola no hay razón para volver cada semana.

**Cómo lo hace la competencia.**
- El diario es lo central de Letterboxd, y Musicboard registra las escuchas con fecha.
- Letterboxd tiene Watchlist y RYM, lista de deseos.
- AOTY, el calendario de estrenos.

**Flujo:**
1. «Por escuchar» en cada disco (un icono de cinta).
2. Los viernes, un aviso: «3 discos de tu cola han salido o tus artistas han sacado disco».
3. En el perfil, la pestaña «Diario», con los discos agrupados por mes y la nota en el margen, como un cuaderno.
4. Una tarjeta mensual: «Mi diciembre en discos», que amplía el «Top del mes» que ya existe.

**Pantallas, componentes y datos que cambiarían.** Tabla `queue`, la pestaña del perfil, `lib/push.ts` y una tarea cron (ya existe `app/api/cron`).

**Esfuerzo:** M. **Riesgos:** que los avisos cansen (hacen falta preferencias, y ya existe `AlertSettings`).

**Qué necesitaría del dueño:** aprobar la migración y la frecuencia de los avisos.

**Variantes A/B:**
- **A:** la cola privada.
- **B:** la cola pública («Lo próximo que voy a escuchar»), que genera recomendaciones entre amigos.

### B9. La comunidad en cada canción

**En una frase:** después de puntuar, ver la media de Rela en cada canción y dónde te separas de la mayoría.

**Problema que resuelve.** Hoy solo hay media del disco, y en local sale vacía. AOTY y RYM enseñan las notas por canción. Ver «soy el único que le pone un 9 a Too Long» da ganas de escribir una reseña y de compartir.

**Cómo lo hace la competencia.** AOTY tiene las notas por canción de los usuarios y el «Top Songs». RYM, sus rankings de canciones.

**Flujo:**
1. Puntúas una canción.
2. Aparece al lado, en pequeño, «Rela: 7,9».
3. Al acabar, «Tu canción más a contracorriente» y una tarjeta «Opinión impopular» para compartir.

**Pantallas, componentes y datos que cambiarían.**
- Una vista o RPC en Supabase con la media por `release_id` y `track_index`.
- `TrackRater` y `ShareRating`.

**Esfuerzo:** M. **Riesgos:** con pocas notas, la media engaña (enseñarla solo con al menos 5 votos); el sesgo de ver la media **antes** de puntuar (enseñarla solo después).

**Qué necesitaría del dueño:** decidir el umbral mínimo y aprobar la vista SQL.

**Variantes A/B:**
- **A:** la media al lado de cada canción.
- **B:** solo el resumen final, «tu canción a contracorriente», que influye menos.

### B10. Inicio más corto y centrado en puntuar

**En una frase:** que la primera pantalla del móvil diga «busca un disco y puntúalo» y enseñe qué puntúa ahora la gente, y que los juegos bajen.

**Problema que resuelve.** D7 y la sección 9 de la auditoría. El inicio tiene hero, carrusel 3D, tres pasos, novedades, cuatro juegos grandes, disco de la semana, De culto y reseñas. Lo principal se diluye.

**Cómo lo hace la competencia.** Letterboxd y Musicboard abren con la actividad de los amigos y lo popular de la semana. AOTY, con los estrenos de la semana y su nota.

**Flujo:**
- Para un invitado: buscador, «Puntuado esta semana en Rela» (o Deezer si no hay datos) y una tira de «Novedades del viernes».
- Para un usuario con sesión: «Tus amigos acaban de puntuar», tu cola, De culto y una sola ficha de juego.

**Pantallas, componentes y datos que cambiarían.** `app/page.tsx`, `components/DiscCarousel.tsx`, `components/GameCards.tsx` y `FriendsNow`.

**Esfuerzo:** M. **Riesgos:** perder el «guau» visual del carrusel; un cambio grande de algo que ya está publicado.

**Qué necesitaría del dueño:** decidir si los juegos son el producto o un complemento.

**Variantes A/B:**
- **A:** dos inicios distintos (invitado y con sesión).
- **B:** un único inicio corto, con una pestaña «Juegos» separada.
