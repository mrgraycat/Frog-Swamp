// Small shared helpers for the look of the screens: a soft glow and a soft
// shadow. Graphics cannot blur, so each is a few shapes of the same colour with
// less and less in them, which reads from afar as one soft edge.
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

// A glow behind a pill or a card, drawn as rounded rectangles a little bigger
// than the pill itself.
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
