/* "Para ti": cada persona elige quién es y Brim le arma su propio recorrido.
   También guarda dos ajustes de lectura: letra grande y menos movimiento. */
(() => {
  const PERFILES = {
    estudiante: {nombre: 'Estudiante', ico: 'persona', color: '#58CC02', frase: 'Aprende jugando qué hacer cuando llueve fuerte.',
      pasos: [
        ['tormenta', 'Juega el nivel 1', 'Limpia canaletas y desagües antes de que llegue el aguacero.', 'juego', null, () => document.getElementById('mJugar')?.click()],
        ['escoba', 'Antes, durante, después', 'Clasifica las cartas: ¿qué se hace y qué nunca se hace?', 'hacer', '#qh'],
        ['edificio', 'Recorre la maqueta 3D', 'Gira el colegio y mira cómo se llena el patio en el video.', 'carton', '.visor-wrap'],
        ['ruta', 'Aprende la ruta segura', 'Por los corredores hasta el punto de encuentro, lejos de los patios.', 'juego', null, () => { const b = document.getElementById('mRutas'); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); }]]},
    docente: {nombre: 'Docente', ico: 'libros', color: '#1CB0F6', frase: 'Material listo para llevar al aula en una hora de clase.',
      pasos: [
        ['libros', 'Actividad para el aula', 'Guía paso a paso, con preguntas para conversar.', 'hacer', '.actividad'],
        ['megafono', 'Cartel "Cada gota cuenta"', 'Descárgalo en PDF e imprímelo para el aula o el pasillo.', 'hacer', '.cartel-box'],
        ['edificio', 'Maqueta de cartón', 'Plantillas A4 a escala 1:300 para armar en grupo.', 'carton', '#plantillas, .hojas'],
        ['check', 'Prueba del mensaje', 'Pregunta a tus estudiantes si entienden el mensaje y anota sus respuestas.', 'como', '#prueba']]},
    familia: {nombre: 'Familia o vecino', ico: 'corazon', color: '#FF4B9B', frase: 'Lo esencial en 3 minutos, sin tecnicismos.',
      pasos: [
        ['alerta', 'El mensaje principal', 'Por qué el peligro está en los patios del colegio.', 'colegio', '.mensaje'],
        ['mapa', 'Mapa de peligros y zonas seguras', 'Lluvia, sismo, ceniza y a dónde ir para estar a salvo.', 'mapa', '.mapa3d-wrap'],
        ['paraguas', 'Qué hacer en casa y en la calle', 'Antes, durante y después de un aguacero.', 'hacer', '#pasos'],
        ['ruta', 'Punto de encuentro', 'Dónde recoger a los chicos (propuesta: Parque Sucre).', 'juego', null, () => { const b = document.getElementById('mRutas'); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); }]]},
    personal: {nombre: 'Personal y directivos', ico: 'escoba', color: '#FF9600', frase: 'Qué revisar y cuándo para que el agua no se quede.',
      pasos: [
        ['check', 'Lista de mantenimiento', 'Canaletas, bajantes y desagües: antes de febrero y de octubre.', 'hacer', '#pasos'],
        ['lluvia', 'Cuándo llueve más', 'Los meses en que hay que tener todo limpio.', 'datos', '#datos', () => document.querySelector('#datos [data-t="cuando"]')?.click()],
        ['patio', 'Cuánta agua puede juntarse', 'Dos modelos llegan a lo mismo: hasta unos 11 cm con desagüe tapado.', 'carton', '.dos-modelos'],
        ['lupa', 'Ficha del colegio', 'Llena y descarga la ficha con los datos de su sede.', 'hacer', '#ficha']]},
    tecnico: {nombre: 'Técnico o jurado', ico: 'lupa', color: '#CE82FF', frase: 'Método, datos, versiones de ERA5 y límites.',
      pasos: [
        ['lluvia', 'Gráficos con filtros', '20 gráficos de ERA5-Land y la estación ESPOCH.', 'datos', '#datos'],
        ['bajante', 'La cuenta en 3 pasos', 'Del aguacero del INAMHI a los centímetros en el patio.', 'como', '.formula'],
        ['lupa', '¿Qué versión de ERA5?', 'ERA5 frente a ERA5-Land, comparadas con la estación.', 'como', '.versiones'],
        ['alerta', 'Límites y reproducibilidad', 'Lo que Brim no es, y cómo repetirlo en Colab.', 'como', '.limites']]}
  };
  const $ = s => document.querySelector(s);
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const leer = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const ico = k => (window.ICO && ICO[k]) ? ICO[k]() : '';

  const css = document.createElement('style');
  css.textContent = `
#ptBtn{position:fixed;right:14px;bottom:136px;z-index:70;border:0;border-radius:999px;background:#fff;color:#24323d;font:600 15px Fredoka,sans-serif;padding:8px 16px 8px 8px;min-height:44px;display:flex;gap:8px;align-items:center;cursor:pointer;box-shadow:0 4px 0 #d0d7de,0 8px 20px rgba(0,0,0,.18)}
#ptBtn:active{transform:translateY(3px);box-shadow:0 1px 0 #d0d7de}#ptBtn .ico3{width:30px;height:30px}
body:has(#game.guard:not([hidden])) #ptBtn{display:none}
@media(max-width:700px){body:has(#game:not([hidden])) #ptBtn{display:none}}
#pt{position:fixed;inset:0;z-index:120;background:rgba(20,30,40,.55);display:none;align-items:center;justify-content:center;padding:14px;backdrop-filter:blur(4px)}
#pt.on{display:flex}
#pt .caja{background:#fff;border-radius:24px;max-width:860px;width:100%;max-height:92vh;overflow:auto;padding:22px 22px 18px;box-shadow:0 20px 60px rgba(0,0,0,.35);animation:ptIn .35s cubic-bezier(.3,1.4,.5,1)}
@keyframes ptIn{from{transform:scale(.92) translateY(20px);opacity:0}}
#pt h2{font:700 26px Fredoka,sans-serif;margin:0 0 4px;color:#24323d}#pt .sub{margin:0 0 14px;color:#56636d;font-weight:700}
#pt .cerrar{float:right;width:38px;height:38px;border-radius:50%;border:2px solid #e5e5e5;background:#fff;font:800 22px/1 Nunito;cursor:pointer;color:#777}
.pt-perfiles{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-bottom:16px}
.pt-perfiles button{border:2px solid #e5e5e5;border-bottom-width:5px;border-radius:18px;background:#fff;padding:10px 6px;cursor:pointer;font:600 14px Fredoka,sans-serif;color:#24323d;display:flex;flex-direction:column;align-items:center;gap:6px;transition:transform .15s}
.pt-perfiles button:hover{transform:translateY(-2px)}.pt-perfiles .ico3{width:48px;height:48px}
.pt-perfiles button[aria-pressed=true]{border-color:var(--c);background:color-mix(in srgb,var(--c) 12%,#fff)}
.pt-ruta{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
.pt-paso{display:flex;gap:12px;align-items:center;border:2px solid #eef1f3;border-radius:18px;padding:12px;text-align:left;background:#fbfcfd;cursor:pointer;font:inherit;color:inherit;transition:transform .15s,border-color .15s}
.pt-paso:hover{transform:translateY(-2px);border-color:var(--c)}.pt-paso .ico3{width:46px;height:46px;flex:none}
.pt-paso b{display:block;font:600 16px Fredoka,sans-serif;color:#24323d}.pt-paso small{display:block;color:#56636d;font-weight:700;font-size:13px;margin-top:2px}
.pt-paso .n{margin-left:auto;flex:none;width:30px;height:30px;border-radius:50%;background:var(--c);color:#fff;display:grid;place-items:center;font:700 15px Fredoka}
.pt-paso.hecho .n{background:#58CC02}.pt-paso.hecho .n::after{content:'✓'}.pt-paso.hecho .n span{display:none}
.pt-frase{font-weight:800;color:var(--c);margin:0 0 10px}
.pt-ajustes{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px;padding-top:14px;border-top:2px dashed #eef1f3;align-items:center}
.pt-ajustes label{display:flex;gap:8px;align-items:center;font-weight:800;color:#24323d;cursor:pointer;background:#f4f6f8;border-radius:999px;padding:8px 14px}
.pt-ajustes input{width:20px;height:20px;accent-color:#1CB0F6}
.pt-ajustes .nota{font-size:12.5px;color:#56636d;font-weight:700;flex-basis:100%}
.pt-foco{outline:4px solid #FFC800;outline-offset:6px;border-radius:16px;transition:outline-color 1.5s}
html.letra-grande{font-size:112.5%}html.letra-grande body{font-size:1.1em}
html.calma *,html.calma *::before,html.calma *::after{animation-duration:.001s!important;animation-iteration-count:1!important;transition-duration:.001s!important;scroll-behavior:auto!important}
@media(max-width:760px){.pt-perfiles{grid-template-columns:repeat(3,1fr)}.pt-ruta{grid-template-columns:1fr}#ptBtn{bottom:132px;padding:6px 12px 6px 6px;font-size:14px}}`;
  document.head.appendChild(css);

  const btn = document.createElement('button'); btn.id = 'ptBtn'; btn.setAttribute('aria-haspopup', 'dialog');
  document.body.appendChild(btn);
  const caja = document.createElement('div'); caja.id = 'pt'; caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true'); caja.setAttribute('aria-labelledby', 'ptH');
  caja.innerHTML = `<div class="caja"><button class="cerrar" aria-label="Cerrar">×</button>
    <h2 id="ptH">¿Quién eres?</h2><p class="sub">Elige y te mostramos lo que más te sirve de Brim, en 4 pasos.</p>
    <div class="pt-perfiles">${Object.entries(PERFILES).map(([k, p]) => `<button data-p="${k}" style="--c:${p.color}" aria-pressed="false">${ico(p.ico)}${p.nombre}</button>`).join('')}</div>
    <div id="ptRuta"></div>
    <div class="pt-ajustes"><label><input type="checkbox" id="ptLetra"> Letra más grande</label><label><input type="checkbox" id="ptCalma"> Menos movimiento</label>
    <span class="nota">Brim es material para conversar y prepararse. No es un pronóstico ni una evaluación oficial de riesgo.</span></div></div>`;
  document.body.appendChild(caja);

  let perfil = leer('brim_perfil');
  const hechos = () => { try { return JSON.parse(leer('brim_pt_hechos') || '{}'); } catch (e) { return {}; } };
  function pintarBoton() { const p = PERFILES[perfil]; btn.innerHTML = p ? `${ico(p.ico)} Para ti: ${p.nombre}` : `${ico('persona')} ¿Quién eres?`; }
  function pintar() {
    caja.querySelectorAll('.pt-perfiles button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === perfil));
    const p = PERFILES[perfil], r = $('#ptRuta');
    if (!p) { r.innerHTML = ''; return; }
    const h = hechos()[perfil] || [];
    r.innerHTML = `<p class="pt-frase" style="--c:${p.color}">${p.frase}</p><div class="pt-ruta">${p.pasos.map((s, i) =>
      `<button class="pt-paso${h.includes(i) ? ' hecho' : ''}" data-i="${i}" style="--c:${p.color}">${ico(s[0])}<span><b>${s[1]}</b><small>${s[2]}</small></span><span class="n"><span>${i + 1}</span></span></button>`).join('')}</div>`;
    r.querySelectorAll('.pt-paso').forEach(b => b.onclick = () => ir(+b.dataset.i));
  }
  function ir(i) {
    const s = PERFILES[perfil].pasos[i], todos = hechos(); todos[perfil] = [...new Set([...(todos[perfil] || []), i])]; guardar('brim_pt_hechos', JSON.stringify(todos));
    cerrar(); if (window.Sonido) try { Sonido.pop(); } catch (e) {}
    if (location.hash.slice(1) !== s[3] && !(s[3] === 'juego' && !location.hash)) location.hash = s[3];
    setTimeout(() => {
      if (s[5]) try { s[5](); } catch (e) {}
      const el = s[4] && document.querySelector(s[4]);
      if (el) { el.style.scrollMarginTop = '24px'; el.scrollIntoView({behavior: document.documentElement.classList.contains('calma') ? 'auto' : 'smooth', block: 'start'}); el.classList.add('pt-foco'); setTimeout(() => el.classList.remove('pt-foco'), 2200); }
      else scrollTo(0, 0);
    }, 450);
  }
  function abrir() { pintar(); caja.classList.add('on'); (caja.querySelector('[aria-pressed=true]') || caja.querySelector('.pt-perfiles button')).focus(); }
  function cerrar() { caja.classList.remove('on'); }
  btn.onclick = abrir;
  caja.querySelector('.cerrar').onclick = cerrar;
  caja.addEventListener('click', e => { if (e.target === caja) cerrar(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && caja.classList.contains('on')) cerrar(); });
  caja.querySelectorAll('.pt-perfiles button').forEach(b => b.onclick = () => { perfil = b.dataset.p; guardar('brim_perfil', perfil); pintar(); pintarBoton(); dispatchEvent(new Event('brimperfil')); });

  // Ajustes de lectura
  const html = document.documentElement;
  [['ptLetra', 'letra-grande'], ['ptCalma', 'calma']].forEach(([id, cls]) => {
    const c = document.getElementById(id), k = 'brim_' + cls;
    let on = leer(k); if (on === null && cls === 'calma') on = matchMedia('(prefers-reduced-motion: reduce)').matches ? '1' : '0';
    c.checked = on === '1'; html.classList.toggle(cls, c.checked);
    c.onchange = () => { html.classList.toggle(cls, c.checked); guardar(k, c.checked ? '1' : '0'); dispatchEvent(new Event('resize')); };
  });

  pintarBoton();
  window.ParaTi = {abrir};
})();
