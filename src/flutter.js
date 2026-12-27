// Wing flutter: the purely cosmetic beat of the wings worn by the winged Ad
// Morphs. Nothing in here touches a hitbox, a hop, a speed, a cooldown or any
// other number the game plays with. The wing poses themselves are baked into
// their own frog frames by ensureFrogFrames() in art.js, at the wing angles
// named in WING_STATES, and these helpers only choose when a beat starts and
// which of those baked poses is on the frog at this instant.
//
// Feathered, bat and wyvern wings (Angel, Demon, Wyvern, Dragon Scale, Phoenix
// and Vampire) beat slower and wider; moth wings (Moth, Moth King) shimmer
// quicker and lighter.

// The baked wing poses, in wing units: positive lifts the wings outward from
// the shoulder-blade roots, negative sweeps them back down the back.
export const WING_STATES = [
  ['half', 0.45],
  ['max', 0.9],
  ['lift', 1],
  ['back', -0.3]
];

// The two wing families and their beat: beatMs is one out-and-back beat, beats
// is how many a flutter runs for, peak scales how far the wings lift, gap is
// how long the frog waits between flutters in milliseconds, and airMs is the
// crisp beat the wings give while the frog is in the air of a hop.
const STYLES = {
  smooth: { beatMs: 220, beats: [2, 3], peak: 1, gap: [3600, 6200], airMs: 95 },
  shimmer: { beatMs: 125, beats: [2, 3], peak: 0.8, gap: [3000, 5600], airMs: 65 }
};

// Which flutter a morph's wings wear, or null when it has no wings. Read from
// the same palette the wings are drawn from, so it can never drift from the art.
export function wingStyleOf(pal) {
  if (!pal) return null;
  const extra = pal.extra || '';
  if (extra === 'moth' || extra === 'mothking') return 'shimmer';
  if (extra === 'wyvern' || extra === 'angel') return 'smooth';
  const gear = pal.gear;
  if (gear && (gear.includes('dragonwings') || gear.includes('flamewings') || gear.includes('batwings'))) {
    return 'smooth';
  }
  return null;
}

// How long the frog waits before its next flutter, somewhere between the
// style's own two ends so the beats never fall on a fixed clock.
export function wingGap(style) {
  const s = STYLES[style];
  if (!s) return 4000;
  return s.gap[0] + Math.random() * (s.gap[1] - s.gap[0]);
}

// A flutter: two or three beats, each one a quick lift of the wings and their
// smooth return. `short` is the single soft beat the wings give as they fold
// back down after a landing.
export function newWingBeat(style, now, short = false) {
  const s = STYLES[style];
  if (!s) return null;
  const beats = short ? 1 : s.beats[0] + Math.floor(Math.random() * (s.beats[1] - s.beats[0] + 1));
  const dur = s.beatMs * beats * (short ? 1.15 : 1);
  return { start: now, end: now + dur, dur, beats, peak: s.peak * (short ? 0.5 : 1) };
}

// Which baked wing pose shows at this instant, or '' for the wings at rest on
// the frog's back: every beat opens smoothly to its own height and settles back,
// each a little lighter than the one before it.
export function wingStateAt(beat, now) {
  if (!beat) return '';
  const t = (now - beat.start) / beat.dur;
  if (t < 0 || t >= 1) return '';
  const beatsF = t * beat.beats;
  const i = Math.floor(beatsF);
  const u = beatsF - i;
  const decay = beat.beats > 1 ? 1 - 0.45 * (i / (beat.beats - 1)) : 1;
  const w = beat.peak * decay * Math.sin(Math.PI * u);
  if (w < 0.2) return '';
  if (w < 0.55) return 'half';
  if (w < 0.9) return 'max';
  return 'lift';
}

// The wing pose while the frog is in the air: spread wide and beating crisply
// between wide and half-spread, so a hop always flares its wings.
export function wingAirState(style, airborneMs) {
  const s = STYLES[style];
  if (!s) return 'lift';
  return Math.floor(airborneMs / s.airMs) % 2 === 0 ? 'lift' : 'half';
}

// Draws one wing around its root with the flutter applied: a few degrees of
// lift or sweep back from the shoulder-blade root, and a touch of span to match.
// With wing at 0 every shape is laid down exactly as it lies at rest.
export function flapWings(d, rx, ry, side, wing, fn) {
  if (!wing) {
    fn();
    return;
  }
  const span = 1 + 0.04 * wing;
  d.save();
  d.translateCanvas(rx, ry);
  d.rotateCanvas(-side * wing * 0.13);
  if (span !== 1) d.scaleCanvas(span, span);
  d.translateCanvas(-rx, -ry);
  fn();
  d.restore();
}

// ---------------------------------------------------------------------------
// Physical accessory motion, sharing the same baked-frame idea as the wings:
// a few small poses baked into the frog's own frames, at the same rest / sway
// left / sway right / flare states. Nothing here changes how the frog moves,
// its hitbox, its speed, its tongue or any cooldown.
// ---------------------------------------------------------------------------

// The baked accessory poses, in motion units: -1 sways left, 1 sways right and
// 2 flares or pulses outward, all anchored at each piece's root.
export const ACC_STATES = [
  ['left', -1],
  ['right', 1],
  ['flare', 2]
];

// One small beat per accessory family: quick enough to read as a swish, ripple
// or pulse, never on a fixed clock, and within the same 3.5–6 second window.
const ACC_STYLES = {
  swish: { beatMs: 190, beats: [2, 3], gap: [3500, 5600], airMs: 80 },
  ruffle: { beatMs: 230, beats: [2, 3], gap: [3800, 6000], airMs: 100 },
  float: { beatMs: 260, beats: [2, 3], gap: [3600, 5800], airMs: 110 },
  billow: { beatMs: 240, beats: [2, 3], gap: [3900, 6000], airMs: 105 },
  blades: { beatMs: 250, beats: [2, 3], gap: [3500, 6000], airMs: 120 }
};

// Which motion style a morph's physical accessories wear, or null when it has
// none. Read from the same palette the pieces are drawn from, so it can never
// drift from the art.
export function accStyleOf(pal) {
  if (!pal) return null;
  if (pal.boss && pal.boss.blades && pal.boss.blades.length) return 'blades';
  const extra = pal.extra || '';
  if (extra === 'demon' || extra === 'kitsune') return 'swish';
  if (extra === 'reaper' || extra === 'vampire') return 'billow';
  if (extra === 'gryphon' || extra === 'leviathan' || extra === 'basilisk' || extra === 'unicorn') return 'ruffle';
  const gear = pal.gear;
  if (gear && gear.length) {
    if (gear.some((g) => g === 'koifins' || g === 'wyverntail' || g === 'comettail')) return 'swish';
    if (
      gear.some(
        (g) =>
          g === 'kelpiemane' ||
          g === 'unicornmane' ||
          g === 'basiliskfrill' ||
          g === 'gryphoncrest' ||
          g === 'flamecrest' ||
          g === 'seacrest' ||
          g === 'koibarbels' ||
          g === 'tubes' ||
          g === 'icicles'
      )
    ) {
      return 'ruffle';
    }
    if (gear.includes('reaperscythe')) return 'billow';
    if (
      gear.some(
        (g) =>
          g === 'robotcog' ||
          g === 'ghostorbs' ||
          g === 'alienorbs' ||
          g === 'golemstones' ||
          g === 'foxfire' ||
          g === 'meteorrocks' ||
          g === 'crescent'
      )
    ) {
      return 'float';
    }
  }
  return null;
}

export function accGap(style) {
  const s = ACC_STYLES[style];
  if (!s) return 4500;
  return s.gap[0] + Math.random() * (s.gap[1] - s.gap[0]);
}

// One accessory beat, two or three small beats long, or a single soft settle
// beat after a landing.
export function newAccBeat(style, now, short = false) {
  const s = ACC_STYLES[style];
  if (!s) return null;
  const beats = short ? 1 : s.beats[0] + Math.floor(Math.random() * (s.beats[1] - s.beats[0] + 1));
  const dur = s.beatMs * beats * (short ? 1.2 : 1);
  return { start: now, end: now + dur, dur, beats };
}

// Which baked accessory pose shows at this instant: rest ('') between beats,
// swaying left and right across the beat, or flaring on the last beat of three.
export function accStateAt(beat, now) {
  if (!beat) return '';
  const t = (now - beat.start) / beat.dur;
  if (t < 0 || t >= 1) return '';
  const beatsF = t * beat.beats;
  const i = Math.floor(beatsF);
  const u = beatsF - i;
  const decay = beat.beats > 1 ? 1 - 0.3 * (i / (beat.beats - 1)) : 0.85;
  const amp = Math.sin(Math.PI * u) * decay;
  if (amp < 0.24) return '';
  if (beat.beats >= 3 && i === beat.beats - 1) return 'flare';
  return i % 2 === 0 ? 'left' : 'right';
}

// The accessory pose while hopping or swimming: tails and koi fins swish wide
// from one side to the other, and every other piece holds its flare.
export function accAirState(style, airborneMs) {
  const s = ACC_STYLES[style];
  if (style === 'swish') {
    const tick = Math.floor(airborneMs / (s ? s.airMs : 90)) % 2;
    return tick === 0 ? 'left' : 'right';
  }
  return 'flare';
}

// The transform for one accessory category at a baked motion state. Every
// transform is meant to be applied around the piece's own root, so the piece
// stays attached and only sways, flares, bobs or turns gently by its tip.
export function accMove(motion, kind, unit = 1, strength = 1) {
  if (!motion) return null;
  const k = unit;
  if (kind === 'swish') {
    if (motion === 2) return { sx: 1 + 0.06 * strength, sy: 1 };
    return { angle: motion * 0.16 * strength };
  }
  if (kind === 'ruffle') {
    if (motion === 2) return { sx: 1 + 0.05 * strength, sy: 1 + 0.045 * strength };
    return { angle: motion * 0.035 * strength };
  }
  if (kind === 'float') {
    if (motion === 2) return { sx: 1 + 0.05 * strength, sy: 1 + 0.07 * strength, dy: -0.9 * k * strength };
    return { dy: motion * 0.75 * k * strength, angle: motion * 0.025 * strength };
  }
  if (kind === 'billow') {
    if (motion === 2) return { sx: 1 + 0.055 * strength, sy: 1 + 0.03 * strength };
    return { angle: motion * 0.04 * strength };
  }
  if (kind === 'cog') {
    return { angle: (motion === 2 ? 0.4 : motion * 0.24) * strength };
  }
  return null;
}

export function moved(d, rx, ry, move, fn) {
  if (!move) {
    fn();
    return;
  }
  const { angle = 0, sx = 1, sy = 1, dx = 0, dy = 0 } = move;
  if (!angle && sx === 1 && sy === 1 && !dx && !dy) {
    fn();
    return;
  }
  d.save();
  d.translateCanvas(rx, ry);
  if (angle) d.rotateCanvas(angle);
  if (sx !== 1 || sy !== 1) d.scaleCanvas(sx, sy);
  if (dx || dy) d.translateCanvas(dx, dy);
  d.translateCanvas(-rx, -ry);
  fn();
  d.restore();
}
