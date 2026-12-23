// The bullfrog boss's morphs: extreme dark, red and aggressive colourings, each
// with slit red eyes, blades towering behind it, a crown, horns or antlers of
// its own, heavy chains across the shoulders, a medallion, flared flank spikes
// and fangs. Its morph is shuffled at random every level it comes back at —
// never the same one twice in a row — so no two fights with it ever look alike.
//
// Every morph's frames are baked under its own prefix, such as
// `boss-inferno-bullfrog-walk-0`; the first morph keeps the bare keys
// (`bullfrog`, `bullfrog-walk-0`), so the swamp always has one to hand.
//
// Beyond its colours, a morph's `boss` block arms it for the fight: `blades`
// crossed or fanned behind the body, `crown` of a named style, `horns` and
// antlers grown from the brow, `chain` and `waist` links with a `medallion`,
// `fangs` at the mouth, `cracks` glowing on the body and `motes` drifting round
// it. Everything is laid on the frog's own 56-unit grid at k = 1, which is the
// grid drawFrog() draws in, so each piece sits on the animal in every pose.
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
      spikes: true,
      spike: 0x8a1c1c,
      pupil: 'slit',
      eye: 0x8e1010,
      eyeLit: 0xf05038,
      eyeWarm: 0xd0221c,
      eyeAura: 0xff2a1a,
      boss: {
        blades: [
          { x: 18, y: 18, rot: -45, w: 3.2, fill: 0xaeb4bc, fuller: 0xeef2f8, guard: 0x6a2a18, guardW: 6, guardH: 2.6, grip: 0x2a0c0c, gripLen: 7, gripW: 2.4, pommel: 0x6a2a18 },
          { x: 38, y: 18, rot: 45, w: 3.2, fill: 0xaeb4bc, fuller: 0xeef2f8, guard: 0x6a2a18, guardW: 6, guardH: 2.6, grip: 0x2a0c0c, gripLen: 7, gripW: 2.4, pommel: 0x6a2a18 }
        ],
        crown: 'iron',
        chain: { dark: 0x141014, link: 0x8a8e98 },
        medallion: { fill: 0x3c404a, rim: 0x0c0c10, gem: 0xe6300b, r: 2.3 }
      }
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
      spike: 0x454e5c,
      pupil: 'slit',
      eye: 0x7a0c0c,
      eyeLit: 0xd83a2a,
      eyeWarm: 0xb01a1a,
      eyeAura: 0xd02020,
      boss: {
        blades: [
          { x: 31, y: 20, rot: 22, s: 1.08, fill: 0x2a2e38, edge: 0x04050a, fuller: 0xff3a22, guard: 0x4a4e5a, guardEdge: 0x04050a, grip: 0x101014, pommel: 0xb02020 }
        ],
        cracks: 0xff2a1e,
        chain: { dark: 0x08090d, link: 0x9aa4b4 },
        waist: { dark: 0x08090d, link: 0x7a8494 },
        medallion: { fill: 0x343a46, rim: 0x04050a, gem: 0xff2a1e, r: 2.4 }
      }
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
      pupil: 'slit',
      eye: 0x8a0e0e,
      eyeLit: 0xff6a4a,
      eyeWarm: 0xc82018,
      eyeAura: 0xff3a2a,
      boss: {
        blades: [
          { x: 35, y: 22, rot: 55, s: 0.85, w: 3, fill: 0xe8d8c4, edge: 0x2c0606, fuller: 0xff5a4a, guard: 0x3a0a0a, guardEdge: 0x2c0606, guardW: 5.5, guardH: 2.6, grip: 0x3a0a0a, gripLen: 6.5, gripW: 2.4 },
          { x: 21, y: 22, rot: -55, s: 0.85, w: 3, fill: 0xe8d8c4, edge: 0x2c0606, fuller: 0xff5a4a, guard: 0x3a0a0a, guardEdge: 0x2c0606, guardW: 5.5, guardH: 2.6, grip: 0x3a0a0a, gripLen: 6.5, gripW: 2.4 }
        ],
        horns: [
          { c: [10.5, 16, 19.5, 13, 21.5, 3], w: 6, fill: 0xe8d8c4, edge: 0x2c0606, hi: [12.5, 14.4, 18.4, 12.2, 20.2, 5.2], hiCol: 0xfff4e0 }
        ],
        chain: { dark: 0x220608, link: 0xffd0c0 },
        medallion: { fill: 0xe8d8c4, rim: 0x2c0606, gem: 0xe6300b, r: 2.2 },
        fangs: { fill: 0xfff4e8, edge: 0x2c0606, len: 4.1 }
      }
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
      spike: 0xd8d0c0,
      pupil: 'slit',
      eye: 0x8a1010,
      eyeLit: 0xf04a30,
      eyeWarm: 0xc0221a,
      eyeAura: 0xff2a20,
      boss: {
        blades: [
          { x: 34, y: 21, rot: 26, s: 1.08, fill: 0x3a3632, edge: 0x0c0a08, fuller: 0xff7a2a, marks: 0xffb03a, notch: true, guard: 0x2a2622, guardEdge: 0x0c0a08, grip: 0x141210, pommel: 0x5a4a3a }
        ],
        crown: 'ember',
        cracks: 0xff7a2a,
        chain: { dark: 0x101114, link: 0x8a8c90 },
        medallion: { fill: 0x34302c, rim: 0x0c0a08, gem: 0xff7a2a, r: 2.4 },
        motes: { fill: 0xff7a2a, alpha: 0.75, pts: [[-18, 14, 0.7], [19, 16, 0.6], [18, 42, 0.7], [-16, 38, 0.6], [0, 2, 0.6]] }
      }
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
      pupil: 'slit',
      eye: 0x8e1010,
      eyeLit: 0xff4a3a,
      eyeWarm: 0xc01c18,
      eyeAura: 0xff2a2a,
      boss: {
        blades: [
          { x: 18, y: 18, rot: -45, s: 0.95, fill: 0x3a6a3a, edge: 0x06140c, fuller: 0x9aff8a, guard: 0x1a3a2a, guardEdge: 0x06140c, grip: 0x0c1c14 },
          { x: 38, y: 18, rot: 45, s: 0.95, fill: 0x3a6a3a, edge: 0x06140c, fuller: 0x9aff8a, guard: 0x1a3a2a, guardEdge: 0x06140c, grip: 0x0c1c14 }
        ],
        horns: [
          { c: [10.5, 16, 20.5, 13, 22.5, 2], w: 6, fill: 0x58c84a, edge: 0x06140c, hi: [12.5, 14.4, 19, 12, 20.8, 5], hiCol: 0xd8ff9a, tip: [22.2, 3.2, 0.8, 0xd8ff9a] }
        ],
        chain: { dark: 0x08160c, link: 0x9aff8a },
        medallion: { fill: 0x123424, rim: 0x06140c, gem: 0xff2a2a, r: 2.3 },
        fangs: { fill: 0xd8ffc8, edge: 0x06140c, len: 3.5, drip: 0x9aff8a },
        motes: { fill: 0x9aff8a, alpha: 0.9, pts: [[17, 22, 0.9], [19, 26, 0.6], [-17, 22, 0.9], [-19, 26, 0.6]] }
      }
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
      pupil: 'slit',
      aura: 0xff6a1a,
      eye: 0xa01010,
      eyeLit: 0xff7a3a,
      eyeWarm: 0xd83a1a,
      eyeAura: 0xff5a1a,
      boss: {
        blades: [
          { x: 18, y: 18, rot: -45, s: 0.95, fill: 0xff8a2a, edge: 0x2a0c04, fuller: 0xfff0a0, guard: 0x7a2a0a, guardEdge: 0x2a0c04, grip: 0x2a0c04 },
          { x: 38, y: 18, rot: 45, s: 0.95, fill: 0xff8a2a, edge: 0x2a0c04, fuller: 0xfff0a0, guard: 0x7a2a0a, guardEdge: 0x2a0c04, grip: 0x2a0c04 }
        ],
        crown: 'flame',
        chain: { dark: 0x2a0c04, link: 0xffb03a },
        medallion: { fill: 0x7a2a0a, rim: 0x2a0c04, gem: 0xfff0a0, r: 2.4 },
        motes: { fill: 0xffb03a, alpha: 0.85, pts: [[-19, 15, 0.8], [19, 12, 0.7], [20, 42, 0.8], [-18, 39, 0.7], [0, 3, 0.7]] }
      }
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
      pupil: 'slit',
      eye: 0x8a0e14,
      eyeLit: 0xf04a5a,
      eyeWarm: 0xc21c30,
      eyeAura: 0xff2a40,
      boss: {
        blades: [
          { x: 28, y: 20, rot: 0, s: 1.08, fill: 0x2a1e3a, edge: 0x0c0418, fuller: 0xb06aff, guard: 0x4a2060, guardEdge: 0x0c0418, grip: 0x12081c, pommel: 0x8a3ac8 }
        ],
        horns: [
          { c: [10.5, 16.5, 22, 15, 24, 2], w: 6.4, fill: 0x3a1858, edge: 0x0c0418, hi: [13, 15.2, 21.4, 14, 22.8, 5.2], hiCol: 0xb06aff }
        ],
        chain: { dark: 0x120a20, link: 0xb06aff },
        waist: { dark: 0x120a20, link: 0x8a3ac8 },
        medallion: { fill: 0x3a1858, rim: 0x0c0418, gem: 0xff2a4a, r: 2.4 },
        fangs: { fill: 0xe0d0f0, edge: 0x0c0418, len: 4.3 }
      }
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
      spikes: true,
      spike: 0x4a6a1a,
      pupil: 'slit',
      eye: 0x8e1010,
      eyeLit: 0xf05038,
      eyeWarm: 0xd0221c,
      eyeAura: 0xff2a1a,
      boss: {
        blades: [
          { x: 34, y: 20, rot: 28, s: 1.08, fill: 0x3a5a1a, edge: 0x0a1204, fuller: 0x9ac82a, thorns: true, guard: 0x4a3a16, guardEdge: 0x0a1204, grip: 0x1a2a0c }
        ],
        crown: 'thorn',
        chain: { dark: 0x141c08, link: 0x8ab03a },
        waist: { dark: 0x141c08, link: 0x6a8a2a },
        medallion: { fill: 0x2a2412, rim: 0x0a1204, gem: 0xff3a2a, r: 2.3 }
      }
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
      pupil: 'slit',
      eye: 0x8e1010,
      eyeLit: 0xf25a38,
      eyeWarm: 0xd02a1c,
      eyeAura: 0xff3a1a,
      boss: {
        blades: [
          { x: 34, y: 20, rot: 25, s: 1.08, fill: 0xb89a54, edge: 0x0c0804, fuller: 0xff4a2a, marks: 0x6a5420, guard: 0x8a6a2a, guardEdge: 0x0c0804, grip: 0x2c1c0a, pommel: 0xc8a050 }
        ],
        horns: [
          { c: [10.5, 16, 19.5, 13.5, 21.5, 4], w: 5.6, fill: 0xc8a050, edge: 0x0c0804 },
          { c: [16.5, 11.5, 20.8, 10, 22.4, 6.2], w: 4.2, fill: 0xc8a050, edge: 0x0c0804 },
          { c: [17.6, 9.2, 15.4, 6.6, 15.8, 3.4], w: 3.6, fill: 0xc8a050, edge: 0x0c0804 }
        ],
        chain: { dark: 0x1c1408, link: 0xc8a050 },
        medallion: { fill: 0x8a6a2a, rim: 0x0c0804, gem: 0xff4a2a, inner: 0x2c2418, r: 2.8 },
        motes: { fill: 0xff4a2a, alpha: 0.85, pts: [[-6.5, 30, 1], [6.5, 32, 1], [0, 40, 0.9]] }
      }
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
      warts: true,
      scar: true,
      spikes: true,
      spike: 0xe8dcc8,
      pupil: 'slit',
      aura: 0xff2a1a,
      eye: 0x8e1010,
      eyeLit: 0xff6a4a,
      eyeWarm: 0xe02a1a,
      eyeAura: 0xff2a1a,
      boss: {
        blades: [
          { x: 28, y: 19, rot: -46, fill: 0xb8bcc4, edge: 0x08080c, fuller: 0xff3a2a, guard: 0x2a2a34, guardEdge: 0x08080c },
          { x: 28, y: 19, rot: 46, fill: 0xb8bcc4, edge: 0x08080c, fuller: 0xff3a2a, guard: 0x2a2a34, guardEdge: 0x08080c },
          { x: 28, y: 22, rot: 0, s: 1.06, fill: 0xc8ccd4, edge: 0x08080c, fuller: 0xff2a1a, guard: 0x2a2a34, guardEdge: 0x08080c, grip: 0x0c0c12, pommel: 0xff3a2a }
        ],
        crown: 'razor',
        chain: { dark: 0x08080c, link: 0xa8aab4 },
        waist: { dark: 0x08080c, link: 0x8a8c96 },
        medallion: { fill: 0x2a2a34, rim: 0x08080c, gem: 0xff2a1a, r: 2.4 },
        fangs: { fill: 0xf4e8e0, edge: 0x040406, len: 4.3 }
      }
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
