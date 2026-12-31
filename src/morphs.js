// The frog's morphs: a hundred and fifty colourings it can wear beside the six
// rank skins, each with a number, its own eyes, and — for the last ten — a change
// of shape as well: horns, a halo, wings, a tail, a crown.
//
// They come in fifteen families of ten, numbered in family order, and each family
// carries the tier that gives a morph its stars. The tier is also what the daily
// draw leans on: the commons come first and a legendary feels like an event.
//
// Every morph is cosmetic exactly like a skin: it changes the colours and the
// little extra the frog is drawn with, and nothing else, so the frog is as fast,
// as strong and as hard to kill in one as in another.
//
// The frames are baked under each morph's own prefix, such as
// `morph-ember-frog-walk-0`, and only when the morph is worn or looked at, so a
// hundred and fifty looks cost nothing until they are used.
import { today } from './daily.js';

const KEY = 'frog-swamp-morphs';

// The fifteen families, in number order: the block each one holds, its name, and
// the tier that decides its stars and how early the daily draw reaches it.
export const FAMILIES = [
  { from: 1, to: 10, name: 'Marsh Classics', tier: 'Common', stars: 1, weight: 6 },
  { from: 11, to: 20, name: 'Metal & Ore', tier: 'Uncommon', stars: 2, weight: 4 },
  { from: 21, to: 30, name: 'Gemstones', tier: 'Rare', stars: 3, weight: 3 },
  { from: 31, to: 40, name: 'Neon', tier: 'Epic', stars: 4, weight: 2 },
  { from: 41, to: 50, name: 'Frost & Ice', tier: 'Rare', stars: 3, weight: 3 },
  { from: 51, to: 60, name: 'Fire & Ember', tier: 'Rare', stars: 3, weight: 3 },
  { from: 61, to: 70, name: 'Tropical & Dart', tier: 'Uncommon', stars: 2, weight: 4 },
  { from: 71, to: 80, name: 'Candy & Pastel', tier: 'Epic', stars: 4, weight: 2 },
  { from: 81, to: 90, name: 'Night & Moon', tier: 'Legendary', stars: 5, weight: 1 },
  { from: 91, to: 100, name: 'Space & Nebula', tier: 'Legendary', stars: 5, weight: 1 },
  { from: 101, to: 110, name: 'Retro & Vapor', tier: 'Epic', stars: 4, weight: 2 },
  { from: 111, to: 120, name: 'Cyber & Circuit', tier: 'Epic', stars: 4, weight: 2 },
  { from: 121, to: 130, name: 'Nature & Botanical', tier: 'Rare', stars: 3, weight: 3 },
  { from: 131, to: 140, name: 'Mythic Beasts', tier: 'Legendary', stars: 5, weight: 1 },
  { from: 141, to: 150, name: 'Specials', tier: 'Special', stars: 6, weight: 1 }
];

// Which family a number belongs to.
export function familyOf(no) {
  return FAMILIES.find((f) => no >= f.from && no <= f.to) || FAMILIES[0];
}

// Two colours worked out from a morph's eye, so a morph only has to name its
// iris: the lit top of the eye and the warm shadow under it.
function lighten(hex, k = 0.55) {
  const r = (hex >> 16) & 255;
  const g = (hex >> 8) & 255;
  const b = hex & 255;
  const to = (v) => Math.round(v + (255 - v) * k);
  return (to(r) << 16) | (to(g) << 8) | to(b);
}

function warm(hex, k = 0.35) {
  const r = (hex >> 16) & 255;
  const g = (hex >> 8) & 255;
  const b = hex & 255;
  return (
    (Math.round(r * (1 - k)) << 16) |
    (Math.round(g * (1 - k * 0.75)) << 8) |
    Math.round(b * (1 - k))
  );
}

function shade(hex, k = 0.22) {
  const r = (hex >> 16) & 255;
  const g = (hex >> 8) & 255;
  const b = hex & 255;
  const to = (v) => Math.max(0, Math.round(v * (1 - k)));
  return (to(r) << 16) | (to(g) << 8) | to(b);
}

// How bright a colour reads, so a marking can be picked to stand clear of the
// frog's back rather than disappear into it.
function lum(hex) {
  const r = ((hex >> 16) & 255) / 255;
  const g = ((hex >> 8) & 255) / 255;
  const b = (hex & 255) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// A marking colour for a morph that names none of its own: its glow or its eye
// first when either stands clear of the back, else whichever of its light, its
// dark, or a lit or shaded eye reads furthest from it.
function pickMark(body, dark, light, eye, aura) {
  const base = lum(body);
  for (const c of [aura, eye]) {
    if (c !== undefined && Math.abs(lum(c) - base) >= 0.16) return c;
  }
  let best = 0xffffff;
  let bestD = -1;
  for (const c of [light, dark, lighten(eye, 0.35), warm(eye, 0.25), 0xffffff, 0x101014]) {
    const d = Math.abs(lum(c) - base);
    if (d > bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}

// The trim every Ad Morph wears, by family: the pads on its toes, the web of its
// hind feet, its digits, and the small accent along its flanks. None of it falls
// back to plain body colours, so every morph has sticky toes that read against
// its legs — even the darkest frogs — and a side detail of its own. A morph can
// name any of these colours itself, and a skin, a rival or a boss never reads it.
function familyTrim(no, family, body, dark, light, eye, opts) {
  let pads = opts.pads;
  let padHi = opts.padHi;
  let web = opts.web;
  let digits = opts.digits;
  let flank = opts.flank;
  let flankStyle = opts.flankStyle;
  switch (family.name) {
    case 'Marsh Classics':
      pads = pads ?? 0xe8c878;
      padHi = padHi ?? 0xfff0b0;
      web = web ?? shade(pads, 0.14);
      digits = digits ?? pads;
      flank = flank ?? light;
      flankStyle = flankStyle ?? 'bars';
      break;
    case 'Metal & Ore':
      pads = pads ?? 0xffe08a;
      padHi = padHi ?? 0xffffff;
      web = web ?? shade(pads, 0.3);
      digits = digits ?? shade(pads, 0.15);
      flank = flank ?? light;
      flankStyle = flankStyle ?? 'spots';
      break;
    case 'Gemstones':
      pads = pads ?? light;
      padHi = padHi ?? 0xffffff;
      web = web ?? shade(pads, 0.25);
      digits = digits ?? lighten(shade(body, 0.22), 0.25);
      flank = flank ?? light;
      flankStyle = flankStyle ?? 'scales';
      break;
    case 'Neon':
      pads = pads ?? (opts.aura !== undefined ? opts.aura : eye);
      padHi = padHi ?? 0xffffff;
      web = web ?? shade(pads, 0.3);
      digits = digits ?? body;
      flank = flank ?? pads;
      flankStyle = flankStyle ?? 'glowRim';
      break;
    case 'Frost & Ice':
      pads = pads ?? 0xf0faff;
      padHi = padHi ?? 0xffffff;
      web = web ?? 0xbfe2f5;
      digits = digits ?? 0xa8d8ff;
      flank = flank ?? 0xa8dcff;
      flankStyle = flankStyle ?? 'bars';
      break;
    case 'Fire & Ember':
      pads = pads ?? 0xffb347;
      padHi = padHi ?? 0xfff0a0;
      web = web ?? shade(pads, 0.25);
      digits = digits ?? 0xffcf7a;
      flank = flank ?? (opts.aura !== undefined ? opts.aura : 0xff8a3c);
      flankStyle = flankStyle ?? 'glowRim';
      break;
    case 'Tropical & Dart':
      pads = pads ?? 0xffe066;
      padHi = padHi ?? 0xffffff;
      web = web ?? shade(pads, 0.25);
      digits = digits ?? 0xffd23a;
      flank = flank ?? eye;
      flankStyle = flankStyle ?? 'bars';
      break;
    case 'Candy & Pastel':
      pads = pads ?? 0xfff6fb;
      padHi = padHi ?? 0xffffff;
      web = web ?? 0xf0d0e0;
      digits = digits ?? lighten(eye, 0.45);
      flank = flank ?? light;
      flankStyle = flankStyle ?? 'spots';
      break;
    case 'Night & Moon':
      pads = pads ?? 0xdfe6ff;
      padHi = padHi ?? 0xf4f8ff;
      web = web ?? shade(pads, 0.3);
      digits = digits ?? 0xc8d4ff;
      flank = flank ?? pads;
      flankStyle = flankStyle ?? 'spots';
      break;
    case 'Space & Nebula':
      pads = pads ?? 0xd8f4ff;
      padHi = padHi ?? 0xffffff;
      web = web ?? shade(pads, 0.3);
      digits = digits ?? 0x9fe8ff;
      flank = flank ?? (opts.aura !== undefined ? opts.aura : 0x9fe8ff);
      flankStyle = flankStyle ?? 'glowRim';
      break;
    case 'Retro & Vapor':
      // Hot pink and cyan take turns down the family, so no two neighbours wear
      // the same trim.
      pads = pads ?? (no % 2 ? 0x4ad8ff : 0xff6ad5);
      padHi = padHi ?? 0xffffff;
      web = web ?? shade(pads, 0.3);
      digits = digits ?? shade(pads, 0.12);
      flank = flank ?? (no % 2 ? 0xff6ad5 : 0x4ad8ff);
      flankStyle = flankStyle ?? 'bars';
      break;
    case 'Cyber & Circuit':
      // The neon accent of the morph lights its pads and its circuit edge.
      pads = pads ?? dark;
      padHi = padHi ?? 0xffffff;
      web = web ?? shade(pads, 0.35);
      digits = digits ?? lighten(pads, 0.3);
      flank = flank ?? (opts.aura !== undefined ? opts.aura : dark);
      flankStyle = flankStyle ?? 'glowRim';
      break;
    case 'Nature & Botanical':
      pads = pads ?? 0xc8e88a;
      padHi = padHi ?? 0xf4ffd8;
      web = web ?? 0x6a9a4a;
      digits = digits ?? 0x8ac06a;
      flank = flank ?? 0x9fd07a;
      flankStyle = flankStyle ?? 'bars';
      break;
    case 'Mythic Beasts':
      pads = pads ?? 0xffe08a;
      padHi = padHi ?? 0xfff8d0;
      web = web ?? shade(pads, 0.25);
      digits = digits ?? 0xffd76a;
      flank = flank ?? pads;
      flankStyle = flankStyle ?? 'scales';
      break;
    default:
      pads = pads ?? 0xffe08a;
      padHi = padHi ?? 0xffffff;
      web = web ?? shade(pads, 0.3);
      digits = digits ?? 0xffd76a;
      flank = flank ?? eye;
      flankStyle = flankStyle ?? 'glowRim';
      break;
  }
  return { pads, padHi, web, digits, flank, flankStyle };
}

// The family accessories the Ad Morphs wear (see froggear.js). A whole family
// can carry one shared piece, and each morph names the signature pieces of its
// own in MORPH_GEAR, by its number, so a piece is drawn only on the frog that
// asked for it. A skin, a rival or a boss has no gear at all.
const FAMILY_GEAR = {
  'Frost & Ice': ['frostspeckles'],
  'Candy & Pastel': ['sprinkles'],
  'Cyber & Circuit': ['circuittraces'],
  'Nature & Botanical': ['leafveins']
};

// The signature pieces of each Tier A and Tier B morph, as the Ad Morph spec
// gives them, family by family.
const MORPH_GEAR = {
  // #001–#010 Marsh Classics.
  2: ['reedblades'],
  4: ['mosstufts'],
  5: ['saddle'],
  7: ['brightcrackle'],
  8: ['speckles'],
  9: ['lilypad'],
  10: ['foam'],
  // #011–#020 Metal & Ore.
  11: ['sheen'],
  14: ['rustflakes'],
  16: ['sheen'],
  17: ['glassfacet'],
  20: ['studs'],
  // #021–#030 Gemstones.
  21: ['gemcrest'],
  22: ['gemcrest'],
  25: ['gemcrest'],
  26: ['gemcrest'],
  27: ['opalrim'],
  28: ['silverrim'],
  29: ['bubbleglint'],
  30: ['gemcrest'],
  // #031–#040 Neon.
  36: ['bolts'],
  37: ['bolts'],
  35: ['glowantennae'],
  39: ['glowantennae'],
  40: ['tubes'],
  // #041–#050 Frost & Ice.
  46: ['icicles'],
  47: ['brightcrackle'],
  49: ['aurora'],
  50: ['icecrown'],
  // #051–#060 Fire & Ember.
  53: ['sunrays'],
  55: ['brightcrackle'],
  58: ['flamecrest'],
  59: ['flamecrest'],
  60: ['flamecrest', 'warmaura'],
  // #061–#070 Tropical & Dart.
  62: ['coral'],
  63: ['blossom'],
  65: ['bandrim'],
  66: ['blossom'],
  68: ['featherbars'],
  70: ['lilyblossom'],
  // #071–#080 Candy & Pastel.
  72: ['cherries'],
  75: ['cloudpuffs'],
  76: ['swirl'],
  78: ['bow'],
  79: ['bubbles'],
  80: ['bubbles'],
  // #101–#110 Retro & Vapor.
  101: ['sunset'],
  102: ['grid'],
  103: ['fringe'],
  104: ['pixelhearts'],
  105: ['reels'],
  108: ['grooves'],
  109: ['sunset'],
  110: ['pixelsteps'],
  // #111–#120 Cyber & Circuit.
  112: ['scanlines'],
  115: ['shoulderplates'],
  117: ['glitchblocks'],
  118: ['earfins'],
  119: ['nodelights'],
  120: ['wireoutline'],
  // #121–#130 Nature & Botanical.
  121: ['petalcollar'],
  122: ['ivyleaves'],
  124: ['mushrooms'],
  125: ['traps'],
  127: ['autumnleaves'],
  128: ['sakurablossoms'],
  130: ['torii'],
  // #081–#090 Night & Moon — the dark hours.
  81: ['crescent'],
  82: ['shadowwisps'],
  83: ['fireflies'],
  84: ['moondisc'],
  85: ['sparkles'],
  86: ['twilightveil'],
  87: ['nightshade'],
  88: ['owltufts'],
  89: ['eclipsecorona'],
  90: ['mothdust'],
  // #091–#100 Space & Nebula — the far sky.
  91: ['nebula'],
  92: ['galaxydisc'],
  93: ['comettail'],
  94: ['meteorrocks'],
  95: ['blackhole'],
  96: ['supernovaburst'],
  97: ['pulsarrings'],
  98: ['solarflares'],
  99: ['cosmicdust'],
  100: ['andromedaring'],
  // #131–#140 Mythic Beasts — dragons, koi and stranger things.
  131: ['dragonwings'],
  132: ['koifins', 'koibarbels'],
  133: ['flamewings'],
  134: ['foxfire'],
  135: ['kelpiemane'],
  136: ['wyverntail'],
  137: ['gryphoncrest'],
  138: ['seacrest'],
  139: ['basiliskfrill'],
  140: ['unicornmane'],
  // #141–#150 Specials — the ones that change the frog's shape.
  141: ['batwings'],
  143: ['ghostorbs'],
  144: ['reaperscythe'],
  145: ['golemstones'],
  146: ['alienorbs'],
  147: ['robotcog'],
  148: ['batwings'],
  149: ['mothcirclet'],
  150: ['greenaura', 'runes']
};

// A visual signature and short showcase hook for the approved refresh. These
// designs only change drawn colours, markings and accessories; the morph's key,
// family, rarity, unlock odds and gameplay remain defined by the catalog below.
const MORPH_DESIGNS = {
  1: { signature: 'bog', hook: 'Cream bog-spots · moss seed tuft', body: 0x5e8438, dark: 0x304b20, light: 0xf3e5aa, eye: 0xffb438, extra: 'bogseed', palette: { mark: 0xf7edc0 } },
  2: { signature: 'reed', hook: 'Swept reed crest · racing stripe', body: 0x4f853a, dark: 0x244b2d, light: 0xdaf2b5, eye: 0xffc443, extra: 'reedcrest', palette: { mark: 0xf4e7af } },
  3: { signature: 'mud', hook: 'Cocoa mud splash · pond bubbles', body: 0x79502f, dark: 0x3b2417, light: 0xffd49a, eye: 0xffbd52, palette: { mark: 0xe7a65a } },
  4: { signature: 'moss', hook: 'Jewel moss mantle · tiny caps', body: 0x3f702d, dark: 0x24431d, light: 0xbbe873, eye: 0xf1d46e, extra: 'mosscap', palette: { mark: 0x8fc947 } },
  5: { signature: 'cattail', hook: 'Reed-woven saddle · seed plume', body: 0x89763a, dark: 0x453716, light: 0xf0d47c, eye: 0xffc34d, extra: 'cattailplume', palette: { mark: 0xd5aa43 } },
  6: { signature: 'jello', hook: 'Jello Crown · cherry bubble', name: 'Jello', body: 0x51d9d8, dark: 0x087b8c, light: 0xd8ffff, eye: 0x4e2346, extra: 'jellocrown', palette: { mark: 0xff4b88, accent: 0xf7ec4c } },
  7: { signature: 'clay', hook: 'Glazed terracotta · maker stamp', body: 0xc8794f, dark: 0x693b27, light: 0xffe0b5, eye: 0xd98b3f, palette: { mark: 0xffe9ce } },
  11: { signature: 'goldleaf', hook: 'Foil leaves · white-gold glints', body: 0xd9a917, dark: 0x80580c, light: 0xfff0a0, eye: 0xfff5c8, palette: { mark: 0xfff4bd } },
  12: { signature: 'silverdart', hook: 'Arrow-fast back · blue edge light', body: 0xb8c6d4, dark: 0x53697d, light: 0xf4fbff, eye: 0x76cfff, palette: { mark: 0x67baff } },
  13: { signature: 'copperbronze', hook: 'Hammered copper · teal patina', body: 0xb96938, dark: 0x512b1b, light: 0xf7bd83, eye: 0xffa343, palette: { mark: 0x61cbb0 } },
  14: { signature: 'rust', hook: 'Oxide-red iron · flaked edges', body: 0x963d22, dark: 0x40190f, light: 0xf0a45d, eye: 0xffb47a, palette: { mark: 0xd77336 } },
  15: { signature: 'ironhide', hook: 'Steel slabs · cold rims and rivets', body: 0x505b65, dark: 0x202a32, light: 0xcbdde8, eye: 0xb5dcf0, palette: { mark: 0x9fc2d6 } },
  16: { signature: 'chrome', hook: 'Mirror panels · prismatic glints', body: 0xcbd6e0, dark: 0x171b24, light: 0xffffff, eye: 0x70d5ff, palette: { mark: 0x9ce8ff, aura: 0xb0e8ff } },
  17: { signature: 'obsidian', hook: 'Volcanic glass · magma seams', body: 0x191b23, dark: 0x06080d, light: 0x666d78, eye: 0xff9a38, palette: { mark: 0xff812e } },
  18: { signature: 'brass', hook: 'Brass shoulder collar · warm vents', body: 0xb48c33, dark: 0x594313, light: 0xf5df9e, eye: 0xffdf78, extra: 'brasscannon', palette: { mark: 0x87dfc5 } },
  19: { signature: 'titanium', hook: 'Brushed alloy · anodized streaks', body: 0x63798d, dark: 0x2b3b4c, light: 0xd0e0eb, eye: 0x91d5ff, palette: { mark: 0x6dc8ff } },
  20: { signature: 'bronzeage', hook: 'Sun medallion · crafted bronze armor', body: 0x9e6428, dark: 0x4f3214, light: 0xf2cc76, eye: 0xffd27b, palette: { mark: 0xffd76a } },
  23: { signature: 'jadeleaf', hook: 'Leaf-cut jade · bright spine vein', body: 0x20ad66, dark: 0x07502e, light: 0xa0f3be, eye: 0xd0ffe8, palette: { mark: 0x75ec9d } },
  24: { signature: 'emeraldvein', hook: 'Branching emerald · crystal ridges', body: 0x117b50, dark: 0x073c2c, light: 0x9af0b8, eye: 0x77ffd1, palette: { mark: 0x45ffc1 } },
  31: { signature: 'neonlime', hook: 'Triple hot-lime racing chevrons', body: 0xb6ff32, dark: 0x244c08, light: 0xf4ffae, eye: 0xd8ff61, palette: { mark: 0xeaff45, aura: 0xd0ff6a } },
  32: { signature: 'toxicdrip', hook: 'Acid drips · yellow-green drops', body: 0x73d925, dark: 0x174300, light: 0xd9ff8c, eye: 0xc4ff39, palette: { mark: 0xe8ff32 } },
  33: { signature: 'cobaltwave', hook: 'Cyan lightning waves', body: 0x286eea, dark: 0x0d2059, light: 0xa7d9ff, eye: 0x62baff, palette: { mark: 0x39f3ff, aura: 0x55dfff } },
  34: { signature: 'violetcrest', hook: 'Violet energy crest · lilac stars', body: 0x8d4de8, dark: 0x35136d, light: 0xe5caff, eye: 0xd3a6ff, palette: { mark: 0xf4bfff, aura: 0xb08aff } },
  38: { signature: 'acidyellow', hook: 'Dark-edged acid splashes', body: 0xe8f52b, dark: 0x626d08, light: 0xffffa5, eye: 0xffffff, palette: { mark: 0xf9ff4b, aura: 0xe8ff2f } },
  41: { signature: 'glacier', hook: 'Glacial crevasses · pale ice shelves', body: 0x91ccee, dark: 0x214d79, light: 0xf0fbff, eye: 0x82d4ff, palette: { mark: 0x3d83b5, aura: 0x8ccfff } },
  42: { signature: 'arctic', hook: 'Hex frost plates · snow-white crown', body: 0xd3e2e8, dark: 0x53687a, light: 0xffffff, eye: 0x89cfff, palette: { mark: 0x8cabc3 } },
  43: { signature: 'mint', hook: 'Frost-fern curls · icy white tips', body: 0x78dfbb, dark: 0x205746, light: 0xe2fff3, eye: 0x7affd8, palette: { mark: 0xc4fff1 } },
  44: { signature: 'skyblue', hook: 'Cloud-white sweeps · rain sheen', body: 0x5eb9ed, dark: 0x1c4a79, light: 0xf1fbff, eye: 0x91d9ff, palette: { mark: 0xffffff } },
  45: { signature: 'snowblind', hook: 'Midnight underside · snow crystals', body: 0xe9f3fb, dark: 0x243653, light: 0xffffff, eye: 0x8bcaff, palette: { mark: 0x7192b1 } },
  48: { signature: 'hailstone', hook: 'Raised hail-pips · silver-blue rings', body: 0xb9c9d8, dark: 0x526b80, light: 0xf8fcff, eye: 0x9ed5ff, palette: { mark: 0xe0f3ff } },
  51: { signature: 'emberorange', hook: 'Charred edges · three ember tips', body: 0xe86a28, dark: 0x402014, light: 0xffd08a, eye: 0xffd76a, palette: { mark: 0xff8b2c, aura: 0xff8a3c } },
  52: { signature: 'lavavein', hook: 'Molten rivers under cooled crust', body: 0x382018, dark: 0x100906, light: 0xff8a36, eye: 0xffdf6a, palette: { mark: 0xff6a24, aura: 0xff5a1a, pupil: 'slit' } },
  54: { signature: 'sunsetglow', hook: 'Hot horizon bands · sun flare', body: 0xf17b45, dark: 0x57243f, light: 0xffc9a2, eye: 0xffe08a, palette: { mark: 0xff51a5, aura: 0xff8a4a } },
  56: { signature: 'cinder', hook: 'Soot-black · ember-core craters', body: 0x39383a, dark: 0x151518, light: 0xa6a3a0, eye: 0xffa56a, palette: { mark: 0xff7a28 } },
  57: { signature: 'scorched', hook: 'Ash woodgrain · orange-hot fissures', body: 0x74716a, dark: 0x34312a, light: 0xc4bba8, eye: 0xffc74c, palette: { mark: 0xff7a26 } },
  61: { signature: 'lagoon', hook: 'Aqua waves · pearly fish scales', body: 0x20b9ad, dark: 0x075650, light: 0xb6fff1, eye: 0xffc24a, palette: { mark: 0x78f1e2 } },
  64: { signature: 'kiwi', hook: 'Kiwi cross-section · dark seed dots', body: 0x81c92e, dark: 0x365b12, light: 0xe4f89a, eye: 0xffd273, palette: { mark: 0x222a12 } },
  67: { signature: 'mango', hook: 'Juicy wedges · red blush · seeds', body: 0xf2a526, dark: 0x8b3917, light: 0xffe18a, eye: 0xa83e1f, palette: { mark: 0xe64a37 } },
  69: { signature: 'junglecat', hook: 'Black-gold rosettes · swept tuft', body: 0xc38b28, dark: 0x261d13, light: 0xf6dfa0, eye: 0xa5ed45, extra: 'jungletuft', palette: { mark: 0x241b11, aura: 0x8aff6a, pupil: 'slit' } },
  71: { signature: 'bubblegum', hook: 'Glossy bubble · bubblegum-blue accents', body: 0xf0529b, dark: 0x7c174d, light: 0xffc8ea, eye: 0xffa6d8, palette: { mark: 0x6fdcf2 } },
  73: { signature: 'lemonzest', hook: 'Lemon-slice ring · little leaf crest', body: 0xf3eb28, dark: 0x777000, light: 0xffffb0, eye: 0xfff86a, extra: 'lemonleaf', palette: { mark: 0xfff36b } },
  74: { signature: 'berrypurple', hook: 'Berry-seed freckles · leaf detail', body: 0x60248f, dark: 0x250846, light: 0xc99bfa, eye: 0xe0baff, extra: 'berryleaf', palette: { mark: 0xffd6f1 } },
  77: { signature: 'sherbet', hook: 'Peach-cream swirl · rolled scoop', body: 0xf4a65e, dark: 0xc45a32, light: 0xffefd1, eye: 0xffd249, palette: { mark: 0xff7a38 } },
  87: { signature: 'nightshade', hook: 'Luminous nightshade blooms · leaves', body: 0x21172e, dark: 0x100b1a, light: 0x8460a2, eye: 0xcaff72, palette: { mark: 0xd493ff, pupil: 'slit' } },
  106: { signature: 'miami', hook: 'Neon sunset split · blocky crest', body: 0xf44389, dark: 0x34224d, light: 0xffd6ec, eye: 0x47f5df, extra: 'miamicrest', palette: { mark: 0x41f5df, aura: 0x4affe0 } },
  107: { signature: 'lasertag', hook: 'Laser cross-stripe · target nodes', body: 0x14141b, dark: 0x050609, light: 0x8b9db8, eye: 0x48ffa6, extra: 'laservisor', palette: { mark: 0x39f6ff, aura: 0x2f8aff } },
  113: { signature: 'nanobot', hook: 'Modular panels · red signal nodes', body: 0x828d99, dark: 0x343d49, light: 0xd0d7df, eye: 0xff3a3a, palette: { mark: 0xff4b45 } },
  116: { signature: 'plasma', hook: 'Flowing plasma arcs · energy core', body: 0xf02c9d, dark: 0x29245e, light: 0xffb8e6, eye: 0xffffff, palette: { mark: 0x44eaff, accent: 0xff2fa8, aura: 0xff2fa8 } },
  123: { signature: 'bonsai', hook: 'Swept bonsai canopy · trunk rings', body: 0x483527, dark: 0x211911, light: 0xc4a873, eye: 0xffd020, extra: 'bonsaicanopy', palette: { mark: 0x86bd55 } },
  126: { signature: 'kelp', hook: 'Flowing kelp fronds · bright tips', body: 0x286344, dark: 0x153d32, light: 0xa1d97d, eye: 0xffdf63, palette: { mark: 0x6ccf8d } },
  129: { signature: 'bark', hook: 'Bark plates · tree rings · sap sprout', body: 0x65452a, dark: 0x2d1d13, light: 0xc29a63, eye: 0xffd14a, palette: { mark: 0x77d77c } },
  132: { signature: 'koi', hook: 'Fan tail · orange patches · pectoral fins', palette: { mark: 0xf05a32 } },
  134: { signature: 'kitsune', hook: 'Plush fox brush · twin spirit tails', palette: { mark: 0xffa333 } }
};

// One morph: its number, its key (which is also its save), its name, the colours
// of its body, its marking, its belly and its eyes, the pattern it is drawn in,
// and anything else it carries — a pupil shape, an extra piece of anatomy, a glow
// round the eye, a body drawn see-through, its own pad and flank colours.
function morph(no, key, name, body, dark, light, pattern, eye, opts = {}) {
  const design = MORPH_DESIGNS[no] || {};
  const settings = { ...opts, ...(design.palette || {}) };
  const family = familyOf(no);
  body = design.body !== undefined ? design.body : body;
  dark = design.dark !== undefined ? design.dark : dark;
  light = design.light !== undefined ? design.light : light;
  eye = design.eye !== undefined ? design.eye : eye;
  name = design.name || name;
  const trim = familyTrim(no, family, body, dark, light, eye, settings);
  const pal = {
    body,
    dark,
    light,
    leg: settings.leg !== undefined ? settings.leg : shade(body, 0.22),
    pattern,
    eye,
    eyeLit: lighten(eye),
    eyeWarm: warm(eye),
    pads: trim.pads,
    padHi: trim.padHi,
    web: trim.web,
    digits: trim.digits,
    flank: trim.flank,
    flankStyle: trim.flankStyle
  };
  if (settings.inner !== undefined) pal.inner = settings.inner;
  if (settings.aura !== undefined) pal.eyeAura = settings.aura;
  // The markings of a banded, cracked, dappled, plated, cut, scaled or starred
  // morph carry a colour of their own; named in the morph, or picked to stand
  // clear of its back.
  const marked = ['bands', 'crackle', 'dapple', 'plates', 'gem', 'scales', 'star'];
  if (settings.mark !== undefined) pal.mark = settings.mark;
  else if (marked.includes(pattern)) pal.mark = pickMark(body, dark, light, eye, settings.aura);
  // The lit spine of a morph with an accent of its own takes that colour, so a
  // glowing or rare morph reads as lit from within.
  if (settings.accent !== undefined) pal.accent = settings.accent;
  else if (settings.aura !== undefined) pal.accent = settings.aura;
  // The artwork stays data-driven: each refreshed look names its body signature,
  // short showcase hook and any small silhouette piece in the same design entry.
  if (design.signature) pal.signature = design.signature;
  const extra = settings.extra || design.extra || '';
  if (extra) pal.extra = extra;
  if (settings.alpha !== undefined) pal.alpha = settings.alpha;
  // The pupil is the eye's own too: the art reads it from the colours, so a
  // dragon's eye is slit and a deity's is a star, above the water and under it.
  pal.pupil = settings.pupil || 'round';
  // Marks the frog as an Ad Morph for the drawing: its trim, markings and lit
  // spine are its own and never a skin's, a rival's or a boss's.
  pal.adMorph = true;
  // The family accessories it wears: its family's own shared pieces, then the
  // signature pieces named for its number, then any it names itself.
  const gear = [
    ...(FAMILY_GEAR[family.name] || []),
    ...(MORPH_GEAR[no] || []),
    ...(settings.gear || []),
    ...(design.gear || [])
  ];
  if (gear.length) pal.gear = gear;
  return {
    no,
    key,
    name,
    hook: design.hook || '',
    morph: true,
    prefix: `morph-${key}-`,
    family: family.name,
    tier: family.tier,
    stars: family.stars,
    pupil: settings.pupil || 'round',
    extra,
    alpha: settings.alpha || 1,
    pal
  };
}

export const MORPHS = [
  // #001–#010 Marsh Classics — the swamp's own frogs.
  morph(1, 'bog', 'Bog Standard', 0x4f7a2e, 0x35521f, 0xcfd9a8, 'spots', 0xe3bb44),
  morph(2, 'reed', 'Reed Stripe', 0x5f8b33, 0x2f4a1c, 0xdbe3b0, 'stripes', 0xf0b429),
  morph(3, 'mud', 'Mud Speckle', 0x6b5a2e, 0x3f3418, 0xd8cba0, 'dapple', 0xd98b3a),
  morph(4, 'moss', 'Mossback', 0x456b2a, 0x7fa64a, 0xc9d6a0, 'blotch', 0xe7d27a),
  morph(5, 'cattail', 'Cattail', 0x7a6a35, 0x4a3d1c, 0xe6d9a8, 'bands', 0xf2c14e),
  morph(6, 'olive', 'Croak Olive', 0x6b7a3a, 0x3f4a1e, 0xd6dca6, 'blotch', 0xd6c05a),
  morph(7, 'clay', 'Wet Clay', 0x8a5a3c, 0x5a3820, 0xe8cfa8, 'crackle', 0xc98b3f),
  morph(8, 'algae', 'Pond Algae', 0x35553f, 0x6f8f5a, 0xb8cfa8, 'blotch', 0xa8e0c0, {
    aura: 0x7ad8b8
  }),
  morph(9, 'lilypad', 'Lily Pad', 0x4e8f4a, 0x2f6b3c, 0xe2efc0, 'rosette', 0xb8e986, {
    aura: 0x9fe07a
  }),
  morph(10, 'seafoam', 'Seafoam', 0x5cd8a0, 0x0f5236, 0xc8ffe4, 'blotch', 0x8af0c8, {
    aura: 0x8af0c8
  }),

  // #011–#020 Metal & Ore — polished, cast and rusting.
  morph(11, 'goldleaf', 'Gold Leaf', 0xd4a017, 0x8a6410, 0xffe9a8, 'plates', 0xfff0b0, {
    aura: 0xffe08a,
    pads: 0xffe08a
  }),
  morph(12, 'silver', 'Silver Dart', 0xc8ccd4, 0x8a909c, 0xf2f5fa, 'plates', 0x9fd8ff, {
    pads: 0xf2f5fa
  }),
  morph(13, 'copper', 'Copper bronze', 0xc87838, 0x5a2c0c, 0xf2c088, 'plates', 0xff9c22, {
    pads: 0xf2c088
  }),
  morph(14, 'rust', 'Rust', 0x9c4a1c, 0x3a1404, 0xe0a060, 'plates', 0xffb27a, {
    pads: 0xd08a4a
  }),
  morph(15, 'iron', 'Iron Hide', 0x5a6068, 0x353a42, 0xa8b0b8, 'plates', 0xcfd8e0, {
    pads: 0xa8b0b8
  }),
  morph(16, 'chrome', 'Chrome', 0xdfe6ee, 0x9aa6b4, 0xffffff, 'plates', 0x7ad0ff, {
    aura: 0xb0e8ff,
    pads: 0xf2f5fa
  }),
  morph(17, 'obsidian', 'Obsidian', 0x1d2027, 0x0c0e12, 0x3a4048, 'plates', 0xff9a3c, {
    pads: 0xa8b0b8
  }),
  morph(18, 'brass', 'Brass Cannon', 0xb8923a, 0x7a5f1c, 0xe8d29a, 'plates', 0xffe08a, {
    pads: 0xffe08a
  }),
  morph(19, 'titanium', 'Titanium', 0x7c8794, 0x4a545f, 0xc2ccd6, 'plates', 0xb0e0ff, {
    pads: 0xf2f5fa
  }),
  morph(20, 'bronze', 'Bronze Age', 0xa86b32, 0x6b3f18, 0xe8c79a, 'plates', 0xffcf7a, {
    pads: 0xf2c088
  }),

  // #021–#030 Gemstones — cut, polished and lit from within.
  morph(21, 'ruby', 'Ruby red', 0xe83038, 0x6a0c14, 0xff9aa0, 'gem', 0xff6a8a),
  morph(22, 'amethyst', 'Amethyst', 0xc06ae0, 0x4a1c6a, 0xf0c4ff, 'gem', 0xe0a8ff),
  morph(23, 'jade', 'Jade', 0x2ac878, 0x064a28, 0x9affcc, 'gem', 0xd0ffe8),
  morph(24, 'emerald', 'Emerald Vein', 0x1f8a5a, 0x0e5a38, 0xa8f0c8, 'gem', 0x7cffcf),
  morph(25, 'sapphire', 'Sapphire Blue', 0x1f4aa8, 0x102a6b, 0xa8c0ff, 'gem', 0x8ab4ff),
  morph(26, 'topaz', 'Topaz', 0xe0a020, 0xa86a10, 0xffe0a0, 'gem', 0xffd76a, {
    aura: 0xffe08a
  }),
  morph(27, 'opal', 'Opal', 0xe8e0f0, 0xb0a8c8, 0xffffff, 'gem', 0xffd0f0, {
    aura: 0xffe0ff
  }),
  morph(28, 'onyx', 'Onyx', 0x14161c, 0x080a0e, 0x2a2e38, 'gem', 0xcfcfd8, {
    pads: 0xcfd8e6,
    padHi: 0xffffff,
    digits: 0xcfd8e6,
    mark: 0xd0d8e8
  }),
  morph(29, 'amber', 'Amber', 0xe0a020, 0x6a4000, 0xffe08a, 'gem', 0xffc24e),
  morph(30, 'garnet', 'Garnet', 0x8a1f2a, 0x5a0e18, 0xe0a0a8, 'gem', 0xff8a6a, {
    mark: 0xffc0b0
  }),

  // #031–#040 Neon — the loud ones.
  morph(31, 'neon', 'Neon lime', 0xb6ff3a, 0x2f6a00, 0xf0ffb0, 'chevron', 0xcfff6a, {
    aura: 0xd0ff6a,
    mark: 0xd0ff6a
  }),
  morph(32, 'toxic', 'Toxic green', 0x7be02a, 0x1f5a00, 0xd8ff9a, 'chevron', 0xa8ff3c, {
    aura: 0x9aff6a
  }),
  morph(33, 'cobalt', 'Cobalt blue', 0x3a7bff, 0x10206a, 0x9cc4ff, 'blotch', 0x6aa8ff, {
    aura: 0x6aa8ff
  }),
  morph(34, 'violet', 'Violet dusk', 0x9a5cff, 0x3a1a8a, 0xdcbcff, 'chevron', 0xc79cff, {
    aura: 0xb08aff
  }),
  morph(35, 'cyberpink', 'Cyber Pink', 0xff2fa8, 0xa80e6b, 0xffb0e0, 'glow', 0xff8ad0, {
    aura: 0xff2fa8
  }),
  morph(36, 'electric', 'Electric Blue', 0x2f9aff, 0x0e5aa8, 0xb0dcff, 'chevron', 0x8affff, {
    aura: 0x2fd0ff
  }),
  morph(37, 'laserred', 'Laser Red', 0xff3a2f, 0xa80e0e, 0xffb0a8, 'stripes', 0xffd76a, {
    aura: 0xff5a4a
  }),
  morph(38, 'acid', 'Acid Yellow', 0xe8ff2f, 0xa8c80e, 0xf8ffb0, 'spots', 0xffffff, {
    aura: 0xe8ff2f
  }),
  morph(39, 'magenta', 'Hot Magenta', 0xff2fd0, 0xa80e8a, 0xffb0f0, 'glow', 0xffc0ff, {
    aura: 0xff2fd0
  }),
  morph(40, 'glowstick', 'Glow Stick', 0x2fffe0, 0x0ea89a, 0xb0fff8, 'glow', 0xffffff, {
    aura: 0x2fffe0
  }),

  // #041–#050 Frost & Ice — cold light.
  morph(41, 'glacier', 'Glacier ice', 0xa8d8ff, 0x28507a, 0xf0faff, 'stripes', 0x8ad8ff, {
    aura: 0xa8d8ff
  }),
  morph(42, 'arctic', 'Arctic white', 0xd8e8f0, 0x4a6070, 0xffffff, 'spots', 0x9fd0ff, {
    pads: 0x8ac4e8
  }),
  morph(43, 'mint', 'Frost mint', 0x8cf0c8, 0x1f6a52, 0xe0fff2, 'spots', 0x7affd8),
  morph(44, 'sky', 'Sky blue', 0x6ac8ff, 0x1a4a7a, 0xceeaff, 'blotch', 0x8acfff),
  morph(45, 'snowblind', 'Snowblind', 0xf0f8ff, 0xc0d0e0, 0xffffff, 'dapple', 0x9fd0ff, {
    pads: 0x8ac4e8
  }),
  morph(46, 'icicle', 'Icicle', 0x9fd8f0, 0x6aa8c8, 0xe8f8ff, 'bands', 0xc0f0ff),
  morph(47, 'permafrost', 'Permafrost', 0x8ab0c0, 0x5a7a8a, 0xd8e8f0, 'crackle', 0xa0e0ff),
  morph(48, 'hailstone', 'Hailstone', 0xd0dce8, 0x98a8b8, 0xf8fbff, 'dapple', 0xb0d8ff),
  morph(49, 'aurora', 'Aurora', 0x2f8a8a, 0x4fffcf, 0xb0fff0, 'waves', 0xffd0ff, {
    aura: 0x7affd0
  }),
  morph(50, 'blueice', 'Blue Ice', 0x3f8ad0, 0x1f5a9a, 0xb0d8ff, 'chevron', 0xffffff, {
    aura: 0x6ac8ff
  }),

  // #051–#060 Fire & Ember — heat, soot and gold.
  morph(51, 'ember', 'Ember orange', 0xff7a2a, 0x7a2a08, 0xffd08a, 'stripes', 0xffd76a, {
    aura: 0xff8a3c
  }),
  morph(52, 'lava', 'Lava vein', 0x4a1c14, 0x140604, 0xff7a2a, 'chevron', 0xffe08a, {
    aura: 0xff5a1a,
    pupil: 'slit'
  }),
  morph(53, 'sunburst', 'Sunburst yellow', 0xffcf2a, 0x8a6200, 0xfff2a8, 'stripes', 0xfff0a0, {
    aura: 0xffcf2a
  }),
  morph(54, 'sunset', 'Sunset glow', 0xff8a4a, 0x6a2040, 0xffd8a0, 'chevron', 0xffe08a, {
    aura: 0xff8a4a
  }),
  morph(55, 'magma', 'Magma', 0xa8240e, 0xff7a1a, 0xffa060, 'crackle', 0xffe08a, {
    aura: 0xff7a1a
  }),
  morph(56, 'cinder', 'Cinder', 0x7a3a2a, 0x4a2018, 0xc08a70, 'dapple', 0xffb27a),
  morph(57, 'scorched', 'Scorched', 0x6a4a2a, 0x3a2814, 0xa88a6a, 'crackle', 0xffcf3c),
  morph(58, 'bonfire', 'Bonfire', 0xe06a1a, 0xa83a0e, 0xffcf7a, 'stripes', 0xfff0a0, {
    aura: 0xff8a3c
  }),
  morph(59, 'molten', 'Molten Gold', 0xe8b02a, 0xa86a0e, 0xffe9a8, 'glow', 0xffffff, {
    aura: 0xffd020
  }),
  morph(60, 'inferno', 'Inferno', 0xd02010, 0x8a0e08, 0xff8a6a, 'glow', 0xffe0a0, {
    aura: 0xff3a1a
  }),

  // #061–#070 Tropical & Dart — reef and rainforest.
  morph(61, 'teal', 'Lagoon teal', 0x1fc8b0, 0x065a50, 0x98f2e2, 'blotch', 0x8afff0),
  morph(62, 'coral', 'Coral reef', 0xff7a68, 0x8a2a22, 0xffc4b8, 'stripes', 0x2fd0ff, {
    pads: 0xffe0c8,
    inner: 0xffe0c8
  }),
  morph(63, 'orchid', 'Orchid', 0xd85ae0, 0x5a1466, 0xf6b8ff, 'stripes', 0xffa8ff),
  morph(64, 'kiwi', 'Kiwi green', 0x9ac82a, 0x3a5a00, 0xdcf28a, 'blotch', 0xffe08a),
  morph(65, 'dart', 'Poison Dart', 0x1a1a2a, 0x2fd0ff, 0x2a6aff, 'bands', 0xff3a6a, {
    pads: 0xff8a2a,
    padHi: 0xffe0b0,
    inner: 0x2fd0ff
  }),
  morph(66, 'strawberry', 'Strawberry', 0xd0203a, 0xffffff, 0xffd0d8, 'dapple', 0xffe08a),
  morph(67, 'mango', 'Mango', 0xff8a1a, 0xd04a0e, 0xffd0a0, 'bands', 0xb04a0e),
  morph(68, 'parrot', 'Parrot', 0x1ac07a, 0xffd020, 0xfff0a0, 'spots', 0xff5a3c, {
    aura: 0xffd020,
    pads: 0xffd020,
    inner: 0xffd020
  }),
  morph(69, 'junglecat', 'Jungle Cat', 0xc08a2a, 0x2a2214, 0xf0dca8, 'rosette', 0x8aff6a, {
    aura: 0x8aff6a,
    pupil: 'slit'
  }),
  morph(70, 'riverfrog', 'River Frog', 0x2a7a8a, 0x7ad0d8, 0xb0e8f0, 'blotch', 0xffd020, {
    aura: 0xffd020
  }),

  // #071–#080 Candy & Pastel — soft, sweet, bright.
  morph(71, 'bubblegum', 'Bubblegum pink', 0xff6fb0, 0x8a1a52, 0xffc8e4, 'spots', 0xff9ad0),
  morph(72, 'cherry', 'Cherry red', 0xff3a6a, 0x7a0a28, 0xff9ab4, 'spots', 0xffb0c8),
  morph(73, 'lemon', 'Lemon zest', 0xf2f03a, 0x7a7a00, 0xffffb0, 'spots', 0xffff6a),
  morph(74, 'berry', 'Berry purple', 0x7a3ac8, 0x280a5a, 0xc8a0ff, 'spots', 0xc79cff),
  morph(75, 'cottoncandy', 'Cotton Candy', 0xffc2e2, 0xe07ab0, 0xfff0f8, 'stripes', 0x8ad8ff),
  morph(76, 'peppermint', 'Peppermint', 0xf0fff8, 0xff5a7a, 0xffffff, 'stripes', 0xff8aa8, {
    mark: 0xff4f74
  }),
  morph(77, 'sherbet', 'Sherbet', 0xffc27a, 0xf07a3a, 0xffe8c0, 'bands', 0xffd020),
  morph(78, 'marshmallow', 'Marshmallow', 0xf8f0e8, 0xb0a0a0, 0xffffff, 'dapple', 0xffc2e2, {
    aura: 0xffc2e2
  }),
  morph(79, 'grapesoda', 'Grape Soda', 0xa05ad8, 0x5a1a8a, 0xe0c0ff, 'chevron', 0xffd020, {
    aura: 0xffd020
  }),
  morph(80, 'blueraspberry', 'Blue Raspberry', 0x5ac8ff, 0x2f6ab0, 0xc8e8ff, 'stripes', 0xff5aa0, {
    aura: 0xff5aa0
  }),

  // #081–#090 Night & Moon — the dark hours.
  morph(81, 'midnight', 'Midnight indigo', 0x2a2f6a, 0x0a0c2a, 0x8a94e0, 'chevron', 0xa8b0ff, {
    aura: 0x8a94e0
  }),
  morph(82, 'shadow', 'Shadow', 0x1c1c2a, 0x08080c, 0x8a8aa8, 'chevron', 0xff3a3a, {
    mark: 0x9a9ac0
  }),
  morph(83, 'firefly', 'Firefly glow', 0x3a5a2a, 0x1a2a10, 0xf2ff9a, 'spots', 0xe0ff3c, {
    aura: 0xf2ff9a,
    pads: 0xf2ff9a
  }),
  morph(84, 'moonlit', 'Moonlit', 0xb0c0e0, 0x7a8ab8, 0xe8f0ff, 'glow', 0xfff8c0, {
    aura: 0xe8f0ff
  }),
  morph(85, 'starlight', 'Starlight', 0x20284a, 0xffffff, 0x3a4a7a, 'star', 0xffe08a, {
    aura: 0xfff0b0,
    mark: 0xffe08a,
    pupil: 'star'
  }),
  morph(86, 'twilight', 'Twilight', 0x4a3a7a, 0x2a1e4a, 0x8a7ab8, 'blotch', 0xffd0f0),
  morph(87, 'nightshade', 'Nightshade', 0x2a1a3a, 0x7a3aa8, 0x4a2e5a, 'spots', 0xc0ff6a, {
    pupil: 'slit'
  }),
  morph(88, 'owl', 'Owl', 0x6a5a4a, 0xd0c0a0, 0xe8dcc0, 'rosette', 0xffe08a),
  morph(89, 'eclipse', 'Eclipse', 0x101018, 0xffb01a, 0x2a2a36, 'glow', 0xffd76a, {
    aura: 0xffb01a
  }),
  morph(90, 'lunarmoth', 'Lunar Moth', 0xd8d0c0, 0xa89a80, 0xf8f0e0, 'chevron', 0x7a6a4a, {
    extra: 'moth'
  }),

  // #091–#100 Space & Nebula — the far sky.
  morph(91, 'nebula', 'Nebula', 0x3a1a6a, 0xff2fa8, 0x6a4a9a, 'glow', 0x00f0ff, {
    aura: 0xff2fa8
  }),
  morph(92, 'galaxy', 'Galaxy', 0x1a1030, 0xa06aff, 0x2a2050, 'star', 0xffd0ff, {
    aura: 0xa06aff,
    mark: 0xffd0ff,
    pupil: 'star'
  }),
  morph(93, 'comet', 'Comet', 0x4a6aff, 0xc0e0ff, 0xa0c0ff, 'chevron', 0xffffff, {
    aura: 0x8acfff
  }),
  morph(94, 'meteor', 'Meteor', 0x6a3a2a, 0xffb01a, 0xa86a4a, 'crackle', 0xffdf6a, {
    aura: 0xffb01a
  }),
  morph(95, 'blackhole', 'Black Hole', 0x06060a, 0x2fa8ff, 0x14141c, 'glow', 0xffffff, {
    aura: 0x2fa8ff,
    mark: 0x9fe8ff
  }),
  morph(96, 'supernova', 'Supernova', 0xfff0d0, 0xff5a1a, 0xffffff, 'glow', 0xff8a3c, {
    aura: 0xff8a3c,
    mark: 0xff6a2a,
    pupil: 'star'
  }),
  morph(97, 'pulsar', 'Pulsar', 0x2a1a4a, 0x7affff, 0x4a3a7a, 'bands', 0x7affff, {
    aura: 0x7affff
  }),
  morph(98, 'solarwind', 'Solar Wind', 0xffcf6a, 0xff8a3c, 0xfff0c0, 'stripes', 0xff5a1a, {
    aura: 0xffcf6a
  }),
  morph(99, 'cosmicdust', 'Cosmic Dust', 0x8a7a9a, 0xd0c0e0, 0xd8d0e8, 'star', 0xa0e0ff),
  morph(100, 'andromeda', 'Andromeda', 0x4a1a8a, 0xff8ad0, 0x7a4ab8, 'glow', 0xffffff, {
    aura: 0xff8ad0
  }),

  // #101–#110 Retro & Vapor — screens, tape and neon nights.
  morph(101, 'vaporwave', 'Vaporwave', 0xff6ad5, 0x4ad8ff, 0xffd0f0, 'bands', 0x4ad8ff, {
    aura: 0xff6ad5
  }),
  morph(102, 'sunsetgrid', 'Sunset Grid', 0xff8a4a, 0x6a2a8a, 0xffd0a0, 'bands', 0xffdf6a),
  morph(103, 'vhs', 'VHS', 0x6a7a8a, 0xff3a6a, 0xa8b8c8, 'bands', 0xff3a6a, {
    mark: 0xffe14a
  }),
  morph(104, 'arcade', 'Arcade', 0x2a1a4a, 0x2fffd0, 0x4a3a7a, 'spots', 0x2fffd0, {
    aura: 0x2fffd0
  }),
  morph(105, 'cassette', 'Cassette', 0xd8c090, 0x2a2a2e, 0xf0e0b8, 'bands', 0xff8a3c),
  morph(106, 'miami', 'Miami', 0xff4a8a, 0x4affe0, 0xffd0e0, 'stripes', 0x4affe0, {
    aura: 0x4affe0
  }),
  morph(107, 'lasertag', 'Laser Tag', 0x14141a, 0x2f8aff, 0x2a2a36, 'chevron', 0x2fffa0, {
    aura: 0x2f8aff
  }),
  morph(108, 'vinyl', 'Vinyl', 0x141418, 0xc0c0c8, 0x2a2a32, 'bands', 0xff3a8a, {
    pupil: 'ring'
  }),
  morph(109, 'chromesunset', 'Chrome Sunset', 0xff9a5a, 0xa05ad0, 0xffd8b0, 'bands', 0xffe08a, {
    aura: 0xff9a5a
  }),
  morph(110, 'pixel', 'Pixel', 0x2a6a4a, 0xc0ff8a, 0xa0e0b0, 'spots', 0xffffff),

  // #111–#120 Cyber & Circuit — built, wired and lit.
  morph(111, 'circuit', 'Circuit', 0x1a3a2a, 0x4affa0, 0x2a5a3a, 'crackle', 0x4affa0, {
    aura: 0x4affa0
  }),
  morph(112, 'hologram', 'Hologram', 0x4ad0ff, 0xb0f0ff, 0xa0e8ff, 'chevron', 0xffffff, {
    aura: 0x4ad0ff,
    alpha: 0.75,
    pupil: 'ring'
  }),
  morph(113, 'nanobot', 'Nanobot', 0x8a95a0, 0xff3a3a, 0xc0c8d0, 'dapple', 0xff3a3a),
  morph(114, 'datarain', 'Data Rain', 0x0a1a12, 0x3aff6a, 0x143a22, 'bands', 0x3aff6a, {
    aura: 0x3aff6a
  }),
  morph(115, 'mecha', 'Mecha', 0x6a7480, 0xff5a1a, 0xa0aab4, 'chevron', 0xff3a2a, {
    pupil: 'ring',
    mark: 0xffd23a
  }),
  morph(116, 'plasma', 'Plasma', 0xff2fa8, 0x2f6aff, 0xffb0d8, 'crackle', 0xffffff, {
    aura: 0xff2fa8
  }),
  morph(117, 'glitch', 'Glitch', 0x20202a, 0xff2f6a, 0x3a3a48, 'bands', 0xff2f6a),
  morph(118, 'cyberhound', 'Cyber Hound', 0x2a2a3a, 0xff8a2f, 0x4a4a5a, 'stripes', 0xff8a2f, {
    aura: 0xff8a2f,
    pupil: 'slit'
  }),
  morph(119, 'mainframe', 'Mainframe', 0x141c2a, 0x2f6aff, 0x1e2a3a, 'bands', 0x2f6aff, {
    aura: 0x2f6aff,
    pupil: 'ring'
  }),
  morph(120, 'wireframe', 'Neon Wireframe', 0x101018, 0x7affcf, 0x1a1a24, 'crackle', 0x7affcf, {
    aura: 0x7affcf,
    mark: 0x7affcf
  }),

  // #121–#130 Nature & Botanical — grown, not painted.
  morph(121, 'lotus', 'Lotus', 0xf0c0d0, 0xffffff, 0xfff0f4, 'rosette', 0xff8ab0),
  morph(122, 'poisonivy', 'Poison Ivy', 0x2a6a2a, 0x8aff3c, 0x4a8a3a, 'crackle', 0xd0ff3c),
  morph(123, 'bonsai', 'Bonsai', 0x4a3a2a, 0x8ab06a, 0xc0b090, 'blotch', 0xffd020),
  morph(124, 'fungal', 'Fungal', 0xa05a2a, 0xff8a3a, 0xe0b090, 'spots', 0xc0ff3c),
  morph(125, 'venus', 'Venus Flytrap', 0x4a8a2a, 0xc02a3a, 0x8ac06a, 'spots', 0xff3a5a),
  morph(126, 'kelp', 'Kelp', 0x3a6a3a, 0x7ac06a, 0xa0c890, 'waves', 0xffd76a),
  morph(127, 'autumn', 'Autumn Leaf', 0xc05a1a, 0xffb01a, 0xf0c08a, 'spots', 0xffdf6a),
  morph(128, 'sakura', 'Sakura', 0xf0a8c0, 0xffffff, 0xffe0ea, 'dapple', 0xa05a8a, {
    aura: 0xffb0d0
  }),
  morph(129, 'bark', 'Bark', 0x6a4a2a, 0x3a2814, 0xa8855a, 'crackle', 0xc0ff3c, {
    aura: 0xc0ff3c
  }),
  morph(130, 'mosstemple', 'Moss Temple', 0x4a6a3a, 0x8a8a6a, 0xc0c8a0, 'dapple', 0xffe08a, {
    aura: 0xffe08a
  }),

  // #131–#140 Mythic Beasts — dragons, koi and stranger things.
  morph(131, 'dragonscale', 'Dragon Scale', 0x1a5a3a, 0xd0a82a, 0xc0e0a8, 'scales', 0xffb01a, {
    pupil: 'slit',
    extra: 'dragon',
    aura: 0xffb01a
  }),
  morph(132, 'koi', 'Koi', 0xf8f0e8, 0xff5a2a, 0xffffff, 'scales', 0x2a2a2a, {
    pads: 0xff7a3a,
    mark: 0xff5a2a
  }),
  morph(133, 'phoenix', 'Phoenix', 0xff7a1a, 0xffd020, 0xffd8a0, 'stripes', 0xfff0a0, {
    extra: 'phoenix',
    aura: 0xff8a3c
  }),
  morph(134, 'kitsune', 'Kitsune', 0xf0e8d8, 0xff8a2a, 0xfff8f0, 'chevron', 0xffb01a, {
    pupil: 'slit',
    extra: 'kitsune'
  }),
  morph(135, 'kelpie', 'Kelpie', 0x2a6a6a, 0xb0f0e8, 0xa0d8d0, 'waves', 0xc0ffff, {
    pads: 0xa0f0e0
  }),
  morph(136, 'wyvern', 'Wyvern', 0x4a2a6a, 0xc0a0ff, 0x8a6aa8, 'rosette', 0xd0ff6a, {
    pupil: 'slit',
    extra: 'wyvern'
  }),
  morph(137, 'gryphon', 'Gryphon', 0xc8a05a, 0xffffff, 0xf0dca8, 'dapple', 0xffb01a, {
    extra: 'gryphon'
  }),
  morph(138, 'leviathan', 'Leviathan', 0x0e3a5a, 0x7ad0ff, 0x1a5a7a, 'chevron', 0xa0ffff, {
    extra: 'leviathan',
    aura: 0x7ad0ff
  }),
  morph(139, 'basilisk', 'Basilisk', 0x2a3a1a, 0x8aa02a, 0x6a7a4a, 'scales', 0xc0ff3c, {
    pupil: 'slit',
    extra: 'basilisk',
    mark: 0xc0ff3c
  }),
  morph(140, 'unicorn', 'Unicorn', 0xf8f4ff, 0xffb0e0, 0xffffff, 'glow', 0xff8ad0, {
    extra: 'unicorn',
    aura: 0xffb0e0,
    mark: 0xff7ac0
  }),

  // #141–#150 Specials — the ones that change the frog's shape.
  morph(141, 'demon', 'Demon', 0x2a0e10, 0x8a0e18, 0x4a1a1a, 'glow', 0xff2a2a, {
    pupil: 'slit',
    extra: 'demon',
    aura: 0xff2a2a,
    mark: 0xff5a3c,
    pads: 0xff5a3c,
    padHi: 0xffd0b0,
    digits: 0xff8a5a,
    flank: 0xff5a3c,
    flankStyle: 'glowRim'
  }),
  morph(142, 'angel', 'Angel', 0xf8f4e0, 0xffe08a, 0xffffff, 'glow', 0xffe08a, {
    extra: 'angel',
    aura: 0xffe08a,
    mark: 0xffb02e,
    pads: 0xffe08a,
    flank: 0xffe08a,
    flankStyle: 'glowRim'
  }),
  morph(143, 'ghost', 'Ghost', 0xd8e8f0, 0xffffff, 0xffffff, 'glow', 0x8ad8ff, {
    extra: 'ghost',
    aura: 0x8ad8ff,
    alpha: 0.6,
    mark: 0x8ad8ff,
    pads: 0xcfe8ff,
    digits: 0xa8d8f0,
    flank: 0x8ad8ff,
    flankStyle: 'glowRim'
  }),
  morph(144, 'reaper', 'Reaper', 0x14161a, 0xd0d0d0, 0x2a2e34, 'bands', 0xff3a3a, {
    extra: 'reaper',
    aura: 0xff3a3a,
    mark: 0xff5a5a,
    pads: 0xe8e2d0,
    padHi: 0xffffff,
    digits: 0xd0c8b0,
    flank: 0xd0d0d0,
    flankStyle: 'bars'
  }),
  morph(145, 'golem', 'Golem', 0x6a5a48, 0xc0a878, 0x8a7a62, 'crackle', 0xffb01a, {
    extra: 'golem',
    aura: 0xffb01a,
    pads: 0xc0a878,
    padHi: 0xffe8c0,
    digits: 0xa88a5a,
    flank: 0xc0a878,
    flankStyle: 'spots'
  }),
  morph(146, 'alien', 'Alien', 0x4aff8a, 0x202a2a, 0xa8ffc8, 'dapple', 0x101010, {
    pupil: 'wide',
    extra: 'alien',
    pads: 0x4aff8a,
    padHi: 0xd0ffe0,
    digits: 0x4aff8a,
    flank: 0x4aff8a,
    flankStyle: 'glowRim'
  }),
  morph(147, 'robot', 'Robot', 0xb0b8c0, 0x5a6068, 0xe0e6ea, 'chevron', 0xff3a3a, {
    pupil: 'ring',
    extra: 'robot',
    pads: 0xcfd8e0,
    padHi: 0xffffff,
    digits: 0x9aa4b0,
    flank: 0xff3a3a,
    flankStyle: 'glowRim'
  }),
  morph(148, 'vampire', 'Vampire', 0x3a1420, 0xd0203a, 0x6a2a3a, 'glow', 0xff2a4a, {
    pupil: 'slit',
    extra: 'vampire',
    aura: 0xff2a4a,
    mark: 0xd0203a,
    pads: 0xe05060,
    padHi: 0xffc0c8,
    digits: 0xd0203a,
    flank: 0xff2a4a,
    flankStyle: 'glowRim'
  }),
  morph(149, 'mothking', 'Moth King', 0xd8ccb0, 0x8a7a5a, 0xf0e8d0, 'rosette', 0xffe08a, {
    extra: 'mothking',
    pads: 0xffe08a,
    padHi: 0xffffff,
    flank: 0xffe08a,
    flankStyle: 'scales'
  }),
  morph(150, 'deity', 'Swamp Deity', 0x0e1a14, 0x4affa0, 0x2a3a2a, 'glow', 0xffffff, {
    pupil: 'star',
    extra: 'deity',
    aura: 0xffe08a,
    mark: 0xffe08a,
    pads: 0xffe08a,
    padHi: 0xfff8d0,
    flank: 0xffe08a,
    flankStyle: 'glowRim'
  })
];

// The morph a number belongs to, for the page's header and the reveal card.
export function morphByNo(no) {
  return MORPHS.find((m) => m.no === no) || null;
}

// "No. 087", as every morph is named on the page and on the reveal card.
export function morphNumber(morph) {
  return `No. ${String(morph.no).padStart(3, '0')}`;
}

// What the device has unlocked, and the day its ad unlock was last taken: one
// new morph a day by ad, and nothing more until the day turns over. `done` is
// the size of the collection when it was last celebrated as complete, so the
// app knows a full set has been congratulated and a later update that adds more
// morphs starts the offers and the celebration afresh.
function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
    return {
      unlocked: Array.isArray(saved.unlocked)
        ? saved.unlocked.filter((k) => MORPHS.some((m) => m.key === k))
        : [],
      day: Number(saved.day) || 0,
      done: Number(saved.done) || 0
    };
  } catch {
    return { unlocked: [], day: 0, done: 0 };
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

// How many of the hundred and fifty the device has, for the page's counter.
export function unlockedCount() {
  return read().unlocked.length;
}

// True once the day's ad has unlocked a morph: no second one until tomorrow.
export function dailyAdUsed() {
  return read().day === today();
}

// The daily unlockable morph is still on offer: a morph is locked and today's
// ad has not been watched yet. Which one the ad unlocks is not decided until it
// is watched, when one of the locked morphs is drawn at random.
export function dailyOffer() {
  const data = read();
  if (data.day === today()) return false;
  return MORPHS.some((m) => !data.unlocked.includes(m.key));
}

// The gift a long run earns: a run that reaches the bullfrog's fiftieth level or
// beyond offers one more morph by ad when it ends. It is separate from the daily
// draw, so a good run never takes the day's morph away.
export const GIFT_LEVEL = 50;

export function giftOffer(level) {
  if (!(level >= GIFT_LEVEL)) return false;
  return MORPHS.some((m) => !read().unlocked.includes(m.key));
}

// One of the locked morphs, drawn at random — never one already owned, so an ad
// never pays out a duplicate — and leaning towards the earlier, commoner families
// so the collection fills from the familiar outward.
function drawLocked() {
  const data = read();
  const locked = MORPHS.filter((m) => !data.unlocked.includes(m.key));
  if (!locked.length) return null;
  const pool = [];
  for (const m of locked) {
    const weight = familyOf(m.no).weight || 1;
    for (let i = 0; i < weight; i++) pool.push(m);
  }
  return pool[Math.floor(Math.random() * pool.length)] || locked[0];
}

// Today's ad has been watched: one of the morphs still locked is unlocked, with
// no other ad unlock before tomorrow. Returns the morph unlocked, or null.
export function unlockDailyMorph() {
  if (dailyAdUsed()) return null;
  const picked = drawLocked();
  if (!picked) return null;
  const data = read();
  data.unlocked.push(picked.key);
  data.day = today();
  write(data);
  return picked;
}

// The gift for a long run: another locked morph, by another ad, with the day's
// own unlock left alone. Returns the morph unlocked, or null when there is none.
export function unlockGiftMorph() {
  const picked = drawLocked();
  if (!picked) return null;
  const data = read();
  data.unlocked.push(picked.key);
  write(data);
  return picked;
}

// True when every morph is the device's own: the page then says so and the ads
// have nothing left to give.
export function allUnlocked() {
  const data = read();
  return MORPHS.every((m) => data.unlocked.includes(m.key));
}

// True when the full collection is the device's own and has not been celebrated
// at this size: never completed yet, or an update has since added morphs and
// they have all been unlocked too. When the collection has shrunk (a morph left
// the list again), `done` is quietly brought down to the new size and the
// answer is no, so a removal is never a moment to celebrate.
export function completeCelebrationDue() {
  const data = read();
  if (!MORPHS.length || !MORPHS.every((m) => data.unlocked.includes(m.key))) return false;
  if (data.done === MORPHS.length) return false;
  if (data.done > MORPHS.length) {
    data.done = MORPHS.length;
    write(data);
    return false;
  }
  return true;
}

// The full collection has been celebrated: remembered at this size, so a new
// set of morphs in a later update is celebrated again when it is completed.
export function markCompleteCelebrated() {
  const data = read();
  data.done = MORPHS.length;
  write(data);
}
