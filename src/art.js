// The swamp's art. Every sprite and ground tile is drawn here with Graphics and
// baked into a texture once, at boot. Nothing is loaded from disk.
//
// Creatures that move are baked as a few frames under keys like `snake-0`,
// `snake-1`, and makeAnims() below turns each set into a looping animation.
import { TILE, COLS, ROWS, WORLD_W, WORLD_H } from './world.js';
import { SKINS } from './skins.js';
import { MORPHS } from './morphs.js';
import { BOSS_MORPHS } from './boss.js';
import { drawMorphBackGear, drawMorphOverGear, drawMorphFrontGear, drawMorphWings } from './froggear.js';
import { ACC_STATES, WING_STATES, accMove, accStyleOf, flapWings, moved, wingStyleOf } from './flutter.js';

// How far a frog's mouth is in front of the middle of its body, in the units
// drawFrog() draws in at k = 1: the tip of its rounded snout, where its tongue
// leaves it. Everything that draws a lash from a frog works from this rather
// than from a number of its own, so a frog drawn larger lashes from its own
// mouth.
export const FROG_MOUTH = 25.5;
// The bullfrog's frames are drawn at this scale on top of that, so its mouth is
// that much further out again before its sprite is scaled.
export const BULL_SCALE = 1.5;
// The frog's frames in the swamp are drawn at twice the detail of their hundred
// units, so its edges, eyes and toes stay sharp on the screen's own pixels; its
// sprite is placed at its size divided by this. The title frog is drawn at three
// times the detail, since it is shown larger on the start page.
export const FROG_PLAY_SCALE = 2;
export const FROG_PLAY_FRAME = 200;
export const FROG_HERO_FRAME = 300;
// Where a frog's two eye bumps sit on its head, measured from the middle of its
// body in the same units: how far forward, and how far out to each side. The
// drawing and the bumps left above the water when the player dives both work from
// these, so the eyes that show over the surface sit exactly on the frog's own.
export const FROG_EYE_FRONT = 17.5;
export const FROG_EYE_SIDE = 10;

const FROG = 0x6cc23e;
const FROG_DARK = 0x2f6b22;
const FROG_LIGHT = 0xb7e26a;
const GOLD = 0xf2c230;

// The eyes a frog wears unless its own colours say otherwise: a gold iris lit at
// its top, in a dark rim. The player's frog and the rival frogs keep it; the
// bullfrog alone wears the red of a boss. They are part of a frog's colours
// (`pal.eye`, `pal.eyeLit`, `pal.eyeWarm`) rather than fixed, so the same frog
// can be drawn in either.
const FROG_EYE = 0xe8b93a;
const FROG_EYE_LIT = 0xffe07a;
const FROG_EYE_WARM = 0xf2c230;

// Snakes and crocodiles come in a few skins each, so no two of them look alike.
// The colours are the ones the animals really wear: olive, grey-brown and slate
// for the snakes, olive, grey and dry-season brown for the crocodiles.
const SNAKES = [
  { body: 0x8a9a38, band: 0x5f6f24, dark: 0x232b12, light: 0xd7d86a, head: 0xb9c24e, eye: 0xc9a24a },
  { body: 0x7a6a3a, band: 0x564a26, dark: 0x211a0e, light: 0xc9b070, head: 0x9a8a4a, eye: 0xc9a24a },
  { body: 0x56684a, band: 0x37452f, dark: 0x161f16, light: 0xa8b88a, head: 0x76885c, eye: 0xd8b44a }
];
// The crocodiles: three looks, one animal. Each carries its own palette; the
// outline is one continuous profile from nostril pad to tail tip, so the trunk
// flows into the tail with no join: h(x) is the half-width at station x, and
// the centreline is GATOR_CY (y = 68 in the 320 × 136 frame).
const GATOR_PROFILE = [
  [6, 1.5], [10, 3.4], [18, 6.1], [30, 9], [44, 12], [60, 14.9], [78, 18.1],
  [96, 21.2], [114, 24.2], [132, 27.1], [150, 29.8], [168, 32], [184, 32.9],
  [198, 32.5], [210, 31], [220, 28.8], [230, 25.9], [238, 23.2], [245, 22.5],
  [252, 28.3], [260, 29.8], [268, 28.6], [275, 24.2], [282, 18.8], [290, 15.6],
  [298, 14.2], [305, 13.1], [310, 11.2], [313, 7.1], [314.5, 2.9]
];
// The reed runner: a slimmer trunk, a longer tail and a shade longer snout.
const GATOR_PROFILE_SLIM = [
  [4, 1.4], [8, 3], [16, 5.3], [28, 7.9], [42, 10.4], [58, 13.2], [76, 16],
  [94, 18.8], [112, 21.3], [130, 23.7], [148, 25.8], [166, 27.4], [182, 28.3],
  [196, 28.1], [208, 26.9], [218, 25.1], [228, 23], [236, 20.4], [243, 21.3],
  [250, 25.1], [258, 26.2], [266, 25.1], [273, 21.6], [280, 17.4], [288, 14.8],
  [296, 13.7], [304, 12.8], [310, 11.8], [314, 10], [316.5, 6], [317.5, 2.3]
];
const GATORS = [
  // 1 — the swamp gator: the plain animal, olive with a khaki throat and gold eyes
  {
    slim: false,
    back: 0x55632a, flank: 0x3f4a1e, dark: 0x161d0b, light: 0x8f9c50,
    scute: 0x2a3315, keel: 0x3a4520, jaw: 0xc2bc86, tooth: 0xf2ecca,
    eye: 0xe3bb44, mouth: 0x7a2a30, plates: false
  },
  // 2 — the old log: the same animal in heavy armour, dark moss plates down
  // the back and out along the tail
  {
    slim: false,
    back: 0x4a5228, flank: 0x363d1b, dark: 0x141a0b, light: 0x9aa25a,
    scute: 0x66733a, keel: 0x3f4720, jaw: 0xd2cca0, tooth: 0xf2ecd2,
    eye: 0xe3bb44, mouth: 0x7a2a30, plates: true, edge: 0xa3ad62, brow: true
  },
  // 3 — the reed runner: the deepest water colour, a blue-green hide with a
  // pale fin and throat
  {
    slim: true,
    back: 0x3d5f46, flank: 0x2b4433, dark: 0x0f1a13, light: 0x7ba480,
    scute: 0x1d3024, keel: 0x7ba480, jaw: 0xc9e0cd, tooth: 0xeaf4e0,
    eye: 0xe3bb44, mouth: 0x7a2a30, plates: false, throat: 0xc9e0cd
  },
  // 4 — dry-season tawny: the bank in the late summer, warm tan with a pale
  // sandy throat and darker bands
  {
    slim: false,
    back: 0x6b5632, flank: 0x4f3f22, dark: 0x1d150a, light: 0xa98c56,
    scute: 0x3b2e14, keel: 0x4a3c1e, jaw: 0xd9c694, tooth: 0xf2e8c8,
    eye: 0xe0b23c, mouth: 0x7a2a30, plates: false
  },
  // 5 — slate river: a cool grey-blue hide from the deeper channels, with a
  // pale grey jaw
  {
    slim: false,
    back: 0x4c5860, flank: 0x37424a, dark: 0x121a1f, light: 0x8e9ba6,
    scute: 0x232d34, keel: 0x3b464e, jaw: 0xc8cfd2, tooth: 0xeef0ee,
    eye: 0xe3bb44, mouth: 0x7a2a30, plates: false
  },
  // 6 — blackwater: the dark, heavy armoured gator of the tannic blackwater,
  // charcoal with moss-grey plates
  {
    slim: false,
    back: 0x2f342b, flank: 0x22261e, dark: 0x0b0e0a, light: 0x5c6450,
    scute: 0x3c4132, keel: 0x2a2f24, jaw: 0xb9b79a, tooth: 0xf0ecd6,
    eye: 0xe8b53c, mouth: 0x7a2a30, plates: true, edge: 0x70785e, brow: true
  }
];
// The letters each gator look is baked under: gator-a-0 … gator-f-open-4.
const GATOR_SKINS = 'abcdef';
// Turtles wear a few shells too: olive, brown and a dark river green.
const TURTLES = [
  { shell: 0x4a5a3a, scute: 0x37452a, skin: 0x6f8452, dark: 0x1c2414, eye: 0xc9a24a },
  { shell: 0x6b4f2e, scute: 0x4a351c, skin: 0x8a6a4a, dark: 0x241a0e, eye: 0xd8b44a },
  { shell: 0x2f4a44, scute: 0x1f332f, skin: 0x466a5f, dark: 0x121c1a, eye: 0xc9a24a }
];

// The ground's palettes. Neighbouring grounds are kept close in tone and hue so
// where one meets another the change reads as a soft shift rather than a line.
// The water also has its own floor showing through it, the silt of the shallows,
// and the light of the sky caught on its surface.
const GROUND = {
  mud: { base: [0x584734, 0x594935, 0x574633, 0x5a4a36], speck: 0x40301f, light: 0x7a6448, dark: 0x35281a, wet: 0x3b3324, ripples: 0 },
  moss: { base: [0x4c5f30, 0x4d6031, 0x4b5e2f, 0x4e6133], speck: 0x33421c, light: 0x6f8a46, dark: 0x2b3a1a, wet: 0x3f5230, ripples: 0 },
  shallow: { base: [0x3c6d63, 0x3d6e64, 0x3b6c62, 0x3e6f65], speck: 0x2c5a52, light: 0x74a89a, dark: 0x23463f, glint: 0xd6f2ea, silt: 0x6f6a48, ripples: 6 },
  deep: { base: [0x2a5560, 0x2b5661, 0x29545f, 0x2c5762], speck: 0x1c4250, light: 0x3f7d8c, dark: 0x17333c, glint: 0xa8dce8, silt: 0x2f5048, ripples: 6 }
};

// A colour as a CSS hex string, for the canvas API.
const css = (c) => `#${c.toString(16).padStart(6, '0')}`;

// A ground tile's detail, drawn on a canvas whose edges fade to nothing. The
// scene draws these a little larger than a cell, so the marks of neighbours
// overlap and die away into one another instead of stopping at a seam.
//
// Each kind of ground carries its own detail: the water deepens and shallows in
// patches, its surface broken by wavelets, the light of the sky and rings where
// something has touched it; the mud has damp hollows, cracks and pebbles; and the
// moss is clumped, with fine blades of grass standing over it.
function tileCanvas(p, type) {
  // Nothing is filled underneath: the ground's colour is a field of its own (see
  // groundField below), and this tile carries only the detail that stands on it.
  // Its edges still fade to nothing, so its marks die away before the next
  // cell's begin rather than stopping at a seam.
  const cv = document.createElement('canvas');
  cv.width = TILE;
  cv.height = TILE;
  const d = cv.getContext('2d');
  const rnd = (a, b) => a + Math.random() * (b - a);
  const patch = (x, y, r, col, alpha) => {
    const g = d.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, css(col));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    d.globalAlpha = alpha;
    d.fillStyle = g;
    d.fillRect(x - r, y - r, r * 2, r * 2);
    d.globalAlpha = 1;
  };

  if (type === 'deep' || type === 'shallow') {
    // The water's own floor, seen faintly through the surface: three soft beds of
    // it. They are kept low and few — laid on thick and a cell's worth of them
    // reads as a stain on the water rather than as depth under it.
    for (let i = 0; i < 3; i++) {
      patch(rnd(0, TILE), rnd(0, TILE), rnd(30, 62), i % 2 ? p.dark : p.light, rnd(0.05, 0.11));
    }
    // In the shallows the silt of the bottom shows through the water.
    if (type === 'shallow') {
      for (let i = 0; i < 3; i++) {
        patch(rnd(0, TILE), rnd(0, TILE), rnd(14, 34), p.silt, rnd(0.07, 0.14));
      }
      d.fillStyle = css(p.silt);
      for (let i = 0; i < 12; i++) {
        d.globalAlpha = rnd(0.12, 0.3);
        d.beginPath();
        d.ellipse(rnd(0, TILE), rnd(0, TILE), rnd(2, 5), rnd(1.5, 3.5), rnd(0, 3), 0, Math.PI * 2);
        d.fill();
      }
    } else {
      // In deep water the bed of it lies well below the surface.
      for (let i = 0; i < 2; i++) {
        patch(rnd(0, TILE), rnd(0, TILE), rnd(18, 42), p.silt, rnd(0.04, 0.09));
      }
    }
    // Wavelets: the short crests of small waves, lit along their tops.
    d.strokeStyle = css(p.light);
    for (let i = 0; i < 14; i++) {
      d.globalAlpha = rnd(0.12, 0.3);
      d.lineWidth = rnd(1, 1.9);
      d.beginPath();
      d.ellipse(rnd(0, TILE), rnd(0, TILE), rnd(9, 26), rnd(2.5, 5), rnd(-0.4, 0.4), 0.3, Math.PI - 0.3);
      d.stroke();
    }
    // The light of the sky, caught in little specks on the water.
    d.fillStyle = css(p.glint);
    for (let i = 0; i < 14; i++) {
      d.globalAlpha = rnd(0.16, 0.36);
      d.beginPath();
      d.ellipse(rnd(0, TILE), rnd(0, TILE), rnd(1, 3), rnd(0.6, 1.6), rnd(0, 3), 0, Math.PI * 2);
      d.fill();
    }
    d.globalAlpha = 1;
    // The few rings where something has touched the water. Kept scarce: a ring is
    // a mark of a thing that happened, and a tile's worth of them stamped over
    // every stretch of water reads as a pattern rather than as a swamp.
    d.strokeStyle = css(p.light);
    for (let i = 0; i < (p.ripples || 0) / 2; i++) {
      d.globalAlpha = rnd(0.08, 0.16);
      d.lineWidth = 1;
      d.beginPath();
      d.ellipse(rnd(10, TILE - 10), rnd(10, TILE - 10), rnd(7, 13), rnd(3, 5), 0, 0, Math.PI * 2);
      d.stroke();
    }
    d.globalAlpha = 1;
  } else if (type === 'mud') {
    // Damp hollows sunk into the mud, and the cracks of the mud dried about them.
    for (let i = 0; i < 3; i++) {
      patch(rnd(0, TILE), rnd(0, TILE), rnd(16, 38), p.wet, rnd(0.08, 0.15));
    }
    d.strokeStyle = css(p.dark);
    d.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) {
      d.globalAlpha = rnd(0.16, 0.34);
      let x = rnd(0, TILE);
      let y = rnd(0, TILE);
      d.beginPath();
      d.moveTo(x, y);
      for (let k = 0; k < 3; k++) {
        x += rnd(-8, 8);
        y += rnd(4, 11);
        d.lineTo(x, y);
      }
      d.stroke();
    }
    d.globalAlpha = 1;
    // Pebbles, each with a lit top of its own.
    for (let i = 0; i < 12; i++) {
      const x = rnd(0, TILE);
      const y = rnd(0, TILE);
      const rx = rnd(2, 4.5);
      const ry = rnd(1.6, 3.2);
      const a = rnd(0, Math.PI);
      d.fillStyle = css(p.speck);
      d.globalAlpha = rnd(0.35, 0.65);
      d.beginPath();
      d.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
      d.fill();
      d.fillStyle = css(p.light);
      d.globalAlpha = 0.28;
      d.beginPath();
      d.ellipse(x - rx * 0.2, y - ry * 0.4, rx * 0.5, ry * 0.5, a, 0, Math.PI * 2);
      d.fill();
    }
    // The clods and crumbs of it, turning up as the mud dries: fine texture, so
    // the ground is never a flat sheet of one colour.
    for (let i = 0; i < 22; i++) {
      d.fillStyle = css(Math.random() < 0.5 ? p.light : p.speck);
      d.globalAlpha = rnd(0.1, 0.24);
      d.beginPath();
      d.ellipse(rnd(0, TILE), rnd(0, TILE), rnd(1.6, 4), rnd(1.2, 3), rnd(0, 3), 0, Math.PI * 2);
      d.fill();
    }
    d.globalAlpha = 1;
  } else {
    // Clumps of moss, dark under their lit tops.
    for (let i = 0; i < 4; i++) {
      patch(rnd(0, TILE), rnd(0, TILE), rnd(18, 40), i % 2 ? p.dark : p.light, rnd(0.06, 0.13));
    }
    // Fine blades of grass standing over it, in every shade of the moss.
    for (let i = 0; i < 40; i++) {
      const x = rnd(0, TILE);
      const y = rnd(0, TILE);
      const h = rnd(3, 8);
      d.strokeStyle = css(Math.random() < 0.5 ? p.light : p.speck);
      d.globalAlpha = rnd(0.2, 0.46);
      d.lineWidth = 1;
      d.beginPath();
      d.moveTo(x, y + h);
      d.quadraticCurveTo(x + rnd(-2, 2), y + h * 0.5, x + rnd(-4, 4), y);
      d.stroke();
    }
    d.globalAlpha = 1;
  }

  // Fine speckles of grit over the whole tile.
  d.fillStyle = css(p.speck);
  for (let i = 0; i < 30; i++) {
    d.globalAlpha = 0.2 + Math.random() * 0.24;
    d.beginPath();
    d.arc(Math.random() * TILE, Math.random() * TILE, 0.8 + Math.random() * 2.2, 0, Math.PI * 2);
    d.fill();
  }
  d.globalAlpha = 1;

  // The feather: the outer band of the tile fades to nothing, and it is wider
  // than a seam so neighbouring grounds melt into one another. It is still kept
  // narrower than half the overlap the scene draws with, so at every seam one tile
  // is solid under the other's fade: no gap, just a soft blend.
  const f = 12;
  d.globalCompositeOperation = 'destination-out';
  const edges = [
    [0, 0, f, TILE, 1, 0],
    [TILE - f, 0, f, TILE, -1, 0],
    [0, 0, TILE, f, 0, 1],
    [0, TILE - f, TILE, f, 0, -1]
  ];
  for (const [x, y, w, h, dx, dy] of edges) {
    const gx = dx ? (dx > 0 ? x : x + w) : x + w / 2;
    const gy = dy ? (dy > 0 ? y : y + h) : y + h / 2;
    const ex = gx + dx * f;
    const ey = gy + dy * f;
    const g = d.createLinearGradient(gx, gy, ex, ey);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    d.fillStyle = g;
    d.fillRect(x, y, w, h);
  }
  d.globalCompositeOperation = 'source-over';

  return cv;
}

// ---- the ground's colour, as one continuous field -------------------------
//
// The swamp's ground is a grid of cells, and it used to be drawn a cell at a
// time: one square of texture per cell. Two cells of different kinds can only
// ever meet along a straight edge, so the coastlines came out as runs of square
// corners and the whole floor read as blocks laid together — the water met the
// mud in a staircase of 120-pixel steps, and no amount of feathered edges or
// haze over the top could hide the shape of the grid underneath.
//
// So the colour is baked as a field instead of a tile at a time. Each kind of
// ground is worth a pair of values, those values are spread into their
// neighbours so corners round off and the shoreline wanders, and every pixel of
// the swamp's colour is then interpolated between the nearest of them,
// smoothly, so no edge survives anywhere. The shape of the coastline stops being
// the shape of the grid.
//
// The result is drawn once for the whole world, at this many world pixels to a
// texel: it is a slow wash of colour, so it needs no more detail than that, and
// the detail itself is still drawn cell by cell over the top.
export const FIELD_STEP = 8;

// What each kind of ground is worth in the field. `wet` runs from dry land to
// deep water, and decides where the shoreline falls; `dry` says which of the two
// dry grounds a cell is, so the mud and the moss flow into one another too.
const FIELD = {
  moss: { wet: 0, dry: 0 },
  mud: { wet: 0.08, dry: 1 },
  shallow: { wet: 0.62, dry: 0.5 },
  deep: { wet: 1, dry: 0.5 }
};

const rgbOf = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];

const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// The values of a grid spread a little into their neighbours, so a cell's worth
// reaches past its own edge and the corners where four cells meet are rounded
// off rather than squared. Edges are clamped: the swamp does not wrap, and a
// coast at the edge of the world should stay where it is.
function soften(src, w, h, passes) {
  let a = src;
  let b = new Float32Array(src.length);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let sum = 0;
        for (let k = -1; k <= 1; k++) {
          const row = (y + k < 0 ? 0 : y + k > h - 1 ? h - 1 : y + k) * w;
          for (let j = -1; j <= 1; j++) {
            const col = x + j < 0 ? 0 : x + j > w - 1 ? w - 1 : x + j;
            const wt = k === 0 && j === 0 ? 4 : k === 0 || j === 0 ? 2 : 1;
            sum += a[row + col] * wt;
          }
        }
        b[y * w + x] = sum / 16;
      }
    }
    const t = a;
    a = b;
    b = t;
  }
  return a;
}

// A value read from a grid of them at a point between them. The weights ease in
// and out, which matters: a plain straight-line blend leaves a crease along every
// line of the grid, and those creases would put a faint square lattice back into
// the ground. Easing to zero slope at each cell centre leaves none.
function gridAt(v, w, h, fx, fy) {
  const x = fx < 0 ? 0 : fx > w - 1 ? w - 1 : fx;
  const y = fy < 0 ? 0 : fy > h - 1 ? h - 1 : fy;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = x0 + 1 > w - 1 ? w - 1 : x0 + 1;
  const y1 = y0 + 1 > h - 1 ? h - 1 : y0 + 1;
  let tx = x - x0;
  let ty = y - y0;
  tx = tx * tx * (3 - 2 * tx);
  ty = ty * ty * (3 - 2 * ty);
  const top = v[y0 * w + x0] + (v[y0 * w + x1] - v[y0 * w + x0]) * tx;
  const bot = v[y1 * w + x0] + (v[y1 * w + x1] - v[y1 * w + x0]) * tx;
  return top + (bot - top) * ty;
}

// A cheap scatter of light and shade, from a position alone: no trigonometry, as
// this runs over every texel of the field.
function grainAt(x, y) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (((h ^ (h >>> 16)) & 0xffff) / 65535) - 0.5;
}

// The whole swamp's ground colour, at FIELD_STEP world pixels to a texel. A
// universe brings its own colours in the same shape as GROUND: the land and the
// water it is made of, and the two rims of its banks.
export function groundField(terrain, look = null) {
  const wet = new Float32Array(COLS * ROWS);
  const dry = new Float32Array(COLS * ROWS);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const f = FIELD[terrain[r][c]] || FIELD.moss;
      wet[r * COLS + c] = f.wet;
      dry[r * COLS + c] = f.dry;
    }
  }
  // Two passes on the wetness: the first rounds the corners off a cell, the second
  // lets the shoreline wander across a cell and a half, so a coast reads as a curve
  // rather than as a line that turns at right angles. The mud and the moss are only
  // softened once: they are both dry land, and smearing them together any further
  // drains the difference between them until all the land is one colour.
  const wetS = soften(wet, COLS, ROWS, 2);
  const dryS = soften(dry, COLS, ROWS, 1);

  // Two mottles over the whole swamp, one coarse and one fine, plus the wobble
  // they give the edges: the cells decide roughly where the water and the moss
  // are, and the mottles decide exactly where, so no coast and no bank of moss
  // follows the grid even where the grid runs dead straight.
  const COARSE = 40;
  const FINE = 200;
  const coarse = new Float32Array(COARSE * COARSE);
  for (let i = 0; i < coarse.length; i++) coarse[i] = Math.random() * 2 - 1;
  const fine = new Float32Array(FINE * FINE);
  for (let i = 0; i < fine.length; i++) fine[i] = Math.random() * 2 - 1;

  const W = Math.ceil((COLS * TILE) / FIELD_STEP);
  const H = Math.ceil((ROWS * TILE) / FIELD_STEP);
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const d = cv.getContext('2d');
  const img = d.createImageData(W, H);
  const px = img.data;

  const g = look || GROUND;
  const mossC = rgbOf(g.moss.base[0]);
  const mudC = rgbOf(g.mud.base[0]);
  const shallowC = rgbOf(g.shallow.base[0]);
  const deepC = rgbOf(g.deep.base[0]);
  // The bank's two colours: the soaked mud of the waterline, and the silt that
  // shows up through the water where it thins against it.
  const WET = rgbOf(look && look.wet !== undefined ? look.wet : 0x483c28);
  const THIN = rgbOf(look && look.thin !== undefined ? look.thin : 0x6d7f62);

  for (let y = 0; y < H; y++) {
    const wy = y * FIELD_STEP + FIELD_STEP / 2;
    const gy = wy / TILE - 0.5;
    const cy = (wy / WORLD_H) * (COARSE - 1);
    const fyy = (wy / WORLD_H) * (FINE - 1);
    for (let x = 0; x < W; x++) {
      const wx = x * FIELD_STEP + FIELD_STEP / 2;
      const gx = wx / TILE - 0.5;
      const slow = gridAt(coarse, COARSE, COARSE, (wx / WORLD_W) * (COARSE - 1), cy);
      const grain = gridAt(fine, FINE, FINE, (wx / WORLD_W) * (FINE - 1), fyy);
      // How wet the ground is here, and how far the water runs: the cells, with
      // the slow mottle leaning the waterline this way and that.
      let v = gridAt(wetS, COLS, ROWS, gx, gy) + slow * 0.04;
      v = v < 0 ? 0 : v > 1 ? 1 : v;
      const water = smoothstep(0.38, 0.56, v);
      const depth = smoothstep(0.62, 0.98, v);
      // Which dry ground it is: the moss or the mud, with the fine mottle
      // wandering the line between them the way a real one wanders.
      let land = gridAt(dryS, COLS, ROWS, gx, gy) + grain * 0.1;
      land = land < 0 ? 0 : land > 1 ? 1 : land;
      let r = mossC[0] + (mudC[0] - mossC[0]) * land;
      let g = mossC[1] + (mudC[1] - mossC[1]) * land;
      let b = mossC[2] + (mudC[2] - mossC[2]) * land;
      const wr = shallowC[0] + (deepC[0] - shallowC[0]) * depth;
      const wg = shallowC[1] + (deepC[1] - shallowC[1]) * depth;
      const wb = shallowC[2] + (deepC[2] - shallowC[2]) * depth;
      r += (wr - r) * water;
      g += (wg - g) * water;
      b += (wb - b) * water;
      // The bank, in two narrow rims rather than one soft wash, because that is
      // how a shore actually reads: the ground right at the water is soaked, so
      // it is darker than the dry ground behind it, and the water right at the
      // bank is so shallow that the light comes up through the silt, so it is
      // lighter than the deep water beyond. Each rim spans about thirty pixels
      // either side of the line the water ends at: an edge you can see, not a
      // haze to look through.
      const wetRim = 1 - Math.abs(water - 0.3) * 4.2;
      if (wetRim > 0) {
        const k = wetRim * wetRim * 0.5;
        r += (WET[0] - r) * k;
        g += (WET[1] - g) * k;
        b += (WET[2] - b) * k;
      }
      const thin = 1 - Math.abs(water - 0.74) * 4.2;
      if (thin > 0) {
        const k = thin * thin * 0.55;
        r += (THIN[0] - r) * k;
        g += (THIN[1] - g) * k;
        b += (THIN[2] - b) * k;
      }
      // Light and shade: slow drifts of tone across the swamp, a finer mottle
      // over them, and a last scatter of grain so nothing is ever perfectly flat.
      const light = 1 + slow * 0.04 + grain * 0.03 + grainAt(x, y) * 0.02;
      const i = (y * W + x) * 4;
      px[i] = r * light;
      px[i + 1] = g * light;
      px[i + 2] = b * light;
      px[i + 3] = 255;
    }
  }
  d.putImageData(img, 0, 0);
  return cv;
}

// A universe's own art, baked the first time a run visits it: its ground tiles
// in its own colours, and the plants and the landmark that grow only there.
// Every piece is drawn in code like the rest of the swamp, and once baked it is
// kept for the visit, so the boot time never grows with the universes.
export function ensureUniverseArt(scene, universe) {
  if (!scene || !universe || !universe.look) return;
  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  const bake = (key, w, h, draw) => {
    if (scene.textures.exists(key)) return;
    g.clear();
    draw(g);
    g.generateTexture(key, w, h);
  };
  // The ground's detail tiles, in the universe's own colours: the caldera's
  // basalt and hot springs, or the tundra's snow and meltwater.
  for (const type of ['mud', 'moss', 'shallow', 'deep']) {
    for (let v = 0; v < 4; v++) {
      const key = `tile-${universe.key}-${type}-${v}`;
      if (scene.textures.exists(key)) continue;
      scene.textures.addCanvas(key, tileCanvas(universe.look[type], type));
    }
  }
  if (universe.key === 'mars') {
    // The body of a wall run: a small dark iron tile stretched to the run's
    // own size, never seen itself, so the frog meets the old stone as it meets
    // a rock spire.
    bake('wall-hit', 8, 8, (d) => {
      d.fillStyle(0x1c1e26, 1);
      d.fillRect(0, 0, 8, 8);
    });
    // The old alien ruin walls: four kinds of dark iron stone, its blocks
    // jointed and cracked, lit on the upper left, with the red dust settled on
    // the top and the old glyphs of the ruins glowing in the coolant's cyan,
    // so a wall reads as the ruins' own ancient stone and never as a flat bar.
    for (let v = 0; v < 4; v++) {
      bake(`wall-${v}`, 120, 120, (d) => {
        // Its shadow, falling away below and to the right.
        d.fillStyle(0x0a0c12, 0.3);
        d.fillRect(8, 112, 114, 10);
        // The stone: dark joints first, then the blocks set in courses.
        d.fillStyle(0x1a1c24, 1);
        d.fillRect(2, 2, 116, 116);
        const rows = 3;
        const bh = 112 / rows;
        for (let ry = 0; ry < rows; ry++) {
          const offset = (ry + v) % 2 ? 0 : 1;
          for (let bx = -1; bx < 3; bx++) {
            const bw = 56;
            const x = 4 + bx * bw + offset * 28;
            const y = 4 + ry * bh;
            const tone = [0x3a3e4a, 0x333742, 0x424654, 0x2e323c][(bx + ry + v + 8) % 4];
            d.fillStyle(tone, 1);
            d.fillRoundedRect(x, y, bw - 3, bh - 3, 4);
            // Its lit top and left edge, and its shade at the foot.
            d.fillStyle(0x6a7284, 0.45);
            d.fillRect(x + 2, y + 1.5, bw - 9, 2.4);
            d.fillStyle(0x6a7284, 0.26);
            d.fillRect(x + 1.5, y + 2, 2.4, bh - 8);
            d.fillStyle(0x14161c, 0.5);
            d.fillRect(x + 2, y + bh - 6, bw - 7, 2.6);
            // Its cracks, a few broken lines across the face.
            d.lineStyle(1.1, 0x1a1c24, 0.7);
            const cx = x + 10 + scatter(90 + v, bx + ry * 3 + 40) * (bw - 30);
            const cy = y + 6 + scatter(92 + v, bx + ry * 3 + 40) * (bh - 18);
            d.lineBetween(cx, cy, cx + 5 + scatter(94 + v, bx) * 7, cy + 8 + scatter(96 + v, ry) * 8);
            // The old glyph of the ruins: a rune cut in the stone and lit
            // with the coolant's cold cyan light.
            if ((bx + ry * 2 + v + 40) % 3 === 0) {
              const gx = x + 17;
              const gy = y + 12;
              d.lineStyle(3.4, 0x0c3038, 0.9);
              d.lineBetween(gx, gy, gx, gy + 20);
              d.lineBetween(gx, gy + 8, gx + 10, gy + 3);
              d.fillStyle(0x0c3038, 0.9);
              d.fillCircle(gx, gy + 20, 3);
              d.lineStyle(1.7, 0x6ff0e8, 0.9);
              d.lineBetween(gx, gy, gx, gy + 20);
              d.lineBetween(gx, gy + 8, gx + 10, gy + 3);
              d.fillStyle(0xd8fffc, 0.9);
              d.fillCircle(gx, gy + 20, 1.7);
            }
          }
        }
        // The red dust: settled on the top edge and drifting down the face.
        for (let i = 0; i < 15; i++) {
          const mx = scatter(100 + v, i) * 118;
          const my = 2 + scatter(102 + v, i) * 14;
          const mr = 4 + scatter(104 + v, i) * 6;
          d.fillStyle(0x8a4a30, 0.8);
          d.fillCircle(mx, my, mr);
          d.fillStyle(0xc07a50, 0.45);
          d.fillCircle(mx - mr * 0.3, my - mr * 0.3, mr * 0.5);
        }
        for (let i = 0; i < 8; i++) {
          const mx = 4 + scatter(106 + v, i) * 110;
          const ml = 8 + scatter(108 + v, i) * 18;
          const pts = [];
          for (let k = 0; k <= 4; k++) {
            const f = k / 4;
            pts.push({ x: mx + Math.sin(f * 2.1 + i) * 2.4, y: 6 + ml * f });
          }
          d.lineStyle(3.8, 0x7a422c, 0.8);
          for (let k = 0; k < pts.length - 1; k++) d.lineBetween(pts[k].x, pts[k].y, pts[k + 1].x, pts[k + 1].y);
          d.lineStyle(1.6, 0xc07a50, 0.5);
          for (let k = 0; k < pts.length - 1; k++) d.lineBetween(pts[k].x - 1, pts[k].y, pts[k + 1].x - 1, pts[k + 1].y);
        }
        // The edge: a soft dark outline.
        d.lineStyle(2, 0x1a1c24, 0.9);
        d.strokeRoundedRect(2, 2, 116, 116, 6);
      });
    }
    // Dry red dust-grass: short wiry blades in the rust of the basin, lit
    // along their edges and tipped with pale dust, so the red dust is never
    // quite bare.
    const dustLeaf = { deep: 0x2a1610, body: 0x7a3e28, mid: 0x5a2c1c, edge: 0xa85a36, rim: 0xe09a62 };
    for (let v = 0; v < 3; v++) {
      bake(`dust-grass-${v}`, 30, 74, (d) => {
        d.fillStyle(0x140c0a, 0.26);
        d.fillEllipse(16, 72, 17, 5);
        const n = 5 + v;
        for (let i = 0; i < n; i++) {
          const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.18;
          const len = 26 + scatter(150 + v, i) * 14;
          bladeAt(d, 15 + (i - (n - 1) / 2) * 0.6, 74, len, a, 2.4, dustLeaf, i % 2 ? 0.35 : 0);
          if (i % 2 === 0) {
            d.fillStyle(0xf0b478, 0.85);
            d.fillCircle(15 + (i - (n - 1) / 2) * 0.6 + Math.cos(a) * len, 74 + Math.sin(a) * len, 1.6);
          }
        }
      });
    }
    // A crystal fern: its fronds of clear cyan crystal arch out from the red
    // dust, dark at the root and lit along their edges, so the basin glints
    // with the old planet's own growth.
    const crystalFern = { deep: 0x0c2a30, body: 0x2a7a80, mid: 0x16565e, edge: 0x58c8cc, rim: 0xd8fffa };
    bake('crystal-fern', 44, 46, (d) => {
      d.fillStyle(0x0a0c12, 0.26);
      d.fillEllipse(22, 44, 20, 4.5);
      for (const [baseX, height, flip] of [[20, 40, 1], [26, 32, -1], [16, 27, 1]]) {
        const pts = [];
        for (let i = 0; i <= 12; i++) {
          const t = i / 12;
          pts.push({ x: baseX + Math.sin(t * 1.9) * 13 * flip, y: 44 - t * height });
        }
        d.lineStyle(1.9, crystalFern.mid, 1);
        for (let i = 0; i < pts.length - 1; i++) d.lineBetween(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
        for (let i = 1; i < pts.length - 1; i++) {
          const p = pts[i];
          const w = (8 - i * 0.4) * (height / 40);
          leafAt(d, p.x, p.y, w, w * 0.3, -Math.PI / 2 - 0.7 * flip, crystalFern, i < 6 ? 0.4 : 0);
          leafAt(d, p.x, p.y - 1.2, w * 0.9, w * 0.26, -Math.PI / 2 + 0.7 * flip, crystalFern, 0);
        }
      }
      // The glints caught in the crystal.
      d.fillStyle(0xe8fffc, 0.8);
      d.fillCircle(18, 20, 1.4);
      d.fillCircle(28, 26, 1.1);
    });
    // A glyph bloom: a cold glowing alien flower opening on the red dust, its
    // petals lit in the coolant's cyan and a warm heart at its middle, so the
    // ruins' ground is marked by its own light.
    for (const [key, pal] of [
      ['glyph-bloom-0', { body: 0x5fd8d0, mid: 0x2a8a8a, rim: 0xd8fffc, heart: 0xfff0a8 }],
      ['glyph-bloom-1', { body: 0x9ae8b0, mid: 0x3f9a7a, rim: 0xe8fff0, heart: 0xffe08a }]
    ]) {
      bake(key, 34, 36, (d) => {
        d.fillStyle(0x0a0c12, 0.24);
        d.fillEllipse(17, 32, 20, 5);
        d.fillStyle(pal.mid, 0.8);
        d.fillCircle(17, 18, 12);
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2 + 0.3;
          const len = 7 + (i % 2) * 3;
          leafAt(d, 17, 18, len, len * 0.42, a, pal, i % 2 ? 0.45 : 0.15);
        }
        d.fillStyle(pal.heart, 0.95);
        d.fillCircle(17, 18, 3.4);
        d.fillStyle(pal.rim, 0.9);
        d.fillCircle(16.2, 17.2, 1.4);
      });
    }
    // Space rocks: great lumpish boulders of dark iron stone, dented with old
    // craters, lit on their upper left and dusted with the red dust, so the red
    // basin is broken up by its own fallen sky and the frog can slip behind
    // them.
    for (let v = 0; v < 3; v++) {
      bake(`space-rock-${v}`, 92, 84, (d) => {
        softShadow(d, 50, 74, 64, 14, 0.18);
        const shape = (scale, ox, oy) => {
          const pts = [];
          const n = 12;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2;
            const rad = (1 + (scatter(180 + v, i) - 0.5) * 0.34) * scale;
            pts.push({ x: 46 + ox + Math.cos(a) * 34 * rad, y: 46 + oy + Math.sin(a) * 28 * rad });
          }
          return pts;
        };
        // Its dark edge, then the stone lit on its upper left.
        d.fillStyle(0x14161e, 1);
        d.fillPoints(shape(1.06, 0, 3), true);
        d.fillStyle(0x2c2e3a, 1);
        d.fillPoints(shape(1, 0, 0), true);
        d.fillStyle(0x474c5c, 0.9);
        d.fillPoints(shape(0.72, -5, -5), true);
        d.fillStyle(0x6a7286, 0.5);
        d.fillPoints(shape(0.46, -10, -10), true);
        // The old craters in its face: dark bowls ringed with a lit rim.
        for (let i = 0; i < 5; i++) {
          const a = scatter(190 + v, i) * Math.PI * 2;
          const rr = 10 + scatter(192 + v, i) * 14;
          const cx = 46 + Math.cos(a) * rr * 0.8;
          const cy = 44 + Math.sin(a) * rr * 0.6;
          const cr = 4 + scatter(194 + v, i) * 4;
          d.fillStyle(0x14161e, 0.85);
          d.fillEllipse(cx, cy, cr * 2, cr * 1.5);
          d.fillStyle(0x5f6678, 0.5);
          d.fillEllipse(cx - cr * 0.3, cy + cr * 0.4, cr * 1.6, cr * 1.1);
        }
        // The red dust settled over its crown and round its foot.
        for (let i = 0; i < 8; i++) {
          const a = Math.PI * (1.0 + scatter(200 + v, i) * 0.8);
          const rr = 22 + scatter(202 + v, i) * 12;
          d.fillStyle(0x8a4a30, 0.55);
          d.fillCircle(46 + Math.cos(a) * rr, 46 + Math.sin(a) * rr * 0.8, 4 + scatter(204 + v, i) * 4);
        }
        // A glint of the coolant's light caught in its seams.
        d.fillStyle(0xa8f0f0, 0.7);
        d.fillCircle(34 + scatter(206 + v, 1) * 24, 38 + scatter(208 + v, 2) * 18, 1.4);
      });
    }
    // Coolant pads floating on the glowing coolant: a hexagonal plate of pale
    // crystal, lit on its upper left, with the coolant's light showing through
    // its veins, one in each of two cools.
    for (const [key, pal] of [
      ['coolant-pad-0', { leaf: 0x2a8a96, light: 0x7fe8ec, rim: 0x0e3c48, vein: 0x16606c }],
      ['coolant-pad-1', { leaf: 0x1f6e80, light: 0x5fd0d8, rim: 0x0c3440, vein: 0x124e5c }]
    ]) {
      bake(key, 48, 48, (d) => {
        const rim = [];
        const sides = 6;
        for (let i = 0; i < sides; i++) {
          const a = (i / sides) * Math.PI * 2 + 0.3;
          rim.push({ x: 24 + Math.cos(a) * 20, y: 24 + Math.sin(a) * 20 });
        }
        d.fillStyle(pal.leaf, 0.9);
        d.fillPoints(rim, true);
        d.fillStyle(pal.light, 0.55);
        d.fillPoints(
          rim.map((p) => ({ x: 24 + (p.x - 24) * 0.6 - 3, y: 24 + (p.y - 24) * 0.6 - 3 })),
          true
        );
        d.lineStyle(1.6, pal.vein, 0.8);
        for (let i = 0; i < sides; i++) d.lineBetween(24, 24, rim[i].x, rim[i].y);
        d.fillStyle(0xe8fffc, 0.8);
        d.fillCircle(20, 19, 2);
        d.lineStyle(1.6, pal.rim, 0.9);
        d.strokePoints(rim, true);
      });
    }
    // A coolant bloom: a small pale cyan crystal flower opening on the pad,
    // with a bright white heart, so the coolant is marked by its own light.
    bake('coolant-bloom', 22, 22, (d) => {
      d.fillStyle(0x9ff0f4, 0.25);
      d.fillCircle(11, 11, 11);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.2;
        leafAt(d, 11, 11, 9, 3.2, a, { body: 0x8fe8f0, mid: 0x3fb4c0, rim: 0xf0fffc }, i % 2 ? 0.4 : 0);
      }
      d.fillStyle(0xf0fff0, 0.95);
      d.fillCircle(11, 11, 3);
      d.fillStyle(0xffffff, 1);
      d.fillCircle(10.4, 10.4, 1.3);
    });
    // The old services under the coolant: looping cables of the ruined alien
    // city trailing below the surface, dark teal with lit edges and a cold
    // glint now and then, so the coolant is a drowned machine.
    for (let v = 0; v < 2; v++) {
      bake(`cable-weed-${v}`, 36, 44, (d) => {
        d.fillStyle(0x08161a, 0.26);
        d.fillEllipse(18, 42, 18, 5);
        const n = 2 + v;
        for (let i = 0; i < n; i++) {
          const pts = [];
          for (let j = 0; j <= 10; j++) {
            const t = j / 10;
            pts.push({ x: 18 + Math.sin(t * 2.2 + i * 2.1) * 8, y: 42 - t * (24 + v * 6) });
          }
          d.lineStyle(2.4, 0x184248, 0.9);
          for (let j = 0; j < pts.length - 1; j++) d.lineBetween(pts[j].x, pts[j].y, pts[j + 1].x, pts[j + 1].y);
          d.lineStyle(1.2, 0x4a8a8e, 0.6);
          for (let j = 0; j < pts.length - 1; j++) d.lineBetween(pts[j].x - 0.8, pts[j].y, pts[j + 1].x - 0.8, pts[j + 1].y);
          for (let j = 1; j < pts.length; j += 2) {
            const p = pts[j];
            d.fillStyle(0x9fe8e4, 0.7);
            d.fillCircle(p.x, p.y, 1.2);
          }
        }
      });
    }
    // The rock spires of the old planet: great jagged pillars of dark iron
    // stone rising out of the red dust, lit on their left and cracked by old
    // seams that catch the coolant's cold light, so the basin is broken up by
    // its own standing stone and the frog can slip behind it.
    for (let v = 0; v < 3; v++) {
      bake(`spire-${v}`, 120, 140, (d) => {
        softShadow(d, 64, 128, 76, 17, 0.2);
        const tall = 84 + v * 8;
        const top = 128 - tall;
        const left = [
          { x: 34, y: 128 },
          { x: 40, y: 104 },
          { x: 44, y: top + 34 },
          { x: 52, y: top + 8 },
          { x: 58, y: top }
        ];
        const right = [
          { x: 72, y: top + 6 },
          { x: 78, y: top + 36 },
          { x: 84, y: 104 },
          { x: 86, y: 128 }
        ];
        // The dark side of the spire.
        d.fillStyle(0x1a1c26, 1);
        d.fillPoints([...left, { x: 64, y: top - 6 }, ...right], true);
        // Its lit face on the left.
        d.fillStyle(0x3c4150, 1);
        d.fillPoints([...left, { x: 60, y: top + 4 }, { x: 58, y: 128 }], true);
        d.fillStyle(0x5a6074, 0.6);
        d.fillPoints(
          [
            { x: 42, y: 126 },
            { x: 46, y: 106 },
            { x: 51, y: top + 36 },
            { x: 56, y: top + 12 },
            { x: 59, y: top + 10 },
            { x: 54, y: top + 44 },
            { x: 50, y: 126 }
          ],
          true
        );
        // Its old glowing seams.
        for (let i = 0; i < 4; i++) {
          const y0 = top + 20 + i * 20 + scatter(240 + v, i) * 8;
          const x0 = 46 + scatter(242 + v, i) * 12;
          const dx = 14 + scatter(244 + v, i) * 12;
          d.lineStyle(2.4, 0x0c3036, 0.8);
          d.lineBetween(x0, y0, x0 + dx, y0 + 8);
          d.lineStyle(1.4, 0x6ff0e8, 0.75);
          d.lineBetween(x0, y0, x0 + dx, y0 + 8);
        }
        // The red dust settled on its shoulders and round its foot.
        for (let i = 0; i < 8; i++) {
          d.fillStyle(0x8a4a30, 0.7);
          d.fillCircle(38 + scatter(250 + v, i) * 44, 124 + scatter(252 + v, i) * 7, 4 + scatter(254 + v, i) * 4);
        }
      });
    }
    // The ancient alien spire: the landmark of the ruins, a tall obelisk of
    // dark iron stone with the glyphs of the old ones cut down its face and
    // lit in the coolant's cold light, its foot ringed with broken stones and
    // the red dust banked about it.
    bake('ruin-spire', 90, 120, (d) => {
      d.fillStyle(0x0a0c12, 0.36);
      d.fillEllipse(47, 112, 74, 18);
      // Its foot ringed with broken stones.
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        d.fillStyle(0x2a2e3a, 1);
        d.fillEllipse(45 + Math.cos(a) * 30, 108 + Math.sin(a) * 9, 8, 4);
      }
      // The obelisk: a tall tapering pillar of dark alien stone, lit along its
      // left and dark on its right.
      d.fillStyle(0x1a1c26, 1);
      d.fillPoints(
        [
          { x: 27, y: 108 },
          { x: 36, y: 40 },
          { x: 42, y: 10 },
          { x: 48, y: 10 },
          { x: 54, y: 40 },
          { x: 63, y: 108 }
        ],
        true
      );
      d.fillStyle(0x3c4150, 1);
      d.fillPoints(
        [
          { x: 30, y: 106 },
          { x: 38, y: 42 },
          { x: 43, y: 13 },
          { x: 46, y: 13 },
          { x: 45, y: 42 },
          { x: 43, y: 106 }
        ],
        true
      );
      d.fillStyle(0x6a7286, 0.5);
      d.fillPoints(
        [
          { x: 33, y: 100 },
          { x: 39, y: 46 },
          { x: 43, y: 18 },
          { x: 44.6, y: 18 },
          { x: 42, y: 48 },
          { x: 39, y: 100 }
        ],
        true
      );
      // Its glyphs cut down its face and lit with the coolant's light.
      for (let i = 0; i < 4; i++) {
        const gy = 26 + i * 17;
        d.lineStyle(3.2, 0x0c2c32, 0.9);
        d.lineBetween(45, gy, 45, gy + 10);
        d.lineBetween(45, gy + 4, 51, gy + 1);
        d.fillStyle(0x0c2c32, 0.9);
        d.fillCircle(45, gy + 10, 2.6);
        d.lineStyle(1.5, 0x6ff0e8, 0.85);
        d.lineBetween(45, gy, 45, gy + 10);
        d.lineBetween(45, gy + 4, 51, gy + 1);
        d.fillStyle(0xd8fffc, 0.85);
        d.fillCircle(45, gy + 10, 1.5);
      }
      // The heart of its glyphs: a glowing seed at its chest.
      d.fillStyle(0x6ff0e8, 0.18);
      d.fillCircle(45, 56, 13);
      d.fillStyle(0xd8fffc, 0.9);
      d.fillCircle(45, 56, 3.2);
      // The red dust banked round its foot.
      for (let i = 0; i < 8; i++) {
        d.fillStyle(0x8a4a30, 0.6);
        d.fillCircle(24 + scatter(260, i) * 44, 106 + scatter(262, i) * 8, 4 + scatter(264, i) * 4);
      }
    });
    // The hull of a wrecked ship: a plate of dark alien metal seamed with
    // rivets and lit along its edge, its old glyph still glowing in the
    // coolant's light, so the frog rides the wreck across the coolant.
    bake('hull-raft', 96, 34, (d) => {
      d.fillStyle(0x1a1c26, 1);
      d.fillRoundedRect(6, 6, 84, 20, 8);
      d.fillStyle(0x3a3e4c, 1);
      d.fillRoundedRect(9, 8, 78, 14, 6);
      d.fillStyle(0x6a7286, 0.5);
      d.fillRect(14, 9, 68, 3);
      d.lineStyle(1.4, 0x14161e, 0.8);
      for (let i = 0; i < 5; i++) d.lineBetween(20 + i * 14, 8, 20 + i * 14, 26);
      // Its old glyph, still lit.
      d.lineStyle(1.6, 0x6ff0e8, 0.8);
      d.lineBetween(44, 12, 44, 21);
      d.lineBetween(44, 15, 51, 12);
      d.fillStyle(0xd8fffc, 0.85);
      d.fillCircle(44, 21, 1.4);
      // Its rivets.
      d.fillStyle(0x9aa4b8, 0.7);
      for (let i = 0; i < 6; i++) d.fillCircle(12 + i * 14.4, 24, 1.4);
    });
    g.destroy();
    return;
  }
  if (universe.key === 'bog') {
    // An old cypress gone grey with age: its crown hung with curtains of grey
    // moss, its knees standing out of the mud round its foot, so the Open Bog
    // keeps a tree the classic swamp never grew.
    bake('tree-4', 120, 140, (d) => {
      softShadow(d, 66, 128, 74, 17, 0.15);
      trunk(d, 60, 66, 126, 8, 14, 0x35291a, 0x1e150c, 0x5e4a30, 3);
      canopy(d, 60, 54, 42, LEAVES.cypress, 57, 0.88, true);
      // The curtains of moss hanging from the crown, long and grey-green.
      for (let i = 0; i < 16; i++) {
        const a = Math.PI * (0.08 + scatter(57, i + 300) * 0.84);
        const x0 = 60 + Math.cos(a) * 38;
        const y0 = 54 + Math.sin(a) * 33;
        const len = 12 + scatter(57, i + 320) * 22;
        const sway = (scatter(57, i + 340) - 0.5) * 4;
        const pts = [];
        for (let k = 0; k <= 4; k++) {
          const f = k / 4;
          pts.push({ x: x0 + sway * f, y: y0 + len * f });
        }
        d.lineStyle(1.6, i % 3 ? 0x8fa890 : 0x6f8478, 0.55);
        for (let k = 0; k < pts.length - 1; k++) d.lineBetween(pts[k].x, pts[k].y, pts[k + 1].x, pts[k + 1].y);
        const end = pts[pts.length - 1];
        d.fillStyle(0xb8c8a8, 0.55);
        d.fillCircle(end.x, end.y, 0.9);
      }
      // The warm tips catching the first sun on the upper left.
      d.fillStyle(LEAVES.cypress.rim, 0.45);
      for (let i = 0; i < 12; i++) {
        const a = Math.PI * (1.05 + scatter(57, i + 400) * 0.7);
        d.fillCircle(60 + Math.cos(a) * 34, 54 + Math.sin(a) * 30, 1.8 + scatter(57, i + 420) * 1.4);
      }
      // Its knees standing out of the mud at its foot.
      for (const [kx, ky, kh] of [[44, 127, 8], [76, 128, 7], [86, 124, 5]]) {
        d.fillStyle(0x2a2014, 1);
        d.fillEllipse(kx, ky, kh * 0.9, kh * 1.9);
        d.fillStyle(0x5e4a30, 0.8);
        d.fillEllipse(kx - 1, ky - kh * 0.3, kh * 0.4, kh * 1.1);
      }
    });
    // Blue-flag irises: sword leaves rising from the bank with a bloom of
    // violet or blue petals, its falls drooping and its standards upright
    // over a gold throat, so the bayou's flowers are not all the same flower.
    const irisLeaf = { deep: 0x1f3a22, body: 0x4f7a42, mid: 0x35602e, edge: 0x6f9a54, rim: 0xa8cc7c };
    const irisBloom = [
      { petal: 0x8f6fe0, lit: 0xc8b4ff, fall: 0x5f4ab0, heart: 0xf2c266 },
      { petal: 0x6f9fe8, lit: 0xb4d8ff, fall: 0x4a74b8, heart: 0xf2c266 }
    ];
    for (let v = 0; v < 2; v++) {
      bake(`iris-${v}`, 26, 32, (d) => {
        d.fillStyle(0x0c1a12, 0.26);
        d.fillEllipse(13, 30, 15, 4.4);
        const pal = irisBloom[v];
        for (let i = 0; i < 4; i++) {
          const a = -Math.PI / 2 + (i - 1.5) * 0.34 + (v ? 0.08 : -0.08);
          bladeAt(d, 13 + (i - 1.5) * 0.5, 30, 15 + (i % 2) * 4, a, 1.9, irisLeaf, i % 2 ? 0.35 : 0);
        }
        d.lineStyle(1.5, irisLeaf.body, 1);
        d.lineBetween(13, 30, 13, 14);
        for (let i = 0; i < 3; i++) {
          const up = -Math.PI / 2 + (i - 1) * 0.56;
          leafAt(d, 13, 13, 8.4, 3.1, up, { body: pal.petal, mid: pal.fall, rim: pal.lit }, 0.5);
          const down = Math.PI / 2 + (i - 1) * 0.78;
          leafAt(d, 13, 13, 9.6, 3.6, down, { body: pal.fall, mid: pal.petal, rim: pal.lit }, 0.2);
        }
        d.fillStyle(pal.heart, 1);
        d.fillCircle(13, 13, 2.2);
        d.fillStyle(0xfff2c0, 0.9);
        d.fillCircle(12.6, 12.6, 0.9);
      });
    }
    // A buttonbush: a low bush of the bank hung with round white buttons of
    // flowers, so the bayou's scrub is dotted with pale blossom.
    bake('buttonbush', 92, 84, (d) => {
      softShadow(d, 50, 76, 64, 14, 0.15);
      canopy(d, 46, 50, 33, LEAVES.bush, 29, 0.66);
      for (let i = 0; i < 14; i++) {
        const a = scatter(29, i + 900) * Math.PI * 2;
        const rad = 30 * (0.18 + scatter(29, i + 920) * 0.74);
        const x = 46 + Math.cos(a) * rad;
        const y = 50 + Math.sin(a) * rad * 0.66;
        d.fillStyle(0xe8f0e4, 1);
        d.fillCircle(x, y, 2.8);
        d.fillStyle(0xffffff, 0.95);
        d.fillCircle(x - 0.5, y - 0.5, 1.5);
        d.fillStyle(0xbfd0b4, 0.8);
        d.fillCircle(x + 0.8, y + 0.8, 0.9);
      }
    });
    // The Elder Cypress: the Open Bog's landmark, an ancient cypress standing
    // clear of the spawn at the water's edge, knee-deep in the bayou with its
    // crown hung in grey moss and a warm light in the hollow of its trunk.
    bake('elder-cypress', 110, 130, (d) => {
      d.fillStyle(0x0c1f1c, 0.34);
      d.fillEllipse(58, 122, 92, 22);
      // The water of the bayou round its foot, ringed in pale light where it
      // stands.
      d.fillStyle(0x3f8a7a, 0.75);
      d.fillEllipse(56, 116, 84, 16);
      d.fillStyle(0x8fc8b4, 0.5);
      d.fillEllipse(52, 114, 60, 8);
      trunk(d, 55, 44, 112, 12, 22, 0x3a2c1a, 0x1f160c, 0x6a5336, 2);
      // Its knees, round the foot in the water.
      for (const [kx, ky, kh] of [[28, 116, 10], [84, 115, 9], [38, 121, 7]]) {
        d.fillStyle(0x1f160c, 1);
        d.fillEllipse(kx, ky, kh * 0.8, kh * 1.8);
        d.fillStyle(0x6a5336, 0.75);
        d.fillEllipse(kx - 1.2, ky - kh * 0.3, kh * 0.36, kh * 1);
      }
      // The hollow in its trunk, dark inside and lit warm from within.
      d.fillStyle(0x0c0906, 1);
      d.fillEllipse(53, 84, 9, 13);
      d.fillStyle(0xffe08a, 0.35);
      d.fillEllipse(53, 85, 6, 9);
      d.fillStyle(0xfff0c0, 0.85);
      d.fillCircle(53, 86, 2.4);
      d.lineStyle(1.2, 0x8a6a40, 0.6);
      d.strokeEllipse(53, 84, 10, 14);
      canopy(d, 55, 36, 40, LEAVES.cypress, 61, 0.86, true);
      // The curtains of grey moss hanging from the crown, long and heavy on
      // the elder tree.
      for (let i = 0; i < 22; i++) {
        const a = Math.PI * (0.06 + scatter(61, i + 500) * 0.88);
        const x0 = 55 + Math.cos(a) * 37;
        const y0 = 36 + Math.sin(a) * 32;
        const len = 14 + scatter(61, i + 520) * 26;
        const sway = (scatter(61, i + 540) - 0.5) * 6;
        const pts = [];
        for (let k = 0; k <= 5; k++) {
          const f = k / 5;
          pts.push({ x: x0 + sway * f, y: y0 + len * f });
        }
        d.lineStyle(1.8, i % 3 ? 0x8fa890 : 0x6f8478, 0.55);
        for (let k = 0; k < pts.length - 1; k++) d.lineBetween(pts[k].x, pts[k].y, pts[k + 1].x, pts[k + 1].y);
        const end = pts[pts.length - 1];
        d.fillStyle(0xb8c8a8, 0.55);
        d.fillCircle(end.x, end.y, 1);
      }
      // The warm tips of its crown catching the dawn on the upper left.
      d.fillStyle(0xffe4a8, 0.55);
      for (let i = 0; i < 12; i++) {
        const a = Math.PI * (1.05 + scatter(61, i + 400) * 0.7);
        d.fillCircle(55 + Math.cos(a) * 32, 36 + Math.sin(a) * 27, 1.6 + scatter(61, i + 420) * 1.4);
      }
    });
    g.destroy();
    return;
  }
  if (universe.key === 'tundra') {
    // Frosted reeds: pale dry gold blades with frost settled on their tips, so
    // the banks of the tundra catch the light even under the snow.
    const frostLeaf = { deep: 0x3a4a56, body: 0xc2a86a, mid: 0x94804c, edge: 0xd9c48e, rim: 0xf6fcff };
    const frostTip = (d, x, y) => {
      d.fillStyle(0xdff2ff, 0.25);
      d.fillCircle(x, y, 5.2);
      d.fillStyle(0xf8fdff, 0.95);
      d.fillCircle(x, y, 1.9);
      d.fillStyle(0xffffff, 0.95);
      d.fillCircle(x - 0.4, y - 0.4, 0.8);
    };
    for (let v = 0; v < 3; v++) {
      bake(`frost-reed-${v}`, 30, 74, (d) => {
        d.fillStyle(0x16242e, 0.26);
        d.fillEllipse(16, 72, 17, 5);
        const n = 5 + v;
        for (let i = 0; i < n; i++) {
          const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.14;
          const len = 34 + scatter(130 + v, i) * 16;
          bladeAt(d, 15 + (i - (n - 1) / 2) * 0.5, 74, len, a, 1.7, frostLeaf, i % 2 ? 0.4 : 0);
          if (i % 2 === 0) {
            frostTip(d, 15 + (i - (n - 1) / 2) * 0.5 + Math.cos(a) * len, 74 + Math.sin(a) * len);
          }
        }
      });
    }
    // Snowdrop clumps: low stems arching out from the snow, each hanging a
    // white bell, so the snowfield is dotted with small white flowers.
    bake('snowdrop', 34, 36, (d) => {
      d.fillStyle(0x16242e, 0.22);
      d.fillEllipse(17, 34, 22, 5);
      for (const [bx, lean, top] of [[17, -7, 20], [17, 1, 26], [17, 8, 17]]) {
        const pts = [];
        for (let i = 0; i <= 8; i++) {
          const t = i / 8;
          pts.push({ x: bx + lean * t * t, y: 34 - t * top });
        }
        d.lineStyle(1.6, 0x5f7f80, 1);
        for (let i = 0; i < pts.length - 1; i++) d.lineBetween(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
        const tipX = pts[pts.length - 1].x;
        const tipY = pts[pts.length - 1].y;
        // The hanging bell: a white drop under the tip of the stalk, its lip lit.
        d.fillStyle(0xb9dcea, 0.9);
        d.fillEllipse(tipX, tipY + 3.4, 5.4, 7.4);
        d.fillStyle(0xf8fdff, 1);
        d.fillEllipse(tipX, tipY + 2.8, 4.4, 6.2);
        d.fillStyle(0xffffff, 0.95);
        d.fillEllipse(tipX - 0.8, tipY + 1.8, 2, 2.6);
        d.fillStyle(0x9fd0c4, 0.8);
        d.fillCircle(tipX, tipY + 6.4, 1.1);
      }
    });
    // A frozen lily: an ice-rimmed pad carrying a cup of white-blue petals
    // round a bright heart, with a cold halo, so the meltwater is dotted with
    // ice in flower.
    bake('frost-bloom', 38, 34, (d) => {
      d.fillStyle(0x142430, 0.28);
      d.fillEllipse(19, 28, 30, 9);
      // The frozen pad: blue in its shadow, its rim and its lip white with ice.
      d.fillStyle(0x6f9fb0, 0.95);
      d.fillEllipse(19, 27, 30, 10);
      d.fillStyle(0xa8d8e4, 0.92);
      d.fillEllipse(19, 26.4, 28, 8.6);
      d.fillStyle(0xe8f8ff, 0.85);
      d.fillEllipse(16, 25.4, 13, 3.6);
      d.fillStyle(0xbfe8ff, 0.26);
      d.fillCircle(19, 15, 13);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        leafAt(
          d,
          19,
          16,
          11,
          4.2,
          a,
          { body: i % 2 ? 0xe8f8ff : 0xc4ecff, mid: 0x7fc0dc, rim: 0xffffff },
          i % 2 ? 0.6 : 0.3
        );
      }
      d.fillStyle(0xffffff, 1);
      d.fillCircle(19, 15, 3.4);
      d.fillStyle(0x8fd8f4, 0.95);
      d.fillCircle(19, 15, 2);
      d.fillStyle(0xf4fdff, 0.95);
      d.fillCircle(18.2, 14.2, 1.2);
    });
    // Snow-capped bushes: low evergreens in a deep frozen green, each with snow
    // settled over its crown, so the snowfield's edge is broken by white tufts
    // rather than by the swamp's summer scrub.
    const frostBush = [
      { deep: 0x0e1e26, body: 0x2c4a52, mid: 0x1a3238, edge: 0x40666c, rim: 0x86aeb0 },
      { deep: 0x0b1a22, body: 0x24404c, mid: 0x162a34, edge: 0x365c68, rim: 0x7aa2ac },
      { deep: 0x1a2c30, body: 0x3e5c5a, mid: 0x273e3e, edge: 0x55797a, rim: 0x9fc2ba }
    ];
    const snowCap = (d, cx, cy, w, h) => {
      // The snow lying on the crown: a soft blue underside, then the lit top.
      d.fillStyle(0x7fa8bc, 0.55);
      d.fillEllipse(cx, cy + h * 0.22, w, h * 0.9);
      d.fillStyle(0xdff2fb, 0.95);
      d.fillEllipse(cx, cy, w * 0.94, h * 0.78);
      d.fillStyle(0xffffff, 0.98);
      d.fillEllipse(cx - w * 0.08, cy - h * 0.12, w * 0.66, h * 0.5);
    };
    for (let v = 0; v < 3; v++) {
      bake(`frost-bush-${v}`, 92, 84, (d) => {
        d.fillStyle(0x16242e, 0.2);
        d.fillEllipse(50, 76, 64, 14);
        canopy(d, 46, 50, 33, frostBush[v], 33 + v * 14, 0.66);
        // Snow lying on the upper leaves, thick on one and thin on the next.
        snowCap(d, 44, 34 + v * 1.5, 44 - v * 6, 22 - v * 2);
        if (v === 1) snowCap(d, 56, 44, 30, 15);
        if (v === 2) {
          snowCap(d, 38, 46, 24, 12);
          snowCap(d, 58, 58, 18, 9);
        }
      });
    }
    // Icicle clusters: a frozen spray of blue-white ice spikes growing at the
    // cold water's edge, each lit along its face with frost caught on its point.
    for (let v = 0; v < 3; v++) {
      bake(`icicle-${v}`, 40, 48, (d) => {
        d.fillStyle(0x16242e, 0.24);
        d.fillEllipse(20, 44, 26, 6);
        d.fillStyle(0x6fa8c4, 0.3);
        d.fillEllipse(20, 34, 26, 16);
        const n = 4 + v;
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n;
          const bx = 8 + t * 24;
          const tall = 18 + scatter(160 + v, i) * 18 * (1 - Math.abs(t - 0.5) * 0.9);
          const lean = (t - 0.5) * 0.5;
          d.fillStyle(0x4a86a4, 1);
          d.fillTriangle(bx - 2.8, 44, bx + 2.8, 44, bx + lean * tall, 44 - tall);
          d.fillStyle(0x9fd4e8, 1);
          d.fillTriangle(bx - 1.4, 44, bx + 1.6, 44, bx + lean * tall, 44 - tall);
          d.fillStyle(0xf4fcff, 0.95);
          d.fillTriangle(bx - 0.5, 44 - tall * 0.45, bx + 0.9, 44 - tall * 0.45, bx + lean * tall, 44 - tall);
          d.fillStyle(0xdff4ff, 0.5);
          d.fillCircle(bx + lean * tall, 44 - tall, 2.2);
        }
      });
    }
    // The Glass Fall: the tundra's landmark, a frozen waterfall pouring off a
    // snow-capped cliff into a frozen pool. It has to say what it is from across
    // the snowfield, so it is built from three shapes read at any distance: one
    // dark cliff, one bright sheet of ice down the middle of it with white foam
    // frozen at each step, and a wide pale pool at its foot. A cold halo sits
    // behind it and a few glints are caught in the ice.
    bake('glass-fall', 110, 126, (d) => {
      d.fillStyle(0xbfe8ff, 0.14);
      d.fillCircle(55, 60, 50);
      d.fillStyle(0x9fd8f4, 0.16);
      d.fillCircle(55, 64, 34);
      d.fillStyle(0x0d1c26, 0.3);
      d.fillEllipse(57, 113, 88, 18);
      // The frozen pool at its foot, dark-rimmed so it reads as water and not as
      // a stand the rock sits on: deep blue ringed in ice, white where the water
      // froze over.
      d.fillStyle(0x1c4c66, 1);
      d.fillEllipse(55, 108, 88, 18);
      d.fillStyle(0x3f8cb0, 1);
      d.fillEllipse(55, 107.4, 80, 14);
      d.fillStyle(0x79bfda, 1);
      d.fillEllipse(55, 107, 68, 10);
      d.fillStyle(0xcdeffb, 0.95);
      d.fillEllipse(55, 106.4, 50, 6.6);
      d.fillStyle(0xf4fcff, 0.85);
      d.fillEllipse(50, 105.8, 24, 3);
      // The cliff behind the fall: one dark headland, its crest nearly flat, lit
      // down its left face and deep in shade on its right, edged in near black
      // so it stands out against the pale snow.
      const cliff = [
        { x: 22, y: 104 },
        { x: 21, y: 76 },
        { x: 25, y: 50 },
        { x: 31, y: 34 },
        { x: 42, y: 28 },
        { x: 55, y: 27 },
        { x: 69, y: 28 },
        { x: 79, y: 34 },
        { x: 85, y: 50 },
        { x: 89, y: 76 },
        { x: 88, y: 104 }
      ];
      d.fillStyle(0x2b4553, 1);
      d.fillPoints(cliff, true);
      d.fillStyle(0x456b7e, 1);
      d.fillPoints(
        [
          { x: 25, y: 102 },
          { x: 24, y: 76 },
          { x: 28, y: 52 },
          { x: 34, y: 38 },
          { x: 42, y: 33 },
          { x: 43, y: 46 },
          { x: 37, y: 66 },
          { x: 35, y: 102 }
        ],
        true
      );
      d.fillStyle(0x1a2f3b, 0.85);
      d.fillPoints(
        [
          { x: 69, y: 30 },
          { x: 79, y: 36 },
          { x: 85, y: 52 },
          { x: 88, y: 76 },
          { x: 87, y: 103 },
          { x: 77, y: 103 },
          { x: 77, y: 62 }
        ],
        true
      );
      d.lineStyle(1.6, 0x16262f, 0.8);
      d.lineBetween(28, 64, 33, 80);
      d.lineBetween(33, 80, 30, 92);
      d.lineBetween(82, 54, 79, 72);
      d.lineBetween(79, 72, 83, 88);
      d.lineStyle(2.6, 0x14232d, 1);
      d.strokePoints(cliff, true);
      // The fall: one sheet of ice down the middle of the cliff, narrow at the
      // lip and spreading as it drops, so its own shape says water coming down.
      d.fillStyle(0x143f5c, 1);
      d.fillPoints(
        [
          { x: 39, y: 29 },
          { x: 71, y: 29 },
          { x: 74, y: 54 },
          { x: 79, y: 84 },
          { x: 80, y: 102 },
          { x: 30, y: 102 },
          { x: 31, y: 84 },
          { x: 36, y: 54 }
        ],
        true
      );
      d.fillStyle(0x3d92bd, 1);
      d.fillPoints(
        [
          { x: 41, y: 31 },
          { x: 69, y: 31 },
          { x: 72, y: 54 },
          { x: 77, y: 84 },
          { x: 78, y: 100 },
          { x: 32, y: 100 },
          { x: 33, y: 84 },
          { x: 38, y: 54 }
        ],
        true
      );
      // Its lit left flank and its deep right, so the sheet reads round and wet,
      // with a thread of white light down it.
      d.fillStyle(0x7cc7e5, 1);
      d.fillPoints(
        [
          { x: 42, y: 32 },
          { x: 50, y: 32 },
          { x: 49, y: 60 },
          { x: 45, y: 99 },
          { x: 33, y: 99 },
          { x: 34, y: 84 },
          { x: 39, y: 56 }
        ],
        true
      );
      d.fillStyle(0x1c5b80, 0.85);
      d.fillPoints(
        [
          { x: 61, y: 32 },
          { x: 69, y: 32 },
          { x: 72, y: 56 },
          { x: 77, y: 99 },
          { x: 65, y: 99 },
          { x: 64, y: 72 }
        ],
        true
      );
      d.fillStyle(0xe6f8ff, 0.8);
      d.fillRoundedRect(42.5, 35, 2.6, 44, 1.3);
      d.fillRoundedRect(36, 62, 2.2, 30, 1.1);
      // Its frozen steps: white foam caught at each shelf of the fall, with
      // rounded drips hung under each, so it reads as a cascade stopped in ice.
      for (const [cy, cw] of [[48, 38], [68, 46], [88, 54]]) {
        d.fillStyle(0x9bd4ed, 0.95);
        d.fillEllipse(55, cy + 2.6, cw, 11);
        d.fillStyle(0xecfbff, 1);
        d.fillEllipse(55, cy, cw - 3, 7.4);
        d.fillStyle(0xc6e9f8, 0.95);
        for (let i = -2; i <= 2; i++) d.fillCircle(55 + i * (cw / 6), cy + 4.6, 2.2);
      }
      // Where it meets the pool: a mound of frozen spray, white-capped, built up
      // round the foot of the fall.
      d.fillStyle(0x8fcbe4, 1);
      d.fillEllipse(55, 99, 52, 17);
      d.fillStyle(0xcdeefb, 1);
      d.fillEllipse(55, 97, 42, 12);
      d.fillStyle(0xf6fdff, 1);
      for (const [bx, by, br] of [[43, 94, 6], [55, 91, 7.2], [67, 94, 5.8]]) d.fillCircle(bx, by, br);
      d.fillStyle(0xffffff, 0.95);
      for (const [bx, by, br] of [[43, 92.6, 3], [55, 89.2, 3.6], [67, 92.6, 2.9]]) d.fillCircle(bx, by, br);
      // The snow on its crest, a thick drape hung over the rock in soft lobes,
      // blue along its hem and white on its crown, lying on the cliff rather than
      // sitting on it like a lid.
      for (let i = 0; i < 8; i++) {
        const sx = 29 + i * 7.3;
        const sy = 30 - Math.sin(((i + 0.5) / 8) * Math.PI) * 7;
        d.fillStyle(0xb6d6e8, 1);
        d.fillEllipse(sx, sy + 4.6, 15, 12);
      }
      for (let i = 0; i < 8; i++) {
        const sx = 29 + i * 7.3;
        const sy = 30 - Math.sin(((i + 0.5) / 8) * Math.PI) * 7;
        d.fillStyle(0xe9f8ff, 1);
        d.fillEllipse(sx, sy, 14, 9.6);
      }
      for (let i = 2; i < 6; i++) {
        const sx = 29 + i * 7.3;
        const sy = 30 - Math.sin(((i + 0.5) / 8) * Math.PI) * 7;
        d.fillStyle(0xffffff, 0.95);
        d.fillEllipse(sx - 1, sy - 2, 8, 3.6);
      }
      // Icicles hanging from the snow hem either side of the fall and from the
      // cliff's shoulders, sharp and lit, so the cold shows in the silhouette.
      for (const [ix, iy, il] of [[25, 37, 9], [30, 38, 12], [80, 38, 12], [85, 37, 9], [36, 36, 7], [74, 36, 7]]) {
        d.fillStyle(0x8fd0ea, 1);
        d.fillTriangle(ix - 2.4, iy, ix + 2.4, iy, ix, iy + il);
        d.fillStyle(0xf4fcff, 0.95);
        d.fillTriangle(ix - 0.9, iy, ix + 0.4, iy, ix - 0.2, iy + il * 0.72);
      }
      // Its slow sparkle: a few glints caught in the ice, each ringed in white.
      for (const [sx, sy, sr] of [[45, 42, 2.4], [66, 60, 2], [50, 80, 2.2], [70, 46, 1.7], [40, 70, 1.6]]) {
        d.fillStyle(0xbfe8ff, 0.3);
        d.fillCircle(sx, sy, sr * 2.6);
        d.fillStyle(0xffffff, 0.95);
        d.fillCircle(sx, sy, sr * 0.6);
      }
    });
    // A flat ice floe seen from above: a slab of pale meltwater ice with a
    // brighter rim, a blue heart, and cracks frozen through it.
    bake('ice-floe', 96, 34, (d) => {
      d.fillStyle(0x6fa8c0, 1);
      d.fillRoundedRect(2, 7, 92, 20, 9);
      d.fillStyle(0x9fd4e6, 1);
      d.fillRoundedRect(4.5, 9, 87, 16, 8);
      d.fillStyle(0xdff4fb, 0.95);
      d.fillRoundedRect(8, 11, 80, 5.4, 3);
      d.fillStyle(0xffffff, 0.7);
      d.fillRoundedRect(14, 12, 40, 2.4, 1.2);
      d.lineStyle(1.3, 0x4f8aa8, 0.7);
      for (let i = 0; i < 5; i++) d.lineBetween(18 + i * 14, 11, 23 + i * 14, 23);
      d.lineStyle(1.2, 0x4f8aa8, 0.5);
      d.lineBetween(10, 18, 88, 16);
      d.lineStyle(1.6, 0x3f7490, 0.9);
      d.strokeRoundedRect(2, 7, 92, 20, 9);
      d.fillStyle(0x5f96b0, 1);
      d.fillEllipse(10, 17, 9, 7);
      d.fillEllipse(86, 18, 8, 6);
      d.fillStyle(0xdff4fb, 0.8);
      d.fillEllipse(9, 15.4, 4, 2.2);
    });
    // Frost pads: pale ice-crusted pads with a bright rim and frozen veins,
    // floating on the meltwater, one in each of two frosts.
    for (const [key, pal] of [
      ['frost-pad-0', { leaf: 0x9fd0dc, light: 0xdff4fa, rim: 0x4f8aa8, vein: 0x6fa8c0 }],
      ['frost-pad-1', { leaf: 0x8fc0d0, light: 0xcfe8f4, rim: 0x3f7a9a, vein: 0x5f98b0 }]
    ]) {
      bake(key, 48, 48, (d) => {
        const rim = [];
        const lobes = 22;
        for (let i = 0; i < lobes; i++) {
          const a = (i / lobes) * Math.PI * 2;
          const rad = 21 * (0.97 + (i % 2 ? 0.035 : 0));
          rim.push({ x: 24 + Math.cos(a) * rad, y: 24 + Math.sin(a) * rad });
        }
        d.fillStyle(pal.leaf, 1);
        d.fillPoints(rim, true);
        d.fillStyle(pal.light, 0.55);
        d.fillCircle(20, 19, 11);
        d.fillStyle(pal.vein, 1);
        d.fillTriangle(24, 24, 45, 14, 45, 34);
        d.lineStyle(1.2, pal.vein, 0.7);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + 0.2;
          if (Math.cos(a) > 0.75) continue;
          d.lineBetween(24, 24, 24 + Math.cos(a) * 18, 24 + Math.sin(a) * 18);
        }
        // The ice crystals beaded on its frozen leaf.
        d.fillStyle(0xffffff, 0.8);
        d.fillCircle(16, 17, 2.1);
        d.fillCircle(31, 22, 1.5);
        d.lineStyle(1.6, pal.rim, 0.9);
        d.strokePoints(rim, true);
      });
    }
    g.destroy();
    return;
  }
  if (universe.key === 'glade') {
    // A glowing bead: a soft halo of its colour with a bright heart, so the
    // glade's plants and pools carry small points of light in the dark.
    const glowDot = (d, x, y, col, r) => {
      d.fillStyle(col, 0.18);
      d.fillCircle(x, y, r * 2.8);
      d.fillStyle(col, 0.9);
      d.fillCircle(x, y, r);
      d.fillStyle(0xffffff, 0.9);
      d.fillCircle(x - r * 0.3, y - r * 0.3, r * 0.4);
    };
    const glowCols = [0x6ff0e8, 0x9fffc8, 0xff9fd8];
    // Hanging glow-vines: thin vines arching out over the banks, dark green
    // with a lit edge, every bud and every tip carrying a point of light.
    const vineLeaf = { deep: 0x0c2620, body: 0x1f5a48, mid: 0x153c32, edge: 0x2f7a62, rim: 0x8ff0d4 };
    for (let v = 0; v < 3; v++) {
      bake(`lumen-vine-${v}`, 30, 74, (d) => {
        d.fillStyle(0x060e12, 0.28);
        d.fillEllipse(16, 72, 17, 5);
        const n = 2 + v;
        for (let i = 0; i < n; i++) {
          const sway = (i - (n - 1) / 2) * 6;
          const pts = [];
          for (let j = 0; j <= 10; j++) {
            const t = j / 10;
            pts.push({ x: 15 + sway * t + Math.sin(t * 2.6 + i) * 6, y: 72 - t * (44 + v * 8 + i * 4) });
          }
          d.lineStyle(2.1, vineLeaf.mid, 1);
          for (let j = 0; j < pts.length - 1; j++) d.lineBetween(pts[j].x, pts[j].y, pts[j + 1].x, pts[j + 1].y);
          d.lineStyle(1.1, vineLeaf.edge, 0.85);
          for (let j = 0; j < pts.length - 1; j++) d.lineBetween(pts[j].x - 0.6, pts[j].y, pts[j + 1].x - 0.6, pts[j + 1].y);
          for (let j = 2; j < pts.length; j++) {
            const p = pts[j];
            const side = j % 2 ? 1 : -1;
            leafAt(d, p.x, p.y, 7, 3, -Math.PI / 2 + side * 0.9, vineLeaf, j % 3 === 0 ? 0.5 : 0);
            // A glowing bud at every fourth joint, so the vine carries a few
            // points of light rather than a string of them.
            if (j % 4 === 1) {
              glowDot(d, p.x + side * 3, p.y + 2, glowCols[(i + j) % 3], 1.6);
            }
          }
          const end = pts[pts.length - 1];
          glowDot(d, end.x, end.y, glowCols[(v + i) % 3], 2);
        }
      });
    }
    // A glow-fern: its fronds arch out dark from the moss, each leaflet edged
    // faintly in light and each tip lit with a glow of its own.
    const glowFern = { deep: 0x0a1e18, body: 0x1c5244, mid: 0x123a30, edge: 0x2a6c5a, rim: 0x7ff0d4 };
    bake('lumen-fern', 44, 46, (d) => {
      d.fillStyle(0x060e12, 0.26);
      d.fillEllipse(22, 44, 20, 4.5);
      for (const [baseX, height, flip] of [[20, 40, 1], [26, 32, -1], [16, 27, 1]]) {
        const pts = [];
        for (let i = 0; i <= 12; i++) {
          const t = i / 12;
          pts.push({ x: baseX + Math.sin(t * 1.9) * 13 * flip, y: 44 - t * height });
        }
        d.lineStyle(1.7, glowFern.mid, 1);
        for (let i = 0; i < pts.length - 1; i++) d.lineBetween(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
        for (let i = 1; i < pts.length - 1; i++) {
          const p = pts[i];
          const w = (8 - i * 0.4) * (height / 40);
          leafAt(d, p.x, p.y, w, w * 0.26, -Math.PI / 2 - 0.7 * flip, glowFern, i < 6 ? 0.45 : 0);
          leafAt(d, p.x, p.y - 1.2, w * 0.9, w * 0.24, -Math.PI / 2 + 0.7 * flip, glowFern, 0);
        }
        const tip = pts[pts.length - 1];
        glowDot(d, tip.x, tip.y - 1, flip > 0 ? 0x7ff0e4 : 0x9fffc8, 2.1);
      }
    });
    // A spirit flower: a pale stem rising out of the moss to a bloom of light,
    // its petals cyan and soft rose round a bright heart under a soft halo.
    bake('lumen-spirit', 30, 36, (d) => {
      d.fillStyle(0x060e12, 0.24);
      d.fillEllipse(15, 34, 18, 4.5);
      d.lineStyle(1.6, 0x1f5a48, 1);
      d.lineBetween(15, 34, 15, 17);
      d.lineBetween(15, 22, 19, 17);
      d.fillStyle(0x8ff4f0, 0.2);
      d.fillCircle(15, 13, 13);
      d.fillStyle(0xffa8dc, 0.18);
      d.fillCircle(15, 13, 9);
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI / 2 + ((i - 3) / 3.5) * 2.2;
        const col =
          i % 2
            ? { body: 0xffb0e0, mid: 0xd878b4, rim: 0xfff0fa }
            : { body: 0xa8f4f4, mid: 0x5fc4cc, rim: 0xf4ffff };
        leafAt(d, 15, 15, 11, 4.4, a, col, i % 2 ? 0.45 : 0.25);
      }
      d.fillStyle(0xffffff, 0.95);
      d.fillCircle(15, 14.5, 2.6);
      d.fillStyle(0xffd8f0, 0.9);
      d.fillCircle(15, 14.5, 1.4);
    });
    // Giant glowing mushrooms: a broad lit cap on a pale stem, its halo and
    // its spots glowing cyan, rose or mint, with one small companion growing
    // at its foot in the same light.
    const mushPal = [
      { cap: 0x2f8fa0, capLit: 0x8ff4f8, glow: 0x6ff0f0, rim: 0x1c5a6a, stem: 0xb8c8c0 },
      { cap: 0xc0609c, capLit: 0xffb0dc, glow: 0xff9fd8, rim: 0x7a3860, stem: 0xcfc0c4 },
      { cap: 0x3f9a7c, capLit: 0xa8ffcc, glow: 0x8fffc0, rim: 0x22604a, stem: 0xc2ccc0 }
    ];
    for (let v = 0; v < 3; v++) {
      bake(`lumen-mush-${v}`, 92, 84, (d) => {
        const pal = mushPal[v];
        d.fillStyle(0x060e12, 0.22);
        d.fillEllipse(50, 76, 62, 13);
        d.fillStyle(pal.glow, 0.14);
        d.fillCircle(46, 40, 40);
        d.fillStyle(pal.glow, 0.16);
        d.fillCircle(46, 40, 28);
        // The pale stem, shaded on its right side and lit on its left.
        d.fillStyle(pal.stem, 0.95);
        d.fillRoundedRect(39, 40, 14, 34, 7);
        d.fillStyle(0x5f7f7a, 0.35);
        d.fillRoundedRect(47, 42, 6, 32, 3);
        d.fillStyle(0xffffff, 0.4);
        d.fillRoundedRect(40, 42, 3, 28, 1.5);
        // The cap: a broad dome, deep in its colour, lit on its crown and
        // ringed with a bright rim underneath.
        d.fillStyle(pal.rim, 1);
        d.fillEllipse(46, 34, 68, 34);
        d.fillStyle(pal.cap, 1);
        d.fillEllipse(46, 33, 62, 29);
        d.fillStyle(pal.capLit, 0.85);
        d.fillEllipse(42, 28, 42, 15);
        d.fillStyle(pal.glow, 0.3);
        d.fillEllipse(46, 38, 54, 10);
        for (const [gx, gy, gr] of [[28, 32, 2.8], [40, 24, 2.2], [54, 27, 3], [64, 33, 2.2], [45, 36, 1.8]]) {
          d.fillStyle(pal.capLit, 0.35);
          d.fillCircle(gx, gy, gr * 2.4);
          d.fillStyle(0xffffff, 0.85);
          d.fillCircle(gx, gy, gr * 0.8);
        }
        // The small companion at its foot, in the same light.
        d.fillStyle(pal.stem, 0.9);
        d.fillRoundedRect(66, 58, 5, 16, 2.5);
        d.fillStyle(pal.rim, 1);
        d.fillEllipse(68, 56, 20, 11);
        d.fillStyle(pal.cap, 1);
        d.fillEllipse(68, 55, 17, 8.6);
        d.fillStyle(pal.glow, 0.3);
        d.fillCircle(68, 54, 9);
        d.fillStyle(0xffffff, 0.8);
        d.fillCircle(66, 53, 1.6);
      });
    }
    // Luminous lily pads: a round pad edged in light with glowing veins and
    // beads on it, one in cyan and one in soft rose, under a halo on the water.
    for (const [key, pal] of [
      ['lumen-pad-0', { leaf: 0x1f6a68, light: 0x5fe0d8, rim: 0x8ff4ec, glow: 0x6ff0e8, vein: 0x2f8a82 }],
      ['lumen-pad-1', { leaf: 0x2a5f6e, light: 0x8fb8d8, rim: 0xffb0e0, glow: 0xff9fd8, vein: 0x3f7f9a }]
    ]) {
      bake(key, 48, 48, (d) => {
        d.fillStyle(pal.glow, 0.16);
        d.fillCircle(24, 24, 23);
        const rim = [];
        const lobes = 22;
        for (let i = 0; i < lobes; i++) {
          const a = (i / lobes) * Math.PI * 2;
          const rad = 20 * (0.97 + (i % 2 ? 0.04 : 0));
          rim.push({ x: 24 + Math.cos(a) * rad, y: 24 + Math.sin(a) * rad });
        }
        d.fillStyle(pal.leaf, 1);
        d.fillPoints(rim, true);
        d.fillStyle(pal.light, 0.55);
        d.fillCircle(20, 19, 10.5);
        d.fillStyle(pal.vein, 1);
        d.fillTriangle(24, 24, 42, 16, 42, 32);
        d.lineStyle(1.3, pal.vein, 0.6);
        d.lineBetween(24, 24, 41, 17);
        d.lineBetween(24, 24, 41, 31);
        d.lineStyle(1.2, pal.glow, 0.7);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + 0.2;
          if (Math.cos(a) > 0.72) continue;
          d.lineBetween(24, 24, 24 + Math.cos(a) * 17, 24 + Math.sin(a) * 17);
        }
        d.fillStyle(0xffffff, 0.75);
        d.fillCircle(16, 17, 2.2);
        d.fillCircle(31, 22, 1.6);
        d.fillCircle(22, 33, 1.3);
        d.lineStyle(1.6, pal.rim, 0.9);
        d.strokePoints(rim, true);
      });
    }
    // A luminous lily in bloom: petals of cyan and soft rose round a bright
    // heart, with a soft halo, so the pads glow as they open.
    bake('lumen-bloom', 26, 26, (d) => {
      d.fillStyle(0x8ff4f0, 0.22);
      d.fillCircle(13, 13, 13);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const col =
          i % 2
            ? { body: 0xffb0e0, mid: 0xd878b4, rim: 0xfff0fa }
            : { body: 0xa8f4f4, mid: 0x5fc4cc, rim: 0xf4ffff };
        leafAt(d, 13, 13, 10, 4, a, col, i % 2 ? 0.5 : 0.25);
      }
      d.fillStyle(0xffffff, 0.95);
      d.fillCircle(13, 13, 3);
      d.fillStyle(0xffe8f8, 0.9);
      d.fillCircle(13, 13, 1.6);
    });
    // The Elder Lamp: the glade's landmark, a great mushroom tree whose cap
    // glows, with a ring of light under it, standing at the edge of a pool.
    bake('elder-lamp', 120, 150, (d) => {
      d.fillStyle(0x6ff0e0, 0.12);
      d.fillCircle(60, 58, 58);
      d.fillStyle(0x9fffe0, 0.14);
      d.fillCircle(60, 58, 38);
      d.fillStyle(0x040a0e, 0.34);
      d.fillEllipse(64, 138, 90, 20);
      // Its great trunk, the roots spreading out at its foot, shaded on the
      // right and lit along the left.
      d.fillStyle(0x1c3a32, 1);
      d.fillPoints(
        [
          { x: 44, y: 132 },
          { x: 52, y: 82 },
          { x: 50, y: 62 },
          { x: 70, y: 62 },
          { x: 68, y: 82 },
          { x: 78, y: 132 },
          { x: 88, y: 136 },
          { x: 38, y: 136 }
        ],
        true
      );
      d.fillStyle(0x2c5a4c, 0.9);
      d.fillRoundedRect(52, 66, 8, 62, 4);
      d.fillStyle(0x0f221d, 0.5);
      d.fillRoundedRect(64, 66, 6, 62, 3);
      d.lineStyle(1.4, 0x3f7a66, 0.55);
      for (let i = 0; i < 5; i++) d.lineBetween(52 + i * 2, 78 + i * 10, 68 - i * 2, 84 + i * 10);
      // The ring of light under its cap: a wide soft band round the stem,
      // then a slim bright core.
      d.fillStyle(0x6ff0e0, 0.3);
      d.fillEllipse(60, 64, 78, 22);
      d.fillStyle(0xbfffe8, 0.75);
      d.fillEllipse(60, 62, 56, 14);
      d.fillStyle(0xf4ffff, 0.95);
      d.fillEllipse(60, 61, 34, 8);
      // The cap: a huge dome, deep teal, lit on its crown and rimmed in glow.
      d.fillStyle(0x163f44, 1);
      d.fillEllipse(60, 44, 108, 52);
      d.fillStyle(0x1f5a62, 1);
      d.fillEllipse(60, 42, 100, 44);
      d.fillStyle(0x2f8a92, 0.95);
      d.fillEllipse(56, 34, 70, 24);
      d.fillStyle(0x8ff4ec, 0.5);
      d.fillEllipse(52, 28, 46, 13);
      d.lineStyle(2, 0x5fe0d0, 0.55);
      d.strokeEllipse(60, 48, 104, 46);
      for (const [gx, gy, gr] of [[32, 46, 3.4], [48, 30, 2.8], [66, 26, 3.6], [82, 34, 3], [92, 48, 2.4], [56, 48, 2.2], [72, 50, 2]]) {
        d.fillStyle(0xbfffe8, 0.3);
        d.fillCircle(gx, gy, gr * 2.5);
        d.fillStyle(0xffffff, 0.9);
        d.fillCircle(gx, gy, gr * 0.8);
      }
      // A few short glowing filaments hanging under the cap's edge.
      for (let i = 0; i < 6; i++) {
        const fx = 28 + i * 12;
        d.lineStyle(1.2, 0x7ff0e0, 0.55);
        d.lineBetween(fx, 62 + (i % 2) * 2, fx - 2 + (i % 3), 72 + (i % 3) * 4);
        d.fillStyle(0x9fffe8, 0.9);
        d.fillCircle(fx - 2 + (i % 3), 72 + (i % 3) * 4, 1.4);
      }
      // A few motes of its light, drifting around it.
      for (const [mx, my, mr] of [[26, 84, 1.8], [96, 90, 1.6], [40, 106, 1.4], [84, 108, 1.5], [58, 114, 1.2]]) {
        d.fillStyle(0xbfffe8, 0.28);
        d.fillCircle(mx, my, mr * 3);
        d.fillStyle(0xffffff, 0.9);
        d.fillCircle(mx, my, mr * 0.8);
      }
    });
    // A luminous lily-pad raft: glowing pads bound together as a raft, each
    // edged in light, with a small rose-and-cyan bloom on the middle pad.
    bake('lumen-raft', 96, 34, (d) => {
      for (const [px, py, pr] of [[20, 17, 15], [46, 16, 16], [74, 18, 14]]) {
        d.fillStyle(0x6ff0e0, 0.18);
        d.fillCircle(px, py, pr + 4);
        d.fillStyle(0x1f5f66, 1);
        d.fillCircle(px, py, pr);
        d.fillStyle(0x3f8f8a, 0.9);
        d.fillCircle(px - pr * 0.2, py - pr * 0.2, pr * 0.55);
        d.lineStyle(1.4, 0x8ff4ec, 0.85);
        d.strokeCircle(px, py, pr);
        d.lineStyle(1, 0x2f7f80, 0.8);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 + px;
          d.lineBetween(px, py, px + Math.cos(a) * (pr - 3), py + Math.sin(a) * (pr - 3));
        }
        d.fillStyle(0xffffff, 0.8);
        d.fillCircle(px - pr * 0.4, py - pr * 0.35, 1.5);
      }
      d.fillStyle(0xffb0e0, 0.3);
      d.fillCircle(46, 14, 8);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const col =
          i % 2
            ? { body: 0xffb0e0, mid: 0xd878b4, rim: 0xfff0fa }
            : { body: 0xa8f4f4, mid: 0x5fc4cc, rim: 0xf4ffff };
        leafAt(d, 46, 14, 6, 2.4, a, col, 0.3);
      }
      d.fillStyle(0xffffff, 0.95);
      d.fillCircle(46, 14, 1.8);
    });
    g.destroy();
    return;
  }
  if (universe.key === 'shrine') {
    // Cherry blossom trees: a dark trunk and a few limbs under a cloud of pale
    // pink blossom, its crowns lit from the upper left and shaded beneath, with
    // a drift of loose petals caught under the tree.
    const blossom = [
      { deep: 0x5a2a3a, body: 0xe8a0b8, mid: 0xc87890, edge: 0xf8c4d4, rim: 0xffeef4 },
      { deep: 0x4a4a5a, body: 0xf0d8e0, mid: 0xd0b0bc, edge: 0xffe8f0, rim: 0xffffff },
      { deep: 0x5a2438, body: 0xe088a8, mid: 0xb85c80, edge: 0xf0b0c8, rim: 0xffe4ee }
    ];
    for (let v = 0; v < 3; v++) {
      bake(`sakura-${v}`, 120, 140, (d) => {
        softShadow(d, 68, 128, 78, 18, 0.15);
        // Its dark trunk and the few limbs it splits into under the blossom.
        trunk(d, 60, 72 + v * 2, 126, 9, 15, 0x2f2116, 0x1a120a, 0x5f4630, 3 + v);
        const pal = blossom[v];
        // The cloud of blossom: a few crowns gathered into one, each lit from
        // the upper left and shaded underneath.
        canopy(d, 46, 48, 30, pal, 21 + v, 0.82);
        canopy(d, 72, 54, 26, pal, 34 + v, 0.8);
        canopy(d, 58, 34, 28, pal, 47 + v, 0.8);
        // A drift of loose petals caught under the blossom.
        for (let i = 0; i < 8; i++) {
          const px = 30 + scatter(200 + v, i) * 62;
          const py = 78 + scatter(210 + v, i) * 22;
          d.fillStyle(i % 2 ? 0xffd0e0 : 0xfff0f4, 0.7);
          d.fillEllipse(px, py, 5, 2.6);
        }
      });
    }
    // Spring reeds with pale tips: fresh green blades rising from the bank,
    // each lit along its edge and tipped with a pale cream head.
    const springLeaf = { deep: 0x1c3a24, body: 0x5f9a4c, mid: 0x3f7a3a, edge: 0x7fb866, rim: 0xcfe8a0 };
    for (let v = 0; v < 3; v++) {
      bake(`spring-reed-${v}`, 30, 74, (d) => {
        d.fillStyle(0x102018, 0.26);
        d.fillEllipse(16, 72, 17, 5);
        const n = 5 + v;
        for (let i = 0; i < n; i++) {
          const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.13;
          const len = 36 + scatter(230 + v, i) * 16;
          bladeAt(d, 15 + (i - (n - 1) / 2) * 0.5, 74, len, a, 1.7, springLeaf, i % 2 ? 0.4 : 0);
          if (i % 2 === 0) {
            const tx = 15 + (i - (n - 1) / 2) * 0.5 + Math.cos(a) * len;
            const ty = 74 + Math.sin(a) * len;
            d.fillStyle(0xfff0d8, 0.4);
            d.fillCircle(tx, ty, 4.6);
            d.fillStyle(0xf8e8cc, 0.95);
            d.fillEllipse(tx, ty, 4.2, 5);
            d.fillStyle(0xffffff, 0.9);
            d.fillCircle(tx - 0.6, ty - 1, 1.2);
          }
        }
      });
    }
    // A moss cushion: a low, soft mound of spring moss, with tiny petals of
    // blossom caught on it and a lit crown over its shaded foot.
    const cushion = { deep: 0x1c3a1e, body: 0x5a9444, mid: 0x3f7434, edge: 0x7fb85c, rim: 0xcfe8a0 };
    bake('moss-cushion', 44, 40, (d) => {
      d.fillStyle(0x102018, 0.24);
      d.fillEllipse(22, 36, 34, 10);
      canopy(d, 22, 24, 18, cushion, 71, 0.72);
      // A few pale petals lying on it, so the cushion is dusted in blossom.
      for (let i = 0; i < 7; i++) {
        const a = scatter(250, i) * Math.PI * 2;
        const rad = 12 * (0.2 + scatter(260, i) * 0.7);
        d.fillStyle(i % 2 ? 0xffd0e0 : 0xfff0f4, 0.85);
        d.fillEllipse(22 + Math.cos(a) * rad, 24 + Math.sin(a) * rad * 0.7, 4.4, 2.4);
      }
    });
    // Wisteria vines: green vine strands arching over the bank, hung with
    // drooping clusters of pale violet and lilac flowers.
    const wisteriaLeaf = { deep: 0x1c3a24, body: 0x4f8a48, mid: 0x35683a, edge: 0x6fa860, rim: 0xb8e09c };
    const lilacs = [0xb48cf0, 0xd0a8f8, 0x9f78e0];
    for (let v = 0; v < 3; v++) {
      bake(`wisteria-${v}`, 30, 74, (d) => {
        d.fillStyle(0x102018, 0.26);
        d.fillEllipse(16, 72, 17, 5);
        const n = 2 + (v % 2);
        for (let i = 0; i < n; i++) {
          const sway = (i - (n - 1) / 2) * 7;
          const pts = [];
          for (let j = 0; j <= 9; j++) {
            const t = j / 9;
            pts.push({ x: 15 + sway * t + Math.sin(t * 2.2 + i) * 5, y: 72 - t * (38 + v * 6) });
          }
          d.lineStyle(2, wisteriaLeaf.mid, 1);
          for (let j = 0; j < pts.length - 1; j++) d.lineBetween(pts[j].x, pts[j].y, pts[j + 1].x, pts[j + 1].y);
          d.lineStyle(1, wisteriaLeaf.edge, 0.8);
          for (let j = 0; j < pts.length - 1; j++) d.lineBetween(pts[j].x - 0.6, pts[j].y, pts[j + 1].x - 0.6, pts[j + 1].y);
          for (let j = 2; j < pts.length; j += 2) {
            const p = pts[j];
            leafAt(d, p.x, p.y, 7, 3, -Math.PI / 2 + (j % 4 ? 0.9 : -0.9), wisteriaLeaf, 0);
          }
          // Its drooping cluster of flowers, hanging under the top of the vine.
          const tip = pts[pts.length - 1];
          for (let k = 0; k < 5; k++) {
            const fy = tip.y + k * 3.4;
            d.fillStyle(lilacs[(v + k) % 3], 0.95 - k * 0.08);
            d.fillEllipse(tip.x, fy, 5.6 - k * 0.5, 4.4 - k * 0.3);
            d.fillStyle(0xfff0ff, 0.4);
            d.fillEllipse(tip.x - 0.8, fy - 0.8, 2.2, 1.4);
          }
        }
      });
    }
    // Broad lotus pads: round green pads edged in a darker rim, with glowing
    // water beaded on them and their veins out to the edge, one in each of two
    // greens for the pond.
    for (const [key, pal] of [
      ['shrine-pad-0', { leaf: 0x3f8f4f, light: 0x6fc47a, rim: 0x1f4f2a, vein: 0x2a6a3a }],
      ['shrine-pad-1', { leaf: 0x357f4f, light: 0x5fb872, rim: 0x1b3f2c, vein: 0x245a3a }]
    ]) {
      bake(key, 48, 48, (d) => {
        const rim = [];
        const lobes = 24;
        for (let i = 0; i < lobes; i++) {
          const a = (i / lobes) * Math.PI * 2;
          const rad = 21.5 * (0.97 + (i % 2 ? 0.035 : 0));
          rim.push({ x: 24 + Math.cos(a) * rad, y: 24 + Math.sin(a) * rad });
        }
        d.fillStyle(pal.leaf, 1);
        d.fillPoints(rim, true);
        d.fillStyle(pal.light, 0.55);
        d.fillCircle(20, 19, 12);
        // The notch cut in from its edge, and the edges of the cut.
        d.fillStyle(pal.vein, 1);
        d.fillTriangle(24, 24, 45, 15, 45, 33);
        d.lineStyle(1.4, pal.rim, 0.5);
        d.lineBetween(24, 24, 44, 16);
        d.lineBetween(24, 24, 44, 32);
        // Its veins, out from the middle to the rim.
        d.lineStyle(1.1, pal.vein, 0.65);
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2 + 0.15;
          if (Math.cos(a) > 0.75) continue;
          d.lineBetween(24, 24, 24 + Math.cos(a) * 19.5, 24 + Math.sin(a) * 19.5);
        }
        // Water beaded on it and its wet sheen, catching the light.
        d.fillStyle(0xe8fff4, 0.6);
        d.fillCircle(16, 17, 2.2);
        d.fillCircle(31, 22, 1.6);
        d.fillCircle(22, 33, 1.3);
        d.fillStyle(0xffffff, 0.1);
        d.fillEllipse(19, 17, 14, 8);
        d.lineStyle(1.4, pal.rim, 0.9);
        d.strokePoints(rim, true);
      });
    }
    // A lotus in bloom: pink petals opening round a gold heart, with a soft
    // halo, so the broad pads carry the blossom of the pond.
    bake('shrine-bloom', 30, 30, (d) => {
      d.fillStyle(0xffb0d0, 0.24);
      d.fillCircle(15, 15, 15);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const inner = i % 2 === 0;
        const len = inner ? 12 : 9;
        leafAt(d, 15, 15, len, len * 0.46, a, { body: inner ? 0xffc4dc : 0xffa2c8, mid: 0xd878a8, rim: 0xfff2f8 }, inner ? 0.55 : 0.15);
      }
      d.fillStyle(0xffd27a, 1);
      d.fillCircle(15, 15, 4);
      d.fillStyle(0xfff2c4, 0.9);
      d.fillCircle(14, 14, 1.8);
    });
    // The Shrine Gate: the garden's landmark, a small vermilion gate standing
    // over a channel, its pillars in the water and a soft gold plaque hung at
    // its heart, its upper lintel sweeping up at the ends.
    bake('shrine-gate', 110, 130, (d) => {
      d.fillStyle(0xffc8d8, 0.1);
      d.fillCircle(55, 62, 56);
      d.fillStyle(0xffd8a0, 0.12);
      d.fillCircle(55, 44, 34);
      d.fillStyle(0x12241c, 0.32);
      d.fillEllipse(56, 118, 92, 22);
      // The water under the gate, ringed in white where its pillars stand.
      d.fillStyle(0x3fa88c, 0.75);
      d.fillEllipse(55, 118, 82, 16);
      d.lineStyle(1.6, 0xcff0e4, 0.8);
      d.strokeEllipse(55, 118, 82, 16);
      for (const px of [30, 80]) {
        d.lineStyle(1.4, 0xe8fff4, 0.7);
        d.strokeEllipse(px, 118, 26, 8);
      }
      // Its two vermilion pillars, lit on the left and dark on the right, each
      // on a dark stone foot sunk in the water.
      for (const px of [30, 80]) {
        d.fillStyle(0x1a1c1a, 1);
        d.fillRoundedRect(px - 8, 112, 16, 12, 4);
        d.fillStyle(0xc0402e, 1);
        d.fillRoundedRect(px - 5.5, 44, 11, 70, 3);
        d.fillStyle(0xe85c42, 0.9);
        d.fillRoundedRect(px - 4, 46, 3.4, 66, 1.7);
        d.fillStyle(0x7a2620, 0.6);
        d.fillRoundedRect(px + 2, 46, 3.2, 66, 1.6);
      }
      // The lower beam through the pillars, vermilion and lit along its top.
      d.fillStyle(0x8a2c22, 1);
      d.fillRoundedRect(16, 54, 78, 9, 3);
      d.fillStyle(0xc0402e, 1);
      d.fillRoundedRect(16, 52, 78, 8, 3);
      d.fillStyle(0xe85c42, 0.75);
      d.fillRoundedRect(18, 53, 74, 2.4, 1.2);
      // The upper lintel, sweeping up at its ends like a shrine gate's, dark
      // beneath and vermilion with a lit top edge over it.
      d.fillStyle(0x4a1c16, 1);
      d.fillPoints(
        [
          { x: 8, y: 44 },
          { x: 16, y: 32 },
          { x: 94, y: 32 },
          { x: 102, y: 44 },
          { x: 94, y: 40 },
          { x: 16, y: 40 }
        ],
        true
      );
      d.fillStyle(0xe85c42, 1);
      d.fillPoints(
        [
          { x: 10, y: 34 },
          { x: 18, y: 28 },
          { x: 92, y: 28 },
          { x: 100, y: 34 },
          { x: 92, y: 36 },
          { x: 18, y: 36 }
        ],
        true
      );
      d.fillStyle(0xffa88a, 0.65);
      d.fillRoundedRect(22, 29.5, 66, 2.2, 1.1);
      // Its soft gold plaque hung at the middle, with a warm halo and a mark.
      d.fillStyle(0xffd27a, 0.25);
      d.fillCircle(55, 46, 15);
      d.fillStyle(0xffd27a, 1);
      d.fillRoundedRect(45, 38, 20, 15, 3);
      d.lineStyle(1.2, 0x8a5a1c, 0.8);
      d.strokeRoundedRect(45, 38, 20, 15, 3);
      d.fillStyle(0x6a4418, 0.85);
      d.fillRect(49, 42, 3, 7);
      d.fillRect(54, 42, 3, 7);
      d.fillRect(59, 42, 2, 7);
      d.fillRect(49, 45, 12, 2);
    });
    // A stone lantern: a grey stone foot, post and lamp house under a curved
    // roof, its window warm with light and a soft halo around it.
    bake('shrine-lantern', 26, 36, (d) => {
      d.fillStyle(0x10201a, 0.28);
      d.fillEllipse(13, 34, 18, 5);
      d.fillStyle(0x8a8f82, 1);
      d.fillRoundedRect(7, 30, 12, 5, 2);
      d.fillStyle(0x9a9f92, 1);
      d.fillRoundedRect(10, 18, 6, 13, 2);
      d.fillStyle(0xaab0a0, 1);
      d.fillRoundedRect(6, 10, 14, 9, 2);
      d.fillStyle(0x6f7468, 0.9);
      d.fillRect(16, 10, 4, 9);
      // Its window, warm with the light inside, and the curved roof over it.
      d.fillStyle(0xffd27a, 0.3);
      d.fillCircle(13, 14.5, 8);
      d.fillStyle(0xffe8b0, 1);
      d.fillRoundedRect(9, 12, 8, 5, 1.5);
      d.fillStyle(0x5f6458, 1);
      d.fillPoints(
        [
          { x: 3, y: 10 },
          { x: 8, y: 5 },
          { x: 18, y: 5 },
          { x: 23, y: 10 },
          { x: 18, y: 9 },
          { x: 8, y: 9 }
        ],
        true
      );
      d.fillStyle(0x9a9f92, 1);
      d.fillCircle(13, 4.5, 2);
    });
    // A drifting lotus raft: broad green pads bound together as a raft, edged
    // in a darker rim, with a pink lotus resting on the middle pad.
    bake('lotus-raft', 96, 34, (d) => {
      for (const [px, py, pr] of [[20, 17, 15], [46, 16, 16], [74, 18, 14]]) {
        d.fillStyle(0x1f4f2a, 1);
        d.fillCircle(px, py, pr);
        d.fillStyle(0x3f8f4a, 0.95);
        d.fillCircle(px - pr * 0.2, py - pr * 0.2, pr * 0.6);
        d.lineStyle(1.4, 0x1f4f2a, 0.9);
        d.strokeCircle(px, py, pr);
        d.lineStyle(1, 0x2f6a3a, 0.75);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + px;
          d.lineBetween(px, py, px + Math.cos(a) * (pr - 3), py + Math.sin(a) * (pr - 3));
        }
        d.fillStyle(0xe8fff4, 0.7);
        d.fillCircle(px - pr * 0.4, py - pr * 0.35, 1.5);
      }
      // The lotus bloom resting on the middle pad, pink petals round a gold heart.
      d.fillStyle(0xffb0d0, 0.28);
      d.fillCircle(46, 13, 10);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const col =
          i % 2
            ? { body: 0xffc0da, mid: 0xd878a8, rim: 0xfff2f8 }
            : { body: 0xff9ac4, mid: 0xc86a98, rim: 0xffe8f2 };
        leafAt(d, 46, 13, 8, 3.2, a, col, i % 2 ? 0.5 : 0.25);
      }
      d.fillStyle(0xffd27a, 1);
      d.fillCircle(46, 13, 2.4);
      d.fillStyle(0xfff2c4, 0.9);
      d.fillCircle(45.4, 12.4, 1);
    });
    g.destroy();
    return;
  }
  if (universe.key === 'ruins') {
    // Palm trees: a leaning trunk under a crown of long feathered fronds, lit
    // along the side the evening sun is on, with coconuts tucked under the
    // heart of the crown and a few fallen fronds on the sand beneath it.
    const palmLeaf = [
      { deep: 0x1f3a1c, body: 0x5f8a3c, mid: 0x3f6a2c, rim: 0xe8dc8a },
      { deep: 0x1c3a22, body: 0x4f8a46, mid: 0x346a32, rim: 0xcfe08e },
      { deep: 0x2c3a1a, body: 0x7f8a40, mid: 0x56622a, rim: 0xf0dc8a }
    ];
    for (let v = 0; v < 3; v++) {
      bake(`palm-${v}`, 120, 140, (d) => {
        softShadow(d, 68, 128, 78, 18, 0.15);
        // Its trunk, leaning a little out of the sand under the crown.
        trunk(d, 60, 68 + v * 2, 126, 7, 12, 0x7a6444, 0x3f3220, 0xb09060, 5 + v);
        const pal = palmLeaf[v];
        // The dark mass of the crown under the fronds, so the palm reads as
        // one tree against the sand rather than a fan of separate leaves.
        canopy(d, 62, 62, 34, { deep: pal.deep, body: pal.deep, mid: pal.mid, edge: pal.deep, rim: pal.mid }, 80 + v, 0.94, true);
        // Its long fronds, fallen away from the heart of the palm, each lit
        // along the side the evening sun is on.
        const n = 11;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + scatter(300 + v, i) * 0.26;
          const len = 44 + scatter(310 + v, i) * 14;
          const sunny = Math.cos(a) + Math.sin(a) < 0.1;
          leafAt(d, 62, 62, len, 8.2, a, pal, sunny ? 0.5 : 0.1);
          // The drooping tip of the frond, curling down at its end.
          const tx = 62 + Math.cos(a) * len * 0.9;
          const ty = 62 + Math.sin(a) * len * 0.9;
          leafAt(d, tx, ty, len * 0.28, 4.4, a + (i % 2 ? 0.55 : -0.55), pal, sunny ? 0.35 : 0.1);
        }
        // The coconuts tucked under the heart of the crown.
        d.fillStyle(0x3f2c1a, 1);
        d.fillCircle(57, 68, 5.2);
        d.fillCircle(67, 69, 4.8);
        d.fillStyle(0x7a5a36, 0.9);
        d.fillCircle(56, 66.6, 2.4);
        d.fillCircle(66, 67.6, 2.1);
        // A few fronds fallen on the sand under the palm.
        for (let i = 0; i < 5; i++) {
          const a = scatter(330 + v, i) * Math.PI * 2;
          const len = 22 + scatter(340 + v, i) * 12;
          leafAt(d, 68 + Math.cos(a) * 20, 98 + Math.sin(a) * 10, len, 4.6, a, pal, 0.15);
        }
      });
    }
    // Sea-grass tufts on the dunes: slender olive blades rising from the sand,
    // each lit along its edge and some tipped with a pale golden seed head.
    const duneLeaf = { deep: 0x2a3018, body: 0x7f8a44, mid: 0x56602c, edge: 0x9aa65a, rim: 0xe8dc98 };
    for (let v = 0; v < 3; v++) {
      bake(`seagrass-${v}`, 30, 74, (d) => {
        d.fillStyle(0x2a2414, 0.26);
        d.fillEllipse(16, 72, 17, 5);
        const n = 6 + v;
        for (let i = 0; i < n; i++) {
          const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.11;
          const len = 42 + scatter(350 + v, i) * 18;
          bladeAt(d, 15 + (i - (n - 1) / 2) * 0.5, 74, len, a, 1.3, duneLeaf, i % 2 ? 0.35 : 0);
          if (i % 2 === 0) {
            const tx = 15 + (i - (n - 1) / 2) * 0.5 + Math.cos(a) * len;
            const ty = 74 + Math.sin(a) * len;
            // Its pale seed head, bent just over the tip of its blade.
            d.fillStyle(0xf2e2a8, 0.45);
            d.fillEllipse(tx + 1.4, ty + 1, 5.4, 6.2);
            d.fillStyle(0xe8d48c, 0.95);
            d.fillEllipse(tx + 1.6, ty + 1.4, 3.6, 5);
            d.fillStyle(0xfff4c8, 0.9);
            d.fillCircle(tx + 1, ty + 0.2, 1.1);
          }
        }
      });
    }
    // A tide-pool anemone: a low ring of soft tentacles round a glowing
    // heart, rose and coral in turn, clinging to the stone in the sand.
    bake('anemone', 44, 40, (d) => {
      d.fillStyle(0x1a2018, 0.24);
      d.fillEllipse(22, 36, 34, 10);
      // The stone foot it clings to, dark under the tentacles.
      d.fillStyle(0x4a4636, 0.9);
      d.fillEllipse(22, 32, 26, 8);
      // Its tentacles, fanned out in a ring: rose and coral in turn, each lit
      // at its tip.
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2 + 0.2;
        const rad = 10 + (i % 2) * 3;
        const len = 9 + (i % 3) * 2.4;
        const col =
          i % 2
            ? { body: 0xf08a9a, mid: 0xb85c70, rim: 0xffe0e4 }
            : { body: 0xff9a80, mid: 0xc86a50, rim: 0xfff0e4 };
        leafAt(d, 22 + Math.cos(a) * rad * 0.4, 24 + Math.sin(a) * rad * 0.7 * 0.4, len, 2.6, a, col, 0.45);
      }
      // Its glowing heart, a soft aqua disc with a halo over it.
      d.fillStyle(0x9ff0e8, 0.22);
      d.fillCircle(22, 24, 12);
      d.fillStyle(0xbfe8f4, 0.55);
      d.fillEllipse(22, 24, 12, 9);
      d.fillStyle(0x5fb8b0, 0.9);
      d.fillEllipse(22, 24, 7, 5.4);
      d.fillStyle(0xe8fffc, 0.8);
      d.fillCircle(21, 22.6, 1.6);
    });
    // Palm fronds on the dune crests: a few long fronds fanning up out of the
    // sand, each with its little leaflets down the spine and a pale golden rim.
    const frondLeaf = [
      { deep: 0x2a3a1c, body: 0x6f8a44, mid: 0x4a6a30, rim: 0xe8dc98 },
      { deep: 0x263a20, body: 0x5f8440, mid: 0x3f622c, rim: 0xdfe08a },
      { deep: 0x323a1a, body: 0x8a8a48, mid: 0x5f6a2e, rim: 0xf0dc90 }
    ];
    for (let v = 0; v < 3; v++) {
      bake(`frond-${v}`, 30, 74, (d) => {
        d.fillStyle(0x2a2414, 0.26);
        d.fillEllipse(16, 72, 17, 5);
        const pal = frondLeaf[v];
        const n = 4 + (v % 2);
        for (let i = 0; i < n; i++) {
          const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.42;
          const len = 40 + scatter(370 + v, i) * 18;
          leafAt(d, 15, 73, len, 5.4, a, pal, i % 2 ? 0.3 : 0.1);
          // The little leaflets down the frond's spine.
          for (let k = 3; k <= 6; k++) {
            const f = k / 7;
            const lx = 15 + Math.cos(a) * len * f;
            const ly = 73 + Math.sin(a) * len * f;
            const side = k % 2 ? 1 : -1;
            leafAt(d, lx, ly, 9, 2.2, a + side * 1.15, pal, 0.2);
          }
        }
      });
    }
    // Broad coral fans under the shallows: round webs of lobes, rose and coral
    // in turn, their ribs out to a ring of bright buds, glowing softly up
    // through the clear water.
    for (const [key, pal] of [
      ['coral-fan-0', { body: 0xe87890, mid: 0xb8506a, rim: 0xffd0d8, glow: 0xffb0c0, core: 0xfff0e8 }],
      ['coral-fan-1', { body: 0xf2887a, mid: 0xc05a4a, rim: 0xffd8c8, glow: 0xffc0a8, core: 0xfff4e8 }]
    ]) {
      bake(key, 48, 48, (d) => {
        // Its soft glow under it in the water.
        d.fillStyle(pal.glow, 0.16);
        d.fillCircle(24, 24, 23);
        // The fan's outline: a round web of lobes held open like a sea fan.
        const pts = [];
        const lobes = 14;
        for (let i = 0; i < lobes; i++) {
          const a = (i / lobes) * Math.PI * 2;
          const rad = 20 * (0.86 + (i % 2 ? 0.14 : 0.02) + scatter(400, i) * 0.05);
          pts.push({ x: 24 + Math.cos(a) * rad, y: 24 + Math.sin(a) * rad });
        }
        d.fillStyle(pal.mid, 1);
        d.fillPoints(pts, true);
        // The fan inside it, a little smaller and lit from the upper left.
        d.fillStyle(pal.body, 0.95);
        d.fillPoints(
          pts.map((p) => ({ x: 23 + (p.x - 24) * 0.84, y: 23 + (p.y - 24) * 0.84 })),
          true
        );
        // Its ribs, out from the heart to the lobes.
        d.lineStyle(1.1, pal.rim, 0.55);
        for (let i = 0; i < lobes; i++) {
          const a = (i / lobes) * Math.PI * 2;
          d.lineBetween(24, 24, 24 + Math.cos(a) * 17, 24 + Math.sin(a) * 17);
        }
        // Buds on its tips, glowing softly, and the pale heart of the fan.
        for (let i = 0; i < lobes; i++) {
          const a = (i / lobes) * Math.PI * 2;
          const x = 24 + Math.cos(a) * 18.4;
          const y = 24 + Math.sin(a) * 18.4;
          d.fillStyle(pal.rim, 0.85);
          d.fillCircle(x, y, 1.8);
          d.fillStyle(0xffffff, 0.7);
          d.fillCircle(x - 0.4, y - 0.4, 0.7);
        }
        d.fillStyle(pal.core, 0.9);
        d.fillCircle(24, 24, 3.4);
      });
    }
    // A coral bloom: rose and coral petals opening round a pale glowing
    // heart, with a soft halo, so the fans carry the blossom of the shallows.
    bake('coral-bloom', 30, 30, (d) => {
      d.fillStyle(0xffc8c0, 0.26);
      d.fillCircle(15, 15, 15);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const inner = i % 2 === 0;
        const len = inner ? 12 : 9;
        leafAt(
          d,
          15,
          15,
          len,
          len * 0.42,
          a,
          { body: inner ? 0xffc0b0 : 0xff9a90, mid: 0xc06058, rim: 0xfff4e8 },
          inner ? 0.5 : 0.15
        );
      }
      d.fillStyle(0xfff0d8, 1);
      d.fillCircle(15, 15, 3.6);
      d.fillStyle(0xffffff, 0.9);
      d.fillCircle(14.2, 14.2, 1.5);
    });
    // A temple plank raft: three pale planks of the old temple bound together
    // with rope, lit along their edges and dark where they meet the water.
    bake('plank-raft', 96, 34, (d) => {
      for (const [py, ph, col] of [[11, 9, 0xc4b284], [22, 10, 0xa89468]]) {
        d.fillStyle(0x4a4030, 1);
        d.fillRoundedRect(8, py - 1, 80, ph + 2, 3.4);
        d.fillStyle(col, 1);
        d.fillRoundedRect(9, py, 78, ph, 3);
        d.fillStyle(0xe8d8a8, 0.6);
        d.fillRoundedRect(12, py + 1, 72, 2.4, 1.2);
        d.lineStyle(1, 0x6a5a3c, 0.55);
        d.lineBetween(20, py + ph * 0.5, 76, py + ph * 0.5);
      }
      // The middle plank laid over the two, paler and newer worn.
      d.fillStyle(0x4a4030, 1);
      d.fillRoundedRect(12, 15, 72, 9, 3);
      d.fillStyle(0xb8a678, 1);
      d.fillRoundedRect(13, 16, 70, 7, 2.6);
      d.fillStyle(0xe8d8a8, 0.55);
      d.fillRoundedRect(16, 17, 64, 2, 1);
      // The rope lashed twice round the planks, with its knots showing.
      for (const rx of [26, 70]) {
        d.lineStyle(2.4, 0x7a6440, 0.95);
        d.lineBetween(rx, 10, rx + 2, 32);
        d.lineStyle(1, 0xc8a878, 0.7);
        d.lineBetween(rx - 0.6, 10, rx + 1.4, 32);
        d.fillStyle(0x8a7450, 1);
        d.fillCircle(rx + 1, 20, 2.6);
        d.fillStyle(0xd8bc88, 0.8);
        d.fillCircle(rx + 0.4, 19.4, 1.1);
      }
      // The water lapping at the ends of the planks, and a little weed.
      d.fillStyle(0xdff8f4, 0.35);
      d.fillEllipse(9, 20, 7, 12);
      d.fillEllipse(87, 20, 7, 12);
      d.fillStyle(0x5f8a4c, 0.55);
      d.fillEllipse(80, 16, 9, 4);
    });
    // Driftwood chunks: broken lengths of weathered wood lying on the sand,
    // pale and bleached, with their grain showing, dark knots, a broken limb
    // and a barnacle or two.
    const driftLeaf = { deep: 0x3a3328, body: 0x9a8d78, mid: 0x6f6452, edge: 0xc8bca4, rim: 0xf0e8d4 };
    for (let v = 0; v < 3; v++) {
      bake(`driftwood-${v}`, 44, 40, (d) => {
        d.fillStyle(0x141c18, 0.22);
        d.fillEllipse(23, 34, 34, 9);
        // Its broken length, lying weathered on the sand, lit along its back.
        const len = 24 + v * 2;
        d.fillStyle(driftLeaf.deep, 1);
        d.fillRoundedRect(22 - len / 2 - 1.4, 16 + v, len + 2.8, 13, 5);
        d.fillStyle(driftLeaf.body, 1);
        d.fillRoundedRect(22 - len / 2 - 1, 16 + v, len + 2, 11, 4);
        d.fillStyle(driftLeaf.edge, 0.8);
        d.fillRoundedRect(22 - len / 2 + 1, 17 + v, len - 2, 3.2, 1.6);
        // Its grain and the knots in the wood, dark against the pale.
        d.lineStyle(1.1, driftLeaf.mid, 0.75);
        for (let i = 0; i < 4; i++) {
          const y = 19.4 + v + i * 2.2;
          d.lineBetween(22 - len / 2 + 3 + (i % 2) * 3, y, 22 + len / 2 - 3 - (i % 2) * 4, y + (i % 2 ? 0.6 : -0.4));
        }
        d.fillStyle(driftLeaf.mid, 0.8);
        d.fillCircle(22 - len / 4, 21 + v, 1.8);
        d.fillCircle(22 + len / 5, 23 + v, 1.4);
        // A short broken limb standing off it, and a pale barnacle or two.
        d.fillStyle(driftLeaf.mid, 1);
        d.fillRoundedRect(22 + len / 4 - 2, 9 + v, 4.4, 9, 2);
        d.fillStyle(0xe8e0cc, 0.9);
        d.fillCircle(16 + v * 2, 22 + v, 1.6);
        d.fillCircle(26 - v, 25 + v, 1.3);
      });
    }
    // Kelp ribbons in the deep: long, wavy ribbons of olive-green kelp rising
    // from the bed of the water, lit along their edges and hung with pale
    // floats, so the deep water is a forest rather than an empty blue.
    const kelpLeaf = { deep: 0x1c2c1a, body: 0x4a5c30, mid: 0x2f4222, edge: 0x6a7c42, rim: 0xbfc07a };
    for (let v = 0; v < 3; v++) {
      bake(`kelp-${v}`, 30, 74, (d) => {
        d.fillStyle(0x0e1a14, 0.26);
        d.fillEllipse(16, 72, 17, 5);
        const n = 2 + (v % 2);
        for (let i = 0; i < n; i++) {
          const sway = (i - (n - 1) / 2) * 8;
          const pts = [];
          for (let j = 0; j <= 10; j++) {
            const f = j / 10;
            pts.push({ x: 15 + sway * f + Math.sin(f * 5 + i * 1.7 + v) * 4.6, y: 73 - f * (44 + v * 8) });
          }
          // Its ribbon, drawn narrow along the stem, a shade lighter on the edge.
          d.lineStyle(3.4, kelpLeaf.mid, 0.95);
          for (let j = 0; j < pts.length - 1; j++) d.lineBetween(pts[j].x, pts[j].y, pts[j + 1].x, pts[j + 1].y);
          d.lineStyle(1.6, kelpLeaf.edge, 0.8);
          for (let j = 0; j < pts.length - 1; j++) d.lineBetween(pts[j].x - 0.8, pts[j].y, pts[j + 1].x - 0.8, pts[j + 1].y);
          // The bladders along the ribbon, little pale floats catching the light.
          for (let j = 2; j < pts.length - 1; j += 3) {
            const p = pts[j];
            d.fillStyle(kelpLeaf.rim, 0.7);
            d.fillEllipse(p.x + 0.6, p.y, 3.4, 4.4);
            d.fillStyle(0xe8e8b0, 0.8);
            d.fillCircle(p.x + 0.4, p.y - 0.6, 0.9);
          }
        }
      });
    }
    // The Broken Arch: the coast's landmark, a half-sunken temple arch of warm
    // golden stone standing in the lagoon's edge, its right pillar broken
    // short and its arch broken off in the air, with the fallen idol head
    // lying half sunk beside it and its pale pearl glowing where its eye was.
    bake('broken-arch', 110, 130, (d) => {
      // Its soft warm evening halo, and the cool shadow on the water under it.
      d.fillStyle(0xffd8a0, 0.1);
      d.fillCircle(55, 60, 56);
      d.fillStyle(0x1c2c2e, 0.32);
      d.fillEllipse(56, 118, 92, 22);
      // The lagoon water round its foot, ringed in white where the pillars
      // stand in it.
      d.fillStyle(0x3fb8b0, 0.75);
      d.fillEllipse(55, 118, 82, 16);
      d.lineStyle(1.6, 0xe8fff8, 0.8);
      d.strokeEllipse(55, 118, 82, 16);
      for (const px of [30, 82]) {
        d.lineStyle(1.4, 0xf4fffc, 0.7);
        d.strokeEllipse(px, 118, 26, 8);
      }
      // Its two pillars of warm golden stone: the left one still standing,
      // the right one broken short and standing in the water.
      for (const [px, top, foot, half] of [[30, 50, 114, 5.5], [82, 84, 114, 5]]) {
        d.fillStyle(0x3a3326, 1);
        d.fillRoundedRect(px - half - 1.4, top + 2, half * 2 + 2.8, foot - top, 3);
        d.fillStyle(0xbfa878, 1);
        d.fillRoundedRect(px - half, top, half * 2, foot - top - 2, 2.6);
        d.fillStyle(0xe8d4a0, 0.85);
        d.fillRoundedRect(px - half + 1.4, top + 2, 2.6, foot - top - 6, 1.3);
        d.fillStyle(0x8a7850, 0.7);
        d.fillRoundedRect(px + half - 2.6, top + 2, 2.6, foot - top - 6, 1.3);
        // The bands of stone the temple was built in.
        d.lineStyle(1.2, 0x6a5a3c, 0.6);
        for (let y = top + 10; y < foot - 6; y += 11) d.lineBetween(px - half + 1, y, px + half - 1, y);
        // The broken top of it, jagged where the wall fell away.
        d.fillStyle(0x8a7850, 1);
        d.fillPoints(
          [
            { x: px - half, y: top + 1 },
            { x: px - half * 0.4, y: top - 4 },
            { x: px + half * 0.2, y: top + 1 },
            { x: px + half, y: top - 2 },
            { x: px + half, y: top + 4 },
            { x: px - half, y: top + 4 }
          ],
          true
        );
      }
      // The arch that still hangs over from the left pillar, broken off in the
      // air where its right half fell into the sea.
      const arch = [];
      for (let i = 0; i <= 8; i++) {
        const f = i / 8;
        const a = Math.PI * f;
        arch.push({ x: 30 + Math.cos(a) * 30, y: 50 - Math.sin(a) * 26 });
      }
      for (let j = 0; j < arch.length - 1; j++) {
        d.lineStyle(10, 0x8a7850, 1);
        d.lineBetween(arch[j].x, arch[j].y, arch[j + 1].x, arch[j + 1].y);
        d.lineStyle(6.6, 0xbfa878, 1);
        d.lineBetween(arch[j].x, arch[j].y - 0.8, arch[j + 1].x, arch[j + 1].y - 0.8);
        d.lineStyle(2.2, 0xe8d4a0, 0.8);
        d.lineBetween(arch[j].x, arch[j].y - 2.8, arch[j + 1].x, arch[j + 1].y - 2.8);
      }
      // Its broken end, jagged and dark, where the arch fell away.
      const tip = arch[arch.length - 1];
      d.fillStyle(0x6a5a3c, 1);
      d.fillPoints(
        [
          { x: tip.x - 5, y: tip.y - 5 },
          { x: tip.x + 3, y: tip.y - 3 },
          { x: tip.x + 1, y: tip.y + 5 },
          { x: tip.x - 4, y: tip.y + 5 }
        ],
        true
      );
      // The fallen idol head, lying half sunk in the wash beside its broken
      // foot, carved in the same warm golden stone, its eyes closed.
      d.fillStyle(0x2c2a22, 0.4);
      d.fillEllipse(76, 108, 34, 12);
      d.fillStyle(0x8a7850, 1);
      d.fillEllipse(74, 96, 34, 28);
      d.fillStyle(0xbfa878, 1);
      d.fillEllipse(74, 94, 30, 24);
      d.fillStyle(0xe8d4a0, 0.75);
      d.fillEllipse(71, 90, 18, 12);
      // Its carved brow, its closed eyes and its quiet mouth.
      d.lineStyle(1.8, 0x6a5a3c, 0.85);
      d.lineBetween(63, 92, 70, 94.5);
      d.lineBetween(70, 94.5, 77, 92);
      d.lineStyle(1.4, 0x6a5a3c, 0.8);
      d.lineBetween(65, 99, 71, 100.4);
      d.lineBetween(71, 100.4, 77, 99);
      d.lineBetween(70, 102, 78, 102);
      // Its crest of the old idol, and the moss that has taken it.
      d.fillStyle(0x8a7850, 0.9);
      d.fillEllipse(74, 84, 20, 7);
      d.fillStyle(0x5f8a4c, 0.6);
      d.fillEllipse(84, 102, 10, 5);
      // Its pearl, pale and glowing where the idol's eye was, with its halo.
      d.fillStyle(0xfff0d0, 0.18);
      d.fillCircle(74, 92, 18);
      d.fillStyle(0xfff6e0, 0.34);
      d.fillCircle(74, 92, 9.5);
      d.fillStyle(0xfffaf0, 0.95);
      d.fillCircle(74, 92, 4.6);
      d.fillStyle(0xffffff, 1);
      d.fillCircle(73, 91, 1.9);
      // The moss and seaweed caught on the foot of the arch.
      d.fillStyle(0x5f8a4c, 0.55);
      d.fillEllipse(24, 112, 12, 5);
      d.fillEllipse(88, 114, 10, 4.4);
    });
    g.destroy();
    return;
  }
  if (universe.key !== 'caldera') {
    g.destroy();
    return;
  }
  // Charred reeds with a glowing ember tip: a dark clump of blades whose tips
  // carry a warm light, so the banks of the caldera read at a glance.
  const emberLeaf = { deep: 0x1a1411, body: 0x2c2621, mid: 0x171310, edge: 0x40382e, rim: 0xb04a1c };
  const emberTip = (d, x, y) => {
    d.fillStyle(0xff6a22, 0.22);
    d.fillCircle(x, y, 5.5);
    d.fillStyle(0xffb04a, 0.95);
    d.fillCircle(x, y, 1.9);
    d.fillStyle(0xfff0c0, 0.9);
    d.fillCircle(x - 0.4, y - 0.4, 0.8);
  };
  for (let v = 0; v < 3; v++) {
    bake(`ember-reed-${v}`, 30, 74, (d) => {
      d.fillStyle(0x120c0a, 0.3);
      d.fillEllipse(16, 72, 17, 5);
      const n = 5 + v;
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.14;
        const len = 34 + scatter(70 + v, i) * 16;
        bladeAt(d, 15 + (i - (n - 1) / 2) * 0.5, 74, len, a, 1.7, emberLeaf, i % 2 ? 0.4 : 0);
        if (i % 2 === 0) {
          emberTip(d, 15 + (i - (n - 1) / 2) * 0.5 + Math.cos(a) * len, 74 + Math.sin(a) * len);
        }
      }
    });
  }
  // An ember fern: dark fronds arching out with a glowing tip on each.
  bake('ember-fern', 44, 46, (d) => {
    d.fillStyle(0x120c0a, 0.28);
    d.fillEllipse(22, 44, 20, 4.5);
    for (const [baseX, height, flip] of [[20, 40, 1], [26, 32, -1], [16, 27, 1]]) {
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        pts.push({ x: baseX + Math.sin(t * 1.9) * 13 * flip, y: 44 - t * height });
      }
      d.lineStyle(1.7, 0x3a332a, 1);
      for (let i = 0; i < pts.length - 1; i++) d.lineBetween(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const p = pts[i];
        const w = (8 - i * 0.4) * (height / 40);
        leafAt(d, p.x, p.y, w, w * 0.26, -Math.PI / 2 - 0.7 * flip, emberLeaf, i < 6 ? 0.45 : 0);
        leafAt(d, p.x, p.y - 1.2, w * 0.9, w * 0.24, -Math.PI / 2 + 0.7 * flip, emberLeaf, 0);
      }
      emberTip(d, pts[pts.length - 1].x, pts[pts.length - 1].y - 1);
    }
  });
  // A fire-bloom lily: a dark pad carrying a cup of orange petals round a gold
  // heart, with a warm halo, so the hot springs are dotted with embers in bloom.
  bake('ember-bloom', 38, 34, (d) => {
    d.fillStyle(0x0f1a14, 0.3);
    d.fillEllipse(19, 28, 30, 9);
    d.fillStyle(0x1f3a2a, 0.95);
    d.fillEllipse(19, 27, 30, 10);
    d.fillStyle(0x2f5a3c, 0.8);
    d.fillEllipse(16, 26, 14, 4);
    d.fillStyle(0xff7a2a, 0.22);
    d.fillCircle(19, 15, 13);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      leafAt(d, 19, 16, 11, 4.2, a, { body: i % 2 ? 0xff8a3c : 0xffa64a, mid: 0xd85a1a, rim: 0xffd27a }, i % 2 ? 0.6 : 0.3);
    }
    d.fillStyle(0xffd27a, 1);
    d.fillCircle(19, 15, 3.4);
    d.fillStyle(0xfff2c4, 0.9);
    d.fillCircle(18.2, 14.2, 1.4);
  });
  // A steam-vent mushroom: a dark stem carrying a warm cap lit from within, so
  // the cracks of the caldera's ground are dotted with embers growing out of it.
  bake('ember-vent', 46, 44, (d) => {
    d.fillStyle(0x120c0a, 0.28);
    d.fillEllipse(23, 40, 34, 8);
    // The cracked mound it grows out of, its mouth glowing warm.
    d.fillStyle(0x2a221c, 1);
    d.fillEllipse(23, 36, 30, 13);
    d.fillStyle(0x3a3028, 1);
    d.fillEllipse(23, 32, 22, 10);
    d.fillStyle(0xff7a2a, 0.25);
    d.fillCircle(23, 22, 16);
    // Its stem, and the cap: a warm dome with a lit rim and glowing warts.
    d.fillStyle(0x4a3a30, 1);
    d.fillRoundedRect(20, 16, 6, 18, 3);
    d.fillStyle(0x6a3a22, 1);
    d.fillEllipse(23, 14, 28, 15);
    d.fillStyle(0xff8a3c, 1);
    d.fillEllipse(23, 13, 22, 10);
    d.fillStyle(0xffc66a, 0.9);
    d.fillEllipse(20, 11, 10, 4);
    d.fillStyle(0xfff2c4, 0.95);
    d.fillCircle(18, 9, 1.6);
    d.fillCircle(27, 9, 1.4);
    d.fillCircle(24, 15, 1.2);
  });
  // A charred driftwood log: a blackened trunk split with glowing seams and
  // embers along it, so the caldera's log reads as burnt wood and not as the
  // swamp's log tinted brown.
  bake('ember-log', 96, 34, (d) => {
    d.fillStyle(0x2a1a12, 1);
    d.fillRoundedRect(2, 7, 92, 20, 9);
    d.fillStyle(0x3a2418, 0.8);
    d.fillRoundedRect(7, 10, 82, 7, 4);
    d.lineStyle(1.5, 0x1a0f0a, 0.8);
    for (let i = 0; i < 5; i++) d.lineBetween(16 + i * 15, 10, 20 + i * 15, 24);
    d.fillStyle(0x1a0f0a, 1);
    d.fillEllipse(8, 17, 13, 21);
    d.fillEllipse(88, 17, 13, 21);
    d.fillStyle(0x4a2c1a, 1);
    d.fillEllipse(8, 17, 6, 10);
    d.fillEllipse(88, 17, 6, 10);
    // Its glowing seams, an ember's light in the cracks.
    d.lineStyle(1.8, 0xff8a3c, 0.85);
    d.lineBetween(26, 21, 40, 20);
    d.lineBetween(52, 22, 66, 21);
    d.lineBetween(70, 20, 84, 21);
    d.fillStyle(0xffd27a, 0.85);
    d.fillCircle(40, 20, 1.3);
    d.fillCircle(66, 21, 1.2);
    d.lineStyle(2, 0x0d0806, 1);
    d.strokeRoundedRect(2, 7, 92, 20, 9);
  });
  // Ember pads: dark charred pads ringed in warm ember light with glowing
  // veins, floating on the hot springs, one in each of two searings.
  for (const [key, pal] of [
    ['ember-pad-0', { leaf: 0x3a2318, light: 0x6a3a20, rim: 0xff8a3c, vein: 0x8a3a18 }],
    ['ember-pad-1', { leaf: 0x33201a, light: 0x5f3020, rim: 0xffb04a, vein: 0x7a3418 }]
  ]) {
    bake(key, 48, 48, (d) => {
      const rim = [];
      const lobes = 22;
      for (let i = 0; i < lobes; i++) {
        const a = (i / lobes) * Math.PI * 2;
        const rad = 21 * (0.97 + (i % 2 ? 0.035 : 0));
        rim.push({ x: 24 + Math.cos(a) * rad, y: 24 + Math.sin(a) * rad });
      }
      d.fillStyle(pal.leaf, 1);
      d.fillPoints(rim, true);
      d.fillStyle(pal.light, 0.5);
      d.fillCircle(20, 19, 11);
      d.fillStyle(pal.vein, 1);
      d.fillTriangle(24, 24, 45, 14, 45, 34);
      d.lineStyle(1.3, pal.vein, 0.7);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        if (Math.cos(a) > 0.75) continue;
        d.lineBetween(24, 24, 24 + Math.cos(a) * 18, 24 + Math.sin(a) * 18);
      }
      // Its embers glowing in the charred leaf.
      d.fillStyle(pal.rim, 0.9);
      d.fillCircle(16, 17, 2.2);
      d.fillCircle(31, 22, 1.6);
      d.lineStyle(1.6, pal.rim, 0.85);
      d.strokePoints(rim, true);
    });
  }
  // The Ember Heart: the caldera's landmark, a big basalt volcano with its
  // crown split open on a white-hot vent, a river of lava cutting down its flank
  // into a molten pool at the foot and a plume of pale ash climbing off the
  // peak. It has to read from across the basin as a jagged mountain lit from
  // within, and the swamp itself wakes it into a full eruption now and then
  // (drawLandmark in SwampScene).
  bake('ember-heart', 110, 126, (d) => {
    // Its warm halo, low and soft, so the peak is known before its shape is.
    d.fillStyle(0xff6a22, 0.1);
    d.fillCircle(55, 72, 50);
    d.fillStyle(0xff8a3c, 0.1);
    d.fillCircle(55, 44, 32);
    // The ground shadow under its foot.
    d.fillStyle(0x0d0907, 0.38);
    d.fillEllipse(56, 114, 104, 22);
    // The ash plume climbing off the vent and drifting away to the right: pale
    // against the dark sky at its root and thinning as it climbs.
    for (const [px, py, pr, al] of [[53, 30, 9, 0.5], [59, 21, 11, 0.42], [66, 12, 13, 0.32], [74, 4, 14, 0.22]]) {
      d.fillStyle(0x9a8a80, al);
      d.fillCircle(px, py, pr);
      d.fillStyle(0xcab8ac, al * 0.55);
      d.fillCircle(px - pr * 0.25, py - pr * 0.28, pr * 0.58);
    }
    d.fillStyle(0xff8a3c, 0.16);
    d.fillCircle(53, 31, 14);

    // The cone: one dark basalt mountain, its whole foot on the ground and both
    // flanks broken into jutting ledges, the crown split open where the vent is.
    const cone = [
      { x: 1, y: 115 },
      { x: 8, y: 104 },
      { x: 6, y: 98 },
      { x: 16, y: 96 },
      { x: 20, y: 84 },
      { x: 17, y: 80 },
      { x: 27, y: 74 },
      { x: 30, y: 62 },
      { x: 27, y: 57 },
      { x: 36, y: 50 },
      { x: 40, y: 38 },
      { x: 36, y: 33 },
      { x: 44, y: 38 },
      { x: 48, y: 43 },
      { x: 52, y: 47 },
      { x: 56, y: 45 },
      { x: 62, y: 38 },
      { x: 68, y: 28 },
      { x: 72, y: 36 },
      { x: 76, y: 50 },
      { x: 81, y: 56 },
      { x: 78, y: 62 },
      { x: 87, y: 72 },
      { x: 84, y: 80 },
      { x: 93, y: 92 },
      { x: 90, y: 99 },
      { x: 100, y: 106 },
      { x: 109, y: 115 }
    ];
    d.fillStyle(0x3d3129, 1);
    d.fillPoints(cone, true);
    // Its lit left face, its bright ridge and the deep shade of its right, so
    // the mountain stands out against the dark basalt of the basin.
    d.fillStyle(0x5e4c3e, 1);
    d.fillPoints(
      [
        { x: 5, y: 113 },
        { x: 11, y: 103 },
        { x: 14, y: 97 },
        { x: 25, y: 83 },
        { x: 31, y: 70 },
        { x: 36, y: 54 },
        { x: 42, y: 41 },
        { x: 48, y: 43 },
        { x: 46, y: 60 },
        { x: 41, y: 78 },
        { x: 35, y: 95 },
        { x: 32, y: 113 }
      ],
      true
    );
    d.fillStyle(0x8c7057, 0.95);
    d.fillPoints(
      [
        { x: 8, y: 109 },
        { x: 14, y: 101 },
        { x: 23, y: 86 },
        { x: 28, y: 72 },
        { x: 34, y: 56 },
        { x: 40, y: 43 },
        { x: 43, y: 44 },
        { x: 38, y: 60 },
        { x: 32, y: 76 },
        { x: 26, y: 92 },
        { x: 22, y: 109 }
      ],
      true
    );
    d.fillStyle(0xc6a37c, 0.8);
    d.fillPoints(
      [
        { x: 10, y: 106 },
        { x: 16, y: 98 },
        { x: 25, y: 84 },
        { x: 30, y: 70 },
        { x: 36, y: 54 },
        { x: 41, y: 42 },
        { x: 42.6, y: 43 },
        { x: 37.4, y: 58 },
        { x: 31.4, y: 74 },
        { x: 25.4, y: 88 }
      ],
      true
    );
    d.fillStyle(0x231a14, 0.92);
    d.fillPoints(
      [
        { x: 54, y: 40 },
        { x: 68, y: 29 },
        { x: 72, y: 37 },
        { x: 76, y: 50 },
        { x: 78, y: 62 },
        { x: 87, y: 72 },
        { x: 84, y: 80 },
        { x: 93, y: 92 },
        { x: 90, y: 99 },
        { x: 100, y: 106 },
        { x: 104, y: 113 },
        { x: 70, y: 113 },
        { x: 66, y: 96 },
        { x: 62, y: 80 },
        { x: 58, y: 62 },
        { x: 55, y: 48 }
      ],
      true
    );
    // The seams of its flanks, dark cuts and a couple of thin glowing cracks.
    d.lineStyle(2, 0x1b1410, 0.9);
    d.lineBetween(36, 45, 31, 60);
    d.lineBetween(31, 60, 26, 75);
    d.lineBetween(66, 34, 70, 51);
    d.lineBetween(70, 51, 77, 66);
    d.lineBetween(80, 74, 86, 88);
    d.lineStyle(1.8, 0xffa83c, 0.85);
    d.lineBetween(23, 90, 30, 97);
    d.lineBetween(71, 58, 76, 66);
    d.lineStyle(3.2, 0x0f0a07, 1);
    d.strokePoints(cone, true);

    // Its vent: the crown split open on a white-hot mouth, glowing up into the
    // plume, with broken rock standing round the rim.
    d.fillStyle(0xff8a3c, 0.3);
    d.fillCircle(51, 38, 24);
    d.fillStyle(0x120c08, 1);
    d.fillEllipse(51, 40, 34, 15);
    d.fillStyle(0xff5a1a, 1);
    d.fillEllipse(51, 40, 26, 10.5);
    d.fillStyle(0xffa83c, 1);
    d.fillEllipse(51, 40, 17, 6.6);
    d.fillStyle(0xfff0bc, 1);
    d.fillEllipse(50.5, 39.4, 8.4, 2.8);
    d.fillStyle(0x1a120d, 1);
    for (const [px, py, pr] of [[36, 35, 3.6], [43, 32, 2.8], [57, 31, 2.6], [64, 30, 3.2], [69, 34, 2.8]]) {
      d.fillCircle(px, py, pr);
    }

    // The lava: one river spilling out of the vent and cutting down the flank in
    // a crooked course, a thinner trickle beside it, both dark-crusted at the
    // edges and white hot down the middle with a halo of their own heat.
    for (const [pts, w] of [
      [[[49, 45], [53, 56], [47, 68], [54, 80], [49, 92], [56, 102], [58, 108]], 6.4],
      [[[43, 46], [39, 56], [42, 66], [38, 74]], 3.8]
    ]) {
      for (let i = 0; i < pts.length - 1; i++) {
        d.lineStyle(w + 7, 0xff6a22, 0.13);
        d.lineBetween(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      }
      for (let i = 0; i < pts.length - 1; i++) {
        d.lineStyle(w + 2.8, 0x3a1408, 0.95);
        d.lineBetween(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      }
      for (let i = 0; i < pts.length - 1; i++) {
        d.lineStyle(w, 0xff6a22, 1);
        d.lineBetween(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      }
      for (let i = 0; i < pts.length - 1; i++) {
        d.lineStyle(w * 0.42, 0xffd27a, 0.95);
        d.lineBetween(pts[i][0], pts[i][1] - 0.6, pts[i + 1][0], pts[i + 1][1] - 0.6);
      }
    }
    // Where the trickle cools and gathers, and a spatter or two off the river.
    for (const [gx, gy, gr] of [[38, 74, 3.6], [45, 62, 2.2], [53, 96, 2.4], [59, 66, 2]]) {
      d.fillStyle(0xff8a3c, 0.55);
      d.fillCircle(gx, gy, gr);
      d.fillStyle(0xffd27a, 0.95);
      d.fillCircle(gx, gy, gr * 0.45);
    }

    // The molten pool the river feeds at its foot: a wide spread of lava with
    // dark crust floating on it and a white hot heart.
    d.fillStyle(0xff6a22, 0.16);
    d.fillEllipse(55, 109, 92, 28);
    d.fillStyle(0xff5a1a, 0.96);
    d.fillEllipse(55, 109, 76, 18);
    d.fillCircle(18, 111, 6);
    d.fillCircle(92, 111, 5);
    d.fillCircle(33, 114, 4);
    d.fillCircle(76, 113, 4.5);
    d.fillStyle(0xffb04a, 0.98);
    d.fillEllipse(55, 108.5, 56, 11);
    d.fillStyle(0xfff2c4, 0.95);
    d.fillEllipse(55, 108, 26, 4.8);
    d.fillStyle(0x3a1408, 0.78);
    d.fillEllipse(38, 111, 10, 3);
    d.fillEllipse(70, 110, 12, 3);
    d.fillEllipse(52, 112, 8, 2.4);
    d.fillStyle(0xffe0a0, 0.9);
    d.fillCircle(46, 106, 1.6);
    d.fillCircle(64, 106.4, 1.2);
    d.fillCircle(60, 110.6, 1);

    // A few embers already riding the heat above the vent, which the swamp's
    // own light carries on from.
    for (const [ex, ey, er] of [[50, 24, 1.6], [58, 16, 1.3], [54, 9, 1.5], [66, 6, 1.1], [47, 3, 1]]) {
      d.fillStyle(0xffb04a, 0.32);
      d.fillCircle(ex, ey, er * 3);
      d.fillStyle(0xffe6a8, 0.95);
      d.fillCircle(ex, ey, er * 0.9);
    }
  });
  g.destroy();
}

// A frog from directly above, facing up: a broad rounded head at the front of a
// teardrop body, with its back showing — never its belly — a lit stripe down the
// spine with darker spots either side of it, two eye bumps standing out past the
// head, and its legs folded out beside the body. `k` scales the whole drawing, so
// the bullfrog is the same frog drawn larger.
//
// Every frog in the swamp is drawn by this one function, so the player's frog,
// the rival frogs and the bullfrog are the same animal: the same body, the same
// folded legs, the same eyes. A frog's own colours decide what it wears — its
// skin, its pattern, its gold or red iris — and `k` is only how large it is
// drawn. Everything in here is measured in those same units, so the mouth, the
// eyes and the limbs all grow with the frog and none of them drifts out of
// proportion beside the player's.
//
// The pose is what the legs are doing:
//   'idle'  crouched, legs folded, ready to spring
//   'walk0' / 'walk1'  a crawl, the legs stepping in turn
//   'crouch'  gathered in, about to push off
//   'guard0' / 'guard1'  crouched low on land, tucked behind its guard
//   'hop'  kicked out behind, mid-air
//   'swim0' / 'swim1'  paddling, the feet sculling out and in
// The soft ambient aura behind the strongest special morphs, drawn before the
// limbs and body. Every solid piece — tails, flank fins and fan tails, the
// reaper's cowl and the vampire's collar — is drawn over the body and limbs in
// drawFrogOver(), below the eyes.
function drawFrogBack(d, pal, k, extra, at) {
  const u = (v) => v * k;
  const { body, by } = at;
  const GOLD = 0xffdf6a;
  // The soft glow of the strongest specials, behind the whole frog.
  if (extra === 'phoenix' || extra === 'demon' || extra === 'angel' || extra === 'deity') {
    const aura = pal.eyeAura || GOLD;
    d.fillStyle(aura, 0.1);
    d.fillEllipse(body.x, u(30) + by, u(46), u(58));
    d.fillStyle(aura, 0.06);
    d.fillEllipse(body.x, u(30) + by, u(58), u(70));
  }
}

// Each approved morph gets a bold, distinct body motif. The marks are kept
// inside the frog's outline and use only its own palette, so they stay crisp in
// both the grid swatches and the larger showcase.
function drawMorphSignature(d, pal, k, at) {
  const u = (v) => v * k;
  const { body, outlineAt, snout } = at;
  const mark = pal.mark || pal.light;
  const dark = pal.dark || 0x182019;
  const light = pal.light || 0xffffff;
  const accent = pal.accent || pal.eyeAura || mark;
  const point = (dx, y) => {
    const max = Math.max(0, outlineAt(snout(y)) - u(1.8));
    return { x: body.x + Math.sign(dx) * Math.min(Math.abs(u(dx)), max), y: snout(y) };
  };
  const points = (coords) => coords.map(([dx, y]) => point(dx, y));
  const stroke = (coords, color = mark, width = 1.5, alpha = 0.92) => {
    d.lineStyle(u(width), color, alpha);
    d.strokePoints(points(coords), false);
  };
  const fill = (coords, color = mark, alpha = 0.95, edge = dark, edgeWidth = 1.1) => {
    const pts = points(coords);
    d.fillStyle(color, alpha);
    d.fillPoints(pts, true);
    if (edge !== null) {
      d.lineStyle(u(edgeWidth), edge, 0.88);
      d.strokePoints(pts, true);
    }
  };
  const oval = (dx, y, rx, ry, color, alpha = 1, edge = null) => {
    const p = point(dx, y);
    d.fillStyle(color, alpha);
    d.fillEllipse(p.x, p.y, u(rx * 2), u(ry * 2));
    if (edge !== null) {
      d.lineStyle(u(0.9), edge, 0.9);
      d.strokeEllipse(p.x, p.y, u(rx * 2), u(ry * 2));
    }
  };
  const glint = (dx, y, size, color = light) => {
    const p = point(dx, y);
    d.fillStyle(color, 0.95);
    d.fillTriangle(p.x - u(size), p.y, p.x, p.y - u(size * 0.25), p.x + u(size), p.y);
    d.fillTriangle(p.x - u(size), p.y, p.x, p.y + u(size * 0.25), p.x + u(size), p.y);
    d.fillTriangle(p.x, p.y - u(size), p.x - u(size * 0.25), p.y, p.x + u(size * 0.25), p.y);
    d.fillTriangle(p.x, p.y + u(size), p.x - u(size * 0.25), p.y, p.x + u(size * 0.25), p.y);
  };
  const leaf = (dx, y, side, color = mark) => {
    fill([[dx, y], [dx + side * 3.2, y - 2.2], [dx + side * 1.5, y + 0.2], [dx + side * 3.2, y + 2.6]], color, 0.9, dark, 0.8);
    stroke([[dx, y], [dx + side * 2.8, y + 0.2]], light, 0.7, 0.82);
  };
  const band = (y, color, height = 2.2, alpha = 0.9) => {
    const half = Math.max(u(2), outlineAt(snout(y)) - u(2.4));
    d.fillStyle(color, alpha);
    d.fillRoundedRect(body.x - half, snout(y) - u(height / 2), half * 2, u(height), u(height / 2));
  };
  const sig = pal.signature;

  if (sig === 'bog') {
    for (const [dx, y, rx, ry] of [[-5.5, 22, 3.5, 2.8], [5.3, 28, 3.2, 3.2], [-4.1, 36, 3.4, 2.8], [3.3, 43, 2.4, 2.4]]) {
      oval(dx, y, rx, ry, mark, 0.98, dark);
      oval(dx - 0.7, y - 0.7, 0.8, 0.55, light, 0.9);
    }
  } else if (sig === 'reed') {
    stroke([[0, 17], [0, 24], [0, 31], [0, 39], [0, 47]], dark, 5.2, 0.9);
    stroke([[0, 17], [0, 24], [0, 31], [0, 39], [0, 47]], mark, 3.1, 1);
    stroke([[-7, 24], [-3, 27], [0, 29], [3, 27], [7, 24]], light, 1.4, 0.92);
  } else if (sig === 'mud') {
    fill([[-8, 23], [-5, 21], [-3, 24], [1, 22], [3, 26], [7, 25], [6, 29], [9, 31], [5, 34], [3, 39], [-1, 37], [-5, 41], [-7, 36], [-9, 33], [-6, 29]], mark, 0.92, dark, 1.4);
    for (const [dx, y, r] of [[-5, 27, 1.2], [1, 31, 1], [5, 29, 0.9], [-2, 35, 0.8]]) oval(dx, y, r, r, light, 0.85);
    oval(6, 21, 2.4, 2.4, 0x9eefff, 0.8, light);
    oval(8, 26, 1.5, 1.5, 0xbdf6ff, 0.85, light);
  } else if (sig === 'moss') {
    fill([[-8, 23], [-5, 20], [0, 22], [5, 20], [8, 24], [7, 32], [4, 35], [0, 33], [-4, 36], [-8, 31]], mark, 0.65, dark, 1.1);
    for (const [dx, y, rx] of [[-5, 25, 2.2], [0, 27, 2.8], [5, 25, 2.1], [-2.5, 32, 2], [3, 31, 2]]) oval(dx, y, rx, 2.2, light, 0.58);
    for (const [dx, y] of [[-6, 36], [4, 39], [0, 20]]) oval(dx, y, 0.9, 0.9, accent, 0.95);
  } else if (sig === 'cattail') {
    band(22, dark, 4.2, 0.95);
    band(22, mark, 2.1, 0.98);
    for (const y of [27, 33, 39]) {
      stroke([[-7, y - 2], [-3, y + 2], [1, y - 2], [5, y + 2], [7, y]], dark, 2.2, 0.9);
      stroke([[-7, y - 2], [-3, y + 2], [1, y - 2], [5, y + 2], [7, y]], light, 0.9, 0.8);
    }
  } else if (sig === 'jello') {
    for (const [y, col] of [[22, mark], [30, accent], [38, 0x21bfc5]]) {
      stroke([[-8, y], [-5, y - 2], [-2, y + 1], [2, y - 1], [6, y + 2], [8, y]], dark, 5.2, 0.48);
      stroke([[-8, y], [-5, y - 2], [-2, y + 1], [2, y - 1], [6, y + 2], [8, y]], col, 3.8, 0.76);
      stroke([[-6, y - 0.8], [-2, y + 0.1], [2, y - 0.3], [6, y + 0.8]], light, 0.75, 0.86);
    }
    for (const [dx, y, r] of [[-7, 31, 1.8], [5, 23, 2.1], [2, 42, 1.4], [-3, 19, 1.2]]) oval(dx, y, r, r, light, 0.52, 0xffffff);
  } else if (sig === 'clay') {
    stroke([[-6, 21], [-3, 25], [-5, 29], [-2, 32], [-4, 37], [-1, 41]], light, 1.3, 0.9);
    stroke([[5, 23], [2, 27], [5, 30], [1, 34], [4, 38], [2, 43]], accent, 1.15, 0.86);
    stroke([[0, 27], [-1, 30], [1, 33]], light, 0.9, 0.8);
    oval(6, 42, 2.1, 2.1, dark, 0.9, light);
    stroke([[5, 42], [7, 42]], mark, 0.85, 1);
  } else if (sig === 'goldleaf') {
    for (const [dx, y, side] of [[-4.5, 23, -1], [4.2, 28, 1], [-3.8, 34, -1], [3.2, 41, 1]]) leaf(dx, y, side, mark);
    stroke([[0, 18], [0, 27], [0, 36], [0, 45]], light, 1.2, 0.84);
    glint(-6, 31, 1.6, 0xffffff);
    glint(5, 38, 1.4, light);
  } else if (sig === 'silverdart') {
    fill([[0, 19], [7, 27], [4, 28], [0, 24], [-4, 28], [-7, 27]], mark, 0.92, dark, 1.1);
    for (const y of [30, 36, 42]) {
      stroke([[-6, y - 2], [0, y + 2], [6, y - 2]], light, 1.35, 0.9);
    }
    stroke([[0, 18], [0, 43]], 0xffffff, 0.65, 0.88);
  } else if (sig === 'copperbronze') {
    for (const [y, half] of [[23, 8], [31, 9], [39, 6]]) {
      stroke([[-half, y], [-half + 3, y + 1.8], [0, y + 2.4], [half - 3, y + 1.8], [half, y]], dark, 1.6, 0.92);
      stroke([[-half + 0.8, y + 0.6], [0, y + 2.8], [half - 0.8, y + 0.6]], light, 0.8, 0.75);
    }
    for (const [dx, y] of [[-7, 24], [7, 24], [-6, 33], [6, 33], [-3, 41], [3, 41]]) oval(dx, y, 1.1, 1.1, dark, 0.94, mark);
    for (const [dx, y, rx, ry] of [[-8, 29, 1.6, 3], [7, 37, 1.4, 2.6], [-4, 42, 1.1, 1.6]]) oval(dx, y, rx, ry, accent, 0.58);
  } else if (sig === 'rust') {
    for (const [dx, y, rx, ry] of [[-7, 25, 3.2, 2], [6, 30, 2.8, 2.5], [-4, 37, 3.4, 2.1], [4, 43, 2.2, 1.8]]) {
      fill([[dx - rx, y - 1], [dx - 1, y - ry], [dx + rx, y - ry * 0.5], [dx + rx * 0.55, y + ry], [dx - rx * 0.7, y + ry * 0.65]], mark, 0.9, dark, 0.9);
      glint(dx, y, 0.8, light);
    }
  } else if (sig === 'ironhide') {
    for (const [dx, y, w, h] of [[-4, 23, 4, 5], [4, 29, 4, 5], [-3, 35, 4.5, 5], [2, 42, 3, 4]]) {
      fill([[dx - w, y - h], [dx + w - 1, y - h], [dx + w, y + h - 1], [dx - w + 1, y + h]], dark, 0.82, light, 1.2);
      stroke([[dx - w + 1, y - h + 1], [dx + w - 1, y - h + 1]], mark, 0.8, 0.95);
      for (const side of [-1, 1]) oval(dx + side * (w - 1.2), y - h + 1.2, 0.8, 0.8, light, 1);
    }
  } else if (sig === 'chrome') {
    for (const [y, col, h] of [[22, 0xffffff, 2.4], [29, dark, 3.2], [37, 0xe9faff, 2.5], [44, 0x263341, 1.8]]) band(y, col, h, 0.86);
    stroke([[-7, 22], [-4, 27], [-4, 33], [-1, 38]], accent, 1.1, 0.9);
    glint(5, 25, 2, 0xffffff);
    glint(-5, 40, 1.5, accent);
  } else if (sig === 'obsidian') {
    fill([[-8, 23], [-2, 20], [1, 26], [-3, 31]], 0x30313c, 0.9, dark, 0.8);
    fill([[1, 25], [7, 22], [8, 29], [3, 34]], 0x55535a, 0.78, dark, 0.8);
    fill([[-6, 34], [0, 31], [4, 38], [-2, 43]], 0x272932, 0.95, dark, 0.8);
    stroke([[-2, 21], [0, 26], [-3, 30], [1, 35], [-1, 42]], mark, 1.15, 0.98);
    stroke([[5, 24], [3, 28], [6, 31]], 0xffb152, 0.8, 0.9);
  } else if (sig === 'brass') {
    stroke([[-9, 22], [-6, 24], [0, 25], [6, 24], [9, 22]], dark, 4, 0.95);
    stroke([[-9, 22], [-6, 24], [0, 25], [6, 24], [9, 22]], mark, 2.2, 1);
    for (const [dx, y] of [[-5, 31], [5, 31], [-4, 39], [4, 39]]) {
      oval(dx, y, 2, 1.4, dark, 0.96, mark);
      oval(dx, y, 0.9, 0.65, accent, 0.95);
    }
  } else if (sig === 'titanium') {
    for (const [dx, y, endX, endY, col] of [[-7, 24, -2, 29, mark], [4, 22, 8, 27, light], [-8, 33, -3, 38, accent], [2, 36, 7, 42, mark]]) {
      stroke([[dx, y], [dx + 2, y + 1], [endX, endY]], dark, 2.3, 0.8);
      stroke([[dx, y], [dx + 2, y + 1], [endX, endY]], col, 1.1, 0.95);
    }
    for (const y of [27, 34, 41]) stroke([[-3, y], [0, y + 1], [3, y]], light, 0.7, 0.72);
  } else if (sig === 'bronzeage') {
    for (const [y, half] of [[23, 8], [30, 9], [37, 7], [43, 4]]) {
      fill([[-half, y], [-half + 2, y - 2], [0, y - 1], [half - 2, y - 2], [half, y], [half - 1, y + 3], [0, y + 4], [-half + 1, y + 3]], mark, 0.72, dark, 1.25);
      stroke([[-half + 1, y - 0.8], [0, y], [half - 1, y - 0.8]], light, 0.9, 0.94);
    }
    oval(0, 25, 3.1, 3.1, dark, 1, mark);
    oval(0, 25, 2.2, 2.2, mark, 1, light);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const p = point(Math.cos(a) * 1.5, 25 + Math.sin(a) * 1.5);
      oval((p.x - body.x) / (k || 1), 25 + Math.sin(a) * 1.5, 0.45, 0.45, light, 0.9);
    }
  } else if (sig === 'jadeleaf') {
    stroke([[0, 17], [0, 25], [0, 33], [0, 42], [0, 48]], mark, 1.8, 1);
    for (const [dx, y, side] of [[-2, 24, -1], [2, 30, 1], [-2, 36, -1], [1, 42, 1]]) leaf(dx, y, side, light);
    stroke([[-6, 27], [0, 25], [6, 27]], accent, 0.7, 0.9);
  } else if (sig === 'emeraldvein') {
    stroke([[0, 18], [0, 26], [-1, 31], [1, 37], [0, 46]], mark, 1.8, 1);
    for (const [side, y] of [[-1, 23], [1, 27], [-1, 32], [1, 36], [-1, 41]]) {
      stroke([[0, y + 3], [side * 3, y], [side * 7, y - 1], [side * 8, y - 4]], light, 1.1, 0.96);
      glint(side * 7, y - 2, 1.1, 0xffffff);
    }
  } else if (sig === 'neonlime') {
    for (const y of [22, 30, 38]) {
      stroke([[-7, y], [0, y + 4], [7, y]], dark, 4.1, 0.96);
      stroke([[-7, y], [0, y + 4], [7, y]], mark, 2.1, 1);
      stroke([[-5, y], [0, y + 2.8], [5, y]], light, 0.75, 0.92);
    }
  } else if (sig === 'toxicdrip') {
    fill([[-8, 22], [-4, 24], [-2, 22], [2, 24], [6, 21], [8, 24], [7, 29], [5, 27], [3, 34], [1, 28], [-1, 35], [-3, 27], [-6, 32], [-7, 26]], mark, 0.88, dark, 1.3);
    for (const [dx, y] of [[-6, 37], [2, 40], [7, 35]]) oval(dx, y, 1.3, 1.8, light, 0.92, dark);
  } else if (sig === 'cobaltwave') {
    for (const y of [24, 32, 40]) {
      stroke([[-8, y], [-5, y - 2], [-2, y + 2], [2, y - 2], [5, y + 2], [8, y]], dark, 3.2, 0.88);
      stroke([[-8, y], [-5, y - 2], [-2, y + 2], [2, y - 2], [5, y + 2], [8, y]], mark, 1.7, 1);
      glint(0, y, 1.3, light);
    }
  } else if (sig === 'violetcrest') {
    fill([[0, 19], [-2, 25], [-7, 29], [-2, 30], [-5, 36], [0, 33], [5, 36], [2, 30], [7, 29], [2, 25]], mark, 0.72, dark, 1.1);
    for (const [dx, y] of [[-6, 23], [6, 26], [-5, 38], [5, 41]]) glint(dx, y, 2, light);
    stroke([[0, 22], [0, 31], [0, 40]], light, 0.8, 0.88);
  } else if (sig === 'acidyellow') {
    for (const [dx, y] of [[-6, 24], [5, 28], [-3, 35], [6, 39]]) {
      fill([[dx - 3, y], [dx - 1, y - 2.2], [dx + 2, y - 1.4], [dx + 3, y + 1], [dx, y + 2.5], [dx - 2.5, y + 1]], dark, 0.96, 0x374006, 0.8);
      oval(dx, y, 1.5, 1.1, mark, 1);
      glint(dx - 0.3, y - 0.5, 0.8, light);
    }
  } else if (sig === 'glacier') {
    fill([[-8, 24], [-1, 20], [0, 29], [-5, 32]], light, 0.62, 0xffffff, 0.7);
    fill([[1, 22], [8, 26], [4, 32], [0, 29]], 0x62a9d5, 0.58, light, 0.7);
    fill([[-7, 35], [0, 31], [2, 41], [-4, 45]], light, 0.46, 0xffffff, 0.7);
    stroke([[0, 19], [-2, 25], [1, 29], [-3, 35], [0, 40], [-1, 47]], mark, 1.4, 0.98);
    stroke([[-2, 29], [-6, 31], [-8, 34]], mark, 0.9, 0.9);
  } else if (sig === 'arctic') {
    for (const [dx, y] of [[-5, 25], [3, 30], [-3, 36], [5, 41]]) {
      const p = points([[dx - 2, y - 1], [dx - 1, y - 2], [dx + 1, y - 2], [dx + 2, y - 1], [dx + 2, y + 1], [dx + 1, y + 2], [dx - 1, y + 2], [dx - 2, y + 1]]);
      d.fillStyle(light, 0.46);
      d.fillPoints(p, true);
      d.lineStyle(u(0.8), mark, 0.9);
      d.strokePoints(p, true);
    }
    stroke([[-7, 21], [-4, 18], [-2, 21], [0, 17], [2, 21], [4, 18], [7, 21]], light, 1.5, 0.98);
  } else if (sig === 'mint') {
    for (const side of [-1, 1]) {
      stroke([[0, 44], [side * 2, 38], [side * 1, 32], [side * 5, 27], [side * 4, 22]], mark, 1.25, 0.96);
      for (const [dx, y] of [[2, 38], [1, 32], [5, 27], [4, 22]]) {
        stroke([[side * dx, y], [side * (dx + 2), y - 2], [side * (dx + 3), y - 3]], light, 0.9, 0.94);
      }
    }
    for (const [dx, y] of [[-6, 30], [6, 35], [-3, 42]]) glint(dx, y, 1.3, light);
  } else if (sig === 'skyblue') {
    for (const [y, width] of [[25, 7], [34, 8], [42, 5]]) {
      stroke([[-width, y + 1], [-width + 3, y - 1], [-2, y], [2, y - 1], [width, y + 1]], 0xffffff, 3.2, 0.74);
      stroke([[-width, y + 1], [-width + 3, y - 1], [-2, y], [2, y - 1], [width, y + 1]], mark, 1.1, 0.92);
    }
    glint(0, 22, 2, light);
  } else if (sig === 'snowblind') {
    fill([[-7, 36], [-5, 39], [-7, 43], [-3, 46], [0, 43], [4, 46], [7, 41], [5, 37], [0, 39]], dark, 0.86, null);
    for (const [dx, y] of [[-5, 25], [5, 29], [-2, 34], [4, 42]]) {
      stroke([[dx, y - 2.4], [dx, y + 2.4]], mark, 0.9, 0.98);
      stroke([[dx - 2.2, y], [dx + 2.2, y]], mark, 0.9, 0.98);
      stroke([[dx - 1.6, y - 1.6], [dx + 1.6, y + 1.6]], light, 0.65, 0.95);
      stroke([[dx + 1.6, y - 1.6], [dx - 1.6, y + 1.6]], light, 0.65, 0.95);
    }
  } else if (sig === 'hailstone') {
    for (const [dx, y, r] of [[-5, 24, 2.4], [5, 29, 2.8], [-3, 36, 2.5], [4, 42, 2.1]]) {
      oval(dx, y, r, r, mark, 0.28, dark);
      oval(dx, y, r * 0.62, r * 0.62, light, 0.78, 0xffffff);
      oval(dx - 0.5, y - 0.6, 0.55, 0.55, 0xffffff, 0.95);
    }
  } else if (sig === 'emberorange') {
    for (const [dx, y, side] of [[-7, 25, -1], [7, 32, 1], [-5, 40, -1]]) {
      fill([[dx - 2, y + 2], [dx - 2.5, y - 1], [dx, y - 3], [dx + 2.5, y - 1], [dx + 2, y + 2]], dark, 0.92, null);
      fill([[dx - 1.2, y + 1], [dx - 1.5, y - 1], [dx, y - 2], [dx + 1.5, y - 1], [dx + 1.2, y + 1]], mark, 0.98, null);
      oval(dx + side, y - 2.5, 0.8, 1.2, light, 0.95);
    }
    for (const y of [23, 31, 39]) stroke([[-8, y], [-6, y - 1], [-4, y]], 0x281c18, 1.1, 0.8);
  } else if (sig === 'lavavein') {
    for (const path of [[[-7, 22], [-4, 27], [-6, 31], [-2, 35], [-3, 43]], [[6, 24], [3, 29], [6, 33], [2, 38], [4, 44]], [[0, 30], [-2, 33], [1, 36], [0, 41]]]) {
      stroke(path, 0x070707, 3.2, 0.98);
      stroke(path, mark, 1.8, 1);
      stroke(path.slice(0, -1), 0xffd06b, 0.65, 0.92);
    }
  } else if (sig === 'sunsetglow') {
    for (const [y, col, h] of [[24, 0xffd44a, 3.2], [30, 0xff7049, 3.2], [36, 0xf43c86, 3.2], [42, 0x85318f, 2.6]]) band(y, col, h, 0.9);
    oval(0, 22, 3.2, 3.2, 0xfff3a8, 0.95, mark);
    glint(0, 22, 2.2, 0xffffff);
  } else if (sig === 'cinder') {
    for (const [dx, y, r] of [[-5, 24, 2.4], [5, 29, 2.8], [-3, 36, 2.5], [4, 42, 2]]) {
      oval(dx, y, r, r * 0.85, dark, 0.96, 0x77716b);
      oval(dx, y, r * 0.54, r * 0.45, mark, 0.98);
      oval(dx - 0.5, y - 0.5, r * 0.2, r * 0.18, 0xffe09a, 0.95);
    }
  } else if (sig === 'scorched') {
    for (const [dx, y] of [[-5, 22], [1, 24], [5, 27], [-7, 33], [-1, 36], [4, 40], [0, 45]]) {
      stroke([[dx, y], [dx + 1, y + 4], [dx - 0.5, y + 7]], dark, 1.2, 0.9);
    }
    stroke([[-6, 26], [-3, 29], [-4, 33], [0, 36], [1, 41]], mark, 1.25, 0.95);
    stroke([[6, 31], [3, 34], [5, 38], [2, 42]], 0xffad45, 0.9, 0.9);
  } else if (sig === 'lagoon') {
    for (const y of [23, 31, 39]) {
      stroke([[-8, y], [-5, y - 2], [-2, y + 1], [2, y - 1], [5, y + 2], [8, y]], mark, 1.4, 0.95);
    }
    for (const [dx, y] of [[-5, 27], [3, 34], [-2, 42]]) {
      stroke([[dx - 2, y], [dx, y - 1.6], [dx + 2, y], [dx, y + 1.6], [dx - 2, y]], light, 0.85, 0.86);
    }
  } else if (sig === 'kiwi') {
    oval(0, 32, 7.2, 7.2, mark, 0.84, dark);
    oval(0, 32, 5.3, 5.3, light, 0.96, 0xeaff9d);
    oval(0, 32, 1.6, 1.6, 0xf7e8a3, 0.9);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      oval(Math.cos(a) * 4, 32 + Math.sin(a) * 4, 0.65, 0.9, dark, 0.98);
    }
  } else if (sig === 'mango') {
    fill([[-7, 24], [-3, 21], [1, 23], [6, 28], [3, 31], [-2, 29]], 0xffd24c, 0.9, dark, 0.85);
    fill([[-3, 30], [1, 27], [7, 31], [6, 36], [2, 37]], 0xf8b52c, 0.9, dark, 0.8);
    oval(-6, 37, 3.4, 3.8, 0xe63c3f, 0.72);
    for (const [dx, y] of [[-2, 26], [2, 33], [4, 39], [-5, 31]]) oval(dx, y, 0.6, 1, dark, 0.95);
    glint(3, 25, 1.1, light);
  } else if (sig === 'junglecat') {
    for (const [dx, y, r] of [[-5, 24, 2.6], [5, 27, 2.5], [-3, 34, 2.8], [5, 39, 2.3], [-5, 43, 1.8]]) {
      oval(dx, y, r, r * 0.8, dark, 0.98, mark);
      oval(dx, y, r * 0.4, r * 0.32, mark, 0.96);
    }
  } else if (sig === 'bubblegum') {
    oval(-2, 30, 6.3, 6.3, mark, 0.74, dark);
    oval(-2, 30, 4.8, 4.8, 0xff93c9, 0.62, light);
    oval(-4, 27, 1.8, 1.2, 0xffffff, 0.95);
    for (const [dx, y, r] of [[6, 23, 2], [5, 39, 1.6], [-7, 40, 1.2]]) oval(dx, y, r, r, accent, 0.84, light);
  } else if (sig === 'lemonzest') {
    oval(0, 31, 7, 7, mark, 0.98, dark);
    oval(0, 31, 4.7, 4.7, 0xfffbb0, 0.96, light);
    oval(0, 31, 1, 1, light, 1);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      stroke([[Math.cos(a) * 1.1, 31 + Math.sin(a) * 1.1], [Math.cos(a) * 4.2, 31 + Math.sin(a) * 4.2]], 0xd4a91f, 0.65, 0.9);
      oval(Math.cos(a) * 3.2, 31 + Math.sin(a) * 3.2, 0.42, 0.68, dark, 0.95);
    }
  } else if (sig === 'berrypurple') {
    for (const [dx, y, r] of [[-5, 26, 2.6], [-1, 24, 2.7], [3, 26, 2.4], [-3, 31, 2.7], [2, 32, 2.5]]) oval(dx, y, r, r, mark, 0.92, dark);
    for (const [dx, y] of [[-5, 26], [-1, 24], [3, 26], [-3, 31], [2, 32]]) {
      oval(dx, y, 0.55, 0.65, dark, 0.96);
      oval(dx - 0.6, y - 0.7, 0.6, 0.5, light, 0.82);
    }
    leaf(-5, 38, -1, light);
    leaf(3, 41, 1, light);
  } else if (sig === 'sherbet') {
    stroke([[-6, 25], [-2, 22], [3, 23], [6, 27], [4, 30], [0, 30], [-2, 28], [1, 26], [4, 28]], 0xff7c40, 2, 0.96);
    stroke([[-6, 34], [-2, 32], [3, 33], [6, 36], [3, 39], [-1, 38]], 0xffd0a2, 2.3, 0.98);
    oval(4, 23, 2.8, 2.4, light, 0.96, 0xd57943);
    glint(4, 22, 1.4, 0xffffff);
  } else if (sig === 'nightshade') {
    for (const [dx, y] of [[-5, 24], [5, 29], [-3, 37], [5, 42]]) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        oval(dx + Math.cos(a) * 1.7, y + Math.sin(a) * 1.7, 1.15, 1.15, mark, 0.92);
      }
      oval(dx, y, 0.9, 0.9, 0xffe47a, 1);
    }
    leaf(-6, 33, -1, 0x6bc96d);
    leaf(3, 35, 1, 0x6bc96d);
  } else if (sig === 'miami') {
    for (const [y, col] of [[23, 0x38f2db], [27, 0xf3489b], [31, 0xffd45a], [35, 0x39dddc], [39, 0xf3489b]]) band(y, col, 1.8, 0.94);
    stroke([[-7, 22], [0, 19], [7, 22]], light, 1.2, 0.96);
  } else if (sig === 'lasertag') {
    band(31, dark, 6.2, 0.98);
    band(31, mark, 2.4, 1);
    for (const [dx, y] of [[-7, 24], [7, 38]]) {
      oval(dx, y, 3.1, 3.1, dark, 1, mark);
      oval(dx, y, 1.8, 1.8, accent, 0.9, light);
      oval(dx, y, 0.65, 0.65, 0xffffff, 1);
    }
  } else if (sig === 'nanobot') {
    for (const [dx, y, w, h] of [[-4, 24, 3.2, 3.3], [4, 31, 3.2, 3.3], [-3, 39, 3, 3.2]]) {
      fill([[dx - w, y - h], [dx + w, y - h], [dx + w, y + h], [dx - w, y + h]], dark, 0.86, light, 0.85);
      stroke([[dx - w + 1, y], [dx + w - 1, y]], mark, 1.1, 0.96);
      oval(dx, y, 1.1, 1.1, pal.eye || 0xff3a3a, 1, dark);
    }
  } else if (sig === 'plasma') {
    for (const [side, y] of [[-1, 23], [1, 27], [-1, 35], [1, 39]]) {
      stroke([[side * 8, y], [side * 4, y + 3], [side * 1, y + 1], [side * 4, y + 5], [side * 7, y + 4]], dark, 3.2, 0.9);
      stroke([[side * 8, y], [side * 4, y + 3], [side * 1, y + 1], [side * 4, y + 5], [side * 7, y + 4]], mark, 1.6, 1);
    }
    oval(0, 31, 3.2, 4.1, mark, 0.96, light);
    oval(0, 31, 1.35, 2.5, 0xffffff, 0.92);
  } else if (sig === 'bonsai') {
    stroke([[0, 44], [0, 37], [-1, 32], [0, 27]], 0x9c7440, 2.4, 0.96);
    stroke([[-4, 37], [0, 38], [4, 37]], light, 0.8, 0.88);
    for (const [dx, y, r] of [[-4, 24, 3], [0, 21, 3.6], [4, 24, 3], [-2, 27, 2.6], [3, 27, 2.5]]) oval(dx, y, r, r * 0.82, mark, 0.9, dark);
    for (const [dx, y] of [[-4, 24], [0, 21], [4, 24]]) oval(dx - 0.8, y - 0.7, 0.7, 0.7, light, 0.9);
  } else if (sig === 'kelp') {
    for (const side of [-1, 1]) {
      for (const [offset, end] of [[0, 27], [3, 33], [-2, 39]]) {
        stroke([[side * 2, 45], [side * 5, 40], [side * (5 + offset), 35], [side * (7 + offset), end], [side * (5 + offset), end - 3]], dark, 2.7, 0.78);
        stroke([[side * 2, 45], [side * 5, 40], [side * (5 + offset), 35], [side * (7 + offset), end], [side * (5 + offset), end - 3]], mark, 1.4, 0.96);
        oval(side * (7 + offset), end, 1.1, 1.1, light, 0.94);
      }
    }
  } else if (sig === 'bark') {
    for (const [dx, y, half] of [[-5, 23, 4], [4, 31, 5], [-2, 40, 4]]) {
      fill([[dx - half, y - 4], [dx - 1, y - 5], [dx + half, y - 2], [dx + half - 1, y + 4], [dx, y + 5], [dx - half, y + 2]], dark, 0.72, mark, 1);
      stroke([[dx - 1, y - 3], [dx, y], [dx - 1, y + 3]], light, 0.75, 0.85);
    }
    for (const [dx, y] of [[-5, 28], [4, 37]]) {
      oval(dx, y, 2.4, 2.4, dark, 0.6, light);
      oval(dx, y, 1.2, 1.2, mark, 0.7);
    }
    oval(0, 21, 1.6, 1.6, 0x8cdf78, 0.95, light);
  } else if (sig === 'koi') {
    fill([[-8, 23], [-5, 21], [-2, 24], [-4, 28], [-8, 27]], mark, 0.98, 0xe6592f, 0.7);
    fill([[3, 29], [7, 27], [8, 31], [5, 34], [2, 33]], mark, 0.98, 0xe6592f, 0.7);
    fill([[-5, 38], [-1, 35], [2, 38], [1, 43], [-3, 45]], mark, 0.98, 0xe6592f, 0.7);
    for (const [y, half] of [[25, 5], [32, 6], [39, 4]]) stroke([[-half, y], [0, y + 2], [half, y]], 0xffd2a8, 0.8, 0.84);
    // A low, cream-edged dorsal fin sits on the back, not in front of the face.
    fill([[-4, 28], [-2, 24], [0, 26], [2, 23], [4, 28]], mark, 0.9, dark, 0.75);
  } else if (sig === 'kitsune') {
    stroke([[0, 18], [1, 25], [0, 33], [-1, 43]], light, 3.2, 0.95);
    fill([[-8, 25], [-5, 22], [-2, 25], [-4, 29], [-8, 29]], pal.dark || mark, 0.86, 0x7b301c, 0.8);
    fill([[3, 33], [7, 30], [8, 34], [5, 38], [2, 37]], pal.dark || mark, 0.84, 0x7b301c, 0.8);
    for (const [dx, y] of [[-5, 34], [4, 43], [-2, 27]]) stroke([[dx, y], [dx + 1, y + 2], [dx + 3, y + 3]], 0x9a3e20, 0.9, 0.86);
  }
}

// The solid pieces a special morph wears over its body and limbs, below the
// eyes: tails, back fins, the reaper's cowl and the vampire's raised collar.
function drawFrogOver(d, pal, k, extra, at, motion = 0) {
  const u = (v) => v * k;
  const { head, body, by, cx, origin, outlineAt, snout } = at;
  const GOLD = 0xffdf6a;
  const withAcc = (kind, rx, ry, strength, fn) => moved(d, rx, ry, accMove(motion, kind, k, strength), fn);
  // A darker rim cut from any colour, so an outline can come from the morph's
  // own palette and still read as a dark edge.
  const darken = (hex, amt = 0.45) => {
    const r = Math.round(((hex >> 16) & 255) * (1 - amt));
    const g = Math.round(((hex >> 8) & 255) * (1 - amt));
    const b = Math.round((hex & 255) * (1 - amt));
    return (r << 16) | (g << 8) | b;
  };
  // A feather or a tuft: a rounded blade from its root to its tip, rimmed dark
  // round the whole edge and lit along one side.
  const quill = (x0, y0, x1, y1, w, fill, edge, hi) => {
    d.lineStyle(u(w + 1.8), edge, 1);
    d.lineBetween(x0, y0, x1, y1);
    d.fillStyle(edge, 1);
    d.fillCircle(x0, y0, u((w + 1.8) / 2));
    d.fillCircle(x1, y1, u((w + 1.8) / 2));
    d.lineStyle(u(w), fill, 1);
    d.lineBetween(x0, y0, x1, y1);
    d.fillStyle(fill, 1);
    d.fillCircle(x0, y0, u(w / 2));
    d.fillCircle(x1, y1, u(w / 2));
    if (hi !== undefined) {
      d.lineStyle(u(Math.max(0.6, w * 0.22)), hi, 0.75);
      d.lineBetween(
        x0 + (x1 - x0) * 0.25,
        y0 + (y1 - y0) * 0.25 - u(w * 0.2),
        x0 + (x1 - x0) * 0.8,
        y0 + (y1 - y0) * 0.8 - u(w * 0.2)
      );
    }
  };
  // A demon's tail: a dark whip sweeping low out beside the right hind foot,
  // under the bat wing, ending in an ember-red spade clear of the wing.
  if (extra === 'demon') {
    const edge = darken(pal.body, 0.35);
    const root = { x: cx + u(5), y: u(46.5) + by };
    const c = { x: cx + u(17), y: u(56) + by };
    const tip = { x: cx + u(26), y: u(51.5) + by };
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const q = (1 - t) * (1 - t);
      const r2 = 2 * (1 - t) * t;
      const s = t * t;
      pts.push({
        x: q * root.x + r2 * c.x + s * tip.x,
        y: q * root.y + r2 * c.y + s * tip.y
      });
    }
    withAcc('swish', root.x, root.y, 1.2, () => {
      for (const [col, w] of [[edge, u(4.4)], [pal.dark, u(2.6)]]) {
        d.lineStyle(w, col, 1);
        d.strokePoints(pts, false);
        d.fillStyle(col, 1);
        d.fillCircle(pts[0].x, pts[0].y, w / 2);
      }
      const ex = tip.x + u(1.4);
      const ey = tip.y - u(0.6);
      d.fillStyle(edge, 1);
      d.fillPoints(
        [
          { x: ex - u(3.6), y: ey - u(1.2) },
          { x: ex, y: ey - u(5.6) },
          { x: ex + u(3.8), y: ey - u(1.6) },
          { x: ex, y: ey + u(2.4) }
        ],
        true
      );
      d.fillStyle(pal.mark || pal.light, 1);
      d.fillPoints(
        [
          { x: ex - u(2.5), y: ey - u(1.0) },
          { x: ex, y: ey - u(4.2) },
          { x: ex + u(2.7), y: ey - u(1.3) },
          { x: ex, y: ey + u(1.3) }
        ],
        true
      );
      d.fillStyle(0xffffff, 0.55);
      d.fillCircle(ex - u(0.8), ey - u(2.0), u(0.7));
    });
  }
  // The kitsune's plush fox brush: a thick rounded root at the rump, a sweeping
  // vermilion plume with layered fur locks and a cream tufted tip, and two
  // smaller translucent spirit-tail echoes fanning out beside it. All three are
  // worn over the rump, like every other tail in the swamp, so the brush stays
  // in plain sight beside the frog instead of hiding behind its body.
  if (extra === 'kitsune') {
    const coat = pal.dark || 0xe85e22;
    const tipCol = pal.light || 0xffead0;
    const edge = darken(coat, 0.55);
    const plume = (root, control, tip, size, alpha, colour) => {
      const centers = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        const q = (1 - t) * (1 - t);
        const r = 2 * (1 - t) * t;
        const s = t * t;
        centers.push({
          x: q * root.x + r * control.x + s * tip.x,
          y: q * root.y + r * control.y + s * tip.y,
          radius: u(size * (1.6 * (1 - t) + 5.5 * Math.sin(Math.PI * t) * (0.65 + t * 0.6)))
        });
      }
      for (const p of centers) {
        d.fillStyle(edge, 0.95 * alpha);
        d.fillCircle(p.x, p.y, p.radius + u(1.5 * size));
      }
      for (const p of centers) {
        d.fillStyle(colour, alpha);
        d.fillCircle(p.x, p.y, p.radius);
      }
      for (let i = 10; i < centers.length; i++) {
        const p = centers[i];
        d.fillStyle(tipCol, 0.96 * alpha);
        d.fillCircle(p.x, p.y, p.radius * 0.92);
      }
      return centers;
    };
    withAcc('swish', body.x, u(46) + by, 0.55, () => {
      const pt = (x, y) => ({ x: body.x + u(x), y: by + u(y) });
      const base = pt(1, 46);
      plume(base, pt(-16, 59), pt(-26, 38), 0.49, 0.18, 0xffbd64);
      plume(base, pt(-7, 57), pt(-23, 54), 0.36, 0.15, 0xffcd78);
      const centers = plume(
        base,
        pt(26, 61),
        pt(26, 30),
        1,
        1,
        coat
      );
      d.lineStyle(u(0.8), 0xffd18a, 0.72);
      d.lineBetween(centers[5].x - u(1.2), centers[5].y - u(1.5), centers[11].x - u(1.2), centers[11].y - u(1.5));
    });
  }
  // Flank fins and feather tufts: anchored on the outline at the flank edge and
  // pointing outward, behind the body, so each changes the silhouette.
  if (extra === 'gryphon' || extra === 'leviathan') {
    const fin = extra === 'leviathan';
    const edge = fin ? darken(pal.dark, 0.55) : darken(pal.body, 0.5);
    const specs = fin ? [[25, 6.2, 3.4], [30.5, 6.8, 3.6], [36, 5.6, 3.0]] : [[25, 6.8, 3.6], [30.5, 7.2, 3.8], [36, 6.0, 3.2]];
    for (const side of [-1, 1]) {
      for (const [y0, len, w] of specs) {
        const ay = snout(y0);
        const half = outlineAt(ay);
        const ax = origin.x + side * half * 0.92;
        withAcc('ruffle', ax, ay, 1, () => {
          if (fin) {
            const pts = [
              { x: ax, y: ay - u(w * 0.6) },
              { x: origin.x + side * (half + u(len)), y: ay + u(len * 0.35) },
              { x: origin.x + side * (half + u(len * 0.55)), y: ay + u(w * 0.9) },
              { x: ax, y: ay + u(w) }
            ];
            d.fillStyle(pal.dark, 0.95);
            d.fillPoints(pts, true);
            d.lineStyle(u(1.8), edge, 1);
            d.strokePoints(pts, true);
            d.lineStyle(u(0.9), 0xffffff, 0.5);
            d.lineBetween(pts[0].x, pts[0].y + u(0.6), pts[1].x, pts[1].y - u(0.4));
            d.lineStyle(u(0.8), pal.light, 0.75);
            d.lineBetween(ax + side * u(0.6), ay, origin.x + side * (half + u(len * 0.62)), ay + u(len * 0.24));
          } else {
            quill(ax, ay, origin.x + side * (half + u(len)), ay + u(len * 0.5), w, pal.dark, edge, 0xffffff);
            quill(
              ax,
              ay + u(1.8),
              origin.x + side * (half + u(len * 0.62)),
              ay + u(len * 0.55),
              w * 0.8,
              pal.light,
              edge,
              0xffffff
            );
          }
        });
      }
    }
    if (fin) {
      // The leviathan's fan tail spreads behind the rump, between the feet.
      withAcc('swish', origin.x, snout(47.2), 1.1, () => {
        const fan = [
          { x: origin.x - u(2.2), y: snout(47.2) },
          { x: origin.x - u(8.6), y: snout(56.4) },
          { x: origin.x - u(2.6), y: snout(54.4) },
          { x: origin.x, y: snout(58.4) },
          { x: origin.x + u(2.6), y: snout(54.4) },
          { x: origin.x + u(8.6), y: snout(56.4) },
          { x: origin.x + u(2.2), y: snout(47.2) }
        ];
        d.fillStyle(pal.dark, 0.95);
        d.fillPoints(fan, true);
        d.lineStyle(u(1.8), edge, 1);
        d.strokePoints(fan, true);
        d.lineStyle(u(0.9), pal.light, 0.8);
        d.lineBetween(origin.x, snout(48.6), origin.x, snout(57.4));
        d.lineBetween(origin.x, snout(49.4), origin.x - u(7.2), snout(55.8));
        d.lineBetween(origin.x, snout(49.4), origin.x + u(7.2), snout(55.8));
      });
    }
  }
  // The reaper's cowl: a dark hood arching behind the head and round its sides,
  // open across the front, so the face, both eyes and the snout stay clear.
  if (extra === 'reaper') {
    const outer = [
      [-14.5, 11.4], [-18.8, 15.4], [-20.8, 21.4], [-19.6, 27.2], [-14.6, 31.8],
      [-7.4, 34.8], [0, 35.8], [7.4, 34.8], [14.6, 31.8], [19.6, 27.2],
      [20.8, 21.4], [18.8, 15.4], [14.5, 11.4], [10.4, 14.2], [10.8, 21.0],
      [8.8, 27.4], [5.2, 31.4], [0, 32.6], [-5.2, 31.4], [-8.8, 27.4],
      [-10.8, 21.0], [-10.4, 14.2]
    ];
    const pts = outer.map(([dx, y]) => ({ x: head.x + u(dx), y: u(y) + by }));
    withAcc('billow', head.x, snout(14), 1, () => {
      d.fillStyle(pal.body, 1);
      d.fillPoints(pts, true);
      d.lineStyle(u(1.6), pal.light, 0.9);
      d.strokePoints(pts.slice(0, 13), false);
      d.lineStyle(u(0.8), 0xffffff, 0.25);
      d.strokePoints(pts.slice(0, 13), false);
      d.lineStyle(u(1.1), pal.eyeAura || pal.dark, 0.8);
      d.strokePoints(pts.slice(13), false);
    });
  }
  // The vampire's raised cape collar: two tall pointed lobes in blood red behind
  // the head, deep-plum rimmed and lit along their top edges.
  if (extra === 'vampire') {
    const edge = darken(pal.body, 0.15);
    for (const side of [-1, 1]) {
      const X = (lx) => cx + side * u(lx);
      const Y = (y) => u(y) + by;
      withAcc('billow', head.x, snout(30.6), 1.1, () => {
        const pts = [
          { x: X(7.4), y: Y(30.6) },
          { x: X(13.4), y: Y(24.0) },
          { x: X(18.8), y: Y(12.6) },
          { x: X(21.2), y: Y(20.4) },
          { x: X(19.4), y: Y(27.8) },
          { x: X(12.4), y: Y(32.0) }
        ];
        d.fillStyle(pal.dark, 1);
        d.fillPoints(pts, true);
        d.lineStyle(u(2), edge, 1);
        d.strokePoints(pts, true);
        d.lineStyle(u(1), pal.eyeAura || pal.eye, 0.75);
        d.lineBetween(X(13.6), Y(23.6), X(18.4), Y(13.2));
        d.lineStyle(u(0.8), 0xffffff, 0.3);
        d.lineBetween(X(11.2), Y(29.2), X(17.6), Y(14.6));
      });
    }
  }
}

// The pieces a special morph wears on its head and back, drawn over the body and
// before its eyes: horns, a halo, antennae, plates, a unicorn's horn, a
// vampire's fangs, a ghost's trailing wisp and the deity's crown. Everything
// that spreads behind the frog — tails, fins, the reaper's cowl, the vampire's
// collar and the soft aura — is drawn earlier, behind the body, in
// drawFrogBack(); the wings are drawn over the back in drawFrogWings().
function drawFrogExtra(d, pal, pose, k, extra, at) {
  const u = (v) => v * k;
  const { head, body, by, mark, dark, snout } = at;
  const GOLD = 0xffdf6a;
  if (extra === 'demon' || extra === 'dragon' || extra === 'wyvern' || extra === 'basilisk') {
    // Two horns from the brow, curving up and back, with a lit edge.
    for (const side of [-1, 1]) {
      const hx = head.x + side * u(7.4);
      const hy = u(9) + by;
      d.fillStyle(dark, 1);
      d.fillTriangle(hx - u(2.6), hy + u(1.6), hx + u(2.6), hy + u(1.6), hx + side * u(2.6), hy - u(8.4));
      d.fillStyle(mark, 1);
      d.fillTriangle(hx - u(1.5), hy + u(1.2), hx + u(1.5), hy + u(1.2), hx + side * u(1.9), hy - u(7));
      d.fillStyle(pal.light, 0.6);
      d.fillCircle(hx + side * u(1.4), hy - u(5.6), u(0.8));
    }
  }
  if (extra === 'angel' || extra === 'deity' || extra === 'phoenix' || extra === 'unicorn') {
    // A halo, hovering above the head, with a soft glow.
    const hy = u(1.5) + by;
    d.fillStyle(GOLD, 0.14);
    d.fillEllipse(head.x, hy, u(18), u(7));
    d.lineStyle(u(2), GOLD, 0.95);
    d.strokeEllipse(head.x, hy, u(13), u(4.6));
    d.lineStyle(u(0.9), 0xfff6c8, 0.8);
    d.strokeEllipse(head.x, hy, u(10.4), u(3.4));
  }
  if (extra === 'deity') {
    // The five-point gold crown sits behind the eyes: a band across the head
    // below them with its points rising between them, never on the snout.
    const gold = pal.mark || GOLD;
    const trim = 0x8a6a10;
    const bandY = u(19.2) + by;
    d.fillStyle(trim, 1);
    d.fillRoundedRect(head.x - u(7.4), bandY - u(0.6), u(14.8), u(4.4), u(1.8));
    d.fillStyle(gold, 1);
    d.fillRoundedRect(head.x - u(6.8), bandY, u(13.6), u(3.4), u(1.5));
    for (let i = 0; i < 5; i++) {
      const px = head.x - u(5.2) + u(i * 2.6);
      const peak = (i === 2 ? u(11.2) : i === 1 || i === 3 ? u(13.8) : u(15.8)) + by;
      d.fillStyle(trim, 1);
      d.fillTriangle(px - u(1.4), bandY + u(0.4), px + u(1.4), bandY + u(0.4), px, peak - u(0.5));
      d.fillStyle(gold, 1);
      d.fillTriangle(px - u(1.0), bandY + u(0.2), px + u(1.0), bandY + u(0.2), px, peak);
    }
    d.fillStyle(0x1fd18a, 1);
    d.fillCircle(head.x, bandY + u(1.8), u(0.95));
    d.fillStyle(0xffffff, 0.85);
    d.fillCircle(head.x - u(0.3), bandY + u(1.5), u(0.35));
  }
  if (extra === 'alien' || extra === 'robot' || extra === 'mothking') {
    // Antennae: two stalks with a dot, feathery for the moth king.
    for (const side of [-1, 1]) {
      const ax = head.x + side * u(4.6);
      const ay = u(6) + by;
      d.lineStyle(u(1.4), dark, 0.95);
      d.lineBetween(ax, ay, ax + side * u(3.4), ay - u(8));
      d.fillStyle(extra === 'robot' ? 0xff3a3a : pal.light, 1);
      d.fillCircle(ax + side * u(3.4), ay - u(8), u(1.6));
      if (extra === 'mothking') {
        d.lineStyle(u(0.9), pal.light, 0.8);
        for (let i = 1; i <= 3; i++) {
          d.lineBetween(
            ax + side * u(i * 0.9),
            ay - u(i * 2.1),
            ax + side * u(i * 0.9 + 2.2),
            ay - u(i * 2.1 + 1.6)
          );
        }
      }
    }
  }
  if (extra === 'golem' || extra === 'dragon') {
    // Raised plates down the back, with a lit seam.
    for (let i = 0; i < 3; i++) {
      const py = u(24) + u(i * 7) + by;
      d.fillStyle(dark, 0.95);
      d.fillRoundedRect(body.x - u(5.4), py, u(10.8), u(5), u(2));
      d.fillStyle(mark, 0.8);
      d.fillRoundedRect(body.x - u(4), py + u(1), u(8), u(2.4), u(1.2));
    }
  }
  if (extra === 'vampire') {
    // Two clear fangs hanging from the corners of the mouth, dark-rimmed and
    // bright white so they read even at the preview's small size.
    for (const side of [-1, 1]) {
      const fx = head.x + side * u(2.9);
      const top = snout(5.6);
      const tip = snout(10.4);
      d.fillStyle(pal.body, 1);
      d.fillTriangle(fx - u(1.6), top, fx + u(1.6), top, fx, tip + u(0.7));
      d.fillStyle(0xffffff, 0.97);
      d.fillTriangle(fx - u(1.0), top + u(0.5), fx + u(1.0), top + u(0.5), fx, tip);
    }
  }
  if (extra === 'ghost') {
    // The ghost trails away into a wisp where its hind feet would be.
    d.fillStyle(pal.body, 0.55);
    d.fillEllipse(body.x, u(52) + by, u(9), u(12));
    d.fillEllipse(body.x - u(4), u(57) + by, u(5), u(8));
    d.fillEllipse(body.x + u(4), u(57) + by, u(5), u(8));
  }
  if (extra === 'unicorn') {
    // A single spiral horn from the brow.
    d.fillStyle(0xf6e8ff, 1);
    d.fillTriangle(head.x - u(1.8), u(8) + by, head.x + u(1.8), u(8) + by, head.x, u(-2.4) + by);
    d.lineStyle(u(0.8), 0xffb0e0, 0.85);
    d.lineBetween(head.x - u(0.9), u(6.4) + by, head.x + u(0.9), u(4.6) + by);
    d.lineBetween(head.x - u(0.6), u(3.4) + by, head.x + u(0.6), u(1.6) + by);
  }
  // ---- the approved refresh's own small pieces ------------------------------
  // Every one of these sits clear of the eyes and the snout tip, inside the
  // frame the frog is baked in, and is drawn under the eyes so the face stays
  // the frog's own.
  if (extra === 'bogseed') {
    // The starter's own mark: one asymmetrical mossy seed tuft on the brow,
    // dark-rimmed and lit, with a single seed at its root.
    for (const [ax, ay, bx, ay2, w] of [
      [-4.4, 2.8, -8.6, -2.4, 2.2],
      [-2.8, 2.4, -3.6, -3.2, 1.9],
      [-1.2, 2.6, 1.4, -1.8, 1.6]
    ]) {
      d.lineStyle(u(w + 1.4), dark, 0.95);
      d.lineBetween(head.x + u(ax), u(ay) + by, head.x + u(bx), u(ay2) + by);
      d.lineStyle(u(w), mark, 1);
      d.lineBetween(head.x + u(ax), u(ay) + by, head.x + u(bx), u(ay2) + by);
    }
    d.fillStyle(dark, 0.95);
    d.fillCircle(head.x - u(3.6), u(3) + by, u(1.7));
    d.fillStyle(pal.light, 0.95);
    d.fillCircle(head.x - u(3.8), u(2.8) + by, u(1));
  }
  if (extra === 'reedcrest') {
    // A swept reed crest with a seed tip, leaning off the top of the brow.
    const rootX = head.x + u(0.4);
    const rootY = u(2.6) + by;
    const crest = [
      { x: rootX, y: rootY },
      { x: rootX + u(2.2), y: rootY - u(3) },
      { x: rootX + u(6.8), y: rootY - u(5.4) }
    ];
    d.lineStyle(u(3.4), dark, 0.95);
    d.strokePoints(crest, false);
    d.lineStyle(u(2), mark, 1);
    d.strokePoints(crest, false);
    d.lineStyle(u(0.8), pal.light, 0.9);
    d.lineBetween(rootX + u(0.4), rootY - u(0.4), rootX + u(5.6), rootY - u(4.6));
    d.fillStyle(dark, 0.96);
    d.fillEllipse(rootX + u(7.6), rootY - u(5.6), u(3.4), u(2.4));
    d.fillStyle(pal.light, 0.95);
    d.fillEllipse(rootX + u(7.6), rootY - u(5.6), u(2.1), u(1.4));
  }
  if (extra === 'mosscap') {
    // Two tiny mushroom caps growing out of the shoulder moss.
    for (const [dx, y, s] of [
      [-6.4, 20.4, 1],
      [4.6, 18.8, 0.76]
    ]) {
      const mx = body.x + u(dx);
      const my = snout(y);
      d.fillStyle(0xe8dcc0, 1);
      d.fillRect(mx - u(0.9 * s), my - u(0.4), u(1.8 * s), u(4.4 * s));
      d.fillStyle(dark, 1);
      d.fillEllipse(mx, my - u(1.1 * s), u(9 * s), u(5.8 * s));
      d.fillStyle(0xd26a4a, 1);
      d.fillEllipse(mx, my - u(1.4 * s), u(7.4 * s), u(4.2 * s));
      d.fillStyle(0xffe9cf, 0.95);
      d.fillCircle(mx - u(1.6 * s), my - u(1.8 * s), u(0.9 * s));
      d.fillCircle(mx + u(1.4 * s), my - u(0.9 * s), u(0.7 * s));
    }
  }
  if (extra === 'cattailplume') {
    // One tall cattail seed plume: a reed stalk out of the brow with its brown
    // plume, a lit flank and a pale spike at the very top.
    const sx = head.x + u(3);
    const sy = u(3.4) + by;
    const tipX = sx + u(4.6);
    const tipY = sy - u(12.2);
    d.lineStyle(u(2.6), dark, 0.95);
    d.lineBetween(sx, sy, tipX, tipY);
    d.lineStyle(u(1.5), 0x6f8b3c, 1);
    d.lineBetween(sx, sy, tipX, tipY);
    const px = sx + u(3.4);
    const py = sy - u(8.8);
    d.fillStyle(dark, 0.96);
    d.fillEllipse(px, py, u(5.4), u(9.4));
    d.fillStyle(0x7a4a22, 1);
    d.fillEllipse(px, py, u(4), u(7.6));
    d.fillStyle(0xc98f4a, 0.8);
    d.fillEllipse(px - u(0.7), py - u(1.4), u(1.4), u(3.6));
    d.lineStyle(u(1.2), dark, 0.9);
    d.lineBetween(tipX, tipY, tipX + u(1.2), tipY - u(4.4));
    d.lineStyle(u(0.8), pal.light, 0.95);
    d.lineBetween(tipX, tipY, tipX + u(1.2), tipY - u(4.2));
  }
  if (extra === 'jellocrown') {
    // The Jello Crown: a crooked arc of three clear jelly cubes over the brow,
    // the middle one holding a bright cherry bubble and a rainbow glint.
    const cube = (dx, y, s, skew, tint) => {
      const cx0 = head.x + u(dx);
      const cy0 = y + by;
      const w = u(s);
      const outer = [
        { x: cx0 - w + u(skew), y: cy0 - w },
        { x: cx0 + w + u(skew), y: cy0 - w },
        { x: cx0 + w - u(skew), y: cy0 + w },
        { x: cx0 - w - u(skew), y: cy0 + w }
      ];
      const iw = w * 0.6;
      const inner = [
        { x: cx0 - iw + u(skew * 0.6), y: cy0 - iw },
        { x: cx0 + iw + u(skew * 0.6), y: cy0 - iw },
        { x: cx0 + iw - u(skew * 0.6), y: cy0 + iw },
        { x: cx0 - iw - u(skew * 0.6), y: cy0 + iw }
      ];
      d.fillStyle(0x0b4650, 0.3);
      d.fillPoints(
        outer.map((p) => ({ x: p.x + u(0.4), y: p.y + u(0.6) })),
        true
      );
      d.fillStyle(0xffffff, 0.38);
      d.fillPoints(outer, true);
      d.fillStyle(tint, 0.7);
      d.fillPoints(inner, true);
      d.lineStyle(u(0.85), 0xffffff, 0.9);
      d.strokePoints(outer, true);
      d.fillStyle(0xffffff, 0.8);
      d.fillCircle(cx0 - w * 0.35, cy0 - w * 0.35, u(0.5));
    };
    cube(-3.5, 1.2, 2.2, 0.8, 0xff4b88);
    cube(3.5, 0.9, 2.2, -0.8, 0x51d9d8);
    cube(0, -2.2, 2.6, 0.4, 0xf7ec4c);
    d.fillStyle(0xff2d55, 0.96);
    d.fillCircle(head.x, -1.6 + by, u(1.6));
    d.fillStyle(0xffd6e0, 0.95);
    d.fillCircle(head.x - u(0.45), -2.2 + by, u(0.55));
    d.lineStyle(u(0.7), 0xff4b88, 0.85);
    d.lineBetween(head.x + u(4.4), -3.6 + by, head.x + u(6.2), -5.4 + by);
    d.lineStyle(u(0.7), 0xf7ec4c, 0.85);
    d.lineBetween(head.x + u(5), -3.2 + by, head.x + u(6.8), -5 + by);
    d.lineStyle(u(0.7), 0x51d9d8, 0.85);
    d.lineBetween(head.x + u(5.6), -2.8 + by, head.x + u(7.4), -4.6 + by);
  }
  if (extra === 'brasscannon') {
    // A substantial brass shoulder collar with rivets and two glowing vents.
    const brass = pal.mark || 0xd7a63f;
    const collarY = u(20.6) + by;
    d.fillStyle(pal.dark, 0.95);
    d.fillRoundedRect(head.x - u(13.4), collarY - u(2.8), u(26.8), u(7), u(3.4));
    d.fillStyle(brass, 1);
    d.fillRoundedRect(head.x - u(12.4), collarY - u(2), u(24.8), u(5), u(2.4));
    d.fillStyle(pal.light, 0.6);
    d.fillRoundedRect(head.x - u(11.2), collarY - u(1.6), u(22.4), u(1.4), u(0.7));
    for (const dx of [-11.4, -5, 0, 5, 11.4]) {
      d.fillStyle(pal.dark, 0.9);
      d.fillCircle(head.x + u(dx), collarY + u(0.6), u(1.05));
      d.fillStyle(pal.light, 0.95);
      d.fillCircle(head.x + u(dx) - u(0.25), collarY + u(0.35), u(0.55));
    }
    for (const side of [-1, 1]) {
      const vx = head.x + side * u(8.4);
      d.fillStyle(pal.dark, 0.95);
      d.fillCircle(vx, collarY + u(0.6), u(2.1));
      d.fillStyle(0x87dfc5, 0.95);
      d.fillCircle(vx, collarY + u(0.6), u(1.45));
      d.fillStyle(0xffffff, 0.8);
      d.fillCircle(vx - u(0.4), collarY + u(0.2), u(0.5));
    }
  }
  if (extra === 'jungletuft') {
    // Two small swept cat ears between the eyes, dark-rimmed and lit inside.
    for (const side of [-1, 1]) {
      const bx = head.x + side * u(2.6);
      const ey = u(3.2) + by;
      d.fillStyle(dark, 1);
      d.fillTriangle(bx - u(1.6), ey, bx + u(1.6), ey, bx + side * u(3.6), ey - u(7.6));
      d.fillStyle(pal.light, 0.95);
      d.fillTriangle(
        bx - u(0.8),
        ey - u(0.8),
        bx + u(0.8),
        ey - u(0.8),
        bx + side * u(2.6),
        ey - u(6.2)
      );
      d.fillStyle(mark, 0.75);
      d.fillTriangle(bx, ey - u(1.4), bx + side * u(0.6), ey - u(2), bx + side * u(1.5), ey - u(5));
    }
  }
  if (extra === 'lemonleaf') {
    // A little leaf crest: two lemon leaves with a bright vein above the brow.
    for (const [side, len] of [[-1, 3.4], [1, 3]]) {
      const x0 = head.x + side * u(0.8);
      const y0 = u(2.2) + by;
      const pts = [
        { x: x0, y: y0 },
        { x: x0 + side * u(len * 0.75), y: y0 - u(len * 0.9) },
        { x: x0 + side * u(len), y: y0 - u(len * 1.6) },
        { x: x0 + side * u(len * 0.25), y: y0 - u(len * 1.3) }
      ];
      d.fillStyle(0x2f7d33, 1);
      d.fillPoints(pts, true);
      d.lineStyle(u(0.8), 0x1c4f21, 0.95);
      d.strokePoints(pts, true);
      d.lineStyle(u(0.6), 0x9be36a, 0.9);
      d.lineBetween(x0, y0, x0 + side * u(len * 0.85), y0 - u(len * 1.45));
    }
  }
  if (extra === 'berryleaf') {
    // A small berry leaf on the shoulder, deep green with a pale vein.
    const lx = body.x + u(6.4);
    const ly = snout(23);
    const pts = [
      { x: lx - u(2.4), y: ly + u(2.4) },
      { x: lx - u(1.2), y: ly - u(1.6) },
      { x: lx + u(3.6), y: ly - u(4.2) },
      { x: lx + u(2.2), y: ly + u(0.4) }
    ];
    d.fillStyle(0x2c7a4a, 1);
    d.fillPoints(pts, true);
    d.lineStyle(u(0.9), 0x123a22, 0.95);
    d.strokePoints(pts, true);
    d.lineStyle(u(0.7), 0xa8f0c0, 0.9);
    d.lineBetween(lx - u(1.6), ly + u(1.6), lx + u(2.8), ly - u(3.2));
  }
  if (extra === 'miamicrest') {
    // A blocky retro sunset crest over the brow: stepped neon bars and a sun.
    const cx0 = head.x;
    d.fillStyle(dark, 0.95);
    d.fillRoundedRect(cx0 - u(4.4), u(-4.2) + by, u(8.8), u(8.4), u(1.6));
    for (const [col, y, h] of [
      [0x38f2db, -3.4, 2],
      [0xf3489b, -1, 2],
      [0xffd45a, 1.4, 2]
    ]) {
      d.fillStyle(col, 1);
      d.fillRect(cx0 - u(3.6), u(y) + by, u(7.2), u(h));
    }
    d.fillStyle(0xfff3a8, 1);
    d.fillRect(cx0 - u(1.8), u(-4.8) + by, u(3.6), u(2.2));
    d.fillRect(cx0 - u(2.6), u(-2.6) + by, u(5.2), u(1.4));
  }
  if (extra === 'laservisor') {
    // A visor-like brow bar floating clear above the eyes: ink black with a
    // bright cyan sweep and a centre notch.
    const vy = u(-0.6) + by;
    d.fillStyle(0x0a0d12, 0.96);
    d.fillRoundedRect(head.x - u(8.6), vy, u(17.2), u(3), u(1.5));
    d.fillStyle(0x39f6ff, 0.95);
    d.fillRoundedRect(head.x - u(7.6), vy + u(0.7), u(15.2), u(1.1), u(0.55));
    d.fillStyle(0xffffff, 0.9);
    d.fillRoundedRect(head.x - u(5.6), vy + u(0.9), u(5.4), u(0.6), u(0.3));
    d.fillStyle(0x39f6ff, 0.85);
    d.fillTriangle(head.x - u(1.4), vy + u(3), head.x + u(1.4), vy + u(3), head.x, vy + u(4.6));
  }
  if (extra === 'bonsaicanopy') {
    // A miniature swept bonsai canopy: a little trunk leaning off the brow and
    // three clustered leaf pads, the highest one lit.
    const rootX = head.x - u(0.4);
    const rootY = u(3) + by;
    d.lineStyle(u(3.4), dark, 0.95);
    d.lineBetween(rootX, rootY, rootX + u(2.2), rootY - u(4.4));
    d.lineStyle(u(2), 0x8a6236, 1);
    d.lineBetween(rootX, rootY, rootX + u(2.2), rootY - u(4.4));
    for (const [dx, y, r] of [
      [2.4, -6.2, 3.6],
      [-2.6, -3.8, 2.8],
      [6.2, -3.2, 2.6]
    ]) {
      const cx0 = head.x + u(dx);
      const cy0 = y + by;
      d.fillStyle(dark, 0.95);
      d.fillCircle(cx0, cy0, u(r + 0.9));
      d.fillStyle(mark, 1);
      d.fillCircle(cx0, cy0, u(r));
      d.fillStyle(pal.light, 0.55);
      d.fillCircle(cx0 - u(r * 0.3), cy0 - u(r * 0.32), u(r * 0.42));
    }
  }
}

// A winged morph's back-mounted wings. They are drawn after the limbs, torso,
// markings and back gear so they rest on top of the frog's back instead of
// peeking out from under the body or arms. Each wing is anchored at a visible
// shoulder blade on the upper-mid back, sweeps outward and slightly back, and
// lays a soft shadow on the back and flanks beneath it. The eyes are drawn after
// this pass, so wings never cover the face. `wing` lifts the wings a few degrees
// from their roots for a flutter pose, or sweeps them back; at 0 they lie at rest.
function drawFrogWings(d, pal, k, extra, at, wing = 0) {
  if (extra !== 'moth' && extra !== 'mothking' && extra !== 'wyvern' && extra !== 'angel') return;
  const u = (v) => v * k;
  const { body, snout, outlineAt } = at;
  const GOLD = 0xffdf6a;
  const darken = (hex, amt = 0.45) => {
    const r = Math.round(((hex >> 16) & 255) * (1 - amt));
    const g = Math.round(((hex >> 8) & 255) * (1 - amt));
    const b = Math.round((hex & 255) * (1 - amt));
    return (r << 16) | (g << 8) | b;
  };
  const X = (side, lx) => body.x + side * u(lx);
  const Y = (y) => snout(y);
  // A soft drop shadow under a wing, clipped to the frog's back and flanks so
  // it falls on the body rather than on the water around it.
  const wingShadow = (shape, root) => {
    for (const side of [-1, 1]) {
      d.fillStyle(0x000000, 0.07);
      d.fillEllipse(X(side, root[0] + 0.6), Y(root[1] + 3.4), u(5.6), u(14.5));
      const pts = shape.map(([lx, y]) => {
        const sx = root[0] + (lx - root[0]) * 0.78;
        const sy = root[1] + (y - root[1]) * 0.78 + 1.5;
        const px = X(side, sx);
        const py = Y(sy);
        const half = outlineAt(py) * 0.94;
        const dx = Math.max(-half, Math.min(half, px - body.x));
        return { x: body.x + dx, y: py };
      });
      d.fillStyle(0x000000, 0.14);
      d.fillPoints(pts, true);
    }
  };
  // The visible root of a wing on the shoulder blade, tying the wing to the back.
  const rootKnob = (side, root, edge, fill) => {
    const rx = X(side, root[0] + 0.5);
    const ry = Y(root[1] + 0.4);
    d.fillStyle(edge, 1);
    d.fillEllipse(rx, ry, u(3.8), u(5.2));
    d.fillStyle(fill, 1);
    d.fillEllipse(rx, ry - u(0.3), u(2.6), u(3.8));
  };
  // A feather or a tuft: a rounded blade from its root to its tip, rimmed dark
  // round the whole edge and lit along one side.
  const quill = (x0, y0, x1, y1, w, fill, edge, hi) => {
    d.lineStyle(u(w + 1.8), edge, 1);
    d.lineBetween(x0, y0, x1, y1);
    d.fillStyle(edge, 1);
    d.fillCircle(x0, y0, u((w + 1.8) / 2));
    d.fillCircle(x1, y1, u((w + 1.8) / 2));
    d.lineStyle(u(w), fill, 1);
    d.lineBetween(x0, y0, x1, y1);
    d.fillStyle(fill, 1);
    d.fillCircle(x0, y0, u(w / 2));
    d.fillCircle(x1, y1, u(w / 2));
    if (hi !== undefined) {
      d.lineStyle(u(Math.max(0.6, w * 0.22)), hi, 0.75);
      d.lineBetween(
        x0 + (x1 - x0) * 0.25,
        y0 + (y1 - y0) * 0.25 - u(w * 0.2),
        x0 + (x1 - x0) * 0.8,
        y0 + (y1 - y0) * 0.8 - u(w * 0.2)
      );
    }
  };

  // Each wing is drawn with the flutter's few degrees of lift or sweep back,
  // turned around its shoulder-blade root so the root stays anchored on the back.
  const eachSide = (root, draw) => {
    for (const side of [-1, 1]) {
      flapWings(d, X(side, root[0]), Y(root[1]), side, wing, () => draw(side));
    }
  };

  // Moth wings: a broad pale scalloped pair with eye-spot markings and veins.
  if (extra === 'moth') {
    const edge = darken(pal.dark, 0.45);
    const root = [8.8, 25.0];
    const shape = [
      [8.8, 25.0], [12.8, 23.2], [17.8, 23.4], [22.8, 26.0], [26.4, 30.2],
      [27.8, 33.6], [25.8, 35.4], [26.2, 38.2], [23.8, 39.2], [23.2, 41.8],
      [20.4, 41.0], [18.8, 43.0], [16.0, 41.2], [13.4, 42.2], [11.4, 39.6],
      [9.2, 35.4], [8.6, 30.4]
    ];
    wingShadow(shape, root);
    eachSide(root, (side) => {
      const Xs = (lx) => X(side, lx);
      const pts = shape.map(([lx, y]) => ({ x: Xs(lx), y: Y(y) }));
      d.fillStyle(pal.light, 1);
      d.fillPoints(pts, true);
      d.lineStyle(u(2.2), edge, 1);
      d.strokePoints(pts, true);
      d.lineStyle(u(0.9), 0xffffff, 0.7);
      d.lineBetween(Xs(12.6), Y(25.2), Xs(25.0), Y(30.2));
      d.lineStyle(u(0.8), edge, 0.55);
      d.lineBetween(Xs(11.0), Y(28.4), Xs(24.6), Y(34.4));
      d.lineBetween(Xs(10.8), Y(31.8), Xs(21.2), Y(39.4));
      const e1 = { x: Xs(21.6), y: Y(32.8) };
      d.fillStyle(edge, 1);
      d.fillCircle(e1.x, e1.y, u(3.6));
      d.fillStyle(pal.dark, 1);
      d.fillCircle(e1.x, e1.y, u(2.9));
      d.fillStyle(pal.body, 1);
      d.fillCircle(e1.x, e1.y, u(1.7));
      d.fillStyle(0xffffff, 0.8);
      d.fillCircle(e1.x - u(0.8), e1.y - u(0.8), u(0.7));
      const e2 = { x: Xs(18.6), y: Y(39.4) };
      d.fillStyle(edge, 1);
      d.fillCircle(e2.x, e2.y, u(2.3));
      d.fillStyle(pal.dark, 1);
      d.fillCircle(e2.x, e2.y, u(1.7));
      d.fillStyle(pal.body, 1);
      d.fillCircle(e2.x, e2.y, u(1.0));
    });
    for (const side of [-1, 1]) rootKnob(side, root, edge, pal.light);
  }
  // The moth king's wings: larger and more ornate, with a patterned gold edge
  // and two big ringed eye-spots on each wing.
  if (extra === 'mothking') {
    const edge = darken(pal.dark, 0.48);
    const trim = pal.pads || GOLD;
    const root = [8.6, 24.8];
    const shape = [
      [8.6, 24.8], [12.8, 22.6], [18.4, 22.6], [24.0, 25.2], [28.2, 29.4],
      [29.6, 33.4], [27.0, 35.8], [27.8, 39.0], [25.0, 40.4], [24.4, 43.2],
      [21.2, 42.4], [19.4, 44.6], [16.2, 42.4], [13.6, 43.4], [11.4, 40.0],
      [8.8, 35.2], [8.4, 30.0]
    ];
    wingShadow(shape, root);
    eachSide(root, (side) => {
      const Xs = (lx) => X(side, lx);
      const pts = shape.map(([lx, y]) => ({ x: Xs(lx), y: Y(y) }));
      d.fillStyle(pal.light, 1);
      d.fillPoints(pts, true);
      d.lineStyle(u(2.4), edge, 1);
      d.strokePoints(pts, true);
      d.lineStyle(u(1.2), trim, 0.95);
      const inner = shape.map(([lx, y]) => ({
        x: Xs(8.4 + (lx - 8.4) * 0.88),
        y: Y(29 + (y - 29) * 0.86)
      }));
      d.strokePoints(inner, true);
      d.lineStyle(u(1.4), edge, 0.7);
      for (let i = 1; i < 6; i++) {
        const [lx, y] = shape[i];
        d.lineBetween(
          Xs(8.8 + (lx - 8.8) * 0.55),
          Y(24.8 + (y - 24.8) * 0.55),
          Xs(8.8 + (lx - 8.8) * 0.8),
          Y(24.8 + (y - 24.8) * 0.8)
        );
      }
      const e1 = { x: Xs(22.4), y: Y(32.8) };
      d.fillStyle(edge, 1);
      d.fillCircle(e1.x, e1.y, u(4.2));
      d.fillStyle(trim, 1);
      d.fillCircle(e1.x, e1.y, u(3.3));
      d.fillStyle(pal.body, 1);
      d.fillCircle(e1.x, e1.y, u(2.0));
      d.fillStyle(edge, 1);
      d.fillCircle(e1.x, e1.y, u(1.0));
      d.fillStyle(0xffffff, 0.85);
      d.fillCircle(e1.x - u(0.9), e1.y - u(0.9), u(0.8));
      const e2 = { x: Xs(19.4), y: Y(39.8) };
      d.fillStyle(edge, 1);
      d.fillCircle(e2.x, e2.y, u(2.6));
      d.fillStyle(trim, 1);
      d.fillCircle(e2.x, e2.y, u(1.9));
      d.fillStyle(pal.body, 1);
      d.fillCircle(e2.x, e2.y, u(1.1));
    });
    for (const side of [-1, 1]) rootKnob(side, root, edge, pal.light);
  }
  // A wyvern's wings: dark-rimmed membrane fans with three finger struts and a
  // lit leading edge, spread from the shoulder blades.
  if (extra === 'wyvern') {
    const edge = darken(pal.body, 0.2);
    const root = [8.8, 25.2];
    const shape = [
      [8.8, 25.2], [14.2, 23.0], [20.6, 22.6], [26.8, 24.8], [30.4, 29.6],
      [26.6, 31.6], [27.6, 36.8], [23.4, 36.6], [21.8, 41.8], [17.4, 39.0],
      [13.2, 40.2], [9.0, 35.2], [8.4, 30.0]
    ];
    wingShadow(shape, root);
    eachSide(root, (side) => {
      const Xs = (lx) => X(side, lx);
      const pts = shape.map(([lx, y]) => ({ x: Xs(lx), y: Y(y) }));
      d.fillStyle(pal.dark, 0.96);
      d.fillPoints(pts, true);
      d.lineStyle(u(2.2), edge, 1);
      d.strokePoints(pts, true);
      const shoulder = { x: Xs(9.2), y: Y(25.6) };
      const wrist = { x: Xs(22.6), y: Y(23.8) };
      d.lineStyle(u(2.4), edge, 1);
      d.lineBetween(shoulder.x, shoulder.y, wrist.x, wrist.y);
      d.lineBetween(wrist.x, wrist.y, Xs(30.0), Y(29.4));
      for (const [tx, ty] of [[27.0, 36.4], [21.4, 41.4], [13.2, 39.6]]) {
        d.lineBetween(wrist.x, wrist.y, Xs(tx), Y(ty));
      }
      d.lineStyle(u(0.9), 0xffffff, 0.45);
      d.lineBetween(shoulder.x, shoulder.y - u(0.4), wrist.x, wrist.y - u(0.4));
      for (const [tx, ty] of [[30.0, 29.4], [27.4, 36.4], [21.6, 41.2]]) {
        d.fillStyle(pal.eye, 0.95);
        d.fillCircle(Xs(tx), Y(ty), u(1.0));
      }
    });
    for (const side of [-1, 1]) rootKnob(side, root, edge, pal.body);
  }
  // An angel's wings: three layered rows of white feathers, dark-rimmed in warm
  // gold, sweeping outward and back from the shoulder blades.
  if (extra === 'angel') {
    const edge = darken(pal.mark || pal.dark, 0.42);
    const root = [9.0, 25.8];
    const silhouette = [
      [9.0, 25.8], [14.5, 24.4], [20.5, 24.8], [26.6, 27.2], [27.4, 31.8],
      [23.4, 34.0], [22.2, 38.0], [17.8, 36.8], [16.2, 39.4], [11.8, 36.0],
      [9.2, 31.6]
    ];
    wingShadow(silhouette, root);
    const rows = [
      { w: 3.8, specs: [[-2, 18.5], [15, 20.0], [33, 18.8], [52, 16.4]] },
      { w: 3.3, specs: [[8, 14.8], [26, 15.8], [46, 13.8]] },
      { w: 2.9, specs: [[18, 11.2], [38, 11.6], [58, 9.6]] }
    ];
    eachSide(root, (side) => {
      const rx = X(side, root[0]);
      const ry = Y(root[1]);
      for (const row of rows) {
        for (const [deg, len] of row.specs) {
          const a = (deg * Math.PI) / 180;
          quill(
            rx,
            ry,
            rx + side * Math.cos(a) * u(len),
            ry + Math.sin(a) * u(len),
            row.w,
            pal.light,
            edge,
            pal.mark || 0xffb02e
          );
        }
      }
    });
    for (const side of [-1, 1]) rootKnob(side, root, edge, pal.light);
  }
}

// The frog's outline from above, in the units drawFrog draws in at k = 1: how
// far it reaches out to each side at every line down its length, mirrored on
// the other side. It is a cute rounded triangle of a snout that widens to be
// broadest across the eyes and shoulders, flowing into a plump, rounded
// teardrop of a torso — full through the middle and the hips, with a soft
// round rump instead of a point.
const FROG_SHAPE = [
  [2.4, 0], [3, 1.5], [3.8, 3.2], [4.8, 4.9], [6, 6.6], [7.4, 8.1], [9, 9.4],
  [10.5, 10.3], [12.5, 12], [14.5, 13.6], [16.5, 14.9], [18.5, 15.7],
  [20.5, 15.5], [22.5, 14.8], [25, 14], [27.5, 13.3], [30, 12.6],
  [32.5, 12], [35, 11.2], [37.5, 10], [40, 8.9], [42.5, 7.7],
  [44.8, 6.6], [46.8, 5.2], [48.4, 3.8], [49.8, 2.4], [50.9, 1.1], [51.5, 0]
];

// How far the frog's outline reaches out at a line down its length, eased
// between the points of the table, so the snout, the shoulders and the taper
// of its waist are round rather than bent at the points, and the frog is the
// same on either side. Beyond either end of the table it reaches nowhere.
function frogHalf(y) {
  const n = FROG_SHAPE.length;
  if (y <= FROG_SHAPE[0][0] || y >= FROG_SHAPE[n - 1][0]) return 0;
  let j = 0;
  while (j < n - 2 && y > FROG_SHAPE[j + 1][0]) j++;
  const y0 = FROG_SHAPE[j][0];
  const h0 = FROG_SHAPE[j][1];
  const y1 = FROG_SHAPE[j + 1][0];
  const h1 = FROG_SHAPE[j + 1][1];
  const f = y1 > y0 ? Math.max(0, Math.min(1, (y - y0) / (y1 - y0))) : 0;
  return h0 + (h1 - h0) * ((1 - Math.cos(f * Math.PI)) / 2);
}

// The boss's gear: the extreme pieces its morphs wear beyond their colours —
// greatswords, cleavers and daggers behind the body, crowns of iron and fire,
// curved horns and antlers, chains with a medallion, flared flank spikes, fangs
// and drifting motes. Every piece is laid on the frog's own 56-unit grid at
// k = 1, the grid drawFrog() draws in, so each one sits on the animal in every
// pose and at any size.

// The blades strapped across the boss's back, drawn over the body and limbs and
// below the eyes. Each blade is the same tapered slab and hilt turned to its
// own angle and scale, fitted to the back so it rests over the shoulders and
// never covers the face, with a fuller, etched marks, thorns along its edge or
// a broken bite out of it.
function drawBossBlades(d, boss, k, originX, by, motion = 0) {
  if (!boss || !boss.blades) return;
  const u = (v) => v * k;
  const TARGET_W = u(19.5);
  const TARGET_H = u(21);
  const TARGET_X = originX;
  const TARGET_Y = u(34.5) + by;
  const tilt = motion === 2 ? 0 : motion * 0.032;
  const flare = motion === 2 ? 1.045 : motion ? 1.015 : 1;
  const lift = motion === 2 ? u(0.35) : 0;
  for (const b of boss.blades) {
    const s = b.s || 1;
    const len = b.len || 26;
    const w = b.w || 3.4;
    const a = ((b.rot || 0) * Math.PI) / 180;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const raw = (lx, ly) => ({
      x: originX + u(b.x - 28 + (lx * ca - ly * sa) * s),
      y: u(b.y + (lx * sa + ly * ca) * s) + by
    });
    const edge = b.edge !== undefined ? b.edge : 0x08080c;
    const half = -len * 0.654;
    const gw = b.guardW || 6.4;
    const gh = (b.guardH || 2.8) * s;
    const gwid = (b.gripW || 2.6) * s;
    const gl = b.gripLen || 7.5;
    const pomR = 1.6 * s;
    const thorns = [
      [[-3.4, -12], [-5.4, -14], [-3.4, -9]],
      [[3.4, -9], [5.4, -11], [3.4, -6]],
      [[-3.4, -4], [-5.2, -5.6], [-3.4, -1.6]],
      [[3.4, -16], [5.2, -18], [3.4, -13]]
    ];
    const samples = [
      raw(0, -len), raw(w, half), raw(w, 2), raw(-w, 2), raw(-w, half),
      raw(-gw, 3), raw(gw, 3), raw(0, 4.2), raw(0, 4.2 + gl),
      raw(0, 4.2 + gl + pomR * 0.3)
    ];
    if (b.notch) samples.push(raw(-w, -10), raw(-w * 0.45, -12.6), raw(-w, -15));
    if (b.thorns) for (const tri of thorns) for (const [lx, ly] of tri) samples.push(raw(lx, ly));
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of samples) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const pad = u(4.6 * s);
    const spanX = maxX - minX + pad * 2;
    const spanY = maxY - minY + pad * 2;
    const fit = Math.min(1, TARGET_W / Math.max(1, spanX), TARGET_H / Math.max(1, spanY));
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const T = (lx, ly) => {
      const p = raw(lx, ly);
      let dx = (p.x - cx) * fit;
      let dy = (p.y - cy) * fit;
      if (tilt) {
        const cs = Math.cos(tilt);
        const sn = Math.sin(tilt);
        const rx = dx * cs - dy * sn;
        const ry = dx * sn + dy * cs;
        dx = rx;
        dy = ry;
      }
      if (flare !== 1) {
        dx *= flare;
        dy *= flare;
      }
      return { x: TARGET_X + dx, y: TARGET_Y + dy - lift };
    };
    const L = (v) => u(v) * fit;
    const pts = [T(0, -len), T(w, half), T(w, 2), T(-w, 2)];
    if (b.notch) pts.push(T(-w, -10), T(-w * 0.45, -12.6), T(-w, -15), T(-w, half));
    else pts.push(T(-w, half));
    d.fillStyle(b.fill, 1);
    d.fillPoints(pts, true);
    d.lineStyle(L(0.9), edge, 1);
    d.strokePoints(pts, true);
    if (b.fuller !== undefined) {
      const f0 = T(0, -len + 2);
      const f1 = T(0, 1.9);
      d.lineStyle(L(0.8 * s), b.fuller, 0.92);
      d.lineBetween(f0.x, f0.y, f1.x, f1.y);
    }
    if (b.marks !== undefined) {
      d.lineStyle(L(0.5 * s), b.marks, 0.85);
      for (const [x0, y0, x1, y1] of [[-3.2, -12, 0, -9], [3.2, -9, 0, -6], [-3.2, -4, 0, -1]]) {
        const p0 = T(x0, y0);
        const p1 = T(x1, y1);
        d.lineBetween(p0.x, p0.y, p1.x, p1.y);
      }
    }
    if (b.thorns) {
      for (const tri of thorns) {
        const q = tri.map(([lx, ly]) => T(lx, ly));
        d.fillStyle(b.fill, 1);
        d.fillTriangle(q[0].x, q[0].y, q[1].x, q[1].y, q[2].x, q[2].y);
        d.lineStyle(L(0.4), edge, 1);
        d.strokePoints(q, true);
      }
    }
    // The crossguard across the base of the blade, rounded at both ends.
    if (b.guard !== undefined) {
      const gEdge = b.guardEdge !== undefined ? b.guardEdge : edge;
      const g0 = T(-gw, 3);
      const g1 = T(gw, 3);
      d.lineStyle(L(gh + 1), gEdge, 1);
      d.lineBetween(g0.x, g0.y, g1.x, g1.y);
      d.fillStyle(gEdge, 1);
      d.fillCircle(g0.x, g0.y, L((gh + 1) / 2));
      d.fillCircle(g1.x, g1.y, L((gh + 1) / 2));
      d.lineStyle(L(gh), b.guard, 1);
      d.lineBetween(g0.x, g0.y, g1.x, g1.y);
      d.fillStyle(b.guard, 1);
      d.fillCircle(g0.x, g0.y, L(gh / 2));
      d.fillCircle(g1.x, g1.y, L(gh / 2));
    }
    // The grip and its pommel, when the blade wears one.
    if (b.grip !== undefined) {
      const q0 = T(0, 4.2);
      const q1 = T(0, 4.2 + gl);
      d.lineStyle(L(gwid + 1), edge, 1);
      d.lineBetween(q0.x, q0.y, q1.x, q1.y);
      d.fillStyle(edge, 1);
      d.fillCircle(q1.x, q1.y, L((gwid + 1) / 2));
      d.lineStyle(L(gwid), b.grip, 1);
      d.lineBetween(q0.x, q0.y, q1.x, q1.y);
      d.fillStyle(b.grip, 1);
      d.fillCircle(q1.x, q1.y, L(gwid / 2));
      if (b.pommel !== undefined) {
        const pm = T(0, 4.2 + gl + pomR * 0.3);
        d.fillStyle(edge, 1);
        d.fillCircle(pm.x, pm.y, L(pomR + 0.5));
        d.fillStyle(b.pommel, 1);
        d.fillCircle(pm.x, pm.y, L(pomR));
      }
    }
  }
}

// The horns and antlers grown from the brow: each curve is one horn, mirrored
// on the other side, dark-rimmed and filled, with an optional lit edge and a
// bead at its tip.
function drawBossHorns(d, boss, k, headX, by) {
  if (!boss || !boss.horns) return;
  const u = (v) => v * k;
  const curve = (c, pt) => {
    const a = pt(c[0], c[1]);
    const b = pt(c[2], c[3]);
    const e = pt(c[4], c[5]);
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const q = (1 - t) * (1 - t);
      const r = 2 * (1 - t) * t;
      const s = t * t;
      pts.push({ x: q * a.x + r * b.x + s * e.x, y: q * a.y + r * b.y + s * e.y });
    }
    return pts;
  };
  for (const h of boss.horns) {
    for (const side of [-1, 1]) {
      const pt = (x, y) => ({ x: headX + side * u(x), y: u(y) + by });
      const edge = h.edge !== undefined ? h.edge : 0x0c0804;
      const main = curve(h.c, pt);
      const end = main[main.length - 1];
      const fw = h.w * 0.62;
      d.lineStyle(u(h.w), edge, 1);
      d.strokePoints(main, false);
      d.fillStyle(edge, 1);
      d.fillCircle(main[0].x, main[0].y, u(h.w / 2));
      d.fillCircle(end.x, end.y, u(h.w / 2));
      d.lineStyle(u(fw), h.fill, 1);
      d.strokePoints(main, false);
      d.fillStyle(h.fill, 1);
      d.fillCircle(main[0].x, main[0].y, u(fw / 2));
      d.fillCircle(end.x, end.y, u(fw / 2));
      if (h.hi) {
        d.lineStyle(u(1), h.hiCol || h.fill, 0.85);
        d.strokePoints(curve(h.hi, pt), false);
      }
      if (h.tip) {
        const tip = pt(h.tip[0], h.tip[1]);
        d.fillStyle(h.tip[3], 0.95);
        d.fillCircle(tip.x, tip.y, u(h.tip[2]));
      }
    }
  }
}

// A heavy chain slung across the body: a dark curve with bright links picked
// out along it, sagging from shoulder to shoulder (or hip to hip for the waist
// chain).
function drawBossChain(d, spec, part, k, originX, snout) {
  const u = (v) => v * k;
  const arc = part === 'waist'
    ? { span: 8.2, y: 37.2, sag: 42.1, w: 2.4, linkW: 1 }
    : { span: 10.4, y: 20.8, sag: 26.6, w: 2.7, linkW: 1.1 };
  const n = 14;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const q = (1 - t) * (1 - t);
    const r = 2 * (1 - t) * t;
    const s = t * t;
    const dx = -arc.span * q + arc.span * s;
    const y = arc.y * q + arc.sag * r + arc.y * s;
    pts.push({ x: originX + u(dx), y: snout(y) });
  }
  d.lineStyle(u(arc.w), spec.dark, 1);
  d.strokePoints(pts, false);
  d.lineStyle(u(arc.linkW), spec.link, 1);
  for (let i = 0; i < n; i += 2) {
    d.lineBetween(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
  }
}

// The medallion hung at the middle of the shoulder chain, with its stone set in
// a dark rim and a pin of light on the setting.
function drawBossMedallion(d, m, k, originX, snout) {
  const u = (v) => v * k;
  const r = m.r || 2.4;
  const x = originX;
  const y = snout(23.9);
  d.fillStyle(m.rim, 1);
  d.fillCircle(x, y, u(r + 0.42));
  d.fillStyle(m.fill, 1);
  d.fillCircle(x, y, u(r));
  if (m.inner !== undefined) {
    d.fillStyle(m.inner, 1);
    d.fillCircle(x, y, u(r * 0.54));
  }
  d.fillStyle(m.gem, 1);
  d.fillCircle(x, y, u(r * (m.inner !== undefined ? 0.29 : 0.43)));
  d.fillStyle(0xffffff, 0.85);
  d.fillCircle(x - u(r * 0.14), y - u(r * 0.14), u(r * 0.14));
}

// Glowing cracks split across the boss's back, in its own hot colour.
function drawBossCracks(d, boss, k, originX, snout) {
  if (!boss || boss.cracks === undefined) return;
  const u = (v) => v * k;
  d.lineStyle(u(0.9), boss.cracks, 0.9);
  for (const path of [
    [[-6, 26], [-3, 29], [-4.5, 32]],
    [[5, 32], [7, 35], [4.5, 37.5]],
    [[0, 18], [-1, 22]]
  ]) {
    const pts = path.map(([dx, y]) => ({ x: originX + u(dx), y: snout(y) }));
    d.strokePoints(pts, false);
  }
}

// The fangs at the mouth, hanging over the snout, with a bead of venom at the
// tip when the morph drips.
function drawBossFangs(d, boss, k, headX, snout) {
  if (!boss || !boss.fangs) return;
  const u = (v) => v * k;
  const f = boss.fangs;
  for (const side of [-1, 1]) {
    const b0 = { x: headX + side * u(0.7), y: snout(6.1) };
    const b1 = { x: headX + side * u(2.4), y: snout(6.1) };
    const tip = { x: headX + side * u(1.8), y: snout(6.1 + f.len) };
    d.fillStyle(f.fill, 1);
    d.fillTriangle(b0.x, b0.y, b1.x, b1.y, tip.x, tip.y);
    d.lineStyle(u(0.4), f.edge, 1);
    d.strokePoints([b0, b1, tip], true);
    if (f.drip !== undefined) {
      d.fillStyle(f.drip, 0.95);
      d.fillCircle(tip.x, snout(6.1 + f.len + 0.3), u(0.45));
    }
  }
}

// The boss's crown: a band across the head with its points standing between the
// eyes, each morph's own — jagged iron, charred coal with a glowing seam, living
// flame, thorns, or razors with red-hot edges.
function drawBossCrown(d, style, k, headX, by) {
  const u = (v) => v * k;
  const P = (x, y) => ({ x: headX + u(x - 28), y: u(y) + by });
  const poly = (pts, fill, edge, sw) => {
    const q = pts.map(([x, y]) => P(x, y));
    d.fillStyle(fill, 1);
    d.fillPoints(q, true);
    if (edge !== undefined) {
      d.lineStyle(u(sw || 0.6), edge, 1);
      d.strokePoints(q, true);
    }
  };
  const line = (x0, y0, x1, y1, col, sw, a = 1) => {
    const p0 = P(x0, y0);
    const p1 = P(x1, y1);
    d.lineStyle(u(sw), col, a);
    d.lineBetween(p0.x, p0.y, p1.x, p1.y);
  };
  const band = (x, y, w, h, r, col, a = 1) => {
    const p = P(x, y);
    d.fillStyle(col, a);
    d.fillRoundedRect(p.x, p.y, u(w), u(h), u(r));
  };
  const dot = (x, y, r, col, edge, sw) => {
    const p = P(x, y);
    if (edge !== undefined) {
      d.fillStyle(edge, 1);
      d.fillCircle(p.x, p.y, u(r + (sw || 0.4)));
    }
    d.fillStyle(col, 1);
    d.fillCircle(p.x, p.y, u(r));
  };
  const glintDot = (x, y, r) => {
    const p = P(x, y);
    d.fillStyle(0xffffff, 0.9);
    d.fillCircle(p.x, p.y, u(r));
  };
  const flame = (x0, y0, c1x, c1y, mx, my, c2x, c2y, x1, y1, fill, edge, sw) => {
    const pts = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      const a = (1 - t) * (1 - t);
      const b = 2 * (1 - t) * t;
      const c = t * t;
      pts.push(P(a * x0 + b * c1x + c * mx, a * y0 + b * c1y + c * my));
    }
    for (let i = 1; i <= 6; i++) {
      const t = i / 6;
      const a = (1 - t) * (1 - t);
      const b = 2 * (1 - t) * t;
      const c = t * t;
      pts.push(P(a * mx + b * c2x + c * x1, a * my + b * c2y + c * y1));
    }
    d.fillStyle(fill, 1);
    d.fillPoints(pts, true);
    if (edge !== undefined) {
      d.lineStyle(u(sw || 0.5), edge, 1);
      d.strokePoints(pts, true);
    }
  };
  if (style === 'iron') {
    for (const [a, b, c] of [
      [[22.5, 18.8], [23.9, 14.9], [25.3, 18.8]],
      [[26.1, 18.8], [28, 11.6], [29.9, 18.8]],
      [[30.7, 18.8], [32.1, 14.9], [33.5, 18.8]]
    ]) {
      poly([a, b, c], 0x3c404a, 0x0c0c10, 0.7);
    }
    band(18.8, 17.8, 18.4, 5, 2, 0x0c0c10);
    band(19.2, 18.2, 17.6, 4.2, 1.5, 0x3c404a);
    band(20.2, 18.9, 15.6, 1.1, 0.55, 0x8a909c, 0.9);
    dot(23, 20.5, 1.1, 0x8a1c1c, 0x0c0c10, 0.4);
    dot(33, 20.5, 1.1, 0x8a1c1c, 0x0c0c10, 0.4);
    dot(28, 20.4, 1.7, 0xe6300b, 0x0c0c10, 0.5);
    glintDot(27.5, 19.9, 0.45);
  } else if (style === 'ember') {
    for (const [a, b, c] of [
      [[22.4, 18.9], [23.7, 15.2], [25, 18.9]],
      [[26, 18.9], [28, 11.2], [30, 18.9]],
      [[31, 18.9], [32.3, 15.2], [33.6, 18.9]]
    ]) {
      poly([a, b, c], 0x2a2420, 0x0c0a08, 0.7);
    }
    line(28, 11.2, 28, 18.6, 0xff7a2a, 0.5);
    line(23.7, 15.2, 24.3, 18.6, 0xffb03a, 0.4);
    line(32.3, 15.2, 31.7, 18.6, 0xffb03a, 0.4);
    band(18.8, 17.8, 18.4, 5, 2, 0x0c0a08);
    band(19.2, 18.2, 17.6, 4.2, 1.5, 0x2a2420);
    band(20.2, 18.9, 15.6, 1, 0.5, 0xff7a2a, 0.85);
    dot(23, 20.5, 1.1, 0xffb03a, 0x0c0a08, 0.4);
    dot(33, 20.5, 1.1, 0xffb03a, 0x0c0a08, 0.4);
    dot(28, 20.4, 1.7, 0xff3a20, 0x0c0a08, 0.5);
    glintDot(27.5, 19.9, 0.45);
  } else if (style === 'flame') {
    flame(21.8, 19, 22.2, 15.2, 23.2, 13.1, 24.3, 16.2, 25.6, 19, 0xff8a2a, 0x5a1a08, 0.5);
    flame(26.2, 19, 26.3, 12.5, 28, 8.8, 29.7, 12.5, 29.8, 19, 0xff8a2a, 0x5a1a08, 0.5);
    flame(30.4, 19, 31.7, 16.2, 32.8, 13.1, 33.8, 15.2, 34.2, 19, 0xff8a2a, 0x5a1a08, 0.5);
    flame(27, 19, 27, 14.5, 28, 11.5, 29, 14.5, 29, 19, 0xfff0a0);
    flame(22.6, 19, 22.8, 16.2, 23.3, 14.8, 23.8, 16.4, 24.2, 19, 0xfff0a0);
    flame(31.8, 19, 32.2, 16.4, 32.7, 14.8, 33.2, 16.2, 33.4, 19, 0xfff0a0);
    band(18.8, 17.8, 18.4, 5, 2, 0x2a0c04);
    band(19.2, 18.2, 17.6, 4.2, 1.5, 0x7a2a0a);
    band(20.2, 18.9, 15.6, 1, 0.5, 0xffd27a, 0.9);
    dot(23, 20.5, 1.1, 0xff4a1e, 0x2a0c04, 0.4);
    dot(33, 20.5, 1.1, 0xff4a1e, 0x2a0c04, 0.4);
    dot(28, 20.4, 1.7, 0xfff0a0, 0x7a2a0a, 0.5);
    glintDot(27.5, 19.9, 0.45);
  } else if (style === 'thorn') {
    poly([[21.6, 18.8], [22.8, 14.8], [24, 18.8]], 0x3a5a1a, 0x0a1204, 0.6);
    poly([[26.1, 18.8], [28, 11.8], [29.9, 18.8]], 0x3a5a1a, 0x0a1204, 0.6);
    poly([[32, 18.8], [33.2, 14.8], [34.4, 18.8]], 0x3a5a1a, 0x0a1204, 0.6);
    band(18.9, 17.9, 18.2, 4.6, 1.7, 0x0a1204);
    band(19.4, 18.4, 17.2, 3.6, 1.4, 0x2a2412);
    for (const [a, b, c] of [
      [[20.6, 19], [21.8, 16.4], [22.8, 19]],
      [[24.8, 19], [25.8, 16.2], [26.8, 19]],
      [[29.2, 19], [30.2, 16.2], [31.2, 19]],
      [[33.2, 19], [34.2, 16.4], [35.4, 19]]
    ]) {
      poly([a, b, c], 0x3a5a1a, 0x0a1204, 0.6);
    }
    dot(28, 20.3, 1.5, 0xff3a2a, 0x0a1204, 0.4);
    glintDot(27.6, 19.9, 0.4);
  } else if (style === 'razor') {
    for (const [a, b, c] of [
      [[22, 18.8], [23.6, 13.9], [25.2, 18.8]],
      [[26.1, 18.8], [28, 8.8], [29.9, 18.8]],
      [[30.8, 18.8], [32.4, 13.9], [34, 18.8]]
    ]) {
      poly([a, b, c], 0xc8ccd4, 0x08080c, 0.6);
    }
    band(18.8, 17.8, 18.4, 5, 2, 0x08080c);
    band(19.2, 18.2, 17.6, 4.2, 1.5, 0x2a2a34);
    band(20.2, 18.9, 15.6, 1, 0.5, 0xdfe4ec, 0.9);
    line(23.6, 14.4, 23.6, 18.6, 0xff3a2a, 0.45, 0.95);
    line(28, 9.4, 28, 18.6, 0xff3a2a, 0.45, 0.95);
    line(32.4, 14.4, 32.4, 18.6, 0xff3a2a, 0.45, 0.95);
    dot(28, 20.4, 1.7, 0xff2a1a, 0x08080c, 0.5);
    glintDot(27.5, 19.9, 0.45);
  }
}

// The glowing embers, acid drops and hot motes drifting round a boss, drawn
// over everything else so the air around it reads as charged.
function drawBossMotes(d, boss, k, originX, snout) {
  if (!boss || !boss.motes) return;
  const u = (v) => v * k;
  const m = boss.motes;
  for (const [dx, y, r] of m.pts) {
    d.fillStyle(m.fill, m.alpha !== undefined ? m.alpha : 0.85);
    d.fillCircle(originX + u(dx), snout(y), u(r));
  }
}

// The player's frog, from above: its head, its body, its four legs and its eye
// bumps, in its own colours and its own pattern, with whatever piece its morph
// wears. `k` scales every measurement, so a bullfrog and a frog share one drawing.
// `wing` lifts or sweeps the wings of a winged morph a few degrees from their
// roots for a flutter pose; at 0 the frog is drawn as it rests.
function drawFrog(d, pal, pose, k = 1, blink = false, wing = 0, motion = 0) {
  const u = (v) => v * k;
  const cx = u(28);
  const dark = pal.dark;
  const extra = pal.extra || '';
  const boss = pal.boss;
  const mark = pal.mark || pal.light;
  // The warmth of the eye, for the small touches on the toes and the iris.
  const warm = pal.eyeWarm || FROG_EYE_WARM;
  // A morph may be drawn see-through: a ghost, a hologram. The bake reads the
  // graphics' own alpha — the canvas's is set with every fill and stroke — so
  // the whole frog, its extras and its eyes alike, is laid down at that alpha.
  if (pal.alpha !== undefined) {
    d.globalAlpha = pal.alpha;
    if (d.alpha !== undefined) d.alpha = pal.alpha;
  }
  // Every pose the frog is taught: how far it is stretched, how its body sways
  // and bobs, and what each of its legs is doing. The crawl steps diagonally,
  // a hind leg pushing while the front leg on the other side reaches; the hop
  // gathers, kicks off, flies and lands; and the swim kicks out and draws back.
  const P = {
    idle: { stretch: 1, bob: 0, sides: 0, hind: ['idle', 'idle'], front: ['idle', 'idle'] },
    walk0: { stretch: 1, bob: 0, sides: 0.5, hind: ['push', 'draw'], front: ['reach', 'back'] },
    walk1: { stretch: 0.99, bob: 0.5, sides: 0, hind: ['pass', 'pass'], front: ['pass', 'pass'] },
    walk2: { stretch: 1, bob: 0, sides: -0.5, hind: ['draw', 'push'], front: ['back', 'reach'] },
    walk3: { stretch: 0.99, bob: 0.5, sides: 0, hind: ['pass', 'pass'], front: ['pass', 'pass'] },
    crouch: { stretch: 0.92, bob: 0.8, sides: 0, hind: ['coil', 'coil'], front: ['brace', 'brace'] },
    // The crouch guard: lower and wider than the gather before a leap, its legs
    // braced and its body tucked, and the two frames breathe slowly in place.
    guard0: { stretch: 0.86, bob: 1.05, sides: 0, hind: ['coil', 'coil'], front: ['brace', 'brace'] },
    guard1: { stretch: 0.89, bob: 0.9, sides: 0, hind: ['coil', 'coil'], front: ['brace', 'brace'] },
    push: { stretch: 1.1, bob: -0.3, sides: 0, hind: ['push', 'push'], front: ['reach', 'reach'] },
    hop: { stretch: 1.06, bob: -0.6, sides: 0, hind: ['trail', 'trail'], front: ['out', 'out'] },
    air: { stretch: 1.06, bob: -0.6, sides: 0, hind: ['trail', 'trail'], front: ['out', 'out'] },
    land: { stretch: 0.93, bob: 0.8, sides: 0, hind: ['splay', 'splay'], front: ['splay', 'splay'] },
    swim0: { stretch: 1.05, bob: 0, sides: 0.4, hind: ['kick', 'kick'], front: ['swimF', 'swimF'] },
    swim1: { stretch: 0.98, bob: 0.5, sides: 0, hind: ['tuck', 'tuck'], front: ['swimB', 'swimB'] },
    swim2: { stretch: 1.04, bob: 0, sides: -0.4, hind: ['kick2', 'kick2'], front: ['swimF', 'swimF'] },
    swim3: { stretch: 0.99, bob: 0.5, sides: 0, hind: ['glide', 'glide'], front: ['swimB', 'swimB'] }
  };
  const poseNow = P[pose] || P.idle;
  const stretch = poseNow.stretch;
  const by = u(poseNow.bob);
  const bx = u(poseNow.sides);
  const head = { x: cx - u(poseNow.sides * 0.35), y: u(18) + by, rx: u(13.5), ry: u(10.5) * stretch };
  // The body's markings are laid from the middle of its back: the back is now
  // the broad shoulders and the taper to the waist, so its anchor sits up under
  // the shoulders and its markings follow the taper of its outline.
  const body = { x: cx + bx * 0.8, y: u(29) + by, rx: u(11), ry: u(16) * stretch };
  const origin = { x: cx + bx * 0.3, y: u(29) + by };

  // The frog's one outline, built down its right side from the table of its
  // shape — the rounded triangle of the snout, broadest across the eyes and
  // shoulders, tapering to the narrow tailbone — and back up its left side, so
  // it is the same on both. The stretch of a pose works on every point, so a
  // crouch, a leap or a paddle still leans and stretches the frog with its
  // legs, and the middle of its body stays where the pose put it.
  const rim = [];
  const RIM_Y = [];
  const Y_END = FROG_SHAPE[FROG_SHAPE.length - 1][0];
  for (let y = FROG_SHAPE[0][0]; y < Y_END - 0.05; y += y < 7 || y > 46 ? 0.5 : 1) RIM_Y.push(y);
  RIM_Y.push(Y_END);
  for (const y of RIM_Y) {
    const h = u(frogHalf(y));
    rim.push({ x: origin.x + h, y: origin.y + (u(y) - u(29)) * stretch });
  }
  for (let i = RIM_Y.length - 1; i >= 0; i--) {
    const y = RIM_Y[i];
    const h = u(frogHalf(y));
    rim.push({ x: origin.x - h, y: origin.y + (u(y) - u(29)) * stretch });
  }
  // How far the frog's outline reaches out from the middle of its body at a
  // line across it, and where a line down the snout falls with the stretch of
  // the pose: the markings, the folds and the face are cut to these, so nothing
  // is ever laid outside the taper of its own outline.
  const outlineAt = (y) => {
    let half = 0;
    for (let i = 0; i < rim.length; i++) {
      const a = rim[i];
      const b = rim[(i + 1) % rim.length];
      const lo = Math.min(a.y, b.y);
      const hi = Math.max(a.y, b.y);
      if (y < lo - 0.0001 || y > hi + 0.0001) continue;
      const t = hi - lo > 0.0001 ? (y - a.y) / (b.y - a.y) : 0;
      const x = a.x + (b.x - a.x) * t;
      const out = Math.abs(x - origin.x);
      if (out > half) half = out;
    }
    return half;
  };
  const snout = (y) => origin.y + (u(y) - u(29)) * stretch;

  // The back legs, folded in a Z beside the tapered waist: a hip at the rear
  // of the body, a muscular thigh angling forward and outward alongside the
  // flank to a knee clear of the body, a shin folding cleanly back toward the
  // rear, and a three-toed webbed foot fanning outward and slightly back from
  // the ankle, well clear of the foot on the other side.
  // [hip x, hip y, knee x, knee y, ankle x, ankle y, the way the foot faces],
  // where x is out from the middle of the frog and y down from the top.
  const leg = pal.leg || pal.body;
  const HIND = {
    // At rest: the thighs forward and out, the shins folded back.
    idle: [6, 39.5, 17.5, 31.5, 9, 43.5, 0.75],
    // Passing under the body as the other leg steps.
    pass: [5.5, 39.5, 13.5, 34.5, 9.5, 45.5, 0.8],
    // Pushing back, the ankle stretched out behind.
    push: [6.5, 40, 16.5, 39.5, 13, 51.5, 1],
    // Drawn forward under the body.
    draw: [5.5, 38.5, 15, 29.5, 9.5, 38, 0.6],
    // Gathered in tight, about to push off.
    coil: [6, 39.5, 16, 32.5, 8.4, 42.5, 0.75],
    // Kicked out behind, in the air.
    trail: [6, 40, 14.5, 43, 12.5, 52, 1],
    // Splayed out to take the landing.
    splay: [6.5, 40, 19, 37, 18, 49, 0.7],
    // Swimming: both feet kicked wide, then drawn back in together.
    kick: [6, 40, 19.5, 34, 20, 47, 0.8],
    kick2: [6, 40, 20, 35.5, 21, 48, 0.85],
    tuck: [5.5, 40, 14, 34.5, 10.5, 45, 0.8],
    glide: [6, 40, 13.5, 43, 12, 51.5, 1.05]
  };
  const hind = poseNow.hind;

  // A limb drawn as one joined piece: a thick dark line under a lighter one,
  // rounded at each bend, with the heavy muscle of a hind thigh laid along its
  // bone. A skin can lay an inner colour down the side of each limb facing the
  // belly, so the outside stays the body's colour and the inside reads as its
  // underside. A hand carries four separate fingers fanned out from the wrist,
  // and a hind foot's three webbed toes fan the same way, every digit tipped
  // with a round sticky pad, in the pad colour of the skin, ringed dark so it
  // reads. The joints are round so the bends of the leg are not notches.
  const limb = (a, b, c, fa, w, toes, pads, digits, spread, web) => {
    if (w >= u(5.2)) {
      // The thigh's muscle, laid along its bone so the haunch angles forward
      // with the thigh, dark under the leg's own colour and lit along its
      // upper edge.
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const muscle = (rx, ry, x, y, col, alpha) => {
        const pts = [];
        for (let i = 0; i < 16; i++) {
          const t = (i / 16) * Math.PI * 2;
          const ex = Math.cos(t) * rx;
          const ey = Math.sin(t) * ry;
          pts.push({
            x: x + ex * Math.cos(ang) - ey * Math.sin(ang),
            y: y + ex * Math.sin(ang) + ey * Math.cos(ang)
          });
        }
        d.fillStyle(col, alpha);
        d.fillPoints(pts, true);
      };
      muscle(len * 0.5 + w * 0.3, w * 0.84, mx, my, dark, 1);
      muscle(len * 0.5 + w * 0.1, w * 0.68, mx, my, leg, 1);
      muscle(
        len * 0.38,
        w * 0.26,
        mx + Math.sin(ang) * w * 0.2,
        my - Math.cos(ang) * w * 0.2,
        pal.light,
        0.25
      );
    }
    for (const [col, width] of [
      [dark, w + u(2.4)],
      [leg, w]
    ]) {
      d.lineStyle(width, col, 1);
      d.lineBetween(a.x, a.y, b.x, b.y);
      d.lineBetween(b.x, b.y, c.x, c.y);
      d.fillStyle(col, 1);
      d.fillCircle(a.x, a.y, width / 2);
      d.fillCircle(b.x, b.y, width / 2);
      d.fillCircle(c.x, c.y, width / 2);
    }
    d.lineStyle(u(1.1), pal.light, 0.35);
    d.lineBetween(a.x - u(0.6), a.y - u(0.6), b.x - u(0.6), b.y - u(0.6));
    // The inner colour of a skin, laid along the side of the limb that faces the
    // belly: the outer edge keeps the body's own colour and the inner one reads
    // as the underside showing through, as on the red-eyed tree frog.
    if (pal.inner) {
      const centre = { x: cx, y: u(33) + by };
      const inward = (p, q) => {
        const dx = q.x - p.x;
        const dy = q.y - p.y;
        const len = Math.hypot(dx, dy) || 1;
        let nx = -dy / len;
        let ny = dx / len;
        const mx = (p.x + q.x) / 2;
        const my = (p.y + q.y) / 2;
        if (nx * (centre.x - mx) + ny * (centre.y - my) < 0) {
          nx = -nx;
          ny = -ny;
        }
        return { x: nx, y: ny };
      };
      const n1 = inward(a, b);
      const n2 = inward(b, c);
      let nx = n1.x + n2.x;
      let ny = n1.y + n2.y;
      const nl = Math.hypot(nx, ny) || 1;
      nx /= nl;
      ny /= nl;
      const off = w * 0.22;
      const iw = w * 0.38;
      const a2 = { x: a.x + n1.x * off, y: a.y + n1.y * off };
      const b2 = { x: b.x + nx * off, y: b.y + ny * off };
      const c2 = { x: c.x + n2.x * off, y: c.y + n2.y * off };
      d.lineStyle(iw, pal.inner, 1);
      d.lineBetween(a2.x, a2.y, b2.x, b2.y);
      d.lineBetween(b2.x, b2.y, c2.x, c2.y);
      d.fillStyle(pal.inner, 1);
      d.fillCircle(a2.x, a2.y, iw / 2);
      d.fillCircle(b2.x, b2.y, iw / 2);
      d.fillCircle(c2.x, c2.y, iw / 2);
    }
    // The digits, fanned out from the end of the limb: the fingers of a hand
    // stand apart, while the toes of a hind foot carry the web between them.
    const tips = [];
    for (let i = 0; i < digits; i++) {
      const s = digits > 1 ? -spread + (2 * spread * i) / (digits - 1) : 0;
      tips.push({
        x: c.x + Math.cos(fa + s) * toes,
        y: c.y + Math.sin(fa + s) * toes
      });
    }
    if (web) {
      d.fillStyle(pal.web || leg, 1);
      for (let i = 0; i < tips.length - 1; i++) {
        d.fillTriangle(c.x, c.y, tips[i].x, tips[i].y, tips[i + 1].x, tips[i + 1].y);
      }
      d.lineStyle(u(1.5), dark, 0.95);
      for (let i = 0; i < tips.length - 1; i++) {
        d.lineBetween(tips[i].x, tips[i].y, tips[i + 1].x, tips[i + 1].y);
      }
    }
    // Each digit is a finger or a toe of its own, dark under its own colour,
    // so the fingers of a hand read apart and the toes of a foot read as
    // bones under its web.
    const fw = Math.max(u(1.8), w * 0.42);
    for (const t of tips) {
      d.lineStyle(fw + u(1.6), dark, 0.95);
      d.lineBetween(c.x, c.y, t.x, t.y);
    }
    for (const t of tips) {
      d.lineStyle(fw, pal.digits || leg, 1);
      d.lineBetween(c.x, c.y, t.x, t.y);
    }
    // The sticky pad at the end of each digit: round, in the light of the skin
    // with a touch of the warmth of its eye in the middle, and ringed dark just
    // enough that each digit reads cleanly without shouting.
    const pr = Math.min(u(1.75), Math.max(u(1.3), toes * 0.16));
    for (const t of tips) {
      d.fillStyle(dark, 0.75);
      d.fillCircle(t.x, t.y, pr + u(0.6));
    }
    for (const t of tips) {
      d.fillStyle(pads || pal.pads || pal.light, 1);
      d.fillCircle(t.x, t.y, pr);
    }
    const padDot = pal.padHi || warm;
    for (const t of tips) {
      d.fillStyle(padDot, 0.6);
      d.fillCircle(t.x - pr * 0.32, t.y - pr * 0.32, pr * 0.42);
    }
  };

  // A royal aura behind the frog's limbs and body, for the highest skin: a soft
  // halo drawn first so the whole frog sits lit within it.
  if (pal.aura) {
    d.fillStyle(pal.aura, 0.12);
    d.fillEllipse(cx, u(30) + by, u(50), u(62));
  }
  // Layer 1, under the limbs and body: only soft ambient backdrops. The aura
  // and background glows sit behind the frog's silhouette.
  const extraAt = { head, body, by, cx, mark, dark, origin, outlineAt, snout };
  if (extra) drawFrogBack(d, pal, k, extra, extraAt);
  if (pal.gear) drawMorphBackGear(d, pal, k, extraAt);
  hind.forEach((name, side) => {
    const [hx, hy, kx, ky, ax, ay, fa] = HIND[name];
    // The left leg is the right one mirrored across the middle of the frog.
    const m = side === 0 ? 1 : -1;
    limb(
      { x: cx + m * u(hx), y: u(hy) + by },
      { x: cx + m * u(kx), y: u(ky) + by },
      { x: cx + m * u(ax), y: u(ay) + by },
      side === 0 ? fa : Math.PI - fa,
      u(6.2),
      u(11.5),
      null,
      3,
      0.65,
      true
    );
  });

  // The front arms, emerging from the middle of the shoulders behind the
  // outline of the body, so the torso overlaps each shoulder joint, bending
  // out to a crisp elbow at the side of the body and then angling diagonally
  // forward and outward at about a quarter turn, well clear of the cheeks and
  // the eyes. Each hand carries four separate fingers fanned outward from it,
  // each tipped with a round sticky pad. [shoulder x, shoulder y, elbow x,
  // elbow y, wrist x, wrist y, the way the hand faces]
  const FRONT = {
    idle: [10.5, 21.5, 17.8, 22.5, 22.8, 17.5, -0.8],
    pass: [10.5, 22, 16, 24, 19, 20.5, -0.65],
    reach: [10.5, 21, 18.5, 20.5, 24, 15.5, -0.9],
    back: [10.5, 22, 16.5, 24.5, 19, 21, -0.55],
    brace: [10.5, 22, 17.5, 23.5, 21, 19, -0.7],
    out: [10.5, 21, 19, 21, 24.5, 16, -0.95],
    splay: [10.5, 22, 19.5, 23, 24, 19.5, -0.4],
    swimF: [10.5, 21.5, 17.5, 21.5, 22.5, 16.5, -0.85],
    swimB: [10.5, 22, 16, 23.5, 19.5, 19, -0.6]
  };
  const front = poseNow.front;
  front.forEach((name, side) => {
    const [hx, hy, kx, ky, ax, ay, fa] = FRONT[name];
    const m = side === 0 ? 1 : -1;
    limb(
      { x: cx + m * u(hx), y: u(hy) + by },
      { x: cx + m * u(kx), y: u(ky) + by },
      { x: cx + m * u(ax), y: u(ay) + by },
      side === 0 ? fa : Math.PI - fa,
      u(4.4),
      u(6.4),
      pal.pads || pal.light,
      4,
      1,
      false
    );
  });

  // The frog's one body — the rounded triangle of its snout, its broad eyes
  // and shoulders, the taper of its waist and the narrow of its tailbone —
  // filled from its rim, touched with soft volume inside it and then ringed in
  // the one crisp dark outline, so it reads as a sleek tree frog and not as
  // two ovals.
  d.fillStyle(pal.body, 1);
  d.fillPoints(rim, true);
  // The soft volume, kept low so every marking and every pattern stays clear
  // over it: a shade along the lower-right flank and the tail, a lit crown
  // over the head and shoulders and a soft tone down the other flank, so the
  // frog reads round rather than flat.
  d.fillStyle(dark, 0.16);
  d.fillEllipse(cx + u(6.6), u(29) + by, u(7.2), u(15) * stretch);
  d.fillEllipse(cx + u(4.2), u(37) + by, u(5.6), u(13) * stretch);
  d.fillEllipse(cx + u(1.2), u(43) + by, u(4.2), u(10) * stretch);
  d.fillStyle(pal.light, 0.13);
  d.fillEllipse(cx - u(1.4), u(15.5) + by, u(16), u(10) * stretch);
  d.fillStyle(leg, 0.12);
  d.fillEllipse(cx - u(6.6), u(31) + by, u(7), u(14) * stretch);
  d.lineStyle(u(2), dark, 1);
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i];
    const b = rim[(i + 1) % rim.length];
    d.lineBetween(a.x, a.y, b.x, b.y);
  }

  // The spine, lit down its back, and the cleaner markings each skin wears:
  // clean paired spots, smooth blotches, bands that follow the sweep of its back,
  // or the gold ridge of the swamp's boss. The markings stay inside its outline.
  // A morph with an accent of its own lights its spine in that colour, while
  // the skins keep the light of their own body.
  d.fillStyle(pal.adMorph && pal.accent !== undefined ? pal.accent : pal.light, 0.42);
  d.fillEllipse(body.x, u(30) + by, u(6.5), u(26) * stretch);
  d.fillStyle(pal.light, 0.42);
  d.fillEllipse(head.x, u(18) + by, u(4.5), u(9));
  // The markings follow the taper of the back: each is only as wide as the
  // outline is at its own line, kept a little inside the edge, so no pattern
  // ever spills out of the narrow waist or over the dark outline.
  const halfBack = (dy) => {
    return Math.max(u(1.4), outlineAt(body.y + dy + by) * 0.92 - u(2.4));
  };
  // A small four-pointed star glint, and a curve sampled as points, for the
  // richer skins: the gem glints, the collars and the scale rows are all drawn
  // from these two shapes.
  const glint = (x, y, s, col, a = 0.9) => {
    d.fillStyle(col, a);
    d.fillTriangle(x - s, y, x, y - s * 0.28, x + s, y);
    d.fillTriangle(x - s, y, x, y + s * 0.28, x + s, y);
    d.fillTriangle(x, y - s, x - s * 0.28, y, x + s * 0.28, y);
    d.fillTriangle(x, y + s, x - s * 0.28, y, x + s * 0.28, y);
  };
  const arcPts = (x0, y0, cxp, cyp, x1, y1, n = 8) => {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const a1 = (1 - t) * (1 - t);
      const a2 = 2 * (1 - t) * t;
      const a3 = t * t;
      pts.push({ x: a1 * x0 + a2 * cxp + a3 * x1, y: a1 * y0 + a2 * cyp + a3 * y1 });
    }
    return pts;
  };
  const facet = (pts, col, a) => {
    d.fillStyle(col, a);
    d.fillPoints(
      pts.map(([dx, y]) => ({ x: body.x + u(dx), y: snout(y) })),
      true
    );
  };
  const pattern = pal.pattern || 'spots';
  if (pattern === 'blotch') {
    // Broad, smooth dark blotches in neat pairs down either side of the back.
    d.fillStyle(dark, 0.4);
    for (const dy of [-7, 1, 8]) {
      const w = halfBack(u(dy)) * 1.2;
      for (const side of [-1, 1]) {
        d.fillEllipse(body.x + side * (w * 0.45), body.y + u(dy) + by, w * 0.62, u(7.4));
      }
    }
  } else if (pattern === 'stripes') {
    // Clean pale bands across its back, each shaped to the sweep of its body; a
    // morph's own mark gives them a colour that reads on a pale hide.
    d.fillStyle(pal.adMorph && pal.mark ? pal.mark : pal.light, pal.adMorph && pal.mark ? 0.68 : 0.55);
    for (const dy of [-8, -1, 6]) {
      const w = halfBack(u(dy)) * 1.45;
      d.fillEllipse(body.x, body.y + u(dy) + by, w, u(2.9));
    }
    d.fillStyle(pal.light, 0.32);
    d.fillEllipse(head.x, u(21) + by, u(15), u(2.6));
  } else if (pattern === 'chevron') {
    // Clean dark chevrons down the back, pointing away from the head; a morph
    // with a mark of its own wears them in that colour, lit and clear.
    const chevronCol = pal.adMorph && pal.mark ? pal.mark : dark;
    d.lineStyle(u(2.4), chevronCol, pal.adMorph && pal.mark ? 0.62 : 0.46);
    for (let i = 0; i < 3; i++) {
      const dy = -8 + i * 7;
      const w = halfBack(u(dy)) * 0.88;
      const y = body.y + u(dy) + by;
      d.lineBetween(body.x - w, y, body.x, y + u(4.6));
      d.lineBetween(body.x + w, y, body.x, y + u(4.6));
    }
  } else if (pattern === 'glow') {
    // Luminous blotches lit along the flanks, like a firefly's glow; a morph's
    // own mark lights them in its accent colour.
    d.fillStyle(pal.adMorph && pal.mark ? pal.mark : pal.light, pal.adMorph && pal.mark ? 0.78 : 0.55);
    for (const dy of [-7, 2, 9]) {
      const w = halfBack(u(dy)) * 0.72;
      for (const side of [-1, 1]) {
        d.fillEllipse(body.x + side * w, body.y + u(dy) + by, u(5.4), u(4.2));
      }
    }
    d.fillStyle(0xffffff, 0.35);
    for (const dy of [-5, 4]) {
      const w = halfBack(u(dy)) * 0.5;
      for (const side of [-1, 1]) {
        d.fillCircle(body.x + side * w, body.y + u(dy) + by, u(1.3));
      }
    }
  } else if (pattern === 'rosette') {
    // Dark rosette rings down the back and flanks, each lit in its middle.
    for (const dy of [-7, 0, 7]) {
      const w = halfBack(u(dy)) * 0.68;
      for (const side of [-1, 1]) {
        const rx = body.x + side * w;
        const ry = body.y + u(dy) + by;
        d.lineStyle(u(1.9), dark, 0.62);
        d.strokeEllipse(rx, ry, u(5.4), u(4.6));
        d.fillStyle(pal.light, 0.5);
        d.fillEllipse(rx, ry, u(2.2), u(1.9));
      }
    }
  } else if (pattern === 'scales') {
    // Rows of bright diamond scales down the back, a golden coat of armour.
    d.fillStyle(pal.mark || GOLD, 0.62);
    for (let i = 0; i < 4; i++) {
      const dy = -9 + i * 6.5;
      const w = halfBack(u(dy)) * 0.78;
      for (const side of [-1, 1]) {
        const sx = body.x + side * w * 0.55;
        const sy = body.y + u(dy) + by;
        d.fillTriangle(sx, sy - u(2.4), sx + u(2.6), sy, sx, sy + u(2.4));
        d.fillTriangle(sx, sy - u(2.4), sx - u(2.6), sy, sx, sy + u(2.4));
      }
    }
    d.fillStyle(pal.light, 0.5);
    d.fillEllipse(head.x, u(21) + by, u(9), u(2.2));
  } else if (pattern === 'waves') {
    // Wavy bands sweeping across the back, like a storm rolling over water.
    d.lineStyle(u(2.2), pal.light, 0.55);
    for (const dy of [-8, 0, 8]) {
      const w = halfBack(u(dy)) * 0.92;
      const segs = 5;
      for (let i = 0; i < segs; i++) {
        const t0 = -1 + (i / segs) * 2;
        const t1 = -1 + ((i + 1) / segs) * 2;
        const x0 = body.x + t0 * w;
        const x1 = body.x + t1 * w;
        const y0 = body.y + u(dy) + by + Math.sin(t0 * Math.PI * 2 + dy) * u(1.8);
        const y1 = body.y + u(dy) + by + Math.sin(t1 * Math.PI * 2 + dy) * u(1.8);
        d.lineBetween(x0, y0, x1, y1);
      }
    }
    d.fillStyle(pal.light, 0.3);
    d.fillEllipse(head.x, u(21) + by, u(13), u(2.2));
  } else if (pattern === 'star') {
    // Bright star sparkles scattered down the flanks, each a point of gold.
    const sparkle = (x, y, s) => {
      d.fillTriangle(x - s, y, x, y - s * 0.28, x + s, y);
      d.fillTriangle(x - s, y, x, y + s * 0.28, x + s, y);
      d.fillTriangle(x, y - s, x - s * 0.28, y, x + s * 0.28, y);
      d.fillTriangle(x, y + s, x - s * 0.28, y, x + s * 0.28, y);
    };
    d.fillStyle(pal.mark || pal.light, 0.85);
    for (const dy of [-8, -2, 4, 10]) {
      const w = halfBack(u(dy)) * 0.68;
      for (const side of [-1, 1]) {
        sparkle(body.x + side * w, body.y + u(dy) + by, u(3.4));
      }
    }
    d.fillStyle(pal.light, 0.55);
    for (const dy of [-5, 1, 7]) {
      const w = halfBack(u(dy)) * 0.32;
      for (const side of [-1, 1]) {
        sparkle(body.x + side * w, body.y + u(dy) + by, u(2.2));
      }
    }
  } else if (pattern === 'dapple') {
    // Fine speckles scattered down the flanks and the back, like rain on mud; a
    // morph's own mark lets them read on a dark or a pale hide alike.
    d.fillStyle(pal.mark || pal.dark, pal.adMorph && pal.mark ? 0.46 : 0.34);
    for (let i = 0; i < 22; i++) {
      const t = (i / 22) * Math.PI * 2;
      const ring = 0.32 + ((i * 7) % 11) / 22;
      const px = body.x + Math.cos(t) * halfBack(u(2)) * ring;
      const py = body.y + Math.sin(t) * u(13) * ring;
      d.fillCircle(px, py, u(0.9 + ((i * 3) % 5) * 0.22));
    }
    d.fillStyle(pal.light, 0.34);
    for (let i = 0; i < 10; i++) {
      const t = (i / 10) * Math.PI * 2 + 0.6;
      const ring = 0.5 + ((i * 5) % 7) / 14;
      const px = body.x + Math.cos(t) * halfBack(u(2)) * ring;
      const py = body.y + Math.sin(t) * u(12) * ring;
      d.fillCircle(px, py, u(0.8));
    }
  } else if (pattern === 'bands') {
    // Straight bands across the back, each clipped to the body's own width, like
    // a poison frog's rings.
    d.fillStyle(pal.mark || dark, pal.adMorph && pal.mark ? 0.55 : 0.42);
    for (const dy of [-10, -3, 4, 11]) {
      const w = halfBack(u(dy)) * 0.98;
      d.fillRect(body.x - w, body.y + u(dy) + by - u(1.4), w * 2, u(2.8));
    }
    d.fillStyle(pal.light, 0.3);
    d.fillEllipse(head.x, u(21) + by, u(14), u(2.4));
  } else if (pattern === 'crackle') {
    // Veins of a second colour, splitting across the back like cooling stone.
    d.lineStyle(u(1.3), pal.mark || pal.light, pal.adMorph && pal.mark ? 0.8 : 0.62);
    const vein = (x0, y0, len, ang, depth) => {
      let x = x0;
      let y = y0;
      let a = ang;
      for (let i = 0; i < 4; i++) {
        const nx = x + Math.cos(a) * len;
        const ny = y + Math.sin(a) * len;
        d.lineBetween(x, y, nx, ny);
        x = nx;
        y = ny;
        a += (i % 2 ? 0.5 : -0.45) * (depth % 2 ? 1 : -1);
      }
    };
    for (let i = 0; i < 5; i++) {
      const dy = -11 + i * 5.6;
      const w = halfBack(u(dy)) * 0.6;
      // Each vein is only as long as the back is broad at its line, so it
      // branches across the taper and never spills out of the outline.
      vein(body.x - w, body.y + u(dy) + by, Math.max(u(1.4), halfBack(u(dy)) * 0.36), 0.2, i);
    }
    d.fillStyle(pal.mark || pal.light, 0.16);
    d.fillEllipse(body.x, u(31) + by, u(4), u(18) * stretch);
  } else if (pattern === 'crown') {
    // The gold of the swamp's boss, lit along the ridge of its back.
    d.fillStyle(pal.mark || GOLD, 0.42);
    d.fillEllipse(body.x, u(30) + by, u(5), u(24) * stretch);
    d.fillStyle(pal.mark || GOLD, 0.28);
    for (const dy of [-6, 3]) {
      const w = halfBack(u(dy)) * 0.95;
      for (const side of [-1, 1]) {
        d.fillEllipse(body.x + side * w, body.y + u(dy) + by, u(2.6), u(4.2));
      }
    }
  } else if (pattern === 'leaf') {
    // The red-eyed tree frog's bold leaf-green spots down the back, with a pale
    // yellow line creeping up each flank from the belly and picked-out wet glints.
    d.fillStyle(pal.spot || dark, 0.8);
    for (const [dx, y, rx, ry] of [
      [-5.5, 18.5, 1.7, 2.1], [5.5, 18.5, 1.7, 2.1],
      [-9.5, 26, 1.9, 2.6], [9.5, 26, 1.9, 2.6],
      [-7.5, 33.5, 2.2, 2.9], [7.5, 33.5, 2.2, 2.9],
      [-4.5, 41, 1.8, 2.5], [4.5, 41, 1.8, 2.5],
      [0, 23, 1.4, 1.9], [0, 30, 1.6, 2.1], [0, 37, 1.4, 1.9]
    ]) {
      d.fillEllipse(body.x + u(dx), snout(y), u(rx * 2), u(ry * 2));
    }
    d.fillStyle(pal.light, 0.35);
    for (const [dx, y, r] of [[-5, 20, 0.9], [8.2, 27.5, 0.8], [-6.5, 35.5, 0.8]]) {
      d.fillCircle(body.x + u(dx), snout(y), u(r));
    }
    if (pal.flank) {
      d.lineStyle(u(1.1), pal.flank, 0.7);
      for (const side of [-1, 1]) {
        d.lineBetween(body.x + side * u(11), snout(24), body.x + side * u(9.4), snout(33));
        d.lineBetween(body.x + side * u(9.4), snout(33), body.x + side * u(6.8), snout(41));
      }
    }
  } else if (pattern === 'plates') {
    // Hammered copper plates: verdigris bloomed in the corners, dark seams across
    // the back with a polished shine along each and a rivet at every plate corner.
    if (pal.patina) {
      d.fillStyle(pal.patina, 0.55);
      for (const [dx, y, rx, ry] of [
        [-9.2, 29, 2.6, 4.4], [8.6, 35, 2, 3.4], [-5.6, 41.5, 1.8, 2], [6.5, 19.5, 1.8, 2.5]
      ]) {
        d.fillEllipse(body.x + u(dx), snout(y), u(rx * 2), u(ry * 2));
      }
      d.fillCircle(body.x - u(8), snout(25), u(1));
      d.fillCircle(body.x + u(8), snout(39), u(0.9));
    }
    for (const [y, half, dip] of [[22, 10, 2.6], [31, 8.2, 2.4], [40, 5.4, 1.6]]) {
      d.lineStyle(u(1.1), dark, 0.7);
      d.strokePoints(arcPts(body.x - u(half), snout(y), body.x, snout(y + dip), body.x + u(half), snout(y), 8), false);
      d.lineStyle(u(0.7), pal.light, 0.55);
      d.strokePoints(
        arcPts(
          body.x - u(half - 0.4),
          snout(y + 1.2),
          body.x,
          snout(y + dip + 1.2),
          body.x + u(half - 0.4),
          snout(y + 1.2),
          8
        ),
        false
      );
    }
    for (const [dx, y] of [[-8, 23], [8, 23], [-6, 32], [6, 32], [-3.5, 40.5], [3.5, 40.5], [0, 24]]) {
      d.fillStyle(dark, 0.8);
      d.fillCircle(body.x + u(dx), snout(y), u(1.25));
      d.fillStyle(pal.mark || pal.light, 1);
      d.fillCircle(body.x + u(dx), snout(y), u(0.85));
    }
  } else if (pattern === 'copperwood') {
    // The copperwood guardian: broad bark plates with dark wood grain, bright
    // copper along every rim, teal verdigris creeping between the plates and
    // one bold seedpod crest set high on the back. Organic and weathered, so it
    // never reads as the polished bronze of a later rank.
    const copper = pal.mark || 0xc87839;
    const verdigris = pal.patina || pal.accent || 0x3fc3a5;
    const grain = 0x2b1b12;
    for (const [y, halfW, dip] of [[21.5, 9.4, 3.2], [31, 8.4, 2.8], [40, 5.4, 1.8]]) {
      // The dark grain of the plate, then its bright copper rim and lit edge.
      d.lineStyle(u(3.2), grain, 0.34);
      d.strokePoints(arcPts(body.x - u(halfW), snout(y), body.x, snout(y + dip), body.x + u(halfW), snout(y), 8), false);
      d.lineStyle(u(1.8), copper, 0.95);
      d.strokePoints(arcPts(body.x - u(halfW), snout(y), body.x, snout(y + dip), body.x + u(halfW), snout(y), 8), false);
      d.lineStyle(u(0.7), pal.light, 0.7);
      d.strokePoints(
        arcPts(
          body.x - u(halfW - 0.5),
          snout(y + 1.1),
          body.x,
          snout(y + dip + 1.1),
          body.x + u(halfW - 0.5),
          snout(y + 1.1),
          8
        ),
        false
      );
      for (const g of [5.2, 7.2]) {
        d.lineStyle(u(0.7), grain, 0.6);
        d.strokePoints(
          arcPts(
            body.x - u(halfW * 0.82),
            snout(y + g),
            body.x,
            snout(y + g + dip * 0.55),
            body.x + u(halfW * 0.82),
            snout(y + g),
            6
          ),
          false
        );
      }
    }
    // Teal verdigris veins seeping down between the plates, with pale blooms.
    d.lineStyle(u(1), verdigris, 0.85);
    for (const [dx, y0, y1, bend] of [[-6.2, 25, 37, 2.4], [5.8, 30, 45, -2.2], [-2.4, 40, 48.5, 1.4]]) {
      d.strokePoints(
        arcPts(
          body.x + u(dx),
          snout(y0),
          body.x + u(dx + bend),
          snout((y0 + y1) / 2),
          body.x + u(dx - bend * 0.4),
          snout(y1),
          6
        ),
        false
      );
    }
    d.fillStyle(verdigris, 0.42);
    for (const [dx, y, rx, ry] of [[-8.2, 32, 1.8, 3], [7.4, 24, 1.5, 2.4], [-3.2, 43.5, 1.3, 1.8]]) {
      d.fillEllipse(body.x + u(dx), snout(y), u(rx * 2), u(ry * 2));
    }
    // The seedpod crest: a copper medallion high on the back, its green leaf
    // standing proud of the metal and catching a hard white glint.
    const cy = snout(22.5);
    d.fillStyle(grain, 0.95);
    d.fillCircle(body.x, cy, u(4.6));
    d.fillStyle(copper, 1);
    d.fillCircle(body.x, cy, u(3.8));
    d.lineStyle(u(0.9), grain, 0.9);
    d.strokeCircle(body.x, cy, u(3.8));
    const pod = [
      { x: body.x, y: cy - u(3.4) },
      { x: body.x + u(2.5), y: cy - u(0.4) },
      { x: body.x, y: cy + u(3.4) },
      { x: body.x - u(2.5), y: cy - u(0.4) }
    ];
    d.fillStyle(0x3f9b5c, 1);
    d.fillPoints(pod, true);
    d.lineStyle(u(0.8), 0x1d502e, 0.95);
    d.strokePoints(pod, true);
    d.lineStyle(u(0.8), copper, 0.95);
    d.lineBetween(body.x, cy - u(2.8), body.x, cy + u(2.8));
    glint(body.x - u(1.5), cy - u(1.7), u(1.5), 0xfff6da, 0.9);
  } else if (pattern === 'jade') {
    // Cut jade facets meeting at the spine, with a gold reed inlaid down the back
    // and gold bands across the shoulders and brow, mint glints caught in the stone.
    facet([[0, 10], [8.5, 18], [0, 25]], pal.light, 0.25);
    facet([[0, 10], [-8.5, 18], [0, 25]], dark, 0.22);
    facet([[0, 25], [9.5, 32], [0, 39]], pal.light, 0.2);
    facet([[0, 25], [-9.5, 32], [0, 39]], dark, 0.2);
    facet([[0, 39], [5, 46], [0, 50]], pal.light, 0.25);
    d.lineStyle(u(0.7), pal.light, 0.55);
    d.lineBetween(body.x, snout(10), body.x, snout(50));
    d.lineBetween(body.x, snout(10), body.x + u(8.5), snout(18));
    d.lineBetween(body.x, snout(25), body.x + u(9.5), snout(32));
    d.lineBetween(body.x, snout(39), body.x + u(5), snout(46));
    const jadeGold = pal.mark || 0xe8c34a;
    d.lineStyle(u(1.1), jadeGold, 0.95);
    d.lineBetween(body.x, snout(13), body.x, snout(46));
    for (const [y, tx, ty, mx, my] of [
      [18, 4.8, 15.2, 2.5, 16],
      [23, -5, 20.2, -2.4, 21],
      [28, 5.4, 25.2, 3, 26],
      [34, -5.2, 31.2, -2.8, 32],
      [39.5, 4.8, 37.4, 2.8, 38]
    ]) {
      d.strokePoints(
        arcPts(body.x, snout(y), body.x + u(mx), snout(my), body.x + u(tx), snout(ty), 6),
        false
      );
    }
    d.strokePoints(arcPts(body.x - u(9), snout(21), body.x, snout(24.6), body.x + u(9), snout(21), 8), false);
    d.strokePoints(arcPts(head.x - u(3.8), snout(4.8), head.x, snout(3.6), head.x + u(3.8), snout(4.8), 6), false);
    d.lineStyle(u(0.5), 0xfff2a8, 0.8);
    d.lineBetween(body.x, snout(14), body.x, snout(44));
    d.strokePoints(arcPts(body.x - u(8.6), snout(21.4), body.x, snout(24.9), body.x + u(8.6), snout(21.4), 8), false);
    for (const [dx, y, s] of [[5.2, 19.4, 1.8], [-5.8, 30.5, 1.6], [4.6, 37, 1.6]]) {
      glint(body.x + u(dx), snout(y), u(s), 0xf4fffb, 0.9);
    }
  } else if (pattern === 'amethyst') {
    // Cut amethyst facets under gold filigree bands, with a gold-set jewel crest
    // between the eyes and pale star glints across the gem.
    facet([[0, 10], [8, 18], [0, 25]], pal.light, 0.22);
    facet([[0, 10], [-8, 18], [0, 25]], dark, 0.24);
    facet([[0, 25], [9, 32], [0, 39]], pal.light, 0.18);
    facet([[0, 25], [-9, 32], [0, 39]], dark, 0.2);
    facet([[0, 39], [5, 46], [0, 50]], pal.light, 0.22);
    d.lineStyle(u(0.7), pal.light, 0.5);
    d.lineBetween(body.x, snout(10), body.x, snout(50));
    d.lineBetween(body.x, snout(10), body.x + u(8), snout(18));
    d.lineBetween(body.x, snout(25), body.x + u(9), snout(32));
    d.lineBetween(body.x, snout(39), body.x + u(5), snout(46));
    const amGold = pal.mark || 0xf0cc4a;
    d.lineStyle(u(1.5), amGold, 0.95);
    d.strokePoints(arcPts(body.x - u(10.2), snout(21.4), body.x, snout(26.2), body.x + u(10.2), snout(21.4), 10), false);
    d.strokePoints(arcPts(body.x - u(5.8), snout(43), body.x, snout(45.4), body.x + u(5.8), snout(43), 8), false);
    d.lineStyle(u(0.55), 0xfff2a8, 0.8);
    d.strokePoints(arcPts(body.x - u(9.4), snout(20.6), body.x, snout(25.2), body.x + u(9.4), snout(20.6), 10), false);
    d.fillStyle(amGold, 1);
    for (const [dx, y, r] of [[-9.7, 21.5, 1], [9.7, 21.5, 1], [0, 24.8, 0.9]]) {
      d.fillCircle(body.x + u(dx), snout(y), u(r));
    }
    const gy = u(7.2) + by;
    d.fillStyle(0x5c3c06, 1);
    d.fillCircle(head.x, gy, u(2.9));
    d.fillStyle(amGold, 1);
    d.fillCircle(head.x, gy, u(2.5));
    d.fillStyle(pal.gem || 0x9c5cff, 1);
    d.fillCircle(head.x, gy, u(1.65));
    d.fillStyle(0xffffff, 0.95);
    d.fillCircle(head.x - u(0.5), gy - u(0.5), u(0.5));
    for (const [dx, y, s] of [[-6, 28, 2], [6, 32, 2], [-2.5, 38.5, 2], [4.8, 41, 1.7], [-7.5, 19.5, 1.7]]) {
      glint(body.x + u(dx), snout(y), u(s), 0xf0dcff, 0.9);
    }
  } else if (pattern === 'gem') {
    // Cut gem facets meeting at the spine, lighter than the skins' own stones:
    // the facets in the morph's own light and shadow, a fine cut line and a few
    // bright glints, with no gold setting and no crest.
    facet([[0, 10], [8, 18], [0, 25]], pal.light, 0.3);
    facet([[0, 10], [-8, 18], [0, 25]], dark, 0.2);
    facet([[0, 25], [9, 32], [0, 39]], pal.light, 0.24);
    facet([[0, 25], [-9, 32], [0, 39]], dark, 0.18);
    facet([[0, 39], [5, 46], [0, 50]], pal.light, 0.28);
    d.lineStyle(u(0.7), pal.light, 0.6);
    d.lineBetween(body.x, snout(10), body.x, snout(50));
    d.lineBetween(body.x, snout(10), body.x + u(8), snout(18));
    d.lineBetween(body.x, snout(25), body.x + u(9), snout(32));
    d.lineBetween(body.x, snout(39), body.x + u(5), snout(46));
    for (const [dx, y, s] of [[4.8, 19.4, 1.8], [-5.6, 30.5, 1.6], [4.4, 37, 1.6]]) {
      glint(body.x + u(dx), snout(y), u(s), pal.mark || 0xffffff, 0.9);
    }
  } else if (pattern === 'storm') {
    // Sapphire storm hide: a silver collar across the shoulders, silver lightning
    // down the flanks and bright diamond glints where the storm breaks.
    const metal = pal.metal || 0xd6dfef;
    const collar = arcPts(body.x - u(10.4), snout(21), body.x, snout(25.6), body.x + u(10.4), snout(21), 10);
    d.lineStyle(u(2.4), 0x6f80a8, 0.9);
    d.strokePoints(collar, false);
    d.lineStyle(u(1.5), metal, 1);
    d.strokePoints(collar, false);
    d.lineStyle(u(0.5), 0xffffff, 0.85);
    d.strokePoints(arcPts(body.x - u(9.4), snout(20.4), body.x, snout(24.9), body.x + u(9.4), snout(20.4), 10), false);
    d.fillStyle(0xffffff, 0.95);
    for (const [dx, y] of [[-8, 21.8], [0, 24.5], [8, 21.8]]) {
      d.fillCircle(body.x + u(dx), snout(y), u(0.65));
    }
    const bolt = (pts) => {
      const line = pts.map(([dx, y]) => ({ x: body.x + u(dx), y: snout(y) }));
      d.lineStyle(u(1.15), metal, 0.95);
      d.strokePoints(line, false);
      d.lineStyle(u(0.45), 0xffffff, 0.8);
      d.strokePoints(line, false);
    };
    bolt([[-6.6, 27], [-9.2, 31.2], [-6.6, 31.8], [-9.4, 36.6]]);
    bolt([[6.6, 27], [9.2, 31.2], [6.6, 31.8], [9.4, 36.6]]);
    bolt([[0, 33], [-2.1, 36.2], [0, 36.8], [-2.3, 40.4]]);
    for (const [dx, y, s] of [[-4.8, 43, 1.6], [5, 42, 1.6], [0, 44.5, 1.6], [-5.6, 17.2, 1.5]]) {
      glint(body.x + u(dx), snout(y), u(s), 0xe6f4ff, 0.9);
    }
  } else if (pattern === 'goldscale') {
    // Rows of overlapping golden plate scales, edge-lit along every scallop, with
    // ruby studs set in gold down the spine.
    const scallopRow = (y, half, n, depth) => {
      const pts = [];
      const step = (2 * half) / n;
      for (let i = 0; i < n; i++) {
        const x0 = body.x - u(half) + u(step * i);
        const x1 = x0 + u(step);
        const seg = arcPts(x0, snout(y), (x0 + x1) / 2, snout(y + depth), x1, snout(y), 4);
        for (let j = i === 0 ? 0 : 1; j < seg.length; j++) pts.push(seg[j]);
      }
      return pts;
    };
    for (const [y, half, n, depth] of [[22, 7.5, 3, 3], [29, 9.2, 4, 3.2], [36, 7, 3, 3], [43, 4, 2, 2.2]]) {
      d.lineStyle(u(1), 0x7a5410, 0.65);
      d.strokePoints(scallopRow(y, half, n, depth), false);
      d.lineStyle(u(0.6), pal.light, 0.65);
      d.strokePoints(scallopRow(y + 1.2, half - 0.4, n, depth), false);
    }
    for (const [y, r] of [[26.5, 1.7], [34.5, 1.7], [42, 1.5]]) {
      const gy = snout(y);
      d.fillStyle(0x5a3a06, 1);
      d.fillCircle(body.x, gy, u(r + 0.35));
      d.fillStyle(pal.mark || 0xffd94a, 1);
      d.fillCircle(body.x, gy, u(r));
      d.fillStyle(pal.ruby || 0xe6300b, 1);
      d.fillCircle(body.x, gy, u(r * 0.6));
      d.fillStyle(0xffffff, 0.85);
      d.fillCircle(body.x - u(r * 0.22), gy - u(r * 0.22), u(r * 0.2));
    }
  } else {
    // Clean, small dark spots in pairs along the flanks, never across the spine;
    // a morph's mark recolours them so they read on a dark hide too.
    d.fillStyle(pal.adMorph && pal.mark ? pal.mark : dark, pal.adMorph && pal.mark ? 0.58 : 0.4);
    for (const dy of [-8, 0, 8]) {
      const w = halfBack(u(dy)) * 0.62;
      for (const side of [-1, 1]) {
        d.fillEllipse(body.x + side * w, body.y + u(dy) + by, u(4.4), u(3.2));
      }
    }
    d.fillStyle(dark, 0.24);
    for (const dy of [-4, 4]) {
      const w = halfBack(u(dy)) * 0.32;
      for (const side of [-1, 1]) {
        d.fillEllipse(body.x + side * w, body.y + u(dy) + by, u(2.4), u(1.8));
      }
    }
  }
  // The approved refresh's own body motif, cut to the frog's own outline so it
  // sits over the skin's pattern and under every accessory and the eyes.
  if (pal.signature) drawMorphSignature(d, pal, k, extraAt);
  // The tympanum behind each eye, a round ring in the skin of its head.
  for (const side of [-1, 1]) {
    const tx = head.x + side * u(10.4);
    const ty = u(22.5) + by;
    d.fillStyle(dark, 0.6);
    d.fillCircle(tx, ty, u(3.2));
    d.fillStyle(pal.body, 0.9);
    d.fillCircle(tx, ty, u(2.3));
    d.lineStyle(u(0.9), dark, 0.5);
    d.strokeCircle(tx, ty, u(3.2));
  }
  // The folds down either side of its back, lit over the darker flanks and
  // kept inside the taper of its own outline.
  for (const side of [-1, 1]) {
    d.lineStyle(u(1.5), pal.light, 0.42);
    const fy0 = u(24) + by;
    const fy1 = u(34) + by;
    const fy2 = u(44) + by;
    d.lineBetween(
      origin.x + side * outlineAt(fy0) * 0.64,
      fy0,
      origin.x + side * outlineAt(fy1) * 0.64,
      fy1
    );
    d.lineBetween(
      origin.x + side * outlineAt(fy1) * 0.64,
      fy1,
      origin.x + side * outlineAt(fy2) * 0.64,
      fy2
    );
  }
  // The accent along each flank, from the morph's family: short bars, lit dots,
  // small scales or a glow down the edge. Each sits inside the outline through
  // outlineAt(), in every pose, and never reaches the eyes or the snout tip.
  if (pal.flank && pal.flankStyle && pal.flankStyle !== 'none') {
    const style = pal.flankStyle;
    for (const side of [-1, 1]) {
      if (style === 'bars') {
        d.lineStyle(u(1.2), pal.flank, 0.62);
        for (const [y0, y1] of [[26, 28.4], [32.4, 34.8], [38.8, 41.2]]) {
          d.lineBetween(
            origin.x + side * outlineAt(snout(y0)) * 0.82,
            snout(y0),
            origin.x + side * outlineAt(snout(y1)) * 0.62,
            snout(y1)
          );
        }
      } else if (style === 'spots') {
        d.fillStyle(pal.flank, 0.58);
        for (const y of [27, 33, 39]) {
          d.fillCircle(origin.x + side * outlineAt(snout(y)) * 0.76, snout(y), u(1.25));
        }
        d.fillStyle(pal.flank, 0.34);
        for (const y of [30, 36, 42]) {
          d.fillCircle(origin.x + side * outlineAt(snout(y)) * 0.66, snout(y), u(0.9));
        }
      } else if (style === 'glowRim') {
        const rimPts = [];
        for (let y = 23; y <= 43; y += 4) {
          rimPts.push({ x: origin.x + side * outlineAt(snout(y)) * 0.74, y: snout(y) });
        }
        d.lineStyle(u(3.2), pal.flank, 0.16);
        d.strokePoints(rimPts, false);
        d.lineStyle(u(1.3), pal.flank, 0.62);
        d.strokePoints(rimPts, false);
      } else if (style === 'scales') {
        d.lineStyle(u(1), pal.flank, 0.68);
        for (let y = 26; y <= 41; y += 5) {
          const wx = origin.x + side * outlineAt(snout(y)) * 0.7;
          const wy = snout(y);
          d.strokePoints(arcPts(wx - u(1.9), wy, wx, wy + u(2.6), wx + u(1.9), wy, 5), false);
        }
      }
    }
  }
  // Layer 2 body details: the mouth line, the two tiny nostrils, warts and the
  // boss's scar are part of the body itself, below every accessory.
  d.lineStyle(u(1.2), dark, 0.6);
  d.lineBetween(head.x - u(3.6), snout(6.4), head.x - u(1.8), snout(5.6));
  d.lineBetween(head.x - u(1.8), snout(5.6), head.x, snout(5.3));
  d.lineBetween(head.x, snout(5.3), head.x + u(1.8), snout(5.6));
  d.lineBetween(head.x + u(1.8), snout(5.6), head.x + u(3.6), snout(6.4));
  d.fillStyle(dark, 0.85);
  d.fillCircle(head.x - u(1.7), snout(4.4), u(0.8));
  d.fillCircle(head.x + u(1.7), snout(4.4), u(0.8));
  if (pal.warts) {
    // Small, neat warts in pairs along its back, never across the spine.
    d.fillStyle(pal.light, 0.42);
    for (const dy of [-9, -3, 3, 9]) {
      const w = halfBack(u(dy)) * 0.7;
      for (const side of [-1, 1]) {
        d.fillEllipse(body.x + side * w, body.y + u(dy) + by, u(2.6), u(2.0));
      }
    }
    d.fillStyle(pal.light, 0.3);
    for (const dy of [-6, 0, 6]) {
      const w = halfBack(u(dy)) * 0.38;
      for (const side of [-1, 1]) {
        d.fillEllipse(body.x + side * w, body.y + u(dy) + by, u(1.9), u(1.5));
      }
    }
  }
  if (pal.scar) {
    d.lineStyle(u(1.6), 0xe0d0a8, 0.55);
    d.lineBetween(body.x - u(8), u(25) + by, body.x + u(3), u(40) + by);
    d.lineStyle(u(1.2), 0xe0d0a8, 0.4);
    d.lineBetween(body.x - u(5), u(28) + by, body.x + u(6), u(38) + by);
  }

  // Layer 3: every physical accessory sits over the body and limbs, and below
  // the eyes. The boss's blades, cracks, spines, chains, medallion and fangs,
  // the morphs' solid add-ons, front gear, extras, wings and crowns all share
  // this layer in that order.
  if (boss) drawBossBlades(d, boss, k, origin.x, by, motion);
  // The boss's own gear over its back and flanks, all below the eyes: glowing
  // cracks, the flared spines, its chains and medallion, and its horns or
  // antlers.
  if (boss) drawBossCracks(d, boss, k, origin.x, snout);
  // A boss's spikes: three great flared spines out of each flank, dark-rimmed
  // and filled in its own spike colour, so its silhouette bristles like a
  // thornbush rather than carrying a row of neat little thorns.
  if (pal.spikes) {
    const spike = pal.spike || dark;
    const spines = [
      [13, 18.2, 13, 23.4, 20.5, 19],
      [10.5, 27.3, 10.2, 32.5, 18, 29.5],
      [7, 36.4, 6, 41.2, 13, 39]
    ];
    for (const side of [-1, 1]) {
      for (const [ax, ay, bx2, by2, tx, ty] of spines) {
        const A = { x: origin.x + side * u(ax), y: snout(ay) };
        const B = { x: origin.x + side * u(bx2), y: snout(by2) };
        const Tp = { x: origin.x + side * u(tx), y: snout(ty) };
        d.fillStyle(dark, 1);
        d.fillTriangle(A.x, A.y, B.x, B.y, Tp.x, Tp.y);
        const ccx = (A.x + B.x + Tp.x) / 3;
        const ccy = (A.y + B.y + Tp.y) / 3;
        const A2 = { x: ccx + (A.x - ccx) * 0.75, y: ccy + (A.y - ccy) * 0.75 };
        const B2 = { x: ccx + (B.x - ccx) * 0.75, y: ccy + (B.y - ccy) * 0.75 };
        const T2 = { x: ccx + (Tp.x - ccx) * 0.75, y: ccy + (Tp.y - ccy) * 0.75 };
        d.fillStyle(spike, 1);
        d.fillTriangle(A2.x, A2.y, B2.x, B2.y, T2.x, T2.y);
      }
    }
  }
  if (boss) {
    drawBossHorns(d, boss, k, head.x, by);
    if (boss.chain) drawBossChain(d, boss.chain, 'shoulder', k, origin.x, snout);
    if (boss.waist) drawBossChain(d, boss.waist, 'waist', k, origin.x, snout);
    if (boss.medallion) drawBossMedallion(d, boss.medallion, k, origin.x, snout);
  }
  if (boss) drawBossFangs(d, boss, k, head.x, snout);
  // Every physical morph accessory of the family set, over the body and limbs.
  if (pal.gear) drawMorphOverGear(d, pal, k, extraAt, motion);
  // The solid pieces of the special morphs: tails, flank fins, fan tail, cowl
  // and raised collar, over the body and limbs.
  if (extra) drawFrogOver(d, pal, k, extra, extraAt, motion);
  // The family accessories worn on the back and head, over the body.
  if (pal.gear) drawMorphFrontGear(d, pal, k, extraAt, motion);
  // The pieces a morph wears on its head: a halo ring, horns, a crown, antennae,
  // plates, fangs and a wisp, all positioned clear of the eyes.
  if (extra) drawFrogExtra(d, pal, pose, k, extra, extraAt);

  // Back-mounted wings rest on top of the body, markings and back gear. `wing`
  // lifts or sweeps them a few degrees from their roots for a flutter pose; the
  // eyes come after them, so nothing ever covers the face.
  if (pal.gear) drawMorphWings(d, pal, k, extraAt, wing);
  if (extra) drawFrogWings(d, pal, k, extra, extraAt, wing);
  if (pal.crown) {
    const gold = pal.mark || GOLD;
    if (pal.royal) {
      // The royal crown of the Swamp Boss: a gold band across the head behind
      // the eyes with three points rising between them, a ruby in the middle and
      // an emerald and sapphire either side, lit along the front edge.
      const trim = 0x5a3a06;
      const bandY = u(18.2) + by;
      for (let i = 0; i < 3; i++) {
        const x = head.x + u(-4.4 + i * 4.4);
        const peak = (i === 1 ? u(12.2) : u(15.1)) + by;
        d.fillStyle(trim, 1);
        d.fillTriangle(x - u(2.5), bandY + u(0.4), x + u(2.5), bandY + u(0.4), x, peak - u(0.6));
        d.fillStyle(gold, 1);
        d.fillTriangle(x - u(1.9), bandY + u(0.2), x + u(1.9), bandY + u(0.2), x, peak);
      }
      d.fillStyle(trim, 1);
      d.fillRoundedRect(head.x - u(9.3), bandY, u(18.6), u(4.4), u(1.8));
      d.fillStyle(gold, 1);
      d.fillRoundedRect(head.x - u(8.8), bandY + u(0.4), u(17.6), u(3.6), u(1.6));
      d.fillStyle(pal.light, 0.8);
      d.fillRoundedRect(head.x - u(8.2), bandY + u(0.9), u(16.4), u(1.1), u(0.55));
      for (const [dx, r, col] of [
        [0, 1.7, pal.ruby || 0xe6300b],
        [-5, 1.15, pal.emerald || 0x1fd18a],
        [5, 1.15, pal.sapphire || 0x35b9ff]
      ]) {
        const gy = u(20.4) + by;
        d.fillStyle(trim, 1);
        d.fillCircle(head.x + u(dx), gy, u(r + 0.4));
        d.fillStyle(col, 1);
        d.fillCircle(head.x + u(dx), gy, u(r));
        d.fillStyle(0xffffff, 0.9);
        d.fillCircle(head.x + u(dx) - u(r * 0.3), gy - u(r * 0.3), u(r * 0.28));
      }
    } else {
      // The gold crown: a band across the head behind the eyes, with its points
      // standing up between them and a stone in the middle, so it never covers
      // the eyes.
      d.fillStyle(gold, 1);
      d.fillRoundedRect(head.x - u(7), u(19.2) + by, u(14), u(3.8), u(1.6));
      for (let i = 0; i < 3; i++) {
        const x = head.x - u(4.4) + i * u(4.4);
        d.fillTriangle(x - u(2), u(19.6) + by, x + u(2), u(19.6) + by, x, u(16) + by);
      }
      d.fillStyle(0xfff4c0, 1);
      d.fillCircle(head.x, u(21.1) + by, u(1.3));
    }
  }
  // The boss's own crown, and the embers or motes drifting round it: laid over
  // the body and below the eyes so the headpiece and the charged air read at a
  // glance without ever covering the face.
  if (boss) {
    if (boss.crown) drawBossCrown(d, boss.crown, k, head.x, by);
    drawBossMotes(d, boss, k, origin.x, snout);
  }

  // The big cartoon eyes, bulging on the upper sides of the head and set a
  // little back from the tip of the snout, so the snout leads and the eyes are
  // the star of the frog: an iris in a dark rim, caught with a crisp highlight,
  // with the pupil turned forward along the aim, so the frog reads as looking
  // where it is going and the lash leaves from between them. The iris is the
  // frog's own colour — gold for the player's frog and the rivals, red for the
  // bullfrog — so the same frog is drawn in either, and every pupil it wears
  // keeps its own shape.
  const iris = pal.eye || FROG_EYE;
  const irisLit = pal.eyeLit || FROG_EYE_LIT;
  // A legendary skin's eyes can glow: a soft aura round each eye, so the frog
  // stands out as something rare at a glance.
  const aura = pal.eyeAura;
  for (const x of [head.x - u(FROG_EYE_SIDE), head.x + u(FROG_EYE_SIDE)]) {
    const ey = (v) => v + by;
    if (aura) {
      d.fillStyle(aura, 0.16);
      d.fillCircle(x, ey(10.5), u(11.2));
      d.fillStyle(aura, 0.24);
      d.fillCircle(x, ey(10.5), u(9));
    }
    // A blink closes the very eye the morph wears, in the same place and under
    // its own glow: the dark rim stays, the lid fills with the frog's light and
    // the closed seam curves across it. The open frames stay as they were, so
    // every morph keeps its own eyes the rest of the time.
    if (blink) {
      d.fillStyle(dark, 0.9);
      d.fillCircle(x, ey(10.5), u(7.2));
      d.fillStyle(pal.light, 1);
      d.fillCircle(x, ey(10.5), u(5.8));
      d.fillStyle(pal.body, 0.5);
      d.fillCircle(x, ey(9.4), u(4.6));
      d.lineStyle(u(1.5), dark, 0.95);
      const seam = [];
      for (let i = 0; i <= 6; i++) {
        const a = Math.PI * (0.16 + (i / 6) * 0.68);
        seam.push({ x: x + Math.cos(a) * u(4.2), y: ey(10.5) + Math.sin(a) * u(3.4) });
      }
      d.strokePoints(seam, false);
      continue;
    }
    d.fillStyle(dark, 0.9);
    d.fillCircle(x, ey(10.5), u(7.2));
    d.fillStyle(iris, 1);
    d.fillCircle(x, ey(10.5), u(5.8));
    d.fillStyle(irisLit, 0.9);
    d.fillCircle(x - u(0.4), ey(9.4), u(3.7));
    d.fillStyle(warm, 0.55);
    d.fillCircle(x + u(1.6), ey(12), u(2.2));
    // The pupil: a frog's own is a horizontal oval, a dragon's is slit to a
    // needle, a robot's a ring, a deity's a star, and an alien's is simply
    // too big. Each one is turned forward along the aim.
    const pupil = pal.pupil || 'round';
    if (pupil === 'slit') {
      d.fillStyle(0x0b0f08, 1);
      d.fillEllipse(x, ey(10.5), u(1.7), u(7.8));
      d.fillStyle(0xfffbe8, 0.9);
      d.fillCircle(x - u(1.5), ey(8.2), u(1.05));
    } else if (pupil === 'star') {
      d.fillStyle(0x0b0f08, 1);
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
        d.fillTriangle(
          x,
          ey(10.5),
          x + Math.cos(a) * u(5),
          ey(10.5) + Math.sin(a) * u(5),
          x + Math.cos(a + 1.26) * u(1.6),
          ey(10.5) + Math.sin(a + 1.26) * u(1.6)
        );
      }
      d.fillStyle(0xfffbe8, 0.9);
      d.fillCircle(x - u(0.8), ey(8.6), u(0.95));
    } else if (pupil === 'ring') {
      d.fillStyle(0x0b0f08, 1);
      d.fillCircle(x, ey(10.5), u(4.2));
      d.fillStyle(irisLit, 0.85);
      d.fillCircle(x, ey(10.5), u(1.9));
      d.fillStyle(0xfffbe8, 0.9);
      d.fillCircle(x - u(2.6), ey(8), u(1.05));
    } else if (pupil === 'wide') {
      d.fillStyle(0x06080a, 1);
      d.fillEllipse(x, ey(11), u(8), u(7.6));
      d.fillStyle(0xffffff, 0.85);
      d.fillCircle(x - u(2.4), ey(9), u(1.5));
    } else {
      // The default round pupil is a horizontal frog oval, with the crisp
      // catchlight on its upper-left.
      d.fillStyle(0x0b0f08, 1);
      d.fillEllipse(x, ey(10.3), u(4.2), u(3));
      d.fillStyle(0xfffbe8, 0.9);
      d.fillCircle(x - u(1.1), ey(9.5), u(1));
    }
    // A subtle thin rim over the top of the eye, so it reads as a frog's eye
    // while the iris and its pupil stay clear under it.
    const lid = [];
    for (let i = 0; i <= 7; i++) {
      const a = Math.PI * (1.12 + (i / 7) * 0.76);
      lid.push({ x: x + Math.cos(a) * u(7.1), y: ey(10.5) + Math.sin(a) * u(7.1) });
    }
    for (let i = 7; i >= 0; i--) {
      const a = Math.PI * (1.12 + (i / 7) * 0.76);
      lid.push({ x: x + Math.cos(a) * u(5.6), y: ey(10.5) + Math.sin(a) * u(5.6) });
    }
    d.fillStyle(dark, 0.45);
    d.fillPoints(lid, true);
  }

  // A see-through morph is only laid down at that alpha for its own bake: the
  // canvas's alpha is put back once the whole frog — extras, markings and eyes
  // — is drawn, and the graphics keeps its own until the texture is made.
  d.globalAlpha = 1;
}

// The soft pulse of the frog's throat under the front chin while it breathes
// in, drawn over the frog at the middle of its body: `x`, `y` is that middle,
// `angle` the way it faces and `unit` how many pixels one draw unit is at its
// size. It stays strictly between the big eyes and behind the snout tip, so it
// never covers either, and it wears the frog's own light. A see-through morph's
// pulse is as faint as the frog it belongs to.
export function drawThroatPulse(g, pal, x, y, angle, unit, inhale) {
  const k = Math.max(0, Math.min(1, inhale));
  const fwdX = Math.cos(angle);
  const fwdY = Math.sin(angle);
  const light = pal && pal.light !== undefined ? pal.light : 0xd8e07a;
  const vis = pal && pal.alpha !== undefined ? pal.alpha : 1;
  const front = 20.2;
  const ring = (rx, ry, alpha) => {
    const pts = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const f = front + Math.cos(a) * ry;
      const side = Math.sin(a) * rx;
      pts.push({
        x: x + (fwdX * f - fwdY * side) * unit,
        y: y + (fwdY * f + fwdX * side) * unit
      });
    }
    g.fillStyle(light, alpha * vis);
    g.fillPoints(pts, true);
  };
  ring(1.2 + 0.4 * k, 1.7 + 0.5 * k, 0.1 + 0.14 * k);
  ring(0.7 + 0.25 * k, 1.0 + 0.3 * k, 0.08 + 0.1 * k);
}

// A snake from above, head to the right, its long body waving. `phase` shifts the
// wave so the frames read as a slither, and `pal` gives it its colours. The long
// body, the bands down it and the brow ridges over its eyes read as a snake.
// A snake from above, head to the right, its long body waving. `phase` shifts
// the wave so the frames read as a slither, `pal` gives it its colours and
// `tongue` is how far its forked tongue is flicked out. The thick body, the
// bands along it, the brow ridges over its eyes and the lit scales down its
// back read as a snake.
function drawSnake(d, phase, pal, tongue = 0) {
  const n = 30;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push({ x: 6 + t * 76, y: 17 + Math.sin(t * Math.PI * 2.5 + phase) * 5.6, t });
  }
  // Thick through the middle, thin at the tail and at the neck.
  const width = (t) => 1.5 + Math.sin(t * Math.PI * 0.94) * 4.8;
  // The dark outline rings the whole snake, a little wider than its body.
  d.fillStyle(pal.dark, 1);
  for (const p of pts) d.fillCircle(p.x, p.y, width(p.t) + 1.6);
  // Its body, banded dark and light down its length, and shaded under its sides.
  for (const p of pts) {
    d.fillStyle(Math.floor((p.x - 6) / 9) % 2 ? pal.band : pal.body, 1);
    d.fillCircle(p.x, p.y, width(p.t));
  }
  d.fillStyle(pal.dark, 0.22);
  for (const p of pts) d.fillCircle(p.x, p.y + width(p.t) * 0.5, width(p.t) * 0.55);
  // A lit ridge of scales down its back, and darker blotches either side of it.
  d.fillStyle(pal.light, 0.42);
  for (const p of pts) d.fillCircle(p.x, p.y - width(p.t) * 0.42, 1.5);
  d.fillStyle(pal.band, 0.65);
  for (let i = 3; i < pts.length - 4; i += 5) {
    const p = pts[i];
    d.fillEllipse(p.x, p.y + width(p.t) * 0.28, 4, 2.4);
  }
  // The head, wider than the neck, its brow ridges, eyes and nostrils.
  const h = pts[pts.length - 1];
  const hx = h.x + 6;
  const hy = h.y;
  d.fillStyle(pal.dark, 1);
  d.fillEllipse(hx, hy, 19, 14.5);
  d.fillStyle(pal.head, 1);
  d.fillEllipse(hx, hy, 17, 12.5);
  d.fillStyle(pal.head, 1);
  d.fillEllipse(hx - 1, hy - 4.4, 9, 5);
  d.fillEllipse(hx - 1, hy + 4.4, 9, 5);
  // The eyes, with a slit pupil and a glint, under the ridge.
  for (const ey of [hy - 4.4, hy + 4.4]) {
    d.fillStyle(pal.eye, 1);
    d.fillCircle(hx + 1.5, ey, 2.5);
    d.fillStyle(0x0a0d06, 1);
    d.fillEllipse(hx + 1.5, ey, 0.9, 3.1);
    d.fillStyle(0xffffff, 0.8);
    d.fillCircle(hx + 0.8, ey - 1.1, 0.8);
  }
  // The nostrils near the tip of its snout.
  d.fillStyle(pal.dark, 0.9);
  d.fillCircle(hx + 7, hy - 2, 0.9);
  d.fillCircle(hx + 7, hy + 2, 0.9);
  // Its tongue, flicked out and forked at the tip.
  if (tongue > 0) {
    const tx = hx + 8 + tongue;
    d.lineStyle(1.2, 0xc84a5a, 1);
    d.lineBetween(hx + 8, hy, tx - 2.4, hy);
    d.lineBetween(tx - 2.4, hy, tx, hy - 2.4);
    d.lineBetween(tx - 2.4, hy, tx, hy + 2.4);
  }
}

// The gator's working frame: its centreline sits at y = 68 in a 320 × 136
// sprite canvas, the snout points right, and the animal runs from x = 6 to
// x = 317.5 (about 154 px from the middle to the nib of the snout, which on
// screen at the gator's 0.62 scale is ~96 px — where a bite lands).
const GATOR_CY = 68;
const GATOR_FRAME_W = 320;
const GATOR_FRAME_H = 136;

// Half-width of the body at station x, read off the profile. Outside the
// profile it is 0 at the tip of the tail and the front of the snout.
function gatorHalf(prof, x) {
  for (let i = 1; i < prof.length; i++) {
    if (x <= prof[i][0]) {
      const [x0, h0] = prof[i - 1];
      const [x1, h1] = prof[i];
      return h0 + ((h1 - h0) * (x - x0)) / (x1 - x0);
    }
  }
  return 0;
}

// The whole animal as one closed polygon: top edge from the tip of the tail to
// the nostril pad, then the bottom edge back. `bend(x)` displaces the tail
// sideways as it swims, zero at the hips, so the head and trunk never move and
// the join at the hips never opens.
function gatorOutline(prof, bend) {
  const pts = [];
  for (const [x, h] of prof) pts.push([x, GATOR_CY - h + bend(x), true]);
  for (let i = prof.length - 1; i >= 0; i--) {
    const [x, h] = prof[i];
    pts.push([x, GATOR_CY + h + bend(x), false]);
  }
  return pts;
}

// A horizontal dashed line: the scute rows of the trunk. Each dash is an
// ellipse lying along the body, so a row simply stops where the body narrows
// under it and never pokes past the outline.
function gatorDashRow(d, prof, y, x0, x1, dash, gap, th, col, alpha) {
  d.fillStyle(col, alpha);
  for (let x = x0; x <= x1; x += dash + gap) {
    const h = gatorHalf(prof, x);
    const h2 = gatorHalf(prof, x + dash);
    const far = Math.max(Math.abs(y - GATOR_CY), Math.abs(2 * GATOR_CY - y - GATOR_CY));
    if (h < far + th * 0.5 || h2 < far + th * 0.5) continue;
    d.fillEllipse(x + dash / 2, y, dash + 0.8, th);
  }
}

// A limb's centreline: from `a` through the bend `b` to `c`, with the elbow
// rounded off by `r` so the limb bends like a muscle rather than a hinge.
function gatorLimbPath(a, b, c, r) {
  const pts = [a];
  const v1 = [b[0] - a[0], b[1] - a[1]];
  const v2 = [c[0] - b[0], c[1] - b[1]];
  const l1 = Math.hypot(v1[0], v1[1]) || 1;
  const l2 = Math.hypot(v2[0], v2[1]) || 1;
  const rr = Math.min(r, l1 * 0.45, l2 * 0.45);
  const p1 = [b[0] - (v1[0] / l1) * rr, b[1] - (v1[1] / l1) * rr];
  const p2 = [b[0] + (v2[0] / l2) * rr, b[1] + (v2[1] / l2) * rr];
  const n = 8;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    pts.push([
      u * u * p1[0] + 2 * u * t * b[0] + t * t * p2[0],
      u * u * p1[1] + 2 * u * t * b[1] + t * t * p2[1]
    ]);
  }
  pts.push(c);
  return pts;
}

// A limb drawn as one tapered, rounded shape: thick at the shoulder, slim at
// the wrist, outlined once in the dark hide and filled in the flank colour,
// so nothing is drawn as two straight strokes joined at a corner.
function gatorLimb(d, pts, wRoot, wTip, fill, dark, edge = 3.4, highlight = 0.22, light = 0) {
  const n = pts.length;
  // the normal at each point along the centerline
  const left = [];
  const right = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[Math.min(n - 1, i + 1)];
    let dx = p1[0] - p0[0];
    let dy = p1[1] - p0[1];
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    const t = i / (n - 1);
    const w = (wRoot + (wTip - wRoot) * t) / 2;
    left.push([pts[i][0] - dy * w, pts[i][1] + dx * w]);
    right.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
  }
  const poly = (grow) => {
    const a = [];
    for (let i = 0; i < n; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[Math.min(n - 1, i + 1)];
      let dx = p1[0] - p0[0];
      let dy = p1[1] - p0[1];
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;
      const t = i / (n - 1);
      const w = (wRoot + (wTip - wRoot) * t) / 2 + grow;
      a.push([pts[i][0] - dy * w, pts[i][1] + dx * w]);
    }
    for (let i = n - 1; i >= 0; i--) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[Math.min(n - 1, i + 1)];
      let dx = p1[0] - p0[0];
      let dy = p1[1] - p0[1];
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;
      const t = i / (n - 1);
      const w = (wRoot + (wTip - wRoot) * t) / 2 + grow;
      a.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
    }
    return a.map(([x, y]) => ({ x, y }));
  };
  // the rounded ends: circles at the shoulder and the wrist so the caps are
  // soft and the outline never shows a squared-off end
  d.fillStyle(dark, 1);
  d.fillPoints(poly(edge), true);
  d.fillCircle(pts[0][0], pts[0][1], wRoot / 2 + edge);
  d.fillCircle(pts[n - 1][0], pts[n - 1][1], wTip / 2 + edge);
  d.fillStyle(fill, 1);
  d.fillPoints(poly(0), true);
  d.fillCircle(pts[0][0], pts[0][1], wRoot / 2);
  d.fillCircle(pts[n - 1][0], pts[n - 1][1], wTip / 2);
  if (highlight > 0) {
    // a soft lit ridge along the top of the limb
    d.lineStyle(Math.max(1.4, wRoot * 0.18), light, highlight);
    const hi = pts.map(([x, y]) => ({ x: x - 1.2, y: y - Math.max(1, wRoot * 0.14) }));
    d.strokePoints(hi, false);
  }
}

// One crocodile frame, seen straight from above, snout to the right. `pose`:
// `swim` 0..7 (the tail wave and the paddling legs), `rest` 0..3 (a dozing
// loop), `bite` 0 closed / 1 the mouth open (`amount` 0..1) / 2 the snap. The
// three looks share this drawing and differ in their palette and plates:
// `pal.plates` lays the old log's armour down the back and out along the tail,
// shrinking plate by plate. Every mark is kept inside the outline by measuring
// against the profile's half-width at its station.
function drawGatorPro(d, pal, pose = {}) {
  const prof = pal.slim ? GATOR_PROFILE_SLIM : GATOR_PROFILE;
  const cy = GATOR_CY;
  // The tail's wave: `swim` is a phase around the eight-frame beat, and the
  // tail bends with the square of its distance from the hips, so the tail base
  // flows into the trunk and only the tip scribes a real arc. On top of that
  // the whole animal swings a few degrees about the hips: the head and trunk
  // sweep one way while the tail sweeps the other, the S-bend a crocodile makes
  // seen from above. Zero movement when resting.
  const phase = (pose.swim || 0) / 8 * Math.PI * 2;
  const rest = pose.rest !== undefined;
  const fast = !!pose.fast;
  const amp = rest ? 2 : fast ? 17 : 10;
  const yawAmp = rest ? 0.008 : fast ? 0.08 : 0.05;
  // While the mouth opens the gator stays planted: no whole-body swing, so
  // only the upper head moves. The snap keeps its slight lean.
  const yaw =
    pose.bite === 1
      ? 0
      : yawAmp * Math.sin(phase + 0.4) + (pose.bite === 2 ? 0.018 : 0);
  const bend = (x) => {
    if (x >= 132) return 0;
    const t = (132 - x) / 126;
    return amp * t * t * Math.sin(phase - 4.9 * t);
  };
  const outline = gatorOutline(prof, bend);
  const points = (pts) => pts.map(([x, y]) => ({ x, y }));

  d.save();
  d.rotateCanvas(yaw, 160, cy);

  // No cast shadow: it is swimming, not walking, so it sits in the water
  // rather than over it — any shadow here just reads as a smudge beside it.
  const body = points(outline);
  // Legs under the body (elbow out and back, hand forward).
  gatorLegs(d, pal, pose);

  // The body, filled in its back colour, then everything painted into it,
  // then the one rim stroked over the lot so nothing crosses a join.
  d.fillStyle(pal.back, 1);
  d.fillPoints(body, true);
  gatorMarkings(d, pal, prof, bend, pose);
  // Throat for the reed runner: a pale wash where the neck meets the skull.
  if (pal.throat) {
    d.fillStyle(pal.throat, 0.5);
    d.fillEllipse(249, cy, 22, 32);
  }
  // The head's eyes (and the nostril pad, while the mouth stays shut) go on
  // before the rim, so the rim runs over them the way it runs over the body.
  gatorFace(d, pal, bend);
  if (pose.bite === 1) {
    // The mouth opens under the rim: only the upper head lifts, the lower jaw
    // and body stay planted, and the rim stays crisp over the floor's edge.
    // The nostril dots ride back with the upper head, after the rim.
    const amount = pose.amount === undefined ? 1 : pose.amount;
    gatorOpen(d, pal, prof, bend, amount);
    d.lineStyle(5, pal.dark, 1);
    d.strokePoints(body, true);
    const a = Math.max(0, Math.min(1, amount));
    const tip = prof[prof.length - 1][0];
    const xbFull = pal.slim ? 287.5 : 286;
    const xb = tip - (tip - xbFull) * a;
    gatorNose(d, pal, xb + 1.6 * a - (pal.slim ? 4.5 : 5), true);
  } else {
    gatorNose(d, pal, pal.slim ? 313 : 309.5, false);
    d.lineStyle(5, pal.dark, 1);
    d.strokePoints(body, true);
    // Headlift poses: the snap.
    if (pose.bite === 2) {
      gatorSnapFlash(d);
    }
    // The closed mouth line and the teeth along it: two lines of six teeth on
    // the edges of the snout, outside the outline. The snout narrows toward
    // the pad, so each tooth is placed against the profile at its own station.
    drawingTeeth(d, pal, prof, bend);
  }
  d.restore();
}

// The four legs: bent like a real crocodile's and drawn as rounded, tapering
// limbs — thick at the shoulder, narrow at the wrist, outlined once and filled
// in the flank colour, with the elbow rounded off rather than hinged, so they
// read as one soft shape instead of blocks. Drawn under the body so the trunk
// covers their roots. `pose.swim` swings them in diagonal pairs (front-left
// with hind-right, then the other two) with the elbow flexing as it paddles;
// `pose.fast` swings them harder; `pose.rest` folds them in a touch.
function gatorLegs(d, pal, pose) {
  const cy = GATOR_CY;
  const slim = pal.slim;
  const side = pal.flank;
  const dark = pal.dark;
  const claw = pal.jaw;
  const light = pal.light;
  const swimming = pose.swim !== undefined;
  const fast = !!pose.fast;
  const phase = swimming ? (pose.swim / 8) * Math.PI * 2 : 0;
  const amp = fast ? 15 : swimming ? 9.5 : 0;
  // the legs stay planted while the mouth opens; the snap braces them a touch
  const brace = pose.bite === 2 ? 0.55 : 0;
  // diagonal pairing: front-left and hind-right move together
  const swingOf = (front, s) => {
    let sw = swimming ? Math.sin(phase) * (front ? s : -s) * amp : 0;
    if (brace) sw += (front ? -s : s) * 7 * brace;
    return sw;
  };
  // the elbow flexes a little with the stroke, bending the limb out and in
  const flexOf = (front, s) => {
    if (!swimming) return 0;
    return Math.cos(phase) * (front ? s : -s) * (fast ? 4.5 : 3);
  };
  const front = (s) => ({
    root: [228, cy + s * 17],
    elbow: [215, cy + s * 36],
    hand: [226, cy + s * 45],
    fw: 8 * (slim ? 0.9 : 1), fh: 5.2 * (slim ? 0.9 : 1),
    rot: s * 30,
    wRoot: 15 * (slim ? 0.88 : 1),
    wTip: 9 * (slim ? 0.88 : 1)
  });
  const hind = (s) => ({
    root: [152, cy + s * 22],
    elbow: [166, cy + s * 41],
    hand: [144, cy + s * 48],
    fw: 10.5, fh: 6.2,
    rot: s * 22,
    wRoot: 17,
    wTip: 10
  });
  const draw = (leg, s, frontLeg) => {
    const sw = swingOf(frontLeg, s);
    const fx = flexOf(frontLeg, s);
    d.save();
    d.translateCanvas(leg.root[0], leg.root[1]);
    d.rotateCanvas((sw * Math.PI) / 180);
    d.translateCanvas(-leg.root[0], -leg.root[1]);
    // the elbow swings out and in a little along the stroke
    const ex = leg.elbow[0] - fx * 0.4;
    const ey = leg.elbow[1] + s * fx * 0.6;
    // one rounded limb from the shoulder through the elbow to the wrist,
    // thick at the root and narrow at the hand
    gatorLimb(
      d,
      gatorLimbPath(leg.root, [ex, ey], leg.hand, 9),
      leg.wRoot,
      leg.wTip,
      side,
      dark,
      3,
      0.24,
      light
    );
    // the foot, turned along the limb, with its four claws
    d.save();
    d.translateCanvas(leg.hand[0], leg.hand[1]);
    d.rotateCanvas((leg.rot * Math.PI) / 180);
    d.fillStyle(dark, 1);
    d.fillEllipse(0, 0, leg.fw * 2 + 5, leg.fh * 2 + 5);
    d.fillStyle(side, 1);
    d.fillEllipse(0, 0, leg.fw * 2, leg.fh * 2);
    d.fillStyle(light, 0.16);
    d.fillEllipse(-leg.fw * 0.2, -leg.fh * 0.28, leg.fw * 1.3, leg.fh * 0.9);
    d.lineStyle(2, claw, 0.95);
    const dir = frontLeg ? 1 : -1;
    for (let i = -1.5; i <= 1.5; i++) {
      const y0 = i * 2.5;
      const y1 = i * 3.4;
      const x0 = dir * (leg.fw * 0.75);
      const x1 = dir * (leg.fw * 1.55);
      d.lineBetween(x0, y0, x1, y1);
    }
    d.restore();
    d.restore();
  };
  draw(hind(-1), -1, false);
  draw(hind(1), 1, false);
  draw(front(-1), -1, true);
  draw(front(1), 1, true);
}

// Everything inside the outline: the tail's keel widening out of the back, the
// flank shading, the scute dashes or the old log's plates, and the keel's own
// scutes shrinking toward the tip.
function gatorMarkings(d, pal, prof, bend, pose) {
  const cy = GATOR_CY;
  const plates = pal.plates;
  // 1) the tail's keel, one shape growing from the tip into the back
  d.fillStyle(pal.keel, plates ? 0.7 : 0.72);
  const keelPts = [];
  const keelW = (x) => {
    const t = Math.max(0, Math.min(1, (x - 8) / 146));
    return 2.2 + t * 9.6;
  };
  for (let x = 10; x <= 156; x += 6) {
    keelPts.push([x, cy - keelW(x) + bend(x)]);
  }
  for (let x = 156; x >= 10; x -= 6) {
    keelPts.push([x, cy + keelW(x) + bend(x)]);
  }
  d.fillPoints(keelPts.map(([x, y]) => ({ x, y })), true);

  // 2) the body's roundness: shaded lower flank, lit upper back, pale belly
  // line. Each is a band that follows the outline's own half-width at every
  // station, so nothing spills outside the silhouette onto the water.
  const band = (kTop, kBot) => {
    const top = [];
    const bot = [];
    for (const [x, h] of prof) {
      top.push([x, cy + kTop * h + bend(x)]);
      bot.push([x, cy + kBot * h + bend(x)]);
    }
    return top.concat(bot.reverse()).map(([x, y]) => ({ x, y }));
  };
  d.fillStyle(pal.flank, plates ? 0.82 : 0.85);
  d.fillPoints(band(0.28, 1), true);
  d.fillStyle(pal.light, plates ? 0.22 : 0.26);
  d.fillPoints(band(-0.92, -0.42), true);
  d.fillStyle(pal.jaw, plates ? 0.26 : 0.3);
  d.fillPoints(band(0.84, 1), true);
  // 3) the tail's sides are left plain: no ridge strokes along them, so the
  // taper reads as one clean surface with only its keel and scutes down the
  // middle.

  // 4) scute dashes or armour plates
  if (!plates) {
    // staggered dashed rows, the spine row heavier, each row dying out where
    // the body narrows under it
    gatorDashRow(d, prof, cy, 152, 234, 7.4, 6.2, 3.6, pal.scute, 0.92);
    gatorDashRow(d, prof, cy - 9.2, 148, 230, 5.8, 7, 2.9, pal.scute, 0.66);
    gatorDashRow(d, prof, cy + 9.2, 148, 230, 5.8, 7, 2.9, pal.scute, 0.66);
    gatorDashRow(d, prof, cy - 18.5, 148, 228, 5.4, 7.4, 2.7, pal.scute, 0.66);
    gatorDashRow(d, prof, cy + 18.5, 148, 228, 5.4, 7.4, 2.7, pal.scute, 0.66);
    gatorDashRow(d, prof, cy - 26, 154, 218, 4.8, 7.8, 2.4, pal.scute, 0.66);
    gatorDashRow(d, prof, cy + 26, 154, 218, 4.8, 7.8, 2.4, pal.scute, 0.66);
    // the keel's own scutes down the tail, shrinking toward the tip
    d.fillStyle(pal.scute, 0.85);
    for (let i = 0; i < 8; i++) {
      const f = i / 7;
      const x = 28 + f * 126;
      const rx = 3.8 + f * 0.9;
      const ry = 1.9 + f * 2.1;
      d.fillEllipse(x, cy + bend(x), rx * 2, ry * 2);
    }
  } else {
    // the old log's armour: a spine row, two side rows, and the plates
    // marching out along the tail and shrinking plate by plate
    d.lineStyle(1.8, pal.dark, 1);
    const plate = (x, y, w, h, r) => {
      d.fillStyle(pal.scute, 1);
      d.fillRoundedRect(x, y - h / 2, w, h, r);
      d.strokeRoundedRect(x, y - h / 2, w, h, r);
    };
    for (const [x, w, r] of [
      [148, 14, 3.8], [164.5, 14, 3.8], [181, 14, 3.8], [197.5, 14, 3.8],
      [214, 14, 3.6], [229.5, 11.4, 3]
    ]) plate(x, cy, w, 17, r);
    for (const side of [-1, 1]) {
      for (const x of [150, 165, 180, 195, 210]) plate(x, cy + side * 23.6, 12, 9.2, 3);
      for (const x of [158, 173, 188, 203]) plate(x, cy + side * 31.4, 11, 7.4, 2.6);
    }
    // tail plates from the hips out, each smaller and rounder than the last
    for (const [x, y, w, h, r] of [
      [134, 0, 11.6, 14.6, 6.2], [121, 0.7, 10.4, 11.6, 5.4], [108, 1.6, 9.2, 9.4, 4.4],
      [95, 2.4, 8.2, 7.4, 3.5], [82, 3.1, 7.2, 5.8, 2.8], [69, 3.7, 6.4, 4.6, 2.2],
      [56, 4.2, 5.2, 3.2, 1.6], [44, 4.7, 4.4, 2.4, 1.1], [33, 5, 3.5, 1.6, 0.8]
    ]) {
      d.save();
      d.translateCanvas(0, bend(x));
      plate(x, cy + y, w, h, r);
      d.restore();
    }
    // lit top edge on the spine row
    d.fillStyle(pal.edge, 0.5);
    for (const [x, y] of [
      [150.9, cy - 5.2], [167.4, cy - 5.7], [183.9, cy - 5.7], [200.4, cy - 5.7],
      [216.9, cy - 5.2], [231.8, cy - 4]
    ]) d.fillRoundedRect(x, y, 6.6, 2.6, 1.3);
  }

  // 5) the flank's fine scales for the plain looks
  if (!plates) {
    d.fillStyle(pal.scute, 0.22);
    for (let i = 0; i < 12; i++) {
      d.fillCircle(160 + i * 5.5, cy + (i % 2 ? 24 : -24), 1.3);
    }
  }
}

// Eyes and brows. The eyes are two small gold bumps at the back corners of the
// skull — a slit pupil under a dark rim, with the glint kept bright so a
// hunting gator shows as two small gold points at night. They stay planted
// while the mouth opens.
function gatorFace(d, pal, _) {
  const cy = GATOR_CY;
  const ex = pal.slim ? 257 : 258;
  const ey = pal.slim ? 17 : 19;
  const r = pal.slim ? 6.4 : 7.4;
  for (const s of [-1, 1]) {
    const y = cy + s * ey;
    // the brow arc above each eye, dark on the skin
    d.lineStyle(2.2, pal.dark, 0.85);
    const bx = ex - 10;
    d.lineBetween(bx, y - s * 4.8, bx + 4.4, y - s * 4.3);
    d.lineBetween(bx + 4.4, y - s * 4.3, bx + 9, y - s * 3.2);
    if (pal.brow) {
      d.fillStyle(pal.dark, 1);
      d.fillEllipse(ex - 1, y - s * 5.8, 22, 7.6);
    }
    d.fillStyle(pal.dark, 1);
    d.fillCircle(ex, y, r);
    d.fillStyle(pal.eye, 1);
    d.fillCircle(ex, y, r * 0.61);
    d.fillStyle(0x0b1006, 1);
    d.fillEllipse(ex, y, r * 0.2, r * 0.46);
    d.fillStyle(0xfff08a, 1);
    d.fillCircle(ex - r * 0.22, y - s * r * 0.25, r * 0.17);
  }
}

// The nostril pad at the very tip of the snout, or — when the mouth is open and
// the upper head has lifted back — just its two dark dots, riding on the green
// behind the mouth.
function gatorNose(d, pal, nx, dotsOnly) {
  const cy = GATOR_CY;
  if (!dotsOnly) {
    d.fillStyle(pal.back, 1);
    d.fillEllipse(nx, cy, 10.6, 13.2);
    d.lineStyle(1.8, pal.dark, 1);
    d.strokeEllipse(nx, cy, 10.6, 13.2);
  }
  d.fillStyle(pal.dark, 0.95);
  d.fillCircle(nx + 1.2, cy - 2.8, 1.4);
  d.fillCircle(nx + 1.2, cy + 2.8, 1.4);
}

// The closed mouth: a pale line along each side of the snout, two thirds of
// the way out, and six teeth pointing out past it (the fourth from the front
// the big one on the old log).
function drawingTeeth(d, pal, prof, bend) {
  const cy = GATOR_CY;
  const slim = pal.slim;
  // the mouth line follows the snout's edge, 1.3 px inside it
  for (const s of [-1, 1]) {
    d.lineStyle(1.7, pal.jaw, 0.92);
    const pts = [];
    const x0 = 268, x1 = slim ? 309 : 309;
    for (let x = x0; x <= x1; x += 2) {
      pts.push({ x, y: cy + s * (gatorHalf(prof, x) - 1.4) });
    }
    d.strokePoints(pts, false);
    // six teeth a side, standing out from the line into the water
    for (let i = 0; i < 6; i++) {
      const tx = x0 + 2.6 + i * 6.4;
      const ty = cy + s * (gatorHalf(prof, tx) - 1.4);
      const big = i === 3 && pal.brow;
      const w = big ? 7.2 : 6;
      const h = big ? 9.4 : 6;
      d.fillStyle(pal.tooth, 1);
      d.fillTriangle(tx, ty, tx + w, ty + s * 0.4, tx + w * 0.5, ty + s * h);
    }
  }
}

// The mouth opened, top-down: the lower jaw and body stay planted and only the
// upper head lifts, so the mouth is the front of the snout, inside its green
// rim, opening from the tip back. `amount` runs 0 (closed) to 1 (the full
// hold). The floor, tongue, lip shadow and lower tooth rows all stay inside the
// snout, and the nostril dots (drawn by the caller, after the rim) slide back
// with the upper head.
function gatorOpen(d, pal, prof, bend, amount) {
  const cy = GATOR_CY;
  const tip = prof[prof.length - 1][0];
  const a = Math.max(0, Math.min(1, amount));
  // Where the back edge of the mouth sits: at the tip for a closed jaw, and a
  // little forward of the head's midpoint for the full hold.
  const xbFull = pal.slim ? 287.5 : 286;
  const xb = tip - (tip - xbFull) * a;
  const front = tip - 0.6;
  const bulge = 1.6 * a;
  // the floor stays inside the snout's outline, leaving the green rim
  const inset = (x) => 2.9 + 1.6 * Math.max(0, Math.min(1, (tip - x) / 12));
  const innerHalf = (x) => Math.max(0, gatorHalf(prof, x) - inset(x));
  const hb = innerHalf(xb);
  if (hb < 0.6) return;
  // the upper head's rounded front: the back edge of the mouth bulges forward
  // in the middle and comes back to the rim at the sides
  const backX = (u) => xb + bulge * (1 - u * u);
  const steps = Math.max(3, Math.ceil((front - xb) / 1.5));
  const pts = [];
  const point = (x, y) => pts.push({ x, y });
  let i, x, u;

  // 1) the mouth floor: inside the snout, the back edge curved, round at the nib
  point(backX(-1), cy - hb);
  for (i = 1; i <= steps; i++) {
    x = xb + (front - xb) * (i / steps);
    point(x, cy - innerHalf(x));
  }
  point(tip - 0.3, cy - 0.3);
  point(tip - 0.15, cy);
  point(tip - 0.3, cy + 0.3);
  point(front, cy + innerHalf(front));
  for (i = steps; i >= 1; i--) {
    x = xb + (front - xb) * (i / steps);
    point(x, cy + innerHalf(x));
  }
  point(backX(1), cy + hb);
  for (i = 0; i <= 10; i++) {
    u = 1 - 2 * i / 10;
    point(backX(u), cy + hb * u);
  }
  d.fillStyle(pal.mouth, 1);
  d.fillPoints(pts, true);

  // 2) the tongue: a leaf rising from the back edge, fading in as it opens
  const ta = Math.max(0, Math.min(1, (a - 0.45) / 0.35));
  if (ta > 0.01) {
    const xs = xb + bulge + 0.6;
    const len = (front - xs) * 0.62;
    const wb = Math.min(innerHalf(xs + 1) * 0.5, 5.6);
    if (len > 2 && wb > 0.6) {
      const tongue = [{ x: xs, y: cy - wb }];
      for (i = 1; i <= 14; i++) {
        const f = i / 14;
        tongue.push({ x: xs + len * f, y: cy - wb * Math.pow(1 - f, 0.85) });
      }
      for (i = 13; i >= 0; i--) {
        const f = i / 14;
        tongue.push({ x: xs + len * f, y: cy + wb * Math.pow(1 - f, 0.85) });
      }
      d.fillStyle(0x4e171d, 0.9 * ta);
      d.fillPoints(tongue, true);
      d.fillStyle(0xa04a52, 0.45 * ta);
      d.fillEllipse(xs + len * 0.36, cy, len * 0.52, wb * 0.72);
    }
  }

  // 3) the lip shadow inside the back edge, then its dark lip line
  const shadow = [];
  for (i = 0; i <= 10; i++) {
    u = -1 + 2 * i / 10;
    shadow.push({ x: backX(u), y: cy + hb * u });
  }
  for (i = 10; i >= 0; i--) {
    u = -1 + 2 * i / 10;
    shadow.push({ x: backX(u) + 2.4, y: cy + hb * u });
  }
  d.fillStyle(pal.dark, 0.3);
  d.fillPoints(shadow, true);
  const lip = [];
  for (i = 0; i <= 10; i++) {
    u = -1 + 2 * i / 10;
    lip.push({ x: backX(u), y: cy + hb * u });
  }
  d.lineStyle(1.8, pal.dark, 0.85);
  d.strokePoints(lip, false);

  // 4) the lower teeth: fixed to the planted lower jaw, so the ones at the
  // front are revealed as the mouth opens and the rest are still hidden
  const TX = [290.6, 294.6, 298.6, 302.6, 306.6, 310.2];
  const TL = [4.2, 4.6, 5.0, 5.4, 5.8, 6.0];
  const TW = [3.6, 3.8, 4.0, 4.2, 4.4, 4.6];
  d.fillStyle(pal.tooth, 1);
  for (const s of [-1, 1]) {
    for (i = 0; i < TX.length; i++) {
      const tx = TX[i];
      if (tx < xb + 1.4 || tx > front - 0.8) continue;
      const half = innerHalf(tx);
      if (half < 1.2) continue;
      const baseY = cy + s * (half - 0.35);
      const l = Math.min(TL[i], half - 0.6);
      if (l < 1.0) continue;
      const w = TW[i];
      d.fillTriangle(
        tx - w / 2, baseY,
        tx + w / 2, baseY,
        tx + 0.4, cy + s * (half - 0.35 - l)
      );
    }
  }
  // the two front teeth on the nib, pointing back into the mouth
  if (a > 0.05) {
    const fx = front - 0.8;
    for (const s of [-1, 1]) {
      d.fillTriangle(
        fx + 0.2, cy + s * 0.35,
        fx + 0.2, cy + s * 3.0,
        fx - 4.8, cy + s * 1.7
      );
    }
  }
}

// The snap: a brief pale clash over the frog at the jaws. Kept inside the
// 320-wide frame, with the snout's nib at x = 314.5.
function gatorSnapFlash(d) {
  const cy = GATOR_CY;
  d.fillStyle(0xfff3c4, 0.75);
  d.fillEllipse(306, cy, 20, 24);
  d.lineStyle(2.4, 0xfff3c4, 0.9);
  for (let i = 0; i < 7; i++) {
    const a = -0.9 + i * 0.3;
    d.lineBetween(
      305 + Math.cos(a) * 5, cy + Math.sin(a) * 6,
      305 + Math.cos(a) * 11, cy + Math.sin(a) * 20
    );
  }
}

// One clear wing of a flying bug, drawn from its root out along its length: a
// pale membrane with a fine edge and a vein along it. `sweep` tips it back or
// forward as it beats.
function bugWing(d, x, y, angle, len, width, sweep, alpha, tint = 0xdff2ff, vein = 0x6f8ea8) {
  d.save();
  d.translateCanvas(x, y);
  d.rotateCanvas(angle + sweep);
  d.fillStyle(tint, alpha);
  d.fillEllipse(len / 2, 0, len, width);
  d.lineStyle(0.5, vein, alpha * 0.9);
  d.strokeEllipse(len / 2, 0, len, width);
  d.lineStyle(0.55, vein, alpha * 0.85);
  d.lineBetween(len * 0.06, 0, len * 0.94, 0);
  d.restore();
}

// A mosquito from above, head to the right: a slender striped body, long legs
// trailing, feathery antennae, a needle of a proboscis, and two narrow wings
// that beat quickly. `frame` is how far through the beat it is.
function drawMosquito(d, frame) {
  const sweep = [0.12, 0.5, 0.12, -0.24][frame] || 0;
  const alpha = [0.4, 0.26, 0.4, 0.26][frame] || 0.34;
  const lift = [1, 0.9, 1, 0.9][frame] || 1;
  const wl = 9.4 * lift;
  // The wings, thin and narrow, swept back a little from the thorax.
  bugWing(d, 18.5, 9.7, -Math.PI / 2 - 0.14, wl, 2.6, sweep, alpha);
  bugWing(d, 18.5, 12.3, Math.PI / 2 + 0.14, wl, 2.6, -sweep, alpha);
  // The six long legs, bent at the knee and trailing under it.
  d.lineStyle(0.8, 0x3a3a30, 0.95);
  for (const side of [-1, 1]) {
    const my = (y) => (side < 0 ? y : 22 - y);
    for (const [hx, hy, kx, ky, fx, fy] of [
      [15.5, 9.4, 12, 5.0, 7.5, 2.0],
      [18, 9.2, 17, 3.6, 14.5, 1.2],
      [20, 9.2, 21.5, 4.8, 23.5, 2.4]
    ]) {
      d.lineBetween(hx, my(hy), kx, my(ky));
      d.lineBetween(kx, my(ky), fx, my(fy));
      d.fillStyle(0x3a3a30, 0.95);
      d.fillCircle(fx, my(fy), 0.6);
    }
  }
  // Its antennae, fine and feathery, and the needle of its proboscis.
  d.lineStyle(0.7, 0x2f2f26, 0.95);
  d.lineBetween(22.4, 10.3, 25.6, 6.2);
  d.lineBetween(22.4, 11.7, 25.6, 15.8);
  d.lineStyle(0.55, 0x2f2f26, 0.7);
  d.lineBetween(23.2, 9.1, 25.2, 7.4);
  d.lineBetween(23.2, 12.9, 25.2, 14.6);
  d.lineBetween(23.8, 8.2, 24.4, 6.9);
  d.lineBetween(23.8, 13.8, 24.4, 15.1);
  // The slender abdomen, ringed pale across the dark, and its tip.
  d.fillStyle(0x241f18, 1);
  d.fillEllipse(10.5, 11, 13, 4.4);
  d.fillStyle(0x332c22, 1);
  d.fillEllipse(10.5, 11, 11.4, 3.2);
  d.lineStyle(1.1, 0xd8d4c0, 0.9);
  for (const x of [7, 9.8, 12.6, 15]) d.lineBetween(x, 9.6, x, 12.4);
  d.fillStyle(0x241f18, 1);
  d.fillCircle(4.2, 11, 1.4);
  // The thorax and its lit back.
  d.fillStyle(0x2a251c, 1);
  d.fillEllipse(18, 11, 5.8, 4.8);
  d.fillStyle(0x5a4e38, 0.6);
  d.fillEllipse(18, 10.1, 3.4, 1.8);
  // The head and its small dark eyes.
  d.fillEllipse(21.8, 11, 5, 5.8);
  for (const ey of [9.7, 12.3]) {
    d.fillStyle(0x6a2418, 1);
    d.fillCircle(22, ey, 1.7);
    d.fillStyle(0xc24a30, 0.8);
    d.fillCircle(22.2, ey - 0.4, 0.9);
  }
  d.lineStyle(1, 0x1b1712, 0.95);
  d.lineBetween(22.8, 11, 27.2, 11);
  d.fillStyle(0x1b1712, 1);
  d.fillCircle(27.3, 11, 0.6);
}

// A fly from above, head to the right: a dark striped body, two red compound
// eyes, one pair of clear wings and a pair of pale halteres under them, its six
// legs tucked under it. `frame` is how far through the beat it is.
function drawFly(d, frame) {
  const sweep = [0.16, 0.5, 0.16, -0.24][frame] || 0;
  const alpha = [0.44, 0.3, 0.44, 0.3][frame] || 0.36;
  const lift = [1, 0.9, 1, 0.9][frame] || 1;
  const wl = 8.6 * lift;
  bugWing(d, 16.8, 8.9, -Math.PI / 2, wl, 3.8, sweep, alpha);
  bugWing(d, 16.8, 11.1, Math.PI / 2, wl, 3.8, -sweep, alpha);
  // The pale halteres, the tiny clubs it balances with behind its wings.
  d.lineStyle(0.7, 0x4a4a40, 0.95);
  d.lineBetween(14.2, 8.8, 12.4, 7.6);
  d.lineBetween(14.2, 11.2, 12.4, 12.4);
  d.fillStyle(0xd8c878, 0.95);
  d.fillCircle(12.2, 7.4, 0.9);
  d.fillCircle(12.2, 12.6, 0.9);
  // The legs, tucked under it and stepping in turn with the beat.
  const step = [0, 1, 0, -1][frame] || 0;
  d.lineStyle(0.9, 0x1b1f22, 0.95);
  for (const side of [-1, 1]) {
    [13, 15.5, 18].forEach((hx, i) => {
      const hy = 10 + side * 2.6;
      const out = (i % 2 ? 1 : -1) * step * 1.4;
      d.lineBetween(hx, hy, hx - 1.2, hy + side * 3);
      d.lineBetween(hx - 1.2, hy + side * 3, hx - 1.8 + out, hy + side * 4.8);
      d.fillStyle(0x1b1f22, 1);
      d.fillCircle(hx - 1.8 + out, hy + side * 4.8, 0.6);
    });
  }
  // The abdomen, dark with a lit blue back and its rings.
  d.fillStyle(0x1a1f24, 1);
  d.fillEllipse(7.5, 10, 12, 8.4);
  d.fillStyle(0x2a323a, 1);
  d.fillEllipse(7.5, 10, 10, 6.4);
  d.fillStyle(0x6f8aa0, 0.35);
  d.fillEllipse(7, 8.8, 6.4, 2.4);
  d.lineStyle(0.8, 0x0e1214, 0.7);
  for (const x of [4.8, 7, 9.2]) d.lineBetween(x, 8.2, x, 11.8);
  // The thorax, dark with its stripes down the back.
  d.fillStyle(0x232a30, 1);
  d.fillEllipse(16, 10, 9.4, 8.6);
  d.lineStyle(0.9, 0x11161a, 0.85);
  d.lineBetween(12.4, 7.4, 19.4, 7.4);
  d.lineBetween(12, 10, 20, 10);
  d.lineBetween(12.4, 12.6, 19.4, 12.6);
  d.fillStyle(0x5a738a, 0.35);
  d.fillEllipse(15.6, 8.2, 5.4, 2);
  // The head, its two red eyes, its antennae and sponging mouth.
  d.fillStyle(0x1a1f24, 1);
  d.fillEllipse(21, 10, 5.6, 7);
  for (const ey of [7.2, 12.8]) {
    d.fillStyle(0x4a100c, 1);
    d.fillCircle(21.4, ey, 2.5);
    d.fillStyle(0xb83424, 1);
    d.fillCircle(21.4, ey, 2);
    d.fillStyle(0xff8a6a, 0.75);
    d.fillCircle(22, ey - 0.7, 0.9);
    d.fillStyle(0x200806, 1);
    d.fillCircle(22.4, ey + 0.3, 0.7);
  }
  d.lineStyle(0.6, 0x101418, 0.95);
  d.lineBetween(23.2, 9.2, 24.6, 7.6);
  d.lineBetween(23.2, 10.8, 24.6, 12.4);
  d.fillStyle(0x101418, 1);
  d.fillEllipse(24, 10, 2.2, 1.4);
}

// Dragonflies wear a few colours of their own, so no two of them look alike: a
// blue darner, an emerald, a scarlet one, a golden amber and a violet. Each
// palette gives its abdomen, its thorax, the big eyes and the clear wings.
const DRAGONFLIES = [
  {
    body: 0x1d5a94, lit: 0x2f8fd8, sheen: 0x8ae0ff, thorax: 0x1f6aa8, thoraxLit: 0x3fa8e0,
    head: 0x1a4a74, eye: 0x2fb89a, eyeLit: 0x8ff0d0, eyeDark: 0x06121c, tail: 0x153a5c,
    rings: 0x0f2a44, legs: 0x122a3c, wing: 0xd8f2ff, wingLit: 0x9fdcff, vein: 0x6f9eb8,
    veinDark: 0x5f8ea8, cell: 0x28465c // blue
  },
  {
    body: 0x1d6a3c, lit: 0x3fbf70, sheen: 0xa8ffd0, thorax: 0x1f7a46, thoraxLit: 0x4fd08a,
    head: 0x154a2a, eye: 0x2fb87a, eyeLit: 0x9fffc8, eyeDark: 0x061c12, tail: 0x124a2a,
    rings: 0x0a2a18, legs: 0x10301c, wing: 0xe0fff0, wingLit: 0xb0f0d8, vein: 0x6f9e88,
    veinDark: 0x5f8e78, cell: 0x284a3c // emerald
  },
  {
    body: 0x8e2a1a, lit: 0xd84a2a, sheen: 0xffb090, thorax: 0x9a2e1c, thoraxLit: 0xf06a3a,
    head: 0x5a180e, eye: 0xf2b030, eyeLit: 0xffe07a, eyeDark: 0x2a1606, tail: 0x5a180e,
    rings: 0x3a0f08, legs: 0x3a120a, wing: 0xffe8d8, wingLit: 0xffc8a8, vein: 0xb88a7a,
    veinDark: 0x9e7262, cell: 0x5a342c // scarlet
  },
  {
    body: 0x8a6a1a, lit: 0xd8a830, sheen: 0xfff0a0, thorax: 0x9a7a1f, thoraxLit: 0xf0c850,
    head: 0x4a360e, eye: 0x2fb89a, eyeLit: 0x8ff0d0, eyeDark: 0x06121c, tail: 0x4a360e,
    rings: 0x2e2108, legs: 0x3a2a0c, wing: 0xfffbe0, wingLit: 0xffe8a0, vein: 0xa8946a,
    veinDark: 0x8a7a58, cell: 0x5a4a28 // gold
  },
  {
    body: 0x4a2a7a, lit: 0x7a4ac8, sheen: 0xd0b0ff, thorax: 0x552f8a, thoraxLit: 0x9a6ae0,
    head: 0x2a1848, eye: 0x4fc8a8, eyeLit: 0xa8ffe0, eyeDark: 0x0a1c18, tail: 0x2a1848,
    rings: 0x1a0e30, legs: 0x241436, wing: 0xeee8ff, wingLit: 0xc8b8ff, vein: 0x8a7ab0,
    veinDark: 0x72649a, cell: 0x3a2c5a // violet
  }
];
export const DRAGONFLY_VARIANTS = DRAGONFLIES.length;

// One wing of a dragonfly, drawn from its root out along its length: a clear
// membrane with a lit leading edge, long veins and cross veins, and a dark cell
// near the tip. `sweep` tips the whole wing back or forward as it beats.
function dragonflyWing(d, x, y, angle, len, width, sweep, alpha, pal) {
  d.save();
  d.translateCanvas(x, y);
  d.rotateCanvas(angle + sweep);
  // The membrane, lit along the leading edge and clearing toward the tip.
  d.fillStyle(pal.wing, alpha);
  d.fillEllipse(len / 2, 0, len, width);
  d.fillStyle(pal.wingLit, alpha * 0.35);
  d.fillEllipse(len * 0.42, -width * 0.16, len * 0.5, width * 0.34);
  // The leading edge and the long veins running out to the tip.
  d.lineStyle(0.9, pal.vein, 0.55);
  d.lineBetween(0, -width * 0.22, len * 0.94, -width * 0.08);
  d.lineStyle(0.55, pal.veinDark, 0.45);
  d.lineBetween(len * 0.08, -width * 0.04, len * 0.9, -width * 0.02);
  d.lineBetween(len * 0.12, width * 0.08, len * 0.86, width * 0.06);
  // Cross veins, like the rungs of a ladder along the wing.
  d.lineStyle(0.45, pal.veinDark, 0.4);
  for (let i = 1; i <= 4; i++) {
    const k = i / 5;
    d.lineBetween(len * k, -width * 0.16, len * (k + 0.05), width * 0.14);
  }
  // The dark cell near the tip of the leading edge.
  d.fillStyle(pal.cell, 0.75);
  d.fillEllipse(len * 0.86, -width * 0.16, len * 0.12, width * 0.12);
  d.restore();
}

// A dragonfly from above, head to the right, its four wings spread out either
// side of its back, in the colours of its own palette. `frame` is how far
// through its wing beat it is: 0 and 2 are the wings level and out, 1 swept
// forward, 3 swept back, so they shimmer as they beat. Its abdomen is long and
// ringed, its thorax slim, its eyes big, and its legs are held forward in a
// basket under its head.
function drawDragonfly(d, frame, pal = DRAGONFLIES[0]) {
  const sweep = [0, 0.2, 0, -0.18][frame] || 0;
  const lift = [1, 0.92, 1, 0.92][frame] || 1;
  const alpha = [0.46, 0.32, 0.46, 0.32][frame] || 0.4;
  const fore = 18.5 * lift;
  const hind = 19.5 * lift;
  // The two forewings, a little forward of the thorax, and the two hindwings,
  // broader at the root and swept a little back toward the tail.
  dragonflyWing(d, 37, 18.8, -Math.PI / 2, fore, 6.2, sweep, alpha, pal);
  dragonflyWing(d, 35.5, 20.2, -Math.PI / 2 - 0.34, hind, 8.2, sweep * 0.6, alpha, pal);
  dragonflyWing(d, 37, 25.2, Math.PI / 2, fore, 6.2, -sweep, alpha, pal);
  dragonflyWing(d, 35.5, 23.8, Math.PI / 2 + 0.34, hind, 8.2, -sweep * 0.6, alpha, pal);

  // The long, slim abdomen, its rings dark and its back lit in its own colour.
  d.lineStyle(4.6, pal.body, 1);
  d.lineBetween(12, 22, 33, 22);
  d.lineStyle(3, pal.lit, 1);
  d.lineBetween(12, 22, 33, 22);
  d.lineStyle(1.1, pal.sheen, 0.6);
  d.lineBetween(13, 21.4, 32, 21.4);
  d.lineStyle(0.9, pal.rings, 0.75);
  for (let i = 0; i < 7; i++) {
    const x = 14 + i * 2.6;
    const h = 3.8 - i * 0.28;
    d.lineBetween(x, 22 - h, x, 22 + h);
  }
  // The two small claspers at the tail's end.
  d.fillStyle(pal.tail, 1);
  d.fillTriangle(12, 22, 8.2, 20, 10.8, 21.4);
  d.fillTriangle(12, 22, 8.2, 24, 10.8, 22.6);
  // The slim thorax and the bright eyes.
  d.fillStyle(pal.thorax, 1);
  d.fillEllipse(36, 22, 10, 8.4);
  d.fillStyle(pal.thoraxLit, 0.8);
  d.fillEllipse(36, 20.2, 7, 3.2);
  d.fillStyle(pal.head, 1);
  d.fillEllipse(45.5, 22, 11, 12.6);
  for (const ey of [17.2, 26.8]) {
    d.fillStyle(pal.eyeDark, 1);
    d.fillCircle(45.6, ey, 4.4);
    d.fillStyle(pal.eye, 1);
    d.fillCircle(45.6, ey, 3.5);
    d.fillStyle(pal.eyeLit, 0.75);
    d.fillCircle(46.4, ey - 1, 1.6);
    d.fillStyle(pal.eyeDark, 1);
    d.fillCircle(47.2, ey + 0.4, 1.3);
  }
  // Its six legs, held forward under the thorax and head in a basket.
  d.lineStyle(1, pal.legs, 0.95);
  for (const side of [-1, 1]) {
    [32, 35, 38].forEach((hx, i) => {
      const hy = 22 + side * (2.6 + i * 0.4);
      const kx = hx + 1.8;
      const ky = hy + side * 2.6;
      const fx = hx + 3.6;
      const fy = hy + side * 5.6;
      d.lineBetween(hx, hy, kx, ky);
      d.lineBetween(kx, ky, fx, fy);
      d.fillStyle(pal.legs, 1);
      d.fillCircle(fx, fy, 0.9);
    });
  }
}

const BEETLES = [
  { shell: 0xc23a2a, shellShade: 0x9c2c20, spot: 0x1b1b1b, dark: 0x2a1410, sheen: 0xf08a6a }, // red
  { shell: 0x2f8a5a, shellShade: 0x236e47, spot: 0x0d2a1c, dark: 0x0d2418, sheen: 0x7fe0a8 }, // jewel green
  { shell: 0x3a5ec2, shellShade: 0x2d4a9c, spot: 0x0c1430, dark: 0x0b1024, sheen: 0x8ab0ff }, // blue
  { shell: 0xb8782a, shellShade: 0x946020, spot: 0x2a1a08, dark: 0x2a1a08, sheen: 0xf5c77a }, // copper
  { shell: 0x6b3fa0, shellShade: 0x552f80, spot: 0x1a1030, dark: 0x1e1030, sheen: 0xc9a8ff }, // violet
  { shell: 0xd8b030, shellShade: 0xb08f24, spot: 0x2a1e08, dark: 0x2a1e08, sheen: 0xffe89a } // gold
];
export const BEETLE_VARIANTS = BEETLES.length;

const BEETLE_WING_ANGLE = 2.45;
const BEETLE_WING_LEN = 34;
// How many frames one beat of a beetle's wings is drawn in, and how many steps its
// walk is drawn in.
const BEETLE_FRAMES = 6;
const BEETLE_WALK_FRAMES = 2;

// A beetle from above, head to the right: a ladybird, in the air and on the ground.
//
// Flying (`walk` null), the layers go black body, then wings, then shell. The two wing
// cases are hinged just behind the shield of the shoulders and swing out to nearly
// across the body, so from above they read as two broad bright shells opened either
// side of the abdomen — which is what a ladybird taking off looks like. The hind wings
// hang from those same hinges, under the cases, and beat: as they beat they roll, and a
// wing rolling away from the light foreshortens, so a pair is drawn thin on one beat and
// broad on the next, and that is what reads as a flutter. The legs are folded up under
// the body with only the knees showing.
//
// Landed (`walk` 0, 1, 2 …): the cases come down and shut into one dome over the whole
// body, meeting along the middle with the fine dark seam a ladybird has, the wings and
// the abdomen are not drawn at all because the shell covers them, and the six legs
// stride in the tripod gait with the head and the shell the only other things showing.
function drawBeetle(d, b, fly = 0, walk = null) {
  const flying = walk === null;
  const beat = Math.sin(fly * Math.PI * 2);
  const roll = Math.cos(fly * Math.PI * 2);
  // How far the cases are splayed, 0 (shut) to 1 (wide).
  const open = flying ? 0.8 + 0.2 * Math.sin(fly * Math.PI * 2 + 0.6) ** 2 : 0;

  // ---- the black body, first, so everything else lies over it: the abdomen, banded,
  // with its lit top. When the cases are shut it is not drawn at all, because a shut
  // ladybird's shell covers the whole of it.
  if (flying) {
    d.fillStyle(b.dark, 1);
    d.fillEllipse(2, 0, 26, 12.4);
    d.fillStyle(0x000000, 0.3);
    for (let i = 0; i < 5; i++) {
      d.fillEllipse(-7 + i * 5.6, 0, 1.2, 11 - i * 1.3);
    }
    d.fillStyle(0xffffff, 0.07);
    d.fillEllipse(-3, -3.8, 16, 4.4);
  }

  if (flying) {
    // ---- the hind wings, over the body and under the shell: they start from the very
    // same spot as the cases — the shoulder — and sweep back and out from under them,
    // so the layers read body, wings, shell. As they beat they roll, and a wing rolling
    // away from the light foreshortens, so a pair is drawn thin on one beat and broad
    // on the next, and that is what reads as a flutter.
    for (const side of [-1, 1]) {
      const sweep = 0.15 * beat;
      const len = BEETLE_WING_LEN * (1 + 0.04 * roll);
      const wid = 6.2 * (0.6 + 0.4 * Math.abs(roll) + 0.12);
      d.save();
      d.translateCanvas(13, side * 1.6);
      d.rotateCanvas(side * (BEETLE_WING_ANGLE + sweep));
      // The membrane, tapering to a rounded tip, in the smoky brown-grey a ladybird's
      // hind wing actually is — not the bright white it was drawn as.
      const mem = leafPoints(0, 0, len, wid, 0, 8);
      d.fillStyle(0xb9b0a0, 0.44);
      d.fillPoints(mem, true);
      // It is thinner at the leading edge, where the light comes through it.
      d.fillStyle(0xe8e2d4, 0.3);
      d.fillPoints(leafPoints(0, -wid * 0.22, len * 0.88, wid * 0.5, 0, 6), true);
      // The veins across it, and the stiff dark leading edge.
      d.lineStyle(0.45, 0x6b6350, 0.7);
      d.lineBetween(0, 0, len * 0.95, 0);
      for (const t of [0.22, 0.42, 0.62, 0.8]) {
        d.lineStyle(0.4, 0x6b6350, 0.5);
        d.lineBetween(len * t, -wid * 0.5, len * (t + 0.07), wid * 0.5);
      }
      d.lineStyle(0.9, 0x4a4436, 0.8);
      d.lineBetween(0, -wid * 0.55, len * 0.9, -wid * 0.3);
      // Its edge, so a pale wing still has a shape on pale ground.
      d.lineStyle(0.5, 0x8e8672, 0.6);
      d.strokePoints(mem, true);
      // The dark, thickened root where it leaves the body.
      d.fillStyle(b.dark, 0.9);
      d.fillEllipse(2.4, 0, 6.6, 3.8);
      d.restore();
    }
  }

  // ---- the six legs: folded up under the shell with only the knees showing while it
  // flies, striding in the tripod gait while it walks — one diagonal reaching forward
  // while the other is drawn back, and the next step swapping them.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const hx = 15 - i * 5;
      if (flying) {
        d.lineStyle(1.3, b.dark, 1);
        d.lineBetween(hx, side * 5.4, hx - 1.8, side * 8.6);
        d.lineBetween(hx - 1.8, side * 8.6, hx - 5, side * 6.8);
        d.fillStyle(b.dark, 1);
        d.fillCircle(hx - 5, side * 6.8, 0.75);
      } else {
        const forward = (i + (side > 0 ? 1 : 0) + walk) % 2 === 0;
        const reach = forward ? 3.2 : -3;
        d.lineStyle(1.6, b.dark, 1);
        d.lineBetween(hx, side * 5.6, hx + reach, side * 10.2);
        d.lineBetween(hx + reach, side * 10.2, hx + reach * 0.55, side * 14.4);
        d.fillStyle(b.dark, 1);
        d.fillCircle(hx + reach * 0.55, side * 14.4, 0.95);
      }
    }
  }

  // ---- the wing cases. Flying, each is hinged at its *front*, just behind the shield
  // of its shoulders, and lies back along the body; opening swings its tail end
  // outward, so from above the two cases stand out to either side of the abdomen with
  // their tips back — the way a ladybird's cases open. Landed, they come down and shut
  // into one dome along the middle seam.
  for (const side of [-1, 1]) {
    d.save();
    if (flying) {
      // Hinged at the shoulder, and standing well out to the side: the pair opens to
      // nearly across the body, as it does in a ladybird taking off. Held in at forty
      // degrees the cases just look folded back along the abdomen.
      d.translateCanvas(13, side * 1.2);
      d.rotateCanvas(-side * (0.95 + 0.25 * open));
    } else {
      d.translateCanvas(0, side * 5.2);
    }
    const cx = flying ? -10 : 6;
    const ry = flying ? 6.2 : 5.3;
    const len = flying ? 24 : 29;
    // The shell: a darker rim, the bright shell over it, and a hot centre, so the
    // opened case has the depth of colour a ladybird's does.
    d.fillStyle(b.shellShade, 1);
    d.fillEllipse(cx, 0, len, ry * 2);
    d.fillStyle(b.shell, 1);
    d.fillEllipse(cx, 0, len - 3, ry * 1.7);
    d.fillStyle(b.sheen, flying ? 0.32 : 0.2);
    d.fillEllipse(cx, -side * 1, flying ? 13 : 16, ry * 1.05);
    d.lineStyle(1.1, b.dark, 0.95);
    d.strokeEllipse(cx, 0, len, ry * 2);
    // The spots.
    d.fillStyle(b.spot, 0.92);
    d.fillEllipse(cx - 5.4, -side * 1.2, 2.9, ry * 0.52);
    d.fillEllipse(cx + 4.2, side * 1.4, 2.4, ry * 0.46);
    if (flying) {
      d.fillEllipse(cx - 8.4, side * 1, 1.7, ry * 0.32);
    }
    // The lit edge along the top of the raised case.
    d.fillStyle(b.sheen, 0.5);
    d.fillEllipse(cx, -side * ry * 0.62, 15, ry * 0.3);
    d.restore();
  }
  if (!flying) {
    // The seam where the two halves meet, running the length of the shut shell.
    d.lineStyle(1, b.dark, 0.85);
    d.lineBetween(-8, 0, 20, 0);
  }

  // ---- the shield behind the head, then the head itself.
  d.fillStyle(b.dark, 1);
  d.fillEllipse(19.4, 0, 9.4, 13.4);
  d.fillStyle(b.shell, 0.5);
  d.fillEllipse(19.4, 0, 6.8, 10.8);
  d.lineStyle(1.2, b.dark, 1);
  d.strokeEllipse(19.4, 0, 9.4, 13.4);
  d.fillStyle(b.sheen, 0.4);
  d.fillEllipse(18.2, -3, 3.4, 1.9);
  // The head, its eyes, its feelers.
  d.fillStyle(b.dark, 1);
  d.fillEllipse(24.6, 0, 5, 7.6);
  d.lineStyle(1.1, b.dark, 0.95);
  d.lineBetween(26, -1.6, 27.2, -3.9);
  d.lineBetween(26, 1.6, 27.2, 3.9);
  d.fillStyle(b.dark, 1);
  d.fillCircle(27.2, -4, 0.7);
  d.fillCircle(27.2, 4, 0.7);
  d.fillStyle(b.spot, 0.85);
  d.fillCircle(24.4, -2.5, 1.1);
  d.fillCircle(24.4, 2.5, 1.1);
  d.fillStyle(0xfff8e0, 0.5);
  d.fillCircle(24.6, -2.7, 0.45);
  d.fillCircle(24.6, 2.3, 0.45);
}

// A firefly from above, head to the right: a soft dark body, a shield of red
// behind its head, two clear wings, and its lantern burning at the tail's end.
// `frame` is how far through the beat it is.
function drawFirefly(d, frame) {
  const sweep = [0.12, 0.44, 0.12, -0.2][frame] || 0;
  const alpha = [0.4, 0.26, 0.4, 0.26][frame] || 0.34;
  const lift = [1, 0.9, 1, 0.9][frame] || 1;
  const wl = 8.6 * lift;
  // The lantern's glow around its tail, then its bright core.
  d.fillStyle(0xfff27a, 0.16);
  d.fillCircle(6.4, 10, 6.4);
  d.fillStyle(0xfff27a, 0.42);
  d.fillCircle(6.4, 10, 4.2);
  d.fillStyle(0xfffbe0, 0.9);
  d.fillCircle(6.4, 10, 2.2);
  // Its wings, swept a little back from its thorax.
  bugWing(d, 17.4, 8.8, -Math.PI / 2 - 0.16, wl, 3.2, sweep, alpha);
  bugWing(d, 17.4, 11.2, Math.PI / 2 + 0.16, wl, 3.2, -sweep, alpha);
  // Its short legs, tucked under it.
  d.lineStyle(0.9, 0x1b1b12, 0.95);
  for (const side of [-1, 1]) {
    [12, 14.5, 17].forEach((hx) => {
      const hy = 10 + side * 2.4;
      d.lineBetween(hx, hy, hx - 0.8, hy + side * 2.4);
      d.lineBetween(hx - 0.8, hy + side * 2.4, hx - 1.4, hy + side * 3.8);
    });
  }
  // Its dark wing cases, soft and flat over its back, and their seam.
  d.fillStyle(0x24241a, 1);
  d.fillEllipse(11.6, 10, 11, 7.6);
  d.fillStyle(0x33301c, 1);
  d.fillEllipse(11.6, 10, 9.2, 5.8);
  d.lineStyle(0.9, 0x14140e, 0.85);
  d.lineBetween(7, 10, 16, 10);
  // The shield behind its head, red with a dark mark in its middle.
  d.fillStyle(0xb84a22, 1);
  d.fillEllipse(17.8, 10, 6.6, 8.4);
  d.lineStyle(1.2, 0x3a1a0a, 1);
  d.strokeEllipse(17.8, 10, 6.6, 8.4);
  d.fillStyle(0x3a1a0a, 0.85);
  d.fillEllipse(17.8, 10, 2.4, 4);
  d.fillStyle(0xf2a070, 0.5);
  d.fillEllipse(17, 8.2, 2.8, 1.4);
  // Its head and eyes, and two fine antennae.
  d.fillStyle(0x1c1a12, 1);
  d.fillEllipse(21, 10, 4.4, 6);
  for (const ey of [8.8, 11.2]) {
    d.fillStyle(0x0b0b08, 1);
    d.fillCircle(21.2, ey, 1.3);
    d.fillStyle(0xfff4c0, 0.6);
    d.fillCircle(21.4, ey - 0.3, 0.5);
  }
  d.lineStyle(0.6, 0x1c1a12, 0.95);
  d.lineBetween(22, 9.4, 23.4, 7.8);
  d.lineBetween(22, 10.6, 23.4, 12.2);
}

// A leech: a soft, segmented worm with a sucker at each end, its dark body
// ringed and wet, and lighter bands between its rings. `phase` bends its body
// so the frames read as a squirm.
function drawLeech(d, phase) {
  const n = 10;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push({ x: 5 + t * 34, y: 9 + Math.sin(t * 4.4 + phase) * 1.8, t });
  }
  // The dark outline rings the whole worm, a little wider than its body.
  d.fillStyle(0x24122a, 1);
  for (const p of pts) {
    d.fillCircle(p.x, p.y, 3.1 + Math.sin(p.t * Math.PI) * 1.1);
  }
  // Its body, dark purple, lit along its back and shaded under it.
  for (const p of pts) {
    const r = 2.2 + Math.sin(p.t * Math.PI) * 1.0;
    d.fillStyle(0x3e2140, 1);
    d.fillCircle(p.x, p.y, r);
    d.fillStyle(0x5a2f5e, 0.85);
    d.fillCircle(p.x, p.y - r * 0.35, r * 0.52);
    d.fillStyle(0x1c0e22, 0.45);
    d.fillCircle(p.x, p.y + r * 0.55, r * 0.5);
  }
  // The pale band of each ring between its dark creases.
  for (let i = 1; i < n; i++) {
    const p = pts[i];
    const r = 2.2 + Math.sin(p.t * Math.PI) * 1.0;
    d.fillStyle(0x8a5a92, 0.55);
    d.fillEllipse(p.x, p.y - r * 0.2, 1.2, r * 1.2);
    d.fillStyle(0x1c0e22, 0.7);
    d.fillEllipse(p.x + 0.9, p.y, 0.7, r * 1.5);
  }
  // The wet sheen along its back.
  d.fillStyle(0xd8b8ff, 0.3);
  for (const p of pts) {
    if (p.t < 0.12 || p.t > 0.88) continue;
    d.fillEllipse(p.x, p.y - 0.9, 1.8, 0.8);
  }
  // The suckers at either end: the tail's smaller, the head's with its dark
  // mouth and the pale rim around it.
  d.fillStyle(0x24122a, 1);
  d.fillEllipse(5, pts[0].y, 7, 9);
  d.fillStyle(0x5a2f5e, 1);
  d.fillEllipse(5, pts[0].y, 5.4, 7.2);
  d.fillStyle(0x8a5a92, 0.55);
  d.fillCircle(5, pts[0].y - 1.2, 1.2);
  const h = pts[n];
  d.fillStyle(0x24122a, 1);
  d.fillEllipse(h.x + 1.4, h.y, 8.4, 10.4);
  d.fillStyle(0x6a3a70, 1);
  d.fillEllipse(h.x + 1.4, h.y, 6.4, 8.2);
  d.fillStyle(0x2a1430, 0.9);
  d.fillEllipse(h.x + 2, h.y, 2.6, 4.2);
  d.fillStyle(0xc8a0d8, 0.45);
  d.fillEllipse(h.x + 0.6, h.y - 2.2, 2.6, 1.4);
}

// A duck from above, head forward, with a wing on each side.
function drawDuck(d, tilt) {
  const dark = 0x4a3620;
  // The wings, each ringed.
  d.fillStyle(0x6f5335, 1);
  for (const x of [14, 34]) {
    d.fillEllipse(x, 30, 11, 18);
    d.lineStyle(1.5, dark, 1);
    d.strokeEllipse(x, 30, 11, 18);
  }
  // The tail and the body.
  d.fillStyle(0x5a4023, 1);
  d.fillTriangle(24, 44, 18, 50, 30, 50);
  d.fillStyle(0x8a6a44, 1);
  d.fillEllipse(24, 28 + tilt, 30, 33);
  d.lineStyle(2, dark, 1);
  d.strokeEllipse(24, 28 + tilt, 30, 33);
  d.lineStyle(1.5, dark, 1);
  d.lineBetween(24, 44, 18, 50);
  d.lineBetween(24, 44, 30, 50);
  d.lineBetween(18, 50, 30, 50);
  // The lit back, and the head with its bill, all ringed.
  d.fillStyle(0xa8875c, 0.7);
  d.fillEllipse(24, 26, 15, 20);
  d.fillStyle(0x2f7a4a, 1);
  d.fillCircle(24, 11, 9);
  d.lineStyle(1.5, 0x1d4a2e, 1);
  d.strokeCircle(24, 11, 9);
  d.fillStyle(0x3d9a5e, 0.7);
  d.fillCircle(21, 9, 5);
  d.fillStyle(0xf2c230, 1);
  d.fillEllipse(24, 2.5, 10, 7);
  d.fillStyle(0x0b0f08, 1);
  d.fillCircle(20, 10, 2);
  d.fillCircle(28, 10, 2);
  d.lineStyle(1.5, 0xf2f8ff, 0.8);
  d.lineBetween(17, 12, 31, 12);
}

function drawDuckling(d, tilt) {
  const dark = 0x8a6a24;
  // The tail, then the body and its outline.
  d.fillStyle(0x5a4a1a, 1);
  d.fillTriangle(12, 20, 8, 23, 16, 23);
  d.fillStyle(0xd8b352, 1);
  d.fillEllipse(12, 13 + tilt, 14, 15);
  d.lineStyle(1.5, dark, 1);
  d.strokeEllipse(12, 13 + tilt, 14, 15);
  d.lineStyle(1.2, dark, 1);
  d.lineBetween(12, 20, 8, 23);
  d.lineBetween(12, 20, 16, 23);
  // A lit back, and the head with its bill.
  d.fillStyle(0xf0d36a, 0.8);
  d.fillEllipse(12, 12, 8, 10);
  d.fillStyle(0xf2c230, 1);
  d.fillCircle(12, 5.5, 5);
  d.lineStyle(1.2, dark, 1);
  d.strokeCircle(12, 5.5, 5);
  d.fillStyle(0x2a2410, 1);
  d.fillCircle(10, 5, 1.5);
  d.fillCircle(14, 5, 1.5);
}

// A snapping turtle from above, head to the right and its domed shell over four
// legs that walk as it goes. `phase` steps the legs in turn, `pal` gives it its
// shell, scutes, skin and eye, and `shellOnly` leaves it tucked in: just the
// shell, with its head, legs and tail drawn inside it.
function drawTurtle(d, phase, pal, shellOnly = false) {
  const cx = 32;
  const cy = 28;
  if (!shellOnly) {
    // The tail, ridged and tapering out behind the shell.
    d.fillStyle(pal.dark, 1);
    d.fillTriangle(14, cy - 4.4, 14, cy + 4.4, 2.6, cy);
    d.fillStyle(pal.skin, 1);
    d.fillTriangle(14, cy - 3.2, 14, cy + 3.2, 4.2, cy);
    d.lineStyle(1, pal.dark, 0.6);
    for (let i = 0; i < 3; i++) {
      d.lineBetween(10.6 - i * 2.2, cy - 2 + i * 0.6, 10.6 - i * 2.2, cy + 2 - i * 0.6);
    }
    // The four legs, stepping in turn: each a stubby leg out from under the
    // shell with three toes and dark claws spread out past its edge, so the
    // turtle reads as walking on legs and never on pieces of the shell.
    const step = [1, 0, -1, 0][phase] || 0;
    for (const [x, y] of [[17.5, 13], [46.5, 13], [17.5, 43], [46.5, 43]]) {
      const dx = x - cx;
      const dy = y - cy;
      const d0 = Math.hypot(dx, dy) || 1;
      const ox = dx / d0;
      const oy = dy / d0;
      // Diagonal pairs step out and in together, a little way out from the
      // shell.
      const diag = (x < cx) === (y < cy) ? 1 : -1;
      const lift = step * diag * 1.8;
      const lx = x + ox * lift;
      const ly = y + oy * lift;
      // Its toes, three spread out from the end of the leg, each ending in a
      // dark claw.
      const out = Math.atan2(oy, ox);
      d.lineStyle(1.5, pal.dark, 0.95);
      for (let i = -1; i <= 1; i++) {
        const a = out + i * 0.45;
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        const bx = lx + cos * 3.4;
        const by = ly + sin * 3.4;
        const tx = lx + cos * 6.6;
        const ty = ly + sin * 6.6;
        d.lineBetween(bx, by, tx, ty);
        const nx = -sin;
        const ny = cos;
        d.fillStyle(pal.dark, 1);
        d.fillTriangle(
          tx + nx * 1.15,
          ty + ny * 1.15,
          tx - nx * 1.15,
          ty - ny * 1.15,
          tx + cos * 2.3,
          ty + sin * 2.3
        );
      }
      d.fillStyle(pal.dark, 1);
      d.fillEllipse(lx, ly, 14.6, 10.6);
      d.fillStyle(pal.skin, 1);
      d.fillEllipse(lx, ly, 12.8, 8.8);
      d.fillStyle(pal.dark, 0.3);
      d.fillEllipse(lx + ox * 1.8, ly + oy * 1.8, 8.6, 4.4);
      d.fillStyle(pal.skin, 0.55);
      d.fillEllipse(lx - ox * 1.4, ly - oy * 1.6, 5.6, 2.2);
    }
    // The thick neck and the heavy head, out past the front of the shell.
    d.fillStyle(pal.dark, 1);
    d.fillEllipse(53, cy, 14, 12.5);
    d.fillStyle(pal.skin, 1);
    d.fillEllipse(53, cy, 12.4, 10.6);
    d.fillStyle(pal.skin, 0.4);
    d.fillEllipse(52, cy - 2.4, 8, 3.6);
    d.fillStyle(pal.dark, 1);
    d.fillEllipse(59.4, cy, 12.5, 12);
    d.fillStyle(pal.skin, 1);
    d.fillEllipse(59.4, cy, 11, 10.4);
    d.fillStyle(pal.skin, 0.45);
    d.fillEllipse(57.8, cy - 2.6, 7, 3.2);
    // The hooked beak, its mouth line and its nostrils.
    d.fillStyle(pal.dark, 1);
    d.fillTriangle(63.4, cy - 4.2, 67.4, cy - 1.4, 63.4, cy - 0.4);
    d.fillTriangle(63.4, cy + 4.2, 67.4, cy + 1.4, 63.4, cy + 0.4);
    d.fillStyle(0x8a8068, 0.85);
    d.fillTriangle(63.8, cy - 3.2, 66.2, cy - 1.4, 63.8, cy - 0.8);
    d.fillTriangle(63.8, cy + 3.2, 66.2, cy + 1.4, 63.8, cy + 0.8);
    d.lineStyle(1.2, pal.dark, 0.9);
    d.lineBetween(62.4, cy - 0.2, 66.4, cy - 0.4);
    d.lineBetween(62.4, cy + 0.2, 66.4, cy + 0.4);
    d.fillStyle(pal.dark, 0.95);
    d.fillCircle(63.6, cy - 2.8, 0.8);
    d.fillCircle(63.6, cy + 2.8, 0.8);
    // The eyes, raised at the back of its head, amber with a slit pupil.
    for (const ey of [cy - 4.6, cy + 4.6]) {
      d.fillStyle(pal.dark, 1);
      d.fillCircle(57.4, ey, 3.4);
      d.fillStyle(pal.eye, 1);
      d.fillCircle(57.4, ey, 2.7);
      d.fillStyle(0x0a0d06, 1);
      d.fillEllipse(57.4, ey, 0.9, 2.8);
      d.fillStyle(0xffffff, 0.8);
      d.fillCircle(56.8, ey - 1, 0.7);
    }
  }
  // The domed shell: its dark rim, scutes, shaded flank and lit top.
  d.fillStyle(pal.dark, 1);
  d.fillEllipse(cx, cy, 47, 43);
  d.fillStyle(pal.shell, 1);
  d.fillEllipse(cx, cy, 44, 40);
  d.fillStyle(pal.dark, 0.22);
  d.fillEllipse(cx + 2, cy + 5, 38, 30);
  d.fillStyle(pal.skin, 0.2);
  d.fillEllipse(cx - 6, cy - 6, 25, 15);
  d.fillStyle(0xffffff, 0.07);
  d.fillEllipse(cx - 6, cy - 9, 18, 8);
  // Moss and algae gathered over one side of its shell.
  d.fillStyle(0x4a7a3a, 0.2);
  d.fillEllipse(cx - 7, cy - 3, 15, 8);
  d.fillStyle(0x6f9c48, 0.18);
  d.fillEllipse(cx - 11, cy + 0.4, 7, 4);
  // The vertebral scutes down the ridge of the shell, lit along their tops.
  for (let i = 0; i < 5; i++) {
    const y = cy - 13.4 + i * 6.7;
    d.fillStyle(pal.scute, 0.36);
    d.fillEllipse(cx, y, 10.4, 6.2);
    d.lineStyle(1.2, pal.scute, 0.92);
    d.strokeEllipse(cx, y, 10.4, 6.2);
    d.fillStyle(0xffffff, 0.1);
    d.fillEllipse(cx - 1.4, y - 1.2, 5.4, 1.8);
  }
  // The costal scutes either side of them.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = cx + side * 14.6;
      const y = cy - 10.2 + i * 6.8;
      d.fillStyle(pal.scute, 0.3);
      d.fillEllipse(x, y, 10, 5.8);
      d.lineStyle(1.1, pal.scute, 0.85);
      d.strokeEllipse(x, y, 10, 5.8);
    }
  }
  // The marginal scutes ringing the rim of the shell.
  d.lineStyle(1.1, pal.scute, 0.85);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const x = cx + Math.cos(a) * 20.4;
    const y = cy + Math.sin(a) * 18.4;
    d.lineBetween(x, y, cx + Math.cos(a) * 22.4, cy + Math.sin(a) * 20.4);
  }
  // A faint growth ring over the dome, so the shell reads as a living shell.
  d.lineStyle(1, pal.dark, 0.25);
  d.strokeEllipse(cx, cy, 30, 26);
}

// One wing of the heron, spread out from its shoulder: a broad grey-blue wing
// with two rows of coverts and long dark flight feathers fanned at its tip.
// `pose` is how far through its beat it is, so the frames read as a flap.
function heronWing(d, rootX, rootY, side, pose) {
  const spread = [0.86, 1, 0.9, 0.96][pose] || 1;
  const sweep = [0.18, -0.12, 0.14, -0.08][pose] || 0;
  const len = 38 * spread;
  const wide = 22 * (0.92 + 0.08 * spread);
  const dark = 0x2b2f26;
  d.save();
  d.translateCanvas(rootX, rootY);
  d.rotateCanvas(side > 0 ? -sweep : Math.PI + sweep);
  // The wing, a broad membrane of grey-blue flight feathers.
  d.fillStyle(0x2b2f26, 1);
  d.fillEllipse(len / 2, 0, len + 2.4, wide + 2.4);
  d.fillStyle(0x8b9aa4, 1);
  d.fillEllipse(len / 2, 0, len, wide);
  d.fillStyle(0x9fb0ba, 0.75);
  d.fillEllipse(len * 0.36, -wide * 0.12, len * 0.5, wide * 0.5);
  // The rows of coverts over the root, lighter than the flight feathers.
  d.fillStyle(0x7f8f9a, 0.95);
  d.fillEllipse(len * 0.28, 0, len * 0.42, wide * 0.72);
  d.lineStyle(1.1, 0x2b2f26, 0.55);
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.13;
    const by = Math.sin(a) * len * 0.46;
    const bx = Math.cos(a) * len * 0.58;
    d.lineBetween(bx, by, len * 0.94, Math.sin(a) * len * 0.78);
    // The dark tips of its long flight feathers, fanned at the wing's end.
    d.fillStyle(0x3a4650, 0.95);
    d.fillEllipse(len * 0.86, Math.sin(a) * len * 0.64, len * 0.3, wide * 0.22);
    d.fillStyle(0x2b2f26, 0.5);
    d.fillEllipse(len * 0.96, Math.sin(a) * len * 0.74, len * 0.14, wide * 0.15);
  }
  // A few pale bars across the coverts.
  d.lineStyle(1, 0xd8d2b8, 0.35);
  for (let i = 0; i < 3; i++) {
    const x = len * (0.24 + i * 0.1);
    d.lineBetween(x, -wide * 0.28, x, wide * 0.28);
  }
  d.restore();
}

// A heron: long legs, a slim body, a long neck and a dagger beak. `frame` is 0
// when it stands with its wings folded along its sides, and 1 to 4 as its wings
// spread and beat in flight, so the frames read as a flap. Every part is ringed,
// so the bird reads as one shape from above.
function drawHeron(d, frame) {
  const dark = 0x2b2f26;
  const flying = frame > 0;
  const pose = flying ? frame - 1 : 0;
  const bob = flying ? [0, -1.5, 0, 1.5][pose] || 0 : 0;
  const cy = 58 + bob;
  // The legs, and the long toes it stands on or trails behind it.
  d.lineStyle(2.4, dark, 1);
  for (const side of [-1, 1]) {
    const lx = 52 + side * 4.5;
    d.lineBetween(lx, cy + 12, lx - side * 1.5, cy + 28);
    d.lineBetween(lx - side * 1.5, cy + 28, lx - side * 1.5, cy + 32);
    d.fillStyle(0x2b2f26, 1);
    d.fillCircle(lx - side * 1.5, cy + 28, 1.8);
    d.lineStyle(1.6, dark, 1);
    for (let i = -1; i <= 1; i++) {
      d.lineBetween(lx - side * 1.5, cy + 32, lx - side * 1.5 + i * 3.2, cy + 34.4);
    }
    d.lineStyle(2.4, dark, 1);
  }
  // The short tail under the body.
  d.fillStyle(0x4a5763, 1);
  d.fillTriangle(52, cy + 14, 46, cy + 22, 58, cy + 22);
  d.lineStyle(1.4, dark, 1);
  d.lineBetween(52, cy + 14, 46, cy + 22);
  d.lineBetween(52, cy + 14, 58, cy + 22);
  // The wings: folded along its sides, or spread and beating in flight.
  if (flying) {
    heronWing(d, 52 - 9, cy - 5, -1, pose);
    heronWing(d, 52 + 9, cy - 5, 1, pose);
  } else {
    for (const side of [-1, 1]) {
      d.save();
      d.translateCanvas(52 + side * 7, cy - 2);
      d.rotateCanvas(side > 0 ? 1.15 : Math.PI - 1.15);
      d.fillStyle(0x2b2f26, 1);
      d.fillEllipse(14, 0, 30, 13);
      d.fillStyle(0x6c7b86, 1);
      d.fillEllipse(14, 0, 28, 11);
      d.fillStyle(0x7f8f9a, 0.75);
      d.fillEllipse(11, 0, 14, 6);
      d.lineStyle(1.2, 0x2b2f26, 0.55);
      for (let i = 0; i < 4; i++) {
        const x = 8 + i * 5.5;
        d.lineBetween(x, -4.2, x, 4.2);
      }
      d.fillStyle(0x3a4650, 0.9);
      d.fillEllipse(24, 0, 9, 9);
      d.restore();
      d.fillStyle(0x2b2f26, 1);
      d.fillEllipse(52 + side * 13, cy + 6, 12, 22);
      d.fillStyle(0x6c7b86, 1);
      d.fillEllipse(52 + side * 13, cy + 6, 10, 20);
    }
  }
  // The body, its outline and its lit back.
  d.fillStyle(dark, 1);
  d.fillEllipse(52, cy, 28, 38);
  d.fillStyle(0x6c7b86, 1);
  d.fillEllipse(52, cy, 26, 36);
  d.fillStyle(0x7f8f9a, 1);
  d.fillEllipse(52, cy - 2, 18, 28);
  d.fillStyle(0xd8d2b8, 0.22);
  d.fillEllipse(50, cy - 2, 7, 20);
  // The neck, thrown forward in an S from the body to its head.
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const nx = 52 + Math.sin(t * Math.PI * 1.5) * 2.4;
    const ny = cy - 8 - t * 28;
    d.fillStyle(dark, 1);
    d.fillCircle(nx, ny, 7 - t * 1.6);
  }
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const nx = 52 + Math.sin(t * Math.PI * 1.5) * 2.4;
    const ny = cy - 8 - t * 28;
    d.fillStyle(i % 2 ? 0x8b9aa4 : 0x9fb0ba, 1);
    d.fillCircle(nx, ny, 5.8 - t * 1.6);
  }
  d.fillStyle(0xd8d2b8, 0.5);
  for (let i = 1; i < 6; i++) {
    const t = i / 6;
    d.fillCircle(52 + Math.sin(t * Math.PI * 1.5) * 2.4, cy - 8 - t * 28, 1.5);
  }
  // The head, its pale cheek, its dark crown and its long black crest plumes.
  const hx = 52;
  const hy = cy - 38;
  d.fillStyle(dark, 1);
  d.fillCircle(hx, hy, 10.5);
  d.fillStyle(0x8b9aa4, 1);
  d.fillCircle(hx, hy, 9);
  d.fillStyle(0xd8d2b8, 1);
  d.fillEllipse(hx, hy + 1.4, 14, 11);
  d.fillStyle(0x2b2f26, 1);
  d.fillEllipse(hx, hy - 4, 15, 5.4);
  // The crest plumes streaming back from the back of its head.
  d.lineStyle(2.6, 0x2b2f26, 0.95);
  d.lineBetween(hx - 4, hy + 3, hx - 10, hy + 20);
  d.lineBetween(hx + 4, hy + 3, hx + 10, hy + 22);
  d.lineStyle(1.5, 0x2b2f26, 0.85);
  d.lineBetween(hx - 2, hy + 2, hx - 5, hy + 17);
  d.lineBetween(hx + 2, hy + 2, hx + 5, hy + 18);
  // The eyes, yellow with a dark pupil and a glint.
  for (const side of [-1, 1]) {
    const ex = hx + side * 6.4;
    const ey = hy + 1;
    d.fillStyle(0x0b0f08, 1);
    d.fillCircle(ex, ey, 2.9);
    d.fillStyle(0xf2c230, 1);
    d.fillCircle(ex, ey, 2.3);
    d.fillStyle(0x0b0f08, 1);
    d.fillCircle(ex + side * 0.4, ey + 0.2, 1.2);
    d.fillStyle(0xffffff, 0.8);
    d.fillCircle(ex - 0.6, ey - 0.9, 0.6);
  }
  // The long dagger beak, dark at its tip, with a pale ridge along its top.
  d.fillStyle(0x2b2f26, 1);
  d.fillTriangle(hx, hy - 22, hx - 5, hy - 7, hx + 5, hy - 7);
  d.fillStyle(0xd8b040, 1);
  d.fillTriangle(hx, hy - 20, hx - 4, hy - 8, hx + 4, hy - 8);
  d.fillStyle(0x8a7428, 0.85);
  d.fillTriangle(hx, hy - 20, hx - 1.2, hy - 8, hx + 1.2, hy - 8);
  d.fillStyle(0x1c1f1a, 1);
  d.fillTriangle(hx, hy - 22, hx - 1.4, hy - 17, hx + 1.4, hy - 17);
}

// ---- the swamp's plants -----------------------------------------------------
//
// Everything that grows here is drawn leaf by leaf. A crown built out of
// overlapping circles reads as a green ball floating on a stick, which is what
// the swamp's trees used to look like; a crown built from many small pointed
// leaves over a shaded mass reads as a tree seen from above, which is the view
// the whole game is played in.
//
// The light falls from the top left of the screen throughout the swamp. Every
// plant is lit along its upper-left edge and drops into shade on the far side,
// and every shadow is cast down and to the right, so a tree and a stone and a
// clump of reeds all agree about where the sun is.
const LEAVES = {
  tupelo: { deep: 0x0f1d0a, body: 0x2a4a20, mid: 0x1a3211, edge: 0x4a7538, rim: 0x8fc45c },
  oak: { deep: 0x17290f, body: 0x446630, mid: 0x2c4a1c, edge: 0x6b9448, rim: 0xaacc78 },
  cypress: { deep: 0x14260e, body: 0x3c5f2c, mid: 0x26431a, edge: 0x5c8a44, rim: 0x9ec46a },
  bush: { deep: 0x122310, body: 0x437334, mid: 0x27481a, edge: 0x5f9946, rim: 0x8fcc66 },
  bay: { deep: 0x0c1a09, body: 0x24401a, mid: 0x162a0f, edge: 0x37602c, rim: 0x578a42 },
  reed: { deep: 0x2e4418, body: 0x6a8736, mid: 0x455e24, edge: 0x7b9640, rim: 0xa8c466 },
  weed: { deep: 0x1e382a, body: 0x46744b, mid: 0x2a4a30, edge: 0x577b47, rim: 0x78a460 }
};

// A repeatable scatter, from zero to one. The art is baked once for the whole
// game, but a stone that landed somewhere new on every reload would be a
// different stone, and the swamp should be the same swamp each time it opens.
function scatter(seed, i) {
  const s = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

// The outline of one leaf: a lens, widest a third of the way out and drawn to a
// point at the tip, sampled so it can be filled as a shape. `a` is the direction
// it points in, `len` its length to the tip and `wid` its half-width.
function leafPoints(x, y, len, wid, a, steps = 6) {
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  const nx = -dy;
  const ny = dx;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const bend = Math.sin(Math.PI * Math.pow(t, 0.75)) * wid;
    pts.push({ x: x + dx * len * t + nx * bend, y: y + dy * len * t + ny * bend });
  }
  for (let i = steps - 1; i > 0; i--) {
    const t = i / steps;
    const bend = Math.sin(Math.PI * Math.pow(t, 0.75)) * wid * 0.7;
    pts.push({ x: x + dx * len * t - nx * bend, y: y + dy * len * t - ny * bend });
  }
  return pts;
}

// One leaf, drawn: the blade, its midrib, and — on the side the light is on —
// a lit core inside it, so the canopy has leaves that catch the sun on it.
function leafAt(d, x, y, len, wid, a, pal, lit = 0) {
  d.fillStyle(pal.body, 1);
  d.fillPoints(leafPoints(x, y, len, wid, a), true);
  if (len > 9) {
    d.lineStyle(Math.max(0.5, wid * 0.26), pal.mid, 0.4);
    d.lineBetween(x, y, x + Math.cos(a) * len * 0.86, y + Math.sin(a) * len * 0.86);
  }
  if (lit > 0) {
    d.fillStyle(pal.rim, lit);
    d.fillPoints(leafPoints(x - 0.5, y - 0.7, len * 0.8, wid * 0.42, a, 4), true);
  }
}

// A blade of grass or reed: one leaf, long and narrow, curving as it rises. Drawn
// as a shape rather than a line, so it has a width that tapers to its tip instead
// of ending in the flat end of a stroke.
function bladeAt(d, x, y, len, a, wid, pal, lit = 0) {
  leafAt(d, x, y, len, wid, a, pal, lit);
}

// A cypress frond: a curved spine with pairs of tiny leaflets down it, so it
// reads as one feathery spray of foliage. A single long leaf from the middle of a
// crown reads as a spike of a sunburst, which is exactly what a cypress must not
// look like from above.
function frond(d, x, y, a, len, curve, pal, lit = 0) {
  const steps = 6;
  let px = x;
  let py = y;
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const ang = a + curve * t;
    const nx = px + Math.cos(ang) * (len / steps);
    const ny = py + Math.sin(ang) * (len / steps);
    d.lineStyle(0.9, pal.mid, 0.65);
    d.lineBetween(px, py, nx, ny);
    const side = i % 2 ? 1 : -1;
    const ll = (len / steps) * (1.6 - t * 0.7);
    leafAt(d, nx, ny, ll, ll * 0.24, ang + side * 0.95, pal, lit);
    px = nx;
    py = ny;
  }
}

// The shadow a plant or a stone casts on the ground: down and to the right, since
// the light comes from the upper left. It is laid in three ellipses of falling
// weight rather than one, which is the closest a drawing without a blur can come
// to the soft edge a real shadow has — one flat ellipse reads as a dark puddle
// rather than as shade.
function softShadow(d, cx, cy, w, h, alpha = 0.14) {
  d.fillStyle(0x08130c, alpha * 0.6);
  d.fillEllipse(cx, cy, w * 1.3, h * 1.35);
  d.fillStyle(0x08130c, alpha);
  d.fillEllipse(cx, cy, w, h);
  d.fillStyle(0x08130c, alpha * 0.85);
  d.fillEllipse(cx - w * 0.05, cy - h * 0.1, w * 0.7, h * 0.66);
}

// A canopy seen from above, lit properly: a dark rim, then the body, then a lit
// crown that follows the shape of the foliage rather than a circle laid on it, then
// leaves for texture and a fringe breaking the outline. The lit part is drawn from
// the same wobbling outline as the mass, pushed up and to the left, so the highlight
// has the shape of the leaves that make it — a smooth ellipse of light in the middle
// of a canopy is what makes a tree read as a plastic ball.
function canopy(d, cx, cy, r, pal, seed, squash = 0.9, feathery = false) {
  const shape = (scale, ox, oy) => {
    const pts = [];
    const n = 32;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const lobe =
        1 + (feathery ? 0.07 : 0.13) * Math.sin(a * 5 + seed) + 0.055 * Math.sin(a * 11 + seed * 2);
      const rad = r * lobe * scale * (0.95 + scatter(seed + i, i) * 0.07);
      pts.push({ x: cx + ox + Math.cos(a) * rad, y: cy + oy + Math.sin(a) * rad * squash });
    }
    return pts;
  };
  // The silhouette, a shade darker than the foliage: the edge of a canopy is where no
  // light reaches the leaves at all.
  d.fillStyle(pal.deep, 1);
  d.fillPoints(shape(1.08, 0, 0), true);
  // The body, and the shaded lower right of it.
  d.fillStyle(pal.body, 1);
  d.fillPoints(shape(1, 0, 0), true);
  d.fillStyle(pal.mid, 0.9);
  d.fillPoints(shape(0.92, r * 0.07, r * 0.08), true);
  // The branches under the leaves, showing through where the crown is thin.
  d.lineStyle(Math.max(1.1, r * 0.045), pal.deep, 0.32);
  for (let i = 0; i < 4; i++) {
    const a = -Math.PI / 2 + (i - 1.5) * 0.7;
    d.lineBetween(
      cx + Math.sin(a) * r * 0.08,
      cy + r * squash * 0.34,
      cx + Math.cos(a) * r * 0.8,
      cy + Math.sin(a) * r * 0.55 * squash
    );
  }
  // The lit crown: the same shape, smaller, pushed up and left, in three tones so the
  // light falls off across the foliage instead of stopping at an edge.
  d.fillStyle(pal.edge, 0.72);
  d.fillPoints(shape(0.8, -r * 0.14, -r * 0.17), true);
  d.fillStyle(pal.rim, 0.5);
  d.fillPoints(shape(0.55, -r * 0.24, -r * 0.28), true);
  d.fillStyle(pal.rim, 0.4);
  d.fillPoints(shape(0.3, -r * 0.3, -r * 0.34), true);
  // The leaves the whole of it is made of, small and even: lit marks on the sunny
  // side, dark ones in the shade, so the inside of the crown has texture in it.
  const marks = feathery ? 40 : 90;
  for (let i = 0; i < marks; i++) {
    const a = scatter(seed + 5, i) * Math.PI * 2;
    const rad = r * Math.sqrt(scatter(seed + 8, i)) * 0.94;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad * squash;
    const sunny = x - cx + (y - cy) < -0.1 * r;
    const len = r * (feathery ? 0.3 : 0.14) * (0.7 + scatter(seed + 12, i) * 0.7);
    leafAt(
      d,
      x,
      y,
      len,
      len * (feathery ? 0.14 : 0.34),
      a + (scatter(seed + 15, i) - 0.5) * 0.9,
      sunny ? { body: pal.rim, mid: pal.edge, rim: pal.rim } : { body: pal.deep, mid: 0x000000, rim: pal.mid },
      0
    );
  }
  // The fringe: leaves along the rim, lying out from it at a shallow angle rather
  // than pointing straight out, because leaves at the edge of a canopy overlap it —
  // pointed straight outward they read as a halo of rays.
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2 + scatter(seed + 18, i) * 0.24;
    const rad = r * (0.86 + scatter(seed + 21, i) * 0.2);
    const sunny = Math.cos(a) + Math.sin(a) < -0.2;
    const len = r * (feathery ? 0.3 : 0.2) * (0.75 + scatter(seed + 24, i) * 0.55);
    const side = scatter(seed + 33, i) < 0.5 ? 1 : -1;
    leafAt(
      d,
      cx + Math.cos(a) * rad,
      cy + Math.sin(a) * rad * squash,
      len,
      len * (feathery ? 0.18 : 0.42),
      a + side * (1.0 + scatter(seed + 36, i) * 0.5),
      sunny ? { body: pal.edge, mid: pal.mid, rim: pal.rim } : { body: pal.mid, mid: pal.deep, rim: pal.mid },
      sunny ? 0.4 + scatter(seed + 30, i) * 0.25 : 0
    );
  }
}

// A trunk from where the crown hides it to where it meets the ground: a dark edge
// round it, both sides curving, a lit side on the left, bark in broken ridges, and
// roots that flare out and taper to a point in the mud. A plain brown cone reads as a
// post; the roots and the edge are what make it a trunk.
function trunk(d, cx, top, foot, halfTop, halfFoot, bark, dark, lit, seed = 3) {
  const edge = (side, grow = 0) => {
    const pts = [];
    for (let i = 0; i <= 9; i++) {
      const t = i / 9;
      const w =
        halfTop +
        (halfFoot - halfTop) * Math.pow(t, 2.1) +
        Math.sin(t * 5.5 + (side > 0 ? 0 : 1.7) + seed) * 0.7 +
        grow;
      pts.push({ x: cx + side * w + Math.sin(t * 2.2 + seed) * 1.3, y: top + (foot - top) * t });
    }
    return pts;
  };
  const left = edge(-1);
  const right = edge(1).reverse();
  const leftO = edge(-1, halfTop * 0.16);
  const rightO = edge(1, halfTop * 0.16).reverse();
  // Its edge first: no light reaches the bark at the outline.
  d.fillStyle(dark, 1);
  d.fillPoints(leftO.concat(rightO), true);
  d.fillStyle(bark, 1);
  d.fillPoints(left.concat(right), true);
  // The roots, out of the base and into the mud, each tapering to a point.
  for (let i = 0; i < 5; i++) {
    const side = i < 3 ? -1 : 1;
    const k = i % 3;
    const out = halfFoot * (1.5 + k * 0.5 + scatter(seed + 50, i) * 0.7);
    const drop = 2 + scatter(seed + 60, i) * 5;
    const rootPts = [
      { x: cx + side * halfFoot * 0.35, y: foot - 8 },
      { x: cx + side * halfFoot * 0.95, y: foot - 3 },
      { x: cx + side * out, y: foot + drop },
      { x: cx + side * halfFoot * 0.55, y: foot + 1.5 }
    ];
    d.fillStyle(dark, 1);
    d.fillPoints(rootPts, true);
    d.fillStyle(bark, 1);
    d.fillPoints(
      rootPts.map((p) => ({
        x: cx + (p.x - cx) * 0.9,
        y: p.y - 1
      })),
      true
    );
  }
  // The lit side of the bark, in two steps, and the ridges down the shaded one.
  d.fillStyle(lit, 0.34);
  d.fillPoints(
    [
      { x: left[0].x, y: top },
      { x: left[0].x + halfTop * 0.9, y: top },
      { x: left[9].x + halfFoot * 0.75, y: foot },
      { x: left[9].x, y: foot }
    ],
    true
  );
  d.fillStyle(lit, 0.22);
  d.fillPoints(
    [
      { x: left[0].x + halfTop * 0.7, y: top },
      { x: left[0].x + halfTop * 1.3, y: top },
      { x: left[9].x + halfFoot * 1.1, y: foot },
      { x: left[9].x + halfFoot * 0.7, y: foot }
    ],
    true
  );
  // The bark: short broken ridges rather than long ruled lines, which read as a
  // plank rather than as a tree.
  d.lineStyle(Math.max(0.8, halfTop * 0.14), dark, 0.4);
  for (let i = 0; i < 7; i++) {
    const t0 = 0.06 + scatter(seed + 70, i) * 0.86;
    const t1 = Math.min(0.98, t0 + 0.08 + scatter(seed + 80, i) * 0.2);
    const side = scatter(seed + 90, i) < 0.62 ? 1 : -1;
    const at = (t) => {
      const w = halfTop + (halfFoot - halfTop) * Math.pow(t, 2.1);
      return {
        x: cx + side * w * (0.15 + scatter(seed + 100, i) * 0.7) + Math.sin(t * 2.2 + seed) * 1.3,
        y: top + (foot - top) * t
      };
    };
    const a = at(t0);
    const b = at(t1);
    d.lineBetween(a.x, a.y, b.x, b.y);
  }
}

// A tuft of grass: blades of very different lengths leaning every way, a few of
// them bent right over, and a couple of dead ones among the green. A tuft where
// every blade is the same length and springs from one point reads as a little
// palm, which is what a fan of equal blades is.
function drawGrass(d) {
  // A darker clump at the root of it, so the tuft has a base to spring from.
  d.fillStyle(0x2a4418, 0.5);
  d.fillEllipse(14, 24, 20, 5);
  for (let i = 0; i < 18; i++) {
    const x = 2 + scatter(11, i) * 24;
    const a = -Math.PI / 2 + (scatter(12, i) - 0.5) * 1.75;
    const len = 4 + scatter(13, i) * scatter(13, i + 40) * 22;
    const tone = scatter(14, i);
    const pal = tone < 0.32 ? LEAVES.reed : tone < 0.7 ? LEAVES.weed : LEAVES.bush;
    bladeAt(d, x, 25, len, a, 0.85 + scatter(15, i) * 0.5, pal, scatter(16, i) > 0.4 ? 0.65 : 0);
  }
  // One or two blades broken down and lying in it, in a dry tone.
  for (let i = 0; i < 2; i++) {
    const x = 4 + scatter(17, i) * 20;
    bladeAt(d, x, 25, 10 + scatter(18, i) * 6, -0.25 + scatter(19, i) * 0.5, 0.8, { body: 0x7c7a3c, mid: 0x55552a, rim: 0xa8a45c }, 0);
  }
}

// A stone: an irregular boulder with a lit face turned to the sun, a dark side,
// its speckle and cracks, and moss creeping over it from the shaded side.
function drawStone(d) {
  const pts = [];
  const n = 11;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rx = 15 * (0.9 + scatter(21, i) * 0.22);
    const ry = 9.5 * (0.9 + scatter(22, i) * 0.22);
    pts.push({ x: 22 + Math.cos(a) * rx, y: 19 + Math.sin(a) * ry });
  }
  softShadow(d, 25, 27, 32, 9, 0.16);
  d.fillStyle(0x565c52, 1);
  d.fillPoints(pts, true);
  // The face turned to the light, and the shade behind it.
  d.fillStyle(0x71786b, 0.8);
  d.fillPoints(
    pts.map((p) => ({ x: 22 + (p.x - 22) * 0.55 - 2.5, y: 19 + (p.y - 19) * 0.5 - 2.6 })),
    true
  );
  d.fillStyle(0x363b34, 0.5);
  d.fillEllipse(27, 24, 16, 8);
  // Its speckle, cracks and the grain of the rock.
  for (let i = 0; i < 22; i++) {
    d.fillStyle(i % 3 ? 0x2f352e : 0x8b9284, 0.3 + scatter(23, i) * 0.3);
    d.fillCircle(14 + scatter(24, i) * 18, 12 + scatter(25, i) * 13, 0.5 + scatter(26, i) * 1.1);
  }
  d.lineStyle(1, 0x2a2f28, 0.7);
  d.lineBetween(24, 14, 27, 21);
  d.lineBetween(27, 21, 25, 27);
  d.lineStyle(0.8, 0x2a2f28, 0.5);
  d.lineBetween(17, 19, 24, 22);
  // Moss over its shaded side, and the lit tips of the moss.
  d.fillStyle(0x3c5f2a, 0.85);
  d.fillEllipse(19, 25, 15, 6);
  d.fillStyle(0x5c8a3c, 0.7);
  for (let i = 0; i < 7; i++) {
    d.fillCircle(13 + scatter(27, i) * 13, 23 + scatter(28, i) * 4, 1.2 + scatter(29, i) * 1.4);
  }
}

// A snag: a branch of dead wood half sunk in the mud, its bark split and peeling,
// a hollow where it broke off, and moss along its shaded side.
function drawSnag(d) {
  softShadow(d, 30, 23, 44, 7, 0.14);
  const branch = (x1, y1, x2, y2, w1, w2) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    d.fillStyle(0x4b3a27, 1);
    d.fillPoints(
      [
        { x: x1 + nx * w1, y: y1 + ny * w1 },
        { x: x2 + nx * w2, y: y2 + ny * w2 },
        { x: x2 - nx * w2, y: y2 - ny * w2 },
        { x: x1 - nx * w1, y: y1 - ny * w1 }
      ],
      true
    );
    // The lit top of it, and the dark underside.
    d.lineStyle(Math.max(1, w1 * 0.5), 0x6b533a, 0.85);
    d.lineBetween(x1 + nx * w1 * 0.5, y1 + ny * w1 * 0.5, x2 + nx * w2 * 0.5, y2 + ny * w2 * 0.5);
    d.lineStyle(Math.max(0.8, w1 * 0.28), 0x2a2015, 0.6);
    d.lineBetween(x1 - nx * w1 * 0.6, y1 - ny * w1 * 0.6, x2 - nx * w2 * 0.6, y2 - ny * w2 * 0.6);
  };
  branch(8, 19, 49, 13, 4.5, 3);
  branch(31, 15, 37, 3, 2.6, 1.1);
  branch(19, 17, 12, 6, 2.2, 0.9);
  // The rings of its bark, and the split where it broke.
  d.lineStyle(0.8, 0x2e2113, 0.6);
  for (let i = 0; i < 6; i++) d.lineBetween(14 + i * 6, 15 - i * 0.4, 15 + i * 6, 21 - i * 0.4);
  d.fillStyle(0x1d150c, 0.9);
  d.fillEllipse(49, 13, 4, 3);
  d.fillStyle(0x6b533a, 0.7);
  d.fillEllipse(48, 12, 2, 1.2);
  // Moss along its shaded side.
  d.fillStyle(0x3f6a30, 0.7);
  for (let i = 0; i < 8; i++) {
    d.fillCircle(12 + scatter(31, i) * 34, 19 + scatter(32, i) * 3, 1 + scatter(33, i) * 1.6);
  }
}

// A stand of weed under the water, its fronds bending with the current, soft and
// dim because the light reaches them through the surface.
function drawWeed(d) {
  for (let i = 0; i < 9; i++) {
    const x = 4 + i * 3.6;
    const a = -Math.PI / 2 + Math.sin(i * 1.7) * 0.34;
    const len = 15 + (i % 3) * 9;
    d.globalAlpha = 0.85;
    bladeAt(d, x, 43, len, a, 2.1, LEAVES.weed, i % 2 ? 0.3 : 0);
    // A smaller frond off the stem, so a stand has some depth to it.
    if (i % 2 === 0) {
      d.globalAlpha = 0.7;
      bladeAt(d, x + Math.sin(a) * len * 0.6, 43 - Math.cos(a) * len * 0.6, len * 0.4, a + 0.7, 1.5, LEAVES.weed, 0);
    }
  }
  d.globalAlpha = 1;
}

// The morph the frog is wearing right now, if it is wearing one: its frames are
// the ones baked at boot, and every other morph waits until it is worn.
function wornMorph() {
  try {
    const key = localStorage.getItem('frog-swamp-colour');
    if (!key) return null;
    return MORPHS.find((m) => m.key === key) || null;
  } catch {
    return null;
  }
}

// The frog's poses, its frames and the animations that walk, hop, paddle and
// guard with them. They live out here so a morph worn later can bring its own
// frames and its own animations with it, using exactly the same set the skins
// were baked with at boot.
const FROG_FRAME_UNITS = 100;
const FROG_FRAME_SHIFT = 22;
const FROG_POSES = {
  idle: 'idle',
  'hop-0': 'crouch',
  'hop-1': 'push',
  'hop-2': 'air',
  'hop-3': 'land',
  'walk-0': 'walk0',
  'walk-1': 'walk1',
  'walk-2': 'walk2',
  'walk-3': 'walk3',
  'swim-0': 'swim0',
  'swim-1': 'swim1',
  'swim-2': 'swim2',
  'swim-3': 'swim3',
  'guard-0': 'guard0',
  'guard-1': 'guard1'
};

const FROG_ANIMS = [
  ['hop', 12, ['hop-0', 'hop-1', 'hop-2', 'hop-3']],
  ['walk', 10, ['walk-0', 'walk-1', 'walk-2', 'walk-3']],
  ['swim', 10, ['swim-0', 'swim-1', 'swim-2', 'swim-3']],
  ['guard', 4, ['guard-0', 'guard-1']]
];

// Bakes one skin or morph's frames — its still, its crawl, its gather, its leap,
// its paddle, its guard, and the big title hero — and registers its animations.
// A skin or morph whose frames are already there is left alone, so this is safe
// to call whenever the frog is about to wear something new. A lite bake, for the
// rival frogs, leaves out the guard, the big title hero and the cosmetic
// flutter it never shows. A morph with wings also gets its flutter frames, and
// one with physical accessories gets the same tiny set of baked acc poses, so a
// beat of the wings or a swish of the tail is just another frame of the one frog
// sprite and wears its alpha, scale, rotation and tint exactly as the frog does.
export function ensureFrogFrames(scene, skin, lite = false) {
  if (!skin || !scene || !skin.pal) return;
  const prefix = skin.prefix || '';
  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  const bakeFrog = (key, pose, detail = FROG_PLAY_SCALE, blink = false, wing = 0, motion = 0) => {
    if (scene.textures.exists(key)) return;
    const size = FROG_FRAME_UNITS * detail;
    g.clear();
    g.save();
    g.scaleCanvas(detail, detail);
    g.translateCanvas(FROG_FRAME_SHIFT, FROG_FRAME_SHIFT);
    drawFrog(g, skin.pal, pose, 1, blink, wing, motion);
    g.restore();
    g.generateTexture(key, size, size);
    g.alpha = 1;
  };
  bakeFrog(`${prefix}frog`, 'idle');
  for (const [frame, pose] of Object.entries(FROG_POSES)) {
    if (frame === 'idle') continue;
    if (lite && (frame === 'guard-0' || frame === 'guard-1')) continue;
    bakeFrog(`${prefix}frog-${frame}`, pose);
  }
  // A blink: the same still pose with its eyes closed, baked with the rest of
  // the frog's frames so the resting frog can close its eyes for a moment.
  bakeFrog(`${prefix}frog-blink`, 'idle', FROG_PLAY_SCALE, true);
  // The title screen's hero: the same still pose at three times the detail,
  // awake, with its eyes closed for its blink, and with its wings lifted a few
  // degrees for the gentle flutter it gives on the lily pad.
  const bakeHero = (key, blink, wing = 0, motion = 0) => {
    if (scene.textures.exists(key)) return;
    const D = FROG_HERO_FRAME / FROG_FRAME_UNITS;
    g.clear();
    g.save();
    g.scaleCanvas(D, D);
    g.translateCanvas(FROG_FRAME_SHIFT, FROG_FRAME_SHIFT);
    drawFrog(g, skin.pal, 'idle', 1, blink, wing, motion);
    g.restore();
    g.generateTexture(key, FROG_HERO_FRAME, FROG_HERO_FRAME);
    g.alpha = 1;
  };
  if (!lite) {
    bakeHero(`${prefix}frog-hero`, false);
    bakeHero(`${prefix}frog-hero-blink`, true);
  }
  // The wing flutter frames, only for a morph that wears wings. Each baked pose
  // lifts the wings a little from their shoulder-blade roots, or sweeps them
  // back, so the eyes and every other marking stay exactly where they were.
  const wingStyle = lite ? null : wingStyleOf(skin.pal);
  if (wingStyle) {
    for (const [name, wing] of WING_STATES) {
      bakeFrog(`${prefix}frog-wing-${name}`, 'idle', FROG_PLAY_SCALE, false, wing);
      bakeHero(`${prefix}frog-hero-wing-${name}`, false, wing);
    }
    // The crawl and the paddle: the wings beat twice across the four-frame
    // step, lighter on the shimmering moth wings.
    const moving = wingStyle === 'shimmer' ? [0.68, 0.12, 0.76, 0.08] : [0.9, 0.16, 0.86, 0.1];
    for (const [name, poses] of [
      ['walk', ['walk0', 'walk1', 'walk2', 'walk3']],
      ['swim', ['swim0', 'swim1', 'swim2', 'swim3']]
    ]) {
      poses.forEach((pose, i) =>
        bakeFrog(`${prefix}frog-${name}-wing-${i}`, pose, FROG_PLAY_SCALE, false, moving[i])
      );
    }
    bakeFrog(`${prefix}frog-guard-wing-0`, 'guard0', FROG_PLAY_SCALE, false, moving[0] * 0.85);
    bakeFrog(`${prefix}frog-guard-wing-1`, 'guard1', FROG_PLAY_SCALE, false, moving[1]);
    // The leap: the push starts the wings opening, the air spreads them wide and
    // beats between wide and half-spread, and the landing folds them back down.
    bakeFrog(`${prefix}frog-hop-wing-1`, 'push', FROG_PLAY_SCALE, false, 0.45);
    bakeFrog(`${prefix}frog-hop-wing-2a`, 'air', FROG_PLAY_SCALE, false, 1);
    bakeFrog(`${prefix}frog-hop-wing-2b`, 'air', FROG_PLAY_SCALE, false, 0.45);
    bakeFrog(`${prefix}frog-hop-wing-3`, 'land', FROG_PLAY_SCALE, false, -0.26);
  }
  // The accessory motion frames, only for a morph wearing physical add-ons. The
  // same three small states (sway left, sway right, flare) are baked for the
  // still pose and the title hero, with matching hop and swim frames, so the
  // tail, mane, floating gear or scythe keeps its motion at no per-frame cost.
  const accStyle = lite ? null : accStyleOf(skin.pal);
  if (accStyle) {
    for (const [name, motion] of ACC_STATES) {
      bakeFrog(`${prefix}frog-acc-${name}`, 'idle', FROG_PLAY_SCALE, false, 0, motion);
      bakeHero(`${prefix}frog-hero-acc-${name}`, false, 0, motion);
    }
    bakeFrog(`${prefix}frog-hop-acc-1`, 'push', FROG_PLAY_SCALE, false, 0, 2);
    bakeFrog(`${prefix}frog-hop-acc-2a`, 'air', FROG_PLAY_SCALE, false, 0, -1);
    bakeFrog(`${prefix}frog-hop-acc-2b`, 'air', FROG_PLAY_SCALE, false, 0, 1);
    bakeFrog(`${prefix}frog-hop-acc-2f`, 'air', FROG_PLAY_SCALE, false, 0, 2);
    bakeFrog(`${prefix}frog-hop-acc-3`, 'land', FROG_PLAY_SCALE, false, 0, 1);
    for (let i = 0; i < 4; i++) {
      bakeFrog(`${prefix}frog-swim-acc-${i}`, `swim${i}`, FROG_PLAY_SCALE, false, 0, i % 2 ? 1 : -1);
    }
    if (wingStyle) {
      // Winged morphs with physical add-ons get the combined air and paddle
      // frames too, so both flutter together on a hop and in open water.
      for (let i = 0; i < 4; i++) {
        const w = wingStyle === 'shimmer' ? [0.68, 0.12, 0.76, 0.08][i] : [0.9, 0.16, 0.86, 0.1][i];
        bakeFrog(`${prefix}frog-swim-wing-acc-${i}`, `swim${i}`, FROG_PLAY_SCALE, false, w, i % 2 ? 1 : -1);
      }
      bakeFrog(`${prefix}frog-hop-wing-acc-1`, 'push', FROG_PLAY_SCALE, false, 0.45, 2);
      bakeFrog(`${prefix}frog-hop-wing-acc-2a`, 'air', FROG_PLAY_SCALE, false, 1, -1);
      bakeFrog(`${prefix}frog-hop-wing-acc-2b`, 'air', FROG_PLAY_SCALE, false, 0.45, 1);
      bakeFrog(`${prefix}frog-hop-wing-acc-2f`, 'air', FROG_PLAY_SCALE, false, 1, 2);
      bakeFrog(`${prefix}frog-hop-wing-acc-3`, 'land', FROG_PLAY_SCALE, false, -0.26, 1);
    }
  }
  g.destroy();
  for (const [name, rate, frames] of FROG_ANIMS) {
    const key = `${prefix}frog-${name}`;
    if (scene.anims.exists(key)) continue;
    const list = frames.map((f) => `${prefix}frog-${f}`);
    if (!list.every((f) => scene.textures.exists(f))) continue;
    scene.anims.create({ key, frames: list.map((f) => ({ key: f })), frameRate: rate, repeat: -1 });
    ANIMS.add(key);
  }
  // The wing beat that plays over the crawl, the paddle or the guard: one cycle
  // only, so it ends on the leg cycle's own next beat and the ordinary
  // animation takes over cleanly. Every key carries the morph's own prefix and
  // is made only once, so switching morphs never makes a duplicate.
  if (wingStyle) {
    const wingAnims = [
      ['walk-wing', 10, ['walk-wing-0', 'walk-wing-1', 'walk-wing-2', 'walk-wing-3']],
      ['swim-wing', 10, ['swim-wing-0', 'swim-wing-1', 'swim-wing-2', 'swim-wing-3']],
      ['guard-wing', wingStyle === 'shimmer' ? 10 : 7, ['guard-wing-0', 'guard-wing-1']]
    ];
    for (const [name, rate, frames] of wingAnims) {
      const key = `${prefix}frog-${name}`;
      if (!scene.anims.exists(key)) {
        const list = frames.map((f) => `${prefix}frog-${f}`);
        if (!list.every((f) => scene.textures.exists(f))) continue;
        scene.anims.create({ key, frames: list.map((f) => ({ key: f })), frameRate: rate, repeat: 0 });
      }
      ANIMS.add(key);
    }
  }
  // The paddle with the accessory motion looping, and the combined wing-and-
  // accessory paddle for winged morphs with add-ons: one cycle only when it
  // plays over a wing beat, so the ordinary swim then takes over cleanly.
  if (accStyle) {
    const accAnims = [['swim-acc', 10, -1, ['swim-acc-0', 'swim-acc-1', 'swim-acc-2', 'swim-acc-3']]];
    if (wingStyle) {
      accAnims.push([
        'swim-wing-acc',
        10,
        0,
        ['swim-wing-acc-0', 'swim-wing-acc-1', 'swim-wing-acc-2', 'swim-wing-acc-3']
      ]);
    }
    for (const [name, rate, repeat, frames] of accAnims) {
      const key = `${prefix}frog-${name}`;
      if (!scene.anims.exists(key)) {
        const list = frames.map((f) => `${prefix}frog-${f}`);
        if (!list.every((f) => scene.textures.exists(f))) continue;
        scene.anims.create({ key, frames: list.map((f) => ({ key: f })), frameRate: rate, repeat });
      }
      ANIMS.add(key);
    }
  }
}

// The colours of the swamp's one gem stone in two lights: the teal jewel a slain
// creature leaves behind, and the gold one the menus count it in. Each carries its
// own light, the five facets of a cut stone from the table down to the point, and
// the dark rim that keeps it crisp on bright water.
const GEM_TEAL = {
  glow: 0x1fd1cc,
  rim: 0x04453b,
  line: 0xd6fff5,
  table: 0x8bf0d6,
  top: 0x16a08a,
  lit: 0x2ec2a4,
  mid: 0x0f7f6c,
  dark: 0x0a5f52
};
const GEM_GOLD = {
  glow: 0xf3d83b,
  rim: 0x5c4004,
  line: 0xfff6cf,
  table: 0xfff3a8,
  top: 0xe6c62c,
  lit: 0xf6de55,
  mid: 0xd9b41f,
  dark: 0xa87c0c
};

// A cut jewel, drawn at the middle of an 18-unit box: a flat table on top, a
// girdle round its widest, and five facets fanned down to a point, with a light
// of its own behind it and a glint where the table catches the light. It is drawn
// once per colour at twice the detail, so its edges stay clean at any size.
function drawGem(d, cols, cx = 9, cy = 9, u = 1) {
  const X = (x) => cx + x * u;
  const Y = (y) => cy + y * u;
  // Its own light, so the stone reads as something lit rather than a flat shape.
  d.fillStyle(cols.glow, 0.09);
  d.fillCircle(cx, cy, 8.6 * u);
  d.fillStyle(cols.glow, 0.13);
  d.fillCircle(cx, cy, 6.1 * u);
  // The facets, fanned from the middle of the girdle: table, crown, pavilion.
  const tl = [-2.6, -6.8];
  const tr = [2.6, -6.8];
  const rg = [5.2, -0.8];
  const pt = [0, 6.6];
  const lg = [-5.2, -0.8];
  const mid = [0, -0.8];
  const face = (a, b, col) => {
    d.fillStyle(col, 1);
    d.fillTriangle(X(a[0]), Y(a[1]), X(b[0]), Y(b[1]), X(mid[0]), Y(mid[1]));
  };
  face(tl, tr, cols.table);
  face(tr, rg, cols.top);
  face(rg, pt, cols.dark);
  face(pt, lg, cols.mid);
  face(lg, tl, cols.lit);
  // The cut lines between the facets, then the dark rim of the stone.
  d.lineStyle(0.7 * u, cols.line, 0.4);
  for (const p of [tl, tr, rg, pt, lg]) {
    d.lineBetween(X(mid[0]), Y(mid[1]), X(p[0]), Y(p[1]));
  }
  d.lineStyle(1.1 * u, cols.rim, 0.95);
  d.lineBetween(X(tl[0]), Y(tl[1]), X(tr[0]), Y(tr[1]));
  d.lineBetween(X(tr[0]), Y(tr[1]), X(rg[0]), Y(rg[1]));
  d.lineBetween(X(rg[0]), Y(rg[1]), X(pt[0]), Y(pt[1]));
  d.lineBetween(X(pt[0]), Y(pt[1]), X(lg[0]), Y(lg[1]));
  d.lineBetween(X(lg[0]), Y(lg[1]), X(tl[0]), Y(tl[1]));
  // The glint: a small four-point star and one bright speck on the table.
  const gx = X(-1.7);
  const gy = Y(-4.6);
  d.fillStyle(0xffffff, 0.85);
  d.fillTriangle(gx - 1.7 * u, gy, gx, gy - 2.3 * u, gx + 1.7 * u, gy);
  d.fillTriangle(gx - 1.4 * u, gy, gx, gy + 2.1 * u, gx + 1.4 * u, gy);
  d.fillCircle(gx, gy, 0.55 * u);
}

export function makeArt(scene) {
  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  const bake = (key, w, h, draw) => {
    g.clear();
    draw(g);
    g.generateTexture(key, w, h);
    // A see-through frog leaves the one shared graphics at its own alpha: put
    // it back, so the next texture it bakes is laid down solid.
    g.alpha = 1;
  };
  // Art is drawn at twice the size it is shown at, and the creatures are placed
  // at half scale: their edges, scales and claws stay sharp when the camera
  // zooms in on them instead of blurring into soft blobs. The frog and the
  // bullfrog are left as they are drawn: their frames are the most detailed in
  // the swamp already, and the frog has a physics body measured in its pixels.
  const DETAIL = 2;
  const bakeDetailed = (key, w, h, draw) => {
    bake(key, w * DETAIL, h * DETAIL, (d) => {
      d.save();
      d.scaleCanvas(DETAIL, DETAIL);
      draw(d);
      d.restore();
    });
  };

  // Ground: four variants of each kind's detail, so the swamp never repeats in
  // an obvious grid. The colour under them is the field, baked for each swamp as
  // it starts.
  for (const [type, p] of Object.entries(GROUND)) {
    for (let v = 0; v < 4; v++) {
      scene.textures.addCanvas(`tile-${type}-${v}`, tileCanvas(p, type));
    }
  }

  // The player's frog: still, crawling, gathering to leap, mid-air and paddling.
  // The hop is a gather, a stretch and a landing; the crawl steps one side then
  // the other; the paddle sculls its feet out and back.
  //
  // The frames are baked on a canvas wider than the frog, shifted so the frog
  // sits at its centre: its legs reach well outside its body, and on a tight
  // canvas their feet would be cut off.
  const FROG_FRAME = 100;
  const FROG_SHIFT = 22;
  const bakeFrog = (key, pal, pose, k = 1, size = FROG_FRAME, shift = FROG_SHIFT, detail = 1) => {
    bake(key, size * detail, size * detail, (d) => {
      d.save();
      d.scaleCanvas(detail, detail);
      d.translateCanvas(shift, shift);
      drawFrog(d, pal, pose, k);
      d.restore();
    });
  };
  // The frog on the title screen: the same still pose drawn at three times the
  // detail, so it stays sharp and clean when it is shown large and floating on
  // the start page.
  const bakeHero = (key, pal) => {
    const D = FROG_HERO_FRAME / FROG_FRAME;
    bake(key, FROG_HERO_FRAME, FROG_HERO_FRAME, (d) => {
      d.save();
      d.scaleCanvas(D, D);
      d.translateCanvas(FROG_SHIFT, FROG_SHIFT);
      drawFrog(d, pal, 'idle');
      d.restore();
    });
  };
  const frogFrames = {
    idle: 'idle',
    'hop-0': 'crouch',
    'hop-1': 'push',
    'hop-2': 'air',
    'hop-3': 'land',
    'walk-0': 'walk0',
    'walk-1': 'walk1',
    'walk-2': 'walk2',
    'walk-3': 'walk3',
    'swim-0': 'swim0',
    'swim-1': 'swim1',
    'swim-2': 'swim2',
    'swim-3': 'swim3',
    // The crouch guard on land: two slow frames of the frog tucked low behind
    // its guard.
    'guard-0': 'guard0',
    'guard-1': 'guard1'
  };
  // The player's frog in every skin and in the morph worn now. Only the six rank
  // skins and the worn morph are baked here: a hundred and fifty morphs baked at
  // boot would be a long pause and a lot of textures, so the rest are baked the
  // moment they are worn or looked at (ensureFrogFrames above).
  for (const skin of [...SKINS, wornMorph()].filter(Boolean)) {
    ensureFrogFrames(scene, skin);
  }

  // Rival frogs: the same shape in other colours, walking and hopping.
  const rivals = [
    { body: 0x8c9a4c, dark: 0x3d4a1e, light: 0xc9a24a, leg: 0x6f8038 },
    { body: 0x6f8fb0, dark: 0x2c4257, light: 0xa8cfe8, leg: 0x54769a },
    { body: 0xb07a4a, dark: 0x5a3518, light: 0xe0a878, leg: 0x946038 }
  ];
  rivals.forEach((pal, i) => {
    bakeFrog(`rival-${i}-0`, pal, 'walk0', 1, FROG_FRAME, FROG_SHIFT, FROG_PLAY_SCALE);
    bakeFrog(`rival-${i}-1`, pal, 'walk1', 1, FROG_FRAME, FROG_SHIFT, FROG_PLAY_SCALE);
    bakeFrog(`rival-${i}-2`, pal, 'hop', 1, FROG_FRAME, FROG_SHIFT, FROG_PLAY_SCALE);
  });
  bakeFrog('rival', rivals[0], 'idle', 1, FROG_FRAME, FROG_SHIFT, FROG_PLAY_SCALE);

  // Snakes: a few skins, each with two frames of the same slither. Their long
  // bodies are what tells them apart from the leeches.
  SNAKES.forEach((pal, v) => {
    const skin = 'abc'[v];
    const phases = [0, 1.6, 3.2, 4.8];
    const tongue = [0, 7, 10, 4];
    phases.forEach((phase, i) => {
      bakeDetailed(`snake-${skin}-${i}`, 108, 34, (d) => drawSnake(d, phase, pal, tongue[i]));
    });
    bakeDetailed(`snake-${skin}`, 108, 34, (d) => drawSnake(d, 0, pal, 0));
  });

  // The baked frames: each look gets its own eight swim frames, eight fast
  // swim frames, four rest, three bite and two turn frames, named the way the
  // game already expects. The drawings are in working units of the screen, so
  // the frames are baked at 320 × 136 and the sprites placed at the gator's
  // 0.62 scale (see creatures.js): about 191 px long and 41 tall on screen,
  // with its centre in the middle of the frame.
  GATORS.forEach((pal, v) => {
    const skin = GATOR_SKINS[v];
    const gw = GATOR_FRAME_W, gh = GATOR_FRAME_H;
    // swim 0..7, and a brisker, harder-beating set for when the gator is on
    // the chase
    for (let i = 0; i < 8; i++) {
      bake(`gator-${skin}-${i}`, gw, gh, (d) => drawGatorPro(d, pal, { swim: i }));
      bake(`gator-${skin}-fast-${i}`, gw, gh, (d) =>
        drawGatorPro(d, pal, { swim: i, fast: true })
      );
    }
    // the static closed frame the creature starts with
    bake(`gator-${skin}`, gw, gh, (d) => drawGatorPro(d, pal, {}));
    // rest 0..3
    for (let i = 0; i < 4; i++) {
      bake(`gator-${skin}-rest-${i}`, gw, gh, (d) =>
        drawGatorPro(d, pal, { rest: i })
      );
    }
    // bite 0 closed / 1 open hold / 2 snap; the opening stages run from
    // Break (0.34) through Lift (0.70) and Hold (0.94) to the full hold (1)
    bake(`gator-${skin}-bite-0`, gw, gh, (d) => drawGatorPro(d, pal, { bite: 0 }));
    bake(`gator-${skin}-bite-1`, gw, gh, (d) => drawGatorPro(d, pal, { bite: 1, amount: 1 }));
    bake(`gator-${skin}-bite-2`, gw, gh, (d) => drawGatorPro(d, pal, { bite: 2 }));
    bake(`gator-${skin}-open-1`, gw, gh, (d) => drawGatorPro(d, pal, { bite: 1, amount: 0.34 }));
    bake(`gator-${skin}-open-2`, gw, gh, (d) => drawGatorPro(d, pal, { bite: 1, amount: 0.7 }));
    bake(`gator-${skin}-open-3`, gw, gh, (d) => drawGatorPro(d, pal, { bite: 1, amount: 0.94 }));
    bake(`gator-${skin}-open-4`, gw, gh, (d) => drawGatorPro(d, pal, { bite: 1, amount: 1 }));
    // turn 0..1
    for (let i = 0; i < 2; i++) {
      bake(`gator-${skin}-turn-${i}`, gw, gh, (d) =>
        drawGatorPro(d, pal, { turn: i })
      );
    }
  });

  // Bugs and the rest of the swamp's life, drawn in detail for the same reason.
  bakeDetailed('mosquito-0', 28, 22, (d) => drawMosquito(d, 0));
  bakeDetailed('mosquito-1', 28, 22, (d) => drawMosquito(d, 1));
  bakeDetailed('mosquito-2', 28, 22, (d) => drawMosquito(d, 2));
  bakeDetailed('mosquito-3', 28, 22, (d) => drawMosquito(d, 3));
  bakeDetailed('mosquito', 28, 22, (d) => drawMosquito(d, 0));
  bakeDetailed('fly-0', 26, 20, (d) => drawFly(d, 0));
  bakeDetailed('fly-1', 26, 20, (d) => drawFly(d, 1));
  bakeDetailed('fly-2', 26, 20, (d) => drawFly(d, 2));
  bakeDetailed('fly-3', 26, 20, (d) => drawFly(d, 3));
  bakeDetailed('fly', 26, 20, (d) => drawFly(d, 0));
  DRAGONFLIES.forEach((pal, v) => {
    bakeDetailed(`dragonfly-${v}-0`, 60, 44, (d) => drawDragonfly(d, 0, pal));
    bakeDetailed(`dragonfly-${v}-1`, 60, 44, (d) => drawDragonfly(d, 1, pal));
    bakeDetailed(`dragonfly-${v}-2`, 60, 44, (d) => drawDragonfly(d, 2, pal));
    bakeDetailed(`dragonfly-${v}-3`, 60, 44, (d) => drawDragonfly(d, 3, pal));
    bakeDetailed(`dragonfly-${v}`, 60, 44, (d) => drawDragonfly(d, 0, pal));
  });
  bakeDetailed('dragonfly', 60, 44, (d) => drawDragonfly(d, 0));
  bakeDetailed('firefly-0', 24, 20, (d) => drawFirefly(d, 0));
  bakeDetailed('firefly-1', 24, 20, (d) => drawFirefly(d, 1));
  bakeDetailed('firefly-2', 24, 20, (d) => drawFirefly(d, 2));
  bakeDetailed('firefly-3', 24, 20, (d) => drawFirefly(d, 3));
  bakeDetailed('firefly', 24, 20, (d) => drawFirefly(d, 0));
  // The shadow a flying bug throws on the ground below it: a soft dark spot, wider
  // than it is tall, laid in three ellipses of falling weight so it has no hard edge
  // — a blob with a clean rim would read as a stain rather than as a shadow.
  {
    const cv = document.createElement('canvas');
    cv.width = 48;
    cv.height = 32;
    const d2 = cv.getContext('2d');
    const g2 = d2.createRadialGradient(24, 16, 0, 24, 16, 24);
    g2.addColorStop(0, 'rgba(4,10,7,0.85)');
    g2.addColorStop(0.55, 'rgba(4,10,7,0.4)');
    g2.addColorStop(1, 'rgba(4,10,7,0)');
    d2.fillStyle = g2;
    d2.save();
    d2.translate(24, 16);
    d2.scale(1, 0.66);
    d2.beginPath();
    d2.arc(0, 0, 24, 0, Math.PI * 2);
    d2.fill();
    d2.restore();
    scene.textures.addCanvas('flying-shade', cv);
  }

  // Beetles come in a few colours, each drawn flying: six frames through one beat of
  // the hind wings, so the blur of a flutter has somewhere to come from — four frames
  // of a wing that rolls as it beats reads as a flip, not a beat.
  BEETLES.forEach((b, v) => {
    const frame = (f) => (d) => {
      d.save();
      d.translateCanvas(34, 32);
      drawBeetle(d, b, f);
      d.restore();
    };
    for (let f = 0; f < BEETLE_FRAMES; f++) {
      bakeDetailed(`beetle-${v}-${f}`, 64, 64, frame(f / BEETLE_FRAMES));
    }
    // Its walk: the cases shut and the wings away, the legs stepping.
    for (let f = 0; f < BEETLE_WALK_FRAMES; f++) {
      bakeDetailed(`beetle-${v}-walk-${f}`, 64, 64, (d) => {
        d.save();
        d.translateCanvas(34, 32);
        drawBeetle(d, b, 0, f);
        d.restore();
      });
    }
    bakeDetailed(`beetle-${v}`, 64, 64, frame(0));
  });
  bakeDetailed('leech-0', 44, 18, (d) => drawLeech(d, 0));
  bakeDetailed('leech-1', 44, 18, (d) => drawLeech(d, 1.2));
  bakeDetailed('leech-2', 44, 18, (d) => drawLeech(d, 2.4));
  bakeDetailed('leech-3', 44, 18, (d) => drawLeech(d, 3.6));
  bakeDetailed('leech', 44, 18, (d) => drawLeech(d, 0));

  // Birds and turtles.
  bakeDetailed('duck-0', 48, 52, (d) => drawDuck(d, 0));
  bakeDetailed('duck-1', 48, 52, (d) => drawDuck(d, 1.6));
  bakeDetailed('duck', 48, 52, (d) => drawDuck(d, 0));
  bakeDetailed('duckling-0', 24, 24, (d) => drawDuckling(d, 0));
  bakeDetailed('duckling-1', 24, 24, (d) => drawDuckling(d, 1.2));
  bakeDetailed('duckling', 24, 24, (d) => drawDuckling(d, 0));
  // Herons: standing with the wings folded, and four frames of their flight.
  bakeDetailed('heron', 104, 92, (d) => drawHeron(d, 0));
  bakeDetailed('heron-0', 104, 92, (d) => drawHeron(d, 1));
  bakeDetailed('heron-1', 104, 92, (d) => drawHeron(d, 2));
  bakeDetailed('heron-2', 104, 92, (d) => drawHeron(d, 3));
  bakeDetailed('heron-3', 104, 92, (d) => drawHeron(d, 4));
  // Turtles: a few shells, each with four frames of its slow walk, and the
  // shell alone it tucks into when it hides.
  TURTLES.forEach((pal, v) => {
    const skin = 'abc'[v];
    for (let i = 0; i < 4; i++) {
      bakeDetailed(`turtle-${skin}-${i}`, 68, 56, (d) => drawTurtle(d, i, pal));
    }
    bakeDetailed(`turtle-${skin}`, 68, 56, (d) => drawTurtle(d, 0, pal));
    bakeDetailed(`turtle-${skin}-shell`, 68, 56, (d) => drawTurtle(d, 0, pal, true));
  });

  // The bullfrog: the swamp's boss, in a handful of dark, red and aggressive
  // morphs, each with glowing red eyes and spikes along its back. The morph is
  // shuffled every level, so its frames are baked under each morph's own prefix,
  // and it is drawn in the same poses as the frog: still and blinking, walk,
  // crouch, hop, land and swim, so it moves like the frog it fights.
  const bakeBull = (key, pal, pose, blink = false, motion = 0) => {
    const size = 124 * FROG_PLAY_SCALE;
    bake(key, size, size, (d) => {
      d.save();
      d.scaleCanvas(FROG_PLAY_SCALE, FROG_PLAY_SCALE);
      d.translateCanvas(20, 20);
      drawFrog(d, pal, pose, BULL_SCALE, blink, 0, motion);
      d.restore();
    });
  };
  for (const m of BOSS_MORPHS) {
    const pre = m.prefix;
    bakeBull(`${pre}bullfrog`, m.pal, 'idle');
    bakeBull(`${pre}bullfrog-blink`, m.pal, 'idle', true);
    // One baked ready-shift frame for the idle sword flare, and the hop frames
    // already carry the ready-shift and flare so the blades move with a leap.
    bakeBull(`${pre}bullfrog-acc`, m.pal, 'idle', false, 2);
    bakeBull(`${pre}bullfrog-walk-0`, m.pal, 'walk0');
    bakeBull(`${pre}bullfrog-walk-1`, m.pal, 'walk1');
    bakeBull(`${pre}bullfrog-walk-2`, m.pal, 'walk2');
    bakeBull(`${pre}bullfrog-walk-3`, m.pal, 'walk3');
    bakeBull(`${pre}bullfrog-hop-0`, m.pal, 'crouch', false, -1);
    bakeBull(`${pre}bullfrog-hop-1`, m.pal, 'push', false, 2);
    bakeBull(`${pre}bullfrog-hop-2`, m.pal, 'air', false, 2);
    bakeBull(`${pre}bullfrog-hop-3`, m.pal, 'land', false, 1);
    bakeBull(`${pre}bullfrog-swim-0`, m.pal, 'swim0');
    bakeBull(`${pre}bullfrog-swim-1`, m.pal, 'swim1');
    bakeBull(`${pre}bullfrog-swim-2`, m.pal, 'swim2');
    bakeBull(`${pre}bullfrog-swim-3`, m.pal, 'swim3');
  }

  // Trees, in a few kinds, so the swamp is never all one sort of tree: a tupelo
  // with a close dark crown, a broad swamp oak hung with blossoms, a dead snag of
  // bare wood, and a bald cypress with a soft feathery one.
  //
  // A swamp tupelo: a tall trunk flaring into its roots, and a close, dark crown
  // of small pointed leaves, so it reads as a tree full of leaf rather than a
  // green ball on a stick.
  bake('tree-0', 120, 140, (d) => {
    softShadow(d, 68, 128, 78, 19, 0.15);
    trunk(d, 60, 72, 126, 9, 15, 0x3b2a1a, 0x1d1309, 0x6a5138, 1);
    canopy(d, 60, 52, 50, LEAVES.tupelo, 7, 0.9);
    // A few leaves hanging below the crown, and moss on the shaded trunk.
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.25 + scatter(7, i + 700) * 0.55);
      leafAt(d, 60 + Math.cos(a) * 30, 54 + Math.sin(a) * 30, 11, 4, a + 1.4, LEAVES.tupelo, 0);
    }
    d.fillStyle(0x3f6a30, 0.5);
    d.fillEllipse(67, 104, 6, 16);
  });

  // A broad swamp oak: a shorter, thicker trunk under a wide, paler crown with the
  // sun along its upper edge, hung with small blossoms.
  bake('tree-1', 120, 140, (d) => {
    softShadow(d, 70, 128, 84, 18, 0.15);
    trunk(d, 60, 80, 126, 10, 15, 0x3f2e1c, 0x241809, 0x745738, 4);
    canopy(d, 60, 56, 52, LEAVES.oak, 9, 0.88);
    // Its blossoms, over the leaves, thicker on the side the light is on.
    for (let i = 0; i < 14; i++) {
      const a = scatter(9, i + 800) * Math.PI * 2;
      const rad = 47 * (0.25 + scatter(9, i + 820) * 0.62);
      const x = 60 + Math.cos(a) * rad;
      const y = 58 + Math.sin(a) * rad * 0.9;
      d.fillStyle(0xf6e8f0, 0.92);
      d.fillCircle(x, y, 1.8 + scatter(9, i + 840) * 1.1);
      d.fillStyle(0xf2c230, 0.8);
      d.fillCircle(x, y, 0.8);
    }
  });

  // A dead snag: bare wood bleached by the weather, its trunk leaning and flaring
  // into its roots, its limbs broken off in stubs, the bark split into plates, a
  // hollow where the top broke away, and moss creeping up the shaded side.
  bake('tree-2', 120, 140, (d) => {
    softShadow(d, 66, 128, 66, 16, 0.14);
    // A limb: two lengths rather than one, so it bends where it grew, and it tapers
    // all the way to the break.
    const limb = (x1, y1, x2, y2, x3, y3, w) => {
      const seg = (ax, ay, bx, by, w1, w2) => {
        const dx = bx - ax;
        const dy = by - ay;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        d.fillStyle(0x4a3a28, 1);
        d.fillPoints(
          [
            { x: ax + nx * w1, y: ay + ny * w1 },
            { x: bx + nx * w2, y: by + ny * w2 },
            { x: bx - nx * w2, y: by - ny * w2 },
            { x: ax - nx * w1, y: ay - ny * w1 }
          ],
          true
        );
        // The lit upper edge of it, and the dark under edge.
        d.lineStyle(Math.max(0.7, w1 * 0.4), 0x6f5a42, 0.5);
        d.lineBetween(ax + nx * w1 * 0.45, ay + ny * w1 * 0.45, bx + nx * w2 * 0.3, by + ny * w2 * 0.3);
        d.lineStyle(Math.max(0.6, w1 * 0.22), 0x2a2015, 0.5);
        d.lineBetween(ax - nx * w1 * 0.7, ay - ny * w1 * 0.7, bx - nx * w2 * 0.55, by - ny * w2 * 0.55);
      };
      seg(x1, y1, x2, y2, w, w * 0.62);
      seg(x2, y2, x3, y3, w * 0.62, w * 0.26);
      // The broken end of it: pale wood where it snapped.
      d.fillStyle(0x8a7452, 0.8);
      d.fillEllipse(x3, y3, w * 0.9, w * 0.7);
      d.fillStyle(0x2a2015, 0.75);
      d.fillEllipse(x3 + 0.5, y3 + 0.4, w * 0.45, w * 0.35);
    };
    // The trunk, leaning a little, its edges curved and its base flaring into its
    // roots rather than stepping out into a wedge.
    const trunkEdge = (side) => {
      const pts = [];
      for (let i = 0; i <= 9; i++) {
        const t = i / 9;
        const w = 5 + 6 * Math.pow(t, 2.2) + Math.sin(t * 6 + (side > 0 ? 0.4 : 2.1)) * 0.7;
        pts.push({ x: 60 + side * w + Math.sin(t * 2.2 + 1) * 1.4 + t * 2, y: 38 + (126 - 38) * t });
      }
      return pts;
    };
    d.fillStyle(0x4a3a28, 1);
    d.fillPoints(trunkEdge(-1).concat(trunkEdge(1).reverse()), true);
    // The plates the bark has split into, and the lit side of it.
    d.fillStyle(0x705a41, 0.45);
    d.fillPoints(
      [
        { x: 55, y: 126 },
        { x: 58, y: 126 },
        { x: 59, y: 38 },
        { x: 56, y: 38 }
      ],
      true
    );
    d.lineStyle(0.9, 0x2b2115, 0.45);
    for (let i = 0; i < 6; i++) {
      const t = i / 6;
      d.lineBetween(55 + t * 12, 122, 58 + t * 6, 42);
    }
    d.lineStyle(0.8, 0x2b2115, 0.35);
    for (let i = 0; i < 9; i++) {
      const y = 48 + i * 9;
      d.lineBetween(56 + scatter(41, i) * 3, y, 64 + scatter(41, i + 9) * 3, y + 2.5);
    }
    // Its roots, out of the base into the mud.
    for (let i = 0; i < 4; i++) {
      const side = i < 2 ? -1 : 1;
      d.fillStyle(0x4a3a28, 1);
      d.fillPoints(
        [
          { x: 60 + side * 6, y: 120 },
          { x: 60 + side * 11, y: 124 },
          { x: 60 + side * (18 + scatter(41, i + 40) * 10), y: 132 + scatter(41, i + 44) * 2 },
          { x: 60 + side * 8, y: 126 }
        ],
        true
      );
    }
    // Its limbs, and the one that broke off at the top.
    limb(62, 66, 88, 40, 100, 22, 3.6);
    limb(60, 80, 36, 54, 26, 34, 3.2);
    limb(63, 44, 58, 18, 55, 12, 2.2);
    limb(63, 48, 78, 26, 84, 20, 1.8);
    // The hollow where its top broke away.
    d.fillStyle(0x1f180f, 0.9);
    d.fillEllipse(63, 40, 9, 5);
    d.fillStyle(0x0f0b06, 0.8);
    d.fillEllipse(63, 40, 5.5, 3);
    d.fillStyle(0x705a41, 0.55);
    d.fillEllipse(61, 38.6, 3, 1.4);
    // Knots in the wood, and the moss creeping up its shaded side.
    d.fillStyle(0x2b2115, 0.9);
    d.fillCircle(59, 98, 3.2);
    d.fillCircle(64, 74, 2.3);
    d.fillStyle(0x3f6a30, 0.55);
    d.fillEllipse(54, 104, 8, 24);
    d.fillStyle(0x5c8a3c, 0.4);
    for (let i = 0; i < 12; i++) {
      d.fillCircle(50 + scatter(41, i + 30) * 10, 84 + scatter(42, i + 30) * 34, 0.9 + scatter(43, i + 30) * 1.5);
    }
    // Its roots, spread over the mud.
    limb(60, 124, 46, 132, 40, 134, 3.2);
    limb(60, 124, 76, 132, 82, 134, 3.2);
  });

  // A bald cypress: a short, flared trunk under a soft, airy crown of feathery
  // sprays, as one looks from above — light foliage in a round mass, never a pine
  // cone on end and never a sunburst of spikes.
  bake('tree-3', 120, 140, (d) => {
    softShadow(d, 66, 128, 62, 15, 0.14);
    trunk(d, 60, 68, 126, 6, 11, 0x35291a, 0x1f160c, 0x5e4a30, 7);
    canopy(d, 60, 56, 38, LEAVES.cypress, 45, 0.86, true);
    // The palest tips catching the sun on the upper left.
    d.fillStyle(LEAVES.cypress.rim, 0.45);
    for (let i = 0; i < 12; i++) {
      const a = Math.PI * (1.05 + scatter(45, i + 400) * 0.7);
      d.fillCircle(
        60 + Math.cos(a) * (16 + scatter(45, i + 440) * 13),
        58 + Math.sin(a) * (13 + scatter(45, i + 480) * 9),
        1.1
      );
    }
  });

  // Bushes: a low, wide one of round leaves, a dark one whose leaves stand up in
  // points as a bay does, and one hung with flowers. A bush is wider than it is
  // tall and its leaves are smaller than a tree's, so it reads as low scrub and
  // never as a small tree.
  bake('bush-0', 92, 84, (d) => {
    softShadow(d, 50, 76, 64, 14, 0.15);
    canopy(d, 46, 50, 33, LEAVES.bush, 13, 0.66);
    // A few leaves lying out past the edge of it, so its outline is ragged.
    for (let i = 0; i < 12; i++) {
      const a = scatter(13, i + 500) * Math.PI * 2;
      leafAt(d, 46 + Math.cos(a) * 28, 50 + Math.sin(a) * 19, 8 + scatter(13, i + 520) * 4, 3, a, LEAVES.bush, 0);
    }
    // The shaded underside at its foot, so it sits in the mud rather than on it.
    d.fillStyle(0x142a10, 0.35);
    d.fillEllipse(50, 62, 34, 12);
  });

  // A dark bush: the same foliage as the others but in a deeper green and closer
  // to the ground, as a bay or a wax myrtle stands in the swamp's wet ground. A bush
  // of long spikes reads as an agave and not as scrub, which is why this one is
  // leaves like the rest and only its colour is different.
  bake('bush-1', 92, 84, (d) => {
    softShadow(d, 50, 76, 64, 14, 0.16);
    canopy(d, 46, 51, 32, LEAVES.bay, 51, 0.62);
    d.fillStyle(0x0f2110, 0.3);
    d.fillEllipse(50, 63, 32, 11);
  });

  // A bush hung with little white flowers.
  bake('bush-2', 92, 84, (d) => {
    softShadow(d, 50, 76, 64, 14, 0.15);
    canopy(d, 46, 50, 33, LEAVES.bush, 17, 0.66);
    // Its flowers, over the leaves, each a small star with gold in its middle.
    for (let i = 0; i < 14; i++) {
      const a = scatter(17, i + 900) * Math.PI * 2;
      const rad = 33 * (0.15 + scatter(17, i + 920) * 0.75);
      const x = 46 + Math.cos(a) * rad;
      const y = 50 + Math.sin(a) * rad * 0.68;
      d.fillStyle(0xf6f0d8, 0.95);
      for (let k = 0; k < 5; k++) {
        const pa = (k / 5) * Math.PI * 2 + a;
        d.fillCircle(x + Math.cos(pa) * 1.7, y + Math.sin(pa) * 1.7, 1.5);
      }
      d.fillStyle(0xf2c230, 0.9);
      d.fillCircle(x, y, 0.9);
    }
  });

  // Reeds and cattails, in a few kinds: a cattail with its brown head, a bulrush
  // with a soft feathery one, and a plain clump of blades. Every blade is a shape
  // with a width that tapers to its tip, curving as it rises.
  bake('reed-0', 30, 74, (d) => {
    d.fillStyle(0x0a1810, 0.28);
    d.fillEllipse(16, 72, 17, 5);
    const blades = [
      [15, 74, 7, 18],
      [15, 74, 23, 14],
      [16, 72, 13, 40],
      [16, 72, 19, 44]
    ];
    for (let i = 0; i < blades.length; i++) {
      const [x1, y1, x2, y2] = blades[i];
      const a = Math.atan2(y2 - y1, x2 - x1);
      const len = Math.hypot(x2 - x1, y2 - y1);
      bladeAt(d, x1, y1, len, a, 1.7, LEAVES.reed, i % 2 ? 0.45 : 0);
    }
    // The stalk, its sheath at the base, and the cattail on it.
    d.lineStyle(2.1, LEAVES.reed.body, 1);
    d.lineBetween(16, 74, 16, 18);
    d.fillStyle(LEAVES.reed.edge, 0.8);
    d.fillPoints(
      [
        { x: 15, y: 74 },
        { x: 17.2, y: 74 },
        { x: 16.4, y: 62 },
        { x: 14.8, y: 63 }
      ],
      true
    );
    d.fillStyle(0x6b4a1e, 1);
    d.fillRoundedRect(13, 12, 7, 24, 3.5);
    d.fillStyle(0x8a6228, 0.9);
    d.fillRoundedRect(13.8, 14, 2.2, 20, 1.1);
    d.lineStyle(0.9, 0x3f2a10, 0.7);
    for (let i = 0; i < 7; i++) d.lineBetween(13, 15 + i * 3.2, 20, 15 + i * 3.2);
    d.fillStyle(0x2a1c0a, 0.5);
    d.fillEllipse(19.4, 24, 1.6, 20);
    // Its pale tip, where the seed has burst.
    d.fillStyle(0xd8c890, 0.95);
    d.fillEllipse(16.5, 10, 6, 5);
    d.fillStyle(0xf0e6bc, 0.8);
    for (let i = 0; i < 5; i++) {
      d.fillCircle(13.5 + scatter(61, i) * 6, 7.5 + scatter(62, i) * 4, 1);
    }
  });

  bake('reed-1', 30, 74, (d) => {
    d.fillStyle(0x0a1810, 0.28);
    d.fillEllipse(16, 72, 17, 5);
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i - 2.5) * 0.13;
      bladeAt(d, 15 + (i - 2.5) * 0.7, 74, 44 + scatter(63, i) * 10, a, 1.6, LEAVES.reed, i % 2 ? 0.4 : 0);
    }
    d.lineStyle(1.9, LEAVES.reed.body, 1);
    d.lineBetween(15, 74, 15, 22);
    // A soft, feathery head, like a bulrush: the bristles first, then its body.
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      d.lineStyle(0.9, i % 2 ? 0x8a7048 : 0xa08a5c, 0.85);
      d.lineBetween(15, 21, 15 + Math.cos(a) * 7, 21 + Math.sin(a) * 9);
    }
    d.fillStyle(0x7a6238, 0.95);
    d.fillEllipse(15, 20, 7.4, 11);
    d.fillStyle(0x9a8250, 0.6);
    d.fillEllipse(13.4, 18, 2.6, 7);
  });

  bake('reed-2', 30, 74, (d) => {
    d.fillStyle(0x0a1810, 0.25);
    d.fillEllipse(16, 72, 16, 5);
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + (i - 3.5) * 0.12;
      const len = 40 + Math.abs(i - 3.5) * -3 + scatter(64, i) * 8;
      bladeAt(d, 15 + (i - 3.5) * 0.5, 74, len, a, 1.5, LEAVES.reed, i % 3 === 0 ? 0.5 : 0);
      // A lit seed head at the tip of a few of them.
      if (i % 2 === 0) {
        d.fillStyle(0xa8c070, 0.75);
        d.fillCircle(15 + (i - 3.5) * 0.5 + Math.cos(a) * len, 74 + Math.sin(a) * len, 1.2);
      }
    }
  });

  // A fern: two fronds of paired leaflets, arching out from the base, the leaflets
  // narrow and many, so it reads as a fern rather than as a pair of palm fans.
  bake('fern', 44, 46, (d) => {
    d.fillStyle(0x0a1810, 0.25);
    d.fillEllipse(22, 44, 20, 4.5);
    for (const [baseX, height, flip] of [
      [20, 42, 1],
      [26, 34, -1],
      [16, 28, 1]
    ]) {
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        // Arching: nearly upright at the base, leaning far over at the tip.
        pts.push({ x: baseX + Math.sin(t * 1.9) * 13 * flip, y: 44 - t * height });
      }
      d.lineStyle(1.7, 0x4f7030, 1);
      for (let i = 0; i < pts.length - 1; i++) {
        d.lineBetween(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
      }
      for (let i = 1; i < pts.length - 1; i++) {
        const p = pts[i];
        const t = i / 11;
        // The leaflets shorten toward the tip and lie back along the stem at a
        // shallow angle, which is what makes a frond a frond: set square across the
        // stem they read as the fingers of a hand.
        const w = (8.5 - i * 0.42) * (height / 40);
        const back = 0.55 + t * 0.5;
        const aL = -Math.PI / 2 - back * flip;
        const aR = -Math.PI / 2 + back * flip;
        leafAt(d, p.x, p.y, w, w * 0.26, aL, LEAVES.bush, i < 6 ? 0.5 : 0);
        leafAt(d, p.x, p.y - 1.2, w * 0.9, w * 0.24, aR, LEAVES.bush, 0);
      }
      // The fiddlehead at the tip of the frond, still curled.
      d.lineStyle(1.1, 0x7ba048, 0.9);
      const tip = pts[pts.length - 1];
      d.strokeCircle(tip.x + 1.6 * flip, tip.y - 1.2, 1.8);
    }
  });

  // Their flowers: white blooms on green stems, with gold in their middles. Each
  // petal is a narrow shape rather than a dot, and the blooms fill the picture, so
  // a flower reads as a flower and a cluster of them does not read as popcorn.
  bake('flower', 26, 32, (d) => {
    d.fillStyle(0x0a1810, 0.24);
    d.fillEllipse(14, 30, 14, 4);
    for (const [x, y, col, size] of [
      [9, 13, 0xf8f4e8, 5],
      [17.5, 9, 0xf4dcea, 4.2],
      [13.5, 19, 0xf8f4e8, 3.6]
    ]) {
      d.lineStyle(1.5, 0x4f7030, 1);
      d.lineBetween(13, 31, x, y + 1.5);
      leafAt(d, 13, 26, 7, 1.8, -Math.PI / 2 + (x < 13 ? -1.1 : 1.1), LEAVES.bush, 0.4);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.35;
        d.fillStyle(i % 2 ? col : 0xe0d8c8, 1);
        d.fillPoints(leafPoints(x, y, size, size * 0.42, a, 3), true);
      }
      d.fillStyle(GOLD, 1);
      d.fillCircle(x, y, size * 0.28);
      d.fillStyle(0xfff6c0, 0.9);
      d.fillCircle(x - 0.3, y - 0.35, size * 0.13);
    }
  });

  // Lily pads, in two greens: a round pad with a shadow under it, a lit face, its
  // veins out to a darker rim, the notch cut in from its edge, and water beaded
  // on it catching the light.
  for (const [key, pal] of [
    ['lilypad-0', { leaf: 0x3d8f3a, light: 0x58b04e, rim: 0x1f4f22, vein: 0x2a6a2a }],
    ['lilypad-1', { leaf: 0x357a3c, light: 0x4f9a4e, rim: 0x1b3f24, vein: 0x24582c }]
  ]) {
    bake(key, 48, 48, (d) => {
      // The pad: a scalloped round, so its rim is a leaf's edge and not a coin's.
      const rim = [];
      const lobes = 22;
      for (let i = 0; i < lobes; i++) {
        const a = (i / lobes) * Math.PI * 2;
        const rad = 21 * (0.97 + (i % 2 ? 0.035 : 0));
        rim.push({ x: 24 + Math.cos(a) * rad, y: 24 + Math.sin(a) * rad });
      }
      d.fillStyle(pal.leaf, 1);
      d.fillPoints(rim, true);
      d.fillStyle(pal.light, 0.5);
      d.fillCircle(20, 19, 11.5);
      // The notch cut in from its edge, and the two edges of the cut.
      d.fillStyle(pal.vein, 1);
      d.fillTriangle(24, 24, 45, 14, 45, 34);
      d.lineStyle(1.4, pal.rim, 0.5);
      d.lineBetween(24, 24, 44, 15);
      d.lineBetween(24, 24, 44, 33);
      // Its veins, out from the middle to the rim.
      d.lineStyle(1.1, pal.vein, 0.65);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        if (Math.cos(a) > 0.75) continue;
        d.lineBetween(24, 24, 24 + Math.cos(a) * 19, 24 + Math.sin(a) * 19);
      }
      // The water beaded on it, catching the light, and the wet sheen on its
      // upper side.
      d.fillStyle(0xe2f4e8, 0.55);
      d.fillCircle(16, 17, 2.1);
      d.fillCircle(31, 22, 1.5);
      d.fillCircle(22, 33, 1.3);
      d.fillStyle(0xffffff, 0.1);
      d.fillEllipse(19, 17, 14, 8);
      d.lineStyle(1.3, pal.rim, 0.85);
      d.strokePoints(rim, true);
    });
  }

  // A lotus: petals opening round a gold heart, each petal pointed and lit along
  // the edge the sun catches.
  bake('lotus', 22, 22, (d) => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const inner = i % 2 === 0;
      const len = inner ? 10 : 7.6;
      leafAt(d, 11, 11, len, len * 0.44, a, { body: inner ? 0xf8bcd6 : 0xfdd0e2, mid: 0xd98aa8, rim: 0xfff2f8 }, inner ? 0.55 : 0);
    }
    d.fillStyle(0xe8a0bc, 0.9);
    d.fillCircle(11, 11, 3.4);
    d.fillStyle(GOLD, 1);
    d.fillCircle(11, 11, 2.2);
    d.fillStyle(0xfff6c0, 0.9);
    d.fillCircle(10.5, 10.4, 0.9);
  });

  // The small things that dress the ground: tufts of grass, mossy stones, dead
  // branches half sunk, and the weeds standing under the water.
  bake('grass', 28, 26, (d) => drawGrass(d));
  bake('stone', 44, 34, (d) => drawStone(d));
  bake('snag', 56, 26, (d) => drawSnag(d));
  bake('weed', 36, 44, (d) => drawWeed(d));

  // The haze that drifts across the swamp: a handful of soft clouds of it. Every
  // one is kept well inside the picture, because a circle larger than the room
  // left for it is cut off by the edge of the canvas and the haze shows up as a
  // hard-edged rectangle lying on the ground.
  bake('fog', 256, 160, (d) => {
    d.fillStyle(0xbfd8c8, 0.09);
    for (let i = 0; i < 12; i++) {
      d.fillCircle(Phaser.Math.Between(76, 180), Phaser.Math.Between(56, 104), Phaser.Math.Between(34, 52));
    }
  });

  // The gems dropped by slain creatures, and the same stone in gold for the menus
  // that count them. Both are drawn at twice the detail and shown at their own
  // size, so their facets stay clean on the screen's pixels.
  bakeDetailed('gem', 18, 18, (d) => drawGem(d, GEM_TEAL));
  bakeDetailed('gem-gold', 18, 18, (d) => drawGem(d, GEM_GOLD));

  // A fallen log seen from above.
  bake('log', 96, 34, (d) => {
    d.fillStyle(0x6b5133, 1);
    d.fillRoundedRect(2, 7, 92, 20, 9);
    d.fillStyle(0x86663f, 0.8);
    d.fillRoundedRect(7, 10, 82, 7, 4);
    d.lineStyle(1.5, 0x4a3622, 0.7);
    for (let i = 0; i < 5; i++) d.lineBetween(16 + i * 15, 10, 20 + i * 15, 24);
    d.fillStyle(0x4a3622, 1);
    d.fillEllipse(8, 17, 13, 21);
    d.fillEllipse(88, 17, 13, 21);
    d.fillStyle(0xa08350, 1);
    d.fillEllipse(8, 17, 6, 10);
    d.fillEllipse(88, 17, 6, 10);
    d.lineStyle(1.5, 0x8a7040, 0.9);
    d.strokeEllipse(88, 17, 6, 10);
    d.lineStyle(2, 0x3a2a18, 1);
    d.strokeRoundedRect(2, 7, 92, 20, 9);
  });

  // A lily flower in bloom: white petals round a gold heart, with a soft halo.
  bake('bloom', 36, 36, (d) => {
    d.fillStyle(0xf6fbff, 0.22);
    d.fillCircle(18, 18, 17);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      d.fillStyle(i % 2 ? 0xf2f8ff : 0xffffff, 0.95);
      d.fillEllipse(18 + Math.cos(a) * 7, 18 + Math.sin(a) * 7, 12, 8);
    }
    d.fillStyle(0xffffff, 1);
    d.fillCircle(18, 18, 5);
    d.fillStyle(GOLD, 1);
    d.fillCircle(18, 18, 3);
  });

  // The firefly lure: a bright lantern-bug the frog carries ahead of it.
  bake('lure', 32, 32, (d) => {
    d.fillStyle(0xfff27a, 0.1);
    d.fillCircle(16, 16, 16);
    d.fillStyle(0xfff27a, 0.2);
    d.fillCircle(16, 16, 11);
    d.fillStyle(0xfff27a, 0.45);
    d.fillCircle(16, 17, 7);
    d.fillStyle(0xdff0ff, 0.5);
    d.fillEllipse(9, 9, 8, 5);
    d.fillEllipse(23, 9, 8, 5);
    d.fillStyle(0x2a2a1a, 1);
    d.fillEllipse(16, 12, 6, 8);
    d.lineStyle(1, 0x2a2a1a, 1);
    d.lineBetween(16, 8, 16, 5);
    d.fillStyle(0xfffbe0, 1);
    d.fillCircle(16, 18, 4);
    d.fillStyle(0xfff27a, 0.8);
    d.fillCircle(16, 18, 6);
  });

  // The golden lily: a life waiting in the water, which opens only when the frog
  // is down to its last one. A white bloom with a gold heart at its centre and a
  // soft halo round it, so it can be seen once it is found, never told where.
  bake('life-lily', 48, 48, (d) => {
    d.fillStyle(0xfff0a0, 0.12);
    d.fillCircle(24, 24, 23);
    d.fillStyle(0xfff0a0, 0.14);
    d.fillCircle(24, 24, 16);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      d.fillStyle(i % 2 ? 0xffffff : 0xfbf3cc, 0.95);
      d.fillCircle(24 + Math.cos(a) * 8, 24 + Math.sin(a) * 8, 6.5);
    }
    d.fillStyle(0xffffff, 1);
    d.fillCircle(24, 24, 6.5);
    // The heart at its centre: the life it gives back.
    d.fillStyle(GOLD, 1);
    d.fillCircle(21.6, 21.8, 3.4);
    d.fillCircle(26.4, 21.8, 3.4);
    d.fillTriangle(18.4, 22.6, 29.6, 22.6, 24, 29.6);
    d.fillStyle(0xfff8d0, 0.9);
    d.fillCircle(22.4, 20.6, 1.1);
  });

  // The collider for a tree is a small invisible trunk patch.
  bake('trunk', 40, 40, (d) => {
    d.fillStyle(0x3b2a1a, 1);
    d.fillCircle(20, 20, 16);
  });

  g.destroy();
}

// Every looping animation the creatures use, built from the baked frames. A set
// whose textures are missing is skipped rather than breaking the boot, and the
// keys that were built are listed in ANIMS so the creatures can ask.
export const ANIMS = new Set();

export function makeAnims(scene) {
  const sets = {
    'rival-hop-0': ['rival-0-0', 'rival-0-1', 'rival-0-2'],
    'rival-hop-1': ['rival-1-0', 'rival-1-1', 'rival-1-2'],
    'rival-hop-2': ['rival-2-0', 'rival-2-1', 'rival-2-2'],
    'snake-a-slither': ['snake-a-0', 'snake-a-1', 'snake-a-2', 'snake-a-3'],
    'snake-b-slither': ['snake-b-0', 'snake-b-1', 'snake-b-2', 'snake-b-3'],
    'snake-c-slither': ['snake-c-0', 'snake-c-1', 'snake-c-2', 'snake-c-3'],
    'turtle-a-walk': ['turtle-a-0', 'turtle-a-1', 'turtle-a-2', 'turtle-a-3'],
    'turtle-b-walk': ['turtle-b-0', 'turtle-b-1', 'turtle-b-2', 'turtle-b-3'],
    'turtle-c-walk': ['turtle-c-0', 'turtle-c-1', 'turtle-c-2', 'turtle-c-3'],
    'heron-flap': ['heron-0', 'heron-1', 'heron-2', 'heron-3'],
    'mosquito-hover': ['mosquito-0', 'mosquito-1', 'mosquito-2', 'mosquito-3'],
    'fly-flap': ['fly-0', 'fly-1', 'fly-2', 'fly-3'],
    'firefly-flap': ['firefly-0', 'firefly-1', 'firefly-2', 'firefly-3'],
    'leech-squirm': ['leech-0', 'leech-1', 'leech-2', 'leech-3'],
    'duck-paddle': ['duck-0', 'duck-1'],
    'duckling-paddle': ['duckling-0', 'duckling-1']
  };
  const rates = {
    'rival-hop-0': 6,
    'rival-hop-1': 6,
    'rival-hop-2': 6,
    'snake-a-slither': 9,
    'snake-b-slither': 9,
    'snake-c-slither': 9,
    'turtle-a-walk': 4,
    'turtle-b-walk': 4,
    'turtle-c-walk': 4,
    'heron-flap': 12,
    'mosquito-hover': 40,
    'fly-flap': 34,
    'firefly-flap': 26,
    'leech-squirm': 8,
    'duck-paddle': 3,
    'duckling-paddle': 5
  };
  // Every gator look has its own swim, bite, rest and turn sets. The gators are
  // mostly stepped by hand in creatures.js; the sets are here so the gators'
  // own animations exist under the names the game expects for each skin.
  for (const skin of GATOR_SKINS) {
    sets[`gator-${skin}-swim`] = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `gator-${skin}-${i}`);
    sets[`gator-${skin}-bite`] = [0, 1, 2].map((i) => `gator-${skin}-bite-${i}`);
    sets[`gator-${skin}-rest`] = [0, 1, 2, 3].map((i) => `gator-${skin}-rest-${i}`);
    sets[`gator-${skin}-turn`] = [0, 1].map((i) => `gator-${skin}-turn-${i}`);
    rates[`gator-${skin}-swim`] = 7;
    rates[`gator-${skin}-bite`] = 12;
    rates[`gator-${skin}-rest`] = 3;
    rates[`gator-${skin}-turn`] = 6;
  }
  // The bullfrog boss walks and swims in each of its morphs, which are shuffled
  // every level: each morph has its own walk and swim to play, four frames each
  // like the player's frog so its stride and stroke read the same.
  for (const m of BOSS_MORPHS) {
    const pre = m.prefix;
    sets[`${pre}bullfrog-walk`] = [0, 1, 2, 3].map((i) => `${pre}bullfrog-walk-${i}`);
    sets[`${pre}bullfrog-swim`] = [0, 1, 2, 3].map((i) => `${pre}bullfrog-swim-${i}`);
    rates[`${pre}bullfrog-walk`] = 10;
    rates[`${pre}bullfrog-swim`] = 10;
  }
  // Every colour of dragonfly and beetle plays its own beat, so its colour is
  // kept as it flies rather than swapping to another's.
  for (let v = 0; v < DRAGONFLY_VARIANTS; v++) {
    sets[`dragonfly-${v}-flap`] = [
      `dragonfly-${v}-0`,
      `dragonfly-${v}-1`,
      `dragonfly-${v}-2`,
      `dragonfly-${v}-3`
    ];
    rates[`dragonfly-${v}-flap`] = 30;
  }
  sets['dragonfly-flap'] = sets['dragonfly-0-flap'];
  rates['dragonfly-flap'] = 30;
  for (let v = 0; v < BEETLE_VARIANTS; v++) {
    sets[`beetle-${v}-flap`] = [];
    for (let f = 0; f < BEETLE_FRAMES; f++) sets[`beetle-${v}-flap`].push(`beetle-${v}-${f}`);
    // A beetle's wings beat fast: twenty-six to the second over six frames, where
    // fourteen over four used to be, so they read as a flutter and not as four
    // poses being held in turn.
    rates[`beetle-${v}-flap`] = 26;
    sets[`beetle-${v}-walk`] = [];
    for (let f = 0; f < BEETLE_WALK_FRAMES; f++) sets[`beetle-${v}-walk`].push(`beetle-${v}-walk-${f}`);
    rates[`beetle-${v}-walk`] = 7;
  }
  // The player's frog walks, hops and paddles in every skin and morph it can
  // wear, from the frames baked under each one's own prefix. Only the skins and
  // the morph worn now are baked at boot; a morph worn later brings its own
  // frames and its own animations with it (ensureFrogFrames below).
  for (const skin of [...SKINS, wornMorph()].filter(Boolean)) {
    const pre = skin.prefix;
    sets[`${pre}frog-hop`] = [`${pre}frog-hop-0`, `${pre}frog-hop-1`, `${pre}frog-hop-2`, `${pre}frog-hop-3`];
    sets[`${pre}frog-walk`] = [
      `${pre}frog-walk-0`,
      `${pre}frog-walk-1`,
      `${pre}frog-walk-2`,
      `${pre}frog-walk-3`
    ];
    sets[`${pre}frog-swim`] = [
      `${pre}frog-swim-0`,
      `${pre}frog-swim-1`,
      `${pre}frog-swim-2`,
      `${pre}frog-swim-3`
    ];
    sets[`${pre}frog-guard`] = [`${pre}frog-guard-0`, `${pre}frog-guard-1`];
    rates[`${pre}frog-hop`] = 12;
    rates[`${pre}frog-walk`] = 10;
    rates[`${pre}frog-swim`] = 10;
    rates[`${pre}frog-guard`] = 4;
  }
  for (const [key, frames] of Object.entries(sets)) {
    if (!frames.every((f) => scene.textures.exists(f))) continue;
    // The frog skins and the worn morph register their own animations when
    // their frames are baked (ensureFrogFrames), so a key that already exists
    // is kept rather than made a second time.
    if (!scene.anims.exists(key)) {
      scene.anims.create({
        key,
        frames: frames.map((f) => ({ key: f })),
        frameRate: rates[key] || 8,
        repeat: -1
      });
    }
    ANIMS.add(key);
  }
}
