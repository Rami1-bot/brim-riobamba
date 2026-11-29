/* Secciones bajo el juego: gráficos interactivos, mapa ilustrado, guía, ficha de observación y plantillas de cartón. */
{
const $ = id => document.getElementById(id);
const fmt = (x, d = 1) => (+x).toLocaleString('es-EC', {minimumFractionDigits: d, maximumFractionDigits: d});
const C = {era5l: '#2D7FF9', espoch: '#FF8A00', era5: '#22B573', aero: '#E5293F', gris: '#8A94A8', ink: '#1F2547'};
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const S = window.Sonido || {pop() {}, bien() {}, mal() {}, iniciar() {}};



// ---------- minijuego: ¿antes, durante, después o nunca? ----------
const CARTAS = [
  ['hoja', 'Pedir al personal que limpie canaletas y bajantes antes de las lluvias', 'antes', 'Las hojas y el granizo viejo tapan el camino del agua. Limpiarlas es tarea de adultos autorizados, antes de la temporada.'],
  ['rejilla', 'Avisar si una rejilla de los patios está tapada', 'antes', 'Con cada desagüe libre, el patio guarda mucha menos agua. Tú avisas; el personal la destapa.'],
  ['libros', 'Alejar los libros de los muros húmedos de la biblioteca', 'antes', 'La humedad ya dañó muros y la biblioteca: mejor proteger los libros con tiempo.'],
  ['megafono', 'Acordar quién avisa al conserje si se junta agua', 'antes', 'Si todos saben a quién avisar, se actúa más rápido.'],
  ['corredor', 'Quedarse bajo los corredores mientras cae el aguacero', 'durante', 'Bajo los corredores no te mojas ni te resbalas.'],
  ['mano', 'Avisar a un docente si entra agua a un aula', 'durante', 'Avisar a tiempo evita que el agua dañe muebles y equipos.'],
  ['enchufe', 'Alejarse de enchufes y equipos si entra agua', 'durante', 'El agua y la electricidad son una mezcla peligrosa.'],
  ['granizo', 'Revisar si el granizo tapó las rejillas', 'despues', 'Después de una granizada, las rejillas suelen quedar tapadas: como el 17 de noviembre.'],
  ['camara', 'Fotografiar y anotar las manchas nuevas de humedad', 'despues', 'Así se puede pedir arreglos con pruebas y ver si el problema crece.'],
  ['ventana', 'Ventilar y secar las zonas mojadas', 'despues', 'Secar rápido evita el moho en muros y libros.'],
  ['peligro_mano', 'Meter la mano en un desagüe para destaparlo mientras llueve', 'nunca', '¡Nunca! El agua puede arrastrar con fuerza y esconder bordes cortantes. Avisa a un adulto.'],
  ['tormenta', 'Salir al patio a mirar el granizo', 'nunca', '¡Nunca! El granizo golpea fuerte y el piso queda resbaloso.'],
  ['techo', 'Subir al techo a limpiar las canaletas', 'nunca', '¡Nunca! Es muy peligroso: eso lo hace el personal autorizado, con equipo de seguridad.'],
  ['resbalon', 'Correr por los pasillos mojados', 'nunca', '¡Nunca! Un pasillo mojado es el lugar perfecto para un resbalón.']
];
const NOMBRE_C = {antes: 'antes', durante: 'durante', despues: 'después', nunca: '¡nunca!'};
const NIV_QH = [
  {t: 'Nivel 1 · Lo básico', d: '¿Es algo para hacer antes de la lluvia, o algo que nunca hay que hacer?', ops: ['antes', 'nunca'], n: 6},
  {t: 'Nivel 2 · El orden', d: 'Antes, durante o después del aguacero.', ops: ['antes', 'durante', 'despues'], n: 9},
  {t: 'Nivel 3 · ¡Contra el reloj!', d: 'Las 4 opciones y solo 8 segundos por tarjeta.', ops: ['antes', 'durante', 'despues', 'nunca'], n: 14, reloj: 8}
];
function juegoHacer() {
  const C = $('qhC'), O = $('qhO'), F = $('qhF'); if (!C) return;
  let prog = {abierto: 0, est: {}}; try { prog = Object.assign(prog, JSON.parse(localStorage.getItem('gda_qh') || '{}')); } catch (e) {}
  const guardarQ = () => { try { localStorage.setItem('gda_qh', JSON.stringify(prog)); } catch (e) {} };
  let nv, mazo, k, vidas, racha, mejor, aciertos, t0 = 0, timer = null;
  const pintar = () => { $('qhV').innerHTML = [0, 1, 2].map(i => i < vidas ? ICO.corazon() : ICO.corazon_off()).join(''); $('qhR').innerHTML = racha > 1 ? `${ICO.llama()}<b>${racha}</b>` : ''; $('qhB').style.width = (mazo ? k / mazo.length * 100 : 0) + '%'; };
  function menuQ() {
    clearInterval(timer); O.hidden = true; F.className = 'qh-fb'; vidas = 3; racha = 0; mazo = null; k = 0; pintar(); $('qhV').textContent = ''; 
    C.innerHTML = `<div class="qh-menu"><h3>Elige un nivel</h3>${NIV_QH.map((l, i) => { const bloq = i > prog.abierto, st = prog.est[i] || 0;
      return `<button class="btn ${bloq ? 'w' : ['g', 'b', ''][i]}" data-n="${i}" ${bloq ? 'disabled' : ''}><b>${l.t}</b><small>${bloq ? 'Bloqueado: pasa el nivel anterior' : l.d}</small><span>${'★'.repeat(st)}${'☆'.repeat(3 - st)}</span></button>`; }).join('')}</div>`;
    C.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { S.iniciar(); S.pop(); nueva(+b.dataset.n); });
  }
  function nueva(i) {
    nv = NIV_QH[i]; mazo = CARTAS.filter(c => nv.ops.includes(c[2])).sort(() => Math.random() - 0.5).slice(0, nv.n);
    k = 0; vidas = 3; racha = 0; mejor = 0; aciertos = 0; O.hidden = false;
    O.querySelectorAll('button').forEach(b => b.hidden = !nv.ops.includes(b.dataset.c)); O.style.gridTemplateColumns = `repeat(${nv.ops.length > 2 && innerWidth < 600 ? 2 : nv.ops.length},minmax(0,1fr))`;
    carta();
  }
  function carta() {
    pintar(); const [ico, txt] = mazo[k];
    C.innerHTML = `<div class="c"><div class="cico">${ICO[ico]()}</div><b>${txt}</b>${nv.reloj ? '<div class="reloj"><i></i></div>' : ''}</div>`;
    O.querySelectorAll('button').forEach(b => b.disabled = false);
    clearInterval(timer); if (nv.reloj) { t0 = performance.now(); timer = setInterval(() => { const r = 1 - (performance.now() - t0) / (nv.reloj * 1000), i = C.querySelector('.reloj i');
      if (i) { i.style.width = Math.max(0, r * 100) + '%'; i.style.background = r < 0.3 ? '#d33f49' : '#58a700'; } if (r <= 0) { clearInterval(timer); responder(null); } }, 50); }
  }
  function responder(eleccion) {
    clearInterval(timer); S.iniciar(); const [, , ok, porque] = mazo[k], bien = eleccion === ok, c = C.querySelector('.c');
    O.querySelectorAll('button').forEach(x => x.disabled = true);
    if (bien) { aciertos++; racha++; mejor = Math.max(mejor, racha); S.bien(); if (racha >= 3 && S.combo) S.combo(Math.min(4, racha)); c && c.classList.add('sale-ok'); }
    else { vidas--; racha = 0; S.mal(); c && c.classList.add('sale-no'); }
    pintar();
    F.className = 'qh-fb on ' + (bien ? 'ok' : 'no');
    $('qhFH').textContent = bien ? ['¡Excelente!', '¡Bien hecho!', '¡Así se hace!', '¡Perfecto!'][aciertos % 4] + (racha >= 3 ? ` · ${racha} seguidas` : '') : (eleccion === null ? '¡Se acabó el tiempo! ' : '') + `Era: ${NOMBRE_C[ok]}`;
    $('qhFP').textContent = porque; $('qhFB').className = 'btn ' + (bien ? 'g' : '');
  }
  O.querySelectorAll('button').forEach(b => b.onclick = () => responder(b.dataset.c));
  $('qhFB').onclick = () => { S.pop(); F.className = 'qh-fb'; k++; if (k >= mazo.length || vidas <= 0) fin(); else carta(); };
  function fin() {
    O.hidden = true; $('qhB').style.width = '100%'; const i = NIV_QH.indexOf(nv), n = mazo.length;
    const est = vidas <= 0 ? 0 : aciertos >= n ? 3 : aciertos >= n - 2 ? 2 : 1;
    prog.est[i] = Math.max(prog.est[i] || 0, est); if (est >= 1) prog.abierto = Math.max(prog.abierto, Math.min(2, i + 1)); guardarQ();
    C.innerHTML = `<div class="qh-fin"><div class="stars">${[0, 1, 2].map(j => `<span class="${j < est ? 'on' : ''}">★</span>`).join('')}</div><h3 style="font-size:26px">${vidas <= 0 ? '¡Uy, te quedaste sin vidas!' : est === 3 ? '¡Eres guardián del colegio!' : '¡Muy bien!'}</h3><p>${aciertos} de ${n} correctas · mejor racha: ${mejor}${est >= 1 && i < 2 ? '<br><b>¡Desbloqueaste el siguiente nivel!</b>' : ''}</p>
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">${est >= 1 && i < 2 ? '<button class="btn g" id="qhSig">Siguiente nivel</button>' : ''}<button class="btn ${est >= 1 && i < 2 ? 'w' : 'g'}" id="qhOtra">Repetir</button><button class="btn w" id="qhMenu">Niveles</button></div></div>`;
    if ($('qhSig')) $('qhSig').onclick = () => { S.pop(); nueva(i + 1); };
    $('qhOtra').onclick = () => { S.pop(); nueva(i); }; $('qhMenu').onclick = () => { S.pop(); menuQ(); };
    if (est >= 2) { S.fanfarria && S.fanfarria(); for (let j = 0; j < 70; j++) { const c = document.createElement('div'); c.className = 'conf'; c.style.cssText = `position:fixed;left:${Math.random() * 100}%;background:${['#f2b632', '#58a700', '#2f8fd8', '#e07a2e', '#d33f49'][j % 5]};animation-duration:${1.8 + Math.random() * 1.6}s;animation-delay:${Math.random() * .4}s`; document.body.appendChild(c); setTimeout(() => c.remove(), 4000); } }
  }
  menuQ();
}

// ---------- plano del edificio (redibujado del plano de 1921) ----------
function plano() {
  const svg = $('plano'); if (!svg) return;
  const X = x => x + 40, Y = z => z + 37, R = (x0, x1, z0, z1, f, extra = '') => `<rect x="${X(x0)}" y="${Y(z0)}" width="${x1 - x0}" height="${z1 - z0}" fill="${f}" ${extra}/>`;
  const T = (x, z, t, sz = 2.1, c = '#24323d') => `<text x="${X(x)}" y="${Y(z)}" text-anchor="middle" font-size="${sz}" font-weight="800" fill="${c}">${t}</text>`;
  let o = R(-36, 36, 24.5, 32.5, '#cfe8b8') + T(0, 29.5, 'Parque Sucre', 2.4, '#3f7a2a');
  o += R(-35, 35, -23, 23, '#f1e3c3', 'stroke="#8a6a3a" stroke-width=".4"') + R(-10.2, 9.8, -34.3, -23, '#e8d8b4', 'stroke="#8a6a3a" stroke-width=".4"');
  [[-22.8, -9.9], [9.8, 22.1]].forEach(([a, b], k) => {
    o += R(a - 3, b + 3, -13.2, 13.9, '#fbf6ea', 'stroke="#c9b48a" stroke-width=".3" stroke-dasharray="1 .6"') + R(a, b, -10.2, 10.9, '#bfe3f7', 'stroke="#2f8fd8" stroke-width=".4"');
    for (let x = a; x <= b + .01; x += (b - a) / 4) o += `<circle cx="${X(x)}" cy="${Y(-10.2)}" r=".35" fill="#8a6a3a"/><circle cx="${X(x)}" cy="${Y(10.9)}" r=".35" fill="#8a6a3a"/>`;
    [[a, -10.2], [b, -10.2], [a, 10.9], [b, 10.9]].forEach(([x, z]) => o += `<circle cx="${X(x)}" cy="${Y(z)}" r=".9" fill="#8b98a3" stroke="#fff" stroke-width=".25"/>`);
    o += `<circle cx="${X((a + b) / 2)}" cy="${Y(0.35)}" r="1" fill="#3c464e"/>` + T((a + b) / 2, -3, 'Patio ' + (k + 1), 2.4, '#1d6aa8');
  });
  o += T(0, 0, 'Gran salón', 1.9) + T(0, 2.6, 'y escalera', 1.9) + T(0, 19, 'Vestíbulo', 2) + T(-22, 19, 'Almacenes', 1.8) + T(22, 19, 'Proveeduría', 1.8);
  o += T(-30.4, -2, 'Biblio-', 1.8) + T(-30.4, 0.5, 'teca', 1.8) + T(30, -1, 'Museo', 1.8) + T(0, -18, 'Baños', 1.9) + T(0, -28.5, 'Gimnasio', 1.9);
  o += `<circle cx="${X(-30.4)}" cy="${Y(4)}" r="1.6" fill="#6b7a3a" opacity=".55"/>`;
  o += `<path d="M${X(-3)} ${Y(23)}h6l-1 1.6h-4z" fill="#cbb995"/>`;
  o += `<g font-size="1.8" fill="#24323d"><circle cx="3" cy="66.5" r=".9" fill="#8b98a3"/><text x="4.6" y="67.1">bajante</text><circle cx="16" cy="66.5" r="1" fill="#3c464e"/><text x="17.6" y="67.1">desagüe</text><circle cx="31" cy="66.5" r="1.2" fill="#6b7a3a" opacity=".55"/><text x="33" y="67.1">humedad documentada</text><line x1="57" x2="67" y1="66.5" y2="66.5" stroke="#24323d" stroke-width=".5"/><text x="62" y="65.4" text-anchor="middle">10 m</text></g>`;
  svg.setAttribute('viewBox', '0 0 80 70'); svg.innerHTML = o;
}

// ---------- mapa ilustrado ----------
function mapa(geo) {
  const svg = $('mapSvg'), lon0 = -78.9, lat0 = -1.6, k = 1640, P = (lo, la) => [10 + (lo - lon0) * k, 10 + (lat0 - la) * k];
  const f = id => geo.features.find(x => x.properties.id === id);
  const rect = (c, col, dash) => { const [[a, b], , [cc, d]] = c.geometry.coordinates[0]; const [x0, y0] = P(a, d), [x1, y1] = P(cc, b); return `<rect class="pin" data-id="${c.properties.id}" x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="10" fill="${col}" fill-opacity=".1" stroke="${col}" stroke-width="3" ${dash ? 'stroke-dasharray="10 7"' : ''}/>`; };
  const col = f('colegio'), est = f('estacion_espoch'), [cx, cy] = P(...col.geometry.coordinates), [ex, ey] = P(...est.geometry.coordinates);
  let o = `<defs><pattern id="pt" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.3" fill="#8CD465"/></pattern></defs><rect width="640" height="520" fill="url(#pt)"/>`;
  o += `<path d="M0 90 Q90 40 170 85 T330 70 T520 95 T640 60 V0 H0z" fill="#9EE07A"/><path d="M0 470 Q140 430 260 480 T520 455 T640 490 V520 H0z" fill="#9EE07A"/>`;
  o += `<ellipse cx="${cx + 8}" cy="${cy + 4}" rx="62" ry="50" fill="#FFF2C2" stroke="#FFC300" stroke-width="2"/><text x="${cx + 8}" y="${cy + 44}" text-anchor="middle" font-size="11" font-weight="800" fill="#8a7550">Riobamba (zona urbana aprox.)</text>`;
  o += rect(f('celda_era5'), C.era5, 1) + rect(f('celda_era5land'), C.era5l, 0);
  const t5 = P(-78.868, -1.64), tl = P(-78.645, -1.742);
  o += `<text x="${t5[0]}" y="${t5[1]}" font-size="13" font-weight="800" fill="${C.era5}">Celda ERA5 (~31 km)</text><text x="${tl[0]}" y="${tl[1]}" font-size="13" font-weight="800" fill="${C.era5l}">Celda ERA5-Land (~9 km)</text>`;
  o += `<line x1="${cx}" y1="${cy}" x2="${ex}" y2="${ey}" stroke="#24323d" stroke-width="2.5" stroke-dasharray="5 5"/><text x="${(cx + ex) / 2 + 4}" y="${(cy + ey) / 2 + 18}" font-size="13" font-weight="800" text-anchor="middle" fill="#24323d" stroke="#fff" stroke-width="3" paint-order="stroke">${fmt(Math.hypot(...col.geometry.coordinates.map((v, i) => (v - est.geometry.coordinates[i]) * 111.32)), 1)} km</text>`;
  o += `<g class="pin" data-id="estacion_espoch" transform="translate(${ex} ${ey})"><circle class="halo" r="22" fill="${C.espoch}" opacity=".25"/><rect x="-7" y="-14" width="14" height="22" rx="3" fill="#e9be5a" stroke="#8a6416" stroke-width="2"/><path d="M-11 -18h22l-4 6h-14z" fill="#d7a63c" stroke="#8a6416" stroke-width="1.5"/><text x="-18" y="5" text-anchor="end" font-size="13" font-weight="800" fill="#7a4a10" stroke="#fff" stroke-width="3" paint-order="stroke">Estación ESPOCH</text></g>`;
  o += `<g class="pin" data-id="colegio" transform="translate(${cx} ${cy})"><circle class="halo" r="24" fill="#c8463a" opacity=".25"/><rect x="-13" y="-6" width="26" height="14" fill="#f1e3c3" stroke="#8a6a3a" stroke-width="1.5"/><path d="M-16 -6L0 -17L16 -6z" fill="#c8463a"/><text x="20" y="5" font-size="14" font-weight="800" fill="#7a1f16" stroke="#fff" stroke-width="3" paint-order="stroke">Colegio Maldonado</text></g>`;
  const no = f('sede_norte'); if (no) { const [nx, ny] = P(...no.geometry.coordinates); o += `<g class="pin" data-id="sede_norte" transform="translate(${nx} ${ny})"><circle class="halo" r="14" fill="#c8463a" opacity=".2"/><rect x="-7" y="-4" width="14" height="9" fill="#f1e3c3" stroke="#8a6a3a" stroke-width="1.2"/><path d="M-9 -4L0 -10L9 -4z" fill="#c8463a"/><text x="13" y="4" font-size="12" font-weight="800" fill="#7a1f16" stroke="#fff" stroke-width="3" paint-order="stroke">sede norte</text></g>`; }
  o += `<g transform="translate(470 500)"><line x1="0" x2="${0.045 * k}" stroke="#24323d" stroke-width="4"/><text x="${0.045 * k / 2}" y="-8" text-anchor="middle" font-size="12" font-weight="800">5 km</text></g>`;
  o += `<g transform="translate(600 40)"><circle r="18" fill="#fff" stroke="#24323d" stroke-width="2"/><path d="M0 -13L6 4H-6z" fill="#c8463a"/><text y="34" text-anchor="middle" font-size="13" font-weight="800">N</text></g>`;
  o += `<g transform="translate(36 40)"><path d="M0 22L22 0" stroke="#5f6b72" stroke-width="3" marker-end="url(#a)"/><text x="28" y="6" font-size="13" font-weight="800" fill="#5f6b72">hacia el Chimborazo</text></g><defs><marker id="a" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0 0L8 4L0 8z" fill="#5f6b72"/></marker></defs>`;
  svg.innerHTML = o;
  const INFO = {
    colegio: p => [p.nombre, [['Dirección', p.direccion], ['Inaugurado', p.inaugurado], ['Estudiantes', p.estudiantes.toLocaleString('es-EC')], ['Docentes', p.docentes], ['Techo', fmt(p.techo_m2, 2) + ' m²'], ['Patios', '~' + p.patios_m2 + ' m²'], ['Agua a los patios', fmt(p.m3_a_patios_por_10mm) + ' m³ por cada 10 mm'], ['Piso sobre la calle', '~' + p.altura_piso_sobre_calle_cm + ' cm']], p.fuente],
    estacion_espoch: p => [p.nombre, [['Código INAMHI', p.codigo_inamhi], ['Altitud', p.altitud_m.toLocaleString('es-EC') + ' m'], ['Lluvia anual media', fmt(p.lluvia_anual_media_mm, 0) + ' mm'], ['Aguacero de 1 h, cada 10 años', fmt(p.lluvia_1h_T10_mm) + ' mm'], ['De 24 h, cada 10 años', fmt(p.lluvia_24h_T10_mm) + ' mm'], ['Distancia al colegio', fmt(p.distancia_al_colegio_km) + ' km']], p.fuente],
    celda_era5land: p => [p.nombre, [['Lluvia anual (sin calibrar)', fmt(p.lluvia_anual_media_mm_crudo, 0) + ' mm'], ['Calibrada con la ESPOCH', fmt(p.lluvia_anual_media_mm_calibrado, 0) + ' mm'], ['Factor', fmt(p.factor_calibracion, 3)], ['Por qué exagera', 'la celda incluye laderas más húmedas que el valle']], p.fuente],
    sede_norte: p => [p.nombre, [['Dirección', p.direccion], ['Distancia a la sede centro', fmt(p.distancia_centro_km) + ' km'], ['Datos de ERA5', 'misma celda de ERA5-Land que la sede centro']], p.fuente],
    celda_era5: p => [p.nombre, [['Resolución', p.resolucion_grados + '°'], ['Factor de calibración', fmt(p.factor_calibracion, 3)]], p.fuente]
  };
  const mostrar = id => { const [t, filas, fu] = INFO[id](f(id).properties); $('mapInfo').innerHTML = `<h3>${esc(t)}</h3><dl>${filas.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl><p class="small">Fuente: ${esc(fu)}</p>`; };
  svg.querySelectorAll('.pin').forEach(p => { p.setAttribute('tabindex', 0); p.onclick = ev => { ev.stopPropagation(); S.iniciar(); S.pop(); mostrar(p.dataset.id); }; p.onkeydown = e => { if (e.key === 'Enter') mostrar(p.dataset.id); }; });
  mostrar('colegio');
}

// ---------- qué hacer ----------
const PASOS = [
  ['Antes', '#58a700', 'Sobre todo antes de febrero–abril y octubre–noviembre.', ['Pedir al personal de mantenimiento que limpie canaletas y bajantes (hojas, polvo, granizo viejo).', 'Revisar que las rejillas de los patios estén libres y avisar si están tapadas.', 'Revisar con un adulto que las bajantes no estén rotas.', 'Alejar libros y equipos de los muros con humedad, sobre todo en la biblioteca.', 'Acordar quién avisa al conserje y a la rectora o rector si se acumula agua.', 'Mirar el pronóstico del INAMHI en temporada de lluvias.']],
  ['Durante', '#2f8fd8', 'Mientras llueve fuerte o cae granizo.', ['Quedarse bajo los corredores, lejos de las bajantes que desbordan.', 'No salir al patio ni caminar por pisos mojados: resbalan.', 'No meter la mano ni el pie en un desagüe o rejilla.', 'Alejarse de cables, enchufes y equipos si entra agua.', 'Avisar a un docente si entra agua a un aula o a la biblioteca.']],
  ['Después', '#e07a2e', 'Cuando ya no llueve.', ['Avisar al personal para que revise rejillas y canaletas: el granizo y las hojas las tapan.', 'Secar y ventilar las zonas mojadas.', 'Fotografiar y anotar manchas nuevas de humedad o goteras.', 'Llenar la ficha de observación de abajo.', 'Reportar los daños a las autoridades del colegio.']]
];
function pasos() {
  let hechos = {}; try { hechos = JSON.parse(localStorage.getItem('gda_check') || '{}'); } catch (e) {}
  $('pasos').innerHTML = PASOS.map(([t, c, s, l], i) => `<div class="paso"><h3><span style="background:${c}">${i + 1}</span>${t}</h3><p class="small">${s}</p><ul>${l.map((x, j) => `<li><label><input type="checkbox" data-k="${i}-${j}" ${hechos[i + '-' + j] ? 'checked' : ''}><span>${x}</span></label></li>`).join('')}</ul><div class="prog" data-p="${i}"></div></div>`).join('');
  const contar = () => PASOS.forEach((p, i) => { const n = p[3].filter((_, j) => hechos[i + '-' + j]).length; document.querySelector(`[data-p="${i}"]`).textContent = n === p[3].length ? '¡Todo listo!' : `${n} de ${p[3].length} listos`; });
  $('pasos').querySelectorAll('input').forEach(c => c.onchange = () => { hechos[c.dataset.k] = c.checked; try { localStorage.setItem('gda_check', JSON.stringify(hechos)); } catch (e) {} if (c.checked) { S.iniciar(); S.pop(); } contar(); });
  contar();
}
function ficha() {
  let obs = []; try { obs = JSON.parse(localStorage.getItem('gda_obs') || '[]'); } catch (e) {}
  const linea = o => `${o.fecha} · lluvia ${o.lluvia.toLowerCase()} · ${o.lugar}${o.cm ? ' · ' + o.cm + ' cm' : ''} · desagüe tapado: ${o.tapado.toLowerCase()} · se secó: ${o.seca.toLowerCase()}${o.notas ? ' · ' + o.notas : ''}`;
  const pintar = () => { const c = $('obs'); c.innerHTML = ''; obs.slice().reverse().forEach(o => { const d = document.createElement('div'); d.textContent = linea(o); c.appendChild(d); }); if (!obs.length) c.innerHTML = '<p class="small">Todavía no hay observaciones guardadas en este dispositivo.</p>'; };
  $('ficha').onsubmit = e => { e.preventDefault(); const o = Object.fromEntries(new FormData(e.target)); obs.push(o); try { localStorage.setItem('gda_obs', JSON.stringify(obs)); } catch (er) {} S.iniciar(); S.bien(); e.target.reset(); pintar(); };
  $('copiar').onclick = async () => { const txt = 'Observaciones de lluvia · Colegio Maldonado\n' + obs.map(linea).join('\n');
    try { await navigator.clipboard.writeText(txt); $('copiar').textContent = '¡Copiado!'; } catch (e) { $('copiar').textContent = 'No se pudo copiar'; } setTimeout(() => $('copiar').textContent = 'Copiar todas', 1800); };
  pintar();
}

// ---------- plantillas de cartón (escala 1:300, en mm) ----------
function plantillas() {
  const s = m => m * 10 / 3, H = s(14.1), TAB = 5, Wf = s(70), Df = s(46);
  const cut = 'fill="none" stroke="#24323d" stroke-width=".5"', fold = 'stroke="#24323d" stroke-width=".35" stroke-dasharray="2 1.5"';
  const tab = (x, y, w, h, lado) => { const i = Math.min(2, w / 4, h / 4);
    const p = lado === 'b' ? `M${x} ${y}L${x + i} ${y + h}L${x + w - i} ${y + h}L${x + w} ${y}` : `M${x} ${y}L${x + w} ${y + i}L${x + w} ${y + h - i}L${x} ${y + h}`;
    return `<path d="${p}" fill="#ddd" stroke="#24323d" stroke-width=".5"/>`; };
  const muro = (x, y, w, h, nombre, vent = true, lateralTab = true) => {
    let o = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#f6ecd5" ${cut}/>`;
    if (vent) for (let f = 0; f < 3; f++) for (let vx = x + 6; vx < x + w - 6; vx += s(4)) o += `<rect x="${vx}" y="${y + h - s(2.6 + f * 4.5) - s(2.5) / 2 - 2}" width="${s(1.5)}" height="${s(2.5)}" fill="#7d93a6"/>`;
    o += tab(x, y + h, w, TAB, 'b') + `<line x1="${x}" x2="${x + w}" y1="${y + h}" y2="${y + h}" ${fold}/>`;
    if (lateralTab) o += tab(x + w, y, TAB, h, 'r') + `<line x1="${x + w}" x2="${x + w}" y1="${y}" y2="${y + h}" ${fold}/>`;
    return o + `<text x="${x + w / 2}" y="${y + 6}" text-anchor="middle" font-size="4" fill="#24323d">${nombre}</text>`; };
  const tiraPatio = (x, y, a, b, nombre) => muro(x, y, a, H, '', false, false) + `<rect x="${x + a}" y="${y}" width="${b}" height="${H}" fill="#f6ecd5" ${cut}/><line x1="${x + a}" x2="${x + a}" y1="${y}" y2="${y + H}" ${fold}/>` + tab(x + a, y + H, b, TAB, 'b') + tab(x + a + b, y, TAB, H, 'r') + `<text x="${x + (a + b) / 2}" y="${y + 6}" text-anchor="middle" font-size="4">${nombre}</text>`;
  const caja = (x, y, w, d, h, nombre) => { // cruz: base al centro, muros alrededor
    let o = `<rect x="${x + h}" y="${y + h}" width="${w}" height="${d}" fill="#f6ecd5" ${cut}/>`;
    o += `<rect x="${x + h}" y="${y}" width="${w}" height="${h}" fill="#f6ecd5" ${cut}/><rect x="${x + h}" y="${y + h + d}" width="${w}" height="${h}" fill="#f6ecd5" ${cut}/><rect x="${x}" y="${y + h}" width="${h}" height="${d}" fill="#f6ecd5" ${cut}/><rect x="${x + h + w}" y="${y + h}" width="${h}" height="${d}" fill="#f6ecd5" ${cut}/>`;
    o += `<rect x="${x + h}" y="${y + h}" width="${w}" height="${d}" fill="none" ${fold}/>` + tab(x + h + w, y, TAB, h, 'r') + tab(x + h + w, y + h + d, TAB, h, 'r');
    return o + `<text x="${x + h + w / 2}" y="${y + h + d / 2 + 1.5}" text-anchor="middle" font-size="4">${nombre}</text>`; };
  const hoja = (titulo, cuerpo) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 281 194" width="281mm" height="194mm"><rect width="281" height="194" fill="#fff"/>${cuerpo}<text transform="translate(268 192) rotate(-90)" font-size="3.6" fill="#666">Brim · Colegio Maldonado (plano de 1921) · escala 1:300 · ${titulo} · línea continua: cortar · punteada: doblar · gris: pegar</text><g transform="translate(276 192) rotate(-90)"><line x2="${s(30)}" stroke="#24323d" stroke-width="1"/><text x="${s(15)}" y="-2" text-anchor="middle" font-size="3.6">30 m = 10 cm</text></g></svg>`;
  const px = (xm) => s(xm + 35), pz = zm => s(zm + 34.3) + 2; // planta: x -35..35, z -34.3 (atrás) .. 23 (frente)
  const hueco = (sw) => [[-25.8, -6.9], [6.8, 25.1]].map(([a, b]) => `<rect x="${px(a) + 20}" y="${pz(-13.2) - s(11.3) + 4}" width="${s(b - a)}" height="${s(27.1)}" ${sw}/>`).join('');
  const hojas = [
    ['1. Base', `<rect x="20" y="${pz(-34.3)}" width="${Wf}" height="${s(57.3)}" fill="#e8f3df" ${cut}/>` +
      `<rect x="${px(-10.2) + 20}" y="${pz(-34.3)}" width="${s(20)}" height="${s(11.3)}" fill="#f6ecd5" stroke="#24323d" stroke-width=".4"/><text x="${px(-0.2) + 20}" y="${pz(-29)}" text-anchor="middle" font-size="4">gimnasio</text>` +
      `<rect x="20" y="${pz(-23)}" width="${Wf}" height="${Df}" fill="#f6ecd5" stroke="#24323d" stroke-width=".4"/>` +
      [[-22.8, -9.9, 'patio 1'], [9.8, 22.1, 'patio 2']].map(([a, b, t]) => `<rect x="${px(a) + 20}" y="${pz(-10.2)}" width="${s(b - a)}" height="${s(21.1)}" fill="#bfe3f7" stroke="#2f8fd8" stroke-width=".4"/><text x="${px((a + b) / 2) + 20}" y="${pz(0.5)}" text-anchor="middle" font-size="4">${t}</text>`).join('') +
      [-9, 9].map(x => `<rect x="${px(x - 2.8) + 20}" y="${pz(16.5)}" width="${s(5.6)}" height="${s(6.9)}" fill="none" stroke="#c8463a" stroke-width=".5" stroke-dasharray="1 1"/>`).join('') +
      `<text x="${20 + Wf / 2}" y="${pz(23) - 3}" text-anchor="middle" font-size="4.5">↓ fachada · Parque Sucre ↓</text><text x="${20 + Wf / 2}" y="${pz(-23) + 6}" text-anchor="middle" font-size="3.6">Las líneas rojas punteadas marcan dónde van las torres.</text>`],
    ['2. Techo', `<rect x="20" y="${pz(-23) - s(11.3) + 4}" width="${Wf}" height="${Df}" fill="#f3c9c3" ${cut}/>${hueco(cut + ' style="fill:#fff"')}<text x="${20 + Wf / 2}" y="${pz(-23) - s(11.3) + 12}" text-anchor="middle" font-size="5">TECHO · pintar de rojo · recortar los dos huecos de los patios</text>`],
    ['3. Fachada y muro posterior', muro(20, 14, Wf, H, 'FACHADA (frente, Parque Sucre)') + muro(20, 14 + H + 22, Wf, H, 'MURO POSTERIOR')],
    ['4. Muros laterales y patio 1 (tira A)', muro(20, 8, s(46), H, 'LATERAL IZQUIERDO') + muro(20, 8 + H + 16, s(46), H, 'LATERAL DERECHO') + tiraPatio(20, 8 + 2 * (H + 16), s(18.9), s(27.1), 'PATIO 1 · tira A')],
    ['5. Patios: 1 (tira B) y 2', tiraPatio(20, 8, s(18.9), s(27.1), 'PATIO 1 · tira B') + tiraPatio(20, 8 + H + 16, s(18.3), s(27.1), 'PATIO 2 · tira A') + tiraPatio(20, 8 + 2 * (H + 16), s(18.3), s(27.1), 'PATIO 2 · tira B')],
    ['6. Torres y gimnasio', [0, 1].map(i => { const x = 10 + i * 92, y = 10, w = s(5.6), d = s(6.9), h = s(18.5);
      let o = [0, w, w + d, 2 * w + d].map((x0, k) => `<rect x="${x + x0}" y="${y}" width="${k % 2 ? d : w}" height="${h}" fill="#f6ecd5" ${cut}/>`).join('');
      o += [w, w + d, 2 * w + d].map(x0 => `<line x1="${x + x0}" x2="${x + x0}" y1="${y}" y2="${y + h}" ${fold}/>`).join('');
      o += tab(x + 2 * (w + d), y, TAB, h, 'r') + tab(x, y + h, 2 * (w + d), TAB, 'b');
      o += `<rect x="${x + w}" y="${y + h + 10}" width="${d}" height="${w}" fill="#f3c9c3" ${cut}/><text x="${x + w + d / 2}" y="${y + h / 2}" text-anchor="middle" font-size="4">TORRE ${i + 1}</text><text x="${x + w + d / 2}" y="${y + h + 10 + w + 5}" text-anchor="middle" font-size="3.5">tapa</text>`;
      return o; }).join('') + caja(10, 104, s(20), s(11.3), s(7.6), 'GIMNASIO')]
  ];
  $('hojas').innerHTML = hojas.map(([t, c]) => `<div class="hoja"><h4>${t}</h4>${hoja(t, c)}</div>`).join('');
  $('imprimir').onclick = () => { $('msgPrint').textContent = 'Si no se abre la ventana de impresión, abre la página publicada en GitHub Pages.'; try { window.print(); } catch (e) {} };
  $('bajarSvg').onclick = () => { try { hojas.forEach(([t, c], i) => { const b = new Blob([hoja(t, c)], {type: 'image/svg+xml'}), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `maqueta_carton_hoja${i + 1}.svg`; document.body.appendChild(a); a.click(); a.remove(); }); $('msgPrint').textContent = 'Si no se descargaron, abre la página publicada en GitHub Pages.'; } catch (e) { $('msgPrint').textContent = 'Aquí no se puede descargar: usa la página publicada en GitHub Pages.'; } };
}

pasos(); ficha(); plantillas(); plano(); juegoHacer();
fetch('datos_web.json').then(r => r.json()).then(D => {
  window.Datos && Datos.init(D);
  return fetch('mapa_reto10.geojson').then(r => r.json()).then(mapa);
}).catch(e => { console.error(e); document.querySelectorAll('.chart .fig').forEach(f => f.innerHTML += '<p class="small" style="padding:20px">No se pudieron cargar los datos. Abre la página desde un servidor (GitHub Pages).</p>'); });
}

// ---------- navegación por pantallas (#juego, #datos, #mapa, #hacer, #carton, #como) ----------
{
  const VISTAS = {juego: 'game', colegio: 'colegio', datos: 'datos', mapa: 'mapa', hacer: 'hacer', carton: 'carton', como: 'como'};
  function ir() {
    let h = location.hash.slice(1); if (!VISTAS[h]) h = 'juego';
    Object.entries(VISTAS).forEach(([k, id]) => { const el = document.getElementById(id); if (el) el.hidden = k !== h; });
    document.getElementById('pie').hidden = h === 'juego';
    document.querySelectorAll('.tabbar a').forEach(a => a.setAttribute('aria-current', a.getAttribute('href') === '#' + h ? 'page' : 'false'));
    if (h !== 'juego' && window.Sonido) Sonido.lluvia(0);
    window.scrollTo(0, 0);
  }
  document.querySelectorAll('.tabbar a').forEach(a => a.addEventListener('click', () => { try { Sonido.iniciar(); Sonido.pop(); } catch (e) {} }));
  addEventListener('hashchange', ir); ir();
}

// ---------- prueba del mensaje (validación con personas) ----------
{
  const f = document.getElementById('prForm'); if (f) {
    const leer = () => { try { return JSON.parse(localStorage.getItem('gda_prueba') || '[]'); } catch (e) { return []; } };
    const P = ['Dónde está el peligro (los patios)', 'Cuándo limpiar (antes de feb. y oct.)', 'Qué no hacer (patio, desagüe)'];
    const pintar = () => { const r = leer(), n = r.length, c = document.getElementById('prRes');
      if (!n) { c.innerHTML = ''; return; }
      const pct = i => Math.round(r.filter(x => x['q' + (i + 1)] === '1').length / n * 100), claro = r.reduce((a, x) => a + +x.claro, 0) / n;
      const perf = {}; r.forEach(x => perf[x.perfil] = (perf[x.perfil] || 0) + 1);
      c.innerHTML = `<div class="pr-res"><h4>Resultados en este dispositivo: ${n} ${n === 1 ? 'persona' : 'personas'}</h4>${P.map((t, i) => `<div class="pr-bar"><span>${t}</span><span><i style="width:${pct(i)}%"></i></span><b>${pct(i)} %</b></div>`).join('')}
        <p class="small">Claridad promedio: <b>${claro.toLocaleString('es-EC', {maximumFractionDigits: 1})} de 5</b> · ${Object.entries(perf).map(([k, v]) => `${k}: ${v}`).join(' · ')}</p>
        <div class="pr-bt"><button class="btn w" type="button" id="prCopy">Copiar resultados</button><button class="btn w" type="button" id="prDel">Borrar todo</button></div></div>`;
      document.getElementById('prCopy').onclick = async () => { const t = `Prueba del mensaje de Brim: ${n} personas (${Object.entries(perf).map(([k, v]) => `${k} ${v}`).join(', ')}). ` + P.map((x, i) => `${x}: ${pct(i)} %`).join('; ') + `. Claridad promedio ${claro.toFixed(1)} de 5.`;
        try { await navigator.clipboard.writeText(t); document.getElementById('prCopy').textContent = '¡Copiado!'; } catch (e) { document.getElementById('prCopy').textContent = 'No se pudo copiar'; } };
      document.getElementById('prDel').onclick = () => { try { localStorage.removeItem('gda_prueba'); } catch (e) {} pintar(); };
    };
    f.claro.oninput = () => document.getElementById('prCv').textContent = f.claro.value + ' de 5';
    f.onsubmit = e => { e.preventDefault(); const d = Object.fromEntries(new FormData(f)); const r = leer(); r.push(d); try { localStorage.setItem('gda_prueba', JSON.stringify(r)); } catch (er) {}
      const ok = ['q1', 'q2', 'q3'].filter(k => d[k] === '1').length; document.getElementById('prMsg').textContent = `¡Gracias! ${ok} de 3 correctas. Pásale el celular a la siguiente persona.`;
      try { (ok === 3 ? Sonido.bien : Sonido.pop)(); } catch (er) {} f.reset(); document.getElementById('prCv').textContent = '4 de 5'; pintar(); };
    pintar();
  }
}
