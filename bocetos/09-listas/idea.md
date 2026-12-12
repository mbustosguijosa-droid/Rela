# 9 · Listas

**En una frase:** listas de discos ordenadas por ti («Mis 10 de 2026», «Discografía de Rosalía, de peor a mejor»), con página pública y una tarjeta en cuadrícula numerada.

## Problema y para quién
- **Para quién:** quien ya tiene opinión formada y quiere ordenarla y enseñarla. Es el usuario fiel.
- **El problema:** en Rela puntúas discos sueltos, pero no puedes decir «estos son mis 10» ni ordenar la discografía de un artista. Es de lo más compartido en foros y en TikTok («ranking de la discografía de…»).

## Competencia y cómo lo hacemos mejor
- **Letterboxd:** sus listas son de lo más usado, pero se hacen a mano y desde cero.
- **RYM:** tiene listas potentes, con una interfaz de 2005.
- **Rela:**
  - plantillas que se rellenan solas con tus notas («Mis 10 de 2026», «Discografía ordenada»);
  - una tarjeta en cuadrícula lista para stories;
  - se ordena con el dedo o con botones, accesible.

## Recorrido
1. Desde un disco: «Añadir a una lista». Sale una hoja con tus listas y «+ Nueva».
2. Crear: título, si va numerada o no y una descripción opcional (A), o elegir una plantilla que se rellena sola (B).
3. Ordenar arrastrando, o con ▲▼ para teclado.
4. La página pública `/l/[slug]` tiene la cuadrícula y una frase por disco.
5. Compartir: la tarjeta de 1080×1920 con 9 portadas numeradas, o el enlace.
6. Se conecta con el boceto 4: el top 10 del año se guarda como lista.

## Variantes
- **A · Listas libres:** máxima flexibilidad, pero la pantalla en blanco frena.
- **B · Plantillas guiadas:** empiezas con algo hecho y solo reordenas. Hay más listas terminadas.
- **Recomendación:** B, con «lista en blanco» como opción secundaria.

## Cambios
- **Pantallas:** `/l/[slug]` (pública), `/listas` (las tuyas) y el editor.
- **Componentes:** `AddToList` (la hoja), `ListEditor` (con ordenación accesible) y `ShareList.tsx`.
- **Datos (migración SQL):**
  - `lists`: `id`, `owner_id`, `slug`, `title`, `description`, `ranked`, `created_at`;
  - `list_items`: `list_id`, `release_id`, `pos` y `note`;
  - las RLS: solo el dueño edita y la lectura es pública.

## Esfuerzo, riesgos y qué necesito de ti
- **Esfuerzo:** L, una semana.
- **Riesgos:**
  - Es la idea con más superficie nueva: migración, RLS, páginas públicas y moderación de títulos.
  - Arrastrar en el móvil sin una librería pesada lleva su trabajo.
- **Necesito de ti:**
  - ejecutar la migración SQL en Supabase cuando esté lista;
  - elegir A o B.
