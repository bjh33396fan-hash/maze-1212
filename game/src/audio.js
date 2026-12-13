// ROLE: tiny WebAudio synth — footsteps in the hedge, gem chimes, gate
// creaks, bee stings, the hedge-shift rustle, the bloom-chain harp
// glissando at every chain milestone, the soft chime as each season
// turns over the maze, the weather rolling in (a low wash for a new
// front, a bright arpeggio when a rainbow lands), Pip's two-note
// robin chirp on every find, the
// active toolkit firing (shears snipping a shortcut, the lens ping,
// the boot dash whoosh), the festival-medal fanfare when a medal is
// earned mid-run, the paper rustle of a keeper's letter found,
// the butterfly parade hatching out of a cocoon and its soft
// pollination chime, and the golden-gate arpeggio.
// No audio files.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, slideTo, delay) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + (delay || 0);
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol || 0.12, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function playEvent(name) {
  switch (name) {
    case 'gem': tone(1180, 0.14, 'sine', 0.1); tone(1560, 0.18, 'sine', 0.08, null, 0.05); break;
    case 'seed': [880, 1174, 1568].forEach((f, i) => tone(f, 0.2, 'triangle', 0.11, null, i * 0.07)); break;
    case 'key': tone(740, 0.12, 'square', 0.05); tone(1108, 0.22, 'square', 0.05, null, 0.09); break;
    case 'tool': tone(659, 0.16, 'triangle', 0.11); tone(988, 0.24, 'triangle', 0.11, null, 0.1); break;
    case 'snip': tone(2400, 0.07, 'square', 0.07, 900); tone(1800, 0.09, 'square', 0.06, 700, 0.08); tone(587, 0.22, 'triangle', 0.1, null, 0.16); break;
    case 'ping': tone(1568, 0.5, 'sine', 0.1, 1568); tone(2093, 0.4, 'sine', 0.06, 2093, 0.12); break;
    case 'dash': tone(300, 0.32, 'sine', 0.12, 1200); tone(600, 0.24, 'triangle', 0.07, 1800, 0.05); break;
    case 'clover': tone(784, 0.18, 'sine', 0.11, 1046); break;
    case 'unlock': tone(392, 0.2, 'sawtooth', 0.05, 587); tone(880, 0.3, 'triangle', 0.1, null, 0.14); break;
    case 'switch': tone(523, 0.14, 'square', 0.06); tone(784, 0.24, 'square', 0.06, null, 0.1); break;
    case 'portal': tone(440, 0.35, 'sine', 0.12, 1320); break;
    case 'spring': tone(300, 0.28, 'sine', 0.13, 900); break;
    case 'gust': tone(600, 0.3, 'sine', 0.07, 300); break;
    case 'hurt': tone(220, 0.2, 'sawtooth', 0.08, 140); break;
    case 'sting': tone(1400, 0.16, 'sawtooth', 0.07, 700); tone(220, 0.25, 'sawtooth', 0.08, 130, 0.08); break;
    case 'bonk': tone(160, 0.12, 'square', 0.07, 110); break;
    case 'shift': tone(196, 0.4, 'sawtooth', 0.04, 392); tone(587, 0.3, 'triangle', 0.08, 880, 0.12); tone(1174, 0.22, 'sine', 0.06, null, 0.24); break;
    case 'bloom': [659, 880, 1174, 1568].forEach((f, i) => tone(f, 0.3, 'sine', 0.09, null, i * 0.06)); break;
    case 'season': [523, 659, 784].forEach((f, i) => tone(f, 0.34, 'triangle', 0.08, null, i * 0.1)); break;
    case 'weather': tone(392, 0.5, 'sine', 0.07, 587); tone(784, 0.4, 'triangle', 0.06, null, 0.14); break;
    case 'rainbow': [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.44, 'sine', 0.09, null, i * 0.09)); break;
    case 'chirp': tone(2093, 0.09, 'sine', 0.09, 2637); tone(2349, 0.11, 'sine', 0.09, 3136, 0.11); break;
    case 'medal': [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.34, 'triangle', 0.12, null, i * 0.09)); tone(2093, 0.5, 'sine', 0.09, null, 0.38); break;
    case 'shield': tone(1046, 0.22, 'triangle', 0.11, 1568); tone(2093, 0.3, 'sine', 0.08, null, 0.08); break;
    case 'coin': tone(1568, 0.12, 'square', 0.05); tone(2093, 0.24, 'square', 0.05, null, 0.09); break;
    case 'letter': [698, 880, 1046].forEach((f, i) => tone(f, 0.26, 'triangle', 0.1, null, i * 0.08)); break;
    case 'flutter': [1046, 1318, 1568, 2093].forEach((f, i) => tone(f, 0.3, 'sine', 0.1, f * 1.18, i * 0.07)); break;
    case 'pollinate': tone(1568, 0.22, 'sine', 0.045, 2093); break;
    case 'win': [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.42, 'triangle', 0.13, null, i * 0.11)); break;
    case 'click': tone(880, 0.07, 'sine', 0.06); break;
    default: break;
  }
}
