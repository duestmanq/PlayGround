// Procedural WebAudio sound effects — no audio files required.
let ctx = null;
let master = null;
let muted = false;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
  } catch (e) { ctx = null; }
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.5, slide = 0, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, vol = 0.4, cutoff = 900, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const frames = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoff, t);
  filter.frequency.exponentialRampToValueAtTime(120, t + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}

export const audio = {
  unlock() {
    const c = ensure();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
  },
  toggleMute() {
    muted = !muted;
    return muted;
  },
  isMuted() { return muted; },
  click() { tone(620, 0.06, 'triangle', 0.22, 180); },
  select() { tone(760, 0.05, 'sine', 0.18, 220); },
  ack() { tone(340, 0.07, 'triangle', 0.16, 140); tone(520, 0.06, 'triangle', 0.12, 100, 0.05); },
  error() { tone(150, 0.16, 'sawtooth', 0.22, -40); },
  place() { tone(110, 0.18, 'square', 0.18, 60); noise(0.14, 0.25, 700); },
  complete() { tone(520, 0.1, 'sine', 0.2, 0); tone(780, 0.14, 'sine', 0.2, 0, 0.1); },
  laser() { tone(1150, 0.07, 'sawtooth', 0.1, -520); },
  shell() { tone(90, 0.25, 'square', 0.3, -40); noise(0.2, 0.3, 500); },
  acid() { tone(260, 0.12, 'sine', 0.1, -100); },
  hit() { noise(0.06, 0.12, 2200); },
  explosion(size = 1) { noise(0.35 * Math.min(1.6, size), 0.38, 900); tone(72, 0.3 * Math.min(1.5, size), 'sine', 0.35, -34); },
  alert() { tone(440, 0.16, 'square', 0.15, 0); tone(440, 0.16, 'square', 0.15, 0, 0.22); tone(330, 0.26, 'square', 0.15, 0, 0.44); },
  victory() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.35, 'triangle', 0.22, 0, i * 0.13)); },
  defeat() { [330, 277, 220, 165].forEach((f, i) => tone(f, 0.4, 'sawtooth', 0.13, -20, i * 0.16)); }
};
