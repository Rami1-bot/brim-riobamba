/* Efectos: aparición al bajar, tarjetas que se inclinan en 3D, fotos con paralaje y números que cuentan. */
{
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, tactil = matchMedia('(pointer: coarse)').matches;
const css = document.createElement('style');
css.textContent = `
.rv{opacity:0;transform:translateY(26px) scale(.97);transition:opacity .6s ease,transform .6s cubic-bezier(.2,1.2,.4,1)}
.rv.in{opacity:1;transform:none}
.tilt{transition:transform .25s ease,box-shadow .25s ease;transform-style:preserve-3d;will-change:transform}
.tilt:hover{box-shadow:0 14px 30px rgba(60,40,140,.18)}
.galeria figure{overflow:hidden}.galeria img{transform:scale(1.14);transition:transform .2s linear}
.galeria figure:hover img{filter:saturate(1.15)}
.linea li{transition:transform .2s}.linea li.in b{animation:anio .7s cubic-bezier(.3,1.8,.5,1)}
.linea li::before{content:"";position:absolute;left:12px;right:12px;top:0;height:5px;border-radius:0 0 4px 4px;background:linear-gradient(90deg,#00B4D8,#6C4BFF,#FF3D68);transform:scaleX(0);transform-origin:left;transition:transform .8s ease .2s}
.linea li.in::before{transform:scaleX(1)}
@keyframes anio{0%{transform:scale(.4)}100%{transform:scale(1)}}
#mapSvg .halo{animation:halo 1.8s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes halo{50%{transform:scale(1.35);opacity:.45}}
.chart{transition:transform .25s,box-shadow .25s}.chart:hover{transform:translateY(-4px);box-shadow:0 12px 28px rgba(60,40,140,.14)}
`;
document.head.appendChild(css);
if (!quieto) {
  // aparición escalonada al entrar en pantalla
  const sel = '.mensaje,.info-hero,.cifras>div,.info,.fu,.formula>div,.paso-c,.galeria figure,.linea li,.paso,.qh,.limites,.chart,.kraft,.hoja,.chips-f span,form.ficha';
  const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const el = e.target, i = [...el.parentNode.children].indexOf(el);
    el.style.transitionDelay = Math.min(i, 8) * 70 + 'ms'; el.classList.add('in'); io.unobserve(el); setTimeout(() => el.style.transitionDelay = '', 1400); }), {threshold: 0.12});
  const marcar = () => document.querySelectorAll(sel).forEach(el => { if (!el.classList.contains('rv')) { el.classList.add('rv'); io.observe(el); } });
  marcar(); addEventListener('hashchange', () => setTimeout(marcar, 50));
  // tarjetas que se inclinan siguiendo el mouse
  if (!tactil) {
    const tsel = '.info,.fu,.formula>div,.paso-c,.galeria figure,.cifras>div,.paso,.linea li,.lv .btn,.qh-menu .btn';
    document.addEventListener('pointermove', e => { const el = e.target.closest(tsel); document.querySelectorAll('.tilt').forEach(t => { if (t !== el) { t.style.transform = ''; t.classList.remove('tilt'); } });
      if (!el) return; const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      el.classList.add('tilt'); el.style.transform = `perspective(800px) rotateY(${x * 9}deg) rotateX(${-y * 9}deg) translateY(-5px) scale(1.015)`; });
  }
  // paralaje de las fotos
  const parallax = () => document.querySelectorAll('.galeria img').forEach(img => { const r = img.parentNode.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    const k = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; img.style.transform = `scale(1.14) translateY(${k * -28}px)`; });
  addEventListener('scroll', parallax, {passive: true}); document.querySelector('.galeria')?.addEventListener('scroll', parallax, {passive: true});
  // números que cuentan hacia arriba
  const contar = el => { const txt = el.textContent, m = txt.match(/[\d.,]+/); if (!m) return; const raw = m[0], dec = (raw.split(',')[1] || '').length, val = parseFloat(raw.replace(/\./g, '').replace(',', '.'));
    const t0 = performance.now(); const paso = now => { const k = Math.min(1, (now - t0) / 1100), e = 1 - (1 - k) ** 3;
      el.textContent = txt.replace(raw, (val * e).toLocaleString('es-EC', {minimumFractionDigits: dec, maximumFractionDigits: dec})); if (k < 1) requestAnimationFrame(paso); }; requestAnimationFrame(paso); };
  const io2 = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { contar(e.target); io2.unobserve(e.target); } }), {threshold: 0.6});
  document.querySelectorAll('.cifras b,.formula small').forEach(el => io2.observe(el));
}
}
