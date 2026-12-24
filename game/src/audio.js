// Lanternfall Isle — all sound synthesized with WebAudio: sea, wind, chimes.

let ctx = null, master = null, muted = false;

export function initAudio() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    // looping sea + wind from filtered noise
    const len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; data[i] = last * 3.2; }
    for (const [freq, gain, lfo] of [[420, 0.16, 0.09], [900, 0.05, 0.05]]) {
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = freq;
      const g = ctx.createGain(); g.gain.value = gain;
      const osc = ctx.createOscillator(); osc.frequency.value = lfo;
      const og = ctx.createGain(); og.gain.value = gain * 0.55;
      osc.connect(og); og.connect(g.gain);
      src.connect(filt); filt.connect(g); g.connect(master);
      src.start(); osc.start();
    }
  } catch (e) { /* audio is optional */ }
}

function tone(freq, t0, dur, gain, type = 'sine') {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, ctx.currentTime + t0);
  g.gain.linearRampToValueAtTime(gain, ctx.currentTime + t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t0 + dur);
  o.connect(g); g.connect(master);
  o.start(ctx.currentTime + t0); o.stop(ctx.currentTime + t0 + dur + 0.05);
}

export function chime() { [880, 1174.7, 1568, 2093].forEach((f, i) => tone(f, i * 0.11, 1.5, 0.12)); }
export function bark() { tone(420, 0, 0.12, 0.16, 'square'); tone(340, 0.09, 0.14, 0.14, 'square'); }
export function splash() { tone(220, 0, 0.3, 0.08, 'triangle'); }
export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }
