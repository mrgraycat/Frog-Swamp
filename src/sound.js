// The game's sound, synthesised with the Web Audio API. No audio files are
// loaded: every effect is a short tone, a filtered burst of noise, or both,
// built on the spot. A browser that will not start audio (before the first tap,
// say) simply plays nothing, and every call here is safe to make regardless.

let ctx = null;
let master = null;
let muted = false;
let noiseBuf = null;

// iOS will not let audio start until the user touches the screen, so the first
// tap or key press starts the audio context, and every later call is fine.
function audio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
  } catch {
    return null;
  }
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

// A second of white noise, made once and reused for every burst.
function noise(c) {
  if (noiseBuf) return noiseBuf;
  const len = Math.floor(c.sampleRate * 1);
  noiseBuf = c.createBuffer(1, len, c.sampleRate);
  const data = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

// A tone that rises or falls from one pitch to another, fading as it goes.
function tone({ from, to = from, dur = 0.15, type = 'sine', gain = 0.2, delay = 0 }) {
  const c = audio();
  if (!c || muted) return;
  const t = c.currentTime + delay;
  const osc = c.createOscillator();
  const amp = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp);
  amp.connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

// A burst of noise through a filter: a splash, a hiss, a thud of water.
function burst({ dur = 0.2, gain = 0.15, freq = 900, q = 1, type = 'bandpass', sweep = 0, delay = 0 }) {
  const c = audio();
  if (!c || muted) return;
  const t = c.currentTime + delay;
  const src = c.createBufferSource();
  src.buffer = noise(c);
  const filter = c.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(freq, t);
  if (sweep) filter.frequency.exponentialRampToValueAtTime(Math.max(60, freq + sweep), t + dur);
  filter.Q.value = q;
  const amp = c.createGain();
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter);
  filter.connect(amp);
  amp.connect(master);
  src.start(t);
  src.stop(t + dur + 0.02);
}

// A short noise loop, for rain and for the frog's own motion. Returns a handle
// with its gain so the caller can fade it in and out.
function loop({ freq = 1200, q = 0.7, gain = 0 }) {
  const c = audio();
  if (!c) return null;
  const src = c.createBufferSource();
  src.buffer = noise(c);
  src.loop = true;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const amp = c.createGain();
  amp.gain.value = muted ? 0 : gain;
  src.connect(filter);
  filter.connect(amp);
  amp.connect(master);
  src.start();
  return { src, amp, filter };
}

function setLoop(handle, gain) {
  const c = audio();
  if (!c || !handle) return;
  handle.amp.gain.cancelScheduledValues(c.currentTime);
  handle.amp.gain.setTargetAtTime(muted ? 0 : gain, c.currentTime, 0.08);
}

// A bullfrog's croak, built from what the throat does: a low note that swells,
// rattles in the throat and rolls away through the mouth.
function croakCall({ at = 0, dur = 0.4, pitch = 96, gain = 0.4, rate = 28 }) {
  const c = audio();
  if (!c || muted) return;
  const t = c.currentTime + at;
  const osc = c.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(pitch, t);
  osc.frequency.exponentialRampToValueAtTime(pitch * 0.72, t + dur);
  // The throat rattles: the buzz of the call, pulsing the note.
  const rattle = c.createOscillator();
  rattle.type = 'square';
  rattle.frequency.setValueAtTime(rate, t);
  const rattleGain = c.createGain();
  rattleGain.gain.value = 0.5;
  rattle.connect(rattleGain);
  const throat = c.createGain();
  throat.gain.setValueAtTime(0.5, t);
  rattleGain.connect(throat.gain);
  osc.connect(throat);
  // The mouth shapes the call: a narrow band around its formant.
  const formant = c.createBiquadFilter();
  formant.type = 'bandpass';
  formant.frequency.setValueAtTime(620, t);
  formant.frequency.exponentialRampToValueAtTime(430, t + dur);
  formant.Q.value = 1.6;
  const rumble = c.createBiquadFilter();
  rumble.type = 'lowpass';
  rumble.frequency.setValueAtTime(1500, t);
  const amp = c.createGain();
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.03);
  amp.gain.setValueAtTime(gain, t + dur - 0.12);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  throat.connect(formant);
  formant.connect(rumble);
  rumble.connect(amp);
  amp.connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
  rattle.start(t);
  rattle.stop(t + dur + 0.02);
}

// The game's effects, each built from tones and bursts.
export const sfx = {
  // The tongue flicks out: a fast whip of filtered noise, longer and heavier
  // the harder it was wound.
  lash(power = 1) {
    const k = Math.min(1, Math.max(0, power - 1));
    burst({ dur: 0.1 + 0.07 * k, gain: 0.12 + 0.03 * k, freq: 2600 - 700 * k, sweep: -1900 - 700 * k, q: 1.4 });
  },
  // Winding the tongue back: a low hum rising as the lash gathers.
  wind() {
    tone({ from: 170, to: 430, dur: 0.45, type: 'triangle', gain: 0.07 });
  },
  // Something swallowed: a soft, wet plop with a short low tone.
  gulp() {
    tone({ from: 300, to: 120, dur: 0.14, type: 'sine', gain: 0.22 });
    burst({ dur: 0.09, gain: 0.1, freq: 500, q: 0.8, delay: 0.02 });
  },
  // A swarm taken in one sweep: a quick high shimmer of several small ticks.
  swarm() {
    for (let i = 0; i < 4; i++) {
      tone({ from: 900 + i * 160, dur: 0.06, type: 'triangle', gain: 0.08, delay: i * 0.035 });
    }
  },
  // A bite from a predator: a hard low thump and a hiss.
  bite() {
    tone({ from: 180, to: 60, dur: 0.18, type: 'square', gain: 0.16 });
    burst({ dur: 0.14, gain: 0.16, freq: 700, q: 0.6 });
  },
  // A hop: a small puff of air off the mud.
  hop() {
    burst({ dur: 0.12, gain: 0.1, freq: 420, sweep: 500, q: 0.9 });
  },
  // Going under: a muffled rush.
  dive() {
    burst({ dur: 0.3, gain: 0.14, freq: 800, sweep: -600, q: 0.6 });
  },
  // A lily picked: a soft rising chime.
  chime() {
    tone({ from: 660, dur: 0.5, type: 'sine', gain: 0.14 });
    tone({ from: 880, dur: 0.55, type: 'sine', gain: 0.1, delay: 0.09 });
    tone({ from: 1320, dur: 0.6, type: 'sine', gain: 0.06, delay: 0.18 });
  },
  // A gem picked up: a tiny bright tick.
  gem() {
    tone({ from: 1400, to: 1900, dur: 0.07, type: 'triangle', gain: 0.1 });
  },
  // An upgrade bought: a warm two-note lift.
  upgrade() {
    tone({ from: 520, dur: 0.14, type: 'triangle', gain: 0.13 });
    tone({ from: 780, dur: 0.2, type: 'triangle', gain: 0.11, delay: 0.1 });
  },
  // A bullfrog's croak: the throat swells into a "jug-o-rum", a low rattle
  // that rolls out and falls away across the water.
  croak() {
    croakCall({ at: 0, dur: 0.22, pitch: 108, gain: 0.42, rate: 32 });
    croakCall({ at: 0.24, dur: 0.4, pitch: 94, gain: 0.5, rate: 28 });
  },
  // A pained grunt from the bullfrog, struck by the tongue: one short croak.
  groan() {
    croakCall({ at: 0, dur: 0.24, pitch: 118, gain: 0.4, rate: 36 });
  },
  // The bullfrog felled: a deep, satisfied falling tone.
  bossDown() {
    tone({ from: 220, to: 70, dur: 0.7, type: 'sawtooth', gain: 0.12 });
    tone({ from: 330, to: 110, dur: 0.7, type: 'sine', gain: 0.1, delay: 0.04 });
    burst({ dur: 0.5, gain: 0.12, freq: 500, q: 0.6, delay: 0.05 });
  },
  // The frog is swallowed: a slow, sinking note.
  death() {
    tone({ from: 260, to: 60, dur: 0.9, type: 'triangle', gain: 0.18 });
    burst({ dur: 0.7, gain: 0.1, freq: 400, q: 0.5 });
  },
  // Brushing through the reeds or the leaves of a bush: a dry, papery rustle,
  // louder the faster the frog is pushing through it.
  rustle(strength = 1) {
    const k = Math.min(1, Math.max(0.25, strength));
    burst({
      dur: 0.1 + 0.06 * k,
      gain: 0.04 + 0.06 * k,
      freq: 2600 + 600 * k,
      sweep: -1200,
      q: 1.5
    });
  },
  // A low, slow heartbeat: two soft thumps, heard under a quarter of the frog's
  // health, so a run that is nearly over is felt before it ends.
  heartbeat() {
    tone({ from: 170, to: 96, dur: 0.13, type: 'triangle', gain: 0.4 });
    tone({ from: 100, to: 62, dur: 0.14, type: 'sine', gain: 0.22, delay: 0.005 });
    tone({ from: 150, to: 88, dur: 0.16, type: 'triangle', gain: 0.3, delay: 0.17 });
    tone({ from: 90, to: 58, dur: 0.16, type: 'sine', gain: 0.16, delay: 0.175 });
  },
  // A menu tap.
  tap() {
    tone({ from: 700, to: 520, dur: 0.06, type: 'triangle', gain: 0.1 });
  }
};

// A cricket chirping out in the dark, now and then, with a frog answering it:
// the swamp is never silent while the game is being played.
let chirping = false;
let chirper = null;

function chirp() {
  if (!ctx || muted) return;
  // A cricket chirps a few times, high and dry, then stops and listens.
  const n = 2 + Math.floor(Math.random() * 3);
  const pitch = 2500 + Math.random() * 1100;
  for (let i = 0; i < n; i++) {
    tone({
      from: pitch,
      dur: 0.04,
      type: 'triangle',
      gain: 0.018 + Math.random() * 0.012,
      delay: i * 0.065
    });
  }
  // Now and then a frog answers, low and short, somewhere further off.
  if (Math.random() < 0.35) {
    tone({ from: 210 + Math.random() * 70, to: 150, dur: 0.16, type: 'sine', gain: 0.03, delay: 0.25 });
  }
}

function scheduleChirp() {
  if (!chirping) return;
  chirp();
  chirper = setTimeout(scheduleChirp, 1200 + Math.random() * 2600);
}

// The swamp's own bed of sound, and the swim and the rain, as loops the scenes
// fade in and out.
export const loops = {
  rain: null,
  swim: null,
  bed: null,
  low: null,
  start() {
    if (!audio()) return;
    if (!loops.rain) loops.rain = loop({ freq: 2400, q: 0.5 });
    if (!loops.swim) loops.swim = loop({ freq: 700, q: 1.1 });
    // The bed the swamp is heard over: a soft wash of water, and the low rumble
    // of the ground under it.
    if (!loops.bed) loops.bed = loop({ freq: 420, q: 0.4 });
    if (!loops.low) loops.low = loop({ freq: 130, q: 0.8 });
    loops.setAmbience(1);
  },
  // The swamp heard around the frog, always there while the game is played: a
  // soft wash of water and a low rumble, with a cricket and a frog now and then.
  setAmbience(level) {
    if (level <= 0) {
      chirping = false;
      if (chirper) clearTimeout(chirper);
      chirper = null;
    } else if (!chirping && ctx) {
      chirping = true;
      chirper = setTimeout(scheduleChirp, 800);
    }
    setLoop(loops.bed, level * 0.07);
    setLoop(loops.low, level * 0.05);
  },
  setRain(level) {
    setLoop(loops.rain, level * 0.14);
  },
  setSwim(level) {
    setLoop(loops.swim, level * 0.12);
  },
  stop() {
    chirping = false;
    if (chirper) clearTimeout(chirper);
    chirper = null;
    for (const key of ['rain', 'swim', 'bed', 'low']) {
      const h = loops[key];
      if (!h) continue;
      try {
        h.src.stop();
      } catch {
        // Already stopped.
      }
      loops[key] = null;
    }
  }
};

// Sound on or off, kept for the session.
export function isMuted() {
  return muted;
}

export function setMuted(on) {
  muted = on;
  if (master) master.gain.value = on ? 0 : 0.5;
  if (on) {
    loops.setRain(0);
    loops.setSwim(0);
    loops.setAmbience(0);
  } else {
    loops.setAmbience(1);
  }
}

// iOS starts audio only after a touch, so the first gesture anywhere opens it.
export function unlockAudio() {
  audio();
  // The swamp is heard from the first touch on, even before a run is started:
  // its own bed of sound belongs to the game, not to the swamp.
  loops.start();
}

if (typeof window !== 'undefined') {
  for (const ev of ['pointerdown', 'keydown']) {
    window.addEventListener(ev, unlockAudio, { once: true, passive: true });
  }
}
