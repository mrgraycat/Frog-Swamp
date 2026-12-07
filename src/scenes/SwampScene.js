// The swamp: a free-roaming bog with the frog, its ground, scenery and creatures.
// It reads the intent the controls write, and keeps the state the HUD shows.
import { intent, isTouch, CONTROL_BAND, onPauseButton } from '../intent.js';
import {
  TILE,
  COLS,
  ROWS,
  WORLD_W,
  WORLD_H,
  SPEED,
  buildTerrain,
  terrainAt,
  isWater,
  worldDepth,
  randomPoint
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
  spawnTurtle
} from '../creatures.js';
import { loadBest, saveBest, recordRun } from '../scores.js';
import { rankFor } from '../ranks.js';
import { ANIMS } from '../art.js';
import { MAX_LEVEL, upgradeCost } from '../upgrades.js';
import { haptic } from '../haptics.js';

const FONT = '-apple-system, system-ui, sans-serif';
const TONGUE_RANGE = 200;
const ALL_GROUND = ['mud', 'moss', 'shallow', 'deep'];
const PHASE_SECONDS = 120;
const FADE_MS = 4000;
const NIGHT_FIREFLIES = 56;
// Seconds before a felled heron wades back in somewhere else.
const HERON_RETURN = 20;
// Rain eases in and out over WEATHER_FADE_MS, and the drops drawn over the view.
const WEATHER_FADE_MS = 2500;
const RAIN_DROPS = 120;
// Diving keeps the frog under for about eight seconds before it loses health.
const BREATH_DRAIN = 12;
const BREATH_REFILL = 20;
const BREATH_HURT = 14;
const DIVE_SPEED = 0.55;
// Logs drift slowly, and the frog climbs on when it swims into one. A log
// carries the frog faster than it can swim, even through the shallows.
const LOGS = 16;
const LOG_SPEED = 130;
const LOG_HALF = 46;
const LOG_GRAB = 30;
const RIDE_STEP = 130;
// Swallowing within CHAIN_SECONDS of the last raises the chain, up to 5 times.
const CHAIN_SECONDS = 4;
const CHAIN_MAX = 5;
// Rivals in different colours, and the seconds before a felled duck comes back.
const RIVAL_VARIANTS = [0, 1, 2];
const DUCK_RETURN = 25;
const RESPAWN_SECONDS = 3;
// Seconds before a felled bullfrog comes back, bigger and in a new spot.
const BOSS_RETURN = 60;
// Snapping turtles lurk half buried in the mud and moss.
const TURTLES = 16;
// A healing lily opens in the shallows now and then, one at a time.
const BLOOM_HEAL = 30;
const BLOOM_RETURN = [14, 26];

// What lives where. `on` is the ground it spawns on; `clear` keeps it away from the frog's start.
// The counts fill the whole map at the same density as the smaller swamp did.
const PLAN = [
  { kind: 'fly', count: 144, on: ALL_GROUND },
  { kind: 'dragonfly', count: 48, on: ALL_GROUND },
  { kind: 'firefly', count: 40, on: ALL_GROUND },
  { kind: 'leech', count: 56, on: ['deep'] },
  { kind: 'snake', count: 32, on: ['mud', 'moss'], clear: 200 },
  { kind: 'gator', count: 20, on: ['shallow', 'deep'], clear: 300 }
];

export class SwampScene extends Phaser.Scene {
  constructor() {
    super('Swamp');
  }

  create() {
    this.ready = false;
    this.terrain = buildTerrain();
    // Three lives per run. A life spent keeps the run's progress, and the
    // bullfrog's level, so the run only restarts at level one once they are gone.
    if (this.registry.get('lives') === undefined) this.registry.set('lives', 3);
    if (this.registry.get('bossLevel') === undefined) this.registry.set('bossLevel', 1);
    const kept = this.registry.get('score') || 0;
    this.registry.remove('score');
    this.state = {
      health: 100,
      score: kept,
      heat: 0,
      over: false,
      paused: false,
      phase: 'day',
      phaseTime: PHASE_SECONDS,
      night: 0,
      best: loadBest(),
      newBest: false,
      // Gems and the upgrades bought with them last for this run only.
      gems: this.registry.get('gems') || 0,
      upgrades: this.registry.get('upgrades') || { reach: 0, return: 0, grab: 0 },
      // What the run is tallied as, for the summary when the frog dies.
      gemsFound: 0,
      eaten: 0,
      runTime: 0,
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
      // The breath meter runs down while the frog is under.
      breath: 100,
      // Quick swallowing raises a chain that multiplies the points.
      chain: 0,
      chainTime: 0,
      // Each bullfrog felled raises the level of the next one.
      bossLevel: this.registry.get('bossLevel')
    };
    this.hopTimer = 0;
    this.hopCool = 0;
    this.hopDir = 0;
    this.tongueCool = 0;
    this.tongue = null;
    this.gemDrops = [];
    this.heron = null;
    this.heronTimer = 0;
    this.duck = null;
    this.duckTimer = 0;
    this.splashes = [];
    this.splashCool = 0;
    this.logs = [];
    this.rideLog = null;
    this.ride = 0;
    this.spawnTimer = 0;
    this.duckReturn = 0;
    this.bossTimer = 0;
    this.bloom = null;
    // The first lily opens a little after the run starts.
    this.bloomTimer = Phaser.Math.Between(6, 12);
    this.drops = [];
    for (let i = 0; i < RAIN_DROPS; i++) {
      this.drops.push({ x: Math.random(), y: Math.random() });
    }
    this.facing = -Math.PI / 2;
    // The frog's wake, ripples left behind it in open water.
    this.wakes = [];
    this.wakeCool = 0;
    this.wakeGfx = this.add.graphics().setDepth(1);

    this.cameras.main.setBackgroundColor('#10201a');
    this.drawGround();
    // Darkens everything standing on the ground — the scenery, the creatures and
    // the frog, which are all sorted into the band below depth 19 by their y. The
    // flying bugs sit above it, so they stay bright at night.
    this.nightShade = this.add.rectangle(0, 0, WORLD_W, WORLD_H, 0x0a1030, 0).setOrigin(0).setDepth(19);
    // Rain darkens the ground as well, and its drops are drawn over the view.
    this.rainShade = this.add.rectangle(0, 0, WORLD_W, WORLD_H, 0x0c1a22, 0).setOrigin(0).setDepth(19);
    this.rainGfx = this.add.graphics().setDepth(30).setScrollFactor(0);
    this.splashGfx = this.add.graphics().setDepth(21);
    this.placeScenery();
    this.spawnLogs();
    this.createFrog();
    this.placeCreatures();
    this.tongueGfx = this.add.graphics().setDepth(25);

    this.physics.world.setBounds(0, 0, WORLD_W, WORLD_H);
    this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);
    this.cameras.main.startFollow(this.frog, true, 0.12, 0.12);

    this.layout(this.scale.gameSize);
    this.scale.on('resize', this.layout, this);
    this.input.on('pointerdown', this.onTap, this);
    this.events.once('shutdown', this.onShutdown, this);

    if (!this.scene.isActive('Hud')) this.scene.launch('Hud');
    this.ready = true;
  }

  onShutdown() {
    this.ready = false;
    this.scale.off('resize', this.layout, this);
    this.input.off('pointerdown', this.onTap, this);
  }

  layout({ width, height }) {
    const viewH = height - (isTouch() ? CONTROL_BAND : 0);
    const cam = this.cameras.main;
    cam.setViewport(0, 0, width, viewH);
    cam.setZoom(Phaser.Math.Clamp(viewH / 560, 0.55, 1.8));
  }

  drawGround() {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const t = this.terrain[r][c];
        const v = Phaser.Math.Between(0, 1);
        this.add.image(c * TILE + TILE / 2, r * TILE + TILE / 2, `tile-${t}-${v}`).setDepth(-10);
      }
    }
  }

  placeScenery() {
    const clearing = { x: WORLD_W / 2, y: WORLD_H / 2, r: 160 };
    this.obstacles = this.physics.add.staticGroup();
    // The scenery fills the larger map at the density of the smaller one.
    this.trees = [];
    for (let i = 0; i < 440; i++) {
      const p = randomPoint(this.terrain, ['mud', 'moss'], clearing);
      if (!p) continue;
      // A whole tree, sorted by its base so the frog can pass behind it.
      this.add.image(p.x, p.y - 18, 'tree').setDepth(worldDepth(p.y));
      this.obstacles.create(p.x, p.y, 'trunk').setVisible(false);
      this.trees.push(p);
    }
    // Reeds and lily pads are kept, so the frog's passing can bend them.
    this.reeds = [];
    this.pads = [];
    for (let i = 0; i < 1040; i++) {
      const p = randomPoint(this.terrain, ['mud', 'moss', 'shallow']);
      if (!p) continue;
      const reed = this.add
        .image(p.x, p.y, 'reed')
        .setDepth(2)
        .setScale(Phaser.Math.FloatBetween(0.8, 1.3))
        .setRotation(Phaser.Math.FloatBetween(-0.3, 0.3));
      reed.restRot = reed.rotation;
      reed.sway = 0;
      reed.lean = 0;
      this.reeds.push(reed);
    }
    for (let i = 0; i < 560; i++) {
      const p = randomPoint(this.terrain, ['shallow', 'deep']);
      if (!p) continue;
      const pad = this.add.image(p.x, p.y, 'lilypad').setDepth(1).setRotation(Math.random() * Math.PI * 2);
      pad.dip = 0;
      this.pads.push(pad);
      if (Math.random() < 0.3) this.add.image(p.x + 8, p.y - 6, 'lotus').setDepth(1);
    }
    // Leafy bushes grow among the mud and moss, and the frog can push into one.
    // They keep clear of the trees, so a bush never covers a trunk or its crown.
    this.bushes = [];
    for (let i = 0; i < 220; i++) {
      const p = randomPoint(this.terrain, ['mud', 'moss'], { ...clearing, r: 240 });
      if (!p || this.nearTree(p)) continue;
      // Just above the frog at the same y, so pushing in sinks it into the leaves.
      const leaf = this.add.image(p.x, p.y, 'bush').setDepth(worldDepth(p.y) + 0.4);
      this.bushes.push({ x: p.x, y: p.y, sprite: leaf, hide: 1 });
    }
    for (let i = 0; i < 48; i++) {
      const fog = this.add
        .image(Phaser.Math.Between(0, WORLD_W), Phaser.Math.Between(0, WORLD_H), 'fog')
        .setDepth(50)
        .setAlpha(0.7)
        .setScale(Phaser.Math.FloatBetween(1.2, 2));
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

  createFrog() {
    this.frog = this.physics.add.sprite(WORLD_W / 2, WORLD_H / 2, 'frog').setDepth(worldDepth(WORLD_H / 2));
    this.frog.body.setCircle(14, 14, 14);
    this.frog.setCollideWorldBounds(true);
    this.physics.add.collider(this.frog, this.obstacles);
  }

  placeCreatures() {
    this.creatures = [];
    const spawn = { x: WORLD_W / 2, y: WORLD_H / 2 };
    for (const { kind, count, on, clear } of PLAN) {
      for (let i = 0; i < count; i++) {
        const avoid = clear ? { ...spawn, r: clear } : null;
        const p = randomPoint(this.terrain, on, avoid);
        if (p) this.creatures.push(createCreature(this, kind, p.x, p.y));
      }
    }
    // One bullfrog per swamp, in the deep water away from the spawn point.
    this.placeBoss();
    this.placeHeron();
    spawnDuck(this);
    // Rivals in different colours share the same food.
    for (const v of [...RIVAL_VARIANTS, ...RIVAL_VARIANTS]) spawnRival(this, v);
    // Snapping turtles lie half buried in the mud and moss.
    for (let i = 0; i < TURTLES; i++) {
      const p = randomPoint(this.terrain, ['mud', 'moss'], { ...spawn, r: 200 });
      if (p) this.creatures.push(spawnTurtle(this, p.x, p.y));
    }
  }

  // True when a point falls inside a tree's spread, so a bush or a creature is
  // not put there. A tree is 120 wide and its crown rises well above its base.
  nearTree(p, pad = 0) {
    for (const t of this.trees) {
      const dx = (p.x - t.x) / (104 + pad);
      const dy = (p.y - (t.y - 18)) / (98 + pad);
      if (dx * dx + dy * dy < 1) return true;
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

    for (const reed of this.reeds) {
      const dist = Phaser.Math.Distance.Between(reed.x, reed.y, fx, fy);
      if (dist < 70) {
        // Lean away from the frog: the side it passes pushes the reed over.
        const away = Math.atan2(reed.y - fy, reed.x - fx);
        reed.sway = Math.max(reed.sway, 0.55 * (1 - dist / 70));
        reed.lean = away;
      }
      if (reed.sway > 0) {
        reed.sway = Math.max(0, reed.sway - dt * 1.6);
        const pull = reed.sway * Math.cos(reed.lean - reed.restRot) * 0.8;
        reed.setRotation(reed.restRot + pull);
      } else if (reed.rotation !== reed.restRot) {
        reed.setRotation(reed.restRot);
      }
    }

    for (const pad of this.pads) {
      const dist = Phaser.Math.Distance.Between(pad.x, pad.y, fx, fy);
      if (dist < 44 && pad.dip < 0.05) this.wakes.push({ x: pad.x, y: pad.y, t: 0, ring: true });
      if (dist < 44) pad.dip = Math.max(pad.dip, 1 - dist / 44);
      if (pad.dip > 0) {
        pad.dip = Math.max(0, pad.dip - dt * 1.4);
        // Dipping squashes the pad a little, and its bob settles back to rest.
        const squash = 1 - pad.dip * 0.18;
        pad.setScale(1 + pad.dip * 0.12, squash);
      } else if (pad.scaleY !== 1) {
        pad.setScale(1, 1);
      }
    }

    // A bush the frog pushes into hides it: it sinks into the leaves and goes
    // dim, and the leaves close a little over it. Out in the open, the bush
    // settles back and the frog shows again.
    let inBush = false;
    for (const bush of this.bushes) {
      const inside = Phaser.Math.Distance.Between(bush.x, bush.y, fx, fy) < 34;
      if (inside) inBush = true;
      const want = inside ? 0 : 1;
      bush.hide += (want - bush.hide) * Math.min(1, dt * 4);
      bush.sprite.setScale(1 + (1 - bush.hide) * 0.16);
      bush.sprite.setAlpha(0.82 + bush.hide * 0.18);
    }
    this.state.inBush = inBush;
    // Hidden in the leaves the frog shows less of itself, but a dive's own fade
    // still holds. Scale is left alone so a hop's stretch is not fought.
    if (!this.state.diving) this.frog.setAlpha(inBush ? 0.45 : 1);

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
  // never empties. Food returns anywhere, but a predator never appears by the frog.
  respawnCreatures(dt) {
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;
    this.spawnTimer = RESPAWN_SECONDS;
    for (const { kind, count, on } of PLAN) {
      if (this.creatures.filter((c) => c.kind === kind).length >= count) continue;
      const food = kind === 'fly' || kind === 'dragonfly' || kind === 'firefly';
      const avoid = food ? null : { x: this.frog.x, y: this.frog.y, r: 380 };
      const p = randomPoint(this.terrain, on, avoid);
      if (p) this.creatures.push(createCreature(this, kind, p.x, p.y));
    }
    // Turtles keep to their own number, and never appear by the frog.
    if (this.creatures.filter((c) => c.kind === 'turtle').length < TURTLES) {
      const p = randomPoint(this.terrain, ['mud', 'moss'], { x: this.frog.x, y: this.frog.y, r: 380 });
      if (p) this.creatures.push(spawnTurtle(this, p.x, p.y));
    }
    // A rival frog taken by a predator is replaced by another one.
    const rivals = this.creatures.filter((c) => c.kind === 'rival').length;
    const wanted = RIVAL_VARIANTS.length * 2;
    if (rivals < wanted) spawnRival(this, RIVAL_VARIANTS[rivals % RIVAL_VARIANTS.length]);
  }

  // The bullfrog waits in the deep water, well away from the frog's spot.
  placeBoss() {
    const p = randomPoint(this.terrain, ['deep'], { x: this.frog.x, y: this.frog.y, r: 400 });
    if (!p) return false;
    this.boss = spawnBullfrog(this, p.x, p.y);
    this.creatures.push(this.boss);
    return true;
  }

  // Felling the bullfrog clears the alert. It wades back in a minute later,
  // in a new spot, as a bigger and stronger frog of another colour.
  bossDefeated() {
    this.boss = null;
    this.bossTimer = BOSS_RETURN;
    this.state.heat = 0;
    this.state.bossLevel += 1;
  }

  // The heron wades in the shallows, well away from the frog's spot, and comes
  // back in a different stretch after it is felled.
  placeHeron() {
    const p = randomPoint(this.terrain, ['shallow'], { x: this.frog.x, y: this.frog.y, r: 500 });
    if (!p) return;
    this.heron = spawnHeron(this, p.x, p.y);
    this.creatures.push(this.heron);
  }

  isAirborne() {
    return this.hopTimer > 0;
  }

  // True while the frog is below the surface or tucked into a bush, where
  // nothing in the swamp can find it.
  hidden() {
    return this.state.diving || this.state.inBush;
  }

  // Taking one of her ducklings rouses the duck, which breaks from her line.
  rouseDuck() {
    const duck = this.duck;
    if (!duck || duck.dead) return;
    duck.phase = 'charge';
  }

  // Logs drift along the deep water, turning a little as they go.
  spawnLogs() {
    for (let i = 0; i < LOGS; i++) {
      const p = randomPoint(this.terrain, ['deep']);
      if (!p) continue;
      const log = {
        sprite: this.add.image(p.x, p.y, 'log').setDepth(6),
        heading: Math.random() * Math.PI * 2,
        speed: LOG_SPEED
      };
      log.sprite.setRotation(log.heading);
      this.logs.push(log);
    }
  }

  updateLogs(dt) {
    for (const log of this.logs) {
      // A log turns as it drifts, and away from any bank it reaches.
      log.heading += Math.sin(log.sprite.x * 0.004 + log.sprite.y * 0.003) * 0.5 * dt;
      const nx = log.sprite.x + Math.cos(log.heading) * log.speed * dt;
      const ny = log.sprite.y + Math.sin(log.heading) * log.speed * dt;
      const dry = nx <= 0 || nx >= WORLD_W || ny <= 0 || ny >= WORLD_H;
      if (!dry && isWater(terrainAt(this.terrain, nx, ny))) {
        log.sprite.setPosition(nx, ny);
      } else {
        log.heading += Math.PI * 0.6;
      }
      log.sprite.setRotation(log.heading);
      log.sprite.setDepth(worldDepth(log.sprite.y));
    }
  }

  // True while the frog is standing on a log.
  riding() {
    return !!this.rideLog;
  }

  // The frog's legs tell you what it is doing: stretched out in a hop, paddling
  // in open water, or tucked in while it rests.
  animateFrog() {
    const frog = this.frog;
    // Sorted by its y, so a tree above it hides it and one below it is hidden.
    frog.setDepth(worldDepth(frog.y));
    const moving = Math.hypot(frog.body.velocity.x, frog.body.velocity.y) > 20;
    const swimming =
      !this.rideLog && moving && isWater(terrainAt(this.terrain, frog.x, frog.y));
    const key = this.hopTimer > 0 ? 'frog-hop' : swimming ? 'frog-swim' : null;
    const cur = frog.anims.currentAnim ? frog.anims.currentAnim.key : null;
    if (!key || !ANIMS.has(key)) {
      if (frog.anims.isPlaying) frog.anims.stop();
      return;
    }
    if (cur !== key) frog.play(key, true);
  }

  // Swimming into a log climbs the frog onto it.
  climbLog() {
    if (this.rideLog) return;
    const frog = this.frog;
    const log = this.logs.find(
      (l) => Phaser.Math.Distance.Between(l.sprite.x, l.sprite.y, frog.x, frog.y) < LOG_GRAB
    );
    if (!log) return;
    const dx = frog.x - log.sprite.x;
    const dy = frog.y - log.sprite.y;
    this.rideLog = log;
    this.ride = Phaser.Math.Clamp(
      dx * Math.cos(log.heading) + dy * Math.sin(log.heading),
      -LOG_HALF,
      LOG_HALF
    );
  }

  // On a log the frog is carried along it, and steps off the end into the water.
  steerRide(dt) {
    const log = this.rideLog;
    const frog = this.frog;
    const m = intent.move;
    const along = m.x * Math.cos(log.heading) + m.y * Math.sin(log.heading);
    this.ride += along * RIDE_STEP * dt;
    if (Math.abs(this.ride) > LOG_HALF) {
      const dir = Math.sign(this.ride);
      const x = log.sprite.x + Math.cos(log.heading) * dir * (LOG_HALF + 20);
      const y = log.sprite.y + Math.sin(log.heading) * dir * (LOG_HALF + 20);
      this.rideLog = null;
      this.ride = 0;
      frog.setPosition(x, y);
      frog.setVelocity(0, 0);
      return;
    }
    frog.setPosition(
      log.sprite.x + Math.cos(log.heading) * this.ride,
      log.sprite.y + Math.sin(log.heading) * this.ride
    );
    frog.setRotation(log.heading + Math.PI / 2);
    frog.setVelocity(0, 0);
  }

  update(time, delta) {
    const st = this.state;
    if (!this.ready || st.over || st.continuing) return;
    const dt = Math.min(delta / 1000, 0.05);
    const frog = this.frog;
    // The run is timed while it lasts, for the summary at the end.
    st.runTime += dt;

    // Under the water the frog is slower, a dim outline, and out of the sight of
    // everything in the swamp. Its breath drains while it is under.
    const diving = !this.rideLog && intent.dive && isWater(terrainAt(this.terrain, frog.x, frog.y));
    st.diving = diving;
    if (diving) {
      st.breath = Math.max(0, st.breath - BREATH_DRAIN * dt);
      if (st.breath <= 0) this.damage(BREATH_HURT * dt);
    } else {
      st.breath = Math.min(100, st.breath + BREATH_REFILL * dt);
    }
    frog.setAlpha(diving ? 0.35 : 1);

    this.hopTimer -= dt;
    this.hopCool -= dt;
    this.tongueCool -= dt;

    if (intent.hop) {
      intent.hop = false;
      this.hop();
    }
    if (intent.fire) {
      intent.fire = false;
      this.fireTongue(this.facing);
    }

    this.updateLogs(dt);
    this.climbLog();
    if (this.rideLog) {
      // Riding a log, it is carried along and steps off at either end.
      this.steerRide(dt);
    } else {
      const m = intent.move;
      let vx = m.x;
      let vy = m.y;
      let speed = 185 * SPEED[terrainAt(this.terrain, frog.x, frog.y)];
      if (diving) speed *= DIVE_SPEED;
      if (this.hopTimer > 0) {
        vx = Math.cos(this.hopDir);
        vy = Math.sin(this.hopDir);
        speed *= 2.4;
      } else if (vx || vy) {
        this.facing = Math.atan2(vy, vx);
      }
      frog.setVelocity(vx * speed, vy * speed);
      frog.setRotation(this.facing + Math.PI / 2);
    }
    this.animateFrog();

    this.updateTongue(dt);
    this.reactScenery(dt);
    this.collectGems(frog);
    for (const c of this.creatures) stepCreature(this, c, dt);
    this.creatures = this.creatures.filter((c) => !c.dead);
    this.respawnCreatures(dt);

    // A felled bullfrog comes back a minute later, somewhere new.
    if (!this.boss) {
      this.bossTimer -= dt;
      if (this.bossTimer <= 0 && !this.placeBoss()) this.bossTimer = 5;
    }

    // One lily at a time: it opens in the shallows now and then.
    if (!this.bloom) {
      this.bloomTimer -= dt;
      if (this.bloomTimer <= 0 && !this.spawnBloom()) this.bloomTimer = 5;
    }

    // A felled duck comes back with a new line of ducklings.
    if (this.duck && this.duck.dead) {
      this.duck = null;
      this.duckReturn = DUCK_RETURN;
    }
    if (!this.duck) {
      this.duckReturn -= dt;
      if (this.duckReturn <= 0 && !spawnDuck(this)) this.duckReturn = 5;
    }

    // A felled heron flies off, and wades back in somewhere else later.
    if (this.heron && this.heron.dead) {
      this.heron = null;
      this.heronTimer = HERON_RETURN;
    }
    if (!this.heron) {
      this.heronTimer -= dt;
      if (this.heronTimer <= 0) this.placeHeron();
    }

    // The duck's line closes up behind her as ducklings are taken, and new ones
    // trail in at the back every so often.
    if (this.duck && !this.duck.dead) {
      let line = 0;
      for (const c of this.creatures) if (c.kind === 'duckling') c.index = line++;
      this.duckTimer -= dt;
      if (this.duckTimer <= 0 && line < DUCKLINGS) {
        this.duckTimer = 12;
        addDuckling(this);
      }
    }
    st.heat = Math.max(0, st.heat - 6 * dt);
    st.chainTime -= dt;
    if (st.chainTime <= 0) st.chain = 0;

    st.phaseTime -= dt;
    if (st.phaseTime <= 0) this.togglePhase();
    this.nightShade.setAlpha(st.night * 0.45);
    this.updateWeather(dt, frog);
  }

  // Weather changes on its own: a spell of rain sheets down for about a
  // minute, splashing on the water and darkening the ground, then clears. The
  // change eases over WEATHER_FADE_MS, and the mist follows state.rain.
  toggleWeather() {
    const st = this.state;
    const toRain = st.weather === 'clear';
    st.weather = toRain ? 'rain' : 'clear';
    st.weatherTime = toRain ? Phaser.Math.Between(55, 70) : Phaser.Math.Between(40, 70);
    this.tweens.add({
      targets: st,
      rain: toRain ? 1 : 0,
      duration: WEATHER_FADE_MS,
      ease: 'Sine.easeInOut'
    });
  }

  updateWeather(dt, frog) {
    const st = this.state;
    st.weatherTime -= dt;
    if (st.weatherTime <= 0) this.toggleWeather();
    this.rainShade.setAlpha(st.rain * 0.28);

    // The drops fall down the view, over whatever the camera is showing.
    this.rainGfx.clear();
    const { width, height } = this.scale.gameSize;
    if (st.rain > 0.05) {
      this.rainGfx.lineStyle(1.5, 0xa8c8d8, 0.22 + 0.32 * st.rain);
      for (const d of this.drops) {
        d.y += dt * 1.6;
        if (d.y > 1) d.y -= 1;
        const x = d.x * width;
        const y = d.y * height;
        this.rainGfx.lineBetween(x, y, x - 5, y + 18);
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
      this.splashGfx.lineStyle(1.5, 0xcfe4ea, 1 - k);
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
  }

  spawnNightFireflies() {
    for (let i = 0; i < NIGHT_FIREFLIES; i++) {
      const p = randomPoint(this.terrain, ALL_GROUND);
      if (!p) continue;
      const c = createCreature(this, 'firefly', p.x, p.y);
      c.night = true;
      this.creatures.push(c);
    }
  }

  hop() {
    if (this.hopCool > 0 || this.hopTimer > 0 || this.state.over) return;
    const m = intent.move;
    this.hopDir = m.x || m.y ? Math.atan2(m.y, m.x) : this.facing;
    this.facing = this.hopDir;
    this.hopTimer = 0.32;
    this.hopCool = 0.9;
    this.tweens.add({ targets: this.frog, scale: 1.3, duration: 160, yoyo: true });
  }

  mouth(angle) {
    return { x: this.frog.x + Math.cos(angle) * 16, y: this.frog.y + Math.sin(angle) * 16 };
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

  grabRadius(c) {
    return c.def.r + 4 + 10 * this.state.upgrades.grab;
  }

  // Slain creatures leave gems where they fell, and the frog picks them up by
  // crawling over them.
  dropGems(x, y, n) {
    for (let i = 0; i < n; i++) {
      const g = this.add
        .image(x + Phaser.Math.Between(-16, 16), y + Phaser.Math.Between(-16, 16), 'gem')
        .setDepth(8);
      this.tweens.add({
        targets: g,
        y: g.y - 7,
        duration: Phaser.Math.Between(700, 1100),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
      this.gemDrops.push(g);
    }
  }

  collectGems(frog) {
    const st = this.state;
    this.gemDrops = this.gemDrops.filter((g) => {
      if (Phaser.Math.Distance.Between(g.x, g.y, frog.x, frog.y) > 30) return true;
      st.gems += 1;
      st.gemsFound += 1;
      haptic('tick');
      g.destroy();
      return false;
    });
  }

  // A glowing lily flower opens on a pad in the shallows, one at a time.
  spawnBloom() {
    const p = randomPoint(this.terrain, ['shallow'], { x: this.frog.x, y: this.frog.y, r: 300 });
    if (!p) return false;
    const sprite = this.add.image(p.x, p.y, 'bloom').setDepth(4);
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
    this.heal(BLOOM_HEAL);
    haptic('chime');
    this.popText(sprite.x, sprite.y, `+${BLOOM_HEAL}`);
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

  // The pause screen spends gems on one upgrade, if it has a level left and the
  // run can pay for it.
  buyUpgrade(key) {
    const st = this.state;
    if (st.over || !st.paused) return;
    const level = st.upgrades[key];
    if (level === undefined || level >= MAX_LEVEL) return;
    const cost = upgradeCost(level);
    if (st.gems < cost) return;
    st.gems -= cost;
    st.upgrades[key] = level + 1;
    haptic('charge');
  }

  fireTongue(angle) {
    if (this.tongue || this.tongueCool > 0 || this.state.over) return;
    this.tongue = { angle, len: 0, phase: 'out', grab: null };
    haptic('lash');
  }

  updateTongue(dt) {
    const tg = this.tongue;
    if (!tg) {
      this.tongueGfx.clear();
      return;
    }
    if (tg.phase === 'out') {
      const range = this.tongueRange();
      tg.len = Math.min(range, tg.len + 1000 * dt);
      if (tg.len >= range) tg.phase = 'back';
      const tip = this.tongueTip(tg);
      // The tongue picks a lily in bloom before it reaches any creature.
      const picked =
        this.bloom && Phaser.Math.Distance.Between(this.bloom.x, this.bloom.y, tip.x, tip.y) <= 26;
      if (picked) {
        this.pickBloom(this.bloom);
        tg.phase = 'back';
      } else {
        const hit = this.creatures.find(
          (c) =>
            !c.grabbed &&
            !c.dead &&
            c.kind !== 'rival' &&
            Phaser.Math.Distance.Between(c.sprite.x, c.sprite.y, tip.x, tip.y) <= this.grabRadius(c)
        );
        if (hit) {
          tg.phase = 'back';
          if (tongueHit(this, hit) === 'grab') {
            hit.grabbed = true;
            tg.grab = hit;
          }
        }
      }
    } else {
      tg.len -= this.tongueBack() * dt;
      if (tg.len <= 0) {
        if (tg.grab) eatCreature(this, tg.grab);
        this.tongue = null;
        this.tongueCool = 0.25;
        this.tongueGfx.clear();
        return;
      }
    }

    const tip = this.tongueTip(tg);
    if (tg.grab) tg.grab.sprite.setPosition(tip.x, tip.y);
    const m = this.mouth(tg.angle);
    this.tongueGfx.clear();
    this.tongueGfx.lineStyle(3, 0xff6f8e, 1);
    this.tongueGfx.lineBetween(m.x, m.y, tip.x, tip.y);
    this.tongueGfx.fillStyle(0xff6f8e, 1);
    this.tongueGfx.fillCircle(tip.x, tip.y, 5);
  }

  // A tap or click in the playfield lashes the tongue toward it.
  onTap(p) {
    const st = this.state;
    if (!this.ready || st.paused || st.over) return;
    const { width, height } = this.scale.gameSize;
    if (onPauseButton(p.x, p.y, width)) return;
    if (isTouch() && p.y > height - CONTROL_BAND) return;
    this.fireTongue(Phaser.Math.Angle.Between(this.frog.x, this.frog.y, p.worldX, p.worldY));
  }

  // Bites and stings: shake the view and flash the frog. A hit from a gator,
  // snake, heron, duck or the bullfrog breaks the chain at once.
  hurt(n) {
    const st = this.state;
    if (st.over || st.continuing) return;
    st.chain = 0;
    st.chainTime = 0;
    this.cameras.main.shake(140, 0.006);
    haptic('bite');
    this.frog.setTint(0xff7070);
    this.time.delayedCall(120, () => {
      if (this.frog.active) this.frog.clearTint();
    });
    this.damage(n);
  }

  damage(n) {
    const st = this.state;
    if (st.over || st.continuing) return;
    st.health = Math.max(0, st.health - n);
    if (st.health <= 0) this.die();
  }

  heal(n) {
    this.state.health = Math.min(100, this.state.health + n);
  }

  addHeat(n) {
    this.state.heat = Math.min(100, this.state.heat + n);
  }

  award(points, x, y) {
    this.state.score += points;
    this.popText(x, y, `+${points}`);
  }

  // A creature swallowed: each one swallowed within CHAIN_SECONDS of the last is
  // worth more, up to CHAIN_MAX times the points.
  swallow(points, x, y) {
    const st = this.state;
    st.chain = st.chainTime > 0 ? Math.min(CHAIN_MAX, st.chain + 1) : 1;
    st.chainTime = CHAIN_SECONDS;
    this.award(points * st.chain, x, y);
  }

  popText(x, y, text) {
    const t = this.add
      .text(x, y, text, {
        fontFamily: FONT,
        fontSize: '16px',
        fontStyle: '700',
        color: '#f2e7a0',
        stroke: '#0b1a10',
        strokeThickness: 3
      })
      .setOrigin(0.5)
      .setDepth(70);
    this.tweens.add({ targets: t, y: y - 36, alpha: 0, duration: 700, onComplete: () => t.destroy() });
  }

  die() {
    const st = this.state;
    const lives = this.registry.get('lives') || 1;
    if (lives > 1) {
      // A life is spent: the run carries on from this swamp, keeping the score,
      // the gems, the upgrades and the bullfrog's level, with full health.
      this.registry.set('lives', lives - 1);
      this.registry.set('bossLevel', st.bossLevel);
      this.registry.set('score', st.score);
      this.registry.set('gems', st.gems);
      this.registry.set('upgrades', st.upgrades);
      this.frog.setVelocity(0, 0);
      this.frog.setTint(0xff7070);
      this.cameras.main.flash(300, 90, 20, 20);
      this.time.delayedCall(900, () => this.scene.restart());
      st.continuing = true;
      return;
    }
    this.registry.set('lives', 3);
    this.registry.set('bossLevel', 1);
    st.over = true;
    // A score above the stored best becomes the new best, kept on the device.
    st.newBest = st.score > st.best;
    if (st.newBest) {
      st.best = st.score;
      saveBest(st.score);
    }
    // The run's rank comes from its score, the bullfrog level it reached and
    // what it ate, and it goes into the records with the run's tallies.
    st.rank = rankFor(st.score, st.bossLevel, st.eaten);
    recordRun({
      score: st.score,
      time: st.runTime,
      gems: st.gemsFound,
      eaten: st.eaten,
      rank: st.rank
    });
    haptic('bite');
    this.frog.setVelocity(0, 0);
    this.frog.setTint(0xff7070);
    this.cameras.main.flash(300, 90, 20, 20);
    this.tweens.add({ targets: this.frog, scale: 0.2, alpha: 0.5, duration: 500, ease: 'Back.easeIn' });
  }
}
