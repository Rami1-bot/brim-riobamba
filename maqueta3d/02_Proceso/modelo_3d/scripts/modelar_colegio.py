"""Modelo 3D del Colegio Pedro Vicente Maldonado (Riobamba) para Blender 5.x.

Uso (sin abrir la interfaz):
  blender -b --factory-startup -P modelar_colegio.py

Fuentes de la geometría:
  - Contorno exterior y patios: OpenStreetMap, relación 3572455 (geometria_local.json).
  - Muros interiores: plano de planta baja de 1921 (INPC, 1:100), escalado al contorno OSM.
  - Alturas: OSM (height=15) + estimaciones a ojo de fotos (medidas_estimadas.md).
Coordenadas: X = eje largo (fachada), Y = profundidad (fachada principal hacia -Y, Parque Sucre),
Z = altura sobre la vereda. Unidades: metros.

Salidas (02_Proceso/modelo_3d/): colegio_maldonado.blend, colegio_maldonado.glb,
techo_captacion.json (qué parte del techo drena a cada patio).
"""
import bpy
import bmesh
import json
import math
from pathlib import Path

import numpy as np

AQUI = Path(__file__).resolve().parent.parent  # 02_Proceso/modelo_3d
GEO = json.load(open(AQUI / "geometria_local.json", encoding="utf-8"))

# ---------------------------------------------------------------- parámetros
X0, X1 = -35.25, 35.25          # contorno exterior (OSM)
Y0, Y1 = -23.75, 23.70
PATIOS = []
for p in GEO["patios"]:
    xs, ys = [q[0] for q in p], [q[1] for q in p]
    PATIOS.append((min(xs), max(xs), min(ys), max(ys)))
PATIOS.sort()                    # patio oeste (x<0) primero

Z_VEREDA = 0.0
Z_PB = 0.60                      # piso interior: ~60 cm sobre la calle (dato de Alexis)
Z_PATIO = 0.45                   # el patio, 15 cm más bajo que las galerías (supuesto)
Z_P2 = 6.10                      # planta baja ~5,5 m
Z_P3 = 10.60                     # pisos altos ~4,5 m
Z_ALERO = 15.00                  # OSM height=15
LOSA = 0.30
MURO_EXT = 0.80
MURO_INT = 0.50
GALERIA = 3.50
PENDIENTE = math.radians(22)     # techo de teja: supuesto (foto aérea: pendiente moderada)
VUELO = 0.50                     # vuelo del alero
VANO_PATIO = 3.6                 # separación aproximada entre columnas del patio (plano 1921)

# ---------------------------------------------------------------- escena limpia
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"


def coleccion(nombre, padre=None):
    c = bpy.data.collections.new(nombre)
    (padre or scene.collection).children.link(c)
    return c


C_ED = coleccion("Edificio")
C_EST = coleccion("Estructura", C_ED)
C_FACH = coleccion("Fachadas", C_ED)
C_GAL = coleccion("Galerias", C_ED)
C_INT = coleccion("Muros_interiores", C_ED)
C_TECHO = coleccion("Techo_y_drenaje", C_ED)
C_AGUA = coleccion("Agua")
C_ENT = coleccion("Entorno")


def material(nombre, rgb, rough=0.8, metal=0.0, alpha=1.0):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
        m.surface_render_method = "BLENDED"
    m.diffuse_color = (*rgb, alpha)
    return m


M = {
    "piedra": material("Piedra_zocalo", (0.42, 0.41, 0.38), 0.9),
    "fachada": material("Estuco_verde", (0.55, 0.62, 0.38), 0.8),
    "patio_muro": material("Estuco_amarillo", (0.85, 0.66, 0.25), 0.8),
    "blanco": material("Columnas_blanco", (0.86, 0.85, 0.80), 0.6),
    "gris": material("Molduras_gris", (0.62, 0.63, 0.62), 0.7),
    "teja": material("Teja_roja", (0.55, 0.16, 0.10), 0.7),
    "piso": material("Baldosa", (0.55, 0.50, 0.45), 0.5),
    "losa": material("Losa", (0.70, 0.70, 0.68), 0.9),
    "interior": material("Muro_interior", (0.90, 0.88, 0.82), 0.9),
    "metal": material("Bajante_metal", (0.55, 0.57, 0.60), 0.4, 0.8),
    "agua": material("Agua", (0.10, 0.30, 0.45), 0.05, 0.0, 0.75),
    "vidrio": material("Vidrio", (0.10, 0.12, 0.14), 0.1),
    "suelo": material("Calle", (0.30, 0.30, 0.31), 0.95),
    "vereda": material("Vereda", (0.62, 0.60, 0.57), 0.9),
    "parque": material("Parque", (0.25, 0.42, 0.18), 0.95),
    "vecino": material("Vecinos", (0.80, 0.77, 0.72), 0.9),
}


def caja(nombre, x0, x1, y0, y1, z0, z1, mat, col):
    me = bpy.data.meshes.new(nombre)
    bm = bmesh.new()
    v = [bm.verts.new(p) for p in [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
                                   (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]]
    for f in [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]:
        bm.faces.new([v[i] for i in f])
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(nombre, me)
    col.objects.link(ob)
    me.materials.append(mat)
    return ob


def cilindro(nombre, x, y, z0, z1, r, mat, col, eje="Z", seg=16):
    me = bpy.data.meshes.new(nombre)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=z1 - z0)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(nombre, me)
    if eje == "Z":
        ob.location = (x, y, (z0 + z1) / 2)
    col.objects.link(ob)
    me.materials.append(mat)
    return ob


def unir(objs, nombre):
    """Une varios objetos en uno (para cortadores y para aligerar la escena)."""
    objs = [o for o in objs if o]
    if not objs:
        return None
    ctx = {"active_object": objs[0], "selected_editable_objects": objs, "selected_objects": objs}
    with bpy.context.temp_override(**ctx):
        bpy.ops.object.join()
    objs[0].name = nombre
    return objs[0]


def restar(objetivo, cortador):
    mod = objetivo.modifiers.new("Vanos", "BOOLEAN")
    mod.operation = "DIFFERENCE"
    # EXACT + autointersección: los cortadores son cajas y cilindros superpuestos (arcos), que MANIFOLD
    # no resuelve bien (probado el 27 nov: dejaba el zócalo roto).
    mod.solver = "EXACT"
    mod.use_self = True
    mod.use_hole_tolerant = True
    mod.object = cortador
    with bpy.context.temp_override(object=objetivo, active_object=objetivo):
        bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cortador, do_unlink=True)


C_TMP = coleccion("_cortadores")


def arco_cortador(nombre, cx, cy, ancho, z0, z_arranque, espesor, eje):
    """Vano con arco de medio punto. eje='X' -> muro paralelo a X (corta en Y)."""
    r = ancho / 2
    if eje == "X":
        b = caja(nombre + "_b", cx - r, cx + r, cy - espesor, cy + espesor, z0 - 0.05, z_arranque, M["gris"], C_TMP)
    else:
        b = caja(nombre + "_b", cx - espesor, cx + espesor, cy - r, cy + r, z0 - 0.05, z_arranque, M["gris"], C_TMP)
    c = cilindro(nombre + "_c", 0, 0, -espesor, espesor, r, M["gris"], C_TMP, seg=24)
    c.location = (cx, cy, z_arranque)
    c.rotation_euler = (math.radians(90), 0, 0) if eje == "X" else (0, math.radians(90), 0)
    with bpy.context.temp_override(object=c, active_object=c, selected_editable_objects=[c]):
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    return unir([b, c], nombre)


# ================================================================ 1. BASE Y LOSAS
def anillo_losa(nombre, z0, z1, mat, col):
    """Losa del contorno exterior menos los dos patios."""
    base = caja(nombre, X0, X1, Y0, Y1, z0, z1, mat, col)
    cort = [caja(f"{nombre}_p{i}", a, b, c, d, z0 - 1, z1 + 1, mat, C_TMP) for i, (a, b, c, d) in enumerate(PATIOS)]
    restar(base, unir(cort, nombre + "_cort"))
    return base


anillo_losa("Plataforma_PB", Z_VEREDA, Z_PB, M["piso"], C_EST)
anillo_losa("Losa_P2", Z_P2 - LOSA, Z_P2, M["losa"], C_EST)
anillo_losa("Losa_P3", Z_P3 - LOSA, Z_P3, M["losa"], C_EST)
anillo_losa("Losa_cubierta", Z_ALERO - LOSA, Z_ALERO, M["losa"], C_EST)
for i, (a, b, c, d) in enumerate(PATIOS, 1):
    caja(f"Piso_patio_{i}", a, b, c, d, Z_VEREDA, Z_PATIO, M["piso"], C_EST)

# gradas de acceso (60 cm, 4 escalones) frente a la entrada principal
for k in range(4):
    caja(f"Grada_{k}", -6.0, 6.0, Y0 - 1.6 + k * 0.4, Y0, Z_VEREDA, (k + 1) * Z_PB / 4, M["piedra"], C_EST)

# ================================================================ 2. FACHADAS EXTERIORES
VANO_FACH = 4.4  # separación entre ventanas de fachada (fotos)


def muro_exterior(nombre, z0, z1, mat):
    partes = [caja(nombre + "_S", X0, X1, Y0, Y0 + MURO_EXT, z0, z1, mat, C_FACH),
              caja(nombre + "_N", X0, X1, Y1 - MURO_EXT, Y1, z0, z1, mat, C_FACH),
              caja(nombre + "_O", X0, X0 + MURO_EXT, Y0, Y1, z0, z1, mat, C_FACH),
              caja(nombre + "_E", X1 - MURO_EXT, X1, Y0, Y1, z0, z1, mat, C_FACH)]
    return unir(partes, nombre)


def posiciones(a, b, paso, margen=2.2):
    n = max(1, int((b - a - 2 * margen) // paso) + 1)
    ancho = (n - 1) * paso
    ini = (a + b) / 2 - ancho / 2
    return [ini + i * paso for i in range(n)]


def cortadores_fachada(z_alfeizar, z_dintel, ancho, arco, pref, excluir_centro=0.0):
    cs = []
    e = MURO_EXT
    for x in posiciones(X0, X1, VANO_FACH):
        if abs(x) < excluir_centro:
            continue
        for y in (Y0 + e / 2, Y1 - e / 2):
            if arco:
                cs.append(arco_cortador(f"{pref}_{x:.1f}_{y:.0f}", x, y, ancho, z_alfeizar, z_dintel - ancho / 2, e, "X"))
            else:
                cs.append(caja(f"{pref}_{x:.1f}_{y:.0f}", x - ancho / 2, x + ancho / 2, y - e, y + e, z_alfeizar, z_dintel, M["gris"], C_TMP))
    for y in posiciones(Y0, Y1, VANO_FACH):
        for x in (X0 + e / 2, X1 - e / 2):
            if arco:
                cs.append(arco_cortador(f"{pref}_{x:.0f}_{y:.1f}", x, y, ancho, z_alfeizar, z_dintel - ancho / 2, e, "Y"))
            else:
                cs.append(caja(f"{pref}_{x:.0f}_{y:.1f}", x - e, x + e, y - ancho / 2, y + ancho / 2, z_alfeizar, z_dintel, M["gris"], C_TMP))
    return cs


# Planta baja: zócalo de piedra almohadillada con ventanas en arco y 3 arcos de entrada
zocalo = muro_exterior("Fachada_PB_piedra", Z_VEREDA, Z_P2, M["piedra"])
cort = cortadores_fachada(Z_PB + 1.6, Z_PB + 4.4, 1.7, True, "vPB", excluir_centro=5.5)
for i, x in enumerate((-3.4, 0.0, 3.4)):
    cort.append(arco_cortador(f"Entrada_{i}", x, Y0 + MURO_EXT / 2, 2.6, Z_PB, Z_PB + 3.9, MURO_EXT, "X"))
restar(zocalo, unir(cort, "cort_PB"))

# Pisos altos: estuco verde con ventanas rectangulares (2.º piso con frontón, 3.º sencillo)
alto = muro_exterior("Fachada_altos_verde", Z_P2, Z_ALERO, M["fachada"])
cort = cortadores_fachada(Z_P2 + 0.9, Z_P2 + 3.3, 1.4, False, "vP2")
cort += cortadores_fachada(Z_P3 + 0.9, Z_P3 + 3.3, 1.4, False, "vP3")
restar(alto, unir(cort, "cort_altos"))

# Vidrios (planos oscuros detrás de los vanos) para que no se vea a través
for z0, z1 in ((Z_PB + 1.6, Z_PB + 4.4), (Z_P2 + 0.9, Z_P2 + 3.3), (Z_P3 + 0.9, Z_P3 + 3.3)):
    caja(f"Vidrio_S_{z0:.0f}", X0 + 1, X1 - 1, Y0 + MURO_EXT - 0.12, Y0 + MURO_EXT - 0.08, z0, z1, M["vidrio"], C_FACH)
    caja(f"Vidrio_N_{z0:.0f}", X0 + 1, X1 - 1, Y1 - MURO_EXT + 0.08, Y1 - MURO_EXT + 0.12, z0, z1, M["vidrio"], C_FACH)
    caja(f"Vidrio_O_{z0:.0f}", X0 + MURO_EXT - 0.12, X0 + MURO_EXT - 0.08, Y0 + 1, Y1 - 1, z0, z1, M["vidrio"], C_FACH)
    caja(f"Vidrio_E_{z0:.0f}", X1 - MURO_EXT + 0.08, X1 - MURO_EXT + 0.12, Y0 + 1, Y1 - 1, z0, z1, M["vidrio"], C_FACH)

# Molduras: cornisa, imposta entre planta baja y pisos altos, frontones de ventanas del 2.º piso
for nombre, z0, z1, vuelo in (("Cornisa", Z_ALERO - 0.6, Z_ALERO, 0.45), ("Imposta", Z_P2 - 0.25, Z_P2 + 0.05, 0.2),
                              ("Banda_P3", Z_P3 - 0.15, Z_P3 + 0.05, 0.12)):
    unir([caja(nombre + "_S", X0 - vuelo, X1 + vuelo, Y0 - vuelo, Y0 + 0.2, z0, z1, M["gris"], C_FACH),
          caja(nombre + "_N", X0 - vuelo, X1 + vuelo, Y1 - 0.2, Y1 + vuelo, z0, z1, M["gris"], C_FACH),
          caja(nombre + "_O", X0 - vuelo, X0 + 0.2, Y0, Y1, z0, z1, M["gris"], C_FACH),
          caja(nombre + "_E", X1 - 0.2, X1 + vuelo, Y0, Y1, z0, z1, M["gris"], C_FACH)], nombre)
fr = [caja(f"Fronton_{x:.1f}", x - 0.95, x + 0.95, Y0 - 0.18, Y0 + 0.1, Z_P2 + 3.35, Z_P2 + 3.7, M["gris"], C_FACH)
      for x in posiciones(X0, X1, VANO_FACH)]
unir(fr, "Frontones_P2")

# Cuerpo central: pilastras gigantes, ático con reloj (remate ~20 m)
unir([cilindro(f"Columna_gigante_{x}", x, Y0 - 0.25, Z_P2, Z_ALERO - 0.6, 0.38, M["fachada"], C_FACH)
      for x in (-7.2, -6.3, 6.3, 7.2)], "Columnas_gigantes")
caja("Atico_central", -7.6, 7.6, Y0 - 0.3, Y0 + 2.5, Z_ALERO, Z_ALERO + 2.2, M["fachada"], C_FACH)
caja("Remate_reloj", -2.6, 2.6, Y0 - 0.3, Y0 + 2.0, Z_ALERO + 2.2, Z_ALERO + 4.6, M["fachada"], C_FACH)
caja("Cornisa_remate", -2.9, 2.9, Y0 - 0.5, Y0 + 2.2, Z_ALERO + 4.6, Z_ALERO + 4.9, M["gris"], C_FACH)
reloj = cilindro("Reloj", 0, 0, -0.06, 0.06, 0.75, M["blanco"], C_FACH, seg=32)
reloj.location = (0, Y0 - 0.36, Z_ALERO + 3.3)
reloj.rotation_euler = (math.radians(90), 0, 0)
for x in (-7.6, 7.6, -35.0, 35.0):  # torreones de esquina del ático (fotos)
    pass

# ================================================================ 3. GALERÍAS DE LOS PATIOS
def galerias_patio(i, a, b, c, d):
    """Arquería en planta baja + dos galerías con columnas pareadas y balaustrada."""
    piezas_arcos, cols, balas, vigas = [], [], [], []
    lados = [("S", a, b, c, "X"), ("N", a, b, d, "X"), ("O", c, d, a, "Y"), ("E", c, d, b, "Y")]
    for lado, u0, u1, fijo, eje in lados:
        largo = u1 - u0
        n = max(2, round(largo / VANO_PATIO))
        paso = largo / n
        e = 0.7
        # muro de arquería (planta baja)
        if eje == "X":
            muro = caja(f"Arqueria_{i}{lado}", u0 - e / 2, u1 + e / 2, fijo - e / 2, fijo + e / 2, Z_PB, Z_P2 - LOSA, M["gris"], C_GAL)
        else:
            muro = caja(f"Arqueria_{i}{lado}", fijo - e / 2, fijo + e / 2, u0 - e / 2, u1 + e / 2, Z_PB, Z_P2 - LOSA, M["gris"], C_GAL)
        cs = []
        for k in range(n):
            u = u0 + paso * (k + 0.5)
            ancho = paso - 0.7
            if eje == "X":
                cs.append(arco_cortador(f"aP{i}{lado}{k}", u, fijo, ancho, Z_PB, Z_P2 - LOSA - 0.9 - ancho / 2, e, "X"))
            else:
                cs.append(arco_cortador(f"aP{i}{lado}{k}", fijo, u, ancho, Z_PB, Z_P2 - LOSA - 0.9 - ancho / 2, e, "Y"))
        restar(muro, unir(cs, f"cortArq{i}{lado}"))
        piezas_arcos.append(muro)
        # pisos altos: columnas pareadas en cada pilar, balaustrada y viga
        for z_piso, z_techo in ((Z_P2, Z_P3 - LOSA), (Z_P3, Z_ALERO - LOSA)):
            for k in range(n + 1):
                u = u0 + paso * k
                for dd in (-0.28, 0.28):
                    x, y = (u + dd, fijo) if eje == "X" else (fijo, u + dd)
                    cols.append(cilindro(f"col{i}{lado}{k}{dd}{z_piso}", x, y, z_piso, z_techo - 0.5, 0.17, M["blanco"], C_GAL, seg=12))
            if eje == "X":
                balas.append(caja(f"bal{i}{lado}{z_piso}", u0, u1, fijo - 0.12, fijo + 0.12, z_piso, z_piso + 0.95, M["blanco"], C_GAL))
                vigas.append(caja(f"viga{i}{lado}{z_piso}", u0 - 0.4, u1 + 0.4, fijo - 0.3, fijo + 0.3, z_techo - 0.5, z_techo, M["gris"], C_GAL))
            else:
                balas.append(caja(f"bal{i}{lado}{z_piso}", fijo - 0.12, fijo + 0.12, u0, u1, z_piso, z_piso + 0.95, M["blanco"], C_GAL))
                vigas.append(caja(f"viga{i}{lado}{z_piso}", fijo - 0.3, fijo + 0.3, u0 - 0.4, u1 + 0.4, z_techo - 0.5, z_techo, M["gris"], C_GAL))
    unir(piezas_arcos, f"Patio{i}_arqueria_PB")
    unir(cols, f"Patio{i}_columnas")
    unir(balas, f"Patio{i}_balaustradas")
    unir(vigas, f"Patio{i}_vigas")


for i, (a, b, c, d) in enumerate(PATIOS, 1):
    galerias_patio(i, a, b, c, d)

# Muros de fondo de galería (fachada interior amarilla), a 3,5 m del borde del patio, con puertas
for i, (a, b, c, d) in enumerate(PATIOS, 1):
    A, B, Cc, D = a - GALERIA, b + GALERIA, c - GALERIA, d + GALERIA
    t = MURO_INT
    m = unir([caja(f"MG{i}S", A, B, Cc - t / 2, Cc + t / 2, Z_PB, Z_ALERO, M["patio_muro"], C_GAL),
              caja(f"MG{i}N", A, B, D - t / 2, D + t / 2, Z_PB, Z_ALERO, M["patio_muro"], C_GAL),
              caja(f"MG{i}O", A - t / 2, A + t / 2, Cc, D, Z_PB, Z_ALERO, M["patio_muro"], C_GAL),
              caja(f"MG{i}E", B - t / 2, B + t / 2, Cc, D, Z_PB, Z_ALERO, M["patio_muro"], C_GAL)], f"Patio{i}_muro_galeria")
    cs = []
    for z0, alto in ((Z_PB, 3.4), (Z_P2, 2.9), (Z_P3, 2.9)):
        for x in posiciones(A, B, VANO_PATIO, 1.5):
            for y in (Cc, D):
                cs.append(arco_cortador(f"pu{i}{x:.1f}{y:.0f}{z0:.0f}", x, y, 1.3, z0, z0 + alto - 0.65, t, "X"))
        for y in posiciones(Cc, D, VANO_PATIO, 1.5):
            for x in (A, B):
                cs.append(arco_cortador(f"pu{i}{x:.0f}{y:.1f}{z0:.0f}", x, y, 1.3, z0, z0 + alto - 0.65, t, "Y"))
    restar(m, unir(cs, f"cortPuertas{i}"))

# ================================================================ 4. MUROS INTERIORES (plano 1921)
# Posiciones de tabiques tomadas del plano de planta baja (px -> m con escala 70,5 m / 1077 px).
TAB_FRENTE = [-26.6, -17.8, -9.3, -6.4, 6.1, 9.1, 17.2, 26.1]
TAB_FONDO = [-26.6, -16.1, -6.4, 6.1, 15.9, 26.1]
TAB_LADOS = [14.6, 3.4, -2.8, -11.9, -16.1]
(pa, pb, pc, pd), (qa, qb, qc, qd) = PATIOS
y_frente_int = min(pc, qc) - GALERIA
y_fondo_int = max(pd, qd) + GALERIA
x_oeste_int = pa - GALERIA
x_este_int = qb + GALERIA
tab = []
for z0, z1 in ((Z_PB, Z_P2 - LOSA), (Z_P2, Z_P3 - LOSA), (Z_P3, Z_ALERO - LOSA)):
    for x in TAB_FRENTE:
        tab.append(caja(f"tf{x}{z0}", x - 0.2, x + 0.2, Y0 + MURO_EXT, y_frente_int, z0, z1, M["interior"], C_INT))
    for x in TAB_FONDO:
        tab.append(caja(f"tb{x}{z0}", x - 0.2, x + 0.2, y_fondo_int, Y1 - MURO_EXT, z0, z1, M["interior"], C_INT))
    for y in TAB_LADOS:
        if y_frente_int < y < y_fondo_int:
            tab.append(caja(f"tl{y}{z0}", X0 + MURO_EXT, x_oeste_int, y - 0.2, y + 0.2, z0, z1, M["interior"], C_INT))
            tab.append(caja(f"tr{y}{z0}", x_este_int, X1 - MURO_EXT, y - 0.2, y + 0.2, z0, z1, M["interior"], C_INT))
    # muros del gran salón y del vestíbulo (cuerpo central entre patios)
    xs0, xs1 = pb + GALERIA, qa - GALERIA
    tab.append(caja(f"salon_frente{z0}", xs0, xs1, y_frente_int + 11.5, y_frente_int + 11.9, z0, z1, M["interior"], C_INT))
unir(tab, "Tabiques_1921")

# Escalera imperial (vestíbulo): tramo central y dos laterales, simplificada en peldaños
esc = []
yb = Y0 + MURO_EXT + 13.0  # plano 1921 + foto «Pasillo central» (tesis UNACH): la escalera sube entre los patios
for k in range(14):  # tramo central hasta el descanso
    esc.append(caja(f"esc_c{k}", -1.6, 1.6, yb + k * 0.3, yb + (k + 1) * 0.3, Z_PB, Z_PB + (k + 1) * 0.19, M["piedra"], C_INT))
z_desc = Z_PB + 14 * 0.19
esc.append(caja("descanso", -4.8, 4.8, yb + 4.2, yb + 6.0, Z_PB, z_desc, M["piedra"], C_INT))
for s in (-1, 1):  # tramos laterales que vuelven hacia la fachada
    for k in range(15):
        y_a = yb + 4.2 - (k + 1) * 0.28
        esc.append(caja(f"esc_l{s}{k}", s * 3.0 - 1.4, s * 3.0 + 1.4, y_a, y_a + 0.28, Z_PB, z_desc + (k + 1) * 0.19, M["piedra"], C_INT))
unir(esc, "Escalera_imperial")

# ================================================================ 5. TECHO A VARIAS AGUAS + CAPTACIÓN
# Altura = alero + distancia al borde más cercano × tan(pendiente). Con bordes rectos esto reproduce
# un tejado a cuatro aguas alrededor de cada patio (cumbreras, limatesas y limahoyas).
ox0, ox1, oy0, oy1 = X0 - VUELO, X1 + VUELO, Y0 - VUELO, Y1 + VUELO
huecos = [(a + VUELO, b - VUELO, c + VUELO, d - VUELO) for a, b, c, d in PATIOS]


def campo_techo(paso):
    xs = np.arange(ox0, ox1 + 1e-6, paso)
    ys = np.arange(oy0, oy1 + 1e-6, paso)
    GX, GY = np.meshgrid(xs, ys)
    d_ext = np.minimum.reduce([GX - ox0, ox1 - GX, GY - oy0, oy1 - GY])
    dentro = d_ext >= -1e-9
    d_pat = []
    for a, b, c, d in huecos:
        dx = np.maximum.reduce([a - GX, GX - b, np.zeros_like(GX)])
        dy = np.maximum.reduce([c - GY, GY - d, np.zeros_like(GY)])
        d_pat.append(np.maximum(dx, dy))  # distancia L∞: limahoyas rectas a 45° en las esquinas del patio
        dentro &= ~((GX > a) & (GX < b) & (GY > c) & (GY < d))
    dist = np.minimum.reduce([d_ext] + d_pat)
    destino = np.argmin(np.stack([d_ext] + d_pat), axis=0)   # 0 = calle, 1 = patio oeste, 2 = patio este
    return GX, GY, Z_ALERO - 0.25 + dist * math.tan(PENDIENTE), dentro, destino


# captación con grilla fina (10 cm, solo numpy) y malla del techo con grilla de 20 cm
PASO = 0.10
GX, GY, Z, dentro, destino = campo_techo(PASO)
celda = PASO * PASO
captacion = {"calle_m2": float((dentro & (destino == 0)).sum() * celda)}
for k in range(1, len(PATIOS) + 1):
    captacion[f"patio_{k}_m2"] = float((dentro & (destino == k)).sum() * celda)
captacion["techo_total_m2_planta"] = float(dentro.sum() * celda)
captacion["pendiente_grados"] = math.degrees(PENDIENTE)
captacion["cumbrera_max_m"] = float(Z[dentro].max())
for k, (a, b, c, d) in enumerate(PATIOS, 1):
    captacion[f"patio_{k}_suelo_m2"] = (b - a) * (d - c)
json.dump(captacion, open(AQUI / "techo_captacion.json", "w", encoding="utf-8"), indent=1)

# Techo EXACTO: sólido = losa base ∩ (debajo de los 4 faldones exteriores) ∩ (para cada patio: debajo de
# alguno de sus 4 faldones). Cada "debajo de un faldón" es una caja enorme cuya cara superior es ese plano.
from mathutils import Vector

Z_BASE_T = Z_ALERO - 0.25
TAN = math.tan(PENDIENTE)


def semiespacio(nombre, punto, normal):
    n = Vector(normal).normalized()
    S = 400.0
    bpy.ops.mesh.primitive_cube_add(size=S, location=Vector(punto) - n * (S / 2))
    ob = bpy.context.active_object
    ob.name = nombre
    ob.rotation_mode = "QUATERNION"
    ob.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(n)
    for cc in list(ob.users_collection):
        cc.objects.unlink(ob)
    C_TMP.objects.link(ob)
    return ob


def aplicar_bool(obj, otro, op):
    mod = obj.modifiers.new("b", "BOOLEAN")
    mod.operation = op
    mod.solver = "EXACT"
    mod.object = otro
    with bpy.context.temp_override(object=obj, active_object=obj):
        bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(otro, do_unlink=True)


techo = caja("Techo_teja", ox0, ox1, oy0, oy1, Z_BASE_T, Z_BASE_T + 30, M["teja"], C_TECHO)
for nombre, p, n in (("fx0", (ox0, 0, Z_BASE_T), (-TAN, 0, 1)), ("fx1", (ox1, 0, Z_BASE_T), (TAN, 0, 1)),
                     ("fy0", (0, oy0, Z_BASE_T), (0, -TAN, 1)), ("fy1", (0, oy1, Z_BASE_T), (0, TAN, 1))):
    aplicar_bool(techo, semiespacio("sx_" + nombre, p, n), "INTERSECT")
for k, (a, b, c, d) in enumerate(huecos):
    partes = [semiespacio(f"h{k}a", (a, 0, Z_BASE_T), (TAN, 0, 1)), semiespacio(f"h{k}b", (b, 0, Z_BASE_T), (-TAN, 0, 1)),
              semiespacio(f"h{k}c", (0, c, Z_BASE_T), (0, TAN, 1)), semiespacio(f"h{k}d", (0, d, Z_BASE_T), (0, -TAN, 1))]
    union = partes[0]
    for o in partes[1:]:
        aplicar_bool(union, o, "UNION")
    aplicar_bool(techo, union, "INTERSECT")
techo.data.materials.clear()
techo.data.materials.append(M["teja"])
for pol in techo.data.polygons:
    pol.material_index = 0

# Bajantes: 4 por patio, en las esquinas del borde del patio (foto del patio, 2017)
baj = []
for k, (a, b, c, d) in enumerate(PATIOS, 1):
    for x, y in ((a + 0.25, c + 0.25), (b - 0.25, c + 0.25), (a + 0.25, d - 0.25), (b - 0.25, d - 0.25)):
        baj.append(cilindro(f"Bajante_{k}_{x:.0f}_{y:.0f}", x, y, Z_PATIO, Z_ALERO - 0.1, 0.06, M["metal"], C_TECHO, seg=10))
    # canalón perimetral del patio (al pie del alero)
    for nombre, x0, x1, y0, y1 in (("S", a, b, c, c + 0.2), ("N", a, b, d - 0.2, d), ("O", a, a + 0.2, c, d), ("E", b - 0.2, b, c, d)):
        baj.append(caja(f"Canalon_{k}{nombre}", x0, x1, y0, y1, Z_ALERO - 0.35, Z_ALERO - 0.2, M["metal"], C_TECHO))
    # desagüe (rejilla) en el centro del patio
    baj.append(caja(f"Desague_{k}", (a + b) / 2 - 0.25, (a + b) / 2 + 0.25, (c + d) / 2 - 0.25, (c + d) / 2 + 0.25,
                    Z_PATIO - 0.02, Z_PATIO + 0.005, M["metal"], C_TECHO))
unir(baj, "Bajantes_canalones_desagues")

# ================================================================ 6. AGUA (lista para animar)
for k, (a, b, c, d) in enumerate(PATIOS, 1):
    ag = caja(f"Agua_patio_{k}", a + 0.02, b - 0.02, c + 0.02, d - 0.02, Z_PATIO, Z_PATIO + 0.10, M["agua"], C_AGUA)
    ag["nota"] = "Escalar en Z con la altura de agua del modelo hidráulico (simulacion/)"

# ================================================================ 7. ENTORNO (OSM)
caja("Terreno", -220, 220, -220, 220, -0.3, -0.02, M["vereda"], C_ENT)


def poligono_extruido(nombre, pts, z0, z1, mat):
    me = bpy.data.meshes.new(nombre)
    bm = bmesh.new()
    if pts[0] == pts[-1]:
        pts = pts[:-1]
    if len(pts) < 3:
        bm.free()
        return None
    vs = [bm.verts.new((x, y, z0)) for x, y in pts]
    try:
        f = bm.faces.new(vs)
    except ValueError:
        bm.free()
        return None
    if f.normal.z < 0:
        f.normal_flip()
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in r["geom"]:
        if isinstance(v, bmesh.types.BMVert):
            v.co.z = z1
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(nombre, me)
    C_ENT.objects.link(ob)
    me.materials.append(mat)
    return ob


veci, calles = [], []
for e in GEO["entorno"]:
    pts = [tuple(p) for p in e["puntos"]]
    cx = sum(p[0] for p in pts) / len(pts)
    cy = sum(p[1] for p in pts) / len(pts)
    if e["tipo"] == "edificio":
        if X0 - 1 < cx < X1 + 1 and Y0 - 1 < cy < Y1 + 1:
            continue  # partes del propio colegio
        h = float(e["altura"]) if e["altura"] else (float(e["niveles"]) * 3.2 if e["niveles"] else 7.0)
        veci.append(poligono_extruido("Vecino", pts, 0, h, M["vecino"]))
    elif e["tipo"] == "parque":
        poligono_extruido("Parque_" + (e["nombre"] or "s/n").replace(" ", "_"), pts, -0.02, 0.15, M["parque"])
    else:
        for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
            L = math.hypot(x2 - x1, y2 - y1)
            if L < 0.1 or max(abs(x1), abs(x2)) > 200 or max(abs(y1), abs(y2)) > 200:
                continue
            ob = caja("Calle", -L / 2, L / 2, -4.0, 4.0, -0.01, 0.012, M["suelo"], C_ENT)  # sin plano coplanar con el terreno (manchas negras en Cycles)
            ob.location = ((x1 + x2) / 2, (y1 + y2) / 2, 0)
            ob.rotation_euler = (0, 0, math.atan2(y2 - y1, x2 - x1))
            calles.append(ob)
unir([v for v in veci if v], "Edificios_vecinos")
for ob in calles:
    with bpy.context.temp_override(object=ob, active_object=ob, selected_editable_objects=[ob]):
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=False)
unir(calles, "Calles")

# ================================================================ 8. LIMPIEZA, LUZ, CÁMARAS
for ob in list(C_TMP.objects):
    bpy.data.objects.remove(ob, do_unlink=True)
bpy.data.collections.remove(C_TMP)

sol_l = bpy.data.objects.new("Sol", bpy.data.lights.new("Sol", "SUN"))
sol_l.data.energy = 4.0
sol_l.rotation_euler = (math.radians(35), math.radians(10), math.radians(-35))
scene.collection.objects.link(sol_l)
mundo = bpy.data.worlds.new("Cielo")
mundo.use_nodes = True
mundo.node_tree.nodes["Background"].inputs[0].default_value = (0.62, 0.70, 0.80, 1)
mundo.node_tree.nodes["Background"].inputs[1].default_value = 0.9
scene.world = mundo


def camara(nombre, loc, objetivo, lente=35):
    cam = bpy.data.objects.new(nombre, bpy.data.cameras.new(nombre))
    cam.data.lens = lente
    cam.data.clip_end = 2000
    cam.location = loc
    scene.collection.objects.link(cam)
    t = bpy.data.objects.new(nombre + "_objetivo", None)
    t.location = objetivo
    scene.collection.objects.link(t)
    c = cam.constraints.new("TRACK_TO")
    c.target = t
    return cam


camara("Cam_aerea_parque", (-70, -105, 70), (0, 0, 6), 32)
camara("Cam_fachada", (-18, -62, 7), (0, -20, 9), 28)
pa_, pb_, pc_, pd_ = PATIOS[1]
camara("Cam_patio", (pa_ + 1.2, pc_ + 1.2, Z_PATIO + 1.6), (pb_ - 4, pd_ - 3, 8.5), 14)  # persona de pie en una esquina del patio
camara("Cam_patio_alto", ((pa_ + pb_) / 2 - 14, pc_ - 16, 32), ((pa_ + pb_) / 2, (pc_ + pd_) / 2, 2), 30)
camara("Cam_cenital", (0, 0, 160), (0, 0, 0), 50)
scene.camera = bpy.data.objects["Cam_aerea_parque"]

bpy.ops.wm.save_as_mainfile(filepath=str(AQUI / "colegio_maldonado.blend"))

# GLB del edificio (sin entorno ni cámaras) para el visor web
for ob in bpy.data.objects:
    ob.select_set(any(c.name in ("Edificio", "Estructura", "Fachadas", "Galerias", "Muros_interiores",
                                 "Techo_y_drenaje", "Agua") for c in ob.users_collection))
bpy.ops.export_scene.gltf(filepath=str(AQUI / "colegio_maldonado.glb"), use_selection=True,
                          export_apply=True, export_yup=True)
tri = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == "MESH")
print("MODELO_OK objetos", len(bpy.data.objects), "caras", tri)
print("CAPTACION", json.dumps(captacion))
