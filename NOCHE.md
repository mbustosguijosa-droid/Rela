# Modo noche (después de la segunda noche)

«Noche» ya no es el estudio oscuro antiguo, sino el mismo fanzine de papel en negro: cartulina negra (#15120f) con tinta clara (#f1e8d6). Hay tres opciones: **Auto**, que va por defecto y sigue el modo del móvil u ordenador, **Papel** y **Noche**.

Lo que he aplicado, según las guías de modo oscuro:
- Ni negro puro ni blanco puro, para que no deslumbre.
- Los colores de las notas, algo más suaves.
- Las sombras duras van en tinta clara, porque una sombra negra desaparece sobre fondo negro.
- Un grano de papel muy suave en el fondo.
- Las portadas brillan un 7 % menos.
- El menú lateral ya no es un panel crema a pantalla completa.

La intro 3D también tiene versión de noche: el estudio con la luz apagada y un flexo cálido sobre la mesa. Solo brillan las pantallas y la cabina.

---

# Lo que hice esta noche (segunda noche)

Tres encargos, todos subidos a `main`. Vercel los publica solo.

## 1. Frecuencias: un scroll de gente que puntúa como tú

Está en `/frecuencias`. También se llega desde el menú y desde el botón nuevo de `/gemelos`.

**Cómo funciona:**
- Cada página es una persona. Se ve:
  - vuestro % de sintonía;
  - los discos en los que coincidís;
  - **vuestra discusión pendiente**: el disco en el que más os separáis, con las dos notas;
  - su top 4;
  - su canción en bucle, que suena sola al llegar a su página si activas el sonido.
- Solo hay dos acciones: **reaccionar** («Mismo oído», «Buen gusto», «Choca») o **ver su perfil**. No se pueden mandar mensajes desde aquí.
- Si los dos os reaccionáis, sale **«¡Conexión!»** y a los dos os llega un aviso.

**Lo que cambié respecto a tu idea, y por qué:**
- **La baraja tiene un final: 12 personas al día, no un scroll infinito.** Los estudios sobre el scroll infinito (Lukoff 2021, Ruiz 2024) muestran que hace sentir que pierdes el control y luego deja mal sabor. Un final claro («Has escuchado todas las frecuencias de hoy») da ganas de volver mañana en vez de quemarte hoy.
- **La quinta persona es tu antípoda**, alguien que puntúa justo al revés que tú. Rompe la rutina y es donde más se descubre: es la idea de recompensa variable, pero sin trucos.
- **Cada persona entra por la música**, no por la foto: su canción en bucle y vuestra discusión pendiente. Así Rela no parece una app de citas, y la discusión pendiente da una excusa natural para entrar al perfil.
- **Reaccionar en vez de escribir** quita la presión de tener que decir algo. Como en las apps donde un gesto basta, recibir una reacción invita a devolverla.

Hay un límite de 60 reacciones por hora por persona, para frenar el spam.

## 2. La intro 3D pasa a ser un «estudio de papel»

Busqué intros 3D parecidas a la nuestra. Las que mejor funcionan no buscan el realismo: tienen un estilo propio que encaja con el resto de la web. La nuestra era un estudio realista y oscuro, y la web es de papel claro y tinta. Por eso la cambié:

- **El estudio parece dibujado**: sombreado plano en tres tonos, contorno de tinta en todos los objetos, colores de risografía (coral, amarillo, turquesa, lila) y el fondo color papel.
- **Animación «a dos»**, a 12 fotogramas por segundo, como en Spider-Verse o la animación clásica. El contorno «tiembla» un poco en cada fotograma, como un dibujo a mano.
- **Una entrada nueva**: la cámara empieza mirando desde arriba y baja hasta su sitio. Los objetos aparecen uno a uno con un pequeño rebote, y el cartel cae como un sello.
- **El texto de la intro** también es de papel: titular grueso con subrayado de rotulador coral, grano de papel encima y un botón de entrar con sombra dura que se hunde al pulsarlo.
- Con «reducir movimiento» activado en el sistema, la entrada se salta y la escena aparece quieta.

**Fallo arreglado:** en el móvil, la página medía 551 px de ancho en vez de 390. La mancha de pintura y las fundas de vinilo de la portada se salían por la derecha, así que el titular de la intro se cortaba y el botón de entrar quedaba fuera de la pantalla. Ahora mide 390.

## 3. La búsqueda: qué hace que una interfaz enganche y parezca bonita

Lo más importante que encontré, y dónde lo he aplicado:

| Hallazgo | Fuente | Dónde está en Rela |
|---|---|---|
| Decidimos si una web nos gusta en unos 50 ms. Gustan más las que se reconocen al instante y no están recargadas. | Lindgaard 2006, Tuch 2012 | Intro y portada con una sola estética coherente (papel y tinta) |
| Lo que se entiende sin esfuerzo nos parece más bonito («fluidez») y, a la vez, más fácil de usar. | Reber 2004 | Menos estilos mezclados; la intro ahora habla el mismo idioma que la web |
| Preferimos las curvas a los picos. | Bar y Neta 2006 | Botones redondeados, la curva del disco |
| Ver cuánto falta para terminar anima a terminar (efecto de meta cercana). | Hull 1932, Kivetz 2006 | **Nuevo:** barra «8 de 14 puntuadas» al puntuar un disco |
| Recordamos una experiencia por su mejor momento y por el final (regla del pico y el final). | Kahneman 1993 | **Nuevo:** al puntuar la última canción sale un sello «Disco puntuado entero», con tu nota final y un botón para compartir tu curva |
| Si algo responde en menos de 100 ms, parece que lo has hecho tú. | Nielsen, Card 1983 | **Nuevo:** la nota da un pequeño salto al cambiar y el móvil vibra un poco al cambiar de número |
| La sorpresa engancha más que la recompensa fija. | Skinner, Zeiler | La antípoda en Frecuencias |
| El scroll infinito y la reproducción automática hacen perder el control y dejan mal sabor. | Lukoff 2021, Ruiz 2024 | Por eso Frecuencias tiene final y el sonido se activa a mano |
| Animar «a dos» y con contorno da carácter y se percibe como hecho a mano. | Williams, *The Animator's Survival Kit*; estilo toon (NPR) | La intro nueva |

## Lo que no pude probar

- Todo lo que necesita la base de datos (reaccionar, la conexión, los avisos). Aquí no tengo Supabase, así que lo probé con datos de ejemplo.
- Que suene la canción en bucle (Deezer no responde desde aquí).
- Cómo va la intro con una tarjeta gráfica real. Aquí va por software y es muy lenta, así que no sirve de referencia. Échale un ojo en tu móvil.

## Lo que tienes que hacer tú

1. **Ejecutar `supabase/012_frecuencias.sql`** en el editor SQL de Supabase. Sin eso, Frecuencias se ve pero las reacciones fallan.
2. Abrir la web en el móvil y mirar la intro nueva. Si te parece muy lenta o el contorno muy grueso, dímelo y lo ajusto.

---

# Noche anterior

Ocho cambios, cada uno en su propio commit, todos subidos a `main`. Vercel los publica solo.

### Lo que está hecho

1. **Tarea diaria automática**: `app/api/cron/daily`, que se ejecuta cada día a las 04:17 UTC. Hace cuatro cosas:
   - cierra las apuestas que han llegado al objetivo o al plazo;
   - actualiza los fans de los artistas pequeños que alguien ha puntuado;
   - avisa cuando un artista que descubriste multiplica sus fans por 2, por 5 o por 10;
   - los lunes manda el resumen semanal por correo.
2. **Escuchar 30 segundos de cada canción** en la página del disco: el número de cada pista se convierte en un botón ▶. Además, el quiz incluye preguntas de audio: suena un fragmento y hay que adivinar la canción.
3. **Avisos fuera de Rela**:
   - avisos al móvil (Web Push), que se activan desde la página Avisos;
   - un resumen semanal por correo (Resend), que cada persona puede desactivar.
4. **Imágenes al compartir enlaces**, en estilo fanzine, para la portada, cada apuesta, cada perfil, cada quiz y cada disco.
5. **Analítica con PostHog**: anónima, sin cookies y sin grabar sesiones, así que no hace falta banner de cookies.
6. **Importar de Last.fm**: en Mi música, un botón trae tus 40 discos más escuchados, marcados como escuchados y sin nota.
7. **Moderación automática con Claude**: revisa cada reseña y respuesta justo después de publicarla. Si ve spam, odio, contenido sexual o datos personales:
   - oculta el texto;
   - lo deja en `/moderacion` con una nota que explica por qué;
   - desde ahí puedes restaurarlo.

   Las críticas duras a un disco se permiten.
8. **Buscadores**:
   - datos estructurados en discos y artistas, para que Google pueda mostrar la nota media;
   - `sitemap.xml` y `robots.txt`.

`/estado` ahora comprueba todas estas claves.

### Lo que no pude hacer o probar

- **No pude oír el audio.** El servidor de prueba bloquea la web de audio de Deezer. Los botones aparecen y el quiz genera las preguntas de audio, pero no he escuchado ningún fragmento. Pruébalo en el móvil.
- **No probé nada que use la base de datos**: apuestas, avisos, importación, moderación e imágenes de perfil y de apuesta. Aquí no hay Supabase. Todo compila y las páginas responden, pero no he visto esas funciones funcionar de verdad.
- **No probé el envío real** de avisos push, correos ni la moderación, porque faltan las claves.
- **Avisos de seguridad del paquete (`npm audit`)**: `next` (moderado) y `ws` (alto, viene de Supabase realtime). Ya estaban antes de esta noche. No ejecuté el comando de actualización de Next que sugiere el build, porque no me lo pediste. Si quieres, lo revisamos juntos.

### Lo que tienes que hacer tú (en este orden)

1. **Supabase → SQL Editor**: ejecuta, en orden, los archivos que falten. Pueden repetirse sin problema.
   - `006_avisos_y_moderacion.sql`
   - `007_planes_pro.sql`
   - `008_lo_escuche_primero.sql`
   - `009_apuestas_de_oido.sql`
   - `010_pasaporte_quiz_clubs.sql`
   - `011_noche.sql`
2. **Vercel → Settings → Environment Variables**. Pega cada clave directamente desde su servicio, nunca en el chat.
   - `SUPABASE_SERVICE_ROLE_KEY`: la necesitan la tarea diaria, los avisos y la moderación.
   - `CRON_SECRET`: cualquier texto largo y aleatorio. Sin él, las apuestas no se cierran solas.
   - Pagos: `STRIPE_*`, igual que antes.
   - Avisos al móvil, opcional: `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` y `NOTIFY_WEBHOOK_SECRET`.
     - Las dos claves VAPID se generan en tu ordenador con `npx web-push generate-vapid-keys`.
     - Después crea en Supabase un webhook (Database → Webhooks) sobre la tabla `notifications`, evento INSERT, que haga POST a `https://<tu-web>/api/notify` con la cabecera `x-webhook-secret` igual a `NOTIFY_WEBHOOK_SECRET`.
   - Correo, opcional: `RESEND_API_KEY` y `EMAIL_FROM` (por ejemplo `Rela <hola@tudominio.com>`, con el dominio verificado en Resend).
   - Analítica, opcional: `NEXT_PUBLIC_POSTHOG_KEY`. Pon también `NEXT_PUBLIC_POSTHOG_HOST` si tu proyecto no está en la región de la UE.
   - Moderación, opcional: `ANTHROPIC_API_KEY`.
     - Usa Claude Opus 5.5 con esfuerzo bajo.
     - Para que cueste mucho menos, añade `MODERATION_MODEL=claude-haiku-5-5`.
   - Opcional: `NEXT_PUBLIC_SITE_URL` cuando tengas dominio propio. Lo usan el mapa del sitio y los correos.
3. Haz Redeploy y abre `/estado` para comprobar que todo sale en verde.
4. Cuando tengas dominio, envía el mapa del sitio en Google Search Console: `https://<tu-web>/sitemap.xml`.

### Pendiente y detalles

- Los iconos PNG antiguos (`app/apple-icon.png`, `app/icon1.png`) y el logo dentro de las imágenes que se comparten en redes todavía usan el logo anterior.
- Los textos nuevos aparecen en inglés en francés, portugués, italiano y alemán. Falta traducirlos.
- Los avisos al móvil y los correos están solo en español, porque aún no guardamos el idioma de cada persona. Idea: añadir una columna `lang` a `profiles`.
- El manifiesto de la app aún usa los colores del tema oscuro antiguo. Conviene pasarlo al color papel.

### Ideas nuevas

- **Escucha ciega**: suena un fragmento, puntúas sin saber de quién es y después se revela el artista. Encaja con los botones de 30 segundos.
- **Racha diaria**: puntuar una canción al día, con aviso push si estás a punto de perderla.
- **Resumen anual (tipo «Wrapped»)** hecho con tus notas, tus descubrimientos y tus apuestas, en una imagen para compartir. Ya tenemos lo necesario para generar imágenes.
- **Reseña resumida con Claude** en la página de cada disco: «lo que dice la comunidad», en dos frases.
- **Importar también de Spotify** cuando se active el modo producción.
- **Página pública de cada club** con su propia imagen para compartir.
- **Avisos por artista**: «sale disco nuevo de alguien que sigues», con push el mismo día.

### Sobre el nivel de esfuerzo alto

Yo no puedo cambiar mi propio nivel de esfuerzo. Lo eliges tú: en Claude Code con `/effort` o en los ajustes del modelo. Para noches como esta, con trabajo largo y sin nadie mirando, **sí te recomiendo el alto**: revisa mejor cada paso y se equivoca menos. Para cambios pequeños y rápidos, el normal basta y va más rápido.