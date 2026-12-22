<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Referencia de diseño: 21st.dev

Para cualquier trabajo de interfaz, consulta primero 21st.dev (https://21st.dev/community/components). Usa sus componentes y prompts como base y adáptalos al CSS propio del proyecto. Nunca instales Tailwind ni shadcn. Los pasos están en `.claude/skills/21st-reference/SKILL.md`.

## Detalles de oficio

Al crear, pulir o revisar cualquier interfaz, repasa los 20 detalles de `.claude/skills/detalles-de-oficio/SKILL.md` (transiciones, confirmaciones, zonas de toque, tiempos de respuesta). El usuario los quiere en todos sus proyectos. Usa las piezas de `components/Oficio.tsx` y `components/Avisos.tsx` antes de hacer otras.
