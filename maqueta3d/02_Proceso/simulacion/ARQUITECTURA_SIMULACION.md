# Arquitectura de la simulación · «Un siglo esperando el agua»

Simulación de lo que pasa con la lluvia intensa en el Colegio Pedro Vicente Maldonado: **cuánta agua cae, por dónde va, cuánto se acumula en los patios y cuándo entra a las galerías y aulas.** Equipo Luminaris, Reto 10, CoAfina 2026.

## Idea central
El colegio está **~60 cm sobre la calle**, así que el agua de afuera difícilmente entra. El riesgo está adentro: el techo a varias aguas manda casi la mitad de la lluvia **hacia los dos patios**, que solo pueden vaciarse por sus desagües. Si los desagües se tapan con granizo u hojas, o si el alcantarillado de la calle ya está lleno, el patio sube. Pasados ~15 cm, el agua alcanza el piso de las galerías.

## Las cuatro capas

```
 [1] LLUVIA ──► [2] CAPTACIÓN ──► [3] PATIO (balance de agua) ──► [4] VISUALIZACIÓN
  intensidad      techo → canalón     V(t), h(t), desagüe          Blender (render, Mantaflow)
  (mm/h)          → bajantes          escenarios de bloqueo        visor web (deslizador)
```

### [1] Lluvia (responsable: Charles)
| Uso | Fuente | Por qué |
|---|---|---|
| Patrones (meses, años, tendencia) | ERA5-Land horario 1990-2026, calibrado ×0,23 con la estación ESPOCH | Serie larga y continua |
| **Intensidades de tormenta** (10-60 min) | **Curvas IDF del INAMHI** (en búsqueda) o estación con registro sub-horario | ERA5 **no** las capta: su máximo horario en 36 años es 9,4 mm/h, y el 17 nov marca 2,6 mm/h (celdas de 9 km que promedian la tormenta) |
| Evento real de referencia | Granizada del 17 nov 2026 (noticias, ECU 911, El Universo) | Narrativa y validación cualitativa |

**Curva IDF oficial (encontrada por OpenCode y verificada en el PDF):** INAMHI, *Determinación de ecuaciones para el cálculo de intensidades máximas de precipitación* (2015, v2 2019), Cuadro N.º 27, **estación M0057 Riobamba Aeropuerto**, p. 55 ([PDF](https://www.inamhi.gob.ec/Publicaciones/Hidrologia/ESTUDIO_DE_INTENSIDADES_V_FINAL.pdf)). i en mm/h, t en min, T en años:
- 5-30 min: i = 131,53 · T^0,2070 · t^−0,5414
- 30-120 min: i = 280,338 · T^0,1894 · t^−0,7605
- 120-1440 min: i = 563,875 · T^0,1553 · t^−0,8814

| t | T = 2 | T = 10 | T = 50 | T = 100 |
|---|---|---|---|---|
| 10 min | 43,6 | 60,9 | 85,0 | 98,1 |
| 30 min | 24,1 | 32,6 | 44,3 | 50,5 |
| 60 min | 14,2 | 19,3 | 26,1 | 29,8 |

### [2] Captación (resuelta con el modelo 3D)
Calculada desde la geometría real (contorno OSM + techo a 4 aguas de 22°), asignando cada celda de 10 cm del techo al borde más cercano (`02_Proceso/modelo_3d/techo_captacion.json`):

| Destino del agua | Área en planta |
|---|---|
| Calle (fachadas) | ~1.577 m² |
| **Patio oeste** (techo que drena hacia él) | **~719 m²** |
| **Patio este** | **~731 m²** |
| Piso de cada patio (lluvia directa) | 252 y 260 m² |

Coeficiente de escorrentía: teja 0,90; piso del patio 1,0 (cae directo). Las bajantes (4 por patio, Ø 100 mm supuesto) solo retrasan unos segundos: aunque se desborde el canalón, el agua termina en el patio igual.

### [3] Patio: balance de agua (núcleo científico)
Ecuación de continuidad en cada patio:

```
dV/dt = i(t)·(C_techo·A_techo + A_patio) − Q_desagüe(h)
h = V / A(h)      (A = patio; si h > 0,15 m, se suma el área de galerías y aulas de planta baja)
Q_desagüe(h) = min( Cd·A_rejilla·(1 − bloqueo)·√(2·g·h) ,  Q_tubería · f_calle )
```

| Parámetro | Valor inicial | Fuente o supuesto |
|---|---|---|
| Rejilla del desagüe | 0,50 × 0,50 m, 50 % de área libre | Supuesto (verificar en visita) |
| Cd (orificio) | 0,6 | Valor típico |
| Tubería de salida | Ø 150 mm, pendiente 1 %, Manning n = 0,013 → ~15 L/s | Supuesto |
| f_calle | 1 normal; 0,3 con la calle anegada (alcantarillado lleno) | Escenario del 17 nov |
| Bloqueo | 0 %, 50 %, 90 % (granizo y hojas) | Escenarios |
| Umbral de daño | **h > 0,15 m** (escalón patio → galería) | Supuesto del modelo; confirmar en visita |

**Salidas:** h(t) en cm, volumen máximo (m³), **minutos hasta que el agua entra a la galería**, minutos que tarda en vaciarse, y un mapa de escenarios (intensidad × bloqueo) que dice cuándo el colegio se inunda por dentro.

**Validación:**
- Balance de masa: lo que entra = lo que sale + lo acumulado.
- Comparar con EPA SWMM (opcional, mismo esquema de captación).
- Revisar la coherencia con las noticias del 17 nov.

**Primeros resultados (27 nov, 21:00; patio este; parámetros del desagüe SUPUESTOS):**

| Tubería | Calle | Desagüe 0 % tapado | 50 % | 90 % | 100 % (granizo) |
|---|---|---|---|---|---|
| Ø 150 mm (15 L/s) | normal | 3,5 cm | 4,2 | 7,4 | 10,5 |
| Ø 150 mm | anegada | 6,7 | 6,8 | 7,6 | 10,5 |
| Ø 100 mm | anegada | 8,5 | 8,5 | 8,7 | 10,5 |
| Ø 75 mm | anegada | 9,5 | 9,6 | 9,6 | 10,5 |

Valores máximos entre todas las tormentas de diseño (T = 2 a 100 años; 10, 30 y 60 min). Balance de masa sin error.

**Lectura:** con las tormentas oficiales, ni la de 100 años lleva el agua a los 15 cm del umbral supuesto. El edificio de 1927 aguanta su propia agua **si los desagües funcionan**. El riesgo aparece al sumar varias cosas: desagües tapados por granizo (17 nov), alcantarillado de la calle lleno, lluvias seguidas sin vaciar el patio y un escalón real menor de 15 cm. La intensidad crítica para 60 min con la calle anegada es **~57-60 mm/h**: el doble de la de 100 años.

**Prioridad de datos:** escalón patio-galería, diámetro y estado de los desagües, y cuántas bajantes hay. Una visita de 10 minutos con una cinta vuelve definitivos estos números.

### [4] Visualización
| Pieza | Herramienta | Qué muestra |
|---|---|---|
| Modelo 3D | Blender 5.2, script `modelar_colegio.py` (geometría de OSM + plano 1921) | Edificio completo, contornos externos e internos, techo, bajantes, desagües |
| **Simulación física del agua** | Mantaflow (líquido, CPU), **un patio**: entradas en las 4 bajantes con el caudal de la capa 3; desagüe abierto o tapado | Video del patio llenándose, con el tiempo comprimido (se indica en pantalla) |
| Efecto liviano | Plano de agua animado + suelo seco → mojado | Para la web y renders rápidos |
| **Visor web** | three.js + GLB con Draco (gltf-transform) en GitHub Pages | **Deslizadores «intensidad (mm/h)» y «bloqueo del desagüe (%)»** que suben el agua en los patios según la capa 3; botón 1927 / 2026 |

Mantaflow es la parte vistosa; **los números salen de la capa 3**. Mantaflow no puede resolver láminas de pocos centímetros con precisión sin una resolución muy alta. Por eso su caudal y su desagüe se calibran con el balance, y el video se presenta como ilustración del cálculo.

## Plan de cómputo (PC: Vega 8, 9,9 GB de RAM, CPU)
| Paso | Dónde | Tiempo estimado |
|---|---|---|
| Modelo 3D completo | Blender en segundo plano | ~1 min (grilla de techo a 0,25 m) |
| Balance del patio (todos los escenarios) | Python | Segundos |
| Mantaflow de prueba (resolución 64) | Blender en segundo plano | ~10-20 min |
| Mantaflow final (resolución 160-200, solo un patio) | **Durante la noche** | 2-6 h |
| Render EEVEE (video 10 s, 1080p) | Blender | ~30-60 min |

## Archivos
- `02_Proceso/modelo_3d/scripts/modelar_colegio.py`: modelo completo y captación del techo.
- `02_Proceso/modelo_3d/scripts/render_vistas.py`: renders de las cámaras.
- `02_Proceso/simulacion/balance_patio.py`: capa 3 (escenarios, gráficos, JSON para la web).
- `02_Proceso/simulacion/mantaflow_patio.py`: capa 4, simulación física de un patio (pendiente).
