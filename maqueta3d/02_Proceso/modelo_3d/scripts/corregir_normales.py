"""Orienta hacia afuera las caras de cada pieza cerrada del modelo (necesario para el visor web,
que no dibuja caras traseras). Revisa cada isla de caras conectadas: si su volumen con signo es
negativo, la invierte. Uso: blender -b ESCENA.blend -P corregir_normales.py  (guarda en el mismo archivo)
"""
import bpy
import bmesh

total_islas = invertidas = 0
for ob in bpy.data.objects:
    if ob.type != "MESH" or not ob.data.polygons:
        continue
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.faces.ensure_lookup_table()
    vistas = set()
    for f in bm.faces:
        if f.index in vistas:
            continue
        isla, pila = [], [f]
        vistas.add(f.index)
        while pila:
            g = pila.pop()
            isla.append(g)
            for e in g.edges:
                for h in e.link_faces:
                    if h.index not in vistas:
                        vistas.add(h.index)
                        pila.append(h)
        total_islas += 1
        vol = 0.0
        for g in isla:
            vs = [v.co for v in g.verts]
            for i in range(1, len(vs) - 1):
                vol += vs[0].dot(vs[i].cross(vs[i + 1])) / 6.0
        if vol < -1e-6:
            bmesh.ops.reverse_faces(bm, faces=isla)
            invertidas += 1
    bm.to_mesh(ob.data)
    bm.free()
    ob.data.update()
bpy.ops.wm.save_mainfile()
print("NORMALES_OK islas", total_islas, "invertidas", invertidas)
