"""Paso 3. Calibración con la ESPOCH, aguaceros (Gumbel + INAMHI), patios del colegio y El Niño.

Entrada:  intermedios/ (paso 2) y datos_entrada/ (estación ESPOCH e INAMHI)
Salida:   resultados/*.csv y resultados/*.json  (las tablas que usa la página)

Uso:  python 03_resultados.py
"""
import json
import numpy as np
import pandas as pd
import config as c

LETRAS = list("EFMAMJJASOND")
MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]
EULER = 0.5772156649


def guardar(df, nombre):
    df.round(3).to_csv(c.RESULTADOS / nombre, index=False)


# ---------- Gumbel por el método de los momentos ----------
def gumbel(valores, T):
    beta = np.sqrt(6) * np.std(valores, ddof=1) / np.pi
    mu = np.mean(valores) - EULER * beta
    return mu + beta * (-np.log(-np.log(1 - 1 / np.asarray(T, float))))


def gumbel_ic90(valores, T):
    rng = np.random.default_rng(c.SEMILLA)
    sims = np.array([gumbel(rng.choice(valores, len(valores)), T) for _ in range(c.N_BOOTSTRAP)])
    return np.percentile(sims, 5, axis=0), np.percentile(sims, 95, axis=0)


# ---------- INAMHI: i = K * T^m * t^n ----------
COEF = pd.read_csv(c.ENTRADA / "inamhi_coeficientes.csv")


def inamhi_mm(codigo, t_min, T):
    """Lluvia (mm) de un aguacero de t_min minutos que se repite cada T años."""
    tramos = COEF[COEF.codigo == codigo]
    # En los límites (30 y 120 min) se usa el tramo inferior, como en las tablas impresas del INAMHI
    f = tramos[(tramos.t_min <= t_min) & (t_min <= tramos.t_max)].iloc[0]
    intensidad = f.K * T ** f.m * t_min ** f.n
    return intensidad, intensidad * t_min / 60


def nombre_duracion(t):
    return f"{t} min" if t < 60 else f"{t // 60} h"


if __name__ == "__main__":
    c.RESULTADOS.mkdir(exist_ok=True)
    era = pd.read_csv(c.INTERMEDIOS / "mensual_era5.csv")
    est = pd.read_csv(c.ENTRADA / "espoch_mensual.csv")
    ext = pd.read_csv(c.ENTRADA / "espoch_extremos_temp_anual.csv")

    # ---------- 1. Estación ESPOCH frente a ERA5 (mes a mes) ----------
    m = est.merge(era, on=["anio", "mes"]).dropna(subset=["lluvia_mm"])
    m = m[m.anio.between(*c.ANIOS_CALIBRACION)]
    comp = {"fuente": "Anuarios ESPOCH 2012-2025 (sin 2022) vs C3S ERA5-Land y ERA5", "lluvia": {}, "r_anual": {}}
    anual = m.groupby("anio")[["lluvia_mm", "era5land_mm", "era5_mm"]].sum()
    for prod, col in (("ERA5-Land", "era5land_mm"), ("ERA5", "era5_mm")):
        f = m.lluvia_mm.sum() / m[col].sum()
        err = m[col] * f - m.lluvia_mm
        comp["lluvia"][prod] = {"factor": f, "r": m.lluvia_mm.corr(m[col]),
                                "r_spearman": m.lluvia_mm.corr(m[col], method="spearman"),
                                "sesgo_crudo_mm": float((m[col] - m.lluvia_mm).mean()),
                                "rmse_cal_mm": float(np.sqrt((err ** 2).mean())), "mae_cal_mm": float(err.abs().mean())}
        comp["r_anual"][prod] = anual.lluvia_mm.corr(anual[col])
    F = comp["lluvia"]["ERA5-Land"]["factor"]
    lluviosa = m.mes.isin([2, 3, 4, 10, 11])
    comp["factor_lluviosa"] = m[lluviosa].lluvia_mm.sum() / m[lluviosa].era5land_mm.sum()
    comp["factor_seca"] = m[~lluviosa].lluvia_mm.sum() / m[~lluviosa].era5land_mm.sum()
    comp["temperatura"] = {"est_media": m.temp_media_C.mean(), "L_media": m.era5land_temp_C.mean(),
                           "E_media": m.era5_temp_C.mean(), "sesgo_L": (m.era5land_temp_C - m.temp_media_C).mean(),
                           "sesgo_E": (m.era5_temp_C - m.temp_media_C).mean(),
                           "est_min_abs": ext.temp_min_abs_C.min(), "est_max_abs": ext.temp_max_abs_C.max()}
    comp["estacion"] = {"anual_media": anual.lluvia_mm.mean(), "anual_min": anual.lluvia_mm.min(),
                        "anual_max": anual.lluvia_mm.max(), "anio_min": int(anual.lluvia_mm.idxmin()),
                        "anio_max": int(anual.lluvia_mm.idxmax())}
    json.dump(comp, open(c.RESULTADOS / "comparacion_espoch.json", "w"), indent=1, ensure_ascii=False,
              default=float)

    m.rename(columns={"lluvia_mm": "espoch_mm", "temp_media_C": "espoch_temp_C"}).to_csv(
        c.RESULTADOS / "espoch_vs_era5_mensual.csv", index=False)
    a = anual.rename(columns={"lluvia_mm": "espoch_mm"}).reset_index()
    a["era5land_cal_mm"] = a.era5land_mm * F
    a["razon_espoch_era5land"] = a.espoch_mm / a.era5land_mm
    a = a.merge(m.groupby("anio").temp_media_C.mean().rename("espoch_temp_media_C"), left_on="anio", right_index=True)
    a = a.merge(ext.rename(columns={"temp_min_abs_C": "espoch_temp_min_abs_C", "temp_max_abs_C": "espoch_temp_max_abs_C"}),
                on="anio", how="left")
    guardar(a, "espoch_vs_era5_anual.csv")

    # ---------- 2. Factor y clima por mes ----------
    g = m.groupby("mes")
    fm = pd.DataFrame({"mes": MESES, "espoch_media_mm": g.lluvia_mm.mean().values,
                       "espoch_min_mm": g.lluvia_mm.min().values, "espoch_max_mm": g.lluvia_mm.max().values,
                       "era5land_media_mm": g.era5land_mm.mean().values,
                       "factor": (g.lluvia_mm.sum() / g.era5land_mm.sum()).values,
                       "correlacion": [x.lluvia_mm.corr(x.era5land_mm) for _, x in g],
                       "espoch_temp_C": g.temp_media_C.mean().values, "era5land_temp_C": g.era5land_temp_C.mean().values,
                       "era5_temp_C": g.era5_temp_C.mean().values})
    guardar(fm, "factor_por_mes.csv")
    guardar(pd.DataFrame({"mes": LETRAS, "espoch_mm": fm.espoch_media_mm,
                          "era5land_mm_calibrado": fm.era5land_media_mm * F}), "climatologia_mensual.csv")

    # ---------- 3. Lluvia de cada año 1990-2025 ----------
    sa = era[era.anio.between(1990, 2025)].groupby("anio").era5land_mm.sum().rename("era5land_mm_crudo").reset_index()
    sa["era5land_mm_calibrado"] = sa.era5land_mm_crudo * F
    sa = sa.merge(anual.lluvia_mm.rename("espoch_mm"), left_on="anio", right_index=True, how="left")
    guardar(sa, "serie_anual.csv")

    # ---------- 4. Aguaceros: Gumbel sobre ERA5-Land frente al INAMHI ----------
    mx = pd.read_csv(c.INTERMEDIOS / "maximos_anuales_crudo.csv")
    out = mx[["anio"]].copy()
    for h in (1, 3, 24):
        out[f"max{h}h_mm_crudo"] = mx[f"max{h}h_mm"]
        out[f"max{h}h_mm_cal"] = mx[f"max{h}h_mm"] * F
    out["fecha_max1h"], out["fin_max24h"] = mx.fin_max1h, mx.fin_max24h
    guardar(out, "maximos_anuales.csv")

    filas = []
    for h in (1, 3, 24):
        cal = out[f"max{h}h_mm_cal"].values
        bajo, alto = gumbel_ic90(cal, c.T_ANIOS)
        for i, T in enumerate(c.T_ANIOS):
            fila = {"duracion": f"{h} h", "T_anios": T, "era5land_cal_mm": gumbel(cal, T), "ic90_bajo": bajo[i],
                    "ic90_alto": alto[i], "era5land_crudo_mm": gumbel(out[f"max{h}h_mm_crudo"].values, T)}
            if h in (1, 24):
                fila["inamhi_espoch_mm"] = inamhi_mm("M1036", h * 60, T)[1]
                fila["inamhi_aeropuerto_mm"] = inamhi_mm("M0057", h * 60, T)[1]
            filas.append(fila)
    guardar(pd.DataFrame(filas), "periodos_retorno.csv")

    idf = [{"estacion": e, "codigo": cod, "duracion_min": t, "T_anios": T,
            "intensidad_mm_h": inamhi_mm(cod, t, T)[0], "lluvia_mm": inamhi_mm(cod, t, T)[1]}
           for e, cod in (("Riobamba-ESPOCH", "M1036"), ("Riobamba Aeropuerto", "M0057"))
           for t in c.DURACIONES_IDF_MIN for T in c.T_IDF]
    guardar(pd.DataFrame(idf), "idf_inamhi.csv")

    # ---------- 5. El agua en los patios ----------
    aporte = c.FRACCION_TECHO_A_PATIOS * c.TECHO_M2 + c.PATIOS_M2
    filas = []
    for t in c.ESCENARIOS_DURACION_MIN:
        for T in c.T_ANIOS:
            mm = inamhi_mm("M1036", t, T)[1]
            vol = mm / 1000 * aporte
            fila = {"duracion": nombre_duracion(t), "T_anios": T, "lluvia_mm": mm, "volumen_a_patios_m3": vol}
            for q in c.DESAGUES_LS:
                fila[f"cm_desague_{q}ls"] = max(0, vol - q * 3.6 * t / 60) / c.PATIOS_M2 * 100
            filas.append(fila)
    guardar(pd.DataFrame(filas), "escenarios_patios.csv")

    # ---------- 6. El Niño: temporadas de noviembre a mayo ----------
    tc = pd.read_csv(c.INTERMEDIOS / "temporadas_crudo.csv")
    era["temporada"] = np.where(era.mes >= 11, era.anio.astype(str) + "-" + (era.anio + 1).astype(str),
                                (era.anio - 1).astype(str) + "-" + era.anio.astype(str))
    novmay = era[era.mes.isin([11, 12, 1, 2, 3, 4, 5])]
    est["temporada"] = np.where(est.mes >= 11, est.anio.astype(str) + "-" + (est.anio + 1).astype(str),
                                (est.anio - 1).astype(str) + "-" + est.anio.astype(str))
    en = est[est.mes.isin([11, 12, 1, 2, 3, 4, 5])].groupby("temporada").lluvia_mm.agg(["sum", "count"])
    en = en[en["count"] == 7]["sum"].rename("espoch_mm")
    tn = tc.assign(el_nino_fuerte=np.where(tc.temporada.isin(c.EL_NINO_FUERTE), "si", "no"))
    tn["lluvia_nov_may_mm_cal"] = tn.temporada.map(novmay.groupby("temporada").era5land_mm.sum()) * F
    tn["max24h_mm_cal"] = tn.max24h_mm_crudo * F
    tn = tn.merge(en, left_on="temporada", right_index=True, how="left")
    guardar(tn[["temporada", "el_nino_fuerte", "lluvia_nov_may_mm_cal", "max24h_mm_cal", "dias_mayor_20mm_crudo",
                "espoch_mm"]], "temporadas_el_nino.csv")

    # ---------- 7. Noviembre de 2026 ----------
    d = pd.read_csv(c.INTERMEDIOS / "diario_era5land.csv", parse_dates=["fecha"])
    d = d[(d.fecha >= "2026-11-01") & (d.fecha <= c.FIN)]
    guardar(pd.DataFrame({"fecha": d.fecha.dt.strftime("%Y-%m-%d"), "era5land_mm_crudo": d.mm,
                          "era5land_mm_cal": d.mm * F}), "noviembre_2026_diario.csv")

    # ---------- 8. Resumen con las cifras clave ----------
    resumen = {"factor_calibracion": F, "area_aporte_patios_m2": aporte,
               "m3_por_10mm": 10 / 1000 * aporte,
               "tendencia_lluvia_anual_mm_decada": np.polyfit(sa.anio, sa.era5land_mm_calibrado, 1)[0] * 10,
               "tendencia_max24h_cal_mm_decada": np.polyfit(out.anio, out.max24h_mm_cal, 1)[0] * 10,
               "ranking_el_nino_de_35": {t: int(tn.lluvia_nov_may_mm_cal.rank(ascending=False)[tn.temporada == t].iloc[0])
                                         for t in c.EL_NINO_FUERTE}}
    json.dump(resumen, open(c.RESULTADOS / "resumen.json", "w"), indent=1, default=float)
    print(json.dumps(resumen, indent=1, default=float))
    print("Listo: resultados/")
