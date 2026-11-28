"""Parámetros del análisis. Todo lo que se puede discutir está aquí, en un solo lugar."""
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
ENTRADA = RAIZ / "datos_entrada"
ERA5_CRUDO = RAIZ / "era5_crudo"          # lo que baja 01_descargar_era5.py (no se sube al repo)
INTERMEDIOS = RAIZ / "intermedios"        # lo que produce 02_series_desde_horas.py
RESULTADOS = RAIZ / "resultados"          # tablas finales (las que usa la web)
GRAFICOS = RAIZ / "graficos"

# Punto del colegio (Primera Constituyente y España, Riobamba)
LAT, LON = -1.671, -78.648
INICIO, FIN = "1990-01-01", "2026-11-20"
HUSO_HORARIO = "Etc/GMT+5"                # hora de Ecuador (UTC-5); ERA5 viene en UTC

# Calibración con la estación ESPOCH (2012-2025, sin 2022)
ANIOS_CALIBRACION = (2012, 2025)

# Periodos de retorno y duraciones
T_ANIOS = [2, 5, 10, 25, 50]
T_IDF = [2, 5, 10, 25, 50, 100]
DURACIONES_IDF_MIN = [5, 10, 15, 20, 30, 60, 120, 360, 1440]
N_BOOTSTRAP, SEMILLA = 2000, 42

# Temporadas de El Niño fuerte (noviembre a mayo)
EL_NINO_FUERTE = ["1997-1998", "2015-2016", "2023-2024"]

# Colegio: datos medidos (Revista Conrado 2024) y supuestos del equipo (se pueden cambiar)
TECHO_M2 = 2583.64           # Revista Conrado 2024
PATIOS_M2 = 530              # supuesto del equipo; el plano de 1921 da ~532 m²
FRACCION_TECHO_A_PATIOS = 0.40  # supuesto del equipo
DESAGUES_LS = [0, 5, 10]     # supuesto del equipo
ESCENARIOS_DURACION_MIN = [30, 60, 1440]

COLORES = {"era5land": "#1F5F99", "espoch": "#D9822B", "era5": "#3A8A4F",
           "aeropuerto": "#8C2D04", "gris": "#666666"}
