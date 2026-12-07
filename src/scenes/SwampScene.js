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
  DUCKLINGS
} from '../creatures.js';
import { loadBest, saveBest } from '../scores.js';
import { MAX_LEVEL, upgradeCost } from '../upgrades.js';
import { haptic } from '../haptics.js';

const FONT = '-apple-system, system-ui, sans-serif';
const TONGUE_RANGE = 200;
const ALL_GROUND = ['mud', 'moss', 'shallow', 'deep'];
const PHASE_SECONDS = 120;
const FADE_MS = 4000;
const NIGHT_FIREFLIES = 14;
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

// What lives where. `on` is the ground it spawns on; `clear` keeps it away from the frog's start.
const PLAN = [
  { kind: 'fly', count: 36, on: ALL_GROUND },
  { kind: 'dragonfly', count: 12, on: ALL_GROUND },
  { kind: 'firefly', count: 10, on: ALL_GROUND },
  { kind: 'leech', count: 14, on: ['deep'] },
  { kind: 'snake', count: 8, on: ['mud', 'moss'], clear: 200 },
  { kind: 'gator', count: 5, on: ['shallow', 'deep'], clear: 300 }
];

export class SwampScene extends Phaser.Scene {
  constructor() {
    super('Swamp');
  }

  create() {
    this.ready = false;
    this.terrain = buildTerrain();
    this.state = {
      health: 100,
      score: 0,
      heat: 0,
      over: false,
      paused: false,
      phase: 'day',
      phaseTime: PHASE_SECONDS,
      night: 0,
      best: loadBest(),
      newBest: false,
      // Gems and the upgrades bought with them last for this run only.
      gems: 0,
      upgrades: { reach: 0, return: 0, grab: 0 },
      // The weather clears and rains on its own, by day or by night.
      weather: 'clear',
      weatherTime: Phaser.Math.Between(40, 70),
      rain: 0,
      // Diving hides the frog below the surface until its breath runs out.
      diving: false,
      breath: 100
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
    this.drops = [];
    for (let i = 0; i < RAIN_DROPS; i++) {
      this.drops.push({ x: Math.random(), y: Math.random() });
    }
    this.facing = -Math.PI / 2;

    this.cameras.main.setBackgroundColor('#10201a');
    this.drawGround();
    // Darkens the ground, scenery and the leeches, snakes and gators, which are all drawn below
    // depth 19. The frog and the flying creatures sit above it, so they stay bright at night.
    this.nightShade = this.add.rectangle(0, 0, WORLD_W, WORLD_H, 0x0a1030, 0).setOrigin(0).setDepth(19);
    // Rain darkens the ground as well, and its drops are drawn over the view.
    this.rainShade = this.add.rectangle(0, 0, WORLD_W, WORLD_H, 0x0c1a22, 0).setOrigin(0).setDepth(19);
    this.rainGfx = this.add.graphics().setDepth(30).setScrollFactor(0);
    this.splashGfx = this.add.graphics().setDepth(21);
    this.placeScenery();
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
    for (let i = 0; i < 110; i++) {
      const p = randomPoint(this.terrain, ['mud', 'moss'], clearing);
      if (!p) continue;
      this.add.image(p.x, p.y, 'canopy').setDepth(3);
      this.obstacles.create(p.x, p.y, 'trunk').setDepth(4);
    }
    for (let i = 0; i < 260; i++) {
      const p = randomPoint(this.terrain, ['mud', 'moss', 'shallow']);
      if (!p) continue;
      this.add
        .image(p.x, p.y, 'reed')
        .setDepth(2)
        .setScale(Phaser.Math.FloatBetween(0.8, 1.3))
        .setRotation(Phaser.Math.FloatBetween(-0.3, 0.3));
    }
    for (let i = 0; i < 140; i++) {
      const p = randomPoint(this.terrain, ['shallow', 'deep']);
      if (!p) continue;
      this.add.image(p.x, p.y, 'lilypad').setDepth(1).setRotation(Math.random() * Math.PI * 2);
      if (Math.random() < 0.3) this.add.image(p.x + 8, p.y - 6, 'lotus').setDepth(1);
    }
    for (let i = 0; i < 16; i++) {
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
    this.frog = this.physics.add.sprite(WORLD_W / 2, WORLD_H / 2, 'frog').setDepth(20);
    this.frog.body.setCircle(14, 10, 10);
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
    const bog = randomPoint(this.terrain, ['deep'], { ...spawn, r: 400 });
    this.boss = bog ? spawnBullfrog(this, bog.x, bog.y) : null;
    if (this.boss) this.creatures.push(this.boss);
    this.placeHeron();
    spawnDuck(this);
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

  // True while the frog is below the surface, where nothing can find it.
  hidden() {
    return this.state.diving;
  }

  // Taking one of her ducklings rouses the duck, which breaks from her line.
  rouseDuck() {
    const duck = this.duck;
    if (!duck || duck.dead) return;
    duck.phase = 'charge';
  }

  update(time, delta) {
    const st = this.state;
    if (!this.ready || st.over) return;
    const dt = Math.min(delta / 1000, 0.05);
    const frog = this.frog;

    // Under the water the frog is slower, a dim outline, and out of the sight of
    // everything in the swamp. Its breath drains while it is under.
    const diving = intent.dive && isWater(terrainAt(this.terrain, frog.x, frog.y));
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

    this.updateTongue(dt);
    this.collectGems(frog);
    for (const c of this.creatures) stepCreature(this, c, dt);
    this.creatures = this.creatures.filter((c) => !c.dead);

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

    st.phaseTime -= dt;
    if (st.phaseTime <= 0) this.togglePhase();
    this.nightShade.setAlpha(st.night * 0.55);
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
      haptic('tick');
      g.destroy();
      return false;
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
      const hit = this.creatures.find(
        (c) =>
          !c.grabbed &&
          !c.dead &&
          Phaser.Math.Distance.Between(c.sprite.x, c.sprite.y, tip.x, tip.y) <= this.grabRadius(c)
      );
      if (hit) {
        tg.phase = 'back';
        if (tongueHit(this, hit) === 'grab') {
          hit.grabbed = true;
          tg.grab = hit;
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

  // Bites and stings: shake the view and flash the frog.
  hurt(n) {
    if (this.state.over) return;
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
    if (st.over) return;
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
    st.over = true;
    // A score above the stored best becomes the new best, kept on the device.
    st.newBest = st.score > st.best;
    if (st.newBest) {
      st.best = st.score;
      saveBest(st.score);
    }
    haptic('bite');
    this.frog.setVelocity(0, 0);
    this.frog.setTint(0xff7070);
    this.cameras.main.flash(300, 90, 20, 20);
    this.tweens.add({ targets: this.frog, scale: 0.2, alpha: 0.5, duration: 500, ease: 'Back.easeIn' });
  }
}
