"""Renderiza un video MP4 (EEVEE) de una escena del modelo.

Uso:
  blender -b ESCENA.blend -P render_video.py -- MODO SALIDA.mp4 [CUADROS] [NOTA]
  MODO = "orbita"  → vuelta de cámara alrededor del edificio (crea Cam_orbita)
  MODO = "patio"   → cámara Cam_patio_alto con lluvia de partículas sobre el patio este
  NOTA: texto que se imprime en la franja inferior (p. ej. tiempo comprimido).
"""
import bpy
import math
import sys
from pathlib import Path

args = sys.argv[sys.argv.index("--") + 1:]
MODO, SALIDA = args[0], Path(args[1]).resolve()
CUADROS = int(args[2]) if len(args) > 2 else 240
NOTA = args[3] if len(args) > 3 else ""

sc = bpy.context.scene
sc.frame_start, sc.frame_end = 1, CUADROS
sc.render.fps = 24
sc.render.resolution_x, sc.render.resolution_y = 1280, 720
sc.render.engine = "BLENDER_EEVEE"
try:
    sc.eevee.taa_render_samples = 24
except Exception:
    pass

if MODO == "orbita":
    centro = bpy.data.objects.new("Centro_orbita", None)
    centro.location = (0, 0, 6)
    sc.collection.objects.link(centro)
    cam = bpy.data.objects.new("Cam_orbita", bpy.data.cameras.new("Cam_orbita"))
    cam.data.lens = 30
    cam.data.clip_end = 2000
    sc.collection.objects.link(cam)
    cam.location = (0, -110, 55)
    cam.parent = centro
    t = cam.constraints.new("TRACK_TO")
    t.target = centro
    centro.rotation_euler = (0, 0, math.radians(-30))
    centro.keyframe_insert("rotation_euler", index=2, frame=1)
    centro.rotation_euler = (0, 0, math.radians(330))
    centro.keyframe_insert("rotation_euler", index=2, frame=CUADROS + 1)
    for fc in centro.animation_data.action.fcurves if hasattr(centro.animation_data.action, "fcurves") else []:
        for k in fc.keyframe_points:
            k.interpolation = "LINEAR"
    sc.camera = cam
else:
    # Lluvia: emisor sobre el patio este, gotas como hilos semitransparentes
    agua = bpy.data.objects["Agua_patio_2"]
    xs = [v.co.x for v in agua.data.vertices]
    ys = [v.co.y for v in agua.data.vertices]
    cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    # Cámara propia del video: alta y casi cenital sobre el patio, para que el agua llene el cuadro
    cam = bpy.data.objects.new("Cam_video_patio", bpy.data.cameras.new("Cam_video_patio"))
    cam.data.lens = 32
    cam.location = (cx - 4.0, cy - 10.0, 40.0)
    for m in bpy.data.materials:  # agua más legible en video: azul profundo, menos reflejo del cielo
        if m.name.startswith("Agua") and m.use_nodes:
            bs = m.node_tree.nodes.get("Principled BSDF")
            if bs:
                bs.inputs["Base Color"].default_value = (0.04, 0.17, 0.30, 1)
                bs.inputs["Alpha"].default_value = 0.92
                bs.inputs["Roughness"].default_value = 0.12
    sc.collection.objects.link(cam)
    obj = bpy.data.objects.new("Cam_video_patio_obj", None)
    obj.location = (cx, cy + 1.0, 0.5)
    sc.collection.objects.link(obj)
    cam.constraints.new("TRACK_TO").target = obj
    sc.camera = cam
    bpy.ops.mesh.primitive_plane_add(size=1, location=(cx, cy, 24))
    em = bpy.context.active_object
    em.name = "Emisor_lluvia"
    em.scale = (max(xs) - min(xs) + 14, max(ys) - min(ys) + 14, 1)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.006, depth=0.55, vertices=4, location=(0, 0, -50))
    gota = bpy.context.active_object
    gota.name = "Gota"
    mg = bpy.data.materials.new("Gota")
    mg.use_nodes = True
    bs = mg.node_tree.nodes["Principled BSDF"]
    bs.inputs["Base Color"].default_value = (0.8, 0.85, 0.9, 1)
    bs.inputs["Alpha"].default_value = 0.35
    bs.inputs["Roughness"].default_value = 0.1
    mg.surface_render_method = "BLENDED"
    gota.data.materials.append(mg)
    ps = em.modifiers.new("Lluvia", "PARTICLE_SYSTEM").particle_system.settings
    ps.count = 9000
    ps.frame_start, ps.frame_end = -60, CUADROS
    ps.lifetime = 60
    ps.emit_from = "FACE"
    ps.normal_factor = 0.0
    ps.object_align_factor = (0, 0, -9.0)
    ps.effector_weights.gravity = 0.0
    ps.render_type = "OBJECT"
    ps.instance_object = gota
    ps.particle_size = 1.0
    ps.use_rotations = False
    em.show_instancer_for_render = False

if NOTA:
    sc.render.use_stamp = True
    for a in dir(sc.render):
        if a.startswith("use_stamp_") and a not in ("use_stamp_note", "use_stamp_labels"):
            try:
                setattr(sc.render, a, False)
            except Exception:
                pass
    sc.render.use_stamp_note = True
    sc.render.stamp_note_text = NOTA
    sc.render.stamp_font_size = 22

isf = sc.render.image_settings
if hasattr(isf, "media_type"):
    isf.media_type = "VIDEO"
isf.file_format = "FFMPEG"
sc.render.ffmpeg.format = "MPEG4"
sc.render.ffmpeg.codec = "H264"
sc.render.ffmpeg.constant_rate_factor = "HIGH"
SALIDA.parent.mkdir(parents=True, exist_ok=True)
sc.render.filepath = str(SALIDA)
print("RUTA", sc.render.frame_path(frame=1), isf.file_format, getattr(isf, "media_type", "-"))
bpy.ops.render.render(animation=True)
print("VIDEO_OK", SALIDA)
