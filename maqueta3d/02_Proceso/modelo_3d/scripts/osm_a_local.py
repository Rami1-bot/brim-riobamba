"""Convierte el contorno OSM del Colegio Maldonado a coordenadas locales del edificio (metros).

Ejes locales: X = eje largo del edificio (fachada principal), Y = profundidad, origen en el centro del
rectángulo mínimo del contorno exterior. Salida: 02_Proceso/modelo_3d/geometria_local.json
"""
import json, math
from pathlib import Path

BASE = Path(__file__).resolve().parents[3]
rel = json.load(open(BASE / "01_Entrada/osm/colegio_maldonado_rel3572455.json", encoding="utf-8"))["elements"][0]
ent = json.load(open(BASE / "01_Entrada/osm/entorno_120m.json", encoding="utf-8"))["elements"]
LAT0, LON0, R = -1.6715, -78.6502, 6371000.0

def en(lat, lon):
    return (math.radians(lon - LON0) * R * math.cos(math.radians(LAT0)), math.radians(lat - LAT0) * R)

outer = [en(p["lat"], p["lon"]) for p in next(m for m in rel["members"] if m["role"] == "outer")["geometry"]][:-1]
inners = [[en(p["lat"], p["lon"]) for p in m["geometry"]][:-1] for m in rel["members"] if m["role"] == "inner"]

# rectángulo mínimo del contorno exterior -> ángulo del eje largo
best = None
for i in range(len(outer)):
    (x1, y1), (x2, y2) = outer[i], outer[(i + 1) % len(outer)]
    a = math.atan2(y2 - y1, x2 - x1)
    c, s = math.cos(-a), math.sin(-a)
    r = [(x * c - y * s, x * s + y * c) for x, y in outer]
    xs, ys = [p[0] for p in r], [p[1] for p in r]
    w, h = max(xs) - min(xs), max(ys) - min(ys)
    if w < h:
        a += math.pi / 2
        c, s = math.cos(-a), math.sin(-a)
        r = [(x * c - y * s, x * s + y * c) for x, y in outer]
        xs, ys = [p[0] for p in r], [p[1] for p in r]
        w, h = max(xs) - min(xs), max(ys) - min(ys)
    if best is None or w * h < best[0]:
        best = (w * h, a, (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2)
_, ang, cx, cy = best
c, s = math.cos(-ang), math.sin(-ang)

def loc(p):
    x, y = p
    return (round(x * c - y * s - cx, 3), round(x * s + y * c - cy, 3))

geo = {"angulo_eje_largo_deg_desde_este": round(math.degrees(ang) % 360, 1),
       "exterior": [loc(p) for p in outer], "patios": [[loc(p) for p in pt] for pt in inners],
       "altura_m": float(rel["tags"].get("height", 15)), "niveles": int(rel["tags"].get("building:levels", 3)),
       "entorno": []}
for e in ent:
    t = e.get("tags", {})
    if "geometry" not in e:
        continue
    geo["entorno"].append({"tipo": "edificio" if "building" in t else ("calle" if "highway" in t else "parque"),
                           "nombre": t.get("name", ""), "altura": t.get("height"), "niveles": t.get("building:levels"),
                           "puntos": [loc(en(p["lat"], p["lon"])) for p in e["geometry"]]})
json.dump(geo, open(BASE / "02_Proceso/modelo_3d/geometria_local.json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)
print("angulo", geo["angulo_eje_largo_deg_desde_este"])
print("exterior", geo["exterior"])
for p in geo["patios"]: print("patio", p)
for e in geo["entorno"]:
    if e["tipo"] != "edificio": 
        xs=[q[0] for q in e["puntos"]]; ys=[q[1] for q in e["puntos"]]
        print(e["tipo"], e["nombre"], "x %.0f..%.0f y %.0f..%.0f" % (min(xs),max(xs),min(ys),max(ys)))
