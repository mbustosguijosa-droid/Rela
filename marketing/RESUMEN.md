# Resumen · Marketing y lanzamiento de Rela (noche del 12-dic-2026)

## Veredicto
**No está lista para gastar en publicidad. Sí lo está para una beta cerrada en cuanto se arreglen 4 cosas (1-2 semanas):**
1. analítica;
2. cuentas en producción (no lo he podido comprobar);
3. tarjeta de compartir con la dirección de la web y la marca nueva;
4. aviso legal con los datos del titular.

El producto central (puntuar canción a canción, la curva del disco y AUX Battle) es bueno y encaja con un formato que ya existe en TikTok.

## Qué promocionar
1. **La curva del disco** (nota tema a tema → gráfica para stories). Es lo más diferencial y se entiende en 3 segundos.
2. **«La peor canción»**: la tarjeta marca tu mejor y tu peor tema. Pide a gritos comentarios y debate.
3. **AUX Battle**: un reto de 5 segundos que se juega sin cuenta. En la cuenta de marca, **sin el audio**, por derechos.
4. **Gemelos de oído**: más adelante, cuando haya cuentas y gente.

**No promocionar todavía:**
- Apuestas: la palabra «apuesta» en un anuncio, con menores en el público, es un riesgo.
- Pro: no hay cobro.
- Frecuencias y Clubes: se ven vacíos.
- Intro 3D.

## Entregables
| Archivo | Qué hay |
|---|---|
| `00-estado-actual.md` | Qué funciona, qué falta y diferencias con RYM, AOTY, Musicboard y Letterboxd |
| `01-que-promocionar.md` | 19 funciones puntuadas, las 4 protagonistas con ejemplos reales de TikTok y qué arreglar antes |
| `02-videos/ideas.md` | 32 ideas en 9 formatos |
| `02-videos/guiones.md` | 10 guiones plano a plano |
| `02-videos/plan-4-semanas.md` | 16 publicaciones, red, día y qué medir |
| `02-videos/borradores/` | 3 vídeos verticales 1080×1920, sin audio, de ~13-14 s y ~1 MB cada uno: `01-cancion-floja.mp4`, `02-debate-nota-a-nota.mp4`, `03-aux-battle.mp4`. Los scripts para volver a generarlos están en `fuente/`. |
| `03-lanzamiento.md` | Checklist técnico, legal (skill), de producto y de medición; fases; perfiles de redes; presupuesto |
| `04-impacto.md` | 3 escenarios a 3 y 6 meses, hipótesis con fuentes, métricas con umbrales y veredicto |
| `capturas/` | La tarjeta de compartir actual (con la marca antigua), la imagen OG, la pantalla de AUX y otras |

**Los borradores son de muestra:**
- Se grabaron en local como invitado, sin base de datos, y el audio de AUX estaba bloqueado.
- Las notas de *LUX* son inventadas para el ejemplo.
- La dirección que sale es la actual (`rela-pink.vercel.app`): hay que cambiarla por el dominio propio.

## Las 5 primeras acciones del dueño (en orden)
1. Dar los datos del titular (nombre, NIF, domicilio, emails, región de Supabase) y **decidir el desistimiento**. Quitar de los términos la plataforma europea ODR, que cerró el 20-jul-2025.
2. Comprobar que las cuentas funcionan en producción (Supabase, 13 migraciones, Google, SMTP) y **poner la clave de PostHog** con los eventos de `03-lanzamiento.md` §1.4.
3. Arreglar la tarjeta de compartir:
   - dirección de la web visible;
   - corchea-vinilo y papel en lugar de los cascos violeta;
   - sin «@rela» cuando no hay cuenta;
   - botón TikTok legible.
4. Comprar un dominio corto y reservar el mismo @ en TikTok, Instagram y YouTube (sin publicar todavía).
5. Beta cerrada con 30-100 personas y medir D1 y D7. Solo si D7 ≥ 10 %, empezar el plan de 4 semanas de vídeos.

## Decisiones que tomé sin poder preguntar
- **No toqué código de la app**, ni siquiera los arreglos pequeños (la mención a la ODR o el botón TikTok). La otra sesión está cambiando la app en paralelo y no quería conflictos. Todo queda como tarea.
- **Estratega:** en esta sesión no tenía herramienta para lanzar un subagente Opus. Hice una **pasada de revisión crítica aparte** con ese papel sobre cada documento. Cambios que salieron de la revisión:
  - AUX Battle baja del 1.º al 3.er protagonista (derechos del audio).
  - Gemelos sale de la publicidad inmediata (necesita cuentas).
  - Escenario B a 6 meses: de 5.000 a 2.000 registrados (la conversión vídeo → visita del 1 % no tenía apoyo).
  - Supuesto explícito: sin cuentas, 0 registros.
  - Nueva recomendación: sin intro 3D al llegar desde un anuncio.
  - Quitado «sin anuncios» de los rótulos de los vídeos (es una ventaja de Pro).
  - Cambiado el rótulo «Racha ×2» del vídeo 3, porque en la grabación no había racha.
- **Ejemplo de disco:** *LUX* (Rosalía). Es actual, español y muy debatido. Las notas son de ejemplo.
- **Vídeos sin música ni audio:** se cumple la norma de no usar música con derechos.
- **node_modules:** en la primera copia de trabajo el enlace simbólico rompía la compilación de Turbopack. Usé una copia con enlaces duros solo en local. La copia se perdió por un corte; la nueva está en `/home/user/rela-marketing` con el enlace simbólico (no hizo falta compilar otra vez porque las grabaciones ya estaban hechas).
- **Límites de la investigación:**
  - No pude abrir producción, thetab.com, techradar.com ni developers.deezer.com (red bloqueada).
  - Las condiciones de la API de Deezer quedan **sin revisar**: hay que hacerlo antes de anunciar.
  - Los datos de TikTok son de vídeos sueltos consultados con Firecrawl. Sirven de ejemplo, no son una media.
- **No he creado cuentas, no he publicado nada, no he gastado dinero, no he desplegado nada.**
