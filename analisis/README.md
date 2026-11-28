# Análisis reproducible · Lluvias intensas en el Colegio Pedro Vicente Maldonado (Riobamba)

Reto 10 · CoAfina 2026 · Equipo Luminaris

> No es un pronóstico ni una evaluación oficial de riesgo. Es material para conversar y prepararse.

## Qué hace

| Paso | Script | Qué hace | Tarda |
|---|---|---|---|
| 1 | `01_descargar_era5.py` | Descarga ERA5-Land y ERA5 hora a hora (1990–2026) en el punto del colegio | 5–30 min |
| 2 | `02_series_desde_horas.py` | Convierte las ~323.000 horas en series mensuales y diarias, máximos anuales y control de calidad | ~5 s |
| 3 | `03_resultados.py` | Calibra con la estación ESPOCH, ajusta Gumbel, aplica las ecuaciones del INAMHI y calcula el agua en los patios y El Niño | ~5 s |
| 4 | `04_graficas.py` | Genera los 11 gráficos en PNG y SVG | ~10 s |
| 5 | `05_verificar.py` | Compara tus resultados con las tablas originales del equipo | 1 s |
| 6 | `06_consolidar_web.py` | Junta todo en `datos_web/datos_web.json` para la página | 1 s |

## Cómo correrlo

```bash
python -m venv .venv && source .venv/bin/activate      # en Windows: .venv\Scripts\activate
pip install -r requirements.txt
python 01_descargar_era5.py
python 02_series_desde_horas.py
python 03_resultados.py
python 04_graficas.py
python 05_verificar.py
python 06_consolidar_web.py resultados ../datos_web/datos_web.json
```

Para el paso 1 necesitas una cuenta gratuita en el [Climate Data Store de Copernicus](https://cds.climate.copernicus.eu), tu clave en `~/.cdsapirc` ([instrucciones](https://cds.climate.copernicus.eu/how-to-api)) y aceptar la licencia de los dos datasets en su página.

## Datos de entrada

| Archivo | Qué es | Fuente |
|---|---|---|
| `datos_entrada/espoch_mensual.csv` | Lluvia y temperatura de cada mes, 2012–2025 (falta 2022), copiadas de los 13 anuarios en PDF | ESPOCH, Estación Agrometeorológica |
| `datos_entrada/espoch_extremos_temp_anual.csv` | Temperaturas mínima y máxima absolutas de cada año | ESPOCH |
| `datos_entrada/inamhi_coeficientes.csv` | Ecuaciones i = K·T^m·t^n (cuadros 27 y 72) | INAMHI (2015, versión 2019) |
| `config.py` | Punto del colegio, área del techo y **supuestos del equipo** (40 % del techo hacia los patios, 530 m² de patios, desagües de 0, 5 y 10 L/s) | Revista Conrado 2024 y equipo |

## Decisiones de método

- **ERA5 es un reanálisis**, no una medición: un modelo que combina observaciones. Su celda (~9 km en ERA5-Land) incluye laderas más húmedas que el valle de Riobamba.
- **Calibración:** lluvia total de la estación ÷ lluvia total de ERA5-Land en los mismos 156 meses = **0,228**. Este factor sale de **totales mensuales**, así que sirve para meses y años. **No sirve para aguaceros de una hora.** Por eso los escenarios de los patios usan las ecuaciones del INAMHI y no ERA5.
- **Si ERA5-Land viene acumulada** desde las 00 UTC, el paso 2 la desacumula de forma automática. Las restas dejan valores negativos minúsculos (~−0,00003 mm), que se tratan como cero.
- **Hora local:** se usa UTC−5. Los años y las temporadas se cuentan en hora de Ecuador.
- **Gumbel:** se ajusta por el método de los momentos sobre los 36 máximos anuales (1990–2025). El margen del 90 % sale de 2.000 remuestreos con semilla fija (42).
- **INAMHI:** en los límites de 30 y 120 minutos se usa el tramo inferior, igual que en las tablas impresas.
- **Patios:** volumen = lluvia × (0,40 × 2.583,64 + 530) m²; lo que queda = volumen − desagüe (L/s) × 3,6 × horas; altura = lo que queda ÷ 530 m². Se supone lluvia pareja durante el aguacero.

## Verificación

**Reproducido con datos reales el 28 de noviembre de 2026.** Se descargaron de nuevo ERA5-Land y ERA5 desde el Climate Data Store: 323.352 horas cada uno, de 1990-01-01 a 2026-11-20, sin huecos. Al correr la cadena completa, `05_verificar.py` confirma que **todas las tablas coinciden con las originales del equipo** (diferencia máxima 0,003 mm). Solo cambia el margen del 90 % del Gumbel, en menos de 0,07 mm, porque sale de remuestreos aleatorios. La tendencia de la lluvia anual (+24 mm por década) y los puestos de El Niño (20, 28 y 17 de 35) salen iguales.

Detalles que encontramos al reproducir:
- El CDS entrega **un CSV por variable** dentro del zip (temperatura y lluvia por separado): el paso 1 los une por hora.
- En la serie de tiempo de ERA5-Land, la lluvia **ya viene horaria**, no acumulada.
- Al pasar de UTC a la hora de Ecuador, las primeras 5 horas caen en 1989: ese año se excluye de las series anuales.

También está el cuaderno **`Reto10_Colab.ipynb`** para correr todo en Google Colab, sin instalar nada.

## Límites

- ERA5 no ve chaparrones cortos y localizados.
- La estación está a 4,6 km del colegio, le falta 2022 y no publica datos horarios.
- Las curvas del INAMHI usan registros que llegan hasta 2010–2011.
- Las medidas de los patios, el 40 % del techo y los caudales de los desagües son estimaciones del equipo.

## Licencias

Código: MIT. Textos y gráficos: CC BY 4.0. Contiene datos modificados del Copernicus Climate Change Service (2026), CC BY 4.0.
