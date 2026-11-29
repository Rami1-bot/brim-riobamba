# Integrar el visor en la página del proyecto

## 1. Qué es

`02_Proceso/web/` es un visor autónomo: el modelo 3D del Colegio Pedro Vicente Maldonado
(Riobamba, frente al Parque Sucre) con la simulación de una lluvia intensa en sus dos patios.
Muestra la altura del agua minuto a minuto, cuándo entra a la galería y cuándo se vacía.
Es una página estática: no necesita servidor de aplicaciones ni base de datos, se incrusta tal cual.

## 2. Incrustarlo con un iframe

Copia la carpeta `web/` completa (con `assets/`) dentro del sitio y apunta el `src` a su `index.html`:

```html
<iframe src="visor/index.html"
  title="Visor 3D: el agua de lluvia en los patios del colegio"
  width="100%" height="820" style="border:0; display:block"
  allow="fullscreen" allowfullscreen loading="lazy"></iframe>
```

- Alto recomendado: **820 px** en escritorio, nunca menos de 620 px. Por debajo de 980 px de ancho
  el visor pasa a una columna y necesita unos **1100 px** de alto para no aplastar la escena.
- `allowfullscreen` permite verlo a pantalla completa; no hacen falta otros permisos.

## 3. Archivos que necesita
- `index.html`: estructura, mandos y textos. `estilos.css`: toda la presentación.
- `visor.js`: escena 3D, física del agua y controles.
- `assets/colegio.glb`: el modelo (≈1,1 MB), con las huellas `Agua_patio_1` y `Agua_patio_2`.

Carga **three.js y el decodificador Draco por CDN**, así que el visor **requiere internet**. Sin
conexión el modelo no aparece; los mandos y las cifras siguen funcionando.

## 4. Probar en local
Desde la raíz del repositorio:

```bash
python -m http.server 8765 --directory 02_Proceso/web
```

Abre `http://localhost:8765/`. No abras `index.html` con doble clic: el navegador lo carga como
`file://` y ahí bloquea los módulos ES y la lectura de `assets/colegio.glb`; el resultado es una
página vacía o un error de CORS, no un fallo del modelo.

## 5. Qué no cambiar
Las constantes físicas de `visor.js` (`G`, `C_TECHO`, `PATIOS`, `A_PB`, `REJ`, `TUBO`, `idf()` y
`qDesague()`) deben coincidir exactamente con `02_Proceso/simulacion/balance_patio.py`: son el mismo
modelo hidráulico. Si cambias una cifra en un lado, cámbiala en el otro y compara resultados.
Tampoco renombres los nodos `Agua_patio_*` del GLB ni el paso de 30 s de la serie: la regla, la
curva y la línea de tiempo dependen de ellos.

## 6. Controles disponibles
- **Tormenta (curva IDF del INAMHI)**: periodo de retorno (2, 10, 50, 100 años) y duración (10, 30,
  60 min); el deslizador de intensidad se puede mover a mano.
- **Desagüe del patio**: porcentaje tapado, tubería (75, 100, 150 mm) y la casilla «calle anegada»,
  que reduce la salida al 30 %.
- **Supuestos**: altura del escalón entre patio y galería, de 5 a 30 cm.
- **Reproductor**: ▶/❚❚ reproducir o pausar, ↺ volver al minuto 0, la barra espaciadora equivale a
  ▶/❚❚, y la línea de tiempo se arrastra o se pulsa sobre la curva.
- **Velocidad**: ×1, ×2 y ×4 (a ×1, tres horas de tormenta duran unos 24 s).
- **Vistas**: aérea, patio este, fachada y parte trasera; el ratón orbita, desplaza y acerca.
