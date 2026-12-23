// Small shared helpers for the look of the screens: soft glows and washes, the
// faces and lips that make a flat pill or card feel raised, and the one bright
// button of a screen. Graphics cannot blur, so a soft edge is a few shapes of
// the same colour with less and less in them, which reads from afar as one soft
// edge.
import { PAL } from './palette.js';

// A round glow behind something: from the outside in, each ring is stronger.
export function glow(g, x, y, r, color = PAL.gold, power = 0.35) {
  const rings = [
    [1, 0.09],
    [0.74, 0.12],
    [0.5, 0.16]
  ];
  for (const [f, a] of rings) {
    g.fillStyle(color, power * a);
    g.fillCircle(x, y, r * f);
  }
}

// A soft wash of one colour, brightest at its centre and fading to nothing at
// its rim: rings laid from the outside in, each the same faint step, so the edge
// is too gradual to see. power is the wash at its centre; ry is its height
// where the wash is wider than it is tall (a band of mist, not a pool of light).
export function wash(g, x, y, rx, color = PAL.line, power = 0.16, ry = rx) {
  const rings = 8;
  const each = 1 - Math.pow(1 - Math.max(0, Math.min(1, power)), 1 / rings);
  for (let i = rings; i >= 1; i--) {
    const f = i / rings;
    g.fillStyle(color, each);
    g.fillEllipse(x, y, rx * 2 * f, ry * 2 * f);
  }
}

// A glow behind a pill or a card, drawn as rounded rectangles a little bigger
// than the pill itself. Kept for the one bright button of a screen and for a
// card that is active or selected; secondary pills stay flat and crisp.
export function glowPill(g, b, radius, color = PAL.gold, power = 0.35) {
  for (let i = 3; i >= 1; i--) {
    const grow = i * 3;
    g.fillStyle(color, power * 0.11 * (4 - i));
    g.fillRoundedRect(b.x - grow, b.y - grow, b.w + grow * 2, b.h + grow * 2, radius + grow);
  }
}

// A soft shadow under a raised pill: the same shape, pushed down, dark.
export function shadowPill(g, b, radius, push = 3, power = 0.5) {
  g.fillStyle(PAL.bgDeep, power * 0.4);
  g.fillRoundedRect(b.x - 1, b.y + push + 2, b.w + 2, b.h + 2, radius);
  g.fillStyle(PAL.bgDeep, power);
  g.fillRoundedRect(b.x, b.y + push, b.w, b.h, radius);
}

// The dark lip under a pill or card: a crisp band of the deepest swamp shadow
// that shows along its bottom edge, so even a flat dark card reads as raised
// off the water behind it. Drawn before the pill's own fill.
export function lipPill(g, b, radius, depth = 3, power = 0.9) {
  g.fillStyle(PAL.bgDeep, power);
  g.fillRoundedRect(b.x, b.y + depth, b.w, b.h, radius);
}

// The light face along the top of a pill or card: a single faint line of splash
// foam white set in from its rim, so the top edge catches the light while the
// lip below stays dark. Drawn after the pill's own fill.
export function facePill(g, b, radius, power = 0.14) {
  const r = Math.min(radius, b.h / 2);
  if (b.w <= r * 2 + 4) return;
  g.lineStyle(1, PAL.ink, power);
  g.lineBetween(b.x + r, b.y + 1.5, b.x + b.w - r, b.y + 1.5);
}

// A dark card or utility pill: raised just off the swamp with its own lip, a
// faint face and a crisp border in the line colour, so it reads as a place of
// its own without pulling the eye from the one bright button.
export function cardPill(g, b, radius, fill = PAL.panel, edge = PAL.line, power = 0.4) {
  lipPill(g, b, radius, 3, 0.85);
  g.fillStyle(fill, 0.96);
  g.fillRoundedRect(b.x, b.y, b.w, b.h, radius);
  facePill(g, b, radius, 0.12);
  g.lineStyle(1.5, edge, power);
  g.strokeRoundedRect(b.x, b.y, b.w, b.h, radius);
}

// A quiet button: the deepest inset card, with a crisp border in its own colour
// and a soft face, so it stands beside the bright button without competing.
export function quietPill(g, b, radius, edge = PAL.line, power = 0.45) {
  lipPill(g, b, radius, 3, 0.85);
  g.fillStyle(PAL.panelLo, 0.95);
  g.fillRoundedRect(b.x, b.y, b.w, b.h, radius);
  facePill(g, b, radius, 0.1);
  g.lineStyle(1.5, edge, power);
  g.strokeRoundedRect(b.x, b.y, b.w, b.h, radius);
}

// The one bright button of a screen: a frog lime pill that runs from bright at
// its top to lily pad green at its foot, with a soft lime glow behind it and a
// crisp light rim, so it is plainly the button to reach for. A pressed button
// is its foot green and flat, with no glow, so a tap answers at once.
export function ctaPill(g, b, radius, pressed = false) {
  if (!pressed) glowPill(g, b, radius, PAL.ctaGlow, 0.4);
  shadowPill(g, b, radius, pressed ? 1 : 3, pressed ? 0.35 : 0.55);
  const d = pressed ? 2 : 0;
  const x = b.x + d;
  const y = b.y + d;
  const w = b.w - d * 2;
  const h = b.h - d * 2;
  const r = Math.min(radius, h / 2);
  if (pressed) {
    g.fillStyle(PAL.ctaLo, 1);
    g.fillRoundedRect(x, y, w, h, r);
  } else {
    g.fillGradientStyle(PAL.cta, PAL.cta, PAL.ctaLo, PAL.ctaLo, 1);
    g.fillRoundedRect(x, y, w, h, r);
    facePill(g, { x, y, w, h }, r, 0.3);
    g.lineStyle(1.5, PAL.ctaHi, 0.65);
    g.strokeRoundedRect(x, y, w, h, r);
  }
}

// The mark of a press: the pill pushed in, a little smaller and darker, so a
// tap answers at once. Used for any pill, in its own colours.
export function pressedPill(g, b, radius, color = PAL.panelHi, edge = PAL.lineHi) {
  const d = Math.min(3, b.h * 0.12);
  g.fillStyle(color, 0.95);
  g.fillRoundedRect(b.x + d, b.y + d * 0.7, b.w - d * 2, b.h - d * 1.4, Math.max(4, radius - d));
  g.lineStyle(1.5, edge, 0.55);
  g.strokeRoundedRect(b.x + d, b.y + d * 0.7, b.w - d * 2, b.h - d * 1.4, Math.max(4, radius - d));
}

// The mark of a press on a round button.
export function pressedCircle(g, btn, color = PAL.panelHi, edge = PAL.lineHi) {
  const r = Math.max(4, btn.r - 2);
  g.fillStyle(color, 0.95);
  g.fillCircle(btn.x, btn.y, r);
  g.lineStyle(1.6, edge, 0.55);
  g.strokeCircle(btn.x, btn.y, r);
}
