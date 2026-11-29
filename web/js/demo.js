/* Modo demo: Don Pluvio señala cada parte de la pantalla y explica para qué sirve.
   Modo presentación: recorre todas las pantallas solo, para grabar el video. */
{
const PASOS = {
  juego: [
    ['#brand', 'Esto es Brim, por Luminaris', '"Brim" es el borde: el momento justo antes de que el agua se desborde. Ahí todavía podemos actuar. Lo hizo el equipo Luminaris.'],
    ['#pluvio', 'Don Pluvio, tu guía', 'Es el pluviómetro que llegó a la azotea del colegio en 1916. Te explica todo y reacciona a lo que haces.'],
    ['#mJugar', 'Jugar', 'Cuatro tormentas reales. En el modo guardián caminas por el colegio como estudiante y limpias bajantes y desagües antes de que llueva; también hay vista dron.'],
    ['#ptBtn', 'Para ti', 'Estudiante, docente, familia, personal del colegio o jurado: cada uno elige quién es y Brim le arma su recorrido de 4 pasos. Aquí también se activa la letra grande y el modo con menos movimiento.'],
    ['#mRutas', 'Rutas seguras', 'Muestra en el 3D el camino por los corredores hasta el punto de encuentro propuesto (Parque Sucre) y, en rojo, los patios que se llenan. Es una propuesta para conversar.'],
    ['#mLibre', 'Modo libre', 'Para docentes y para el jurado: mueves la lluvia, el desagüe y el techo, y ves los centímetros de agua con las ecuaciones del INAMHI.'],
    ['.xp', 'Puntos y estrellas', 'Cada desagüe limpio, cada combo y cada respuesta correcta suman puntos. Al final ganas tarjetas con datos reales.'],
    ['.tabbar', 'Las pantallas de Brim', 'Desde aquí pasas al colegio, los datos, el mapa, qué hacer, la maqueta de cartón y la información del proyecto.']
  ],
  colegio: [
    ['.mensaje', 'El mensaje principal', 'Si te llevas una sola idea: el peligro está en los patios. Hay que limpiar canaletas y desagües antes de febrero y de octubre.'],
    ['#fichaCol', 'La ficha del colegio', 'Datos del edificio de 1921: su techo de 2.583 m², sus dos patios y la humedad que ya tiene. Con las fuentes al final.'],
    ['#plano', 'El edificio por dentro', 'Redibujado del plano original de 1921: dónde están los patios, las bajantes del techo, los desagües y la biblioteca con humedad.'],
    ['.galeria', 'Antes y ahora', 'Fotos con licencia libre: la fachada y el muro con humedad, tomadas por el equipo el 27 de noviembre de 2026.'],
    ['.linea', 'Un siglo de historia', 'Desde 1867 hasta la granizada de 2026. En dorado, 1916: el año en que el colegio empezó a medir la lluvia.']
  ],
  datos: [
    ['#filtros', 'Los filtros', 'Eliges el período, la fuente (ERA5 o la estación ESPOCH) y la temporada. Todos los gráficos de la pestaña cambian a la vez.'],
    ['.tabs', 'Cuatro preguntas', 'Cuándo llueve, qué tan fuerte, cómo cambia año a año y cuánto confiar en ERA5. Cada pestaña responde una.'],
    ['#k1', 'La ciudad de la lluvia en 3D', '36 años, mes a mes. Dale ▶ y los años se levantan uno por uno: se ven dos cordilleras, las dos temporadas de lluvia.'],
    ['#k2', 'El peor aguacero de cada año', 'Cada gota cae en el mes de la lluvia más fuerte de ese año. Así se ve cuándo hay que tener los desagües listos.'],
    ['#f1', 'La montaña de los aguaceros', 'Las curvas del INAMHI en 3D: los aguaceros cortos son los más violentos. Las esferas rojas muestran lo poco que ve ERA5.'],
    ['#a1', '36 años, uno por uno', 'La línea se dibuja sola y se detiene en los años de El Niño y en los récords.'],
    ['#e1', 'Juega a calibrar', 'Mueves el factor hasta que ERA5 se parece a la estación. El equipo encontró 0,228.']
  ],
  mapa: [
    ['.mapa3d-wrap', 'Mapa 3D de seguridad', 'El barrio en 3D con cuatro peligros (lluvia, sismo, ceniza y deslizamiento), las zonas seguras, las rutas de salida al Parque Sucre y el colegio por dentro. Adentro tiene su propio recorrido guiado.'],
    ['#mapSvg', 'Dónde está todo', 'El colegio, su sede norte, la estación ESPOCH a 4,6 km y las celdas de ERA5. Toca cada punto.'],
    ['#mapInfo', 'La información de cada punto', 'Aquí aparecen los datos y la fuente de lo que tocaste en el mapa.']
  ],
  hacer: [
    ['#qh', '¿Antes, durante, después o nunca?', 'Un juego de 3 niveles: clasifica cada acción con los botones de colores. Tienes 3 vidas, rachas y, en el nivel 3, contra el reloj.'],
    ['.cartel-box', 'Cartel "Cada gota cuenta"', 'Para imprimir y pegar en el colegio: qué hacer antes, durante y después.'],
    ['.actividad', 'Actividad para el aula', '20 minutos para que cada grupo descubra a dónde va el agua y proponga medidas seguras.'],
    ['#pasos', 'Antes, durante y después', 'Una lista para marcar: qué revisar antes de las lluvias, cómo cuidarse durante y qué hacer cuando para.'],
    ['#ficha', 'La ficha de observación', 'Después de un aguacero, los estudiantes anotan dónde se quedó el agua. Así comparan la realidad con el juego.']
  ],
  carton: [
    ['.visor-wrap', 'La maqueta 3D realista', 'Modelada en Blender sobre el contorno real de OpenStreetMap. Elige la tormenta, tapa el desagüe y mira subir el agua minuto a minuto.'],
    ['.dos-modelos', 'Dos modelos, la misma conclusión', 'El juego y la maqueta calculan distinto, pero coinciden: el agua del patio no pasa de unos 11 cm y lo que la hace subir es un desagüe tapado.'],
    ['.videos', 'La simulación en video', 'Desagüe tapado frente a desagüe libre, con simulación de fluidos.'],
    ['#hojas', 'La maqueta de cartón', 'Seis hojas A4 a escala 1:300 para armar el colegio en clase.']
  ],
  como: [
    ['.camino', 'El camino del agua', 'La lluvia cae en el techo, baja por las bajantes y se junta en los patios. El desagüe decide si se queda o se va.'],
    ['.formula', 'La cuenta en 3 pasos', 'Agua que llega, menos lo que sale, dividido por el área del patio. Así sale cada centímetro del juego.'],
    ['.fuentes', 'Los datos', 'ERA5 de Copernicus dice cuándo llueve, la estación ESPOCH lo calibra y el INAMHI dice qué tan fuerte.'],
    ['.versiones', '¿Qué versión de ERA5?', 'Comparamos ERA5 (31 km) y ERA5-Land (9 km) con la estación: aciertan igual el ritmo de la lluvia, pero ERA5-Land acierta mucho mejor la temperatura del valle. Por eso la elegimos.'],
    ['.repro', 'Comprobado con datos reales', 'Volvimos a descargar ERA5 y a correr todo desde cero: los resultados coinciden.'],
    ['#prueba', 'Prueba del mensaje', 'Tres preguntas para comprobar con personas reales si el mensaje se entiende. Se cuentan los resultados.'],
    ['.limites', 'Lo que Brim no es', 'No es un pronóstico: es material para conversar y prepararse.'],
    ['.qrbox', 'El código QR', 'Para pegarlo en el colegio: cualquier visitante abre Brim desde su celular.'],
    ['#iaCard', 'Uso de la inteligencia artificial', 'Qué hicimos con ayuda de la IA y qué decidió el equipo por su cuenta.']
  ]
};
const ORDEN = ['juego', 'colegio', 'datos', 'mapa', 'hacer', 'carton', 'como'];
const MINI = '<svg viewBox="0 0 88 110" width="46" height="58" aria-hidden="true"><path d="M14 14h60l-12 20H26z" fill="#d7a63c" stroke="#8a6416" stroke-width="2"/><rect x="24" y="33" width="40" height="66" rx="6" fill="#e9be5a" stroke="#8a6416" stroke-width="2"/><circle cx="36" cy="52" r="6" fill="#fff"/><circle cx="52" cy="52" r="6" fill="#fff"/><circle cx="37" cy="53" r="3" fill="#24323d"/><circle cx="53" cy="53" r="3" fill="#24323d"/><path d="M30 64c5 4 9 4 14 0 5 4 9 4 14 0" fill="none" stroke="#5b3a12" stroke-width="3.5" stroke-linecap="round"/><path d="M38 71q6 5 12 0" fill="none" stroke="#5b3a12" stroke-width="2.5" stroke-linecap="round"/></svg>';
const css = document.createElement('style');
css.textContent = `
#demoBtn{position:fixed;right:14px;bottom:80px;z-index:70;border:0;border-radius:999px;background:#24323d;color:#fff;font:600 15px Fredoka,sans-serif;padding:10px 16px 10px 12px;min-height:44px;display:flex;gap:8px;align-items:center;cursor:pointer;box-shadow:0 4px 0 #0f171d,0 8px 20px rgba(0,0,0,.25)}
#demoBtn b{width:24px;height:24px;border-radius:50%;background:#f2b632;color:#3b2a05;display:grid;place-items:center;font-size:15px}
#demoBtn:active{transform:translateY(3px);box-shadow:0 1px 0 #0f171d}
#demoHole{position:fixed;z-index:80;border-radius:18px;box-shadow:0 0 0 9999px rgba(15,25,35,.62);outline:3px solid #f2b632;transition:all .35s cubic-bezier(.3,1.2,.5,1);pointer-events:none}
#demoCard{position:fixed;z-index:81;width:min(360px,calc(100vw - 24px));background:#fffdf7;border:2px solid #e7dcc4;border-radius:20px;padding:14px 16px;box-shadow:0 6px 0 rgba(60,45,20,.2),0 14px 40px rgba(0,0,0,.3);transition:top .35s,left .35s;color:#24323d}
#demoCard .hd{display:flex;gap:10px;align-items:center}#demoCard h3{font:600 19px Fredoka;margin:0}#demoCard .n{font:700 12px Nunito;color:#5f6b72}
#demoCard p{margin:8px 0 12px;font-size:15px;line-height:1.45}
#demoCard .bt{display:flex;gap:6px;flex-wrap:wrap;align-items:center}#demoCard .bt .btn{min-height:40px;padding:8px 14px;font-size:15px}
#demoCard .bar{height:6px;background:#eee;border-radius:3px;overflow:hidden;margin-top:10px}#demoCard .bar i{display:block;height:100%;background:#58a700;width:0}
#demoCard .pres{background:none;border:0;color:#1d6aa8;font:700 14px Nunito;cursor:pointer;text-decoration:underline;padding:6px 2px;min-height:36px}
@media(max-width:600px){#demoBtn span{display:none}#demoBtn{padding:10px}#demoCard{left:12px!important;right:12px;bottom:80px;top:auto!important;width:auto}}
@media print{#demoBtn,#demoHole,#demoCard{display:none!important}}
body:has(#game.guard:not([hidden])) #demoBtn{display:none}`;
document.head.appendChild(css);
const btn = document.createElement('button'); btn.id = 'demoBtn'; btn.innerHTML = '<b>?</b><span>¿Qué es esto?</span>'; btn.setAttribute('aria-label', 'Recorrido guiado de esta pantalla');
document.body.appendChild(btn);
let hole = null, card = null, lista = [], i = 0, auto = null, autoT0 = 0;
const S = () => window.Sonido || {pop() {}, iniciar() {}};
const vista = () => { const h = location.hash.slice(1); return PASOS[h] ? h : 'juego'; };
const visible = el => el && el.offsetParent !== null && el.getBoundingClientRect().width > 0;
function pasosDe(v) { return PASOS[v].map(([sel, t, p]) => ({v, sel, t, p})); }
function abrir(lst, k = 0, presentacion = false) {
  cerrar(); lista = lst; i = k;
  hole = document.createElement('div'); hole.id = 'demoHole'; card = document.createElement('div'); card.id = 'demoCard'; card.setAttribute('role', 'dialog');
  document.body.append(hole, card); btn.hidden = true; mostrar();
  if (presentacion) { auto = setInterval(tick, 100); autoT0 = performance.now(); }
}
function cerrar() { clearInterval(auto); auto = null; hole && hole.remove(); card && card.remove(); hole = card = null; btn.hidden = false; }
const DUR = 6500;
function tick() { const k = (performance.now() - autoT0) / DUR, b = card && card.querySelector('.bar i'); if (b) b.style.width = Math.min(100, k * 100) + '%'; if (k >= 1) { if (i < lista.length - 1) { autoT0 = performance.now(); ir(i + 1); } else cerrar(); } }
function ir(k) { i = Math.max(0, Math.min(lista.length - 1, k)); S().pop(); mostrar(); }
function mostrar() {
  const s = lista[i]; if (!s) return cerrar();
  if (vista() !== s.v) { location.hash = s.v; setTimeout(mostrar, 500); return; }
  let el = document.querySelector(s.sel);
  if (!visible(el)) { if (auto || i < lista.length - 1) { lista.splice(i, 1); return mostrar(); } }
  card.innerHTML = `<div class="hd">${MINI}<div><div class="n">${auto ? 'Modo presentación · ' : ''}${i + 1} de ${lista.length}</div><h3>${s.t}</h3></div></div><p>${s.p}</p>
    <div class="bt"><button class="btn w" data-a="prev" ${i ? '' : 'disabled'}>Anterior</button>${i < lista.length - 1 ? '<button class="btn g" data-a="next">Siguiente</button>' : '<button class="btn g" data-a="fin">¡Listo!</button>'}
    ${auto ? `<button class="btn w" data-a="pausa">Pausar</button>` : ''}<button class="btn w" data-a="fin" aria-label="Salir">Salir</button></div>
    ${auto ? '<div class="bar"><i></i></div>' : '<button class="pres" data-a="pres">▶ Ver todo Brim en modo presentación</button>'}`;
  card.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { S().iniciar(); const a = b.dataset.a;
    if (a === 'next') { autoT0 = performance.now(); ir(i + 1); } else if (a === 'prev') { autoT0 = performance.now(); ir(i - 1); } else if (a === 'fin') cerrar();
    else if (a === 'pausa') { if (auto) { clearInterval(auto); auto = null; b.textContent = 'Seguir'; } else { autoT0 = performance.now(); auto = setInterval(tick, 100); b.textContent = 'Pausar'; } }
    else if (a === 'pres') presentar(); });
  if (el) { const r0 = el.getBoundingClientRect(); if (r0.top < 0 || r0.bottom > innerHeight - 80) el.scrollIntoView({block: r0.height > innerHeight * 0.6 ? 'start' : 'center', behavior: 'smooth'}); }
  setTimeout(colocar, el ? 420 : 0);
}
function colocar() {
  if (!card) return; const el = document.querySelector(lista[i].sel); if (!visible(el)) return;
  const r = el.getBoundingClientRect(), pad = 8, top = Math.max(6, r.top - pad), bottom = Math.min(innerHeight - 70, r.bottom + pad);
  Object.assign(hole.style, {left: Math.max(6, r.left - pad) + 'px', top: top + 'px', width: Math.min(innerWidth - 12, r.width + pad * 2) + 'px', height: Math.max(30, bottom - top) + 'px'});
  if (innerWidth <= 600) return;
  const cw = card.offsetWidth, ch = card.offsetHeight; let x = Math.min(innerWidth - cw - 12, Math.max(12, r.left)), y;
  if (innerHeight - 80 - bottom > ch + 16) y = bottom + 12; else if (top > ch + 16) y = top - ch - 12; else { y = Math.max(12, Math.min(innerHeight - ch - 84, top + 12)); x = r.right + cw + 24 < innerWidth ? r.right + 12 : Math.max(12, r.left - cw - 12); if (x < 12 || x + cw > innerWidth) x = innerWidth - cw - 12; }
  card.style.left = x + 'px'; card.style.top = y + 'px';
}
function presentar() { const todo = ORDEN.flatMap(pasosDe); abrir(todo, 0, true); }
btn.onclick = () => { S().iniciar(); S().pop(); abrir(pasosDe(vista())); };
addEventListener('resize', colocar); addEventListener('scroll', () => card && colocar(), {passive: true});
addEventListener('keydown', e => { if (!card) return; if (e.key === 'Escape') cerrar(); if (e.key === 'ArrowRight') ir(i + 1); if (e.key === 'ArrowLeft') ir(i - 1); });
window.Demo = {presentar, abrir: () => btn.click()};
}
