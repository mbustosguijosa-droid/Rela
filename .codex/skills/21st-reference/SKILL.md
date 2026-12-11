---
name: 21st-reference
description: Use 21st.dev as the visual reference for any UI work (hero, cards, galleries, text effects, footers, CTAs, backgrounds). Browse its public pages, read each component's prompt and demo code, then rebuild the idea in the project's own styling. Use when designing, redesigning or polishing a screen, or when the user asks for "ideas", "más bonito", "mejorar el diseño".
---

# 21st.dev como referencia de diseño

21st.dev es una biblioteca de más de 12.000 componentes de React hechos por diseñadores. Cada uno trae un «prompt» para agentes y el código de su demo. Úsala por defecto como fuente de ideas en cualquier trabajo de interfaz, en este proyecto y en los siguientes.

## Cómo consultarla (sin clave)

1. Lee el catálogo con Firecrawl (`firecrawl_scrape`) o WebFetch. El servidor MCP `21st` necesita una clave y que el host `21st.dev` esté permitido en la red del entorno; si no lo está, no lo uses.
   - Portada de componentes: `https://21st.dev/community/components`
   - Por categoría: `https://21st.dev/community/components/s/<slug>`. Slugs útiles: `hero`, `background`, `shader`, `card`, `text`, `gallery`, `cta`, `footer`, `button`, `navigation-menu`, `testimonials`, `features`, `pricing-section`, `sign-in`, `form`, `dashboard`, `text-animation`, `rotating-text`, `hover-effect`, `marquee`.
   - Ficha: `https://21st.dev/@<autor>/components/<componente>`. Trae la descripción («About»), el código de uso de la demo y sus dependencias.
2. Elige 2-4 ideas que encajen con el producto. No copies una pantalla entera.
3. Lee la ficha de cada una. Sin cuenta solo se ve el uso de la demo, no el código del componente. Con eso basta para entender la mecánica (por ejemplo: «spring damping 30, stiffness 400, stagger desde el final»).
4. Sin una cuenta de 21st.dev solo se ve parte del catálogo, y una cuenta gratuita copia dos prompts al día.

## Cómo adaptarla

- Los componentes vienen en React + Tailwind + shadcn/ui. **No instales Tailwind ni shadcn**, ni ejecutes `npx shadcn add` o `21st add`, en un proyecto con su propio CSS.
- Reescribe la idea con las clases y tokens del proyecto. En Rela son el CSS fanzine de `app/globals.css`: `--brand` (violeta Rela), `--accent`, `--fg`, `--bg`, la trama `--dots`, Fraunces, Figtree y DM Mono.
- Movimiento: usa `motion/react`, que ya está instalado, o CSS puro. Respeta siempre `prefers-reduced-motion`.
- Accesibilidad:
  - El texto que cambia o se duplica lleva `aria-hidden`, con una copia legible para lectores de pantalla.
  - Los elementos duplicados van fuera del orden de tabulación.
  - Los efectos que dependen de pasar el ratón necesitan una alternativa para pantallas táctiles.
- Revisa cualquier código de terceros antes de instalarlo o publicarlo.
- Deja en un comentario de qué componente de 21st.dev viene la idea, por ejemplo `// idea de «Text Rotate» de 21st.dev`.

## Ya adaptados en Rela

- **Text Rotate** (@danielpetho): `components/TextRotate.tsx`, la frase del titular que va cambiando.
- **Interactive Image Accordion** (@minhxthanh): `components/CoverAccordion.tsx`, solo en «Tus últimas escuchas».
- **3D CD Disc Carousel** (@kedhareswer): `components/DiscCarousel.tsx`, «Lo más escuchado ahora» arriba del inicio (motion/react, arrastre, autoplay).
- Descartado por el usuario: la cinta tipo marquesina «Ahora suena». No volver a proponerla.
- **Immersive Full Screen Navigation** (@hyperiux) + **Text roll navigation** (@reuno-ui): `components/MenuButton.tsx`, el menú a pantalla completa con tocadiscos.
- **Halftone Wordmark Footer** (@kedhareswer): `.foot-word` en `app/layout.tsx`.
- Entrada de secciones al hacer scroll: CSS con `animation-timeline: view()`.

## Candidatos para más adelante

- Scroll media expansion hero.
- Container Scroll Animation.
- Animate Card Animation.
- Stacking Cards.
- Parallax Floating.
- Image Trail.
- Aurora Background.
- Shine Border.
- Blur Reveal.
