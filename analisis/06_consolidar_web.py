"""Paso 6. Junta todo en datos_web/datos_web.json para la página.  Uso: python 06_consolidar_web.py resultados ../datos_web/datos_web.json"""
import csv, json, sys, pathlib
D = pathlib.Path(sys.argv[1]); OUT = pathlib.Path(sys.argv[2])
def num(v):
    try: f=float(v); return int(f) if f.is_integer() and '.' not in v else f
    except: return v if v!='' else None
def tabla(n): return [{k:num(v) for k,v in r.items()} for r in csv.DictReader(open(D/n,encoding='utf-8'))]
comp=json.load(open(D/'comparacion_espoch.json')); vis=json.load(open(D/'resultados_visor.json'))
w = {
 "aviso":"No es un pronóstico ni una evaluación oficial de riesgo. Material para conversar y prepararse.",
 "colegio":{"nombre":"Unidad Educativa Pedro Vicente Maldonado (sede centro)","amie":"06H00159",
   "direccion":"Primera Constituyente y España, frente al Parque Sucre, Riobamba","lat":-1.671,"lon":-78.648,
   "estudiantes":2840,"docentes":136,"primera_piedra":"1920-06-29","inauguracion":1927,
   "terreno_m2":4801.09,"frente_m":69.41,"area_construida_m2":8578.22,"planta_baja_m2":3410.94,
   "techo_m2":2583.64,"plantas":3,"cubierta":"lámina metálica roja a varias aguas; bajantes hacia los patios",
   "estado":"moho y humedad en paredes y biblioteca; deterioro en cielo raso, entrepiso (deflexión 6 cm) y mampostería",
   "fuentes":["Revista Conrado 2024","Tesis UNACH 2024"]},
 "geometria_3d":{
   "nota":"Medidas aproximadas leídas del plano de planta baja de 1921 (escala 1:100), ~0,118 m por píxel en la imagen de 900 px. Origen en el centro del rectángulo principal; +z hacia la fachada (Parque Sucre). El plano da ~70 × 46 m; el dossier dice 70 × 40 m: confirmar.",
   "rectangulo_principal":{"x":[-35,35],"z":[-23,23]},
   "patio_izq":{"x":[-22.8,-9.9],"z":[-10.2,10.9],"area_m2_aprox":272},
   "patio_der":{"x":[9.8,22.1],"z":[-10.2,10.9],"area_m2_aprox":260},
   "galeria_columnas_ancho_m":3,
   "bloque_central":{"x":[-6.8,6.2],"usos":"escalera + gran salón de estudio"},
   "gimnasio_anexo_posterior":{"x":[-10.2,9.8],"z":[-34.3,-24.8]},
   "ala_frontal":{"profundidad_m":9.4,"usos":"gran vestíbulo central, almacenes, proveeduría"},
   "ala_posterior":{"profundidad_m":8.2,"usos":"baños y WC"},
   "ala_izquierda":"biblioteca (con humedad documentada), entrada, guardarropa, colecturía",
   "ala_derecha":"museo de historia natural, entrada, guardarropa",
   "entrada_principal":"gradas al centro de la fachada, al gran vestíbulo",
   "piso_sobre_calle_m":0.6,"altura_por_planta_m_supuesta":5,
   "azotea_instrumentos":"segunda planta, entre dos torres (plano 1921)",
   "detras":"campo de sport y jardín botánico (plano 1921)"},
 "supuestos_equipo":{"fraccion_techo_a_patios":0.40,"patios_m2":530,"area_aporte_m2":round(0.4*2583.64+530,1),
   "desagues_Ls":[0,5,10],"lluvia_uniforme_en_la_duracion":True,"desnivel_calle_cm":60},
 "formulas":{"idf":"i[mm/h] = K * T^m * t^n  (t en minutos)","lluvia_mm":"i * t/60",
   "volumen_m3":"lluvia_mm/1000 * area_aporte","sale_m3":"Q[L/s]*3.6*horas",
   "altura_cm":"max(0, volumen - sale)/patios_m2*100"},
 "idf_coeficientes":{
   "M1036_ESPOCH":[{"t":[5,30],"K":156.38,"m":0.2102,"n":-0.4735},{"t":[30,120],"K":541.519,"m":0.2061,"n":-0.8382},{"t":[120,1440],"K":708.125,"m":0.1841,"n":-0.8822}],
   "M0057_Aeropuerto":[{"t":[5,30],"K":131.53,"m":0.2070,"n":-0.5414},{"t":[30,120],"K":280.338,"m":0.1894,"n":-0.7605},{"t":[120,1440],"K":563.875,"m":0.1553,"n":-0.8814}]},
 "calibracion":{**vis["calibracion"],"era5":comp["lluvia"]["ERA5"]},
 "estacion_espoch":comp["estacion"],"temperatura":comp["temperatura"],
 "control_calidad_era5land":vis["control_calidad"],
 "tablas":{n.replace('.csv',''):tabla(n) for n in ["escenarios_patios.csv","periodos_retorno.csv","idf_inamhi.csv","climatologia_mensual.csv","factor_por_mes.csv","serie_anual.csv","espoch_vs_era5_anual.csv","espoch_vs_era5_mensual.csv","maximos_anuales.csv","temporadas_el_nino.csv","noviembre_2026_diario.csv"]},
 "eventos":[
   {"fecha":"2026-11-17","que":"Lluvia con granizo: al menos 12 puntos inundados en Riobamba; colapso temporal de sumideros; alrededores del colegio entre 8 puntos con agua acumulada","fuente":"El Comercio, Primicias, El Universo (18 nov), ECU 911"},
   {"fecha":"2026-01-01/2026-03-17","que":"83 eventos por lluvias en Chimborazo, 1.285 personas impactadas; Riobamba 11 eventos, 2 unidades educativas afectadas","fuente":"SNGR SitRep n.º 6"},
   {"fecha":"2025-01-01/2025-03-11","que":"48 eventos por lluvias en Chimborazo, la mitad deslizamientos","fuente":"SNGRE SitRep n.º 5"},
   {"fecha":"2025-01","que":"Al menos 13 inundaciones en Riobamba","fuente":"ECU 911 vía El Comercio"}],
 "historia":[[1867,"Decreto de creación del Colegio Nacional"],[1902,"Se inaugura su biblioteca"],[1915,"El rector Delfín Treviño impulsa el nuevo edificio"],[1916,"Se instalan los instrumentos del observatorio meteorológico"],[1920,"Planos premiados; primera piedra el 29 de junio"],[1923,"Pietro Fontana ajusta los planos"],[1927,"Inauguración del edificio"],[1928,"Primera canalización de Riobamba, calle Primera Constituyente"],[1980,"Restauración del pasillo central"],[2024,"Se documentan moho y humedad en muros"],[2026,"17 de noviembre: granizada"]],
 "imagenes":[
   {"archivo":"fachada_2026_AlexisVargas.jpg","credito":"Alexis Vargas, 27 nov 2026","licencia":"del equipo (definir CC BY)"},
   {"archivo":"plano_1921_planta_baja.jpg","credito":"Archivo Histórico del Guayas, Col. Fabián Peñaherrera; INPC ficha 979","licencia":"no clara: usar como referencia y citar"},
   {"archivo":"plano_1921_segunda_planta.jpg","credito":"INPC ficha 991","licencia":"no clara: usar como referencia y citar"},
   {"archivo":"plaza_sucre_1950_INPC12778.jpg","credito":"INPC ficha 12778, Col. Manuel Jesús Serrano","licencia":"no clara: citar"},
   {"archivo":"patio_interior_2019_WikimediaCCBYSA.jpg","credito":"David C. S., Wikimedia Commons","licencia":"CC BY-SA 4.0"},
   {"archivo":"fachada_dibujo_1920_INPC10449.jpg","credito":"INPC ficha 10449","licencia":"no clara: citar"},
   {"archivo":"muro_trasero_humedad_2026_AlexisVargas.jpg","credito":"Alexis Vargas, 27 nov 2026","licencia":"del equipo"}],
 "colores":{"era5land":"#1F5F99","espoch_eventos":"#D9822B","era5":"#3A8A4F","inamhi_aeropuerto_tapado":"#8C2D04","tendencias":"#666666"},
}
# Si ya corriste el paso 2, agrega la lluvia de ERA5 mes a mes 1990-2026 (la página la usa sola)
m = D.parent / "intermedios" / "mensual_era5.csv"
if m.exists():
    w["tablas"]["mensual_era5"] = [{k: num(v) for k, v in r.items()} for r in csv.DictReader(open(m, encoding="utf-8"))]
    print("incluye mensual_era5:", len(w["tablas"]["mensual_era5"]), "meses")
OUT.write_text(json.dumps(w,ensure_ascii=False,indent=1),encoding='utf-8')
print("ok", OUT, round(OUT.stat().st_size/1024),"KB")
