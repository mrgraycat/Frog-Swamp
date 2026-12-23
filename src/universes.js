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
    layout: 'open',
    // Its ride: a heavy cypress log, steady, with a soft drift and a small roll.
    ride: {
      kind: 'log',
      speed: 120,
      wander: 0.45,
      turn: 0.85,
      half: 46,
      side: 12,
      grab: 12,
      reach: 23,
      step: 125,
      bob: 0,
      roll: 0.012,
      trail: 'ripple',
      sound: 'creak'
    },
    bg: '#12201a',
    accent: 0xf2c266,
    accent2: 0xfff0c8,
    water: 0x3f8a7a,
    // The minimap's own colours: the wet mud and the moss of the banks, the
    // green shallows and the deep teal of the bayou's river, so the map wears
    // the place it is drawn from.
    map: { mud: 0x4c4430, moss: 0x3f6a3a, shallow: 0x3a8274, deep: 0x1a3c40 },
    // The ground's palettes, in the same shape as the classic swamp's: the
    // bayou's wet mud and moss, its green shallows and the deep teal of the
    // river with the first light of morning on it.
    look: {
      mud: { base: [0x4c3e2a, 0x4d3f2b, 0x4b3d29, 0x4e402c], speck: 0x30271a, light: 0x7a6646, dark: 0x2c2416, wet: 0x3a3322, ripples: 0 },
      moss: { base: [0x40693a, 0x416a3b, 0x3f6839, 0x426b3c], speck: 0x93b268, light: 0x6f9a50, dark: 0x274020, wet: 0x35542c, ripples: 0 },
      shallow: { base: [0x3f8476, 0x408577, 0x3e8375, 0x418678], speck: 0x2c665a, light: 0x8fc8b4, dark: 0x1f5a4c, glint: 0xe8fff4, silt: 0x6f6a44, ripples: 6 },
      deep: { base: [0x1a3c3e, 0x1b3d3f, 0x193b3d, 0x1c3e40], speck: 0x102c2e, light: 0x3f7a72, dark: 0x0c2224, glint: 0xcfe8d8, silt: 0x4a3a22, ripples: 6 }
    },
    wet: 0x35301e,
    thin: 0x9fc0a4,
    // The plants this place grows instead of the swamp's reeds, ferns, flowers
    // and bushes: cattail reeds, green ferns, blue-flag irises, and the
    // buttonbush among the scrub, so the bayou's banks carry their own flowers.
    flora: {
      reed: ['reed-0', 'reed-1', 'reed-2'],
      fern: 'fern',
      flower: ['flower', 'iris-0', 'iris-1'],
      bush: ['bush-0', 'bush-1', 'bush-2', 'buttonbush'],
      pad: ['lilypad-0', 'lilypad-1'],
      lotus: 'lotus'
    },
    // A warm grey-green cast over the trees, with the old cypress growing among
    // them, and the Elder Cypress standing clear of the spawn on the bank, its
    // trunk solid and its hollow glowing warm.
    trees: ['tree-0', 'tree-0', 'tree-1', 'tree-1', 'tree-2', 'tree-3', 'tree-3', 'tree-4'],
    treeTint: 0xf4e6c8,
    landmark: 'elder-cypress',
    landmarkEdge: true,
    landmarkNear: true,
    landmarkSolid: true,
    ambient: 'mist',
    // The weather of this place: a warm dawn rain with pale splashes, a low
    // mist off the water, and a green shade over the bayou under it.
    rain: 0x9fc8d8,
    splash: 0xd8f0ff,
    shade: 0x16281e,
    fog: 0xcfe2d0,
    rainAmt: 0.7,
    rainTime: 1,
    // The night of this place: the dark teal of the bayou at night, with
    // fireflies drifting over it and the hollow of the Elder Cypress glowing.
    night: 0x0c1e24,
    nightA: 0.42,
    sky: 'fireflies',
    // The low, slow hum of the bayou heard under the swamp's own bed, the
    // distant frogs that call out through it, and the trees that grow close to
    // its water in a grove along the banks.
    hum: true,
    grove: true
  },
  {
    key: 'mars',
    name: 'Valles Ruins',
    tagline: 'The dust remembers them.',
    layout: 'mars',
    // Its ride: a heavy hull raft, very steady, drifting slowly with a wide deck.
    ride: {
      kind: 'hull',
      speed: 92,
      wander: 0.16,
      turn: 0.45,
      half: 48,
      side: 14,
      grab: 12,
      reach: 25,
      step: 100,
      bob: 0,
      roll: 0.006,
      trail: 'bubble',
      sound: 'hiss'
    },
    bg: '#1a1110',
    accent: 0xff7a48,
    accent2: 0xffd0a4,
    water: 0x3ad0d8,
    // The minimap's own colours: the red dust and the dark bedrock, the glowing
    // coolant and its deep, and the dark iron of its ruin walls and the cyan of
    // their glyphs, so the map wears the red planet it is drawn from.
    map: { mud: 0x7a3f2a, moss: 0x4a2c22, shallow: 0x38c0c8, deep: 0x144a66, wall: 0x343844, gate: 0x6ff0e8 },
    // The ground's palettes, in the same shape as the classic swamp's: the red
    // dust of the basin and the dark iron-red bedrock, the glowing coolant of
    // the craters and the deep coolant under it.
    look: {
      mud: { base: [0x9a4e30, 0x9b4f31, 0x994d2f, 0x9c5032], speck: 0x6a3420, light: 0xd08050, dark: 0x6a3220, wet: 0x5a2c1c, ripples: 0 },
      moss: { base: [0x5a3428, 0x5b3529, 0x593327, 0x5c362a], speck: 0x8a4a34, light: 0x8a5a44, dark: 0x3a2119, wet: 0x3f241a, ripples: 0 },
      shallow: { base: [0x38c8d0, 0x39c9d1, 0x37c7cf, 0x3acad2], speck: 0x20909c, light: 0xa8f6f0, dark: 0x14707e, glint: 0xf0fffc, silt: 0x3a6068, ripples: 6 },
      deep: { base: [0x14506c, 0x15516d, 0x134f6b, 0x16526e], speck: 0x0c364c, light: 0x2a86a0, dark: 0x082a3c, glint: 0xb8f2ff, silt: 0x2a4a52, ripples: 6 }
    },
    wet: 0x5a2c1c,
    thin: 0xa8f4ee,
    // The plants and the rocks this place raises instead of the swamp's reeds,
    // ferns, flowers, bushes, pads and weeds: dry red dust-grass tufts, crystal
    // ferns, glowing glyph blooms, space rocks, coolant pads with their blooms
    // and the old alien cables trailing under the coolant.
    flora: {
      reed: ['dust-grass-0', 'dust-grass-1', 'dust-grass-2'],
      fern: 'crystal-fern',
      flower: ['glyph-bloom-0', 'glyph-bloom-1'],
      bush: ['space-rock-0', 'space-rock-1', 'space-rock-2'],
      pad: ['coolant-pad-0', 'coolant-pad-1'],
      lotus: 'coolant-bloom',
      weed: ['cable-weed-0', 'cable-weed-1']
    },
    // The rock spires of the old planet standing over its red dust, kept fewer
    // so the basin stays open, and the ancient alien spire standing by the
    // coolant.
    trees: ['spire-0', 'spire-1', 'spire-2'],
    treeCount: 320,
    treeTint: 0xffd4b4,
    landmark: 'ruin-spire',
    landmarkEdge: true,
    ambient: 'dust',
    // The weather of this place: a red dust storm drifting across the basin,
    // its dust shading the ground and its haze closing in the far view.
    rain: 0xe09a6a,
    splash: 0xffd0a0,
    shade: 0x2a1710,
    fog: 0xe0b494,
    rainAmt: 0.55,
    rainTime: 0.75,
    // The night of this place: the dark red of the planet at night, with its
    // stars and its ringed planet over the basin and the glyphs of the old
    // spire glowing, and the hull of a wrecked ship its frog rides.
    raft: 'hull-raft',
    night: 0x1a1220,
    nightA: 0.4,
    sky: 'mars',
    // The low hollow wind across the red dust, the low drone of the old ruins
    // under the swamp's own bed, and a drip of coolant sounding through it now
    // and then.
    hollow: true,
    drone: true,
    drip: true
  },
  {
    key: 'caldera',
    name: 'Cinder Caldera',
    tagline: 'The mountain breathes here.',
    layout: 'caldera',
    // Its ride: a charred log, light and brittle, faster and rolling more.
    ride: {
      kind: 'ember',
      speed: 140,
      wander: 0.75,
      turn: 1.05,
      half: 44,
      side: 11,
      grab: 12,
      reach: 22,
      step: 135,
      bob: 0,
      roll: 0.03,
      trail: 'ember',
      sound: 'crackle'
    },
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
    // Its ride: a charred log of the caldera, drawn in its own charred bark with
    // glowing seams rather than the swamp's log tinted brown.
    raft: 'ember-log',
    // The ember pads a frog can ride here: the small pads that stay the swamp's
    // lily pads are only scenery, so these dark, glowing leaves stand out as
    // the big ones to hop onto.
    ridePad: ['ember-pad-0', 'ember-pad-1'],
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
    // Its ride: an ice floe, slippery, so the frog slides a moment after the
    // wind stops and the floe keeps a slow spin of its own.
    ride: {
      kind: 'ice',
      speed: 112,
      wander: 0.5,
      turn: 0.7,
      half: 46,
      side: 12,
      grab: 12,
      reach: 23,
      step: 120,
      bob: 0,
      roll: 0.02,
      slip: 0.45,
      trail: 'frost',
      sound: 'ice'
    },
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
    // The frost pads a frog can ride here: the small pads that stay the swamp's
    // lily pads are only scenery, so these pale frozen leaves stand out as the
    // big ones to hop onto.
    ridePad: ['frost-pad-0', 'frost-pad-1'],
    night: 0x163a72,
    nightA: 0.42,
    sky: 'aurora',
    // The clear, sparse sound of snow: a high, slow glass tone kept quiet
    // under the swamp's own bed.
    cool: true
  },
  {
    key: 'glade',
    name: 'Lumen Glade',
    tagline: 'The dark is full of light.',
    layout: 'grotto',
    // Its ride: a luminous lily-pad raft, buoyant, bobbing with a soft glow and
    // drifting gently with a calm wander.
    ride: {
      kind: 'lumen',
      speed: 105,
      wander: 0.28,
      turn: 0.6,
      half: 46,
      side: 12,
      grab: 12,
      reach: 23,
      step: 112,
      bob: 2.2,
      roll: 0.008,
      trail: 'mote',
      sound: 'plip'
    },
    bg: '#070f14',
    accent: 0x5fe8d0,
    accent2: 0xbff4ff,
    water: 0x3fa89a,
    // The minimap's own colours: the dark loam and mossy carpet, the glowing
    // teal pools and the near-black indigo deep, so the map glows the place.
    map: { mud: 0x2a2620, moss: 0x24503c, shallow: 0x2fa898, deep: 0x101430 },
    // The ground's palettes, in the same shape as the classic swamp's: dark
    // loam flecked with glowing root and deep moss dotted with glow-motes,
    // the glowing teal shallows and the near-black indigo deep with a cyan heart.
    look: {
      mud: { base: [0x2a2620, 0x2b2721, 0x29251f, 0x2c2822], speck: 0x3fb8a0, light: 0x4f9f8a, dark: 0x1a1612, wet: 0x1c3a32, ripples: 0 },
      moss: { base: [0x1c3a2c, 0x1d3b2d, 0x1b392b, 0x1e3c2e], speck: 0x6fe8c8, light: 0x3f7a58, dark: 0x0f2219, wet: 0x1c3f38, ripples: 0 },
      shallow: { base: [0x2fa898, 0x30a999, 0x2ea797, 0x31aa9a], speck: 0x1f7a70, light: 0x8ff0e0, dark: 0x1c6a62, glint: 0xe8fff8, silt: 0x1f4a44, ripples: 12 },
      deep: { base: [0x0c1022, 0x0d1124, 0x0b0f21, 0x0e1225], speck: 0x070a16, light: 0x2f8fa8, dark: 0x05070f, glint: 0x9fe8f0, silt: 0x121a36, ripples: 12 }
    },
    wet: 0x1e3a36,
    thin: 0x8fe8d4,
    // The plants this place grows instead of the swamp's reeds, ferns, flowers,
    // bushes and pads: hanging glow-vines, glow-ferns, spirit flowers, giant
    // glowing mushrooms, and luminous lily pads with their blooms.
    flora: {
      reed: ['lumen-vine-0', 'lumen-vine-1', 'lumen-vine-2'],
      fern: 'lumen-fern',
      flower: 'lumen-spirit',
      bush: ['lumen-mush-0', 'lumen-mush-1', 'lumen-mush-2'],
      pad: ['lumen-pad-0', 'lumen-pad-1'],
      lotus: 'lumen-bloom'
    },
    // A moonlit tone over the trees, and the Elder Lamp standing at a pool's
    // edge, its ring of light glowing under its cap.
    treeTint: 0x9fc8c0,
    landmark: 'elder-lamp',
    landmarkEdge: true,
    ambient: 'spores',
    // The weather of this place: glowing drizzle with bright splashes, a soft
    // glowing haze, and a dark shade under the rain.
    rain: 0x8ff0e8,
    splash: 0xcffcf4,
    shade: 0x081018,
    fog: 0x9ff0dc,
    rainAmt: 0.65,
    // The luminous lily-pad raft the frog rides in place of the log, and the
    // night of this place: a little less dark than the swamp's so its glow
    // reads brighter, and a dim green twilight kept even by day.
    raft: 'lumen-raft',
    night: 0x0b1028,
    nightA: 0.36,
    day: 0x0a2418,
    dayA: 0.22,
    // The soft shimmering sound of the glade, a quiet wash under the swamp's
    // own bed with no chimes over it.
    shimmer: true
  },
  {
    key: 'shrine',
    name: 'Blossom Shrine',
    tagline: 'Spring keeps this place.',
    layout: 'garden',
    // Its ride: a drifting lotus raft, soft and calm, with a gentle sway and bob
    // and a soft pink roll.
    ride: {
      kind: 'lotus',
      speed: 100,
      wander: 0.35,
      turn: 0.55,
      half: 46,
      side: 12,
      grab: 12,
      reach: 23,
      step: 105,
      bob: 1.8,
      roll: 0.018,
      trail: 'petal',
      sound: 'plip'
    },
    bg: '#1a2a1c',
    accent: 0xffa8c8,
    accent2: 0xffe8f0,
    water: 0x4fb89a,
    // The minimap's own colours: the pale raked stone shaded a little so the
    // frog's dot stays clear on it, the soft spring grass, and the two jade
    // waters, so the map wears the garden it is drawn from.
    map: { mud: 0x9a8e78, moss: 0x4f8a44, shallow: 0x3f9a86, deep: 0x143a4a },
    // The ground's palettes, in the same shape as the classic swamp's: the pale
    // raked stone and sand paths and the soft spring grass with fallen petals,
    // the clear jade-green pond water and the deep jade-blue.
    look: {
      mud: { base: [0xcfc4b0, 0xd0c5b1, 0xcec3af, 0xd1c6b2], speck: 0xa89c86, light: 0xf0e8d8, dark: 0x9a8e78, wet: 0xb0bfa8, ripples: 0 },
      moss: { base: [0x6aa84f, 0x6ba950, 0x69a74e, 0x6caa51], speck: 0xffb7d0, light: 0x9fd07a, dark: 0x3f7a3a, wet: 0x4f8a58, ripples: 0 },
      shallow: { base: [0x4fb89a, 0x50b99b, 0x4eb799, 0x51ba9c], speck: 0x2f8a70, light: 0xa8e8c8, dark: 0x1f6a5a, glint: 0xe8fff4, silt: 0x3f7a5a, ripples: 6 },
      deep: { base: [0x1a4a5a, 0x1b4b5b, 0x194959, 0x1c4c5c], speck: 0x0e3040, light: 0x3f8a9a, dark: 0x0a2434, glint: 0xbff0f4, silt: 0x1f4a5a, ripples: 6 }
    },
    wet: 0x4f5f44,
    thin: 0xcff0e4,
    // The plants this place grows instead of the swamp's trees, reeds, ferns,
    // flowers and pads: cherry blossom trees, spring reeds with pale tips,
    // moss cushions, wisteria vines, and broad lotus pads with pink blooms.
    flora: {
      reed: ['spring-reed-0', 'spring-reed-1', 'spring-reed-2'],
      fern: 'moss-cushion',
      flower: ['wisteria-0', 'wisteria-1', 'wisteria-2'],
      pad: ['shrine-pad-0', 'shrine-pad-1'],
      lotus: 'shrine-bloom'
    },
    trees: ['sakura-0', 'sakura-1', 'sakura-2'],
    treeTint: 0xfff2f6,
    // The Shrine Gate standing over a channel, the stone lanterns glowing warm
    // round the ponds as its night turns the sky deep indigo.
    landmark: 'shrine-gate',
    landmarkEdge: true,
    lanterns: true,
    ambient: 'petals',
    // The weather of this place: a soft spring rain with pale splashes, a
    // morning garden haze, and a dark mossy shade under the rain.
    rain: 0xcfe8e0,
    splash: 0xe8f8f0,
    shade: 0x16241e,
    fog: 0xdff0e0,
    rainAmt: 0.6,
    // The drifting lotus raft the frog rides in place of the log, the night of
    // this place (its sky in deep indigo, the lanterns and petals glowing),
    // and the warm, gentle wash of a spring garden under the swamp's own bed.
    raft: 'lotus-raft',
    night: 0x1a1c48,
    nightA: 0.42,
    sky: 'lanterns',
    gentle: true
  },
  {
    key: 'ruins',
    name: 'Tidewater Ruins',
    tagline: 'The tide took the temple.',
    layout: 'ruins',
    // Its ride: a temple plank raft, medium and steady, rocking gently with a
    // small foam wake and an occasional rope creak.
    ride: {
      kind: 'plank',
      speed: 110,
      wander: 0.22,
      turn: 0.5,
      half: 48,
      side: 13,
      grab: 12,
      reach: 24,
      step: 110,
      bob: 1.4,
      roll: 0.02,
      trail: 'foam',
      sound: 'creak'
    },
    bg: '#2c2418',
    accent: 0xffc46a,
    accent2: 0xfff0c8,
    water: 0x3fc8c0,
    // The minimap's own colours: the warm sand shaded a little so the frog's
    // dot stays clear on it, the dune grass, and the turquoise lagoon and the
    // deep sapphire, so the map wears the coast it is drawn from.
    map: { mud: 0xc8a96a, moss: 0x7a8046, shallow: 0x3fb4a8, deep: 0x1a3468 },
    // The ground's palettes, in the same shape as the classic swamp's: the warm
    // golden sand and the dune grass with wind-made ripples, the bright
    // turquoise lagoon and the deep sapphire with a clear sun shaft.
    look: {
      mud: { base: [0xd9b878, 0xdab979, 0xd8b777, 0xdbba7a], speck: 0xb89a56, light: 0xf2dca4, dark: 0xb69654, wet: 0xa8a070, ripples: 0 },
      moss: { base: [0x8a9a54, 0x8b9b55, 0x899953, 0x8c9c56], speck: 0xd8c888, light: 0xb8c878, dark: 0x556635, wet: 0x6f7f4a, ripples: 0 },
      shallow: { base: [0x3fc8c0, 0x40c9c1, 0x3ec7bf, 0x41cac2], speck: 0x2ba8a0, light: 0xa8f4ea, dark: 0x1f9088, glint: 0xffffff, silt: 0xe8d8a8, ripples: 6 },
      deep: { base: [0x1a3a8c, 0x1b3b8d, 0x193989, 0x1c3c8e], speck: 0x102a70, light: 0x4a6ac0, dark: 0x0e2260, glint: 0xd8e8ff, silt: 0x3a4a8c, ripples: 6 },
      // The bank's own two colours: the warm sand soaked dark at the
      // waterline, and the soft white foam of the shallows against the bank.
      wet: 0xa89a68,
      thin: 0xe8fff8
    },
    wet: 0xa89a68,
    thin: 0xe8fff8,
    // The plants this place grows instead of the swamp's reeds, ferns, flowers,
    // bushes, pads and weeds: sea-grass tufts on the dunes, tide-pool anemones,
    // palm fronds, driftwood chunks, coral fans under the shallows, pale coral
    // blooms and kelp ribbons in the deep.
    flora: {
      reed: ['seagrass-0', 'seagrass-1', 'seagrass-2'],
      fern: 'anemone',
      flower: ['frond-0', 'frond-1', 'frond-2'],
      bush: ['driftwood-0', 'driftwood-1', 'driftwood-2'],
      pad: ['coral-fan-0', 'coral-fan-1'],
      lotus: 'coral-bloom',
      weed: ['kelp-0', 'kelp-1', 'kelp-2']
    },
    trees: ['palm-0', 'palm-1', 'palm-2'],
    // A warm golden evening cast over the palms, and the Broken Arch standing
    // at the edge of the lagoon with its glowing pearl.
    treeTint: 0xffe2b4,
    landmark: 'broken-arch',
    landmarkEdge: true,
    ambient: 'foam',
    // The weather of this place: a brief sea spray with white splashes, a cool
    // sea mist, and a cool blue-grey shade over the sand under the spray.
    rain: 0xd8f4f0,
    splash: 0xf0fffc,
    shade: 0x24363c,
    fog: 0xcfe8ec,
    rainAmt: 0.5,
    rainTime: 0.6,
    // The floating plank of the old temple the frog rides in place of the log,
    // and the clearest night of the game: a silver moon path on the water, the
    // pearl glowing, and the sand cooled to blue-grey.
    raft: 'plank-raft',
    night: 0x2a3e62,
    nightA: 0.26,
    sky: 'moon',
    // The slow surf of the coast, heard as a soft wash under the swamp's bed.
    surf: true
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
