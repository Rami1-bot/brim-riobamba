"""Aplica texturas PBR (Poly Haven, CC0) y cielo HDRI al modelo del Colegio Maldonado.

Uso: blender -b colegio_maldonado.blend -P scripts/texturizar.py
Entrada: 01_Entrada/texturas_polyhaven/ (ver CREDITOS.md). Salida: colegio_maldonado_tex.blend

- UV a escala real (1 unidad UV = 1 m), proyectadas por la orientación de cada cara.
- En el techo, las filas de teja siguen la pendiente de cada faldón.
- Los estucos usan el relieve de clay_plaster teñido con el color de cada material.
"""
import bpy
import math
from pathlib import Path

from mathutils import Vector

BLEND = Path(bpy.data.filepath)
TEX = BLEND.parents[2] / "01_Entrada" / "texturas_polyhaven"


def uv_mundo(ob, techo=False):
    me = ob.data
    if not me.polygons:
        return
    uv = me.uv_layers.get("UVMundo") or me.uv_layers.new(name="UVMundo")
    me.uv_layers.active = uv
    mw = ob.matrix_world
    rot = mw.to_3x3()
    for pol in me.polygons:
        n = (rot @ pol.normal).normalized()
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for li in pol.loop_indices:
            p = mw @ me.vertices[me.loops[li].vertex_index].co
            if techo and az > 0.3 and az < 0.999:
                h = Vector((n.x, n.y)).normalized()          # dirección de caída del faldón
                u = -p.x * h.y + p.y * h.x                   # a lo largo de la cumbrera
                v = (p.x * h.x + p.y * h.y) / max(az, 0.3)   # a lo largo de la pendiente (en verdadera magnitud)
            elif az >= ax and az >= ay:
                u, v = p.x, p.y
            elif ax >= ay:
                u, v = p.y, p.z
            else:
                u, v = p.x, p.z
            uv.data[li].uv = (u, v)


def imagen(nombre, color=True):
    img = bpy.data.images.load(str(TEX / nombre), check_existing=True)
    if not color:
        img.colorspace_settings.name = "Non-Color"
    return img


def pbr(mat, tex, escala_m, tinte=None, mezcla=0.85, normal=1.0, rug_mult=1.0):
    mat.use_nodes = True
    nt = mat.node_tree
    nodes, links = nt.nodes, nt.links
    bsdf = nodes.get("Principled BSDF")
    out = nodes.get("Material Output")
    for n in list(nodes):
        if n not in (bsdf, out):
            nodes.remove(n)
    uvn = nodes.new("ShaderNodeUVMap")
    uvn.uv_map = "UVMundo"
    mp = nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1 / escala_m, 1 / escala_m, 1)
    links.new(uvn.outputs["UV"], mp.inputs["Vector"])
    dif = nodes.new("ShaderNodeTexImage")
    dif.image = imagen(f"{tex}_diff_1k.jpg")
    nor = nodes.new("ShaderNodeTexImage")
    nor.image = imagen(f"{tex}_nor_gl_1k.jpg", False)
    rug = nodes.new("ShaderNodeTexImage")
    rug.image = imagen(f"{tex}_rough_1k.jpg", False)
    for t in (dif, nor, rug):
        links.new(mp.outputs["Vector"], t.inputs["Vector"])
    if tinte:
        mix = nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.blend_type = "MULTIPLY"
        mix.inputs["Factor"].default_value = mezcla
        mix.inputs["A"].default_value = (*tinte, 1)
        links.new(dif.outputs["Color"], mix.inputs["B"])
        bri = nodes.new("ShaderNodeBrightContrast")
        bri.inputs["Bright"].default_value = 0.08
        links.new(mix.outputs["Result"], bri.inputs["Color"])
        mixc = nodes.new("ShaderNodeMix")  # recupera el tono: mitad tinte plano, mitad tinte × textura
        mixc.data_type = "RGBA"
        mixc.inputs["Factor"].default_value = 0.55
        mixc.inputs["A"].default_value = (*tinte, 1)
        links.new(bri.outputs["Color"], mixc.inputs["B"])
        links.new(mixc.outputs["Result"], bsdf.inputs["Base Color"])
    else:
        links.new(dif.outputs["Color"], bsdf.inputs["Base Color"])
    nm = nodes.new("ShaderNodeNormalMap")
    nm.inputs["Strength"].default_value = normal
    links.new(nor.outputs["Color"], nm.inputs["Color"])
    links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    if rug_mult == 1.0:
        links.new(rug.outputs["Color"], bsdf.inputs["Roughness"])
    else:
        mt = nodes.new("ShaderNodeMath")
        mt.operation = "MULTIPLY"
        mt.inputs[1].default_value = rug_mult
        links.new(rug.outputs["Color"], mt.inputs[0])
        links.new(mt.outputs[0], bsdf.inputs["Roughness"])


def lamina_ondulada(m):
    """Lámina metálica ondulada roja, algo descolorida y con óxido. Ondas cada 7,6 cm a favor de la pendiente."""
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type not in ("BSDF_PRINCIPLED", "OUTPUT_MATERIAL"):
            nt.nodes.remove(n)
    b = nt.nodes["Principled BSDF"]
    uvn = nt.nodes.new("ShaderNodeUVMap"); uvn.uv_map = "UVMundo"
    sep = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(uvn.outputs["UV"], sep.inputs["Vector"])
    mul = nt.nodes.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = 2 * math.pi / 0.076
    nt.links.new(sep.outputs["X"], mul.inputs[0])
    sen = nt.nodes.new("ShaderNodeMath"); sen.operation = "SINE"; nt.links.new(mul.outputs[0], sen.inputs[0])
    bump = nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.6; bump.inputs["Distance"].default_value = 0.02
    nt.links.new(sen.outputs[0], bump.inputs["Height"]); nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    ruido = nt.nodes.new("ShaderNodeTexNoise"); ruido.inputs["Scale"].default_value = 0.35; ruido.inputs["Detail"].default_value = 6
    nt.links.new(uvn.outputs["UV"], ruido.inputs["Vector"])
    rampa = nt.nodes.new("ShaderNodeValToRGB")
    rampa.color_ramp.elements[0].position, rampa.color_ramp.elements[1].position = 0.35, 0.75
    rampa.color_ramp.elements[0].color = (0.30, 0.07, 0.05, 1)   # rojo envejecido
    rampa.color_ramp.elements[1].color = (0.42, 0.16, 0.10, 1)   # descolorido / óxido
    nt.links.new(ruido.outputs["Fac"], rampa.inputs["Fac"]); nt.links.new(rampa.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Metallic"].default_value = 0.35
    b.inputs["Roughness"].default_value = 0.55


def zocalo_gris(m, altura=1.8):
    """Zócalo gris de ~1,2 m en las galerías de planta baja (tesis UNACH, fig. 13): mezcla por altura."""
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    l = b.inputs["Base Color"].links
    if not l:
        return
    org = l[0].from_socket
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(geo.outputs["Position"], sep.inputs["Vector"])
    cmp = nt.nodes.new("ShaderNodeMath"); cmp.operation = "LESS_THAN"; cmp.inputs[1].default_value = altura
    nt.links.new(sep.outputs["Z"], cmp.inputs[0])
    mix = nt.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"
    mix.inputs["B"].default_value = (0.32, 0.31, 0.29, 1)
    nt.links.new(cmp.outputs[0], mix.inputs["Factor"]); nt.links.new(org, mix.inputs["A"])
    nt.links.new(mix.outputs["Result"], b.inputs["Base Color"])


def granito_rosado(m):
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type not in ("BSDF_PRINCIPLED", "OUTPUT_MATERIAL"):
            nt.nodes.remove(n)
    b = nt.nodes["Principled BSDF"]
    r = nt.nodes.new("ShaderNodeTexNoise"); r.inputs["Scale"].default_value = 180; r.inputs["Detail"].default_value = 2
    cr = nt.nodes.new("ShaderNodeValToRGB")
    cr.color_ramp.elements[0].position, cr.color_ramp.elements[1].position = 0.42, 0.62
    cr.color_ramp.elements[0].color = (0.42, 0.30, 0.28, 1); cr.color_ramp.elements[1].color = (0.78, 0.66, 0.62, 1)
    nt.links.new(r.outputs["Fac"], cr.inputs["Fac"]); nt.links.new(cr.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.35


def baldosa_octogonal(m):
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type not in ("BSDF_PRINCIPLED", "OUTPUT_MATERIAL"):
            nt.nodes.remove(n)
    b = nt.nodes["Principled BSDF"]
    uvn = nt.nodes.new("ShaderNodeUVMap"); uvn.uv_map = "UVMundo"
    mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1 / 1.2, 1 / 1.2, 1)
    tx = nt.nodes.new("ShaderNodeTexImage")
    tx.image = bpy.data.images.load(str(BLEND.parent / "texturas_propias" / "baldosa_octogonal.png"), check_existing=True)
    nt.links.new(uvn.outputs["UV"], mp.inputs["Vector"]); nt.links.new(mp.outputs["Vector"], tx.inputs["Vector"])
    nt.links.new(tx.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.4


# 1. UV a escala real en todas las mallas
for ob in bpy.data.objects:
    if ob.type == "MESH":
        uv_mundo(ob, techo=ob.name.startswith("Techo_teja"))

# 0. Caras verticales de la plataforma (frente de 60 cm sobre la vereda) con piedra, no con baldosa
pl = bpy.data.objects.get("Plataforma_PB")
if pl:
    pl.data.materials.append(bpy.data.materials["Piedra_zocalo"])
    for pol in pl.data.polygons:
        if abs(pol.normal.z) < 0.5:
            pol.material_index = len(pl.data.materials) - 1
# El agua solo se muestra en las animaciones (la escena base queda "en seco")
for ob in bpy.data.objects:
    if ob.name.startswith("Agua_patio"):
        ob.hide_render = True

# 2. Materiales
M = bpy.data.materials
pbr(M["Piedra_zocalo"], "concrete_block_wall", 2.4, tinte=(0.22, 0.20, 0.17), mezcla=0.95, normal=1.3)  # gris pardo medido en la foto (#8e8a80)
pbr(M["Estuco_verde"], "clay_plaster", 3.0, tinte=(0.52, 0.52, 0.25), normal=0.6)  # oliva pálido medido (#c5c48d)
for nombre, tinte in (("Moldura_verde", (0.60, 0.60, 0.33)),):
    if nombre in M:
        pbr(M[nombre], "clay_plaster", 1.5, tinte=tinte, normal=0.35)
if "Estuco_muro_trasero" in M:
    pbr(M["Estuco_muro_trasero"], "clay_plaster", 3.0, tinte=(0.55, 0.55, 0.40), normal=0.7)
if "Puerta_madera_gris" in M:
    pbr(M["Puerta_madera_gris"], "clay_plaster", 2.0, tinte=(0.36, 0.42, 0.45), normal=0.2)
pbr(M["Estuco_amarillo"], "clay_plaster", 3.0, tinte=(0.88, 0.66, 0.22), normal=0.6)
zocalo_gris(M["Estuco_amarillo"])
granito_rosado(M["Columnas_blanco"])  # tesis UNACH p. 80: fustes de granito rosado
pbr(M["Molduras_gris"], "clay_plaster", 2.0, tinte=(0.66, 0.67, 0.66), normal=0.5)
pbr(M["Muro_interior"], "clay_plaster", 3.0, tinte=(0.92, 0.90, 0.84), normal=0.4)
pbr(M["Vecinos"], "clay_plaster", 4.0, tinte=(0.82, 0.78, 0.72), normal=0.5)
# color distinto por edificio vecino (paleta de fachadas del centro de Riobamba), vía «Random Per Island»
_nt = M["Vecinos"].node_tree
_b = _nt.nodes["Principled BSDF"]
_org = _b.inputs["Base Color"].links[0].from_socket
_geo = _nt.nodes.new("ShaderNodeNewGeometry")
_pal = _nt.nodes.new("ShaderNodeValToRGB")
_pal.color_ramp.interpolation = "CONSTANT"
_cols = [(0.78, 0.70, 0.55), (0.62, 0.68, 0.60), (0.80, 0.62, 0.50), (0.70, 0.72, 0.76), (0.85, 0.80, 0.66)]
while len(_pal.color_ramp.elements) < len(_cols):
    _pal.color_ramp.elements.new(0.99)
for _i, _c in enumerate(_cols):
    _pal.color_ramp.elements[_i].position = _i / len(_cols)
    _pal.color_ramp.elements[_i].color = (*_c, 1)
_nt.links.new(_geo.outputs["Random Per Island"], _pal.inputs["Fac"])
_mx = _nt.nodes.new("ShaderNodeMix"); _mx.data_type = "RGBA"; _mx.blend_type = "MULTIPLY"; _mx.inputs["Factor"].default_value = 1.0
_nt.links.new(_org, _mx.inputs["A"]); _nt.links.new(_pal.outputs["Color"], _mx.inputs["B"])
_br = _nt.nodes.new("ShaderNodeBrightContrast"); _br.inputs["Bright"].default_value = 0.15
_nt.links.new(_mx.outputs["Result"], _br.inputs["Color"]); _nt.links.new(_br.outputs["Color"], _b.inputs["Base Color"])
lamina_ondulada(M["Teja_roja"])  # tesis UNACH fig. 32: cubierta de lámina metálica ondulada pintada de rojo
baldosa_octogonal(M["Baldosa"])  # tesis UNACH pp. 67 y 70
pbr(M["Losa"], "concrete_pavement", 3.0, normal=0.5)
pbr(M["Calle"], "asphalt_02", 5.0, normal=0.8)
pbr(M["Vereda"], "concrete_pavement", 3.0, normal=0.7)
pbr(M["Parque"], "leafy_grass", 4.0, tinte=(0.22, 0.42, 0.12), mezcla=1.0, normal=0.8)

# Agua: superficie casi espejo, levemente azul verdosa y turbia
agua = M["Agua"]
b = agua.node_tree.nodes["Principled BSDF"]
b.inputs["Base Color"].default_value = (0.18, 0.26, 0.24, 1)
b.inputs["Roughness"].default_value = 0.04
b.inputs["Alpha"].default_value = 0.82
b.inputs["IOR"].default_value = 1.333

# Cámara con el encuadre de la foto de Alexis (27 nov, 16:04) para comparar
sc0 = bpy.context.scene
if "Cam_foto_alexis" not in bpy.data.objects:
    cam = bpy.data.objects.new("Cam_foto_alexis", bpy.data.cameras.new("Cam_foto_alexis"))
    cam.data.lens = 17
    cam.location = (24.0, -33.0, 1.6)
    sc0.collection.objects.link(cam)
    t = bpy.data.objects.new("Cam_foto_alexis_objetivo", None)
    t.location = (4.0, -23.0, 10.5)
    sc0.collection.objects.link(t)
    cam.constraints.new("TRACK_TO").target = t

if "Cam_escalera" not in bpy.data.objects:  # desde el vestíbulo hacia la escalera (foto «Pasillo central»)
    cam = bpy.data.objects.new("Cam_escalera", bpy.data.cameras.new("Cam_escalera"))
    cam.data.lens = 16
    cam.location = (0.0, -21.5, 2.2)
    sc0.collection.objects.link(cam)
    t = bpy.data.objects.new("Cam_escalera_objetivo", None)
    t.location = (0.0, -6.0, 4.0)
    sc0.collection.objects.link(t)
    cam.constraints.new("TRACK_TO").target = t
if "Cam_trasera" not in bpy.data.objects:
    cam = bpy.data.objects.new("Cam_trasera", bpy.data.cameras.new("Cam_trasera"))
    cam.data.lens = 20
    cam.location = (-22.0, 74.0, 21.0)
    sc0.collection.objects.link(cam)
    t = bpy.data.objects.new("Cam_trasera_objetivo", None)
    t.location = (0.0, 36.0, 3.0)
    sc0.collection.objects.link(t)
    cam.constraints.new("TRACK_TO").target = t

# 3. Cielo HDRI nublado + sol suave
sc = bpy.context.scene
w = sc.world
w.use_nodes = True
nt = w.node_tree
for n in list(nt.nodes):
    nt.nodes.remove(n)
env = nt.nodes.new("ShaderNodeTexEnvironment")
env.image = bpy.data.images.load(str(TEX / "kloofendal_overcast_puresky_2k.hdr"))
bg = nt.nodes.new("ShaderNodeBackground")
bg.inputs["Strength"].default_value = 1.1
out = nt.nodes.new("ShaderNodeOutputWorld")
nt.links.new(env.outputs["Color"], bg.inputs["Color"])
nt.links.new(bg.outputs["Background"], out.inputs["Surface"])
sol = bpy.data.objects.get("Sol")
if sol:
    sol.data.energy = 2.2
    sol.data.angle = math.radians(8)   # sombras suaves de día nublado

# 4. EEVEE con trazado de rayos (reflejos del agua y oclusión)
sc.render.engine = "BLENDER_EEVEE"
ee = sc.eevee
for attr, val in (("use_raytracing", True), ("taa_render_samples", 48), ("use_shadows", True),
                  ("fast_gi_method", "GLOBAL_ILLUMINATION")):
    if hasattr(ee, attr):
        try:
            setattr(ee, attr, val)
        except Exception:
            pass
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast" if "AgX - Medium High Contrast" in [
    i.identifier for i in sc.view_settings.bl_rna.properties["look"].enum_items_static] else sc.view_settings.look

bpy.ops.file.make_paths_relative()
bpy.ops.wm.save_as_mainfile(filepath=str(BLEND.with_name("colegio_maldonado_tex.blend")))
print("TEXTURAS_OK", len([o for o in bpy.data.objects if o.type == "MESH"]), "mallas")
