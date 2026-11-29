"""Capa 3 de la simulación: balance de agua en los patios del Colegio Maldonado.

dV/dt = i(t)·(C_techo·A_techo + A_patio) − Q_desagüe(h)

Desagüe de rejilla en punto bajo (criterio HEC-22): mínimo entre vertedero (Cw·P·h^1,5) y orificio
(Cd·A·√(2gh)), reducido por bloqueo y limitado por la tubería de salida (Manning) y por el estado
del alcantarillado de la calle (f_calle).

Uso: python balance_patio.py   → escenarios.csv, escenarios.json (para la web) y gráficos PNG.
Todos los parámetros marcados SUPUESTO deben confirmarse con una visita o con planos sanitarios.
"""
import json
import math
from pathlib import Path

import numpy as np

AQUI = Path(__file__).resolve().parent
CAPT = json.load(open(AQUI.parent / "modelo_3d/techo_captacion.json", encoding="utf-8"))

G = 9.81
C_TECHO = 0.95                 # lámina metálica ondulada (tesis UNACH, fig. 32: el techo es de lámina, no de teja)
UMBRAL_GALERIA = 0.15          # SUPUESTO: escalón patio → galería (m)
A_PB_POR_PATIO = (70.5 * 47.5 - 512) / 2   # planta baja que se inunda por cada patio, si se pasa el umbral
REJILLA = dict(lado=0.50, area_libre=0.50, Cd=0.60, Cw=1.66)   # SUPUESTO
TUBO = dict(D=0.150, S=0.01, n=0.013)                           # SUPUESTO (n de hormigón/cerámica antigua; PVC ≈ 0,010)
# Supuestos de modelado declarados (revisión OpenCode, 27 nov):
# - Con estas rejillas la TUBERÍA gobierna el desagüe (la rejilla traga >100 L/s a 15 cm); el resultado depende de TUBO y f_calle.
# - Tope de tubo lleno independiente de h (el máximo real a ~0,94 D es ~8 % mayor).
# - Escorrentía del techo instantánea (sin tiempo de viaje) y lluvia en bloque con la intensidad media IDF.
# - Sobre el umbral, el exceso se reparte de inmediato en la mitad de la planta baja (sin muros ni propagación).


def q_tubo(D=None):
    D = D or TUBO["D"]
    S, n = TUBO["S"], TUBO["n"]
    A = math.pi * D ** 2 / 4
    R = D / 4
    return A * R ** (2 / 3) * S ** 0.5 / n          # m³/s a tubo lleno


Q_TUBO = q_tubo()


def idf_riobamba(t_min, T_anios):
    """INAMHI (2015, v2 2019), Cuadro N.º 27, estación M0057 Riobamba Aeropuerto, p. 55. i en mm/h."""
    t_min = min(1440.0, max(5.0, float(t_min)))   # rango de validez de la ecuación
    if t_min <= 30:
        return 131.53 * T_anios ** 0.2070 * t_min ** -0.5414
    if t_min <= 120:
        return 280.338 * T_anios ** 0.1894 * t_min ** -0.7605
    return 563.875 * T_anios ** 0.1553 * t_min ** -0.8814


def q_desague(h, bloqueo, f_calle, q_max=None):
    if h <= 0:
        return 0.0
    P = 4 * REJILLA["lado"]
    A = REJILLA["lado"] ** 2 * REJILLA["area_libre"]
    vert = REJILLA["Cw"] * P * h ** 1.5
    orif = REJILLA["Cd"] * A * math.sqrt(2 * G * h)
    return min(min(vert, orif) * (1 - bloqueo), (q_max if q_max is not None else Q_TUBO) * f_calle)


def simular(patio, i_mmh, dur_min, bloqueo, f_calle, t_total_min=240, dt=2.0, D_tubo=None):
    q_max = q_tubo(D_tubo)
    A_techo = CAPT[f"patio_{patio}_m2"]
    A_patio = CAPT[f"patio_{patio}_suelo_m2"]
    area_capt = C_TECHO * A_techo + A_patio
    n = int(t_total_min * 60 / dt)
    t = np.arange(n) * dt
    h = np.zeros(n)
    V = 0.0
    V_umbral = UMBRAL_GALERIA * A_patio
    entra = salida = 0.0
    for k in range(1, n):
        i = i_mmh / 1000 / 3600 if t[k] < dur_min * 60 else 0.0   # hietograma en bloque (intensidad media IDF)
        q_in = i * area_capt
        hk = V / A_patio if V <= V_umbral else UMBRAL_GALERIA + (V - V_umbral) / (A_patio + A_PB_POR_PATIO)
        q_out = q_desague(hk, bloqueo, f_calle, q_max)
        V = max(0.0, V + (q_in - q_out) * dt)
        entra += q_in * dt
        salida += q_out * dt
        h[k] = V / A_patio if V <= V_umbral else UMBRAL_GALERIA + (V - V_umbral) / (A_patio + A_PB_POR_PATIO)
    sobre = np.where(h > UMBRAL_GALERIA)[0]
    vacio = np.where((t > dur_min * 60) & (h < 0.005))[0]
    return {
        "patio": patio, "D_tubo_mm": round((D_tubo or TUBO["D"]) * 1000), "i_mmh": round(i_mmh, 1), "dur_min": dur_min, "bloqueo": bloqueo, "f_calle": f_calle,
        "lluvia_m3": round(entra, 1), "desaguado_m3": round(salida, 1),
        "h_max_cm": round(float(h.max()) * 100, 1),
        "entra_galeria": bool(len(sobre)),
        "min_hasta_galeria": round(float(t[sobre[0]]) / 60, 1) if len(sobre) else None,
        "vol_sobre_umbral_m3": round(max(0.0, float(h.max()) - UMBRAL_GALERIA) * (A_patio + A_PB_POR_PATIO), 1),
        "min_hasta_vaciar": round(float(t[vacio[0]]) / 60, 1) if len(vacio) else None,
        "balance_error_m3": round(entra - salida - V, 3),
    }, t, h


def intensidad_critica(patio, dur_min, bloqueo, f_calle):
    """Menor intensidad (mm/h) que hace entrar el agua a la galería (bisección)."""
    lo, hi = 1.0, 300.0
    if not simular(patio, hi, dur_min, bloqueo, f_calle)[0]["entra_galeria"]:
        return None
    for _ in range(25):
        mid = (lo + hi) / 2
        if simular(patio, mid, dur_min, bloqueo, f_calle)[0]["entra_galeria"]:
            hi = mid
        else:
            lo = mid
    return round(hi, 1)


if __name__ == "__main__":
    import csv
    filas = []
    for T in (2, 10, 50, 100):
        for dur in (10, 30, 60):
            i = idf_riobamba(dur, T)
            for D in (0.150, 0.100, 0.075):
                for bl in (0.0, 0.5, 0.9, 1.0):
                    for fc in (1.0, 0.3):
                        r = simular(2, i, dur, bl, fc, D_tubo=D)[0]
                        r["T_anios"] = T
                        filas.append(r)
    with open(AQUI / "escenarios.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(filas[0]) + ([] if "T_anios" in filas[0] else ["T_anios"]))
        w.writeheader()
        w.writerows(filas)

    criticas = []
    for dur in (30, 60):
        for bl in (0.0, 0.5, 0.9):
            for fc in (1.0, 0.3):
                criticas.append({"dur_min": dur, "bloqueo": bl, "f_calle": fc,
                                 "i_critica_mmh": intensidad_critica(2, dur, bl, fc)})

    # Curvas para el visor web: h_max (cm) por intensidad 0-80 mm/h y bloqueo 0-100 %, 60 min, calle normal y anegada
    web = {"nota": "Patio este, lluvia constante de 60 min. h en cm. Parámetros de desagüe SUPUESTOS.",
           "q_tubo_Ls": round(Q_TUBO * 1000, 1), "umbral_galeria_cm": UMBRAL_GALERIA * 100,
           "captacion": CAPT, "intensidades": list(range(0, 81, 5)), "bloqueos": [0, 0.25, 0.5, 0.75, 0.9, 1.0],
           "h_max_cm": {}}
    for fc, nombre in ((1.0, "calle_normal"), (0.3, "calle_anegada")):
        web["h_max_cm"][nombre] = [[simular(2, i, 60, b, fc, t_total_min=150, dt=2.0)[0]["h_max_cm"] if i > 0 else 0.0
                                    for i in web["intensidades"]] for b in web["bloqueos"]]
    web["intensidad_critica"] = criticas
    json.dump(web, open(AQUI / "escenarios_web.json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)

    # Gráfico: h(t) para 40 mm/h · 60 min con distintos bloqueos
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    plt.rcParams.update({"font.family": "Segoe UI", "font.size": 10, "axes.spines.top": False, "axes.spines.right": False})
    fig, ax = plt.subplots(figsize=(8, 3.6), dpi=180)
    colores = {0.0: "#2A9D8F", 0.5: "#E9A23B", 0.9: "#B23A48"}
    for bl in (0.0, 0.5, 0.9):
        for fc, ls in ((1.0, "-"), (0.3, "--")):
            _, t, h = simular(2, 40, 60, bl, fc)
            ax.plot(t / 60, h * 100, ls, color=colores[bl], lw=1.8,
                    label=f"desagüe {int(bl * 100)} % tapado" + (" · calle anegada" if fc < 1 else ""))
    ax.axhline(UMBRAL_GALERIA * 100, color="#6B7280", lw=1, ls=":")
    ax.text(178, UMBRAL_GALERIA * 100 + 0.6, "el agua entra a la galería (15 cm, supuesto)", ha="right", fontsize=8.5, color="#374151")
    ax.axvspan(0, 60, color="#1F4E79", alpha=0.06)
    ax.text(2, ax.get_ylim()[1] * 0.92, "lluvia 40 mm/h durante 1 h (más que la de 100 años según la IDF del INAMHI)", fontsize=8.5, color="#1F4E79")
    ax.set_xlabel("minutos desde que empieza a llover")
    ax.set_ylabel("agua en el patio este (cm)")
    ax.set_xlim(0, 180)
    ax.legend(frameon=False, fontsize=7.5, ncol=2, loc="upper right", bbox_to_anchor=(1, 0.86))
    fig.tight_layout()
    fig.savefig(AQUI / "g_patio_40mmh.png")

    print(f"Q tubería llena: {Q_TUBO * 1000:.1f} L/s · captación patio este: {CAPT['patio_2_m2']:.0f} m² techo + {CAPT['patio_2_suelo_m2']:.0f} m² piso")
    print("Peor caso por tubería y bloqueo (h máx en cm entre todas las tormentas IDF; * = entra a la galería):")
    for D in (150, 100, 75):
        for fc in (1.0, 0.3):
            linea = []
            for bl in (0.0, 0.5, 0.9, 1.0):
                sub = [r for r in filas if r["D_tubo_mm"] == D and r["bloqueo"] == bl and r["f_calle"] == fc]
                peor = max(sub, key=lambda r: r["h_max_cm"])
                linea.append(f"{int(bl*100):>3}%: {peor['h_max_cm']:>5}{'*' if peor['entra_galeria'] else ' '} (T{peor['T_anios']},{peor['dur_min']}min)")
            print(f"Ø{D} calle {'normal ' if fc == 1 else 'anegada'} | " + " | ".join(linea))
    print("max error de balance (m3):", max(abs(r["balance_error_m3"]) for r in filas))
    print("Intensidad crítica (mm/h) para que el agua entre a la galería:")
    for c in criticas:
        print(c)
