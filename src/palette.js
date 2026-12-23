// One palette for every screen the player sees, taken from the app icon: the
// deepest swamp shadow and midnight bayou water of its night-bayou ground and
// cards, the teal mist and splash cyan of its edges and focus, and the bright
// frog lime, frog foot orange, gator gold and red-eye crimson of its single
// primary buttons, its accents and its scores. About 60% of a screen is the
// ground, 30% its cards and 10% the bright accents. The swamp's own ground,
// water and creatures keep their colours in art.js: this is the UI only.
//
// Every word on the dark is splash foam white, soft cyan or the third light,
// and every word on a bright button is deep swamp shadow: every pair of text
// and ground passes WCAG AA, and the main pairs pass AAA. A pressed lime button
// carries light words, as its own pressed colour asks. styles/main.css keeps
// --bg, --fg and --muted in step with bgDeep, ink and ink3 so the page behind
// the canvas matches.
export const PAL = {
  bgDeep: 0x011710, // #011710 Deep Swamp Shadow
  bgEdge: 0x011710, // #011710 the outer edge of a menu backdrop
  bg: 0x012417, // #012417 Deep Swamp Green
  bgLift: 0x01382e, // #01382E the top of a menu backdrop, Midnight Bayou Water
  panel: 0x01382e, // #01382E Midnight Bayou Water
  panelHi: 0x084d3e, // #084D3E a selected card or raised pill
  panelLo: 0x012b22, // #012B22 a quiet button or inset card
  line: 0x03a3a0, // #03A3A0 Teal Mist Glow
  lineHi: 0x1fd1cc, // #1FD1CC Splash Cyan
  gold: 0xf3d83b, // #F3D83B Gator Gold
  goldHi: 0xfff08a,
  goldLo: 0xd9b41f,
  goldGlow: 0xf3d83b,
  ink: 0xe5faf4, // #E5FAF4 Splash Foam White
  ink2: 0x9ce8df, // #9CE8DF Soft Swamp Cyan
  ink3: 0x5cb8ae, // #5CB8AE Quiet Bayou Teal
  inkGold: 0x012417, // #012417 Deep Swamp Shadow, for words on bright buttons
  cta: 0x60c80c, // #60C80C Frog Lime Green
  ctaHi: 0x9ce23c, // a light rim and the top face of the bright button
  ctaLo: 0x349a12, // #349A12 Lily Pad Green, its foot and its pressed fill
  ctaGlow: 0x60c80c,
  special: 0xf68207, // #F68207 Frog Foot Orange
  specialHi: 0xffb04a,
  specialLo: 0xd96f06,
  specialGlow: 0xf68207,
  cyan: 0x1fd1cc, // #1FD1CC Splash Cyan
  cyanLo: 0x0f8b8c,
  cyanInk: 0x012417,
  mint: 0x60c80c,
  mintLo: 0x349a12,
  danger: 0xe6300b, // #E6300B Red-Eye Crimson
  dangerHi: 0xff5a3a,
  boss: 0xe6300b,
  healthLow: 0xe6300b
};

// The same colours written as CSS strings, for Phaser's text styles.
export const TEX = {};
for (const [key, value] of Object.entries(PAL)) {
  TEX[key] = `#${value.toString(16).padStart(6, '0')}`;
}
