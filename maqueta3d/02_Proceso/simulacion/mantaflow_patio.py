"""Capa 4: simulación física (Mantaflow, líquido) del patio este del Colegio Maldonado.

Uso:
  blender -b ../modelo_3d/colegio_maldonado.blend -P mantaflow_patio.py -- RES FRAMES ESCENARIO
  RES: resolución máxima del dominio (prueba 48-64; final 160-200, durante la noche).
  FRAMES: cuadros a simular (24 cuadros = 1 s de video).
  ESCENARIO: "abierto" (desagüe funcionando) o "tapado" (granizo).

Física y escala de tiempo:
  - Caudal de entrada = el de la capa 3 (balance_patio.py) repartido en las 4 bajantes.
  - Tiempo comprimido: 1 s de video ≈ COMPRESION s reales. Se reparte entre time_scale (paso de
    tiempo de Mantaflow) y un multiplicador del caudal. El video ILUSTRA el balance; los centímetros
    oficiales salen de la capa 3.
Salida: cache en simulacion/cache_mantaflow_<escenario>/ y escena guardada
  simulacion/mantaflow_<escenario>.blend
"""
import bpy
import json
import sys
from pathlib import Path

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
RES = int(args[0]) if len(args) > 0 else 48
FRAMES = int(args[1]) if len(args) > 1 else 48
ESC = args[2] if len(args) > 2 else "tapado"

AQUI = Path(__file__).resolve().parent
CAPT = json.load(open(AQUI.parent / "modelo_3d/techo_captacion.json", encoding="utf-8"))
I_MMH = 40.0                      # tormenta de diseño (IDF M0057: ~T100 a 30 min; ver balance_patio.py)
C_TECHO = 0.9
Q_TOTAL = I_MMH / 1000 / 3600 * (C_TECHO * CAPT["patio_2_m2"] + CAPT["patio_2_suelo_m2"])  # m³/s
COMPRESION = 240.0                # 1 s de video = 4 min de lluvia
TIME_SCALE = 8.0                  # parte de la compresión que va al paso de tiempo
MULT_Q = COMPRESION / TIME_SCALE  # el resto va al caudal

sc = bpy.context.scene
agua = bpy.data.objects["Agua_patio_2"]
xs = [v.co.x for v in agua.data.vertices]
ys = [v.co.y for v in agua.data.vertices]
x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
Z_PATIO = min(v.co.z for v in agua.data.vertices)
agua.hide_render = True
agua.hide_viewport = True

col = bpy.data.collections.new("Simulacion_Mantaflow")
sc.collection.children.link(col)


def caja(nombre, ax0, ax1, ay0, ay1, az0, az1):
    bpy.ops.mesh.primitive_cube_add(size=1, location=((ax0 + ax1) / 2, (ay0 + ay1) / 2, (az0 + az1) / 2))
    ob = bpy.context.active_object
    ob.name = nombre
    ob.scale = (ax1 - ax0, ay1 - ay0, az1 - az0)
    bpy.ops.object.transform_apply(scale=True)
    for c in list(ob.users_collection):
        c.objects.unlink(ob)
    col.objects.link(ob)
    return ob


# Dominio: el patio, desde el piso hasta 1,2 m (las paredes del dominio son los bordes del patio)
dom = caja("Dominio_patio_este", x0, x1, y0, y1, Z_PATIO - 0.02, Z_PATIO + 1.2)
m = dom.modifiers.new("Fluid", "FLUID")
m.fluid_type = "DOMAIN"
ds = m.domain_settings
ds.domain_type = "LIQUID"
ds.resolution_max = RES
ds.time_scale = TIME_SCALE
ds.use_adaptive_timesteps = True
ds.cfl_condition = 4.0
ds.cache_type = "ALL"
ds.cache_directory = str(AQUI / f"cache_mantaflow_{ESC}")
ds.cache_frame_start = 1
ds.cache_frame_end = FRAMES
ds.use_mesh = True
ds.mesh_scale = 1
ds.use_diffusion = False
dom.data.materials.append(bpy.data.materials["Agua"])

# Entradas: 4 bajantes (esquinas del patio), chorro hacia el piso
q_bajante = Q_TOTAL * MULT_Q / 4
r_tubo = 0.06
area = 3.1416 * r_tubo ** 2
v_salida = q_bajante / area
for k, (x, y) in enumerate(((x0 + 0.3, y0 + 0.3), (x1 - 0.3, y0 + 0.3), (x0 + 0.3, y1 - 0.3), (x1 - 0.3, y1 - 0.3))):
    bpy.ops.mesh.primitive_cylinder_add(radius=max(r_tubo, 1.5 * (x1 - x0) / RES), depth=0.2, location=(x, y, Z_PATIO + 0.6))
    ob = bpy.context.active_object
    ob.name = f"Entrada_bajante_{k}"
    for c in list(ob.users_collection):
        c.objects.unlink(ob)
    col.objects.link(ob)
    f = ob.modifiers.new("Fluid", "FLUID")
    f.fluid_type = "FLOW"
    fs = f.flow_settings
    fs.flow_type = "LIQUID"
    fs.flow_behavior = "INFLOW"
    fs.use_initial_velocity = True
    fs.velocity_coord = (0, 0, -min(v_salida, 6.0))
    ob.hide_render = True

# Desagüe (rejilla central): salida si está abierto; si está tapado, se omite
if ESC == "abierto":
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    ds_ob = caja("Desague_salida", cx - 0.25, cx + 0.25, cy - 0.25, cy + 0.25, Z_PATIO - 0.02, Z_PATIO + 0.04)
    f = ds_ob.modifiers.new("Fluid", "FLUID")
    f.fluid_type = "FLOW"
    f.flow_settings.flow_type = "LIQUID"
    f.flow_settings.flow_behavior = "OUTFLOW"
    ds_ob.hide_render = True

sc.frame_start, sc.frame_end = 1, FRAMES
info = {"resolucion": RES, "voxel_m": round((x1 - x0) / RES if (x1 - x0) > (y1 - y0) else (y1 - y0) / RES, 3),
        "Q_real_Ls": round(Q_TOTAL * 1000, 2), "compresion_tiempo": COMPRESION, "time_scale": TIME_SCALE,
        "mult_caudal": MULT_Q, "v_salida_bajante_ms": round(min(v_salida, 6.0), 2), "escenario": ESC}
print("MANTAFLOW_CONFIG", json.dumps(info))

with bpy.context.temp_override(active_object=dom, object=dom, selected_objects=[dom], scene=sc):
    bpy.ops.fluid.bake_all()
bpy.ops.wm.save_as_mainfile(filepath=str(AQUI / f"mantaflow_{ESC}.blend"))

# Render de control del último cuadro desde la cámara del patio
sc.frame_set(FRAMES)
sc.camera = bpy.data.objects["Cam_patio_alto"]
sc.render.engine = "BLENDER_EEVEE"
sc.render.resolution_x, sc.render.resolution_y = 1280, 800
sc.render.filepath = str(AQUI / f"mantaflow_{ESC}_f{FRAMES}.png")
bpy.ops.render.render(write_still=True)
print("MANTAFLOW_OK", ESC, RES, FRAMES)
