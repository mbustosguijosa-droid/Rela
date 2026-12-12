# Informe de la noche · 12-13 dic 2026

Rama: `mejoras-nocturnas-2026-12-12` (sale de `main` en 6cd1730). No se ha tocado `main`, no se ha desplegado nada y no se ha hecho merge.

> Este archivo se va actualizando durante la noche. Lo más reciente va al final de cada sección.

## 1. Resumen (5 líneas)
1. Ocho mejoras pequeñas implementadas, cada una en su commit y aprobada por el agente crítico (Opus): puntuar en el móvil, notas de invitado que pasan a la cuenta, tarjeta para compartir nueva, accesibilidad, contraste y limpieza.
2. No se ha revertido ninguna; tsc, build y las 25 pantallas siguen sin errores (el único es el 404 esperado de la página que no existe).
3. Diez bocetos de ideas grandes, con recorrido, variantes A/B y capturas, en `bocetos/` (galería: `bocetos/index.html`).
4. Un segundo agente hizo el plan de marketing y lanzamiento en la rama `marketing-2026-12-12` (carpeta `marketing/`, con 3 vídeos borrador).
5. No se ha tocado `main`, ni producción, ni claves. Falta tu parte: datos legales `[RELLENAR]`, clave de PostHog en Vercel y comprobar las cuentas en producción.

## 2. Estado de la tarea del Paso 1
- Tarea: quitar los rasgos de «web hecha con IA» (vídeo de @aj.on.ai) y cambiarlos por alternativas con personalidad.
- **Terminada** y ya en `main` (commit `6cd1730`) antes de empezar la noche.
- Verificación: `tsc` sin errores, `next build` sin errores, la app arranca (200 en todas las rutas) y axe da 0 fallos en `/`, `/jugar`, `/quiz`, `/pro`, `/entrar` y las páginas legales, en móvil y en escritorio.
- **Ojo:** el proyecto no tiene tests automáticos (no hay script `test` en `package.json`). Esta noche «tests en verde» = `tsc --noEmit` + `next build` + la app arrancando + 0 errores en consola en las 25 pantallas (script de capturas).

## Decisiones tomadas (sin poder preguntarte)
1. **Capturas en JPEG (calidad 70), no PNG.** En PNG eran 53 MB por tanda; en JPEG son ~6 MB. Los bocetos sí llevan PNG, como pediste.
2. **Pantallas capturadas (25):** `/`, `/buscar`, `/album/302127` (Discovery, de Daft Punk, como ejemplo), `/artista/27`, `/jugar`, `/quiz`, `/quiz/27`, `/apuestas`, `/oidos`, `/pasaporte`, `/gemelos`, `/frecuencias`, `/clubes`, `/amigos`, `/mensajes`, `/avisos`, `/perfil`, `/pro`, `/entrar`, las 4 legales, `/estado` y una 404. Las que necesitan sesión o base de datos (`/u/...`, `/club/...`, `/perfil/editar`…) salen como invitado, porque en local no hay claves de Supabase y no las he tocado.
3. El único «error» de consola en las capturas de partida es el 404 de la página que no existe, y es lo esperado.

## 3. Mejoras hechas
| # | Qué | Por qué | Commit | Antes | Después |
|---|---|---|---|---|---|
| A1+A2 | En el móvil, el panel de tu nota va justo tras las canciones (antes de las reseñas) y aparece una barra fija «7 de 14 · media · Compartir» mientras puntúas | En el móvil había que bajar por las reseñas para ver tu nota; la barra da una meta cercana y deja compartir a mano | c869d1b, d3b2add | `antes/album_302127-movil.jpg` | `despues/album_302127-movil.jpg`, `despues/puntuar-panel-movil.jpg`, `despues/puntuar-dock-movil.jpg`, `despues/puntuar-dock-escritorio.jpg`, `despues/puntuar-resenas-movil.jpg` |
| A3 | Las notas puestas sin cuenta pasan al perfil al entrar (con aviso «Pasar / Ahora no» y sin pisar las que ya tienes) | Quien prueba sin cuenta perdía todo al registrarse | 6e5ae74, 877dc23 | (no existía) | `despues/importar-aviso-movil.jpg`, `despues/importar-aviso-movil-noche.jpg` |
| A4+A5 | Tarjeta para compartir con la estética de la web (papel, tinta, Fraunces/mono, corchea del logo nuevo), sin el selector de «estilo», con coma decimal y la dirección `rela-pink.vercel.app` | Es lo que más se ve fuera de Rela; la de `main` era oscura, con el logo viejo y sin URL | c80c82a, ec3ff09, 351db94, 904d9bc | `antes/album_302127-movil.jpg` (ventana vieja no capturada) | `despues/tarjeta-story-0/1/2.jpg`, `despues/tarjeta-post.jpg`, `despues/compartir-ventana-movil.jpg` |
| A6 | Fuera los últimos ✓ y flechas decorativas en textos y componentes | Coherencia con la limpieza del Paso 1 | 9e75574 | — | — (cambio de texto) |
| A8 | Ventana de compartir accesible: foco atrapado dentro, Esc cierra, el foco vuelve al botón, y el canvas tiene `role="img"` y etiqueta | Fallo de accesibilidad de la auditoría | 904d9bc | — | `despues/compartir-ventana-movil.jpg` |
| A10+A11 | En producción no se ven avisos técnicos (SQL, claves); «Juegos de oído» en `/apuestas`; rutas que faltaban en el sitemap; órdenes de reseñas ocultos con menos de 3 reseñas | El público veía mensajes para el desarrollador | 2126cc6 | `antes/apuestas-movil.jpg`, `antes/oidos-movil.jpg` | `despues/apuestas-movil.jpg`, `despues/oidos-movil.jpg` |
| Rev. 4 | «Escuchado» y «Me gusta» con `aria-pressed` y estado visible; sello de disco completo con la corchea dibujada | Correcciones del crítico | 351db94 | — | `despues/panel-escuchado-activo-movil.jpg`, `despues/panel-escuchado-inactivo-movil.jpg`, `despues/sello-disco-completo-movil.jpg` |
| A12 | Contraste de la estrella sin marcar (4,13:1 en papel, 5,75:1 de noche) y de la pista de teclas del quiz | Fallo de contraste de la auditoría | 9e5e330 | `antes/album_302127-escritorio.jpg` | `despues/album_302127-escritorio.jpg` |

- **A9** (esqueleto de carga del disco) ya existía: `app/album/[id]/loading.tsx`. No hacía falta.
- **Ocultar la pista de teclado del quiz en táctil** ya estaba hecho con `hover: none`.
- La intro 3D ya mostraba el logo nuevo; lo confirma el zoom en `despues/intro-final-movil-logo-zoom.jpg`.
- Las 25 pantallas completas están en `capturas/despues/` (de día) y con sufijo `-noche` (de noche), con los mismos nombres que en `capturas/antes/`.

## 4. Mejoras intentadas y revertidas
Ninguna. Hubo fallos durante el ciclo, pero se arreglaron antes del commit:
- el espaciado de letras de la nota grande se filtraba al resto de la tarjeta;
- «/10» quedaba encima de la nota;
- el pie de la story caía en la zona que tapa Instagram.

Quedan sin hacer:
- **A7** (marcas suaves en las barras vacías en táctil). No me dio tiempo a hacerla bien. Es pequeña y queda la primera de la lista.
- **A3, retoques menores**: «No, borrarlo» en singular cuando es una sola nota, y que Esc equivalga a «Ahora no».

## 5. Resto de ideas, por prioridad
Viene de `investigacion/ideas.md`. Ya hechas esta noche: I01, I02, I03, I04, I06, I20, I21, I22, I23, I24, I25, I26, I27, I31 y I32 (parcial). Las grandes tienen boceto en `bocetos/`.

**Prioridad alta**
1. **Mi 2026 en Rela** (I11, boceto 4). Tiene fecha: o sale antes del 20 de diciembre o espera un año.
2. **Tarjeta de debate «la peor canción»** (boceto 1). Es lo que más se comparte, y reutiliza la tarjeta nueva.
3. **La vuelta del día siguiente** (boceto 2): retención, que es el mayor riesgo según marketing.
4. **Perfil «Tu oído»** con estadísticas y etiqueta de oyente (I09, I10, I12; boceto 3).
5. **I05** «Compartir lo que llevas» a partir de 3 canciones (pequeña).
6. **I30 / A7** marcas en las barras vacías (pequeña).

**Prioridad media**
7. Formatos para TikTok (I07, I08; boceto 6).
8. Reto de AUX Battle (boceto 5).
9. Opinión impopular (I15; boceto 7).
10. Reto del disco (I34; boceto 8).
11. Imagen OG del perfil (I28).
12. Menos juegos en el inicio (I29).
13. Quitar el fundido del logo del pie (I33).

**Prioridad baja o más adelante**
14. Listas (I13; boceto 9).
15. Diario y «Por escuchar» (I14, I16; boceto 10).
16. Viernes de estrenos (I17).
17. Rankings (I18).
18. «Solo la nota» (I19).
19. Disco contra disco (I35).
20. Vídeo MP4 exportable (I36).
21. Nota de la crítica (I37).

## 6. Cómo revisar la rama y cómo descartarla
**Revisar**

Trae la rama y cámbiate a ella:
```bash
git fetch origin mejoras-nocturnas-2026-12-12
git checkout mejoras-nocturnas-2026-12-12
```

Mira qué cambia respecto a `main`, primero los commits y luego los archivos:
```bash
git log --oneline main..
git diff main... --stat
```

Prueba la app:
```bash
npm install
npm run dev
```

Abre la galería de bocetos con `bocetos/index.html` en el navegador (`open bocetos/index.html` en Mac, `xdg-open bocetos/index.html` en Linux). Compara `capturas/antes/` con `capturas/despues/`.

Si te gusta, haz el merge tú, desde GitHub o con:
```bash
git checkout main
git merge mejoras-nocturnas-2026-12-12
```
Vercel desplegará `main`.

**Descartar**

Vuelve a `main`, borra la rama local y luego la remota:
```bash
git checkout main
git branch -D mejoras-nocturnas-2026-12-12
git push origin --delete mejoras-nocturnas-2026-12-12
```

**Rama de marketing**

Es `marketing-2026-12-12`, independiente. Solo añade la carpeta `marketing/` y no toca código de la app. Se descarta igual.

**Antes de publicar** toca pasar la checklist de lanzamiento (regla de tu CLAUDE.md). Siguen en ❌:
- los datos legales `[RELLENAR]`;
- la analítica sin clave (PostHog);
- las cuentas en producción sin comprobar.

## Otras decisiones
4. **NoteMark (la corchea del logo nuevo) dibujada en la tarjeta** en lugar del logo viejo de cascos. No lo considero un cambio de identidad: es el logo que ya está en la web.
5. **Fuera el selector de «estilo» de la tarjeta.** Quedan «contenido» y «formato», para tomar menos decisiones antes de compartir.
6. **Coma decimal** (7,4) en todos los idiomas menos inglés.
7. **Textos nuevos** (`notifsSoon`, `offSoon`) solo en español e inglés. El resto de idiomas cae al inglés hasta la próxima pasada de traducción.
8. **Los archivos de `investigacion/` del crítico** van dentro del commit c869d1b. A8 comparte commit (904d9bc) con la corrección de la revisión 5, porque tocaban el mismo archivo.
9. **Los bocetos se generan con `bocetos/_fuente/generar.py`**, con las fuentes incrustadas para que se vean sin conexión. Los PNG están reducidos a 128 colores (~22 MB en total).
10. **Sin dependencias nuevas.**


## Diario de la noche
- Rama creada. Capturas de partida en `capturas/antes/` (25 pantallas × móvil y escritorio).
- Lanzado el agente Opus investigador/crítico (competencia, auditoría, ideas, revisión de cada cambio).
- A petición tuya a mitad de noche: lanzado un **segundo agente Opus de marketing y lanzamiento**. Trabaja en una copia aislada del repo (git worktree), en su propia rama `marketing-2026-12-12` y con la app en el puerto 3125, para no chocar con esta rama. Sus entregables van en `/marketing/` de su rama.
- A1–A12 implementadas. Cada una pasó tsc, build, arranque y capturas, la revisó el crítico y va en su commit.
- Diez bocetos hechos, revisados dos veces por el crítico y corregidos (4e14f6e).
- Capturas finales en `capturas/despues/` (25 pantallas, día y noche). El único error de consola es el 404 esperado.
- El agente de marketing terminó: rama `marketing-2026-12-12`, último commit 7104289.
- Revisión 7 del crítico: A12 (9e5e330) y las correcciones de los bocetos (4e14f6e), **APROBADAS** las dos.
