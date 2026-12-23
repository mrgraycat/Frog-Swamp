// The movement feel every frog in the swamp shares: the player's frog, the rival
// frogs and the Boss Frog breathe, blink, sway, hop, lunge and gulp with the
// same timings, so whichever frog is on screen it reads as the same animal.
// Every value is relative to the frog's own size, and none of it changes how a
// frog moves, what it can be hit by, or how far its tongue reaches.
export const BREATHE_SWELL = 0.025;
export const BREATHE_RATE = 2.2;
export const BLINK_MS = 130;
export const HOP_TIME = 0.32;
export const HOP_CROUCH_SQUASH = 0.08;
export const HOP_CROUCH_SPREAD = 0.06;
export const HOP_LEAP_STRETCH = 1.12;
export const HOP_LEAP_NARROW = 0.92;
export const HOP_LEAP_RISE = 1;
export const LAND_SQUASH_TIME = 0.09;
export const LAND_SQUASH = 0.1;
export const LAND_SPREAD = 0.08;
export const SWAY_ANGLE = Math.PI / 60;
export const LUNGE_TIME = 0.16;
export const LUNGE_PX = 3;
export const GULP_TIME = 0.2;
export const GULP_SQUASH = 0.16;
export const GULP_SPREAD = 0.12;

// How far into the breath the frog is, from 0 to 1.
export function breatheAmount(now) {
  return 0.5 + 0.5 * Math.sin((now / 1000) * BREATHE_RATE);
}

// How far the picture lunges forward, in pixels, for the time left on a lash's
// recoil: a quick shove out, then a springy settle back to rest.
export function lungeOffset(timeLeft) {
  if (!(timeLeft > 0)) return 0;
  const p = 1 - timeLeft / LUNGE_TIME;
  if (p < 0.28) return LUNGE_PX * (p / 0.28);
  const q = (p - 0.28) / 0.72;
  return LUNGE_PX * Math.exp(-4.5 * q) * Math.cos(q * Math.PI * 1.5);
}

// How strong the gulp squash is, from 0 to 1, for the time left on a swallow.
export function gulpAmount(timeLeft) {
  if (!(timeLeft > 0)) return 0;
  const p = Math.max(0, Math.min(1, 1 - timeLeft / GULP_TIME));
  return Math.sin(Math.PI * Math.min(1, p * 1.25));
}

// The sway of the four-frame walk and swim beat: the first and third frames
// lean to one side, the second and fourth to the other.
export function swayBeat(frameIndex) {
  return [1, 0, -1, 0][frameIndex] || 0;
}
