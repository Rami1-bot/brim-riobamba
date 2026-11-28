"""Paso 5. Compara lo que acabas de calcular (resultados/) con las tablas originales del equipo
(resultados_equipo/, generadas el 27 nov 2026). Si todo dice OK, el análisis se reprodujo.

Uso:  python 05_verificar.py
"""
import numpy as np
import pandas as pd
import config as c

ORIGINAL = c.RAIZ / "resultados_equipo"
TOLERANCIA = 0.01   # mm o cm; el margen de error del Gumbel (ic90) es aleatorio y se compara aparte

if not (c.RESULTADOS / "resumen.json").exists() or not (c.INTERMEDIOS / "mensual_era5.csv").exists():
    raise SystemExit("❌ Faltan resultados nuevos: los pasos 2 y 3 no terminaron. Revisa sus errores antes de verificar.")
todo_ok = True
for archivo in sorted(ORIGINAL.glob("*.csv")):
    a, b = pd.read_csv(archivo), pd.read_csv(c.RESULTADOS / archivo.name)
    cols = [k for k in a.columns if pd.api.types.is_numeric_dtype(a[k]) and k in b.columns]
    dif = {k: float(np.nanmax(np.abs(a[k].values - b[k].values))) for k in cols} if len(a) == len(b) else {"filas": np.inf}
    peor = max(dif, key=dif.get)
    lim = 0.1 if peor.startswith("ic90") else TOLERANCIA
    ok = dif[peor] <= lim
    todo_ok &= ok
    print(f"{'OK ' if ok else 'NO '} {archivo.name:30s} diferencia máxima {dif[peor]:.4f} ({peor})")
print("\nEl análisis se reprodujo." if todo_ok else "\nHay diferencias: revisa las filas marcadas con NO.")
