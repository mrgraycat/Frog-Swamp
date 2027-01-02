// The game's sound, built with the Web Audio API. Every effect is a short tone,
// a filtered burst of noise, or both, built on the spot, and so is the swamp's
// own bed. Three recorded frog voices — one real croak, the frogs that come
// out after rain and a chorus for close to the boss — are played from files,
// blended quietly under that bed and never in place of it. A browser that will
// not start audio (before the first tap, say) simply plays nothing, and every
// call here is safe to make regardless.

let ctx = null;
let master = null;
let muted = false;
// How many ads are holding the sound down, without changing the player's mute.
let silenceHolds = 0;
let noiseBuf = null;
let muteListener = null;

// iOS will not let audio start until the user touches the screen, so the first
// tap or key press starts the audio context, and every later call is fine.
function audio() {
  if (ctx) {
    // iOS also marks the context interrupted while a call or Siri holds it, so
    // it is resumed whenever it is not running, not only when it says it is
    // suspended.
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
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
  applyGain();
  master.connect(ctx.destination);
  loadSamples(ctx);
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
  if (!c || muted || silenceHolds > 0) return;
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
  if (!c || muted || silenceHolds > 0) return;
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
  const want = muted ? 0 : gain;
  // The loop is only told a new gain when it really changed: a pulsing loop is
  // asked for every frame, and rescheduling the same target each time is work
  // the audio thread does not need.
  if (handle.want !== undefined && Math.abs(want - handle.want) < 0.001) return;
  handle.want = want;
  handle.amp.gain.cancelScheduledValues(c.currentTime);
  handle.amp.gain.setTargetAtTime(want, c.currentTime, handle.soft ? 0.6 : 0.08);
}

// The pulsing weather loops breathe over several seconds, so each is only told
// its gain a dozen times a second: a finer step is heard as nothing, and the
// audio thread smooths the pulses out between them on its own. A loop being
// put away is always told at once.
function pulseDue(handle, c, level) {
  if (level <= 0) {
    handle.pulseAt = 0;
    return true;
  }
  if (handle.pulseAt && c.currentTime < handle.pulseAt) return false;
  handle.pulseAt = c.currentTime + 0.08;
  return true;
}

// The recorded frog voices, played from files under the swamp's own synth bed:
// a single real croak laid over the bullfrog's croak in a fight, the frogs that
// come out after a spell of rain, and the chorus that closes in as the boss is
// met. They are fetched and decoded on the first audio and kept for the
// session, so a new run never fetches them again.
const SAMPLE_FILES = {
  croak: 'assets/sfx/boss-croak.mp3',
  afterRain: 'assets/sfx/frogs-after-rain.mp3',
  chorus: 'assets/sfx/frogs-near-boss.mp3'
};
// How hot each is mixed: the two blended loops sit low under the swamp's own
// bed, and the croak is laid over the bullfrog's own voice as it fights.
const SAMPLE_MIX = { croak: 0.55, afterRain: 0.14, chorus: 0.12 };
const samples = { croak: null, afterRain: null, chorus: null };
// What the two blended loops are wanted at, kept so a level asked for before a
// file has finished decoding is still applied the moment it arrives.
const sampleWant = { afterRain: 0, chorus: 0 };
let sampleLoading = false;

function loadSamples(c) {
  if (sampleLoading) return;
  sampleLoading = true;
  for (const key of Object.keys(SAMPLE_FILES)) {
    fetch(SAMPLE_FILES[key])
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((data) => {
        if (!data) return null;
        return new Promise((resolve) => {
          c.decodeAudioData(data, resolve, () => resolve(null));
        });
      })
      .then((buf) => {
        if (!buf) return;
        samples[key] = buf;
        if (key in sampleWant) applySample(key);
      })
      .catch(() => {
        // A file that will not load leaves the synth bed playing on its own.
      });
  }
}

// A recorded voice looped quietly under the swamp's bed, with a handle shaped
// like the synth loops' so it fades the same way, only slower.
function sampleLoop(buffer) {
  const c = audio();
  if (!c) return null;
  const src = c.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const amp = c.createGain();
  amp.gain.value = 0.0001;
  src.connect(amp);
  amp.connect(master);
  src.start();
  return { src, amp, filter: null, soft: true };
}

// Puts one of the blended loops at the level it is wanted at, making the loop
// the first time there is something to hear.
function applySample(key) {
  const c = audio();
  if (!c || !samples[key]) return;
  let h = loops[key];
  if (!h) {
    if (sampleWant[key] <= 0) return;
    h = sampleLoop(samples[key]);
    loops[key] = h;
  }
  setLoop(h, sampleWant[key] * SAMPLE_MIX[key]);
}

// One recorded voice played once over the mix: the bullfrog's real croak.
function playSample(key, gain) {
  const c = audio();
  const buf = samples[key];
  if (!c || !buf || muted || silenceHolds > 0) return;
  const src = c.createBufferSource();
  src.buffer = buf;
  const amp = c.createGain();
  amp.gain.value = gain;
  src.connect(amp);
  amp.connect(master);
  src.start();
}

// A bullfrog's croak, built from what the throat does: a low note that swells,
// rattles in the throat and rolls away through the mouth.
function croakCall({ at = 0, dur = 0.4, pitch = 96, gain = 0.4, rate = 28 }) {
  const c = audio();
  if (!c || muted || silenceHolds > 0) return;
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
  // Crouching down on land: a soft, short thump as the frog plants itself.
  crouch() {
    tone({ from: 160, to: 90, dur: 0.1, type: 'sine', gain: 0.14 });
    burst({ dur: 0.07, gain: 0.06, freq: 420, q: 0.8 });
  },
  // A bite turned away on the crouch guard: a dull, short tunk, like a knock
  // on the frog's guard and not the bite's hiss.
  deflect() {
    tone({ from: 240, to: 120, dur: 0.09, type: 'square', gain: 0.12 });
    burst({ dur: 0.08, gain: 0.12, freq: 900, sweep: -300, q: 1.1 });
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
  croak(k = 1) {
    const g = Math.min(1, Math.max(0, k));
    if (g <= 0) return;
    croakCall({ at: 0, dur: 0.22, pitch: 108, gain: 0.42 * g, rate: 32 });
    croakCall({ at: 0.24, dur: 0.4, pitch: 94, gain: 0.5 * g, rate: 28 });
  },
  // The bullfrog's croak in a fight, with the recorded croak of a real frog
  // laid over it, softer the further off the boss is: it is heard as an animal
  // in the water and not only as the throat's synth call.
  bossCroak(away = 0) {
    const k = Math.min(1, Math.max(0.15, 1 - away / 720));
    this.croak(k);
    playSample('croak', 0.6 * k);
  },
  // A far-off frog calling out across the open bayou: one low croak rolling in
  // from the water, and now and then another answering it further off.
  farCroak() {
    croakCall({ at: 0, dur: 0.34, pitch: 86, gain: 0.16, rate: 22 });
    if (Math.random() < 0.3) croakCall({ at: 0.5, dur: 0.3, pitch: 78, gain: 0.1, rate: 20 });
  },
  // A drop of coolant falling off the old ruins: one short falling plip and
  // its little echo, quiet in the red dust.
  drip() {
    tone({ from: 900, to: 280, dur: 0.14, type: 'sine', gain: 0.09 });
    burst({ dur: 0.06, gain: 0.05, freq: 1400, q: 2.2, delay: 0.02 });
    tone({ from: 420, to: 180, dur: 0.22, type: 'sine', gain: 0.035, delay: 0.09 });
  },
  // A wind-up that is ready to clear a low stone wall: two little wooden
  // clicks, so the load is heard as it comes.
  ready() {
    burst({ dur: 0.035, gain: 0.08, freq: 1700, q: 2.2 });
    burst({ dur: 0.035, gain: 0.09, freq: 1400, q: 2.2, delay: 0.07 });
  },
  // A tongue stopped by old stone: a dull, quiet tunk at the wall's face.
  knock() {
    tone({ from: 190, to: 110, dur: 0.09, type: 'sine', gain: 0.14 });
    burst({ dur: 0.06, gain: 0.07, freq: 520, q: 0.8 });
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
  // An ember popping on a burning ground: a tiny dry tick, quiet and warm.
  emberTick() {
    tone({ from: 1100, to: 520, dur: 0.045, type: 'triangle', gain: 0.035 });
    burst({ dur: 0.03, gain: 0.02, freq: 1800, q: 1.6 });
  },
  // The Ember Heart waking: a low rumble of the mountain rolling out over the
  // basin with a hiss of ash and fire over it, quieter the further the frog is.
  eruption(near = 1) {
    const g = Math.max(0, Math.min(1, near));
    if (g <= 0.02) return;
    tone({ from: 74, to: 34, dur: 1.6, type: 'sine', gain: 0.22 * g });
    tone({ from: 120, to: 52, dur: 1.1, type: 'triangle', gain: 0.12 * g, delay: 0.05 });
    burst({ dur: 1.4, gain: 0.1 * g, freq: 150, q: 0.7, type: 'lowpass', delay: 0.03 });
    burst({ dur: 0.9, gain: 0.05 * g, freq: 900, q: 0.8, sweep: -500, delay: 0.08 });
  },
  // A distant bell tone ringing softly in the glade: a slow, clear note with
  // its fifth over it, so the dark forest is heard as a quiet chime.
  sparkle() {
    tone({ from: 880, dur: 0.9, type: 'sine', gain: 0.03 });
    tone({ from: 1320, dur: 0.8, type: 'sine', gain: 0.02, delay: 0.12 });
  },
  // A ride that creaks as it drifts: a slow, low wooden note with a grain of
  // dry noise over it, quiet under the water.
  creak() {
    tone({ from: 150, to: 110, dur: 0.42, type: 'sawtooth', gain: 0.05 });
    burst({ dur: 0.22, gain: 0.035, freq: 720, sweep: -180, q: 1.1, delay: 0.04 });
  },
  // A coolant hull hissing on the water: a soft, high whisper of air.
  hiss() {
    burst({ dur: 0.5, gain: 0.035, freq: 2600, sweep: -400, q: 0.9 });
    tone({ from: 480, to: 420, dur: 0.4, type: 'sine', gain: 0.025, delay: 0.05 });
  },
  // A charred log crackling: a few tiny dry ticks of embers.
  crackle() {
    for (let i = 0; i < 3; i++) {
      burst({ dur: 0.03, gain: 0.035, freq: 1500 + i * 340, q: 1.8, delay: i * 0.08 });
    }
  },
  // An ice floe creaking and scraping: one short high squeal and a low grind.
  iceScrape() {
    tone({ from: 980, to: 720, dur: 0.22, type: 'triangle', gain: 0.03 });
    burst({ dur: 0.3, gain: 0.03, freq: 1900, sweep: -500, q: 1.2, delay: 0.04 });
  },
  // A soft plip of water: a pad taking a frog's weight as it climbs on.
  plip() {
    tone({ from: 560, to: 260, dur: 0.12, type: 'sine', gain: 0.08 });
    burst({ dur: 0.06, gain: 0.04, freq: 1300, q: 1.4, delay: 0.02 });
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
  warm: null,
  cool: null,
  shimmer: null,
  gentle: null,
  surf: null,
  hum: null,
  hollow: null,
  drone: null,
  afterRain: null,
  chorus: null,
  start() {
    if (!audio()) return;
    if (!loops.rain) loops.rain = loop({ freq: 2400, q: 0.5 });
    if (!loops.swim) loops.swim = loop({ freq: 700, q: 1.1 });
    // The bed the swamp is heard over: a soft wash of water, and the low rumble
    // of the ground under it.
    if (!loops.bed) loops.bed = loop({ freq: 420, q: 0.4 });
    if (!loops.low) loops.low = loop({ freq: 130, q: 0.8 });
    // The low warm pulse of a burning place, faded slowly in and out so it is
    // never heard to start or stop.
    if (!loops.warm) {
      loops.warm = loop({ freq: 88, q: 1.2 });
      if (loops.warm) loops.warm.soft = true;
    }
    // The high, slow glass tone of a frozen place, as quiet and slow to fade
    // as the warmth of the burning one.
    if (!loops.cool) {
      loops.cool = loop({ freq: 1760, q: 5 });
      if (loops.cool) loops.cool.soft = true;
    }
    // The soft shimmer of a glowing forest: a high, narrow band of light noise
    // that drifts slowly under the swamp's own bed, never loud.
    if (!loops.shimmer) {
      loops.shimmer = loop({ freq: 1320, q: 9 });
      if (loops.shimmer) loops.shimmer.soft = true;
    }
    // The warm, gentle wash of a spring garden: a soft mid band of air that
    // breathes slowly under the swamp's own bed, never loud and never sharp.
    if (!loops.gentle) {
      loops.gentle = loop({ freq: 520, q: 1.6 });
      if (loops.gentle) loops.gentle.soft = true;
    }
    // The slow surf of a sunken coast: a low, soft wash that swells and draws
    // back under the swamp's own bed, quiet enough never to cover a lash.
    if (!loops.surf) {
      loops.surf = loop({ freq: 300, q: 0.5 });
      if (loops.surf) loops.surf.soft = true;
    }
    // The low, slow hum of an open bayou at dawn: a soft mid band of air kept
    // quiet under the swamp's own bed, never covering a lash or a croak.
    if (!loops.hum) {
      loops.hum = loop({ freq: 620, q: 2.4 });
      if (loops.hum) loops.hum.soft = true;
    }
    // The low hollow wind of the red basin: a soft wind across the old ruins,
    // kept quiet under the swamp's own bed and never covering a lash.
    if (!loops.hollow) {
      loops.hollow = loop({ freq: 150, q: 0.9 });
      if (loops.hollow) loops.hollow.soft = true;
    }
    // The low alien drone of the old ruins on Valles: a cold, narrow hum kept
    // quiet under the swamp's own bed and never covering a lash.
    if (!loops.drone) {
      loops.drone = loop({ freq: 220, q: 7 });
      if (loops.drone) loops.drone.soft = true;
    }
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
  // The frogs that come out after a spell of rain, blended low under the
  // swamp's own bed, and the chorus that closes in as the boss is met.
  setAfterRain(level) {
    sampleWant.afterRain = Math.min(1, Math.max(0, level));
    applySample('afterRain');
  },
  setBossNear(level) {
    sampleWant.chorus = Math.min(1, Math.max(0, level));
    applySample('chorus');
  },
  // The low, slow warmth of a burning place: a soft pulse of the ground under
  // the swamp's own bed, kept quiet so it covers neither a lash nor a croak. It
  // breathes on its own, swelling and falling over a few seconds.
  setWarm(level) {
    const c = audio();
    if (!c || !loops.warm) return;
    const g = Math.min(1, Math.max(0, level));
    if (!pulseDue(loops.warm, c, g)) return;
    const pulse = 0.72 + 0.28 * Math.sin((c.currentTime * Math.PI * 2) / 5.2);
    setLoop(loops.warm, g * 0.075 * pulse);
  },
  // The high, slow glass tone of a frozen place: a clear, sparse shimmer kept
  // quiet under the swamp's own bed, so the cold is heard as a stillness and
  // never as a sound of its own. It drifts slowly, swelling and falling.
  setCool(level) {
    const c = audio();
    if (!c || !loops.cool) return;
    const g = Math.min(1, Math.max(0, level));
    if (!pulseDue(loops.cool, c, g)) return;
    const pulse = 0.7 + 0.3 * Math.sin((c.currentTime * Math.PI * 2) / 7.5 + 1.2);
    setLoop(loops.cool, g * 0.05 * pulse);
  },
  // The soft shimmering of a glowing forest: a quiet high drift under the
  // swamp's own bed, with two slow waves in it so it glimmers rather than
  // hums, swelling and falling over a few seconds.
  setShimmer(level) {
    const c = audio();
    if (!c || !loops.shimmer) return;
    const g = Math.min(1, Math.max(0, level));
    if (!pulseDue(loops.shimmer, c, g)) return;
    const t = c.currentTime;
    const glimmer = 0.62 + 0.2 * Math.sin(t * 1.9) + 0.18 * Math.sin(t * 4.7 + 0.8);
    setLoop(loops.shimmer, g * 0.05 * glimmer);
  },
  // The warm, gentle breathing of a spring garden: a soft wash kept quiet under
  // the swamp's own bed, one slow breath over six seconds, so the place is heard
  // as a calm that never stops and never rises.
  setGentle(level) {
    const c = audio();
    if (!c || !loops.gentle) return;
    const g = Math.min(1, Math.max(0, level));
    if (!pulseDue(loops.gentle, c, g)) return;
    const breathe = 0.7 + 0.3 * Math.sin((c.currentTime * Math.PI * 2) / 6.4 + 0.6);
    setLoop(loops.gentle, g * 0.06 * breathe);
  },
  // The slow surf of a sunken coast: a soft wash that swells and draws back
  // over nine seconds, kept quiet under the swamp's own bed so the coast is
  // heard as a calm that never rises.
  setSurf(level) {
    const c = audio();
    if (!c || !loops.surf) return;
    const g = Math.min(1, Math.max(0, level));
    if (!pulseDue(loops.surf, c, g)) return;
    const swell = 0.55 + 0.45 * Math.sin((c.currentTime * Math.PI * 2) / 9 + 0.4);
    setLoop(loops.surf, g * 0.07 * swell);
  },
  // The low, slow hum of the open bayou: a soft band of air that breathes over
  // six seconds, kept quiet under the swamp's own bed so the place is heard as
  // life out on the water and never as a sound of its own.
  setHum(level) {
    const c = audio();
    if (!c || !loops.hum) return;
    const g = Math.min(1, Math.max(0, level));
    if (!pulseDue(loops.hum, c, g)) return;
    const breathe = 0.7 + 0.3 * Math.sin((c.currentTime * Math.PI * 2) / 6.4 + 1.3);
    setLoop(loops.hum, g * 0.035 * breathe);
  },
  // The dark, low hollow of the red basin: a soft wind across the old ruins
  // that breathes over eight seconds, kept quiet under the swamp's own bed so
  // the place is heard as a hush and never as a sound of its own.
  setHollow(level) {
    const c = audio();
    if (!c || !loops.hollow) return;
    const g = Math.min(1, Math.max(0, level));
    if (!pulseDue(loops.hollow, c, g)) return;
    const breathe = 0.7 + 0.3 * Math.sin((c.currentTime * Math.PI * 2) / 8.4 + 2.2);
    setLoop(loops.hollow, g * 0.05 * breathe);
  },
  // The low alien drone of the old ruins: a slow, cold hum that breathes over
  // thirteen seconds, kept quiet under the swamp's own bed so the place is
  // heard as a hush of something old and never as a sound of its own.
  setDrone(level) {
    const c = audio();
    if (!c || !loops.drone) return;
    const g = Math.min(1, Math.max(0, level));
    if (!pulseDue(loops.drone, c, g)) return;
    const breathe = 0.65 + 0.35 * Math.sin((c.currentTime * Math.PI * 2) / 13 + 0.8);
    setLoop(loops.drone, g * 0.04 * breathe);
  },
  stop() {
    chirping = false;
    if (chirper) clearTimeout(chirper);
    chirper = null;
    sampleWant.afterRain = 0;
    sampleWant.chorus = 0;
    for (const key of ['rain', 'swim', 'bed', 'low', 'warm', 'cool', 'shimmer', 'gentle', 'surf', 'hum', 'hollow', 'drone', 'afterRain', 'chorus']) {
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
  applyGain();
  if (on) {
    loops.setRain(0);
    loops.setSwim(0);
    loops.setAmbience(0);
    loops.setWarm(0);
    loops.setCool(0);
    loops.setShimmer(0);
    loops.setGentle(0);
    loops.setSurf(0);
    loops.setHum(0);
    loops.setHollow(0);
    loops.setDrone(0);
  } else {
    loops.setAmbience(1);
  }
  if (muteListener) muteListener(on);
}

// An ad covers the game. The player's own mute is left as it is: the master
// gain goes quiet for the ad, and comes back to whatever they had chosen.
export function holdSilence() {
  silenceHolds += 1;
  applyGain();
}

export function releaseSilence() {
  silenceHolds = Math.max(0, silenceHolds - 1);
  applyGain();
}

// Told when the player flips the speaker, so an ad can match the game's sound.
export function onMuteChange(fn) {
  muteListener = fn;
}

function applyGain() {
  if (!master) return;
  master.gain.value = muted || silenceHolds > 0 ? 0 : 0.5;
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

if (typeof document !== 'undefined') {
  // Coming back to the game after a call, Siri or the background lets the
  // sound wake at once, so the swamp is never left silent afterwards.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
  });
}
