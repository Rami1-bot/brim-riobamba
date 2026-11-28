"""Paso 4. Gráficos (PNG y SVG) a partir de resultados/.   Uso:  python 04_graficas.py"""
import json
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from matplotlib.ticker import NullFormatter
import config as c

R, K = c.RESULTADOS, c.COLORES
plt.rcParams.update({"figure.figsize": (9, 4.8), "axes.spines.top": False, "axes.spines.right": False,
                     "axes.grid": True, "grid.alpha": .25, "font.size": 11})
FUENTE = "Fuentes: C3S ERA5-Land / ERA5 (CC BY 4.0), anuarios ESPOCH, INAMHI. Equipo Luminaris, CoAfina 2026."


def guardar(fig, nombre, titulo):
    fig.axes[0].set_title(titulo, loc="left", fontweight="bold")
    fig.text(0.01, 0.01, FUENTE, fontsize=7, color=K["gris"])
    fig.tight_layout(rect=(0, 0.03, 1, 1))
    for ext in ("png", "svg"):
        fig.savefig(c.GRAFICOS / f"{nombre}.{ext}", dpi=150)
    plt.close(fig)


if __name__ == "__main__":
    c.GRAFICOS.mkdir(exist_ok=True)
    F = json.load(open(R / "resumen.json"))["factor_calibracion"]

    p = pd.read_csv(R / "escenarios_patios.csv"); p = p[p.duracion == "1 h"]
    fig, ax = plt.subplots(); x = np.arange(len(p))
    for i, (q, col) in enumerate(zip(c.DESAGUES_LS, [K["aeropuerto"], K["espoch"], K["era5land"]])):
        ax.bar(x + (i - 1) * .27, p[f"cm_desague_{q}ls"], .27, color=col, label="desagüe tapado" if q == 0 else f"desagüe {q} L/s")
    ax.set_xticks(x, [f"cada {t} años\n{mm:.0f} mm" for t, mm in zip(p.T_anios, p.lluvia_mm)])
    ax.set_ylabel("cm de agua en los patios"); ax.legend()
    guardar(fig, "agua_patios", "Agua en los patios tras una hora de lluvia (INAMHI, ESPOCH)")

    r = pd.read_csv(R / "periodos_retorno.csv")
    fig, axs = plt.subplots(1, 2)
    for ax, d in zip(axs, ("1 h", "24 h")):
        s = r[r.duracion == d]
        ax.plot(s.T_anios, s.inamhi_espoch_mm, "o-", c=K["espoch"], label="INAMHI ESPOCH")
        ax.plot(s.T_anios, s.inamhi_aeropuerto_mm, "o-", c=K["aeropuerto"], label="INAMHI Aeropuerto")
        ax.plot(s.T_anios, s.era5land_crudo_mm, "o--", c=K["gris"], label="ERA5-Land sin calibrar")
        ax.plot(s.T_anios, s.era5land_cal_mm, "o-", c=K["era5land"], label="ERA5-Land × factor mensual")
        ax.set_xscale("log"); ax.set_xticks(c.T_ANIOS, c.T_ANIOS); ax.xaxis.set_minor_formatter(NullFormatter()); ax.set_xlabel("cada cuántos años"); ax.set_ylabel(f"mm en {d}")
    axs[0].legend(fontsize=8)
    guardar(fig, "idf_vs_era5", "Aguaceros: estaciones del INAMHI frente a ERA5-Land")

    mx = pd.read_csv(R / "maximos_anuales.csv")
    fig, axs = plt.subplots(1, 2)
    for ax, h in zip(axs, (1, 24)):
        v = np.sort(mx[f"max{h}h_mm_cal"].values); n = len(v)
        T_emp = (n + 1) / (n + 1 - np.arange(1, n + 1))
        s = r[r.duracion == f"{h} h"]
        ax.fill_between(s.T_anios, s.ic90_bajo, s.ic90_alto, color=K["espoch"], alpha=.2, label="margen 90 %")
        ax.plot(s.T_anios, s.era5land_cal_mm, c=K["espoch"], label="Gumbel")
        ax.plot(T_emp, v, "o", c=K["era5land"], ms=4, label="máximo de cada año")
        ax.set_xscale("log"); ax.set_xticks(c.T_ANIOS, c.T_ANIOS); ax.xaxis.set_minor_formatter(NullFormatter()); ax.set_xlabel("cada cuántos años"); ax.set_ylabel(f"mm en {h} h (calibrado)")
    axs[0].legend(fontsize=8)
    guardar(fig, "gumbel", "Las lluvias más fuertes según ERA5-Land, 1990-2025")

    a = pd.read_csv(R / "serie_anual.csv")
    fig, ax = plt.subplots()
    ax.plot(a.anio, a.era5land_mm_calibrado, "o-", c=K["era5land"], label="ERA5-Land calibrado")
    ax.plot(a.anio, a.espoch_mm, "s", c=K["espoch"], label="Estación ESPOCH")
    ax.plot(a.anio, np.polyval(np.polyfit(a.anio, a.era5land_mm_calibrado, 1), a.anio), ":", c=K["gris"], label="tendencia")
    ax.set_ylabel("mm por año"); ax.legend()
    guardar(fig, "lluvia_anual", "Lluvia de cada año en Riobamba, 1990-2025")

    cl = pd.read_csv(R / "climatologia_mensual.csv"); x = np.arange(12)
    fig, ax = plt.subplots()
    ax.bar(x - .2, cl.espoch_mm, .4, color=K["espoch"], label="Estación ESPOCH")
    ax.bar(x + .2, cl.era5land_mm_calibrado, .4, color=K["era5land"], label="ERA5-Land calibrado")
    ax.set_xticks(x, cl.mes); ax.set_ylabel("mm por mes (2012-2025)"); ax.legend()
    guardar(fig, "climatologia", "Cuánto llueve cada mes: dos temporadas de lluvia")

    m = pd.read_csv(R / "espoch_vs_era5_mensual.csv"); fecha = pd.to_datetime(dict(year=m.anio, month=m.mes, day=1))
    fig, ax = plt.subplots()
    ax.plot(fecha, m.era5land_mm * F, c=K["era5land"], label="ERA5-Land calibrado")
    ax.plot(fecha, m.espoch_mm, c=K["espoch"], label="Estación ESPOCH")
    ax.axvspan(pd.Timestamp("2022-01-01"), pd.Timestamp("2022-12-31"), color=K["gris"], alpha=.15, label="2022 sin datos")
    ax.set_ylabel("mm por mes"); ax.legend()
    guardar(fig, "serie_mensual_espoch", "Lluvia mes a mes, 2012-2025")

    fig, ax = plt.subplots(figsize=(6, 5.5)); lim = m.era5land_mm.max() * 1.05
    ax.scatter(m.era5land_mm, m.espoch_mm, c=K["era5land"], s=18, alpha=.7)
    ax.plot([0, lim], [0, lim * F], c=K["espoch"], label=f"estación = {F:.3f} × ERA5-Land")
    ax.set_xlabel("ERA5-Land (mm/mes)"); ax.set_ylabel("ESPOCH (mm/mes)")
    ax.legend(title=f"r = {m.espoch_mm.corr(m.era5land_mm):.2f}, {len(m)} meses")
    guardar(fig, "dispersion_espoch", "¿Cuánto exagera ERA5-Land?")

    fm = pd.read_csv(R / "factor_por_mes.csv")
    fig, ax = plt.subplots()
    ax.bar(fm.mes, fm.factor, color=K["era5land"]); ax.axhline(F, ls=":", c=K["gris"], label=f"factor general {F:.3f}")
    ax.set_ylabel("estación ÷ ERA5-Land"); ax.legend()
    guardar(fig, "factor_mensual", "La corrección cambia según el mes")

    fig, ax = plt.subplots()
    for col, k, lab in (("espoch_temp_C", "espoch", "ESPOCH"), ("era5land_temp_C", "era5land", "ERA5-Land"), ("era5_temp_C", "era5", "ERA5")):
        ax.plot(fm.mes, fm[col], "o-", c=K[k], label=lab)
    ax.set_ylabel("°C (media mensual)"); ax.legend()
    guardar(fig, "temperatura_espoch", "Temperatura de cada mes, 2012-2025")

    t = pd.read_csv(R / "temporadas_el_nino.csv"); nino = t.el_nino_fuerte == "si"
    fig, ax = plt.subplots()
    ax.bar(t.temporada.str[2:4] + "-" + t.temporada.str[7:], t.lluvia_nov_may_mm_cal, color=np.where(nino, K["espoch"], K["era5land"]))
    ax.axhline(t[~nino].lluvia_nov_may_mm_cal.mean(), ls=":", c=K["gris"], label="promedio sin El Niño fuerte")
    ax.tick_params(axis="x", rotation=90, labelsize=7); ax.set_ylabel("mm nov-may (calibrado)"); ax.legend()
    guardar(fig, "el_nino", "¿Llueve más con El Niño? (en naranja, El Niño fuerte)")

    n = pd.read_csv(R / "noviembre_2026_diario.csv"); dia = n.fecha.str[-2:].astype(int)
    fig, ax = plt.subplots()
    ax.bar(dia, n.era5land_mm_crudo, color=np.where(dia.between(17, 19), K["espoch"], K["era5land"]))
    ax.set_xlabel("día de noviembre de 2026"); ax.set_ylabel("mm por día (ERA5-Land sin calibrar)")
    guardar(fig, "noviembre_2026", "Noviembre de 2026 día a día (granizada del 17 en naranja)")
    print("Listo: graficos/")
