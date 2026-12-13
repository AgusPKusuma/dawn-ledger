// Procedural WebAudio: every sound is synthesized, no audio files. M toggles mute.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freqFrom, freqTo, seconds, type, gainPeak, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

function noiseBurst(seconds, filterFreq, gainPeak, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * seconds);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = ac.createGain();
  gain.gain.value = gainPeak;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  castWhoosh() { noiseBurst(0.35, 900, 0.12); },
  splash() { noiseBurst(0.3, 600, 0.18); tone(320, 90, 0.22, 'sine', 0.08); },
  nibble() { tone(880, 660, 0.09, 'sine', 0.05); },
  bitePlip() { tone(1240, 520, 0.16, 'sine', 0.14); noiseBurst(0.18, 1200, 0.1); },
  hookSet() { tone(220, 440, 0.14, 'triangle', 0.16); },
  reelClick() { tone(1900, 1500, 0.03, 'square', 0.02); },
  lineSnap() { noiseBurst(0.12, 2600, 0.2); tone(700, 120, 0.3, 'sawtooth', 0.07); },
  catchChime() { [660, 880, 1174].forEach((f, i) => tone(f, f, 0.28, 'triangle', 0.12, i * 0.09)); },
  coin() { tone(1568, 1568, 0.09, 'square', 0.045); tone(2093, 2093, 0.16, 'square', 0.04, 0.07); },
  buy() { tone(784, 784, 0.1, 'triangle', 0.1); tone(1046, 1046, 0.18, 'triangle', 0.1, 0.08); },
  denied() { tone(196, 147, 0.2, 'triangle', 0.1); },
  dayBell() { tone(523, 523, 0.7, 'sine', 0.12); tone(784, 784, 0.9, 'sine', 0.08, 0.18); },
};
