// Visor del Colegio Pedro Vicente Maldonado: modelo 3D + balance de agua de los patios.
// La física replica 02_Proceso/simulacion/balance_patio.py (mismas ecuaciones y supuestos).
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";

// ------------------------------------------------------------------ física (capa 3)
const G = 9.81, C_TECHO = 0.95;
const PATIOS = { este: { techo: 729.57, piso: 259.67 }, oeste: { techo: 727.46, piso: 252.22 } };
const A_PB = (70.5 * 47.5 - 512) / 2;
const REJ = { lado: 0.5, libre: 0.5, Cd: 0.6, Cw: 1.66 };
const TUBO = { S: 0.01, n: 0.013 };

function idf(tMin, T) { // INAMHI M0057 (Cuadro 27, p. 55), i en mm/h
  const t = Math.min(1440, Math.max(5, tMin));
  if (t <= 30) return 131.53 * T ** 0.2070 * t ** -0.5414;
  if (t <= 120) return 280.338 * T ** 0.1894 * t ** -0.7605;
  return 563.875 * T ** 0.1553 * t ** -0.8814;
}
function qTubo(D) { const A = Math.PI * D * D / 4, R = D / 4; return A * R ** (2 / 3) * TUBO.S ** 0.5 / TUBO.n; }
function qDesague(h, bloqueo, fCalle, qMax) {
  if (h <= 0) return 0;
  const P = 4 * REJ.lado, A = REJ.lado ** 2 * REJ.libre;
  const v = REJ.Cw * P * h ** 1.5, o = REJ.Cd * A * Math.sqrt(2 * G * h);
  return Math.min(Math.min(v, o) * (1 - bloqueo), qMax * fCalle);
}
function simular(p, iMMh, durMin, bloqueo, fCalle, D, umbral, tTotal = 180, dt = 2) {
  const capt = C_TECHO * p.techo + p.piso, qMax = qTubo(D), vU = umbral * p.piso;
  const altura = V => V <= vU ? V / p.piso : umbral + (V - vU) / (p.piso + A_PB);
  let V = 0, lluvia = 0, pico = 0; const serie = [];
  for (let t = 0; t <= tTotal * 60; t += dt) {
    const i = t < durMin * 60 ? iMMh / 1000 / 3600 : 0;
    const qin = i * capt, h = altura(V);
    V = Math.max(0, V + (qin - qDesague(h, bloqueo, fCalle, qMax)) * dt);
    lluvia += qin * dt;
    pico = Math.max(pico, altura(V));
    if (t % 30 === 0) serie.push(altura(V));
  }
  return { serie, lluvia, pico, paso: 30 };
}

// ------------------------------------------------------------------ estado de los mandos
const $ = s => document.querySelector(s);
const est = { T: 10, D: 30, i: Math.round(idf(30, 10) * 10) / 10, b: 0, tubo: 0.15, calle: false, esc: 0.15 };
$("#i").value = est.i;
const fmt = (x, d = 1) => x.toLocaleString("es-EC", { minimumFractionDigits: d, maximumFractionDigits: d });

function segmentos(sel, clave, conv, alCambiar) {
  $(sel).addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    $(sel).querySelectorAll("button").forEach(x => { x.classList.toggle("activo", x === b); x.setAttribute("aria-pressed", x === b); });
    est[clave] = conv(b.dataset[Object.keys(b.dataset)[0]]); alCambiar();
  });
}
const desdeIDF = () => { est.i = Math.round(idf(est.D, est.T) * 10) / 10; $("#i").value = est.i; actualizar(); };
segmentos("#seg-T", "T", Number, desdeIDF);
segmentos("#seg-D", "D", Number, desdeIDF);
segmentos("#seg-tubo", "tubo", Number, () => actualizar());
$("#i").addEventListener("input", e => { est.i = +e.target.value; actualizar(); });
$("#b").addEventListener("input", e => { est.b = +e.target.value / 100; actualizar(); });
$("#esc").addEventListener("input", e => { est.esc = +e.target.value / 100; actualizar(); });
$("#calle").addEventListener("change", e => { est.calle = e.target.checked; actualizar(); });

// ------------------------------------------------------------------ regla, cifras y curva
const REGLA_MAX = 0.30; // 30 cm de escala
(function marcasRegla() {
  const m = $("#marcas");
  for (let cm = 0; cm <= 30; cm += 1) {
    const s = document.createElement("span");
    s.style.bottom = `${(cm / 30) * 100}%`;
    if (cm % 5 === 0) s.textContent = cm; else s.className = "corta";
    m.appendChild(s);
  }
})();
let res = null;
function actualizar() {
  $("#o-i").textContent = `${fmt(est.i)} mm/h`;
  $("#o-b").textContent = `${Math.round(est.b * 100)} %`;
  $("#o-esc").textContent = `${Math.round(est.esc * 100)} cm`;
  const f = est.calle ? 0.3 : 1;
  res = {
    este: simular(PATIOS.este, est.i, est.D, est.b, f, est.tubo, est.esc),
    oeste: simular(PATIOS.oeste, est.i, est.D, est.b, f, est.tubo, est.esc),
  };
  const s = res.este.serie, hmax = res.este.pico;
  const kGal = s.findIndex(h => h > est.esc + 1e-6);
  const kFin = s.findIndex((h, k) => k * 30 > est.D * 60 && h < 0.005);
  $("#r-max").textContent = `${fmt(hmax * 100)} cm`;
  $("#r-vol").textContent = `${fmt(res.este.lluvia, 0)} m³`;
  $("#r-gal").textContent = kGal >= 0 ? `a los ${Math.round(kGal / 2)} min` : "No";
  $("#r-vac").textContent = kFin >= 0 ? `${Math.round(kFin / 2)} min` : "más de 3 h";
  $("#umbral").style.bottom = `${Math.min(1, est.esc / REGLA_MAX) * 100}%`;
  dibujarCurva(cursor);
  mostrar(cursor, hmax);
  if (typeof sincronizarTransporte === "function") sincronizarTransporte();
}
function dibujarCurva(k = null) {
  const s = res.este.serie, W = 600, Hh = 120, top = Math.max(est.esc * 1.25, Math.max(...s) * 1.1, 0.02);
  const x = j => (j / (s.length - 1)) * W, y = h => Hh - (h / top) * (Hh - 6);
  const lluvia = `<rect x="0" y="0" width="${x(est.D * 2)}" height="${Hh}" fill="#1CB0F6" opacity=".08"/>`;
  const um = `<line x1="0" x2="${W}" y1="${y(est.esc)}" y2="${y(est.esc)}" stroke="#c8463a" stroke-dasharray="4 4" stroke-width="1"/>`;
  const linea = s.map((h, j) => `${j ? "L" : "M"}${x(j).toFixed(1)},${y(h).toFixed(1)}`).join("");
  const area = `<path d="${linea}L${W},${Hh}L0,${Hh}Z" fill="#8fd3f7" opacity=".35"/>`;
  const cur = k !== null ? `<line x1="${x(k)}" x2="${x(k)}" y1="0" y2="${Hh}" stroke="#1F2547" stroke-width="1.5"/>` : "";
  $("#grafico").innerHTML = lluvia + um + area + `<path d="${linea}" fill="none" stroke="#1588C4" stroke-width="2"/>` + cur;
}
function mostrar(k, hmax) {
  const h = res.este.serie[k] ?? 0;
  $("#h-ahora").textContent = `${fmt(h * 100)} cm`;
  $("#agua").style.height = `${Math.min(1, h / REGLA_MAX) * 100}%`;
  const sobre = h > est.esc;
  document.querySelector(".lectura").classList.toggle("alerta", sobre);
  const lloviendo = k * 30 < est.D * 60 && reproduciendo;
  $("#estado").textContent = sobre ? "El agua entró a la galería y a las aulas" : lloviendo ? `Lloviendo ${fmt(est.i)} mm/h` :
    h > 0.002 ? (est.b >= 0.999 ? "Desagüe tapado: el agua no tiene por dónde salir" : "El patio se está vaciando") : "Sin agua acumulada";
  const min = Math.round(k / 2);
  $("#reloj").textContent = `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
  fijarAgua(h, res.oeste.serie[k] ?? 0);
  lluviaVisible(lloviendo ? est.i : 0);
}

// ------------------------------------------------------------------ escena 3D
const lienzo = $("#lienzo");
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true }); }
catch (e) { $("#cargando").textContent = "Este navegador no tiene WebGL: el modelo 3D no se puede mostrar, pero la simulación de la izquierda funciona."; throw e; }
const chico = matchMedia("(max-width: 980px)").matches;
renderer.setPixelRatio(Math.min(devicePixelRatio, chico ? 1.5 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const escena = new THREE.Scene();
escena.background = new THREE.Color(0xd6ecf7);
escena.fog = new THREE.Fog(0xd6ecf7, 160, 420);
const camara = new THREE.PerspectiveCamera(38, 1, 0.5, 2000);
const ctl = new OrbitControls(camara, lienzo);
ctl.enableDamping = true; ctl.maxPolarAngle = Math.PI * 0.495; ctl.minDistance = 6; ctl.maxDistance = 320;
escena.add(new THREE.HemisphereLight(0xdde8f2, 0x5a5040, 1.15));
const sol = new THREE.DirectionalLight(0xfff1dc, 2.4);
sol.position.set(-60, 110, 70); sol.castShadow = true;
sol.shadow.mapSize.set(chico ? 1024 : 2048, chico ? 1024 : 2048);
Object.assign(sol.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 300 });
sol.shadow.bias = -0.0004;
escena.add(sol);

const VISTAS = { // posiciones en coordenadas three (x, z_blender, -y_blender)
  aerea: [[-70, 72, 105], [0, 5, 0]], patio: [[-6, 46, 32], [15, 1, 0]],
  fachada: [[21, 1.8, 49], [-3, 9.5, 23]], trasera: [[-22, 22, -74], [0, 3, -36]],
};
let vuelo = null;
const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;
function irA(nombre, inmediato = sinMovimiento) {
  const [p, t] = VISTAS[nombre];
  if (inmediato) { camara.position.set(...p); ctl.target.set(...t); ctl.update(); return; }
  vuelo = { p0: camara.position.clone(), t0: ctl.target.clone(), p1: new THREE.Vector3(...p), t1: new THREE.Vector3(...t), k: 0 };
}
$(".camaras").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  document.querySelectorAll(".camaras button").forEach(x => x.classList.toggle("activo", x === b));
  irA(b.dataset.cam);
});

// agua: una caja por patio, ajustada a la huella de Agua_patio_* del modelo
const aguas = {};
const matAgua = new THREE.MeshPhysicalMaterial({ color: 0x2b6f9e, transparent: true, opacity: 0.78, roughness: 0.05, metalness: 0.1, clearcoat: 1 });
function crearAgua(nombre, obj) {
  const bb = new THREE.Box3().setFromObject(obj);
  obj.visible = false;
  const m = new THREE.Mesh(new THREE.BoxGeometry(bb.max.x - bb.min.x, 1, bb.max.z - bb.min.z), matAgua);
  m.position.set((bb.min.x + bb.max.x) / 2, bb.min.y, (bb.min.z + bb.max.z) / 2);
  m.userData.base = bb.min.y; m.visible = false; escena.add(m); aguas[nombre] = m;
}
function fijarAgua(hEste, hOeste) {
  for (const [n, h] of [["este", hEste], ["oeste", hOeste]]) {
    const m = aguas[n]; if (!m) continue;
    const hh = Math.min(h, 0.6); m.visible = hh > 0.002;
    m.scale.y = Math.max(hh, 0.001); m.position.y = m.userData.base + m.scale.y / 2;
  }
}

// lluvia: segmentos que caen sobre el edificio
const N_GOTAS = 6000;
const posG = new Float32Array(N_GOTAS * 6), velG = new Float32Array(N_GOTAS);
for (let k = 0; k < N_GOTAS; k++) {
  const x = (Math.random() - 0.5) * 90, z = (Math.random() - 0.5) * 70, y = Math.random() * 40;
  posG.set([x, y, z, x, y - 0.6, z], k * 6); velG[k] = 14 + Math.random() * 6;
}
const geoG = new THREE.BufferGeometry(); geoG.setAttribute("position", new THREE.BufferAttribute(posG, 3));
const matG = new THREE.LineBasicMaterial({ color: 0xdfe8ef, transparent: true, opacity: 0 });
const gotas = new THREE.LineSegments(geoG, matG); escena.add(gotas);
let densidad = 0;
function lluviaVisible(i) { densidad = i; matG.opacity = Math.min(0.55, i / 120); geoG.setDrawRange(0, Math.floor(Math.min(1, i / 80) * N_GOTAS) * 2); }

// carga del modelo
const draco = new DRACOLoader().setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");
new GLTFLoader().setDRACOLoader(draco).load("assets/colegio.glb", g => {
  g.scene.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    if (o.name.startsWith("Agua_patio_1")) crearAgua("oeste", o);
    if (o.name.startsWith("Agua_patio_2")) crearAgua("este", o);
  });
  escena.add(g.scene);
  $("#cargando").hidden = true;
  actualizar();
}, undefined, () => { $("#cargando").textContent = "No se pudo cargar el modelo 3D (assets/colegio.glb)."; });

// reproducción de la tormenta: 3 h en ~24 s a ×1, con pausa, línea de tiempo y velocidad
let reproduciendo = false, cursor = 0, acum = 0, velocidad = 1;
const totalPasos = () => (res ? res.este.serie.length - 1 : 360);
function sincronizarTransporte() {
  $("#tiempo").max = totalPasos(); $("#tiempo").value = cursor;
  $("#t-lectura").textContent = `${Math.round(cursor / 2)} / ${Math.round(totalPasos() / 2)} min`;
  $("#play").textContent = reproduciendo ? "❚❚" : "▶";
  $("#play").setAttribute("aria-label", reproduciendo ? "Pausar" : "Reproducir");
}
function irAlPaso(k) { cursor = Math.max(0, Math.min(totalPasos(), k)); acum = 0; mostrar(cursor); dibujarCurva(cursor); sincronizarTransporte(); }
function reproducir(desdeCero = false) {
  if (desdeCero || cursor >= totalPasos()) cursor = 0;
  reproduciendo = true; sincronizarTransporte();
}
$("#simular").addEventListener("click", () => {
  irA("patio");
  document.querySelectorAll(".camaras button").forEach(x => x.classList.toggle("activo", x.dataset.cam === "patio"));
  reproducir(true);
});
$("#play").addEventListener("click", () => { reproduciendo ? (reproduciendo = false, sincronizarTransporte()) : reproducir(); });
$("#reinicio").addEventListener("click", () => { reproduciendo = false; irAlPaso(0); });
$("#tiempo").addEventListener("input", e => { reproduciendo = false; irAlPaso(+e.target.value); });
$("#grafico").addEventListener("click", e => {
  const r = e.currentTarget.getBoundingClientRect();
  reproduciendo = false; irAlPaso(Math.round(((e.clientX - r.left) / r.width) * totalPasos()));
});
$("#seg-vel").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  velocidad = +b.dataset.v;
  $("#seg-vel").querySelectorAll("button").forEach(x => { x.classList.toggle("activo", x === b); x.setAttribute("aria-pressed", x === b); });
});
document.addEventListener("keydown", e => { if (e.code === "Space" && e.target === document.body) { e.preventDefault(); $("#play").click(); } });

function tamano() {
  const r = lienzo.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false); camara.aspect = r.width / r.height; camara.updateProjectionMatrix();
}
new ResizeObserver(tamano).observe(lienzo);
irA("aerea", true);
const reloj = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(reloj.getDelta(), 0.05);
  if (vuelo) {
    vuelo.k = Math.min(1, vuelo.k + dt / 1.4);
    const e = 1 - (1 - vuelo.k) ** 3;
    camara.position.lerpVectors(vuelo.p0, vuelo.p1, e); ctl.target.lerpVectors(vuelo.t0, vuelo.t1, e);
    if (vuelo.k >= 1) vuelo = null;
  }
  if (reproduciendo && res) {
    acum += dt * 15 * velocidad; // 15 pasos de 30 s por segundo a ×1
    let cambio = false;
    while (acum >= 1 && cursor < res.este.serie.length - 1) { cursor++; acum -= 1; cambio = true; }
    if (cambio) { mostrar(cursor); dibujarCurva(cursor); sincronizarTransporte(); }
    if (cursor >= res.este.serie.length - 1) { reproduciendo = false; sincronizarTransporte(); }
  }
  if (densidad > 0) {
    for (let k = 0; k < N_GOTAS; k++) {
      const o = k * 6; let y = posG[o + 1] - velG[k] * dt;
      if (y < 0) y = 40 + Math.random() * 5;
      posG[o + 1] = y; posG[o + 4] = y - 0.6;
    }
    geoG.attributes.position.needsUpdate = true;
  }
  ctl.update();
  renderer.render(escena, camara);
});
