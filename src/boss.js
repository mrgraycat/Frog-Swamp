// The bullfrog boss's morphs: dark, red and aggressive colourings, each with
// glowing red eyes and spikes along its back, so the boss reads as something
// dangerous rather than one more frog in the swamp. Its morph is shuffled at
// random every level it comes back at — never the same one twice in a row — so
// no two fights with it ever look alike.
//
// Every morph's frames are baked under its own prefix, such as
// `boss-inferno-bullfrog-walk-0`; the first morph keeps the bare keys
// (`bullfrog`, `bullfrog-walk-0`), so the swamp always has one to hand.
export const BOSS_MORPHS = [
  {
    key: 'blood',
    prefix: '',
    name: 'Bloodmoor',
    pal: {
      body: 0x4a1a18,
      dark: 0x140404,
      light: 0xc0342a,
      leg: 0x2c0c0c,
      pattern: 'chevron',
      mark: 0xff5a30,
      warts: true,
      scar: true,
      crown: true,
      spikes: true,
      spike: 0x2a0c0c,
      eye: 0x8e1010,
      eyeLit: 0xf05038,
      eyeWarm: 0xd0221c,
      eyeAura: 0xff2a1a
    }
  },
  {
    key: 'obsidian',
    prefix: 'boss-obsidian-',
    name: 'Obsidian',
    pal: {
      body: 0x1a1c22,
      dark: 0x06070a,
      light: 0x6a7480,
      leg: 0x12141a,
      pattern: 'blotch',
      mark: 0xb02020,
      warts: true,
      scar: true,
      spikes: true,
      spike: 0x3a404c,
      eye: 0x7a0c0c,
      eyeLit: 0xd83a2a,
      eyeWarm: 0xb01a1a,
      eyeAura: 0xd02020
    }
  },
  {
    key: 'crimson',
    prefix: 'boss-crimson-',
    name: 'Crimson fang',
    pal: {
      body: 0x8a1c1c,
      dark: 0x2c0606,
      light: 0xff5a4a,
      leg: 0x5c1010,
      pattern: 'stripes',
      mark: 0xffd0c0,
      spikes: true,
      spike: 0xe8d8c4,
      eye: 0x8a0e0e,
      eyeLit: 0xff6a4a,
      eyeWarm: 0xc82018,
      eyeAura: 0xff3a2a
    }
  },
  {
    key: 'ash',
    prefix: 'boss-ash-',
    name: 'Ashborn',
    pal: {
      body: 0x3a3836,
      dark: 0x121110,
      light: 0x9a9690,
      leg: 0x252322,
      pattern: 'blotch',
      mark: 0xff3a20,
      warts: true,
      scar: true,
      spikes: true,
      spike: 0xe0d8c8,
      eye: 0x8a1010,
      eyeLit: 0xf04a30,
      eyeWarm: 0xc0221a,
      eyeAura: 0xff2a20
    }
  },
  {
    key: 'venom',
    prefix: 'boss-venom-',
    name: 'Venom',
    pal: {
      body: 0x1a3a2a,
      dark: 0x06140c,
      light: 0x9aff8a,
      leg: 0x102a1c,
      pattern: 'star',
      mark: 0xff2a2a,
      warts: true,
      spikes: true,
      spike: 0xff3a2a,
      eye: 0x8e1010,
      eyeLit: 0xff4a3a,
      eyeWarm: 0xc01c18,
      eyeAura: 0xff2a2a
    }
  },
  {
    key: 'inferno',
    prefix: 'boss-inferno-',
    name: 'Inferno',
    pal: {
      body: 0x5a1e10,
      dark: 0x1a0602,
      light: 0xff8a2a,
      leg: 0x3a1008,
      pattern: 'waves',
      mark: 0xffb03a,
      scar: true,
      spikes: true,
      spike: 0xffb03a,
      eye: 0xa01010,
      eyeLit: 0xff7a3a,
      eyeWarm: 0xd83a1a,
      eyeAura: 0xff5a1a
    }
  },
  {
    key: 'dread',
    prefix: 'boss-dread-',
    name: 'Dreadmaw',
    pal: {
      body: 0x2a1438,
      dark: 0x0c0418,
      light: 0xb06aff,
      leg: 0x1a0c28,
      pattern: 'rosette',
      mark: 0xff2a4a,
      spikes: true,
      spike: 0x8a3ac8,
      eye: 0x8a0e14,
      eyeLit: 0xf04a5a,
      eyeWarm: 0xc21c30,
      eyeAura: 0xff2a40
    }
  },
  {
    key: 'thorn',
    prefix: 'boss-thorn-',
    name: 'Thornback',
    pal: {
      body: 0x2a3a14,
      dark: 0x0a1204,
      light: 0x9ac82a,
      leg: 0x1a2a0c,
      pattern: 'scales',
      mark: 0xff3a2a,
      crown: true,
      spikes: true,
      spike: 0x3a5a1a,
      eye: 0x8e1010,
      eyeLit: 0xf05038,
      eyeWarm: 0xd0221c,
      eyeAura: 0xff2a1a
    }
  },
  {
    key: 'mire',
    prefix: 'boss-mire-',
    name: 'Mirelord',
    pal: {
      body: 0x2c2418,
      dark: 0x0c0804,
      light: 0xc8a050,
      leg: 0x1a140c,
      pattern: 'glow',
      mark: 0xff4a2a,
      warts: true,
      scar: true,
      spikes: true,
      spike: 0x8a6a2a,
      eye: 0x8e1010,
      eyeLit: 0xf25a38,
      eyeWarm: 0xd02a1c,
      eyeAura: 0xff3a1a
    }
  },
  {
    key: 'raze',
    prefix: 'boss-raze-',
    name: 'Razorking',
    pal: {
      body: 0x14141c,
      dark: 0x040406,
      light: 0xff4a2a,
      leg: 0x0c0c12,
      pattern: 'scales',
      mark: 0xff3a2a,
      crown: true,
      warts: true,
      scar: true,
      spikes: true,
      spike: 0xe8dcc8,
      eye: 0x8e1010,
      eyeLit: 0xff6a4a,
      eyeWarm: 0xe02a1a,
      eyeAura: 0xff2a1a
    }
  }
];

// The boss's morph for a level: chosen at random from every morph but the last
// one it wore, so it shuffles every level and never comes back in the same look
// twice in a row.
export function bossMorphFor(level, lastKey) {
  const pool = BOSS_MORPHS.filter((m) => m.key !== lastKey);
  const list = pool.length ? pool : BOSS_MORPHS;
  return list[Math.floor(Math.random() * list.length)];
}
