// The frog's morphs: thirty more colourings the frog can wear beside the rank
// skins. Each one is unlocked by watching an ad, and only one new morph can be
// unlocked that way each day — the daily unlockable morph — so the collection is
// filled a little at a time. Every morph is cosmetic exactly like the skins: it
// changes the colours the frog is drawn in and nothing else, so the frog is as
// fast, as strong and as hard to kill in one as in another.
//
// The frames are baked under each morph's own prefix, such as
// `morph-ember-frog-walk-0`, and the chosen morph is kept with the skins, so a
// morph is worn everywhere the frog is drawn.
import { today } from './daily.js';

const KEY = 'frog-swamp-morphs';

const morph = (key, name, pal) => ({ key, name, morph: true, prefix: `morph-${key}-`, pal });

export const MORPHS = [
  morph('ember', 'Ember orange', {
    body: 0xff7a2a, dark: 0x7a2a08, light: 0xffd08a, leg: 0xd85a18, pattern: 'stripes'
  }),
  morph('neon', 'Neon lime', {
    body: 0xb6ff3a, dark: 0x2f6a00, light: 0xf0ffb0, leg: 0x86e020, pattern: 'chevron'
  }),
  morph('bubblegum', 'Bubblegum pink', {
    body: 0xff6fb0, dark: 0x8a1a52, light: 0xffc8e4, leg: 0xd84a8c, pattern: 'spots'
  }),
  morph('cobalt', 'Cobalt blue', {
    body: 0x3a7bff, dark: 0x10206a, light: 0x9cc4ff, leg: 0x2856cc, pattern: 'blotch'
  }),
  morph('violet', 'Violet dusk', {
    body: 0x9a5cff, dark: 0x3a1a8a, light: 0xdcbcff, leg: 0x7540d8, pattern: 'chevron'
  }),
  morph('sunburst', 'Sunburst yellow', {
    body: 0xffcf2a, dark: 0x8a6200, light: 0xfff2a8, leg: 0xd8a818, pattern: 'stripes'
  }),
  morph('ruby', 'Ruby red', {
    body: 0xe83038, dark: 0x6a0c14, light: 0xff9aa0, leg: 0xb81c26, pattern: 'spots'
  }),
  morph('teal', 'Lagoon teal', {
    body: 0x1fc8b0, dark: 0x065a50, light: 0x98f2e2, leg: 0x12a08c, pattern: 'blotch'
  }),
  morph('coral', 'Coral reef', {
    body: 0xff7a68, dark: 0x8a2a22, light: 0xffc4b8, leg: 0xd85848, pattern: 'stripes'
  }),
  morph('mint', 'Frost mint', {
    body: 0x8cf0c8, dark: 0x1f6a52, light: 0xe0fff2, leg: 0x5cd0a4, pattern: 'spots'
  }),
  morph('midnight', 'Midnight indigo', {
    body: 0x2a2f6a, dark: 0x0a0c2a, light: 0x8a94e0, leg: 0x1c2052, pattern: 'chevron'
  }),
  morph('copper', 'Copper bronze', {
    body: 0xc87838, dark: 0x5a2c0c, light: 0xf2c088, leg: 0x9c5a26, pattern: 'blotch'
  }),
  morph('toxic', 'Toxic green', {
    body: 0x7be02a, dark: 0x1f5a00, light: 0xd8ff9a, leg: 0x58b818, pattern: 'chevron'
  }),
  morph('glacier', 'Glacier ice', {
    body: 0xa8d8ff, dark: 0x28507a, light: 0xf0faff, leg: 0x78b0e0, pattern: 'stripes'
  }),
  morph('lava', 'Lava vein', {
    body: 0x4a1c14, dark: 0x140604, light: 0xff7a2a, leg: 0x2c100c, pattern: 'chevron'
  }),
  morph('amethyst', 'Amethyst', {
    body: 0xc06ae0, dark: 0x4a1c6a, light: 0xf0c4ff, leg: 0x9648c0, pattern: 'spots'
  }),
  morph('amber', 'Amber', {
    body: 0xe0a020, dark: 0x6a4000, light: 0xffe08a, leg: 0xb87810, pattern: 'stripes'
  }),
  morph('seafoam', 'Seafoam', {
    body: 0x5cd8a0, dark: 0x0f5236, light: 0xc8ffe4, leg: 0x38b078, pattern: 'blotch'
  }),
  morph('cherry', 'Cherry red', {
    body: 0xff3a6a, dark: 0x7a0a28, light: 0xff9ab4, leg: 0xd01c48, pattern: 'spots'
  }),
  morph('sky', 'Sky blue', {
    body: 0x6ac8ff, dark: 0x1a4a7a, light: 0xceeaff, leg: 0x48a0e0, pattern: 'blotch'
  }),
  morph('lemon', 'Lemon zest', {
    body: 0xf2f03a, dark: 0x7a7a00, light: 0xffffb0, leg: 0xd0d020, pattern: 'spots'
  }),
  morph('orchid', 'Orchid', {
    body: 0xd85ae0, dark: 0x5a1466, light: 0xf6b8ff, leg: 0xb03cc0, pattern: 'stripes'
  }),
  morph('arctic', 'Arctic white', {
    body: 0xd8e8f0, dark: 0x4a6070, light: 0xffffff, leg: 0xa8c0d0, pattern: 'spots'
  }),
  morph('rust', 'Rust', {
    body: 0x9c4a1c, dark: 0x3a1404, light: 0xe0a060, leg: 0x7a3512, pattern: 'blotch'
  }),
  morph('jade', 'Jade', {
    body: 0x2ac878, dark: 0x064a28, light: 0x9affcc, leg: 0x1a9a58, pattern: 'stripes'
  }),
  morph('kiwi', 'Kiwi green', {
    body: 0x9ac82a, dark: 0x3a5a00, light: 0xdcf28a, leg: 0x76a018, pattern: 'blotch'
  }),
  morph('berry', 'Berry purple', {
    body: 0x7a3ac8, dark: 0x280a5a, light: 0xc8a0ff, leg: 0x5a26a0, pattern: 'spots'
  }),
  morph('firefly', 'Firefly glow', {
    body: 0x3a5a2a, dark: 0x1a2a10, light: 0xf2ff9a, leg: 0x2a4420, pattern: 'spots'
  }),
  morph('sunset', 'Sunset glow', {
    body: 0xff8a4a, dark: 0x6a2040, light: 0xffd8a0, leg: 0xd86038, pattern: 'chevron'
  }),
  morph('shadow', 'Shadow', {
    body: 0x1c1c2a, dark: 0x08080c, light: 0x8a8aa8, leg: 0x14141e, pattern: 'chevron'
  })
];

// What the device has unlocked, and the day its ad unlock was last taken: one
// new morph a day by ad, and nothing more until the day turns over.
function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
    return {
      unlocked: Array.isArray(saved.unlocked)
        ? saved.unlocked.filter((k) => MORPHS.some((m) => m.key === k))
        : [],
      day: Number(saved.day) || 0,
      daily: typeof saved.daily === 'string' ? saved.daily : '',
      dailyDay: Number(saved.dailyDay) || 0
    };
  } catch {
    return { unlocked: [], day: 0, daily: '', dailyDay: 0 };
  }
}

function write(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Storage is unavailable: the morph lasts until the page is closed.
  }
}

export function morphUnlocked(key) {
  return read().unlocked.includes(key);
}

export function unlockedMorphs() {
  return read().unlocked;
}

// True once the day's ad has unlocked a morph: no second one until tomorrow.
export function dailyAdUsed() {
  return read().day === today();
}

// The daily unlockable morph: one still locked, picked by the day and the same
// all day, or null when today's unlock has been taken or every morph is owned.
export function dailyMorph() {
  const data = read();
  if (data.day === today()) return null;
  if (data.dailyDay === today() && data.daily) {
    const fixed = MORPHS.find((m) => m.key === data.daily);
    if (fixed && !data.unlocked.includes(fixed.key)) return fixed;
  }
  const locked = MORPHS.filter((m) => !data.unlocked.includes(m.key));
  if (!locked.length) return null;
  const pick = locked[((today() * 2654435761) >>> 0) % locked.length];
  data.daily = pick.key;
  data.dailyDay = today();
  write(data);
  return pick;
}

// The ad for today's morph has been watched: it is unlocked, and no other ad
// unlock comes before tomorrow. Returns the morph unlocked, or null if there is
// none to give.
export function unlockDailyMorph() {
  if (dailyAdUsed()) return null;
  const picked = dailyMorph();
  if (!picked) return null;
  const data = read();
  if (!data.unlocked.includes(picked.key)) data.unlocked.push(picked.key);
  data.day = today();
  data.daily = '';
  data.dailyDay = 0;
  write(data);
  return picked;
}
