"""Anexo trasero del Colegio Maldonado: patio trasero, dos naves simétricas (gimnasio y piscina) y muro con portón.

Uso: blender -b colegio_maldonado.blend -P scripts/anexo_trasero.py  (después de fachada_detallada.py)

Fuentes: fotos de Alexis del 27 nov (fotos 7-9: muro de ~5 m con pilastras, portón negro, nave con techo a dos
aguas y 3 ventanales semicirculares en el hastial), indicación de Alexis (conjunto totalmente simétrico: portón al
centro, una nave a cada lado; la pared de cada nave sigue recta en la línea del costado), calle José Veloz en OSM
(y ≈ 53 m) y planta 1921 (gimnasio detrás del bloque). Medidas de las naves: estimadas.
"""
import bpy
import bmesh
import math

from mathutils import Vector

X0, X1, Y1 = -35.25, 35.25, 23.70
Y_FONDO = 49.0          # línea de fachada trasera sobre José Veloz (vereda ~4 m antes del eje de la calle)
ANCHO_NAVE = 14.0
H_NAVE = 7.5            # alero de las naves
H_MURO = 5.5
PEND = math.radians(25)

col = bpy.data.collections.new("Anexo_trasero")
bpy.data.collections["Edificio"].children.link(col)


def mat(nombre, rgb, rough=0.8, metal=0.0):
    m = bpy.data.materials.get(nombre)
    if m:
        return m
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    return m


M = {"muro": mat("Estuco_muro_trasero", (0.62, 0.62, 0.48)), "moldura": bpy.data.materials["Moldura_verde"],
     "teja": bpy.data.materials["Teja_roja"], "negro": bpy.data.materials["Hierro_negro"],
     "vidrio": bpy.data.materials["Vidrio"], "carp": bpy.data.materials["Carpinteria"],
     "piso": bpy.data.materials["Losa"]}
piezas = {}


def caja(clave, x0, x1, y0, y1, z0, z1, material):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((x0 + (v.co.x + .5) * (x1 - x0), y0 + (v.co.y + .5) * (y1 - y0), z0 + (v.co.z + .5) * (z1 - z0)))
    return guardar(clave, bm, material)


def guardar(clave, bm, material):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(clave)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(clave, me)
    col.objects.link(ob)
    me.materials.append(material)
    piezas.setdefault(clave, []).append(ob)
    return ob


def prisma_y(clave, x0, x1, y0, y1, z0, alto, material):
    """Prisma triangular con la sección en el plano XZ, extruido en Y (hastial / techo)."""
    bm = bmesh.new()
    xm = (x0 + x1) / 2
    perfil = [(x0, z0), (x1, z0), (xm, z0 + alto)]
    a = [bm.verts.new((x, y0, z)) for x, z in perfil]
    b = [bm.verts.new((x, y1, z)) for x, z in perfil]
    bm.faces.new(a)
    bm.faces.new(b[::-1])
    for i in range(3):
        j = (i + 1) % 3
        bm.faces.new([a[i], a[j], b[j], b[i]])
    return guardar(clave, bm, material)


def semidisco_y(clave, xc, y, zc, r, material, seg=18):
    bm = bmesh.new()
    c = bm.verts.new((xc, y, zc))
    vs = [bm.verts.new((xc + r * math.cos(math.pi * k / seg), y, zc + r * math.sin(math.pi * k / seg))) for k in range(seg + 1)]
    for k in range(seg):
        bm.faces.new([c, vs[k], vs[k + 1]])
    return guardar(clave, bm, material)


def nave(x0, x1, nombre):
    """Nave de techo a dos aguas: cumbrera paralela a Y; hastial con 3 ventanales hacia la calle trasera."""
    e = 0.5
    y0, y1 = Y1, Y_FONDO
    for xa, xb in ((x0, x0 + e), (x1 - e, x1)):
        caja("nave_muro", xa, xb, y0, y1, 0, H_NAVE, M["muro"])
    caja("nave_muro", x0, x1, y1 - e, y1, 0, H_NAVE, M["muro"])
    alto_h = (x1 - x0) / 2 * math.tan(PEND)
    prisma_y("nave_muro", x0, x1, y1 - e, y1, H_NAVE, alto_h, M["muro"])         # hastial
    prisma_y("nave_mold", x0 - 0.3, x1 + 0.3, y1, y1 + 0.25, H_NAVE - 0.1, alto_h + 0.3, M["moldura"])  # frontón
    caja("nave_mold", x0 - 0.3, x1 + 0.3, y0, y1 + 0.3, H_NAVE - 0.35, H_NAVE, M["moldura"])            # cornisa
    # pilastras en la cara exterior lateral (sigue la línea del costado) y en el hastial
    lado_ext = x0 if nombre.endswith("oeste") else x1
    s = -1 if nombre.endswith("oeste") else 1
    y = y0 + 1.6
    while y < y1 - 0.5:
        caja("nave_pil", lado_ext + (0 if s > 0 else -0.25), lado_ext + (0.25 if s > 0 else 0), y - 0.3, y + 0.3, 0.4, H_NAVE - 0.35, M["moldura"])
        y += 3.2
    for xx in (x0 + 0.6, x1 - 0.6, (x0 + x1) / 2 - 2.6, (x0 + x1) / 2 + 2.6):
        caja("nave_pil", xx - 0.3, xx + 0.3, y1, y1 + 0.22, 0.4, H_NAVE - 0.35, M["moldura"])
    caja("nave_mold", x0 - 0.1, x1 + 0.1, y0, y1 + 0.12, 0, 0.45, M["moldura"])    # zócalo
    # tres ventanales semicirculares en el hastial
    xc = (x0 + x1) / 2
    for dx, r in ((-2.6, 1.0), (0, 1.35), (2.6, 1.0)):
        zc = H_NAVE + 0.25
        semidisco_y("nave_vid", xc + dx, y1 + 0.28, zc, r, M["vidrio"])  # delante del frontón
        for k in range(1, 6):
            t = math.pi * k / 6
            bm = bmesh.new()
            p0 = Vector((xc + dx, y1 + 0.30, zc))
            p1 = Vector((xc + dx + r * math.cos(t), y1 + 0.30, zc + r * math.sin(t)))
            d = (p1 - p0).normalized()
            n = Vector((-d.z, 0, d.x)) * 0.025
            q = [p0 - n, p1 - n, p1 + n, p0 + n]
            a = [bm.verts.new(v) for v in q]
            b2 = [bm.verts.new(v + Vector((0, 0.04, 0))) for v in q]
            bm.faces.new(a)
            bm.faces.new(b2[::-1])
            for i in range(4):
                j = (i + 1) % 4
                bm.faces.new([a[i], a[j], b2[j], b2[i]])
            guardar("nave_carp", bm, M["carp"])
        caja("nave_carp", xc + dx - r, xc + dx + r, y1 + 0.26, y1 + 0.34, zc - 0.06, zc, M["carp"])
    # techo a dos aguas (dos faldones con vuelo)
    v = 0.5
    for sgn in (-1, 1):
        bm = bmesh.new()
        xa = xc + sgn * ((x1 - x0) / 2 + v)
        za = H_NAVE - v * math.tan(PEND)
        zr = H_NAVE + alto_h + 0.05
        pts = [(xa, y0, za), (xc, y0, zr), (xc, y1 + v, zr), (xa, y1 + v, za)]
        a = [bm.verts.new(p) for p in pts]
        b2 = [bm.verts.new((p[0], p[1], p[2] - 0.12)) for p in pts]
        bm.faces.new(a)
        bm.faces.new(b2[::-1])
        for i in range(4):
            j = (i + 1) % 4
            bm.faces.new([a[i], a[j], b2[j], b2[i]])
        guardar("nave_techo", bm, M["teja"])


nave(X0, X0 + ANCHO_NAVE, "Nave_oeste")
nave(X1 - ANCHO_NAVE, X1, "Nave_este")

# muro perimetral entre naves con pilastras y portón negro al centro
xa, xb = X0 + ANCHO_NAVE, X1 - ANCHO_NAVE
g = 3.2  # ancho del portón: la mitad (6,4 m en total)
for x0, x1 in ((xa, -g), (g, xb)):
    caja("muro", x0, x1, Y_FONDO - 0.45, Y_FONDO, 0, H_MURO, M["muro"])
caja("muro", -g, g, Y_FONDO - 0.45, Y_FONDO, 5.0, H_MURO, M["muro"])               # dintel
caja("muro_mold", xa, xb, Y_FONDO - 0.5, Y_FONDO + 0.3, H_MURO - 0.3, H_MURO, M["moldura"])
caja("muro_mold", xa, xb, Y_FONDO - 0.45, Y_FONDO + 0.12, 0, 0.45, M["moldura"])
x = xa + 1.6
while x < xb - 0.8:
    if abs(x) > g + 0.4:
        caja("muro_pil", x - 0.3, x + 0.3, Y_FONDO, Y_FONDO + 0.22, 0.45, H_MURO - 0.3, M["moldura"])
    x += 3.2
for sx in (-g - 0.35, g + 0.35):
    caja("muro_pil", sx - 0.35, sx + 0.35, Y_FONDO, Y_FONDO + 0.3, 0.0, H_MURO + 0.3, M["moldura"])
caja("porton", -g, g, Y_FONDO - 0.3, Y_FONDO - 0.22, 0.0, 5.0, M["negro"])
for k in range(-7, 8):
    caja("porton", k * 0.42 - 0.03, k * 0.42 + 0.03, Y_FONDO - 0.24, Y_FONDO - 0.18, 0.1, 4.9, M["negro"])
# graderío alrededor de la cancha (foto Google Maps / Alexis): 4 gradas de 0,40 × 0,75 m
for k in range(4):
    h, d = (k + 1) * 0.40, (4 - k) * 0.75
    caja("gradas", xa + 0.5, -g - 0.5, Y_FONDO - 0.45 - d, Y_FONDO - 0.45, 0, h, M["piso"])
    caja("gradas", g + 0.5, xb - 0.5, Y_FONDO - 0.45 - d, Y_FONDO - 0.45, 0, h, M["piso"])
    caja("gradas", xa, xa + d, Y1 + 6.0, Y_FONDO - 0.45, 0, h, M["piso"])
    caja("gradas", xb - d, xb, Y1 + 6.0, Y_FONDO - 0.45, 0, h, M["piso"])
# patio trasero (cancha) y muro de cierre lateral interno de cada nave ya lo dan sus paredes
caja("patio_trasero", xa, xb, Y1, Y_FONDO - 0.45, 0, 0.12, M["piso"])

# unir por clave y guardar
for clave, objs in piezas.items():
    ctx = {"active_object": objs[0], "selected_editable_objects": objs, "selected_objects": objs}
    with bpy.context.temp_override(**ctx):
        bpy.ops.object.join()
    objs[0].name = "Anexo_" + clave
bpy.ops.wm.save_mainfile()
print("ANEXO_OK", len(col.objects), "objetos")
