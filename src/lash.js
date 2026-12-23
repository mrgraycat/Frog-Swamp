// Every frog's tongue, drawn the same way from one place. The player's frog, the
// rival frogs and the bullfrog all lash the same smooth, tapered, glossy pink
// tongue out of their own mouths, at the same speed, with the same sticky pad at
// its tip and the same pull-back while it winds up: the tongue is what tells you
// a frog is a frog, so a frog drawn large or small keeps the same one and only
// its size changes.
//
// Nothing here decides what a lash does. How far it reaches, what it grabs and
// how hard it hurts belong to whoever lets it out.
import { FROG_MOUTH } from './art.js';

// How fast a tongue goes out, in world pixels a second: the same for every frog
// in the swamp. It comes back at LASH_BACK, the speed the player's comes back at
// before any upgrade bought for it.
export const LASH_SPEED = 1000;
export const LASH_BACK = 700;
// The tongue's pinks: the bright body of it, the lighter pink along its middle,
// the pale wet glint on its sticky tip, and the dark rose that keeps its edge
// crisp against the water and the night.
const PINK = 0xff6f8e;
const PINK_LIGHT = 0xff8fa6;
const PINK_TIP = 0xffd0dc;
const PINK_DARK = 0x8f2342;

// Where a frog's tongue leaves it: the tip of its snout, out from the middle of
// its sprite, scaled by both the frame it was drawn in and the size it is
// standing at. A tongue always starts at the mouth, never inside a frog's head or
// out in the water ahead of it, at any size.
export function frogMouth(sprite, angle, drawScale = 1) {
  const d = FROG_MOUTH * drawScale * (sprite.scaleY || sprite.scale || 1);
  return { x: sprite.x + Math.cos(angle) * d, y: sprite.y + Math.sin(angle) * d };
}

// A tongue on its way out or back: one smooth tapered shape, broad where it
// leaves the snout and tucked under the lip so its root is never seen as a cut
// edge, sleek along its length and ending in a plump round sticky pad with a
// wet catchlight. A wound-up lash is the same tongue drawn heavier. `scale` is
// the frog's own, so the bullfrog's tongue is as heavy as the bullfrog.
export function drawLash(g, mouth, angle, len, scale = 1, wound = 0) {
  const w = Math.max(0, Math.min(1, wound));
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  // A point on the tongue: `s` out along its length from the mouth and `o` to
  // one side of it, so every part of it turns with the lash.
  const at = (s, o) => ({ x: mouth.x + cos * s - sin * o, y: mouth.y + sin * s + cos * o });
  const tip = at(len, 0);
  const padR = (6 + 3 * w) * scale;
  const base = (4 + 1.7 * w) * scale;
  const neck = (1.8 + 0.5 * w) * scale;
  // The root starts a little behind the mouth, under the snout's lip, and the
  // body ends inside the round pad at the tip, so neither end shows a cut edge.
  const start = -(1.6 + 0.8 * w) * scale;
  const end = Math.max(0, len - padR * 0.35);
  // The body tapers from the wide root to a sleek neck: the curve falls away
  // quickly near the mouth and levels off along the length.
  const halfAt = (t) => neck + (base - neck) * Math.pow(1 - t, 1.6);
  const atT = (t, side) => at(start + (end - start) * t, halfAt(t) * side);
  const steps = 8;
  const body = [];
  for (let i = 0; i <= steps; i++) body.push(atT(i / steps, 1));
  for (let i = steps; i >= 0; i--) body.push(atT(i / steps, -1));
  // A narrow band along the length, between two stations of the taper, at a
  // fraction of the tongue's half-width there and softly tapered at both ends.
  const ribbon = (t0, t1, wf) => {
    const pts = [];
    const n = 6;
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      const hw = wf * (0.2 + 0.8 * Math.sin(Math.PI * f));
      pts.push(atT(t0 + (t1 - t0) * f, hw));
    }
    for (let i = n; i >= 0; i--) {
      const f = i / n;
      const hw = wf * (0.2 + 0.8 * Math.sin(Math.PI * f));
      pts.push(atT(t0 + (t1 - t0) * f, -hw));
    }
    return pts;
  };
  // The dark rose edge of the pad goes down first, then the body over it with
  // its own dark edge, so the neck meets the pad as one shape; the pad's fill on
  // top covers the join.
  g.fillStyle(PINK_DARK, 1);
  g.fillCircle(tip.x, tip.y, padR + 1.4 * scale);
  g.fillStyle(PINK, 1);
  g.fillPoints(body, true);
  g.lineStyle(1.5 * scale, PINK_DARK, 1);
  g.strokePoints(body, true);
  // A soft lighter core and a pale gloss streak down the middle give it the wet
  // sheen of a tongue without breaking its crisp outline.
  g.fillStyle(PINK_LIGHT, 0.55);
  g.fillPoints(ribbon(0.06, 0.94, 0.52), true);
  g.fillStyle(PINK_TIP, 0.6);
  g.fillPoints(ribbon(0.1, 0.86, 0.22), true);
  // The plump pad at the tip, bright inside with the wet catchlight a sticky
  // tongue always carries.
  g.fillStyle(PINK, 1);
  g.fillCircle(tip.x, tip.y, padR);
  g.fillStyle(PINK_LIGHT, 0.55);
  g.fillCircle(tip.x, tip.y, padR * 0.6);
  g.fillStyle(PINK_TIP, 0.95);
  g.fillCircle(tip.x - 1.6 * scale, tip.y - 1.6 * scale, (2.2 + w) * scale);
  return tip;
}

// The lash gathered in the mouth, wound back and waiting: the tip of the tongue
// peeks out of the snout, a little further as the wind builds and quivering when
// it is nearly full, and clean arcs of the gathered lash fan out ahead of the
// snout tip, tightening and brightening as the wind reaches full. Nothing is
// drawn back over the frog's face, and the look is the same for every frog, so a
// wound lash reads the same whoever is winding it. `k` is how far the wind has
// got, from 0 to 1.
export function drawWinding(g, mouth, angle, k, scale = 1) {
  const t = Math.max(0, Math.min(1, k));
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const at = (s, o) => ({ x: mouth.x + cos * s - sin * o, y: mouth.y + sin * s + cos * o });

  // The arcs are centred on the mouth and sweep only ahead of the snout tip, so
  // they never cross the frog's face. As the wind fills they pull in toward the
  // snout, narrow and brighten.
  for (let i = 0; i < 3; i++) {
    const d = (13 + i * 6.5 - (3.5 + i * 0.9) * t) * scale;
    const span = 0.82 - 0.26 * t - i * 0.09;
    const a = (0.24 + 0.66 * t) * (1 - i * 0.2);
    const lw = (2.3 - 0.3 * t) * scale;
    g.lineStyle(lw + 1.7 * scale, PINK_DARK, a * 0.55);
    g.beginPath();
    g.arc(mouth.x, mouth.y, d, angle - span, angle + span, false, 0);
    g.strokePath();
    g.lineStyle(lw, i === 0 ? PINK_TIP : PINK_LIGHT, a);
    g.beginPath();
    g.arc(mouth.x, mouth.y, d, angle - span, angle + span, false, 0);
    g.strokePath();
  }

  // The taut tip just out of the snout: its root is tucked under the lip, and it
  // lengthens as the wind builds with a faint quiver when it is almost full.
  const quiver = t > 0.72 ? Math.sin(performance.now() * 0.05) * (t - 0.72) * 1.4 : 0;
  const out = (2 + 3 * t + quiver) * scale;
  const r = (2.1 + 0.9 * t) * scale;
  const bh = (2.5 + 0.7 * t) * scale;
  const cap = out - r;
  const bud = [at(-1.8 * scale, bh)];
  for (let j = 0; j <= 4; j++) {
    const phi = Math.PI / 2 - (Math.PI * j) / 4;
    bud.push(at(cap + Math.cos(phi) * r, Math.sin(phi) * r));
  }
  bud.push(at(-1.8 * scale, -bh));
  g.fillStyle(PINK, 1);
  g.fillPoints(bud, true);
  g.lineStyle(1.2 * scale, PINK_DARK, 1);
  g.strokePoints(bud, true);
  // A small wet glint on its upper side.
  const core = at(cap, 0);
  g.fillStyle(PINK_LIGHT, 0.55);
  g.fillCircle(core.x, core.y, r * 0.55);
  const gl = at(cap + r * 0.1, -r * 0.35);
  g.fillStyle(PINK_TIP, 0.95);
  g.fillCircle(gl.x, gl.y, r * 0.36);
}
