// Ambient audio synthesised with the Web Audio API: no audio files, no network. Soft wind,
// birdsong at day, crickets in the dark, a chime for each beacon, a splash on water and a
// small footstep tick. Starts only after the first user gesture (browser autoplay rules).
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let started = false;
  let ambienceNodes = [];

  function start() {
    if (started) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
      started = true;
      buildAmbience();
      scheduleCritters();
    } catch {
      started = false;
    }
  }

  function buildAmbience() {
    // wind: filtered noise, slowly modulated
    const bufferLength = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferLength, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferLength; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.7;
    const gain = ctx.createGain();
    gain.gain.value = 0.5;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.12;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.22;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start();
    lfo.start();
    ambienceNodes.push(src, gain, filter, lfo);
    // low pad: two soft oscillators
    const padGain = ctx.createGain();
    padGain.gain.value = 0.05;
    padGain.connect(master);
    const o1 = ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.value = 110;
    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = 164.81;
    o1.connect(padGain);
    o2.connect(padGain);
    o1.start();
    o2.start();
    ambienceNodes.push(o1, o2, padGain);
  }

  function blip(freq, dur, type = 'sine', gainValue = 0.3, when = 0, slideTo = null) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gainValue, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noiseBurst(dur, gainValue = 0.2, freq = 1200, when = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + when;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = gainValue;
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t);
  }

  let critterTimer = null;
  function scheduleCritters() {
    if (critterTimer) return;
    const loop = () => {
      if (!ctx) return;
      // occasional bird call or cricket chirp
      const bird = Math.random() < 0.55;
      if (bird) {
        const base = 2200 + Math.random() * 1400;
        blip(base, 0.09, 'sine', 0.07, 0, base * 0.7);
        blip(base * 0.85, 0.07, 'sine', 0.05, 0.12, base * 0.6);
      } else {
        for (let i = 0; i < 3; i += 1) blip(4200, 0.025, 'square', 0.03, i * 0.07);
      }
      critterTimer = setTimeout(loop, 1800 + Math.random() * 5200);
    };
    critterTimer = setTimeout(loop, 1500);
  }

  return {
    start,
    get muted() { return muted; },
    /** Mute preference survives a reload; sandboxed iframes can refuse localStorage. */
    loadMuted() {
      try { if (window.localStorage.getItem('lumenwild.muted') === '1') muted = true; } catch { /* storage may be blocked */ }
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.22;
      try { window.localStorage.setItem('lumenwild.muted', muted ? '1' : '0'); } catch { /* storage may be blocked */ }
      return muted;
    },
    /** Chime for lighting a beacon; the final one is a rising arpeggio. */
    beacon(final = false) {
      if (final) {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => blip(f, 0.5, 'triangle', 0.28, i * 0.12));
      } else {
        blip(659.25, 0.4, 'triangle', 0.26);
        blip(880, 0.55, 'triangle', 0.20, 0.11);
      }
    },
    talk() {
      blip(520, 0.08, 'triangle', 0.12);
      blip(640, 0.10, 'triangle', 0.10, 0.08);
    },
    step(onWater = false) {
      if (onWater) { noiseBurst(0.16, 0.10, 900); }
      else {
        blip(120 + Math.random() * 30, 0.05, 'sine', 0.07, 0, 80);
      }
    },
    splash() { noiseBurst(0.35, 0.22, 1600); },
    enterVehicle(kind) {
      if (kind === 'boat') noiseBurst(0.3, 0.18, 1400);
      else { blip(180, 0.14, 'sawtooth', 0.12, 0, 120); }
    },
    denied() { blip(220, 0.15, 'square', 0.08, 0, 160); },
    /** A dull knock when the cart hits something. */
    bump() { blip(95, 0.09, 'sine', 0.12, 0, 60); noiseBurst(0.08, 0.06, 400); },
  };
}
