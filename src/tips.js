// Swamp tips: one-line strategy facts, said at most once each on this device.
// New players get them after the tutorial; returning players start with them off
// and can turn them on from the pause menu.

const KEY = 'frog-swamp-tips';
const ENABLED_KEY = 'frog-swamp-tips-enabled';
const TUTORIAL_KEY = 'frog-swamp-tutorial';
let enabled = null;

// A first-time player gets the quiet coaching by default. Someone who had already
// finished the tutorial before this setting existed starts with a normal, quiet run.
export function tipsEnabled() {
  if (enabled !== null) return enabled;
  try {
    const saved = localStorage.getItem(ENABLED_KEY);
    enabled = saved === null
      ? localStorage.getItem(TUTORIAL_KEY) !== 'done'
      : saved === 'on';
  } catch {
    enabled = true;
  }
  return enabled;
}

export function setTipsEnabled(on) {
  enabled = !!on;
  try {
    localStorage.setItem(ENABLED_KEY, enabled ? 'on' : 'off');
  } catch {
    // Storage is unavailable: keep the setting for this page only.
  }
}

// Completing a first tutorial keeps the new-player default after the lesson flag
// changes to done, without overriding a choice the player already made.
export function enableTipsIfUnset() {
  try {
    const saved = localStorage.getItem(ENABLED_KEY);
    if (saved === null) {
      enabled = true;
      localStorage.setItem(ENABLED_KEY, 'on');
    } else {
      enabled = saved === 'on';
    }
  } catch {
    enabled = true;
  }
}

// Turning the tutorial off keeps its independent tips setting; only a player with
// no saved choice gets the returning-player default of quiet strategy tips.
export function disableTipsIfUnset() {
  try {
    const saved = localStorage.getItem(ENABLED_KEY);
    if (saved === null) {
      enabled = false;
      localStorage.setItem(ENABLED_KEY, 'off');
    } else {
      enabled = saved === 'on';
    }
  } catch {
    enabled = false;
  }
}

// Each tip: an id kept in the device's list, the line said in the card, and
// when it has come up — read from the swamp's own state, checked in order.
export const TIPS = [
  {
    id: 'gator-water',
    text: 'Gators stay in the water. Mud and moss are safe from them.',
    when: (c) => c.near.gator <= 350
  },
  {
    id: 'snake-land',
    text: 'Snakes stay on land. Water leaves them behind.',
    when: (c) => c.near.snake <= 350
  },
  {
    id: 'bush-hide',
    text: 'Bushes hide you. Gators, snakes and herons lose you inside.',
    when: (c) => c.inBush
  },
  {
    id: 'log-ride',
    text: "Swim into a log to ride it. Gators can't bite you on a log.",
    when: (c) => (c.riding && !c.ridingPad) || c.near.log <= 220
  },
  {
    id: 'pad-ride',
    text: 'Hop onto a lily pad to ride it across open water.',
    when: (c) => c.ridingPad || c.near.pad <= 220
  },
  {
    id: 'pad-hide',
    text: 'Swim fast under a lily pad to stay hidden.',
    when: (c) => c.inPad
  },
  {
    id: 'boss-water',
    text: 'The Boss Frog stays in the water until level 5. Lash it from the bank.',
    when: (c) => c.near.boss <= 420 && c.level < 5
  },
  {
    id: 'dive-hide',
    text: 'Diving slips leeches, snakes and gators.',
    when: (c) => c.diving
  },
  {
    id: 'heron-reeds',
    text: 'Herons stand still in the reeds, then strike. Lash twice.',
    when: (c) => c.near.heron <= 300
  },
  {
    id: 'night-gators',
    text: 'At night gators see further. Keep to the bank.',
    when: (c) => c.night
  },
  {
    id: 'chain',
    text: 'Eat again within 4 seconds to raise the chain, up to ×5.',
    when: (c) => c.chain >= 2
  },
  {
    id: 'lily-heal',
    text: 'Lash the white lily to heal.',
    when: (c) => c.near.bloom <= 320
  },
  {
    id: 'turtle',
    text: 'Snapping turtles bite hard. Lash twice and take the gems.',
    when: (c) => c.near.turtle <= 300
  },
  {
    id: 'wall-hop',
    text: 'Hold Hop past the gold mark to leap a stone wall.',
    when: (c) => c.wall
  }
];

let seen = null;

function load() {
  if (seen) return seen;
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    seen = new Set(Array.isArray(list) ? list : []);
  } catch {
    // Storage is unavailable: the tips are said again with the page.
    seen = new Set();
  }
  return seen;
}

// The tips already said on this device.
export function tipsSeen() {
  return load();
}

// A tip has been said: it is kept on the device and never said again.
export function markTipSeen(id) {
  const s = load();
  if (s.has(id)) return;
  s.add(id);
  try {
    localStorage.setItem(KEY, JSON.stringify([...s]));
  } catch {
    // Storage is unavailable: nothing was saved.
  }
}

// The first tip whose moment has come and that has not been said yet.
export function pickTip(ctx) {
  const s = load();
  for (const tip of TIPS) {
    if (s.has(tip.id)) continue;
    if (tip.when(ctx)) return tip;
  }
  return null;
}
