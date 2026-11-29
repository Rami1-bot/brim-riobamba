"""Render realista con Cycles (CPU) del modelo texturizado.

Uso: blender -b colegio_maldonado_tex.blend -P scripts/render_realista.py -- CAMARA [CAMARA ...]
- Cielo HDRI de sol con nubes (Poly Haven, CC0) como las fotos del 27 nov.
- Desgaste: oclusión ambiental (nodo AO) oscurece juntas, molduras y la base de los muros; suciedad
  vertical en los primeros 1,5 m.
- Cycles, 128 muestras con eliminación de ruido (OpenImageDenoise), 1920×1080. Salida: renders/real_<camara>.png
"""
import bpy
import sys
import urllib.request
from pathlib import Path

camaras = sys.argv[sys.argv.index("--") + 1:]
AQUI = Path(bpy.data.filepath).parent
TEX = AQUI.parents[1] / "01_Entrada" / "texturas_polyhaven"
HDRI = TEX / "kloofendal_48d_partly_cloudy_puresky_2k.hdr"
if not HDRI.exists():
    url = "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/kloofendal_48d_partly_cloudy_puresky_2k.hdr"
    req = urllib.request.Request(url, headers={"User-Agent": "luminaris-hackathon/1.0"})
    HDRI.write_bytes(urllib.request.urlopen(req, timeout=120).read())

sc = bpy.context.scene
w = sc.world.node_tree
env = next(n for n in w.nodes if n.type == "TEX_ENVIRONMENT")
env.image = bpy.data.images.load(str(HDRI), check_existing=True)
bg = next(n for n in w.nodes if n.type == "BACKGROUND")
bg.inputs["Strength"].default_value = 1.0
sol = bpy.data.objects.get("Sol")
if sol:
    sol.data.energy = 4.5
    sol.data.angle = 0.02
    sol.rotation_euler = (0.85, 0.15, -0.6)

# desgaste por oclusión ambiental y suciedad en la base de los muros
SUCIOS = ("Estuco_verde", "Moldura_verde", "Piedra_zocalo", "Estuco_amarillo", "Estuco_muro_trasero", "Columnas_blanco")
for nombre in SUCIOS:
    m = bpy.data.materials.get(nombre)
    if not m:
        continue
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    enlace = bsdf.inputs["Base Color"].links
    if not enlace:
        continue
    origen = enlace[0].from_socket
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.inputs["Distance"].default_value = 0.35
    rampa = nt.nodes.new("ShaderNodeMapRange")
    rampa.inputs["To Min"].default_value = 0.55
    nt.links.new(ao.outputs["AO"], rampa.inputs["Value"])
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geo.outputs["Position"], sep.inputs["Vector"])
    suc = nt.nodes.new("ShaderNodeMapRange")
    suc.inputs["From Min"].default_value = 0.0
    suc.inputs["From Max"].default_value = 1.6
    suc.inputs["To Min"].default_value = 0.78
    nt.links.new(sep.outputs["Z"], suc.inputs["Value"])
    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    nt.links.new(rampa.outputs["Result"], mul.inputs[0])
    nt.links.new(suc.outputs["Result"], mul.inputs[1])
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs["Factor"].default_value = 1.0
    nt.links.new(origen, mix.inputs["A"])
    nt.links.new(mul.outputs["Value"], mix.inputs["B"])
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])

sc.render.engine = "CYCLES"
cy = sc.cycles
cy.device = "CPU"
cy.samples = 128
cy.use_denoising = True
cy.max_bounces = 6
sc.render.resolution_x, sc.render.resolution_y = 1920, 1080
sc.view_settings.view_transform = "AgX"
for c in camaras:
    sc.camera = bpy.data.objects[c]
    sc.render.filepath = str(AQUI / "renders" / f"real_{c}.png")
    bpy.ops.render.render(write_still=True)
    print("REAL_OK", c, flush=True)
