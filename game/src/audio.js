// Sound: cast bronze, synthesised. A bell is inharmonic partials over a long
// decay; no assets, no network. The AudioContext is born on the first user
// gesture (browser policy) and every entry point fails silent.
let ctx = null;
let muted = false;

function ensureCtx() {
  try {
    if (muted || typeof window === 'undefined') return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch { return null; }
}

export function setMuted(value) {
  muted = !!value;
  return muted;
}
export function isMuted() { return muted; }

// One struck bell: partials at 1 / 2.02 / 2.74 / 3.76 / 5.4, each quieter and
// shorter-lived than the last, like bronze cooling in floodwater.
export function bell(freq = 660, vol = 0.2) {
  const ac = ensureCtx();
  if (!ac) return;
  try {
    const t = ac.currentTime;
    const partials = [[1, 1, 2.4], [2.02, 0.55, 1.6], [2.74, 0.35, 1.1], [3.76, 0.22, 0.7], [5.4, 0.1, 0.4]];
    for (const [ratio, gain, decay] of partials) {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq * ratio;
      g.gain.setValueAtTime(vol * gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      osc.connect(g).connect(ac.destination);
      osc.start(t);
      osc.stop(t + decay + 0.05);
    }
  } catch { /* silence is also a sound */ }
}

// A dull strike through water: pitch falls, lowpass swallows the top.
export function thud() {
  const ac = ensureCtx();
  if (!ac) return;
  try {
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.28);
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    osc.connect(filter).connect(g).connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.36);
  } catch { /* ignore */ }
}

// Reward arpeggio: three small bells climbing.
export function chime() {
  const ac = ensureCtx();
  if (!ac) return;
  [659, 784, 1046].forEach((freq, i) => {
    try { setTimeout(() => bell(freq, 0.14), i * 110); } catch { bell(freq, 0.14); }
  });
}
