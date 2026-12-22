// The universes: the places a run can be dealt. Every one of them keeps the
// same creatures, food, Boss Frog, pickups, upgrades and rules — only the
// world around the frog changes: its ground and water colours, its layout, its
// plants and landmark, the air that drifts over it and the raft it rides.
//
// A run's universe is drawn from its seed at random (never the one just
// played), the Daily Swamp's from the day's seed so everyone gets the same
// place that day, and the guided first run always keeps the classic bog.
//
// The tester's pick (frog-swamp-test-universe) is only ever set from the
// preview's secret menu, so the published game always deals at random.
export const UNIVERSES = [
  {
    key: 'bog',
    name: 'Open Bog',
    tagline: 'The swamp as it has always been.',
    layout: 'open'
  },
  {
    key: 'cypress',
    name: 'Cypress Maze',
    tagline: 'Narrow water between the roots.',
    layout: 'maze'
  },
  {
    key: 'caldera',
    name: 'Cinder Caldera',
    tagline: 'The mountain breathes here.',
    layout: 'caldera',
    bg: '#221a16',
    accent: 0xff8a3c,
    accent2: 0xffd27a,
    water: 0x3fb6ae,
    // The minimap's own colours: the dark basalt, the ash lichen and the two
    // springs, so the map wears the place it is drawn from.
    map: { mud: 0x2e2520, moss: 0x4a4632, shallow: 0x3fb6ae, deep: 0x1e4756 },
    // The ground's palettes, in the same shape as the classic swamp's: the
    // basalt and ash-lichen land, the bright hot springs and the ember-lit deep.
    look: {
      mud: { base: [0x3a2f28, 0x3b3029, 0x392e27, 0x3c312a], speck: 0x241c17, light: 0x6a5644, dark: 0x1e1714, wet: 0x4a2c1a, ripples: 0 },
      moss: { base: [0x4a4632, 0x4b4733, 0x494531, 0x4c4834], speck: 0x33301f, light: 0x8a8256, dark: 0x2b2919, wet: 0x3a3424, ripples: 0 },
      shallow: { base: [0x3fb6ae, 0x40b7af, 0x3eb5ad, 0x41b8b0], speck: 0x2a908a, light: 0x8ae0d6, dark: 0x1f7a76, glint: 0xe8fff8, silt: 0x9a7a52, ripples: 6 },
      deep: { base: [0x1e4756, 0x1f4857, 0x1d4655, 0x204958], speck: 0x143542, light: 0x3a7e8e, dark: 0x0f2a36, glint: 0xbfeef0, silt: 0x5a3420, ripples: 6 }
    },
    wet: 0x2a221c,
    thin: 0x9ad8c8,
    // The plants this place grows instead of the swamp's reeds, ferns and flowers.
    flora: { reed: ['ember-reed-0', 'ember-reed-1', 'ember-reed-2'], fern: 'ember-fern', flower: 'ember-bloom' },
    // A warm, charred tone over the trees, and the landmark at the spring.
    treeTint: 0xdcb9a0,
    landmark: 'ember-heart',
    ambient: 'ember',
    raftTint: 0x9a7a66,
    // The weather of this place: rain falls as a warm ash-wash, the ground
    // darkens warm under it, and the mist is a steam haze off the springs.
    rain: 0xffb48a,
    splash: 0xffd0a0,
    shade: 0x241410,
    fog: 0xffd0b0,
    // The glowing vent mushrooms that grow in the cracks of its ground, and the
    // low warm pulse heard under the swamp's own bed while a run is here.
    vent: 'ember-vent',
    warm: true
  }
];

export const universeByKey = (key) => UNIVERSES.find((u) => u.key === key) || UNIVERSES[0];

// The tester's choice, set only by the preview's secret menu.
function testPick() {
  try {
    const key = localStorage.getItem('frog-swamp-test-universe');
    return key && UNIVERSES.some((u) => u.key === key) ? key : '';
  } catch {
    return '';
  }
}

// Deals a run's universe: the tester's pick when one is set, the classic bog
// while the lessons are being taught, and otherwise a fresh one from the run's
// own random — never the one just played. A Daily Swamp passes no `last`, so
// the day's seed alone decides it and every player gets the same place.
export function dealUniverse({ daily = false, lesson = false, last = '' } = {}) {
  const test = testPick();
  if (test) return universeByKey(test);
  if (lesson) return universeByKey('bog');
  const pool = daily ? UNIVERSES : UNIVERSES.filter((u) => u.key !== last);
  const list = pool.length ? pool : UNIVERSES;
  return list[Math.floor(Math.random() * list.length)] || UNIVERSES[0];
}
