// The swamp: a free-roaming bog with the frog, its ground, scenery and creatures.
// It reads the intent the controls write, and keeps the state the HUD shows.
import { intent, isTouch, uiScale, bandHeight, onControl, onPauseButton, safeBox } from '../intent.js';
import { SceneryGrid } from '../scenery.js';
import { fitCamera, pixelRatio } from '../sharp.js';
import {
  TILE,
  COLS,
  ROWS,
  WORLD_W,
  WORLD_H,
  SPEED,
  PLAYER_PACE,
  buildTerrain,
  buildMars,
  terrainAt,
  isWater,
  isLand,
  worldDepth,
  plantAt,
  FOOT,
  randomPoint,
  frogScale,
  wallClip as wallClipAlong,
  HOP_WALL
} from '../world.js';
import {
  createCreature,
  stepCreature,
  tongueHit,
  eatCreature,
  fadeAway,
  spawnBullfrog,
  spawnHeron,
  spawnDuck,
  addDuckling,
  DUCKLINGS,
  spawnRival,
  spawnTurtle,
  spawnMosquitoes,
  addMosquito,
  MOSQUITO_PER_CLOUD,
  MOSQUITO_CLOUDS,
  spawnMosquitoCloud,
  LASH_DRAG,
  bossUnlock,
  bossRelease,
  bossDodge,
  predatorRefill
} from '../creatures.js';
import { loadBest, saveBest, recordRun, loadRecords, frogTexture, frogSkin, snapshotScores, restoreScores } from '../scores.js';
import { SKINS } from '../skins.js';
import { giftOffer, unlockGiftMorph, allUnlocked, completeCelebrationDue, markCompleteCelebrated } from '../morphs.js';
import { rankFor } from '../ranks.js';
import { ANIMS, FROG_MOUTH, FROG_EYE_FRONT, FROG_EYE_SIDE, FROG_PLAY_SCALE, groundField, ensureUniverseArt, FIELD_STEP, drawThroatPulse } from '../art.js';
import { accAirState, accGap, accStateAt, accStyleOf, newAccBeat, newWingBeat, wingAirState, wingGap, wingStateAt, wingStyleOf } from '../flutter.js';
import { drawLash, drawWinding, LASH_SPEED } from '../lash.js';
import {
  BREATHE_SWELL,
  BLINK_MS,
  HOP_TIME,
  HOP_CROUCH_SQUASH,
  HOP_CROUCH_SPREAD,
  HOP_LEAP_STRETCH,
  HOP_LEAP_NARROW,
  HOP_LEAP_RISE,
  LAND_SQUASH_TIME,
  LAND_SQUASH,
  LAND_SPREAD,
  SWAY_ANGLE,
  LUNGE_TIME,
  GULP_TIME,
  GULP_SQUASH,
  GULP_SPREAD,
  breatheAmount,
  lungeOffset,
  gulpAmount,
  swayBeat
} from '../frogfeel.js';
import { maxLevelOf, upgradeCost, speedBoost, LURE_COST, LURE_SECONDS, LURE_MAX_TIME, LURE_RADIUS } from '../upgrades.js';
import { LESSONS, LESSON_CONTROLS, GEMS_LESSON, PREDATOR_LESSON, BOSS_LESSON, tutorialOn, finishTutorial, setTutorial } from '../tutorial.js';
import { pickTip, markTipSeen, tipsEnabled, enableTipsIfUnset } from '../tips.js';
import { pickGoal } from '../challenge.js';
import { setSeed, clearSeed } from '../seed.js';
import { dailySeed, dailyBest, saveDaily, snapshotDaily, restoreDaily } from '../daily.js';
import { requestReward } from '../rewards.js';
import { resetRunRegistry } from '../run.js';
import { zoomStep, setZoomStep, ZOOM_STEPS, DEFAULT_ZOOM } from '../settings.js';
import { addBonusGems, nextRunGems, takeBonusGems } from '../bonus.js';
import { haptic } from '../haptic.js';
import { sfx, loops } from '../sound.js';
import { PAL, TEX } from '../palette.js';
import { dealUniverse } from '../universes.js';

const FONT = '-apple-system, system-ui, sans-serif';
const TONGUE_RANGE = 200;
// Holding the lash winds the tongue back for up to CHARGE_TIME seconds. A fully
// wound lash reaches CHARGE_REACH times as far and flies as much faster, and it
// takes CHARGE_COOL seconds longer to come back to the mouth. The hum of the
// wind-up starts once it has been held past CHARGE_WAKE, so a quick tap of the
// button is still just a lash.
const CHARGE_TIME = 0.9;
const CHARGE_REACH = 1.2;
const CHARGE_COOL = 0.45;
const CHARGE_WAKE = 0.2;
// A hop drives the frog in one direction for HOP_TIME seconds at HOP_SPEED times
// its walking speed, and it cannot hop again for HOP_COOL seconds. Held down, the
// hop winds back for up to HOP_WIND seconds: a wound one leaps longer, faster and
// for longer, and takes HOP_CHARGE_COOL seconds more before the next, so the
// frog cannot leap across the swamp without paying for it.
const HOP_COOL = 0.9;
const HOP_SPEED = 2.4;
const HOP_WIND = 0.8;
const HOP_CHARGE_TIME = 0.3;
const HOP_CHARGE_COOL = 0.5;
const HOP_CHARGE_SPEED = 1.2;
// The hop hums and shows its ring once it has been held past this, so a quick
// tap of its button is still the quick hop it always was.
const HOP_WAKE = 0.22;
// The hop grows with the upgrade bought at the pause screen: each level leaps
// a little faster and a little longer, so it carries the frog further.
const HOP_UP_SPEED = 0.2;
const HOP_UP_TIME = 0.03;
// The weight of a leap, a lash and a gulp, and the breathing the frogs share,
// live in frogfeel.js so every frog in the swamp moves alike.
// A bush is sorted this far down the depth band past its own foot, so a frog
// standing inside it (within this reach of its foot) sinks behind the leaves and
// is hidden; a frog below that reach passes in front of it. A frog in the air
// over a bush is above its leaves, so the bush is drawn behind it instead.
const BUSH_SORT = 30;
const ALL_GROUND = ['mud', 'moss', 'shallow', 'deep'];
// Every level the frog reaches brings more of these, so the swamp grows harder
// as the run goes on; the food it feeds on grows too, but far slower, so the
// swamp still feeds everyone. The herons, the worst of them, stop at eight.
const PREDATOR_KINDS = new Set(['leech', 'snake', 'gator', 'turtle', 'heron']);
// How many of each creature the swamp holds, and how much more every level
// brings: every kind grows at its own small rate from the count the swamp has
// always held and stops at its own cap, so the swamp fills in a controlled order
// as the levels climb and never overflows what a phone can step. Food grows far
// slower than the predators — it is the healing supply, so if it kept pace the
// swamp would never get harder — and the night's fireflies slower still. The
// leeches grow least of the predators: they are the one kind that bites in the
// deep water, where the frog swims at 74 px/s.
const SWAMP_GROWTH = {
  fly: { rate: 0.004, max: 360 },
  dragonfly: { rate: 0.005, max: 130 },
  firefly: { rate: 0.004, max: 104 },
  nightFirefly: { rate: 0.003, max: 144 },
  beetle: { rate: 0.003, max: 32 },
  leech: { rate: 0.006, max: 160 },
  snake: { rate: 0.01, max: 100 },
  gator: { rate: 0.012, max: 90 },
  turtle: { rate: 0.01, max: 40 },
  heron: { rate: 0.02, max: 8 },
  mosquito: { rate: 0.008, max: 12 }
};
// A new level's swamp arrives at once rather than a minute later: up to six
// creatures of the kinds below their new count, each at least 400 px from the
// frog, so the new weight is there when the fight ends and never an ambush.
const TOPUP_MOST = 6;
const TOPUP_CLEAR = 400;
const PHASE_SECONDS = 120;
const FADE_MS = 4000;
const NIGHT_FIREFLIES = 112;
// Seconds before another heron flies back in somewhere else, and how many stand
// in the swamp at once, so one is never far off.
const HERON_RETURN = 20;
const HERONS = 4;
// Rain eases in and out over WEATHER_FADE_MS, and the drops drawn over the view.
const WEATHER_FADE_MS = 2500;
const RAIN_DROPS = 120;
// The frogs that come out after a spell of rain are heard for this many seconds
// once it clears, blended quietly under the swamp's own bed.
const AFTER_RAIN_TIME = 55;
// The chorus of frogs that closes in as the boss is met: it is full this close
// to the bullfrog, and gone by the time the frog is this far from it.
const BOSS_NEAR = 180;
const BOSS_FAR = 420;
// Diving keeps the frog under for about eight seconds before it loses health.
const BREATH_DRAIN = 12;
const BREATH_REFILL = 20;
const BREATH_HURT = 14;
const DIVE_SPEED = 0.55;
// The crouch guard on the dive control: on the mud and the moss, holding the
// dive control crouches the frog and guards it. The guard only protects while
// it is charging up, over GUARD_UP seconds; once it fills it is spent, and the
// meter has to charge all the way back down over GUARD_DOWN seconds before it
// can be used again. Letting go early ends the guard, and the meter winds back
// down from where it was. A guard can only start with the meter empty, and the
// frog is planted while it guards.
const GUARD_UP = 1.1;
const GUARD_DOWN = 2.6;
// Every universe's ride is its own — a cypress log, a hull raft, a charred log,
// an ice floe, a luminous lily-pad raft, a lotus raft or a temple plank raft —
// and each drifts at its own speed and turns in its own time, carrying a deck of
// its own size. These are the fallback values for a universe without its own.
const LOGS = 32;
const RIDE_DEFAULT = {
  kind: 'log',
  speed: 130,
  wander: 0.5,
  turn: 0.8,
  half: 46,
  side: 12,
  grab: 12,
  reach: 23,
  step: 130,
  bob: 0,
  roll: 0.012,
  slip: 0,
  trail: 'ripple',
  sound: 'creak'
};
const LOG_SPEED = RIDE_DEFAULT.speed;
const LOG_HALF = RIDE_DEFAULT.half;
const LOG_SIDE = RIDE_DEFAULT.side;
const LOG_GRAB = RIDE_DEFAULT.grab;
const LOG_REACH = RIDE_DEFAULT.reach;
const RIDE_STEP = RIDE_DEFAULT.step;
// Every ride drifts a quarter faster than its own table says: the frog swims
// the deep water faster now, so a raft that kept its old pace would be left
// behind by a frog with Swift feet. Each map's ride keeps its own character and
// its order against the others — a quarter more each — so every ride stays
// quicker than a base swim and a fully bought frog only matches the calmest.
const RIDE_SPEED_SCALE = 1.25;
// The rideable lily pads a map carries, and how long a ride's wake stays.
const PAD_RIDES = 24;
const RIDE_TRAIL_TIME = 1.1;
const RIDE_SOUND_RANGE = 520;
// Movement decides whether a frog or a gator goes under a lily pad or over it:
// swimming fast it passes beneath, hidden and dim, until it slows enough to rise
// over the leaf. The two marks leave a little room between them, so a creature
// at the edge never flickers under and over from frame to frame.
const PAD_FAST = 0.65;
const PAD_SLOW = 0.4;
const GATOR_PAD_FAST = 60;
const GATOR_PAD_SLOW = 35;
// Swallowing within CHAIN_SECONDS of the last raises the chain, up to 5 times.
const CHAIN_SECONDS = 4;
const CHAIN_MAX = 5;
// The swamp's tips: the first waits until the run's opening line has had its
// moment, then one card at a time, at least TIP_GAP seconds apart and no more
// than TIPS_PER_RUN in a run. They never gate anything.
const TIP_FIRST = 7.5;
const TIP_GAP = 25;
const TIPS_PER_RUN = 4;
// How many rival frogs share the swamp, and the seconds before a felled duck
// comes back.
const RIVALS = 24;
const DUCK_RETURN = 25;
// Seconds before food comes back once it is eaten. Predators come back on the
// same three seconds at first and faster as the levels climb (creatures.js
// `predatorRefill`).
const RESPAWN_SECONDS = 3;
// Seconds before a felled bullfrog comes back, bigger and in a new spot: long
// enough has to pass to count down, but it comes back quickly.
const BOSS_RETURN = 10;
// Each level the frog grows a little, up to a cap of its own, and its health
// climbs at every level with no top-out at all: ten more a level while it grows
// at first (a hundred at level 1, two hundred and twenty from level 13) and four
// more every level after that, forever. The health is not refilled when a level
// ends: the frog has to regain it before the next. Its art is drawn at twice the
// size it is shown at, so it stays sharp.
const FROG_HEALTH = 10;
const FROG_HEALTH_MAX = 220;
const FROG_HEALTH_LEVEL = 13;
const FROG_HEALTH_STEP = 4;
const maxHealthFor = (level) =>
  Math.min(100 + FROG_HEALTH * (level - 1), FROG_HEALTH_MAX) +
  Math.max(0, level - FROG_HEALTH_LEVEL) * FROG_HEALTH_STEP;
// Snapping turtles walk the mud and moss very slowly.
const TURTLES = 15;
// A healing lily opens in the shallows now and then, one at a time. Its heal is
// a share of the frog's maximum health, as every heal in the swamp is.
const BLOOM_HEAL = 0.2;
const BLOOM_RETURN = [14, 26];
// Felling the bullfrog gives back a fifth of the frog's health: a small reward
// top-up after the fight, never a full reset on its own, so food still matters.
const BOSS_HEAL = 0.2;
// Iron hide: every level of the bought hide takes this much off every hit the
// frog takes, five per cent a level and twenty-five at most, whoever it comes
// from.
const HIDE_STEP = 0.05;
// Down to the last life, a golden lily opens somewhere in the water, and picking
// it gives a life back. It opens one to four screens from the frog's spot, so it
// is out of sight and in water it has to be searched for: nothing ever points
// the way to it, and it never shows on the minimap.
const LIFE_LILY_MIN = 320;
const LIFE_LILY_MAX = 900;

// What lives where. `on` is the ground it spawns on; `clear` keeps it away from the frog's start.
// The counts fill the whole map at the same density as the smaller swamp did.
const PLAN = [
  { kind: 'fly', count: 288, on: ALL_GROUND },
  { kind: 'dragonfly', count: 96, on: ALL_GROUND },
  { kind: 'firefly', count: 80, on: ALL_GROUND },
  // Beetles are rare: a few in each swamp, worth seeking out for their health.
  { kind: 'beetle', count: 24, on: ALL_GROUND },
  { kind: 'leech', count: 100, on: ['deep'] },
  { kind: 'snake', count: 45, on: ['mud', 'moss'], clear: 200 },
  { kind: 'gator', count: 35, on: ['shallow', 'deep'], clear: 300 }
];

// The eight corners of a drifting petal, kept from frame to frame: each petal
// is drawn by turning them about its middle and filling them, so no shape is
// made on every frame for every petal the view can see.
const PETAL_PTS = Array.from({ length: 8 }, () => ({ x: 0, y: 0 }));

// The ground colour field baked last, and the signature of the ground and the
// place it was baked from: a retry of the same swamp, or the day's swamp dealt
// again, is given the picture already baked rather than baking it afresh.
const groundBaked = { sig: '' };

// A number of its own for every cell of the swamp, so the detail tile a cell
// wears is the same every time the view comes back to it.
function cellHash(c, r) {
  const v = Math.sin(c * 12.9898 + r * 78.233) * 43758.5453;
  return v - Math.floor(v);
}

// A signature of a terrain and the place it is in: two terrains that agree on
// every cell are the same ground and are given the same baked picture.
function groundSignature(terrain, place) {
  let h = 5381;
  for (let r = 0; r < terrain.length; r++) {
    const row = terrain[r];
    for (let c = 0; c < row.length; c++) {
      const t = row[c];
      const v = t === 'deep' ? 1 : t === 'shallow' ? 2 : t === 'mud' ? 3 : t === 'moss' ? 4 : 5;
      h = (Math.imul(h, 33) ^ v) | 0;
    }
  }
  return `${place}:${h}`;
}

export class SwampScene extends Phaser.Scene {
  constructor() {
    super('Swamp');
  }

  create() {
    this.ready = false;
    // The universe card of the run that came before, and the new one waiting
    // for the first frame of this swamp, are both let go as a fresh one starts.
    this.uniCard = null;
    this.cardPending = null;
    // The next time an ember of a burning place pops, heard as a quiet tick.
    this.emberTickT = 2;
    // The next time the Ember Heart wakes into an eruption, and when it last
    // did: the beat updateWeather() keeps and drawLandmark() draws.
    this.emberWakeT = Phaser.Math.FloatBetween(9, 15);
    this.emberEruptAt = 0;
    // The next time a far-off frog calls out across the open bayou.
    this.croakT = 6;
    // The next time a drop of coolant falls off the old ruins.
    this.dripT = 5;
    // Where the universe's landmark stands, so its own light can play round it.
    this.markSpot = null;
    // Where the stone lanterns stand in a lantern-lit place, so each window can
    // glow warm at night.
    this.lanternSpots = null;
    // The step of the view the player left the swamp at, kept on the device: how
    // much of it they like to see is their taste, and the same at every swamp.
    this.viewStep = zoomStep();
    // A Daily Swamp is dealt from the day's seed, so its ground, its creatures
    // and its weather are the same for everyone playing it that day. Every other
    // run asks the device for its own random, so it is different every time.
    this.daily = !!this.registry.get('daily');
    // The day the day's swamp was dealt from: a run started before midnight and
    // finished after it is still that day's run, and its score is kept for that
    // day rather than for the one it was finished on.
    this.dailyDay = this.daily ? this.registry.get('seed') || dailySeed() : 0;
    if (this.daily) setSeed(this.dailyDay);
    else clearSeed();
    // The universe this run is dealt: drawn at random from the run's own chance
    // (never the one just played), from the day's seed in a Daily Swamp, and the
    // Open Bog while the lessons are being learned. A run started with the
    // lessons on is taught the bog for every life while they are still on, and
    // once they are done or turned off, a life spent shifts it to a new one,
    // which the registry marks so the shift is shown in the swamp after.
    const taughtRun = !this.daily && (this.registry.get('tutorialRun') ?? tutorialOn()) && tutorialOn();
    this.taughtRun = taughtRun;
    this.universe = dealUniverse({
      daily: this.daily,
      lesson: taughtRun,
      last: this.daily ? '' : this.registry.get('universeLast') || ''
    });
    this.registry.set('universeLast', this.universe.key);
    const shift = !!this.registry.get('universeShift');
    this.registry.remove('universeShift');
    // A universe's own art is baked the first time a run visits it, before the
    // ground, the plants or the landmark that belong to it are drawn.
    ensureUniverseArt(this, this.universe);
    // Valles Ruins brings its red basin and the walls of its ancient alien
    // ruins, so nothing of the place is ever grown, spawned or set on a wall
    // line.
    if (this.universe.layout === 'mars') {
      const built = buildMars(this.universe);
      this.terrain = built.terrain;
      this.walls = built.walls;
    } else {
      this.terrain = buildTerrain(this.daily, this.universe);
      this.walls = null;
    }
    // Three lives per run. A life spent keeps the run's progress, and the
    // bullfrog's level, so the run only restarts at level one once they are gone.
    if (this.registry.get('lives') === undefined) this.registry.set('lives', 3);
    if (this.registry.get('bossLevel') === undefined) this.registry.set('bossLevel', 1);
    // A heart given back by an ad is once per run, kept with the registry so a
    // life spent, or a golden lily picked up later, never offers a second one.
    if (this.registry.get('reviveUsed') === undefined) this.registry.set('reviveUsed', false);
    const kept = this.registry.get('score') || 0;
    this.registry.remove('score');
    // The time left on a lit firefly lure carries over a life spent, like the
    // gems and the upgrades bought with them, and is read once and cleared here.
    const keptLure = this.registry.get('lureTime') || 0;
    this.registry.remove('lureTime');
    const level = this.registry.get('bossLevel');
    // The bonus gems a reward at the end of an earlier run saved are taken as
    // this run starts, and the saving is cleared with them, so the reward is
    // given once and the run spends them as its own.
    const bonus = takeBonusGems();
    const totals = this.registry.get('runTotals');
    this.registry.remove('runTotals');
    this.state = {
      health: maxHealthFor(level),
      maxHealth: maxHealthFor(level),
      score: kept,
      over: false,
      paused: false,
      phase: 'day',
      phaseTime: PHASE_SECONDS,
      night: 0,
      best: loadBest(),
      newBest: false,
      // A Daily Swamp keeps a best score of its own for the day it was dealt
      // from: the day's best to beat is read as the run starts, and the run is
      // marked when it beats it, so the summary can say so.
      daily: this.daily,
      dailyBest: this.daily ? dailyBest() : 0,
      newDaily: false,
      // Gems and the upgrades bought with them last for this run only, and the
      // bonus gems a reward saved for it are spent with them. A run carried
      // across a life keeps its upgrades; a track it does not have yet (Iron
      // hide or Swift feet, added after a run may have begun) starts at nothing.
      gems: (this.registry.get('gems') || 0) + bonus,
      upgrades: { reach: 0, return: 0, grab: 0, bite: 0, hop: 0, hide: 0, swift: 0, ...(this.registry.get('upgrades') || {}) },
      // What the run is tallied as, for the summary when the frog dies. A life
      // spent keeps the time and the counts of the whole run, not just this swamp.
      gemsFound: totals ? totals.gemsFound : 0,
      eaten: totals ? totals.eaten : 0,
      runTime: totals ? totals.runTime : 0,
      // The rank the finished run earned, worked out when it ends.
      rank: 0,
      lives: this.registry.get('lives'),
      // The weather clears and rains on its own, by day or by night.
      weather: 'clear',
      weatherTime: Phaser.Math.Between(40, 70),
      rain: 0,
      // Below the surface, and tucked into a bush, the frog is out of sight.
      diving: false,
      inBush: false,
      // Swimming fast under a lily pad, the frog is under the leaf and hidden.
      inPad: false,
      // The crouch guard: how far its charge has come, 0 to 1, while it is held
      // on land, and whether it filled and is winding back down before it can
      // be used again.
      guard: 0,
      guardSpent: false,
      // The breath meter runs down while the frog is under.
      breath: 100,
      // Quick swallowing raises a chain that multiplies the points.
      chain: 0,
      chainTime: 0,
      // Seconds left before the lit firefly lure burns out: nothing when it is
      // out, and topped up at the pause screen a minute at a time.
      lureTime: keptLure,
      // How far the lash is wound up, 0 to 1, which the on-screen button shows.
      charge: 0,
      // How far the hop is wound up, 0 to 1, which its own button shows.
      hopCharge: 0,
      // The two optional rewards of the run, each offered once: a heart given
      // back when the run is over, and the gems it gathered saved for the next.
      // The heart is kept with the registry too, so a life gained later in this
      // run never brings a second heart by ad.
      reviveUsed: !!this.registry.get('reviveUsed'),
      bonusUsed: false,
      // The special morph a long run can earn: one a run that reached level 50
      // or beyond offers by an ad once it ends, and never a second one.
      giftUsed: false,
      // Each bullfrog felled raises the level of the next one.
      bossLevel: level
    };
    this.hopTimer = 0;
    this.hopTotal = 0;
    this.hopWoundBy = 0;
    this.landSquash = 0;
    this.lungeTime = 0;
    this.lungeDrawn = 0;
    this.gulp = 0;
    this.hopCool = 0;
    this.hopDir = 0;
    // How far the next hop is wound, whether it is being held hard enough to
    // hum, and how fast and how long the leap it has wound will be.
    this.hopWound = 0;
    this.windingHop = false;
    this.hopFull = false;
    this.hopSpeed = HOP_SPEED;
    // A loaded hop whose wind is past HOP_WALL clears a low wall of the old
    // ruins: the frog flies over the stone in the air, and is set on top of the
    // wall and walks on it if it comes down on the stone.
    this.hopOverWalls = false;
    this.hopClearsWalls = false;
    this.hopWallMarked = false;
    // A frog that lands its hop on the stone of a wall stays on top of it and
    // walks on the wall until it steps off, so the stone never wedges it in or
    // throws it off the wall.
    this.wallWalk = false;
    // The guided first run: the lesson being taught, or -1 once there is nothing
    // left to teach. It must be set before the creatures are placed, since the
    // swamp keeps its predators away until the lesson about them comes.
    // The guided first run is taught in a swamp of the player's own: the day's
    // swamp is dealt as it is, with no lesson card over it.
    this.lesson = !this.daily && tutorialOn() ? (this.registry.get('lesson') ?? 0) : -1;
    this.lessonTime = 0;
    // The swamp's tips: their own clock, the next moment one may be said, how
    // many have been said in this run, and the throttled check of when one has
    // come up.
    this.tipClock = 0;
    this.tipNextAt = TIP_FIRST;
    this.tipCheckAt = 0;
    this.tipsShown = 0;
    // True once the swamp's predators have been let in, so turning the tutorial
    // on and off again in the same run never brings a second set of them.
    this.predatorsOut = false;
    // The challenge of this swamp: one short goal, shown under the score, and
    // picked again whenever a level begins. The guided first run sets one too,
    // from the first tier (the level only climbs at the last lesson): it is read
    // on the pause card, and said at the foot once the lessons are done.
    this.challenge = null;
    this.challengeLast = '';
    this.newChallenge();
    this.tongueCool = 0;
    this.tongue = null;
    // The low-health warning: its heartbeat is heard under a quarter of its
    // health, and its clock is held to the moment it comes to rest again.
    this.heartT = 0;
    // The lash's wind-up: how far it is wound, and whether it has been held
    // long enough to hum and to be fully wound.
    this.charge = 0;
    this.winding = false;
    this.woundFull = false;
    this.gemDrops = [];
    this.heronTimer = 0;
    this.duck = null;
    // The bullfrog and the gift of the run before are let go with it: a life
    // spent restarts this scene, and the old bullfrog's sprite goes with the
    // old scene, so nothing of it may be kept as the swamp of the next life.
    this.boss = null;
    this.giftMorph = null;
    this.giftDone = false;
    this.duckTimer = 0;
    this.splashes = [];
    this.splashCool = 0;
    this.logs = [];
    this.rideLog = null;
    this.ride = 0;
    // The ride's own wake, and where the frog came onto the deck, eased over a
    // moment as it climbs on. It is never set to anything but open water.
    this.rideTrails = [];
    this.rideFx = this.add.graphics().setDepth(0.9);
    this.rideVelA = 0;
    this.rideVelS = 0;
    this.rideFrom = null;
    this.rideEase = 1;
    // True while the frog is swimming fast under a lily pad, hidden like a bush.
    this.padUnder = false;
    this.spawnTimer = 0;
    this.predatorTimer = 0;
    // What a finished run wrote into the records, kept while the heart by ad
    // can still be taken, so a run revived is counted once, at its own end.
    this.recordUndo = null;
    this.duckReturn = 0;
    this.bossTimer = 0;
    // Whether the bullfrog of this level has been in sight yet: the challenge of
    // felling it from the water is only watched from that moment on.
    this.bossSeen = false;
    this.bloom = null;
    // The golden lily: only ever open while the frog is down to its last life.
    this.lifeLily = null;
    this.lifeLilyT = 0;
    // The first lily opens a little after the run starts.
    this.bloomTimer = Phaser.Math.Between(6, 12);
    // The frogs after the rain are not heard until a spell of rain has passed.
    this.afterRainT = 0;
    this.drops = [];
    for (let i = 0; i < RAIN_DROPS; i++) {
      this.drops.push({ x: Math.random(), y: Math.random() });
    }
    this.facing = -Math.PI / 2;
    // A finger held on the swamp taps or winds the lash: the pointer holding it,
    // and whether it is still down, so a held tap charges the tongue and letting
    // it go sends it out toward the spot it was holding.
    this.aimId = null;
    this.aimHeld = false;
    // How long before the reeds the frog is pushing through are heard again.
    this.rustleCool = 0;
    // The lure the frog carries, once one is bought at the pause screen.
    this.lureSprite = this.add
      .image(0, 0, 'lure')
      .setDepth(61)
      .setVisible(this.state.lureTime > 0);
    this.tweens.add({
      targets: this.lureSprite,
      scale: 1.2,
      alpha: 0.75,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
    // Everything planted on the ground, kept by the spatial grid so only the
    // plants near the view are in the depth sort and in the frog's reaction pass.
    this.scenery = [];
    this.fogs = [];
    this.sceneryArt = { image: (x, y, key) => new Phaser.GameObjects.Image(this, x, y, key) };
    this.sceneryGrid = null;
    this.tileBounds = null;
    this.rivalList = [];
    // The pop-up words are pooled and reused, and the sky is redrawn at about
    // thirty frames a second: its slow ambient glows do not need a full-rate
    // refresh.
    this.popPool = [];
    this.popShift = 0;
    this.skyAt = -1;
    // The clouds of mosquitoes, which drift across the swamp.
    this.mosquitoClouds = [];
    // The frog's wake, ripples left behind it in open water.
    this.wakes = [];
    this.wakeCool = 0;
    this.wakeGfx = this.add.graphics().setDepth(1);
    // The eye bumps of a frog under the water, and the rings spreading from
    // where it went under: the only parts of it left above the surface.
    this.eyeGfx = this.add.graphics().setDepth(6);
    this.diveCool = 0;
    // The wind-up of a hop, drawn at the frog's feet while its button is held.
    this.hopGfx = this.add.graphics().setDepth(7);
    // The crouch guard's ring round the frog, and the pop of a bite turned
    // away: drawn at the frog's own feet, in its own band, like the hop's
    // wind-up. A guard only runs while the dive control is held on land, and
    // the frog is planted while it guards.
    this.guardGfx = this.add.graphics().setDepth(7);
    this.guardRun = false;
    this.guarding = false;
    this.guardPop = null;

    // The tone of this universe behind its ground, so the ground's soft edges at
    // the very edge of the world fade into something that belongs there.
    this.cameras.main.setBackgroundColor(this.universe.bg || '#2c4a44');
    this.drawGround();
    // Darkens everything standing on the ground — the scenery, the creatures and
    // the frog, which are all sorted into the band below depth 19 by their y. The
    // flying bugs sit above it, so they stay bright at night.
    // The shades are filled at full strength and faded by their own alpha each
    // frame, since a shape filled at nothing is never drawn however its alpha is
    // raised.
    this.nightShade = this.add.rectangle(0, 0, WORLD_W, WORLD_H, this.universe.night || 0x0a1030, 1).setOrigin(0).setDepth(19).setAlpha(0);
    // A place that keeps its own shade by day (the glade's dim green twilight)
    // darkens a little even at noon, and eases away as its night comes on.
    this.dayShade = this.add.rectangle(0, 0, WORLD_W, WORLD_H, this.universe.day || 0x000000, 1).setOrigin(0).setDepth(19).setAlpha(0);
    // Rain darkens the ground as well, and its drops fall over the whole view. The
    // drops are drawn in the swamp's own space, like everything else the camera
    // shows: a picture pinned to the screen would be the camera's own zoom away
    // from covering it, since the view is drawn at the screen's density.
    this.rainShade = this.add.rectangle(0, 0, WORLD_W, WORLD_H, this.universe.shade || 0x0c1a22, 1).setOrigin(0).setDepth(19).setAlpha(0);
    this.rainGfx = this.add.graphics().setDepth(30);
    this.splashGfx = this.add.graphics().setDepth(21);
    // The air of the place — embers rising from the caldera's ground, or snow
    // drifting down across the tundra — drawn over the shaded scene and under
    // the rain and the fog.
    this.airGfx = this.add.graphics().setDepth(19.4);
    // The night sky of a place that has its own — the aurora and the stars of
    // the tundra — over the night shade and behind the rain and the fog.
    this.skyGfx = this.add.graphics().setDepth(19.6);
    this.placeScenery();
    this.spawnLogs();
    this.spawnPadRides();
    // The skin the frog wears for the whole of this swamp, read once as it
    // starts: the still pose and every animation frame are both taken from it, so
    // the frog can never be one colour standing still and another moving — not
    // even when a reward gives the run back after it has been recorded.
    this.skinPrefix = frogSkin().prefix;
    // The worn frog's own colours, kept for the eye bumps left above the
    // water when it dives, so its eyes are its own under the surface as they
    // are above it — its skin's or morph's iris, lit, warmed and ringed, never
    // the plain frog's gold on every frog.
    this.skinPal = frogSkin().pal;
    this.frogStill = frogTexture();
    // The wings of a morph that wears them beat for a tiny moment every few
    // seconds, and flare in the air of a hop; every other frog has none to beat.
    this.wingStyle = wingStyleOf(this.skinPal);
    this.wingBeat = null;
    this.nextWingAt = (this.time.now || 0) + Phaser.Math.Between(1800, 3600);
    // The physical accessories a morph wears (tails, manes, floating gear,
    // scythes) give the same tiny periodic beats and flare on hops and paddles.
    this.accStyle = accStyleOf(this.skinPal);
    this.accBeat = null;
    this.nextAccAt = (this.time.now || 0) + Phaser.Math.Between(1800, 3600);
    this.createFrog();
    // The walls of the old ruins are stood and made solid once the frog is in
    // the swamp, so it is stopped by the stone from its first step.
    this.placeWalls();
    this.placeCreatures();
    // The player's tongue is drawn in the same band of depth as the frog but a
    // hair under it, so the lip of the snout covers where the tongue leaves the
    // mouth, and the tongue still passes behind what the frog is behind and in
    // front of what the frog is in front of. Its depth follows the frog each
    // frame.
    this.tongueGfx = this.add.graphics();
    // The frog's soft ground shadow, a layer under both the frog and its tongue
    // so it never covers either, sized to the frog and set each frame.
    this.shadowGfx = this.add.graphics();
    // The faint throat pulse that shows over the frog while it breathes at rest,
    // in a layer of its own just over the frog and set each frame.
    this.throatGfx = this.add.graphics();
    // When the resting frog next closes its eyes, and until when a blink holds.
    this.blinkUntil = 0;
    this.nextBlinkAt = (this.time.now || 0) + Phaser.Math.Between(3000, 6000);

    this.physics.world.setBounds(0, 0, WORLD_W, WORLD_H);
    this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);
    this.cameras.main.startFollow(this.frog, true, 0.12, 0.12);

    this.layout(this.scale.gameSize);
    this.scale.on('resize', this.layout, this);
    this.input.on('pointerdown', this.onTap, this);
    this.input.on('pointermove', this.onDrag, this);
    this.input.on('pointerup', this.onRelease, this);
    // A finger lifted off the page lets go of the aim as one lifted on it, so
    // the lash is never left winding when the page stops seeing the finger.
    this.input.on('pointerupoutside', this.onRelease, this);
    this.input.on('pointercancel', this.onRelease, this);
    this.events.once('shutdown', this.onShutdown, this);
    // Hide what is far off screen straight away, so the first frame is light.
    this.cullScenery();

    if (!this.scene.isActive('Hud')) this.scene.launch('Hud');
    // The rain and swim loops are made once the run is under way.
    loops.start();
    this.ready = true;
    // The universe card is held back to the first frame of the swamp, when the
    // camera has settled on the frog: the card names the place the run was dealt,
    // and a spent life's shift shows it over the full veil and rings.
    this.cardPending = { shift, quiet: taughtRun };
  }

  onShutdown() {
    this.ready = false;
    this.cardPending = null;
    // Detached images are not owned by the display list at shutdown.
    for (const image of this.scenery || []) if (!image.isDestroyed) image.destroy();
    for (const body of this.trunkObstacles || []) if (!body.isDestroyed) body.destroy();
    for (const body of this.wallObstacleSprites || []) if (!body.isDestroyed) body.destroy();
    this.trunkObstacles = this.wallObstacleSprites = null;
    this.sceneryGrid = null;
    this.scenery = this.reeds = this.pads = this.bushes = this.trees = this.fogs = null;
    this.padGrid = this.treeGrid = null;
    this.closeUniverseCard();
    this.scale.off('resize', this.layout, this);
    this.input.off('pointerdown', this.onTap, this);
    this.input.off('pointermove', this.onDrag, this);
    this.input.off('pointerup', this.onRelease, this);
    this.input.off('pointerupoutside', this.onRelease, this);
    this.input.off('pointercancel', this.onRelease, this);
    // A finger that was winding a lash up leaves with the swamp, so the tap it
    // was holding is never taken for a lash in the swamp that comes after.
    this.aimId = null;
    this.aimHeld = false;
    // The rain and swim loops belong to the swamp, so they go quiet with it, and
    // the day's seed goes with them: nothing else on the device is dealt from it.
    loops.setRain(0);
    loops.setSwim(0);
    loops.setAfterRain(0);
    loops.setBossNear(0);
    loops.setWarm(0);
    loops.setCool(0);
    loops.setShimmer(0);
    loops.setGentle(0);
    loops.setSurf(0);
    loops.setHum(0);
    loops.setHollow(0);
    loops.setDrone(0);
    clearSeed();
  }

  layout({ width, height }) {
    // The controls float on the swamp in both shapes of panel, so the camera
    // uses the whole of it and the player sees as much of the swamp as it can.
    // The camera draws the panel at the screen's own density, so the world view
    // is still about 560 px tall however many pixels are drawn with, and it
    // pulls back by as much as the frog has grown since the first level.
    const viewH = height - (isTouch() ? bandHeight(width, height) : 0);
    // A pull-back still running is ended at once, so it can never fight the
    // camera's new size as the panel changes.
    this.tweens.killTweensOf(this.cameras.main);
    fitCamera(this.cameras.main, width, viewH, this.viewZoom(viewH));
    if (this.ready) this.cullScenery();
  }

  // The camera's zoom: the panel's own view over a 560 px tall strip of swamp,
  // pulled back by exactly as much as the frog has grown, so the frog never
  // covers more of the screen at its largest than it did at the very start of
  // the run, however far the levels carry it. The player's own step of the view
  // multiplies that, so the buttons by the map change how much of the swamp is
  // seen and nothing else: the frog, the tongue and every creature keep their
  // own size in it.
  viewZoom(viewH) {
    const level = this.state ? this.state.bossLevel || 1 : 1;
    const step = typeof this.viewStep === 'number' ? this.viewStep : DEFAULT_ZOOM;
    return (Phaser.Math.Clamp(viewH / 560, 0.55, 1.8) / frogScale(level)) * (ZOOM_STEPS[step] || 1);
  }

  // The view's step, from the buttons by the map: nearer, farther, or back to the
  // standard view. It is kept on the device, and the camera eases to it the same
  // way it eases back as the frog grows, so the change is seen rather than jumped.
  setViewStep(step) {
    const last = ZOOM_STEPS.length - 1;
    const next = Math.min(last, Math.max(0, Math.round(step) || 0));
    if (next === this.viewStep) return;
    this.viewStep = next;
    setZoomStep(next);
    this.pullView();
  }

  // The floor of the swamp, in two layers.
  //
  // The colour of it is one continuous field, baked once for this swamp: the
  // water and the land meet along a wandering line that follows the cells but is
  // not made of them, so the ground never reads as squares laid together. It is
  // drawn as a single picture across the whole world, which costs one draw.
  //
  // Over it go the detail tiles, a cell at a time: wavelets and sky-glint on the
  // water, hollows and cracks in the mud, clumps and blades on the moss. They
  // carry no colour of their own now, only their marks, so their square edges
  // cannot show: the shape of the ground is the field's, and the tiles only
  // dress it. Each is drawn a little larger than its cell, so the marks of
  // neighbours overlap where their soft edges meet, and only the cells the view
  // can see wear one, taken from a small pool and given back to it as the view
  // moves on, so a big swamp costs only the tiles on the screen.
  drawGround() {
    const key = 'ground-field';
    const look = this.universe.look || null;
    // The field is baked once for a terrain and the place's colours: a retry of
    // the same swamp, or the day's own ground dealt again, is given the picture
    // already baked rather than baking it afresh before its first frame. A
    // different terrain is baked in its place.
    const sig = groundSignature(this.terrain, this.universe.key || 'bog');
    if (groundBaked.sig !== sig || !this.textures.exists(key)) {
      if (this.textures.exists(key)) this.textures.remove(key);
      this.textures.addCanvas(key, groundField(this.terrain, look));
      groundBaked.sig = sig;
    }
    this.add
      .image(0, 0, key)
      .setOrigin(0)
      .setScale(FIELD_STEP)
      .setDepth(-10.6);

    // The detail tiles are pooled and laid only on the cells the camera can
    // see: the swamp holds thousands of cells and the view only ever shows a
    // few dozen, so a small pool is given new cells as the view moves rather
    // than a picture for every cell standing in the scene from the first frame.
    // A universe that brings its own ground tiles draws them under its own name;
    // every other place keeps the classic swamp's.
    this.tileKey = this.universe.look ? `tile-${this.universe.key}` : 'tile';
    this.tileFree = [];
    this.tileUse = new Map();
  }

  // The stone walls of the old ruins: every wall cell is drawn as one of four
  // old mossy blocks in the same band as the trees and the frog, so the frog
  // is hidden behind a wall it is above and passes in front of one it is below,
  // and every unbroken run of stone is one static body, so the frog slides
  // along it and only a loaded hop clears it.
  placeWalls() {
    this.wallBodies = null;
    this.wallCollider = null;
    const walls = this.walls;
    if (!walls) return;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (walls.cell[r * COLS + c] !== 1) continue;
        const v = Math.sin(c * 12.9898 + r * 78.233) * 43758.5453;
        const key = `wall-${Math.floor(Math.abs(v - Math.floor(v)) * 4) % 4}`;
        const tile = this.sceneryArt.image((c + 0.5) * TILE, (r + 0.5) * TILE, key);
        tile.setDepth(worldDepth((r + 1) * TILE));
        this.scenery.push(tile);
      }
    }
    this.wallBodies = this.physics.add.staticGroup();
    this.wallObstacleSprites = [];
    for (const run of walls.runs) {
      const img = this.wallBodies
        .create(run.x + run.w / 2, run.y + run.h / 2, 'wall-hit')
        .setVisible(false);
      img.setDisplaySize(run.w, run.h);
      img.refreshBody();
      img.removeFromDisplayList();
      this.wallObstacleSprites.push(img);
    }
    // The frog meets the stone like a tree's trunk: it slides along the wall,
    // and while a loaded hop has it in the air it flies straight over it. A frog
    // that landed on top of the stone walks on the wall, so the stone never
    // pushes it off.
    this.wallCollider = this.physics.add.collider(
      this.frog,
      this.wallBodies,
      null,
      () => !this.hopClearsWalls && !this.wallWalk,
      this
    );
  }

  placeScenery() {
    const clearing = { x: WORLD_W / 2, y: WORLD_H / 2, r: 160 };
    this.obstacles = this.physics.add.staticGroup();
    this.trunkObstacles = [];
    // The scenery fills the larger map at the density of the smaller one.
    this.trees = [];
    // Valles keeps its trees few so its basin stays open, and no
    // tree ever stands on a wall line or against the face of its stone.
    const treeCount = this.universe.treeCount || 900;
    for (let i = 0; i < treeCount; i++) {
      // A bayou grows its trees close to its water: half of them try a few
      // spots beside the river and the pools first and stand anywhere on the
      // land when none of them will do. Every other place keeps its trees
      // anywhere on the land.
      let p = null;
      if (this.universe.grove && i < Math.floor(treeCount / 2)) {
        for (let k = 0; k < 24 && !p; k++) {
          const q = this.clearPoint(['mud', 'moss'], clearing);
          if (!q) continue;
          if (
            k === 23 ||
            isWater(terrainAt(this.terrain, q.x + TILE * 2, q.y)) ||
            isWater(terrainAt(this.terrain, q.x - TILE * 2, q.y)) ||
            isWater(terrainAt(this.terrain, q.x, q.y + TILE * 2)) ||
            isWater(terrainAt(this.terrain, q.x, q.y - TILE * 2))
          ) {
            p = q;
          }
        }
      } else {
        p = this.clearPoint(['mud', 'moss'], clearing);
      }
      if (!p) continue;
      if (this.walls && (this.nearWall(p, 80) || this.nearDoor(p, 120))) continue;
      // A whole tree of one of a few kinds, stood with the foot of its trunk on
      // the spot it grew in and sorted there, so the frog passes behind a tree it
      // is above and over one it is below. Its trunk is solid. There are only a
      // few kinds drawn, so each is stood at its own size and its own light: a
      // swamp of nine hundred identical trees reads as wallpaper, where the same
      // few kinds at a spread of sizes and tones read as a swamp.
      const scale = Phaser.Math.FloatBetween(0.95, 1.5);
      // A universe that grows its own trees brings them here (the glade's
      // luminous trees, the tundra's snow-laden pines, the shrine's cherry
      // blossom), and the rest keep the swamp's few kinds.
      const treeKey = this.universe.trees
        ? this.universe.trees[Phaser.Math.Between(0, this.universe.trees.length - 1)]
        : `tree-${Phaser.Math.Between(0, 3)}`;
      const tree = plantAt(this.sceneryArt, p.x, p.y, treeKey, scale, FOOT.tree);
      // Its own tone within a narrow band, cast warm by the universe it grows
      // in (charred in the caldera): a little greener or a little browner, never
      // so far that it stops being the same tree kind.
      const warm = this.universe.treeTint || 0xffffff;
      const shade = Phaser.Math.FloatBetween(0.86, 1);
      tree.setTint(
        (Math.round(((warm >> 16) & 255) * shade) << 16) |
          (Math.round(((warm >> 8) & 255) * Math.min(1, shade + Phaser.Math.FloatBetween(0, 0.05))) << 8) |
          Math.round((warm & 255) * Math.max(0, shade - Phaser.Math.FloatBetween(0, 0.06)))
      );
      tree.setDepth(worldDepth(p.y));
      const trunk = this.obstacles.create(p.x, p.y, 'trunk').setVisible(false);
      trunk.removeFromDisplayList();
      this.trunkObstacles.push(trunk);
      this.trees.push(p);
      this.scenery.push(tree);
    }
    // Reeds, cattails, ferns and their flowers, kept so the frog's passing can
    // bend them: every one of them leans away and springs back. A universe that
    // grows its own plants brings them in place of the swamp's, and the rest keep
    // the reeds, the ferns and the flowers the swamp has always stood in.
    const flora = this.universe.flora || {};
    const reedKeys = flora.reed || ['reed-0', 'reed-1', 'reed-2'];
    this.treeGrid = new Map();
    for (const tree of this.trees) {
      const id = Math.floor(tree.y / TILE) * COLS + Math.floor(tree.x / TILE);
      if (!this.treeGrid.has(id)) this.treeGrid.set(id, []);
      this.treeGrid.get(id).push(tree);
    }
    this.reeds = [];
    this.pads = [];
    for (let i = 0; i < 2100; i++) {
      const p = this.clearPoint(['mud', 'moss', 'shallow']);
      if (!p) continue;
      const scale = Phaser.Math.FloatBetween(0.8, 1.3);
      const reed = plantAt(
        this.sceneryArt,
        p.x,
        p.y,
        reedKeys[Phaser.Math.Between(0, reedKeys.length - 1)],
        scale,
        FOOT.reed
      );
      reed.setRotation(Phaser.Math.FloatBetween(-0.24, 0.24));
      reed.restRot = reed.rotation;
      reed.setDepth(worldDepth(p.y));
      reed.sway = 0;
      reed.lean = 0;
      this.reeds.push(reed);
      this.scenery.push(reed);
    }
    for (let i = 0; i < 520; i++) {
      const p = this.clearPoint(['mud', 'moss'], { ...clearing, r: 120 });
      if (!p) continue;
      const scale = Phaser.Math.FloatBetween(0.7, 1.3);
      const fern = plantAt(this.sceneryArt, p.x, p.y, flora.fern || 'fern', scale, FOOT.fern);
      fern.setRotation(Phaser.Math.FloatBetween(-0.3, 0.3));
      fern.restRot = fern.rotation;
      fern.setDepth(worldDepth(p.y));
      fern.sway = 0;
      fern.lean = 0;
      this.reeds.push(fern);
      this.scenery.push(fern);
    }
    // A universe brings its flowers as one kind or as a few, so each flower is
    // stood from the list of what this place grows.
    const flowerKeys = Array.isArray(flora.flower) ? flora.flower : [flora.flower || 'flower'];
    for (let i = 0; i < 700; i++) {
      const p = this.clearPoint(['mud', 'moss']);
      if (!p || this.nearTree(p, 30)) continue;
      const scale = Phaser.Math.FloatBetween(0.8, 1.3);
      const flower = plantAt(
        this.sceneryArt,
        p.x,
        p.y,
        flowerKeys[Phaser.Math.Between(0, flowerKeys.length - 1)],
        scale,
        FOOT.flower
      );
      flower.setRotation(Phaser.Math.FloatBetween(-0.25, 0.25));
      flower.restRot = flower.rotation;
      flower.setDepth(worldDepth(p.y));
      flower.sway = 0;
      flower.lean = 0;
      this.reeds.push(flower);
      this.scenery.push(flower);
    }
    // Lily pads float on the shallows and the deep water, each a little apart
    // from the others so they never pile up one on another. They are kept in
    // small grid cells, so finding the pads near a new one is quick.
    const taken = new Map();
    const CELL = 56;
    // The pads kept in a grid of their own too, so finding the pad under the
    // frog or a gator checks only the cells around it, never every pad.
    this.padGrid = new Map();
    const near = (p) => {
      const gx = Math.floor(p.x / CELL);
      const gy = Math.floor(p.y / CELL);
      for (let y = gy - 1; y <= gy + 1; y++) {
        for (let x = gx - 1; x <= gx + 1; x++) {
          const list = taken.get(`${x},${y}`);
          if (!list) continue;
          for (const q of list) if (Math.hypot(q.x - p.x, q.y - p.y) < 54) return true;
        }
      }
      return false;
    };
    for (let i = 0; i < 1150; i++) {
      const p = randomPoint(this.terrain, ['shallow', 'deep']);
      if (!p || near(p)) continue;
      const key = `${Math.floor(p.x / CELL)},${Math.floor(p.y / CELL)}`;
      if (!taken.has(key)) taken.set(key, []);
      taken.get(key).push(p);
      const base = Phaser.Math.FloatBetween(0.85, 1.15);
      // A universe that grows its own pads brings them here (the glade's
      // luminous lilies), and the rest keep the swamp's two lily pads.
      const padKeys = flora.pad;
      // A pad lies flat on the surface, so it is always under the frog and never
      // sorted against it: only things standing on the ground are.
      const pad = this.sceneryArt
        .image(p.x, p.y, padKeys ? padKeys[Phaser.Math.Between(0, padKeys.length - 1)] : `lilypad-${Phaser.Math.Between(0, 1)}`)
        .setDepth(1)
        .setScale(base)
        .setRotation(Math.random() * Math.PI * 2);
      pad.dip = 0;
      pad.base = base;
      this.pads.push(pad);
      this.indexPad(pad, p.x, p.y, 21 * base + 4);
      this.scenery.push(pad);
      if (Math.random() < 0.3) {
        this.scenery.push(this.sceneryArt.image(p.x + 8, p.y - 6, flora.lotus || 'lotus').setDepth(1.5));
      }
    }
    // Leafy bushes grow among the mud and moss, and the frog can push into one.
    // They keep clear of the trees, so a bush never covers a trunk or its crown.
    this.bushes = [];
    for (let i = 0; i < 440; i++) {
      const p = this.clearPoint(['mud', 'moss'], { ...clearing, r: 240 });
      if (!p || this.nearTree(p)) continue;
      if (this.walls && (this.nearWall(p, 80) || this.nearDoor(p, 120))) continue;
      // Just above the frog at the same y, so pushing in sinks it into the leaves.
      // A bush of one of a few kinds, each a little different in size and in how
      // the light falls on it, its foot standing on the spot it grew in.
      const base = Phaser.Math.FloatBetween(0.86, 1.24);
      // A universe that grows its own bushes brings them here (the tundra's
      // snow-capped bushes), and the rest keep the swamp's summer scrub.
      const bushKeys = flora.bush;
      const leaf = plantAt(
        this.sceneryArt,
        p.x,
        p.y,
        bushKeys ? bushKeys[Phaser.Math.Between(0, bushKeys.length - 1)] : `bush-${Phaser.Math.Between(0, 2)}`,
        base,
        FOOT.bush
      );
      const bushShade = Phaser.Math.FloatBetween(0.88, 1);
      if (bushKeys) {
        // A universe's own bush is shaded evenly, so the frost on the tundra's
        // snow-capped bush stays white and the glow of the glade's mushrooms
        // keeps its own colour.
        leaf.setTint(
          (Math.round(255 * bushShade) << 16) |
            (Math.round(255 * bushShade) << 8) |
            Math.round(255 * bushShade)
        );
      } else {
        leaf.setTint(
          (Math.round(255 * bushShade) << 16) |
            (Math.round(255 * Math.min(1, bushShade + Phaser.Math.FloatBetween(0, 0.06))) << 8) |
            Math.round(255 * Math.max(0, bushShade - Phaser.Math.FloatBetween(0, 0.05)))
        );
      }
      // Sorted a frog's own reach in front of its foot, so a frog standing in it
      // sinks behind the leaves and one a step below it passes in front. It used
      // to take a flat +0.4 of the band, which is a third of the way down the
      // map: the bush drew in front of the crown of any tree below it.
      leaf.setDepth(worldDepth(p.y + BUSH_SORT));
      this.bushes.push({ x: p.x, y: p.y, sprite: leaf, hide: 1, base });
      this.scenery.push(leaf);
    }
    // Tufts of grass and mossy stones dress the land, so the mud and the moss are
    // never bare, and dead branches lie half sunk at the water's edge.
    for (let i = 0; i < 1500; i++) {
      const p = this.clearPoint(['mud', 'moss']);
      if (!p || this.nearTree(p, 40)) continue;
      const scale = Phaser.Math.FloatBetween(0.7, 1.4);
      const tuft = plantAt(this.sceneryArt, p.x, p.y, 'grass', scale, FOOT.grass);
      tuft.setRotation(Phaser.Math.FloatBetween(-0.25, 0.25));
      tuft.setDepth(worldDepth(p.y));
      this.scenery.push(tuft);
    }
    for (let i = 0; i < 160; i++) {
      const p = this.clearPoint(['mud', 'moss']);
      if (!p || this.nearTree(p, 60)) continue;
      const scale = Phaser.Math.FloatBetween(0.8, 1.5);
      const stone = plantAt(this.sceneryArt, p.x, p.y, 'stone', scale, FOOT.stone);
      stone.setRotation(Phaser.Math.FloatBetween(-0.2, 0.2));
      stone.setDepth(worldDepth(p.y));
      this.scenery.push(stone);
    }
    for (let i = 0; i < 90; i++) {
      const p = this.clearPoint(['mud', 'shallow']);
      if (!p) continue;
      const scale = Phaser.Math.FloatBetween(0.8, 1.3);
      const snag = plantAt(this.sceneryArt, p.x, p.y, 'snag', scale, FOOT.snag);
      snag.setRotation(Phaser.Math.FloatBetween(-0.7, 0.7));
      snag.setDepth(worldDepth(p.y));
      this.scenery.push(snag);
    }
    // Weeds stand under the water, dim below the surface: a universe that
    // grows its own (the ruins' kelp ribbons) brings them here, and the rest
    // keep the swamp's own weeds.
    const weedKeys = flora.weed;
    for (let i = 0; i < 600; i++) {
      const p = randomPoint(this.terrain, ['shallow', 'deep']);
      if (!p) continue;
      const scale = Phaser.Math.FloatBetween(0.8, 1.5);
      const weedKey = weedKeys ? weedKeys[Phaser.Math.Between(0, weedKeys.length - 1)] : 'weed';
      const weed = plantAt(this.sceneryArt, p.x, p.y, weedKey, scale, FOOT.weed);
      weed.setAlpha(0.6).setRotation(Phaser.Math.FloatBetween(-0.3, 0.3));
      // Under the surface, so it never stands in front of the pads, the frog or
      // anything else floating over it.
      weed.setDepth(0.5);
      this.scenery.push(weed);
    }
    // The universe's landmark: the one thing that stands in this place and
    // nowhere else, set on its own ground clear of the spawn, so the place is
    // known by it from the first step out of the clearing. A landmark that hangs
    // at a pool's edge (the Glass Fall) is set on the bank right beside the
    // water instead of anywhere on the land.
    if (this.universe.landmark) {
      const avoid = { x: WORLD_W / 2, y: WORLD_H / 2, r: 200 };
      let p = null;
      if (this.universe.landmarkAt) {
        // A landmark set at its own fixed spot stands there, by the frog and
        // clear of its clearing.
        p = {
          x: this.universe.landmarkAt.fx * WORLD_W,
          y: this.universe.landmarkAt.fy * WORLD_H
        };
        if (this.walls && this.wallAt(p.x, p.y)) p = null;
      } else if (this.universe.landmarkNear) {
        // A landmark that belongs beside the spawn (the Elder Cypress) stands
        // on the bank nearest it that is clear of the clearing: the cells round
        // the spawn are tried by distance, so the same seed always grows it in
        // the same place, and it is only set on land that touches water, on a
        // spot its own crown clears of the trees round it.
        let best = Infinity;
        for (let tr = -12; tr <= 12; tr++) {
          for (let tc = -12; tc <= 12; tc++) {
            const q = {
              x: WORLD_W / 2 + (tc + 0.5) * TILE,
              y: WORLD_H / 2 + (tr + 0.5) * TILE
            };
            const d = Math.hypot(q.x - avoid.x, q.y - avoid.y);
            if (d < avoid.r || d >= best) continue;
            if (!isLand(terrainAt(this.terrain, q.x, q.y))) continue;
            const wet =
              isWater(terrainAt(this.terrain, q.x + TILE, q.y)) ||
              isWater(terrainAt(this.terrain, q.x - TILE, q.y)) ||
              isWater(terrainAt(this.terrain, q.x, q.y + TILE)) ||
              isWater(terrainAt(this.terrain, q.x, q.y - TILE));
            if (!wet || this.nearTree(q, 20)) continue;
            best = d;
            p = q;
          }
        }
      } else if (this.universe.landmarkEdge) {
        const wetAt = (x, y) => isWater(terrainAt(this.terrain, x, y));
        for (let i = 0; i < 400 && !p; i++) {
          const q = this.clearPoint(['mud', 'moss'], avoid);
          if (!q) continue;
          if (
            wetAt(q.x + TILE, q.y) ||
            wetAt(q.x - TILE, q.y) ||
            wetAt(q.x, q.y + TILE) ||
            wetAt(q.x, q.y - TILE) ||
            wetAt(q.x + TILE, q.y + TILE) ||
            wetAt(q.x - TILE, q.y - TILE)
          ) {
            p = q;
          }
        }
      } else {
        p = this.clearPoint(['mud', 'moss'], avoid);
      }
      if (p) {
        const mark = plantAt(this.sceneryArt, p.x, p.y, this.universe.landmark, 1.5, FOOT.stone);
        mark.setDepth(worldDepth(p.y));
        this.scenery.push(mark);
        // Where it stands, so the slow sparkle of its own light can play there.
        this.markSpot = { x: p.x, y: p.y };
        // A landmark with a solid trunk (the Elder Cypress) stops the frog and
        // the bullfrog at its foot, like a tree of the swamp.
        if (this.universe.landmarkSolid) {
          const trunk = this.obstacles.create(p.x, p.y, 'trunk').setVisible(false);
          trunk.removeFromDisplayList();
          this.trunkObstacles.push(trunk);
        }
      }
    }
    // Steam-vent mushrooms grow where the ground breathes: a warm cap lit from
    // within on a cracked mound, dim under any tree they grow beside.
    if (this.universe.vent) {
      for (let i = 0; i < 160; i++) {
        const p = this.clearPoint(['mud', 'moss']);
        if (!p || this.nearTree(p, 40)) continue;
        const scale = Phaser.Math.FloatBetween(0.7, 1.35);
        const vent = plantAt(this.sceneryArt, p.x, p.y, this.universe.vent, scale, FOOT.stone);
        vent.setDepth(worldDepth(p.y));
        this.scenery.push(vent);
      }
    }
    // Icicle clusters freeze at the cold water's edge: each stands on a bank or
    // an ice shelf that touches open water, never far out in the lake and never
    // up on the dry snowfield.
    const iceKeys = flora.ice;
    if (iceKeys) {
      const keys = iceKeys;
      const water = (x, y) => isWater(terrainAt(this.terrain, x, y));
      const land = (x, y) => isLand(terrainAt(this.terrain, x, y));
      for (let i = 0; i < 900; i++) {
        const p = this.clearPoint(['shallow', 'mud']);
        if (!p || this.nearTree(p, 30)) continue;
        const here = terrainAt(this.terrain, p.x, p.y);
        const edge = isWater(here)
          ? land(p.x + TILE, p.y) ||
            land(p.x - TILE, p.y) ||
            land(p.x, p.y + TILE) ||
            land(p.x, p.y - TILE)
          : water(p.x + TILE, p.y) ||
            water(p.x - TILE, p.y) ||
            water(p.x, p.y + TILE) ||
            water(p.x, p.y - TILE);
        if (!edge) continue;
        const scale = Phaser.Math.FloatBetween(0.75, 1.35);
        const ice = plantAt(this.sceneryArt, p.x, p.y, keys[Phaser.Math.Between(0, keys.length - 1)], scale, FOOT.stone);
        ice.setRotation(Phaser.Math.FloatBetween(-0.3, 0.3));
        ice.setDepth(worldDepth(p.y));
        this.scenery.push(ice);
      }
    }
    // Stone lanterns stand round the ponds of a lantern-lit place: each is set
    // on the bank right beside open water, never out in it, and where it stands
    // is kept so its window can glow warm in the night sky above it.
    if (this.universe.lanterns) {
      this.lanternSpots = [];
      const wet = (x, y) => isWater(terrainAt(this.terrain, x, y));
      for (let i = 0; i < 160 && this.lanternSpots.length < 24; i++) {
        const p = this.clearPoint(['mud', 'moss']);
        if (!p) continue;
        const edge =
          wet(p.x + TILE, p.y) ||
          wet(p.x - TILE, p.y) ||
          wet(p.x, p.y + TILE) ||
          wet(p.x, p.y - TILE);
        if (!edge) continue;
        const scale = Phaser.Math.FloatBetween(0.8, 1.2);
        const lantern = plantAt(this.sceneryArt, p.x, p.y, 'shrine-lantern', scale, FOOT.stone);
        lantern.setRotation(Phaser.Math.FloatBetween(-0.15, 0.15));
        lantern.setDepth(worldDepth(p.y));
        this.scenery.push(lantern);
        this.lanternSpots.push({ x: p.x, y: p.y });
      }
    }
    // A haze that drifts over the swamp. It is kept faint: laid on thick it
    // washes the ground under it into a fog, and the water and the land stop
    // reading at all.
    for (let i = 0; i < 64; i++) {
      const fog = this.add
        .image(Phaser.Math.Between(0, WORLD_W), Phaser.Math.Between(0, WORLD_H), 'fog')
        .setDepth(50)
        .setAlpha(0.3)
        .setScale(Phaser.Math.FloatBetween(1.2, 2));
      // A place with a haze of its own colours its mist: warm steam off the
      // hot springs in the caldera, and the swamp's pale mist everywhere else.
      if (this.universe.fog) fog.setTint(this.universe.fog);
      this.fogs.push(fog);
      this.tweens.add({
        targets: fog,
        x: fog.x + Phaser.Math.Between(-160, 160),
        duration: Phaser.Math.Between(9000, 14000),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
    }
  }

  // The prefix of the chosen skin's textures: '' for the plain green frog, or
  // the skin's own, such as 'mottled-'. It is the very skin the still pose is
  // drawn in, so the frog moving and the frog standing still are never two
  // different frogs: a saved skin that has not been earned falls back the same
  // way in both.
  frogPrefix() {
    return this.skinPrefix;
  }

  // The texture of the frog in the skin the player picked on the title screen.
  frogKey() {
    return this.frogStill;
  }

  createFrog() {
    this.frog = this.physics.add.sprite(WORLD_W / 2, WORLD_H / 2, this.frogKey()).setDepth(worldDepth(WORLD_H / 2));
    this.frog.body.setCircle(14 * FROG_PLAY_SCALE, 36 * FROG_PLAY_SCALE, 37 * FROG_PLAY_SCALE);
    // Where the frog's picture and its body sit within the frame, kept so the
    // lash's lunge can slide the picture forward while the body stays put.
    this.frogOrigin = { x: this.frog.displayOriginX, y: this.frog.displayOriginY };
    this.frogBodyOffset = { x: this.frog.body.offset.x, y: this.frog.body.offset.y };
    this.frog.setScale(frogScale(this.state.bossLevel) / FROG_PLAY_SCALE);
    this.frog.setCollideWorldBounds(true);
    this.physics.add.collider(this.frog, this.obstacles);
  }

  // How many of a creature the swamp holds at the level the run has reached:
  // its own rate on its own base count, stopped at its own cap, all of it the one
  // table above. Anything not in the table (the rivals, the duck and her
  // ducklings) keeps the number it always had.
  kindCount(kind, count) {
    const level = this.state ? this.state.bossLevel || 1 : 1;
    const grow = SWAMP_GROWTH[kind];
    if (!grow) return count;
    return Math.min(grow.max, Math.round(count * (1 + grow.rate * (level - 1))));
  }

  // Everything the swamp holds: the food it lives on, and the predators that
  // hunt the food. The guided first run's opening swamp is food only, so that a
  // new player learns the tongue before anything can bite them.
  placeCreatures() {
    this.creatures = [];
    this.placeFood();
    if (!this.predatorsAway()) this.placePredators();
  }

  placeFood() {
    const spawn = { x: WORLD_W / 2, y: WORLD_H / 2 };
    for (const { kind, count, on, clear } of PLAN) {
      if (PREDATOR_KINDS.has(kind)) continue;
      for (let i = 0; i < this.kindCount(kind, count); i++) {
        const avoid = clear ? { ...spawn, r: clear } : null;
        const p = this.clearPoint(on, avoid);
        if (p) this.creatures.push(createCreature(this, kind, p.x, p.y));
      }
    }
    // Rivals in their own random morphs (001–050) share the same food, far more of
    // them than there were: a swamp is busy with frogs hunting the same bugs.
    for (let i = 0; i < RIVALS; i++) spawnRival(this);
  }

  // Every predator the swamp keeps: the leeches, snakes and gators of the plan,
  // one bullfrog, the herons, the duck and her line, the turtles, and the
  // clouds of mosquitoes.
  placePredators() {
    if (this.predatorsOut) return;
    this.predatorsOut = true;
    const spawn = { x: WORLD_W / 2, y: WORLD_H / 2 };
    for (const { kind, count, on, clear } of PLAN) {
      if (!PREDATOR_KINDS.has(kind)) continue;
      for (let i = 0; i < this.kindCount(kind, count); i++) {
        const avoid = clear ? { ...spawn, r: clear } : null;
        const p = this.clearPoint(on, avoid);
        if (p) this.creatures.push(createCreature(this, kind, p.x, p.y));
      }
    }
    // One bullfrog per swamp, in the deep water away from the spawn point.
    this.placeBoss();
    for (let i = 0; i < this.kindCount('heron', HERONS); i++) this.placeHeron();
    spawnDuck(this);
    // Snapping turtles lie half buried in the mud and moss, and paddle the water.
    for (let i = 0; i < this.kindCount('turtle', TURTLES); i++) {
      const p = this.clearPoint(ALL_GROUND, { ...spawn, r: 200 });
      if (p) this.creatures.push(spawnTurtle(this, p.x, p.y));
    }
    // Clouds of mosquitoes hang over the shallows: more of them as the levels
    // climb, each cloud still the band of ten it always was.
    spawnMosquitoes(this, this.kindCount('mosquito', MOSQUITO_CLOUDS));
  }

  // A new level's swamp arrives at once rather than a minute later: up to six
  // creatures of the kinds that are below their new count are brought in, each
  // at least 400 px from the frog, and a new cloud of mosquitoes drifts in if
  // the level asks for one. Nothing is brought in while the guided first run
  // keeps the predators away but the food.
  topUpSwamp() {
    const away = this.predatorsAway();
    const kinds = PLAN.map((p) => ({ kind: p.kind, on: p.on, want: this.kindCount(p.kind, p.count) }));
    kinds.push({ kind: 'turtle', on: ALL_GROUND, want: this.kindCount('turtle', TURTLES) });
    for (let i = 0; i < TOPUP_MOST; i++) {
      const short = kinds.filter((s) => {
        if (away && PREDATOR_KINDS.has(s.kind)) return false;
        return this.creatures.filter((c) => c.kind === s.kind).length < s.want;
      });
      if (!short.length) break;
      const s = short[Math.floor(Math.random() * short.length)];
      const avoid = { x: this.frog.x, y: this.frog.y, r: TOPUP_CLEAR };
      const p = this.clearPoint(s.on, avoid);
      if (!p) continue;
      this.creatures.push(
        s.kind === 'turtle' ? spawnTurtle(this, p.x, p.y) : createCreature(this, s.kind, p.x, p.y)
      );
    }
    if (away) return;
    const clouds = this.kindCount('mosquito', MOSQUITO_CLOUDS);
    while (this.mosquitoClouds && this.mosquitoClouds.length < clouds) {
      if (!spawnMosquitoCloud(this)) break;
    }
  }

  // True while the guided first run keeps every predator away: until the lesson
  // about them comes. Nothing can bite them before that, and nothing is respawned.
  predatorsAway() {
    return this.lesson >= 0 && this.lesson < PREDATOR_LESSON;
  }

  // Mosquito clouds drift across the swamp, turning away from the edges.
  updateMosquitoClouds(dt) {
    for (const cloud of this.mosquitoClouds) {
      cloud.heading += Math.sin(cloud.x * 0.003 + cloud.y * 0.002) * 0.4 * dt;
      const nx = cloud.x + Math.cos(cloud.heading) * cloud.speed * dt;
      const ny = cloud.y + Math.sin(cloud.heading) * cloud.speed * dt;
      if (nx > 0 && nx < WORLD_W && ny > 0 && ny < WORLD_H) {
        cloud.x = nx;
        cloud.y = ny;
      } else {
        cloud.heading += Math.PI * 0.7;
      }
    }
  }

  // Check bounds each step, but change membership only across cell edges.
  // Before the first render the camera hasn't followed the frog yet.
  cullScenery() {
    const cam = this.cameras.main;
    let view = cam.worldView;
    if (!this.sceneryGrid || !view.width || !view.height) {
      const width = cam.width / cam.zoom;
      const height = cam.height / cam.zoom;
      const x = this.frog.x - width / 2;
      const y = this.frog.y - height / 2;
      view = { x, y, width, height, right: x + width, bottom: y + height };
    }
    if (!this.sceneryGrid) this.sceneryGrid = new SceneryGrid(this);
    this.sceneryGrid.show(view, this.frog);
    // Large soft haze sprites are expensive to overdraw; keep only those near the view.
    for (const fog of this.fogs) {
      const on = fog.x > view.x - 360 && fog.x < view.right + 360 && fog.y > view.y - 360 && fog.y < view.bottom + 360;
      if (fog.visible !== on) fog.setVisible(on);
    }
    this.refreshTiles(view);
  }

  // The ground's detail tiles: the cells the camera can see wear one, and no
  // other cell does. They are held in a small pool and given cells as the view
  // moves, so the swamp only ever carries the few dozen tiles on the screen
  // however many cells it holds, and a retry has none to build before its
  // first frame.
  refreshTiles(view) {
    const m = TILE * 2;
    const c0 = Math.max(0, Math.floor((view.x - m) / TILE));
    const c1 = Math.min(COLS - 1, Math.floor((view.right + m) / TILE));
    const r0 = Math.max(0, Math.floor((view.y - m) / TILE));
    const r1 = Math.min(ROWS - 1, Math.floor((view.bottom + m) / TILE));
    const last = this.tileBounds;
    if (last && last.c0 === c0 && last.c1 === c1 && last.r0 === r0 && last.r1 === r1) return;
    this.tileBounds = { c0, c1, r0, r1 };
    const want = new Map();
    for (let r = r0; r <= r1; r++) {
      const row = this.terrain[r];
      for (let c = c0; c <= c1; c++) {
        const t = row[c];
        if (t !== 'mud' && t !== 'moss' && t !== 'shallow' && t !== 'deep') continue;
        // A cell's tile is its own, from the cell's place in the swamp, so a
        // cell the view comes back to wears the same tile it did before.
        want.set(r * COLS + c, { r, c, t, v: Math.floor(cellHash(c, r) * 4) % 4 });
      }
    }
    // The tiles whose cells have left the view go back into the pool.
    for (const [id, img] of this.tileUse) {
      if (want.has(id)) continue;
      img.setVisible(false);
      this.tileUse.delete(id);
      this.tileFree.push(img);
    }
    for (const [id, cell] of want) {
      if (this.tileUse.has(id)) continue;
      let img = this.tileFree.pop();
      if (img) {
        img.setTexture(`${this.tileKey}-${cell.t}-${cell.v}`);
      } else {
        img = this.add
          .image((cell.c + 0.5) * TILE, (cell.r + 0.5) * TILE, `${this.tileKey}-${cell.t}-${cell.v}`)
          .setScale(1.2)
          .setDepth(-10);
      }
      img
        .setPosition((cell.c + 0.5) * TILE, (cell.r + 0.5) * TILE)
        .setDepth(-10)
        .setVisible(true);
      this.tileUse.set(id, img);
    }
  }

  // How far along a line a stone wall of the old ruins is met, from the one
  // point toward the other: the tongue stops at its face, and nothing behind
  // the stone is taken.
  wallClip(x0, y0, x1, y1) {
    return wallClipAlong(this.walls, x0, y0, x1, y1);
  }

  // True when a stone wall of the old ruins stands between two points: a
  // ground walker cannot see the frog hidden behind it.
  wallBetween(x0, y0, x1, y1) {
    if (!this.walls) return false;
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 1) return false;
    return this.wallClip(x0, y0, x1, y1) < len - 1;
  }

  // True while the frog stands on the stone of the old ruins: its middle is in
  // a wall cell, or its body still covers one, as it does the moment a hop
  // sets it down on a wall's top and while it walks on the wall before
  // stepping off it. The stone never pushes it off the wall while this holds.
  onStone() {
    if (!this.walls) return false;
    const f = this.frog;
    if (this.wallAt(f.x, f.y)) return true;
    const r = 14 * FROG_PLAY_SCALE + 1;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      if (this.wallAt(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r)) return true;
    }
    return false;
  }

  // True when a point falls on a stone wall cell of the old ruins: the one
  // thing that stands in its way, and the one spot nothing else is ever set on.
  wallAt(x, y) {
    const walls = this.walls;
    if (!walls) return false;
    const c = Phaser.Math.Clamp(Math.floor(x / TILE), 0, COLS - 1);
    const r = Phaser.Math.Clamp(Math.floor(y / TILE), 0, ROWS - 1);
    return walls.cell[r * COLS + c] === 1;
  }

  // A random point of the given ground that no wall of the old ruins stands
  // on: a land placement there retries a few times rather than settling on a
  // wall line, and every other place keeps the plain random point of it.
  clearPoint(types, avoid = null) {
    if (!this.walls) return randomPoint(this.terrain, types, avoid);
    for (let i = 0; i < 60; i++) {
      const p = randomPoint(this.terrain, types, avoid);
      if (!p) continue;
      if (this.wallAt(p.x, p.y)) continue;
      return p;
    }
    return randomPoint(this.terrain, types, avoid);
  }

  // True when a point falls within pad px of any stone wall cell: the solid
  // trees and bushes of the old ruins keep clear of the old stone's face.
  nearWall(p, pad = 0) {
    const walls = this.walls;
    if (!walls) return false;
    const c0 = Math.max(0, Math.floor((p.x - pad) / TILE));
    const c1 = Math.min(COLS - 1, Math.floor((p.x + pad) / TILE));
    const r0 = Math.max(0, Math.floor((p.y - pad) / TILE));
    const r1 = Math.min(ROWS - 1, Math.floor((p.y + pad) / TILE));
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (walls.cell[r * COLS + c] !== 1) continue;
        const x0 = c * TILE;
        const y0 = r * TILE;
        const dx = p.x < x0 ? x0 - p.x : p.x > x0 + TILE ? p.x - (x0 + TILE) : 0;
        const dy = p.y < y0 ? y0 - p.y : p.y > y0 + TILE ? p.y - (y0 + TILE) : 0;
        if (dx * dx + dy * dy < pad * pad) return true;
      }
    }
    return false;
  }

  // True when a point falls within pad px of a doorway's mouth: a solid tree
  // or bush keeps clear of the ways cut through the ruins.
  nearDoor(p, pad = 0) {
    const walls = this.walls;
    if (!walls) return false;
    for (const d of walls.doorways) {
      const w = d.horizontal ? d.width * TILE : TILE;
      const h = d.horizontal ? TILE : d.width * TILE;
      const dx = p.x < d.x ? d.x - p.x : p.x > d.x + w ? p.x - (d.x + w) : 0;
      const dy = p.y < d.y ? d.y - p.y : p.y > d.y + h ? p.y - (d.y + h) : 0;
      if (dx * dx + dy * dy < pad * pad) return true;
    }
    return false;
  }

  // True when a point falls inside a tree's spread, so a bush or a creature is
  // not put there. A tree is 120 wide and its crown rises well above its base.
  nearTree(p, pad = 0) {
    // Thousands of placements ask this during a universe change. Only check
    // trunks in cells intersecting the crown, keeping the same ellipse test.
    const rx = 104 + pad;
    const ry = 98 + pad;
    const left = Math.max(0, Math.floor((p.x - rx) / TILE));
    const right = Math.min(COLS - 1, Math.floor((p.x + rx) / TILE));
    const top = Math.max(0, Math.floor((p.y + 18 - ry) / TILE));
    const bottom = Math.min(ROWS - 1, Math.floor((p.y + 18 + ry) / TILE));
    for (let r = top; r <= bottom; r++) {
      for (let c = left; c <= right; c++) {
        const trees = this.treeGrid.get(r * COLS + c);
        if (!trees) continue;
        for (const t of trees) {
          const dx = (p.x - t.x) / rx;
          const dy = (p.y - (t.y - 18)) / ry;
          if (dx * dx + dy * dy < 1) return true;
        }
      }
    }
    return false;
  }

  // The scenery reacts to the frog. Reeds lean away from it and spring back, lily
  // pads dip under it and bob up with a ripple, and open water shows a wake
  // behind it. Only looks change: the terrain and the creatures are untouched.
  reactScenery(dt) {
    const fx = this.frog.x;
    const fy = this.frog.y;
    const moving = Math.hypot(this.frog.body.velocity.x, this.frog.body.velocity.y) > 20;
    // Whether the frog is pushing through the reeds as it goes, which is heard.
    let brushing = false;

    this.cullScenery();
    for (const reed of this.sceneryGrid.reeds) {
      const dist = Phaser.Math.Distance.Between(reed.x, reed.y, fx, fy);
      if (dist < 70) {
        // Lean away from the frog: the side it passes pushes the reed over.
        const away = Math.atan2(reed.y - fy, reed.x - fx);
        reed.sway = Math.max(reed.sway, 0.55 * (1 - dist / 70));
        reed.lean = away;
        if (dist < 60 && moving) brushing = true;
      }
      if (reed.sway > 0) {
        reed.sway = Math.max(0, reed.sway - dt * 1.6);
        // A reed now pivots at its root, so a given lean carries its tip twice as
        // far as it did about its middle: the pull is halved to look the same.
        const pull = reed.sway * Math.cos(reed.lean - reed.restRot) * 0.42;
        reed.setRotation(reed.restRot + pull);
      } else if (reed.rotation !== reed.restRot) {
        reed.setRotation(reed.restRot);
      }
    }

    // Pushing through the reeds, or through the leaves of a bush, is heard as a
    // dry rustle: no more than a few times a second, and louder the faster the
    // frog is going through them.
    this.rustleCool -= dt;
    if (moving && (brushing || this.state.inBush) && this.rustleCool <= 0) {
      this.rustleCool = 0.22;
      const speed = Math.hypot(this.frog.body.velocity.x, this.frog.body.velocity.y);
      sfx.rustle(Phaser.Math.Clamp(speed / 240, 0.3, 1));
    }

    // Movement decides whether the frog goes under a lily pad or over it: a frog
    // swimming fast passes beneath the leaf, dim and hidden like a bush, until
    // it slows enough to rise over it. There is no setting to choose, so nothing
    // is confusing to the player. A hop onto a pad climbs it, never goes under.
    const fspeed = Math.hypot(this.frog.body.velocity.x, this.frog.body.velocity.y);
    // The pace the frog can hold on this ground, Swift feet and all, so a frog
    // still swims fast enough to pass under a leaf and slow enough to rise over.
    const fmax =
      PLAYER_PACE[terrainAt(this.terrain, fx, fy)] *
      speedBoost(this.state.upgrades.swift || 0) *
      (this.state.diving ? DIVE_SPEED : 1);
    const fastHere = this.state.inPad ? fspeed > fmax * PAD_SLOW : fspeed > fmax * PAD_FAST;
    const canUnder = fastHere && !this.state.diving && !this.rideLog && this.hopTimer <= 0;
    let padUnder = false;
    for (const pad of this.sceneryGrid.pads) {
      // Its depth is put back to the water's own, and raised over the frog if it
      // passes beneath it; the pad a gator goes under is raised later, in the
      // gator's own step.
      if (pad.depth !== 1) pad.setDepth(1);
      const dist = Phaser.Math.Distance.Between(pad.x, pad.y, fx, fy);
      // A frog resting on the rim barely depresses the pad. Emit a single
      // ripple on contact, not a new one every frame while the dip is tiny.
      if (dist < 44 && !pad.touched) this.wakes.push({ x: pad.x, y: pad.y, t: 0, ring: true });
      pad.touched = dist < 44;
      if (dist < 44) pad.dip = Math.max(pad.dip, 1 - dist / 44);
      if (canUnder && dist < 38) {
        // Under the leaf, hidden like a bush: the pad is drawn over the frog.
        padUnder = true;
        pad.setDepth(this.frog.depth + 0.05);
        pad.dip = Math.max(pad.dip, 0.35);
      }
      if (pad.dip > 0) {
        pad.dip = Math.max(0, pad.dip - dt * 1.4);
        // Dipping squashes the pad a little, and its bob settles back to rest.
        const squash = 1 - pad.dip * 0.18;
        pad.setScale(pad.base * (1 + pad.dip * 0.12), pad.base * squash);
      } else if (pad.scaleY !== pad.base) {
        pad.setScale(pad.base, pad.base);
      }
    }
    // The rideable pads too: a frog swimming fast under one passes beneath it.
    if (canUnder) {
      for (const log of this.logs) {
        if (!log.pad || log === this.rideLog) continue;
        const dist = Phaser.Math.Distance.Between(log.sprite.x, log.sprite.y, fx, fy);
        if (dist < log.half + 6) {
          padUnder = true;
          log.sprite.setDepth(this.frog.depth + 0.05);
        }
      }
    }
    this.padUnder = padUnder;
    this.state.inPad = padUnder;

    // A bush the frog pushes into hides it: it sinks into the leaves and goes
    // dim, and the leaves close a little over it. Out in the open, the bush
    // settles back and the frog shows again. A hop carries the frog up over the
    // leaves: the bush it is leaping over is drawn behind the frog (sorted just
    // under the frog's own foot), and does not close over it or dim it, so the
    // frog is never lost under a bush it is jumping across.
    let inBush = false;
    const airborne = this.isAirborne();
    const frogY = this.frog.y;
    for (const bush of this.sceneryGrid.bushes) {
      const near = Phaser.Math.Distance.Between(bush.x, bush.y, fx, fy) < 34;
      const over = airborne && near;
      // Sorted every frame as the frog moves, and only touched when the place
      // it takes in the band really changes. A bush the frog is leaping over is
      // put just under the frog's own depth, so the frog in the air draws over
      // its leaves and lands in front of it.
      const depth = over ? worldDepth(frogY - 1) : worldDepth(bush.y + BUSH_SORT);
      if (bush.sprite.depth !== depth) bush.sprite.setDepth(depth);
      const inside = near && !airborne;
      if (inside) inBush = true;
      const want = inside ? 0 : 1;
      const before = bush.hide;
      bush.hide += (want - bush.hide) * Math.min(1, dt * 4);
      // Left settled once it is close enough, so a bush at rest is never told
      // to move its leaves and its colour on every frame.
      if (Math.abs(want - bush.hide) < 0.002) bush.hide = want;
      if (bush.hide !== before) {
        bush.sprite.setScale(bush.base * (1 + (1 - bush.hide) * 0.16));
        bush.sprite.setAlpha(0.82 + bush.hide * 0.18);
      }
    }
    // Pushing into a bush is the challenge of hiding counted where it happens.
    if (inBush && !this.state.inBush) this.challengeBush();
    this.state.inBush = inBush;
    // Hidden in the leaves or under a lily pad the frog shows less of itself,
    // but a dive's own fade still holds. Scale is left alone so a hop's stretch
    // is not fought.
    if (!this.state.diving) this.frog.setAlpha(inBush || this.state.inPad ? 0.45 : 1);

    // A wake ripples out behind the frog while it swims through open water.
    this.wakeCool -= dt;
    const inOpen = !this.hidden() && !this.rideLog && moving && isWater(terrainAt(this.terrain, fx, fy));
    if (inOpen && this.wakeCool <= 0) {
      this.wakeCool = 0.28;
      const back = Math.atan2(this.frog.body.velocity.y, this.frog.body.velocity.x) + Math.PI;
      const wx = fx + Math.cos(back) * 18;
      const wy = fy + Math.sin(back) * 18;
      this.wakes.push({ x: wx, y: wy, t: 0 });
    }
    this.wakes = this.wakes.filter((w) => {
      w.t += dt;
      return w.t < 0.9;
    });
    this.wakeGfx.clear();
    for (const w of this.wakes) {
      const k = w.t / 0.9;
      const reach = w.ring ? 16 : 22;
      this.wakeGfx.lineStyle(2, 0xd8f0e8, 0.5 * (1 - k));
      this.wakeGfx.strokeCircle(w.x, w.y, 6 + k * reach);
    }
  }

  // Food and predators come back as they are eaten or killed, so the swamp
  // never empties. Food returns anywhere every three seconds, but a predator
  // never appears by the frog, and the predators come back faster as the levels
  // climb so the swamp keeps the weight the level gave it. While the guided
  // first run keeps the predators away, only the food comes back.
  respawnCreatures(dt) {
    this.spawnTimer -= dt;
    this.predatorTimer -= dt;
    const foodDue = this.spawnTimer <= 0;
    const predatorDue = this.predatorTimer <= 0;
    if (!foodDue && !predatorDue) return;
    if (foodDue) this.spawnTimer = RESPAWN_SECONDS;
    if (predatorDue) this.predatorTimer = predatorRefill(this.state.bossLevel);
    const away = this.predatorsAway();
    for (const { kind, count, on } of PLAN) {
      const beast = PREDATOR_KINDS.has(kind);
      if (beast ? !predatorDue || away : !foodDue) continue;
      if (this.creatures.filter((c) => c.kind === kind).length >= this.kindCount(kind, count)) continue;
      const avoid = beast ? { x: this.frog.x, y: this.frog.y, r: 380 } : null;
      const p = this.clearPoint(on, avoid);
      if (p) this.creatures.push(createCreature(this, kind, p.x, p.y));
    }
    // Turtles keep to their own number, and never appear by the frog.
    if (predatorDue && !away && this.creatures.filter((c) => c.kind === 'turtle').length < this.kindCount('turtle', TURTLES)) {
      const p = this.clearPoint(ALL_GROUND, { x: this.frog.x, y: this.frog.y, r: 380 });
      if (p) this.creatures.push(spawnTurtle(this, p.x, p.y));
    }
    // A rival frog felled or taken by a predator is replaced by another one,
    // until the swamp is as busy with them as it started.
    if (foodDue) {
      const rivals = this.creatures.filter((c) => c.kind === 'rival').length;
      if (rivals < RIVALS) spawnRival(this);
    }
    // A mosquito cloud thickens back up as its numbers are swept up.
    if (!foodDue || away) return;
    for (const cloud of this.mosquitoClouds || []) {
      const n = this.creatures.filter((c) => c.kind === 'mosquito' && c.cloud === cloud).length;
      if (n < MOSQUITO_PER_CLOUD) addMosquito(this, cloud);
    }
  }

  // The bullfrog waits in the deep water, well away from the frog's spot. One
  // that has been felled comes back far across the swamp, so the frog has time to
  // scavenge and to heal before it has to fight again. From the twenty-fifth
  // level it is a hunter instead, and the swamp says so.
  placeBoss(far = false) {
    const away = far ? 2000 : 400;
    const p = randomPoint(this.terrain, ['deep'], { x: this.frog.x, y: this.frog.y, r: away });
    if (!p) return false;
    this.boss = spawnBullfrog(this, p.x, p.y);
    this.creatures.push(this.boss);
    // It arrives croaking when it lands in view; a boss too far off to see is
    // never a frog's voice out of an empty swamp.
    if (this.onScreen(p.x, p.y, 40)) {
      sfx.bossCroak(Phaser.Math.Distance.Between(p.x, p.y, this.frog.x, this.frog.y));
    }
    return true;
  }

  // A new level starts: the frog grows, and its health tops out higher.
  growFrog() {
    const level = this.state.bossLevel;
    this.state.maxHealth = maxHealthFor(level);
    this.frog.setScale(frogScale(level) / FROG_PLAY_SCALE);
    // The swamp opens up as the frog grows: the view eases back to match its
    // new size, so the frog never starts taking up more of the screen.
    this.pullView();
    // The new level's swamp arrives at once, so its weight is there when the
    // fight ends rather than a minute later.
    this.topUpSwamp();
  }

  // Eases the camera to the zoom the frog's new size asks for. The frog is
  // grown in the same moment, so easing the view keeps its size on the screen
  // steady instead of jumping.
  pullView() {
    const { width, height } = this.scale.gameSize;
    const viewH = height - (isTouch() ? bandHeight(width, height) : 0);
    const dpr = pixelRatio();
    const cam = this.cameras.main;
    const zoom = this.viewZoom(viewH) * dpr;
    if (Math.abs(cam.zoom - zoom) < 0.001) return;
    this.tweens.add({
      targets: cam,
      zoom,
      duration: 420,
      ease: 'Sine.easeInOut'
    });
  }

  // Felling the bullfrog clears the alert. It comes back ten seconds later, far
  // across the swamp, as a bigger and stronger frog of another colour, so the frog
  // has a moment to scavenge and to heal.
  bossDefeated() {
    this.boss = null;
    this.bossTimer = BOSS_RETURN;
    // Felling it gives back a fifth of the frog's health: a small top-up to
    // carry into the next level, never a full reset on its own.
    this.heal(BOSS_HEAL);
    // The challenge of felling the bullfrog is decided by the felling itself:
    // from the water it is done, from the land it is quietly lost. A challenge
    // of beating it unbitten is already spoiled the moment a blow lands.
    const ch = this.challenge;
    if (ch) {
      const water = isWater(terrainAt(this.terrain, this.frog.x, this.frog.y));
      if (ch.key === 'boss' || ch.key === 'bossCleanNoLand') {
        if (water) this.completeChallenge();
        else this.failChallenge();
      } else if (ch.key === 'bossClean') this.completeChallenge();
    }
    this.state.bossLevel += 1;
    // The felling is seen as well as heard: a burst of gold sparks from the
    // frog, and the new level flashed over the middle of the screen.
    this.goldBurst(this.frog.x, this.frog.y);
    this.flash(`Level ${this.state.bossLevel}`, 2);
    // What the new level teaches the bullfrog, if anything, is said as the level
    // begins, so nothing new ever comes at the frog unannounced.
    const news = bossUnlock(this.state.bossLevel);
    if (news) this.time.delayedCall(1200, () => this.say(news, 7));
    // A new level of the swamp begins, and with it a new challenge.
    this.newChallenge();
    // Felling the bullfrog is the guided first run's last lesson done, if the
    // first lash that landed on it has not done so already.
    if (this.lesson === BOSS_LESSON) this.nextLesson();
  }

  // A lash has landed on the bullfrog: the guided first run's last lesson is
  // done with the first one, so the tutorial never waits on felling it.
  bossStruck() {
    if (this.lesson === BOSS_LESSON) this.nextLesson();
  }

  // The challenge of felling the bullfrog from the water is lost the moment the
  // frog sets foot on land, and not only at the felling: it is watched from the
  // moment the bullfrog first comes into sight, and a step onto the mud or the
  // moss clears the goal there and then. A drifting log is not land.
  watchBossLand() {
    const ch = this.challenge;
    if (!ch || (ch.key !== 'boss' && ch.key !== 'bossCleanNoLand')) return;
    const boss = this.boss;
    if (!boss || boss.dead) return;
    if (!this.bossSeen) {
      const view = this.cameras.main.worldView;
      if (!Phaser.Geom.Rectangle.Contains(view, boss.sprite.x, boss.sprite.y)) return;
      this.bossSeen = true;
    }
    if (this.rideLog) return;
    const frog = this.frog;
    if (isLand(terrainAt(this.terrain, frog.x, frog.y))) this.failChallenge();
  }

  // A new level begins with one challenge of its own, drawn from the tiers the
  // level has opened and weighted to the newest, and never the one that has just
  // been decided. The challenge is said once at the foot of the screen, and after
  // that it is read on the pause card, so it never takes up the playfield. While
  // the guided first run is being taught the lesson card owns the foot of the
  // screen, so the goal is kept for the pause card and said when the lessons are
  // done (or when the lessons are turned off).
  newChallenge() {
    const level = this.state.bossLevel;
    const goal = pickGoal(this.challengeLast, level);
    this.challengeLast = goal.key;
    const of = typeof goal.of === 'function' ? goal.of(level) : goal.of || 0;
    const text = goal.line(of);
    this.challenge = { key: goal.key, tier: goal.tier, gems: goal.gems, of, text, count: 0, night: false };
    // The bullfrog's goal is watched from the moment the bullfrog is first seen,
    // so a new level starts with it unarmed.
    this.bossSeen = false;
    // The goal is said once at the foot of the screen. The first one of a run is
    // picked before the HUD is built, so it is said a moment later, once the tip
    // is there to say it.
    if (this.lesson >= 0) return;
    if (this.ready) this.say(`Challenge: ${text}`, 6);
    else this.time.delayedCall(1200, () => this.say(`Challenge: ${text}`, 6));
  }

  // A challenge that can no longer be done is cleared without a word: a lost
  // goal is never held against the player.
  failChallenge() {
    this.challenge = null;
  }

  // The challenge is done: a gold line says so, and its gems are given at once,
  // counted with the gems the run has gathered. While the guided first run is
  // taught the lesson card owns the tip at the foot, so the line is flashed over
  // the middle of the screen instead, where it is still seen.
  completeChallenge() {
    const ch = this.challenge;
    if (!ch) return;
    this.challenge = null;
    this.state.gems += ch.gems;
    this.state.gemsFound += ch.gems;
    if (this.lesson >= 0) this.flash(`Challenge complete · +${ch.gems} gems`, 2);
    else this.say(`Challenge complete · +${ch.gems} gems`, 5);
    haptic('chime');
    sfx.chime();
    this.popText(this.frog.x, this.frog.y - 26, `+${ch.gems} gems`);
  }

  // One step toward the challenge, of `n` of the thing it counts (one creature,
  // one dive, a moment on a log). A goal with a count climbs by that much and
  // is done when it reaches it; a goal that is only done once is finished at
  // once.
  challengeAdd(n = 1) {
    const ch = this.challenge;
    if (!ch) return;
    if (!ch.of) {
      this.completeChallenge();
      return;
    }
    ch.count += n;
    if (ch.count >= ch.of) this.completeChallenge();
  }

  // What the challenge is counting as the frog eats: the creatures eaten, the
  // chain they are eaten in, and the log it is riding while it eats.
  challengeEaten(kind) {
    const ch = this.challenge;
    if (!ch) return;
    const fly = kind === 'fly';
    const wantFly = ch.key === 'flies' || ch.key === 'flies20' || ch.key === 'flies40' || ch.key === 'flies60';
    const wantDragonfly = ch.key === 'dragonflies' || ch.key === 'dragonflies5';
    const wantFirefly = ch.key === 'fireflies' || ch.key === 'fireflies15';
    const wantChain = ch.key === 'chain' || ch.key === 'chain12' || ch.key === 'chain20' || ch.key === 'chain30';
    if (
      wantChain ||
      (wantFly && fly) ||
      (wantDragonfly && kind === 'dragonfly') ||
      (wantFirefly && kind === 'firefly') ||
      (ch.key === 'beetle' && kind === 'beetle') ||
      (ch.key === 'snakes2' && kind === 'snake') ||
      (ch.key === 'ducklings3' && kind === 'duckling') ||
      (ch.key === 'logEat3' && this.rideLog)
    ) {
      this.challengeAdd();
    }
  }

  // A hop begun: the challenge of hopping keeps count.
  challengeHop() {
    const ch = this.challenge;
    if (ch && ch.key === 'hops') this.challengeAdd();
  }

  // A hop that breaks the bullfrog's grip: hopping free is done, and the two
  // such hops of one fight finish the longer one.
  challengeGrip() {
    const ch = this.challenge;
    if (ch && (ch.key === 'bossGrip' || ch.key === 'bossGrip2')) this.challengeAdd();
  }

  // A dive begun: the challenge of diving keeps count, and a dive that gets the
  // frog out of the bullfrog's lash is done there and then.
  challengeDive() {
    const ch = this.challenge;
    if (!ch) return;
    if (ch.key === 'dives' || ch.key === 'dives5') this.challengeAdd();
    else if (ch.key === 'hopSoak' && this.boss && this.boss.lash) this.challengeAdd();
  }

  // Pushing into a bush: the challenge of hiding keeps count.
  challengeBush() {
    const ch = this.challenge;
    if (ch && (ch.key === 'bush' || ch.key === 'bushes3')) this.challengeAdd();
  }

  // Riding a log: the challenge of riding keeps the seconds it is carried.
  challengeLog(dt) {
    const ch = this.challenge;
    if (ch && ch.key === 'log') this.challengeAdd(dt);
  }

  // A creature the lash felled: gators, snapping turtles and herons are the
  // challenges of beating them.
  challengeFelled(kind) {
    const ch = this.challenge;
    if (!ch) return;
    if (kind === 'gator' && (ch.key === 'gators3' || ch.key === 'gators5' || ch.key === 'gators8')) this.challengeAdd();
    else if (kind === 'turtle' && ch.key === 'turtles2') this.challengeAdd();
    else if (kind === 'heron' && ch.key === 'heron') this.challengeAdd();
  }

  // A full-wound lash took a creature: the challenge of winding one is done.
  challengeWound() {
    const ch = this.challenge;
    if (ch && ch.key === 'wound') this.challengeAdd();
  }

  // A lash landed on the bullfrog while it was open: landing in its window is
  // done, and the second such lash of one fight finishes the longer one.
  challengeOpen() {
    const ch = this.challenge;
    if (ch && (ch.key === 'bossOpen' || ch.key === 'bossOpen2')) this.challengeAdd();
  }

  // The bullfrog slipped the lash: the challenge of reading it is done.
  challengeDodge() {
    const ch = this.challenge;
    if (ch && ch.key === 'bossDodge') this.challengeAdd();
  }

  // A blow the bullfrog landed: the challenges of beating it unbitten are
  // spoiled the moment it lands.
  challengeBlow() {
    const ch = this.challenge;
    if (ch && (ch.key === 'bossClean' || ch.key === 'bossCleanNoLand')) this.failChallenge();
  }

  // A gem picked up: the challenge of gathering gems in one swamp keeps count.
  challengeGem() {
    const ch = this.challenge;
    if (ch && (ch.key === 'gems10' || ch.key === 'gems20')) this.challengeAdd();
  }

  // A white lily picked: the challenge of picking one is done.
  challengeBloom() {
    const ch = this.challenge;
    if (ch && ch.key === 'lily') this.challengeAdd();
  }

  // Dawn after a night watched: the challenges of surviving the night keep
  // count, and one of getting through it unbitten is done with no bite.
  challengeNight() {
    const ch = this.challenge;
    if (!ch || !ch.night) return;
    ch.night = false;
    this.challengeAdd();
  }

  // What the pause card says of the challenge: its goal, how far the run has got
  // with it, and what it pays. Nothing of it stays on the playfield. The HUD reads
  // this rather than a property of its own, so the two never disagree.
  challengeInfo() {
    const ch = this.challenge;
    if (!ch) return null;
    // The seconds of a log are shown to a tenth; everything else counts whole.
    const shown = Math.min(ch.count, ch.of || 0);
    const text = Number.isInteger(shown) ? String(shown) : shown.toFixed(1);
    return { text: ch.text, gems: ch.gems, progress: ch.of ? `${text}/${ch.of}` : '' };
  }

  // The herons stand in the shallows, well away from the frog's spot, and one
  // flies back in at a different stretch whenever one is felled.
  placeHeron() {
    const p = randomPoint(this.terrain, ['shallow'], { x: this.frog.x, y: this.frog.y, r: 500 });
    if (!p) return;
    this.creatures.push(spawnHeron(this, p.x, p.y));
  }

  isAirborne() {
    return this.hopTimer > 0;
  }

  // The direction the frog is being reeled in, if the bullfrog has it on its
  // tongue, or null. The frog's own feet cannot take it away while the pull
  // holds: it is drawn toward the bullfrog that caught it, and held there at
  // the end of its tongue, at its mouth.
  pulled() {
    const boss = this.boss;
    if (!boss || !boss.drag) return null;
    const dx = boss.sprite.x - this.frog.x;
    const dy = boss.sprite.y - this.frog.y;
    // Held at the mouth: the pull stops once the frog is there, so it is held
    // at the end of the tongue rather than dragged into the bullfrog.
    if (Math.hypot(dx, dy) <= (boss.holdDist || 0)) return null;
    return Math.atan2(dy, dx);
  }

  // True while the frog is below the surface or tucked into a bush, where
  // nothing in the swamp can find it.
  hidden() {
    return this.state.diving || this.state.inBush || this.state.inPad;
  }

  // The tongue of a rival or the bullfrog, drawn in a layer of its own just
  // under the creature it leaves: the lip of its snout covers the root of the
  // tongue, and it passes behind what that creature is behind and in front of
  // what it is in front of, and the night darkens it with the creature.
  tongueFor(c) {
    let g = c.tongueGfx;
    if (!g) {
      g = this.add.graphics();
      c.tongueGfx = g;
    }
    g.setDepth((c.sprite.depth || worldDepth(c.sprite.y)) - 0.5);
    return g;
  }

  // Taking one of her ducklings rouses the duck, which breaks from her line.
  rouseDuck() {
    const duck = this.duck;
    if (!duck || duck.dead) return;
    duck.phase = 'charge';
  }

  // Logs drift along the deep water, turning a little as they go, and each map's
  // ride is its own: a cypress log, a hull raft, a charred log, an ice floe, a
  // luminous lily-pad raft, a lotus raft or a temple plank raft. Each drifts at
  // its own speed and turns in its own time, carrying a deck of its own size.
  spawnLogs() {
    const ride = this.universe.ride || RIDE_DEFAULT;
    for (let i = 0; i < LOGS; i++) {
      // Kept clear of every ride already drifting in the water, so no two rafts
      // — nor a raft and a pad — ever spawn on top of one another and stick.
      // Kept clear of every ride already drifting, by its own deck's size, and
      // picked where there is water on most sides, so it has somewhere to drift
      // instead of wedging in a backwater. A cramped map falls back to any
      // clear water it has.
      const half = ride.half || LOG_HALF;
      const p =
        this.clearRidePoint(['deep', 'shallow'], half + 10, { open: 3 }) ||
        this.clearRidePoint(['deep', 'shallow'], half + 10);
      if (!p) continue;
      const key = (this.universe && this.universe.raft) || 'log';
      if (!this.textures.exists(key)) continue;
      const sprite = this.add.image(p.x, p.y, key);
      // A small variation of tone, so no two rides in a map are the same leaf
      // or plank, never so dark that it stops reading as what it is made of.
      const shade = Phaser.Math.FloatBetween(0.9, 1);
      sprite.setTint(
        (Math.round(255 * shade) << 16) | (Math.round(255 * shade) << 8) | Math.round(255 * shade)
      );
      if (this.universe && this.universe.raftTint) sprite.setTint(this.universe.raftTint);
      const log = {
        sprite,
        kind: ride.kind || 'log',
        heading: Math.random() * Math.PI * 2,
        // Every ride is a little different from its kin, so a map's own are
        // never a row of identical copies.
        speed: (ride.speed || LOG_SPEED) * RIDE_SPEED_SCALE * Phaser.Math.FloatBetween(0.94, 1.06),
        wander: ride.wander || 0,
        turn: ride.turn || 0.8,
        half: ride.half || LOG_HALF,
        side: ride.side || LOG_SIDE,
        grab: ride.grab || LOG_GRAB,
        reach: ride.reach || LOG_REACH,
        step: ride.step || RIDE_STEP,
        slip: ride.slip || 0,
        rollAmp: ride.roll || 0,
        bobAmp: ride.bob || 0,
        trailKind: ride.trail || 'ripple',
        sound: ride.sound || '',
        bobT: Math.random() * 6,
        soundT: Phaser.Math.Between(5, 14),
        trailT: Math.random() * 3,
        trailSide: Math.random() < 0.5 ? -1 : 1,
        pad: false
      };
      log.rollNow = Math.sin(log.bobT * 0.9) * log.rollAmp;
      sprite.setRotation(log.heading + log.rollNow);
      this.logs.push(log);
    }
  }

  // The big lily pads a frog can hop onto: a few in each map, about twice the
  // size of the small pads that are only scenery, so the leaves it can ride are
  // seen at a glance. They drift slowly with a soft bob and sway, smaller than
  // a log and calm on the water.
  spawnPadRides() {
    const ride = this.universe.ride || RIDE_DEFAULT;
    // Each map's own pads, or the ember and frost pads a map has only for
    // riding, so the small decorative pads keep the swamp's lily pads.
    const keys =
      this.universe.ridePad ||
      (this.universe.flora && this.universe.flora.pad) ||
      ['lilypad-0', 'lilypad-1'];
    if (!keys || !keys.length) return;
    for (let i = 0; i < PAD_RIDES; i++) {
      const base = Phaser.Math.FloatBetween(1.6, 1.95);
      // The leaf's own measure: its picture is drawn 21 px across its round,
      // so the deck is held inside that round and the frog is caught at its
      // edge, never left in the water beside the leaf it landed on.
      const leaf = 21 * base;
      // Kept clear of every ride already drifting in the water, so a pad never
      // spawns on top of a raft or another pad and sticks to it.
      const p =
        this.clearRidePoint(['shallow', 'deep'], leaf, { open: 3 }) ||
        this.clearRidePoint(['shallow', 'deep'], leaf);
      if (!p) continue;
      const key = keys[Phaser.Math.Between(0, keys.length - 1)];
      if (!this.textures.exists(key)) continue;
      const sprite = this.add.image(p.x, p.y, key);
      sprite.setScale(base).setRotation(Math.random() * Math.PI * 2).setDepth(worldDepth(p.y));
      const half = leaf * 0.78;
      const log = {
        pad: true,
        sprite,
        kind: ride.kind || 'log',
        heading: Math.random() * Math.PI * 2,
        // Slow basic movement: the pad drifts a fifth as fast as the map's own
        // ride, and turns in its own calm time.
        speed: 34 + (ride.speed || LOG_SPEED) * 0.1,
        wander: 0.2,
        turn: 0.25,
        half,
        side: half * 0.48,
        grab: 10,
        reach: half * 0.8,
        step: 84,
        slip: ride.slip || 0,
        rollAmp: 0.008 + (ride.roll || 0) * 0.4,
        bobAmp: (1.6 + (ride.bob || 0) * 0.4) * (base / 1.45),
        trailKind: 'padRipple',
        sound: '',
        bobT: Math.random() * 6,
        soundT: 1e9,
        trailT: Math.random() * 3,
        trailSide: Math.random() < 0.5 ? -1 : 1,
        dip: 0
      };
      this.logs.push(log);
      this.indexPad(log, p.x, p.y, leaf + 2);
    }
  }

  // A point of open water clear of every ride already drifting in it: no two
  // rides spawn on top of one another, since two that overlap never drift apart
  // and the frog they catch is left wedged between them. Each keeps clear of
  // each by its own reach, with a little room between them.
  clearRidePoint(types, radius, opts = {}) {
    const frog = this.frog;
    const from = opts.from;
    const away = opts.away || 0;
    const fromFrog = opts.fromFrog || 0;
    const open = opts.open || 0;
    for (let k = 0; k < 60; k++) {
      const p = randomPoint(this.terrain, types);
      if (!p) return null;
      // A rescue carries a wedged ride somewhere else on the map, never back
      // into the water it is already stuck in and never onto the frog.
      if (from && Phaser.Math.Distance.Between(p.x, p.y, from.x, from.y) < away) continue;
      if (frog && fromFrog && Phaser.Math.Distance.Between(p.x, p.y, frog.x, frog.y) < fromFrog) continue;
      const clear = this.logs.every((l) => {
        const r = (l.pad ? 21 * l.sprite.scaleX : l.half) + radius + 6;
        return Phaser.Math.Distance.Between(p.x, p.y, l.sprite.x, l.sprite.y) > r;
      });
      if (!clear) continue;
      // A spot with water on most sides, so a deck set down there drifts free.
      if (open && this.rideOpen(p.x, p.y, radius + 18) < open) continue;
      return p;
    }
    return null;
  }

  // Whether a ride may drift into a point: open water, inside the world, and
  // never a stone wall of the Labyrinth.
  rideWet(x, y) {
    return (
      x > 0 && x < WORLD_W && y > 0 && y < WORLD_H &&
      !(this.walls && this.wallAt(x, y)) &&
      isWater(terrainAt(this.terrain, x, y))
    );
  }

  // How many of eight directions hold open water a deck's length away: a spot
  // wet all round lets a ride drift off instead of wedging in a pocket.
  rideOpen(x, y, reach) {
    let n = 0;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      if (this.rideWet(x + Math.cos(a) * reach, y + Math.sin(a) * reach)) n += 1;
    }
    return n;
  }

  // The heading with the most water ahead of a ride, so one just set down on
  // the map drifts off straight away instead of nosing into the nearest bank.
  rideBestHeading(x, y, ahead) {
    let best = Math.random() * Math.PI * 2;
    let bestWater = -1;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const water = this.rideWater(x, y, a, ahead);
      if (water > bestWater) {
        bestWater = water;
        best = a;
      }
    }
    return best;
  }

  // How much open water lies along a line from a point: used to ease a ride
  // away from a bank it has come up to, rather than turning it right round.
  rideWater(x, y, heading, reach) {
    let n = 0;
    for (let s = 12; s <= reach; s += 12) {
      const px = x + Math.cos(heading) * s;
      const py = y + Math.sin(heading) * s;
      if (px <= 0 || px >= WORLD_W || py <= 0 || py >= WORLD_H) break;
      if (!isWater(terrainAt(this.terrain, px, py))) break;
      n += 1;
    }
    return n;
  }

  // Keeps a pad in the grid cell it lies in, so finding the pad under a point
  // checks only the cells around it rather than every pad in the swamp. The
  // entry is kept on the pad too, so a pad-ride that drifts can be carried to
  // the cell it has come to rather than left behind in the one it spawned in.
  indexPad(pad, x, y, r) {
    if (!this.padGrid) this.padGrid = new Map();
    const cell = 64;
    const key = `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
    let list = this.padGrid.get(key);
    if (!list) {
      list = [];
      this.padGrid.set(key, list);
    }
    const entry = { pad, x, y, r, key };
    pad.padEntry = entry;
    list.push(entry);
  }

  // A pad-ride that drifts as it goes, so its place in the grid moves with it: the
  // entry stays at the pad's own spot and only changes cell when it really
  // crosses into another, so a drifting pad is never lost to the cell it left.
  movePadEntry(pad, x, y) {
    const e = pad.padEntry;
    if (!e || !this.padGrid) return;
    e.x = x;
    e.y = y;
    const cell = 64;
    const key = `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
    if (e.key === key) return;
    const old = this.padGrid.get(e.key);
    if (old) {
      const i = old.indexOf(e);
      if (i >= 0) old.splice(i, 1);
      if (!old.length) this.padGrid.delete(e.key);
    }
    let list = this.padGrid.get(key);
    if (!list) {
      list = [];
      this.padGrid.set(key, list);
    }
    list.push(e);
    e.key = key;
  }

  // The pads under a point: the decorative pads and the lily pads a frog can hop
  // onto, or an empty list. Only the cells around the point are checked.
  padsAt(x, y) {
    const out = [];
    const grid = this.padGrid;
    if (!grid) return out;
    const cell = 64;
    const gx = Math.floor(x / cell);
    const gy = Math.floor(y / cell);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const list = grid.get(`${gx + dx},${gy + dy}`);
        if (!list) continue;
        for (const e of list) {
          if (Phaser.Math.Distance.Between(x, y, e.x, e.y) <= e.r) out.push(e.pad);
        }
      }
    }
    return out;
  }

  // The rideable lily pad under a point, or null.
  padRideNear(x, y) {
    for (const pad of this.padsAt(x, y)) if (pad.pad) return pad;
    return null;
  }

  // The ride at a point, or null. A pad is under the frog at its leaf, a log
  // by its full reach.
  padNear(x, y) {
    const list = this.padsAt(x, y);
    return list.length ? list[0] : null;
  }

  updateLogs(dt) {
    const now = this.time.now || 0;
    const fx = this.frog.x;
    const fy = this.frog.y;
    for (const log of this.logs) {
      const s = log.sprite;
      const fromX = s.x;
      const fromY = s.y;
      const sea = log.speed * dt;
      const came = log.heading;
      // A ride turns as it drifts, in its own slow time, and eases away from
      // any bank it comes up to instead of turning round in one snap. The way
      // it turns by is kept from one frame to the next: it only turns the
      // other way when there is clearly more water there, so a ride brought up
      // against the tip of a bank never jiggles to and fro in place.
      const turnAway = (left, right, turn, step) => {
        if (left > right + 0.5) log.turnDir = -1;
        else if (right > left + 0.5) log.turnDir = 1;
        else if (log.turnDir !== -1 && log.turnDir !== 1) log.turnDir = left >= right ? -1 : 1;
        log.heading += log.turnDir * Math.min(step * turn * dt, 0.06);
      };
      const ahead = 30 + log.half * 0.5;
      const ax = s.x + Math.cos(log.heading) * ahead;
      const ay = s.y + Math.sin(log.heading) * ahead;
      const dry = !this.rideWet(ax, ay);
      if (dry) {
        turnAway(
          this.rideWater(s.x, s.y, log.heading - 0.7, ahead),
          this.rideWater(s.x, s.y, log.heading + 0.7, ahead),
          log.turn,
          1.6
        );
      }
      const nx = s.x + Math.cos(log.heading) * sea;
      const ny = s.y + Math.sin(log.heading) * sea;
      if (!dry && this.rideWet(nx, ny)) {
        // Its own slow wander as it drifts, never while it is held at a bank,
        // so the turn away from a bank is never fought by the wander.
        log.heading += Math.sin(s.x * 0.004 + s.y * 0.003) * log.wander * dt;
        s.setPosition(nx, ny);
      } else {
        turnAway(
          this.rideWater(s.x, s.y, log.heading - 0.7, ahead),
          this.rideWater(s.x, s.y, log.heading + 0.7, ahead),
          log.turn,
          1.6
        );
        // Eased back the way it came: the water it has just drifted over is
        // still there, so a ride that runs up against a bank, a bank's tip or
        // a stone wall slips off it instead of sitting there for the run.
        const bx = s.x - Math.cos(came) * sea;
        const by = s.y - Math.sin(came) * sea;
        if (this.rideWet(bx, by)) s.setPosition(bx, by);
      }
      // A ride that has not gone anywhere for a few seconds is wedged in water
      // too small for its deck. It is lifted out and carried to open water
      // elsewhere on the map, clear of the frog, so no ride is ever stuck.
      if (Math.hypot(s.x - fromX, s.y - fromY) > sea * 0.3) log.stuckT = 0;
      else log.stuckT = (log.stuckT || 0) + dt;
      if (log.stuckT > (log.pad ? 8 : 4) && log !== this.rideLog) {
        const spot = this.clearRidePoint(
          log.pad ? ['shallow', 'deep'] : ['deep', 'shallow'],
          log.pad ? 21 * s.scaleX : log.half,
          { open: 3, from: s, away: 420, fromFrog: 320 }
        );
        if (spot) {
          this.rideTrails.push({
            x: spot.x,
            y: spot.y,
            kind: log.trailKind,
            t: 0,
            size: log.pad ? 8 : 10
          });
          s.setPosition(spot.x, spot.y);
        }
        log.heading = this.rideBestHeading(s.x, s.y, ahead);
        log.stuckT = 0;
      }
      // A pad-ride carries its place in the pad grid with it as it drifts, so a
      // frog can still hop onto it and a gator still pass beneath it however
      // far it has drifted from where it was spawned.
      if (log.pad) this.movePadEntry(log, s.x, s.y);
      // Its gentle roll with the drift, so a ride breathes on the water.
      log.bobT += dt * (log.pad ? 1.4 : 1.9);
      log.rollNow = Math.sin(log.bobT * 0.9) * log.rollAmp;
      s.setRotation(log.heading + log.rollNow);
      // A ride is sorted with the ground by its foot, and the frog riding it
      // is drawn just over it. A pad under the frog or a gator is raised over
      // them later, in reactScenery and in the gator's own step.
      const base = worldDepth(s.y);
      if (log === this.rideLog) {
        if (s.depth !== base) s.setDepth(base);
        this.frog.setDepth(base + 0.02);
      } else if (s.depth !== base) {
        s.setDepth(base);
      }
      // Its trail on the water: a ripple, a bubble, an ember, a frost wisp, a
      // glowing mote, a petal or a curl of foam, fading within a second.
      log.trailT -= dt;
      if (log.trailT <= 0) {
        log.trailT = log.pad ? 1.2 : 0.5 + log.speed / 400;
        const back = log.heading + Math.PI;
        this.rideTrails.push({
          x: s.x + Math.cos(back) * log.half * 0.5 + Math.cos(log.heading + Math.PI / 2) * log.side * log.trailSide * 0.6,
          y: s.y + Math.sin(back) * log.half * 0.5 + Math.sin(log.heading + Math.PI / 2) * log.side * log.trailSide * 0.6,
          kind: log.trailKind,
          t: 0,
          size: log.pad ? 8 : 10
        });
      }
      // Now and then a soft sound of its own, heard only while it is close by.
      log.soundT -= dt;
      if (log.soundT <= 0) {
        log.soundT = Phaser.Math.Between(7, 15);
        if (log.sound && Math.hypot(s.x - fx, s.y - fy) < RIDE_SOUND_RANGE) {
          if (log.sound === 'creak') sfx.creak();
          else if (log.sound === 'hiss') sfx.hiss();
          else if (log.sound === 'crackle') sfx.crackle();
          else if (log.sound === 'ice') sfx.iceScrape();
          else if (log.sound === 'plip') sfx.plip();
        }
      }
    }
    // Rides that have drifted together are eased apart, so none pile up.
    this.spreadRides(dt);
    // The trails fade out within a second, over the water under the rides.
    this.rideTrails = this.rideTrails.filter((t) => {
      t.t += dt;
      return t.t < RIDE_TRAIL_TIME;
    });
    this.drawRideTrails();
  }

  // Rides that drift together nudge apart, so a map's logs and pads lie
  // scattered over its water instead of piling into one clump. Only a nudge
  // that lands on open water is taken, so no ride is ever pushed into a bank.
  spreadRides(dt) {
    const fleet = this.logs;
    for (let i = 0; i < fleet.length; i++) {
      const a = fleet[i];
      const pa = a.sprite;
      for (let j = i + 1; j < fleet.length; j++) {
        const b = fleet[j];
        const pb = b.sprite;
        const dx = pb.x - pa.x;
        const dy = pb.y - pa.y;
        const span = a.half + b.half + 8;
        if (dx * dx + dy * dy > span * span) continue;
        // How deeply two decks overlap, measured along each of a's own axes.
        const cos = Math.cos(a.heading);
        const sin = Math.sin(a.heading);
        const along = dx * cos + dy * sin;
        const across = -dx * sin + dy * cos;
        const deep = Math.min(
          a.half + b.side - Math.abs(along),
          a.side + b.half - Math.abs(across)
        );
        if (deep <= 0) continue;
        // One eased nudge each, the deeper the overlap the faster, so two
        // decks that have met part and go their own ways.
        const dist = Math.max(0.01, Math.hypot(dx, dy));
        const push = Math.min(deep * 0.5, 90 * dt);
        const ux = dx / dist;
        const uy = dy / dist;
        if (a !== this.rideLog) {
          const x = pa.x - ux * push;
          const y = pa.y - uy * push;
          if (this.rideWet(x, y)) pa.setPosition(x, y);
        }
        if (b !== this.rideLog) {
          const x = pb.x + ux * push;
          const y = pb.y + uy * push;
          if (this.rideWet(x, y)) pb.setPosition(x, y);
        }
      }
    }
  }

  // The soft trail a moving ride leaves on the water, each map's own: a ripple
  // for the swamp, a bubble for the ruins' coolant, an ember for the caldera, a
  // frost wisp for the tundra, a glowing mote for the glade, a petal for the
  // shrine and a curl of foam for the tidewater. Faded over a second.
  drawRideTrails() {
    const g = this.rideFx;
    if (!g) return;
    g.clear();
    const view = this.cameras.main.worldView;
    const near = (x, y) => x >= view.x - 120 && x <= view.right + 120 && y >= view.y - 120 && y <= view.bottom + 120;
    for (const t of this.rideTrails) {
      if (!near(t.x, t.y)) continue;
      const a = 1 - t.t / RIDE_TRAIL_TIME;
      if (t.kind === 'ember') {
        g.fillStyle(0xffb04a, a * 0.5);
        g.fillCircle(t.x, t.y, t.size * 0.3);
        g.fillStyle(0xfff0b0, a * 0.4);
        g.fillCircle(t.x - 1, t.y - 1, t.size * 0.12);
      } else if (t.kind === 'frost') {
        g.fillStyle(0xdff4fa, a * 0.3);
        g.fillCircle(t.x, t.y, t.size * 0.4);
        g.fillStyle(0xffffff, a * 0.35);
        g.fillCircle(t.x - 1, t.y - 2, t.size * 0.16);
      } else if (t.kind === 'bubble') {
        g.lineStyle(1.4, 0x7fe8ec, a * 0.4);
        g.strokeCircle(t.x, t.y, t.size * 0.35);
        g.fillStyle(0xd8fffc, a * 0.35);
        g.fillCircle(t.x - 1, t.y - 1, t.size * 0.1);
      } else if (t.kind === 'mote') {
        g.fillStyle(0x9ff4ec, a * 0.4);
        g.fillCircle(t.x, t.y, t.size * 0.34);
        g.fillStyle(0xffffff, a * 0.35);
        g.fillCircle(t.x, t.y, t.size * 0.15);
      } else if (t.kind === 'petal') {
        g.fillStyle(0xffb0d0, a * 0.4);
        g.fillEllipse(t.x, t.y, t.size * 0.8, t.size * 0.4);
      } else if (t.kind === 'foam') {
        g.lineStyle(1.3, 0xe8f4f0, a * 0.38);
        g.strokeCircle(t.x, t.y, t.size * 0.42);
      } else {
        g.lineStyle(1.3, 0x9fd8ce, a * 0.32);
        g.strokeCircle(t.x, t.y, t.size * 0.5 + (1 - a) * 4);
      }
    }
    // The big pads a frog can hop onto wear a soft ring of the map's own colour
    // on the water round them, breathing slowly, so the leaves it can ride are
    // seen at a glance among the many small pads it cannot.
    const ring = this.universe.accent || 0xf3d83b;
    const now = (this.time.now || 0) / 1000;
    for (const log of this.logs) {
      if (!log.pad || !near(log.sprite.x, log.sprite.y)) continue;
      const r = 21 * log.sprite.scaleX + 5 + Math.sin(now * 1.6 + log.bobT) * 1.5;
      g.lineStyle(2, ring, 0.34);
      g.strokeCircle(log.sprite.x, log.sprite.y, r);
    }
  }

  // True while the frog is standing on a log.
  riding() {
    return !!this.rideLog;
  }

  // The eye bumps a diving frog keeps above the surface: the worn frog's own
  // eyes, in its skin's or morph's colours — the iris lit and warmed and ringed
  // as it is drawn on the frog — with a glow round it when the eye has one and
  // the frog's own pupil looking ahead, so every frog dives with its own eyes.
  // A bump is laid out in the frog's own eye, so everything keeps its place
  // and its share at any size of frog.
  drawDiveEyes(eyes, frog, a, s) {
    const pal = this.skinPal || {};
    const dark = pal.dark !== undefined ? pal.dark : 0x18200e;
    const iris = pal.eye !== undefined ? pal.eye : 0xe8b93a;
    const irisLit = pal.eyeLit !== undefined ? pal.eyeLit : 0xffe07a;
    const irisWarm = pal.eyeWarm !== undefined ? pal.eyeWarm : 0xf2c230;
    const aura = pal.eyeAura;
    const pupil = pal.pupil || 'round';
    const fwdX = Math.cos(a);
    const fwdY = Math.sin(a);
    const rightX = -Math.sin(a);
    const rightY = Math.cos(a);
    const front = FROG_EYE_FRONT * s;
    // One unit of the eye in pixels here: the bump's rim is the eye's own
    // 6.4 units, drawn smaller over the water as it always was.
    const q = (4.6 * s) / 6.4;
    for (const side of [-1, 1]) {
      const x = frog.x + fwdX * front + rightX * side * FROG_EYE_SIDE * s;
      const y = frog.y + fwdY * front + rightY * side * FROG_EYE_SIDE * s;
      // A point of the eye: so many units to its right and so many ahead.
      const at = (rx, fw) => ({
        x: x + rightX * rx * q + fwdX * fw * q,
        y: y + rightY * rx * q + fwdY * fw * q
      });
      let c;
      if (aura !== undefined) {
        eyes.fillStyle(aura, 0.16);
        eyes.fillCircle(x, y, 10.6 * q);
        eyes.fillStyle(aura, 0.24);
        eyes.fillCircle(x, y, 8.4 * q);
      }
      eyes.fillStyle(dark, 0.9);
      eyes.fillCircle(x, y, 6.4 * q);
      eyes.fillStyle(iris, 1);
      eyes.fillCircle(x, y, 5.3 * q);
      c = at(-0.4, 1.1);
      eyes.fillStyle(irisLit, 0.9);
      eyes.fillCircle(c.x, c.y, 3.4 * q);
      c = at(1.6, -1.5);
      eyes.fillStyle(irisWarm, 0.55);
      eyes.fillCircle(c.x, c.y, 2 * q);
      // The pupil, as the frog wears it: round, a needle slit, a ring, a star,
      // or an alien's wide one, all turned along its aim.
      if (pupil === 'slit') {
        eyes.lineStyle(Math.max(1, 1.5 * q), 0x0b0f08, 1);
        eyes.lineBetween(
          x - fwdX * 3.6 * q,
          y - fwdY * 3.6 * q,
          x + fwdX * 3.6 * q,
          y + fwdY * 3.6 * q
        );
      } else if (pupil === 'star') {
        eyes.fillStyle(0x0b0f08, 1);
        for (let i = 0; i < 5; i++) {
          const t0 = (i / 5) * Math.PI * 2;
          const t1 = t0 + 1.26;
          const ox = fwdX * Math.cos(t0) + rightX * Math.sin(t0);
          const oy = fwdY * Math.cos(t0) + rightY * Math.sin(t0);
          const ix = fwdX * Math.cos(t1) + rightX * Math.sin(t1);
          const iy = fwdY * Math.cos(t1) + rightY * Math.sin(t1);
          eyes.fillTriangle(
            x,
            y,
            x + ox * 4.6 * q,
            y + oy * 4.6 * q,
            x + ix * 1.5 * q,
            y + iy * 1.5 * q
          );
        }
      } else if (pupil === 'ring') {
        eyes.fillStyle(0x0b0f08, 1);
        eyes.fillCircle(x, y, 3.9 * q);
        eyes.fillStyle(irisLit, 0.85);
        eyes.fillCircle(x, y, 1.7 * q);
      } else if (pupil === 'wide') {
        c = at(0, -0.5);
        eyes.fillStyle(0x06080a, 1);
        eyes.fillCircle(c.x, c.y, 3.6 * q);
        c = at(-2.2, 2.1);
        eyes.fillStyle(0xffffff, 0.5);
        eyes.fillCircle(c.x, c.y, 1.5 * q);
      } else {
        c = at(0, 2.1);
        eyes.fillStyle(0x0b0f08, 1);
        eyes.fillCircle(c.x, c.y, 1.6 * q);
        c = at(-1.2, 3.3);
        eyes.fillStyle(0xfffbe8, 0.85);
        eyes.fillCircle(c.x, c.y, 0.9 * q);
      }
      // The heavy lid over the front of the eye, as it is drawn on the frog.
      c = at(0, 3.7);
      eyes.fillStyle(dark, 0.36);
      eyes.fillCircle(c.x, c.y, 2.5 * q);
    }
  }

  // The frog's legs tell you what it is doing: crawling on the mud, paddling in
  // open water, gathering and stretching out in a hop, or tucked in at rest,
  // breathing slowly and blinking now and then. A hop crouches while it is
  // wound, grows toward the screen as it rises and squashes as it lands, with
  // its shadow shrinking and fading under it. Under the water it is smaller and
  // darker, with only its eye bumps left above the surface.
  animateFrog() {
    const frog = this.frog;
    const now = this.time.now || 0;
    // A winged frog beats its wings for a moment now and then, at random gaps
    // of three to six seconds, never while it is gathering to hop or in the air
    // of one, where the hop's own frames flare them. Every other frog skips this.
    if (this.wingStyle) {
      if (this.wingBeat && now >= this.wingBeat.end) this.wingBeat = null;
      if (!this.wingBeat && !(this.hopTimer > 0) && !(this.hopWound > 0) && now >= this.nextWingAt) {
        this.wingBeat = newWingBeat(this.wingStyle, now);
        this.nextWingAt = now + wingGap(this.wingStyle);
      }
    }
    // The physical accessory pieces follow the same rhythm, with their own
    // small swish, ripple, bob or flare poses baked as frames.
    if (this.accStyle) {
      if (this.accBeat && now >= this.accBeat.end) this.accBeat = null;
      if (!this.accBeat && !(this.hopTimer > 0) && !(this.hopWound > 0) && now >= this.nextAccAt) {
        this.accBeat = newAccBeat(this.accStyle, now);
        this.nextAccAt = now + accGap(this.accStyle);
      }
    }
    // Sorted by its y, so a tree above it hides it and one below it is hidden.
    // A frog in the air over a hop, or walking on the top of a wall, is drawn
    // over every wall, bush, tree and creature in its band and still under the
    // night shade, so a leap never looks like it passes under the swamp.
    // Riding a log or a lily pad, it is drawn just over the deck it stands on,
    // so the ride is always beneath it.
    if (this.hopTimer > 0 || this.wallWalk) frog.setDepth(18.6);
    else if (this.rideLog) frog.setDepth(this.rideLog.sprite.depth + 0.02);
    else frog.setDepth(worldDepth(frog.y));
    // Whether the frog is moving, and whether that is through open water, decides
    // both the pose it holds and whether it breathes at all.
    const sp = Math.hypot(frog.body.velocity.x, frog.body.velocity.y);
    const moving = sp > 20;
    const swimming =
      !this.rideLog && moving && isWater(terrainAt(this.terrain, frog.x, frog.y));
    // The frog's own size for this frame. Its shape is laid on relative to that:
    // a wound hop crouches shorter and wider, the leap grows toward the screen
    // stretched along the way it is going, and the landing squashes for a
    // moment. At rest it breathes slowly, wider and flatter on the inhale with a
    // faint pulse of its throat between the eyes; walking, swimming, guarding or
    // diving, it keeps its own shape.
    const base = (frogScale(this.state.bossLevel) * (this.state.diving ? 0.8 : 1)) / FROG_PLAY_SCALE;
    const throat = this.throatGfx;
    throat.clear();
    if (this.hopTimer > 0) {
      // Rising into the leap the frog comes toward the screen, growing to its
      // full size at the top of the arc, stretched along its line and narrowed
      // across it, while the shadow under it shrinks and fades as it rises.
      const total = this.hopTotal || HOP_TIME;
      const p = Phaser.Math.Clamp(1 - this.hopTimer / total, 0, 1);
      const rise = 1 + HOP_LEAP_RISE * Math.sin(Math.PI * p);
      frog.setScale(base * HOP_LEAP_NARROW * rise, base * HOP_LEAP_STRETCH * rise);
    } else if (this.landSquash > 0) {
      const k = Phaser.Math.Clamp(this.landSquash / LAND_SQUASH_TIME, 0, 1);
      frog.setScale(base * (1 + LAND_SPREAD * k), base * (1 - LAND_SQUASH * k));
    } else if (this.hopWound > 0) {
      const k = Phaser.Math.Clamp(this.hopWound, 0, 1);
      frog.setScale(base * (1 + HOP_CROUCH_SPREAD * k), base * (1 - HOP_CROUCH_SQUASH * k));
    } else {
      const still = !moving && !this.rideLog && !this.guarding && !this.state.diving;
      if (still) {
        const inhale = breatheAmount(this.time.now);
        const swell = BREATHE_SWELL * inhale;
        frog.setScale(base * (1 + swell), base * (1 - swell));
        // A hair over the frog in its own depth band, so the pulse sits on the
        // frog and still behind anything standing in front of it.
        throat.setDepth(frog.depth + 0.0006).setAlpha(frog.alpha);
        drawThroatPulse(
          throat,
          this.skinPal,
          frog.x,
          frog.y,
          this.facing,
          (frog.scaleX || 0.5) * FROG_PLAY_SCALE,
          inhale
        );
      } else {
        frog.setScale(base, base);
      }
    }
    // A swallowed creature squashes the frog for a moment, wider and shorter,
    // then lets it spring back as the gulp settles.
    if (this.gulp > 0) {
      const amp = gulpAmount(this.gulp);
      frog.setScale(frog.scaleX * (1 + GULP_SPREAD * amp), frog.scaleY * (1 - GULP_SQUASH * amp));
    }
    // The lash's lunge and recoil, drawn on the picture alone so the physics
    // circle and every hitbox stay where they were.
    this.lungeShift();
    this.drawFrogShadow();
    // Under the water only the eye bumps stand above the surface: they are drawn
    // over the dimmed body, so the frog is still seen where it went under.
    const eyes = this.eyeGfx;
    eyes.clear();
    if (this.state.diving) {
      eyes.setDepth(frog.depth + 0.6);
      const a = this.facing;
      const s = (frog.scaleX || 1) * FROG_PLAY_SCALE;
      // The bumps are the frog's own eyes, at the spacing the frog is drawn with
      // and in its own colours and with its own pupil, so they sit on its head
      // at any size and any frog wears its own eyes under the water.
      this.drawDiveEyes(eyes, frog, a, s);
    }
    // The lure drifts ahead of the frog, wherever it is heading.
    const lure = this.lureAt();
    if (lure) this.lureSprite.setPosition(lure.x, lure.y);
    // The animations and the still pose are those of the frog's chosen colour.
    const pre = this.frogPrefix();
    // A quiet rush of water follows the frog while it paddles through open water.
    loops.setSwim(swimming ? 1 : 0);
    // On a log the frog hangs on, its legs working against the bark: the swim
    // stroke, played slowly, so the legs visibly move while it rides.
    if (this.rideLog) {
      const accSwim = `${pre}frog-swim-acc`;
      const swimKey = this.accStyle && ANIMS.has(accSwim) ? accSwim : `${pre}frog-swim`;
      let wingKey = `${pre}frog-swim-wing`;
      if (this.wingStyle && this.accStyle) {
        const bothKey = `${pre}frog-swim-wing-acc`;
        if (ANIMS.has(bothKey)) wingKey = bothKey;
      }
      const inBeat = !!this.wingBeat && now < this.wingBeat.end;
      const curKey = frog.anims.currentAnim ? frog.anims.currentAnim.key : null;
      const wingPlaying = curKey === wingKey && frog.anims.isPlaying;
      const useKey = (inBeat || wingPlaying) && ANIMS.has(wingKey) ? wingKey : swimKey;
      if (!frog.anims.currentAnim || frog.anims.currentAnim.key !== useKey || !frog.anims.isPlaying) {
        frog.play(useKey, true);
      }
      frog.anims.timeScale = 0.45;
      return;
    }
    // A leap's own frames, played once: the gather and the push, then the
    // extended airborne frame held for the rest of a long charged hop, so the
    // crouch never replays mid-air. A hop that was wound has already gathered,
    // so it starts at the push; a wound hop waiting to go holds the crouch, and
    // coming down holds the splayed land frame for the squash. A winged morph's
    // leap flares its wings: they open on the push, spread wide and beat while
    // it is in the air, and fold back as it lands.
    const hopPose = (n, elapsed = 0) => {
      if (frog.anims.isPlaying) frog.anims.stop();
      let frame = `${pre}frog-hop-${n}`;
      if (this.wingStyle && !this.accStyle) {
        if (n === 1) frame = `${pre}frog-hop-wing-1`;
        else if (n === 2) {
          const air = wingAirState(this.wingStyle, elapsed * 1000);
          frame = `${pre}frog-hop-wing-2${air === 'lift' ? 'a' : 'b'}`;
        } else if (n === 3) frame = `${pre}frog-hop-wing-3`;
      } else if (this.accStyle) {
        const base = this.wingStyle ? `${pre}frog-hop-wing-acc-` : `${pre}frog-hop-acc-`;
        if (n === 1) frame = `${base}1`;
        else if (n === 2) {
          const air = accAirState(this.accStyle, elapsed * 1000);
          frame = `${base}${air === 'flare' ? '2f' : air === 'left' ? '2a' : '2b'}`;
        } else if (n === 3) frame = `${base}3`;
      }
      frog.setTexture(this.textures.exists(frame) ? frame : this.frogKey());
    };
    if (this.hopTimer > 0) {
      const total = this.hopTotal || HOP_TIME;
      const elapsed = Math.max(0, total - this.hopTimer);
      const step = 1 / 12;
      if (this.hopWoundBy > 0) hopPose(elapsed < step ? 1 : 2, elapsed);
      else hopPose(elapsed < step ? 0 : elapsed < step * 2 ? 1 : 2, elapsed);
      return;
    }
    if (this.landSquash > 0) {
      hopPose(3);
      return;
    }
    if (this.hopWound > 0) {
      hopPose(0);
      return;
    }
    let key = swimming
      ? `${pre}frog-swim`
      : this.guarding
        ? `${pre}frog-guard`
        : moving
          ? `${pre}frog-walk`
          : null;
    if (swimming && this.accStyle && ANIMS.has(`${pre}frog-swim-acc`)) key = `${pre}frog-swim-acc`;
    // A beat of the wings plays over the crawl, the paddle or the guard as its
    // own single cycle of frames, with the legs keeping their own beat; when
    // that cycle ends the ordinary animation takes over again on the next step.
    let wingKey = null;
    if (key) {
      if (key === `${pre}frog-swim-acc`) {
        if (this.wingStyle && ANIMS.has(`${pre}frog-swim-wing-acc`)) wingKey = `${pre}frog-swim-wing-acc`;
      } else {
        wingKey = `${key}-wing`;
      }
    }
    const inBeat = !!this.wingBeat && now < this.wingBeat.end;
    const cur = frog.anims.currentAnim ? frog.anims.currentAnim.key : null;
    const wingPlaying = !!wingKey && cur === wingKey && frog.anims.isPlaying;
    const useKey = key && (inBeat || wingPlaying) && ANIMS.has(wingKey) ? wingKey : key;
    // The crawl and the paddle play at the pace the frog is moving, so its legs
    // keep up with the ground beneath it instead of treading at one set speed.
    if (key === `${pre}frog-walk`) frog.anims.timeScale = Phaser.Math.Clamp(sp / 185, 0.55, 1.15);
    else if (key === `${pre}frog-swim` || key === `${pre}frog-swim-acc`) {
      frog.anims.timeScale = Phaser.Math.Clamp(sp / 120, 0.55, 1.2);
    } else frog.anims.timeScale = 1;
    if (!useKey || !ANIMS.has(useKey)) {
      // At rest, or riding a log, it holds the still pose, closing its eyes for a
      // moment every few seconds from the blink frame baked with its frames. A
      // winged morph holds its wings at rest between beats, and its baked wing
      // frames while a beat is on it.
      if (frog.anims.isPlaying) frog.anims.stop();
      if (this.blinkUntil && now >= this.blinkUntil) this.blinkUntil = 0;
      if (!this.blinkUntil && now >= this.nextBlinkAt) {
        this.nextBlinkAt = now + Phaser.Math.Between(3000, 6000);
        if (this.textures.exists(`${pre}frog-blink`)) this.blinkUntil = now + BLINK_MS;
      }
      const wingState = wingStateAt(this.wingBeat, now);
      const wingFrame = wingState ? `${pre}frog-wing-${wingState}` : '';
      const accState = accStateAt(this.accBeat, now);
      const accFrame = accState ? `${pre}frog-acc-${accState}` : '';
      frog.setTexture(
        this.blinkUntil
          ? `${pre}frog-blink`
          : wingFrame && this.textures.exists(wingFrame)
            ? wingFrame
            : accFrame && this.textures.exists(accFrame)
              ? accFrame
              : this.frogKey()
      );
      return;
    }
    // A stopped animation keeps its key, so a frog that stopped must start it again.
    if (cur !== useKey || !frog.anims.isPlaying) frog.play(useKey, true);
    // A subtle sway of the body follows the crawl and the paddle: ±3° against
    // the four-frame beat, so the frog rocks with its stride and its stroke. It
    // is a tilt of the picture only; the way the frog is heading never changes.
    if (key === `${pre}frog-walk` || key === `${pre}frog-swim` || key === `${pre}frog-swim-acc`) {
      const frameKey = (frog.anims.currentFrame && frog.anims.currentFrame.textureKey) || frog.texture.key || '';
      const m = /frog-(?:walk|swim)(?:-(?:wing-acc|wing|acc))?-([0-3])$/.exec(frameKey);
      const beat = m ? swayBeat(Number(m[1])) : 0;
      frog.setRotation(this.facing + Math.PI / 2 + beat * SWAY_ANGLE);
    }
  }

  // Swimming into a log climbs the frog onto it — anywhere along its length, from
  // end to end — unless it has only just left that log, so a hop or a step off
  // never drops it straight back on.
  climbLog() {
    if (this.rideLog) return;
    if ((this.logGrabCool || 0) > 0) return;
    const frog = this.frog;
    // A lily pad is only ever climbed by a hop landing on it, so swimming onto
    // it passes beneath it instead.
    const log = this.logs.find((l) => {
      if (l.pad) return false;
      const dx = frog.x - l.sprite.x;
      const dy = frog.y - l.sprite.y;
      const cos = Math.cos(l.heading);
      const sin = Math.sin(l.heading);
      const along = dx * cos + dy * sin;
      const side = -dx * sin + dy * cos;
      return Math.abs(along) <= l.half + (l.grab || LOG_GRAB) && Math.abs(side) <= (l.reach || LOG_REACH);
    });
    if (!log) return;
    this.climbRide(log);
  }

  // Climbs the frog onto a ride: a log it swam into, or a lily pad its hop
  // landed on. It is set on the deck where it came on and held in the deck's
  // own edges, eased over a moment so nothing snaps.
  climbRide(log) {
    const frog = this.frog;
    const dx = frog.x - log.sprite.x;
    const dy = frog.y - log.sprite.y;
    const cos = Math.cos(log.heading);
    const sin = Math.sin(log.heading);
    this.rideLog = log;
    this.ride = Phaser.Math.Clamp(dx * cos + dy * sin, -log.half, log.half);
    this.rideSide = Phaser.Math.Clamp(-dx * sin + dy * cos, -log.side, log.side);
    this.rideVelA = 0;
    this.rideVelS = 0;
    this.rideFrom = { x: frog.x, y: frog.y };
    this.rideEase = 0;
    sfx.plip();
  }

  // Off the ride, keeping the frog exactly where it stood: used by a step or a
  // hop off an end, which drops it into the water beyond it. The ride is let go
  // for a moment so the frog cannot climb back on at once, and its slide ends.
  leaveLog() {
    if (this.rideLog) this.logGrabCool = 0.45;
    this.rideLog = null;
    this.ride = 0;
    this.rideSide = 0;
    this.rideVelA = 0;
    this.rideVelS = 0;
    this.rideEase = 1;
  }

  // On a ride the frog is carried along it, and can be pushed any way it likes:
  // it turns to face the way it is dragged, and walks along the deck. Its side
  // is held between the deck's edges, and only the ends lead into the water —
  // and only onto open water, never a bank or the stone. A hop on a ride leaps
  // along it the way it is pointed. On a slippery ride (the ice floe) its speed
  // carries for a moment after the push stops, so the frog slides on the deck.
  steerRide(dt) {
    const log = this.rideLog;
    const frog = this.frog;
    const cos = Math.cos(log.heading);
    const sin = Math.sin(log.heading);
    const leaping = this.hopTimer > 0;
    // Winding a hop, the frog holds its place on the deck as it does on the
    // ground, so it does not slide about while the leap is gathered.
    const m = leaping
      ? { x: Math.cos(this.hopDir), y: Math.sin(this.hopDir) }
      : this.hopWound > 0
        ? { x: 0, y: 0 }
        : intent.move;
    const along = m.x * cos + m.y * sin;
    const side = -m.x * sin + m.y * cos;
    // Turn to face the way pushed; with nothing pushed, the ride's own way. It
    // turns smoothly rather than snapping round, so a ride's sway is not fought.
    if (!leaping && !this.tongue && !this.aimHeld) {
      const want = m.x || m.y ? Math.atan2(m.y, m.x) : log.heading;
      let diff = want - this.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facing += Phaser.Math.Clamp(diff, -6 * dt, 6 * dt);
    }
    if (leaping) {
      // A hop leaps along the deck, never sliding on it.
      const step = log.step * (this.hopSpeed || HOP_SPEED) * dt;
      this.ride += along * step;
      this.rideSide = Phaser.Math.Clamp((this.rideSide || 0) + side * step, -log.side, log.side);
      this.rideVelA = along * log.step;
      this.rideVelS = side * log.step;
    } else {
      // The frog pushes the deck at its own step, and on a slippery ride its
      // motion carries for a moment after the push stops.
      const tau = 0.06 + 0.34 * (log.slip || 0);
      this.rideVelA =
        (this.rideVelA || 0) + (along * log.step - (this.rideVelA || 0)) * Math.min(1, dt / tau);
      this.rideVelS =
        (this.rideVelS || 0) + (side * log.step - (this.rideVelS || 0)) * Math.min(1, dt / tau);
      this.ride += this.rideVelA * dt;
      this.rideSide = Phaser.Math.Clamp((this.rideSide || 0) + this.rideVelS * dt, -log.side, log.side);
    }
    // Off the end of the ride: onto open water, never a bank or a wall. The end
    // is looked at a little beyond the deck, then further out if that is a bank,
    // so a ride drawn up to a narrow shore never holds the frog on its edge.
    if (Math.abs(this.ride) > log.half) {
      const dir = Math.sign(this.ride);
      let out = null;
      for (const beyond of [16, 32, 48]) {
        const ex = log.sprite.x + cos * dir * (log.half + beyond) - sin * this.rideSide;
        const ey = log.sprite.y + sin * dir * (log.half + beyond) + cos * this.rideSide;
        const dry =
          ex <= 0 || ex >= WORLD_W || ey <= 0 || ey >= WORLD_H ||
          !isWater(terrainAt(this.terrain, ex, ey)) ||
          (this.walls && this.wallAt(ex, ey));
        if (!dry) {
          out = { x: ex, y: ey };
          break;
        }
      }
      if (out) {
        this.leaveLog();
        frog.setPosition(out.x, out.y);
        frog.setVelocity(0, 0);
        return;
      }
      this.ride = dir * log.half;
    }
    // Eased onto the deck over a moment as the frog climbs on, with a small bob
    // and lean as the ride moves under it, so the frog moves with the ride.
    this.rideEase = Math.min(1, (this.rideEase || 1) + dt / 0.16);
    const ease = 1 - (1 - this.rideEase) * (1 - this.rideEase);
    const bob = log.bobAmp ? Math.sin(log.bobT) * log.bobAmp * 0.5 : 0;
    const lean = Math.sin(log.bobT * 0.8) * (log.rollAmp || 0) * 12;
    const tx = log.sprite.x + cos * (this.ride + bob) - sin * (this.rideSide + lean);
    const ty = log.sprite.y + sin * (this.ride + bob) + cos * (this.rideSide + lean);
    if (this.rideFrom && ease < 1) {
      frog.setPosition(
        this.rideFrom.x + (tx - this.rideFrom.x) * ease,
        this.rideFrom.y + (ty - this.rideFrom.y) * ease
      );
    } else {
      frog.setPosition(tx, ty);
    }
    frog.setRotation(this.facing + Math.PI / 2 + Math.sin(log.bobT * 0.8) * (log.rollAmp || 0) * 0.6);
    frog.setVelocity(0, 0);
  }

  update(time, delta) {
    const st = this.state;
    if (!this.ready) return;
    const dt = Math.min(delta / 1000, 0.05);
    // The universe card is raised on the first frame the camera has settled on
    // the frog, so it always stands at the middle of what is seen.
    if (this.cardPending) {
      const pending = this.cardPending;
      this.cardPending = null;
      this.showUniverseCard(pending.shift, pending.quiet);
    }
    // The card, the air and the sky of the place keep to the view while the
    // frog is running, paused between lives or gone.
    this.drawUniverseCard(dt);
    this.drawAir(time || this.time.now || 0);
    this.drawSky(time || this.time.now || 0);
    if (st.over || st.continuing) return;
    const frog = this.frog;
    // The run is timed while it lasts, for the summary at the end.
    st.runTime += dt;
    // A lit lure burns out after a while and has to be bought again.
    if (st.lureTime > 0) {
      st.lureTime -= dt;
      if (st.lureTime <= 0) this.lureOut();
    }

    // Under the water the frog is slower, a dim outline, and out of the sight of
    // everything in the swamp. Its breath drains while it is under. A frog on
    // top of a wall of the old ruins stands on the stone, not in the water
    // under it, so it does not dive while it walks on the wall.
    const diving = !this.rideLog && !this.wallWalk && intent.dive && isWater(terrainAt(this.terrain, frog.x, frog.y));
    // Going under is the challenge of diving counted where it happens.
    const wasDiving = st.diving;
    st.diving = diving;
    if (diving && !wasDiving) this.challengeDive();
    // Coming back up from a dive breaks the surface with a crisp splash ring.
    if (wasDiving && !diving && !this.rideLog && isWater(terrainAt(this.terrain, frog.x, frog.y))) {
      this.surfaceSplash(frog.x, frog.y);
    }
    if (diving) {
      st.breath = Math.max(0, st.breath - BREATH_DRAIN * dt);
      if (st.breath <= 0) this.damage(BREATH_HURT * dt);
    } else {
      st.breath = Math.min(100, st.breath + BREATH_REFILL * dt);
    }
    frog.setAlpha(diving ? 0.35 : 1);
    // Rings spread out from where the frog went under, now and then, so its
    // going under and coming up are seen on the surface.
    if (diving) {
      this.diveCool -= dt;
      if (this.diveCool <= 0) {
        this.diveCool = 0.75;
        this.diveRipple(frog.x, frog.y);
      }
    } else {
      this.diveCool = 0;
    }

    // The hop's own clock: while a loaded hop keeps the frog in the air over
    // the walls, the stone lets it pass, and on the frame it comes down it
    // lands: on the stone it is set on top of the wall and walks on it, and on
    // the ground it is back on the ground. A landing squash eases away over its
    // own moment.
    this.landSquash = Math.max(0, this.landSquash - dt);
    this.lungeTime = Math.max(0, this.lungeTime - dt);
    this.gulp = Math.max(0, this.gulp - dt);
    const wasAir = this.hopClearsWalls;
    const wasHop = this.hopTimer > 0;
    this.hopTimer -= dt;
    this.hopClearsWalls = this.hopTimer > 0 && this.hopOverWalls;
    if (wasAir && !this.hopClearsWalls) this.landHop();
    else if (wasHop && this.hopTimer <= 0) this.landPad();
    if (wasHop && this.hopTimer <= 0) this.landImpact();
    // A frog walking on top of a wall keeps to the stone until its body is
    // clear of it, and is stopped by the stone again from the moment it is.
    if (this.wallWalk && !this.onStone()) this.wallWalk = false;
    this.hopCool -= dt;
    this.tongueCool -= dt;

    // Letting the hop go leaps with whatever wind it has gathered. Held down, it
    // winds back while the frog is on the ground and off its cooldown, and hums
    // once it has been held past a moment, so a quick tap is still a quick hop.
    if (intent.hop) {
      intent.hop = false;
      const wound = this.hopWound;
      this.hopWound = 0;
      this.windingHop = false;
      this.hop(wound);
    }
    if (intent.hopCharge && this.hopTimer <= 0 && this.hopCool <= 0) {
      if (this.hopWound >= HOP_WAKE && !this.windingHop) {
        this.windingHop = true;
        haptic('charge');
        sfx.wind();
      }
      this.hopWound = Math.min(1, this.hopWound + dt / HOP_WIND);
      if (this.hopWound >= 1 && !this.hopFull) {
        this.hopFull = true;
        haptic('tick');
      }
      // Wound past the wall mark: the leap will clear a low stone wall, and
      // two little wooden clicks tell the thumb so.
      if (this.walls && this.hopWound >= HOP_WALL && !this.hopWallMarked) {
        this.hopWallMarked = true;
        haptic('tick');
        sfx.ready();
      }
    } else if (!intent.hopCharge) {
      this.hopWound = 0;
      this.windingHop = false;
      this.hopFull = false;
      this.hopWallMarked = false;
    }
    st.hopCharge = this.hopWound;
    // The crouch guard on land: holding the dive control crouches the frog and
    // guards it, but only while the meter is charging up. Filled, the guard is
    // spent and winds back down before it can be used again; let go early, it
    // ends and winds back down from where it was. A guard can only start with
    // the meter empty, and a hop carries the frog out of it.
    const onLand = isLand(terrainAt(this.terrain, frog.x, frog.y));
    const hold = intent.dive && !this.rideLog && this.hopTimer <= 0 && onLand;
    if (st.guardSpent) {
      st.guard = Math.max(0, st.guard - dt / GUARD_DOWN);
      this.guardRun = false;
      if (st.guard <= 0) st.guardSpent = false;
    } else if (this.guardRun) {
      if (hold) {
        st.guard = Math.min(1, st.guard + dt / GUARD_UP);
        if (st.guard >= 1) {
          // Filled: the guard stops protecting and winds back down.
          st.guardSpent = true;
          this.guardRun = false;
        }
      } else {
        // Let go, or carried off the land: the guard ends and winds down.
        this.guardRun = false;
        st.guard = Math.max(0, st.guard - dt / GUARD_DOWN);
      }
    } else {
      st.guard = Math.max(0, st.guard - dt / GUARD_DOWN);
      if (hold && st.guard <= 0) {
        // The meter is empty: a guard may start.
        st.guard = Math.min(1, dt / GUARD_UP);
        this.guardRun = true;
        sfx.crouch();
      }
    }
    this.guarding = this.guardRun;
    this.drawGuard(dt);
    this.drawHopWind();
    // Letting the lash go sends it out with whatever wind it has gathered. This
    // is read before the wind-up below, since the let-go drops the hold in the
    // same frame it fires.
    if (intent.fire) {
      intent.fire = false;
      const wound = this.charge;
      this.charge = 0;
      this.winding = false;
      this.woundFull = false;
      this.fireTongue(this.facing, wound);
      // A lash that was wound up is the wind-up lesson done.
      if (this.lesson === 2 && wound > 0.3) this.nextLesson();
    }
    // Held down, whether by the lash button or by a finger on the swamp itself,
    // the lash winds back, but only while the tongue is at rest and off its
    // cooldown. It hums once it has been held past a moment, so a quick tap is
    // still just a lash.
    const winding = intent.charge || this.aimHeld;
    if (winding && !this.tongue && this.tongueCool <= 0) {
      if (this.charge >= CHARGE_WAKE && !this.winding) {
        this.winding = true;
        haptic('charge');
        sfx.wind();
      }
      this.charge = Math.min(1, this.charge + dt / CHARGE_TIME);
      if (this.charge >= 1 && !this.woundFull) {
        this.woundFull = true;
        haptic('tick');
      }
    } else if (!winding) {
      this.charge = 0;
      this.winding = false;
      this.woundFull = false;
    }
    st.charge = this.charge;

    // The log grab cooldown runs down, so the frog can climb a log again.
    this.logGrabCool = Math.max(0, (this.logGrabCool || 0) - dt);

    this.updateLogs(dt);
    this.updateMosquitoClouds(dt);
    this.climbLog();
    if (this.rideLog) {
      // Riding a log, it is carried along and steps off at either end.
      this.steerRide(dt);
      this.challengeLog(dt);
    } else {
      const m = intent.move;
      let vx = m.x;
      let vy = m.y;
      // Walking and swimming go at the frog's own pace, bought up by Swift feet.
      // A hop keeps the 185 × SPEED pace it has always had, so its reach, its
      // cool-down and the Labyrinth's loaded wall-hop gate are all untouched.
      const hopping = this.hopTimer > 0;
      let speed = hopping
        ? 185 * SPEED[terrainAt(this.terrain, frog.x, frog.y)] * (this.hopSpeed || HOP_SPEED)
        : PLAYER_PACE[terrainAt(this.terrain, frog.x, frog.y)] * speedBoost(this.state.upgrades.swift || 0);
      if (diving) speed *= DIVE_SPEED;
      // Planted while it guards or winds a hop: the frog holds its ground and
      // does not walk, though letting the hop go still carries it out.
      if (this.guarding || this.hopWound > 0) {
        vx = 0;
        vy = 0;
      }
      if (hopping) {
        vx = Math.cos(this.hopDir);
        vy = Math.sin(this.hopDir);
      } else if ((vx || vy) && !this.tongue && !this.aimHeld) {
        // The frog is not turned while its tongue is out, nor while a finger on
        // the swamp is winding one up: the lash was sent out of its mouth in the
        // direction it was pointed at, and a body that turned under it would
        // leave the tongue hanging out of its flank. Walking again points it where
        // it is going, the moment the lash is home.
        this.facing = Math.atan2(vy, vx);
      }
      // A frog on the bullfrog's tongue is being reeled in: its own feet cannot
      // carry it away until the pull is over, and it is drawn toward the frog that
      // caught it.
      const pull = this.pulled();
      if (pull !== null) {
        frog.setVelocity(Math.cos(pull) * LASH_DRAG, Math.sin(pull) * LASH_DRAG);
        this.facing = pull;
      } else {
        frog.setVelocity(vx * speed, vy * speed);
      }
      frog.setRotation(this.facing + Math.PI / 2);
    }
    this.animateFrog();

    // The bullfrog's challenge is watched through the fight, not only at the
    // felling: a frog that sets foot on land has lost it.
    this.watchBossLand();

    this.updateTongue(dt);
    this.reactScenery(dt);
    this.collectGems(frog);
    // The rivals are gathered once, so a predator picking its nearest prey does
    // not have to search the whole swamp.
    const rivals = this.rivalList;
    rivals.length = 0;
    for (const c of this.creatures) {
      if (c.kind === 'rival' && !c.dead) rivals.push(c);
      if (c.tongueGfx) c.tongueGfx.clear();
    }
    for (const c of this.creatures) stepCreature(this, c, dt);

    // A later predator can kill an earlier creature. Compact only after the
    // whole step, preserving target order and avoiding a new array per frame.
    let live = 0;
    let herons = 0;
    let line = 0;
    const view = this.cameras.main.worldView;
    const left = view.x - 240;
    const right = view.right + 240;
    const top = view.y - 240;
    const bottom = view.bottom + 240;
    for (const c of this.creatures) {
      if (c.dead) continue;
      this.creatures[live++] = c;
      if (c.kind === 'heron') herons++;
      if (c.kind === 'duckling') c.index = line++;
      // Keep simulating every animal, including rivals competing for food.
      const s = c.sprite;
      const visible = c.grabbed || !view.width || (s.x >= left && s.x <= right && s.y >= top && s.y <= bottom);
      if (visible !== c.shown) {
        c.shown = visible;
        if (visible) {
          s.addToDisplayList();
          if (c.shade) c.shade.addToDisplayList();
        } else {
          s.removeFromDisplayList();
          if (c.shade) c.shade.removeFromDisplayList();
        }
        if (s.visible !== visible) s.setVisible(visible);
        if (c.shade && c.shade.visible !== visible) c.shade.setVisible(visible);
      }
    }
    this.creatures.length = live;
    this.respawnCreatures(dt);

    // A felled bullfrog comes back a minute later, somewhere new, and the frog
    // grows to match the level it starts. While the guided first run keeps the
    // predators away, nothing is brought back at all: the swamp is food only
    // until the lesson about them comes.
    const away = this.predatorsAway();
    if (away) {
      this.bossTimer = BOSS_RETURN;
      this.heronTimer = HERON_RETURN;
      this.duckReturn = DUCK_RETURN;
    }
    if (!this.boss && !away) {
      this.bossTimer -= dt;
      if (this.bossTimer <= 0) {
        if (this.placeBoss(true)) this.growFrog();
        else this.bossTimer = 5;
      }
    }

    // One lily at a time: it opens in the shallows now and then.
    if (!this.bloom) {
      this.bloomTimer -= dt;
      if (this.bloomTimer <= 0 && !this.spawnBloom()) this.bloomTimer = 5;
    }

    // Down to the last life, one golden lily opens somewhere in the water. The
    // frog is never told where it is: finding it is a search of the swamp.
    if ((this.registry.get('lives') ?? 3) <= 1) {
      if (!this.lifeLily) {
        this.lifeLilyT -= dt;
        if (this.lifeLilyT <= 0 && !this.spawnLifeLily()) this.lifeLilyT = 1;
      }
    } else if (this.lifeLily) {
      // Back to two lives, the golden lily closes and is gone.
      this.removeLifeLily();
    }

    // A felled duck comes back with a new line of ducklings.
    if (this.duck && this.duck.dead) {
      this.duck = null;
      this.duckReturn = DUCK_RETURN;
    }
    if (!this.duck && !away) {
      this.duckReturn -= dt;
      if (this.duckReturn <= 0) {
        if (spawnDuck(this)) line = DUCKLINGS;
        else this.duckReturn = 5;
      }
    }

    // A felled heron flies off, and another flies in somewhere else later.
    if (!away && herons < this.kindCount('heron', HERONS)) {
      this.heronTimer -= dt;
      if (this.heronTimer <= 0) {
        this.placeHeron();
        this.heronTimer = HERON_RETURN;
      }
    }

    // The duck's line closes up behind her as ducklings are taken, and new ones
    // trail in at the back every so often.
    if (this.duck && !this.duck.dead) {
      this.duckTimer -= dt;
      if (this.duckTimer <= 0 && line < DUCKLINGS) {
        this.duckTimer = 12;
        addDuckling(this);
      }
    }
    st.chainTime -= dt;
    if (st.chainTime <= 0) st.chain = 0;
    // A chain that lapses spoils the challenge of chaining.
    const goal = this.challenge;
    if (goal && (goal.key === 'chain' || goal.key === 'chain12' || goal.key === 'chain20' || goal.key === 'chain30') && goal.count > 0 && st.chainTime <= 0) {
      this.failChallenge();
    }

    st.phaseTime -= dt;
    if (st.phaseTime <= 0) this.togglePhase();
    this.nightShade.setAlpha(st.night * (this.universe.nightA || 0.45));
    // A place with its own twilight by day darkens a little even at noon, and
    // eases away as its night comes on.
    this.dayShade.setAlpha((1 - st.night) * (this.universe.dayA || 0));
    this.updateWeather(dt, frog);
    // The frogs of the swamp close in as the boss is met.
    this.updateBossNear();
    // The low-health warning is heard as the run goes on.
    this.updateHeartbeat(dt);
    // The guided first run is taught as the run goes, one lesson at a time.
    this.updateLesson(dt);
    // The swamp's own tips: a strategy fact said once, the first time it matters.
    this.updateTips(dt);
  }

  // The frogs close in as the boss is met: while the bullfrog is near the frog
  // a chorus is blended quietly under the swamp's own bed, full close in and
  // easing away as it is left behind or felled. The swamp's own bed plays on
  // under it throughout.
  updateBossNear() {
    const boss = this.boss;
    let near = Infinity;
    // Only a boss on screen is heard: its chorus never sounds from somewhere
    // the frog cannot see.
    if (boss && !boss.dead && this.onScreen(boss.sprite.x, boss.sprite.y, 0)) {
      near = Phaser.Math.Distance.Between(boss.sprite.x, boss.sprite.y, this.frog.x, this.frog.y);
    }
    loops.setBossNear(Phaser.Math.Clamp(1 - (near - BOSS_NEAR) / (BOSS_FAR - BOSS_NEAR), 0, 1));
  }

  // Under a quarter of the frog's health a low heartbeat is heard, so a run that
  // is nearly over is felt before it ends. It stops the moment the frog eats or
  // heals back above the quarter, and it never comes on while paused or over.
  updateHeartbeat(dt) {
    const st = this.state;
    if (st.over || st.paused || st.health <= 0 || st.health >= st.maxHealth * 0.25) {
      this.heartT = 0;
      return;
    }
    this.heartT -= dt;
    if (this.heartT <= 0) {
      this.heartT = 1.05;
      sfx.heartbeat();
    }
  }

  // The guided first run: each lesson waits until the player has done the thing
  // it teaches, or, for a hint with nothing to do, until it has been read, and
  // only then is the next one said. Moving, diving and the zone hint are read
  // here; the lash, the hop, the gems and the boss are read where they happen.
  updateLesson(dt) {
    if (this.lesson < 0) return;
    const m = intent.move;
    if (this.lesson === 0) {
      // Drag the pad, or hold a key, until the frog has clearly moved.
      if (m.x || m.y) this.lessonTime += dt;
      else this.lessonTime = 0;
      if (this.lessonTime > 0.4) this.nextLesson();
    } else if (this.lesson === 5) {
      // Under the surface, where nothing in the swamp can find the frog — or
      // crouched on land with the guard up. Either one is the dive lesson done.
      if (this.state.diving || this.guarding) this.nextLesson();
    } else if (this.lesson === PREDATOR_LESSON) {
      // Where the predators keep: there is nothing to do, so it is read for a
      // moment and then goes.
      this.lessonTime += dt;
      if (this.lessonTime > 3.2) this.nextLesson();
    }
  }

  // The lesson being taught is skipped: the next one is said at once, exactly as
  // if this one had been done, so nothing is reset and nothing is lost.
  skipLesson() {
    if (this.lesson < 0 || this.state.over || this.state.paused) return;
    this.nextLesson();
  }

  // Going back a lesson: the one before is said again at once, so a line that
  // went by too fast is read a second time. Nothing in the run is reset, and the
  // first lesson has none before it.
  previousLesson() {
    if (this.lesson <= 0 || this.state.over || this.state.paused) return;
    this.lesson -= 1;
    this.lessonTime = 0;
    sfx.tap();
    haptic('tick');
  }

  // The lesson is done: the next is said, and once the last is done the
  // lessons are never shown again. The run carries on as it was, with nothing
  // reset.
  nextLesson() {
    this.lesson += 1;
    this.lessonTime = 0;
    if (this.lesson >= LESSONS.length) {
      this.lesson = -1;
      enableTipsIfUnset();
      finishTutorial();
      // The swamp's own tips keep off the foot for a moment, so the goal said
      // when the lessons are done is read before a tip takes the card.
      this.tipNextAt = Math.max(this.tipNextAt, this.tipClock + 5);
      // The swamp's challenges run through the lessons too: the goal picked for
      // this swamp is kept, and it is said at the foot now the lessons are done.
      if (!this.challenge) this.newChallenge();
      else this.say(`Challenge: ${this.challenge.text}`, 6);
      const hud = this.scene.get('Hud');
      if (hud && hud.coachTip) hud.coachTip('Tutorial complete. Strategy tips can be turned on or off in the Pause menu.', 8);
      return;
    }
    sfx.tap();
    haptic('tick');
    // The gems lesson gives nothing of its own: every run starts with enough
    // gems for the first upgrade, so it is done in the pause screen at once, and
    // playing the lessons or skipping them starts the same pouch.
    // The predators of the swamp, and its boss, arrive with the lesson about
    // them, so the run goes on from a swamp of food to the swamp it really is.
    if (this.lesson === PREDATOR_LESSON) this.placePredators();
  }

  // The line the HUD says at the top of the screen, while a lesson is being
  // taught. It is empty once the guided first run is over.
  get lessonHint() {
    return this.lesson >= 0 ? LESSONS[this.lesson] || '' : '';
  }

  // The control the lesson being taught is about, for the gold ring the HUD
  // draws round it: the pad, the lash button, the hop arrows, the dive chevron
  // or the pause button. Empty when no lesson points at one.
  get lessonControl() {
    return this.lesson >= 0 ? LESSON_CONTROLS[this.lesson] || '' : '';
  }

  // A swamp tip, when its moment has come: after the opening line has had its
  // moment, never during a lesson, never in the Daily Swamp and never once the
  // run is paused or over. One card at a time, at least TIP_GAP seconds apart
  // and at most TIPS_PER_RUN in a run, and each said once per device.
  updateTips(dt) {
    this.tipClock += dt;
    if (this.daily || !this.ready || !tipsEnabled()) return;
    if (this.state.over || this.state.paused || this.lesson >= 0 || this.predatorsAway()) return;
    if (this.tipsShown >= TIPS_PER_RUN || this.tipClock < this.tipNextAt) return;
    if (this.tipClock < this.tipCheckAt) return;
    this.tipCheckAt = this.tipClock + 0.35;
    const hud = this.scene.get('Hud');
    if (!hud || !hud.coachTip || (hud.coachBusy && hud.coachBusy())) return;
    const tip = pickTip(this.tipContext());
    if (!tip) return;
    markTipSeen(tip.id);
    hud.coachTip(tip.text, 7);
    this.tipsShown += 1;
    this.tipNextAt = this.tipClock + TIP_GAP;
  }

  // What the tips are told about the swamp right now: where the frog is, what
  // it is doing and how near the things a tip speaks of are. Read only when a
  // tip is due, a few times a second at most.
  tipContext() {
    const fx = this.frog.x;
    const fy = this.frog.y;
    const near = {
      gator: Infinity,
      snake: Infinity,
      heron: Infinity,
      turtle: Infinity,
      log: Infinity,
      pad: Infinity,
      boss: Infinity,
      bloom: Infinity
    };
    for (const c of this.creatures) {
      if (c.dead) continue;
      const d = Phaser.Math.Distance.Between(c.sprite.x, c.sprite.y, fx, fy);
      if (c.kind === 'gator') near.gator = Math.min(near.gator, d);
      else if (c.kind === 'snake') near.snake = Math.min(near.snake, d);
      else if (c.kind === 'heron') near.heron = Math.min(near.heron, d);
      else if (c.kind === 'turtle') near.turtle = Math.min(near.turtle, d);
    }
    for (const l of this.logs) {
      const d = Phaser.Math.Distance.Between(l.sprite.x, l.sprite.y, fx, fy);
      if (l.pad) near.pad = Math.min(near.pad, d);
      else near.log = Math.min(near.log, d);
    }
    if (this.boss && !this.boss.dead) {
      near.boss = Phaser.Math.Distance.Between(this.boss.sprite.x, this.boss.sprite.y, fx, fy);
    }
    if (this.bloom) near.bloom = Phaser.Math.Distance.Between(this.bloom.x, this.bloom.y, fx, fy);
    return {
      inBush: !!this.state.inBush,
      inPad: !!this.state.inPad,
      diving: !!this.state.diving,
      riding: !!this.rideLog,
      ridingPad: !!(this.rideLog && this.rideLog.pad),
      night: (this.state.night || 0) > 0.5,
      chain: this.state.chain || 0,
      level: this.state.bossLevel || 1,
      near,
      wall: !!this.walls && this.nearWall({ x: fx, y: fy }, 120)
    };
  }

  // The guided first run turned on or off from the pause card, for this run and
  // every run after it. Turning it off stops the lesson at once and lets in the
  // swamp's predators and its challenge; turning it on teaches again from the
  // first lesson. The day's swamp is never taught, so its setting only waits
  // for the next run of the player's own.
  setTutorialNow(on) {
    setTutorial(on);
    if (this.daily) return;
    if (on) {
      if (this.lesson < 0) {
        this.lesson = 0;
        this.lessonTime = 0;
      }
      return;
    }
    if (this.lesson < 0) return;
    const away = this.predatorsAway();
    this.lesson = -1;
    this.lessonTime = 0;
    // The goal said now has the foot for a moment before a tip may take the card.
    this.tipNextAt = Math.max(this.tipNextAt, this.tipClock + 5);
    // The challenge of this swamp carries on through the lessons, and its goal is
    // said at the foot now the lesson card has gone.
    if (!this.challenge) this.newChallenge();
    else this.say(`Challenge: ${this.challenge.text}`, 6);
    if (away) this.placePredators();
  }

  // Weather changes on its own: a spell of rain sheets down for about a
  // minute, splashing on the water and darkening the ground, then clears. The
  // change eases over WEATHER_FADE_MS, and the mist follows state.rain.
  toggleWeather() {
    const st = this.state;
    const toRain = st.weather === 'clear';
    st.weather = toRain ? 'rain' : 'clear';
    // The rain lasts its own while in each place: a brief sleet in the tundra,
    // and a minute of rain in the swamp.
    const brief = this.universe.rainTime || 1;
    st.weatherTime = toRain
      ? Phaser.Math.Between(Math.round(55 * brief), Math.round(70 * brief))
      : Phaser.Math.Between(40, 70);
    // The frogs come out once the rain has passed, and quieten as it comes
    // back again.
    this.afterRainT = toRain ? 0 : AFTER_RAIN_TIME;
    this.tweens.add({
      targets: st,
      rain: toRain ? this.universe.rainAmt || 1 : 0,
      duration: WEATHER_FADE_MS,
      ease: 'Sine.easeInOut'
    });
  }

  updateWeather(dt, frog) {
    const st = this.state;
    st.weatherTime -= dt;
    if (st.weatherTime <= 0) this.toggleWeather();
    this.rainShade.setAlpha(st.rain * 0.28);
    // The rain is heard as a hiss that rises and falls with it.
    loops.setRain(st.rain);
    // A place that burns breathes a low warm pulse under the swamp's own bed,
    // with a quiet tick now and then as an ember pops on its ground.
    if (this.universe.warm) {
      loops.setWarm(1);
      this.emberTickT -= dt;
      if (this.emberTickT <= 0) {
        this.emberTickT = Phaser.Math.FloatBetween(2.5, 6);
        sfx.emberTick();
      }
      // The Ember Heart wakes every so often: the beat that starts the eruption
      // drawLandmark() plays out, heard as a low rumble over the basin and felt
      // in the view when the frog is close to the mountain.
      this.emberWakeT -= dt;
      if (this.emberWakeT <= 0 && this.markSpot) {
        this.emberWakeT = Phaser.Math.FloatBetween(16, 26);
        this.emberEruptAt = this.time.now;
        const away = Phaser.Math.Distance.Between(frog.x, frog.y, this.markSpot.x, this.markSpot.y);
        const near = Phaser.Math.Clamp(1 - away / 1500, 0, 1);
        sfx.eruption(near);
        if (near > 0.2) this.cameras.main.shake(300, 0.0012 + 0.0018 * near);
      }
    } else {
      loops.setWarm(0);
    }
    // A frozen place keeps a high, slow glass tone under the swamp's own bed,
    // so the cold is heard as a stillness and never as a sound of its own.
    loops.setCool(this.universe.cool ? 1 : 0);
    // A glowing forest keeps a soft shimmer under the swamp's own bed and
    // nothing over it: a calm light in the dark, never a chime.
    loops.setShimmer(this.universe.shimmer ? 1 : 0);
    // A spring garden breathes a warm, gentle wash under the swamp's own bed,
    // as calm and unbroken as the place itself, with no chimes over it.
    loops.setGentle(this.universe.gentle ? 1 : 0);
    // A sunken coast keeps its slow surf under the swamp's own bed, washing
    // in and drawing back over its own slow swell.
    loops.setSurf(this.universe.surf ? 1 : 0);
    // An open bayou keeps a low, slow hum under the swamp's own bed, with a
    // far-off frog calling out across the water now and then.
    if (this.universe.hum) {
      loops.setHum(1);
      this.croakT -= dt;
      if (this.croakT <= 0) {
        this.croakT = Phaser.Math.FloatBetween(9, 18);
        sfx.farCroak();
      }
    } else {
      loops.setHum(0);
    }
    // The old ruins keep a low, hollow wind under the swamp's own bed, with a
    // drop of coolant sounding through it now and then.
    if (this.universe.hollow) {
      loops.setHollow(1);
      this.dripT -= dt;
      if (this.dripT <= 0) {
        this.dripT = Phaser.Math.FloatBetween(7, 14);
        sfx.drip();
      }
    } else {
      loops.setHollow(0);
    }
    // The old ruins keep a low alien drone under the swamp's own bed, a slow
    // cold hum of the place's own, so Valles is heard as something old and
    // never as a sound of its own.
    loops.setDrone(this.universe.drone ? 1 : 0);
    // Once the rain has passed, the frogs that come out are blended in quietly
    // under the swamp's own bed, and fade away again as it wears off.
    if (this.afterRainT > 0) {
      this.afterRainT = Math.max(0, this.afterRainT - dt);
      loops.setAfterRain(Math.min(1, this.afterRainT / 6));
    } else {
      loops.setAfterRain(0);
    }

    // The drops fall down the view, over whatever the camera is showing. They are
    // laid out in the swamp itself, across the stretch of it the camera sees, so
    // the whole of the view is rained on however wide the panel is and however
    // closely the camera is zoomed in.
    this.rainGfx.clear();
    const view = this.cameras.main.worldView;
    if (st.rain > 0.05) {
      // The slant of a drop, in the swamp's own measure, so it looks the same at
      // any zoom.
      const tail = Phaser.Math.Clamp(view.height * 0.032, 8, 26);
      // The drops fall in the place's own weather: a warm ash-wash in the
      // caldera, and the swamp's pale rain everywhere else.
      this.rainGfx.lineStyle(1.5, this.universe.rain || 0xa8c8d8, 0.22 + 0.32 * st.rain);
      for (const d of this.drops) {
        d.y += dt * 1.6;
        if (d.y > 1) d.y -= 1;
        // A drop is a fraction of the view, so it stays on the screen whichever
        // way the camera is turned, and the whole view is rained on.
        const x = view.x + d.x * view.width;
        const y = view.y + d.y * view.height;
        this.rainGfx.lineBetween(x, y, x - tail * 0.28, y + tail);
      }
      // Drops splash rings where they land on the water around the frog.
      this.splashCool -= dt;
      if (this.splashCool <= 0) {
        this.splashCool = 0.06 / st.rain;
        this.dropSplash(frog);
      }
    }

    this.splashGfx.clear();
    this.splashes = this.splashes.filter((s) => {
      s.t += dt;
      if (s.t >= s.life) return false;
      const k = s.t / s.life;
      this.splashGfx.lineStyle(1.5, this.universe.splash || 0xcfe4ea, 1 - k);
      this.splashGfx.strokeEllipse(s.x, s.y, 10 + 44 * k, 4 + 18 * k);
      return true;
    });
  }

  // A drop lands on the water close to the frog and rings out from there.
  dropSplash(frog) {
    const x = frog.x + Phaser.Math.Between(-620, 620);
    const y = frog.y + Phaser.Math.Between(-420, 420);
    const t = terrainAt(this.terrain, x, y);
    if (t !== 'deep' && t !== 'shallow') return;
    this.splashes.push({ x, y, t: 0, life: Phaser.Math.FloatBetween(0.35, 0.6) });
  }

  // Day and night alternate. The change eases over FADE_MS: the shade, the
  // fireflies' glow and the gators' aggression all follow state.night, a value
  // tweened between 0 (day) and 1 (night).
  togglePhase() {
    const st = this.state;
    const toNight = st.phase === 'day';
    st.phase = toNight ? 'night' : 'day';
    st.phaseTime = PHASE_SECONDS;
    this.tweens.add({ targets: st, night: toNight ? 1 : 0, duration: FADE_MS, ease: 'Sine.easeInOut' });
    if (toNight) {
      this.spawnNightFireflies();
    } else {
      for (const c of this.creatures) if (c.night) fadeAway(this, c);
    }
    // The challenges of the night run from a nightfall to its dawn: one night
    // watched is counted at dawn, and a night without a bite is done there too.
    const goal = this.challenge;
    if (goal && (goal.key === 'night' || goal.key === 'nightClean' || goal.key === 'night2' || goal.key === 'night3')) {
      if (toNight) goal.night = true;
      else if (goal.night) this.challengeNight();
    }
  }

  spawnNightFireflies() {
    const n = this.kindCount('nightFirefly', NIGHT_FIREFLIES);
    for (let i = 0; i < n; i++) {
      const p = randomPoint(this.terrain, ALL_GROUND);
      if (!p) continue;
      const c = createCreature(this, 'firefly', p.x, p.y);
      c.night = true;
      this.creatures.push(c);
    }
  }

  // A hop is a quick leap of HOP_TIME in the direction the frog is holding, or
  // its facing if it is holding nothing. Wound up, it leaps further, faster and
  // for longer, and takes a moment longer before the next one. The longer hop
  // bought at the pause screen adds to every leap, wound or not.
  hop(wound = 0) {
    if (this.hopCool > 0 || this.hopTimer > 0 || this.state.over) return;
    // A hop breaks the bullfrog's grip at once (or loosens it with Deep grip),
    // so a frog caught on its tongue can jump free of the crush; every hop
    // begun is the challenge of hopping counted where it happens.
    if (this.boss && bossRelease(this)) this.challengeGrip();
    this.challengeHop();
    const m = intent.move;
    const up = this.state.upgrades.hop || 0;
    this.hopDir = m.x || m.y ? Math.atan2(m.y, m.x) : this.facing;
    this.facing = this.hopDir;
    this.hopTimer = HOP_TIME + HOP_CHARGE_TIME * wound + HOP_UP_TIME * up;
    this.hopTotal = this.hopTimer;
    this.hopWoundBy = wound;
    this.landSquash = 0;
    this.hopCool = HOP_COOL + HOP_CHARGE_COOL * wound;
    this.hopSpeed = HOP_SPEED + HOP_CHARGE_SPEED * wound + HOP_UP_SPEED * up;
    // A hop wound past the wall mark clears a low stone wall of the old ruins:
    // the frog flies over the stone and is drawn over every wall and tree.
    this.hopOverWalls = !!this.walls && wound >= HOP_WALL;
    this.hopClearsWalls = this.hopOverWalls;
    this.hopWallMarked = false;
    // A hop is the hop lesson done, and a wound one is the wind-up done; a
    // first hop that is wound does both at once.
    if (this.lesson === 3) this.nextLesson();
    if (this.lesson === 4 && wound > 0.3) this.nextLesson();
    sfx.hop();
    haptic(wound > 0.3 ? 'charge' : 'tick');
  }

  // Coming down off a leap: a frog that lands on the stone of a wall stays on
  // top of it and walks on the wall, drawn over the stone, until it steps off
  // it; it is never wedged in the stone, and the wall's body never throws it
  // off the wall it came down on. A frog that lands on the ground walks on the
  // ground as ever.
  landHop() {
    this.wallWalk = this.onStone();
    this.hopOverWalls = false;
    this.landPad();
  }

  // A hop that comes down on a lily pad climbs onto it, so the pad is ridden
  // slowly by the frog it caught, and a hop off it is a hop along its leaf.
  landPad() {
    if (this.wallWalk || this.rideLog) return;
    const pad = this.padRideNear(this.frog.x, this.frog.y);
    if (pad) this.climbRide(pad);
  }

  // The weight of coming down from a leap: a quick squash, and either a small
  // puff of dust on dry ground or a ring spreading on the water.
  landImpact() {
    this.landSquash = LAND_SQUASH_TIME;
    // A winged frog's wings fold back down with a last soft beat as it lands.
    if (this.wingStyle) {
      const now = this.time.now || 0;
      this.wingBeat = newWingBeat(this.wingStyle, now, true);
      this.nextWingAt = now + wingGap(this.wingStyle);
    }
    // The physical accessories give a single soft settle beat as the frog lands.
    if (this.accStyle) {
      const now = this.time.now || 0;
      this.accBeat = newAccBeat(this.accStyle, now, true);
      this.nextAccAt = now + accGap(this.accStyle);
    }
    const frog = this.frog;
    const wet = !this.wallWalk && (!!this.rideLog || isWater(terrainAt(this.terrain, frog.x, frog.y)));
    if (wet) this.wakes.push({ x: frog.x, y: frog.y, t: 0, ring: true });
    else this.landDust(frog.x, frog.y);
  }

  // A small puff of dust kicked up where the frog comes down on dry ground: a
  // few pale motes spreading out around its feet and fading in a moment.
  landDust(x, y) {
    const g = this.add.graphics().setDepth(worldDepth(y - 2));
    const puffs = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + Phaser.Math.FloatBetween(-0.3, 0.3);
      const r = Phaser.Math.FloatBetween(9, 17);
      puffs.push({
        x: x + Math.cos(a) * r * 0.25,
        y: y + Math.sin(a) * r * 0.25,
        dx: Math.cos(a),
        dy: Math.sin(a),
        r,
        size: Phaser.Math.FloatBetween(1.7, 2.7)
      });
    }
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 340,
      ease: 'Quad.easeOut',
      onUpdate: (tw) => {
        const k = tw.getValue();
        const a = 0.42 * (1 - k);
        g.clear();
        for (const p of puffs) {
          const d = p.r * k;
          const px = p.x + p.dx * d;
          const py = p.y + p.dy * d;
          const size = p.size * (1 - k * 0.55);
          g.fillStyle(0xdccfae, a * 0.35);
          g.fillCircle(px, py, size * 1.8);
          g.fillStyle(0xdccfae, a);
          g.fillCircle(px, py, size);
        }
      },
      onComplete: () => g.destroy()
    });
  }

  // The lash's lunge: the frog's picture snaps 2-3 pixels toward what it is
  // striking and springs back. The picture is slid by moving its display origin
  // and the body's offset by the same amount, so the physics circle, every
  // hitbox and the tongue's snout anchor stay exactly where they were.
  lungeShift() {
    const frog = this.frog;
    if (!frog || !frog.body || !this.frogOrigin || !this.frogBodyOffset) return;
    const t = this.lungeTime || 0;
    const px = lungeOffset(t);
    if (px === this.lungeDrawn) return;
    this.lungeDrawn = px;
    if (Math.abs(px) < 0.01) {
      this.lungeDrawn = 0;
      frog.setDisplayOrigin(this.frogOrigin.x, this.frogOrigin.y);
      frog.body.offset.x = this.frogBodyOffset.x;
      frog.body.offset.y = this.frogBodyOffset.y;
      return;
    }
    const sx = frog.scaleX || 1;
    const sy = frog.scaleY || 1;
    const rel = this.facing - frog.rotation;
    const dx = (-Math.cos(rel) * px) / sx;
    const dy = (-Math.sin(rel) * px) / sy;
    frog.setDisplayOrigin(this.frogOrigin.x + dx, this.frogOrigin.y + dy);
    frog.body.offset.x = this.frogBodyOffset.x + dx;
    frog.body.offset.y = this.frogBodyOffset.y + dy;
  }

  // The frog's soft shadow on the ground beneath it, a layer under both the frog
  // and its tongue, shrinking and fading while it is in the air and sized to the
  // frog at whatever level the run has reached.
  drawFrogShadow() {
    const g = this.shadowGfx;
    if (!g) return;
    g.clear();
    const frog = this.frog;
    let air = 0;
    if (this.hopTimer > 0) {
      const total = this.hopTotal || HOP_TIME;
      const p = Phaser.Math.Clamp(1 - this.hopTimer / total, 0, 1);
      air = Math.sin(Math.PI * p);
    }
    const unit = frogScale(this.state.bossLevel);
    const shrink = 1 - 0.38 * air;
    const rx = 11 * unit * shrink;
    const ry = 15.5 * unit * shrink;
    const vis = (frog.alpha === undefined ? 1 : frog.alpha) * (1 - 0.65 * air);
    const cx = frog.x;
    const cy = frog.y + unit * 2;
    const fwdX = Math.cos(this.facing);
    const fwdY = Math.sin(this.facing);
    const at = (f, side) => ({
      x: cx + (fwdX * f - fwdY * side) * unit,
      y: cy + (fwdY * f + fwdX * side) * unit
    });
    const blob = (w, l, alpha) => {
      const pts = [];
      for (let i = 0; i < 18; i++) {
        const ang = (i / 18) * Math.PI * 2;
        pts.push(at(Math.cos(ang) * l, Math.sin(ang) * w));
      }
      g.fillStyle(PAL.bgDeep, alpha);
      g.fillPoints(pts, true);
    };
    // The shadow stays down on the ground while the frog is drawn over
    // everything in its leap, so it never floats over the scenery in front.
    const ground = this.hopTimer > 0 || this.wallWalk ? worldDepth(frog.y) : frog.depth;
    g.setDepth(ground - 0.51);
    blob(rx * 1.14, ry * 1.14, 0.16 * vis);
    blob(rx * 0.82, ry * 0.82, 0.13 * vis);
  }

  // A gator follows the same rule as the frog: swimming fast under a lily pad it
  // goes beneath the leaf, hidden and dimmed, until it slows enough to come over
  // it. The pad is raised over a gator under it, and lowered again once it is
  // clear, so the gator reads as passing beneath the leaves.
  gatorPadState(c) {
    const speed = Math.hypot(c.vx || 0, c.vy || 0);
    const pad = this.padNear(c.sprite.x, c.sprite.y);
    if (!pad) {
      c.padUnder = false;
      c.padRef = null;
      return;
    }
    if (c.padUnder) c.padUnder = speed > GATOR_PAD_SLOW;
    else c.padUnder = speed >= GATOR_PAD_FAST;
    c.padRef = c.padUnder ? pad : null;
  }

  // The depth and dimming of a gator under a pad: the pad is drawn over it,
  // and the gator is dimmed like a frog in a bush until it comes clear.
  gatorPadDepth(c) {
    if (c.padUnder && c.padRef) {
      const padSprite = c.padRef.sprite || c.padRef;
      padSprite.setDepth((c.sprite.depth || worldDepth(c.sprite.y)) + 0.05);
      if (!c.padDim) {
        c.padDim = true;
        c.sprite.setAlpha(0.55);
      }
    } else if (c.padDim) {
      c.padDim = false;
      c.sprite.setAlpha(1);
    }
  }

  // The hop's wind-up at the frog's feet: a ring of dots that fills as it is
  // held, the same as the ring the on-screen hop button shows.
  drawHopWind() {
    const g = this.hopGfx;
    // At the frog's own feet, in the same band as the frog, so a plant in front of
    // it hides the ring rather than the ring showing through the leaves.
    g.setDepth(this.frog.depth - 0.01);
    g.clear();
    const k = this.hopWound || 0;
    if (k <= 0) return;
    const dots = 12;
    const lit = Math.round(k * dots);
    for (let i = 0; i < dots; i++) {
      const a = -Math.PI / 2 + (i / dots) * Math.PI * 2;
      const x = this.frog.x + Math.cos(a) * 30;
      const y = this.frog.y + Math.sin(a) * 30;
      const on = i < lit;
      // A hop wound past the wall mark lights from the sixth dot on in gold,
      // and the dots before it in the mint of a plain hop, so the load that
      // clears a wall is seen right at the frog's feet.
      const gold = !this.walls || (on && i >= 6 && k >= HOP_WALL);
      g.fillStyle(on ? (gold ? PAL.gold : PAL.mint) : PAL.mint, on ? 1 : 0.35);
      g.fillCircle(x, y, on ? 3.2 : 2.2);
    }
    // A glow gathering under the frog while the leap is wound.
    g.fillStyle(PAL.gold, 0.08 + 0.16 * k);
    g.fillCircle(this.frog.x, this.frog.y, 26 * k + 6);
  }

  // The crouch guard's ring at the frog's feet: short arcs round the frog, the
  // gold part running out clockwise from the top as the guard fills, so the
  // time it has left is seen right at the frog. A bite turned away pops a
  // bright ring and a few sparks from it.
  drawGuard(dt) {
    const g = this.guardGfx;
    g.setDepth(this.frog.depth - 0.01);
    g.clear();
    const frog = this.frog;
    const st = this.state;
    // The ring is the frog's own size, so it hugs a frog grown big as it hugs
    // the one the run began with.
    const r = 27 + 3 * (frog.scaleX || 0.5) * FROG_PLAY_SCALE;
    if (this.guarding) {
      const arcs = 16;
      const left = Math.max(0, 1 - st.guard);
      const lit = Math.ceil(left * arcs);
      for (let i = 0; i < arcs; i++) {
        const a0 = -Math.PI / 2 + (i / arcs) * Math.PI * 2;
        const a1 = -Math.PI / 2 + ((i + 0.7) / arcs) * Math.PI * 2;
        const on = i < lit;
        g.lineStyle(on ? 3 : 1.5, on ? PAL.gold : PAL.mint, on ? 0.9 : 0.35);
        g.lineBetween(
          frog.x + Math.cos(a0) * r,
          frog.y + Math.sin(a0) * r,
          frog.x + Math.cos(a1) * r,
          frog.y + Math.sin(a1) * r
        );
      }
      // A soft glow under the frog while the guard holds it.
      g.fillStyle(PAL.goldHi, 0.05 + 0.12 * left);
      g.fillCircle(frog.x, frog.y, r * 0.8);
    }
    if (this.guardPop) {
      const pop = this.guardPop;
      pop.t += dt;
      const k = pop.t / 0.28;
      if (k >= 1) {
        this.guardPop = null;
      } else {
        const a = 1 - k;
        // The bright ring thrown off by the hit, and a few sparks with it.
        g.lineStyle(3 * a + 1, PAL.goldHi, a);
        g.strokeCircle(pop.x, pop.y, r + 10 + 22 * k);
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + 0.35;
          const d0 = r + 12 + 26 * k;
          g.lineStyle(2.4, PAL.goldHi, a);
          g.lineBetween(
            pop.x + Math.cos(ang) * d0,
            pop.y + Math.sin(ang) * d0,
            pop.x + Math.cos(ang) * (d0 + 8 * a + 2),
            pop.y + Math.sin(ang) * (d0 + 8 * a + 2)
          );
        }
      }
    }
  }

  // Where the tongue leaves the frog: the front tip of its head, out from the
  // snout and never from the middle of its body, so the lash looks as though it
  // comes out of its mouth. The mouth follows the frog as it turns and grows, and
  // it is worked out from the same measure every frog's is, so no frog of any size
  // lashes from anywhere but its own mouth.
  mouth(angle) {
    const d = FROG_MOUTH * (this.frog.scaleY || 1) * FROG_PLAY_SCALE;
    return { x: this.frog.x + Math.cos(angle) * d, y: this.frog.y + Math.sin(angle) * d };
  }

  tongueTip(tg) {
    const m = this.mouth(tg.angle);
    return { x: m.x + Math.cos(tg.angle) * tg.len, y: m.y + Math.sin(tg.angle) * tg.len };
  }

  // The tongue grows with the upgrades bought at the pause screen.
  tongueRange() {
    return TONGUE_RANGE + 60 * this.state.upgrades.reach;
  }

  tongueBack() {
    return 700 * (1 + 0.4 * this.state.upgrades.return);
  }

  // The rings a frog leaves on the surface as it goes under: one after another,
  // spreading out over the water and fading as they go.
  diveRipple(x, y) {
    const g = this.add.graphics().setDepth(worldDepth(y + 6));
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 900,
      ease: 'Quad.easeOut',
      onUpdate: (tw) => {
        const k = tw.getValue();
        g.clear();
        g.lineStyle(2, 0xd8f0e8, 0.5 * (1 - k));
        g.strokeCircle(x, y, 6 + 26 * k);
        g.lineStyle(1.4, 0xd8f0e8, 0.3 * (1 - k));
        g.strokeCircle(x, y, 3 + 16 * k);
      },
      onComplete: () => g.destroy()
    });
  }

  // A crisp splash ring as the frog breaks back through the surface after a
  // dive: a bright ring snapping outward and gone in a moment, with one softer
  // ring trailing it over the water.
  surfaceSplash(x, y) {
    const g = this.add.graphics().setDepth(worldDepth(y + 6));
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 380,
      ease: 'Cubic.easeOut',
      onUpdate: (tw) => {
        const k = tw.getValue();
        const a = 1 - k;
        g.clear();
        g.lineStyle(3 * (1 - k * 0.4), 0xf2fffb, 0.9 * a);
        g.strokeCircle(x, y, 4 + 28 * k);
        g.lineStyle(1.6, 0xc8f2ea, 0.55 * a);
        g.strokeCircle(x, y, 2 + 15 * k);
      },
      onComplete: () => g.destroy()
    });
    this.wakes.push({ x, y, t: 0, ring: true });
  }

  grabRadius(c) {
    // A rival frog comes in three sizes, so its body is as big as its size.
    const r = c.kind === 'rival' ? c.def.r * (c.size || 1) : c.def.r;
    return r + 4 + 10 * this.state.upgrades.grab;
  }

  // Slain creatures leave gems where they fell, and the frog picks them up by
  // crawling over them, or with the tip of its tongue. Each is a cut stone shown
  // at its own size from a texture drawn at twice the detail, bobbing on the water
  // and catching the light as it turns, so it reads as something worth swimming to.
  dropGems(x, y, n) {
    for (let i = 0; i < n; i++) {
      const g = this.add
        .image(x + Phaser.Math.Between(-16, 16), y + Phaser.Math.Between(-16, 16), 'gem')
        .setDepth(8)
        .setDisplaySize(18, 18);
      this.tweens.add({
        targets: g,
        y: g.y - 7,
        duration: Phaser.Math.Between(700, 1100),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
      // The glint comes and goes slowly, out of step with the bob, so a handful of
      // gems left by one creature never sparkle together.
      this.tweens.add({
        targets: g,
        alpha: { from: 0.86, to: 1 },
        scaleX: { from: 0.47, to: 0.5 },
        scaleY: { from: 0.47, to: 0.5 },
        duration: Phaser.Math.Between(900, 1500),
        delay: Phaser.Math.Between(0, 600),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
      this.gemDrops.push(g);
    }
  }

  // A gem taken: a small gold sparkle where it lay and a ring running out over the
  // water, so the pickup is felt as well as counted.
  gemGlint(x, y) {
    const g = this.add.graphics().setDepth(worldDepth(y + 8));
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 420,
      ease: 'Quad.easeOut',
      onUpdate: (tw) => {
        const k = tw.getValue();
        const a = 1 - k;
        g.clear();
        g.lineStyle(2, PAL.goldHi, 0.75 * a);
        g.strokeCircle(x, y, 4 + 14 * k);
        // Four sparks thrown off the stone as it goes.
        for (let i = 0; i < 4; i++) {
          const ang = (i / 4) * Math.PI * 2 + 0.6;
          const d0 = 5 + 13 * k;
          g.lineStyle(1.8, PAL.goldHi, a);
          g.lineBetween(
            x + Math.cos(ang) * d0,
            y + Math.sin(ang) * d0,
            x + Math.cos(ang) * (d0 + 4 * a + 1),
            y + Math.sin(ang) * (d0 + 4 * a + 1)
          );
        }
      },
      onComplete: () => g.destroy()
    });
  }

  collectGems(frog) {
    this.gemDrops = this.gemDrops.filter((g) => {
      if (Phaser.Math.Distance.Between(g.x, g.y, frog.x, frog.y) > 30) return true;
      this.takeGem(g);
      return false;
    });
  }

  // A gem picked up, by the frog crawling over it or by the tip of its tongue.
  takeGem(g) {
    const st = this.state;
    st.gems += 1;
    st.gemsFound += 1;
    this.challengeGem();
    haptic('tick');
    sfx.gem();
    this.gemGlint(g.x, g.y);
    g.destroy();
  }

  // A glowing lily flower opens on a pad in the shallows, one at a time.
  spawnBloom() {
    const p = randomPoint(this.terrain, ['shallow'], { x: this.frog.x, y: this.frog.y, r: 300 });
    if (!p) return false;
    // It floats on the shallows at its own spot in the band, so the frog passes
    // over it from below and behind it from above.
    const sprite = this.add.image(p.x, p.y, 'bloom').setDepth(worldDepth(p.y + 8));
    this.tweens.add({
      targets: sprite,
      alpha: 0.55,
      scale: 1.15,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
    this.bloom = sprite;
    return true;
  }

  // Lashing the lily picks it, heals the frog, and another opens later.
  pickBloom(sprite) {
    this.bloom = null;
    this.bloomTimer = Phaser.Math.Between(BLOOM_RETURN[0], BLOOM_RETURN[1]);
    const gained = this.heal(BLOOM_HEAL);
    haptic('chime');
    sfx.chime();
    this.challengeBloom();
    if (gained >= 1) this.popText(sprite.x, sprite.y, `+${Math.round(gained)}`);
    // The picked flower closes and sinks out of sight.
    this.tweens.killTweensOf(sprite);
    this.tweens.add({
      targets: sprite,
      scale: 0.4,
      alpha: 0,
      duration: 260,
      onComplete: () => sprite.destroy()
    });
  }

  // Down to the last life, a golden lily opens somewhere in the water, one to
  // four screens from the frog's spot: out of sight, so it has to be searched
  // for. Nothing points the way to it, and it never shows on the minimap.
  spawnLifeLily() {
    const frog = this.frog;
    for (let i = 0; i < 240; i++) {
      const p = randomPoint(this.terrain, ['deep', 'shallow'], {
        x: frog.x,
        y: frog.y,
        r: LIFE_LILY_MIN
      });
      if (!p) continue;
      const d = Phaser.Math.Distance.Between(p.x, p.y, frog.x, frog.y);
      if (d > LIFE_LILY_MAX) continue;
      const sprite = this.add.image(p.x, p.y, 'life-lily').setDepth(worldDepth(p.y + 8));
      this.tweens.add({
        targets: sprite,
        scale: 1.16,
        alpha: 0.8,
        duration: 1000,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
      this.lifeLily = sprite;
      // Said once the swamp's own first line has gone, so it is not overwritten.
      this.time.delayedCall(500, () => {
        if (this.lifeLily === sprite) {
          this.say('On your last life: a golden lily is out in the water somewhere.');
        }
      });
      return true;
    }
    return false;
  }

  // Picking the golden lily gives a life back, so the frog holds two again. It
  // does not come back unless the frog is down to its last life again.
  pickLifeLily() {
    const sprite = this.lifeLily;
    if (!sprite) return;
    this.lifeLily = null;
    this.registry.set('lives', 2);
    this.state.lives = 2;
    this.heal(BLOOM_HEAL);
    haptic('chime');
    sfx.chime();
    this.popText(sprite.x, sprite.y, '+1 life');
    this.say('The golden lily: a life given back.', 4);
    this.tweens.killTweensOf(sprite);
    this.tweens.add({
      targets: sprite,
      scale: 0.3,
      alpha: 0,
      duration: 280,
      onComplete: () => sprite.destroy()
    });
  }

  // The golden lily closes and sinks, once there are two lives again.
  removeLifeLily() {
    const sprite = this.lifeLily;
    this.lifeLily = null;
    if (!sprite) return;
    this.tweens.killTweensOf(sprite);
    this.tweens.add({
      targets: sprite,
      scale: 0.3,
      alpha: 0,
      duration: 260,
      onComplete: () => sprite.destroy()
    });
  }

  // A line in the HUD's tip, for what has just happened in the swamp.
  say(text, seconds = 6) {
    const hud = this.scene.get('Hud');
    if (hud && hud.say) hud.say(text, seconds);
  }

  // A line flashed over the middle of the screen, for news the tip at the foot
  // cannot carry: the guided first run's lesson takes the tip over, so anything
  // said there while a lesson is being taught is never seen.
  flash(text, seconds) {
    const hud = this.scene.get('Hud');
    if (hud && hud.flash) hud.flash(text, seconds);
  }

  // The gems a reward saved for the next run, counted up in gold where the offer
  // stood, so the reward is seen being given rather than only said.
  flashGems(n) {
    const hud = this.scene.get('Hud');
    if (hud && hud.flashGems) hud.flashGems(n);
  }

  // The pause screen spends gems on the firefly lure. It is not a track of
  // levels but one light bought again and again at the same price: twelve gems
  // lights it for a minute, and buying it again while it burns adds another
  // minute, up to three minutes banked. When every track is bought out it is
  // still there to spend the run's gems on.
  buyLure() {
    const st = this.state;
    if (st.over || !st.paused) return;
    if (st.lureTime >= LURE_MAX_TIME) return;
    if (st.gems < LURE_COST) return;
    st.gems -= LURE_COST;
    st.lureTime = Math.min(LURE_MAX_TIME, st.lureTime + LURE_SECONDS);
    this.lureSprite.setVisible(true);
    haptic('charge');
    sfx.upgrade();
  }

  // The lure goes out: it no longer draws food, and the pause screen offers it again.
  lureOut() {
    this.state.lureTime = 0;
    this.lureSprite.setVisible(false);
  }

  // Where the lure floats, ahead of the frog, and how far it draws food from:
  // the same light however many times it has been lit.
  lureAt() {
    if (this.state.lureTime <= 0) return null;
    const ahead = 42;
    return {
      x: this.frog.x + Math.cos(this.facing) * ahead,
      y: this.frog.y + Math.sin(this.facing) * ahead,
      radius: LURE_RADIUS
    };
  }

  // The pause screen spends gems on one upgrade, if it has a level left and the
  // run can pay for it. Every track has its own number of levels, and its own
  // price for the next.
  buyUpgrade(key) {
    const st = this.state;
    if (st.over || !st.paused) return;
    const level = st.upgrades[key];
    if (level === undefined || level >= maxLevelOf(key)) return;
    const cost = upgradeCost(level, key);
    if (st.gems < cost) return;
    st.gems -= cost;
    st.upgrades[key] = level + 1;
    haptic('charge');
    sfx.upgrade();
    // An upgrade bought is the lesson about gems done.
    if (this.lesson === GEMS_LESSON) this.nextLesson();
  }

  // A lash let out with no wind is the quick flick it has always been. One let
  // out wound up reaches further and flies faster, and comes back more slowly.
  // The frog turns to face the lash as it goes, so the tongue leaves the snout
  // and the frog is looking at what it strikes.
  fireTongue(angle, wound = 0) {
    if (this.tongue || this.tongueCool > 0 || this.state.over) return;
    this.facing = angle;
    this.frog.setRotation(angle + Math.PI / 2);
    const power = 1 + CHARGE_REACH * wound;
    this.tongue = { angle, len: 0, phase: 'out', grab: null, power, wound };
    this.lungeTime = LUNGE_TIME;
    haptic('lash');
    sfx.lash(power);
  }

  updateTongue(dt) {
    // The tongue sits in the frog's own layer, a hair under the frog itself: the
    // snout's lip covers where it leaves the mouth, and the night darkens it
    // with the frog instead of leaving it bright over the shade.
    this.tongueGfx.setDepth(this.frog.depth - 0.5);
    const tg = this.tongue;
    if (!tg) {
      this.tongueGfx.clear();
      if (this.charge > 0) this.drawWinding();
      return;
    }
    if (tg.phase === 'out') {
      const range = this.tongueRange() * tg.power;
      // The lash is let out in small steps, so a wound lash flying fast cannot
      // pass straight through a creature between two frames. A wound lash flies
      // faster, from the same speed every frog's tongue goes out at.
      let travel = LASH_SPEED * tg.power * dt;
      while (travel > 0 && tg.phase === 'out') {
        const step = Math.min(travel, 12);
        travel -= step;
        const before = tg.len;
        tg.len = Math.min(range, tg.len + step);
        // A tongue stops at the stone of the old ruins: its first step into a
        // wall clips it at the wall's face with one soft knock, and it starts
        // back with nothing behind the stone taken. A frog on top of a wall
        // lashes over the stone it stands on.
        if (this.walls && !this.wallWalk) {
          const tip = this.tongueTip(tg);
          if (this.wallAt(tip.x, tip.y)) {
            tg.len = before;
            tg.phase = 'back';
            if (!tg.knocked) {
              tg.knocked = true;
              sfx.knock();
            }
            break;
          }
        }
        if (tg.len >= range) tg.phase = 'back';
        this.sweepTongue(tg);
      }
    } else {
      tg.len -= this.tongueBack() * dt;
      if (tg.len <= 0) {
        if (tg.grab) eatCreature(this, tg.grab);
        // A wound lash takes a moment longer before the next one.
        this.tongueCool = 0.25 + CHARGE_COOL * tg.wound;
        this.tongue = null;
        this.tongueGfx.clear();
        return;
      }
    }

    const tip = this.tongueTip(tg);
    if (tg.grab) tg.grab.sprite.setPosition(tip.x, tip.y);
    // Out of the snout and never the middle of the body: the same lash every frog
    // in the swamp lets out, drawn from the one shared helper, a little heavier
    // when it was wound up.
    this.tongueGfx.clear();
    drawLash(this.tongueGfx, this.mouth(tg.angle), tg.angle, tg.len, 1, tg.wound);
  }

  // What the tip of the lash takes as it goes out: the golden lily first, then
  // a lily in bloom, then, out in the open, every mosquito at its tip and the
  // first creature it can grab.
  sweepTongue(tg) {
    const tip = this.tongueTip(tg);
    const life =
      this.lifeLily &&
      Phaser.Math.Distance.Between(this.lifeLily.x, this.lifeLily.y, tip.x, tip.y) <= 30;
    if (life) {
      this.pickLifeLily();
      tg.phase = 'back';
      return;
    }
    const picked =
      this.bloom && Phaser.Math.Distance.Between(this.bloom.x, this.bloom.y, tip.x, tip.y) <= 26;
    if (picked) {
      this.pickBloom(this.bloom);
      tg.phase = 'back';
      return;
    }
    // A frog tucked into a bush or under the water cannot hurt anything with its
    // tongue: the lash still goes out, but it takes nothing.
    if (this.hidden()) return;
    // The tip of the tongue picks up any gem it sweeps over, so one left behind
    // can be gathered without crawling onto it.
    this.gemDrops = this.gemDrops.filter((g) => {
      if (Phaser.Math.Distance.Between(g.x, g.y, tip.x, tip.y) > 26) return true;
      this.takeGem(g);
      return false;
    });
    // A sweep of the tongue takes every mosquito at its tip at once, so a
    // thick swarm can give three or four in one lash.
    let swept = 0;
    for (const m of this.creatures) {
      if (m.kind !== 'mosquito' || m.dead) continue;
      if (Phaser.Math.Distance.Between(m.sprite.x, m.sprite.y, tip.x, tip.y) < 22) {
        eatCreature(this, m);
        swept += 1;
      }
    }
    // One shimmer for the whole mouthful, not one per mosquito.
    if (swept > 0) sfx.swarm();
    // A rival frog lashed by the frog is hit like any creature: it is wounded,
    // or the killing lash takes it.
    const hit = this.creatures.find(
      (c) =>
        !c.grabbed &&
        !c.dead &&
        !(c.kind === 'bullfrog' && (c.dodging || 0) > 0) &&
        Phaser.Math.Distance.Between(c.sprite.x, c.sprite.y, tip.x, tip.y) <= this.grabRadius(c)
    );
    if (hit) {
      // The bullfrog may slip the lash: it slides out of the tongue's line and
      // the lash runs on past it to its full reach, to come back empty. Slipping
      // it is the challenge of reading the fight done.
      if (hit.kind === 'bullfrog' && bossDodge(this, hit, tg.angle)) {
        this.challengeDodge();
        return;
      }
      tg.phase = 'back';
      // A lash landed in the bullfrog's open moment counts its extra hit, and
      // one let go fully wound that takes a creature is the wound-up lash done.
      // Both are read before the hit, so a felling cannot take the goal first.
      if (hit.kind === 'bullfrog' && (hit.open || 0) > 0) this.challengeOpen();
      if (tg.wound >= 1) this.challengeWound();
      const taken = tongueHit(this, hit, tg.wound);
      // A creature the lash felled is the challenge of beating it counted here
      // (the bullfrog's own felling decides its challenges where it happens).
      if (hit.dead && hit.kind !== 'bullfrog') this.challengeFelled(hit.kind);
      if (taken === 'grab') {
        hit.grabbed = true;
        tg.grab = hit;
      }
    }
  }

  // The lash gathered in the mouth: the tip of the tongue peeking out of the
  // snout and the arcs of the charge fanning out ahead of it, tightening and
  // brightening as the wind reaches full, with nothing drawn back over the
  // face. It is the same wind-up every frog's lash has, from the one shared
  // helper.
  drawWinding() {
    drawWinding(this.tongueGfx, this.mouth(this.facing), this.facing, this.charge);
  }

  // A finger on the swamp winds the lash up toward it: the frog turns to face
  // the spot that was touched straight away, and holding there gathers a long
  // lash that goes when the finger is lifted. A quick tap is the quick lash it
  // has always been. The band at the foot belongs to the controls, and the pause
  // and the sound to the HUD, so a touch there is theirs alone and never a lash.
  onTap(p) {
    const st = this.state;
    if (!this.ready || st.paused || st.over) return;
    // The right mouse button is the hop, never a lash: it neither turns the
    // frog toward the pointer nor sends the tongue out, so a right-click only
    // hops and a left-click only lashes.
    if (p.button === 2) return;
    // One finger aims a lash at a time: a second finger landing on the swamp
    // while one already holds a lash leaves that lash alone, so the other finger
    // is free to slide into a floating pad or press a button without stealing it.
    if (this.aimId !== null && this.aimId !== undefined && this.aimId !== p.id) return;
    const { width, height } = this.scale.gameSize;
    // The readings, the pause and sound buttons and the controls are laid out
    // inside the safe area, so the tap is answered inside it too, while the swamp
    // itself fills the whole screen.
    const box = safeBox(width, height);
    const x = p.x - box.x;
    const y = p.y - box.y;
    if (onPauseButton(x, y, box.w, box.h)) return;
    // A tap on the lesson's back or skip button is the HUD's alone, never a
    // lash, and a tap on a tip card puts it away in the same way.
    const hud = this.scene.get('Hud');
    if (hud && hud.onLessonBack && hud.onLessonBack(x, y)) return;
    if (hud && hud.onLessonSkip && hud.onLessonSkip(x, y)) return;
    if (hud && hud.onCoachCard && hud.onCoachCard(x, y)) return;
    // The view's buttons by the map are the HUD's alone, never a lash.
    if (hud && hud.onZoom && hud.onZoom(x, y)) return;
    const ui = uiScale(box.w, box.h);
    if (Math.hypot(x - (box.w - 82 * ui), y - 36 * ui) < 30 * ui) return;
    if (isTouch() && onControl(x, y, box.w, box.h)) return;
    this.aimId = p.id;
    this.aimHeld = true;
    this.aimAt(p);
  }

  // A finger still on the swamp keeps the lash pointed where it is held, so a
  // long lash can be aimed across the swamp while it gathers.
  onDrag(p) {
    if (p.id !== this.aimId) return;
    const st = this.state;
    if (!this.ready || st.paused || st.over) return;
    this.aimAt(p);
  }

  // Letting the finger go sends the lash out with whatever wind it gathered: a
  // quick tap is the quick lash it has always been.
  onRelease(p) {
    // The right mouse button is the hop, never a lash: letting it go never
    // ends a lash the left button is still holding.
    if (p.button === 2) return;
    if (p.id !== this.aimId) return;
    this.aimId = null;
    this.aimHeld = false;
    const st = this.state;
    if (!this.ready || st.paused || st.over) return;
    intent.fire = true;
  }

  // A touch that became the floating movement pad is no longer aiming a lash:
  // its aim is put away without firing, so letting the pad go never lashes.
  dropAim(id) {
    if (id !== undefined && this.aimId !== id) return;
    this.aimId = null;
    this.aimHeld = false;
  }

  // The frog is turned to face a spot on the screen. A touch arrives in the
  // page's own pixels, which is how the screens are laid out, while the camera
  // draws in the screen's own pixels, so it is taken into the camera at the
  // ratio between the two before it is turned into a point in the swamp.
  aimAt(p) {
    const { width } = this.scale.gameSize;
    const cam = this.cameras.main;
    const scale = cam.width / width;
    const at = cam.getWorldPoint(p.x * scale, p.y * scale);
    this.facing = Phaser.Math.Angle.Between(this.frog.x, this.frog.y, at.x, at.y);
    this.frog.setRotation(this.facing + Math.PI / 2);
  }

  // A bite or blow turned away by the crouch guard: the bright pop at the
  // frog, a mint flash, and the dull tunk of the hit on its guard. Nothing is
  // lost and the chain holds, so the bite never landed.
  deflect() {
    const st = this.state;
    if (st.over || st.continuing) return;
    this.guardPop = { t: 0, x: this.frog.x, y: this.frog.y };
    haptic('deflect');
    sfx.deflect();
    this.frog.setTint(0xb9ffd6);
    this.time.delayedCall(110, () => {
      if (this.frog.active) this.frog.clearTint();
    });
  }

  // Bites and stings: shake the view and flash the frog. A hit from a gator,
  // snake, heron, duck, a fighting rival frog or the bullfrog breaks the chain
  // at once.
  hurt(n) {
    const st = this.state;
    if (st.over || st.continuing) return;
    // A crouch guard turns the bite or blow away whole while it holds: nothing
    // is lost, the chain holds and the challenges of going unbitten hold. The
    // guard is damage only: a pull or a grip still holds the frog.
    if (this.guarding) {
      this.deflect();
      return;
    }
    st.chain = 0;
    st.chainTime = 0;
    // A bite spoils the challenge of eating flies unbitten, one of felling
    // gators unbitten, and one of getting through a night unbitten.
    const goal = this.challenge;
    if (goal && (goal.key === 'flies' || goal.key === 'gators3' || (goal.key === 'nightClean' && goal.night))) this.failChallenge();
    this.cameras.main.shake(140, 0.006);
    haptic('bite');
    sfx.bite();
    this.frog.setTint(0xff7070);
    this.time.delayedCall(120, () => {
      if (this.frog.active) this.frog.clearTint();
    });
    this.damage(n);
  }

  // Every hit the frog takes comes through here — a predator's bite, the
  // bullfrog's blows, the shockwave, the mosquitoes and its own breath running
  // out — and Iron hide takes a little off each of them: five per cent a level
  // of the hide, twenty-five at most.
  damage(n) {
    const st = this.state;
    if (st.over || st.continuing) return;
    const hide = Math.max(0, (st.upgrades && st.upgrades.hide) || 0);
    st.health = Math.max(0, st.health - n * (1 - HIDE_STEP * hide));
    if (st.health <= 0) this.die();
  }

  // A heal, given as a share of the frog's maximum health: the same mouthful
  // gives back the same slice of the bar however big the frog grows, and any
  // food heals all the way towards a full bar — there is no cap, and no share
  // is ever too small to count. Returns the health it gave back.
  heal(share) {
    const st = this.state;
    const before = st.health;
    st.health = Math.min(st.maxHealth, before + st.maxHealth * share);
    return st.health - before;
  }

  award(points, x, y) {
    this.state.score += points;
    this.popText(x, y, `+${points}`);
  }

  // A creature swallowed: each one swallowed within CHAIN_SECONDS of the last is
  // worth more, up to CHAIN_MAX times the points.
  swallow(points, x, y) {
    const st = this.state;
    this.gulp = GULP_TIME;
    st.chain = st.chainTime > 0 ? Math.min(CHAIN_MAX, st.chain + 1) : 1;
    st.chainTime = CHAIN_SECONDS;
    this.award(points * st.chain, x, y);
    // The first lash that takes a creature is the second lesson done.
    if (this.lesson === 1) this.nextLesson();
  }

  // A burst of gold sparks thrown out from the frog when the bullfrog is felled:
  // twelve motes flying out and sinking as they go, each fading as it falls, so
  // the fight is seen being won and not only heard.
  goldBurst(x, y) {
    const g = this.add.graphics().setDepth(70);
    const motes = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + (i % 2) * 0.26;
      const v = 110 + (i % 3) * 38;
      motes.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, r: 2.4 + (i % 3) * 0.9 });
    }
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 560,
      ease: 'Cubic.easeOut',
      onUpdate: (tw) => {
        const t = tw.getValue();
        const sec = t * 0.56;
        const a = 1 - t;
        g.clear();
        for (const m of motes) {
          const px = x + m.vx * sec;
          const py = y + m.vy * sec + 150 * sec * sec;
          g.fillStyle(PAL.gold, 0.18 * a);
          g.fillCircle(px, py, m.r * (2 + t));
          g.fillStyle(PAL.goldHi, 0.95 * a);
          g.fillCircle(px, py, m.r * (1 - t * 0.5));
        }
      },
      onComplete: () => g.destroy()
    });
  }

  popText(x, y, text) {
    // The pop-ups are pooled and used again rather than made and destroyed on
    // every bite: each is a small word canvas, and a chain can raise several
    // in a second.
    if (!this.popPool) this.popPool = [];
    let t = this.popPool.find((p) => !p.visible);
    if (!t && this.popPool.length < 8) {
      t = this.add
        .text(0, 0, '', {
          fontFamily: FONT,
          fontSize: '16px',
          fontStyle: '700',
          color: TEX.goldHi,
          stroke: TEX.bgDeep,
          strokeThickness: 3
        })
        .setOrigin(0.5)
        .setDepth(70)
        .setVisible(false);
      this.popPool.push(t);
    }
    if (!t) {
      this.popShift = ((this.popShift || 0) + 1) % this.popPool.length;
      t = this.popPool[this.popShift];
      this.tweens.killTweensOf(t);
    }
    t.setVisible(true).setAlpha(1).setPosition(x, y).setText(text);
    this.tweens.add({
      targets: t,
      y: y - 36,
      alpha: 0,
      duration: 700,
      onComplete: () => {
        this.tweens.killTweensOf(t);
        t.setVisible(false);
        t.setAlpha(1);
      }
    });
  }

  // The visible rectangle of the world, in the swamp's own coordinates: what
  // the camera is showing. The camera's own view is used when it has one, and
  // worked out from its scroll and zoom when it has not yet been drawn.
  viewRect() {
    const cam = this.cameras.main;
    const v = cam.worldView;
    if (v && v.width > 0 && v.height > 0) return { x: v.x, y: v.y, w: v.width, h: v.height };
    const z = cam.zoom || 1;
    return {
      x: cam.scrollX + (cam.width / 2) * (1 - 1 / z),
      y: cam.scrollY + (cam.height / 2) * (1 - 1 / z),
      w: cam.width / z,
      h: cam.height / z
    };
  }

  // Whether a spot in the swamp is inside what the camera is showing, with
  // `pad` world pixels of margin around the edge. The boss frog and its chorus
  // are only heard while it is in view, so no frog's voice ever comes out of an
  // empty stretch of swamp.
  onScreen(x, y, pad = 0) {
    const v = this.viewRect();
    return x >= v.x - pad && x <= v.x + v.w + pad && y >= v.y - pad && y <= v.y + v.h + pad;
  }

  // The universe card: the name and the tagline of the place the run was dealt,
  // held at the middle of the view in the swamp itself. A life spent shifts the
  // run to a new place, and that shift is shown whole: a dark veil rising and
  // falling across the view, three rings opening out from the middle in the
  // universe's own colours, and the card over them. A run start shows the card
  // on its own for a moment, with no veil and no rings, so the place is read
  // before the frog has gone a step.
  showUniverseCard(shift, quiet) {
    const u = this.universe;
    if (!u || (quiet && !shift)) return;
    this.closeUniverseCard();
    const mk = (size, color, stroke, words) =>
      this.add
        .text(0, 0, words, {
          fontFamily: FONT,
          fontSize: `${size}px`,
          fontStyle: '700',
          color,
          stroke,
          strokeThickness: stroke ? 5 : 0
        })
        .setOrigin(0.5)
        .setDepth(61);
    this.uniCard = {
      shift: !!shift,
      age: 0,
      g: this.add.graphics().setDepth(60),
      label: mk(13, TEX.gold, '', 'New Universe'),
      name: mk(34, TEX.ink, TEX.bgDeep, u.name),
      tagline: mk(14, TEX.ink2, '', u.tagline),
      rings: [u.accent || PAL.gold, u.accent2 || PAL.goldHi, u.water || PAL.mint],
      veil: u.bg ? parseInt(String(u.bg).slice(1), 16) : PAL.bgDeep,
      chime: false
    };
  }

  closeUniverseCard() {
    const c = this.uniCard;
    if (!c) return;
    this.uniCard = null;
    for (const part of [c.g, c.label, c.name, c.tagline]) part.destroy();
  }

  // The card is drawn on every frame at the middle of the view, so it stays
  // with the frog however the camera drifts or the panel changes shape. It
  // rises in a quarter of a second, holds a moment and fades in under two;
  // the shift carries the veil and the rings with it and the run start does not.
  drawUniverseCard(dt) {
    const c = this.uniCard;
    if (!c) return;
    c.age += dt;
    const view = this.viewRect();
    const cx = view.x + view.w / 2;
    const cy = view.y + view.h * 0.42;
    const s = view.h / 560;
    const rise = Phaser.Math.Clamp(c.age / 0.24, 0, 1);
    const fade = Phaser.Math.Clamp((c.age - 1.15) / 0.38, 0, 1);
    const a = (1 - Math.pow(1 - rise, 3)) * (1 - fade);
    c.label.setPosition(cx, cy - 34 * s).setScale(s).setAlpha(a);
    c.name.setPosition(cx, cy).setScale(s).setAlpha(a);
    c.tagline.setPosition(cx, cy + 36 * s).setScale(s).setAlpha(a);
    if (!c.chime) {
      c.chime = true;
      haptic('chime');
      sfx.chime();
    }
    const g = c.g;
    g.clear();
    if (c.shift) {
      const p = Phaser.Math.Clamp(c.age / 0.9, 0, 1);
      const e = 1 - Math.pow(1 - p, 3);
      const keep = 1 - fade;
      // The veil rises and falls away again as the shift passes.
      const veil = Math.sin(p * Math.PI);
      if (veil > 0.001) {
        g.fillStyle(c.veil, 0.94 * veil * keep);
        g.fillRect(view.x - 4, view.y - 4, view.w + 8, view.h + 8);
      }
      const span = Math.hypot(view.w, view.h) * 0.52;
      for (let i = 0; i < 3; i++) {
        const q = Phaser.Math.Clamp(e * 1.12 - i * 0.1, 0, 1);
        if (q >= 1 || q <= 0.001) continue;
        g.lineStyle(Math.max(1, 12 * (1 - q) * s), c.rings[i], 0.92 * (1 - q) * keep);
        g.strokeCircle(cx, cy, 26 * s + span * q);
      }
    }
    if (c.age > 1.6) this.closeUniverseCard();
  }

  // The air of the place drifting around the view: embers rising from the
  // caldera's ground, soft snow falling slowly across the tundra, glowing
  // spores bobbing up through the glade, red dust blowing across Valles, or
  // the low mist of the open bayou at dawn. Only a place with air of its own
  // has any, and every other place is left clear.
  drawAir(now) {
    const g = this.airGfx;
    if (!g) return;
    g.clear();
    const air = this.universe && this.universe.ambient;
    if (air !== 'ember' && air !== 'snow' && air !== 'spores' && air !== 'petals' && air !== 'foam' && air !== 'mist' && air !== 'dust') return;
    const view = this.viewRect();
    const t = (now || 0) / 1000;
    if (air === 'dust') {
      // The red dust of Valles blows across the basin: fine streaks of rust
      // and pale sand drifting on the wind, faster in the night's dark and
      // never thick enough to hide the frog.
      const night = this.state ? this.state.night || 0 : 0;
      const boost = 0.6 + 0.4 * night;
      for (let i = 0; i < 26; i++) {
        const lane = (((i * 0.6180339887) % 1) + 0.06 * Math.sin(t * 0.5 + i * 1.7) + 1) % 1;
        const drift = (t * (0.34 + (i % 4) * 0.09) + i * 0.23) % 1;
        const bob = Math.sin(t * (0.8 + (i % 5) * 0.2) + i * 2.3) * 0.03;
        const x = view.x + ((lane + drift + 1) % 1) * view.w;
        const y = view.y + ((0.1 + (i % 6) * 0.15 + bob + 1) % 1) * view.h;
        const a = Math.sin(drift * Math.PI) * (0.5 + 0.5 * Math.sin(t * 1.1 + i * 2.1)) * boost;
        const len = 8 + (i % 3) * 5;
        g.fillStyle(i % 3 === 0 ? 0xffc890 : 0xe09a6a, 0.14 * a);
        g.fillEllipse(x, y, len * 2.6, 3.6);
        g.fillStyle(i % 3 === 0 ? 0xfff0d0 : 0xf0b482, 0.3 * a);
        g.fillEllipse(x, y, len, 1.6);
      }
      // A few heavier grains of the red dust tumbling past on the wind.
      for (let i = 0; i < 16; i++) {
        const lane = (((i * 0.3819660113) % 1) + 0.05 * Math.sin(t * 0.7 + i * 2.3) + 1) % 1;
        const drift = (t * (0.48 + (i % 3) * 0.1) + i * 0.31) % 1;
        const x = view.x + ((lane + drift + 1) % 1) * view.w;
        const y = view.y + ((0.16 + (i % 4) * 0.21 + 0.04 * Math.cos(t * 0.9 + i * 1.3) + 1) % 1) * view.h;
        const a = Math.sin(drift * Math.PI) * boost;
        g.fillStyle(0xffe0b8, 0.5 * a);
        g.fillCircle(x, y, 1.4);
      }
      return;
    }
    if (air === 'mist') {
      // Mist lies low over the bayou water: soft, slow wisps drifting across
      // the view at the height the ground is seen, fading in and out as they
      // pass. By day the dawn sun breaks through it in a few low shafts.
      const night = this.state ? this.state.night || 0 : 0;
      for (let i = 0; i < 10; i++) {
        const lane = (((i * 0.6180339887) % 1) + 0.06 * Math.sin(t * 0.18 + i * 1.9) + 1) % 1;
        const drift = (t * (0.022 + (i % 3) * 0.008) + i * 0.17) % 1;
        const x = view.x + ((lane + drift) % 1) * view.w;
        const y = view.y + (0.42 + (i % 4) * 0.13 + 0.03 * Math.sin(t * 0.5 + i * 1.3)) * view.h;
        const a = Math.sin(drift * Math.PI) * (0.6 + 0.4 * Math.sin(t * 0.7 + i * 2.1));
        const w = 120 + (i % 3) * 46;
        const h = 22 + (i % 2) * 10;
        // Each wisp is laid in soft layers, widest and faintest first, so its
        // edge fades into the air instead of stopping at a hard oval.
        g.fillStyle(0xcfe2d0, 0.03 * a);
        g.fillEllipse(x, y, w * 1.9, h * 2.3);
        g.fillStyle(0xd8e8d6, 0.034 * a);
        g.fillEllipse(x - w * 0.03, y - 1, w * 1.3, h * 1.5);
        g.fillStyle(0xe8f2e4, 0.042 * a);
        g.fillEllipse(x - w * 0.08, y - 2, w * 0.85, h * 0.95);
        g.fillStyle(0xf4fbf0, 0.036 * a);
        g.fillEllipse(x - w * 0.16, y - h * 0.24, w * 0.42, h * 0.46);
      }
      // The morning sun finding its way down through the leaves: soft warm
      // dapples of it lying on the bayou, only while it is day. Each dapple is
      // set on the ground of the world and not on the view, so it stays where
      // it falls as the frog moves and is never stuck to the screen, and each
      // is a few soft washes, so no dapple has an edge.
      const day = 1 - night;
      if (day > 0.05) {
        const hash = (a, b) => {
          const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
          return v - Math.floor(v);
        };
        const CELL = 260;
        const c0 = Math.floor(view.x / CELL);
        const c1 = Math.floor((view.x + view.w) / CELL);
        const r0 = Math.floor(view.y / CELL);
        const r1 = Math.floor((view.y + view.h) / CELL);
        for (let r = r0; r <= r1; r++) {
          for (let c = c0; c <= c1; c++) {
            if (hash(c, r) > 0.55) continue;
            const x = (c + 0.2 + hash(c + 7.3, r) * 0.6) * CELL;
            const y = (r + 0.2 + hash(c, r + 4.1) * 0.6) * CELL;
            const w = 110 + hash(c + 2.7, r + 9.1) * 90;
            const a = day * (0.6 + 0.4 * Math.sin(t * 0.5 + hash(c, r + 1.3) * 6.283));
            for (const [k, wgt] of [[1.5, 0.3], [1, 0.5], [0.55, 0.7]]) {
              g.fillStyle(0xfff0c4, 0.035 * a * wgt);
              g.fillEllipse(x, y, w * k, w * k * 0.62);
            }
          }
        }
      }
      // Gold pollen drifting up off the water in the morning light.
      for (let i = 0; i < 14; i++) {
        const lane = (((i * 0.6180339887) % 1) + 0.07 * Math.sin(t * 0.5 + i * 1.3) + 1) % 1;
        const rise = (t * (0.05 + (i % 3) * 0.018) + i * 0.23) % 1;
        const bob = Math.sin(t * (0.9 + (i % 4) * 0.25) + i * 2.7) * 0.02;
        const x = view.x + ((lane + bob + 1) % 1) * view.w;
        const y = view.y + (1 - rise) * view.h;
        const a = Math.sin(rise * Math.PI) * (0.55 + 0.45 * Math.sin(t * 1.3 + i * 2.1));
        g.fillStyle(0xffe08a, 0.16 * a);
        g.fillCircle(x, y, 3.4);
        g.fillStyle(0xfff4c4, 0.85 * a);
        g.fillCircle(x, y, 1.1);
      }
      return;
    }
    if (air === 'spores') {
      // The glow of the glade grows a little brighter in its night, so the
      // spores shine out then and are still soft and dim by day.
      const night = this.state ? this.state.night || 0 : 0;
      const boost = 0.75 + 0.5 * night;
      for (let i = 0; i < 32; i++) {
        const lane = (((i * 0.6180339887) % 1) + 0.07 * Math.sin(t * 0.4 + i * 1.7) + 1) % 1;
        const rise = (t * (0.05 + (i % 4) * 0.016) + i * 0.31) % 1;
        const bob = Math.sin(t * (0.9 + (i % 5) * 0.22) + i * 2.3) * 0.03;
        const x = view.x + ((lane + bob + 1) % 1) * view.w;
        const y = view.y + (1 - rise) * view.h;
        const a = Math.sin(rise * Math.PI) * (0.55 + 0.45 * Math.sin(t * 1.4 + i * 2.1)) * boost;
        const col = [0x6ff0e8, 0x9fffc8, 0xff9fd8][i % 3];
        const r = 1.2 + (i % 3) * 0.5;
        g.fillStyle(col, 0.16 * a);
        g.fillCircle(x, y, r * 2.3);
        g.fillStyle(col, 0.8 * a);
        g.fillCircle(x, y, r * 0.65);
      }
      return;
    }
    if (air === 'petals') {
      // Pale blossom petals drift slowly down through the garden, tumbling as
      // they fall and fading in and out as they pass through the view.
      for (let i = 0; i < 24; i++) {
        const lane = (((i * 0.6180339887) % 1) + 0.06 * Math.sin(t * 0.4 + i * 1.7) + 1) % 1;
        const fall = (t * (0.04 + (i % 4) * 0.012) + i * 0.29) % 1;
        const x = view.x + ((lane + 0.18 * fall) % 1) * view.w;
        const y = view.y + fall * view.h;
        const a = Math.sin(fall * Math.PI) * (0.55 + 0.45 * Math.sin(t * 1.2 + i * 2.1));
        const rot = t * (0.6 + (i % 3) * 0.25) + i * 1.3;
        const rx = 2.4 + (i % 3) * 0.4;
        const ry = rx * 0.5;
        // The petal's corners are turned about its middle in the one set of
        // points kept for every petal, so no shape is made on every frame.
        const pts = PETAL_PTS;
        const cs = Math.cos(rot);
        const sn = Math.sin(rot);
        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * Math.PI * 2;
          const px = Math.cos(ang) * rx;
          const py = Math.sin(ang) * ry;
          pts[k].x = x + px * cs - py * sn;
          pts[k].y = y + px * sn + py * cs;
        }
        g.fillStyle(i % 2 ? 0xffd0e0 : 0xfff0f4, 0.6 * a);
        g.fillPoints(pts, true);
      }
      return;
    }
    if (air === 'foam') {
      // Soft sea foam drifts across the view on the evening wind: pale flecks
      // of foam, low and slow, fading in and out as they pass, with a few
      // wisps of dry sand blowing over them.
      for (let i = 0; i < 16; i++) {
        const lane = (((i * 0.6180339887) % 1) + 0.05 * Math.sin(t * 0.3 + i * 1.3) + 1) % 1;
        const drift = (t * (0.05 + (i % 3) * 0.014) + i * 0.19) % 1;
        const bob = Math.sin(t * (0.8 + (i % 4) * 0.2) + i * 2.3) * 0.03;
        const x = view.x + ((lane + drift) % 1) * view.w;
        const y = view.y + ((0.38 + (i % 5) * 0.13 + bob + 1) % 1) * view.h;
        const a = Math.sin(drift * Math.PI) * (0.55 + 0.45 * Math.sin(t * 1.1 + i * 2.1));
        const r = 2.4 + (i % 3) * 0.9;
        g.fillStyle(0xeaf8f2, 0.1 * a);
        g.fillCircle(x, y, r * 2.4);
        g.fillStyle(0xffffff, 0.5 * a);
        g.fillCircle(x, y, r * 0.7);
        g.fillCircle(x - r * 0.8, y - r * 0.5, r * 0.45);
      }
      // A few wisps of dry sand blowing low across the dunes.
      for (let i = 0; i < 8; i++) {
        const lane = (((i * 0.6180339887) % 1) + 0.06 * Math.sin(t * 0.4 + i * 2.1) + 1) % 1;
        const drift = (t * (0.09 + (i % 3) * 0.02) + i * 0.27) % 1;
        const x = view.x + ((lane + drift) % 1) * view.w;
        const y = view.y + ((0.18 + (i % 4) * 0.2 + 0.04 * Math.sin(t * 0.7 + i * 1.7) + 1) % 1) * view.h;
        const a = Math.sin(drift * Math.PI) * 0.6;
        const len = 16 + (i % 3) * 6;
        g.fillStyle(0xf2dca8, 0.14 * a);
        g.fillEllipse(x, y, len, 4.4);
        g.fillStyle(0xfff0c8, 0.26 * a);
        g.fillEllipse(x - len * 0.18, y - 1, len * 0.6, 2);
      }
      return;
    }
    if (air === 'ember') {
      for (let i = 0; i < 34; i++) {
        const lane = (((i * 0.6180339887) % 1) + 0.08 * Math.sin(t * 0.6 + i * 2.7) + 1) % 1;
        const rise = (t * (0.14 + (i % 4) * 0.05) + i * 0.37) % 1;
        const x = view.x + lane * view.w;
        const y = view.y + (1 - rise) * view.h;
        const a = Math.sin(rise * Math.PI);
        const r = 1.6 + (i % 3) * 0.7;
        g.fillStyle(0xff6a22, 0.18 * a);
        g.fillCircle(x, y, r * 2.1);
        g.fillStyle(0xffc66a, 0.85 * a);
        g.fillCircle(x, y, r * 0.65);
      }
      return;
    }
    // The snow falls slowly, drifting sideways as it comes down, each flake
    // soft and pale and fading in and out as it passes through the view.
    for (let i = 0; i < 44; i++) {
      const lane = (((i * 0.6180339887) % 1) + 0.05 * Math.sin(t * 0.5 + i * 1.9) + 1) % 1;
      const fall = (t * (0.045 + (i % 4) * 0.014) + i * 0.43) % 1;
      const x = view.x + ((lane + 0.12 * fall) % 1) * view.w;
      const y = view.y + fall * view.h;
      const a = Math.sin(fall * Math.PI) * (0.55 + 0.45 * Math.sin(t * 1.3 + i * 2.1));
      const r = 1.1 + (i % 3) * 0.5;
      g.fillStyle(0xdff4ff, 0.16 * a);
      g.fillCircle(x, y, r * 2.2);
      g.fillStyle(0xffffff, 0.8 * a);
      g.fillCircle(x, y, r * 0.6);
    }
  }

  // The night sky adds aurora, lanterns, stars, fireflies and landmark glows
  // for a few places, always behind the HUD and away from the frog. Every
  // other place keeps its plain night sky.
  drawSky(now) {
    const g = this.skyGfx;
    if (!g) return;
    // The sky is redrawn at about thirty frames a second rather than sixty:
    // its slow pulses look the same at either rate, and the ambient glows
    // do not need to be redrawn every frame.
    const at = now || 0;
    if (this.skyAt >= 0 && at - this.skyAt < 30) return;
    this.skyAt = at;
    g.clear();
    // The landmark's own life comes first, whatever the place and the hour: it
    // is the one thing that stands in this place, and it is never quite still.
    this.drawLandmark(g, at);
    const sky = this.universe && this.universe.sky;
    if (sky !== 'aurora' && sky !== 'lanterns' && sky !== 'moon' && sky !== 'fireflies' && sky !== 'mars') return;
    const night = this.state ? this.state.night || 0 : 0;
    if (night < 0.05) return;
    const view = this.viewRect();
    const t = at / 1000;
    // A lantern-lit garden: each stone lantern's window glows warm at night,
    // pulsing slowly and breathing a soft halo round it, so the garden is known
    // by its light and never left in the dark.
    if (sky === 'lanterns') {
      const spots = this.lanternSpots || [];
      for (let i = 0; i < spots.length; i++) {
        const p = spots[i];
        const pulse = 0.75 + 0.25 * Math.sin(t * 1.5 + i * 1.9);
        const k = night * pulse;
        g.fillStyle(0xffb04a, 0.16 * k);
        g.fillCircle(p.x, p.y - 22, 30);
        g.fillStyle(0xffd27a, 0.24 * k);
        g.fillCircle(p.x, p.y - 22, 15);
        g.fillStyle(0xfff2c4, 0.8 * k);
        g.fillCircle(p.x, p.y - 22, 4.5);
      }
      return;
    }
    // The sunken coast at night: a few quiet stars above the Broken Arch's
    // pearl, which glows where it lies.
    if (sky === 'moon') {
      // A few stars twinkling high over the view, sparse and quiet.
      for (let i = 0; i < 14; i++) {
        const sx = view.x + ((i * 0.6180339887) % 1) * view.w;
        const sy = view.y + ((i * 0.381966 + 0.03) % 0.36) * view.h;
        const tw = 0.5 + 0.5 * Math.sin(t * (1 + (i % 4) * 0.3) + i * 2.1);
        const a = night * (0.2 + 0.55 * tw);
        g.fillStyle(0xdfeeff, a * 0.3);
        g.fillCircle(sx, sy, 2.8);
        g.fillStyle(0xffffff, a);
        g.fillCircle(sx, sy, 0.9);
      }
      // The pearl of the Broken Arch and the other landmarks' own glows are
      // drawn by drawLandmark(), at every hour.
      return;
    }
    // An open bayou at night: fireflies drift over the water, each a small
    // pulsing glint, and the hollow of the Elder Cypress glows warm where it
    // stands. A firefly keeps clear of the frog, so none is ever taken for the
    // lure the frog carries.
    if (sky === 'fireflies') {
      const frog = this.frog;
      const hash = (a, b) => {
        const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
        return v - Math.floor(v);
      };
      for (let i = 0; i < 22; i++) {
        const bx = view.x + hash(i * 1.7, 0.4) * view.w;
        const by = view.y + (0.12 + hash(i * 2.3, 1.1) * 0.8) * view.h;
        const x = bx + Math.sin(t * (0.5 + (i % 4) * 0.17) + i * 1.9) * 34;
        const y = by + Math.cos(t * (0.4 + (i % 3) * 0.21) + i * 2.7) * 22;
        if (frog && Math.hypot(x - frog.x, y - frog.y) < 60) continue;
        const pulse = 0.5 + 0.5 * Math.sin(t * (1.4 + (i % 5) * 0.4) + i * 2.3);
        const a = night * (0.25 + 0.75 * pulse);
        const col = i % 3 === 0 ? 0xd8f28a : 0xfff0a0;
        g.fillStyle(col, 0.16 * a);
        g.fillCircle(x, y, 5.2);
        g.fillStyle(col, 0.55 * a);
        g.fillCircle(x, y, 2.2);
        g.fillStyle(0xffffe8, 0.9 * a);
        g.fillCircle(x - 0.3, y - 0.3, 0.9);
      }
      // The hollow of the Elder Cypress and the other landmarks' own glows are
      // drawn by drawLandmark(), at every hour.
      return;
    }
    // Valles at night: stars glint over the basin, the ancient spire's glyphs
    // glow in the coolant's cold light, and faint coolant glints drift in dust.
    if (sky === 'mars') {
      const hash = (a, b) => {
        const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
        return v - Math.floor(v);
      };
      // The stars, twinkling over the night's side of the sky.
      for (let i = 0; i < 34; i++) {
        const sx = view.x + ((i * 0.6180339887) % 1) * view.w;
        const sy = view.y + ((i * 0.381966 + 0.03) % 0.46) * view.h;
        const tw = 0.5 + 0.5 * Math.sin(t * (1 + (i % 5) * 0.27) + i * 2.3);
        const a = night * (0.2 + 0.6 * tw);
        g.fillStyle(0xdfe8ff, a * 0.3);
        g.fillCircle(sx, sy, 2.8);
        g.fillStyle(0xffffff, a);
        g.fillCircle(sx, sy, 0.9);
      }
      // The glyphs of the ancient spire and the other landmarks' own glows are
      // drawn by drawLandmark(), at every hour.
      // A few glints of the coolant caught in the dust over the basin.
      for (let i = 0; i < 12; i++) {
        const x = view.x + hash(i * 1.9, 0.7) * view.w;
        const y = view.y + (0.2 + hash(i * 2.7, 1.3) * 0.7) * view.h;
        const tw = 0.5 + 0.5 * Math.sin(t * (0.8 + (i % 4) * 0.3) + i * 2.3);
        const a = night * (0.12 + 0.5 * tw);
        g.fillStyle(0x6ff0e8, 0.2 * a);
        g.fillCircle(x, y, 3);
        g.fillStyle(0xd8fffc, 0.8 * a);
        g.fillCircle(x, y, 1);
      }
      return;
    }
    const top = view.y + view.h * 0.05;
    const band = view.h * 0.19;
    for (let b = 0; b < 3; b++) {
      const col = [0x6cf0b0, 0x6fd8ff, 0xb48cff][b];
      const phase = t * (0.18 + b * 0.05) + b * 1.7;
      for (let i = 0; i <= 20; i++) {
        const u = i / 20;
        const x = view.x + u * view.w;
        const wave = Math.sin(u * Math.PI * 2.2 + phase) * 0.5 + 0.5;
        const y = top + (b * 0.3 + wave * 0.55) * band;
        const a = night * Math.sin(u * Math.PI) * (0.06 + 0.04 * wave);
        g.fillStyle(col, a);
        g.fillCircle(x, y, band * 0.42);
        g.fillStyle(col, a * 1.4);
        g.fillCircle(x, y, band * 0.2);
      }
    }
    // Stars glinting high above the snow, each twinkling on its own.
    for (let i = 0; i < 26; i++) {
      const sx = view.x + ((i * 0.6180339887) % 1) * view.w;
      const sy = view.y + ((i * 0.381966 + 0.05) % 0.42) * view.h;
      const tw = 0.5 + 0.5 * Math.sin(t * (1.1 + (i % 5) * 0.3) + i * 2.3);
      const a = night * (0.25 + 0.6 * tw);
      g.fillStyle(0xdff4ff, a * 0.25);
      g.fillCircle(sx, sy, 3.2);
      g.fillStyle(0xffffff, a);
      g.fillCircle(sx, sy, 1.1);
    }
    // The Glass Fall's sparkle and the other landmarks' own glows are drawn by
    // drawLandmark(), at every hour.
  }

  // The landmark's own life: every place's one great thing carries a slow motion
  // of its own — a light breathing, embers or motes drifting off it, a sparkle
  // caught in the ice — and it stirs brighter as the frog comes near, so it is
  // never a picture set down on the ground but something alive in the swamp. It
  // is drawn over the shaded scene, so its light is never dimmed, and only while
  // it is near the view.
  drawLandmark(g, at) {
    const m = this.markSpot;
    if (!m) return;
    const view = this.viewRect();
    if (m.x < view.x - 160 || m.x > view.x + view.w + 160 || m.y > view.y + view.h + 90 || m.y < view.y - 240) return;
    const t = at / 1000;
    const night = this.state ? this.state.night || 0 : 0;
    const key = this.universe && this.universe.landmark;
    // How near the frog is: the closer it comes, the brighter the place's own
    // light answers.
    const frog = this.frog;
    const near = frog
      ? Phaser.Math.Clamp(1 - Phaser.Math.Distance.Between(frog.x, frog.y, m.x, m.y - 60) / 460, 0, 1)
      : 0;
    const wake = 0.72 + 0.28 * near;
    // The Open Bog's Elder Cypress: the hollow in its trunk glowing warm with
    // fireflies turning slowly round its crown.
    if (key === 'elder-cypress') {
      const pulse = 0.75 + 0.25 * Math.sin(t * 1.3 + 0.9);
      const k = (0.4 + 0.6 * night) * pulse * wake;
      g.fillStyle(0xffd88a, 0.14 * k);
      g.fillCircle(m.x - 3, m.y - 35, 26);
      g.fillStyle(0xffe4a8, 0.26 * k);
      g.fillCircle(m.x - 3, m.y - 35, 13);
      g.fillStyle(0xfff4cc, 0.85 * k);
      g.fillCircle(m.x - 3, m.y - 35, 4.2);
      for (let i = 0; i < 5; i++) {
        const a = t * (0.22 + i * 0.045) + i * 1.7;
        const x = m.x + Math.cos(a) * (34 + i * 6);
        const y = m.y - 62 + Math.sin(a * 0.8 + i) * 22;
        const tw = 0.5 + 0.5 * Math.sin(t * (1.5 + i * 0.3) + i * 2.1);
        const al = (0.35 + 0.65 * night) * tw * wake;
        g.fillStyle(0xffe08a, 0.2 * al);
        g.fillCircle(x, y, 5);
        g.fillStyle(0xfff6cc, 0.9 * al);
        g.fillCircle(x, y, 1.3);
      }
      return;
    }
    // Valles Ruins' ancient spire: its glyphs breathing in the coolant's cold
    // light, a pulse of that light running up its face and a few motes peeling
    // off it into the dust.
    if (key === 'ruin-spire') {
      const pulse = 0.75 + 0.25 * Math.sin(t * 1.2 + 0.5);
      const k = (0.4 + 0.6 * night) * pulse * wake;
      g.fillStyle(0x6ff0e8, 0.14 * k);
      g.fillCircle(m.x, m.y - 78, 30);
      g.fillStyle(0xa8f6f0, 0.24 * k);
      g.fillCircle(m.x, m.y - 78, 15);
      g.fillStyle(0xd8fffc, 0.85 * k);
      g.fillCircle(m.x, m.y - 78, 4.4);
      for (let i = 0; i < 4; i++) {
        g.lineStyle(2.2, 0xb8fffa, 0.8 * k);
        g.lineBetween(m.x, m.y - 123 + i * 25.5, m.x, m.y - 123 + i * 25.5 + 15);
      }
      const rise = (t * 0.26) % 1;
      const ry = m.y - 18 - rise * 118;
      const ra = Math.sin(rise * Math.PI) * wake;
      g.fillStyle(0x6ff0e8, 0.2 * ra);
      g.fillCircle(m.x, ry, 10);
      g.fillStyle(0xe8fffc, 0.8 * ra);
      g.fillCircle(m.x, ry, 2.6);
      for (let i = 0; i < 4; i++) {
        const p = (t * 0.13 + i * 0.27) % 1;
        const side = i % 2 ? 1 : -1;
        const x = m.x + side * (16 + p * 22);
        const y = m.y - 40 - p * 70;
        const a = Math.sin(p * Math.PI) * (0.35 + 0.65 * night) * wake;
        g.fillStyle(0x6ff0e8, 0.2 * a);
        g.fillCircle(x, y, 4);
        g.fillStyle(0xd8fffc, 0.8 * a);
        g.fillCircle(x, y, 1.1);
      }
      return;
    }
    // Cinder Caldera's Ember Heart: the vent breathing and embers lifting out of
    // it on the warm air, and now and then the mountain waking into a full
    // eruption — a fountain of fire thrown into the sky, a pressure ring running
    // out along the ground and embers falling back over the basin. All of it is
    // for the sake of the place: it never harms the frog or anything else.
    if (key === 'ember-heart') {
      const pulse = 0.7 + 0.3 * Math.sin(t * 1.6);
      const vx = m.x - 6;
      const vy = m.y - 96;
      const k = pulse * wake;
      g.fillStyle(0xff8a3c, 0.09 * k);
      g.fillCircle(vx, vy, 30);
      g.fillStyle(0xffb04a, 0.15 * k);
      g.fillCircle(vx, vy, 16);
      for (let i = 0; i < 7; i++) {
        const p = (t * (0.13 + (i % 3) * 0.03) + i * 0.19) % 1;
        const x = vx + Math.sin(p * 5 + i * 2.1) * (6 + p * 16);
        const y = vy - 8 - p * 74;
        const a = Math.sin(p * Math.PI) * wake;
        g.fillStyle(0xff6a22, 0.22 * a);
        g.fillCircle(x, y, 4.6);
        g.fillStyle(0xffd27a, 0.9 * a);
        g.fillCircle(x, y, 1.4);
      }
      // Its eruption, from the beat updateWeather() keeps.
      const age = (at - (this.emberEruptAt || 0)) / 1000;
      if (this.emberEruptAt > 0 && age >= 0 && age < 4.4) {
        const up = Math.min(1, age / 0.3);
        const fall = age < 2.2 ? 1 : Math.max(0, 1 - (age - 2.2) / 2.2);
        const blast = up * fall * wake;
        // Its light on the sky, and the flash of the first burst.
        const flash = age < 0.34 ? 1 - age / 0.34 : 0;
        g.fillStyle(0xff6a22, 0.08 * blast + 0.16 * flash * wake);
        g.fillCircle(vx, vy - 46, 70 + 26 * flash);
        g.fillStyle(0xffb04a, 0.1 * blast + 0.2 * flash * wake);
        g.fillCircle(vx, vy - 84, 44);
        // The fountain: a column of fire standing out of the vent, spreading
        // into a crown of flame as it climbs.
        const H = 150 * up * (0.6 + 0.4 * fall);
        for (let i = 0; i < 8; i++) {
          const f = i / 7;
          const yy = vy - H * f;
          const w = 12 + 36 * f * f;
          g.fillStyle(0xff5a1a, 0.34 * blast);
          g.fillEllipse(vx, yy, w * 1.9, w * 1.5);
          g.fillStyle(0xffa83c, 0.72 * blast);
          g.fillEllipse(vx, yy, w * 1.05, w * 0.85);
          g.fillStyle(0xfff3c8, 0.95 * blast);
          g.fillEllipse(vx - w * 0.1, yy, w * 0.48, w * 0.36);
        }
        // Lava lobbed out of the vent, falling back along its arcs.
        for (let i = 0; i < 14; i++) {
          const tt = age - (i % 7) * 0.075;
          if (tt < 0 || tt > 2.4) continue;
          const dir = ((i * 37) % 11) / 11 - 0.5;
          const x = vx + dir * 150 * tt + Math.sin(tt * 5 + i) * 6;
          const y = vy - (220 + (i % 5) * 32) * tt + 150 * tt * tt;
          if (y > vy + 96) continue;
          const life = Math.max(0, 1 - tt / 2.4) * wake;
          g.fillStyle(0xff6a22, 0.4 * life);
          g.fillCircle(x, y, 7.4);
          g.fillStyle(0xffe08a, 1 * life);
          g.fillCircle(x, y, 3);
        }
        // The pressure ring running out along the ground from its foot.
        if (age < 0.8) {
          const q = age / 0.8;
          g.lineStyle(3, 0xffd27a, 0.5 * (1 - q) * wake);
          g.strokeCircle(m.x, m.y, 18 + 96 * q);
        }
        // Embers drifting down over the basin as the burst dies away.
        if (age > 1.6) {
          for (let i = 0; i < 8; i++) {
            const p = (t * 0.3 + i * 0.13) % 1;
            const x = m.x + ((i * 53) % 90) - 45 + Math.sin(p * 6 + i) * 6;
            const y = vy - 6 + p * 96;
            const a = Math.sin(p * Math.PI) * 0.8 * wake;
            g.fillStyle(0xffb04a, 0.22 * a);
            g.fillCircle(x, y, 4);
            g.fillStyle(0xfff0c0, 0.85 * a);
            g.fillCircle(x, y, 1.3);
          }
        }
      }
      return;
    }
    // Icebloom Tundra's Glass Fall: glints caught in its ice fading in and out,
    // a cold shimmer breathing round it, and ice dust drifting down off its lip.
    if (key === 'glass-fall') {
      const k = (0.6 + 0.4 * night) * wake;
      const pulse = 0.6 + 0.4 * Math.sin(t * 1.0 + 0.4);
      g.fillStyle(0xbfe8ff, 0.08 * pulse * k);
      g.fillCircle(m.x, m.y - 66, 56);
      for (let i = 0; i < 5; i++) {
        const a = 0.5 + 0.5 * Math.sin(t * 1.1 + i * 2.4);
        const px = m.x + Math.cos(i * 1.9) * (8 + i * 4);
        const py = m.y - 60 + Math.sin(i * 1.3) * 22;
        g.fillStyle(0xbfe8ff, 0.25 * a * k);
        g.fillCircle(px, py, 3.4);
        g.fillStyle(0xffffff, 0.95 * a * k);
        g.fillCircle(px, py, 1.1);
      }
      for (let i = 0; i < 5; i++) {
        const p = (t * (0.09 + (i % 3) * 0.025) + i * 0.23) % 1;
        const x = m.x + (i - 2) * 11 + Math.sin(p * 4 + i) * 5;
        const y = m.y - 124 + p * 96;
        const a = Math.sin(p * Math.PI) * k;
        g.fillStyle(0xdff4ff, 0.2 * a);
        g.fillCircle(x, y, 3.2);
        g.fillStyle(0xffffff, 0.8 * a);
        g.fillCircle(x, y, 1);
      }
      return;
    }
    // Lumen Glade's Elder Lamp: the great cap breathing its light, with luminous
    // spores turning up round it and drifting away.
    if (key === 'elder-lamp') {
      const pulse = 0.75 + 0.25 * Math.sin(t * 1.1 + 0.2);
      const k = (0.4 + 0.6 * night) * pulse * wake;
      const cy = m.y - 90;
      g.fillStyle(0x6ff0e0, 0.11 * k);
      g.fillCircle(m.x, cy, 54);
      g.fillStyle(0x9fffe0, 0.16 * k);
      g.fillCircle(m.x, cy, 28);
      g.fillStyle(0xe8fffa, 0.5 * k);
      g.fillCircle(m.x - 6, cy - 14, 5);
      for (let i = 0; i < 6; i++) {
        const p = (t * (0.075 + (i % 3) * 0.02) + i * 0.17) % 1;
        const a = t * 0.5 + i * 1.3;
        const x = m.x + Math.cos(a) * (26 + p * 18);
        const y = cy - 6 - p * 58 + Math.sin(a) * 8;
        const al = Math.sin(p * Math.PI) * (0.5 + 0.5 * night) * wake;
        g.fillStyle(i % 2 ? 0x9fffe0 : 0x6ff0e0, 0.18 * al);
        g.fillCircle(x, y, 4.6);
        g.fillStyle(0xf4ffff, 0.85 * al);
        g.fillCircle(x, y, 1.2);
      }
      return;
    }
    // Blossom Shrine's gate: the gold plaque breathing its warm light, with
    // blossom petals turning slowly round the gate and drifting away.
    if (key === 'shrine-gate') {
      const pulse = 0.7 + 0.3 * Math.sin(t * 1.2 + 0.6);
      const k = pulse * wake;
      const gy = m.y - 87;
      g.fillStyle(0xffd27a, 0.14 * k);
      g.fillCircle(m.x, gy, 22);
      g.fillStyle(0xffe8b0, 0.45 * k);
      g.fillCircle(m.x, gy, 7);
      for (let i = 0; i < 7; i++) {
        const p = (t * (0.065 + (i % 3) * 0.015) + i * 0.16) % 1;
        const a = p * Math.PI * 2 + i * 1.1;
        const rad = 30 + p * 32;
        const x = m.x + Math.cos(a) * rad;
        const y = m.y - 42 + Math.sin(a * 1.1) * 32 - p * 22;
        const al = Math.sin(p * Math.PI) * 0.75 * wake;
        const rot = t * 0.8 + i * 1.7;
        const rx = 3.4;
        const ry = 1.9;
        const cs = Math.cos(rot);
        const sn = Math.sin(rot);
        for (let q = 0; q < 8; q++) {
          const ang = (q / 8) * Math.PI * 2;
          const px = Math.cos(ang) * rx;
          const py = Math.sin(ang) * ry;
          PETAL_PTS[q].x = x + px * cs - py * sn;
          PETAL_PTS[q].y = y + px * sn + py * cs;
        }
        g.fillStyle(i % 2 ? 0xffd0e0 : 0xfff0f4, 0.7 * al);
        g.fillPoints(PETAL_PTS, true);
      }
      return;
    }
    // Tidewater Ruins' Broken Arch: the pearl in the fallen idol breathing its
    // pale light, a tide gleam sliding along the wash and motes drifting up from
    // the pearl like breath.
    if (key === 'broken-arch') {
      const pulse = 0.75 + 0.25 * Math.sin(t * 1.4 + 0.6);
      const k = (0.4 + 0.6 * night) * pulse * wake;
      g.fillStyle(0xfff0d0, 0.12 * k);
      g.fillCircle(m.x + 28, m.y - 23, 34);
      g.fillStyle(0xfff4dc, 0.24 * k);
      g.fillCircle(m.x + 28, m.y - 23, 16);
      g.fillStyle(0xfffaf0, 0.8 * k);
      g.fillCircle(m.x + 28, m.y - 23, 5.5);
      g.fillStyle(0xffffff, 0.9 * k);
      g.fillCircle(m.x + 27, m.y - 24, 2);
      for (let i = 0; i < 4; i++) {
        const p = (t * 0.17 + i * 0.25) % 1;
        const x = m.x - 30 + p * 68;
        const y = m.y - 6 + Math.sin(p * 6.283 + i) * 2;
        const a = Math.sin(p * Math.PI) * 0.5 * wake;
        g.fillStyle(0xdff8f2, 0.2 * a);
        g.fillEllipse(x, y, 14, 3.4);
      }
      for (let i = 0; i < 3; i++) {
        const p = (t * 0.11 + i * 0.33) % 1;
        const x = m.x + 28 + Math.sin(p * 4 + i * 2) * 7;
        const y = m.y - 30 - p * 42;
        const a = Math.sin(p * Math.PI) * (0.4 + 0.6 * night) * wake;
        g.fillStyle(0xfff4dc, 0.2 * a);
        g.fillCircle(x, y, 4);
        g.fillStyle(0xffffff, 0.8 * a);
        g.fillCircle(x, y, 1.1);
      }
    }
  }

  die() {
    const st = this.state;
    this.wingBeat = null;
    this.accBeat = null;
    const lives = this.registry.get('lives') || 1;
    if (lives > 1) {
      // A life is spent: the run carries on from this swamp, keeping the score,
      // the gems, the upgrades and the bullfrog's level, with full health.
      this.registry.set('lives', lives - 1);
      this.registry.set('bossLevel', st.bossLevel);
      this.registry.set('score', st.score);
      this.registry.set('gems', st.gems);
      this.registry.set('upgrades', st.upgrades);
      // A lure still lit carries its minutes over to the life that follows, so a
      // light paid for is never lost to a death.
      this.registry.set('lureTime', st.lureTime);
      this.registry.set('runTotals', {
        runTime: st.runTime,
        gemsFound: st.gemsFound,
        eaten: st.eaten
      });
      // The lessons carry on in the swamp that follows, so a life spent in the
      // middle of them does not start them again.
      this.registry.set('lesson', this.lesson);
      // The life spent shifts the run into a new universe: the swamp that
      // follows is dealt a fresh place, and its veil and card show the shift.
      // A run started with the lessons on keeps the Open Bog for every life
      // while they are still being learned, so a life spent in the middle of
      // them is no shift at all; once they are done or turned off, it shifts.
      if (!(this.taughtRun && tutorialOn())) this.registry.set('universeShift', true);
      // A frog that died in the bullfrog's grip is let go with the life, as it
      // is with the run: the grip ends here and never holds a frog into the
      // swamp of the next life.
      bossRelease(this);
      this.frog.setVelocity(0, 0);
      this.frog.setTint(0xff7070);
      this.cameras.main.flash(300, 90, 20, 20);
      this.time.delayedCall(900, () => this.scene.restart());
      st.continuing = true;
      return;
    }
    // The run is over, so the next one begins from nothing: what the registry
    // keeps for the swamp that follows a lost life is cleared here too, and a new
    // run never starts with the gems, the tongue and the lessons of this one.
    resetRunRegistry(this.registry);
    st.over = true;
    // The guard ends with the run: the meter is emptied and nothing is left
    // planted, so the summary stands over a frog at rest.
    st.guard = 0;
    st.guardSpent = false;
    this.guardRun = false;
    this.guarding = false;
    this.guardPop = null;
    // A frog that died in the bullfrog's grip is let go: the grip ends with the
    // run, and the crimson ring goes with it.
    bossRelease(this);
    // When the run ended, so the summary can leave a moment for a thumb to come
    // off the lash, hop or dive button before anything on it answers.
    st.overAt = this.time.now;
    // What the run is about to write into the records is kept as it was, so a
    // heart given back later takes the run out again: a run revived carries on
    // and is counted once, at its own end, never once for each death.
    this.recordUndo = { scores: snapshotScores(), daily: snapshotDaily() };
    // A score above the stored best becomes the new best, kept on the device.
    st.newBest = st.score > st.best;
    if (st.newBest) {
      st.best = st.score;
      saveBest(st.score);
    }
    // The run's rank comes from its score, the bullfrog level it reached and
    // what it ate, and it goes into the records with the run's tallies. A rank
    // the device had never reached unlocks that rank's skin of the frog.
    st.rank = rankFor(st.score, st.bossLevel, st.eaten);
    const before = loadRecords().rank;
    recordRun({
      score: st.score,
      time: st.runTime,
      gems: st.gemsFound,
      eaten: st.eaten,
      rank: st.rank,
      level: st.bossLevel,
      universe: this.universe ? this.universe.name : ''
    });
    st.newSkin = st.rank > before ? SKINS[st.rank].name : '';
    // A Daily Swamp keeps a best score of its own for the day it was dealt from,
    // so a run finished after midnight is kept under the day it belongs to, and a
    // daily run that beats the day's best is marked for the summary.
    st.newDaily = this.daily && st.score > st.dailyBest;
    st.dailyBest = this.daily ? saveDaily(st.score, this.dailyDay) : 0;
    haptic('bite');
    sfx.death();
    this.frog.setVelocity(0, 0);
    this.frog.setTint(0xff7070);
    this.cameras.main.flash(300, 90, 20, 20);
    this.tweens.add({ targets: this.frog, scale: 0.2, alpha: 0.5, duration: 500, ease: 'Back.easeIn' });
  }

  // The optional reward the run can still take, one at a time and each once: a
  // heart given back when the run is over, then the gems it gathered saved for
  // the run after it. It is offered on the summary, never as a card that stops
  // the run on its own.
  offerKind() {
    const st = this.state;
    if (!st || !st.over) return null;
    if (!st.reviveUsed) return 'revive';
    // Right after a heart is given back, a run that ended at level 50 or beyond
    // offers its special morph by ad — before the gems are saved — and the
    // pop-up shows the morph the moment the ad comes back.
    if (!st.giftUsed && giftOffer(st.bossLevel || 1)) return 'morph';
    if (!st.bonusUsed) return 'gems';
    return null;
  }

  // The reward was asked for: it is given when the request comes back with a
  // yes, and the run is left exactly as it was when it does not. For now there
  // is no ad behind the request, only a short moment.
  takeOffer() {
    const kind = this.offerKind();
    if (!kind || this.rewarding) return;
    this.rewarding = true;
    requestReward(kind).then((won) => {
      // The reward comes back after the swamp may have been left: a scene that
      // is shut down gives nothing, so a reward never runs on a dead scene.
      if (!this.ready) return;
      this.rewarding = false;
      if (!won || this.offerKind() !== kind) return;
      if (kind === 'revive') {
        this.state.reviveUsed = true;
        this.registry.set('reviveUsed', true);
        this.revive();
      } else if (kind === 'morph') {
        this.state.giftUsed = true;
        // Never a morph the device already has: one is drawn from what is still
        // locked, and the pop-up on the summary shows what it was.
        const got = unlockGiftMorph();
        if (got) {
          this.giftMorph = got;
          // When the long run's gift is the last morph of the set, the pop-up
          // on the summary is the celebration of the whole collection,
          // remembered at this size so it is said once.
          const done = allUnlocked() && completeCelebrationDue();
          this.giftDone = !!done;
          if (done) markCompleteCelebrated();
          haptic('chime');
          sfx.gem();
        }
      } else {
        this.state.bonusUsed = true;
        this.bonusGems();
      }
    });
  }

  // The offer was turned down: it is not asked again in this run, and the next
  // one, if there is one, is offered in its place.
  declineOffer() {
    const kind = this.offerKind();
    if (kind === 'revive') {
      this.state.reviveUsed = true;
      this.registry.set('reviveUsed', true);
    } else if (kind === 'gems') this.state.bonusUsed = true;
    else if (kind === 'morph') this.state.giftUsed = true;
  }

  // A heart was given back, so the run written into the records when it fell
  // goes on instead: the records, the best and the history are put back exactly
  // as they were before it ended, and the run is counted once, at its own end.
  undoRecord() {
    const undo = this.recordUndo;
    this.recordUndo = null;
    if (!undo) return;
    restoreScores(undo.scores);
    restoreDaily(undo.daily);
  }

  // A heart was given back: the run carries on from this swamp with its score,
  // its gems, its upgrades and the bullfrog's level, with full health. The frog
  // comes back where it died, so it stands up again out of the water it fell in.
  revive() {
    const st = this.state;
    // The tally it wrote when it fell is taken back out of the records first,
    // and the best it is beating is read again, so the run that carries on is
    // counted once and still marks the new best it sets when it really ends.
    this.undoRecord();
    st.best = loadBest();
    st.dailyBest = this.daily ? dailyBest() : 0;
    st.newDaily = false;
    this.registry.set('lives', 1);
    this.registry.set('bossLevel', st.bossLevel);
    // The heart given back is spent for the rest of this run, however many lives
    // the run holds again: no second heart by ad until a new run begins.
    this.registry.set('reviveUsed', true);
    st.lives = 1;
    st.over = false;
    st.newBest = false;
    st.newSkin = '';
    st.health = st.maxHealth;
    // The frog comes back on the surface with its breath full, whatever it was
    // doing when it was swallowed, so the run is not resumed half under water.
    st.diving = false;
    st.breath = 100;
    // The guard comes back empty as well, so the frog returns with it ready and
    // nothing planted.
    st.guard = 0;
    st.guardSpent = false;
    this.guardRun = false;
    this.guarding = false;
    this.guardPop = null;
    this.tweens.killTweensOf(this.frog);
    this.frog.setVelocity(0, 0);
    this.frog.setAlpha(1);
    this.frog.clearTint();
    this.frog.setScale(frogScale(st.bossLevel) / FROG_PLAY_SCALE);
    // A winged frog starts its beats afresh with the life given back.
    if (this.wingStyle) {
      this.wingBeat = null;
      this.nextWingAt = (this.time.now || 0) + wingGap(this.wingStyle);
    }
    // The accessory pieces start their own beats afresh too.
    if (this.accStyle) {
      this.accBeat = null;
      this.nextAccAt = (this.time.now || 0) + accGap(this.accStyle);
    }
    haptic('chime');
    sfx.chime();
    // Flashed in the middle of the screen, since the tip at the foot belongs to
    // the guided first run's lesson and would replace anything said there.
    this.flash('A heart given back', 2);
  }

  // The gems the run gathered are saved for the run after it, since a run's own
  // gems are spent and lost with it: the next run starts with them, and they are
  // cleared from the device as it takes them, so the reward is given once. A run
  // that gathered fewer than the ad's pouch gives the pouch instead, so the ad is
  // never worth nothing.
  bonusGems() {
    const st = this.state;
    const pouch = nextRunGems(st.gemsFound);
    addBonusGems(pouch);
    haptic('chime');
    sfx.chime();
    // The number of gems saved is counted up on the summary itself, so the
    // reward is seen being given rather than only said.
    this.flashGems(pouch);
  }
}
