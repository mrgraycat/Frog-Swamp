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
  },
  {
    key: 'tundra',
    name: 'Icebloom Tundra',
    tagline: 'The cold keeps still.',
    layout: 'frozen',
    bg: '#101d26',
    accent: 0x8fe0f4,
    accent2: 0xf0fcff,
    water: 0x7ad0e0,
    // The minimap's own colours: the frosted earth, the snow chilled a little
    // blue so the frog's dot and the dark water both stand out on it, the pale
    // meltwater and the cold deep, so the map wears the place it is drawn from.
    map: { mud: 0x5d544a, moss: 0xbfd2de, shallow: 0xa9dbe2, deep: 0x123a4a },
    // The ground's palettes, in the same shape as the classic swamp's: frosted
    // earth and packed snow with blue shadow, pale meltwater and the deep teal.
    look: {
      mud: { base: [0x5d544a, 0x5e554b, 0x5c5349, 0x5f574d], speck: 0x413a32, light: 0x8a7f6f, dark: 0x3a332c, wet: 0x6f8090, ripples: 0 },
      moss: { base: [0xdde9f0, 0xdeeaf1, 0xdce8ef, 0xdfebf2], speck: 0xb9cede, light: 0xffffff, dark: 0xa8c2d6, wet: 0xb8cfe0, ripples: 0 },
      shallow: { base: [0xa9dbe2, 0xaadce3, 0xa8dae1, 0xabdde4], speck: 0x7fc2cf, light: 0xdff6fa, dark: 0x6aa8b8, glint: 0xf4ffff, silt: 0x8a9aa0, ripples: 6 },
      deep: { base: [0x123a4a, 0x133b4b, 0x113949, 0x143c4c], speck: 0x0b2836, light: 0x2e6f80, dark: 0x0a202c, glint: 0xc8f0ff, silt: 0x24485c, ripples: 6 }
    },
    wet: 0x6f90a8,
    thin: 0xe4f6fb,
    // The plants this place grows instead of the swamp's reeds, ferns, flowers
    // and bushes: frosted reeds, snowdrop clumps, frozen lilies, snow-capped
    // bushes, and the icicle clusters that stand at the cold water's edge.
    flora: {
      reed: ['frost-reed-0', 'frost-reed-1', 'frost-reed-2'],
      fern: 'snowdrop',
      flower: 'frost-bloom',
      bush: ['frost-bush-0', 'frost-bush-1', 'frost-bush-2'],
      ice: ['icicle-0', 'icicle-1', 'icicle-2']
    },
    // A cold, frosted tone over the trees, and the Glass Fall hung at a pool's
    // edge, with its own slow sparkle playing round it.
    treeTint: 0xc6dce6,
    landmark: 'glass-fall',
    landmarkEdge: true,
    ambient: 'snow',
    // The weather of this place: brief sleet with white splashes, a cold blue
    // mist, and a blue-shaded rain that darkens the snow.
    rain: 0xeaf6ff,
    splash: 0xffffff,
    shade: 0x1c2c3a,
    fog: 0xcfe0ec,
    rainTime: 0.55,
    // The ice floe the frog rides in place of the log, and the night of this
    // place: a blue moon tinting the snow, with an aurora across the sky.
    raft: 'ice-floe',
    night: 0x163a72,
    nightA: 0.42,
    sky: 'aurora',
    // The clear, sparse sound of snow: a high, slow glass tone kept quiet
    // under the swamp's own bed.
    cool: true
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
