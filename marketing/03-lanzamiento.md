# 03 · Plan de lanzamiento

> He aplicado la skill `checklist-lanzamiento-web` sobre el código de `main` (commit 6cd1730), con la app en local como invitado.
> **No he tocado código de la app:** la otra sesión está cambiándola en paralelo y no quería pisarla. Todo lo que hay que arreglar queda aquí como tarea.
> **Los textos legales son una base orientativa, no asesoramiento jurídico.** Como Rela va a cobrar (Pro), tiene contenido de usuarios y deja entrar a menores desde los 14 años, conviene que los revise un profesional antes de abrir.

## 1. Checklist para abrir al público

Estados: ✅ cumple · ⚠️ a medias o necesita revisión humana · ❌ no cumple · N/A no aplica.

### 1.1 Técnica
| Punto | Estado | Qué falta |
|---|---|---|
| **Dominio propio** | ❌ | Hoy es `rela-pink.vercel.app`: largo y difícil de decir en un vídeo. Comprar uno corto. Mi recomendación es `rela` + `.music`, `.fm`, `.club` o `.es`. **No he comprobado si están libres.** Configurar `NEXT_PUBLIC_SITE_URL` y la redirección 301 desde el `.vercel.app`. |
| Hosting (Vercel) | ✅ | Despliega solo desde `main`. Revisar los límites del plan cuando haya tráfico: imágenes por `/api/img` y `/api/og`. |
| **Cuentas y base de datos en producción** | ❓ | No lo he podido comprobar (producción bloqueada desde aquí). Hace falta: Supabase con las 13 migraciones, Google OAuth, SMTP propio (el de Supabase envía pocos correos por hora, como ya dice el README) y `Site URL` con el dominio nuevo. |
| Rendimiento | ⚠️ | Sin medir. No he podido pasar Lighthouse contra producción. Riesgos que veo: la intro 3D (three.js) en la primera visita y los JPEG de las portadas de Deezer. Medir LCP, INP y CLS en un móvil medio antes de anunciar nada. |
| Errores | ⚠️ | Hay 404 propia, pero **no hay `app/error.tsx` ni `global-error.tsx`** (página de error 500). Tampoco hay registro de errores en producción: activar al menos los *logs* de Vercel y revisarlos a diario la primera semana. |
| **Analítica** | ❌ | El código de PostHog está listo (`components/Analytics.tsx`: UE, sin cookies, persistencia en memoria), pero **no hay clave en Vercel**. Además hay que añadir los eventos de §1.4: hoy solo se registran páginas vistas y *autocapture*. |
| Secretos | ✅ | He buscado patrones de claves en todo el historial de git (`sk_live/test`, `sb_secret_`, `service_role`, `AKIA`, `BEGIN … KEY`, `phc_`) y no hay ninguna. `.env*` está en `.gitignore`. |
| Cabeceras de seguridad | ✅ | HSTS con *preload*, `nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy` y CSP `frame-ancestors 'none'`. |
| SEO básico | ✅ | Título y descripción, Open Graph por disco (`/api/og`, ya con la marca nueva), `robots.txt` y `sitemap.xml` coherentes. Privadas en `Disallow`. |
| Enlaces rotos, Core Web Vitals, accesibilidad | ⚠️ | No los he rastreado yo. La otra sesión dice que axe da 0 fallos en las pantallas principales (`INFORME-NOCHE.md`). Repetir sobre producción con el dominio final. |
| Fallo visual en compartir | ❌ | El botón «TikTok» del panel de compartir se ve negro sobre negro a 360 px (`capturas/`). |

### 1.2 Legal (skill `checklist-lanzamiento-web`, puntos 1-14)
| # | Punto | Estado | Archivo | Qué falta |
|---|---|---|---|---|
| 1 | Política de privacidad | ⚠️ | `app/privacidad/page.tsx` | Muy completa, pero con `[RELLENAR]`: responsable, NIF, domicilio, email de privacidad y **región del proyecto de Supabase**. Si Supabase está fuera de la UE, explicar la transferencia internacional. |
| 2 | Términos de uso | ⚠️ | `app/terminos/page.tsx` | `[RELLENAR]` del titular y del email. **Hay que quitar la remisión a la «plataforma europea de resolución de litigios en línea»: cerró el 20-jul-2025** ([Reglamento (UE) 2024/3228](https://eur-lex.europa.eu/eli/reg/2024/3228/oj/eng), [CMS](https://cms.law/en/int/legal-updates/the-odr-platform-is-closing-what-businesses-need-to-know)). |
| 3 | Aviso legal (LSSI art. 10) | ❌ | `app/aviso-legal/page.tsx` | Faltan titular, NIF, domicilio, email y registro: todo en `[RELLENAR]`. Sin esto no se debe abrir al público. |
| 4 | Política de cookies | ✅ | `app/cookies/page.tsx` | Coincide con lo medido: en la primera visita, **0 cookies, 0 claves en localStorage y 0 en sessionStorage**. El único tercero son las portadas del CDN de Deezer, y la política lo explica. |
| 5 | Banner de consentimiento | N/A ⚠️ | — | Solo hay almacenamiento técnico y PostHog configurado sin cookies ni almacenamiento, así que no hace falta banner. ⚠️ Que un abogado confirme que PostHog en memoria, con *autocapture*, no necesita consentimiento según la AEPD. Si hay dudas, se puede pedir consentimiento solo para la analítica. |
| 6 | Desistimiento (14 días) y contratación | ❌ | `app/terminos/page.tsx` | **Decisión pendiente del dueño.** Dos opciones: (a) devolver el 100 % si se pide en 14 días; (b) que el checkout pida **consentimiento expreso para empezar ya y aceptar perder el desistimiento** (contenido o servicio digital). Si se elige (b), hay que añadir esa casilla en el checkout de Stripe. Hasta que haya Stripe, el punto está bloqueado. |
| 7 | Consentimiento en formularios | ✅ | `components/LoginForm.tsx` | Casilla de términos y privacidad obligatoria y sin marcar (commit 66d2f86). Si algún día hay *newsletter*, con su propia casilla. |
| 8 | Minimización de datos | ⚠️ | — | No lo he podido revisar con cuentas. Comprobar que el perfil solo pide lo necesario. |
| 9 | Analítica respetuosa | ✅ en diseño / ❌ instalada | `components/Analytics.tsx` | Ver la fila de analítica en §1.1. |
| 10 | Contenido de terceros | ✅ | `app/styles/fonts.css` | Tipografías alojadas en Rela; sin vídeos, mapas ni píxeles incrustados. **No meter el píxel de Meta ni el de TikTok sin banner de consentimiento** si un día hay anuncios. |
| 11 | Reseñas o testimonios falsos | ✅ | — | No hay ninguno. **Regla para marketing:** nada de «X personas ya usan Rela» ni de testimonios hasta que existan y se puedan demostrar. |
| 12 | Afirmaciones sin pruebas | ⚠️ | `components/ProPlans.tsx` / i18n | «Rela es gratis y lo seguirá siendo» es una promesa a futuro: que el dueño la mantenga a sabiendas o la suavice. En los vídeos he evitado «sin anuncios», porque «Nunca verás anuncios» es una ventaja de Pro. |
| 13 | Derechos de imágenes y APIs | ⚠️ | `lib/deezer.ts` | **Revisar las condiciones de la API de Deezer**: uso con planes de pago, avances de 30 s en un juego y atribución. No las he podido leer (`developers.deezer.com` está bloqueado aquí). Las portadas son de los sellos: se pueden mostrar dentro del producto, pero en **anuncios de pago** lo prudente es no poner portadas de discos ajenos como reclamo principal, o consultarlo. |
| 14 | Otras leyes | ⚠️ | — | **Juego (Ley 13/2011):** las apuestas son solo con XP, que no se compra ni se canjea, y está bien explicado. Aun así, evitar la palabra «apuesta» en publicidad, porque hay menores en el público. **Menores:** 14 años en España (LOPDGDD art. 7), ✅ en los términos. **DSA:** hay botón de denuncia y panel de moderación; falta un **punto de contacto** (email) publicado. **Influencers:** las colaboraciones pagadas deben ir marcadas como publicidad. |

**Datos que tiene que dar el dueño (todos los `[RELLENAR]`):**
- nombre o razón social;
- NIF;
- domicilio;
- email de contacto;
- email de privacidad;
- datos registrales («no aplica» si es persona física);
- región del proyecto de Supabase;
- decisión sobre el desistimiento.

### 1.3 Producto
| Punto | Estado | Qué falta |
|---|---|---|
| Lo que ve alguien sin cuenta | ⚠️ | Puede buscar, puntuar (se guarda en el navegador), compartir la tarjeta y jugar a AUX Battle. **Bien.** Pero la mitad de los juegos le dice «aún no está enchufado» o «entra». En producción, comprobar que esos mensajes no salen. |
| Onboarding | ⚠️ | No hay recorrido de primera vez. Hay una intro 3D y un «Cómo funciona» en tres pasos. Propuesta: quien llega desde un vídeo aterriza en **un disco listo para puntuar** (el del vídeo), sin intro; y al terminar, «guárdalo en tu perfil» → crear cuenta. |
| De invitado a cuenta | ⚠️ | Hay que comprobar que las notas guardadas en el navegador **pasan a la cuenta** al registrarse. Si se pierden, se pierde al usuario. No lo he podido probar. |
| Estados vacíos | ✅ | Están cuidados («Nadie lo ha puntuado aún: sé la primera persona»). Con pocos usuarios se verán mucho: está bien que inviten a actuar. |
| Tarjeta de compartir | ❌ | Dirección de la web, marca nueva y firma sin «@rela» (ver `01-que-promocionar.md` §4). |
| Motivo para volver mañana | ⚠️ | Novedades, Frecuencias (12 personas al día) y avisos push. Sin cuentas no hay ningún motivo. **Es la pregunta clave del lanzamiento** (ver `04-impacto.md`). |

### 1.4 Medición: eventos que hay que registrar desde el primer día
Con `track()` de `components/Analytics.tsx`. Nombres en minúscula y con guion bajo.

| Evento | Cuándo | Propiedades |
|---|---|---|
| `landing` | Primera página de la sesión | `utm_source`, `utm_campaign`, `pagina` |
| `disco_abierto` | Se abre `/album/[id]` | `id`, `origen` |
| `primera_nota` | Primera canción puntuada de la sesión | `id` |
| `disco_completado` | Sale «Disco puntuado entero» | `id`, `n_temas`, `nota` |
| `compartir_abierto` | Se abre el panel de compartir | `contenido`, `formato`, `estilo` |
| `compartir_hecho` | Pulsa compartir, descargar o copiar | `destino` (`instagram`, `tiktok`, `whatsapp`, `descarga`, `enlace`) |
| `llegada_compartida` | Se entra con `?de=handle` (el enlace de la tarjeta) | `de` |
| `registro` | Cuenta creada | `metodo`, `notas_previas` |
| `aux_empezado` / `aux_terminado` | AUX Battle | `artista`, `aciertos` |
| `reto_enviado` | «Retar a alguien» | `juego` |
| `vuelta` | Sesión de un usuario registrado que no es la del día del registro | `dias_desde_registro` |

**Embudo principal:** `landing` → `disco_abierto` → `primera_nota` → `disco_completado` → `compartir_hecho` → `registro` → `vuelta` (D1, D7, D30).

**Bucle viral:** `compartir_hecho` → `llegada_compartida` → `primera_nota`.

## 2. Estrategia por fases

### Fase 0 · Preparar (1-2 semanas, sin publicar nada)
- **Objetivo:** que todo lo de §1 marcado ❌ quede en ✅.
- **Acciones:** dominio, cuentas en producción, analítica con eventos, tarjeta arreglada, textos legales rellenos, abrir los perfiles en redes (sin publicar) y grabar 8-10 vídeos en bloque.
- **Para pasar a la fase 1:** una persona que no conoce Rela entra desde un enlace, puntúa un disco, comparte la tarjeta y crea cuenta **sin ayuda** (probarlo con 3 personas mirando por encima del hombro).

### Fase 1 · Beta cerrada (2-3 semanas, 30-100 personas)
- **Objetivo:** saber si la gente **vuelve**. No crecer.
- **Acciones:**
  - invitar a amigos y a gente de comunidades de música;
  - un Discord propio con canal de «disco de la semana»;
  - preguntar en una encuesta a quien deje de entrar.
- **Canales:**
  - amigos y conocidos;
  - servidores de Discord de fans de artistas hispanos (pidiendo permiso a la moderación);
  - foros y subreddits de rap y música en español (r/SpainHipHop, r/musica, r/Rap_Espanol y similares).
  - **Comprobar las normas de cada uno**: casi todos prohíben la autopromoción sin participar antes.
- **Para pasar a la fase 2:** con al menos 30 personas registradas:
  - ≥ 25 % vuelve al día siguiente;
  - ≥ 10 % vuelve a los 7 días;
  - ≥ 20 % de quienes completan un disco comparte la tarjeta.
  - Son **objetivos míos**, inspirados en los rangos de apps sociales: D1 25-40 % y D7 9-18 % según la fuente ([UXCam](https://uxcam.com/blog/mobile-app-retention-benchmarks/), [Adjust](https://www.adjust.com/resources/guides/user-retention)). Ver `04-impacto.md`.

### Fase 2 · Lanzamiento suave (4-6 semanas)
- **Objetivo:** encontrar 1-2 formatos de vídeo que traigan gente que se queda.
- **Acciones:**
  - el plan de 4 semanas (`02-videos/plan-4-semanas.md`);
  - responder a todos los comentarios;
  - 2-3 creadores pequeños a cambio de nada o de poco (acceso Pro gratis, sin dinero).
- **Canales:** TikTok (principal), Instagram Reels y stories, YouTube Shorts, Reddit y Discord (participando, no anunciando).
- **Para pasar a la fase 3:**
  - un formato que se repite con buen resultado 3 veces;
  - ≥ 1 % de visualizaciones → visita (medido con UTM);
  - la retención de la fase 1 se mantiene con gente que no conoce al dueño.

### Fase 3 · Lanzamiento fuerte (cuando se cumpla lo anterior; no antes de 2-3 meses)
- **Objetivo:** escalar lo que ya funciona.
- **Acciones:**
  - un evento: un disco grande que sale ese día y el «Día de salida» con varios creadores a la vez;
  - Product Hunt, mejor en inglés y con versión inglesa pulida, y **solo si se quiere público internacional**: Product Hunt trae sobre todo gente de producto y tecnología, no fans de la música;
  - nota de prensa a medios musicales en español con **datos propios** (p. ej., «la canción más infravalorada de 2027 según las curvas de Rela»), solo cuando haya volumen para que los datos signifiquen algo;
  - publicidad de pago pequeña (ver §4).
- **Canales:** todos los anteriores + prensa musical + Product Hunt.

## 3. Perfiles de redes que hay que crear
**Nombre:** el mismo en todas. Comprobar que `@relamusic` (o la variante que haya libre) está disponible en todas antes de decidir. **No he creado ninguna cuenta.**

| Red | Tipo de cuenta | Bio (propuesta) | Enlace | Qué publicar |
|---|---|---|---|---|
| TikTok | Empresa (para estadísticas y, según la región, enlace en la bio) | «Puntúa tus discos canción a canción. Tu curva, lista para stories.» | Dominio + `?utm_source=tiktok` | Los vídeos del plan |
| Instagram | Profesional | «Notas canción a canción · la curva de tu disco · juegos de oído» | Dominio + UTM | Reels (los mismos vídeos), carruseles de curvas, **stories reposteando tarjetas de usuarios** |
| YouTube | Canal | «Puntuamos discos canción a canción» | Dominio + UTM | Shorts (los mismos vídeos) |
| X / Bluesky | Normal | Igual | Dominio | Curvas del día de salida; responder a debates de discos con datos |
| Discord | Servidor propio | «El club de escucha de Rela» | — | Disco de la semana, feedback de la beta |
| Reddit | Cuenta personal del dueño, no de marca | — | — | Participar de verdad; enlazar solo si encaja con la conversación |

**Foto de perfil:** la corchea-vinilo en coral sobre papel. **Portadas y plantillas:** el papel con grano y la cinta de la web (no hacer una estética nueva).

## 4. Presupuesto
| Qué | Coste | Cuándo | Comentario |
|---|---|---|---|
| Vídeos orgánicos | 0 € | Desde la fase 2 | El tiempo del dueño: unas 4-6 h por semana. Estimación mía. |
| Dominio | Del orden de 10-60 €/año según la terminación | Fase 0 | **Mira el precio real** al comprarlo; varía mucho. |
| Analítica (PostHog) | 0 € en el plan gratis | Fase 0 | Comprueba el límite de eventos del plan gratis en su web. |
| SMTP (p. ej. Resend) | Plan gratis al principio | Fase 0 | Comprueba los límites del plan gratis. |
| Creadores pequeños (5-50 k) | 0 € (Pro gratis) → 50-150 € por vídeo | Fases 2-3 | Rango orientativo mío. Hay referencias de UGC en España desde unos 74 € por pieza ([Influee](https://influee.co/es/blog/tiktok-ads-cost)), pero varía mucho. **Pagar solo cuando haya un formato probado.** |
| Anuncios (TikTok Spark Ads o Meta) | Prueba de 150-300 € | Fase 3, **solo si D7 ≥ 10 %** | Las referencias de CPM en TikTok no cuadran entre sí: unos 4-9 $ ([Influee](https://influee.co/es/blog/tiktok-ads-benchmarks)) frente a 13,26 $ ([Influee CPM](https://influee.co/es/blog/tiktok-cpm)), y no encontré datos de España. La prueba sirve para **medir** el coste por registro, no para crecer. |
| Product Hunt | 0 € | Fase 3, opcional | — |

**Lo que NO tiene sentido pagar ahora:** anuncios antes de saber si la gente vuelve; agencias; herramientas de programación de posts de pago.
