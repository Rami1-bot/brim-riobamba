/* Sonidos sintetizados en el navegador (Web Audio): sin archivos, sin licencias de terceros. */
window.Sonido = (() => {
  let ctx = null, master = null, lluviaGain = null, mudo = false;
  try { mudo = localStorage.getItem('gda_mudo') === '1'; } catch (e) {}
  function iniciar() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = mudo ? 0 : 0.6; master.connect(ctx.destination);
      // lluvia: ruido filtrado en bucle
      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.6;
      lluviaGain = ctx.createGain(); lluviaGain.gain.value = 0;
      src.connect(bp).connect(lluviaGain).connect(master); src.start();
    } catch (e) { ctx = null; }
  }
  function tono(f0, f1, dur, tipo = 'sine', vol = 0.25, retardo = 0) {
    if (!ctx) return; const t = ctx.currentTime + retardo;
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function ruido(dur, freq, vol, retardo = 0) {
    if (!ctx) return; const t = ctx.currentTime + retardo;
    const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
    const s = ctx.createBufferSource(); s.buffer = buf; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = ctx.createGain(); g.gain.value = vol; s.connect(f).connect(g).connect(master); s.start(t);
  }
  const notas = (fs, paso, tipo, vol) => fs.forEach((f, i) => tono(f, f * 1.001, 0.22, tipo, vol, i * paso));
  return {
    iniciar,
    get mudo() { return mudo; },
    alternar() { mudo = !mudo; try { localStorage.setItem('gda_mudo', mudo ? '1' : '0'); } catch (e) {} if (master) master.gain.value = mudo ? 0 : 0.6; return mudo; },
    pop() { tono(520, 1250, 0.09, 'sine', 0.3); tono(900, 1800, 0.06, 'triangle', 0.1, 0.02); },
    combo(n) { notas([660, 830, 990, 1320].slice(0, Math.min(4, n)), 0.06, 'triangle', 0.18); },
    bien() { notas([784, 1175], 0.11, 'sine', 0.3); },
    mal() { tono(300, 180, 0.28, 'square', 0.08); tono(240, 150, 0.32, 'sine', 0.2, 0.05); },
    tic() { tono(1800, 1700, 0.03, 'square', 0.05); },
    estrella(i) { notas([1046 * 1.25 ** i, 1568 * 1.25 ** i], 0.07, 'sine', 0.22); },
    fanfarria() { notas([523, 659, 784, 1046, 784, 1046], 0.11, 'triangle', 0.2); },
    blip() { tono(320 + Math.random() * 140, 260, 0.05, 'square', 0.035); },
    trueno() { ruido(2.6, 180, 1.1, 0.15); ruido(1.2, 600, 0.4, 0.1); },
    salpicar() { tono(1400, 500, 0.05, 'sine', 0.05); },
    lluvia(nivel) { if (lluviaGain && ctx) lluviaGain.gain.setTargetAtTime(nivel * 0.5, ctx.currentTime, 0.6); }
  };
})();
