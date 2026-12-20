export const audio = (() => {
  let ctx = null, master = null, engineOsc = null, engineGain = null,
      windGain = null, windSrc = null, muted = false;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.6;
    master.connect(ctx.destination);
    return ctx;
  }

  function setMute(m) {
    muted = m;
    if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 0.6, ctx.currentTime, 0.02);
  }
  function isMuted() { return muted; }

  function resume() { const c = ensure(); if (c && c.state === 'suspended') c.resume(); }

  function startEngine() {
    const c = ensure(); if (!c || engineOsc) return;
    engineOsc = c.createOscillator();
    engineOsc.type = 'sawtooth';
    engineGain = c.createGain();
    engineGain.gain.value = 0;
    const filt = c.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 400;
    engineOsc.connect(filt).connect(engineGain).connect(master);
    engineOsc.start();
  }
  function setEngine(throttle, airspeed) {
    if (!ctx || !engineOsc) return;
    const t = ctx.currentTime;
    const f = 55 + throttle * 70 + airspeed * 0.6;
    engineOsc.frequency.setTargetAtTime(f, t, 0.05);
    engineGain.gain.setTargetAtTime(0.05 + throttle * 0.14, t, 0.08);
  }

  function startWind() {
    const c = ensure(); if (!c || windSrc) return;
    const len = c.sampleRate * 2;
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    windSrc = c.createBufferSource();
    windSrc.buffer = buf;
    windSrc.loop = true;
    windGain = c.createGain();
    windGain.gain.value = 0;
    const filt = c.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 900;
    filt.Q.value = 0.6;
    windSrc.connect(filt).connect(windGain).connect(master);
    windSrc.start();
  }
  function setWind(speed) {
    if (!ctx || !windGain) return;
    windGain.gain.setTargetAtTime(Math.min(0.25, speed * 0.004), ctx.currentTime, 0.15);
  }

  function tone(freq, dur, type, vol, glide) {
    const c = ensure(); if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function chime() {
    const c = ensure(); if (!c) return;
    const t = c.currentTime;
    [880, 1320, 1760].forEach((f, i) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t + i * 0.05);
      g.gain.linearRampToValueAtTime(0.18, t + i * 0.05 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.05 + 0.5);
      o.connect(g).connect(master);
      o.start(t + i * 0.05); o.stop(t + i * 0.05 + 0.55);
    });
  }

  function thump() { tone(90, 0.25, 'triangle', 0.5, 40); }
  function crash() {
    const c = ensure(); if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(220, t);
    o.frequency.exponentialRampToValueAtTime(30, t + 0.6);
    g.gain.setValueAtTime(0.6, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + 0.72);
  }
  function fanfare() {
    const c = ensure(); if (!c) return;
    const t = c.currentTime;
    const notes = [523, 659, 784, 1046];
    notes.forEach((f, i) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      const s = t + i * 0.14;
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(0.25, s + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.4);
      o.connect(g).connect(master);
      o.start(s); o.stop(s + 0.45);
    });
  }

  return { ensure, resume, setMute, isMuted, startEngine, setEngine,
           startWind, setWind, chime, thump, crash, fanfare };
})();
