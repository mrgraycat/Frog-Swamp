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
