# 00 · Dónde estamos (12 de diciembre de 2026)

> Lo he escrito después de leer el código, el README, los 64 commits y el informe de la otra sesión. También arranqué la app en local (puerto 3125) y la recorrí en móvil (390 px) como alguien que entra por primera vez.
> **Límite importante:** en local no hay `.env` ni claves de Supabase. Todo lo que pruebo es **el modo invitado**: el catálogo de Deezer funciona, pero no hay cuentas ni base de datos. Tampoco he podido abrir producción (`rela-pink.vercel.app`): la red de esta sesión no deja entrar en ese dominio. Así que no sé si en producción ya funcionan las cuentas. **Eso lo tiene que comprobar el dueño** (ver «Preguntas abiertas»).

## Qué es Rela, en una frase
Una web en español para **puntuar discos canción a canción**: cada tema lleva una nota del 1 al 10, la media del disco sale sola y el resultado se comparte como una tarjeta para stories. Alrededor hay una capa social (perfiles, amigos, mensajes, clubes) y juegos de oído.

## Qué funciona ya (lo he probado)

| Parte | Estado en local (invitado) | Notas |
|---|---|---|
| Catálogo (Deezer): novedades, lo más escuchado, búsqueda, discos, artistas | ✅ Funciona | La búsqueda «rosalia» devuelve artistas, álbumes, singles y EP. |
| Puntuar canción a canción con barra de 10 tramos y medios puntos | ✅ Funciona | Se guarda en el navegador si no hay cuenta. Puntuar los 15 temas de *LUX* lleva unos 30-40 s con el dedo. |
| «Disco puntuado entero» (sello + botón «Compartir mi curva») | ✅ Funciona | Es el mejor momento emocional de la app. |
| Tarjeta para compartir (story 9:16 o post 1:1; contenido: nota de cada canción, resumen o **curva del disco**; estilo color, oscuro o papel) | ⚠️ Funciona, con fallos | Ver «Problemas que afectan al marketing». |
| Imagen al compartir el enlace de un disco (Open Graph `/api/og`) | ✅ Bien hecha | Ya tiene la marca nueva (corchea-vinilo, papel). |
| AUX Battle (5 s de canción, 3 opciones, 10 rondas) | ✅ Se juega sin cuenta | La clasificación pide cuenta. En local no suena (el CDN de avances de Deezer está bloqueado en esta sesión); en producción debería sonar. |
| Apuestas de oído, Oídos, Pasaporte, Gemelos, Frecuencias, Clubes | ⏸ No se pueden probar | Sin base de datos muestran «Este juego aún no está enchufado» o piden entrar. Son pantallas cuidadas, pero hoy son escaparate. |
| Entrar / perfil / amigos / mensajes | ⏸ No se pueden probar | En local: «Las cuentas están en camino». |
| Pro y Artist Pro | ⏸ Sin cobro | Precios a la vista (Pro 24,99 €/año), pero no hay claves de Stripe en Vercel. |
| Intro 3D | ✅ Funciona | Bonita, pero pesa y retrasa ver el producto (ver más abajo). |
| Idiomas | ✅ | Español, inglés, alemán, francés, italiano y portugués. |
| Seguridad básica | ✅ | HSTS, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` y CSP `frame-ancestors`. `robots.txt` y `sitemap.xml` correctos. La 404 es propia. |
| Analítica | ❌ No hay | El código de PostHog está listo (sin cookies, persistencia en memoria), pero falta la clave en Vercel. **Hoy no se puede medir nada.** |

Historia del proyecto: el primer commit es del 16-nov-2026. Son 64 commits en menos de un mes y 13 migraciones SQL. Mucha funcionalidad en poco tiempo, todavía **sin ningún usuario real medido**.

## Problemas que afectan al marketing (por orden de gravedad)
1. **No hay analítica.** Sin ella, todo lo que se haga en redes es a ciegas. Es lo primero.
2. **La tarjeta de compartir no lleva la dirección de la web.** Termina en «¿Estás de acuerdo? Puntúalo en Rela», pero no dice dónde. Quien la ve en una story no puede encontrar Rela. Es la pieza que tiene que traer usuarios gratis.
3. **La tarjeta lleva la marca antigua.** Tiene el logo de cascos violeta en degradado y la letra Figtree (`lib/brand.ts`, `components/ShareRating.tsx`). La web y la imagen OG ya usan la corchea-vinilo, el papel y Fraunces/DM Mono. En la story, que es lo que más se va a ver, Rela parece otra marca.
4. **Sin cuenta, la tarjeta firma como «@rela».** Parece que la nota es de Rela y no de la persona.
5. **El botón «TikTok» del panel de compartir sale negro sobre negro** a 360 px: no se lee el texto (captura en `capturas/`). Es fácil de arreglar.
6. **Los juegos sociales necesitan base de datos y cuentas.** Si en producción aún no hay cuentas, la mitad de lo que se enseñaría en un anuncio no se puede usar.
7. **Las textos legales tienen huecos `[RELLENAR]`** (titular, NIF, domicilio, email, registro, región de Supabase) y falta decidir el desistimiento. Con eso no se puede abrir al público en España (LSSI art. 10).

## Para quién es
- **Núcleo:** gente de 16 a 30 años, hispanohablante, que ya discute de discos en TikTok, Instagram, X y Discord. Escucha álbumes enteros el día que salen (Bad Bunny, Rosalía, Quevedo, Mora, Bizarrap, rap español, indie) y tiene opiniones de tema en tema.
- **Segundo círculo:** «diggers», gente que presume de haber descubierto a un artista antes que nadie. Para ellos son «De culto», Oídos y las apuestas de XP.
- **Tercer círculo (más adelante):** artistas pequeños que quieren oyentes que les escuchen de verdad. Para ellos es Artist Pro.

## En qué se diferencia de la competencia

| | Rate Your Music | AOTY | Musicboard | Letterboxd (cine, el modelo) | **Rela** |
|---|---|---|---|---|---|
| Idioma y comunidad | Inglés, muy nicho y técnico | Inglés, críticos y usuarios | Inglés, app móvil | Multilingüe, pero la cultura es anglo | **Español primero** |
| Unidad de nota | El disco (y temas) | El disco (y temas) | El disco y las canciones | La película | **Canción a canción, y la media sale sola** |
| Lo que se comparte | Poco pensado para redes | Poco pensado para redes | Listas y reseñas | Reseñas y diario; viralidad en Gen Z ([Ypulse](https://www.ypulse.com/newsfeed/2024/03/06/letterboxd-successfully-used-virality-to-gain-a-huge-loyal-gen-z-userbase/)) | **Tarjeta story con la curva del disco** |
| Juego | No | No | No | No | **AUX Battle, apuestas de XP y ranking de descubridores** |
| Escala (dato público) | ~8,5 M visitas/mes según Similarweb (dic-2025, [fuente](https://www.similarweb.com/website/rateyourmusic.com/competitors)) | No encontré una cifra fiable | «496K+ usuarios» según su ficha de la tienda (sin fecha clara) | 17 M de miembros en 2024 ([Deadline vía Yahoo](https://au.lifestyle.yahoo.com/letterboxd-indie-cinema-secret-weapon-171115178.html)) | 0 usuarios medidos |

Lo que de verdad diferencia a Rela **no es** «otro Letterboxd de la música»: ya hay una docena de apps que se venden así (Record Club, Musicboard, Rate.fm, Factory.fm, Sleevd, Krate…; [búsqueda](https://www.producthunt.com/products/factory-fm)). Lo diferencial es:
1. **la curva del disco**: la nota tema a tema convertida en imagen;
2. **el español**;
3. **el juego** (AUX Battle).

Lo de «canción a canción» ya es una costumbre en TikTok. En 2023 se hizo viral la «clasificación matemática» de los discos de Taylor Swift: nota a cada canción y media del disco ([The Tab](https://thetab.com/2023/05/18/heres-the-taylor-swift-mathematical-album-ranking-all-over-your-tiktok-fully-explained)). Hoy hay herramientas de pago solo para hacer esos vídeos ([Mochion](https://www.mochion.com/review), 5,99 $/mes). Rela hace lo mismo gratis y con los datos ya puestos.

## Qué le falta para salir al público (resumen; el detalle está en `03-lanzamiento.md`)
1. Cuentas y base de datos funcionando en producción (hay que comprobarlo).
2. Analítica con los eventos clave.
3. Arreglar la tarjeta de compartir: dirección de la web, marca nueva y firma correcta.
4. Rellenar los textos legales y decidir el desistimiento; quitar la mención a la plataforma europea ODR, que cerró el 20-jul-2025 ([Reglamento (UE) 2024/3228](https://eur-lex.europa.eu/eli/reg/2024/3228/oj/eng)).
5. Un dominio propio, corto y fácil de decir en un vídeo. «rela-pink.vercel.app» no se recuerda.
6. Que alguien que entra sin cuenta pueda puntuar su primer disco en menos de 30 s (hoy pasa antes por una intro 3D).

## Preguntas abiertas para el dueño
- ¿Funcionan ya las cuentas (Supabase) en producción? Si no, ¿cuándo?
- ¿Qué dominio vas a usar?
- ¿Quieres poner la cara o la voz en los vídeos? Cambia mucho el plan: los vídeos con persona suelen funcionar mejor que las grabaciones de pantalla, aunque aquí no tengo un dato propio que lo demuestre.
- Términos: ¿la API de Deezer permite este uso (juego con avances de 30 s y un producto con planes de pago)? No he podido leer sus condiciones (`developers.deezer.com` está bloqueado en esta sesión). **Hay que revisarlo antes de invertir en publicidad.**
