// The frog's upgrades, bought with gems at the pause screen. Each track has its
// own number of levels: the tongue reaches further, comes back faster, grabs
// from further off, or hits harder, the hop leaps further, Iron hide takes
// a little off every bite the frog takes, and Swift feet carries the frog
// faster over its own feet. Every track is the long one now, at five levels:
// three went in a single good run, and five is a chase that lasts the whole
// swamp.
export const UPGRADES = [
  { key: 'reach', label: 'Longer Reach', max: 5 },
  { key: 'return', label: 'Faster Return', max: 5 },
  { key: 'grab', label: 'Wider Grab', max: 5 },
  { key: 'bite', label: 'Stronger Lash', max: 5 },
  { key: 'hop', label: 'Longer Hop', max: 5 },
  { key: 'hide', label: 'Iron Hide', max: 5 },
  { key: 'swift', label: 'Swift Feet', max: 5 }
];

// The most levels any one upgrade track has: kept for anything that only needs
// to know the longest a track can be. Every track carries its own `max`, which
// is what the pause card and the shop read.
export const MAX_LEVEL = 5;

// The most levels one track has: its own `max` from the list above, or the
// longest any track has when the key is not one of the upgrades.
export function maxLevelOf(key) {
  const track = UPGRADES.find((u) => u.key === key);
  return track ? track.max : MAX_LEVEL;
}

// Each level costs a good deal more gems than the one before: the first is a
// comfort worth saving for, and the last is a real investment, so nothing is
// maxed out in a single level of the swamp. The fourth and fifth levels of
// every track climb by twelve gems, and Iron hide is the dearer track: 24, 36,
// 48, 60 and 72. Swift feet gives only four per cent between its last two
// levels, so its whole track is the gentler climb of 8, 16, 24, 32 and 40.
export function upgradeCost(level, key) {
  if (key === 'hide') return 24 + level * 12;
  if (key === 'swift') return 8 + level * 8;
  if (level <= 2) return 8 + level * 8;
  return 24 + (level - 2) * 12;
}

// How much faster Swift feet carries the frog: five per cent a level for the
// first three and two per cent for the last two, so the track is worth 5, 10,
// 15, 17 and 19 per cent in all. It carries walking and swimming alone,
// including a dive: hops, the tongue, riding speed and the frog's own size read
// none of it, so no hitbox, wall-hop gate or boss balance moves.
export function speedBoost(level) {
  const lv = Math.max(0, Math.min(MAX_LEVEL, Number(level) || 0));
  return 1 + 0.05 * Math.min(lv, 3) + 0.02 * Math.max(0, lv - 3);
}

// The firefly lure, bought at the pause screen beside the other upgrades. It is
// not a track of levels but one light bought again and again: every 12 gems
// lights it for a minute at the same strength, and a light bought again while
// it burns adds another minute, up to three minutes banked. It never grows
// stronger, so its price never rises, and it is the one thing a frog that has
// bought every track out can always spend its gems on.
export const LURE_LABEL = 'Firefly Lure';
export const LURE_COST = 12;
export const LURE_SECONDS = 60;
export const LURE_MAX_TIME = LURE_SECONDS * 3;
// A lit lure draws flying food from this far, and those flies bolt away from
// the frog slower while it is lit.
export const LURE_RADIUS = 360;
export const LURE_BOLT = 0.6;

// Every run starts with this many gems in the pouch: the price of the first
// level of any upgrade, so a player who skips the lessons is never behind one
// who follows them. Ad and saved reward gems are bonus gems on top of it.
export const BEGIN_GEMS = upgradeCost(0);
