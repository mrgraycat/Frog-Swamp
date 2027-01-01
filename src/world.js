// The swamp's ground: a grid of terrain cells, built fresh for each run. Deep
// water is slow and holds leeches and gators; shallow water is slow too; mud and
// moss are dry land, where snakes and mangrove trunks sit.

export const TILE = 120;
export const COLS = 72;
export const ROWS = 72;
export const WORLD_W = COLS * TILE;
export const WORLD_H = ROWS * TILE;

// Walking speed multiplier on each kind of ground.
export const SPEED = { mud: 0.85, moss: 1, shallow: 0.6, deep: 0.4 };

// The frog's own pace over each kind of ground, in pixels a second: the 185 it
// has always walked on the moss, with the water made kinder to it, so a channel
// is swum across instead of waded. Only the player's frog moves by this table —
// every predator, every rival frog and the boss frog still read SPEED — and a
// hop keeps the 185 × SPEED pace it has always had, so no hop reaches further.
export const PLAYER_PACE = { mud: 157, moss: 185, shallow: 135, deep: 105 };

export const isWater = (t) => t === 'shallow' || t === 'deep';
export const isLand = (t) => t === 'mud' || t === 'moss';

// The frog grows a little with every level the run reaches, and stops at FROG_MAX
// so it never fills the view. The bullfrog is always about half again as big as
// it is, up to a cap of its own, so it is always the bigger frog in the swamp.
export const FROG_GROWTH = 0.04;
export const FROG_MAX = 1.5;
export const BOSS_BIGGER = 1.45;
export const BOSS_MAX = 2.6;
export const frogScale = (level) => Math.min(1 + FROG_GROWTH * (level - 1), FROG_MAX);
export const bossScale = (level) => Math.min(frogScale(level) * BOSS_BIGGER, BOSS_MAX);

// Everything standing on the ground — trees, creatures, the frog — shares one
// band of draw depths, sorted by its y: something further up the map is drawn
// first, so the frog passes behind a tree it is above and in front of one below.
// The band sits under the night shade, so night darkens all of it alike.
//
// The band covers the whole map, ten units over thousands of pixels, so a depth
// offset is not a small thing: a flat 0.4 is a fifth of the band, which on the big
// swamp is three hundred and forty pixels of the map. Anything that needs to draw
// just in front of, or just behind, another thing therefore says so in the ground's
// own measure — `worldDepth(y + 30)` is a foot thirty pixels further down — and
// never by adding a fraction of a band unit.
export const worldDepth = (y) => 8 + Math.min(1, Math.max(0, y / WORLD_H)) * 10;

// How far down its own picture a plant or a rock meets the ground, as a share of
// its height: where its drawing already stood, so moving the pivot to its foot
// leaves every plant exactly where it grew. Placed with its origin there, its
// foot stands on the spot it sprouted from, it leans about that foot instead of
// its middle, and it is sorted into the band by that same spot, so the frog is
// hidden behind a clump it stands above and passes over one it is below.
export const FOOT = {
  tree: 0.9,
  bush: 0.881,
  reed: 1,
  fern: 0.978,
  flower: 0.984,
  grass: 0.9615,
  weed: 0.977,
  stone: 0.8235,
  snag: 0.8846
};

// A plant or a rock, stood with its foot on (x, y), ready to be sorted into that
// band by the same y: its picture is lifted by the share of its own height that
// is below its foot, so its stem meets the ground exactly there, and its pivot
// sits on that spot, so it bends from its root rather than from its middle.
export function plantAt(add, x, y, key, scale = 1, foot = 1) {
  const img = add.image(x, y, key);
  img.setOrigin(0.5, foot).setScale(scale);
  return img;
}

// Smooth value noise, so neighbouring cells share a biome.
function hash(seed, x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7 + seed * 53.3) * 43758.5453;
  return s - Math.floor(s);
}

function noise(seed, x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const u = (x - xi) ** 2 * (3 - 2 * (x - xi));
  const v = (y - yi) ** 2 * (3 - 2 * (y - yi));
  const a = hash(seed, xi, yi);
  const b = hash(seed, xi + 1, yi);
  const c = hash(seed, xi, yi + 1);
  const d = hash(seed, xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// terrain[row][col] is 'deep', 'shallow', 'mud' or 'moss'. Every universe has
// its own layout, and a run with no universe dealt keeps the old alternation
// between the open bog and the red basin of Valles Ruins. A Daily Swamp is
// dealt its layout from the day's seed, so everyone playing it that day gets
// the same one.
let run = 0;

export function buildTerrain(seeded = false, universe = null) {
  const layout = universe && universe.layout;
  if (layout === 'caldera') return caldera();
  if (layout === 'frozen') return frozenLake();
  if (layout === 'grotto') return grotto();
  if (layout === 'garden') return garden();
  if (layout === 'ruins') return ruins();
  if (layout === 'mars') return mars();
  if (layout === 'open') return openBog();
  const alternate = run++ % 2 === 0;
  return (seeded ? Math.random() < 0.5 : alternate) ? openBog() : mars();
}

// The Open Bog: one wide bayou bending across the map at first light. The
// river sweeps down from the top, curls round the spawn's bank, runs out to
// the lower edge, and its backwaters lie off its banks and its islands stand
// in the stream; the frog starts on the dry moss of the clearing beside it.
// The scatter of puddles is gone: one living water, one bank, cypress all
// along the shore.
function openBog() {
  // A roll that misses its marks is dealt again, bounded, so the bayou always
  // opens as one river and one bank, never as a scatter of ponds.
  let terrain = null;
  for (let tries = 0; tries < 4; tries++) {
    terrain = bayou();
    if (bogGood(terrain)) break;
  }
  return terrain;
}

// Whether a bayou is a proper one: deep and shallow water take the bayou's own
// share of the map, one water runs through most of it and one land holds it
// together, the spawn is dry, and the Boss Frog's deep water lies a few steps
// from the clearing but never on it.
function bogGood(terrain) {
  let deep = 0;
  let shallow = 0;
  let land = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const t = terrain[r][c];
      if (t === 'deep') deep++;
      else if (t === 'shallow') shallow++;
      else land++;
    }
  }
  const total = COLS * ROWS;
  const water = deep + shallow;
  if (deep / total < 0.17 || deep / total > 0.23) return false;
  if (shallow / total < 0.095 || shallow / total > 0.15) return false;
  if (water / total < 0.29 || water / total > 0.36) return false;
  // The largest body of water and the largest stretch of land, counted by the
  // cells joined side to side. The bayou's river runs out of the top of the map
  // to its lower edge, so the land is held in the two banks it divides: the
  // larger of them carries most of it, and one water runs through them all.
  const biggest = (want) => {
    const seen = new Uint8Array(COLS * ROWS);
    let best = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const i0 = r * COLS + c;
        if (seen[i0] || !want(terrain[r][c])) continue;
        let n = 0;
        const stack = [i0];
        seen[i0] = 1;
        while (stack.length) {
          const i = stack.pop();
          n++;
          const rr = Math.floor(i / COLS);
          const cc = i % COLS;
          for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nr = rr + dr;
            const nc = cc + dc;
            if (nr < 0 || nc < 0 || nr >= ROWS || nc >= COLS) continue;
            const ni = nr * COLS + nc;
            if (seen[ni] || !want(terrain[nr][nc])) continue;
            seen[ni] = 1;
            stack.push(ni);
          }
        }
        if (n > best) best = n;
      }
    }
    return best;
  };
  if (biggest(isWater) / water < 0.85) return false;
  if (biggest(isLand) / land < 0.56) return false;
  // The spawn is dry, and deep water lies a few steps off its clearing —
  // never in it, since the clearing is dry, and never far across the map.
  if (!isLand(terrain[Math.floor(ROWS / 2)][Math.floor(COLS / 2)])) return false;
  let near = false;
  for (let r = 0; r < ROWS && !near; r++) {
    for (let c = 0; c < COLS; c++) {
      if (terrain[r][c] !== 'deep') continue;
      const d = Math.hypot((c + 0.5) * TILE - WORLD_W / 2, (r + 0.5) * TILE - WORLD_H / 2);
      if (d >= 300 && d <= 900) {
        near = true;
        break;
      }
    }
  }
  return near;
}

// One rolling of the bayou: the river's own line, its backwaters, its islands
// and its banks, dealt from the seed of the run (or of the day).
function bayou() {
  const seed = Math.random() * 1000;
  const cx = COLS / 2;
  const cy = ROWS / 2;
  // The river's line: the bayou runs down the map in a wide S-bend, nine tiles
  // to the left of the middle at the spawn's row and swinging right round the
  // clearing above it, so the water lies in sight of the clearing's edge and
  // curls round the bank the frog starts on.
  const riverX = (r) => cx - 9 - 6.5 * Math.sin((r - cy) * 0.09) + (noise(seed + 3, 0, r * 0.4) - 0.5) * 3;
  // How wide the river is at a row: a broad bayou whose banks drift in and out
  // with the noise, its deep channel between its shallow shelves.
  const riverHalf = (r) => 8.8 + (noise(seed + 5, 0, r * 0.12) - 0.5) * 2.2;
  const shelf = 2.8;
  // The backwaters: two oxbow pools off the river's bank, each linked to the
  // river by a narrow creek, and two quiet pools in the far corners, so the
  // bayou is one water with a few still pools of its own.
  const pools = [];
  for (const band of [17, 52]) {
    const r = band + (noise(seed + 60 + band, 3.3, 1.9) - 0.5) * 6;
    const rad = 5 + noise(seed + 62 + band, 5.1, 2.3) * 1.5;
    const x = riverX(r) + riverHalf(r) + 1.5 + rad;
    if (x + rad < COLS - 1.5 && x - rad > 1.5 && Math.hypot(x - cx, r - cy) > rad + 5) {
      pools.push({ x, y: r, rad, link: true });
    }
  }
  for (const [fx, fy, k] of [[0.1, 0.28, 0], [0.9, 0.74, 1]]) {
    const x = (fx + (noise(seed + 70 + k, 1.3, 4.7) - 0.5) * 0.05) * COLS;
    const y = (fy + (noise(seed + 74 + k, 2.1, 6.3) - 0.5) * 0.05) * ROWS;
    const rad = 4.8 + noise(seed + 78 + k, 7.1, 3.3) * 1.4;
    pools.push({ x, y, rad, link: false });
  }
  // The islands: three low mossy islets standing in the river's bends, each
  // with water running on every side of it, so the bayou keeps its lanes.
  const islands = [];
  const skip = Math.floor(noise(seed + 80, 2.7, 7.3) * 4);
  const bends = [[6, 14], [20, 26], [47, 52], [57, 64]];
  for (let i = 0; i < bends.length; i++) {
    if (i === skip) continue;
    const r = bends[i][0] + noise(seed + 82 + i, 3.9, 5.1) * (bends[i][1] - bends[i][0]);
    const rad = 2.4 + noise(seed + 90 + i, 4.5, 2.9) * 0.8;
    const x = riverX(r) + (noise(seed + 94 + i, 6.1, 3.7) - 0.5) * 1.6;
    islands.push({ x, y: r, rad });
  }
  const terrain = [];
  for (let r = 0; r < ROWS; r++) {
    const row = [];
    for (let c = 0; c < COLS; c++) {
      // The lush moss of the bank and the wet earth between it: the moss lies
      // over most of the bayou's land, the mud showing in its hollows.
      const drift = noise(seed + 9, c * 0.3, r * 0.3);
      const soft = noise(seed + 12, c * 0.17, r * 0.17);
      let type = drift + (soft - 0.5) * 0.3 > 0.42 ? 'moss' : 'mud';
      // The river: deep in its channel and shallow on both its shelves.
      const line = riverX(r);
      const hw = riverHalf(r);
      const d = Math.abs(c - line);
      if (d < hw) type = d < hw - shelf ? 'deep' : 'shallow';
      // The backwaters: each a deep pool round its heart with a shallow shelf,
      // and the riverside ones linked to the river by a narrow creek.
      for (const p of pools) {
        const pd = Math.hypot(c - p.x, r - p.y);
        if (pd < p.rad) type = pd < p.rad - 1.8 ? 'deep' : 'shallow';
        if (p.link) {
          // The creek runs from the pool's heart to the river's east bank, a
          // few shallow tiles across the bank's strip of land.
          const tx = riverX(p.y) + riverHalf(p.y);
          const dx = tx - p.x;
          const dy = p.y - p.y;
          const len = Math.hypot(dx, dy) || 1;
          const t = Math.max(0, Math.min(1, ((c - p.x) * dx + (r - p.y) * dy) / (len * len)));
          const cd = Math.hypot(c - (p.x + dx * t), r - (p.y + dy * t));
          if (cd < 1.3 && type !== 'deep') type = 'shallow';
        }
      }
      // The islands: mossy islets standing in the river's bends.
      for (const isl of islands) {
        if (Math.hypot(c - isl.x, r - isl.y) < isl.rad) type = drift > 0.5 ? 'moss' : 'mud';
      }
      row.push(type);
    }
    terrain.push(row);
  }
  // The wet bank: the land right beside the water is soaked earth, a shade
  // darker than the moss behind it, so every shore is read as it is drawn.
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (isWater(terrain[r][c])) continue;
      let bank = false;
      for (let dr = -1; dr <= 1 && !bank; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nc < 0 || nr >= ROWS || nc >= COLS) continue;
          if (isWater(terrain[nr][nc])) {
            bank = true;
            break;
          }
        }
      }
      if (bank) terrain[r][c] = 'mud';
    }
  }
  // The clearing: the frog starts on dry moss or mud beside the bayou, always.
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (Math.hypot(c - cx, r - cy) < 3.5) {
        const soft = noise(seed + 12, c * 0.17, r * 0.17);
        terrain[r][c] = soft > 0.5 ? 'moss' : 'mud';
      }
    }
  }
  return terrain;
}

// Valles Ruins: a red basin with one wide canyon of glowing coolant cutting
// across it, four craters brimming with the same coolant, and the broken stone
// of ancient alien ruins standing on its land. The four craters are round bowls
// with a deep heart, a shallow shelf and a rim of dark rock, the small pools
// lie among the rocks, the spawn is a dry plateau at the heart of the map, and
// the ruins' walls are cut by their doorways and worn by the ages — so nothing
// of the place is ever drawn, spawned or grown on a wall line.
// How much of a hop's wind it takes for the leap to clear a wall of the old
// ruins: holding Hop until the dots turn gold, and never a quick tap.
export const HOP_WALL = 0.6;

// How far along a line from one point to another a wall of the old ruins is
// met: the distance from the start to the first stone wall cell the line
// crosses, stepped along every six pixels, or the whole length when no wall
// stands on it. A tongue stops at the wall's face, and a walker cannot see a
// frog hidden behind one.
export function wallClip(walls, x0, y0, x1, y1) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (!walls || len < 1) return len;
  const dx = (x1 - x0) / len;
  const dy = (y1 - y0) / len;
  for (let d = 0; d <= len; d += 6) {
    const c = Math.floor((x0 + dx * d) / TILE);
    const r = Math.floor((y0 + dy * d) / TILE);
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) continue;
    if (walls.cell[r * COLS + c] === 1) return Math.max(0, d - 6);
  }
  return len;
}

// Builds Valles Ruins: its ground, and the broken walls of its ancient alien
// ruins with the runs of wall for their bodies and the ways cut through them.
// The walls are told whole — which cells are stone, the runs of wall for their
// bodies, and the ways through them — so nothing of the place is ever drawn,
// spawned or grown on a wall line.
export function buildMars(universe = null) {
  // A roll that misses its marks is dealt again, bounded, so Valles always
  // opens with its coolant brimming, its spawn dry and its ruins standing.
  let built = null;
  for (let tries = 0; tries < 4; tries++) {
    built = marsRoll();
    if (marsGood(built)) return built;
  }
  return built;
}

// The red basin alone, for a caller that only needs the terrain of it.
function mars() {
  return buildMars(null).terrain;
}

// One rolling of Valles Ruins: the red basin and its great valles of glowing
// coolant cutting across it, the four craters brimming with coolant and the
// small pools among the rocks, and the broken stone of the ancient alien ruins
// standing on its land.
function marsRoll() {
  const seed = Math.random() * 1000;
  const cx = COLS / 2;
  const cy = ROWS / 2;
  // The four great craters: each brims with glowing coolant, deep at its
  // heart and shelved in the shallows round it, its rim of dark stone about.
  const craters = [
    { x: COLS * 0.19, y: ROWS * 0.2, r: 5.8 },
    { x: COLS * 0.81, y: ROWS * 0.22, r: 5.5 },
    { x: COLS * 0.78, y: ROWS * 0.79, r: 6.2 },
    { x: COLS * 0.2, y: ROWS * 0.78, r: 5.6 }
  ];
  // The small coolant pools among the rocks, away from the spawn plateau.
  const pools = [
    { x: cx, y: ROWS * 0.04, r: 2.5 },
    { x: cx, y: ROWS * 0.96, r: 2.5 },
    { x: COLS * 0.04, y: cy, r: 2.5 },
    { x: COLS * 0.96, y: cy, r: 2.5 }
  ];
  const terrain = [];
  for (let r = 0; r < ROWS; r++) {
    const row = [];
    for (let c = 0; c < COLS; c++) {
      // The red dust of the basin and the dark iron-red bedrock showing
      // through where the wind has worn it clear.
      const drift = noise(seed + 9, c * 0.3, r * 0.3);
      const soft = noise(seed + 12, c * 0.17, r * 0.17);
      let type = drift + (soft - 0.5) * 0.3 > 0.5 ? 'moss' : 'mud';
      // The great valles: a wide canyon of glowing coolant cutting across
      // the whole map, its course swaying with the noise, deep along its
      // heart and shelved in its shallows, with islands of stone standing
      // up through it.
      const lane = cy - 10 + Math.sin(c * 0.13 + 0.6) * 5 + (noise(seed + 3, c * 0.15, 7.3) - 0.5) * 6;
      const half = 4.6 + noise(seed + 5, c * 0.21, 3.1) * 2.4;
      const off = Math.abs(r - lane);
      if (off < half) {
        const isle = noise(seed + 21, c * 0.33, r * 0.33);
        if (isle > 0.62) type = soft > 0.5 ? 'moss' : 'mud';
        else type = off < half * 0.52 ? 'deep' : 'shallow';
      }
      // The four craters: each a bowl of coolant with its deep heart, its
      // shallow shelf and a rim of dark stone standing about it.
      for (let k = 0; k < craters.length; k++) {
        const cr = craters[k];
        const dx = c - cr.x;
        const dy = r - cr.y;
        const d = Math.hypot(dx, dy);
        const a = Math.atan2(dy, dx);
        const rad = cr.r + (noise(seed + 31 + k, Math.cos(a) * 1.2 + 9, Math.sin(a) * 1.2 + 9) - 0.5) * 1.2;
        if (d < rad) type = d < rad - 1.6 ? 'deep' : 'shallow';
        else if (d < rad + 1.1) type = 'moss';
      }
      // The small pools among the rocks: a deep heart with its shallow rim.
      for (const p of pools) {
        const pd = Math.hypot(c - p.x, r - p.y);
        if (pd < p.r) type = pd < p.r - 1.1 ? 'deep' : 'shallow';
      }
      // The spawn: a dry plateau of red rock at the heart of the basin,
      // always clear of the coolant.
      const d = Math.hypot(c - cx, r - cy);
      if (d < 3.6) type = drift > 0.5 ? 'moss' : 'mud';
      row.push(type);
    }
    terrain.push(row);
  }
  // The stone of the ancient alien ruins: the walls stand only on the land,
  // so the coolant cuts through the old stone where it has worn it away.
  const cell = new Uint8Array(COLS * ROWS);
  const doorways = [];
  const stand = (r, c) => {
    if (r < 0 || c < 0 || r >= ROWS || c >= COLS) return;
    if (!isLand(terrain[r][c])) return;
    cell[r * COLS + c] = 1;
  };
  // A broken length of wall: its stone set cell by cell, its doorways left
  // open and a cell missing where the ages have worn the stone away.
  const wallH = (rr, c0, c1, gaps = [], worn = 0.14) => {
    for (let c = c0; c <= c1; c++) {
      if (gaps.some(([a, b]) => c >= a && c <= b)) continue;
      if (hash(seed + 101, rr * 1.3, c * 0.7) < worn) continue;
      stand(rr, c);
    }
  };
  const wallV = (cc, r0, r1, gaps = [], worn = 0.14) => {
    for (let r = r0; r <= r1; r++) {
      if (gaps.some(([a, b]) => r >= a && r <= b)) continue;
      if (hash(seed + 103, r * 0.7, cc * 1.3) < worn) continue;
      stand(r, cc);
    }
  };
  // A doorway cut in the ruins: the 4-tile gap in its wall, kept clear of
  // the trees and bushes that would close it.
  const gap = (r, c, horizontal, width = 4) => {
    doorways.push({ c, r, x: c * TILE, y: r * TILE, horizontal, width, tree: false, gate: -1 });
  };
  // The fallen temple: the great ruin of the south, its outer walls cut by a
  // doorway on every side and its inner walls worn through between its rooms.
  wallH(40, 23, 45, [[32, 35]]);
  wallH(51, 23, 45, [[32, 35]]);
  wallV(23, 40, 51, [[44, 47]]);
  wallV(45, 40, 51, [[44, 47]]);
  wallV(34, 41, 50, [[45, 46]], 0.3);
  wallH(45, 24, 44, [[33, 34]], 0.3);
  gap(40, 32, true);
  gap(51, 32, true);
  gap(44, 23, false);
  gap(44, 45, false);
  // The northern shrine: smaller and older, its walls cut by four doorways
  // and its heart wall worn through between its two halves.
  wallH(5, 27, 41, [[32, 35]]);
  wallH(13, 27, 41, [[32, 35]]);
  wallV(27, 5, 13, [[8, 11]]);
  wallV(41, 5, 13, [[8, 11]]);
  wallH(9, 28, 40, [[33, 36]], 0.3);
  gap(5, 32, true);
  gap(13, 32, true);
  gap(8, 27, false);
  gap(8, 41, false);
  // The western outpost: a broken wall cut by two doorways, its fallen stone
  // worn through down the middle.
  wallH(40, 6, 18, [[10, 13]]);
  wallH(48, 6, 18);
  wallV(6, 40, 48);
  wallV(18, 40, 48, [[43, 46]]);
  wallV(12, 41, 47, [[43, 44]], 0.32);
  gap(40, 10, true);
  gap(43, 18, false);
  // The eastern outpost: a broken wall cut by three doorways, its fallen
  // stone worn through down the middle.
  wallH(40, 53, 66, [[58, 61]]);
  wallH(48, 53, 66, [[58, 61]]);
  wallV(53, 40, 48, [[43, 46]]);
  wallV(66, 40, 48);
  wallH(44, 54, 65, [[58, 61]], 0.32);
  gap(40, 58, true);
  gap(48, 58, true);
  gap(43, 53, false);
  // The runs of wall: every unbroken stretch of the old ruins, each a bar for
  // its body and for its tiles.
  const runs = [];
  const used = new Uint8Array(COLS * ROWS);
  for (let c = 0; c < COLS; c++) {
    let r = 0;
    while (r < ROWS) {
      if (!cell[r * COLS + c]) {
        r++;
        continue;
      }
      let r1 = r;
      while (r1 + 1 < ROWS && cell[(r1 + 1) * COLS + c]) r1++;
      if (r1 > r) {
        for (let k = r; k <= r1; k++) used[k * COLS + c] = 1;
        runs.push({ x: c * TILE, y: r * TILE, w: TILE, h: (r1 - r + 1) * TILE });
      }
      r = r1 + 1;
    }
  }
  for (let r = 0; r < ROWS; r++) {
    let c = 0;
    while (c < COLS) {
      if (!cell[r * COLS + c] || used[r * COLS + c]) {
        c++;
        continue;
      }
      let c1 = c;
      while (c1 + 1 < COLS && cell[r * COLS + c1 + 1] && !used[r * COLS + c1 + 1]) c1++;
      for (let k = c; k <= c1; k++) used[r * COLS + k] = 1;
      runs.push({ x: c * TILE, y: r * TILE, w: (c1 - c + 1) * TILE, h: TILE });
      c = c1 + 1;
    }
  }
  return {
    terrain,
    walls: { cell, runs, doorways, gates: [] }
  };
}

// Whether Valles Ruins is a proper place: its red dust and dark bedrock making
// one land, its canyon and its craters brimming with coolant, its spawn a dry
// plateau with no stone on it, and its ruins standing whole on the land and
// never on the coolant.
function marsGood(built) {
  if (!built) return false;
  const { terrain, walls } = built;
  let deep = 0;
  let shallow = 0;
  let stone = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const t = terrain[r][c];
      if (t === 'deep') deep++;
      else if (t === 'shallow') shallow++;
      if (walls.cell[r * COLS + c] === 1) {
        // The stone of the old ruins only ever stands on the land.
        if (!isLand(t)) return false;
        stone++;
      }
    }
  }
  const total = COLS * ROWS;
  const water = deep + shallow;
  if (deep / total < 0.08 || deep / total > 0.18) return false;
  if (shallow / total < 0.07 || shallow / total > 0.2) return false;
  if (water / total < 0.18 || water / total > 0.34) return false;
  if (stone < 90) return false;
  // The spawn: a dry plateau of land at the heart of the basin, with no stone
  // standing on it.
  for (let tr = -3; tr <= 3; tr++) {
    for (let tc = -3; tc <= 3; tc++) {
      if (Math.hypot(tc, tr) > 3.2) continue;
      const r = Math.round(ROWS / 2) + tr;
      const c = Math.round(COLS / 2) + tc;
      if (!isLand(terrain[r][c])) return false;
      if (walls.cell[r * COLS + c] === 1) return false;
    }
  }
  return true;
}

// The channels out from the caldera's ring: four narrow steaming runs from the
// pools out to the edges of the map, well clear of the middle so the ring of
// springs still reads as a ring.
function calderaChannels() {
  return [
    { vertical: true, at: COLS * 0.2, amp: 1.6, freq: 0.42, phase: 0.8 },
    { vertical: true, at: COLS * 0.8, amp: 1.6, freq: 0.46, phase: 2.4 },
    { vertical: false, at: ROWS * 0.2, amp: 1.5, freq: 0.44, phase: 1.6 },
    { vertical: false, at: ROWS * 0.8, amp: 1.5, freq: 0.4, phase: 3.1 }
  ];
}

// Cinder Caldera: basalt shelves and ash-lichen land around a ring of hot
// springs, the pools joined by narrow steaming channels, with the wide central
// spring round the spawn island the run starts on.
function caldera() {
  const seed = Math.random() * 1000;
  const lines = calderaChannels();
  const terrain = [];
  const cx = COLS / 2;
  const cy = ROWS / 2;
  for (let r = 0; r < ROWS; r++) {
    const row = [];
    for (let c = 0; c < COLS; c++) {
      const soft = noise(seed + 9, c * 0.3, r * 0.3);
      let type = soft > 0.5 ? 'moss' : 'mud';
      // The ring of hot springs: a band swaying in and out with the noise, and
      // the wide spring at the middle of the map.
      const d = Math.hypot(c - cx, r - cy);
      const sway = (noise(seed + 3, c * 0.18, r * 0.18) - 0.5) * 7;
      const ring = d - 10.5 - sway;
      const width = 2.4 + noise(seed + 5, c * 0.25, r * 0.25) * 2.4;
      if (Math.abs(ring) < width || d < 5.8 + sway * 0.4) {
        type = Math.abs(ring) < width * 0.45 || d < 4.4 ? 'deep' : 'shallow';
      }
      // The four steam channels run out from the ring to the edges.
      for (const ch of lines) {
        const along = ch.vertical ? r : c;
        const across = ch.vertical ? c : r;
        const line = ch.at + ch.amp * Math.sin(along * ch.freq + ch.phase);
        const dc = Math.abs(across - line);
        if (dc < 1.05) {
          type = 'deep';
          break;
        }
        if (dc < 1.9 && type !== 'deep') type = 'shallow';
      }
      // A clearing round the spawn is always dry land: the island in the
      // middle of the central spring.
      if (d < 3.2) type = soft > 0.5 ? 'moss' : 'mud';
      row.push(type);
    }
    terrain.push(row);
  }
  return terrain;
}

// Icebloom Tundra: packed snow and frosted earth over open snowfields, with one
// wide frozen lake winding across the middle of the map. Snow islands stand up
// through the lake and the ice ridges freeze between them, so the open meltwater
// is left as narrow channels winding between the two, and a few large clear pools
// are sunk in the snow for diving, away from the spawn island the run starts on.
function frozenLake() {
  const seed = Math.random() * 1000;
  const cx = COLS / 2;
  const cy = ROWS / 2;
  // The few large clear pools for diving and the boss frog's water: deep
  // meltwater sunk in the snow, each big enough to swim down in and set well
  // apart from the middle where every run starts.
  const pools = [
    { x: COLS * 0.2, y: ROWS * 0.2, r: 6 },
    { x: COLS * 0.8, y: ROWS * 0.22, r: 5.6 },
    { x: COLS * 0.78, y: ROWS * 0.78, r: 6 },
    { x: COLS * 0.21, y: ROWS * 0.79, r: 5.6 }
  ];
  const terrain = [];
  for (let r = 0; r < ROWS; r++) {
    const row = [];
    for (let c = 0; c < COLS; c++) {
      // The snowfields: packed snow lies over most of the tundra, with the
      // frosted earth showing through where the wind has blown it clear.
      const drift = noise(seed + 9, c * 0.3, r * 0.3);
      const soft = noise(seed + 12, c * 0.17, r * 0.17);
      let type = drift > 0.46 ? 'moss' : 'mud';
      // The one wide frozen lake: a broad band of meltwater winding across the
      // middle of the map, its banks drifting from side to side with the noise.
      const lane = cy + Math.sin(c * 0.16 + 0.8) * 6 + (noise(seed + 3, c * 0.15, r * 0.15) - 0.5) * 9;
      const half = 11.6 + (noise(seed + 5, c * 0.22, r * 0.22) - 0.5) * 7;
      const shore = Math.abs(r - lane);
      if (shore < half) {
        // Snow islands stand up through the lake and the ice ridges freeze
        // between them, so the open water is left as narrow meltwater channels
        // winding between the two.
        const isle = noise(seed + 21, c * 0.34, r * 0.34);
        const ridge = noise(seed + 27, c * 0.21 + 40, r * 0.21);
        if (isle > 0.62) type = soft > 0.5 ? 'moss' : 'mud';
        else if (ridge > 0.6) type = 'shallow';
        else type = 'deep';
      } else if (shore < half + 1.6) {
        // The ice shelf along the lake's bank: thin ice over the meltwater.
        type = 'shallow';
      }
      // The large clear pools: deep meltwater ringed by its ice shelf.
      for (const p of pools) {
        const d = Math.hypot(c - p.x, r - p.y);
        if (d < p.r) type = d < p.r - 1.6 ? 'deep' : 'shallow';
      }
      // The spawn: a snowfield in the middle of the map, always dry land.
      const d = Math.hypot(c - cx, r - cy);
      if (d < 3.4) type = drift > 0.5 ? 'moss' : 'mud';
      row.push(type);
    }
    terrain.push(row);
  }
  return terrain;
}

// Lumen Glade: a dark grove where the pools and the plants glow. A ring of
// clear pools stands round the middle of the map, each joined to the next by a
// narrow glowing channel, with one wide pool at the top of the ring for the
// boss frog's water, and mossy banks and clearings between them elsewhere.
function grotto() {
  const seed = Math.random() * 1000;
  const cx = COLS / 2;
  const cy = ROWS / 2;
  const n = 10;
  // Where the ring begins its turn, drifting with the seed, so a grove is
  // never laid out the same way twice.
  const spin = noise(seed + 2, 4.2, 11.5) * Math.PI * 2 - Math.PI / 2;
  // The ring of channels the pools stand on: its radius sways in and out with
  // the noise, so the ring is never a perfect circle.
  const ring = (a) => 17 + (noise(seed + 3, Math.cos(a) * 2.4 + 9, Math.sin(a) * 2.4 + 9) - 0.5) * 6.2;
  const pools = [];
  for (let i = 0; i < n; i++) {
    const a = spin + (i / n) * Math.PI * 2;
    const rad = 4.8 + noise(seed + 11, i * 2.1, 5.7) * 1.4;
    pools.push({ x: cx + Math.cos(a) * ring(a), y: cy + Math.sin(a) * ring(a), rad });
  }
  // The one wide pool at the top of the ring, wide enough for the boss frog.
  let top = 0;
  for (let i = 1; i < n; i++) if (pools[i].y < pools[top].y) top = i;
  pools[top].rad = 10.6;
  const terrain = [];
  for (let r = 0; r < ROWS; r++) {
    const row = [];
    for (let c = 0; c < COLS; c++) {
      // The mossy carpet and the dark loam: the carpet lies over most of the
      // glade, the loam showing through where the roots have turned it.
      const drift = noise(seed + 9, c * 0.3, r * 0.3);
      let type = drift > 0.52 ? 'moss' : 'mud';
      // The ring of glowing channels, winding between the pools.
      const dx = c - cx;
      const dy = r - cy;
      const d = Math.hypot(dx, dy);
      const dr = Math.abs(d - ring(Math.atan2(dy, dx)));
      if (dr < 2.4) type = dr < 0.9 ? 'deep' : 'shallow';
      // The ring of clear pools: each one a little wider than its channel,
      // with the deep water at its heart and the bright shallows round it.
      for (const p of pools) {
        const pd = Math.hypot(c - p.x, r - p.y);
        if (pd < p.rad) type = pd < p.rad - 1.6 ? 'deep' : 'shallow';
      }
      // The spawn: a mossy clearing in the middle of the ring, always dry land.
      if (d < 3.6) type = drift > 0.5 ? 'moss' : 'mud';
      row.push(type);
    }
    terrain.push(row);
  }
  return terrain;
}

// Blossom Shrine: a quiet temple garden in full bloom. Smooth geometric ponds
// — a larger round pond at the heart, four round ponds at the corners and two
// oblong ponds along the top and the bottom — are linked by narrow stone
// channels running in straight lines, with a grass island in the heart pond for
// the run's spawn, and soft spring grass and pale raked stone paths elsewhere.
function garden() {
  const seed = Math.random() * 1000;
  const cx = COLS / 2;
  const cy = ROWS / 2;
  // The four round ponds at the corners of the garden, and the straight lines
  // of the grid the channels run along between them.
  const corner = [
    [COLS * 0.21, ROWS * 0.21],
    [COLS * 0.79, ROWS * 0.21],
    [COLS * 0.79, ROWS * 0.79],
    [COLS * 0.21, ROWS * 0.79]
  ];
  const lineX = [corner[0][0], cx, corner[1][0]];
  const lineY = [corner[0][1], cy, corner[3][1]];
  // The two oblong ponds along the top and the bottom of the garden.
  const topO = { x: cx, y: ROWS * 0.13 };
  const botO = { x: cx, y: ROWS * 0.87 };
  const heartR = 10.2;
  const heartDeep = 8.6;
  const cornerR = 6.6;
  const cornerDeep = 5;
  const obRx = 10.2;
  const obRy = 5.2;
  const rim = 1.8;
  const chanW = 1.25;
  const chanDeep = 0.65;
  const terrain = [];
  for (let r = 0; r < ROWS; r++) {
    const row = [];
    for (let c = 0; c < COLS; c++) {
      // The soft spring grass and the pale raked stone paths: the grass lies
      // over most of the garden, the stone paths showing between the ponds.
      const drift = noise(seed + 9, c * 0.3, r * 0.3);
      const soft = noise(seed + 12, c * 0.18, r * 0.18);
      let type = drift + (soft - 0.5) * 0.3 > 0.5 ? 'moss' : 'mud';
      // The narrow channels linking the ponds, running straight along the
      // garden's own lines, with the deep water in their hearts.
      let dr = 99;
      if (r > lineY[0] && r < lineY[2]) dr = Math.min(Math.abs(c - lineX[0]), Math.abs(c - lineX[2]));
      if (r > topO.y && r < botO.y) dr = Math.min(dr, Math.abs(c - cx));
      if (c > lineX[0] && c < lineX[2]) {
        dr = Math.min(dr, Math.abs(r - lineY[0]), Math.abs(r - cy), Math.abs(r - lineY[2]));
      }
      if (dr < chanW) type = dr < chanDeep ? 'deep' : 'shallow';
      // The four round ponds at the corners of the garden, each with its deep
      // water inside and its clear shallows round it.
      for (const q of corner) {
        const pd = Math.hypot(c - q[0], r - q[1]);
        if (pd < cornerR) type = pd < cornerDeep ? 'deep' : 'shallow';
      }
      // The two oblong ponds along the top and the bottom of the garden.
      for (const o of [topO, botO]) {
        const e = Math.hypot((c - o.x) / obRx, (r - o.y) / obRy);
        if (e < 1) {
          const deep = Math.hypot((c - o.x) / (obRx - rim), (r - o.y) / (obRy - rim)) < 1;
          type = deep ? 'deep' : 'shallow';
        }
      }
      // The larger pond at the garden's heart: clear jade water round the
      // grass island the run starts on.
      const d = Math.hypot(c - cx, r - cy);
      if (d < heartR) type = d < heartDeep ? 'deep' : 'shallow';
      // The spawn: a grass island in the middle of the heart pond.
      if (d < 3.6) type = drift > 0.5 ? 'moss' : 'mud';
      row.push(type);
    }
    terrain.push(row);
  }
  return terrain;
}

// Tidewater Ruins: a sunken temple at golden hour. One wide lagoon lies at the
// heart of the coast with sandbars standing up through it, the temple's broken
// walls run out as straight channels — lengths of drowned wall broken by falls
// of stone — a few tidal pools lie among the stones, and warm golden sand and
// dune grass lie over the rest of the map.
function ruins() {
  const seed = Math.random() * 1000;
  const cx = COLS / 2;
  const cy = ROWS / 2;
  const shoreR = 11.6;
  // The temple's broken walls: two running down the coast and two across it,
  // set at the lagoon's own shore and running out to the edges of the map as
  // lengths of channel broken by falls of stone.
  const walls = [
    { vertical: true, at: cx - shoreR },
    { vertical: true, at: cx + shoreR },
    { vertical: false, at: cy - shoreR },
    { vertical: false, at: cy + shoreR }
  ];
  // A few tidal pools among the stones, sunk in the dunes away from the
  // lagoon and the run's spawn.
  const pools = [
    { x: COLS * 0.12, y: ROWS * 0.5, r: 2.7 },
    { x: COLS * 0.88, y: ROWS * 0.52, r: 2.6 },
    { x: COLS * 0.46, y: ROWS * 0.07, r: 2.4 },
    { x: COLS * 0.52, y: ROWS * 0.93, r: 2.5 }
  ];
  // Where the falls of stone in the walls begin, drifting with the seed, so a
  // ruin is never broken in the same places twice.
  const breakAt = Math.floor(seed * 7);
  const terrain = [];
  for (let r = 0; r < ROWS; r++) {
    const row = [];
    for (let c = 0; c < COLS; c++) {
      // The warm golden sand and the dune grass: the grass lies over the dunes
      // the wind has made, the sand along the shore and the open bars.
      const drift = noise(seed + 9, c * 0.3, r * 0.3);
      const soft = noise(seed + 12, c * 0.17, r * 0.17);
      let type = drift + (soft - 0.5) * 0.3 > 0.5 ? 'moss' : 'mud';
      // The one wide lagoon at the heart of the coast: its shore drifting in
      // and out with the tide of the noise, clear turquoise shallows round a
      // deep sapphire middle.
      const d = Math.hypot(c - cx, r - cy);
      const sway = (noise(seed + 3, c * 0.16, r * 0.16) - 0.5) * 5;
      const shore = d - shoreR - sway;
      if (shore < 1.8) type = shore < -0.4 ? 'deep' : 'shallow';
      // Sandbars stand up through the lagoon, so the tide breaks over them
      // rather than covering the coast in one open lake.
      if (shore < 1.8) {
        const bar = noise(seed + 21, c * 0.33, r * 0.33);
        if (bar > 0.66) type = soft > 0.5 ? 'moss' : 'mud';
      }
      // The temple's broken walls: straight channels along the lengths of
      // fallen wall, with deep water along their hearts and the shallows
      // spilling over their feet, and a gap of six cells every seventeen
      // where the wall has fallen in and the tide runs shallow over it, so
      // the channel still runs through the ruin from the lagoon to the edges.
      for (const w of walls) {
        const across = w.vertical ? c : r;
        const along = w.vertical ? r : c;
        const dw = Math.abs(across - w.at);
        if (dw > 1.75) continue;
        const broken = (along + breakAt) % 17 >= 11;
        if (dw < 0.8 && !broken) type = 'deep';
        else if (type !== 'deep') type = 'shallow';
      }
      // A few tidal pools among the stones, each deep in its middle with its
      // clear shallows round it.
      for (const p of pools) {
        const pd = Math.hypot(c - p.x, r - p.y);
        if (pd < p.r) type = pd < p.r - 1.1 ? 'deep' : 'shallow';
      }
      // The spawn: a dry sandbar in the middle of the lagoon, clear of the
      // water on every side.
      if (d < 3.6) type = drift > 0.5 ? 'moss' : 'mud';
      row.push(type);
    }
    terrain.push(row);
  }
  return terrain;
}

export function terrainAt(terrain, x, y) {
  const c = Phaser.Math.Clamp(Math.floor(x / TILE), 0, COLS - 1);
  const r = Phaser.Math.Clamp(Math.floor(y / TILE), 0, ROWS - 1);
  return terrain[r][c];
}

// A random point on one of the given ground types, outside the avoid circle.
export function randomPoint(terrain, types, avoid = null) {
  for (let i = 0; i < 300; i++) {
    const x = Phaser.Math.Between(40, WORLD_W - 40);
    const y = Phaser.Math.Between(40, WORLD_H - 40);
    if (!types.includes(terrainAt(terrain, x, y))) continue;
    if (avoid && Phaser.Math.Distance.Between(x, y, avoid.x, avoid.y) < avoid.r) continue;
    return { x, y };
  }
  return null;
}
