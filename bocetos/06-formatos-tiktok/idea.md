# 6 · Formatos para TikTok

**En una frase:** una opción «Para vídeo» en la ventana de compartir. Genera fondos pensados para grabarse encima: una tracklist con hueco para tu cara, una tier list S–D y un carrusel con una canción por imagen.

## Problema y para quién
- **Para quién:** quien hace vídeos de música en TikTok, Reels o Shorts. Es el canal principal del plan de marketing.
- **El problema:** la tarjeta actual está pensada para la story y no deja sitio para la cara ni para comentar canción a canción. Esos creadores hoy montan sus fondos a mano o pagan herramientas.

## Competencia y cómo lo hacemos mejor
- **Mochion** (5,99 $/mes, según `marketing/01-que-promocionar.md`): hace vídeos de «clasificación matemática» a mano.
- **TierMaker:** hace tier lists genéricas, sin notas y sin música.
- **Rela:**
  - los fondos salen solos de tus notas;
  - la tier list se corrige arrastrando y ajusta tu nota;
  - todo lleva la dirección de Rela.

## Recorrido
1. En «Compartir», eliges el formato «Para vídeo».
2. Eliges qué vas a grabar:
   1. **Tracklist con hueco:** el tercio de arriba queda en verde liso para la pantalla verde o tu cara, y la tracklist con notas va abajo.
   2. **Tier list S–D:** las canciones salen colocadas por tu nota. Si mueves una, te ofrece ajustar esa nota.
   3. **Una canción por imagen:** un carrusel de N+1 imágenes para el modo foto.
3. Se descarga (A) o se genera un MP4 de 15 s sin audio (B).

## Variantes
- **A · Solo imágenes:** es seguro, rápido y se hace en el navegador.
- **B · Vídeo de 15 s:** las filas aparecen una a una. Es más vistoso, pero generar vídeo en el navegador no es tan fiable en todos los móviles.
- **Recomendación:** A. B solo si A demuestra que se usa.

## Cambios
- **Pantallas:** ninguna nueva. Hay un formato más en la ventana de compartir y un editor sencillo para la tier list.
- **Componentes:**
  - `ShareRating.tsx` (formatos nuevos);
  - `TierEditor`, nuevo (arrastrar, con alternativa por botones para teclado y lector de pantalla);
  - para B, `MediaRecorder` sobre el canvas.
- **Datos:** ninguno nuevo. Ajustar una nota desde la tier list usa la misma acción que puntuar.

## Esfuerzo, riesgos y qué necesito de ti
- **Esfuerzo:** M, unos 3 días para A y 2 más para B.
- **Riesgos:**
  - En la tier list, arrastrar en móvil y hacerlo accesible lleva trabajo.
  - En B, `MediaRecorder` no está igual en todos los navegadores, sobre todo en Safari.
- **Necesito de ti:** elegir A o B, y cuál de los tres formatos va primero.
