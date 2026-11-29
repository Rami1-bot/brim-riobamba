# Maqueta 3D del Colegio Pedro Vicente Maldonado (código completo)

Equipo Luminaris · Reto 10 · CoAfina 2026

Aquí está todo lo que se usó para construir la maqueta 3D y la simulación del agua en los patios. Las carpetas tienen la misma estructura que el proyecto original, así los scripts encuentran sus archivos sin cambiar rutas.

## Si solo quieres ponerlo en la página

Usa `02_Proceso/web/`. Es el visor interactivo ya armado: el colegio en 3D, la lluvia, la curva del agua y el reproductor. Copia la carpeta completa (con `assets/`) dentro del sitio y mételo con un iframe. Las instrucciones paso a paso están en `02_Proceso/web/INTEGRACION.md`.

Ojo: el visor carga three.js y el decodificador Draco desde un CDN, así que necesita internet.

Los tres videos de 10 segundos (`videos/`) sirven para la página o para el video de 5 minutos:

- `video_patio_tapado.mp4`: el patio se llena con el desagüe tapado.
- `video_patio_abierto.mp4`: el mismo aguacero con el desagüe libre.
- `video_orbita.mp4`: vuelta de cámara alrededor del edificio.

## Qué hay en cada carpeta

`02_Proceso/modelo_3d/`
- `colegio_maldonado.blend`: el modelo sin texturas. `colegio_maldonado_tex.blend`: con texturas (es el que se exporta a la web). `colegio_maldonado_base.blend`: la primera versión, solo volúmenes.
- `colegio_maldonado.glb`: el modelo exportado.
- `geometria_local.json`: el contorno del edificio sacado de OpenStreetMap, pasado a metros.
- `techo_captacion.json`: las áreas de techo que mandan agua a cada patio.
- `medidas_estimadas.md`: qué medidas son reales y cuáles se estimaron, y de dónde sale cada una.
- `scripts/`: el código de Python para Blender (ver abajo).

`02_Proceso/simulacion/`
- `balance_patio.py`: el cálculo del agua en los patios (lluvia que entra menos lo que sale por el desagüe). De aquí salen los 3,6 cm con el desagüe libre y los 10,9 cm con el desagüe tapado.
- `escenarios.csv` y `escenarios_web.json`: los resultados que usa el visor.
- `mantaflow_patio.py` y los dos `.blend`: la simulación de fluidos que se ve en los videos. Las cachés de esa simulación pesan casi 2 GB y no van en el paquete; se rehacen corriendo el script.
- `ARQUITECTURA_SIMULACION.md` y `RESUMEN_SIMULACION.md`: cómo funciona todo y qué resultados dio.

`01_Entrada/`
- `osm/`: los datos de OpenStreetMap del colegio y su entorno.
- `texturas_polyhaven/`: texturas de Poly Haven (CC0), con su `CREDITOS.md`.

## Cómo rehacerlo desde cero

Hace falta Blender 5.x y Python 3. Desde la carpeta `02_Proceso/modelo_3d/`, en este orden:

```
python scripts/osm_a_local.py
blender -b --factory-startup -P scripts/modelar_colegio.py
blender -b colegio_maldonado.blend -P scripts/fachada_detallada.py
blender -b colegio_maldonado.blend -P scripts/anexo_trasero.py
blender -b colegio_maldonado.blend -P scripts/texturizar.py
blender -b colegio_maldonado_tex.blend -P scripts/corregir_normales.py
blender -b colegio_maldonado_tex.blend -P scripts/exportar_web.py
```

El último paso escribe `02_Proceso/web/assets/colegio.glb`, que es el modelo que carga el visor.

Para las imágenes y los videos están `render_vistas.py`, `render_realista.py` y `render_video.py`. Cada script explica su uso en las primeras líneas. El render realista con Cycles es lento: unos 44 minutos para 4 vistas en una laptop.

Para la simulación, desde `02_Proceso/simulacion/`:

```
python balance_patio.py
blender -b ../modelo_3d/colegio_maldonado.blend -P mantaflow_patio.py -- 64 240 tapado
```

La resolución 64 sirve para probar. Los videos finales se hicieron con resolución alta y tardan horas.

## Límites

Es una maqueta para conversar y prepararse, no una evaluación oficial de riesgo. Algunas medidas del edificio son estimadas (están marcadas en `medidas_estimadas.md`) y la simulación supone que la lluvia cae pareja durante todo el aguacero.

## Licencias

Código: MIT. Modelo, textos y videos: CC BY 4.0, equipo Luminaris. Texturas: Poly Haven, CC0. Datos del edificio: © colaboradores de OpenStreetMap, ODbL. Lluvias: curva IDF del INAMHI, estación M0057.
