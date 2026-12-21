// One palette for every screen the player sees: deep swamp green ground, mid
// green panels, and bright gold (the one primary action, scores and rewards)
// with cyan and mint beside it. About 60% of a screen is the ground, 30% its
// panels and 10% the bright accents. The swamp's own ground, water and creatures
// keep their colours in art.js: this is the UI only.
//
// Text is near-white on the deep green, secondary text a soft mint, and the
// words on gold are dark: no low-contrast grey on green. styles/main.css keeps
// --bg and --fg in step with bgDeep and ink so the page behind the canvas
// matches.
export const PAL = {
  bgDeep: 0x07130e,
  bg: 0x0b1d16,
  bgLift: 0x123127,
  panel: 0x143429,
  panelHi: 0x1b4535,
  panelLo: 0x0e251c,
  line: 0x6fe0b4,
  lineHi: 0x9ff5d0,
  gold: 0xffc63d,
  goldHi: 0xffe08a,
  goldLo: 0xe7a21c,
  goldGlow: 0xffb52e,
  ink: 0xf4fbf2,
  ink2: 0xbfe3ce,
  ink3: 0x8fbf9f,
  inkGold: 0x0b1a13,
  cyan: 0x39d8d0,
  cyanLo: 0x1e9a98,
  cyanInk: 0x05201d,
  mint: 0x8cf2b4,
  mintLo: 0x3fb27c,
  danger: 0xff6b6b,
  dangerHi: 0xff9a9a,
  boss: 0xf0543a,
  healthLow: 0xffb03a
};

// The same colours written as CSS strings, for Phaser's text styles.
export const TEX = {};
for (const [key, value] of Object.entries(PAL)) {
  TEX[key] = `#${value.toString(16).padStart(6, '0')}`;
}
