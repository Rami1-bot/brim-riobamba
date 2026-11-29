"""Fachadas detalladas del Colegio Pedro Vicente Maldonado (reemplaza las fachadas simples).

Uso: blender -b colegio_maldonado.blend -P scripts/fachada_detallada.py
Salida: colegio_maldonado.blend actualizado (luego correr texturizar.py).

Fuentes de la composición:
  - Dibujo de fachada «como construido» ca. 1921 (INPC): cinco cuerpos (torreones de esquina, alas de
    4 vanos, cuerpo central), posiciones de vanos escaladas a los 70,5 m del contorno OSM.
  - Fotos de Alexis (27 nov 2026) y de usuarios de Google Maps: planta baja de piedra almohadillada
    con puertas de medio punto con abanico; 2.º piso con frontón triangular, ménsulas y pilastras
    estriadas; 3.º piso con cornisa; antepechos con balaustres; cuerpo central con 8 ventanas en arco
    bajo el letrero, 3 ventanas en arco con balcón y columnas gigantes estriadas; ático con reloj.
  - Hunyuan3D-2 (malla de la ventana con frontón, desde la foto de Alexis) como guía de proporciones.
Coordenadas: cada fachada se construye en un marco local (u a lo largo, -Y local hacia afuera) y se
hornea a coordenadas de mundo antes de unir.
"""
import bpy
import bmesh
import json
import math
from pathlib import Path

from mathutils import Matrix, Vector

AQUI = Path(bpy.data.filepath).parent
X0, X1, Y0, Y1 = -35.25, 35.25, -23.75, 23.70
Z_PB, Z_P2, Z_P3, Z_ALERO = 0.60, 6.10, 10.60, 15.00
MURO = 0.80

# ------------------------------------------------------------------ limpiar fachada simple
VIEJOS = ("Fachada_PB_piedra", "Fachada_altos_verde", "Cornisa", "Imposta", "Banda_P3", "Frontones_P2",
          "Columnas_gigantes", "Atico_central", "Remate_reloj", "Cornisa_remate", "Reloj")
for ob in list(bpy.data.objects):
    if ob.name.startswith(VIEJOS) or ob.name.startswith("Vidrio_"):
        bpy.data.objects.remove(ob, do_unlink=True)

col_f = bpy.data.collections.get("Fachadas")
C_TMP = bpy.data.collections.new("_tmp_fachada")
bpy.context.scene.collection.children.link(C_TMP)


def mat(nombre, rgb, rough=0.7, metal=0.0):
    m = bpy.data.materials.get(nombre)
    if m:
        return m
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    m.diffuse_color = (*rgb, 1)
    return m


M = {
    "piedra": bpy.data.materials["Piedra_zocalo"],
    "estuco": bpy.data.materials["Estuco_verde"],
    "moldura": mat("Moldura_verde", (0.66, 0.66, 0.46), 0.75),
    "madera": mat("Puerta_madera_gris", (0.42, 0.47, 0.50), 0.6),
    "carpinteria": mat("Carpinteria", (0.78, 0.75, 0.68), 0.5),
    "vidrio": bpy.data.materials["Vidrio"],
    "dorado": mat("Letras_doradas", (0.80, 0.62, 0.25), 0.35, 0.9),
    "reloj": mat("Esfera_reloj", (0.92, 0.92, 0.88), 0.4),
    "negro": mat("Hierro_negro", (0.05, 0.05, 0.05), 0.5, 0.6),
}
vid = M["vidrio"].node_tree.nodes["Principled BSDF"]
vid.inputs["Base Color"].default_value = (0.05, 0.07, 0.08, 1)
vid.inputs["Roughness"].default_value = 0.05
vid.inputs["Metallic"].default_value = 0.2


class Marco:
    """Marco local de una fachada: u a lo largo, o hacia afuera (+), z altura."""

    def __init__(self, origen, dir_u, normal):
        self.o = Vector(origen)
        self.u = Vector(dir_u).normalized()
        self.n = Vector(normal).normalized()
        self.M = Matrix(((self.u.x, -self.n.x, 0, self.o.x), (self.u.y, -self.n.y, 0, self.o.y),
                         (0, 0, 1, 0), (0, 0, 0, 1)))  # local X=u, local -Y = afuera, Z=z
        self.piezas = {}

    def desplazado(self, s):
        """Mismo marco adelantado s metros (para vanos sobre torreones y cuerpo central salientes)."""
        F2 = Marco(self.o + self.n * s, self.u, self.n)
        F2.piezas = self.piezas
        return F2

    def add(self, clave, ob):
        self.piezas.setdefault(clave, []).append(ob)
        return ob


def malla_local(nombre, bm, m_local, material):
    # el marco local invierte Y (afuera = -Y): sin esto las cajas quedan "del revés" y los booleanos no cortan
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(nombre)
    bm.to_mesh(me)
    bm.free()
    me.transform(m_local)
    ob = bpy.data.objects.new(nombre, me)
    C_TMP.objects.link(ob)
    me.materials.append(material)
    return ob


def caja(F, clave, u0, u1, o0, o1, z0, z1, material):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x = u0 + (v.co.x + 0.5) * (u1 - u0)
        v.co.y = -(o0 + (v.co.y + 0.5) * (o1 - o0))
        v.co.z = z0 + (v.co.z + 0.5) * (z1 - z0)
    return F.add(clave, malla_local(clave, bm, F.M, material))


def cil(F, clave, u, o, z0, z1, r, material, seg=16, r2=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=z1 - z0)
    for v in bm.verts:
        v.co.x += u
        v.co.y += -o
        v.co.z += (z0 + z1) / 2
    return F.add(clave, malla_local(clave, bm, F.M, material))


def prisma_triangular(F, clave, u0, u1, o0, o1, z0, alto, material):
    """Frontón triangular (sección constante hacia afuera)."""
    bm = bmesh.new()
    um = (u0 + u1) / 2
    perfil = [(u0, z0), (u1, z0), (um, z0 + alto)]
    a = [bm.verts.new((x, -o0, z)) for x, z in perfil]
    b = [bm.verts.new((x, -o1, z)) for x, z in perfil]
    bm.faces.new(a[::-1])
    bm.faces.new(b)
    for i in range(3):
        j = (i + 1) % 3
        bm.faces.new([a[i], a[j], b[j], b[i]])
    return F.add(clave, malla_local(clave, bm, F.M, material))


def arco_prisma(F, clave, uc, o0, o1, z_arr, r_int, r_ext, material, seg=16, ang0=0, ang1=180):
    """Anillo semicircular (dovelas / arquivolta) extruido hacia afuera."""
    bm = bmesh.new()
    pts_i, pts_e = [], []
    for k in range(seg + 1):
        t = math.radians(ang0 + (ang1 - ang0) * k / seg)
        pts_i.append((uc + r_int * math.cos(t), z_arr + r_int * math.sin(t)))
        pts_e.append((uc + r_ext * math.cos(t), z_arr + r_ext * math.sin(t)))
    for k in range(seg):
        quad = [pts_i[k], pts_e[k], pts_e[k + 1], pts_i[k + 1]]
        fa = [bm.verts.new((x, -o0, z)) for x, z in quad]
        fb = [bm.verts.new((x, -o1, z)) for x, z in quad]
        bm.faces.new(fa[::-1])
        bm.faces.new(fb)
        for i in range(4):
            j = (i + 1) % 4
            bm.faces.new([fa[i], fa[j], fb[j], fb[i]])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    return F.add(clave, malla_local(clave, bm, F.M, material))


def semidisco(F, clave, uc, o, z_arr, r, material, seg=20):
    bm = bmesh.new()
    c = bm.verts.new((uc, -o, z_arr))
    vs = [bm.verts.new((uc + r * math.cos(math.pi * k / seg), -o, z_arr + r * math.sin(math.pi * k / seg))) for k in range(seg + 1)]
    for k in range(seg):
        bm.faces.new([c, vs[k + 1], vs[k]])
    return F.add(clave, malla_local(clave, bm, F.M, material))


def barra_radial(F, clave, uc, o, z_arr, r, ang, ancho, material):
    bm = bmesh.new()
    t = math.radians(ang)
    d = Vector((math.cos(t), 0, math.sin(t)))
    p = Vector((-d.z, 0, d.x)) * (ancho / 2)
    base = Vector((uc, -o, z_arr))
    quad = [base - p, base + d * r - p, base + d * r + p, base + p]
    a = [bm.verts.new(q) for q in quad]
    b = [bm.verts.new(q + Vector((0, -0.03, 0))) for q in quad]
    bm.faces.new(a)
    bm.faces.new(b[::-1])
    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new([a[i], b[i], b[j], a[j]])
    return F.add(clave, malla_local(clave, bm, F.M, material))


# ------------------------------------------------------------------ piezas de fachada
def cortador_rect(F, u, ancho, z0, z1):
    """Vano rectangular como prisma extruido (mismo método que los arcos, que corta bien)."""
    perfil = [(u - ancho / 2, z0), (u + ancho / 2, z0), (u + ancho / 2, z1), (u - ancho / 2, z1)]
    bm = bmesh.new()
    a = [bm.verts.new((x, MURO + 0.5, z)) for x, z in perfil]
    b = [bm.verts.new((x, -1.6, z)) for x, z in perfil]
    bm.faces.new(a)
    bm.faces.new(b[::-1])
    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new([a[i], a[j], b[j], b[i]])
    return F.add("cort", malla_local("cort_rect", bm, F.M, M["moldura"]))


def cortador_arco(F, u, ancho, z0, z_arr, seg=24):
    """Vano de medio punto como UN prisma cerrado (perfil rectángulo + semicírculo extruido).
    Una caja + un cilindro superpuestos se autointersectan y hacen fallar el booleano exacto."""
    r = ancho / 2
    perfil = [(u - r, z0), (u + r, z0)]
    perfil += [(u + r * math.cos(math.pi * k / seg), z_arr + r * math.sin(math.pi * k / seg)) for k in range(seg + 1)]
    bm = bmesh.new()
    a = [bm.verts.new((x, MURO + 0.5, z)) for x, z in perfil]
    b = [bm.verts.new((x, -1.6, z)) for x, z in perfil]
    bm.faces.new(a)
    bm.faces.new(b[::-1])
    n = len(perfil)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new([a[i], a[j], b[j], b[i]])
    return F.add("cort", malla_local("cort_arco", bm, F.M, M["moldura"]))


def carpinteria(F, u, ancho, z0, z1, arco=False):
    """Ventana de madera con vidrios pequeños, retirada 0,15 m del plano de fachada."""
    o = -0.15
    caja(F, "vidrio", u - ancho / 2, u + ancho / 2, o - 0.03, o - 0.01, z0, z1 + (ancho / 2 if arco else 0), M["vidrio"])
    e = 0.06
    caja(F, "carp", u - ancho / 2, u - ancho / 2 + e, o - 0.06, o + 0.02, z0, z1, M["carpinteria"])
    caja(F, "carp", u + ancho / 2 - e, u + ancho / 2, o - 0.06, o + 0.02, z0, z1, M["carpinteria"])
    caja(F, "carp", u - 0.025, u + 0.025, o - 0.06, o + 0.02, z0, z1, M["carpinteria"])
    caja(F, "carp", u - ancho / 2, u + ancho / 2, o - 0.06, o + 0.02, z0, z0 + e, M["carpinteria"])
    n_t = 4
    for k in range(1, n_t + 1):
        z = z0 + (z1 - z0) * k / (n_t + 0.6)
        caja(F, "carp", u - ancho / 2, u + ancho / 2, o - 0.05, o + 0.01, z - 0.02, z + 0.02, M["carpinteria"])
    if arco:
        r = ancho / 2
        arco_prisma(F, "carp", u, o - 0.06, o + 0.02, z1, r - e, r, M["carpinteria"], seg=12)
        for ang in (45, 90, 135):
            barra_radial(F, "carp", u, o + 0.02, z1, r, ang, 0.035, M["carpinteria"])
    else:
        caja(F, "carp", u - ancho / 2, u + ancho / 2, o - 0.06, o + 0.02, z1 - e, z1, M["carpinteria"])


def balaustrada(F, u0, u1, z0, alto=0.75, o=0.22, n_por_m=4.5):
    caja(F, "balas", u0, u1, -0.05, o, z0, z0 + 0.12, M["moldura"])
    caja(F, "balas", u0 - 0.05, u1 + 0.05, -0.05, o + 0.04, z0 + alto - 0.1, z0 + alto, M["moldura"])
    n = max(3, int((u1 - u0) * n_por_m))
    for k in range(n):
        uu = u0 + (u1 - u0) * (k + 0.5) / n
        cil(F, "balas", uu, o / 2, z0 + 0.12, z0 + 0.36, 0.045, M["moldura"], seg=8, r2=0.075)
        cil(F, "balas", uu, o / 2, z0 + 0.36, z0 + alto - 0.1, 0.075, M["moldura"], seg=8, r2=0.04)


def ventana_alta(F, u, zf, tipo, cortes):
    """tipo: 'fronton' (2.º piso) o 'cornisa' (3.º piso). Vano 1,25 × 2,4 m."""
    w, z0, z1 = 1.25, zf + 0.95, zf + 3.35
    cortes.append(cortador_rect(F, u, w, z0, z1))
    carpinteria(F, u, w - 0.02, z0, z1)
    pw = 0.30
    # pilastras estriadas a los lados
    for s in (-1, 1):
        uc = u + s * (w / 2 + pw / 2)
        caja(F, "mold", uc - pw / 2, uc + pw / 2, -0.02, 0.12, zf + 0.75, z1 + 0.05, M["moldura"])
        for k in (-1, 0, 1):
            caja(F, "mold", uc + k * 0.075 - 0.018, uc + k * 0.075 + 0.018, 0.10, 0.15, zf + 0.95, z1 - 0.15, M["moldura"])
        # ménsula sobre la pilastra
        caja(F, "mold", uc - 0.14, uc + 0.14, -0.02, 0.30, z1 + 0.05, z1 + 0.55, M["moldura"])
        caja(F, "mold", uc - 0.10, uc + 0.10, -0.02, 0.22, z1 - 0.25, z1 + 0.05, M["moldura"])
    # jambas (arquitrabe) y friso
    caja(F, "mold", u - w / 2 - 0.02, u + w / 2 + 0.02, -0.02, 0.07, z1, z1 + 0.15, M["moldura"])
    caja(F, "mold", u - w / 2, u + w / 2, -0.02, 0.06, z1 + 0.15, z1 + 0.5, M["moldura"])
    ancho_c = w + 2 * pw + 0.45
    caja(F, "mold", u - ancho_c / 2, u + ancho_c / 2, -0.02, 0.38, z1 + 0.55, z1 + 0.72, M["moldura"])
    if tipo == "fronton":
        prisma_triangular(F, "mold", u - ancho_c / 2, u + ancho_c / 2, -0.02, 0.30, z1 + 0.72, 0.62, M["moldura"])
        prisma_triangular(F, "mold", u - ancho_c / 2 - 0.08, u + ancho_c / 2 + 0.08, 0.28, 0.40, z1 + 0.70, 0.70, M["moldura"])
    else:
        caja(F, "mold", u - 0.12, u + 0.12, -0.02, 0.18, z1 + 0.72, z1 + 1.0, M["moldura"])  # clave/remate
    # alféizar y antepecho con balaustres
    caja(F, "mold", u - ancho_c / 2 + 0.1, u + ancho_c / 2 - 0.1, -0.02, 0.32, zf + 0.75, zf + 0.92, M["moldura"])
    balaustrada(F, u - w / 2, u + w / 2, zf + 0.05, alto=0.72, o=0.2)


def puerta_abanico(F, u, cortes, ancho=2.5):
    """Puerta de planta baja con medio punto calado, dovelas y clave (fotos 27 nov)."""
    r = ancho / 2
    z0, z_arr = Z_PB, Z_PB + 3.6
    cortes.append(cortador_arco(F, u, ancho, z0 - 0.62, z_arr))
    o = -0.3
    caja(F, "madera", u - r, u + r, o - 0.05, o, z0 - 0.6, z_arr - 0.12, M["madera"])
    for s in (-1, 1):  # tableros en relieve
        for z_a, z_b in ((z0 + 0.2, z0 + 1.7), (z0 + 1.9, z_arr - 0.35)):
            caja(F, "madera", u + s * r * 0.5 - r * 0.38, u + s * r * 0.5 + r * 0.38, o, o + 0.03, z_a, z_b, M["madera"])
    caja(F, "madera", u - r, u + r, o - 0.02, o + 0.06, z_arr - 0.14, z_arr, M["madera"])
    semidisco(F, "vidrio", u, o - 0.02, z_arr, r, M["vidrio"])
    for ang in range(15, 180, 22):
        barra_radial(F, "carp", u, o + 0.02, z_arr, r - 0.05, ang, 0.05, M["carpinteria"])
    arco_prisma(F, "carp", u, o - 0.02, o + 0.05, z_arr, 0.32, 0.42, M["carpinteria"], seg=10)
    # dovelas de piedra (arquivolta) y clave
    arco_prisma(F, "piedra", u, -0.02, 0.10, z_arr, r, r + 0.45, M["piedra"], seg=18)
    caja(F, "piedra", u - 0.22, u + 0.22, -0.02, 0.16, z_arr + r - 0.05, z_arr + r + 0.6, M["piedra"])
    # impostas del arco
    for s in (-1, 1):
        caja(F, "piedra", u + s * r - 0.25, u + s * r + 0.25, -0.02, 0.10, z_arr - 0.2, z_arr, M["piedra"])


def reja_diagonal(F, x0, z0, sgn, umin, umax, zmin, zmax, o=0.2, w=0.02):
    """Barra a 45° recortada al rectángulo del vano (reja de rombos)."""
    pts = []
    for t in [i * 0.05 for i in range(200)]:
        x, z = x0 + sgn * t, z0 + t
        if umin <= x <= umax and zmin <= z <= zmax:
            pts.append((x, z))
    if len(pts) < 2:
        return None
    (xa, za), (xb, zb) = pts[0], pts[-1]
    bm = bmesh.new()
    d = Vector((xb - xa, 0, zb - za)).normalized()
    n = Vector((-d.z, 0, d.x)) * w
    q = [Vector((xa, -o, za)) - n, Vector((xb, -o, zb)) - n, Vector((xb, -o, zb)) + n, Vector((xa, -o, za)) + n]
    a = [bm.verts.new(v) for v in q]
    b = [bm.verts.new(v + Vector((0, -0.03, 0))) for v in q]
    bm.faces.new(a)
    bm.faces.new(b[::-1])
    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new([a[i], a[j], b[j], b[i]])
    return malla_local("hierro", bm, F.M, M["negro"])


def ventana_reja(F, u, cortes, ancho=2.0):
    """Planta baja de los costados (fotos 27 nov): ventana de medio punto con reja de hierro."""
    r = ancho / 2
    z0, z_arr = Z_PB + 1.1, Z_PB + 3.3
    cortes.append(cortador_arco(F, u, ancho, z0, z_arr))
    carpinteria(F, u, ancho - 0.04, z0, z_arr, arco=True)
    n = 9
    for k in range(n):  # barrotes
        uu = u - r + ancho * (k + 0.5) / n
        h = z_arr + (r ** 2 - (uu - u) ** 2) ** 0.5 - 0.06
        caja(F, "hierro", uu - 0.015, uu + 0.015, -0.12, -0.08, z0, h, M["negro"])
    for zz in (z0 + 0.6, z0 + 1.4):
        caja(F, "hierro", u - r, u + r, -0.13, -0.07, zz - 0.02, zz + 0.02, M["negro"])
    arco_prisma(F, "piedra", u, -0.02, 0.10, z_arr, r, r + 0.4, M["piedra"], seg=18)
    caja(F, "piedra", u - 0.2, u + 0.2, -0.02, 0.15, z_arr + r - 0.05, z_arr + r + 0.5, M["piedra"])
    caja(F, "piedra", u - r - 0.15, u + r + 0.15, -0.02, 0.22, z0 - 0.15, z0, M["piedra"])  # alféizar


def zocalo_almohadillado(F, u0, u1, cortes_pb, salida=0.0):
    """Planta baja de piedra: hiladas de 0,5 m con junta rehundida de 4 cm."""
    nucleo = caja(F, "zocalo", u0, u1, -MURO, salida, 0.0, Z_P2 - 0.3, M["piedra"])
    hiladas = [nucleo]
    z = 0.0
    while z < Z_P2 - 0.35:
        hiladas.append(caja(F, "zocalo", u0 + 0.004, u1 - 0.004, salida - 0.02, salida + 0.05, z + 0.04, min(z + 0.5, Z_P2 - 0.3), M["piedra"]))  # solapa 2 cm: sin caras coplanares
        z += 0.5
    return hiladas


def cornisa_coronamiento(F, u0, u1, salida=0.0):
    s = salida
    caja(F, "cornisa", u0, u1, -0.1, s + 0.06, Z_ALERO - 1.35, Z_ALERO - 0.75, M["moldura"])   # friso
    caja(F, "cornisa", u0 - 0.1, u1 + 0.1, -0.1, s + 0.16, Z_ALERO - 0.75, Z_ALERO - 0.62, M["moldura"])
    n = int((u1 - u0) / 0.28)
    for k in range(n):  # dentículos
        uu = u0 + 0.14 + k * 0.28
        caja(F, "dentic", uu - 0.07, uu + 0.07, s + 0.16, s + 0.28, Z_ALERO - 0.62, Z_ALERO - 0.48, M["moldura"])
    caja(F, "cornisa", u0 - 0.2, u1 + 0.2, -0.1, s + 0.30, Z_ALERO - 0.48, Z_ALERO - 0.40, M["moldura"])
    n = int((u1 - u0) / 0.95)
    for k in range(n):  # ménsulas (modillones)
        uu = u0 + 0.47 + k * 0.95
        caja(F, "dentic", uu - 0.1, uu + 0.1, s + 0.30, s + 0.85, Z_ALERO - 0.40, Z_ALERO - 0.12, M["moldura"])
    caja(F, "cornisa", u0 - 0.35, u1 + 0.35, -0.1, s + 0.95, Z_ALERO - 0.12, Z_ALERO + 0.12, M["moldura"])  # corona
    caja(F, "cornisa", u0 - 0.3, u1 + 0.3, -0.1, s + 0.85, Z_ALERO + 0.12, Z_ALERO + 0.25, M["moldura"])


def columna_gigante(F, u, o, z0, z1, r=0.40):
    cil(F, "col", u, o, z0, z0 + 0.35, r + 0.12, M["moldura"], seg=24)
    cil(F, "col", u, o, z0 + 0.35, z1 - 0.7, r, M["moldura"], seg=24, r2=r * 0.88)
    for k in range(20):  # estrías (aristas finas)
        t = 2 * math.pi * k / 20
        cil(F, "estria", u + (r - 0.01) * math.cos(t), o + (r - 0.01) * math.sin(t), z0 + 0.6, z1 - 0.9, 0.025, M["moldura"], seg=4)
    cil(F, "col", u, o, z1 - 0.7, z1 - 0.25, r * 0.95, M["moldura"], seg=24, r2=r * 1.35)  # capitel
    caja(F, "col", u - r * 1.45, u + r * 1.45, o - r * 1.45, o + r * 1.45, z1 - 0.25, z1, M["moldura"])  # ábaco


# ------------------------------------------------------------------ composición de cada fachada
def construir_fachada(nombre, F, L, principal):
    """principal=True para la fachada al Parque Sucre (cuerpo central con reloj)."""
    cortes_pb, cortes_al = [], []
    pav = 8.78
    paso = 4.1
    # bahías de las alas
    if principal or nombre == "Fachada_N":
        c = L / 2
        cuerpo = (c - 9.35, c + 9.35) if principal else (c - 7.2, c + 7.2)
        alas = [(pav, cuerpo[0]), (cuerpo[1], L - pav)]
    else:
        cuerpo = None
        alas = [(pav, L - pav)]
    bahias = []
    for a, b in alas:
        n = max(1, int((b - a) // paso))
        ancho = (b - a) / n
        bahias += [a + ancho * (k + 0.5) for k in range(n)]
    pabellones = [pav / 2, L - pav / 2]

    # muros: zócalo almohadillado + estuco, con salientes en torreones y cuerpo central
    zonas = [(0.0, pav, 0.45), (L - pav, L, 0.45)]
    if cuerpo:
        zonas.append((cuerpo[0], cuerpo[1], 0.6))
    for a, b in alas:
        zonas.append((a, b, 0.0))
    muros_pb, muros_al = [], []
    for a, b, s in zonas:
        muros_pb += zocalo_almohadillado(F, a - 0.01, b + 0.01, cortes_pb, s)
        muros_al.append(caja(F, "estuco", a - 0.01, b + 0.01, -MURO - (0.003 if s else 0), s, Z_P2 - 0.31, Z_ALERO - 1.35, M["estuco"]))
        caja(F, "imposta", a - 0.05, b + 0.05, -0.1, s + 0.28, Z_P2 - 0.3, Z_P2 + 0.05, M["moldura"])
        caja(F, "imposta", a, b, -0.1, s + 0.1, Z_P3 - 0.12, Z_P3 + 0.04, M["moldura"])
        cornisa_coronamiento(F, a, b, s)

    # alas: puertas con abanico + ventanas con frontón (2.º) y con cornisa (3.º)
    lateral = nombre in ("Fachada_O", "Fachada_E")
    centro_b = min(bahias, key=lambda x: abs(x - L / 2)) if bahias else None
    for u in bahias:
        if lateral and u != centro_b:
            ventana_reja(F, u, cortes_pb)
        else:
            puerta_abanico(F, u, cortes_pb)
        ventana_alta(F, u, Z_P2, "fronton", cortes_al)
        ventana_alta(F, u, Z_P3, "cornisa", cortes_al)

    # torreones de esquina: pilastras gigantes dobles, vanos centrados, ático con frontón
    Fp = F.desplazado(0.45)
    for u in pabellones:
        puerta_abanico(Fp, u, cortes_pb, ancho=2.3)
        ventana_alta(Fp, u, Z_P2, "fronton", cortes_al)
        ventana_alta(Fp, u, Z_P3, "cornisa", cortes_al)
        for s in (-1, 1):
            for d in (2.9, 3.75):
                up = u + s * d
                caja(F, "pilastra", up - 0.32, up + 0.32, 0.45, 0.78, Z_P2 + 0.05, Z_ALERO - 1.35, M["moldura"])
                caja(F, "pilastra", up - 0.4, up + 0.4, 0.45, 0.86, Z_ALERO - 1.95, Z_ALERO - 1.35, M["moldura"])
        caja(F, "atico", u - 4.2, u + 4.2, -0.6, 0.6, Z_ALERO + 0.25, Z_ALERO + 1.5, M["estuco"])
        prisma_triangular(F, "atico", u - 2.4, u + 2.4, -0.4, 0.55, Z_ALERO + 1.5, 1.1, M["moldura"])
        cil(F, "atico", u, 0.62, Z_ALERO + 1.75, Z_ALERO + 1.85, 0.32, M["moldura"], seg=20)
        for s in (-1, 1):
            caja(F, "atico", u + s * 3.9 - 0.3, u + s * 3.9 + 0.3, 0.0, 0.6, Z_ALERO + 1.5, Z_ALERO + 2.0, M["moldura"])
            cil(F, "urna", u + s * 3.9, 0.3, Z_ALERO + 2.0, Z_ALERO + 2.45, 0.18, M["moldura"], seg=12, r2=0.1)

    if cuerpo and not principal:
        # Fachada trasera (foto Google Maps): 5 arcos en planta baja (2 pasos abiertos + 3 ventanas con reja
        # de rombos), 3 arcos ciegos de dos pisos entre 4 columnas gigantes, gradas al frente.
        c = L / 2
        for k in range(-2, 3):
            uu = c + k * 2.7
            if abs(k) == 2:
                cortes_pb.append(cortador_arco(F, uu, 2.0, Z_PB - 0.62, Z_PB + 3.3))
            else:
                cortes_pb.append(cortador_arco(F, uu, 2.0, Z_PB + 0.5, Z_PB + 3.3))
                semidisco(F, "vidrio", uu, 0.25, Z_PB + 3.3, 1.0, M["vidrio"])
                caja(F, "vidrio", uu - 1.0, uu + 1.0, 0.23, 0.25, Z_PB + 0.5, Z_PB + 3.3, M["vidrio"])
                for d in range(-6, 7):  # reja de rombos (dos familias de barras a ±45°)
                    for sgn in (-1, 1):
                        x0, z0 = uu - 1.0 + d * 0.33, Z_PB + 0.5
                        F.add("hierro", reja_diagonal(F, x0, z0, sgn, uu - 1.0, uu + 1.0, Z_PB + 0.5, Z_PB + 4.2))
            arco_prisma(F, "piedra", uu, 0.6, 0.72, Z_PB + 3.3, 1.0, 1.35, M["piedra"], seg=16)
        for k in range(4):  # gradas
            caja(F, "piedra", c - 7.4, c + 7.4, 0.6, 0.6 + 0.35 * (4 - k), k * 0.15, (k + 1) * 0.15, M["piedra"])
        for d in (-3.6, -1.2, 1.2, 3.6):
            columna_gigante(F, c + d, 1.1, Z_P2 + 0.05, Z_ALERO - 1.35, r=0.36)
        for d in (-2.4, 0.0, 2.4):
            caja(F, "mold", c + d - 0.95, c + d - 0.8, 0.6, 0.72, Z_P2 + 0.3, Z_ALERO - 3.0, M["moldura"])
            caja(F, "mold", c + d + 0.8, c + d + 0.95, 0.6, 0.72, Z_P2 + 0.3, Z_ALERO - 3.0, M["moldura"])
            arco_prisma(F, "mold", c + d, 0.6, 0.72, Z_ALERO - 3.0, 0.8, 0.95, M["moldura"], seg=14)
            balaustrada(F, c + d - 0.8, c + d + 0.8, Z_P2 + 0.05, alto=0.72, o=0.8)
    if cuerpo and principal:
        c = L / 2
        # columnas pareadas de piedra en los pilares de la entrada y rejas con monograma (foto Google Maps)
        for upil in (c - 4.95, c - 1.65, c + 1.65, c + 4.95):
            for dd in (-0.27, 0.27):
                cil(F, "piedra", upil + dd, 0.98, Z_PB, Z_PB + 0.5, 0.26, M["piedra"], seg=16)
                cil(F, "piedra", upil + dd, 0.98, Z_PB + 0.5, Z_PB + 3.15, 0.18, M["piedra"], seg=16)
                cil(F, "piedra", upil + dd, 0.98, Z_PB + 3.15, Z_PB + 3.4, 0.18, M["piedra"], seg=16, r2=0.27)
        for k in (-1, 0, 1):
            uu = c + k * 3.3
            for j in range(-9, 10):
                x = uu + j * 0.13
                h = Z_PB + 3.4 + max(0.0, 1.25 ** 2 - (x - uu) ** 2) ** 0.5 - 0.08
                caja(F, "hierro", x - 0.012, x + 0.012, 0.24, 0.28, Z_PB, h, M["negro"])
            for zz in (Z_PB + 0.2, Z_PB + 1.6, Z_PB + 3.0):
                caja(F, "hierro", uu - 1.25, uu + 1.25, 0.23, 0.29, zz - 0.03, zz + 0.03, M["negro"])
    if cuerpo and principal:
        c = L / 2
        # planta baja: 3 arcos de entrada + hornacinas con estatua
        for k in (-1, 0, 1):
            uu = c + k * 3.3
            cortes_pb.append(cortador_arco(F, uu, 2.6, Z_PB - 0.62, Z_PB + 3.4))
            arco_prisma(F, "piedra", uu, 0.6, 0.72, Z_PB + 3.4, 1.3, 1.75, M["piedra"], seg=18)
            caja(F, "piedra", uu - 0.25, uu + 0.25, 0.6, 0.78, Z_PB + 4.6, Z_PB + 5.3, M["piedra"])
        for s in (-1, 1):
            uu = c + s * 6.3
            cortes_pb.append(cortador_arco(F, uu, 1.2, Z_PB + 1.4, Z_PB + 3.6))
            cil(F, "estatua", uu, 0.3, Z_PB + 1.4, Z_PB + 3.4, 0.28, M["moldura"], seg=12, r2=0.18)
            cil(F, "estatua", uu, 0.3, Z_PB + 3.4, Z_PB + 3.8, 0.16, M["moldura"], seg=12)
        # 2.º piso: 3 ventanas en arco con frontón curvo y balcón corrido
        for k in (-1, 0, 1):
            uu = c + k * 3.3
            cortes_al.append(cortador_arco(F, uu, 1.3, Z_P2 + 0.95, Z_P2 + 2.8))
            carpinteria(F, uu, 1.28, Z_P2 + 0.95, Z_P2 + 2.8, arco=True)
            arco_prisma(F, "mold", uu, 0.6, 0.78, Z_P2 + 2.8, 0.65, 0.85, M["moldura"], seg=14)
            arco_prisma(F, "mold", uu, 0.6, 0.95, Z_P2 + 3.2, 0.95, 1.12, M["moldura"], seg=14, ang0=20, ang1=160)
            for s in (-1, 1):
                caja(F, "mold", uu + s * 1.0 - 0.15, uu + s * 1.0 + 0.15, 0.6, 0.8, Z_P2 + 0.95, Z_P2 + 3.0, M["moldura"])
        caja(F, "balcon", c - 6.0, c + 6.0, 0.6, 1.45, Z_P2 - 0.05, Z_P2 + 0.12, M["moldura"])
        for k in range(12):
            uu = c - 5.75 + k * (11.5 / 11)
            caja(F, "balcon", uu - 0.12, uu + 0.12, 0.9, 1.3, Z_P2 - 0.45, Z_P2 - 0.05, M["moldura"])  # ménsulas
        balaustrada(F, c - 6.0, c + 6.0, Z_P2 + 0.12, alto=0.95, o=1.4, n_por_m=4.0)
        # 3.er piso: 8 ventanas en arco bajo el letrero
        for k in range(8):
            uu = c - 4.55 + k * 1.3
            cortes_al.append(cortador_arco(F, uu, 0.86, Z_P3 + 0.9, Z_P3 + 2.8))
            carpinteria(F, uu, 0.84, Z_P3 + 0.9, Z_P3 + 2.8, arco=True)
            arco_prisma(F, "mold", uu, 0.6, 0.72, Z_P3 + 2.8, 0.43, 0.56, M["moldura"], seg=12)
        for k in range(9):
            uu = c - 5.2 + k * 1.3
            caja(F, "mold", uu - 0.11, uu + 0.11, 0.6, 0.72, Z_P3 + 0.8, Z_P3 + 3.45, M["moldura"])
        balaustrada(F, c - 5.3, c + 5.3, Z_P3 + 0.05, alto=0.72, o=0.8, n_por_m=4.0)
        # columnas gigantes estriadas (pares a cada lado)
        for s in (-1, 1):
            for d in (7.35, 8.45):
                columna_gigante(F, c + s * d, 1.15, Z_P2 + 0.05, Z_ALERO - 1.35)
        # letrero dorado en el friso
        txt = bpy.data.curves.new("letrero", "FONT")
        txt.body = "COLEGIO NACIONAL MALDONADO"
        txt.size = 0.62
        txt.extrude = 0.025
        txt.align_x = "CENTER"
        tob = bpy.data.objects.new("Letrero", txt)
        C_TMP.objects.link(tob)
        tob.matrix_world = F.M @ Matrix.Translation((c, -0.70, Z_ALERO - 1.25)) @ Matrix.Rotation(math.radians(90), 4, "X")
        txt.materials.append(M["dorado"])
        with bpy.context.temp_override(selected_editable_objects=[tob], selected_objects=[tob], active_object=tob, object=tob):
            bpy.ops.object.convert(target="MESH")
        F.add("letrero", tob)
        # ático central con reloj, frontón y urnas
        caja(F, "atico", c - 7.9, c + 7.9, -0.6, 0.9, Z_ALERO + 0.25, Z_ALERO + 2.3, M["estuco"])
        caja(F, "atico", c - 8.1, c + 8.1, -0.6, 1.05, Z_ALERO + 2.3, Z_ALERO + 2.55, M["moldura"])
        caja(F, "atico", c - 2.7, c + 2.7, -0.6, 0.95, Z_ALERO + 2.55, Z_ALERO + 4.4, M["estuco"])
        prisma_triangular(F, "atico", c - 3.1, c + 3.1, -0.6, 1.05, Z_ALERO + 4.4, 1.3, M["moldura"])
        cil_r = cil(F, "reloj", 0, 0, -0.05, 0.05, 0.78, M["reloj"], seg=40)
        cil_r.data.transform(cil_r.matrix_world.inverted())
        cil_r.matrix_world = Matrix.Identity(4)
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=40, radius1=0.78, radius2=0.78, depth=0.1)
        bm.transform(Matrix.Rotation(math.radians(90), 4, "X"))
        for v in bm.verts:
            v.co += Vector((c, -1.0, Z_ALERO + 3.45))
        F.piezas["reloj"].remove(cil_r)
        bpy.data.objects.remove(cil_r, do_unlink=True)
        F.add("reloj", malla_local("reloj", bm, F.M, M["reloj"]))
        arco_prisma(F, "mold", c, 0.95, 1.12, Z_ALERO + 3.45, 0.78, 0.95, M["moldura"], seg=24, ang0=0, ang1=360)
        caja(F, "negro", c - 0.03, c + 0.03, 1.05, 1.1, Z_ALERO + 3.45, Z_ALERO + 4.0, M["negro"])   # minutero
        caja(F, "negro", c, c + 0.42, 1.05, 1.1, Z_ALERO + 3.42, Z_ALERO + 3.48, M["negro"])        # horario
        for s in (-1, 1):
            for d in (7.35, 8.45):
                caja(F, "atico", c + s * d - 0.45, c + s * d + 0.45, 0.6, 1.6, Z_ALERO + 0.25, Z_ALERO + 2.9, M["moldura"])
                cil(F, "urna", c + s * d, 1.1, Z_ALERO + 2.9, Z_ALERO + 3.55, 0.3, M["moldura"], seg=14, r2=0.14)

    # vanos: cada pieza de muro (caja cerrada y limpia) se corta por separado con el mismo cortador.
    # Lección del 27 nov: un solo booleano sobre piezas unidas que se tocan o solapan no perfora.
    def cortar(muros, cortes, nombre_obj, material):
        cort = unir(cortes, nombre_obj + "_cort")
        objs = [o for o in muros if o]
        for o in objs:
            o.data.transform(o.matrix_world)
            o.matrix_world = Matrix.Identity(4)
            if not cort:
                continue
            mod = o.modifiers.new("vanos", "BOOLEAN")
            mod.operation, mod.solver, mod.object = "DIFFERENCE", "EXACT", cort
            with bpy.context.temp_override(object=o, active_object=o):
                bpy.ops.object.modifier_apply(modifier=mod.name)
        if cort:
            bpy.data.objects.remove(cort, do_unlink=True)
        base = unir(objs, nombre_obj)
        print("CORTE", nombre_obj, "piezas", len(objs), "cortadores", len(cortes), "caras", len(base.data.polygons))
        return base

    for c in ("cort",):
        F.piezas.pop(c, None)
    cortar(muros_pb, cortes_pb, f"{nombre}_zocalo", M["piedra"])
    cortar(muros_al, cortes_al, f"{nombre}_estuco", M["estuco"])
    for k in ("zocalo", "estuco"):
        F.piezas.pop(k, None)
    for clave, objs in F.piezas.items():
        unir(objs, f"{nombre}_{clave}")


def unir(objs, nombre):
    objs = [o for o in objs if o and o.name in bpy.data.objects]
    if not objs:
        return None
    for o in objs:  # hornear a mundo
        o.data.transform(o.matrix_world)
        o.matrix_world = Matrix.Identity(4)
    ctx = {"active_object": objs[0], "selected_editable_objects": objs, "selected_objects": objs}
    with bpy.context.temp_override(**ctx):
        bpy.ops.object.join()
    ob = objs[0]
    ob.name = nombre
    for c in list(ob.users_collection):
        c.objects.unlink(ob)
    col_f.objects.link(ob)
    return ob


FACHADAS = [
    ("Fachada_S_parque", Marco((X0, Y0, 0), (1, 0, 0), (0, -1, 0)), X1 - X0, True),
    ("Fachada_N", Marco((X1, Y1, 0), (-1, 0, 0), (0, 1, 0)), X1 - X0, False),
    ("Fachada_O", Marco((X0, Y1, 0), (0, -1, 0), (-1, 0, 0)), Y1 - Y0, False),
    ("Fachada_E", Marco((X1, Y0, 0), (0, 1, 0), (1, 0, 0)), Y1 - Y0, False),
]
for nombre, F, L, principal in FACHADAS:
    construir_fachada(nombre, F, L, principal)

for o in list(C_TMP.objects):
    bpy.data.objects.remove(o, do_unlink=True)
bpy.data.collections.remove(C_TMP)
bpy.ops.wm.save_mainfile()
caras = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == "MESH")
print("FACHADA_OK caras_totales", caras, "objetos", len(bpy.data.objects))
