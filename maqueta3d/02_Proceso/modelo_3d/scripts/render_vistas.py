"""Renderiza las cámaras del modelo a PNG (02_Proceso/modelo_3d/renders/). Uso: blender -b colegio_maldonado.blend -P render_vistas.py"""
import bpy, sys
from pathlib import Path
out = Path(bpy.data.filepath).parent / "renders"
out.mkdir(exist_ok=True)
sc = bpy.context.scene
motores = [e.identifier for e in sc.render.bl_rna.properties["engine"].enum_items]
sc.render.engine = "BLENDER_EEVEE"
try:
    sc.eevee.taa_render_samples = 48
except Exception:
    pass

sc.render.resolution_x, sc.render.resolution_y = 1920, 1080
sc.render.film_transparent = False
camaras = [o for o in bpy.data.objects if o.type == "CAMERA"]
pedidas = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
for cam in camaras:
    if pedidas and cam.name not in pedidas:
        continue
    sc.camera = cam
    sc.render.filepath = str(out / f"{cam.name}.png")
    bpy.ops.render.render(write_still=True)
    print("RENDER", cam.name, sc.render.engine)
