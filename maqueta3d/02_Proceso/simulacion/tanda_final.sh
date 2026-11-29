#!/bin/bash
# Tanda final de simulación y videos (27 nov 2026). Uso: bash tanda_final.sh
set -u
B="/c/Program Files/Blender Foundation/Blender 5.2/blender.exe"
R=/d/Claude/Hackathon_Coafina/02_Proceso
cd $R/simulacion
for esc in tapado abierto; do
  rm -rf cache_mantaflow_$esc
  echo "== Mantaflow $esc $(date +%H:%M)"
  "$B" -b $R/modelo_3d/colegio_maldonado_tex.blend -P mantaflow_patio.py -- 200 240 $esc 2>&1 | grep -E "MANTAFLOW|Error|Traceback"
done
for esc in tapado abierto; do
  if [ $esc = tapado ]; then nota="Desagüe TAPADO (granizo) · lluvia 40 mm/h · 1 s de video = 4 min (tiempo comprimido) · ilustración del balance hídrico"; else nota="Desagüe ABIERTO · lluvia 40 mm/h · 1 s de video = 4 min (tiempo comprimido) · ilustración del balance hídrico"; fi
  echo "== Video patio $esc $(date +%H:%M)"
  "$B" -b $R/simulacion/mantaflow_$esc.blend -P $R/modelo_3d/scripts/render_video.py -- patio "D:/Claude/Hackathon_Coafina/02_Proceso/modelo_3d/renders/video_patio_$esc.mp4" 240 "$nota" 2>&1 | grep -E "VIDEO_OK|Error|Traceback"
done
echo "== Video órbita $(date +%H:%M)"
"$B" -b $R/modelo_3d/colegio_maldonado_tex.blend -P $R/modelo_3d/scripts/render_video.py -- orbita "D:/Claude/Hackathon_Coafina/02_Proceso/modelo_3d/renders/video_orbita.mp4" 240 "Colegio Pedro Vicente Maldonado · Riobamba · modelo 3D Equipo Luminaris (OSM + plano INPC 1921)" 2>&1 | grep -E "VIDEO_OK|Error|Traceback"
echo "== FIN $(date +%H:%M)"
