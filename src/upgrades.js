// The frog's upgrades, bought with gems at the pause screen. Each track has its
// own number of levels: the tongue reaches further, comes back faster, grabs
// from further off, or hits harder, the hop leaps further, and Iron hide takes
// a little off every bite the frog takes. The stronger lash is the long track,
// at five levels; every other one is three.
export const UPGRADES = [
  { key: 'reach', label: 'Longer reach', max: 3 },
  { key: 'return', label: 'Faster return', max: 3 },
  { key: 'grab', label: 'Wider grab', max: 3 },
  { key: 'bite', label: 'Stronger lash', max: 5 },
  { key: 'hop', label: 'Longer hop', max: 3 },
  { key: 'hide', label: 'Iron hide', max: 3 }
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
// maxed out in a single level of the swamp. The stronger lash's last two levels
// climb by twelve gems, and Iron hide is the dearer track: 24, 36 and 48.
export function upgradeCost(level, key) {
  if (key === 'hide') return 24 + level * 12;
  if (level <= 2) return 8 + level * 8;
  return 24 + (level - 2) * 12;
}

// The firefly lure, bought at the pause screen beside the other upgrades. Each
// level brightens it and widens the area it draws food from, and the third also
// slows the flies that usually bolt away.
export const LURE_LABEL = 'Firefly lure';
export const MAX_LURE = 3;

export function lureCost(level) {
  return 12 + level * 10;
}
