"""Paso 2. De las ~323.000 horas de ERA5 a series mensuales, diarias y máximos anuales.

Entrada:  era5_crudo/era5land.csv y era5_crudo/era5.csv   (del paso 1)
Salida:   intermedios/*.csv y intermedios/control_calidad.json

Uso:  python 02_series_desde_horas.py
"""
import json
import numpy as np
import pandas as pd
import config as c


def columna(df, opciones):
    for o in opciones:
        for col in df.columns:
            if col.lower() == o:
                return col
    raise KeyError(f"No encuentro ninguna de {opciones} en {list(df.columns)}")


def leer_horas(nombre):
    """Lee el CSV del CDS y devuelve lluvia (mm/h) y temperatura (°C) en hora de Ecuador."""
    df = pd.read_csv(c.ERA5_CRUDO / f"{nombre}.csv")
    t = pd.to_datetime(df[columna(df, ["valid_time", "time", "date"])], utc=True)
    lluvia = df[columna(df, ["tp", "total_precipitation"])].astype(float).values * 1000  # m -> mm
    temp = df[columna(df, ["t2m", "2m_temperature"])].astype(float).values - 273.15      # K -> °C
    s = pd.DataFrame({"lluvia": lluvia, "temp": temp}, index=t).sort_index()
    s = s[~s.index.duplicated()]

    # ERA5-Land "clásico" entrega la lluvia ACUMULADA desde las 00 UTC. Si es así, la desacumulo.
    sube = (s.lluvia.diff().fillna(0)[s.index.hour != 1] >= -1e-6).mean()
    acumulada = sube > 0.99   # una serie horaria normal baja muchas veces; una acumulada casi nunca
    if acumulada:
        h = s.lluvia.diff()
        h[s.index.hour == 1] = s.lluvia[s.index.hour == 1]
        s["lluvia"] = h.fillna(s.lluvia)
    print(f"{nombre}: {len(s)} horas, lluvia {'acumulada -> desacumulada' if acumulada else 'ya era horaria'}")
    s.index = s.index.tz_convert(c.HUSO_HORARIO).tz_localize(None)
    return s, acumulada


def control_calidad(s, acumulada):
    esperado = pd.date_range(s.index.min(), s.index.max(), freq="h")
    return {
        "inicio": str(s.index.min()), "fin": str(s.index.max()), "n_horas": len(s),
        "horas_esperadas": len(esperado), "huecos": len(esperado.difference(s.index)),
        "lluvia_negativa": int((s.lluvia < 0).sum()), "lluvia_min": float(s.lluvia.min()),
        "lluvia_max_hora": float(s.lluvia.max()), "lluvia_era_acumulada": bool(acumulada),
        "temp_min": float(s.temp.min()), "temp_max": float(s.temp.max()),
    }


def maximos_anuales(s):
    """Para cada año completo: la hora, las 3 h y las 24 h seguidas más lluviosas."""
    ll = s.lluvia.clip(lower=0).asfreq("h", fill_value=0)
    filas = []
    for anio in range(int(c.INICIO[:4]), int(c.FIN[:4])):  # 2026 está incompleto
        fila = {"anio": anio}
        for horas in (1, 3, 24):
            r = ll.rolling(horas).sum()
            r = r[r.index.year == anio]
            fila[f"max{horas}h_mm"] = round(float(r.max()), 3)
            fila[f"fin_max{horas}h"] = r.idxmax().strftime("%Y-%m-%d %H:%M")
        filas.append(fila)
    return pd.DataFrame(filas)


if __name__ == "__main__":
    c.INTERMEDIOS.mkdir(exist_ok=True)
    series, calidad, records = {}, {}, {}
    for nombre in ("era5land", "era5"):
        s, acum = leer_horas(nombre)
        series[nombre] = s
        calidad[nombre] = control_calidad(s, acum)
        dia = s.lluvia.clip(lower=0).resample("D").sum()
        records[nombre] = {
            "dia_mas_lluvioso": [str(dia.idxmax().date()), round(float(dia.max()), 1)],
            "hora_mas_lluviosa": [str(s.lluvia.idxmax()), round(float(s.lluvia.max()), 1)],
            "dias_mayor_20mm_por_decada": {f"{d}s": int((dia[(dia.index.year >= d) & (dia.index.year < d + 10)] >= 20).sum())
                                           for d in (1990, 2000, 2010, 2020)},
            "lluvia_anual_media_1990_2025": round(float(dia[dia.index.year <= 2025].resample("YE").sum().mean()), 0),
        }
        dia.rename("mm").to_frame().to_csv(c.INTERMEDIOS / f"diario_{nombre}.csv", index_label="fecha")

    mensual = pd.concat({n: s.resample("MS").agg({"lluvia": "sum", "temp": "mean"}) for n, s in series.items()}, axis=1)
    mensual.columns = [f"{n}_{'mm' if v == 'lluvia' else 'temp_C'}" for n, v in mensual.columns]
    mensual.insert(0, "mes", mensual.index.month)
    mensual.insert(0, "anio", mensual.index.year)
    mensual.round(3).to_csv(c.INTERMEDIOS / "mensual_era5.csv", index=False)

    maximos_anuales(series["era5land"]).to_csv(c.INTERMEDIOS / "maximos_anuales_crudo.csv", index=False)

    # Temporadas de lluvia (noviembre a mayo): máximo de 24 h y días con 20 mm o más (ERA5-Land, sin calibrar)
    ll = series["era5land"].lluvia.clip(lower=0).asfreq("h", fill_value=0)
    r24, dia = ll.rolling(24).sum(), ll.resample("D").sum()
    filas = []
    for a in range(1990, 2025):
        ini, fin = pd.Timestamp(f"{a}-11-01"), pd.Timestamp(f"{a + 1}-06-01")
        filas.append({"temporada": f"{a}-{a + 1}", "max24h_mm_crudo": round(float(r24[ini:fin - pd.Timedelta('1h')].max()), 3),
                      "dias_mayor_20mm_crudo": int((dia[ini:fin - pd.Timedelta('1D')] >= 20).sum())})
    pd.DataFrame(filas).to_csv(c.INTERMEDIOS / "temporadas_crudo.csv", index=False)
    json.dump({"control_calidad": calidad, "records": records},
              open(c.INTERMEDIOS / "control_calidad.json", "w"), indent=1, ensure_ascii=False)
    print("Listo: intermedios/")
