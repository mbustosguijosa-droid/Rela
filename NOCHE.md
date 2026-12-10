# Lo que hice esta noche

Ocho cambios, cada uno en su propio commit, todos subidos a `main`. Vercel los publica solo.

## Lo que está hecho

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

## Lo que no pude hacer o probar

- **No pude oír el audio.** El servidor de prueba bloquea la web de audio de Deezer. Los botones aparecen y el quiz genera las preguntas de audio, pero no he escuchado ningún fragmento. Pruébalo en el móvil.
- **No probé nada que use la base de datos**: apuestas, avisos, importación, moderación e imágenes de perfil y de apuesta. Aquí no hay Supabase. Todo compila y las páginas responden, pero no he visto esas funciones funcionar de verdad.
- **No probé el envío real** de avisos push, correos ni la moderación, porque faltan las claves.
- **Avisos de seguridad del paquete (`npm audit`)**: `next` (moderado) y `ws` (alto, viene de Supabase realtime). Ya estaban antes de esta noche. No ejecuté el comando de actualización de Next que sugiere el build, porque no me lo pediste. Si quieres, lo revisamos juntos.

## Lo que tienes que hacer tú (en este orden)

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

## Pendiente y detalles

- Los iconos PNG antiguos (`app/apple-icon.png`, `app/icon1.png`) y el logo dentro de las imágenes que se comparten en redes todavía usan el logo anterior.
- Los textos nuevos aparecen en inglés en francés, portugués, italiano y alemán. Falta traducirlos.
- Los avisos al móvil y los correos están solo en español, porque aún no guardamos el idioma de cada persona. Idea: añadir una columna `lang` a `profiles`.
- El manifiesto de la app aún usa los colores del tema oscuro antiguo. Conviene pasarlo al color papel.

## Ideas nuevas

- **Escucha ciega**: suena un fragmento, puntúas sin saber de quién es y después se revela el artista. Encaja con los botones de 30 segundos.
- **Racha diaria**: puntuar una canción al día, con aviso push si estás a punto de perderla.
- **Resumen anual (tipo «Wrapped»)** hecho con tus notas, tus descubrimientos y tus apuestas, en una imagen para compartir. Ya tenemos lo necesario para generar imágenes.
- **Reseña resumida con Claude** en la página de cada disco: «lo que dice la comunidad», en dos frases.
- **Importar también de Spotify** cuando se active el modo producción.
- **Página pública de cada club** con su propia imagen para compartir.
- **Avisos por artista**: «sale disco nuevo de alguien que sigues», con push el mismo día.

## Sobre el nivel de esfuerzo alto

Yo no puedo cambiar mi propio nivel de esfuerzo. Lo eliges tú: en Claude Code con `/effort` o en los ajustes del modelo. Para noches como esta, con trabajo largo y sin nadie mirando, **sí te recomiendo el alto**: revisa mejor cada paso y se equivoca menos. Para cambios pequeños y rápidos, el normal basta y va más rápido.
