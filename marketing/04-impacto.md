# 04 · Impacto esperado, sin optimismo

> **Aviso:** Rela tiene hoy **cero usuarios medidos** y no tiene analítica. Todas las cifras de este documento son **estimaciones mías**, armadas con referencias públicas que cito y que a menudo no coinciden entre sí. Sirven para decidir qué hacer, no para prometer nada. En cuanto haya 2-3 semanas de datos reales, hay que tirar estas cifras y usar las propias.

## 1. Las referencias de las que parto

| Dato | Valor | Fuente | Fiabilidad |
|---|---|---|---|
| Retención en apps sociales: D1 / D7 / D30 | ~25-40 % / 9-18 % / 5-12 % según la fuente | [UXCam](https://uxcam.com/blog/mobile-app-retention-benchmarks/) (dice citar a AppsFlyer 2025), [Adjust](https://www.adjust.com/resources/guides/user-retention) (26 % D1 y 13 % D7, todas las categorías), [Lovable](https://lovable.dev/ko/guides/what-is-a-good-retention-rate-for-an-app) (D30 ~5 % en sociales) | Media: las fuentes no coinciden y son **apps instaladas**. Una web sin instalar suele retener peor. Esto último es mi opinión, sin dato. |
| Conversión de una landing | Mediana del 6,6 % (todos los sectores, 2024) | [Unbounce](https://unbounce.com/landing-page-benchmarks/) | Media: «conversión» incluye cualquier objetivo, no solo registros. |
| Perfil de TikTok → clic en el enlace de la bio | 1-3 % para un creador medio | [ttcalculator](https://ttcalculator.net/learn/tiktok-conversion-rate-optimization/) | Baja: es un blog de una herramienta. |
| Enlace en la bio de TikTok | Suele pedir 1.000 seguidores en cuentas personales | [Shopify](https://www.shopify.com/blog/how-to-add-link-to-tiktok-bio), [Buffer](https://buffer.com/library/how-to-put-a-link-in-tiktok-bio/) | Media; depende de la región. |
| Interacción media en TikTok (marcas) | 4,2 % de las visualizaciones (2025); las visualizaciones generales caen un 23 % interanual | [Socialinsider](https://www.socialinsider.io/social-media-benchmarks/tiktok) | Media: son marcas, no cuentas nuevas. |
| CPM de anuncios en TikTok | De 4-9 $ a 13,26 $ según la fuente; sin dato de España | [Influee](https://influee.co/es/blog/tiktok-ads-benchmarks), [Influee CPM](https://influee.co/es/blog/tiktok-cpm) | Baja: las cifras se contradicen. |
| Vídeos de nota de discos en TikTok | 39.727 visualizaciones (@__jsbeezy, 12 s); 110.405 (@kennyfromcobr4ka1, 9 s); 33.698 (@popsamcam) | Datos de cada vídeo vía Firecrawl, 12-dic-2026 | Son **ejemplos que he elegido**, no una media. Hay miles de vídeos de este tipo con muchas menos visualizaciones. |
| Letterboxd, el modelo | 17 M de miembros en 2024, tras crecer de 1,8 M (2020) | [Deadline vía Yahoo](https://au.lifestyle.yahoo.com/letterboxd-indie-cinema-secret-weapon-171115178.html) | Alta para Letterboxd, pero **no es comparable**: lleva desde 2011. |

## 2. El embudo que uso (estimaciones mías)
1. **Visualizaciones por vídeo** de una cuenta nueva de marca en sus primeros meses: mediana de **300 a 3.000**, con algún vídeo de 50.000-300.000 de vez en cuando, que **no está garantizado**. No he encontrado un dato público fiable para cuentas nuevas. Es mi estimación, a la baja por el −23 % de Socialinsider.
2. **Visualización → visita a la web:** **0,1-0,5 %**. Combina el 1-3 % de clics desde el perfil con que solo una pequeña parte de quien ve un vídeo entra al perfil, y suma el efecto de poner la dirección en pantalla.
3. **Visita → registro:** **8-15 %**. Por encima de la mediana del 6,6 % de Unbounce porque la acción es gratis e inmediata, y por debajo de su «bueno» (10 %+) en el peor caso.
4. **Usuarios activos al mes ≈ 20-35 % de los registrados acumulados.** Sale de los D30 del 5-12 % de los recién llegados más los que siguen activos de meses anteriores.
5. **Tarjetas compartidas por usuario activo al mes:** **0,5-1,5**. Supongo que puntuar un disco entero es poco frecuente y que solo una parte comparte.
6. **Bucle viral:** cada tarjeta compartida trae **0,1-0,3 visitas**. Eso es muy lejos de un crecimiento solo (haría falta más de 1 usuario nuevo por usuario).

## 3. Tres escenarios
**Supuesto común:** las cuentas y la analítica funcionan en producción. Si no funcionan, en los tres escenarios los registros son **0**: la publicidad solo traería visitas que no se pueden guardar.

| Escenario | Registrados a 3 meses | Registrados a 6 meses | Activos/mes a 3 meses | Activos/mes a 6 meses | Tarjetas compartidas (acumuladas) 3 m / 6 m |
|---|---|---|---|---|---|
| **A. Sin publicidad trabajada** (amigos y boca a boca) | 20-100 | 30-200 | 5-30 | 5-40 | 10-80 / 20-200 |
| **B. Orgánico constante y bueno** (4 vídeos/semana + comunidades + beta) | 100-600 | 300-2.000 | 25-200 | 70-600 | 50-600 / 300-3.000 |
| **C. B + pago pequeño** (prueba de anuncios de 150-300 € y 2-4 creadores pequeños; ~500-1.000 € en 6 meses) | 150-900 | 500-3.000 | 40-300 | 120-900 | 80-900 / 450-4.500 |

### De dónde salen los números
- **A:** el dueño y su círculo (30-100 personas que lo prueban), sin contenido. La curva se aplana en 1-2 meses. Los activos son casi solo amigos.
- **B a 3 meses:**
  - 48 vídeos × 300-3.000 visualizaciones = 15.000-145.000, más un posible vídeo que funcione bien (hasta ~450.000 en total);
  - × 0,1-0,5 % = 15-2.250 visitas;
  - más 200-1.000 visitas de Reddit, Discord y la beta;
  - × 8-15 % de registro = ~20-500;
  - más 30-100 de la beta.
  - A 6 meses, el formato ya está afinado y la cuenta tiene más seguidores: lo multiplico por 3. Es una estimación optimista dentro de lo prudente.
- **C:** a lo de B se suma:
  - anuncios: 250 € ≈ 20.000-55.000 impresiones con un CPM de 5-13 $ → 200-1.000 visitas (CTR del 1-2 %, estimación mía, sin fuente fiable) → 20-150 registros;
  - creadores: 50-500 visitas cada uno → 5-75 registros cada uno.
  - **El pago no cambia el orden de magnitud.** Sirve para **medir** el coste por registro y por usuario que vuelve.

**Lo que puede romper las cifras por arriba:** un vídeo de un creador grande que use Rela por su cuenta, o que un artista conocido comparta su curva. Pasa, pero no se puede planificar.

**Lo que las rompe por abajo:** que la gente puntúe un disco y no vuelva. Con un D7 por debajo del 5 %, B y C se quedan en lo de A con más gasto.

## 4. Lo que hará que funcione o fracase (por orden)
1. **Si la gente vuelve después del primer día.** Rela es una app de *diario*: si alguien puntúa un disco y no tiene motivo para volver hasta el siguiente disco que le importe (¿semanas?), la retención será baja por naturaleza. Letterboxd funciona porque se ven películas cada semana; un álbum entero se escucha con menos frecuencia. **Este es el riesgo número 1.** Motivos para volver que ya existen o casi:
   - novedades de los artistas que sigues;
   - Frecuencias (12 personas al día);
   - AUX Battle;
   - avisos push de amigos.
   Hay que medir cuál funciona.
2. **Que la tarjeta de compartir traiga gente.** Es el único canal gratis que escala. Hoy no lleva la dirección: arreglarlo vale más que diez vídeos.
3. **Que el primer minuto sea perfecto.** Desde el vídeo, aterrizar en un disco, puntuar y ver la curva. La intro 3D, el registro o una pantalla «aún no está enchufado» en ese minuto matan la conversión.
4. **Constancia en redes.** El orgánico funciona por volumen y por aprender qué formato funciona. Una persona sola se cansa. El plan de 4 vídeos a la semana es exigente.
5. **Cuentas con masa crítica.** Gemelos, Frecuencias, clubes y reseñas mejoran con más gente. Con 100 usuarios están medio vacíos. Hay que enseñar lo que funciona con 1 persona (puntuar, curva, AUX) y esconder o rellenar lo que necesita 1.000.
6. **Competencia y novedad.** Hay muchos «Letterboxd de la música» en inglés, ninguno dominante en español que yo haya encontrado. Es una oportunidad real, pero también una señal: ninguno ha despegado de forma masiva.

## 5. Métricas que hay que vigilar desde el primer día
| Métrica | Va bien | Va mal | Cómo se mide |
|---|---|---|---|
| **Activación**: visitas que puntúan ≥ 1 tema | ≥ 35 % | < 15 % | `landing` → `primera_nota` |
| Discos completados por quien empieza uno | ≥ 40 % | < 20 % | `primera_nota` → `disco_completado` |
| **Comparten** al completar | ≥ 20 % | < 5 % | `disco_completado` → `compartir_hecho` |
| Registro de visitantes | ≥ 10 % | < 4 % | `landing` → `registro` |
| **D1** (registrados que vuelven al día siguiente) | ≥ 30 % | < 15 % | `vuelta` con `dias_desde_registro` = 1 |
| **D7** | ≥ 12 % | < 5 % | Ídem, 7 días |
| **D30** | ≥ 7 % | < 3 % | Ídem, 30 días |
| Visitas por tarjeta compartida | ≥ 0,3 | < 0,05 | `llegada_compartida` / `compartir_hecho` |
| Visualizaciones → visita por vídeo | ≥ 0,5 % | < 0,05 % | Visitas con UTM / visualizaciones |

Los umbrales son **míos**. Los de retención se apoyan en los rangos de apps sociales de §1, algo por encima de la parte baja.

## 6. Veredicto
**La app todavía no está lista para invertir en publicidad. Sí está lista para una beta cerrada en cuanto se arreglen 4 cosas.** El producto central (puntuar canción a canción, la curva y AUX Battle) es bueno, se entiende en segundos y tiene un formato probado en TikTok detrás. Pero hoy:
1. **no se puede medir nada** (no hay analítica);
2. **no sé si las cuentas funcionan en producción**: sin cuentas no hay retención;
3. **la tarjeta de compartir no lleva a ningún sitio**: no tiene dirección y lleva la marca antigua;
4. **legalmente no se puede abrir**: falta el aviso legal con los datos del titular.

Orden: arreglar eso (1-2 semanas) → beta de 2-3 semanas midiendo D1 y D7 → si D7 ≥ 10 %, orgánico constante → solo después, una prueba pequeña de pago. Invertir antes en anuncios sería pagar por llenar un cubo agujereado.

---
### Revisión crítica (papel de estratega)
Lo que cambié tras releerlo:
- En el primer borrador el escenario B a 6 meses llegaba a 5.000 registrados. Lo bajé a 2.000 porque la visualización → visita del 1 % que usaba no tenía apoyo: la única referencia (1-3 % de clics en el perfil) es **sobre quien ya entra al perfil**, no sobre quien ve el vídeo.
- Añadí el supuesto común de que, sin cuentas en producción, los registros son 0. Es obvio, pero es lo más probable que falle.
- Quité cualquier comparación con el crecimiento de Letterboxd como objetivo: no es comparable, y ponerla como meta es humo.
