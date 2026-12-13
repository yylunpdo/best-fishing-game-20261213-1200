// Tiny WebAudio synth: cast whoosh, bobber plip, bite ding, reel clicks, catch fanfare. No files.
let ctx = null, muted = false;
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return; const c = ac(); if (!c) return;
  const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, gain = 0.08, freq = 900, delay = 0) {
  if (muted) return; const c = ac(); if (!c) return;
  const t = c.currentTime + delay, len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = c.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(c.destination); src.start(t);
}
export const sfx = {
  cast: () => noise(0.35, 0.10, 1400),
  plip: () => { tone(520, 0.14, 'sine', 0.10, 180); noise(0.12, 0.05, 700); },
  nibble: () => tone(760, 0.07, 'triangle', 0.06),
  bite: () => { tone(1180, 0.16, 'square', 0.07); tone(1560, 0.22, 'square', 0.06, null, 0.09); },
  hook: () => { tone(300, 0.2, 'sawtooth', 0.08, 720); noise(0.2, 0.09, 1000); },
  reel: () => tone(1900, 0.03, 'square', 0.025),
  surge: () => tone(220, 0.4, 'sawtooth', 0.07, 110),
  snap: () => { noise(0.25, 0.16, 2600); tone(900, 0.3, 'sawtooth', 0.08, 120); },
  splash: () => noise(0.45, 0.14, 600),
  coin: () => { tone(1320, 0.1, 'triangle', 0.09); tone(1760, 0.18, 'triangle', 0.09, null, 0.07); },
  fanfare: (big) => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.11, null, i * 0.1));
                      if (big) [1318, 1568, 2093].forEach((f, i) => tone(f, 0.4, 'triangle', 0.11, null, 0.42 + i * 0.12)); },
  buy: () => { tone(880, 0.09, 'triangle', 0.09); tone(1174, 0.16, 'triangle', 0.09, null, 0.06); },
  denied: () => tone(180, 0.2, 'square', 0.06, 140),
};
