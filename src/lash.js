// Every frog's tongue, drawn the same way from one place. The player's frog, the
// rival frogs and the bullfrog all lash a tapered two-tone pink tongue out of
// their own mouths, at the same speed, with the same sticky tip and the same
// pull-back while it winds up: the tongue is what tells you a frog is a frog, so
// a frog drawn large or small keeps the same one and only its size changes.
//
// Nothing here decides what a lash does. How far it reaches, what it grabs and
// how hard it hurts belong to whoever lets it out.
import { FROG_MOUTH } from './art.js';

// How fast a tongue goes out, in world pixels a second: the same for every frog
// in the swamp. It comes back at LASH_BACK, the speed the player's comes back at
// before any upgrade bought for it.
export const LASH_SPEED = 1000;
export const LASH_BACK = 700;
// The tongue's pinks: the deeper one at the mouth, the lighter one along the
// length, and the pale highlight on its sticky tip.
const PINK = 0xff6f8e;
const PINK_LIGHT = 0xff8fa6;
const PINK_TIP = 0xffd0dc;

// Where a frog's tongue leaves it: the front of its snout, out from the middle of
// its sprite, scaled by both the frame it was drawn in and the size it is
// standing at. A tongue always starts at the mouth, never inside a frog's head or
// out in the water ahead of it, at any size.
export function frogMouth(sprite, angle, drawScale = 1) {
  const d = FROG_MOUTH * drawScale * (sprite.scaleY || sprite.scale || 1);
  return { x: sprite.x + Math.cos(angle) * d, y: sprite.y + Math.sin(angle) * d };
}

// A tongue on its way out or back: thick at the mouth and narrowing along its
// length, in two pinks, ending in a round sticky tip with a pale highlight. A
// wound-up lash is the same tongue drawn heavier. `scale` is the frog's own, so
// the bullfrog's tongue is as heavy as the bullfrog.
export function drawLash(g, mouth, angle, len, scale = 1, wound = 0) {
  const w = Math.max(0, Math.min(1, wound));
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const tip = { x: mouth.x + cos * len, y: mouth.y + sin * len };
  // The thicker first third, then the thin rest of it, so the tongue tapers from
  // the mouth out to its tip.
  const mid = { x: mouth.x + cos * len * 0.35, y: mouth.y + sin * len * 0.35 };
  g.lineStyle((7 + 3 * w) * scale, PINK, 1);
  g.lineBetween(mouth.x, mouth.y, mid.x, mid.y);
  g.lineStyle((4 + 2 * w) * scale, PINK_LIGHT, 1);
  g.lineBetween(mid.x, mid.y, tip.x, tip.y);
  g.fillStyle(PINK, 1);
  g.fillCircle(tip.x, tip.y, (6 + 3 * w) * scale);
  g.fillStyle(PINK_TIP, 0.9);
  g.fillCircle(tip.x - 1.6 * scale, tip.y - 1.6 * scale, (2.2 + w) * scale);
  return tip;
}

// The lash gathered in the mouth, wound back and waiting: the tip drawn inside
// it, a coil of rings behind it, and a glow that widens as the wind reaches full.
// The same look for every frog, so a wound lash reads the same whoever is winding
// it. `k` is how far the wind has got, from 0 to 1.
export function drawWinding(g, mouth, angle, k, scale = 1) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  g.fillStyle(PINK, 0.1 + 0.22 * k);
  g.fillCircle(mouth.x, mouth.y, (8 + 12 * k) * scale);
  // The tip is wound further back the harder the lash is held.
  const back = (18 - 12 * k) * scale;
  const tx = mouth.x - cos * back;
  const ty = mouth.y - sin * back;
  g.lineStyle((2 + 2 * k) * scale, PINK, 0.9);
  g.lineBetween(mouth.x, mouth.y, tx, ty);
  // One more ring of the coil for every third of the wind.
  const rings = 1 + Math.floor(k * 3);
  for (let i = 0; i < rings; i++) {
    const d = (6 + i * 6) * scale;
    g.lineStyle(2 * scale, PINK_LIGHT, 0.35 + 0.4 * k);
    g.strokeCircle(mouth.x - cos * d, mouth.y - sin * d, (3 + i * 1.5 + k * 2) * scale);
  }
  g.fillStyle(PINK_TIP, 0.9);
  g.fillCircle(tx, ty, (2.5 + 2 * k) * scale);
}