/* Qué dicen los datos: 4 pestañas, filtros globales y 20 gráficos (2 en 3D, 3 con reproducción automática). */
window.Datos = (() => {
const $ = id => document.getElementById(id);
const fmt = (x, d = 1) => (+x).toLocaleString('es-EC', {minimumFractionDigits: d, maximumFractionDigits: d});
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const C = {era5l: '#2D7FF9', espoch: '#FF8A00', era5: '#22B573', aero: '#E5293F', gris: '#8A94A8', ink: '#1F2547', seco: '#E0A030'};
const S = window.Sonido || {pop() {}, bien() {}, iniciar() {}};
const MES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'], LLUV = [2, 3, 4, 10, 11];
const NFUENTE = {cal: 'ERA5-Land calibrado', crudo: 'ERA5-Land sin calibrar', espoch: 'Estación ESPOCH'};
let D, T, FACT, MENS = [];
const FL = {y0: 1990, y1: 2025, fuente: 'cal', temp: 'todo'};
const enPer = y => y >= FL.y0 && y <= FL.y1;
const mesOn = m => FL.temp === 'todo' || (FL.temp === 'lluv') === LLUV.includes(m);
const valM = r => FL.fuente === 'espoch' ? r.espoch : FL.fuente === 'crudo' ? r.crudo : r.crudo * FACT;
const valA = r => FL.fuente === 'espoch' ? r.espoch_mm : FL.fuente === 'crudo' ? r.era5land_mm_crudo : r.era5land_mm_calibrado;
const ramp = (t, a = [214, 246, 255], b = [92, 58, 235]) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * Math.max(0, Math.min(1, t)))).join(',')})`;
const draws = [];
const reg = f => { draws.push(f); return f; };

// ================= motor de gráficos 2D =================
function grafico(card, cfg) {
  const svg = card.querySelector('svg'), tip = card.querySelector('.tip'), fig = card.querySelector('.fig');
  let animar = true, visto = false;
  new IntersectionObserver(e => { if (e[0].isIntersecting && !visto) { visto = true; animar = true; draw(); } }, {threshold: 0.25}).observe(card);
  function draw() {
    const W = svg.clientWidth, H = svg.clientHeight; if (!visto || W < 20) return;
    const d = cfg.datos(), angosto = W < 520, L = 46, R = 12, Tp = 16, B = 30, n = Math.max(1, d.x.length), bw = (W - L - R) / n, X = i => L + bw * (i + 0.5);
    let vmin = 0, vmax = 0; d.series.forEach(s => (s.hi || s.v).concat(s.lo || []).forEach(v => { if (v != null) { vmax = Math.max(vmax, v); vmin = Math.min(vmin, v); } }));
    (d.lineasH || []).forEach(([v]) => vmax = Math.max(vmax, v));
    const ymax = d.ymax || vmax * 1.12 || 1, ymin = d.ymin != null ? d.ymin : (vmin < 0 ? vmin * 1.12 : 0);
    const paso = [0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find(p => (ymax - ymin) / p <= 6) || 1000;
    const Y = v => Tp + (H - Tp - B) * (1 - (v - ymin) / (ymax - ymin));
    let o = '';
    (d.bandas || []).forEach(([a, b, t]) => { o += `<rect x="${L + bw * a}" y="${Tp}" width="${bw * (b - a + 1)}" height="${H - Tp - B}" fill="#1CB0F6" opacity=".1"/>` + (t ? `<text x="${L + bw * (a + b + 1) / 2}" y="${Tp + 12}" text-anchor="middle" font-size="11" fill="#2f8fd8">${t}</text>` : ''); });
    for (let v = Math.ceil(ymin / paso) * paso; v <= ymax + 1e-9; v += paso) o += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="${v === 0 ? '#bfb39a' : '#EEF1F7'}"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="#777">${fmt(v, paso < 1 ? 1 : 0)}</text>`;
    o += `<text x="${L}" y="${Tp - 4}" font-size="11" fill="#777">${d.unidad}</text>`;
    d.x.forEach((x, i) => { const l = cfg.etiqueta ? cfg.etiqueta(i, angosto, d) : x; if (l !== '' && l != null) o += `<text x="${X(i)}" y="${H - B + 16}" text-anchor="middle" font-size="11" fill="#555">${esc(l)}</text>`; });
    const barras = d.series.filter(s => s.tipo === 'bar'), gw = Math.min(bw * 0.82, 48) / Math.max(1, barras.length);
    barras.forEach((s, k) => s.v.forEach((v, i) => { if (v == null) return; const x = X(i) - gw * barras.length / 2 + gw * k, y0 = Y(0), y1 = Y(v);
      o += `<rect class="${animar ? 'grow' : ''}" style="animation-delay:${Math.min(i * 16, 600)}ms" x="${x + 0.5}" y="${Math.min(y0, y1)}" width="${Math.max(1, gw - 1)}" height="${Math.max(0.5, Math.abs(y0 - y1))}" rx="${Math.min(4, gw / 3)}" fill="${s.colores ? s.colores[i] : s.c}" opacity="${s.op ? s.op[i] : 1}"/>`; }));
    d.series.filter(s => s.tipo === 'banda').forEach(s => { const up = s.hi.map((v, i) => `${X(i)},${Y(v)}`), dn = s.lo.map((v, i) => `${X(i)},${Y(v)}`).reverse(); o += `<polygon points="${up.concat(dn).join(' ')}" fill="${s.c}" opacity=".18"/>`; });
    d.series.filter(s => s.tipo === 'linea').forEach(s => {
      const pts = s.v.map((v, i) => v == null ? null : [X(i), Y(v)]), seg = []; let cur = [];
      pts.forEach(p => { if (p) cur.push(p); else if (cur.length) { seg.push(cur); cur = []; } }); if (cur.length) seg.push(cur);
      seg.forEach(sg => o += `<path class="${animar && !cfg.sinDibujo ? 'draw' : ''}" d="M${sg.map(p => p.map(z => z.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="${s.c}" stroke-width="${s.w || 3}" ${s.dash ? 'stroke-dasharray="6 5"' : ''} stroke-linecap="round" stroke-linejoin="round"/>`);
      if (s.puntos !== false) pts.forEach(p => p && (o += `<circle cx="${p[0]}" cy="${p[1]}" r="${n > 40 ? 0 : n > 20 ? 2.5 : 4.5}" fill="#fff" stroke="${s.c}" stroke-width="2"/>`));
    });
    d.series.filter(s => s.tipo === 'puntos').forEach(s => s.v.forEach((v, i) => { if (v != null) o += `<rect x="${X(i) - 5}" y="${Y(v) - 5}" width="10" height="10" rx="2" fill="${s.c}" stroke="#fff" stroke-width="1.5"/>`; }));
    (d.lineasH || []).forEach(([v, t, c]) => o += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="${c || '#333'}" stroke-width="1.5" stroke-dasharray="5 4"/><text x="${L + 6}" y="${Y(v) - 6}" font-size="12" font-weight="800" fill="${c || '#333'}" stroke="#fff" stroke-width="4" paint-order="stroke">${t}</text>`);
    if (cfg.extra) o += cfg.extra(d, {X, Y, W, H, L, R, Tp, B, bw});
    o += `<line class="guia" x1="0" x2="0" y1="${Tp}" y2="${H - B}" stroke="#24323d" opacity="0"/>`;
    svg.innerHTML = o;
    if (animar && !cfg.sinDibujo) svg.querySelectorAll('.draw').forEach(p => p.style.setProperty('--len', p.getTotalLength())); animar = false;
    svg.onpointermove = e => { const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.floor((e.clientX - r.left - L) / bw))), h = cfg.tip(i, d); if (!h) { tip.style.opacity = 0; return; }
      const g = svg.querySelector('.guia'); g.setAttribute('x1', X(i)); g.setAttribute('x2', X(i)); g.setAttribute('opacity', 0.25);
      tip.innerHTML = h; tip.style.opacity = 1; tip.style.left = Math.max(90, Math.min(W - 90, X(i))) + 'px'; tip.style.top = (e.clientY - r.top) + 'px'; };
    svg.onpointerleave = () => { tip.style.opacity = 0; const g = svg.querySelector('.guia'); if (g) g.setAttribute('opacity', 0); };
  }
  new ResizeObserver(() => draw()).observe(fig);
  return reg((anim = true) => { animar = anim; draw(); });
}
function chips(card, lista, onChange) {
  const cont = card.querySelector('[data-k=series]');
  lista.forEach(s => { const b = document.createElement('button'); b.className = 'chip'; b.setAttribute('aria-pressed', s.on !== false); b.style.setProperty('--c', s.c); b.innerHTML = `<i></i>${s.n}`;
    b.onclick = () => { S.iniciar(); S.pop(); b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); onChange(); }; cont.appendChild(b); s.btn = b; });
  return k => lista[k].btn.getAttribute('aria-pressed') === 'true';
}
function seg(card, k, onChange) {
  const s = card.querySelector(`[data-k="${k}"]`);
  s.querySelectorAll('button').forEach(b => b.onclick = () => { S.iniciar(); S.pop(); s.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); onChange(); });
  return () => s.querySelector('[aria-pressed=true]').dataset.v;
}
function nota(card) { let p = card.querySelector('.res2'); if (!p) { p = document.createElement('p'); p.className = 'res2 small'; card.querySelector('.fig').before(p); } return p; }
// reproductor ▶ con línea de tiempo
function reproductor(card, {ms = 700, auto = true, alPaso}) {
  const b = card.querySelector('.pbtn'), r = card.querySelector('.pr'), l = card.querySelector('.plbl');
  let n = 1, i = 0, t = null, visto = false;
  const set = (k, sonar) => { i = Math.max(0, Math.min(n - 1, k)); r.value = i; alPaso(i, sonar); };
  const stop = () => { clearInterval(t); t = null; b.textContent = '▶'; b.setAttribute('aria-label', 'Reproducir'); };
  const play = () => { if (i >= n - 1) set(0); clearInterval(t); b.textContent = '❚❚'; b.setAttribute('aria-label', 'Pausar');
    t = setInterval(() => { if (i >= n - 1) { stop(); return; } set(i + 1, true); }, ms); };
  b.onclick = () => { S.iniciar(); S.pop(); t ? stop() : play(); };
  r.oninput = () => { stop(); set(+r.value); };
  new IntersectionObserver(e => { if (e[0].isIntersecting && !visto && auto) { visto = true; set(0); play(); } }, {threshold: 0.4}).observe(card);
  return {reset(k, etiqueta) { stop(); n = Math.max(1, k); r.max = n - 1; set(n - 1); }, set, label: txt => l.textContent = txt, get i() { return i; }, get n() { return n; }, playing: () => !!t, play};
}

// ================= escena 3D =================
function escena3D(card, camPos) {
  const cv = card.querySelector('canvas'), fig = card.querySelector('.fig'), lbls = card.querySelector('.lbls');
  const r = new THREE.WebGLRenderer({canvas: cv, antialias: true, alpha: true}); r.setPixelRatio(Math.min(devicePixelRatio, 2));
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, 0.1, 500); cam.position.set(...camPos);
  const ctl = new THREE.OrbitControls(cam, cv); ctl.enableDamping = true; ctl.maxPolarAngle = 1.45; ctl.enableZoom = false; ctl.autoRotateSpeed = 0.9;
  sc.add(new THREE.HemisphereLight('#ffffff', '#c9b994', 0.85)); const dl = new THREE.DirectionalLight('#fff4e0', 0.7); dl.position.set(10, 20, 12); sc.add(dl);
  let vis = false, onFrame = () => {}; const etiquetas = [];
  new IntersectionObserver(e => vis = e[0].isIntersecting).observe(card);
  let angosto = null; new ResizeObserver(() => { const w = fig.clientWidth, h = fig.clientHeight; if (w < 10) return; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    const a = cam.aspect < 1.1; if (a !== angosto) { angosto = a; cam.position.set(...camPos).multiplyScalar(a ? 1.55 : 1); } }).observe(fig);
  const v = new THREE.Vector3(), reloj = new THREE.Clock();
  (function loop() { requestAnimationFrame(loop); const dt = Math.min(reloj.getDelta(), 0.05); if (!vis || !fig.clientWidth) return; onFrame(dt); ctl.update(); r.render(sc, cam);
    const W = fig.clientWidth, H = fig.clientHeight; etiquetas.forEach(e => { v.copy(e.p).project(cam); e.el.style.left = (v.x + 1) / 2 * W + 'px'; e.el.style.top = (1 - v.y) / 2 * H + 'px'; e.el.style.opacity = v.z < 1 ? 1 : 0; }); })();
  const ray = new THREE.Raycaster(), m = new THREE.Vector2();
  return {sc, cam, ctl, cv, set frame(f) { onFrame = f; },
    etiqueta(t, x, y, z) { const el = document.createElement('span'); el.textContent = t; lbls.appendChild(el); etiquetas.push({el, p: new THREE.Vector3(x, y, z)}); },
    borrarEtiquetas() { etiquetas.length = 0; lbls.innerHTML = ''; },
    pick(e, obj) { const b = cv.getBoundingClientRect(); m.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1); ray.setFromCamera(m, cam); return ray.intersectObject(obj)[0]; }};
}
function tipEn(card, e, html) { const tip = card.querySelector('.tip'), b = card.querySelector('.fig').getBoundingClientRect(); if (!html) { tip.style.opacity = 0; return; }
  tip.innerHTML = html; tip.style.opacity = 1; tip.style.left = Math.max(90, Math.min(b.width - 90, e.clientX - b.left)) + 'px'; tip.style.top = (e.clientY - b.top) + 'px'; }

// ================= CUÁNDO LLUEVE =================
function ciudad3D() {
  const card = $('k1'), E = escena3D(card, [19, 17, 23]), big = card.querySelector('.big');
  let inst = null, filas = [], crec = [], cur = 0, vmax = 1;
  const geo = new THREE.BoxGeometry(0.92, 1, 0.92); geo.translate(0, 0.5, 0);
  const suelo = new THREE.Mesh(new THREE.BoxGeometry(16, 0.2, 1), new THREE.MeshLambertMaterial({color: '#e8dcc4'})); suelo.position.y = -0.1; E.sc.add(suelo);
  const o3 = new THREE.Object3D(), col = new THREE.Color();
  const pl = reproductor(card, {ms: 750, alPaso(i, sonar) { cur = i; const f = filas[i]; if (!f) return; if (sonar) S.pop();
    const tot = f.v.reduce((a, v, m) => a + (v != null && mesOn(m + 1) ? v : 0), 0);
    big.innerHTML = `${f.anio}<small>${fmt(tot, 0)} mm en ${FL.temp === 'todo' ? 'el año' : FL.temp === 'lluv' ? 'los meses lluviosos' : 'los meses secos'} · ${NFUENTE[FL.fuente]}</small>`; pl.label(f.anio); }});
  function construir() {
    const anios = [...new Set(MENS.map(r => r.anio))].filter(enPer).sort();
    filas = anios.map(a => ({anio: a, v: MES.map((_, m) => { const r = MENS.find(x => x.anio === a && x.mes === m + 1); return r ? valM(r) : null; })})).filter(f => f.v.some(v => v != null));
    if (inst) { E.sc.remove(inst); inst.dispose(); }
    const n = filas.length; if (!n) { big.innerHTML = '<small>No hay datos mes a mes en este período (hay de 2012 a 2025).</small>'; return; }
    vmax = Math.max(...filas.flatMap(f => f.v.filter(v => v != null)));
    inst = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial(), n * 12); E.sc.add(inst);
    suelo.scale.z = n * 1.2 + 1; crec = filas.map(() => 0);
    filas.forEach((f, i) => f.v.forEach((v, m) => { col.set(v == null ? '#d8d2c4' : mesOn(m + 1) ? ramp(v / vmax) : '#ddd6c6'); inst.setColorAt(i * 12 + m, col); }));
    E.borrarEtiquetas(); const zf = (n - 1) / 2 * 1.2 + 1.2;
    MES.forEach((t, m) => E.etiqueta(t[0], (m - 5.5) * 1.2, 0, zf));
    filas.forEach((f, i) => { if (n <= 16 || f.anio % 5 === 0 || i === n - 1) E.etiqueta(f.anio, -8.2, 0, (i - (n - 1) / 2) * 1.2); });
    E.ctl.target.set(0, 2, 0); const k = Math.max(1, (n * 1.2 + 4) / 20); E.cam.position.set(19 * k, 17 * k, 23 * k); pl.reset(n);
  }
  E.frame = dt => {
    if (!inst) return; let cambio = false; const n = filas.length;
    filas.forEach((f, i) => { const obj = i <= cur ? 1 : 0, nv = crec[i] + (obj - crec[i]) * Math.min(1, dt * 6); if (Math.abs(nv - crec[i]) > 1e-4) { crec[i] = nv; cambio = true; } });
    if (cambio || !inst.userData.ok) { inst.userData.ok = true;
      filas.forEach((f, i) => f.v.forEach((v, m) => { const h = Math.max(0.04, (v || 0) / vmax * 7) * Math.max(0.001, crec[i]); o3.position.set((m - 5.5) * 1.2, 0, (i - (n - 1) / 2) * 1.2); o3.scale.set(1, h, 1); o3.updateMatrix(); inst.setMatrixAt(i * 12 + m, o3.matrix); }));
      inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true; }
    E.ctl.autoRotate = pl.playing();
  };
  E.cv.addEventListener('pointermove', e => { if (!inst) return; const h = E.pick(e, inst); if (!h) return tipEn(card, e, null);
    const i = Math.floor(h.instanceId / 12), m = h.instanceId % 12, v = filas[i].v[m]; tipEn(card, e, `<b>${MES[m]} ${filas[i].anio}</b><br>${v == null ? 'sin dato' : fmt(v) + ' mm'}<br><span style="opacity:.7">${NFUENTE[FL.fuente]}</span>`); });
  E.cv.addEventListener('pointerleave', e => tipEn(card, e, null));
  reg(construir); construir();
}
function calendario() {
  const card = $('k2'), svg = card.querySelector('svg'), d = seg(card, 'd', () => { lista(); pl.reset(items.length); }); let items = [], cur = 0;
  function lista() { items = T.maximos_anuales.filter(r => enPer(r.anio)).map(r => { const f = d() === '1' ? r.fecha_max1h : r.fin_max24h;
    return {anio: r.anio, mes: +f.slice(5, 7), dia: +f.slice(8, 10), crudo: d() === '1' ? r.max1h_mm_crudo : r.max24h_mm_crudo, cal: d() === '1' ? r.max1h_mm_cal : r.max24h_mm_cal}; }); }
  function draw(nuevo) {
    const W = svg.clientWidth, H = svg.clientHeight; if (W < 20) return;
    const L = 8, B = 26, Tp = 46, cw = (W - L * 2) / 12, vis = items.slice(0, cur + 1), vmax = Math.max(...items.map(x => x.crudo));
    const cuenta = MES.map((_, m) => items.filter(x => x.mes === m + 1).length), maxC = Math.max(4, ...cuenta), slot = Math.min(cw * 0.9, (H - Tp - B) / maxC);
    let o = MES.map((t, m) => `<rect x="${L + cw * m + 1}" y="${Tp - 8}" width="${cw - 2}" height="${H - Tp - B + 8}" rx="8" fill="${LLUV.includes(m + 1) ? '#dff0fb' : '#f6f0e3'}"/><text x="${L + cw * (m + 0.5)}" y="${H - 8}" text-anchor="middle" font-size="12" font-weight="800" fill="#555">${W < 520 ? t[0] : t}</text>`).join('');
    const pila = MES.map(() => 0);
    vis.forEach((x, k) => { const m = x.mes - 1, y = H - B - (pila[m]++ + 0.5) * slot, cx = L + cw * (m + 0.5), r = Math.max(3, Math.min(slot / 2 - 1, cw / 2 - 2) * (0.45 + 0.55 * Math.sqrt(x.crudo / vmax)));
      const ult = k === vis.length - 1 && nuevo;
      o += `<g data-k="${k}" style="${ult ? `transform:translateY(${-y}px);transition:transform .5s cubic-bezier(.5,0,.75,1.4)` : ''}"><path d="M${cx} ${y - r * 1.5}Q${cx + r} ${y - r * 0.2} ${cx + r * 0.92} ${y + r * 0.2}A${r} ${r} 0 1 1 ${cx - r * 0.92} ${y + r * 0.2}Q${cx - r} ${y - r * 0.2} ${cx} ${y - r * 1.5}z" fill="${ult ? C.espoch : C.era5l}" opacity=".88" stroke="#fff" stroke-width="1.2"/>${r > 8 ? `<text x="${cx}" y="${y + 4}" text-anchor="middle" font-size="9" fill="#fff" font-weight="800">'${String(x.anio).slice(2)}</text>` : ''}</g>`; });
    const enLluv = vis.filter(x => LLUV.includes(x.mes)).length, a = vis.at(-1);
    o += a ? `<text x="${L + 4}" y="22" font-size="22" font-weight="800" fill="#24323d" font-family="Fredoka">${a.anio}: ${MES[a.mes - 1].toLowerCase()} (${fmt(a.crudo)} mm sin calibrar)</text><text x="${L + 4}" y="40" font-size="13" fill="#555">${enLluv} de ${vis.length} años (${fmt(enLluv / vis.length * 100, 0)} %) tuvieron su peor aguacero en meses lluviosos</text>` : '';
    svg.innerHTML = o;
    if (nuevo) requestAnimationFrame(() => requestAnimationFrame(() => { const g = svg.querySelector(`[data-k="${vis.length - 1}"]`); if (g) g.style.transform = 'none'; }));
    svg.onpointermove = e => { const g = e.target.closest('[data-k]'); if (!g) return tipEn(card, e, null); const x = vis[g.dataset.k];
      tipEn(card, e, `<b>${x.dia} de ${MES[x.mes - 1].toLowerCase()} de ${x.anio}</b><br>${fmt(x.crudo)} mm sin calibrar<br>${fmt(x.cal)} mm calibrado`); };
    svg.onpointerleave = e => tipEn(card, e, null);
  }
  const pl = reproductor(card, {ms: 420, alPaso(i, sonar) { cur = i; if (sonar) S.pop(); pl.label(items[i] ? items[i].anio : ''); draw(sonar); }});
  new ResizeObserver(() => draw(false)).observe(card.querySelector('.fig'));
  reg(() => { lista(); pl.reset(items.length); }); lista(); pl.reset(items.length);
}
function heatmap() {
  const card = $('k3'), svg = card.querySelector('svg');
  function draw() {
    const W = svg.clientWidth, H = svg.clientHeight; if (W < 20) return;
    const anios = [...new Set(MENS.map(r => r.anio))].filter(enPer).sort(), L = 40, Tp = 22, B = 22, cw = (W - L - 8) / 12, ch = Math.min(26, (H - Tp - B) / Math.max(1, anios.length));
    const vals = MENS.filter(r => enPer(r.anio)).map(valM).filter(v => v != null), vmax = Math.max(1, ...vals);
    let o = MES.map((t, m) => `<text x="${L + cw * (m + 0.5)}" y="${Tp - 8}" text-anchor="middle" font-size="11" font-weight="800" fill="${mesOn(m + 1) ? '#555' : '#bbb'}">${W < 520 ? t[0] : t}</text>`).join('');
    if (!anios.length) o += `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" fill="#777">No hay datos mes a mes en este período (hay de 2012 a 2025).</text>`;
    anios.forEach((a, i) => { if (ch >= 11 || a % 5 === 0) o += `<text x="${L - 6}" y="${Tp + ch * (i + 0.5) + 4}" text-anchor="end" font-size="11" fill="#555">${a}</text>`;
      MES.forEach((_, m) => { const r = MENS.find(x => x.anio === a && x.mes === m + 1), v = r ? valM(r) : null;
        o += `<rect data-a="${a}" data-m="${m}" x="${L + cw * m + 1}" y="${Tp + ch * i + 1}" width="${cw - 2}" height="${ch - 2}" rx="4" fill="${v == null ? '#eee' : ramp(v / vmax)}" opacity="${mesOn(m + 1) ? 1 : 0.2}"/>`; }); });
    o += `<defs><linearGradient id="hmg"><stop offset="0" stop-color="${ramp(0)}"/><stop offset="1" stop-color="${ramp(1)}"/></linearGradient></defs><rect x="${L}" y="${H - 14}" width="120" height="8" rx="4" fill="url(#hmg)"/><text x="${L + 126}" y="${H - 7}" font-size="11" fill="#555">0 a ${fmt(vmax, 0)} mm/mes</text>`;
    svg.innerHTML = o;
    svg.onpointermove = e => { const c = e.target.closest('[data-a]'); if (!c) return tipEn(card, e, null); const r = MENS.find(x => x.anio === +c.dataset.a && x.mes === +c.dataset.m + 1), v = r ? valM(r) : null;
      tipEn(card, e, `<b>${MES[c.dataset.m]} ${c.dataset.a}</b><br>${v == null ? 'sin dato' : fmt(v) + ' mm'}<br><span style="opacity:.7">${NFUENTE[FL.fuente]}</span>`); };
    svg.onpointerleave = e => tipEn(card, e, null);
  }
  new ResizeObserver(draw).observe(card.querySelector('.fig')); reg(draw);
}
function clima() {
  const card = $('k4'); let g;
  const on = chips(card, [{n: 'Estación ESPOCH', c: C.espoch}, {n: 'ERA5-Land calibrado', c: C.era5l}], () => g());
  const sel = card.querySelector('[data-k=anio]'); [...new Set(MENS.filter(r => r.espoch != null).map(r => r.anio))].forEach(a => sel.insertAdjacentHTML('beforeend', `<option>${a}</option>`)); sel.onchange = () => { S.pop(); g(); };
  const prom = (m, f) => { const rs = MENS.filter(r => r.mes === m + 1 && enPer(r.anio) && f(r) != null); return rs.length ? rs.reduce((a, r) => a + f(r), 0) / rs.length : null; };
  g = grafico(card, {
    datos() { const s = [], op = MES.map((_, m) => mesOn(m + 1) ? 1 : 0.25), es = MES.map((_, m) => prom(m, r => r.espoch)), ca = MES.map((_, m) => prom(m, r => r.crudo * FACT));
      if (on(0)) s.push({tipo: 'bar', v: es, c: C.espoch, op}); if (on(1)) s.push({tipo: 'bar', v: ca, c: C.era5l, op});
      let anio = null; if (sel.value) { anio = MES.map((_, m) => { const r = MENS.find(x => x.anio == sel.value && x.mes === m + 1); return r ? r.espoch : null; }); s.push({tipo: 'linea', v: anio, c: C.ink}); }
      return {x: MES, series: s, unidad: 'mm por mes', bandas: [[1, 3, 'lluvias'], [9, 10, 'lluvias']], anio, es, ca}; },
    etiqueta: (i, a) => a ? MES[i][0] : MES[i],
    tip: (i, d) => `<b>${MES[i]}</b><br>ESPOCH: ${d.es[i] == null ? '—' : fmt(d.es[i]) + ' mm'}<br>ERA5-Land calibrado: ${d.ca[i] == null ? '—' : fmt(d.ca[i]) + ' mm'}` + (d.anio && d.anio[i] != null ? `<br>En ${sel.value}: ${fmt(d.anio[i])} mm` : '')
  });
}

// ================= QUÉ TAN FUERTE =================
function superficie() {
  const card = $('f1'), E = escena3D(card, [15, 15, 21]), est = seg(card, 'est', construir), on = chips(card, [{n: 'Lo que ve ERA5-Land', c: '#d33'}, {n: 'INAMHI en 1 h y 24 h', c: '#fff'}], construir);
  const IM = 200, ESC = 8, NU = 48, NV = 24, grupo = new THREE.Group(); E.sc.add(grupo);
  const uDe = t => Math.log(t / 5) / Math.log(1440 / 5), vDe = Tt => Math.log(Tt / 2) / Math.log(50), X = u => u * 16 - 8, Z = v => 5 - v * 10;
  const inten = (t, Tt) => { const c = D.idf_coeficientes[est()]; const f = c.find(r => t >= r.t[0] && t <= r.t[1]) || c.at(-1); return f.K * Tt ** f.m * t ** f.n; };
  let sup = null;
  function construir() {
    grupo.clear(); E.borrarEtiquetas();
    const g = new THREE.PlaneGeometry(16, 10, NU - 1, NV - 1); g.rotateX(-Math.PI / 2); const p = g.attributes.position, cols = [], col = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + 8) / 16, v = (5 - p.getZ(i)) / 10, t = 5 * (1440 / 5) ** u, Tt = 2 * 50 ** v, y = inten(t, Tt) / IM * ESC; p.setY(i, y);
      const k = Math.min(1, y / ESC); col.set(k < 0.5 ? ramp(k * 2, [233, 245, 251], [88, 180, 240]) : ramp((k - 0.5) * 2, [88, 180, 240], [200, 70, 58])); cols.push(col.r, col.g, col.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
    sup = new THREE.Mesh(g, new THREE.MeshPhongMaterial({vertexColors: true, side: THREE.DoubleSide, shininess: 30})); grupo.add(sup);
    grupo.add(new THREE.LineSegments(new THREE.WireframeGeometry(g), new THREE.LineBasicMaterial({color: '#24323d', transparent: true, opacity: 0.08})));
    const base = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.15, 10.4), new THREE.MeshLambertMaterial({color: '#e8dcc4'})); base.position.y = -0.1; grupo.add(base);
    const eje = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-8, 0, -5), new THREE.Vector3(-8, ESC, -5)]), new THREE.LineBasicMaterial({color: '#24323d'})); grupo.add(eje);
    [50, 100, 150, 200].forEach(v => E.etiqueta(v + ' mm/h', -8.9, v / IM * ESC, -5));
    [[5, '5 min'], [15, '15 min'], [60, '1 h'], [360, '6 h'], [1440, '24 h']].forEach(([t, l]) => E.etiqueta(l, X(uDe(t)), 0, 5.9));
    [2, 5, 10, 25, 50, 100].forEach(Tt => E.etiqueta('cada ' + Tt + ' años', 9.6, 0, Z(vDe(Tt))));
    const esf = (c, r) => new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), new THREE.MeshPhongMaterial({color: c, emissive: c === '#ffffff' ? '#666' : '#400'}));
    T.periodos_retorno.filter(r => r.duracion !== '3 h').forEach(r => { const t = r.duracion === '1 h' ? 60 : 1440, h = t / 60, x = X(uDe(t)), z = Z(vDe(r.T_anios));
      const ye = r.era5land_crudo_mm / h / IM * ESC, yi = inten(t, r.T_anios) / IM * ESC;
      if (on(0)) { const s = esf('#d33', 0.22); s.position.set(x, ye, z); grupo.add(s);
        grupo.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, ye, z), new THREE.Vector3(x, yi, z)]), new THREE.LineDashedMaterial({color: '#d33'}))); }
      if (on(1)) { const s = esf('#ffffff', 0.2); s.position.set(x, yi + 0.05, z); grupo.add(s); } });
    E.ctl.target.set(0, 2.5, 0);
  }
  E.frame = () => {};
  E.cv.addEventListener('pointermove', e => { if (!sup) return; const h = E.pick(e, sup); if (!h) return tipEn(card, e, null);
    const u = (h.point.x + 8) / 16, v = (5 - h.point.z) / 10, t = 5 * (1440 / 5) ** u, Tt = 2 * 50 ** v, i = inten(t, Tt);
    tipEn(card, e, `<b>Aguacero de ${t < 60 ? fmt(t, 0) + ' min' : fmt(t / 60) + ' h'}, cada ${fmt(Tt, 0)} años</b><br>${fmt(i)} mm por hora<br>${fmt(i * t / 60)} mm en total`); });
  E.cv.addEventListener('pointerleave', e => tipEn(card, e, null));
  construir();
}
function aguaceros() {
  const card = $('f2'); let g;
  const on = chips(card, [{n: 'INAMHI ESPOCH', c: C.espoch}, {n: 'INAMHI Aeropuerto', c: C.aero}, {n: 'ERA5-Land sin calibrar', c: C.gris}, {n: 'ERA5-Land calibrado', c: C.era5l}], () => g());
  const dur = seg(card, 'dur', () => g());
  g = grafico(card, {
    datos() { const r = T.periodos_retorno.filter(x => x.duracion === dur()), s = [];
      if (on(3)) s.push({tipo: 'banda', lo: r.map(x => x.ic90_bajo), hi: r.map(x => x.ic90_alto), c: C.era5l});
      if (on(0)) s.push({tipo: 'linea', v: r.map(x => x.inamhi_espoch_mm), c: C.espoch}); if (on(1)) s.push({tipo: 'linea', v: r.map(x => x.inamhi_aeropuerto_mm), c: C.aero});
      if (on(2)) s.push({tipo: 'linea', v: r.map(x => x.era5land_crudo_mm), c: C.gris, dash: 1}); if (on(3)) s.push({tipo: 'linea', v: r.map(x => x.era5land_cal_mm), c: C.era5l});
      return {x: r.map(x => x.T_anios), series: s, unidad: `mm en ${dur() === '1 h' ? '1 hora' : '24 horas'}`, r, ymax: dur() === '1 h' ? 44 : 72}; },
    etiqueta: (i, a) => (a ? '' : 'cada ') + [2, 5, 10, 25, 50][i] + ' años',
    tip: (i, d) => { const x = d.r[i]; return `<b>Aguacero de cada ${x.T_anios} años</b><br>INAMHI ESPOCH: ${fmt(x.inamhi_espoch_mm)} mm<br>INAMHI Aeropuerto: ${fmt(x.inamhi_aeropuerto_mm)} mm<br>ERA5-Land sin calibrar: ${fmt(x.era5land_crudo_mm)} mm<br>ERA5-Land calibrado: ${fmt(x.era5land_cal_mm)} mm`; }
  });
}
function curvasIDF() {
  const card = $('f3'), est = seg(card, 'est', () => g()), Ts = [2, 5, 10, 25, 50, 100], DUR = [5, 10, 15, 20, 30, 60, 120, 360, 1440];
  const g = grafico(card, {
    datos() { const r = T.idf_inamhi.filter(x => x.estacion === est()); return {x: DUR, r, unidad: 'mm por hora', series: Ts.map((Tt, k) => ({tipo: 'linea', v: DUR.map(t => (r.find(x => x.duracion_min === t && x.T_anios === Tt) || {}).intensidad_mm_h), c: ramp(k / 5, [150, 200, 235], [140, 30, 20]), w: 2.5}))}; },
    etiqueta: (i, a) => { const t = DUR[i]; return a && [10, 20, 120].includes(t) ? '' : t < 60 ? t + "'" : t / 60 + ' h'; },
    tip: (i, d) => `<b>Aguacero de ${DUR[i] < 60 ? DUR[i] + ' minutos' : DUR[i] / 60 + ' h'}</b><br>` + Ts.map(Tt => { const x = d.r.find(z => z.duracion_min === DUR[i] && z.T_anios === Tt); return `cada ${Tt} años: ${fmt(x.intensidad_mm_h)} mm/h (${fmt(x.lluvia_mm)} mm)`; }).join('<br>'),
    extra: (d, k) => Ts.map((Tt, j) => `<text x="${k.X(0) + 8}" y="${k.Y(d.series[j].v[0]) + 4}" font-size="10" font-weight="800" fill="${d.series[j].c}">${Tt} a</text>`).join('')
  });
}
function umbral() {
  const card = $('f4'), d = seg(card, 'd', () => { ajustar(); g(); }), r = card.querySelector('.ur'), uv = card.querySelector('.uv'), res = nota(card);
  const val = x => { const c = FL.fuente === 'crudo' ? 'crudo' : 'cal'; return x[`max${d()}h_mm_${c}`]; };
  function ajustar() { const vs = T.maximos_anuales.map(val); r.max = Math.ceil(Math.max(...vs) * 1.05); r.step = r.max > 20 ? 0.5 : 0.1; r.value = (r.max * 0.55).toFixed(1); }
  r.oninput = () => g(false);
  const g = grafico(card, {
    datos() { const rows = T.maximos_anuales.filter(x => enPer(x.anio)), u = +r.value, v = rows.map(val), k = v.filter(x => x >= u).length; uv.textContent = fmt(u) + ' mm';
      res.innerHTML = `<b>${k} de ${rows.length} años</b> superaron ${fmt(u)} mm en ${d() === '1' ? '1 hora' : '24 horas'}` + (k ? ` → en promedio, <b>una vez cada ${fmt(rows.length / k)} años</b>.` : '.') + (FL.fuente === 'espoch' ? ' (La estación no tiene datos por hora: se usa ERA5-Land calibrado.)' : '');
      return {x: rows.map(x => x.anio), rows, series: [{tipo: 'bar', v, colores: v.map(x => x >= u ? C.espoch : '#9FD4FF')}], lineasH: [[u, fmt(u) + ' mm', '#c0392b']], unidad: `mm (${FL.fuente === 'crudo' ? 'sin calibrar' : 'calibrado'})`}; },
    etiqueta: (i, a, dd) => dd.x[i] % (a ? 10 : 5) === 0 ? dd.x[i] : '',
    tip: (i, dd) => `<b>${dd.x[i]}</b><br>${fmt(dd.series[0].v[i])} mm`
  });
  ajustar();
  reg(() => { ajustar(); g(); });
}
function patios() {
  const card = $('f5'), dur = seg(card, 'dur', () => g());
  const g = grafico(card, {
    datos() { const r = T.escenarios_patios.filter(x => x.duracion === dur()); return {x: r.map(x => x.T_anios), r, unidad: 'cm de agua en los patios', lineasH: [[3, 'suela (3 cm)', '#9a5a2a'], [10, 'tobillo (10 cm)', '#9a5a2a']], ymax: 18,
      series: [{tipo: 'bar', v: r.map(x => x.cm_desague_0ls), c: C.aero}, {tipo: 'bar', v: r.map(x => x.cm_desague_5ls), c: C.espoch}, {tipo: 'bar', v: r.map(x => x.cm_desague_10ls), c: C.era5l}]}; },
    etiqueta: (i, a, d) => (a ? '' : 'cada ') + d.x[i] + ' años',
    tip: (i, d) => { const x = d.r[i]; return `<b>Aguacero de ${dur()}, cada ${x.T_anios} años</b><br>${fmt(x.lluvia_mm)} mm · llegan ${fmt(x.volumen_a_patios_m3)} m³<br><span style="color:#f0a37a">■</span> desagüe tapado: ${fmt(x.cm_desague_0ls)} cm<br><span style="color:#f2b26b">■</span> desagüe 5 L/s: ${fmt(x.cm_desague_5ls)} cm<br><span style="color:#8fb8e0">■</span> desagüe 10 L/s: ${fmt(x.cm_desague_10ls)} cm`; }
  });
  nota(card).innerHTML = '<span style="color:#8C2D04">■</span> desagüe tapado &nbsp; <span style="color:#D9822B">■</span> 5 L/s &nbsp; <span style="color:#1F5F99">■</span> 10 L/s';
}
function noviembre() {
  const card = $('f6'), nv = T.noviembre_2026_diario;
  grafico(card, {
    datos() { const k = FL.fuente !== 'crudo'; return {x: nv.map(r => +r.fecha.slice(-2)), series: [{tipo: 'bar', v: nv.map(r => k ? r.era5land_mm_cal : r.era5land_mm_crudo), colores: nv.map(r => { const d = +r.fecha.slice(-2); return d >= 17 && d <= 19 ? C.espoch : C.era5l; })}], unidad: `mm por día (${k ? 'calibrado' : 'sin calibrar'})`}; },
    etiqueta: (i, a) => (!a || i % 2 === 0) ? String(i + 1) : '',
    tip: i => { const r = nv[i], d = i + 1; return `<b>${d} de noviembre${d === 17 ? ' · granizada' : ''}</b><br>Sin calibrar: ${fmt(r.era5land_mm_crudo)} mm<br>Calibrado: ${fmt(r.era5land_mm_cal)} mm`; }
  });
}

// ================= AÑO A AÑO =================
function lineaAnimada() {
  const card = $('a1'); let cur = 0, rows = [];
  const NOTAS = [[1997, 'El Niño fuerte 97–98'], [2015, 'El Niño fuerte 15–16'], [2023, 'El Niño fuerte 23–24']];
  const g = grafico(card, {
    sinDibujo: true,
    datos() { rows = T.serie_anual.filter(r => enPer(r.anio)); const v = rows.map((r, i) => i <= cur ? valA(r) : null), todos = rows.map(valA).filter(x => x != null);
      return {x: rows.map(r => r.anio), series: [{tipo: 'linea', v, c: FL.fuente === 'espoch' ? C.espoch : C.era5l, w: 3.5}], unidad: `mm por año · ${NFUENTE[FL.fuente]}`, ymax: Math.max(...todos, 1) * 1.15, ymin: 0, todos}; },
    etiqueta: (i, a, d) => d.x[i] % (a ? 10 : 5) === 0 ? d.x[i] : '',
    tip: (i, d) => d.series[0].v[i] == null ? '' : `<b>${d.x[i]}</b><br>${fmt(d.series[0].v[i], 0)} mm`,
    extra(d, k) {
      let o = ''; const vals = rows.map(valA), conDato = vals.filter(x => x != null);
      const maxV = Math.max(...conDato), minV = Math.min(...conDato), notas = NOTAS.concat([[rows[vals.indexOf(maxV)]?.anio, 'el más lluvioso'], [rows[vals.indexOf(minV)]?.anio, 'el más seco']]);
      notas.forEach(([a, t], j) => { const i = d.x.indexOf(a); if (i < 0 || i > cur || vals[i] == null) return; const x = k.X(i), y = k.Y(vals[i]), arriba = j % 2 === 0 || t === 'el más lluvioso';
        o += `<circle cx="${x}" cy="${y}" r="7" fill="none" stroke="${t.startsWith('El') ? C.espoch : '#24323d'}" stroke-width="2.5"/><text x="${Math.min(k.W - 70, Math.max(60, x))}" y="${arriba ? y - 14 : y + 22}" text-anchor="middle" font-size="12" font-weight="800" fill="${t.startsWith('El') ? '#a05a10' : '#24323d'}" stroke="#fff" stroke-width="4" paint-order="stroke">${a} · ${t}</text>`; });
      const i = Math.min(cur, rows.length - 1); if (rows[i] && vals[i] != null) o += `<text x="${k.L + 10}" y="${k.Tp + 34}" font-size="34" font-weight="700" font-family="Fredoka" fill="#24323d">${rows[i].anio}</text><text x="${k.L + 10}" y="${k.Tp + 54}" font-size="14" fill="#555">${fmt(vals[i], 0)} mm</text>`;
      return o; }
  });
  const pl = reproductor(card, {ms: 380, alPaso(i, sonar) { cur = i; if (sonar && i % 2 === 0) S.pop(); pl.label(rows[i] ? rows[i].anio : ''); g(false); }});
  reg(() => { rows = T.serie_anual.filter(r => enPer(r.anio)); pl.reset(rows.length); });
  rows = T.serie_anual.filter(r => enPer(r.anio)); pl.reset(rows.length);
}
function anomalias() {
  const card = $('a2'), o = seg(card, 'o', () => g());
  const g = grafico(card, {
    datos() { let rows = T.serie_anual.filter(r => enPer(r.anio) && valA(r) != null); const prom = rows.reduce((a, r) => a + valA(r), 0) / Math.max(1, rows.length);
      rows = rows.map(r => ({...r, an: valA(r) - prom})); [...rows].sort((a, b) => b.an - a.an).forEach((r, i) => r.rank = i + 1); if (o() === 'r') rows.sort((a, b) => a.rank - b.rank);
      return {x: rows.map(r => r.anio), rows, prom, unidad: `mm sobre o bajo el promedio (${fmt(prom, 0)} mm)`, series: [{tipo: 'bar', v: rows.map(r => r.an), colores: rows.map(r => r.an >= 0 ? C.era5l : C.seco)}]}; },
    etiqueta: (i, a, d) => o() === 'r' ? (i < 3 || i >= d.x.length - 3 ? "'" + String(d.x[i]).slice(2) : '') : (d.x[i] % (a ? 10 : 5) === 0 ? d.x[i] : ''),
    tip: (i, d) => { const r = d.rows[i]; return `<b>${r.anio}</b> · puesto ${r.rank} de ${d.rows.length}<br>${fmt(valA(r), 0)} mm (${r.an >= 0 ? '+' : ''}${fmt(r.an, 0)} mm)`; }
  });
  nota(card).innerHTML = `<span style="color:${C.era5l}">■</span> más lluvioso que el promedio &nbsp; <span style="color:${C.seco}">■</span> más seco`;
}
function maximos() {
  const card = $('a3'), d = seg(card, 'd', () => g()), res = nota(card);
  const g = grafico(card, {
    datos() { const rows = T.maximos_anuales.filter(r => enPer(r.anio)), c = FL.fuente === 'crudo' ? 'crudo' : 'cal', v = rows.map(r => r[`max${d()}h_mm_${c}`]), xs = rows.map(r => r.anio);
      const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = v.reduce((a, b) => a + b, 0) / v.length, b1 = xs.reduce((a, x, i) => a + (x - mx) * (v[i] - my), 0) / (xs.reduce((a, x) => a + (x - mx) ** 2, 0) || 1);
      res.innerHTML = `Tendencia: <b>${b1 >= 0 ? '+' : ''}${fmt(b1 * 10, 2)} mm por década</b>, muy chica frente a lo que varía de un año a otro.` + (FL.fuente === 'espoch' ? ' (La estación no tiene datos por hora: se usa ERA5-Land calibrado.)' : '');
      return {x: xs, rows, series: [{tipo: 'bar', v, c: '#9FD4FF'}, {tipo: 'linea', v: xs.map(x => my + b1 * (x - mx)), c: C.ink, dash: 1, puntos: false, w: 2}], unidad: `mm en ${d()} h (${c === 'cal' ? 'calibrado' : 'sin calibrar'})`}; },
    etiqueta: (i, a, dd) => dd.x[i] % (a ? 10 : 5) === 0 ? dd.x[i] : '',
    tip: (i, dd) => { const r = dd.rows[i]; return `<b>${r.anio}</b><br>${fmt(dd.series[0].v[i])} mm en ${d()} h` + (d() === '1' ? `<br>${r.fecha_max1h}` : d() === '24' ? `<br>terminó ${r.fin_max24h}` : ''); }
  });
}
function nino() {
  const card = $('a4'), t = T.temporadas_el_nino.map(r => ({...r})), orden = seg(card, 'o', () => g());
  [...t].sort((a, b) => b.lluvia_nov_may_mm_cal - a.lluvia_nov_may_mm_cal).forEach((r, i) => r.rank = i + 1);
  let vista = t;
  const g = grafico(card, {
    datos() { const base = t.filter(r => enPer(+r.temporada.slice(0, 4))), prom = base.filter(r => r.el_nino_fuerte !== 'si').reduce((a, r, _, A) => a + r.lluvia_nov_may_mm_cal / A.length, 0);
      vista = orden() === 'r' ? [...base].sort((a, b) => a.rank - b.rank) : base;
      return {x: vista.map(r => r.temporada), series: [{tipo: 'bar', v: vista.map(r => r.lluvia_nov_may_mm_cal), colores: vista.map(r => r.el_nino_fuerte === 'si' ? C.espoch : C.era5l)}], unidad: 'mm de noviembre a mayo (calibrado)', lineasH: [[prom, 'promedio sin El Niño fuerte']]}; },
    etiqueta: (i, a) => { const s = vista[i].temporada; return orden() === 'r' ? (vista[i].el_nino_fuerte === 'si' ? "'" + s.slice(2, 4) : '') : ((+s.slice(0, 4)) % (a ? 10 : 5) === 0 ? s.slice(0, 4) : ''); },
    tip: i => { const r = vista[i]; return `<b>${r.temporada.replace('-', '–')}${r.el_nino_fuerte === 'si' ? ' · El Niño fuerte' : ''}</b><br>${fmt(r.lluvia_nov_may_mm_cal, 0)} mm · puesto ${r.rank} de ${t.length}<br>días con 20 mm o más: ${r.dias_mayor_20mm_crudo}` + (r.espoch_mm != null ? `<br>Estación ESPOCH: ${fmt(r.espoch_mm, 0)} mm` : ''); }
  });
}
function comparar() {
  const card = $('a5'), sa = card.querySelector('[data-k=ya]'), sb = card.querySelector('[data-k=yb]'), res = card.querySelector('.res2');
  const anios = [...new Set(MENS.map(r => r.anio))].sort();
  anios.forEach(a => { sa.insertAdjacentHTML('beforeend', `<option>${a}</option>`); sb.insertAdjacentHTML('beforeend', `<option>${a}</option>`); });
  sa.value = anios.includes(2016) ? 2016 : anios[0]; sb.value = anios.includes(2025) ? 2025 : anios.at(-1);
  const serie = a => MES.map((_, m) => { const r = MENS.find(x => x.anio == a && x.mes === m + 1); return r ? valM(r) : null; });
  const g = grafico(card, {
    datos() { const A = serie(sa.value), Bv = serie(sb.value), op = MES.map((_, m) => mesOn(m + 1) ? 1 : 0.25), suma = v => v.reduce((s, x, m) => s + (x != null && mesOn(m + 1) ? x : 0), 0);
      const ta = suma(A), tb = suma(Bv); let dm = -1, dv = 0; MES.forEach((_, m) => { if (A[m] != null && Bv[m] != null && mesOn(m + 1) && Math.abs(Bv[m] - A[m]) > Math.abs(dv)) { dv = Bv[m] - A[m]; dm = m; } });
      res.innerHTML = `<b style="color:#8fb3d6">■ ${sa.value}</b>: ${fmt(ta, 0)} mm · <b style="color:${C.era5l}">■ ${sb.value}</b>: ${fmt(tb, 0)} mm → ${sb.value} tuvo <b>${fmt(Math.abs(tb - ta), 0)} mm ${tb >= ta ? 'más' : 'menos'}</b>` + (dm >= 0 ? `. La mayor diferencia fue en ${MES[dm].toLowerCase()} (${dv >= 0 ? '+' : ''}${fmt(dv, 0)} mm).` : '.') + (FL.fuente === 'espoch' && (A.every(x => x == null) || Bv.every(x => x == null)) ? ' La estación no tiene datos de 2022.' : '');
      return {x: MES, A, Bv, series: [{tipo: 'bar', v: A, c: '#9FD4FF', op}, {tipo: 'bar', v: Bv, c: C.era5l, op}], unidad: `mm por mes · ${NFUENTE[FL.fuente]}`}; },
    etiqueta: (i, a) => a ? MES[i][0] : MES[i],
    tip: (i, d) => `<b>${MES[i]}</b><br>${sa.value}: ${d.A[i] == null ? '—' : fmt(d.A[i]) + ' mm'}<br>${sb.value}: ${d.Bv[i] == null ? '—' : fmt(d.Bv[i]) + ' mm'}`
  });
  sa.onchange = sb.onchange = () => { S.pop(); g(); };
}

// ================= ERA5 FRENTE A LA ESTACIÓN =================
function calibrar() {
  const card = $('e1'), svg = card.querySelector('svg'), r = $('g5r'), best = FACT; let logrado = false;
  function draw() {
    const W = svg.clientWidth, H = svg.clientHeight; if (W < 20) return;
    const pts = MENS.filter(x => x.espoch != null && x.crudo != null && enPer(x.anio)), L = 44, R = 10, Tp = 14, B = 30, f = +r.value, xm = 520, ym = 180, X = v => L + (W - L - R) * v / xm, Y = v => Tp + (H - Tp - B) * (1 - v / ym);
    const err = Math.sqrt(pts.reduce((a, p) => a + (p.crudo * f - p.espoch) ** 2, 0) / Math.max(1, pts.length));
    let o = ''; for (let v = 0; v <= ym; v += 50) o += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#EEF1F7"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="#777">${v}</text>`;
    for (let v = 0; v <= xm; v += 100) o += `<text x="${X(v)}" y="${H - B + 16}" text-anchor="middle" font-size="11" fill="#555">${v}</text>`;
    o += `<text x="${L}" y="${Tp - 3}" font-size="11" fill="#777">estación ESPOCH (mm/mes)</text><text x="${W - R}" y="${H - 2}" text-anchor="end" font-size="11" fill="#777">ERA5-Land sin calibrar (mm/mes)</text>`;
    pts.forEach((p, i) => o += `<circle data-i="${i}" cx="${X(p.crudo)}" cy="${Y(p.espoch)}" r="4.5" fill="${mesOn(p.mes) ? C.era5l : '#bbb'}" opacity=".55"/>`);
    const xe = Math.min(xm, ym / f); o += `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(xe)}" y2="${Y(xe * f)}" stroke="${C.espoch}" stroke-width="3.5" stroke-linecap="round"/>`;
    svg.innerHTML = o; $('g5v').textContent = fmt(f, 3);
    const cerca = Math.abs(f - best) < 0.012;
    $('g5m').innerHTML = `Con tu factor, el error medio es <b>${fmt(err)} mm por mes</b> (${pts.length} meses). ` + (cerca ? `<b style="color:#3c7a00">¡Lo encontraste! El equipo usó ${fmt(best, 3)}: en la ESPOCH llueve unas 0,23 veces lo que da ERA5-Land.</b>` : 'Busca el factor que deja el error más chico.');
    if (cerca && !logrado) { logrado = true; S.iniciar(); S.bien(); } if (!cerca) logrado = false;
    svg.onpointermove = e => { const c = e.target.closest('circle[data-i]'); if (!c) return tipEn(card, e, null); const p = pts[c.dataset.i]; tipEn(card, e, `<b>${MES[p.mes - 1]} ${p.anio}</b><br>ESPOCH: ${fmt(p.espoch)} mm<br>ERA5-Land: ${fmt(p.crudo)} mm`); };
    svg.onpointerleave = e => tipEn(card, e, null);
  }
  r.oninput = draw; new ResizeObserver(draw).observe(card.querySelector('.fig')); reg(draw);
}
function serieMensual() {
  const card = $('e2'); let g; const on = chips(card, [{n: 'Estación ESPOCH', c: C.espoch}, {n: 'ERA5-Land calibrado', c: C.era5l}], () => g());
  g = grafico(card, {
    datos() { const rows = T.espoch_vs_era5_mensual.filter(r => enPer(r.anio)), s = [];
      if (on(1)) s.push({tipo: 'linea', v: rows.map(r => r.era5land_mm * FACT), c: C.era5l, w: 2}); if (on(0)) s.push({tipo: 'linea', v: rows.map(r => r.espoch_mm), c: C.espoch, w: 2});
      return {x: rows.map(r => r.anio + '-' + r.mes), rows, series: s, unidad: 'mm por mes', ymax: 200}; },
    etiqueta: (i, a, d) => d.rows[i].mes === 1 && (!a || d.rows[i].anio % 2 === 0) ? d.rows[i].anio : '',
    tip: (i, d) => { const r = d.rows[i]; return `<b>${MES[r.mes - 1]} ${r.anio}</b><br>ESPOCH: ${r.espoch_mm == null ? 'sin dato' : fmt(r.espoch_mm) + ' mm'}<br>ERA5-Land calibrado: ${fmt(r.era5land_mm * FACT)} mm`; }
  });
}
function anualEst() {
  const card = $('e3');
  grafico(card, {
    datos() { const rows = T.espoch_vs_era5_anual.filter(r => enPer(r.anio)); return {x: rows.map(r => r.anio), rows, unidad: 'mm por año', series: [{tipo: 'bar', v: rows.map(r => r.espoch_mm), c: C.espoch}, {tipo: 'bar', v: rows.map(r => r.era5land_cal_mm), c: C.era5l}]}; },
    etiqueta: (i, a, d) => a ? "'" + String(d.x[i]).slice(2) : d.x[i],
    tip: (i, d) => { const r = d.rows[i]; return `<b>${r.anio}</b><br>ESPOCH: ${fmt(r.espoch_mm, 0)} mm<br>ERA5-Land calibrado: ${fmt(r.era5land_cal_mm, 0)} mm<br>ERA5-Land sin calibrar: ${fmt(r.era5land_mm, 0)} mm<br>la estación midió ${fmt(r.razon_espoch_era5land, 3)} veces ERA5-Land`; }
  });
  nota(card).innerHTML = `<span style="color:${C.espoch}">■</span> Estación ESPOCH &nbsp; <span style="color:${C.era5l}">■</span> ERA5-Land calibrado`;
}
function factorMes() {
  const card = $('e4'), fm = T.factor_por_mes;
  grafico(card, {
    datos: () => ({x: MES, series: [{tipo: 'bar', v: fm.map(r => r.factor), colores: fm.map((_, m) => LLUV.includes(m + 1) ? C.era5l : '#9FD4FF')}], lineasH: [[FACT, 'factor general ' + fmt(FACT, 3)]], unidad: 'estación ÷ ERA5-Land', ymax: 0.4}),
    etiqueta: (i, a) => a ? MES[i][0] : MES[i],
    tip: i => { const r = fm[i]; return `<b>${MES[i]}</b><br>factor ${fmt(r.factor, 3)}<br>correlación ${fmt(r.correlacion, 2)}<br>ESPOCH ${fmt(r.espoch_media_mm)} mm · ERA5-Land ${fmt(r.era5land_media_mm)} mm`; }
  });
}
function temperatura() {
  const card = $('e5'), fm = T.factor_por_mes; let g; const on = chips(card, [{n: 'Estación ESPOCH', c: C.espoch}, {n: 'ERA5-Land', c: C.era5l}, {n: 'ERA5', c: C.era5}], () => g());
  g = grafico(card, {
    datos() { const s = []; if (on(0)) s.push({tipo: 'linea', v: fm.map(r => r.espoch_temp_C), c: C.espoch}); if (on(1)) s.push({tipo: 'linea', v: fm.map(r => r.era5land_temp_C), c: C.era5l}); if (on(2)) s.push({tipo: 'linea', v: fm.map(r => r.era5_temp_C), c: C.era5});
      return {x: MES, series: s, unidad: '°C', ymin: 6, ymax: 16}; },
    etiqueta: (i, a) => a ? MES[i][0] : MES[i],
    tip: i => { const r = fm[i]; return `<b>${MES[i]}</b><br>ESPOCH ${fmt(r.espoch_temp_C)} °C<br>ERA5-Land ${fmt(r.era5land_temp_C)} °C<br>ERA5 ${fmt(r.era5_temp_C)} °C`; }
  });
}

// ================= filtros y pestañas =================
function controles() {
  const y0 = $('fy0'), y1 = $('fy1');
  const aplicar = () => { draws.forEach(f => { try { f(true); } catch (e) { console.error(e); } }); };
  const per = () => { if (+y0.value > +y1.value) { if (document.activeElement === y0) y0.value = y1.value; else y1.value = y0.value; } FL.y0 = +y0.value; FL.y1 = +y1.value; $('fyl').textContent = FL.y0 + ' – ' + FL.y1; };
  let tmo; [y0, y1].forEach(i => i.oninput = () => { per(); clearTimeout(tmo); tmo = setTimeout(aplicar, 120); });
  const sg = (id, k) => $(id).querySelectorAll('button').forEach(b => b.onclick = () => { S.iniciar(); S.pop(); $(id).querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); FL[k] = b.dataset.v; aplicar(); });
  sg('ffu', 'fuente'); sg('fte', 'temp');
  $('freset').onclick = () => { y0.value = 1990; y1.value = 2025; per(); [['ffu', 'cal'], ['fte', 'todo']].forEach(([id, v]) => $(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v))); FL.fuente = 'cal'; FL.temp = 'todo'; S.pop(); aplicar(); };
  per();
  document.querySelectorAll('.tabs [role=tab]').forEach(b => b.onclick = () => { S.iniciar(); S.pop();
    document.querySelectorAll('.tabs [role=tab]').forEach(x => x.setAttribute('aria-selected', x === b));
    document.querySelectorAll('#datos .panel').forEach(p => p.hidden = p.dataset.p !== b.dataset.t); });
}

function init(datos) {
  D = datos; T = D.tablas; FACT = D.calibracion.factor;
  // mes a mes: si existe la serie completa de ERA5 (paso 2 del análisis), se usa 1990–2026; si no, 2012–2025
  const est = new Map(T.espoch_vs_era5_mensual.map(r => [r.anio + '-' + r.mes, r]));
  if (T.mensual_era5) MENS = T.mensual_era5.filter(r => r.anio >= 1990 && r.anio <= 2025).map(r => ({anio: r.anio, mes: r.mes, crudo: r.era5land_mm, espoch: (est.get(r.anio + '-' + r.mes) || {}).espoch_mm ?? null}));
  else MENS = T.espoch_vs_era5_mensual.map(r => ({anio: r.anio, mes: r.mes, crudo: r.era5land_mm, espoch: r.espoch_mm}));
  controles();
  [ciudad3D, calendario, heatmap, clima, superficie, aguaceros, curvasIDF, umbral, patios, noviembre, lineaAnimada, anomalias, maximos, nino, comparar, calibrar, serieMensual, anualEst, factorMes, temperatura]
    .forEach(f => { try { f(); } catch (e) { console.error(f.name, e); } });
}
return {init};
})();
