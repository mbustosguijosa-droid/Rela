# Informe de pulido de diseño — Rela

Rama: `pulido-diseno-2026-12-13` (sale de `mejoras-nocturnas-2026-12-12` para pulir también los componentes nuevos de esa noche).
Skill aplicada: `pulido-diseno` (17 reglas). Un commit por regla.

**Identidad visual intacta:** no se ha tocado el logo, la paleta principal (naranja `--accent`, violeta `--brand`, papel) ni las tipografías (Fraunces, Figtree, DM Mono). Todo usa los tokens de `app/globals.css`.

**Comprobaciones en cada commit:** `tsc` y `next build` sin errores, la app arranca y no hay errores de consola en ninguna de las 25 pantallas (solo el 404 esperado de `/no-existe`). Se midió a 320, 375 y 1440 px, en tema claro y oscuro.

## Tabla por regla

| # | Regla | Estado | Dónde / commit |
|---|---|---|---|
| 1 | Pocas líneas de alineación | ✅ arreglado | La FAQ de `/pro` era más estrecha que la rejilla de planes. Ahora comparten el borde izquierdo (289 px en los dos casos). `160ee98` |
| 2 | Meta tags e imagen de vista previa | ✅ arreglado | La página de artista no tenía descripción ni imagen propias. Ahora usa la foto del artista en og/twitter. `6997e0f` |
| 3 | Animaciones fluidas | ✅ arreglado (⚠️ 4 menores) | Las barras del ecualizador, el vúmetro, el ticket, el flotado del inicio y el enlace «saltar» ya animan con transform y respetan reducir movimiento. Se mantienen 60 fps estables. `829ce80` |
| 4 | Grises del mismo tono | ✅ arreglado | Nuevo token `--sombra` teñido con la tinta, usado en el inset del buscador y en la pegatina de `/pro`. `c592592` |
| 5 | Botones en una línea | ✅ arreglado | «Anual · Hasta −35 %» saltaba de línea a 320 px. Ahora es una pegatina. `9a3dd14` |
| 6 | Degradados suavizados | ✅ arreglado | El fundido de la cabecera de disco y artista tiene ahora 6 paradas con curva. `70890a4` |
| 7 | Ceros con barra en códigos | N/A | No hay códigos visibles (el acceso es por enlace mágico). |
| 8 | Opacidad en grupo | ✅ ya cumplía | En el carrusel de discos, los discos semitransparentes no se solapan entre sí. |
| 9 | Destacados que destacan | ✅ arreglado | Nuevos tokens `--hi-text`, `--mid-text` y `--lo-text`, con contraste en papel. Se corrigió el `var(--text)` que no existía. `5615661` |
| 10 | Usar el sistema de diseño | ⚠️ parcial | Los verdes sueltos (`#2fbf71`) pasan a `--hi` (`b9c72c8`). Quedan unos 400 hex en CSS y unos 100 en tsx, sobre todo en las ilustraciones de las tarjetas de juegos y en los lienzos para compartir. |
| 11 | Anillo de foco | ✅ arreglado | El buscador de la cabecera no tenía foco visible; la lista de Frecuencias tampoco. `46f09cc` |
| 12 | Sin scroll lateral | ✅ ya cumplía | 0 px de desbordamiento en las 25 pantallas, a 320 y 375 px, con los dos temas. |
| 13 | Sin texto fino pequeño | ✅ ya cumplía | Ningún peso de 100 a 300 en tamaños pequeños. |
| 14 | Urgencia también en palabras | ✅ arreglado | En el progreso de AUX Battle, los fallos llevan rayas además del color. `abecb74` |
| 15 | Pantallas completas en svh | ✅ arreglado | `main`, el chat, el club, el canvas de la hoja y las listas. `2d555c6` |
| 16 | Sombras teñidas sobre color | ✅ ya cumplía | Las sombras duras de tinta son el sistema fanzine (la excepción documentada); la del selector usa el acento. |
| 17 | Comillas colgadas | ✅ arreglado | La bio de Frecuencias: la comilla cuelga fuera del borde, y en móvil, donde se recorta a una línea, no se cuelga. `d84b597` |

**No queda ningún ❌.**

## Qué queda (⚠️)

- **R3:** cuatro transiciones pequeñas siguen animando propiedades de layout. Cambiarlas deformaría o rompería algo, así que se dejan:
  - `.ears-pill` anima `width`; es la píldora de las pestañas.
  - `.fq-rail li` anima `height`.
  - `.rank-bar i` anima `width`; con `scaleX` se estirarían las rayas.
  - `.vr-knob` anima `bottom`, en el arrastre de la intro.
- **R10:** migrar todos los hex a tokens es demasiado grande para «solo pulido». Conviene hacerlo por zonas en otra tarea.
- **R6:** en portadas oscuras queda un tono gris en el fundido. Es el color de la propia portada, no una banda del degradado.

## Capturas

- **Antes y después completos:** `capturas/pulido/antes/` y `capturas/pulido/despues/`. Son 25 pantallas en móvil (375 px) y escritorio (1440 px), en tema claro y `-noche`.
- **Cambios más visibles:**
  - `capturas/pulido/pro-faq-alineacion-antes-despues.png` (R1)
  - `capturas/pulido/pro-periodo-320-despues.png` (R5)
  - `capturas/pulido/cabecera-movil-antes-despues.jpg` y `cabecera-movil-noche-antes-despues.jpg` (R6)
  - `capturas/pulido/estados-despues-papel.png` y `estados-despues-noche.png` (R9)
  - `capturas/pulido/foco-buscador-antes.png` y `foco-buscador-despues.png` (R11)
  - `capturas/pulido/aux-progreso-despues.png` (R14, en color y en gris)
  - `capturas/pulido/comillas-antes-despues.png` (R17)

## Pendiente por tu parte

- Revisar la rama y, si te convence, fusionarla. No he tocado `main` ni he desplegado.
- Decidir si quieres una tarea aparte para migrar los hex restantes a tokens (R10).
