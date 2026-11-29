# Medidas estimadas del Colegio Maldonado (a ojo, 27 nov 2026)

Son **estimaciones** para bloquear la maqueta, no medidas de obra. Error esperado ±10-15 %. Se reemplazan apenas haya una medición real (visita, cinta o plano del colegio).

## Validación con OpenStreetMap (27 nov, 20:10)
La relación OSM [3572455 «Colegio Maldonado»](https://www.openstreetmap.org/relation/3572455) tiene el contorno real (`01_Entrada/osm/colegio_maldonado_rel3572455.json`; entorno de 120 m con 27 edificios y calles en `entorno_120m.json`). Etiquetas: `building=school`, `building:levels=3`, `height=15`, `roof:material=roof_tiles`, `roof:shape=gabled`.

| | A ojo | OSM |
|---|---|---|
| Contorno exterior | 70 × 44 m | **70,5 × 47,5 m** (8 vértices: incluye el anexo del gimnasio), 3.343 m² |
| Patio 1 | 12,5 × 21 m | **12,9 × 20,0 m**, 259 m² |
| Patio 2 | 12,5 × 21 m | **12,8 × 19,7 m**, 252 m² |
| Altura | 15-16 m | **15 m** |
| Orientación | — | eje largo a ~50° del este |

**Usar el contorno OSM como base del modelo**; las alturas de piso y los detalles siguen siendo estimación.

## Referencias usadas
- **Frente de 70 m** (tesis UNACH) como escala del plano de planta baja de 1921 (INPC, escala 1:100): 1.077 px = 70 m → 0,065 m/px.
- **Personas (~1,70 m) y autos sedán (~1,45 m de alto)** junto a la fachada en `fotos_redes/maps05_fachada_frontal_2018.jpg` → ~0,036 m/px a nivel de calle.
- **Balaustrada (~0,95 m)** como regla en las galerías del patio (`maps23`).

## Planta (del plano de 1921)
| Elemento | Medida estimada |
|---|---|
| Bloque principal | 70 × 44 m (la tesis dice 70 × 40) |
| Patios (2, simétricos) | ~12,5 × 21 m cada uno (~265 m²) |
| Patio con sus galerías | ~20 × 28 m |
| Corredores/galerías alrededor del patio | ~3,5 m de ancho |
| Separación entre columnas del patio | ~3,5-4 m |
| Gran salón de estudio (centro) | ~12 × 26 m |
| Vestíbulo + escalera imperial | ~12 m de ancho, ~7 m de fondo el vestíbulo |
| Gimnasio (anexo trasero, «Campo de sport» detrás) | ~20 × 9 m |
| Crujías de aulas en el perímetro | ~7-8 m de fondo |

## Alturas (de las fotos)
| Elemento | Medida estimada |
|---|---|
| Planta baja (zócalo de piedra almohadillada) | ~5,5-6 m |
| Primer piso alto | ~4,5 m |
| Segundo piso alto | ~4,5-5 m |
| Hasta la cornisa | ~15-16 m |
| Hasta el pretil | ~17 m |
| Remate del reloj | ~20 m |
| Arcos de la entrada | ~2,5 m de luz, ~5 m de alto |
| Barandas de galería | ~0,95 m |

Las fotos muestran **tres niveles** (planta baja + dos galerías en el patio). El plano de la INPC solo cubre planta baja y «segunda planta», así que el tercer nivel se modela repitiendo el segundo.

## Cubierta y agua (lo clave para el reto)
- La foto aérea (`maps35`) muestra una **cubierta roja a varias aguas** alrededor de los dos patios, no un techo plano. Debajo puede haber losa (VisitaEcuador dice «cubierta de losa»): modelar la losa con tejado encima.
- **Bajante metálico** visible en la esquina interior del patio (`maps23`). Parte del agua del techo **cae hacia los patios**, y de ahí tiene que salir por los desagües del patio. Ese es el punto débil que conviene mostrar.
- Superficie de techo ≈ 70 × 44 − 2 × 265 ≈ **2.550 m²**. Si ~40 % escurre hacia los patios, junto con los propios patios (~530 m²) suman ~1.550 m² que drenan hacia adentro.
- **Por cada 10 mm de lluvia:** ~25 m³ caen sobre el techo y ~15 m³ terminan en los patios, que tienen que evacuarlos. Es solo un orden de magnitud: falta saber cuántos desagües hay y de qué tamaño.

## Sigue faltando
- La pendiente real del techo y el tipo de material (teja o plancha).
- Número y diámetro de bajantes y desagües.
- ~~El nivel del piso del patio frente a la calle.~~ Ver «Desniveles».

## Desniveles con la calle (dato de Alexis, 27 nov, a ojo)
- **Entrada principal** (Primera Constituyente, frente al Parque Sucre): el piso interior queda **~60 cm sobre la vereda**, con gradas.
- **Portón del patio trasero:** también **~60 cm**, salvado con una **rampa**.
- Consecuencia para el modelo: el agua de la calle tendría que subir ~60 cm para entrar. Lo que pasó el 17 nov (agua acumulada en los alrededores) afecta el acceso y la evacuación, pero no inunda el edificio. **El riesgo interno es el agua del techo que baja a los patios**: si los desagües se tapan con granizo u hojas, el patio se llena porque no puede drenar hacia una calle que ya está anegada.
- Por confirmar: hacia dónde baja la rampa y si tiene rejilla al pie.
