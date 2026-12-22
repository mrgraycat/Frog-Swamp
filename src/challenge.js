// The challenge of a swamp: one short goal at a time, picked when a level
// starts. A goal that is done gives its gems with a gold line; one that can no
// longer be done is cleared without a word, so the swamp never scolds a player
// for it. Every goal is drawn from what the run itself is doing: what it eats,
// the chain it holds, the night it lasts, the water it hides in, the predators
// it beats and the bullfrog it brings down.
//
// The goals come in four tiers, and a tier opens at a level: gentle ones for the
// first swamps, then the swamp's teeth (the predators), the bullfrog's teeth
// (its grip, its dodge, its open window), and the top with the endless game
// past a hundred. A level picks from the tiers it has opened, weighted to the
// newest, so a level-40 swamp mostly asks a level-40 goal and never a level-3
// one for long. The counts climb with the level where the swamp itself grows,
// so a goal is never tiny at the top or huge at the bottom, and the gems grow
// with the tier.

// The counts that climb with the level: 1–9 / 10–29 / 30–99 / 100+.
const flyGoal = (level) => (level >= 100 ? 60 : level >= 30 ? 40 : 20);
const unbittenFlies = (level) => (level >= 100 ? 60 : level >= 30 ? 40 : level >= 10 ? 20 : 10);
const dragonflyGoal = (level) => (level >= 100 ? 10 : level >= 30 ? 7 : level >= 10 ? 5 : 3);
const chainGoal = (level) => (level >= 100 ? 30 : level >= 30 ? 20 : level >= 10 ? 12 : 8);
const fireflyGoal = (level) => (level >= 100 ? 15 : level >= 30 ? 12 : level >= 10 ? 8 : 5);
const gatorGoal = (level) => (level >= 100 ? 8 : level >= 30 ? 5 : 3);
const nightGoal = (level) => (level >= 100 ? 3 : level >= 30 ? 2 : 1);
const gemGoal = (level) => (level >= 100 ? 20 : level >= 30 ? 15 : 10);

// Every goal: its key, the tier it belongs to, what it pays, how many of the
// thing it asks for (`of`, a number or a count from the level — left out when
// the goal is only done the once), and the line the player reads.
export const GOALS = [
  // Tier 1 — the first swamps (from level 1): eating, moving, hiding.
  { key: 'flies', tier: 1, gems: 6, of: unbittenFlies, line: (n) => `Eat ${n} flies without being bitten` },
  { key: 'dragonflies', tier: 1, gems: 5, of: dragonflyGoal, line: (n) => `Eat ${n} dragonflies` },
  { key: 'chain', tier: 1, gems: 8, of: chainGoal, line: (n) => `Chain ${n} bugs` },
  { key: 'flies20', tier: 1, gems: 6, of: flyGoal, line: (n) => `Eat ${n} flies in one swamp` },
  { key: 'fireflies', tier: 1, gems: 6, of: fireflyGoal, line: (n) => `Eat ${n} fireflies` },
  { key: 'beetle', tier: 1, gems: 5, line: () => 'Eat a beetle' },
  { key: 'lily', tier: 1, gems: 5, line: () => 'Pick a white lily' },
  { key: 'hops', tier: 1, gems: 5, of: 10, line: (n) => `Hop ${n} times` },
  { key: 'dives', tier: 1, gems: 5, of: 3, line: (n) => `Dive under the water ${n} times` },
  { key: 'bush', tier: 1, gems: 5, of: 3, line: (n) => `Hide in a bush ${n} times` },
  { key: 'log', tier: 1, gems: 6, of: 3, line: (n) => `Ride a log for ${n} seconds` },
  { key: 'wound', tier: 1, gems: 6, line: () => 'Catch something with a full-wound lash' },

  // Tier 2 — the swamp's teeth (from level 10): the predators.
  { key: 'gators3', tier: 2, gems: 8, of: gatorGoal, line: (n) => `Beat ${n} gators without being bitten` },
  { key: 'snakes2', tier: 2, gems: 7, of: 2, line: (n) => `Eat ${n} snakes` },
  { key: 'turtles2', tier: 2, gems: 7, of: 2, line: (n) => `Beat ${n} snapping turtles` },
  { key: 'heron', tier: 2, gems: 7, line: () => 'Beat a heron' },
  { key: 'ducklings3', tier: 2, gems: 8, of: 3, line: (n) => `Eat ${n} ducklings` },
  { key: 'chain12', tier: 2, gems: 9, of: chainGoal, line: (n) => `Chain ${n} bugs` },
  { key: 'dragonflies5', tier: 2, gems: 7, of: dragonflyGoal, line: (n) => `Eat ${n} dragonflies in one swamp` },
  { key: 'dives5', tier: 2, gems: 6, of: 5, line: (n) => `Dive under the water ${n} times` },
  { key: 'bushes3', tier: 2, gems: 6, of: 3, line: (n) => `Hide in a bush ${n} times` },
  { key: 'logEat3', tier: 2, gems: 8, of: 3, line: (n) => `Eat ${n} creatures while riding a log` },
  { key: 'gems10', tier: 2, gems: 6, of: gemGoal, line: (n) => `Pick up ${n} gems in one swamp` },
  { key: 'night', tier: 2, gems: 6, of: nightGoal, line: (n) => (n > 1 ? `Survive ${n} nights` : 'Survive a whole night') },
  { key: 'nightClean', tier: 2, gems: 10, of: 1, line: () => 'Get through a whole night without being bitten' },

  // Tier 3 — the bullfrog's teeth (from level 30): the grip, the dodge, the
  // open window.
  { key: 'boss', tier: 3, gems: 8, line: () => 'Beat the boss frog without touching land' },
  { key: 'bossGrip', tier: 3, gems: 9, line: () => "Hop free of the boss frog's grip" },
  { key: 'bossOpen', tier: 3, gems: 9, line: () => 'Land a lash on the boss frog while it is open' },
  { key: 'bossClean', tier: 3, gems: 10, line: () => 'Beat the boss frog without being bitten by it' },
  { key: 'chain20', tier: 3, gems: 10, of: chainGoal, line: (n) => `Chain ${n} bugs` },
  { key: 'flies40', tier: 3, gems: 9, of: flyGoal, line: (n) => `Eat ${n} flies in one swamp` },
  { key: 'gators5', tier: 3, gems: 10, of: gatorGoal, line: (n) => `Beat ${n} gators in one swamp` },
  { key: 'night2', tier: 3, gems: 11, of: nightGoal, line: (n) => `Survive ${n} nights` },
  { key: 'hopSoak', tier: 3, gems: 8, line: () => 'Dive out of a lash' },
  { key: 'bossDodge', tier: 3, gems: 8, line: () => 'Make the boss frog slip your lash' },

  // Tier 4 — the top (from level 100): the bullfrog that feeds, and the
  // endless swamp.
  { key: 'bossCleanNoLand', tier: 4, gems: 12, line: () => 'Beat the boss frog without being bitten or touching land' },
  { key: 'chain30', tier: 4, gems: 12, of: chainGoal, line: (n) => `Chain ${n} bugs` },
  { key: 'flies60', tier: 4, gems: 11, of: flyGoal, line: (n) => `Eat ${n} flies in one swamp` },
  { key: 'fireflies15', tier: 4, gems: 11, of: fireflyGoal, line: (n) => `Eat ${n} fireflies` },
  { key: 'gators8', tier: 4, gems: 12, of: gatorGoal, line: (n) => `Beat ${n} gators in one swamp` },
  { key: 'night3', tier: 4, gems: 12, of: nightGoal, line: (n) => `Survive ${n} nights` },
  { key: 'gems20', tier: 4, gems: 11, of: gemGoal, line: (n) => `Pick up ${n} gems in one swamp` },
  { key: 'bossGrip2', tier: 4, gems: 12, of: 2, line: () => "Hop free of the boss frog's grip twice in one fight" },
  { key: 'bossOpen2', tier: 4, gems: 12, of: 2, line: () => 'Land 2 lashes on the boss frog while it is open' }
];

// The tier that opens at each level: 1, 2, 3 and 4, a level past each.
export const TIER_FROM = [1, 10, 30, 100];

// How likely each tier is to be drawn at a level: the newest tier is always
// the likeliest, and the older tiers fade as the level climbs, so a level-40
// swamp mostly asks a level-40 goal and a level-300 swamp asks the top one
// half as often again as everything else together.
export function tierWeights(level) {
  if (level >= 200) return [0, 0.05, 0.25, 1];
  if (level >= 100) return [0, 0.1, 0.5, 1];
  if (level >= 30) return [0.1, 0.4, 1, 0];
  if (level >= 10) return [0.3, 1, 0, 0];
  return [1, 0, 0, 0];
}

// A goal picked for a level: only from the tiers the level has opened,
// weighted to the newest, and never the one that has just been decided, so two
// swamps in a row never ask for the same thing.
export function pickGoal(last, level) {
  const weights = tierWeights(level);
  const pool = GOALS.filter((g) => g.key !== last && weights[g.tier - 1] > 0);
  if (!pool.length) return GOALS[0];
  let total = 0;
  for (const g of pool) total += weights[g.tier - 1];
  let roll = Math.random() * total;
  for (const g of pool) {
    roll -= weights[g.tier - 1];
    if (roll < 0) return g;
  }
  return pool[pool.length - 1];
}
