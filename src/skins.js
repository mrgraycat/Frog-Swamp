// The frog's skins: one legendary look for each rank, so the frog a player wears
// is a record of how far they have ever got. Every skin is drawn in code like the
// frog always was: a colour, a pattern and eyes of its own, and nothing else. No
// skin changes a number: the frog is exactly as fast, as strong and as hard to
// kill in one as in another.
//
// The frames are baked under each skin's prefix, so `frog`, `frog-walk-0` and the
// rest are the plain green frog, and every other skin has its own, such as
// `mottled-frog-walk-0`. A skin is unlocked by the best rank the device has
// reached, which is kept with the run's records.
import { MORPHS, morphUnlocked } from './morphs.js';

const KEY = 'frog-swamp-colour';

// The colours the frog was picked in before it had skins, kept so a saved choice
// still means something rather than falling back to the plain frog.
const LEGACY = { green: 'tadpole', blue: 'duskback', brown: 'mottled' };

export const SKINS = [
  {
    key: 'tadpole',
    prefix: '',
    name: 'Emerald bog',
    rank: 0,
    pal: {
      body: 0x46d24a,
      dark: 0x0f4a22,
      light: 0xc8ff7a,
      leg: 0x1f9a34,
      pattern: 'glow',
      eye: 0xf2c230,
      eyeLit: 0xfff2a8,
      eyeWarm: 0xd88a1a
    }
  },
  {
    key: 'mottled',
    prefix: 'mottled-',
    name: 'Copperwood',
    rank: 1,
    pal: {
      body: 0xb8702a,
      dark: 0x4a2408,
      light: 0xffd48a,
      leg: 0x8a4e18,
      pattern: 'rosette',
      mark: 0xffe0a0,
      eye: 0xff9c22,
      eyeLit: 0xffe6b0,
      eyeWarm: 0xe05c10
    }
  },
  {
    key: 'reedstripe',
    prefix: 'reedstripe-',
    name: 'Reedshade',
    rank: 2,
    pal: {
      body: 0x22c6a0,
      dark: 0x063f36,
      light: 0xa8ffe8,
      leg: 0x109a82,
      pattern: 'stripes',
      eye: 0x3ff2b4,
      eyeLit: 0xd8fff4,
      eyeWarm: 0x0f9a7a
    }
  },
  {
    key: 'mudspot',
    prefix: 'mudspot-',
    name: 'Mirejewel',
    rank: 3,
    pal: {
      body: 0x6a48c8,
      dark: 0x24124a,
      light: 0xd0b8ff,
      leg: 0x4a2e9c,
      pattern: 'star',
      mark: 0xf2c230,
      eye: 0xb06aff,
      eyeLit: 0xf0dcff,
      eyeWarm: 0x7a3ae0
    }
  },
  {
    key: 'duskback',
    prefix: 'duskback-',
    name: 'Duskstorm',
    rank: 4,
    pal: {
      body: 0x2a3f9a,
      dark: 0x0c1440,
      light: 0x7ab4ff,
      leg: 0x1a2a78,
      pattern: 'waves',
      mark: 0x9fe0ff,
      eye: 0x5ac8ff,
      eyeLit: 0xd8f4ff,
      eyeWarm: 0x2a7aff
    }
  },
  {
    key: 'goldcrown',
    prefix: 'goldcrown-',
    name: 'Swamp Boss',
    rank: 5,
    pal: {
      body: 0xc89a22,
      dark: 0x4a2c08,
      light: 0xfff0a0,
      leg: 0x9a6e14,
      pattern: 'scales',
      mark: 0xffe066,
      crown: true,
      warts: true,
      scar: true,
      eye: 0xffe14a,
      eyeLit: 0xffffff,
      eyeWarm: 0xff7a1a,
      eyeAura: 0xffe066
    }
  }
];

// The skin a name stands for, with the colours the frog used to be picked in
// taken as the skins they are nearest to.
export function skinFor(key) {
  const name = LEGACY[key] || key;
  return SKINS.find((s) => s.key === name) || MORPHS.find((m) => m.key === name) || SKINS[0];
}

// The skin the device has earned furthest, which is what a frog wears when the
// skin saved on it has not been earned.
export function highestSkin(bestRank) {
  return SKINS.reduce((skin, s) => (s.rank <= bestRank ? s : skin), SKINS[0]);
}

// The skin the frog wears: the one saved, if its rank has been reached or it
// is a morph unlocked by an ad, or the best one the device has earned.
export function chosenSkin(bestRank) {
  const saved = skinFor(loadSkinKey());
  if (saved.morph) return morphUnlocked(saved.key) ? saved : highestSkin(bestRank);
  return saved.rank <= bestRank ? saved : highestSkin(bestRank);
}

export function loadSkinKey() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function saveSkinKey(key) {
  try {
    localStorage.setItem(KEY, key);
  } catch {
    // Storage is unavailable: the skin lasts until the page is closed.
  }
}

// The texture key of a skin's still pose, and of one of its frames, so every
// screen draws the frog in the skin its player picked.
export const skinTexture = (key) => `${skinFor(key).prefix}frog`;
export const skinHeroTexture = (key) => `${skinFor(key).prefix}frog-hero`;
export const skinFrame = (key, frame) => `${skinFor(key).prefix}frog-${frame}`;
