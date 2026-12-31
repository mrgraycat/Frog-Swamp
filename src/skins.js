// The frog's skins: one legendary look for each rank, so the frog a player wears
// is a record of how far they have ever got. Every skin is drawn in code like the
// frog always was: a palette, a pattern, a few drawn details and eyes of its own,
// and nothing else. No skin changes a number: the frog is exactly as fast, as
// strong and as hard to kill in one as in another.
//
// The frames are baked under each skin's prefix, so `frog`, `frog-walk-0` and the
// rest are the red-eyed tree frog, and every other skin has its own, such as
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
    name: 'Red-Eye Canopy',
    rank: 0,
    // The red-eyed tree frog of the app icon: lime back with dark leaf-green
    // spots, royal-blue along the inner sides of the limbs like an underside
    // showing through, orange hands and feet, and crimson eyes.
    pal: {
      body: 0x52d21e,
      dark: 0x0d3b2a,
      light: 0xd8ff7a,
      leg: 0x52d21e,
      inner: 0x2563d8,
      digits: 0xff7a16,
      web: 0xf26a12,
      pads: 0xff7a16,
      padHi: 0xffe08a,
      pattern: 'leaf',
      spot: 0x128c27,
      flank: 0xf4e45a,
      accent: 0x2563d8,
      eye: 0xe6300b,
      eyeLit: 0xff8a3a,
      eyeWarm: 0xff9a2e
    }
  },
  {
    key: 'mottled',
    prefix: 'mottled-',
    name: 'Copperwood',
    rank: 1,
    // The Boghopper's copperwood guardian: dark, weathered grain, layered bark
    // armor with bright copper edges, teal verdigris veins and a seedpod crest.
    pal: {
      body: 0x91613d,
      dark: 0x38251b,
      light: 0xd8aa73,
      leg: 0x6a462b,
      pattern: 'copperwood',
      patina: 0x3fc3a5,
      mark: 0xc87839,
      pads: 0x9c6842,
      padHi: 0xe6bd7a,
      accent: 0x53c7a8,
      eye: 0xffb537,
      eyeLit: 0xffe6b0,
      eyeWarm: 0xe06a10
    }
  },
  {
    key: 'reedstripe',
    prefix: 'reedstripe-',
    name: 'Reedjade',
    rank: 2,
    // Polished jade cut in facets, with gold reed inlay and mint glints for the
    // Reedstalker who knows every channel.
    pal: {
      body: 0x17b894,
      dark: 0x05453a,
      light: 0xa8ffe2,
      leg: 0x0e8a72,
      pattern: 'jade',
      mark: 0xe8c34a,
      pads: 0xb8ffe8,
      padHi: 0xffffff,
      digits: 0x5fe6c4,
      accent: 0xe8c34a,
      eye: 0x58ffd0,
      eyeLit: 0xe6fff8,
      eyeWarm: 0x12a486,
      eyeAura: 0x2fffd0
    }
  },
  {
    key: 'mudspot',
    prefix: 'mudspot-',
    name: 'Mirejewel',
    rank: 3,
    // Cut amethyst in facets, gold filigree bands and a gold-set gem crest
    // between the eyes, for the Mudlurker who has come up with a jewel.
    pal: {
      body: 0x7b3fe6,
      dark: 0x2a1152,
      light: 0xe2ccff,
      leg: 0x5128a8,
      pattern: 'amethyst',
      mark: 0xf0cc4a,
      gem: 0x9c5cff,
      pads: 0xf0cc4a,
      padHi: 0xfff2a8,
      digits: 0x9a68ff,
      accent: 0xf0cc4a,
      eye: 0xc88aff,
      eyeLit: 0xf6e6ff,
      eyeWarm: 0x8a3ae8,
      eyeAura: 0xb06aff
    }
  },
  {
    key: 'duskback',
    prefix: 'duskback-',
    name: 'Duskstorm',
    rank: 4,
    // Deep sapphire storm hide with a silver collar, silver lightning down the
    // flanks and diamond glints, for the Swamp Lord of the coming storm.
    pal: {
      body: 0x263fae,
      dark: 0x080f38,
      light: 0x8cc8ff,
      leg: 0x16266e,
      pattern: 'storm',
      metal: 0xd6dfef,
      mark: 0xcfd8e6,
      pads: 0xcfd8e6,
      padHi: 0xffffff,
      digits: 0x4f6ad6,
      accent: 0xd6dfef,
      eye: 0x5ad4ff,
      eyeLit: 0xe6f8ff,
      eyeWarm: 0x2a7aff,
      eyeAura: 0x5ad4ff
    }
  },
  {
    key: 'goldcrown',
    prefix: 'goldcrown-',
    name: 'Swamp Boss',
    rank: 5,
    // The swamp's crown: armored golden scales, ruby studs down the spine, a
    // jewelled gold crown and a royal gold aura for the Swamp Boss.
    pal: {
      body: 0xd4a01e,
      dark: 0x3d2106,
      light: 0xfff2a8,
      leg: 0xa47414,
      pattern: 'goldscale',
      mark: 0xffd94a,
      crown: true,
      royal: true,
      ruby: 0xe6300b,
      emerald: 0x1fd18a,
      sapphire: 0x35b9ff,
      pads: 0xffd94a,
      padHi: 0xfff8cf,
      digits: 0xffe27a,
      accent: 0xe6300b,
      aura: 0xffb43a,
      eye: 0xffe14a,
      eyeLit: 0xffffff,
      eyeWarm: 0xff7a1a,
      eyeAura: 0xffd24a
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
