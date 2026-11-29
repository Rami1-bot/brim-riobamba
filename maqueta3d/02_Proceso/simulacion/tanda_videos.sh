#!/bin/bash
# Tanda automática: simulación Mantaflow (tapado y abierto) + 3 videos MP4. Uso: bash tanda_videos.sh
# Registro: simulacion/tanda_videos.log  (cada paso con hora)
set -u
B="/c/Program Files/Blender Foundation/Blender 5.2/blender.exe"
R=/d/Claude/Hackathon_Coafina/02_Proceso
LOG=$R/simulacion/tanda_videos.log
cd $R/simulacion
echo "== inicio $(date +%H:%M)" > $LOG
for esc in tapado abierto; do
  if [ $esc = tapado ]; then nota="Desagüe TAPADO (granizo) · lluvia 40 mm/h · 1 s de video = 4 min de lluvia (tiempo comprimido)"; else nota="Desagüe ABIERTO · lluvia 40 mm/h · 1 s de video = 4 min de lluvia (tiempo comprimido)"; fi
  echo "== Video patio $esc $(date +%H:%M)" >> $LOG
  "$B" -b $R/simulacion/mantaflow_$esc.blend -P $R/modelo_3d/scripts/render_video.py -- patio "D:/Claude/Hackathon_Coafina/02_Proceso/modelo_3d/renders/video_patio_$esc.mp4" 240 "$nota" 2>&1 | grep -E "VIDEO_OK|Error" >> $LOG
done
echo "== Video órbita $(date +%H:%M)" >> $LOG
"$B" -b $R/modelo_3d/colegio_maldonado_tex.blend -P $R/modelo_3d/scripts/render_video.py -- orbita "D:/Claude/Hackathon_Coafina/02_Proceso/modelo_3d/renders/video_orbita.mp4" 240 "Colegio Pedro Vicente Maldonado · Riobamba · modelo 3D Equipo Luminaris" 2>&1 | grep -E "VIDEO_OK|Error" >> $LOG
echo "== FIN $(date +%H:%M)" >> $LOG
