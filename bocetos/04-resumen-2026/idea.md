# 4 · «Mi 2026 en Rela»

**En una frase:** tu año en discos, en pantallas que se pasan tocando (disco del año, la canción más alta, tu peor canción del año y tu etiqueta de oyente). Cada pantalla se comparte.

## Problema y para quién
- **Para quién:** quien ha puntuado al menos 10 discos en el año.
- **El problema:** diciembre es el mes en que todo el mundo comparte su año musical. Rela no tiene nada que compartir esos días, y es justo cuando más gente busca alternativas a Spotify Wrapped.

## Competencia y cómo lo hacemos mejor
- **Spotify Wrapped:** cuenta minutos y escuchas, no lo que piensas de la música.
- **Letterboxd Year in Review:** es solo para Pro y va en una página larga.
- **Receiptify y similares:** dependen de Spotify y son una imagen fija.
- **Rela:** es el único con notas por canción. Puede decir «tu peor canción del año», que Wrapped nunca dirá, y eso abre debate.

## Recorrido
1. Desde el 18 de diciembre, el inicio enseña «Tu 2026 en Rela está listo».
2. Se pasan 8 pantallas a pantalla completa, tocando:
   1. discos del año;
   2. disco del año;
   3. tu peor canción del año;
   4. la canción más alta;
   5. tu media frente a la de Rela;
   6. tu descubrimiento más pequeño, el artista con menos fans;
   7. tu etiqueta;
   8. tu top 10 del año.
3. Cada pantalla tiene «Compartir esta».
4. La última, «Tu top 10 del año», se puede guardar como lista (si se hace el boceto 9) y compartir.
5. Con menos de 10 discos: «Te faltan N discos», con una barra de progreso.
6. Fechas: cuentan los discos puntuados hasta el 31 de diciembre, y el resumen se puede ver hasta el 31 de enero.

## Variantes
- **A · Tarjetas sueltas:** son como stories y cada una se comparte. Es más viral.
- **B · Póster largo:** se lee de un vistazo y, al compartir, se corta en 3 imágenes. Es más fácil de hacer.
- **Recomendación:** B para llegar a tiempo este año. A el año que viene.

## Cambios
- **Pantallas:** `/resumen/2026`, nueva, y un bloque en el inicio.
- **Componentes:** `YearStory` (un visor de pantallas tocando, con teclado y lector de pantalla) y `ShareYear.tsx`, que reutiliza el dibujo de tarjetas.
- **Datos:**
  - Una vista SQL `year_summary(user_id, year)` que calcula todo de `ratings`, `track_ratings` y `releases`. Sin tablas nuevas.
  - Se cachea una vez al día.

## Esfuerzo, riesgos y qué necesito de ti
- **Esfuerzo:** L, una semana en la versión A. B se queda en unos 3 días.
- **Riesgos:**
  - **La fecha.** Si no sale antes del 20 de diciembre, pierde casi todo su valor.
  - Las cifras tienen que ser reales y verificables: nada de porcentajes inventados. Las del boceto son de ejemplo.
  - Los textos con género («Generosa») se evitan o se adaptan a cada persona.
- **Necesito de ti:**
  - la decisión ya, porque hoy es 12 de diciembre;
  - elegir A o B;
  - decir si te vale B este año y A el que viene.
