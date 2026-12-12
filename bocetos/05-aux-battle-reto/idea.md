# 5 · Reto de AUX Battle

**En una frase:** al acabar una AUX Battle, tu resultado se convierte en un enlace de reto. Tu amigo juega la misma partida sin cuenta y ve el cara a cara.

## Problema y para quién
- **Para quién:**
  - quien juega a AUX Battle (es el juego que se entiende en 5 segundos);
  - sus amigos, que todavía no conocen Rela.
- **El problema:** hoy la partida acaba en una pantalla de resultado sin salida social. El plan de marketing pone AUX Battle entre las 3 cosas más promocionables. Además es lo único que se juega sin cuenta, así que es la puerta de entrada natural.

## Competencia y cómo lo hacemos mejor
- **Heardle y SongLe:** se comparten con cuadraditos de colores, pero no son un reto directo a una persona.
- **Kahoot y los quizzes de TikTok:** son en directo o genéricos.
- **Rela:**
  - el mismo reto exacto (las mismas 10 canciones, en el mismo orden);
  - el cara a cara enseña solo las canciones en las que no coincidisteis;
  - la cuenta se pide después de jugar.

## Recorrido
1. Terminas una AUX Battle y ves tu resultado con «¿Me superas? Retar a alguien».
2. Se genera `/quiz/[id]?reto=<código>`, con una vista previa (OG) que dice «@lucia acertó 8 de 10 en 31 s».
3. Tu amigo abre el enlace, acepta y juega sin cuenta. Su resultado se guarda en su navegador.
4. Ve el cara a cara: las notas, el tiempo, el ganador y las canciones en las que no coincidisteis.
5. Al final se le invita a crear cuenta para guardar la victoria. Al entrar, se importa como ya se hace con las notas (mejora A3 de esta noche).
6. «Devolver el reto» cierra el ciclo.

## Variantes
- **A · Uno contra uno:** íntimo, perfecto para WhatsApp.
- **B · Clasificación del día:** todos los que jugaron tu enlace en una tabla que se cierra a medianoche. Funciona mejor en stories y grupos.
- **Recomendación:** A primero (es más simple) y B como ampliación.

## Cambios
- **Pantallas:**
  - el resultado de `/quiz/[id]` lleva el botón de reto;
  - la portada del reto es nueva (es la misma ruta con `?reto=`);
  - la pantalla del cara a cara es nueva.
- **Componentes:** `Quiz.tsx` (al final) y `ChallengeResult`, nuevo. La imagen OG del reto va en `app/api/og`.
- **Datos:**
  - la tabla `quiz_challenges`: `code`, `quiz_seed`, `owner_id`, `score`, `ms`, `created_at`;
  - los resultados de invitado en `localStorage`, que se importan al entrar.

## Esfuerzo, riesgos y qué necesito de ti
- **Esfuerzo:** M, unos 3-4 días.
- **Riesgos:**
  - **Las condiciones de Deezer:** usar los avances de 30 s en un juego que se promociona. Hay que revisarlas antes de anunciarlo (el plan de marketing lo deja pendiente).
  - Que alguien haga trampa con el tiempo: hay que validarlo en el servidor.
- **Necesito de ti:**
  - revisar o aceptar las condiciones de la API de Deezer;
  - elegir A o B.
