/* Brim: el juego 3D. Números reales: INAMHI (ESPOCH, M1036) y medidas del colegio. */
{
// ================== DATOS ==================
const TECHO = 2583.64, PATIOS = 530, PATIO_UNO = PATIOS / 2, PISO = 0.6;
const IDF = [{t0: 5, t1: 30, K: 156.38, m: 0.2102, n: -0.4735}, {t0: 30, t1: 120, K: 541.519, m: 0.2061, n: -0.8382}, {t0: 120, t1: 1440, K: 708.125, m: 0.1841, n: -0.8822}];
const lluviaMM = (t, T) => { const f = IDF.find(r => t >= r.t0 && t <= r.t1); return f.K * T ** f.m * t ** f.n * t / 60; };
window.lluviaMM = lluviaMM;
const TS = [2, 5, 10, 25, 50, 100];
const ERA5_CRUDO = {60: {2: 4.6, 5: 5.9, 10: 6.7, 25: 7.8, 50: 8.7}, 1440: {2: 38.1, 5: 46.7, 10: 52.4, 25: 59.5, 50: 64.8}};
const fmt = (x, d = 1) => x.toLocaleString('es-EC', {minimumFractionDigits: d, maximumFractionDigits: d});
const NIVELES = [
  {nombre: 'Nivel 1: aguacero de cada 2 años', T: 2, prep: 25, fact: {h: 'Dos temporadas de lluvia', p: 'En Riobamba llueve más de febrero a abril y de octubre a noviembre: juntas traen el 55 % del agua del año. Antes de esos meses, revisa techos y desagües.', s: 'Estación ESPOCH, 2012–2025'}},
  {nombre: 'Nivel 2: aguacero de cada 10 años', T: 10, prep: 21, fact: {h: 'Lo que ERA5 no ve', p: 'En un aguacero de 1 hora la estación ESPOCH registra 28 mm, pero ERA5-Land, con celdas de 9 km, apenas unos 7 mm. ERA5 sirve para saber cuándo llueve, no con qué fuerza.', s: 'INAMHI y C3S ERA5-Land'}},
  {nombre: 'Nivel 3: aguacero de cada 50 años', T: 50, prep: 17, rayos: true, fact: {h: 'El Niño no trajo más lluvia', p: 'Las temporadas de El Niño fuerte (1997–98, 2015–16 y 2023–24) quedaron en los puestos 20, 28 y 17 de 35 en lluvia. En Riobamba no fueron las más lluviosas.', s: 'ERA5-Land calibrado y estación ESPOCH'}},
  {nombre: 'Jefe final: la granizada', T: 10, prep: 19, granizo: true, rayos: true, fact: {h: '17 de noviembre de 2026', p: 'Una lluvia con granizo colapsó los sumideros de Riobamba: al menos 12 sectores inundados. Los alrededores del colegio fueron uno de los puntos con agua acumulada.', s: 'El Comercio, Primicias, El Universo, ECU 911'}}
];
let prog = {nivel: 0, cartas: [], xp: 0, estrellas: {}};
try { prog = Object.assign(prog, JSON.parse(localStorage.getItem('gda_progreso') || '{}')); } catch (e) {}
const guardar = () => { try { localStorage.setItem('gda_progreso', JSON.stringify(prog)); } catch (e) {} };
const $ = id => document.getElementById(id);
const game = $('game');

// ================== DON PLUVIO ==================
const CARAS = {
  feliz:      {cejas: 'M30 43q6-3 12 0M46 43q6-3 12 0', boca: 'M38 71q6 5 12 0', brazos: 'M24 62l-9 12M64 62l9 12'},
  celebra:    {cejas: 'M30 40q6-4 12 0M46 40q6-4 12 0', boca: 'M35 69q9 12 18 0z', brazos: 'M24 58l-11-14M64 58l11-14', ojosF: 1, anim: 'salta'},
  preocupado: {cejas: 'M30 46l12-4M58 46l-12-4', boca: 'M37 73q2.5-3 5 0t5 0t5 0', brazos: 'M24 62l-6 12M64 62l6 12', sudor: 1},
  nervioso:   {cejas: 'M30 46l12-4M58 46l-12-4', boca: 'M37 73q2.5-3 5 0t5 0t5 0', brazos: 'M24 62l-12 4M64 62l12 4', sudor: 1, anim: 'tiembla'},
  enojado:    {cejas: 'M30 40l12 6M58 40l-12 6', boca: 'M37 75q7-5 14 0', brazos: 'M24 62l-12 0M64 62l12 0', cachetes: 1, humo: 1, anim: 'tiembla'},
  triste:     {cejas: 'M30 46l12-4M58 46l-12-4', boca: 'M38 75q6-5 12 0', brazos: 'M24 62l-5 13M64 62l5 13', lagrima: 1, mira: 2},
  sorpresa:   {cejas: 'M30 38q6-4 12 0M46 38q6-4 12 0', boca: 'M44 68a3.5 4.5 0 1 0 .1 0z', brazos: 'M24 60l-12-8M64 60l12-8'}
};
function cara(n) {
  const c = CARAS[n] || CARAS.feliz, pv = $('pv');
  $('cejas').setAttribute('d', c.cejas); $('boca').setAttribute('d', c.boca); $('brazos').setAttribute('d', c.brazos);
  $('boca').setAttribute('fill', c.boca.endsWith('z') ? '#7a2b16' : 'none');
  $('ojos').style.opacity = c.ojosF ? 0 : 1; $('ojosF').style.opacity = c.ojosF ? 1 : 0;
  ['sudor', 'lagrima', 'cachetes', 'humo'].forEach(k => $(k).style.opacity = c[k] ? 1 : 0);
  const dy = c.mira || 0; $('pL').setAttribute('cy', 53 + dy); $('pR').setAttribute('cy', 53 + dy);
  pv.classList.remove('salta', 'tiembla'); void pv.offsetWidth; if (c.anim) pv.classList.add(c.anim);
}
let typing = null, dSeq = 0, dAuto = null;
function callar() { clearInterval(typing); typing = null; clearTimeout(dAuto); $('pluvio').style.display = 'none'; $('pv').classList.remove('habla'); }
function decir(h, p, botones = [], c = 'feliz', fijo = false) {
  const seq = ++dSeq; clearTimeout(dAuto); $('sayX').style.display = fijo ? 'none' : '';
  cara(c); $('sayH').textContent = h; const el = $('sayP'), b = $('btns'); b.innerHTML = ''; $('pluvio').style.display = 'flex';
  clearInterval(typing); let i = 0; el.textContent = ''; $('pv').classList.add('habla');
  const mostrar = () => {
    botones.forEach(([t, fn, cls]) => { const e = document.createElement('button'); e.className = 'btn ' + (cls || ''); e.textContent = t;
      e.onclick = ev => { ev.stopPropagation(); Sonido.iniciar(); Sonido.pop(); fn(); if (dSeq === seq) callar(); }; b.appendChild(e); });
    // Sin botones: se cierra solo después de dar tiempo para leer
    if (!botones.length) dAuto = setTimeout(() => { if (dSeq === seq) callar(); }, Math.max(4500, p.length * 60));
  };
  const fin = () => { clearInterval(typing); typing = null; el.textContent = p; $('pv').classList.remove('habla'); mostrar(); };
  typing = setInterval(() => { i += 2; el.textContent = p.slice(0, i); if (i % 6 === 0) Sonido.blip(); if (i >= p.length) fin(); }, 26);
  $('pluvio').onclick = () => { if (typing) fin(); else if (!botones.length) callar(); };
}
$('sayX').onclick = ev => { ev.stopPropagation(); Sonido.pop(); callar(); };

// ================== ESCENA ==================
const renderer = new THREE.WebGLRenderer({antialias: true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
game.prepend(renderer.domElement);
const scene = new THREE.Scene();
const cielo = new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, uniforms: {
  arriba: {value: new THREE.Color('#5fb6ea')}, abajo: {value: new THREE.Color('#d7f0fb')}, arribaT: {value: new THREE.Color('#3b4651')}, abajoT: {value: new THREE.Color('#8a959e')}, t: {value: 0}, flash: {value: 0}},
  vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: 'uniform vec3 arriba,abajo,arribaT,abajoT; uniform float t,flash; varying vec3 p; void main(){ float h = clamp(p.y*1.6+.15,0.,1.); vec3 c = mix(mix(abajo,arriba,h), mix(abajoT,arribaT,h), t); gl_FragColor = vec4(c + flash*vec3(.55,.55,.6),1.); }'});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(900, 24, 12), cielo));
scene.fog = new THREE.Fog('#cfe9f6', 300, 700);
const camera = new THREE.PerspectiveCamera(42, 1, 1, 2000);
camera.position.set(85, 75, 115); if (innerWidth / innerHeight < 0.8) camera.position.multiplyScalar(1.7);
const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.target.set(0, 4, 4); controls.enableDamping = true; controls.maxPolarAngle = 1.38;
controls.minDistance = 22; controls.maxDistance = 280; controls.autoRotate = true; controls.autoRotateSpeed = 0.35;
const hemi = new THREE.HemisphereLight('#fff6e0', '#6f8f5a', 0.75); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff1d6', 0.95);
sun.position.set(70, 120, 60); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {left: -90, right: 90, top: 90, bottom: -90, near: 10, far: 400}); sun.shadow.bias = -0.0005;
scene.add(sun);

const mats = {};
const mat = (c, o = {}) => mats[c + JSON.stringify(o)] ||= new THREE.MeshLambertMaterial(Object.assign({color: c, flatShading: true}, o));
const techoMat = new THREE.MeshPhongMaterial({color: '#c8463a', flatShading: true, side: THREE.DoubleSide, shininess: 10, specular: '#111'});
const techo2Mat = new THREE.MeshPhongMaterial({color: '#b83d32', flatShading: true, side: THREE.DoubleSide, shininess: 10, specular: '#111'});
function box(x0, x1, z0, z1, y0, h, c, sombra = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, h, z1 - z0), typeof c === 'string' ? mat(c) : c);
  m.position.set((x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2); m.castShadow = sombra; m.receiveShadow = true; scene.add(m); return m;
}
function tri(pts, m) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.computeVertexNormals();
  const me = new THREE.Mesh(g, typeof m === 'string' ? mat(m, {side: THREE.DoubleSide}) : m); me.castShadow = true; me.receiveShadow = true; scene.add(me); return me;
}
function hip(x0, x1, z0, z1, y, h, m = techoMat) {
  const alongX = (x1 - x0) >= (z1 - z0), half = Math.min(x1 - x0, z1 - z0) / 2;
  const A = [x0, y, z0], B = [x1, y, z0], C = [x1, y, z1], D = [x0, y, z1];
  if (alongX) { const R1 = [x0 + half, y + h, (z0 + z1) / 2], R2 = [x1 - half, y + h, (z0 + z1) / 2]; return tri([A, R1, R2, A, R2, B, D, C, R2, D, R2, R1, A, D, R1, B, R2, C], m); }
  const R1 = [(x0 + x1) / 2, y + h, z0 + half], R2 = [(x0 + x1) / 2, y + h, z1 - half];
  return tri([A, B, R1, D, R2, C, A, R1, R2, A, R2, D, B, C, R2, B, R2, R1], m);
}
const o3 = new THREE.Object3D();
function figura(color, piel = '#c68e5f') {
  const g = new THREE.Group(); const cu = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.05, 7), mat(color)); cu.position.y = 0.55;
  const ca = new THREE.Mesh(new THREE.SphereGeometry(0.27, 7, 5), mat(piel)); ca.position.y = 1.32; g.add(cu, ca); g.traverse(m => m.castShadow = true); return g;
}

// --- isla-diorama y entorno ---
box(-70, 70, -58, 74, -6, 6, '#8a5a36', false); box(-70, 70, -58, 74, -6.2, 1.2, '#6e4527', false);
box(-70, 70, -58, 74, -0.4, 0.4, '#7cc36b', false);
box(-52, 52, -46, 29, -0.05, 0.1, '#7d8790', false);
for (let x = -48; x < 50; x += 6) box(x, x + 3, 27.3, 27.7, 0.06, 0.02, '#f4f1e8', false);
box(-41, 41, -38, 26, 0, 0.18, '#d8d0c0', false);
box(-42, 42, 33, 66, 0, 0.12, '#86c96f', false);
box(-2, 2, 33, 66, 0.1, 0.05, '#e6d6b0', false); box(-42, 42, 47.5, 51.5, 0.1, 0.05, '#e6d6b0', false);
const fuente = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.6, 0.9, 10), mat('#d9cdb5')); fuente.position.set(0, 0.5, 49.5); fuente.receiveShadow = true; scene.add(fuente);
const fAgua = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, 0.2, 10), new THREE.MeshPhongMaterial({color: '#58b4f0', shininess: 80})); fAgua.position.set(0, 0.95, 49.5); scene.add(fAgua);
const fCol = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 4, 8), mat('#cfc4ad')); fCol.position.set(0, 2.8, 49.5); fCol.castShadow = true; scene.add(fCol);
const hojas = ['#4f9d4a', '#5fb357', '#3f8a46', '#77bf5a'];
const arboles = [];
function arbol(x, z, s = 1) {
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.35 * s, 0.5 * s, 2.6 * s, 6), mat('#7a5230')); t.position.set(x, 1.3 * s, z); t.castShadow = true; scene.add(t);
  const pino = Math.random() < 0.3, g = pino ? new THREE.ConeGeometry(2.4 * s, 6 * s, 7) : new THREE.IcosahedronGeometry(2.6 * s, 0);
  const f = new THREE.Mesh(g, mat(hojas[Math.floor(Math.random() * 4)])); f.position.set(x, (pino ? 5.4 : 4.6) * s, z); f.rotation.y = Math.random() * 3; f.castShadow = true; scene.add(f);
  arboles.push({f, fase: Math.random() * 6});
}
for (let i = 0; i < 28; i++) { const x = -38 + Math.random() * 76, z = 35 + Math.random() * 29; if (Math.abs(x) > 4 && Math.abs(z - 49.5) > 4.5 && Math.hypot(x, z - 49.5) > 8) arbol(x, z, 0.8 + Math.random() * 0.4); }
[[-62, -50], [-62, 0], [-62, 40], [62, -50], [62, -10], [62, 40], [-30, -52], [30, -52], [0, 70], [-50, 70], [50, 70], [-62, 62], [62, 62]].forEach(([x, z]) => arbol(x, z, 1 + Math.random() * 0.3));
for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 0.7), mat('#8a5a36')); b.position.set(-30 + i * 8.5, 0.5, i % 2 ? 46 : 53); b.castShadow = true; scene.add(b); }
const focos = [];
[[-41, 31], [-20, 31], [20, 31], [41, 31], [-41, 66], [41, 66], [-41, 49], [41, 49]].forEach(([x, z]) => {
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 4.5, 6), mat('#3c464e')); p.position.set(x, 2.25, z); p.castShadow = true; scene.add(p);
  const l = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), new THREE.MeshBasicMaterial({color: '#fff3c4'})); l.position.set(x, 4.7, z); scene.add(l); focos.push(l);
});
const paseantes = [];
for (let i = 0; i < 7; i++) { const g = figura(['#7a4fa0', '#2a9d8f', '#e76f51', '#264653', '#f4a261', '#c0392b', '#3d5a80'][i]); const r = 10 + Math.random() * 20; g.position.set(0, 0.12, 49.5); scene.add(g); paseantes.push({g, r, a: Math.random() * 6, v: (Math.random() < 0.5 ? -1 : 1) * (0.05 + Math.random() * 0.05)}); }
const volcan = new THREE.Mesh(new THREE.ConeGeometry(160, 120, 9), mat('#7f8f8a')); volcan.position.set(-190, 50, -420); scene.add(volcan);
const nieve = new THREE.Mesh(new THREE.ConeGeometry(66, 50, 9), mat('#f4f7f9')); nieve.position.set(-190, 86, -420); scene.add(nieve);
const cerro = new THREE.Mesh(new THREE.ConeGeometry(120, 60, 7), mat('#6f9468')); cerro.position.set(170, 22, -380); scene.add(cerro);
const pajaros = [];
for (let i = 0; i < 6; i++) { const g = new THREE.Group(); [-1, 1].forEach(s => { const a = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 0.4), mat('#3c464e')); a.position.x = s * 0.55; a.userData.s = s; g.add(a); }); scene.add(g); pajaros.push({g, r: 40 + i * 9, a: i, y: 28 + i * 3, v: 0.12 + i * 0.02}); }

// --- el colegio (plano de 1921) ---
const H = 13.5, PIEDRA = '#f1e3c3', BLANCO = '#fbf6ea';
const PATIO = [{x0: -22.8, x1: -9.9, z0: -10.2, z1: 10.9}, {x0: 9.8, x1: 22.1, z0: -10.2, z1: 10.9}];
const G = 3;
box(-35.5, 35.5, -23.5, 23.5, 0, PISO, '#d4c3a0'); box(-10.7, 10.3, -34.8, -23, 0, PISO, '#d4c3a0');
const SOLIDOS = [];
// planta baja: se dejan pasillos (centro entre patios y salida al vestíbulo) para poder recorrer el colegio
[[-35, -2, 13.9, 23], [2, 35, 13.9, 23], [-35, 35, -23, -13.2], [-35, -25.8, -13.2, 13.9], [25.1, 35, -13.2, 13.9],
 [-6.9, -2, -13.2, -1.5], [2, 6.8, -13.2, -1.5], [-6.9, -2, 2.5, 13.9], [2, 6.8, 2.5, 13.9], [-2, 2, -13.2, -1.5]]
  .forEach(([a, b, c, d]) => { box(a, b, c, d, PISO, 4.5, PIEDRA); SOLIDOS.push([a, b, c, d]); });
[[-35, 35, 13.9, 23], [-6.9, 6.8, -13.2, 13.9]].forEach(([a, b, c, d]) => box(a, b, c, d, PISO + 4.5, H - 4.5, PIEDRA));
[[-35, 35, -23, -13.2], [-35, -25.8, -13.2, 13.9], [25.1, 35, -13.2, 13.9]].forEach(([a, b, c, d]) => box(a, b, c, d, PISO + 4.5, H - 4.5, PIEDRA));
box(-2, 2, 13.9, 23, PISO - 0.02, 0.04, '#e8dcc4', false); box(-6.9, 6.8, -1.5, 2.5, PISO - 0.02, 0.04, '#e8dcc4', false); box(-2, 2, 2.5, 13.9, PISO - 0.02, 0.04, '#e8dcc4', false);
SOLIDOS.push([-10.2, 9.8, -34.3, -23], [-11.8, -6.2, 16.5, 23.4], [6.2, 11.8, 16.5, 23.4], [-5.6, 5.6, 43.9, 55.1], [-6, -2.2, 23, 25.4], [2.2, 6, 23, 25.4]);
box(-10.2, 9.8, -34.3, -23, PISO, 7, PIEDRA);
hip(-10.6, 10.2, -34.7, -23, PISO + 7, 3); hip(-35.4, 35.4, 13.5, 23.4, PISO + H, 3.4); hip(-35.4, 35.4, -23.4, -12.8, PISO + H, 3.4);
hip(-35.4, -25.4, -12.8, 13.5, PISO + H, 3); hip(-7.3, 7.2, -12.8, 13.5, PISO + H, 3); hip(25.5, 35.4, -12.8, 13.5, PISO + H, 3);
[PISO + 4.5, PISO + 9, PISO + H].forEach(y => {
  box(-35.4, 35.4, 22.9, 23.4, y - 0.4, 0.5, BLANCO, false); box(-35.4, 35.4, -23.4, -22.9, y - 0.4, 0.5, BLANCO, false);
  box(-35.4, -34.9, -23.4, 23.4, y - 0.4, 0.5, BLANCO, false); box(34.9, 35.4, -23.4, 23.4, y - 0.4, 0.5, BLANCO, false); });
const ventanas = [];
for (let f = 0; f < 3; f++) { const y = PISO + 2 + f * 4.5;
  for (let x = -32; x <= 32; x += 4) { if (Math.abs(x) > 4) ventanas.push([x, y, 23.05, 0], [x, y, -23.05, 0]); }
  for (let z = -20; z <= 20; z += 4) ventanas.push([35.05, y, z, 1], [-35.05, y, z, 1]); }
const vMat = new THREE.MeshLambertMaterial({color: '#41607a', emissive: '#000'});
const vInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 2.5, 0.3), vMat, ventanas.length);
ventanas.forEach(([x, y, z, r], i) => { o3.position.set(x, y, z); o3.rotation.set(0, r ? Math.PI / 2 : 0, 0); o3.updateMatrix(); vInst.setMatrixAt(i, o3.matrix); }); scene.add(vInst);
box(-6, 6, 23, 25.4, 0, PISO, '#cbb995'); box(-5, 5, 25.4, 27, 0, 0.35, '#cbb995');
for (let x = -4.5; x <= 4.5; x += 3) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 8.4, 10), mat(BLANCO)); c.position.set(x, PISO + 4.2, 24.6); c.castShadow = true; scene.add(c); }
box(-5.6, 5.6, 22.8, 25.4, PISO + 8.4, 1, BLANCO);
tri([[-5.6, PISO + 9.4, 25.4], [5.6, PISO + 9.4, 25.4], [0, PISO + 11.6, 25.4]], BLANCO);
[-9, 9].forEach(x => { box(x - 2.8, x + 2.8, 16.5, 23.4, PISO, H + 5, PIEDRA); hip(x - 3.1, x + 3.1, 16.2, 23.7, PISO + H + 5, 3.2); });
box(-6.2, 6.2, 16.6, 23, PISO + H, 0.5, '#e4d5b2');
// bandera
const asta = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4, 6), mat('#ddd')); asta.position.set(-9, PISO + H + 10.2, 20); scene.add(asta);
const bc = document.createElement('canvas'); bc.width = 64; bc.height = 32; const bx = bc.getContext('2d'); // bandera de Ecuador (1:2, con escudo simplificado)
bx.fillStyle = '#ffd100'; bx.fillRect(0, 0, 64, 16); bx.fillStyle = '#034ea2'; bx.fillRect(0, 16, 64, 8); bx.fillStyle = '#ef3340'; bx.fillRect(0, 24, 64, 8);
bx.fillStyle = '#7a5a2a'; bx.beginPath(); bx.ellipse(32, 16, 5, 7, 0, 0, 7); bx.fill(); bx.fillStyle = '#6fb3e0'; bx.beginPath(); bx.ellipse(32, 15, 3, 4.5, 0, 0, 7); bx.fill();
const bt = new THREE.CanvasTexture(bc);
const bandera = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.4, 8, 1), new THREE.MeshLambertMaterial({map: bt, side: THREE.DoubleSide}));
bandera.position.set(-7.55, PISO + H + 11.4, 20); scene.add(bandera);
// Don Pluvio en la azotea
const pluv = new THREE.Group(); scene.add(pluv); pluv.position.set(0, PISO + H + 0.5, 19.8);
const pc = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.6, 12), mat('#e9be5a')); pc.position.y = 0.8; pluv.add(pc);
const pe = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.5, 0.5, 12), mat('#d7a63c')); pe.position.y = 1.85; pluv.add(pe);
const veleta = new THREE.Group(); veleta.position.set(3, 0, 0); pluv.add(veleta);
const mastil = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3, 6), mat('#555')); mastil.position.y = 1.5; veleta.add(mastil);
const aspas = new THREE.Group(); aspas.position.y = 3; veleta.add(aspas);
for (let i = 0; i < 3; i++) { const cup = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 4), mat('#ddd')); const a = i * 2.094; cup.position.set(Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8); aspas.add(cup); }

// manchas de humedad (textura dibujada)
const mc = document.createElement('canvas'); mc.width = mc.height = 128; const mx = mc.getContext('2d');
for (let i = 0; i < 26; i++) { const x = 20 + Math.random() * 88, y = 50 + Math.random() * 70, r = 10 + Math.random() * 26, g = mx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, 'rgba(70,80,45,.55)'); g.addColorStop(1, 'rgba(70,80,45,0)'); mx.fillStyle = g; mx.fillRect(0, 0, 128, 128); }
const manchaTex = new THREE.CanvasTexture(mc);
const manchas = [];
function mancha(x, z, rotY, w, k, h = 3.2) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({map: manchaTex, transparent: true, opacity: 0, depthWrite: false}));
  m.position.set(x, PISO + h / 2, z); m.rotation.y = rotY; scene.add(m); manchas.push({m, k}); return m;
}

// patios
const aguas = [], desagues = [], canaletas = [], ninos = [], ondas = [], bajBases = [];
PATIO.forEach((p, k) => {
  const e = {x0: p.x0 - G, x1: p.x1 + G, z0: p.z0 - G, z1: p.z1 + G}, cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2;
  box(e.x0, e.x1, e.z0, e.z1, PISO - 0.05, 0.06, '#e8dcc4', false);
  box(p.x0, p.x1, p.z0, p.z1, PISO - 0.04, 0.06, '#d6c6a4', false);
  [PISO + 4.5, PISO + 9].forEach(y => { box(e.x0, e.x1, e.z0, p.z0, y - 0.35, 0.35, BLANCO); box(e.x0, e.x1, p.z1, e.z1, y - 0.35, 0.35, BLANCO); box(e.x0, p.x0, p.z0, p.z1, y - 0.35, 0.35, BLANCO); box(p.x1, e.x1, p.z0, p.z1, y - 0.35, 0.35, BLANCO); });
  const cols = [];
  for (let x = p.x0; x <= p.x1 + 0.01; x += (p.x1 - p.x0) / 4) cols.push([x, p.z0], [x, p.z1]);
  for (let z = p.z0 + (p.z1 - p.z0) / 6; z < p.z1 - 0.5; z += (p.z1 - p.z0) / 6) cols.push([p.x0, z], [p.x1, z]);
  const ci = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.32, 4.15, 8), mat(BLANCO), cols.length * 3); let n = 0;
  cols.forEach(([x, z]) => [0, 1, 2].forEach(f => { o3.position.set(x, PISO + 2.07 + f * 4.5, z); o3.rotation.set(0, 0, 0); o3.updateMatrix(); ci.setMatrixAt(n++, o3.matrix); }));
  ci.castShadow = true; scene.add(ci);
  const yA = PISO + H + 1.1, yB = PISO + H + 0.1;
  const O = [[e.x0, yA, e.z0], [e.x1, yA, e.z0], [e.x1, yA, e.z1], [e.x0, yA, e.z1]], I = [[p.x0, yB, p.z0], [p.x1, yB, p.z0], [p.x1, yB, p.z1], [p.x0, yB, p.z1]];
  const t = []; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; t.push(O[i], O[j], I[j], O[i], I[j], I[i]); } tri(t, techo2Mat);
  [[p.x0, cz, 'z'], [p.x1, cz, 'z'], [cx, p.z0, 'x'], [cx, p.z1, 'x']].forEach(([x, z, ax]) => {
    const L = ax === 'z' ? p.z1 - p.z0 : p.x1 - p.x0;
    const c = new THREE.Mesh(new THREE.BoxGeometry(ax === 'x' ? L : 0.4, 0.35, ax === 'z' ? L : 0.4), mat('#8b98a3')); c.position.set(x, yB - 0.1, z); scene.add(c);
    // dos tramos de canaleta por lado
    [-0.25, 0.25].forEach(f => canaletas.push({k, x: ax === 'x' ? x + f * L : x, y: yB, z: ax === 'z' ? z + f * L : z, ax}));
  });
  [[p.x0, p.z0], [p.x1, p.z0], [p.x1, p.z1], [p.x0, p.z1]].forEach(([x, z]) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, H, 6), mat('#8b98a3')); const bx = x + (x < cx ? 0.35 : -0.35), bz = z + (z < cz ? 0.35 : -0.35); b.position.set(bx, PISO + H / 2, bz); scene.add(b); bajBases.push({k, x: bx + (x < cx ? 0.6 : -0.6), y: PISO + 0.05, z: bz + (z < cz ? 0.6 : -0.6)}); });
  const rej = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.08, 10), mat('#3c464e')); rej.position.set(cx, PISO + 0.03, cz); scene.add(rej);
  desagues.push({k, x: cx, y: PISO + 0.05, z: cz});
  const wg = new THREE.PlaneGeometry(p.x1 - p.x0, p.z1 - p.z0, 18, 24); wg.rotateX(-Math.PI / 2);
  const w = new THREE.Mesh(wg, new THREE.MeshPhongMaterial({color: '#3a9be0', transparent: true, opacity: 0, shininess: 110, specular: '#cfefff', flatShading: true}));
  w.position.set(cx, PISO, cz); w.receiveShadow = true; scene.add(w); aguas.push(w);
  for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 14), new THREE.MeshBasicMaterial({color: '#e8f6ff', transparent: true, opacity: 0, side: THREE.DoubleSide})); r.rotation.x = -Math.PI / 2; scene.add(r); ondas.push({r, k, p, vida: Math.random()}); }
  for (let i = 0; i < 4; i++) {
    const g = figura(['#2e5fa8', '#c0392b', '#2e5fa8', '#e2a33a'][i]); g.position.set(cx + (Math.random() - 0.5) * 8, PISO, cz + (Math.random() - 0.5) * 14); scene.add(g);
    const zc = (p.z0 + p.z1) / 2 + (i - 1.5) * 3.5; ninos.push({g, k, casa: [k ? p.x1 + 1.5 : p.x0 - 1.5, zc], dest: null, p});
  }
  // humedad: muros de los corredores (planta baja)
  mancha(e.x0 + 0.03, cz - 4, Math.PI / 2, 7, k); mancha(e.x1 - 0.03, cz + 3, -Math.PI / 2, 6, k);
  mancha(cx - 3, e.z0 + 0.03, 0, 6, k); mancha(cx + 4, e.z1 - 0.03, Math.PI, 5, k);
});
const biblio = mancha(-25.8 + 0.03, 6, Math.PI / 2, 9, 0, 4); // biblioteca (ala izquierda, junto al patio 1)
const salpic = new THREE.BufferGeometry(), NS = 260, sPos = new Float32Array(NS * 3), sVida = new Float32Array(NS);
salpic.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
const salpicaduras = new THREE.Points(salpic, new THREE.PointsMaterial({color: '#ffffff', size: 0.28, transparent: true, opacity: 0.85})); salpicaduras.visible = false; scene.add(salpicaduras);

// suciedad
const items = [];
const HOJA = '<svg viewBox="0 0 24 24"><path d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15z" fill="#fff"/><path d="M5 19l9-9" stroke="#e07a2e" stroke-width="2"/></svg>';
const MEGA = '<svg viewBox="0 0 24 24"><path d="M4 10h3l8-4v12l-8-4H4z" fill="#fff"/><path d="M18 9q2 3 0 6" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
const HIELO = '<svg viewBox="0 0 24 24"><circle cx="8" cy="9" r="4" fill="#fff"/><circle cx="16" cy="12" r="4" fill="#fff"/><circle cx="10" cy="17" r="3.5" fill="#fff"/></svg>';
function ensuciar(granizo) {
  items.forEach(it => { scene.remove(it.mesh); it.el.remove(); if (it.ring) scene.remove(it.ring); }); items.length = 0;
  [...desagues.map(d => ({...d, tipo: 'desagüe'})), ...(guard.on ? bajBases : canaletas).map(c => ({...c, tipo: 'canaleta'}))].forEach(pt => {
    const g = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(granizo ? new THREE.IcosahedronGeometry(0.22, 0) : new THREE.TetrahedronGeometry(0.4, 0), mat(granizo ? '#f4f8fb' : ['#d9822b', '#a0522d', '#c9a227', '#6b8e23'][i % 4]));
      const sp = pt.tipo === 'canaleta' ? 1.4 : 0.8;
      m.position.set((Math.random() - 0.5) * (pt.ax === 'z' ? 0.5 : sp * 2), Math.random() * 0.3, (Math.random() - 0.5) * (pt.ax === 'x' ? 0.5 : sp * 2)); m.rotation.set(Math.random() * 3, Math.random() * 3, 0); g.add(m);
    }
    g.position.set(pt.x, pt.y + 0.15, pt.z); scene.add(g);
    const el = document.createElement('button'); el.className = 'tap' + (granizo ? ' hail' : ''); el.setAttribute('aria-label', `Limpiar ${pt.tipo} del patio ${pt.k + 1}`);
    const vmax = (pt.tipo === 'desagüe' ? 3 : 2) + (granizo ? 1 : 0); el.innerHTML = (granizo ? HIELO : HOJA) + `<span class="cnt">${vmax}</span>`; el.style.setProperty('--p', 0); el.style.display = 'none'; game.appendChild(el);
    const it = {...pt, mesh: g, el, limpio: false, vida: vmax, max: vmax, ultToque: 0, pos: new THREE.Vector3(pt.x, pt.y + 1.2, pt.z)};
    if (guard.on) { it.ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.3, 24), new THREE.MeshBasicMaterial({color: '#FFC300', transparent: true, opacity: 0.8, side: THREE.DoubleSide})); it.ring.rotation.x = -Math.PI / 2; it.ring.position.set(pt.x, pt.y + 0.04, pt.z); scene.add(it.ring); }
    el.onclick = ev => limpiar(it, ev); items.push(it);
  });
}
let ultimo = 0, combo = 0, puntosNivel = 0;
function fxEn(x, y, granizo, n = 12) {
  const r = document.createElement('div'); r.className = 'fx ring'; r.style.left = x + 'px'; r.style.top = y + 'px'; game.appendChild(r); setTimeout(() => r.remove(), 500);
  for (let i = 0; i < n; i++) {
    const p = document.createElement('div'); p.className = 'fx part'; p.style.left = x + 'px'; p.style.top = y + 'px';
    p.style.background = granizo ? '#fff' : ['#e07a2e', '#c9a227', '#6b8e23', '#a0522d'][i % 4]; p.style.borderRadius = granizo ? '50%' : '0 70% 0 70%';
    game.appendChild(p); const a = Math.random() * 6.28, d = 50 + Math.random() * 70;
    requestAnimationFrame(() => { p.style.transform = `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 30}px) rotate(${Math.random() * 540}deg)`; p.style.opacity = 0; });
    setTimeout(() => p.remove(), 750);
  }
}
function flotar(x, y, txt) { const t = document.createElement('div'); t.className = 'fx pts'; t.style.left = x + 'px'; t.style.top = y + 'px'; t.textContent = txt; game.appendChild(t); setTimeout(() => t.remove(), 950); }
function sumarXP(n) { prog.xp += n; puntosNivel += n; $('xp').textContent = prog.xp; }
function marcarToques(it) { const p = 1 - it.vida / it.max; it.el.style.setProperty('--p', p); const c = it.el.querySelector('.cnt'); if (c) c.textContent = it.vida;
  const hijos = it.mesh.children, quitar = Math.round(p * hijos.length); hijos.forEach((m, i) => m.visible = i >= quitar); }
function limpiar(it, ev, total) {
  if (it.limpio || estado !== 'prep') return;
  Sonido.iniciar();
  const r = game.getBoundingClientRect(), x = (ev && ev.clientX ? ev.clientX : r.left + parseFloat(it.el.style.left)) - r.left, y = (ev && ev.clientY ? ev.clientY : r.top + parseFloat(it.el.style.top)) - r.top;
  if (!total && modoJ !== 'estudiante' && it.vida > 1) {
    it.vida--; it.ultToque = performance.now(); marcarToques(it);
    it.el.classList.remove('golpe'); void it.el.offsetWidth; it.el.classList.add('golpe');
    fxEn(x, y, NIVELES[nivel].granizo, 6); Sonido.blip(); sumarXP(2); flotar(x, y - 20, '+2'); try { navigator.vibrate && navigator.vibrate(10); } catch (e) {}
    return;
  }
  it.limpio = true; if (it.ring) it.ring.visible = false;
  if (modoJ === 'estudiante') { it.el.innerHTML = MEGA; it.el.classList.add('avisado'); it.el.style.display = 'grid'; it.t0 = performance.now() + 1100; setTimeout(() => it.el.classList.add('done'), 1100); flotar(x, y - 44, '¡Avisado! El conserje viene'); Sonido.bien(); it.mesh.rotation.y = 0; }
  else { it.el.classList.add('done'); it.t0 = performance.now(); flotar(x, y - 46, it.tipo === 'desagüe' ? '¡Desagüe libre!' : '¡Canaleta libre!'); Sonido.salpicar(); setTimeout(() => Sonido.combo(3), 120); }
  fxEn(x, y, NIVELES[nivel].granizo); Sonido.pop(); try { navigator.vibrate && navigator.vibrate(18); } catch (e) {}
  const now = performance.now(); combo = now - ultimo < 1300 ? combo + 1 : 1; ultimo = now;
  const pts = 10 + (combo > 1 ? Math.min(combo, 5) * 5 : 0); sumarXP(pts); flotar(x, y - 20, '+' + pts);
  if (combo >= 3) { const c = document.createElement('div'); c.className = 'fx combo'; c.textContent = `¡Combo x${combo}!`; game.appendChild(c); setTimeout(() => c.remove(), 950); Sonido.combo(combo); }
  const hechos = items.filter(i => i.limpio).length; $('barra').style.width = hechos / items.length * 100 + '%';
  if (hechos === items.length) { if (modoJ === 'docente') { decir('¡Todo listo!', 'Canaletas y desagües limpios. Cuando el curso esté listo, empiecen la lluvia.', [['Empezar la lluvia', empezarTormenta, 'g']], 'celebra'); Sonido.fanfarria(); }
    else { decir(modoJ === 'estudiante' ? '¡Avisaste todo!' : '¡Todo limpio!', modoJ === 'estudiante' ? '¡Muy bien, vigía! El conserje ya limpió todo lo que encontraste. Ahora sí, que venga la lluvia.' : '¡Impecable! Canaletas y desagües listos. Ahora sí, que venga la lluvia.', [], 'celebra'); Sonido.fanfarria(); setTimeout(empezarTormenta, 1500); } }
  else if (hechos === Math.ceil(items.length / 2)) decir('¡Vas por la mitad!', 'Sigue así. No te olvides de los desagües del centro de cada patio.', modoJ === 'docente' ? [['Empezar la lluvia ya', empezarTormenta, 'w']] : [], 'celebra');
}

const labels = [['Patio 1', -16.3, 2, 0], ['Patio 2', 16, 2, 0], ['Parque Sucre', 0, 8, 58], ['Azotea de 1916', 0, 21, 19.8], ['Biblioteca', -27, 6, 6], ['Punto de encuentro (propuesta)', 0, 6, 41]].map(([t, x, y, z]) => {
  const el = document.createElement('div'); el.className = 'lbl'; el.textContent = t; game.appendChild(el); return {el, pos: new THREE.Vector3(x, y, z)};
});

// nubes, lluvia, granizo
const nubes = [], nubeMat = new THREE.MeshLambertMaterial({color: '#ffffff', flatShading: true});
for (let i = 0; i < 10; i++) { const g = new THREE.Group();
  for (let j = 0; j < 4; j++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(5 + Math.random() * 4, 0), nubeMat); s.position.set(j * 6 - 9, Math.random() * 3, Math.random() * 5); g.add(s); }
  g.position.set(-170 + i * 36, 55 + Math.random() * 15, -60 + Math.random() * 120); scene.add(g); nubes.push(g); }
const NG = 4500, gPos = new Float32Array(NG * 6), vel = new Float32Array(NG);
for (let i = 0; i < NG; i++) { const x = (Math.random() - 0.5) * 140, y = Math.random() * 60, z = (Math.random() - 0.5) * 130 + 8; gPos.set([x, y, z, x - 0.15, y - 1.4, z], i * 6); vel[i] = 40 + Math.random() * 20; }
const gotasG = new THREE.BufferGeometry(); gotasG.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
const lluvia = new THREE.LineSegments(gotasG, new THREE.LineBasicMaterial({color: '#d6ebf8', transparent: true, opacity: 0.65})); lluvia.visible = false; scene.add(lluvia);
const NH = 900, hPos = new Float32Array(NH * 3);
for (let i = 0; i < NH; i++) hPos.set([(Math.random() - 0.5) * 140, Math.random() * 60, (Math.random() - 0.5) * 130 + 8], i * 3);
const granG = new THREE.BufferGeometry(); granG.setAttribute('position', new THREE.BufferAttribute(hPos, 3));
const granizo = new THREE.Points(granG, new THREE.PointsMaterial({color: '#ffffff', size: 0.6})); granizo.visible = false; scene.add(granizo);

// ================== SIMULACIÓN ==================
let sim = null, humedad = [0, 0], verHumedad = false;
function nuevaSim({dur, T, fraccion = 0.4, q = [5, 5], tapon = 0, exag = 1}) {
  const P = lluviaMM(dur, T), aporte = fraccion * TECHO + PATIOS, V = P / 1000 * aporte;
  return {dur, T, P, V, q, tapon, exag, t: 0, vol: [0, 0], hist: [[0, 0, 0]], entra: V / 2 / dur, fin: false, pausa: false, vel: dur / (dur <= 60 ? 18 : dur <= 180 ? 20 : 24), maxH: 0, dicho: {}};
}
function paso(s, dt) {
  const lloviendo = s.t < s.dur;
  for (let k = 0; k < 2; k++) {
    const tapado = s.tapon ? Math.min(0.75, s.tapon * s.t / s.dur) : 0;
    s.vol[k] = Math.max(0, s.vol[k] + (lloviendo ? s.entra * dt : 0) - s.q[k] * (1 - tapado) * 0.06 * dt);
  }
  s.t += dt; const h = s.vol.map(v => v / PATIO_UNO * 100); s.maxH = Math.max(s.maxH, ...h); s.hist.push([s.t, h[0], h[1]]);
  if (!lloviendo && (s.vol[0] + s.vol[1] < 0.01 || s.t > s.dur * 1.6)) s.fin = true;
  return h;
}

// ================== INTERFAZ ==================
const perfilJ = () => { try { return localStorage.getItem('brim_perfil') || ''; } catch (e) { return ''; } };
const MISIONES = {
  estudiante: {t: 'Vigía del patio', d: 'Encuentra lo que está tapado y toca para avisar. El conserje lo limpia: tú nunca subes al techo.', ico: 'megafono'},
  docente: {t: 'Modo clase', d: 'Sin reloj y con letra grande. Cada pregunta abre una conversación con el curso.', ico: 'libros'},
  familia: {t: 'Recoger a los chicos', d: 'Ya está lloviendo: camina hasta el punto de encuentro sin cruzar los patios.', ico: 'corazon'},
  personal: {t: 'Conserje', d: 'Limpia canaletas y desagües a toques, contra el reloj. Al final, tu lista de mantenimiento.', ico: 'escoba'},
  tecnico: {t: 'Laboratorio', d: 'Cambia la lluvia, el desagüe y la obstrucción, y mira los números del cálculo.', ico: 'lupa'},
  '': {t: 'Conserje', d: 'Limpia canaletas y desagües a toques antes de que llegue el aguacero.', ico: 'escoba'}};
let modoJ = perfilJ(), fam = {llego: false};
let estado = 'menu', nivel = 0, prepFin = 0, respuestas = [], ultTic = 0;
$('xp').textContent = prog.xp;
const pintarMute = () => $('mute').innerHTML = Sonido.mudo ? '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#24323d"/><path d="M16 9l5 6M21 9l-5 6" stroke="#d33" stroke-width="2.5" stroke-linecap="round"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#24323d"/><path d="M16 8q3 4 0 8M18.5 5.5q5 6.5 0 13" stroke="#24323d" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
pintarMute(); $('mute').onclick = () => { Sonido.iniciar(); Sonido.alternar(); pintarMute(); };
function medidor(h) { [0, 1].forEach(k => { $('w' + k).style.height = Math.min(100, h[k] / 20 * 100) + '%'; $('c' + k).textContent = fmt(h[k]); }); }
document.querySelectorAll('.tube').forEach(t => [[3, 'suela'], [10, 'tobillo']].forEach(([c, n]) => { const m = document.createElement('div'); m.className = 'mark'; m.style.bottom = c / 20 * 100 + '%'; m.textContent = n; t.appendChild(m); }));
const ocultar = (...ids) => ids.forEach(i => $(i).style.display = 'none');
function menu() {
  estado = 'menu'; sim = null; limpiarEscena(); controls.autoRotate = true; ocultar('panel', 'hud', 'clock', 'timer');
  decir('¡Hola! Soy Don Pluvio', 'Llegué a la azotea de este colegio en 1916 para medir la lluvia. Mi secreto: el peligro está en los patios. Cuando llueve fuerte, el techo les manda toda su agua. ¿Me ayudas a cuidarlos?', [['¡Vamos a jugar!', elegirNivel, 'g'], ['Modo libre', libre, 'w'], ['¿Quién eres?', () => window.ParaTi && ParaTi.abrir(), 'b']], 'feliz');
}
function elegirNivel() {
  const c = $('modalC');
  c.innerHTML = `<h2>Elige una tormenta</h2><p class="small">Cada nivel es un aguacero real de 1 hora, con la fuerza que da el INAMHI para la estación ESPOCH.</p>${(() => { const P = perfilJ(), m = MISIONES[P] || MISIONES['']; return `<div class="mision"><span>${ICO[m.ico]()}</span><div><b>Tu misión: ${m.t}</b><small>${m.d}</small></div><div class="mbt">${P === 'tecnico' ? '<button class="btn b" id="irLab">Abrir laboratorio</button>' : ''}<button class="btn w" id="cambiarP">${P ? 'Cambiar' : '¿Quién eres?'}</button></div></div>`; })()}<div class="modo"${perfilJ() === 'familia' ? ' hidden' : ''}><button data-m="guardian" aria-pressed="${prog.modo !== 'dron'}"><b><span>${ICO.persona()}</span>Modo guardián</b><small>Caminas por el colegio como estudiante</small></button><button data-m="dron" aria-pressed="${prog.modo === 'dron'}"><b><span>${ICO.dron()}</span>Vista dron</b><small>Tocas las hojas desde arriba</small></button></div><div class="lv">${NIVELES.map((n, i) => {
    const st = prog.estrellas[i] || 0, bloq = i > prog.nivel;
    return `<button class="btn ${bloq ? 'w' : i === 3 ? '' : 'b'}" data-i="${i}" ${bloq ? 'disabled' : ''}>${n.nombre}<small>${fmt(lluviaMM(60, n.T))} mm en 1 hora · ${bloq ? 'bloqueado' : '★'.repeat(st) + '☆'.repeat(3 - st)}</small></button>`; }).join('')}</div>
    <p class="small" style="margin-top:12px">Tarjetas: ${prog.cartas.length} de 4 · Puntos: ${prog.xp}</p>
    <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn w" id="cerrar">Volver</button>${prog.cartas.length ? '<button class="btn w" id="verCartas">Ver mis tarjetas</button>' : ''}</div>`;
  c.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { Sonido.iniciar(); Sonido.pop(); prog.modo = b.dataset.m; guardar(); c.querySelectorAll('[data-m]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  c.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { Sonido.iniciar(); Sonido.pop(); cerrarModal(); empezarNivel(+b.dataset.i); });
  $('cerrar').onclick = cerrarModal; if ($('verCartas')) $('verCartas').onclick = verCartas;
  $('cambiarP').onclick = () => { Sonido.pop(); window.ParaTi && ParaTi.abrir(); }; if ($('irLab')) $('irLab').onclick = () => { Sonido.pop(); libre(); };
  $('modal').style.display = 'grid';
}
addEventListener('brimperfil', () => { modoJ = perfilJ(); if ($('modal').style.display === 'grid' && $('modalC').querySelector('.mision')) elegirNivel(); });
const tarjeta = f => `<div class="fact"><h3>${f.h}</h3><p>${f.p}</p><small>Fuente: ${f.s}</small></div>`;
function verCartas() { $('modalC').innerHTML = '<h2>Mis tarjetas</h2>' + prog.cartas.map(i => tarjeta(NIVELES[i].fact)).join('') + '<button class="btn w" id="cerrar" style="margin-top:12px">Volver</button>'; $('cerrar').onclick = elegirNivel; }
function cerrarModal() { $('modal').style.display = 'none'; }
function limpiarEscena() {
  salirGuardian();
  items.forEach(it => { scene.remove(it.mesh); it.el.remove(); }); items.length = 0;
  lluvia.visible = granizo.visible = salpicaduras.visible = false; aguas.forEach(w => w.material.opacity = 0); medidor([0, 0]);
  ninos.forEach(n => n.dest = null); $('feedback').classList.remove('on'); Sonido.lluvia(0);
}
function empezarNivel(i) {
  modoJ = perfilJ(); fam = {llego: false};
  nivel = i; respuestas = []; puntosNivel = 0; combo = 0; const n = NIVELES[i]; limpiarEscena();
  game.classList.toggle('clase', modoJ === 'docente'); game.classList.toggle('vigia', modoJ === 'estudiante');
  if (prog.modo !== 'dron' || modoJ === 'familia') entrarGuardian();
  $('hintAcc').innerHTML = modoJ === 'familia' ? 've al anillo verde ·' : `mantén <kbd>E</kbd> ${modoJ === 'estudiante' ? 'avisar' : 'limpiar'} ·`; ensuciar(!!n.granizo);
  controls.autoRotate = false; ocultar('panel', 'clock'); $('hud').style.display = 'block'; $('barra').style.width = '0%';
  if (!guard.on) irA([0, 62, 70], [0, 2, 2]);
  const prep = Math.round(n.prep * (guard.on ? 2.4 : modoJ === 'estudiante' ? 1 : 1.5)), mm = `Se acerca un aguacero de ${fmt(lluviaMM(60, n.T))} mm en una hora. ${n.granizo ? 'Viene con granizo, y el granizo tapa los desagües. ' : ''}`;
  const toques = n.granizo ? 4 : 3, arrancar = () => { estado = 'prep'; prepFin = performance.now() + prep * 1000; $('timer').style.display = 'block'; if (!guard.on) items.forEach(it => it.el.style.display = 'grid'); };
  if (modoJ === 'familia') {
    items.forEach(it => { if (it.ring) it.ring.visible = false; if (Math.random() < 0.5) { it.limpio = true; it.mesh.visible = false; } });
    decir('Misión: recoger a los chicos', `${mm}Ya está lloviendo y vienes a recoger a los chicos. Camina por los corredores hasta el punto de encuentro, el anillo verde frente al Parque Sucre. No cruces los patios: se llenan de agua.`,
      [['¡Vamos!', () => { estado = 'prep'; empezarTormenta(); }, 'g']], 'sorpresa'); return;
  }
  if (modoJ === 'docente') {
    decir(n.nombre + ' · modo clase', `${mm}Sin reloj. Pidan a alguien del curso que ${guard.on ? 'camine hasta los anillos amarillos y mantenga presionado' : `toque cada montón hasta que se vaya`} para limpiar. Cuando estén listos, empiecen la lluvia.`,
      [['¡Listo, a limpiar!', () => { arrancar(); prepFin = Infinity; $('timer').style.display = 'none'; decir('A limpiar', 'Las canaletas recogen el agua del techo; los desagües la sacan de los patios. ¿Quién quiere tocar la siguiente?', [['Empezar la lluvia', empezarTormenta, 'w']], 'feliz'); }, 'g']], 'feliz'); return;
  }
  const txt = modoJ === 'estudiante'
    ? (guard.on ? `Hoy eres vigía del patio. Tienes ${prep} segundos: camina hasta los anillos amarillos y mantén presionado para avisar al conserje. Él limpia; tú nunca subes al techo ni metes la mano en el desagüe.` : `Hoy eres vigía del patio. Tienes ${prep} segundos: toca lo que esté tapado para avisar al conserje. Él lo limpia; tú nunca subes al techo.`)
    : (guard.on ? `Hoy eres el conserje del colegio. Tienes ${prep} segundos: camina hasta los anillos amarillos de los patios y mantén presionado para limpiar las bajantes y los desagües.` : `Hoy eres el conserje del colegio. Tienes ${prep} segundos: toca cada montón hasta que se vaya: ${toques - 1} toques las canaletas y ${toques} los desagües. Los combos dan más puntos.`);
  decir(n.nombre, mm + txt, [['¡Listo, a limpiar!', () => { arrancar();
      decir('¡Rápido!', modoJ === 'estudiante' ? 'Busca hojas en las canaletas y en los desagües del centro de cada patio.' : 'Las canaletas recogen el agua del techo; los desagües la sacan de los patios. Si están tapados, el agua se queda.', [], 'preocupado'); }, 'g']], 'sorpresa');
}
function empezarTormenta() {
  if (estado !== 'prep') return;
  const n = NIVELES[nivel]; estado = 'storm';
  items.forEach(it => it.el.style.display = 'none'); $('timer').style.display = 'none'; $('timer').classList.remove('urge');
  const q = [0, 1].map(k => items.filter(it => it.tipo === 'desagüe' && it.k === k && it.limpio).length * 5);
  sim = nuevaSim({dur: 60, T: n.T, q, tapon: n.granizo ? 1 : 0});
  lluvia.visible = true; granizo.visible = !!n.granizo; $('clock').style.display = 'block'; ninos.forEach(c => c.dest = c.casa); Sonido.trueno();
  const sucios = items.filter(i => !i.limpio).length;
  if (guard.on) { guard.bajoLluvia = 0; guard.avisado = false; decir('¡Empezó a llover!', modoJ === 'familia' ? 'Sigue las flechas verdes por los corredores hasta el anillo verde del punto de encuentro.' : 'Sal del patio y ponte bajo los corredores. Las flechas verdes marcan la ruta segura hasta el punto de encuentro.', [], 'sorpresa'); return; }
  decir('¡Empezó a llover!', sucios ? `Quedaron ${sucios} cosas sin limpiar… Mira cómo el agua del techo baja por las bajantes hacia los patios.` : 'Mira cómo el agua del techo baja por las bajantes hacia los patios.', [], sucios ? 'preocupado' : 'feliz');
}
const PREG = {
  durante: ['Llueve fuerte y el patio se llena. ¿Qué hacen los estudiantes?', [['Quedarse bajo los corredores, lejos de las bajantes', 1], ['Salir al patio a ver el agua', 0]], 'Bajo los corredores no te mojas ni te resbalas. El agua del patio puede esconder un desagüe abierto.', 'Mejor no: el piso mojado resbala y el agua puede esconder un desagüe abierto.'],
  despues: ['Paró de llover. ¿Qué toca hacer ahora?', [['Nada, ya pasó', 0], ['Revisar canaletas y desagües y avisar si hay agua estancada o humedad', 1]], 'Después de cada aguacero, y sobre todo después de una granizada, hay que revisar. La humedad ya dañó muros y la biblioteca.', 'Todavía no: hay que revisar canaletas y desagües. El agua estancada humedece los muros y la biblioteca.']
};
function preguntar(cual, seguir) {
  const [q, ops, bien, mal] = PREG[cual]; sim.pausa = true;
  if (modoJ === 'docente') { decir('Pregunta para el curso', q + ' ¿Qué opinan? Conversen un minuto antes de ver las opciones.', [['Ver las opciones', () => decir('Pregunta de Don Pluvio', q, ops.map(([t, ok]) => [t, () => responder(ok, bien, mal, seguir), 'b']), 'sorpresa', true), 'g']], 'sorpresa', true); return; }
  decir('Pregunta de Don Pluvio', q, ops.map(([t, ok]) => [t, () => responder(ok, bien, mal, seguir), 'b']), 'sorpresa', true);
}
function responder(ok, bien, mal, seguir) {
  respuestas.push(!!ok); $('btns').innerHTML = '';
  if (ok) { Sonido.bien(); sumarXP(20); cara('celebra'); } else { Sonido.mal(); cara('triste'); game.animate && game.animate([{transform: 'translateX(-6px)'}, {transform: 'translateX(6px)'}, {transform: 'none'}], {duration: 240}); }
  const fb = $('feedback'); fb.className = 'ui on ' + (ok ? 'ok' : 'no'); $('fbH').textContent = ok ? '¡Excelente! +20' : 'Casi…'; $('fbP').textContent = ok ? bien : mal;
  $('fbB').className = 'btn ' + (ok ? 'g' : ''); $('fbB').onclick = () => { fb.classList.remove('on'); sim.pausa = false; Sonido.pop(); if (seguir) seguir(); else decir('¡Sigue lloviendo!', 'Mira el medidor de agua de cada patio.', [], 'feliz'); };
}
function confeti() {
  for (let i = 0; i < 90; i++) { const c = document.createElement('div'); c.className = 'conf'; c.style.left = Math.random() * 100 + '%'; c.style.background = ['#f2b632', '#58a700', '#2f8fd8', '#e07a2e', '#c8463a', '#a560e8'][i % 6];
    c.style.animationDuration = 1.8 + Math.random() * 1.8 + 's'; c.style.animationDelay = Math.random() * 0.5 + 's'; game.appendChild(c); setTimeout(() => c.remove(), 4200); }
}
function resultado() {
  estado = 'result'; const n = NIVELES[nivel];
  const dL = items.filter(i => i.tipo === 'desagüe' && i.limpio).length, cL = items.filter(i => i.tipo === 'canaleta' && i.limpio).length, cT = items.filter(i => i.tipo === 'canaleta').length;
  const st = modoJ === 'familia' ? [fam.llego, guard.bajoLluvia < 2, respuestas.length === 2 && respuestas.every(Boolean)] : [dL === 2, cL === cT, respuestas.length === 2 && respuestas.every(Boolean)], nst = st.filter(Boolean).length;
  const sin = sim.V / 2 / PATIO_UNO * 100;
  sumarXP(nst * 30);
  const nueva = !prog.cartas.includes(nivel); if (nueva) prog.cartas.push(nivel);
  prog.estrellas[nivel] = Math.max(prog.estrellas[nivel] || 0, nst); prog.nivel = Math.max(prog.nivel, Math.min(3, nivel + 1)); guardar();
  $('modalC').innerHTML = `<h2>${n.nombre}: ¡terminaste!</h2>
    <div class="stars">${st.map(s => `<span class="${s ? 'on' : ''}">★</span>`).join('')}</div>
    <p class="small" style="text-align:center">${modoJ === 'familia' ? `punto de encuentro: <b>${fam.llego ? 'llegaste' : 'no llegaste'}</b>` : `desagües ${modoJ === 'estudiante' ? 'avisados' : 'limpios'} ${dL}/2 · ${guard.on ? 'bajantes' : 'canaletas'} ${modoJ === 'estudiante' ? 'avisadas' : 'limpias'} ${cL}/${cT}`} · respuestas correctas ${respuestas.filter(Boolean).length}/2 · <b>+${puntosNivel} puntos</b></p>
    ${guard.on ? `<p class="small" style="text-align:center">Tiempo bajo la lluvia en el patio: <b>${fmt(guard.bajoLluvia, 0)} s</b>${guard.bajoLluvia < 2 ? ' · ¡te cuidaste muy bien!' : ''}</p>` : ''}
    <div class="cmp"><div>Tu patio<b>${fmt(sim.maxH)} cm</b>con lo que limpiaste</div><div>Sin limpiar nada<b>${fmt(sin)} cm</b>todo tapado</div></div>
    <p>Cayeron <b>${fmt(sim.P)} mm</b> en una hora: llegaron <b>${fmt(sim.V, 0)} m³</b> de agua a los patios, unas ${fmt(sim.V * 1000 / 20, 0)} cubetas de 20 litros.${n.granizo ? ' El granizo fue tapando los desagües durante la tormenta: por eso hay que revisarlos después de cada granizada.' : ''}</p>
    <p style="margin:10px 0 0;background:#e3f2fb;border-radius:12px;padding:8px 12px"><b>Lo más importante:</b> que el personal limpie canaletas y desagües antes de febrero y de octubre, cuando empiezan las lluvias. Si ves uno tapado, avisa.</p>${modoJ === 'personal' ? '<div class="lista-c"><b>Lista del conserje</b><span>Canaletas y bajantes: antes de febrero y de octubre</span><span>Desagües del centro de los 2 patios</span><span>Revisar de nuevo después de cada granizada</span><span>Anotar y reportar humedad en muros y biblioteca</span><span>Nunca subir solo al techo: con equipo y acompañado</span></div>' : ''}${modoJ === 'docente' ? '<p style="margin:10px 0 0;background:#fff4d6;border-radius:12px;padding:8px 12px"><b>Para conversar:</b> ¿por qué el agua del techo termina en los patios? ¿A quién avisamos si vemos un desagüe tapado? ¿Por dónde salimos si el patio se llena?</p>' : ''}<p style="margin:10px 0 0"><b>${nueva ? '¡Tarjeta nueva!' : 'Tu tarjeta:'}</b></p>${tarjeta(n.fact)}
    <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap">${nivel < 3 ? '<button class="btn g" id="sig">Siguiente nivel</button>' : ''}<button class="btn w" id="rep">Repetir</button><button class="btn w" id="men">Elegir tormenta</button></div>`;
  $('modal').style.display = 'grid';
  $('modalC').querySelectorAll('.stars span').forEach((s, i) => setTimeout(() => { s.classList.add('show'); if (st[i]) Sonido.estrella(i); }, 350 + i * 380));
  setTimeout(() => { if (nst >= 2) { confeti(); Sonido.fanfarria(); } }, 1500);
  if ($('sig')) $('sig').onclick = () => { cerrarModal(); empezarNivel(nivel + 1); };
  $('rep').onclick = () => { cerrarModal(); empezarNivel(nivel); };
  $('men').onclick = () => { cerrarModal(); menu(); elegirNivel(); };
  decir(nst === 3 ? '¡Perfecto, guardián!' : nst ? '¡Bien hecho!' : 'Lo intentaremos otra vez', nst === 3 ? '¡Tres estrellas! Así se cuida un colegio de 1921.' : 'Cada desagüe limpio deja menos agua en el patio. Si ves uno tapado, avisa al personal: limpiarlo es tarea de los adultos autorizados.', [['Jugar otra vez', elegirNivel, 'g'], ['Modo libre', libre, 'w']], nst === 3 ? 'celebra' : nst ? 'feliz' : 'triste');
}
// ---- modo libre ----
function leerLibre() {
  const dur = +$('fDur').value, T = TS[+$('fT').value], q = +$('fQ').value, f = +$('fF').value / 100;
  $('vT').textContent = T + ' años'; $('vQ').textContent = q + ' L/s'; $('vF').textContent = Math.round(f * 100) + ' %';
  return {dur, T, fraccion: f, q: [q / 2, q / 2], exag: $('fX').checked ? 5 : 1};
}
function libreCalc() {
  const o = leerLibre(), s = nuevaSim(o); while (!s.fin) paso(s, s.dur / 300);
  $('rP').textContent = fmt(s.P) + ' mm'; $('rV').textContent = fmt(s.V) + ' m³'; $('rH').textContent = fmt(s.maxH) + ' cm';
  const e = ERA5_CRUDO[o.dur] && ERA5_CRUDO[o.dur][o.T]; $('rE').textContent = e ? fmt(e) + ' mm' : 'sin dato'; dibujar(s, null); return s;
}
function dibujar(full, actual) {
  const svg = $('hydro'), W = svg.clientWidth || 260, Hh = svg.clientHeight || 110, pad = 22;
  const tMax = full.hist.at(-1)[0], hMax = Math.max(3, full.maxH * 1.15);
  const X = t => pad + t / tMax * (W - pad - 6), Y = h => Hh - 16 - h / hMax * (Hh - 26);
  const linea = hs => hs.map(([t, a], i) => (i ? 'L' : 'M') + X(t).toFixed(1) + ' ' + Y(a).toFixed(1)).join('');
  const tl = full.dur >= 120 ? m => (m / 60).toFixed(0) + ' h' : m => m.toFixed(0) + ' min';
  svg.innerHTML = `<rect x="${pad}" y="2" width="${X(full.dur) - pad}" height="${Hh - 18}" fill="#58b4f0" opacity=".12"/><text x="${pad + 3}" y="12" font-size="10" fill="#2f8fd8">lloviendo</text>
    <line x1="${pad}" x2="${W - 6}" y1="${Hh - 16}" y2="${Hh - 16}" stroke="#9fb6c4"/><text x="2" y="${Y(hMax / 1.15) + 4}" font-size="10" fill="#5f6b72">${fmt(hMax / 1.15, 0)}</text><text x="2" y="${Hh - 16}" font-size="10" fill="#5f6b72">0</text>
    <text x="${W - 6}" y="${Hh - 3}" font-size="10" text-anchor="end" fill="#5f6b72">${tl(tMax)}</text><text x="${pad}" y="${Hh - 3}" font-size="10" fill="#5f6b72">0</text>
    <path d="${linea(full.hist)}" fill="none" stroke="#2f8fd8" stroke-width="2.5" ${actual ? 'opacity=".25"' : ''}/>${actual && actual.hist.length > 1 ? `<path d="${linea(actual.hist)}" fill="none" stroke="#2f8fd8" stroke-width="3"/>` : ''}
    <text x="${W - 6}" y="12" font-size="10" text-anchor="end" fill="#5f6b72">cm de agua</text>`;
}
let libreFull = null;
function libre() {
  cerrarModal(); limpiarEscena(); estado = 'libre'; sim = null; controls.autoRotate = false;
  ocultar('pluvio', 'clock', 'timer'); $('panel').style.display = 'block'; $('hud').style.display = 'block';
  irA([-34, 50, 42], [-14, 0, 0]); libreFull = libreCalc();
}
['fDur', 'fT', 'fQ', 'fF', 'fX'].forEach(id => $(id).addEventListener('input', () => { if (estado === 'libre' || estado === 'libreRun') { estado = 'libre'; sim = null; lluvia.visible = salpicaduras.visible = false; Sonido.lluvia(0); aguas.forEach(w => w.material.opacity = 0); medidor([0, 0]); ocultar('clock'); libreFull = libreCalc(); } }));
$('fH').addEventListener('input', () => { verHumedad = $('fH').checked; });
$('fGo').onclick = () => { Sonido.iniciar(); Sonido.pop(); libreFull = libreCalc(); sim = nuevaSim(leerLibre()); estado = 'libreRun'; lluvia.visible = true; $('clock').style.display = 'block'; ninos.forEach(c => c.dest = c.casa); };
$('mJugar').onclick = () => { Sonido.iniciar(); cerrarModal(); menu(); elegirNivel(); };
$('mLibre').onclick = () => { Sonido.iniciar(); libre(); };

let camTo = null;
function zoom(f) { Sonido.iniciar(); Sonido.pop();
  if (guard.on) { guard.zoom = Math.min(1.8, Math.max(0.45, (guard.zoom || 1) * f)); return; }
  controls.autoRotate = false; const t = controls.target.clone(), d = camera.position.clone().sub(t);
  camTo = {p: t.clone().add(d.setLength(THREE.MathUtils.clamp(d.length() * f, controls.minDistance, controls.maxDistance))), t}; }
$('zIn').onclick = () => zoom(0.72); $('zOut').onclick = () => zoom(1.38);
$('zRe').onclick = () => { Sonido.iniciar(); Sonido.pop(); if (guard.on) { guard.zoom = 1; return; } irA([85, 75, 115], [0, 4, 4]); };
addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input,textarea,select')) return; if (location.hash && location.hash !== '#juego') return; if (e.key === '+') zoom(0.8); if (e.key === '-') zoom(1.25); });
function irA(pos, tgt) { const t = new THREE.Vector3(...tgt), k = camera.aspect < 0.8 ? 1.9 : camera.aspect < 1.2 ? 1.35 : 1; camTo = {p: new THREE.Vector3(...pos).sub(t).multiplyScalar(k).add(t), t}; }
controls.addEventListener('start', () => { camTo = null; controls.autoRotate = false; });


// ================== MODO GUARDIÁN (tercera persona) ==================
const guard = {on: false, x: 0, z: 19, y: PISO, yaw: Math.PI, camYaw: Math.PI, hold: 0, bajoLluvia: 0, avisado: false, drag: null, ultDrag: 0, fase: 0, joy: {x: 0, y: 0}, accion: false};
const teclas = new Set();
const avatar = new THREE.Group(); avatar.scale.setScalar(0.85);
{
  const capa = mat('#FFC300'), piel = mat('#c68e5f'), pant = mat('#2D3A8C');
  const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 1.0, 12), capa); cuerpo.position.y = 0.98;
  const cab = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), piel); cab.position.y = 1.65;
  const capucha = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), capa); capucha.position.y = 1.68; capucha.rotation.x = -0.35;
  const mochila = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 0.26), mat('#6C4BFF')); mochila.position.set(0, 1.05, -0.36);
  const ojo = new THREE.SphereGeometry(0.05, 8, 6), negro = mat('#1F2547');
  [-0.1, 0.1].forEach(x => { const o = new THREE.Mesh(ojo, negro); o.position.set(x, 1.68, 0.27); avatar.add(o); });
  const piernas = [-0.16, 0.16].map(x => { const g = new THREE.Group(); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.5, 8), pant); l.position.y = -0.25; g.add(l); const bota = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.3), mat('#FF3D68')); bota.position.set(0, -0.5, 0.05); g.add(bota); g.position.set(x, 0.55, 0); avatar.add(g); return g; });
  const brazos = [-0.42, 0.42].map(x => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.6, 8), capa); b.position.y = -0.3; g.add(b); g.position.set(x, 1.38, 0); avatar.add(g); return g; });
  avatar.add(cuerpo, cab, capucha, mochila); avatar.userData = {piernas, brazos};
  avatar.traverse(m => m.castShadow = true);
  const sombra = new THREE.Mesh(new THREE.CircleGeometry(0.55, 20), new THREE.MeshBasicMaterial({color: '#000', transparent: true, opacity: 0.25})); sombra.rotation.x = -Math.PI / 2; sombra.position.y = 0.03; avatar.add(sombra);
  avatar.visible = false; scene.add(avatar);
}
const pies = new THREE.BufferGeometry(), NP = 80, pPos = new Float32Array(NP * 3), pVel = new Float32Array(NP * 3), pVida = new Float32Array(NP);
pies.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
const salpPies = new THREE.Points(pies, new THREE.PointsMaterial({color: '#E8F7FF', size: 0.16, transparent: true, opacity: 0.9})); scene.add(salpPies); salpPies.visible = false;
const R0 = 0.35;
const libreEn = (x, z) => x > -68 && x < 68 && z > -56 && z < 72 && !SOLIDOS.some(([a, b, c, d]) => x > a - R0 && x < b + R0 && z > c - R0 && z < d + R0);
const enRect = (x, z, a, b, c, d) => x >= a && x <= b && z >= c && z <= d;
const sueloEn = (x, z) => enRect(x, z, -35.5, 35.5, -23.5, 23.5) || enRect(x, z, -10.7, 10.3, -34.8, -23) || enRect(x, z, -6, 6, 23, 25.4) ? PISO : enRect(x, z, -5, 5, 25.4, 27) ? 0.35 : enRect(x, z, -41, 41, -38, 26) ? 0.18 : 0.08;
const patioDe = (x, z) => PATIO.findIndex(p => enRect(x, z, p.x0, p.x1, p.z0, p.z1));
function entrarGuardian() {
  guard.on = true; Object.assign(guard, {x: -5, z: 0.5, yaw: -Math.PI / 2, camYaw: -Math.PI / 2, hold: 0, bajoLluvia: 0});
  avatar.visible = true; controls.enabled = false; controls.autoRotate = false; camTo = null; game.classList.add('guard');
}
function salirGuardian() {
  if (!guard.on) return; guard.on = false; avatar.visible = false; salpPies.visible = false; controls.enabled = true; game.classList.remove('guard'); $('prompt').style.display = 'none'; $('aviso').style.display = 'none';
  controls.target.set(0, 4, 4); irA([85, 75, 115], [0, 4, 4]);
}
addEventListener('keydown', e => { if (!guard.on || location.hash.slice(1) !== '' && location.hash !== '#juego') return; const k = e.key.toLowerCase();
  if (['w', 'a', 's', 'd', 'e', ' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) { teclas.add(k); if (k !== 'shift') e.preventDefault(); } });
addEventListener('keyup', e => teclas.delete(e.key.toLowerCase()));
addEventListener('blur', () => teclas.clear());
renderer.domElement.addEventListener('pointerdown', e => { if (!guard.on) return; guard.drag = {x: e.clientX, id: e.pointerId}; });
addEventListener('pointermove', e => { if (!guard.on || !guard.drag || e.pointerId !== guard.drag.id) return; guard.camYaw -= (e.clientX - guard.drag.x) * 0.008; guard.drag.x = e.clientX; guard.ultDrag = performance.now(); });
addEventListener('pointerup', e => { if (guard.drag && e.pointerId === guard.drag.id) guard.drag = null; });
// joystick y botón de acción (celular)
{
  const joy = $('joy'), knob = $('knob'); let id = null;
  const mover = e => { const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy; const L = Math.hypot(dx, dy); if (L > R) { dx *= R / L; dy *= R / L; }
    knob.style.transform = `translate(${dx}px,${dy}px)`; guard.joy = {x: dx / R, y: -dy / R}; };
  joy.addEventListener('pointerdown', e => { id = e.pointerId; joy.setPointerCapture(id); mover(e); e.stopPropagation(); });
  joy.addEventListener('pointermove', e => { if (e.pointerId === id) mover(e); });
  const soltar = e => { if (e.pointerId !== id) return; id = null; knob.style.transform = ''; guard.joy = {x: 0, y: 0}; };
  joy.addEventListener('pointerup', soltar); joy.addEventListener('pointercancel', soltar);
  const acc = $('accion');
  acc.addEventListener('pointerdown', e => { guard.accion = true; acc.setPointerCapture(e.pointerId); e.stopPropagation(); Sonido.iniciar(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => acc.addEventListener(t, () => guard.accion = false));
}
const pantalla = v => { const r = game.getBoundingClientRect(); v3.copy(v).project(camera); return {clientX: r.left + (v3.x + 1) / 2 * r.width, clientY: r.top + (1 - v3.y) / 2 * r.height}; };
function actualizarGuardian(dt, now) {
  const g = guard, f = [Math.sin(g.camYaw), Math.cos(g.camYaw)], rt = [-Math.cos(g.camYaw), Math.sin(g.camYaw)];
  let fw = (teclas.has('w') || teclas.has('arrowup') ? 1 : 0) - (teclas.has('s') || teclas.has('arrowdown') ? 1 : 0) + g.joy.y;
  let rg = (teclas.has('d') || teclas.has('arrowright') ? 1 : 0) - (teclas.has('a') || teclas.has('arrowleft') ? 1 : 0) + g.joy.x;
  const L = Math.hypot(fw, rg); if (L > 1) { fw /= L; rg /= L; }
  const k = patioDe(g.x, g.z), hAgua = k >= 0 && sim ? sim.vol[k] / PATIO_UNO * 100 : 0;
  const vel = (teclas.has('shift') ? 9 : 6.5) * (hAgua > 3 ? 0.6 : 1);
  const mx = (f[0] * fw + rt[0] * rg) * vel * dt, mz = (f[1] * fw + rt[1] * rg) * vel * dt, moviendo = Math.hypot(mx, mz) > 1e-4;
  if (moviendo) { if (libreEn(g.x + mx, g.z)) g.x += mx; if (libreEn(g.x, g.z + mz)) g.z += mz;
    const objetivo = Math.atan2(mx, mz); let d = objetivo - g.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); g.yaw += d * Math.min(1, dt * 12);
    if (now - g.ultDrag > 1500 && fw > 0.2) { let c = g.yaw - g.camYaw; c = Math.atan2(Math.sin(c), Math.cos(c)); g.camYaw += c * Math.min(1, dt * 1.6); }
    g.fase += dt * vel * 1.6; }
  g.y += (sueloEn(g.x, g.z) - g.y) * Math.min(1, dt * 12);
  avatar.position.set(g.x, g.y + (moviendo ? Math.abs(Math.sin(g.fase)) * 0.08 : 0), g.z); avatar.rotation.y = g.yaw;
  const sw = moviendo ? Math.sin(g.fase) * 0.7 : 0; avatar.userData.piernas[0].rotation.x = sw; avatar.userData.piernas[1].rotation.x = -sw; avatar.userData.brazos[0].rotation.x = -sw * 0.8; avatar.userData.brazos[1].rotation.x = sw * 0.8;
  // cámara detrás del personaje (más cerca bajo techo)
  const bajoTecho = sueloEn(g.x, g.z) === PISO && patioDe(g.x, g.z) < 0, zf = g.zoom || 1, dist = (bajoTecho ? 6.5 : 9) * zf, alto = (bajoTecho ? 3.4 : 5.5) * zf;
  let dd = dist; for (let t = 0.6; t <= dist; t += 0.3) { if (!libreEn(g.x - f[0] * t, g.z - f[1] * t)) { dd = Math.max(1.6, t - 0.5); break; } }
  const cp = new THREE.Vector3(g.x - f[0] * dd, g.y + alto * (0.55 + 0.45 * dd / dist), g.z - f[1] * dd);
  camera.position.lerp(cp, Math.min(1, dt * 6)); camera.lookAt(g.x + f[0] * 7, g.y + 1.6, g.z + f[1] * 7);
  // salpicaduras en los pies
  salpPies.visible = hAgua > 0.3;
  if (salpPies.visible) { for (let i = 0; i < NP; i++) { pVida[i] -= dt * 2.5; if (pVida[i] <= 0 && (moviendo || Math.random() < 0.05)) { pVida[i] = 1; pPos.set([g.x + (Math.random() - 0.5) * 0.6, g.y + hAgua / 100, g.z + (Math.random() - 0.5) * 0.6], i * 3); pVel.set([(Math.random() - 0.5) * 2, 1.5 + Math.random() * 2, (Math.random() - 0.5) * 2], i * 3); }
      if (pVida[i] > 0) { pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt; pVel[i * 3 + 1] -= 9 * dt; } else pPos[i * 3 + 1] = -10; }
    pies.attributes.position.needsUpdate = true; if (moviendo && Math.random() < dt * 4) Sonido.salpicar(); }
  // limpiar manteniendo presionado
  const pr = $('prompt');
  if (estado === 'prep') {
    let cerca = null, dmin = 2.4; items.forEach(it => { if (it.limpio) return; const d = Math.hypot(it.x - g.x, it.z - g.z); if (d < dmin) { dmin = d; cerca = it; } if (it.ring) { it.ring.material.opacity = 0.5 + Math.sin(now / 200) * 0.3; it.ring.scale.setScalar(1 + Math.sin(now / 300) * 0.08); } });
    const presiona = teclas.has('e') || teclas.has(' ') || g.accion;
    const rdt = Math.min(0.25, (now - (g.ultHold || now)) / 1000); g.ultHold = now;
    const [bI, bD] = avatar.userData.brazos; bI.rotation.z = 0; bD.rotation.z = 0;
    if (cerca) { g.hold = presiona ? g.hold + rdt : Math.max(0, g.hold - rdt * 2); const fr = Math.min(1, g.hold / 0.7);
      const vig = modoJ === 'estudiante', hijos = cerca.mesh.children;
      if (vig) { cerca.mesh.rotation.y = presiona ? Math.sin(now / 45) * 0.25 * fr : 0; }
      else hijos.forEach((m, i) => m.visible = i >= Math.round(fr * 0.85 * hijos.length));
      if (presiona && fr < 1) {
        if (vig) { bD.rotation.x = -2.7; bD.rotation.z = Math.sin(now / 90) * 0.5; bI.rotation.x = -0.4; }
        else { bI.rotation.x = -1.1 + Math.sin(now / 55) * 0.55; bD.rotation.x = -1.1 - Math.sin(now / 55) * 0.55; }
        if (now - (g.ultFx || 0) > 150) { g.ultFx = now; const sp = pantalla(cerca.pos), rr = game.getBoundingClientRect();
          if (vig) flotar(sp.clientX - rr.left + (Math.random() - 0.5) * 40, sp.clientY - rr.top - 30, '!');
          else fxEn(sp.clientX - rr.left, sp.clientY - rr.top, NIVELES[nivel].granizo, 4);
          Sonido.blip(); try { navigator.vibrate && navigator.vibrate(8); } catch (e) {} }
        if (cerca.ring) cerca.ring.scale.setScalar(1 + fr * 0.6);
      }
      pr.style.display = 'flex'; pr.innerHTML = `<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" fill="none" stroke="#fff3" stroke-width="5"/><circle cx="18" cy="18" r="15" fill="none" stroke="#58CC02" stroke-width="5" stroke-dasharray="${fr * 94.2} 94.2" transform="rotate(-90 18 18)"/></svg><span>${matchMedia('(pointer:coarse)').matches ? 'Mantén' : 'Mantén <kbd>E</kbd>'} para ${modoJ === 'estudiante' ? 'avisar del problema en' : 'limpiar'} ${cerca.tipo === 'desagüe' ? 'el desagüe' : 'la bajante'}</span>`;
      $('accion').classList.add('listo');
      if (fr >= 1) { g.hold = 0; limpiar(cerca, pantalla(cerca.pos), true); }
    } else { g.hold = 0; pr.style.display = 'none'; $('accion').classList.remove('listo'); }
  } else { pr.style.display = 'none'; $('accion').classList.remove('listo'); }
  if (modoJ === 'familia' && estado === 'storm' && !fam.llego) { const dm = Math.hypot(g.x, g.z - 41) * 1.5;
    pr.style.display = 'flex'; pr.innerHTML = `<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" fill="#58CC02"/><path d="M11 18h12M18 12l6 6-6 6" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Punto de encuentro: <b>${Math.max(0, Math.round(dm))} m</b> · sigue las flechas verdes</span>`; }
  if (modoJ === 'familia' && estado === 'storm' && !fam.llego && Math.hypot(g.x, g.z - 41) < 3.4) { fam.llego = true; sumarXP(50); confeti(); Sonido.fanfarria();
    decir('¡Llegaste!', 'Estás en el punto de encuentro, lejos de los patios y de los muros. Aquí esperas a los chicos con calma, sin entrar a buscarlos.', [], 'celebra'); }
  // bajo la lluvia en el patio
  const av = $('aviso'), llueve = sim && !sim.fin && sim.t < sim.dur && !sim.pausa;
  if (estado === 'storm' && llueve && k >= 0) { g.bajoLluvia += dt; av.style.display = 'block';
    if (!g.avisado && g.bajoLluvia > 1.5) { g.avisado = true; decir('¡Sal del patio!', '¡Te estás mojando y el piso resbala! Ve a los corredores: sigue las flechas verdes.', [], 'enojado'); Sonido.mal(); } }
  else av.style.display = 'none';
}

{ const hud = $('hud'), h = hud.querySelector('h3'); let d = null;
  h.addEventListener('pointerdown', e => { const r = hud.getBoundingClientRect(), g = game.getBoundingClientRect(); d = {dx: e.clientX - r.left, dy: e.clientY - r.top, g}; h.setPointerCapture(e.pointerId); e.stopPropagation(); });
  h.addEventListener('pointermove', e => { if (!d) return; Object.assign(hud.style, {left: Math.max(0, Math.min(d.g.width - hud.offsetWidth, e.clientX - d.g.left - d.dx)) + 'px', top: Math.max(0, Math.min(d.g.height - hud.offsetHeight, e.clientY - d.g.top - d.dy)) + 'px', right: 'auto', transform: 'none'}); });
  h.addEventListener('pointerup', () => d = null); }
// ================== RUTAS SEGURAS (propuesta para conversar) ==================
const rutas = new THREE.Group(); scene.add(rutas); rutas.visible = false;
let verRutas = false;
const CAMINOS = [[[-8.4, 0.5], [0, 0.5], [0, 10], [0, 22], [0, 26.2], [0, 31], [0, 40]], [[8.3, 0.5], [0, 0.5]], [[-16.4, -11.7], [-8.4, -11.7], [-8.4, 0.5]], [[16, -11.7], [8.3, -11.7], [8.3, 0.5]]];
const flechas = [];
{
  const verde = new THREE.MeshBasicMaterial({color: '#58CC02', transparent: true, opacity: 0.85});
  CAMINOS.forEach(cm => { for (let i = 0; i < cm.length - 1; i++) { const [a, b] = [cm[i], cm[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.05, L + 0.55), verde); m.position.set((a[0] + b[0]) / 2, Math.max(sueloEn(a[0], a[1]), sueloEn(b[0], b[1])) + 0.05, (a[1] + b[1]) / 2); m.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); rutas.add(m); } });
  const cg = new THREE.ConeGeometry(0.45, 0.9, 3); cg.rotateX(Math.PI / 2);
  CAMINOS.forEach(cm => { let total = 0; const seg = []; for (let i = 0; i < cm.length - 1; i++) { const L = Math.hypot(cm[i + 1][0] - cm[i][0], cm[i + 1][1] - cm[i][1]); seg.push([cm[i], cm[i + 1], total, L]); total += L; }
    for (let d = 0; d < total; d += 3) { const m = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({color: '#ffffff'})); rutas.add(m); flechas.push({m, seg, total, d0: d}); } });
  const pe = new THREE.Mesh(new THREE.RingGeometry(2.4, 3.1, 32), new THREE.MeshBasicMaterial({color: '#58CC02', side: THREE.DoubleSide})); pe.rotation.x = -Math.PI / 2; pe.position.set(0, 0.2, 41); rutas.add(pe);
  const asta = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4, 6), mat('#ffffff')); asta.position.set(0, 2.1, 41); rutas.add(asta);
  const band = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1), new THREE.MeshBasicMaterial({color: '#58CC02', side: THREE.DoubleSide})); band.position.set(0.95, 3.5, 41); rutas.add(band);
  PATIO.forEach(p => { const z = new THREE.Mesh(new THREE.PlaneGeometry(p.x1 - p.x0, p.z1 - p.z0), new THREE.MeshBasicMaterial({color: '#FF3D68', transparent: true, opacity: 0.25, depthWrite: false})); z.rotation.x = -Math.PI / 2; z.position.set((p.x0 + p.x1) / 2, PISO + 0.06, (p.z0 + p.z1) / 2); z.userData.zona = 1; rutas.add(z); });
}
function actualizarRutas(dt, now) {
  rutas.visible = verRutas || (guard.on && (estado === 'storm' || estado === 'result'));
  if (!rutas.visible) return;
  flechas.forEach(fl => { const d = (fl.d0 + now / 1000 * 2.5) % fl.total, s = fl.seg.find(([, , ini, L]) => d >= ini && d <= ini + L) || fl.seg.at(-1), [a, b, ini, L] = s, t = (d - ini) / L;
    const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; fl.m.position.set(x, sueloEn(x, z) + 0.12, z); fl.m.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); });
  rutas.children.forEach(c => { if (c.userData.zona) c.material.opacity = 0.18 + Math.abs(Math.sin(now / 500)) * 0.2; });
}
$('mRutas').onclick = () => { Sonido.iniciar(); Sonido.pop(); verRutas = !verRutas; $('mRutas').setAttribute('aria-pressed', verRutas);
  if (!verRutas) { callar(); return; }
  controls.autoRotate = false; irA([0, 95, 120], [0, 0, 18]);
  decir('Rutas seguras', 'Verde: el camino por los corredores hasta el punto de encuentro, en el Parque Sucre. Rojo: los patios, que se llenan de agua. Es una propuesta del equipo para conversar, no un plan oficial.',
    [['Entendido', () => {}, 'g'], ['Ver el punto de encuentro', () => { irA([0, 30, 75], [0, 2, 41]); decir('Punto de encuentro (propuesta)', 'Lejos de los patios y de los muros altos, con espacio abierto. Antes de usarlo, el colegio y la Gestión de Riesgos deben confirmarlo en su plan oficial.', [['Entendido', () => {}, 'g'], ['Ocultar rutas', () => $('mRutas').click(), 'w']], 'feliz'); }, 'b'], ['Ocultar rutas', () => $('mRutas').click(), 'w']], 'feliz'); };

// ================== BUCLE ==================
const reloj = new THREE.Clock(); let tormenta = 0, flash = 0, wasRaining = false, sacudir = 0, truenoPend = 0;
function resize() { const w = game.clientWidth, h = game.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(game); resize();
const v3 = new THREE.Vector3(), SOLF = new THREE.Color('#cfe9f6'), TORF = new THREE.Color('#7c8790');
function proyectar(el, pos) {
  v3.copy(pos).project(camera); const ok = v3.z < 1 && Math.abs(v3.x) < 1.1 && Math.abs(v3.y) < 1.1;
  el.style.visibility = ok ? 'visible' : 'hidden'; if (ok) { el.style.left = (v3.x + 1) / 2 * game.clientWidth + 'px'; el.style.top = (1 - v3.y) / 2 * game.clientHeight + 'px'; }
}
let visible = true; new IntersectionObserver(e => visible = e[0].isIntersecting).observe(game);
function comentar(h) {
  const d = sim.dicho, m = Math.max(...h), sucio = items.some(i => i.tipo === 'desagüe' && !i.limpio);
  if (m > 3 && !d.a) { d.a = 1; decir('¡Ya pasó la suela!', 'El agua del patio ya pasa los 3 cm. Si los desagües están tapados, va a seguir subiendo.', [], 'preocupado'); }
  else if (m > 8 && !d.b) { d.b = 1; decir('¡Grrr, casi al tobillo!', sucio ? '¡Los desagües tapados no dejan salir el agua! Esto moja los muros y la biblioteca.' : 'Es tanta lluvia que ni los desagües limpios alcanzan.', [], 'enojado'); }
  else if (sim.t > sim.dur * 0.3 && m < 0.3 && !d.c) { d.c = 1; decir('¡Así se hace!', 'Los desagües se están llevando el agua. El patio sigue casi seco.', [], 'celebra'); }
}
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(reloj.getDelta(), 0.05), now = performance.now();
  if (!visible) return;
  if (guard.on) actualizarGuardian(dt, now);
  else { if (camTo) { camera.position.lerp(camTo.p, 0.05); controls.target.lerp(camTo.t, 0.05); if (camera.position.distanceTo(camTo.p) < 0.5) camTo = null; }
  controls.update(); }
  actualizarRutas(dt, now); aspas.rotation.y += dt * (2 + tormenta * 10);
  if (estado === 'prep') {
    const r = Math.max(0, (prepFin - now) / 1000); $('timerT').textContent = 'Quedan ' + Math.ceil(r) + ' s';
    if (r < 5) { if (!$('timer').classList.contains('urge')) { $('timer').classList.add('urge'); decir('¡Se acaba el tiempo!', '¡Apúrate, ya vienen las nubes!', [], 'nervioso'); } if (Math.ceil(r) !== ultTic) { ultTic = Math.ceil(r); Sonido.tic(); } }
    if (r <= 0) { const s = items.filter(i => !i.limpio).length; empezarTormenta(); if (s) decir('¡Se acabó el tiempo!', `Quedaron ${s} cosas tapadas. Ahora el agua no va a tener por dónde salir…`, [], 'enojado'); }
  }
  if (estado === 'prep' && !guard.on && modoJ !== 'estudiante' && (NIVELES[nivel].rayos || NIVELES[nivel].granizo)) items.forEach(it => {
    if (!it.limpio && it.vida < it.max && now - it.ultToque > 2600) { it.vida++; it.ultToque = now; marcarToques(it); flotar(parseFloat(it.el.style.left), parseFloat(it.el.style.top) - 34, '¡Viento!'); } });
  items.forEach(it => { proyectar(it.el, it.pos); if (it.limpio && it.mesh.visible && now > it.t0) { const k = (now - it.t0) / 300; it.mesh.scale.setScalar(Math.max(0.01, 1 - k)); it.mesh.position.y += dt * 4; if (k >= 1) it.mesh.visible = false; } });
  labels.forEach((l, i) => { proyectar(l.el, l.pos); if ((estado === 'prep' && i < 2) || (i === 4 && !(verHumedad || estado === 'result' || estado === 'storm')) || (i === 5 && !rutas.visible)) l.el.style.visibility = 'hidden'; });
  const raining = !!(sim && !sim.fin && sim.t < sim.dur);
  let h = [0, 0];
  if (sim && !sim.fin && !sim.pausa) {
    h = paso(sim, sim.vel * dt); medidor(h);
    humedad = humedad.map((x, k) => x + h[k] * sim.vel * dt);
    const mins = Math.min(sim.t, sim.dur);
    $('clockT').textContent = sim.t < sim.dur ? (sim.dur >= 120 ? `Hora ${fmt(mins / 60)} de ${sim.dur / 60}` : `Minuto ${Math.floor(mins)} de ${sim.dur}`) : 'Ya paró de llover';
    $('clockS').textContent = `${fmt(sim.P)} mm en ${sim.dur >= 120 ? sim.dur / 60 + ' h' : sim.dur + ' min'} · desagüe ${fmt(sim.q[0] + sim.q[1], 0)} L/s`;
    aguas.forEach((w, k) => { w.position.y = PISO + 0.01 + h[k] / 100 * sim.exag; w.material.opacity = h[k] > 0.05 ? Math.min(0.88, 0.4 + h[k] / 15) : 0; });
    if (estado === 'storm') { if (respuestas.length === 0 && sim.t > sim.dur * 0.5) preguntar('durante'); else comentar(h); }
    if (estado === 'libreRun') dibujar(libreFull, sim);
    if (sim.fin) { lluvia.visible = granizo.visible = false; if (estado === 'storm') preguntar('despues', resultado); if (estado === 'libreRun') estado = 'libre'; }
  } else if (sim) h = sim.vol.map(v => v / PATIO_UNO * 100);
  if (wasRaining && !raining && sim) { lluvia.visible = granizo.visible = false; ninos.forEach(c => c.dest = null); }
  wasRaining = raining;
  tormenta += ((raining ? 1 : 0) - tormenta) * Math.min(1, dt * 1.5);
  const inten = sim ? Math.min(1, 0.3 + sim.P / sim.dur * 60 / 40) : 0;
  Sonido.lluvia(raining && !sim.pausa ? inten : 0);
  // rayos
  const rayos = (estado === 'storm' && NIVELES[nivel].rayos) || (estado === 'libreRun' && sim && sim.T >= 25);
  if (raining && rayos && Math.random() < dt * 0.3) { flash = 1; sacudir = 0.5; truenoPend = now + 250; cara('sorpresa'); }
  if (truenoPend && now > truenoPend) { truenoPend = 0; Sonido.trueno(); }
  flash = Math.max(0, flash - dt * 4); sacudir = Math.max(0, sacudir - dt);
  cielo.uniforms.t.value = tormenta; cielo.uniforms.flash.value = flash;
  scene.fog.color.copy(SOLF).lerp(TORF, tormenta);
  sun.intensity = 0.95 - tormenta * 0.55 + flash * 1.5; hemi.intensity = 0.75 - tormenta * 0.25 + flash;
  nubeMat.color.setRGB(1 - tormenta * 0.5, 1 - tormenta * 0.48, 1 - tormenta * 0.45);
  techoMat.shininess = techo2Mat.shininess = 10 + tormenta * 80; techoMat.specular.setScalar(0.07 + tormenta * 0.45); techo2Mat.specular.copy(techoMat.specular);
  techoMat.color.setRGB(0.78 - tormenta * 0.18, 0.27 - tormenta * 0.06, 0.23 - tormenta * 0.05); techo2Mat.color.setRGB(0.72 - tormenta * 0.17, 0.24 - tormenta * 0.05, 0.2 - tormenta * 0.04);
  vMat.emissive.setRGB(tormenta * 0.45, tormenta * 0.38, tormenta * 0.15);
  focos.forEach(f => f.material.color.setRGB(1, 0.95, 0.75 - tormenta * 0.3));
  nubes.forEach((n, i) => { n.position.x += dt * (2 + i % 3); if (n.position.x > 180) n.position.x = -180; n.position.y += ((raining ? 42 : 60) - n.position.y) * dt * 0.3; });
  arboles.forEach(a => a.f.rotation.z = Math.sin(now / 600 + a.fase) * (0.02 + tormenta * 0.08));
  const bp = bandera.geometry.attributes.position; for (let i = 0; i < bp.count; i++) { const x = bp.getX(i); bp.setZ(i, Math.sin(now / 200 + x * 2) * 0.12 * (x + 1.4)); } bp.needsUpdate = true;
  pajaros.forEach(p => { p.a += p.v * dt; p.g.position.set(Math.cos(p.a) * p.r, p.y, Math.sin(p.a) * p.r); p.g.rotation.y = -p.a; p.g.children.forEach(c => c.rotation.z = c.userData.s * Math.sin(now / 120) * 0.5); p.g.visible = tormenta < 0.4; });
  paseantes.forEach(p => { p.a += p.v * dt * (1 + tormenta * 4); p.g.position.x = Math.cos(p.a) * p.r * 1.3; p.g.position.z = 49.5 + Math.sin(p.a) * p.r * 0.5; p.g.rotation.y = -p.a + (p.v > 0 ? 0 : Math.PI); p.g.visible = tormenta < 0.6; });
  if (lluvia.visible) {
    gotasG.setDrawRange(0, Math.floor(NG * inten) * 2);
    for (let i = 0; i < NG; i++) { const j = i * 6; let y = gPos[j + 1] - vel[i] * dt; if (y < 0) y += 60; gPos[j + 1] = y; gPos[j + 4] = y - 1.4; }
    gotasG.attributes.position.needsUpdate = true;
  }
  if (granizo.visible) { for (let i = 0; i < NH; i++) { let y = hPos[i * 3 + 1] - 30 * dt; if (y < 0) y += 60; hPos[i * 3 + 1] = y; } granG.attributes.position.needsUpdate = true; }
  // salpicaduras y ondas en los patios
  salpicaduras.visible = raining;
  if (raining) {
    for (let i = 0; i < NS; i++) { sVida[i] -= dt * 3; if (sVida[i] <= 0) { sVida[i] = Math.random(); const p = PATIO[i % 2]; sPos[i * 3] = p.x0 + Math.random() * (p.x1 - p.x0); sPos[i * 3 + 2] = p.z0 + Math.random() * (p.z1 - p.z0); }
      const k = i % 2; sPos[i * 3 + 1] = PISO + 0.02 + (h[k] || 0) / 100 * (sim ? sim.exag : 1) + Math.sin(sVida[i] * Math.PI) * 0.35; }
    salpic.attributes.position.needsUpdate = true;
  }
  ondas.forEach(o => { const hk = h[o.k] || 0; if (!raining || hk < 0.05) { o.r.material.opacity = 0; return; }
    o.vida += dt * 1.4; if (o.vida > 1) { o.vida = 0; o.r.position.set(o.p.x0 + 1 + Math.random() * (o.p.x1 - o.p.x0 - 2), 0, o.p.z0 + 1 + Math.random() * (o.p.z1 - o.p.z0 - 2)); }
    o.r.position.y = PISO + 0.03 + hk / 100 * sim.exag; o.r.scale.setScalar(1 + o.vida * 5); o.r.material.opacity = (1 - o.vida) * 0.8; });
  aguas.forEach(w => { if (w.material.opacity > 0) { const p = w.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(now / 300 + p.getX(i) * 1.7 + p.getZ(i) * 1.3) * 0.02 * (0.3 + tormenta)); p.needsUpdate = true; } });
  // humedad: base documentada (tesis UNACH 2024) + lo que deja el agua estancada
  const mostrarH = verHumedad || estado === 'storm' || estado === 'result';
  manchas.forEach(m => m.m.material.opacity = mostrarH ? Math.min(0.95, 0.3 + humedad[m.k] / 900) : 0);
  ninos.forEach((c, i) => {
    let d = c.dest;
    if (!d) { if (!c.wander || Math.random() < dt * 0.3) c.wander = [c.p.x0 + 1 + Math.random() * (c.p.x1 - c.p.x0 - 2), c.p.z0 + 1 + Math.random() * (c.p.z1 - c.p.z0 - 2)]; d = c.wander; }
    const dx = d[0] - c.g.position.x, dz = d[1] - c.g.position.z, L = Math.hypot(dx, dz), sp = (c.dest ? 6 : 1.5) * dt;
    if (L > 0.1) { c.g.position.x += dx / L * Math.min(sp, L); c.g.position.z += dz / L * Math.min(sp, L); c.g.rotation.y = Math.atan2(dx, dz); c.g.position.y = PISO + Math.abs(Math.sin(now / 120 + i)) * 0.12; }
  });
  const off = sacudir > 0 ? new THREE.Vector3((Math.random() - 0.5) * sacudir, (Math.random() - 0.5) * sacudir, 0) : null;
  if (off) camera.position.add(off);
  renderer.render(scene, camera);
  if (off) camera.position.sub(off);
}
menu(); frame();
}
