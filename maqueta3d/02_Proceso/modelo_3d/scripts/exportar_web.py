"""Exporta el modelo texturizado a un GLB liviano para el visor web (three.js).

Uso: blender -b colegio_maldonado_tex.blend -P scripts/exportar_web.py
- Materiales simplificados (color + rugosidad; la baldosa conserva su imagen): los nodos procedurales no se exportan.
- Planos de agua Agua_patio_1/2 visibles y con escala 1 (el visor los anima).
- Compresión Draco. Salida: 02_Proceso/web/assets/colegio.glb
"""
import bpy
from pathlib import Path

AQUI = Path(bpy.data.filepath).parent
OUT = AQUI.parent / "web" / "assets"
OUT.mkdir(parents=True, exist_ok=True)

COLORES = {  # lineales, medidos en fotos (ver texturizar.py)
    "Piedra_zocalo": ((0.30, 0.28, 0.24), 0.9), "Estuco_verde": ((0.52, 0.52, 0.25), 0.85),
    "Moldura_verde": ((0.60, 0.60, 0.33), 0.8), "Estuco_amarillo": ((0.85, 0.62, 0.20), 0.85),
    "Columnas_blanco": ((0.60, 0.48, 0.44), 0.4), "Molduras_gris": ((0.62, 0.63, 0.62), 0.7),
    "Teja_roja": ((0.36, 0.10, 0.07), 0.5), "Losa": ((0.62, 0.62, 0.60), 0.9),
    "Muro_interior": ((0.90, 0.88, 0.82), 0.9), "Bajante_metal": ((0.55, 0.57, 0.60), 0.4),
    "Vidrio": ((0.04, 0.06, 0.07), 0.08), "Calle": ((0.20, 0.20, 0.21), 0.95), "Vereda": ((0.55, 0.53, 0.50), 0.9),
    "Parque": ((0.18, 0.32, 0.10), 0.95), "Vecinos": ((0.75, 0.70, 0.62), 0.9),
    "Puerta_madera_gris": ((0.36, 0.42, 0.45), 0.6), "Carpinteria": ((0.78, 0.75, 0.68), 0.5),
    "Letras_doradas": ((0.80, 0.62, 0.25), 0.35), "Esfera_reloj": ((0.92, 0.92, 0.88), 0.4),
    "Hierro_negro": ((0.04, 0.04, 0.04), 0.5), "Estuco_muro_trasero": ((0.58, 0.58, 0.44), 0.9),
    "Agua": ((0.10, 0.28, 0.38), 0.05),
}
for m in bpy.data.materials:
    if m.name == "Baldosa" or not m.use_nodes:
        continue
    col, rough = COLORES.get(m.name, (tuple(m.diffuse_color[:3]), 0.8))
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type not in ("BSDF_PRINCIPLED", "OUTPUT_MATERIAL"):
            nt.nodes.remove(n)
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = 0.9 if m.name in ("Letras_doradas",) else 0.0
    if m.name == "Agua":
        b.inputs["Alpha"].default_value = 0.8
for ob in bpy.data.objects:
    if ob.name.startswith("Agua_patio"):
        ob.hide_render = False
        ob.hide_viewport = False
# Fuera lo que no va a la web: cámaras, luces y la caché de simulación
for ob in list(bpy.data.objects):
    if ob.type in ("CAMERA", "LIGHT", "EMPTY") or ob.name.startswith(("Dominio", "Entrada_bajante", "Desague_salida")):
        bpy.data.objects.remove(ob, do_unlink=True)
bpy.ops.export_scene.gltf(filepath=str(OUT / "colegio.glb"), export_format="GLB", export_yup=True,
                          export_apply=True, export_draco_mesh_compression_enable=True,
                          export_draco_mesh_compression_level=7, export_image_format="WEBP")
print("WEB_OK", (OUT / "colegio.glb").stat().st_size // 1024, "KB")
