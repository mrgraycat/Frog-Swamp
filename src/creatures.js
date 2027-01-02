// The swamp's creatures: where each kind lives, how it moves, and what happens
// when the tongue reaches it or when it reaches the frog. The swamp scene is
// passed in as `swamp`, and gives access to the frog, the terrain and the state.
import { terrainAt, randomPoint, isWater, isLand, SPEED, worldDepth, WORLD_W, WORLD_H, bossScale } from './world.js';
import { ANIMS, BULL_SCALE, BEETLE_VARIANTS, DRAGONFLY_VARIANTS, FROG_MOUTH, FROG_PLAY_SCALE, ensureFrogFrames, drawThroatPulse } from './art.js';
import { frogMouth, drawLash, drawWinding, LASH_SPEED, LASH_BACK } from './lash.js';
import { haptic } from './haptic.js';
import { sfx } from './sound.js';
import { bossMorphFor } from './boss.js';
import { accGap, accStateAt, accStyleOf, newAccBeat } from './flutter.js';
import { LURE_BOLT } from './upgrades.js';
import { MORPHS } from './morphs.js';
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
} from './frogfeel.js';

export const KINDS = {
  // Each `heal` is the share of the frog's maximum health that swallowing it
  // gives back: every creature in the swamp heals something, in proportion to
  // how hard it is to take, and any of it, even a fly, heals all the way back
  // to a full bar. The rare beetle is the biggest heal of all.
  fly: { key: 'fly', depth: 60, r: 10, points: 10, heal: 0.02, hp: 1, speed: 70 },
  dragonfly: { key: 'dragonfly', depth: 60, r: 14, points: 15, heal: 0.025, hp: 1, speed: 125 },
  firefly: { key: 'firefly', depth: 60, r: 10, points: 25, heal: 0.01, hp: 1, speed: 28 },
  // A beetle is rarer than a fly and heals far more when eaten than anything
  // else in the swamp, so it is worth seeking out once the predators have grown.
  beetle: { key: 'beetle', depth: 60, r: 11, points: 30, heal: 0.3, hp: 1, speed: 60 },
  leech: { key: 'leech', depth: 13, r: 12, points: 20, heal: 0.03, hp: 1, speed: 22 },
  snake: { key: 'snake', depth: 15, r: 14, points: 40, heal: 0.06, hp: 2, speed: 50 },
  gator: { key: 'gator', depth: 14, r: 80, points: 150, heal: 0.1, hp: 5, speed: 22 },
  bullfrog: { key: 'bullfrog', depth: 20, r: 60, points: 1000, heal: 0, hp: 12, speed: 40 },
  heron: { key: 'heron', depth: 12, r: 26, points: 80, heal: 0.07, hp: 2, speed: 0 },
  duck: { key: 'duck', depth: 13, r: 26, points: 120, heal: 0.08, hp: 3, speed: 60 },
  duckling: { key: 'duckling', depth: 13, r: 12, points: 25, heal: 0.02, hp: 1, speed: 60 },
  rival: { key: 'rival', depth: 20, r: 16, points: 100, heal: 0.05, hp: 3, speed: 90 },
  turtle: { key: 'turtle', depth: 12, r: 26, points: 70, heal: 0.07, hp: 2, speed: 12 },
  mosquito: { key: 'mosquito', depth: 61, r: 5, points: 2, heal: 0.004, hp: 1, speed: 55 },
};

// A bite, counted as a share of the frog's maximum health: the same bite takes
// the same slice of the bar however big the frog grows, so no level can ever
// one-shot it. Never less than a single point, so a mosquito still draws blood
// at the smallest bar. Every bite in the swamp goes through this — the
// predators', the bullfrog's bite, its lash and its landing croak.
function biteSize(swamp, share) {
  const max = (swamp.state && swamp.state.maxHealth) || 100;
  return Math.max(1, Math.round(max * share));
}

// Each creature that moves has a looping animation to play while it is about.
const KIND_ANIM = {
  fly: 'fly-flap',
  dragonfly: 'dragonfly-flap',
  firefly: 'firefly-flap',
  leech: 'leech-squirm',
  snake: 'snake-slither',
  gator: 'gator-swim',
  duck: 'duck-paddle',
  duckling: 'duckling-paddle',
  turtle: 'turtle-walk',
  mosquito: 'mosquito-hover'
};

// Every creature's art is drawn at twice the size it is shown at, so its edges
// and scales stay sharp when the camera zooms in. The sprites are placed at half
// scale, and anything that grows or shrinks one works from that half.
const HALF = 0.5;
// The alligator is drawn bigger than the other creatures: its own scale is
// 0.62 (its frames are 320 × 136 working units), so it reads as a heavy
// predator at about 191 px long, with the snout still landing where its bite
// reaches (100 px from the middle).
const GATOR_SCALE = 0.62;

// Where a flying beetle's shadow falls, against the beetle itself: down and to the
// right, since the light comes from the upper left through the whole swamp.
const BEETLE_SHADE_X = 9;
const BEETLE_SHADE_Y = 16;
// A beetle is drawn larger than the other bugs because its wings need the room, so
// it is shown that much smaller: it stays the size it has always been in the swamp.
const BEETLE_SCALE = 0.33;

// Snakes, crocodiles and turtles come in a few skins each, so no two of them
// look alike. The gators have six: olive bank, armoured old log, reed runner,
// dry-season tawny, slate river and the dark armoured blackwater.
const SKINS = {
  gator: ['a', 'b', 'c', 'd', 'e', 'f'],
  snake: ['a', 'b', 'c'],
  turtle: ['a', 'b', 'c']
};
// The animation a skin plays, named after its kind and its skin: `gator-b-swim`.
const SKIN_ANIM = { gator: 'swim', snake: 'slither', turtle: 'walk' };

export function createCreature(swamp, kind, x, y) {
  const def = KINDS[kind];
  const skins = SKINS[kind];
  const skin = skins ? skins[Phaser.Math.Between(0, skins.length - 1)] : '';
  // A beetle is one of its colours, and a dragonfly too, picked when it is made.
  const beetle = kind === 'beetle' ? Phaser.Math.Between(0, BEETLE_VARIANTS - 1) : -1;
  const dragonfly = kind === 'dragonfly' ? Phaser.Math.Between(0, DRAGONFLY_VARIANTS - 1) : -1;
  // A sprite rather than an image, so it can play its animation.
  const sprite = swamp.add
    .sprite(
      x,
      y,
      skin
        ? `${def.key}-${skin}-0`
        : beetle >= 0
          ? `beetle-${beetle}`
          : dragonfly >= 0
            ? `dragonfly-${dragonfly}`
            : def.key
    )
    .setDepth(def.depth);
  // Every frog in the game is drawn at the higher detail its sprite is plated
  // for, and its sprite is placed at half of that, so it stays sharp when the
  // camera zooms in. Everything else is drawn at twice the size it is shown at
  // and placed at half for the same reason.
  // The gator is its own heavier size; everything else is drawn at twice the
  // size it is shown at and placed at half.
  const base = kind === 'gator' ? GATOR_SCALE : kind === 'beetle' ? BEETLE_SCALE : HALF;
  // Some snakes are a little longer than the others, and stay as slim.
  const length = kind === 'snake' ? Phaser.Math.FloatBetween(0.9, 1.35) : 1;
  sprite.setScale(base * length, base);
  // A beetle that only flutters in the air still reads as standing on whatever is
  // under it — a tree crown, the water — unless something says how high it is. The
  // shadow is that: a soft dark spot thrown on the ground below, sorted just under
  // the beetle so it falls on the leaves or the water it is passing over.
  let shade = null;
  if (kind === 'beetle') {
    shade = swamp.add
      .image(x + BEETLE_SHADE_X, y + BEETLE_SHADE_Y, 'flying-shade')
      .setScale(0.85)
      .setAlpha(0.55)
      .setDepth(worldDepth(y + BEETLE_SHADE_Y));
    // Eaten or taken, the shadow goes with it, whichever way the sprite leaves the
    // swamp: swallowed, faded out or destroyed.
    sprite.once('destroy', () => shade.destroy());
  }
  const c = {
    kind, def, skin, sprite, shade, beetleVariant: beetle, hp: def.hp, vx: 0, vy: 0,
    timer: 0, cool: 0, grabbed: false, dead: false, glow: Math.random() * 6, night: false
  };
  // The gator's own clocks: the attack loop, the bite flash, the swim and rest
  // poses. The sprite starts on the resting frame and stepCreature moves it on.
  if (kind === 'gator') {
    c.atkT = 0;
    c.biteT = 0;
    c.swimT = Math.random() * 1.14;
    c.restT = Math.random() * 1.4;
    c.vigor = 0;
    c.chasing = false;
    c.frameKey = '0';
  }
  // A beetle flutters in its own colour's wing cases, and a dragonfly beats
  // the wings of its own colour.
  const anim =
    skin && SKIN_ANIM[kind]
      ? `${def.key}-${skin}-${SKIN_ANIM[kind]}`
      : beetle >= 0
        ? `beetle-${beetle}-flap`
        : dragonfly >= 0
          ? `dragonfly-${dragonfly}-flap`
          : KIND_ANIM[kind];
  // The gator's frames are stepped by hand in gatorPose (the attack, the bite
  // flash, the rest and the swim are all one set of textures), so no animation
  // player is started for it.
  if (kind !== 'gator' && anim && ANIMS.has(anim)) sprite.play(anim);
  wander(c);
  return c;
}

// Night's fireflies leave at dawn. One the tongue is holding stays behind as an
// ordinary firefly, and is eaten or lets go as usual.
export function fadeAway(swamp, c) {
  if (c.grabbed) {
    c.night = false;
    return;
  }
  c.dead = true;
  swamp.tweens.add({
    targets: c.sprite,
    alpha: 0,
    duration: 1200,
    onComplete: () => c.sprite.destroy()
  });
}

// Fireflies pulse. At night the pulse is brighter and a little larger.
function glow(swamp, c, dt) {
  c.glow += dt;
  const n = swamp.state.night;
  const pulse = 0.5 + 0.5 * Math.sin(c.glow * 5);
  const floor = 0.3 + 0.3 * n;
  c.sprite.setAlpha(floor + (1 - floor) * pulse);
  c.sprite.setScale(HALF * (1 + 0.4 * n * pulse + 0.025 * Math.sin(c.bob || 0)));
}

function wander(c, scale = 1) {
  const a = Math.random() * Math.PI * 2;
  c.vx = Math.cos(a) * c.def.speed * scale;
  c.vy = Math.sin(a) * c.def.speed * scale;
  c.timer = 1 + Math.random() * 2;
}

function aim(c, x, y, speed) {
  const a = Phaser.Math.Angle.Between(c.sprite.x, c.sprite.y, x, y);
  c.vx = Math.cos(a) * speed;
  c.vy = Math.sin(a) * speed;
}

// Moves the creature, and turns it round where its kind may not go. A flyer
// passes over the stone walls of the old ruins as it passes over everything
// else; a walker turns back where it meets one.
function move(swamp, c, dt, allowed, fly = false) {
  const s = c.sprite;
  const nx = s.x + c.vx * dt;
  const ny = s.y + c.vy * dt;
  const inside = nx > 0 && nx < WORLD_W && ny > 0 && ny < WORLD_H;
  // A stone wall of the old ruins stops a walker as a shore stops a swimmer:
  // it turns back where it meets the wall, and the fliers pass over it.
  const walled = !fly && swamp.wallAt && swamp.wallAt(nx, ny);
  if (inside && !walled && (!allowed || allowed(terrainAt(swamp.terrain, nx, ny)))) {
    s.x = nx;
    s.y = ny;
  } else {
    c.vx = -c.vx;
    c.vy = -c.vy;
    c.timer = 0;
  }
  if (c.vx || c.vy) s.rotation = Math.atan2(c.vy, c.vx);
}

// The rival frogs and the Boss Frog wear the faces of the player's frog, and
// move with the same feel: they breathe and blink at rest, sway on the four-
// frame walk and swim beat, crouch and stretch into a hop, squash on landing,
// lunge with a lash and gulp when they take a bug. None of it changes where a
// creature stands, how fast it moves, what can hit it or what it can hurt.
// What a rival wears: the first fifty Ad Morphs — the marsh classics, the metals
// and ores, the gemstones, the neons and the frosts — so a rival can be anything
// from a plain swamp frog to a plated or glowing one, and a swamp's crowd of
// them need never look alike. The Boss Frog keeps its own ten looks.
const RIVAL_MORPHS = MORPHS.filter((m) => m.no >= 1 && m.no <= 50);

function initFrogLook(swamp, c, base, pal, boss = false) {
  c.frogBase = base;
  c.frogPal = pal;
  c.frogBoss = boss;
  c.frogBaseScale = c.sprite.scaleX || HALF;
  c.facing = c.sprite.rotation - Math.PI / 2;
  c.frogHopT = 0;
  c.frogHopTotal = 0;
  c.frogLeapTotal = 0;
  c.frogLand = 0;
  c.frogLunge = 0;
  c.frogLungeShown = 0;
  c.frogGulp = 0;
  c.frogBlinkUntil = 0;
  c.frogNextBlink = (swamp.time ? swamp.time.now : 0) + Phaser.Math.Between(3000, 6000);
  // A boss with blades gives the same tiny baked ready-shift beat while idle;
  // the rival frogs have no animated physical add-ons, so theirs is null.
  c.frogAccStyle = boss ? accStyleOf(pal) : null;
  c.frogAccBeat = null;
  c.frogNextAcc = (swamp.time ? swamp.time.now : 0) + Phaser.Math.Between(1800, 3600);
  c.frogOrigin = { x: c.sprite.displayOriginX, y: c.sprite.displayOriginY };
  c.frogLastX = c.sprite.x;
  c.frogLastY = c.sprite.y;
  c.frogPulse = null;
  c.sprite.once('destroy', () => {
    if (c.frogPulse) {
      if (c.frogPulse.active) c.frogPulse.destroy();
      c.frogPulse = null;
    }
  });
}

function startFrogHop(c) {
  if ((c.frogHopT || 0) > 0) return;
  c.frogHopT = HOP_TIME;
  c.frogHopTotal = HOP_TIME;
  c.frogLand = 0;
}

function frogLanding(swamp, c) {
  const s = c.sprite;
  if (!s.active) return;
  const wet = isWater(terrainAt(swamp.terrain, s.x, s.y));
  if (wet) {
    if (Array.isArray(swamp.wakes)) swamp.wakes.push({ x: s.x, y: s.y, t: 0, ring: true });
  } else if (typeof swamp.landDust === 'function') {
    swamp.landDust(s.x, s.y);
  }
}

// One frame of the shared frog feel for a rival or the Boss Frog, run at the end
// of stepCreature from whatever its own brain has just decided: its movement,
// skills and attacks stay its own, and only the way it moves is shared.
function animateFrogCreature(swamp, c, dt) {
  const s = c.sprite;
  if (!s.active || !c.frogBase) return;
  const base = c.frogBaseScale;
  const pre = c.frogBase;
  const boss = !!c.frogBoss;
  c.frogLand = Math.max(0, c.frogLand - dt);
  c.frogGulp = Math.max(0, c.frogGulp - dt);
  c.frogLunge = Math.max(0, c.frogLunge - dt);
  const wasHop = c.frogHopT > 0;
  c.frogHopT = Math.max(0, c.frogHopT - dt);
  if (wasHop && c.frogHopT <= 0) {
    c.frogLand = LAND_SQUASH_TIME;
    frogLanding(swamp, c);
    if (c.frogAccStyle) {
      const now = swamp.time ? swamp.time.now : 0;
      c.frogAccBeat = newAccBeat(c.frogAccStyle, now, true);
      c.frogNextAcc = now + accGap(c.frogAccStyle);
    }
  }
  // How fast it is really getting about this frame.
  const moved = Math.hypot(s.x - c.frogLastX, s.y - c.frogLastY) / Math.max(dt, 0.001);
  c.frogLastX = s.x;
  c.frogLastY = s.y;
  const speed = Math.max(Math.hypot(c.vx || 0, c.vy || 0), moved);
  const moving = speed > 12;
  const wet = isWater(terrainAt(swamp.terrain, s.x, s.y));

  let pose = 'idle';
  if (boss) {
    if (c.phase === 'leap') pose = 'leap';
    else if (c.frogLand > 0) pose = 'land';
    else if (c.phase === 'windup' || (c.wind || 0) > 0 || c.grip) pose = 'crouch';
    else if (c.lash) pose = 'idle';
    else if (moving) pose = wet ? 'swim' : 'walk';
  } else if (c.frogHopT > 0) {
    pose = 'hop';
  } else if (c.frogLand > 0) {
    pose = 'land';
  } else if (moving) {
    pose = wet ? 'swim' : 'walk';
  }

  let sx = base;
  let sy = base;
  let tex = null;
  let animKey = null;
  let rate = 1;
  let pulse = null;
  let sway = 0;

  if (pose === 'hop') {
    const total = c.frogHopTotal || HOP_TIME;
    const elapsed = Math.max(0, total - c.frogHopT);
    const p = Phaser.Math.Clamp(1 - c.frogHopT / total, 0, 1);
    const rise = 1 + HOP_LEAP_RISE * Math.sin(Math.PI * p);
    sx = base * HOP_LEAP_NARROW * rise;
    sy = base * HOP_LEAP_STRETCH * rise;
    const step = 1 / 12;
    tex = `${pre}-hop-${elapsed < step ? 0 : elapsed < step * 2 ? 1 : 2}`;
  } else if (pose === 'leap') {
    const total = c.frogLeapTotal || 0.5;
    const left = Math.max(0, c.phaseT || 0);
    const elapsed = Math.max(0, total - left);
    const p = Phaser.Math.Clamp(1 - left / total, 0, 1);
    const rise = 1 + HOP_LEAP_RISE * Math.sin(Math.PI * p);
    sx = base * HOP_LEAP_NARROW * rise;
    sy = base * HOP_LEAP_STRETCH * rise;
    tex = `${pre}-hop-${elapsed < 1 / 12 ? 1 : 2}`;
  } else if (pose === 'crouch') {
    let k = 0;
    if (c.phase === 'windup') {
      k = Phaser.Math.Clamp(1 - Math.max(0, c.phaseT || 0) / (c.windFor || 0.4), 0, 1);
    } else if ((c.wind || 0) > 0) {
      k = Phaser.Math.Clamp(1 - Math.max(0, c.wind) / (c.lashWind || 0.4), 0, 1);
    } else if (c.grip) {
      k = 0.9;
    }
    sx = base * (1 + HOP_CROUCH_SPREAD * k);
    sy = base * (1 - HOP_CROUCH_SQUASH * k);
    tex = `${pre}-hop-0`;
  } else if (pose === 'land') {
    const k = Phaser.Math.Clamp(c.frogLand / LAND_SQUASH_TIME, 0, 1);
    sx = base * (1 + LAND_SPREAD * k);
    sy = base * (1 - LAND_SQUASH * k);
    tex = `${pre}-hop-3`;
  } else if (pose === 'walk' || pose === 'swim') {
    const key = `${pre}-${pose}`;
    if (ANIMS.has(key)) animKey = key;
    else tex = pre;
    rate =
      pose === 'walk'
        ? Phaser.Math.Clamp(speed / 185, 0.55, 1.15)
        : Phaser.Math.Clamp(speed / 120, 0.55, 1.2);
  } else {
    // At rest, it breathes and blinks like the player's frog.
    const now = swamp.time ? swamp.time.now : 0;
    const inhale = breatheAmount(now);
    const swell = BREATHE_SWELL * inhale;
    sx = base * (1 + swell);
    sy = base * (1 - swell);
    pulse = inhale;
    if (c.frogBlinkUntil && now >= c.frogBlinkUntil) c.frogBlinkUntil = 0;
    if (!c.frogBlinkUntil && now >= c.frogNextBlink) {
      c.frogNextBlink = now + Phaser.Math.Between(3000, 6000);
      if (swamp.textures.exists(`${pre}-blink`)) c.frogBlinkUntil = now + BLINK_MS;
    }
    let restTex = pre;
    if (c.frogAccStyle) {
      if (c.frogAccBeat && now >= c.frogAccBeat.end) c.frogAccBeat = null;
      if (!c.frogAccBeat && now >= c.frogNextAcc) {
        c.frogAccBeat = newAccBeat(c.frogAccStyle, now);
        c.frogNextAcc = now + accGap(c.frogAccStyle);
      }
      if (!c.frogBlinkUntil && c.frogAccBeat && accStateAt(c.frogAccBeat, now) && swamp.textures.exists(`${pre}-acc`)) {
        restTex = `${pre}-acc`;
      }
    }
    tex = c.frogBlinkUntil ? `${pre}-blink` : restTex;
  }

  if (animKey) {
    s.anims.timeScale = rate;
    const cur = s.anims.currentAnim ? s.anims.currentAnim.key : null;
    if (cur !== animKey || !s.anims.isPlaying) s.play(animKey, true);
    const frameKey = (s.anims.currentFrame && s.anims.currentFrame.textureKey) || s.texture.key || '';
    const m = /-(?:walk|swim)-([0-3])$/.exec(frameKey);
    sway = m ? swayBeat(Number(m[1])) : 0;
  } else {
    if (s.anims.isPlaying) s.anims.stop();
    const want = tex && swamp.textures.exists(tex) ? tex : pre;
    if (s.texture.key !== want) s.setTexture(want);
  }

  const facing = c.facing !== undefined ? c.facing : -Math.PI / 2;
  s.rotation = facing + Math.PI / 2 + sway * SWAY_ANGLE;
  s.setScale(sx, sy);
  if (c.frogGulp > 0) {
    const amp = gulpAmount(c.frogGulp);
    s.setScale(s.scaleX * (1 + GULP_SPREAD * amp), s.scaleY * (1 - GULP_SQUASH * amp));
  }
  const px = lungeOffset(c.frogLunge || 0);
  if (px !== c.frogLungeShown) {
    c.frogLungeShown = px;
    if (Math.abs(px) < 0.01) {
      c.frogLungeShown = 0;
      s.setDisplayOrigin(c.frogOrigin.x, c.frogOrigin.y);
    } else {
      const sxNow = s.scaleX || 1;
      const syNow = s.scaleY || 1;
      const rel = facing - s.rotation;
      const dx = (-Math.cos(rel) * px) / sxNow;
      const dy = (-Math.sin(rel) * px) / syNow;
      s.setDisplayOrigin(c.frogOrigin.x + dx, c.frogOrigin.y + dy);
    }
  }
  if (pulse !== null) {
    if (!c.frogPulse) c.frogPulse = swamp.add.graphics();
    const g = c.frogPulse;
    g.clear();
    g.setDepth((s.depth || worldDepth(s.y)) + 0.0006).setAlpha(s.alpha);
    const unit = (s.scaleX || base) * FROG_PLAY_SCALE * (boss ? BULL_SCALE : 1);
    drawThroatPulse(g, c.frogPal, s.x, s.y, facing, unit, pulse);
  } else if (c.frogPulse) {
    c.frogPulse.clear();
  }
}

// Steers a flying bug toward the line it is taking a little at a time, so it
// banks in a curve instead of snapping round, then sends it out along that line.
function bank(c, target, pace, turn, dt) {
  let diff = target - c.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  c.heading += Phaser.Math.Clamp(diff, -turn * dt, turn * dt);
  c.vx = Math.cos(c.heading) * pace;
  c.vy = Math.sin(c.heading) * pace;
}

// A flying bug hovers on quick wings, then darts, and banks toward the line it
// is taking instead of turning on the spot. `opt` gives its own pace, how long
// each beat lasts and how fast it turns: the same rhythm for the fly, the beetle
// and the firefly, only the numbers differ. It hangs over the water, darts after
// the lure, and bolts from the frog, all at the speeds it has always kept.
function flyingBug(swamp, c, dt, dist, opt) {
  const frog = swamp.frog;
  const s = c.sprite;
  if (c.dartT === undefined) {
    c.dartT = Phaser.Math.FloatBetween(0, opt.dartMax);
    c.dashing = false;
    c.bob = 0;
    c.heading = c.vx || c.vy ? Math.atan2(c.vy, c.vx) : Math.random() * Math.PI * 2;
    c.driftAngle = c.heading;
  }
  // The quick beat and the still one follow each other, so it hovers and darts.
  c.dartT -= dt;
  if (c.dartT <= 0) {
    c.dashing = !c.dashing;
    c.dartT = c.dashing
      ? Phaser.Math.FloatBetween(opt.dartMin, opt.dartMax)
      : Phaser.Math.FloatBetween(opt.hoverMin, opt.hoverMax);
  }
  const lure = swamp.lureAt ? swamp.lureAt() : null;
  const lureD = lure
    ? Phaser.Math.Distance.Between(s.x, s.y, lure.x, lure.y)
    : Infinity;
  let target;
  let pace;
  if ((c.scatter || 0) > 0) {
    // Scattered by the bullfrog's croak: it bolts straight away from it for a
    // moment, whatever the lure or the frog is doing.
    c.scatter = Math.max(0, c.scatter - dt);
    target = c.scatterA !== undefined ? c.scatterA : Math.atan2(s.y - frog.y, s.x - frog.x);
    pace = c.def.speed * BOSS_SCATTER_PACE;
    c.timer = 0.2;
  } else if (lure && lureD < lure.radius) {
    // The firefly lure draws it in: it flies to it steadily, as it always has.
    target = Phaser.Math.Angle.Between(s.x, s.y, lure.x, lure.y);
    pace = c.def.speed * 0.9;
    c.timer = 0.3;
  } else if (opt.shy && dist < 70) {
    // The frog is almost on it: it bolts away, a little slower while the
    // firefly lure is lit, exactly as fast as it has always bolted, and
    // steering out of the way so the tongue still has to follow it.
    target = Math.atan2(s.y - frog.y, s.x - frog.x);
    const bolt = lure ? LURE_BOLT : 1.1;
    pace = c.def.speed * bolt;
    c.timer = 0.4;
  } else {
    // Drifting over the swamp: a new line to fly along, chosen now and then.
    if (c.timer <= 0) {
      c.driftAngle = Math.random() * Math.PI * 2;
      c.timer = Phaser.Math.FloatBetween(opt.driftMin, opt.driftMax);
    }
    target = c.driftAngle !== undefined ? c.driftAngle : (c.driftAngle = c.heading);
    pace = c.def.speed * (c.dashing ? opt.dart : opt.hover);
  }
  bank(c, target, pace, opt.turn, dt);
  move(swamp, c, dt, null, true);
  // A bank it had to bounce off turns it back the other way.
  c.heading = Math.atan2(c.vy, c.vx);
  // As its wings beat it rises and dips a little, never enough to lose its way.
  c.bob += dt * (c.dashing ? opt.bobFast : opt.bobSlow);
  const lift = 1 + opt.bobAmp * Math.sin(c.bob);
  s.setScale((opt.base || HALF) * lift);
  // Its shadow stays on the ground under it — sorted by the ground's own measure, so
  // it falls on the leaves of a crown or the surface of the water it is passing over
  // — and shrinks and fades as the beetle rises.
  if (c.shade) {
    c.shade.setPosition(s.x + BEETLE_SHADE_X, s.y + BEETLE_SHADE_Y);
    c.shade.setDepth(worldDepth(s.y + BEETLE_SHADE_Y));
    c.shade.setScale(0.85 / lift);
    // Its shadow fades with it when the tongue takes it or it is put down.
    c.shade.setAlpha((0.55 / lift) * s.alpha);
  }
}

// The fly darts quickly and hangs a moment, and turns on a wingtip; the beetle
// is heavier and slower to turn, and the firefly drifts on gentle wings. The
// darts and the hovering come to the speed each has always kept.
const FLY_FLIGHT = {
  dart: 1.55, hover: 0.3, turn: 7.5, shy: true,
  dartMin: 0.2, dartMax: 0.5, hoverMin: 0.15, hoverMax: 0.4,
  driftMin: 0.6, driftMax: 1.8, bobFast: 16, bobSlow: 10, bobAmp: 0.03
};
const BEETLE_FLIGHT = {
  dart: 1.6, hover: 0.45, turn: 3.4, shy: true, base: BEETLE_SCALE,
  dartMin: 0.4, dartMax: 0.8, hoverMin: 0.4, hoverMax: 0.9,
  driftMin: 1.4, driftMax: 3.4, bobFast: 9, bobSlow: 5, bobAmp: 0.025
};
const FIREFLY_FLIGHT = {
  dart: 1.7, hover: 0.5, turn: 2.4, shy: false,
  dartMin: 0.5, dartMax: 1.0, hoverMin: 0.5, hoverMax: 1.1,
  driftMin: 1.5, driftMax: 3.6, bobFast: 7, bobSlow: 4, bobAmp: 0.03
};
function fly(swamp, c, dt, dist) {
  flyingBug(swamp, c, dt, dist, FLY_FLIGHT);
}

// A beetle flies about the swamp, then comes down on the mud or the moss now and
// then and walks a few steps with its cases shut, before taking off again. It never
// settles on open water: a ladybird has nothing to stand on there, and a beetle
// standing on the water was half of what made it look wrong in the first place.
const BEETLE_FLY_MIN = 5;
const BEETLE_FLY_MAX = 11;
const BEETLE_WALK_MIN = 3;
const BEETLE_WALK_MAX = 6.5;
const BEETLE_STEP = 26;

function beetle(swamp, c, dt, dist) {
  const s = c.sprite;
  if (c.beetleMode === undefined) {
    c.beetleMode = 'fly';
    c.modeT = Phaser.Math.FloatBetween(BEETLE_FLY_MIN, BEETLE_FLY_MAX);
  }
  c.modeT -= dt;
  if (c.beetleMode === 'fly') {
    flyingBug(swamp, c, dt, dist, BEETLE_FLIGHT);
    if (c.modeT <= 0) settleBeetle(swamp, c);
    return;
  }
  // On the ground: walking, sorted in with the ground it walks on, and taking off
  // again when its time is up or when the frog comes close enough to bother it.
  const walkKey = `beetle-${c.beetleVariant}-walk`;
  if (!s.anims.isPlaying || (s.anims.currentAnim && s.anims.currentAnim.key !== walkKey)) {
    s.play(walkKey, true);
  }
  const sp = BEETLE_STEP;
  s.x += Math.cos(c.walkAngle) * sp * dt;
  s.y += Math.sin(c.walkAngle) * sp * dt;
  // A little wander, so it does not walk in a dead straight line.
  c.walkAngle += (Math.random() - 0.5) * dt * 2.4;
  // It turns to face the way it is going.
  const want = c.walkAngle;
  s.rotation = Phaser.Math.Angle.RotateTo(s.rotation, want, dt * 5);
  s.setDepth(worldDepth(s.y));
  s.setScale(BEETLE_SCALE);
  if (c.shade) c.shade.setAlpha(0);
  const offEdge =
    s.x < 30 || s.y < 30 || s.x > WORLD_W - 30 || s.y > WORLD_H - 30;
  if (!isLand(terrainAt(swamp.terrain, s.x, s.y)) || offEdge) {
    // It has wandered onto the water or the edge of the world: straight up.
    takeOffBeetle(swamp, c);
    return;
  }
  if (c.modeT <= 0 || dist < 70) takeOffBeetle(swamp, c);
}

// Down it comes: onto the nearest dry ground it can find, and if there is none it
// stays up and tries again in a moment.
function settleBeetle(swamp, c) {
  const s = c.sprite;
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 30 + Math.random() * 190;
    const x = s.x + Math.cos(a) * r;
    const y = s.y + Math.sin(a) * r;
    if (x < 60 || y < 60 || x > WORLD_W - 60 || y > WORLD_H - 60) continue;
    if (!isLand(terrainAt(swamp.terrain, x, y))) continue;
    // Not under a bush: it would sink out of sight into the leaves and never be
    // found, which is no good for the rarest food in the swamp.
    let hidden = false;
    for (const bush of swamp.bushes || []) {
      if (Phaser.Math.Distance.Between(bush.x, bush.y, x, y) < 40) {
        hidden = true;
        break;
      }
    }
    if (hidden) continue;
    c.beetleMode = 'walk';
    c.modeT = Phaser.Math.FloatBetween(BEETLE_WALK_MIN, BEETLE_WALK_MAX);
    c.walkAngle = Math.atan2(y - s.y, x - s.x);
    // It comes down where it is heading, a short way off, so the landing reads as a
    // flight that ended rather than as a jump.
    s.x += Math.cos(c.walkAngle) * Math.min(40, r);
    s.y += Math.sin(c.walkAngle) * Math.min(40, r);
    s.setDepth(worldDepth(s.y));
    s.setScale(BEETLE_SCALE);
    if (c.shade) c.shade.setAlpha(0);
    return;
  }
  c.modeT = 1.5;
}

// Up it goes: back into the air, its wings out and beating, its shadow with it.
function takeOffBeetle(swamp, c) {
  const s = c.sprite;
  c.beetleMode = 'fly';
  c.modeT = Phaser.Math.FloatBetween(BEETLE_FLY_MIN, BEETLE_FLY_MAX);
  s.setDepth(c.def.depth);
  s.play(`beetle-${c.beetleVariant}-flap`, true);
}
function firefly(swamp, c, dt, dist) {
  flyingBug(swamp, c, dt, dist, FIREFLY_FLIGHT);
}

// A dragonfly hovers on quick wings, then darts, and banks toward the line it is
// taking instead of turning on the spot: it hangs over the water, darts after
// what the lure draws it to, and bolts from the frog in a burst. The darts and
// the hovering are measured to come to the speed it has always kept. What it is
// worth and how far it can be caught are not changed.
const DRAGONFLY_TURN = 4.6;
const DRAGONFLY_DART = 1.7;
const DRAGONFLY_HOVER = 0.35;
function dragonfly(swamp, c, dt, dist) {
  const frog = swamp.frog;
  const s = c.sprite;
  if (c.dartT === undefined) {
    c.dartT = Phaser.Math.FloatBetween(0, 0.7);
    c.dashing = false;
    c.bob = 0;
    c.heading = c.vx || c.vy ? Math.atan2(c.vy, c.vx) : Math.random() * Math.PI * 2;
    c.driftAngle = c.heading;
  }
  // The quick beat and the still one follow each other, so it hovers and darts.
  c.dartT -= dt;
  if (c.dartT <= 0) {
    c.dashing = !c.dashing;
    c.dartT = c.dashing
      ? Phaser.Math.FloatBetween(0.35, 0.7)
      : Phaser.Math.FloatBetween(0.3, 0.8);
  }
  const lure = swamp.lureAt ? swamp.lureAt() : null;
  const lureD = lure
    ? Phaser.Math.Distance.Between(s.x, s.y, lure.x, lure.y)
    : Infinity;
  let target;
  let pace;
  if ((c.scatter || 0) > 0) {
    // Scattered by the bullfrog's croak: it bolts straight away from it for a
    // moment, whatever the lure or the frog is doing.
    c.scatter = Math.max(0, c.scatter - dt);
    target = c.scatterA !== undefined ? c.scatterA : Math.atan2(s.y - frog.y, s.x - frog.x);
    pace = c.def.speed * BOSS_SCATTER_PACE;
    c.timer = 0.2;
  } else if (lure && lureD < lure.radius) {
    // The firefly lure draws it in: it flies to it steadily, as it always has.
    target = Phaser.Math.Angle.Between(s.x, s.y, lure.x, lure.y);
    pace = c.def.speed * 0.9;
    c.timer = 0.3;
  } else if (dist < 70) {
    // The frog is almost on it: it bolts away, a little slower while the
    // firefly lure is lit, exactly as fast as it has always bolted, and
    // steering out of the way so the tongue still has to follow it.
    target = Math.atan2(s.y - frog.y, s.x - frog.x);
    const bolt = lure ? LURE_BOLT : 1.1;
    pace = c.def.speed * bolt;
    c.timer = 0.4;
  } else {
    // Drifting over the swamp: a new line to fly along, chosen now and then.
    if (c.timer <= 0) {
      c.driftAngle = Math.random() * Math.PI * 2;
      c.timer = Phaser.Math.FloatBetween(0.8, 2.4);
    }
    target = c.driftAngle !== undefined ? c.driftAngle : (c.driftAngle = c.heading);
    pace = c.def.speed * (c.dashing ? DRAGONFLY_DART : DRAGONFLY_HOVER);
  }
  // Its body turns toward the line it is taking a little at a time, so it banks
  // in a curve instead of snapping round.
  let diff = target - c.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  c.heading += Phaser.Math.Clamp(diff, -DRAGONFLY_TURN * dt, DRAGONFLY_TURN * dt);
  c.vx = Math.cos(c.heading) * pace;
  c.vy = Math.sin(c.heading) * pace;
  move(swamp, c, dt, null, true);
  // A bank it had to bounce off turns it back the other way.
  c.heading = Math.atan2(c.vy, c.vx);
  // As its wings beat it rises and dips a little, never enough to lose its way.
  c.bob += dt * (c.dashing ? 11 : 7);
  s.setScale(HALF * (1 + 0.035 * Math.sin(c.bob)));
}

// How much further every predator in the swamp notices the frog as the levels
// climb: a little more every level, up to a quarter further from level 63 on, so
// a gator that used to ignore a frog at the edge of the screen turns toward it
// and a leech that was out of reach is on it. It costs no extra creatures, and
// the 380 px spread the refill keeps keeps it from ever feeling like an ambush.
const SENSE_STEP = 0.004;
const SENSE_MAX = 0.25;
// Past SENSE_KEEP_FROM the swamp keeps getting more alert for ever: the cap is
// lifted and every level adds SENSE_KEEP_STEP more, with no top-out, so a gator
// that sees 163 px by day at the cap sees 305 px by level 500 — the pressure
// keeps climbing even though the count of creatures stays capped for frame
// rate. The dial is the step.
const SENSE_KEEP_FROM = 63;
const SENSE_KEEP_STEP = 0.0025;

// The sense factor at a level: one at the first level, up to a quarter more at
// the cap (level 63), and past that half a quarter of a percent a level more
// with no top-out.
export function senseFactor(level) {
  const lv = Math.max(1, Number(level) || 1);
  const early = Math.min(SENSE_MAX, SENSE_STEP * (lv - 1));
  const late = Math.max(0, lv - SENSE_KEEP_FROM) * SENSE_KEEP_STEP;
  return 1 + early + late;
}

// A predator's reach at the run's level: its own reach grown by the level's
// sense factor, so everything that bites notices the frog from a little further
// the higher the run goes.
function sensed(swamp, range) {
  return range * senseFactor(swamp.state && swamp.state.bossLevel);
}

// A mutation's own reach at a level: its base reach grown by the same factor.
export function senseRange(level, range) {
  return range * senseFactor(level);
}

// How soon a predator comes back once it is eaten or felled: the swamp's food
// keeps its three seconds, but the predators come back faster as the levels
// climb — two seconds from level 25 and a second and a half from level 75 on —
// and then keep on easing below that towards nine tenths of a second by level
// 300, so the swamp keeps the weight the level gave it and keeps pressing on
// at the top. It never appears within 380 px of the frog, so a quicker return
// never lands in the frog's lap.
const PREDATOR_REFILL_FIRST = 3;
const PREDATOR_REFILL_FROM = 25;
const PREDATOR_REFILL_LATER = 75;
const PREDATOR_REFILL = 2;
const PREDATOR_REFILL_LAST = 1.5;
const PREDATOR_REFILL_FLOOR = 0.9;
const PREDATOR_REFILL_FLOOR_AT = 300;

// Seconds before the swamp's predators refill at a level.
export function predatorRefill(level) {
  const lv = Math.max(1, Number(level) || 1);
  if (lv >= PREDATOR_REFILL_FLOOR_AT) return PREDATOR_REFILL_FLOOR;
  if (lv >= PREDATOR_REFILL_LATER) {
    const k = (lv - PREDATOR_REFILL_LATER) / (PREDATOR_REFILL_FLOOR_AT - PREDATOR_REFILL_LATER);
    return PREDATOR_REFILL_LAST - (PREDATOR_REFILL_LAST - PREDATOR_REFILL_FLOOR) * k;
  }
  if (lv >= PREDATOR_REFILL_FROM) return PREDATOR_REFILL;
  return PREDATOR_REFILL_FIRST;
}

// A predator's chase is clearly slower than the frog on the same ground, so the
// frog can pull away from it: the frog moves at 185 times the ground's SPEED, so
// the snake and the leech come on at 110 times it.
const CHASE = 110;

// The swamp's predators chase a little harder as the levels climb. The first
// five levels are exactly as they have always been; after that every level adds
// a fifth of a percent to the pace of a pursuit, to a fifth faster from level
// 105 on. It is the pace of a chase alone — never a patrol, a bite, a lunge, a
// sighting, a count or a respawn, and never the Boss Frog — so a frog that has
// bought Swift feet still has the legs on a gator, and the pressure at the top
// is still numbers and ambush rather than raw speed.
const CHASE_STEP = 0.002;
const CHASE_MAX = 0.2;
const CHASE_FROM = 5;

// A predator's pursuit factor at a level: one to level five, then a fifth of a
// percent a level more, at the most a fifth faster from level 105.
export function chaseFactor(level) {
  const lv = Math.max(1, Number(level) || 1);
  return 1 + Math.min(CHASE_MAX, Math.max(0, lv - CHASE_FROM) * CHASE_STEP);
}

// How much faster a predator's pursuit is at the run's level.
function pursuit(swamp) {
  return chaseFactor(swamp.state && swamp.state.bossLevel);
}

function leech(swamp, c, dt, dist) {
  // It slides along in an inchworm's rhythm: stretching out and drawing in, its
  // body bending as it goes.
  c.wig = (c.wig || 0) + dt * 8;
  c.sprite.setScale(HALF * (0.88 + 0.2 * (0.5 + 0.5 * Math.sin(c.wig))), HALF);
  // It latches onto the nearest frog, ours or a rival, and bites there.
  const prey = preyFor(swamp, c, sensed(swamp, LEECH_SEEK));
  if (prey && !swamp.isAirborne()) {
    const pace = CHASE * SPEED[terrainAt(swamp.terrain, c.sprite.x, c.sprite.y)] * pursuit(swamp);
    approach(swamp, c, prey, dt, pace, (t) => t === 'deep', LEECH_TOUCH);
    c.sprite.rotation = Math.atan2(c.vy, c.vx) + Math.sin(c.wig * 0.5) * 0.06;
    const reach = Phaser.Math.Distance.Between(c.sprite.x, c.sprite.y, prey.x, prey.y);
    if (reach < LEECH_BITE_RANGE) {
      if (c.biteT === undefined) c.biteT = LEECH_BITE_EVERY;
      c.biteT -= dt;
      if (c.biteT <= 0) {
        // Each bite is a chunk of health, with a twitch so it reads as a bite.
        c.biteT = LEECH_BITE_EVERY;
        bitePrey(swamp, prey, LEECH_BITE_SHARE);
        flinch(swamp, c);
      }
    }
  } else if (c.timer <= 0) {
    wander(c);
  } else {
    move(swamp, c, dt, (t) => t === 'deep');
  }
}

function snake(swamp, c, dt, dist) {
  // It crawls at the nearest frog, ours or a rival, nose first, and keeps
  // coming: it never backs off, so it bumps into its prey and bites.
  c.wig = (c.wig || 0) + dt * 9;
  const prey = nearestPrey(swamp, c, sensed(swamp, SNAKE_SIGHT));
  if (prey && !swamp.isAirborne()) {
    const pace = CHASE * SPEED[terrainAt(swamp.terrain, c.sprite.x, c.sprite.y)] * pursuit(swamp);
    approach(swamp, c, prey, dt, pace, isLand, SNAKE_TOUCH);
    c.sprite.rotation = Math.atan2(c.vy, c.vx) + Math.sin(c.wig) * 0.07;
    const reach = Phaser.Math.Distance.Between(c.sprite.x, c.sprite.y, prey.x, prey.y);
    if (reach < SNAKE_BITE && c.cool <= 0) {
      c.cool = 1;
      bitePrey(swamp, prey, SNAKE_BITE_SHARE);
    }
  } else if (c.timer <= 0) {
    wander(c);
  } else {
    move(swamp, c, dt, isLand);
  }
}

// A predator comes straight at the frog and stops only when it is touching it,
// so it bumps into the frog and bites. It never backs away from the frog: a frog
// that swims into it is simply overlapping it, and it stays where it is.
function approach(swamp, c, frog, dt, speed, allowed, stopAt) {
  const s = c.sprite;
  const a = Phaser.Math.Angle.Between(s.x, s.y, frog.x, frog.y);
  const dist = Phaser.Math.Distance.Between(s.x, s.y, frog.x, frog.y);
  c.vx = Math.cos(a) * speed;
  c.vy = Math.sin(a) * speed;
  if (dist <= stopAt) return;
  const step = Math.min(dist - stopAt, speed * dt);
  const nx = s.x + Math.cos(a) * step;
  const ny = s.y + Math.sin(a) * step;
  // It keeps to the ground it may cross, so a gator stays in the water, and
  // stops at a stone wall of the old ruins rather than passing through it.
  if (
    nx > 0 &&
    nx < WORLD_W &&
    ny > 0 &&
    ny < WORLD_H &&
    !(swamp.wallAt && swamp.wallAt(nx, ny)) &&
    (!allowed || allowed(terrainAt(swamp.terrain, nx, ny)))
  ) {
    s.x = nx;
    s.y = ny;
  }
}

// How close each predator comes before it stops: close enough to be touching the
// frog and biting it, never held off at a distance. The crocodile's mouth is out
// at the end of its long snout, so it stops that much further from its middle.
const GATOR_TOUCH = 92;
// How far its snout reaches to land a bite: a reach, not the damage.
const GATOR_BITE = 100;
// The bite itself: a share of the frog's maximum health.
const GATOR_BITE_SHARE = 0.16;
const SNAKE_SIGHT = 200;
const SNAKE_TOUCH = 18;
// How close its head has to be to land a bite: a reach, not the damage.
const SNAKE_BITE = 34;
// The bite itself: a share of the frog's maximum health.
const SNAKE_BITE_SHARE = 0.07;
const DUCK_TOUCH = 24;
const DUCK_BITE = 44;
const LEECH_SEEK = 150;
const LEECH_TOUCH = 14;
const LEECH_BITE_RANGE = 40;
// Its bite is a share of the frog's maximum health, each time it bites.
const LEECH_BITE_SHARE = 0.03;
const LEECH_BITE_EVERY = 0.7;

// The gator's attack, in twelve frames: the tail's own beat while it circles, the
// mouth opening from Break through Lift to Hold while the body and lower jaw stay
// planted, the snap, a short shake, the recoil. Each frame: [body offset x, pose].
// Frames 0-1 and 10-11 are the plain swim. A chasing gator runs this fast — a
// shade over a second a cycle.
const GATOR_ATTACK = [
  [0, 'swim'], [0, 'swim'], [0, 'open1'], [0, 'open2'], [0, 'open3'], [0, 'open4'],
  [9, 'bite2'], [9, 'swim'], [9, 'swim'], [4, 'open1'], [1, 'swim'], [0, 'swim']
];
const GATOR_ATTACK_TIME = 1.05;
const GATOR_ATTACK_FRAMES = 12;

function gator(swamp, c, dt, dist) {
  // Gators go for whatever is closest: the frog, or a rival frog in the water.
  // At night they strike from further off and bite more often. They cannot
  // reach a frog that is riding on a log.
  const n = swamp.state.night;
  const prey = swamp.riding() ? null : preyFor(swamp, c, sensed(swamp, 200 + 120 * n));
  const chasing = !!(prey && !swamp.isAirborne());
  c.chasing = chasing;
  if (chasing) {
    c.wig = (c.wig || 0) + dt * 6;
    approach(swamp, c, prey, dt, (70 + 25 * n) * pursuit(swamp), isWater, GATOR_TOUCH);
    // The whole animal swims with a gentle S-sway, and in the two frames after
    // the snap it shakes its head once each way, the way a crocodile worries
    // its grip.
    let shake = 0;
    if ((c.atkT || 0) > 0) {
      const fi = Math.min(11, Math.floor((c.atkT / GATOR_ATTACK_TIME) * 12));
      if (fi === 7) shake = -0.06;
      else if (fi === 8) shake = 0.06;
    }
    c.sprite.rotation = Math.atan2(c.vy, c.vx) + Math.sin(c.wig) * 0.04 + shake;
    const reach = Phaser.Math.Distance.Between(c.sprite.x, c.sprite.y, prey.x, prey.y);
    if (reach < GATOR_BITE + 20 * n && c.cool <= 0) {
      c.cool = 1.6 - 0.6 * n;
      bitePrey(swamp, prey, GATOR_BITE_SHARE);
      // the bite starts: the attack loop takes over for one cycle
      c.atkT = 0.0001;
      c.biteT = 0.34;
      gatorPose(swamp, c);
    }
  } else if (c.timer <= 0) {
    wander(c);
  } else {
    move(swamp, c, dt, isWater);
  }
}

// The gator's frame for the moment: the attack loop while it is biting, the
// rest set while it wanders far off, otherwise the plain swim. The sprite's
// texture is swapped between frames. While the jaws open the body is planted
// (no lunge, no leg brace); the snap throws it forward in one short jab.
function gatorPose(swamp, c) {
  if (!c.sprite || !c.sprite.active) return;
  const skin = c.skin || 'a';
  const keyOf = (name) => `gator-${skin}-${name}`;
  // A chasing gator wears the harder-beating fast frames on top of the quicker
  // beat: the tail swings wider and the legs drive harder.
  const fast = (c.vigor || 0) > 0.5;
  // The lunge: each attack frame's offset slides the sprite along its own
  // snout without moving the body the game collides with, done through the
  // texture's origin (the frame's width on screen is texture width × scale).
  const lunge = (dx) => {
    const w = c.sprite.width * c.sprite.scaleX || 1;
    c.sprite.setOrigin(0.5 - dx / w, 0.5);
  };
  if ((c.atkT || 0) > 0 && c.atkT < GATOR_ATTACK_TIME) {
    const i = Math.min(
      GATOR_ATTACK_FRAMES - 1,
      Math.floor((c.atkT / GATOR_ATTACK_TIME) * GATOR_ATTACK_FRAMES)
    );
    const [dx, pose] = GATOR_ATTACK[i];
    lunge(dx);
    const swim = String(i % 8);
    // Opening stages are baked as open-1..4 (Break, Lift, Hold, Hold full); the
    // snap stays bite-2 and the grip hold stays bite-1.
    const frame =
      pose === 'bite2' ? 'bite-2'
      : pose === 'open1' ? 'open-1'
      : pose === 'open2' ? 'open-2'
      : pose === 'open3' ? 'open-3'
      : pose === 'open4' ? 'open-4'
      : pose === 'bite1' ? 'bite-1'
      : fast ? `fast-${swim}` : swim;
    if (c.frameKey !== frame) {
      c.frameKey = frame;
      c.sprite.setTexture(keyOf(frame));
    }
    return;
  }
  lunge(0);
  if ((c.cool || 0) > 0 && c.biteT > 0) {
    if (c.frameKey !== 'bite-1') {
      c.frameKey = 'bite-1';
      c.sprite.setTexture(keyOf('bite-1'));
    }
    return;
  }
  // wandering: a few lazy strokes, then it lets the water carry it for a
  // moment before beating its tail again
  const gliding = ((c.swimT || 0) % 4.6) > 3.25;
  const resting = !fast && !c.chasing && gliding;
  if (resting) {
    const idx = Math.floor(((c.restT || 0) / 1.4) * 4) % 4;
    const frame = `rest-${(idx + 4) % 4}`;
    if (c.frameKey !== frame) {
      c.frameKey = frame;
      c.sprite.setTexture(keyOf(frame));
    }
    return;
  }
  const swim = Math.floor(((c.swimT || 0) / 1.14) * 8) % 8;
  const frame = fast ? `fast-${(swim + 8) % 8}` : String((swim + 8) % 8);
  if (c.frameKey !== frame) {
    c.frameKey = frame;
    c.sprite.setTexture(keyOf(frame));
  }
}

// The bite's own flash: the open mouth, then the snap, then back to the
// closed head while the gator holds its grip on the frog.
function gatorTicks(swamp, c, dt) {
  // The gator's mood, one number: 0 idling through the weeds, 1 on the chase.
  // It eases toward whichever it should be, so a gator that catches sight of
  // the frog visibly quickens — slow, lazy strokes when alone, a fast, driving
  // beat with the fast frames when it is after the frog or biting.
  const hot = c.chasing || (c.atkT || 0) > 0 ? 1 : 0;
  c.vigor = (c.vigor || 0) + (hot - (c.vigor || 0)) * Math.min(1, dt * 5);
  const pace = 0.42 + c.vigor * 2.1;
  c.swimT = (c.swimT || 0) + dt * pace;
  c.restT = (c.restT || 0) + dt;
  if ((c.atkT || 0) > 0) {
    c.atkT += dt;
    if (c.atkT >= GATOR_ATTACK_TIME) c.atkT = 0;
  }
  if ((c.biteT || 0) > 0) {
    c.biteT -= dt;
    if (c.biteT <= 0) {
      c.biteT = 0;
      c.frameKey = null;
      c.sprite.setTexture(`gator-${c.skin || 'a'}-0`);
    }
  }
  gatorPose(swamp, c);
}

// The bullfrog roams the deep water. When the frog comes within range it crouches,
// leaps at the frog's spot, and on landing croaks a ring of sound that hurts anyone
// on the ground close by. It rests a while between attacks.
const BOSS_RANGE = 260;
const BOSS_SCALE = 1.4;
const BITE_REACH = 78;
const SHOCK_R = 150;
// Each felling makes the bullfrog bigger and stronger, and it comes back in
// another colour. Its size and health keep rising with the level, while the
// number of lashes it takes is held to its ladder. Its health is counted in the
// frog's own quick lashes rather than in points: the ladder below says how many
// it takes at a level, and the health is set to exactly that many, whatever the
// frog's lash upgrades and its growing lash damage, so the fight lasts as long
// as the ladder says at every level. Its health bar still climbs every level —
// the same count of harder lashes is more health in points — while the number
// of lashes never runs away.
const BOSS_LASHES = [
  { level: 1, lashes: 8 },
  { level: 5, lashes: 9 },
  { level: 10, lashes: 10 },
  { level: 20, lashes: 11 },
  { level: 35, lashes: 12 },
  { level: 50, lashes: 13 },
  { level: 75, lashes: 14 },
  { level: 100, lashes: 15 },
  { level: 150, lashes: 16 },
  { level: 200, lashes: 18 }
];
// Every level of the bought stronger lash cuts the fight by this share of its
// lashes, never under a handful, so the upgrade is felt on the bullfrog at
// every level without ever turning it into a quick kill.
const BOSS_LASH_CUT = 0.07;
const BOSS_LASHES_MIN = 6;
// Past level 100 the bullfrog learns a boon every BOSS_BOON_EVERY levels, each
// one a small change to how it fights — never a bigger blow — and each learned
// no more often than its stack says: never repeating until every boon that still
// has room has been learned once, so the difficulty keeps creeping for hundreds
// of levels without any single change ever being large. They are kept in the
// registry with the boss's look, so they carry across the levels of a run, and a
// new run begins with none.
const BOSS_BOON_FROM = 100;
const BOSS_BOON_EVERY = 25;
export const BOSS_BOONS = [
  { key: 'leap', label: 'Swift leap', max: 3 },
  { key: 'tireless', label: 'Tireless', max: 3 },
  { key: 'throat', label: 'Quick throat', max: 3 },
  { key: 'croak', label: 'Long croak', max: 3 },
  { key: 'stalker', label: 'Stalker', max: 3 },
  { key: 'chain', label: 'Chain', max: 2 },
  { key: 'relentless', label: 'Relentless', max: 3 }
];
// The most boons the bullfrog can ever have learned: every stack of every boon.
export const BOSS_BOON_MAX = BOSS_BOONS.reduce((n, b) => n + b.max, 0);
// The second tier (10j): once all twenty stacks are learned (level 600), the
// bullfrog learns a new trick every BOSS_BOON2_EVERY levels with no top-out —
// each one a new thing it can do with its own floor, never another stack of
// the same: a longer arm and a quicker eye, a restless charge, a twin croak, a
// deeper grip and feeding. The ones that break a player's tool (the two-hop
// grip, the second ring) arrive late and are seen coming.
const BOSS_BOON2_FROM = 600;
const BOSS_BOON2_EVERY = 50;
export const BOSS_BOON2 = [
  { key: 'longarm', label: 'Long arm', max: 3 },
  { key: 'quickeye', label: 'Quick eye', max: 3 },
  { key: 'restless', label: 'Restless', max: 3 },
  { key: 'twincroak', label: 'Twin croak', max: 3 },
  { key: 'deepgrip', label: 'Deep grip', max: 2 },
  { key: 'feeding', label: 'Feeding', max: 2 }
];
// The most stacks of the second tier there are.
export const BOSS_BOON2_MAX = BOSS_BOON2.reduce((n, b) => n + b.max, 0);
// What one stack of each second-tier boon does: a longer arm is 2 px more on
// its tongue's tip, a quicker eye 0.03 s more lead on the frog's movement, a
// restless charge 0.2 s less on its dodge (never under 2 s), a twin croak one
// more ring a fifth of a second later at half the reach, a deep grip one more
// hop to break (never more than three hops), and feeding a lash of its health
// back a second sooner (never under 3 s).
const BOON2_LONGARM = 2;
const BOON2_QUICKEYE = 0.03;
const BOON2_RESTLESS = 0.2;
const BOON2_TWIN = 0.2;
const BOON2_TWIN_REACH = 0.5;
const BOON2_FEED_STEP = 1;
const BOSS_BOON2_DODGE_MIN = 2;
const BOSS_BOON2_FEED_MIN = 3;
const BOSS_BOON2_HOPS_MAX = 3;
// What one stack of each boon does: a faster leap and a faster hunt, a shorter
// rest and a faster throat, a wider croak, another leap in a chain, and a
// shorter moment open after an attack — all of them held to the floors below.
const BOON_LEAP = 0.08;
const BOON_TIRELESS = 0.1;
const BOON_THROAT = 0.1;
const BOON_CROAK = 0.08;
const BOON_STALKER = 0.08;
const BOON_RELENTLESS = 0.1;
// The ladder's own floors are 1.2 s for its rest and its throat, and 0.5 s for
// the moment it is open after an attack. The boons that shave those times go a
// little below the ladder's floors — never under 0.9 s for the rest or the
// throat — so every stack of them is felt, and every attack is still telegraphed
// and still leaves a moment to answer it.
const BOSS_BOON_REST_MIN = 0.9;
const BOSS_BOON_LASH_MIN = 0.9;

// How many boons the bullfrog has learned by a level: one every 25 levels past
// 100, and never more than every stack of every boon.
export function bossBoonCount(level) {
  const lv = Math.max(1, Number(level) || 1);
  return Math.min(BOSS_BOON_MAX, Math.floor(Math.max(0, lv - BOSS_BOON_FROM) / BOSS_BOON_EVERY));
}

// How many second-tier boons it has learned by a level: one every 50 levels
// past 600, once the first tier is full, and never more than every stack.
export function bossBoon2Count(level) {
  const lv = Math.max(1, Number(level) || 1);
  return Math.min(BOSS_BOON2_MAX, Math.floor(Math.max(0, lv - BOSS_BOON2_FROM) / BOSS_BOON2_EVERY));
}

// The boons learned so far, drawn one at a time in turn from the boons that
// still have room, and kept in the registry so they carry across the levels of
// a run: a life spent keeps them, and a new run begins with none. The first
// tier is learned first, and the second tier only once all twenty stacks of it
// are in.
export function bossBoons(registry, level) {
  const want1 = bossBoonCount(level);
  const want2 = bossBoon2Count(level);
  if (!registry) return [];
  let list = registry.get('bossBoons');
  if (!Array.isArray(list)) list = [];
  const is1 = (k) => BOSS_BOONS.some((b) => b.key === k);
  const is2 = (k) => BOSS_BOON2.some((b) => b.key === k);
  list = list.filter((k) => is1(k) || is2(k));
  let first = list.filter(is1);
  let second = list.filter(is2);
  if (first.length > want1) first = first.slice(0, want1);
  if (second.length > want2) second = second.slice(0, want2);
  const draw = (pool, have, want) => {
    while (have.length < want) {
      const room = pool.filter((b) => have.filter((k) => k === b.key).length < b.max);
      if (!room.length) break;
      have.push(room[Math.floor(Math.random() * room.length)].key);
    }
  };
  draw(BOSS_BOONS, first, want1);
  draw(BOSS_BOON2, second, want2);
  const out = first.concat(second);
  registry.set('bossBoons', out);
  return out;
}

// What the bullfrog's boons add up to: how many times each one has been
// learned, by its key.
function boonStacks(registry, level) {
  const stacks = {};
  for (const b of BOSS_BOONS) stacks[b.key] = 0;
  for (const b of BOSS_BOON2) stacks[b.key] = 0;
  for (const k of bossBoons(registry, level)) if (stacks[k] !== undefined) stacks[k] += 1;
  return stacks;
}
// Its bite, its lash and its landing croak each take a share of the frog's own
// maximum health, so they keep pace with the frog as it grows rather than
// capping out as flat numbers. Each share climbs a little with the levels and
// then stops at a cap, so no blow can ever one-shot the frog however far the
// levels carry the bullfrog: the bite tops out at a fifth of the bar, the lash
// at a sixth and the croak at just under a fifth.
const BOSS_BITE_SHARE = 0.13;
const BOSS_BITE_SHARE_STEP = 0.0025;
const BOSS_BITE_SHARE_CAP = 0.2;
// Its lash: a tenth at first, a fifth of a point more each level past 20, and
// no more than a sixth of the bar from level 45 on.
const BOSS_TONGUE_SHARE = 0.1;
const BOSS_TONGUE_SHARE_STEP = 0.002;
const BOSS_TONGUE_SHARE_CAP = 0.15;
// Its landing croak: a sixth at first, a fifth of a point more each level past
// 30, and no more than just under a fifth of the bar from level 50 on.
const BOSS_CROAK_SHARE = 0.15;
const BOSS_CROAK_SHARE_STEP = 0.002;
const BOSS_CROAK_SHARE_CAP = 0.19;
// The level each of the three shares starts climbing from.
const BOSS_BITE_SHARE_FROM = 20;
const BOSS_TONGUE_SHARE_FROM = 20;
const BOSS_CROAK_SHARE_FROM = 30;
// After the bullfrog lands a blow on the frog, this long before it can land
// another: a landing's bite and croak, or a lash and the bite that follows it,
// can never land in the same moment, and the frog always gets a moment between.
const BOSS_GRACE = 0.9;
// The dodge: from level 20 the bullfrog can slip sideways out of the way of
// the frog's lash when its charge is ready, and the charge takes a moment to
// come back — a little shorter as the levels climb, never under its floor. It
// fires on the frame the lash would have landed; it only ever slips at a lash
// while it is down to its roam (never open, winding, lashing or holding the
// frog, so a lash landed in its opening or while its tongue is out always
// lands), it slides BOSS_DODGE_STEP px sideways over BOSS_DODGE_TIME — about
// 500 px/s — and its charge starts coming back at once. The dodge costs it the
// counter and the open window: the lash it slipped runs on, and the next one
// lands in its opening.
const BOSS_DODGE_AT = 20;
const BOSS_DODGE_FROM = 3.5;
const BOSS_DODGE_MIN = 2.6;
const BOSS_DODGE_TIME = 0.22;
const BOSS_DODGE_STEP = 110;
// From BOSS_LAND level on it walks out of the deep water onto the land after the
// frog, so backing away onto the mud is no escape from it. From BOSS_TONGUE level
// on it also lashes a heavy tongue of its own, which does less than its bite.
const BOSS_LAND = 5;
const BOSS_TONGUE = 10;
const BOSS_TONGUE_RANGE = 330;
// The bullfrog winds its lash before it lets it out, for long enough to be seen
// and dodged: it gathers, the tongue is drawn back in its mouth and it gives a
// low croak, all before the tongue goes anywhere. A frog that hops, dives, slips
// into a bush or simply keeps moving in that moment is missed. The ladder says
// how long it winds at a level, and no level winds faster than its floor.
const BOSS_WIND_AT = 0.55;
const BOSS_WIND_MIN = 0.3;
// After every lash it fires, the bullfrog must charge its throat again for this
// long before it can wind another: it can never pull the frog in twice in quick
// succession, so every lash leaves the frog a moment to get clear of it. Each
// level's ladder says how long it charges its throat; no level charges faster
// than a second and a fifth.
const BOSS_TONGUE_COOL = 1.8;
const BOSS_LASH_MIN = 1.2;
// The tongue is aimed where the frog will be by the time the lash arrives, not
// where it was when it was let out, so a frog holding a straight line is taken.
const BOSS_LEAD = 0.32;
// The tip takes the frog within this of it: the width of the tongue's catch
// strip, that far each side of its line. It starts at BOSS_TIP_AT and grows on
// the ladder with the level, and the ring drawn on the water is the width it
// really catches, so stepping off the strip is still the answer.
const BOSS_TIP_AT = 34;
// The landing croak is a ring travelling out from the bullfrog: it hurts the
// frog only when the ring reaches it, over about this long at the very edge, so
// a frog that hops as the ring comes or steps out before it arrives is missed.
// The ladder quickens the ring with the level, never under its floor.
const BOSS_WAVE_AT = 300;
const BOSS_WAVE_MIN = 210;
// The crouch before the first leap, and the shorter one before each leap that
// follows in the same chain. The ladder shortens the crouch with the level,
// never under its floor.
const BOSS_WINDUP_AT = 0.7;
const BOSS_WINDUP_MIN = 0.32;
const BOSS_CHAIN_WINDUP_MIN = 0.25;
// How long a leap is in the air, and the shortest leap there is: the leap flies
// to the spot the stomp ring marked, over this long at most.
const BOSS_LEAP_TIME = 0.5;
const BOSS_LEAP_MIN = 0.12;
// The wall hop (B4): out of the water on the land, when a stone wall of the
// old ruins stands between it and the frog, it crouches with a croak and hops
// the wall after the frog. The hop is a fixed two and a half tiles — the wall's
// own tile plus its body beyond it at every size — and takes this long to come
// back before it can hop again.
const BOSS_WALL_HOP = 300;
const BOSS_WALL_HOP_COOL = 2.6;
// The answer when the frog's tongue lands: it turns and fights straight back,
// with this long to be read and got away from. The ladder shortens it with the
// level, never under its floor.
const BOSS_COUNTER_AT = 0.5;
const BOSS_COUNTER_MIN = 0.28;
// How long a hunter walks to the last spot it saw the frog and waits there
// while the frog stays hidden, before it goes back to wandering the swamp.
const BOSS_SNIFF = 2;
// A lash that catches the frog reels it in toward the bullfrog at this pace, for
// LASH_DRAG_TIME seconds, so the frogs end up face to face. The frog's own
// movement is decided by the swamp, which reads LASH_DRAG while the pull holds.
export const LASH_DRAG = 520;
const LASH_DRAG_TIME = 0.35;
// At BOSS_HUNTER it stops roaming and hunts the frog down across the whole swamp.
const BOSS_HUNTER = 25;
const BOSS_HUNT = 46;
// The chase (10e): from BOSS_HUNTER the hunter walks the frog down at this
// ladder instead of the 46 → 62 px/s cap it had, climbing to the frog's own
// pace and past it — level with the frog on the moss at 125, and faster than
// the frog everywhere at 150. Past BOSS_CHASE_FROM it keeps climbing half a
// pixel a second a level with no top-out, so the gap closes for ever and
// running off to eat stops being a way to get clear.
const BOSS_CHASE_FROM = 150;
const BOSS_CHASE_STEP = 0.5;
const BOSS_CHASE = [
  { level: BOSS_HUNTER, pace: 46 },
  { level: 35, pace: 65 },
  { level: 50, pace: 95 },
  { level: 65, pace: 120 },
  { level: 80, pace: 145 },
  { level: 100, pace: 175 },
  { level: 125, pace: 185 },
  { level: 150, pace: 200 }
];
// The chase hop (10e): from BOSS_HOP_AT the hunter hops after the frog when it
// is beyond its attack range (BOSS_RANGE) and inside the hop's own reach. Its
// tell is the crouch — the leap's own pose, only shorter — and no ring is
// drawn, because the hop is not aimed at a spot but at where the frog is
// going: its position led by its own velocity, never further than the hop
// reaches. Its reach, its cooldown and its crouch climb the ladder as the
// levels go, so the frog cannot simply outrun the chase once it begins.
const BOSS_HOP_AT = 35;
const BOSS_HOP = [
  { level: BOSS_HOP_AT, reach: 300, cool: 3.5, crouch: 0.4 },
  { level: 50, reach: 340, cool: 3.0, crouch: 0.38 },
  { level: 65, reach: 380, cool: 2.6, crouch: 0.36 },
  { level: 80, reach: 420, cool: 2.2, crouch: 0.34 },
  { level: 100, reach: 460, cool: 1.8, crouch: 0.32 },
  { level: 125, reach: 500, cool: 1.6, crouch: 0.3 },
  { level: 150, reach: 540, cool: 1.4, crouch: 0.28 }
];
// How far a chase hop leads the frog's movement: the spot it lands on is where
// the frog will be in this many seconds of its velocity, so turning, stopping
// or hopping as the crouch ends leaves it behind.
const BOSS_HOP_LEAD = 0.2;
const BOSS_HOP_LEAD_FROM = 100;
const BOSS_HOP_LEAD_HIGH = 0.25;
// Past BOSS_STRONG_FROM the bullfrog quickens, with no top-out for its health
// (counted in the frog's own lashes, which climb every level): its leap and its
// landing croak speed up and widen a little with every level, but only up to
// their caps. The chase pace above has no cap of its own.
const BOSS_STRONG_FROM = 20;
const BOSS_DASH_STEP = 2;
const BOSS_DASH_SURGE = 40;
const BOSS_DASH_LEVELS = 8;
// The floors the ladder never goes below: it always rests this long between
// its leaps, and stays open at least a moment after every attack.
const BOSS_REST_MIN = 1.2;
const BOSS_RECOVER_MIN = 0.5;
// From BOSS_TONGUE_LONG on its tongue grows longer with every level, with no
// top-out, so it reaches further than any frog can swim out of.
const BOSS_TONGUE_LONG = 30;
const BOSS_TONGUE_STEP = 12;
// The bullfrog's aggression at every level, all of it in this one table. Each row
// is from its level on, and carries the rows above it unless it names its own, so
// a level reads down the table to what it has gathered so far:
//   rest     seconds it rests between its leaps (never under BOSS_REST_MIN);
//   leaps    leaps in a row before it rests;
//   lash     seconds it charges its throat after a lash (never under BOSS_LASH_MIN);
//   croak    how much wider its landing croak reaches than it always did;
//   recover  seconds it is open after an attack, for a lash to land an extra hit;
//   rageAt   the share of its health under which it rages (a shorter rest);
//   wind     seconds it winds its lash before letting it go (never under BOSS_WIND_MIN);
//   crouch   seconds it crouches before a leap (never under BOSS_WINDUP_MIN);
//   counter  seconds it winds its answer after a hit (never under BOSS_COUNTER_MIN);
//   wave     milliseconds its landing croak's ring takes at its edge (never under BOSS_WAVE_MIN);
//   tip      pixels each side of its tongue's line that catch the frog;
//   spot     whether the spot a leap will land on is marked as the crouch begins;
//   lead     seconds of lead a leap takes on where the frog is going;
//   dodge    seconds the dodge's charge takes to come back (0: it cannot dodge);
//   land, tongue, hunter   what it can do from this level on.
// Nothing about the frog's own speed, health or tongue is here, so the ramp is
// felt as the boss getting bolder rather than the player getting weaker.
const BOSS_RAMP = [
  {
    level: 1,
    rest: 2.5,
    leaps: 1,
    lash: 1.8,
    croak: 1,
    recover: 1.1,
    wind: BOSS_WIND_AT,
    crouch: BOSS_WINDUP_AT,
    counter: BOSS_COUNTER_AT,
    wave: BOSS_WAVE_AT,
    tip: BOSS_TIP_AT
  },
  { level: BOSS_LAND, rest: 2.4, land: true },
  { level: BOSS_TONGUE, rest: 2.3, tongue: true },
  { level: 15, rest: 2.2 },
  { level: 20, rest: 1.9, leaps: 2, recover: 0.9, rageAt: 0.5, dodge: BOSS_DODGE_FROM },
  { level: BOSS_HUNTER, rest: 1.85, hunter: true },
  { level: 30, rest: 1.8, croak: 1.3, lash: 1.75, wind: 0.5, crouch: 0.6, counter: 0.42, wave: 270, tip: 38, spot: false },
  { level: 40, rest: 1.7, leaps: 3, lash: 1.7, wind: 0.42, crouch: 0.52, counter: 0.38, wave: 250 },
  { level: 50, rest: 1.6, croak: 1.35, lash: 1.6, rageAt: 0.6, wind: 0.38, crouch: 0.47, counter: 0.35, wave: 235, tip: 42, lead: 0.2, dodge: 3.2 },
  { level: 60, rest: 1.5, lash: 1.5, croak: 1.4, recover: 0.7, wind: 0.35, crouch: 0.42, counter: 0.32, wave: 220 },
  { level: 70, tip: 46 },
  { level: 75, rest: 1.4, lash: 1.4, wind: 0.32, crouch: 0.37, counter: 0.3, wave: 215, lead: 0.25, dodge: 3.0 },
  { level: 100, rest: 1.2, lash: 1.2, wind: 0.3, crouch: 0.32, counter: 0.28, wave: 210, tip: 50, dodge: BOSS_DODGE_MIN }
];

// What the bullfrog is at a level: its row of the table, with what the rows
// above it gave it unless the row names its own.
function bossRamp(level) {
  const out = {
    rest: 2.5,
    leaps: 1,
    lash: 1.8,
    croak: 1,
    recover: 1.1,
    rageAt: 0,
    wind: BOSS_WIND_AT,
    crouch: BOSS_WINDUP_AT,
    counter: BOSS_COUNTER_AT,
    wave: BOSS_WAVE_AT,
    tip: BOSS_TIP_AT,
    spot: true,
    lead: 0,
    dodge: 0,
    land: false,
    tongue: false,
    hunter: false
  };
  for (const row of BOSS_RAMP) {
    if (level < row.level) break;
    Object.assign(out, row);
  }
  return out;
}

// The hunter's chase pace at a level: read down the chase ladder, and past
// BOSS_CHASE_FROM it keeps climbing with no top-out.
export function bossChase(level) {
  const lv = Math.max(1, Number(level) || 1);
  let pace = BOSS_HUNT;
  for (const row of BOSS_CHASE) {
    if (lv < row.level) break;
    pace = row.pace;
  }
  return pace + Math.max(0, lv - BOSS_CHASE_FROM) * BOSS_CHASE_STEP;
}

// The chase hop at a level: its reach, its cooldown, its crouch tell and how
// far it leads the frog's movement — or none of them before BOSS_HOP_AT.
export function bossHop(level) {
  const lv = Math.max(1, Number(level) || 1);
  let hop = null;
  for (const row of BOSS_HOP) {
    if (lv < row.level) break;
    hop = row;
  }
  if (!hop) return { reach: 0, cool: 0, crouch: 0, lead: 0 };
  return {
    reach: hop.reach,
    cool: hop.cool,
    crouch: hop.crouch,
    lead: lv >= BOSS_HOP_LEAD_FROM ? BOSS_HOP_LEAD_HIGH : BOSS_HOP_LEAD
  };
}

// What the bullfrog's tells are at a level: how long it winds its lash, how
// long it crouches before a leap and before each leap in a chain, how long its
// answer winds after a hit, how many milliseconds its landing croak's ring
// takes to reach its edge, and how many pixels each side of its line catch the
// frog. Every one is read from the one ladder above and held to its floor, and
// it is shown here so the check script can read the whole table without
// starting a fight. Its chase pace and its chase hop are read from their own
// ladders beside it.
export function bossTempo(level) {
  const lv = Math.max(1, Number(level) || 1);
  const ramp = bossRamp(lv);
  const crouch = Math.max(BOSS_WINDUP_MIN, ramp.crouch);
  const hop = bossHop(lv);
  return {
    wind: Math.max(BOSS_WIND_MIN, ramp.wind),
    crouch,
    chain: Math.max(BOSS_CHAIN_WINDUP_MIN, crouch * 0.8),
    counter: Math.max(BOSS_COUNTER_MIN, ramp.counter),
    wave: Math.max(BOSS_WAVE_MIN, ramp.wave),
    tip: ramp.tip,
    spot: ramp.spot !== false,
    lead: ramp.lead || 0,
    dodge: ramp.dodge > 0 ? Math.max(BOSS_DODGE_MIN, ramp.dodge) : 0,
    chase: bossChase(lv),
    hop: hop.reach,
    hopCool: hop.cool,
    hopCrouch: hop.crouch,
    hopLead: hop.lead
  };
}

// How long it rests after a run of leaps: its level's rest, or less while it
// rages under its rage share of health, never under the floor.
function restFor(c) {
  const raging = c.rageAt > 0 && c.hp <= c.maxHp * c.rageAt;
  return Math.max(BOSS_REST_MIN, raging ? c.rest * 0.7 : c.rest);
}

// What the swamp says when the bullfrog comes back at a level that teaches it
// something new: onto the land, its lash, hunting the frog down, the leap that
// stops marking its spot, the leap that leads where the frog is going, the hop
// after the frog, the blows that grow heavier from 80, the first blow that
// fells a full bar at about 220, the fight that grows longer past 200, and the
// croak that rouses the swamp from 100. Nothing new ever comes at the frog
// unannounced.
export function bossUnlock(level) {
  if (level === BOSS_LAND) return 'The boss frog can follow you onto the land.';
  if (level === BOSS_TONGUE) return 'The boss frog has learned to lash its tongue: hop free of its grip or be crushed.';
  if (level === BOSS_DODGE_AT) return 'The boss frog has learned to slip your lash: strike again while it is open.';
  if (level === BOSS_HUNTER) return 'The boss frog has become a hunter: it will find you.';
  if (level === BOSS_HOP_AT) return 'The boss frog has learned to hop after you.';
  if (level === 30) return 'The boss frog no longer marks where it will land: watch it crouch.';
  if (level === 50) return 'The boss frog leaps where you are going.';
  if (level === BOSS_HEFT_AT) return 'The boss frog\'s blows grow heavier with every level.';
  if (level === BOSS_LETHAL_AT) return 'The boss frog\'s blows can kill you in one now.';
  if (level === BOSS_BITE_LETHAL_AT) return 'The boss frog\'s bite can take you down in one bite.';
  if (level === BOSS_LASH_SLOPE_FROM) return 'The boss frog\'s fight grows longer with every level.';
  if (level === BOSS_ROUSE_AT) return 'The boss frog\'s croak rouses the swamp, and it feeds whenever you leave it be.';
  return '';
}

// The stomp ring: the spot the leap will land on is locked the moment the crouch
// begins, a gold ring marks that spot and a second ring closes in on it over the
// crouch, so the moment of the leap can be read off it and stepping out of the
// ring is a real answer rather than a guess.
const STOMP_R = BITE_REACH;
function stompRing(swamp, c, time) {
  const g = swamp.add.graphics().setDepth(6);
  const x = c.landX;
  const y = c.landY;
  swamp.tweens.addCounter({
    from: 0,
    to: 1,
    duration: time * 1000,
    ease: 'Linear',
    onUpdate: (tw) => {
      const v = tw.getValue();
      g.clear();
      g.lineStyle(3, 0xf2c230, 0.35 + 0.5 * v);
      g.strokeCircle(x, y, STOMP_R);
      g.fillStyle(0xf2c230, 0.05 + 0.12 * v);
      g.fillCircle(x, y, STOMP_R);
      g.lineStyle(2, 0xfff0b0, 0.7);
      g.strokeCircle(x, y, STOMP_R * (2.3 - 1.3 * v));
    },
    onComplete: () => {
      g.clear();
      g.lineStyle(4, 0xfff0b0, 0.9);
      g.strokeCircle(x, y, STOMP_R);
      swamp.tweens.add({ targets: g, alpha: 0, duration: 160, onComplete: () => g.destroy() });
    }
  });
}

// The reach ring: from level 30 the leap no longer marks the spot it will land
// on. A gold ring of the leap's own reach is drawn round the bullfrog — the
// ground it can land on — and a second ring closes in over the crouch, so the
// moment the leap comes is read off it while the spot it will land on is not
// shown.
function reachRing(swamp, c, time, reach) {
  const g = swamp.add.graphics().setDepth(6);
  const s = c.sprite;
  swamp.tweens.addCounter({
    from: 0,
    to: 1,
    duration: time * 1000,
    ease: 'Linear',
    onUpdate: (tw) => {
      const v = tw.getValue();
      g.clear();
      g.lineStyle(3, 0xf2c230, 0.3 + 0.4 * v);
      g.strokeCircle(s.x, s.y, reach);
      g.fillStyle(0xf2c230, 0.03 + 0.06 * v);
      g.fillCircle(s.x, s.y, reach);
      g.lineStyle(2, 0xfff0b0, 0.7);
      g.strokeCircle(s.x, s.y, reach * (1.6 - 0.6 * v));
    },
    onComplete: () => {
      g.clear();
      g.lineStyle(4, 0xfff0b0, 0.9);
      g.strokeCircle(s.x, s.y, reach);
      swamp.tweens.add({ targets: g, alpha: 0, duration: 160, onComplete: () => g.destroy() });
    }
  });
}

// Where a leap lands: the frog's spot as it stands now — led by where it is
// going once the leap leads (from level 50) or the chase hop leads (from level
// 35) — never further than the leap or the hop reaches, and before it can walk
// on the land never past the water's edge.
function leapSpot(swamp, c, reach, lead = c.leapLead || 0) {
  const s = c.sprite;
  const frog = swamp.frog;
  let tx = frog.x;
  let ty = frog.y;
  if (lead > 0 && frog.body) {
    const fv = frog.body.velocity;
    if (fv.x || fv.y) {
      tx += fv.x * lead;
      ty += fv.y * lead;
    }
  }
  const a = Phaser.Math.Angle.Between(s.x, s.y, tx, ty);
  let fly = Math.min(Phaser.Math.Distance.Between(s.x, s.y, tx, ty), reach);
  if (!c.land) {
    let at = 0;
    while (at < fly) {
      const step = Math.min(8, fly - at);
      const px = s.x + Math.cos(a) * (at + step);
      const py = s.y + Math.sin(a) * (at + step);
      if (!isWater(terrainAt(swamp.terrain, px, py))) break;
      at += step;
    }
    fly = at;
  }
  let lx = s.x + Math.cos(a) * fly;
  let ly = s.y + Math.sin(a) * fly;
  // A leap or a hop lands clear of any wall: the spot is stepped back out of
  // the stone, so the bullfrog never lands inside a wall cell.
  if (swamp.wallAt && swamp.wallAt(lx, ly)) {
    for (let back = 8; back <= fly; back += 8) {
      const bx = s.x + Math.cos(a) * (fly - back);
      const by = s.y + Math.sin(a) * (fly - back);
      if (!swamp.wallAt(bx, by)) {
        lx = bx;
        ly = by;
        break;
      }
    }
  }
  return { x: lx, y: ly };
}

// The crouch before a leap. Below level 30 the landing spot is locked where the
// frog stands as the crouch begins — or as far as the leap reaches when the
// frog is further off than that — the stomp ring is drawn on it, and the leap
// flies there. From level 30 the spot is not marked: the reach ring is drawn
// instead and the spot is locked as the crouch ends, where the frog is then.
function startWindup(swamp, c, time) {
  const s = c.sprite;
  const reach = (c.dash || 340) * BOSS_LEAP_TIME;
  c.phase = 'windup';
  c.phaseT = time;
  c.windFor = time;
  c.chase = false;
  c.vx = 0;
  c.vy = 0;
  animateBoss(c, 'crouch');
  if (c.spotLock === false) {
    c.landX = undefined;
    c.landY = undefined;
    reachRing(swamp, c, time, reach);
    return;
  }
  const p = leapSpot(swamp, c, reach);
  c.landX = p.x;
  c.landY = p.y;
  stompRing(swamp, c, time);
}

// The chase hop's crouch: the leap's own pose and scale, turned to the frog,
// with no ring on the water — the hop is not aimed at a marked spot but at
// where the frog is going, and the spot is locked as the crouch ends.
function startChase(c, time) {
  c.phase = 'windup';
  c.phaseT = time;
  c.windFor = time;
  c.chase = true;
  c.leapsLeft = 1;
  c.vx = 0;
  c.vy = 0;
  c.landX = undefined;
  c.landY = undefined;
  animateBoss(c, 'crouch');
}

// How many levels past BOSS_STRONG_FROM the bullfrog has come back at: each of
// them adds strength, with no top-out.
function bossSurge(level) {
  return Math.max(0, (Number(level) || 1) - BOSS_STRONG_FROM);
}

// A share that climbs a step a level past `from` and then stops at `cap`.
function shareUpTo(level, from, step, base, cap) {
  return base + Math.min(Math.max(0, level - from) * step, cap - base);
}

// The wall (10f): from BOSS_HEFT_AT the shares stop capping and every blow
// grows heavier — each level past 80 adds BOSS_HEFT_STEP of the frog's bar to
// every blow, so the blows that could never fell the frog begin to, and the
// fight at the top becomes a no-hit run. The printed share stops at
// BOSS_HEFT_PRINT so nothing reads silly; a share of the whole bar or more is
// always lethal. Iron hide still takes its share off every hit, as it did.
const BOSS_HEFT_AT = 80;
const BOSS_HEFT_STEP = 0.005;
const BOSS_HEFT_PRINT = 1.2;
// The levels the heft brings the first blows to the whole bar: the chomp of the
// grip reaches a share of the whole bar at BOSS_LETHAL_AT (0.3 + 0.005 × 140 =
// 1.0 at level 220) and fells a frog at full health in one, then the bite at
// BOSS_BITE_LETHAL_AT (240), the croak at 242 and the lash at 250. Iron hide
// still takes its share off every hit, so with Iron hide 3 the chomp is lethal
// a little later (level 256).
const BOSS_LETHAL_AT = 220;
const BOSS_BITE_LETHAL_AT = 240;

// How much heavier every blow is at a level, as a share of the frog's bar.
export function bossHeft(level) {
  const lv = Math.max(1, Number(level) || 1);
  return Math.max(0, lv - BOSS_HEFT_AT) * BOSS_HEFT_STEP;
}

// What the bullfrog's three blows take from the frog at a level: shares of its
// maximum health, each climbing a little with the levels and then stopping at
// its cap — and past BOSS_HEFT_AT every blow growing heavier with the level,
// so none of them is a fixed slice of the bar any more.
export function bossShares(level) {
  const lv = Math.max(1, Number(level) || 1);
  const heft = bossHeft(lv);
  const up = (from, step, base, cap) => Math.min(BOSS_HEFT_PRINT, shareUpTo(lv, from, step, base, cap) + heft);
  return {
    bite: up(BOSS_BITE_SHARE_FROM, BOSS_BITE_SHARE_STEP, BOSS_BITE_SHARE, BOSS_BITE_SHARE_CAP),
    tongue: up(BOSS_TONGUE_SHARE_FROM, BOSS_TONGUE_SHARE_STEP, BOSS_TONGUE_SHARE, BOSS_TONGUE_SHARE_CAP),
    croak: up(BOSS_CROAK_SHARE_FROM, BOSS_CROAK_SHARE_STEP, BOSS_CROAK_SHARE, BOSS_CROAK_SHARE_CAP)
  };
}

// What one chomp of the bullfrog's grip takes from the frog at a level: a heavy
// share of its maximum health — more than any of its three blows — climbing to
// three tenths by level 60. It is what makes staying in the grip a losing race:
// the chomp comes every grace (0.9 s) for as long as the frog is held, so a
// frog that stays to lash it down is chewed up first. Past BOSS_HEFT_AT the
// chomp grows heavier with every level like every other blow, so being caught
// at the top of the game is the end of a frog.
const BOSS_CRUSH_SHARE = 0.22;
const BOSS_CRUSH_SHARE_STEP = 0.002;
const BOSS_CRUSH_SHARE_CAP = 0.3;
const BOSS_CRUSH_SHARE_FROM = 20;

// What the bullfrog's grip chomps for at a level: a share of the frog's
// maximum health, climbing a little past level 20 and stopping at its cap —
// and past BOSS_HEFT_AT it grows heavier with every level, like the rest.
export function bossCrushShare(level) {
  const lv = Math.max(1, Number(level) || 1);
  return Math.min(
    BOSS_HEFT_PRINT,
    shareUpTo(lv, BOSS_CRUSH_SHARE_FROM, BOSS_CRUSH_SHARE_STEP, BOSS_CRUSH_SHARE, BOSS_CRUSH_SHARE_CAP) + bossHeft(lv)
  );
}

// The lashes ladder (10g): past BOSS_LASH_SLOPE_FROM the fight never tops out
// — one more quick lash every BOSS_LASH_SLOPE_EVERY levels, with no cap, so
// the one number that can keep growing for ever and stay fair is the length of
// the fight: 20 lashes at 280, 25 at 480, 30 at 680, 50 at 1,480 (before the
// stronger-lash cut). Every extra lash is unseen — the bar simply takes one
// more lash — no blow is any bigger, and the frog's own lash still grows every
// five levels while the boss's health is set in lashes, so the fight stays
// exactly that many lashes however much damage the frog does.
const BOSS_LASH_SLOPE_FROM = 200;
const BOSS_LASH_SLOPE_EVERY = 40;

// How many more lashes the fight takes past BOSS_LASH_SLOPE_FROM: one for
// every BOSS_LASH_SLOPE_EVERY levels, with no top-out.
function bossLashSlope(level) {
  const lv = Math.max(1, Number(level) || 1);
  return Math.floor(Math.max(0, lv - BOSS_LASH_SLOPE_FROM) / BOSS_LASH_SLOPE_EVERY);
}

// How many of the frog's quick lashes the bullfrog takes at a level, with the
// frog's bought stronger lash: the ladder's count and the slope past 200, cut
// a little for each level of the upgrade, and never under a handful of lashes.
export function bossLashes(level, bite = 0) {
  const lv = Math.max(1, Number(level) || 1);
  let count = 8;
  for (const row of BOSS_LASHES) {
    if (lv < row.level) break;
    count = row.lashes;
  }
  count += bossLashSlope(lv);
  const cut = Math.max(0, Number(bite) || 0) * BOSS_LASH_CUT;
  return Math.max(BOSS_LASHES_MIN, Math.round(count * (1 - cut)));
}

// The hits one quick lash lands: one, plus a hit for every level of the bought
// stronger lash and one more for every five levels the frog has grown. The
// bullfrog's health is set from this, so the fight takes the ladder's count of
// quick lashes at every level.
export function quickLashHits(level, bite = 0) {
  const lv = Math.max(1, Number(level) || 1);
  return 1 + Math.max(0, Number(bite) || 0) + Math.floor((lv - 1) / 5);
}

// The bullfrog lands a blow on the frog: its share of the frog's maximum
// health, then a moment's grace (BOSS_GRACE) before it can land another, so two
// blows never land at once. Returns false while the grace holds the blow off.
function bossStrike(swamp, c, share) {
  if ((c.hitCool || 0) > 0) return false;
  c.hitCool = BOSS_GRACE;
  // A blow the bullfrog lands is told before it hurts, so a challenge of
  // beating it unbitten is spoiled even by the blow that ends the run.
  if (swamp.challengeBlow) swamp.challengeBlow();
  swamp.hurt(biteSize(swamp, share));
  return true;
}

// The bullfrog feeds (10i): from BOSS_FEED_AT it takes back one lash of its
// health — the health of one quick lash of the frog — every BOSS_FEED_EVERY
// seconds in which the frog lands no lash on it, so a frog that only dodges
// loses ground and the fight cannot be won by waiting. It never heals above
// its full bar, and it never feeds while the frog has it in its grip or while
// it is open after an attack. Its bar shows the feed as a small tick.
const BOSS_FEED_AT = 100;
const BOSS_FEED_EVERY = 5;
const BOSS_FEED_TICK = 0.8;

// A bullfrog of a given level: bigger, tougher and in another colour for each
// level, with five gems left behind when it is felled. Its morph — one of the
// dark, red and spiked ones — is shuffled at random every level, never the same
// two levels running, so each fight with it looks like something new.
export function spawnBullfrog(swamp, x, y, level) {
  const c = createCreature(swamp, 'bullfrog', x, y);
  const lv = level || swamp.state.bossLevel || 1;
  const grow = lv - 1;
  const ramp = bossRamp(lv);
  const lash = (swamp.state && swamp.state.upgrades && swamp.state.upgrades.bite) || 0;
  const surge = bossSurge(lv);
  // The boons it has learned past level 100: they carry across the levels of
  // the run and change only how it fights, never how hard its blows land.
  const boons = boonStacks(swamp.registry, lv);
  c.level = lv;
  c.boons = boons;
  // Its tells, its chase pace and its chase hop at this level: all read down
  // their own ladders, held to their floors (below BOSS_HOP_AT there is no
  // chase hop at all).
  const tempo = bossTempo(lv);
  // What each of its blows takes from the frog: a share of the bar, climbing
  // with the levels and stopping at its cap.
  const shares = bossShares(lv);
  c.biteShare = shares.bite;
  c.tongueShare = shares.tongue;
  c.croakShare = shares.croak;
  // The chomp of its grip: a heavy share of the bar, heavier than any of the
  // three blows, climbing to three tenths by level 60.
  c.crushShare = bossCrushShare(lv);
  c.gems = 5;
  // Its health is counted in the frog's quick lashes: the ladder's count at
  // this level, cut a little for each level of the bought stronger lash, times
  // the hits one quick lash lands at this level. The bar still climbs every
  // level — the same count of harder lashes is more health in points.
  c.maxHp = bossLashes(lv, lash) * quickLashHits(lv, lash);
  c.hp = c.maxHp;
  // The lash of health it takes back when it feeds, and how often it feeds
  // (10i): from BOSS_FEED_AT, every BOSS_FEED_EVERY seconds in which the frog
  // lands no lash on it.
  c.lashHp = quickLashHits(lv, lash);
  c.feedEvery = lv >= BOSS_FEED_AT ? Math.max(BOSS_BOON2_FEED_MIN, BOSS_FEED_EVERY - BOON2_FEED_STEP * boons.feeding) : 0;
  // The second tier of boons (10j): the rings its croak leaves behind, and
  // the hops its grip takes to break (one more for each Deep grip stack).
  c.twinCroak = boons.twincroak || 0;
  c.gripHops = Math.min(BOSS_BOON2_HOPS_MAX, 1 + (boons.deepgrip || 0));
  c.base = bossScale(lv);
  // How far the bullfrog's mouth is out from the middle of its sprite: the
  // frog held in the grip is reeled in to there, and held there.
  c.holdDist = FROG_MOUTH * BULL_SCALE * c.base;
  c.dash = (340 + 6 * Math.min(grow, BOSS_DASH_LEVELS) + BOSS_DASH_STEP * Math.min(surge, BOSS_DASH_SURGE)) * (1 + BOON_LEAP * boons.leap);
  // The chase (10e): its pace is the chase ladder, with the boons on top of
  // it, and from BOSS_HOP_AT it can hop after the frog — the hop's reach, its
  // cooldown, its crouch tell and the lead it takes on the frog's movement.
  c.hunt = tempo.chase * (1 + BOON_STALKER * boons.stalker);
  c.canChase = tempo.hop > 0;
  c.chaseReach = tempo.hop;
  c.chaseCoolFor = tempo.hopCool;
  c.chaseCrouch = tempo.hopCrouch;
  c.hopLead = tempo.hopLead;
  // From BOSS_TONGUE_LONG its tongue grows longer with every level, with no
  // top-out, so its reach keeps ahead of the frog's own.
  c.tongueRange = BOSS_TONGUE_RANGE + Math.max(0, lv - BOSS_TONGUE_LONG) * BOSS_TONGUE_STEP;
  // The morph of this level: a random one of the boss's dark, red and spiked
  // looks, never the one the level before wore.
  const lastMorph = swamp.registry && swamp.registry.get('bossMorph');
  const morph = bossMorphFor(lv, lastMorph);
  if (swamp.registry) swamp.registry.set('bossMorph', morph.key);
  c.morph = morph.key;
  c.bossPrefix = morph.prefix;
  c.tint = 0xffffff;
  c.sprite.setTexture(`${morph.prefix}bullfrog`);
  // What the ladder says of this level: it can leave the water after the frog,
  // lash its own tongue, hunt the frog down from BOSS_HUNTER, rests shorter,
  // leaps more in a row, charges its throat faster, stays open a shorter moment
  // after every attack, and rages under its share of health — all of it read
  // down the one table, with the floors of its own. Each boon it has learned
  // shaves that tempo a little further, and never below the floors.
  c.rest = Math.max(BOSS_BOON_REST_MIN, ramp.rest - BOON_TIRELESS * boons.tireless);
  c.leaps = ramp.leaps + boons.chain;
  c.leapsLeft = c.leaps;
  c.lashCharge = Math.max(BOSS_BOON_LASH_MIN, ramp.lash - BOON_THROAT * boons.throat);
  c.croakReach = Math.max(1, ramp.croak) * (1 + BOON_CROAK * boons.croak);
  c.recover = Math.max(BOSS_RECOVER_MIN, ramp.recover - BOON_RELENTLESS * boons.relentless);
  c.rageAt = ramp.rageAt || 0;
  c.land = ramp.land;
  c.canTongue = ramp.tongue;
  c.hunter = ramp.hunter;
  // What the ladder says of this level's tells: how long it winds its lash and
  // its answer to a hit, how long it crouches before a leap and before a leap
  // chained to it, how quickly its landing croak's ring travels, and how wide
  // its tongue's catch strip is — all read down the one table, held to its
  // floors. Nothing here is a blow: every tell is still shown before it lands.
  c.lashWind = tempo.wind;
  c.crouchWind = tempo.crouch;
  c.chainCrouch = tempo.chain;
  c.counterWind = tempo.counter;
  c.waveMs = tempo.wave;
  // The second-tier boons widen the same tools: Long arm widens the tongue's
  // tip, and Quick eye lengthens the lead its lash (and its hop) takes on the
  // frog's movement.
  c.tipWidth = tempo.tip + BOON2_LONGARM * boons.longarm;
  c.lashLead = BOSS_LEAD + BOON2_QUICKEYE * boons.quickeye;
  // Whether the spot a leap will land on is marked as the crouch begins (below
  // level 30 it is), and how far a leap leads where the frog is going (from
  // level 50 it does).
  c.spotLock = tempo.spot;
  c.leapLead = tempo.lead;
  // The dodge: from level 20 it can slip a lash, and the charge takes the
  // ladder's time to come back (0 when it cannot dodge at all).
  // Restless (10j): its charge comes back sooner, never under 2 s.
  c.dodgeWait = tempo.dodge > 0 ? Math.max(BOSS_BOON2_DODGE_MIN, tempo.dodge - BOON2_RESTLESS * boons.restless) : 0;
  c.canDodge = c.dodgeWait > 0;
  c.dodgeCool = 0;
  c.dodging = 0;
  c.dodgeVx = 0;
  c.dodgeVy = 0;
  c.charge = 0;
  c.sprite.setScale(c.base / FROG_PLAY_SCALE);
  Object.assign(c, {
    phase: 'roam',
    phaseT: 0,
    hit: false,
    lash: null,
    wind: 0,
    tongueCool: 0,
    hitCool: 0,
    open: 0,
    chase: false,
    chaseCool: 0,
    feed: 0,
    feedTick: 0,
    sniff: 0,
    grip: null,
    gripGfx: null,
    lastX: undefined,
    lastY: undefined,
    wallHop: false,
    wallHopCool: 0
  });
  initFrogLook(swamp, c, `${morph.prefix}bullfrog`, morph.pal, true);
  return c;
}

// The bullfrog texture faces up, like the frog's.
function face(c, angle) {
  c.facing = angle;
}

// Where a frog's tongue leaves it is the shared lash's business: every frog in
// the swamp lashes from its own mouth, and only the bullfrog's frame is drawn
// large, so its mouth is that much further out from the middle of its sprite.

// From BOSS_HEFT_AT the bullfrog's landing croak scatters the food it reaches:
// the flying food within the croak's ring bolts away from the bullfrog for a
// moment (BOSS_SCATTER_TIME), so healing in the middle of the fight is not a
// given — the frog arrives healed or pays for the gap. The mosquitoes are not
// scattered, and what is scattered is only driven off: it is still there to be
// eaten once it drifts back.
const BOSS_SCATTER_TIME = 1.2;
const BOSS_SCATTER_PACE = 1.4;
const BOSS_SCATTER_KINDS = ['fly', 'dragonfly', 'firefly', 'beetle'];

// The croak's scatter: every flying bug of the food the ring reaches bolts
// away from the bullfrog for a moment. It never moves the frog or the other
// creatures, and it hurts nothing.
function scatterFood(swamp, c, x, y, reach) {
  if (!swamp.creatures) return;
  for (const f of swamp.creatures) {
    if (!f || f === c || f.dead) continue;
    if (!BOSS_SCATTER_KINDS.includes(f.kind)) continue;
    const d = Phaser.Math.Distance.Between(x, y, f.sprite.x, f.sprite.y);
    if (d > reach) continue;
    f.scatter = BOSS_SCATTER_TIME;
    f.scatterA = Phaser.Math.Angle.Between(x, y, f.sprite.x, f.sprite.y);
    // A new line to fly along away from the bullfrog at once, so the scatter is
    // seen at the croak and not a moment after it.
    f.heading = f.scatterA;
    f.timer = 0.2;
  }
}

// From BOSS_ROUSE_AT the bullfrog's landing croak rouses the swamp: every
// gator, leech and turtle within the croak's ring turns on the frog for a
// moment (BOSS_ROUSE_TIME), whatever it was going for before — so at the top
// of the game the bullfrog's fight becomes the swamp's fight, at the levels
// where the frog's own tools have stopped. A frog that dives or hides is still
// lost to them, and the rouse only turns them: it makes none of them faster or
// bolder than they always were.
const BOSS_ROUSE_AT = 100;
const BOSS_ROUSE_TIME = 3;
const BOSS_ROUSE_KINDS = ['gator', 'leech', 'turtle'];

// The croak's rouse: every gator, leech and turtle of the swamp the ring
// reaches turns on the frog for a moment, so it cannot be left to eat in peace
// while the bullfrog is still in the fight.
function rouseSwamp(swamp, c, x, y, reach) {
  if (!swamp.creatures) return;
  for (const f of swamp.creatures) {
    if (!f || f === c || f.dead) continue;
    if (!BOSS_ROUSE_KINDS.includes(f.kind)) continue;
    const d = Phaser.Math.Distance.Between(x, y, f.sprite.x, f.sprite.y);
    if (d > reach) continue;
    f.rouse = BOSS_ROUSE_TIME;
  }
}

// The croak ring: the shock itself, travelling out from a spot at the pace it
// is drawn (waveMs). It is drawn at the croaker's own foot, so it is stopped by
// the reeds and the trees it is behind rather than laid over the whole swamp,
// and it hurts the frog only when it reaches it, so a frog that hops as the
// ring comes, or steps out of the ring before it arrives, is missed.
function croakRing(swamp, c, x, y, reach, waveMs) {
  const ring = swamp.add.graphics().setDepth(worldDepth(y + 10));
  const away = Phaser.Math.Distance.Between(x, y, swamp.frog.x, swamp.frog.y);
  swamp.tweens.addCounter({
    from: 0,
    to: 1,
    duration: waveMs,
    ease: 'Linear',
    onUpdate: (tw) => {
      const v = tw.getValue();
      ring.clear();
      ring.lineStyle(6, 0xb7e26a, 1 - v);
      ring.strokeCircle(x, y, reach * v);
    },
    onComplete: () => ring.destroy()
  });
  if (away >= reach) return;
  // The wave reaches the frog after its share of the ring's travel time.
  swamp.time.delayedCall((away / reach) * waveMs, () => {
    const at = Phaser.Math.Distance.Between(x, y, swamp.frog.x, swamp.frog.y);
    if (!swamp.isAirborne() && at <= reach) bossStrike(swamp, c, c.croakShare);
  });
}

function croak(swamp, c) {
  const { x, y } = c.sprite;
  const frog = swamp.frog;
  // The croak reaches wider the higher the level the bullfrog has come back at.
  const reach = SHOCK_R * (c.croakReach || 1);
  const away = Phaser.Math.Distance.Between(x, y, frog.x, frog.y);
  if (away < reach + 370 && swamp.onScreen && swamp.onScreen(x, y, 40)) sfx.bossCroak(away);
  // From BOSS_HEFT_AT the croak scatters the food it reaches.
  if ((c.level || 0) >= BOSS_HEFT_AT) scatterFood(swamp, c, x, y, reach);
  // From BOSS_ROUSE_AT the croak rouses the swamp against the frog.
  if ((c.level || 0) >= BOSS_ROUSE_AT) rouseSwamp(swamp, c, x, y, reach);
  const waveMs = c.waveMs || BOSS_WAVE_AT;
  croakRing(swamp, c, x, y, reach, waveMs);
  // The Twin croak boon (10j): each stack leaves another ring after the
  // first, a fifth of a second later and at half the reach, so standing just
  // outside the croak is no longer enough.
  const twin = c.twinCroak || 0;
  for (let i = 1; i <= twin; i++) {
    swamp.time.delayedCall(i * BOON2_TWIN * 1000, () => {
      if (!c || c.dead) return;
      croakRing(swamp, c, c.sprite.x, c.sprite.y, reach * BOON2_TWIN_REACH, waveMs);
    });
  }
}

// A croak with no harm in it, close enough to be heard and seen: the warning
// before a lash is let out.
function warn(swamp, c) {
  const { x, y } = c.sprite;
  const frog = swamp.frog;
  const away = Phaser.Math.Distance.Between(x, y, frog.x, frog.y);
  if (away > 700) return;
  if (swamp.onScreen && swamp.onScreen(x, y, 40)) sfx.bossCroak(away);
  const ring = swamp.add.graphics().setDepth(worldDepth(y + 10));
  swamp.tweens.addCounter({
    from: 0,
    to: 1,
    duration: 400,
    ease: 'Quad.easeOut',
    onUpdate: (tw) => {
      const v = tw.getValue();
      ring.clear();
      ring.lineStyle(3, 0xff9aa8, 0.8 * (1 - v));
      ring.strokeCircle(x, y, 30 + 40 * v);
    },
    onComplete: () => ring.destroy()
  });
}

// The lash line: the first moment of the wind-up locks the line the tongue will
// travel down — the frog's spot, led a little by where it is going — and the
// line is drawn on the water for the whole wind-up, out to a ring where the tip
// will arrive. The tongue then leaves down exactly that line, so stepping off
// the line is a real answer rather than a guess.
function lockLash(swamp, c, time) {
  const frog = swamp.frog;
  const s = c.sprite;
  const tip = c.tipWidth || BOSS_TIP_AT;
  let aim = Phaser.Math.Angle.Between(s.x, s.y, frog.x, frog.y);
  const fv = frog.body ? frog.body.velocity : { x: 0, y: 0 };
  if (Math.hypot(fv.x, fv.y) > 20) {
    aim = Phaser.Math.Angle.Between(s.x, s.y, frog.x + fv.x * (c.lashLead || BOSS_LEAD), frog.y + fv.y * (c.lashLead || BOSS_LEAD));
  }
  const m = frogMouth(s, aim, BULL_SCALE * FROG_PLAY_SCALE);
  const reach = Math.max(tip, Phaser.Math.Distance.Between(m.x, m.y, frog.x, frog.y) + tip);
  c.lashAim = { angle: aim, reach };
  const g = swamp.add.graphics().setDepth(worldDepth(s.y + 8));
  swamp.tweens.addCounter({
    from: 0,
    to: 1,
    duration: time * 1000,
    ease: 'Linear',
    onUpdate: (tw) => {
      const v = tw.getValue();
      const len = (reach - tip) * (0.2 + 0.8 * v);
      const tx = m.x + Math.cos(aim) * len;
      const ty = m.y + Math.sin(aim) * len;
      g.clear();
      g.lineStyle(3, 0xff9aa8, 0.35 + 0.45 * v);
      g.lineBetween(m.x, m.y, tx, ty);
      g.lineStyle(2, 0xffd0dc, 0.4 + 0.5 * v);
      g.strokeCircle(tx, ty, tip);
    },
    onComplete: () => {
      swamp.tweens.add({ targets: g, alpha: 0, duration: 120, onComplete: () => g.destroy() });
    }
  });
}

// The recovery rim: while the bullfrog is open after one of its attacks, a gold
// ring round it shows that a lash landing now counts an extra hit.
function drawOpen(swamp, c) {
  const s = c.sprite;
  if ((c.open || 0) <= 0) {
    if (c.rimGfx) c.rimGfx.clear();
    return;
  }
  if (!c.rimGfx) c.rimGfx = swamp.add.graphics();
  const g = c.rimGfx;
  g.setDepth(worldDepth(s.y - 8));
  g.clear();
  const k = Phaser.Math.Clamp((c.open || 0) / Math.max(0.01, c.recover || 1), 0, 1);
  const r = Math.max(44, 124 * (c.base || 1) * 0.6);
  g.lineStyle(4, 0xf2c230, 0.3 + 0.6 * k);
  g.strokeCircle(s.x, s.y, r);
}

// The bullfrog's pose is worked out with the shared frog feel at the end of
// stepCreature, from its own state: its brain only asks for a pose, and the
// shared animation lays the same walk, swim, crouch, leap and landing frames the
// player's frog wears. Its skills, attacks and moves are its own.
function animateBoss(c, pose) {
  c.pose = pose;
}

function bullfrog(swamp, c, dt, dist) {
  const frog = swamp.frog;
  const s = c.sprite;
  c.phaseT -= dt;
  c.tongueCool -= dt;
  c.charge = Math.max(0, c.charge - dt);
  c.hitCool = Math.max(0, (c.hitCool || 0) - dt);
  c.open = Math.max(0, (c.open || 0) - dt);
  c.dodgeCool = Math.max(0, (c.dodgeCool || 0) - dt);
  c.chaseCool = Math.max(0, (c.chaseCool || 0) - dt);
  c.wallHopCool = Math.max(0, (c.wallHopCool || 0) - dt);
  // The feed (10i): every so many seconds in which the frog lands no lash on
  // it, it takes back one lash of its health — never above its full bar, never
  // while the frog has it in its grip, and never while it is open after an
  // attack. The tick it leaves behind is what its bar shows for a moment.
  c.feedTick = Math.max(0, (c.feedTick || 0) - dt);
  if (c.feedEvery > 0 && c.hp < c.maxHp && !c.grip && (c.open || 0) <= 0) {
    c.feed = (c.feed || 0) + dt;
    if (c.feed >= c.feedEvery) {
      c.feed -= c.feedEvery;
      c.hp = Math.min(c.maxHp, c.hp + (c.lashHp || 1));
      c.feedTick = BOSS_FEED_TICK;
    }
  }
  // The gold rim shows the moment it is open for a lash to count an extra hit.
  drawOpen(swamp, c);
  // A lash that has the frog on it reels it in, whatever else the bullfrog is
  // doing: the frog ends up drawn toward it, face to face.
  if (c.drag) dragFrog(swamp, c, dt);
  // Slipping sideways out of the line of the frog's lash: the dart lasts
  // BOSS_DODGE_TIME, and the bullfrog does nothing else while it slips.
  if ((c.dodging || 0) > 0) {
    c.dodging = Math.max(0, c.dodging - dt);
    const nx = s.x + c.dodgeVx * dt;
    const ny = s.y + c.dodgeVy * dt;
    if (bossGround(swamp, c, nx, ny)) {
      s.x = nx;
      s.y = ny;
    } else {
      c.dodging = 0;
    }
    face(c, Math.atan2(c.dodgeVy, c.dodgeVx));
    animateBoss(c, 'swim');
    if (c.dodging > 0) return;
  }
  // With its heavy tongue out it holds still, so the lash reads as a lash — and
  // a frog caught on it is gripped from that moment on.
  if (c.lash) {
    bossLash(swamp, c, dt);
    if (c.grip) gripFrog(swamp, c, dt);
    return;
  }
  // The grip: the frog is held on the end of the tongue and chomped over and
  // over, the bullfrog crouched over it, until the frog hops free or dies.
  if (c.grip) {
    gripFrog(swamp, c, dt);
    return;
  }
  // Winding a lash: it crouches, turns to the frog, and the tongue is drawn back
  // in its mouth. Nothing else happens until the wind is done, so the warning is
  // there to be read and stepped out of.
  if (c.wind > 0) {
    c.wind -= dt;
    const angle = Phaser.Math.Angle.Between(s.x, s.y, frog.x, frog.y);
    face(c, angle);
    c.vx = 0;
    c.vy = 0;
    animateBoss(c, 'crouch');
    const windFor = c.lashWind || BOSS_WIND_AT;
    // The tongue is drawn back in its mouth while the lash winds, so what is
    // coming is seen as well as heard.
    const wound = 1 - Math.max(0, c.wind) / windFor;
    drawWinding(
      swamp.tongueFor(c),
      frogMouth(s, angle, BULL_SCALE * FROG_PLAY_SCALE),
      angle,
      wound,
      c.base * BULL_SCALE
    );
    if (c.wind <= 0) releaseLash(swamp, c);
    return;
  }
  // From the tenth level it lashes its tongue at a frog within reach of it, from
  // any phase it is in: roaming, after a leap, or walking the frog down. It only
  // winds one when it can see the frog, has charged its throat after the last
  // lash, is not open from the attack before, and is not already busy with one.
  const reach = c.tongueRange || BOSS_TONGUE_RANGE;
  if (
    c.canTongue &&
    c.tongueCool <= 0 &&
    c.charge <= 0 &&
    (c.open || 0) <= 0 &&
    dist < reach &&
    !swamp.hidden()
  ) {
    c.wind = c.lashWind || BOSS_WIND_AT;
    c.vx = 0;
    c.vy = 0;
    lockLash(swamp, c, c.lashWind || BOSS_WIND_AT);
    warn(swamp, c);
    return;
  }
  if (c.phase === 'roam') {
    if (dist < BOSS_RANGE && c.cool <= 0) {
      // It crouches, the spot it will land on is locked and ringed, and it
      // croaks, so the leap is both seen and heard coming.
      c.leapsLeft = c.leaps;
      startWindup(swamp, c, c.crouchWind || BOSS_WINDUP_AT);
      if (swamp.onScreen && swamp.onScreen(s.x, s.y, 40)) sfx.bossCroak(dist);
      return;
    }
    // From BOSS_HUNTER it stops roaming and hunts the frog down, walking
    // straight at it over the water and the land until it is close enough to leap.
    // A frog that hides — under the water or in a bush — is lost to it, but only
    // for as long as it takes to walk to the last spot it saw it and wait there
    // a moment (BOSS_SNIFF); then it goes back to wandering the swamp.
    // A stone wall of the old ruins stands between it and the frog: out of the
    // water on the land it crouches with a croak and hops the wall after it,
    // landing clear of the stone, on its short cooldown.
    if (
      c.land &&
      (c.wallHopCool || 0) <= 0 &&
      (c.open || 0) <= 0 &&
      !swamp.hidden() &&
      bossWallBlocked(swamp, c)
    ) {
      c.wallHop = true;
      c.leapsLeft = 1;
      startChase(c, c.chaseCrouch || 0.4);
      if (swamp.onScreen && swamp.onScreen(s.x, s.y, 40)) sfx.bossCroak(dist);
      return;
    }
    if (c.hunter) {
      // The chase hop (10e): from BOSS_HOP_AT it hops after the frog when the
      // frog is beyond its attack range and inside the hop's reach, and the hop
      // is off its charge. It is free to move here — not open (the rest and the
      // wind-up, the lash and the grip have all been answered above) — and the
      // crouch is the tell: no ring is drawn, and the hop lands where the frog
      // is heading, led by its own movement.
      if (
        c.canChase &&
        c.chaseCool <= 0 &&
        (c.open || 0) <= 0 &&
        !swamp.hidden() &&
        dist > BOSS_RANGE &&
        dist < c.chaseReach
      ) {
        startChase(c, c.chaseCrouch || 0.4);
        return;
      }
      const pace = c.hunt || BOSS_HUNT;
      if (!swamp.hidden()) {
        c.lastX = frog.x;
        c.lastY = frog.y;
        c.sniff = 0;
        const a = Phaser.Math.Angle.Between(s.x, s.y, frog.x, frog.y);
        const nx = s.x + Math.cos(a) * pace * dt;
        const ny = s.y + Math.sin(a) * pace * dt;
        if (nx > 0 && nx < WORLD_W && ny > 0 && ny < WORLD_H && !(swamp.wallAt && swamp.wallAt(nx, ny))) {
          s.x = nx;
          s.y = ny;
          face(c, a);
        }
        animateBoss(c, 'swim');
        return;
      }
      if (c.lastX !== undefined) {
        const d = Phaser.Math.Distance.Between(s.x, s.y, c.lastX, c.lastY);
        if (d > 24) {
          const a = Phaser.Math.Angle.Between(s.x, s.y, c.lastX, c.lastY);
          const nx = s.x + Math.cos(a) * pace * dt;
          const ny = s.y + Math.sin(a) * pace * dt;
          if (nx > 0 && nx < WORLD_W && ny > 0 && ny < WORLD_H && !(swamp.wallAt && swamp.wallAt(nx, ny))) {
            s.x = nx;
            s.y = ny;
            face(c, a);
          }
        } else {
          c.sniff = (c.sniff || 0) + dt;
          if (c.sniff >= BOSS_SNIFF) {
            c.lastX = undefined;
            c.lastY = undefined;
            c.sniff = 0;
          }
        }
        animateBoss(c, 'swim');
        return;
      }
    }
    if (c.timer <= 0) wander(c);
    // From the fifth level it walks out of the deep water onto the land.
    move(swamp, c, dt, (t) => c.land || t === 'deep');
    face(c, Math.atan2(c.vy, c.vx));
    animateBoss(c, 'swim');
  } else if (c.phase === 'windup') {
    // Crouch and turn to the spot the leap will land on: the one the stomp ring
    // marked below level 30, and the frog's own spot from level 30 on, which is
    // only locked as the crouch ends.
    const pending = c.landX === undefined || c.landY === undefined;
    const gx = pending ? frog.x : c.landX;
    const gy = pending ? frog.y : c.landY;
    face(c, Phaser.Math.Angle.Between(s.x, s.y, gx, gy));
    if (c.phaseT <= 0) {
      // The leap flies to the spot it locks and no further: a long leap takes
      // the half second it always did, a short one lands the sooner. Below
      // level 30 the spot was locked as the crouch began; from level 30 it is
      // locked now, at the end of the crouch. A chase hop is the same flight
      // over its own reach, landing where the frog is heading.
      let lx = gx;
      let ly = gy;
      const hop = !!c.chase;
      if (pending) {
        if (c.wallHop) {
          // A wall hop lands along the line to the frog, clear of the stone.
          const p = bossWallSpot(swamp, c);
          lx = p.x;
          ly = p.y;
        } else {
          const reach = hop ? c.chaseReach || 0 : (c.dash || 340) * BOSS_LEAP_TIME;
          const p = leapSpot(swamp, c, reach, hop ? c.hopLead || 0 : c.leapLead || 0);
          lx = p.x;
          ly = p.y;
        }
        c.landX = lx;
        c.landY = ly;
      }
      const d = Phaser.Math.Distance.Between(s.x, s.y, lx, ly);
      c.phase = 'leap';
      // A hop flies at the pace of its own reach over the leap's flight time,
      // so it lands on the spot it aimed at; the leap flies at its own dash.
      const speed = c.wallHop
        ? BOSS_WALL_HOP / BOSS_LEAP_TIME
        : hop
          ? (c.chaseReach || 300) / BOSS_LEAP_TIME
          : c.dash || 340;
      c.phaseT = Phaser.Math.Clamp(d / speed, BOSS_LEAP_MIN, BOSS_LEAP_TIME);
      c.frogLeapTotal = c.phaseT;
      c.hit = false;
      aim(c, lx, ly, speed);
      animateBoss(c, 'leap');
    }
  } else {
    // The leap lands on the frog's spot and bites once if the frog is still
    // there. A leap that reaches the edge of the water lands there.
    const nx = s.x + c.vx * dt;
    const ny = s.y + c.vy * dt;
    const ground = nx > 0 && nx < WORLD_W && ny > 0 && ny < WORLD_H ? terrainAt(swamp.terrain, nx, ny) : null;
    if (isWater(ground) || c.land) {
      s.x = nx;
      s.y = ny;
    } else {
      c.phaseT = 0;
    }
    face(c, Math.atan2(c.vy, c.vx));
    if (!c.hit && !swamp.isAirborne() && dist < BITE_REACH) {
      c.hit = true;
      bossStrike(swamp, c, c.biteShare);
    }
    if (c.phaseT <= 0) {
      // Landing squashes and kicks up the same dust or ring the player's frog
      // makes, while the croak rings out for the blow itself.
      c.frogLand = LAND_SQUASH_TIME;
      frogLanding(swamp, c);
      // A wall hop lands on its own cooldown and is no longer in the air over
      // the stone: the next wall between it and the frog is hopped afresh.
      if (c.wallHop) {
        c.wallHop = false;
        c.wallHopCool = BOSS_WALL_HOP_COOL;
      }
      // A second leap in a row: it gathers again at once, without resting,
      // and only rests once the row is done.
      if ((c.leapsLeft || 1) > 1) {
        c.leapsLeft -= 1;
        // Each leap in the chain locks its own spot and draws its own ring.
        startWindup(swamp, c, c.chainCrouch || BOSS_WINDUP_AT * 0.8);
        return;
      }
      c.phase = 'roam';
      c.leapsLeft = c.leaps;
      // A chase hop has its own charge to come back before it can hop again,
      // and from here on the bullfrog is a leaper once more.
      if (c.chase) {
        c.chase = false;
        c.chaseCool = c.chaseCoolFor || 0;
      }
      c.cool = restFor(c);
      // Every attack is followed by a moment open (BOSS_RECOVER), for a lash to
      // land an extra hit, and the bullfrog holds off while it lasts.
      c.open = c.recover;
      c.timer = 0;
      c.vx = 0;
      c.vy = 0;
      croak(swamp, c);
    }
  }
}

// Struck by the frog's tongue, the bullfrog answers at once: it turns on the
// frog, drops whatever rest or leap it was in the middle of, and fights straight
// back. A frog inside the reach of its lash has it wound at once, with a warning
// short enough to be dodged; any other frog has it gather and leap straight
// away. A bullfrog whose own tongue is already out is already fighting back.
function bossRetaliate(swamp, c) {
  // While it holds the frog in its grip it fights back with the chomps, not
  // with a lash or a leap: a lash landed on it now is answered by the next
  // chomp, and never by a counter of its own.
  if (c.grip) return;
  // Whatever it was doing is dropped — a rest, a leap in the air or a chase
  // hop being gathered — for the answer.
  c.chase = false;
  c.wallHop = false;
  const frog = swamp.frog;
  const s = c.sprite;
  const angle = Phaser.Math.Angle.Between(s.x, s.y, frog.x, frog.y);
  face(c, angle);
  c.cool = 0;
  c.timer = 0;
  if (c.lash) return;
  const reach = c.tongueRange || BOSS_TONGUE_RANGE;
  if (
    c.canTongue &&
    c.tongueCool <= 0 &&
    c.charge <= 0 &&
    !swamp.hidden() &&
    Phaser.Math.Distance.Between(s.x, s.y, frog.x, frog.y) < reach
  ) {
    c.phase = 'roam';
    c.phaseT = 0;
    c.vx = 0;
    c.vy = 0;
    c.wind = c.counterWind || BOSS_COUNTER_AT;
    lockLash(swamp, c, c.counterWind || BOSS_COUNTER_AT);
    warn(swamp, c);
    return;
  }
  c.wind = 0;
  c.leapsLeft = c.leaps;
  c.hit = false;
  startWindup(swamp, c, c.counterWind || BOSS_COUNTER_AT);
  const away = Phaser.Math.Distance.Between(s.x, s.y, frog.x, frog.y);
  if (swamp.onScreen && swamp.onScreen(s.x, s.y, 40)) sfx.bossCroak(away);
}

// Whether a point is ground the bullfrog can be on: the water it always could,
// and the land too once it can walk on it (from level 5).
function bossGround(swamp, c, x, y) {
  if (x <= 0 || x >= WORLD_W || y <= 0 || y >= WORLD_H) return false;
  // A stone wall of the old ruins stops its walking: its dodge never slips
  // into a wall cell, and it is never trapped inside one.
  if (swamp.wallAt && swamp.wallAt(x, y)) return false;
  if (c.land) return true;
  return isWater(terrainAt(swamp.terrain, x, y));
}

// True when a stone wall of the old ruins stands in the bullfrog's way to the
// frog: one is right in front of its feet, or one lies across the line to the
// frog inside the reach of its wall hop.
function bossWallBlocked(swamp, c) {
  if (!swamp.wallAt) return false;
  const s = c.sprite;
  const frog = swamp.frog;
  const a = Phaser.Math.Angle.Between(s.x, s.y, frog.x, frog.y);
  if (swamp.wallAt(s.x + Math.cos(a) * 30, s.y + Math.sin(a) * 30)) return true;
  const dist = Phaser.Math.Distance.Between(s.x, s.y, frog.x, frog.y);
  if (dist < 1) return false;
  // A wall a short way ahead on the line to the frog is hopped before the
  // bullfrog's feet are stopped by it, so the leap lands past the stone.
  return (swamp.wallClip ? swamp.wallClip(s.x, s.y, frog.x, frog.y) : dist) < Math.min(dist, 130);
}

// Where a wall hop lands: along the line to the frog, two and a half tiles of
// its own, stepped back out of any wall cell so it never lands in the stone.
function bossWallSpot(swamp, c) {
  const s = c.sprite;
  const frog = swamp.frog;
  const a = Phaser.Math.Angle.Between(s.x, s.y, frog.x, frog.y);
  const fly = Math.min(Phaser.Math.Distance.Between(s.x, s.y, frog.x, frog.y), BOSS_WALL_HOP);
  let x = s.x + Math.cos(a) * fly;
  let y = s.y + Math.sin(a) * fly;
  if (swamp.wallAt && swamp.wallAt(x, y)) {
    for (let back = 12; back <= fly; back += 12) {
      const bx = s.x + Math.cos(a) * (fly - back);
      const by = s.y + Math.sin(a) * (fly - back);
      if (!swamp.wallAt(bx, by)) {
        x = bx;
        y = by;
        break;
      }
    }
  }
  return { x, y };
}

// The ripple of a dodge: a pale ring spreading where the bullfrog left from, so
// the slip is seen as a move and never as a lash that missed by itself.
function dodgeRing(swamp, c) {
  const x = c.sprite.x;
  const y = c.sprite.y;
  const g = swamp.add.graphics().setDepth(worldDepth(y - 6));
  swamp.tweens.addCounter({
    from: 0,
    to: 1,
    duration: 320,
    ease: 'Quad.easeOut',
    onUpdate: (tw) => {
      const v = tw.getValue();
      g.clear();
      g.lineStyle(3, 0xd8f0e8, 0.55 * (1 - v));
      g.strokeCircle(x, y, 30 + 60 * v);
    },
    onComplete: () => g.destroy()
  });
}

// The dodge: the frog's tongue has reached the bullfrog and it is ready to slip
// it. It slips only while it is down to its roam — never while it is open, or
// winding, or with its tongue out, or holding the frog — so a lash landed in its
// opening, or while its tongue is out, can never be dodged. It slides sideways
// out of the tongue's line, the side that is on ground it can stand on, a ripple
// ring where it leaves, and while it is dodging the frog's tongue cannot touch
// it: the lash runs on past it to its full reach and comes back empty. Its
// charge starts coming back at once, and it costs it the counter and the open
// window: the next lash lands in its opening and cannot be dodged.
export function bossDodge(swamp, c, angle) {
  if (!c || c.dead || !c.canDodge) return false;
  if ((c.dodgeCool || 0) > 0 || (c.dodging || 0) > 0) return false;
  if (c.grip || c.lash || c.wind > 0 || (c.open || 0) > 0) return false;
  if (c.phase !== 'roam') return false;
  const s = c.sprite;
  // The two ways off the line: the one on ground it can stand on. If neither
  // is, it cannot slip the lash and has to take it.
  const side = [angle + Math.PI / 2, angle - Math.PI / 2].find((a) =>
    bossGround(swamp, c, s.x + Math.cos(a) * BOSS_DODGE_STEP, s.y + Math.sin(a) * BOSS_DODGE_STEP)
  );
  if (side === undefined) return false;
  c.dodging = BOSS_DODGE_TIME;
  c.dodgeVx = Math.cos(side) * (BOSS_DODGE_STEP / BOSS_DODGE_TIME);
  c.dodgeVy = Math.sin(side) * (BOSS_DODGE_STEP / BOSS_DODGE_TIME);
  c.dodgeCool = c.dodgeWait || BOSS_DODGE_FROM;
  c.wind = 0;
  c.vx = 0;
  c.vy = 0;
  c.timer = 0;
  c.open = c.recover;
  c.cool = Math.max(c.cool || 0, c.recover);
  dodgeRing(swamp, c);
  return true;
}

// Letting the lash out: it reaches from the mouth to the frog and a little past
// it, so a frog standing in its way is taken, and it leads where the frog is
// moving by about the time the tip takes to arrive, so a frog holding a straight
// line is caught while one that turns or stops is missed. After every lash it
// fires, the bullfrog must charge its throat before it can wind another — the
// charge its level's ladder says, never under a second and a fifth — so it never
// pulls the frog in twice in quick succession.
function releaseLash(swamp, c) {
  const frog = swamp.frog;
  const s = c.sprite;
  // Down the line locked at the start of the wind-up, so what was drawn is what
  // the tongue fires down. A lash let out with no wind-up at all aims at the
  // frog where it stands, led a little by where it is going.
  const lock = c.lashAim;
  c.lashAim = undefined;
  let aim = lock ? lock.angle : Phaser.Math.Angle.Between(s.x, s.y, frog.x, frog.y);
  let reach = lock ? lock.reach : 0;
  if (!lock) {
    const fv = frog.body ? frog.body.velocity : { x: 0, y: 0 };
    if (Math.hypot(fv.x, fv.y) > 20) {
      aim = Phaser.Math.Angle.Between(s.x, s.y, frog.x + fv.x * (c.lashLead || BOSS_LEAD), frog.y + fv.y * (c.lashLead || BOSS_LEAD));
    }
    const m = frogMouth(s, aim, BULL_SCALE * FROG_PLAY_SCALE);
    reach = Phaser.Math.Distance.Between(m.x, m.y, frog.x, frog.y) + (c.tipWidth || BOSS_TIP_AT);
  }
  // A stone wall of the old ruins stops the bullfrog's tongue at its face too:
  // the lash is clipped at the first wall on its line, and nothing behind the
  // stone is caught.
  if (swamp.wallClip) {
    const mm = frogMouth(s, aim, BULL_SCALE * FROG_PLAY_SCALE);
    reach = Math.min(reach, swamp.wallClip(mm.x, mm.y, frog.x, frog.y));
  }
  c.lash = { angle: aim, len: 0, reach: Math.max(c.tipWidth || BOSS_TIP_AT, reach), phase: 'out', caught: false };
  c.facing = aim;
  c.frogLunge = LUNGE_TIME;
  // Every lash is followed by a charge of its level's length before the next:
  // the frog has its moment to get clear, and the boss is never a stream of
  // lashes.
  c.tongueCool = c.lashCharge || BOSS_TONGUE_COOL;
  c.charge = c.tongueCool;
  c.vx = 0;
  c.vy = 0;
  if (swamp.onScreen && swamp.onScreen(s.x, s.y, 40)) sfx.lash(1);
}

// The whole line it draws is live, not only the tip: a tongue crossing the frog
// catches it, which is what makes a frog standing in its way taken and one that
// moves off the line missed. A catch reels the frog in toward the bullfrog.
function lashCaught(swamp, c, m, angle, len) {
  const frog = swamp.frog;
  // A wall of the old ruins hides the frog from the bullfrog's tongue too: no
  // catch lands through the stone, only through a doorway.
  if (swamp.wallBetween && swamp.wallBetween(m.x, m.y, frog.x, frog.y)) return false;
  // The catch strip is the same width at every level, never wider for a bigger
  // bullfrog, so stepping off the tongue's line always leaves the same room.
  const reach = c.tipWidth || BOSS_TIP_AT;
  if (Phaser.Math.Distance.Between(m.x, m.y, frog.x, frog.y) < reach) return true;
  // The point of the line nearest the frog: the lash is a straight stroke out of
  // the mouth, so anything within the tip's reach of that stroke is on it.
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const px = frog.x - m.x;
  const py = frog.y - m.y;
  const along = Phaser.Math.Clamp(px * dx + py * dy, 0, len);
  const nx = m.x + dx * along;
  const ny = m.y + dy * along;
  return Phaser.Math.Distance.Between(nx, ny, frog.x, frog.y) < reach;
}

// The bullfrog's own tongue: the same lash every frog lets out, drawn by the one
// shared helper, heavier for a frog its size. It does less than its bite does, and
// the frog can hop or swim out of its way while the tongue is out, since the lash
// goes where the frog was heading when it was let go.
function bossLash(swamp, c, dt) {
  const t = c.lash;
  const s = c.sprite;
  const g = swamp.tongueFor(c);
  const m = frogMouth(s, t.angle, BULL_SCALE * FROG_PLAY_SCALE);
  if (t.phase === 'out') {
    t.len = Math.min(t.reach, t.len + LASH_SPEED * dt);
    if (t.len >= t.reach) t.phase = 'back';
  } else {
    t.len -= LASH_BACK * dt;
    if (t.len <= 0) {
      c.lash = null;
      // The lash is over: the bullfrog is open for a moment (BOSS_RECOVER) and
      // holds off a leap until that moment has passed — unless it still has the
      // frog in its grip, where it stays crouched over it and keeps crushing.
      if (!c.grip) {
        c.open = c.recover;
        c.cool = Math.max(c.cool || 0, c.recover);
      }
      return;
    }
  }
  if (t.phase === 'out' && !swamp.isAirborne() && !swamp.hidden() && !t.caught) {
    if (lashCaught(swamp, c, m, t.angle, t.len)) {
      t.caught = true;
      t.phase = 'back';
      bossStrike(swamp, c, c.tongueShare);
      // The catch is a grab: the seize starts the grip, and the bullfrog holds
      // the frog on the end of its tongue and crushes it until it hops free.
      beginGrip(swamp, c);
    }
  }
  const tip = drawLash(g, m, t.angle, t.len, (c.base || 1) * BULL_SCALE);
  // The catch strip is drawn round the tip at the width it really catches at
  // this level, so the ring that was seen winding is the tongue that lands.
  g.lineStyle(2, 0xffd0dc, 0.35);
  g.strokeCircle(tip.x, tip.y, c.tipWidth || BOSS_TIP_AT);
}

// A lash that has the frog reels it in: the frog itself is carried toward the
// bullfrog by the swamp while the pull holds, since that is where the frog's own
// movement is decided. While the grip holds the pull never ends on its own — the
// frog is held at the bullfrog's mouth until it hops free, and only the hop
// breaks it.
function dragFrog(swamp, c, dt) {
  if (c.grip) return;
  c.drag.t -= dt;
  if (c.drag.t <= 0) c.drag = null;
}

// The grip: the tongue has the frog, and the bullfrog does not let go. It holds
// the frog at the end of its tongue, crouches over it, and chomps it on a clock:
// the first chomp winds for the pull's own time (LASH_DRAG_TIME), and every
// chomp after it for the grace (BOSS_GRACE), so the frog always has the moment
// between chomps to hop free. The hold lasts as long as the frog stays caught.
function beginGrip(swamp, c) {
  // The Deep grip boon (10j) makes the grip take more than one hop to break:
  // the first hop loosens it and the last frees the frog.
  c.grip = { t: LASH_DRAG_TIME, for: LASH_DRAG_TIME, hops: c.gripHops || 1, loose: false };
  // The pull holds while the grip does: the frog is dragged to the mouth and
  // held there.
  c.drag = { t: 0 };
  // The seize is its own cool, the first chomp is not held off by the grace.
  c.hitCool = LASH_DRAG_TIME;
  c.open = 0;
  c.vx = 0;
  c.vy = 0;
  c.phase = 'roam';
  c.phaseT = 0;
  c.wind = 0;
  animateBoss(c, 'crouch');
  drawGripRing(swamp, c);
}

// The crimson ring of the grip: it closes on the bullfrog's feet over each
// chomp's wind, from the reach the frog is held at in to the bullfrog's own
// body, so the moment of the chomp can be read off it like every other blow.
function drawGripRing(swamp, c) {
  const s = c.sprite;
  if (!c.gripGfx) c.gripGfx = swamp.add.graphics();
  const g = c.gripGfx;
  g.setDepth(worldDepth(s.y - 10));
  g.clear();
  const hold = c.grip || { t: 0, for: 1 };
  const k = Phaser.Math.Clamp(1 - hold.t / Math.max(0.01, hold.for || 1), 0, 1);
  const outer = Math.max(70, s.displayWidth * 0.95);
  const inner = Math.max(42, s.displayWidth * 0.45);
  const r = outer - (outer - inner) * k;
  // A loosened grip (a hop already spent on it, with Deep grip) shows a paler
  // ring, so the frog knows the next hop will break it.
  const loose = hold.loose ? 0.55 : 1;
  g.lineStyle(3, 0xff5a4a, (0.45 + 0.45 * k) * loose);
  g.strokeCircle(s.x, s.y, r);
  g.fillStyle(0xff5a4a, (0.05 + 0.14 * k) * loose);
  g.fillCircle(s.x, s.y, r);
}

// A frog held in the grip: crouched over it, chomped every grace until the frog
// hops free or dies. While it holds, the bullfrog does nothing else — no leap,
// no lash, no counter — and it is not open: a lash landed now counts its plain
// hits and never the open bonus, so staying to lash it down is a race the chomp
// wins.
function gripFrog(swamp, c, dt) {
  const s = c.sprite;
  const frog = swamp.frog;
  // The frog hopped free of the pull: the grip is broken, and the bullfrog
  // rests and is open for its recovery moment — the window the frog earns by
  // hopping out.
  if (!c.drag || swamp.state.over) {
    releaseGrip(swamp, c);
    return;
  }
  c.open = 0;
  c.vx = 0;
  c.vy = 0;
  face(c, Phaser.Math.Angle.Between(s.x, s.y, frog.x, frog.y));
  animateBoss(c, 'crouch');
  const g = c.grip;
  g.t -= dt;
  if (g.t <= 0) {
    // The chomp: the heavy share of the bar, and the grace before the next —
    // then the next ring starts closing at once. The grace is set before the
    // blow so the frame that lands it can never be counted twice.
    c.hitCool = BOSS_GRACE;
    if (swamp.challengeBlow) swamp.challengeBlow();
    swamp.hurt(biteSize(swamp, c.crushShare));
    // The frog may have died of it: the grip is let go with the run.
    if (!c.grip) return;
    g.t = BOSS_GRACE;
    g.for = BOSS_GRACE;
  }
  drawGripRing(swamp, c);
}

// The grip is broken: the pull ends, the crimson ring goes, and the bullfrog
// rests a moment and is open for its recovery window (the double-hit window the
// frog earned by hopping out). It does not counter.
function releaseGrip(swamp, c) {
  c.grip = null;
  c.drag = null;
  c.cool = restFor(c);
  c.open = c.recover;
  c.phase = 'roam';
  c.phaseT = 0;
  c.timer = 0;
  c.vx = 0;
  c.vy = 0;
  if (c.gripGfx) c.gripGfx.clear();
  animateBoss(c, 'idle');
}

// A hop, or the end of the run: the bullfrog lets the frog go. The grip is
// broken the same way wherever it is called from — the hop in the swamp, or the
// frog's death — so nothing is ever left held with nothing holding it. With the
// Deep grip boon (10j) the grip takes more than one hop to break: the first
// hop loosens it and the last one frees the frog. Returns true when the grip
// is broken and the frog is freed, false when it only loosens or there is
// nothing to break.
export function bossRelease(swamp) {
  const c = swamp && swamp.boss;
  if (!c) return false;
  if (c.grip) {
    if ((c.grip.hops || 1) > 1) {
      c.grip.hops -= 1;
      c.grip.loose = true;
      return false;
    }
    releaseGrip(swamp, c);
    return true;
  }
  c.drag = null;
  return false;
}

// The heron stands in the shallows among the reeds with its wings folded. Only a
// frog that comes right up to it rouses it: then it takes wing, flapping at the
// frog, and stabs with its beak when it has caught up before landing again.
const HERON_TAKE = 190;
const HERON_FLY = 140;
const HERON_PECK = 34;
const HERON_PECK_TIME = 0.36;
const HERON_STAND = 2.2;
const HERON_HOME = 460;
// Its beak's stab: a share of the frog's maximum health.
const HERON_BITE_SHARE = 0.18;

export function spawnHeron(swamp, x, y) {
  const c = createCreature(swamp, 'heron', x, y);
  Object.assign(c, { phase: 'stand', phaseT: 0 });
  return c;
}

// The beak stabs down at its own feet, at the end of its head, and hurts what is
// beneath it there: a short jab, never a line stretched across the swamp.
function heronStrike(swamp, c) {
  const s = c.sprite;
  const a = s.rotation - Math.PI / 2;
  const bx = s.x + Math.cos(a) * 16;
  const by = s.y + Math.sin(a) * 16;
  const beak = swamp.add.graphics().setDepth(worldDepth(s.y + 20));
  beak.lineStyle(5, 0xcfd8c4, 1);
  beak.lineBetween(s.x, s.y, bx, by);
  beak.fillStyle(0x2b3339, 1);
  beak.fillCircle(bx, by, 4);
  swamp.tweens.add({ targets: beak, alpha: 0, duration: 240, onComplete: () => beak.destroy() });
  const frog = swamp.frog;
  const reach = Phaser.Math.Distance.Between(bx, by, frog.x, frog.y);
  if (!swamp.isAirborne() && !swamp.hidden() && reach < HERON_PECK) {
    swamp.hurt(biteSize(swamp, HERON_BITE_SHARE));
  }
}

// Felled, it takes wing and leaves the swamp.
function flyOff(swamp, c) {
  swamp.tweens.add({
    targets: c.sprite,
    x: c.sprite.x + Phaser.Math.Between(-140, 140),
    y: c.sprite.y - 260,
    scale: c.sprite.scale * 0.7,
    alpha: 0,
    duration: 900,
    ease: 'Sine.easeIn',
    onComplete: () => c.sprite.destroy()
  });
}

function heron(swamp, c, dt, dist) {
  const frog = swamp.frog;
  const s = c.sprite;
  c.phaseT -= dt;
  if (c.phase === 'peck') {
    if (c.phaseT <= 0) {
      // It lands again, folds its wings and stands among the reeds.
      c.phase = 'stand';
      c.phaseT = HERON_STAND;
      s.anims.stop();
      s.setTexture('heron');
    }
    return;
  }
  if (c.phase === 'stand') {
    // It stands still, turning toward the frog as it comes near, so its dagger
    // beak is ready for the moment it takes wing.
    if (dist < 340 && dist !== Infinity) {
      const want = Phaser.Math.Angle.Between(s.x, s.y, frog.x, frog.y) + Math.PI / 2;
      let diff = want - s.rotation;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      s.rotation += Phaser.Math.Clamp(diff, -2.2 * dt, 2.2 * dt);
    }
    if (c.phaseT > 0) return;
    // Only the frog coming right up to it sets it flying.
    if (dist < sensed(swamp, HERON_TAKE) && !swamp.hidden()) {
      c.phase = 'fly';
      c.wig = 0;
      if (ANIMS.has('heron-flap')) s.play('heron-flap', true);
    }
    return;
  }
  // Flying, it flaps at the frog over whatever is below it, and stabs its beak
  // at the frog when it has caught up. Being a bird it has no tongue to reach
  // with, so the frog can outrun it on the moss and the mud.
  const a = Phaser.Math.Angle.Between(s.x, s.y, frog.x, frog.y);
  c.wig = (c.wig || 0) + dt * 12;
  s.rotation = a + Math.PI / 2 + Math.sin(c.wig) * 0.07;
  if (dist > HERON_HOME) {
    // The frog has got clean away: it lands and stands again.
    c.phase = 'stand';
    c.phaseT = HERON_STAND;
    s.anims.stop();
    s.setTexture('heron');
    return;
  }
  if (dist > HERON_PECK) {
    const step = Math.min(dist - HERON_PECK, HERON_FLY * pursuit(swamp) * dt);
    s.x += Math.cos(a) * step;
    s.y += Math.sin(a) * step;
    return;
  }
  c.phase = 'peck';
  c.phaseT = HERON_PECK_TIME;
  heronStrike(swamp, c);
}

// A duck paddles the deep water with her ducklings in a line behind her. Taking
// one of them rouses her, and she paddles at the frog to peck it.
export const DUCKLINGS = 5;
const DUCK_LINE = 40;
const DUCK_CHARGE = 150;
const DUCK_CALM = 2.5;
// Her peck: a share of the frog's maximum health.
const DUCK_PECK_SHARE = 0.15;

export function spawnDuck(swamp) {
  const p = randomPoint(swamp.terrain, ['deep'], { x: swamp.frog.x, y: swamp.frog.y, r: 600 });
  if (!p) return false;
  const duck = createCreature(swamp, 'duck', p.x, p.y);
  duck.phase = 'paddle';
  duck.phaseT = 0;
  duck.heading = Math.atan2(duck.vy, duck.vx);
  swamp.duck = duck;
  swamp.creatures.push(duck);
  // A new duck tops the line back up to its length.
  const line = swamp.creatures.filter((c) => c.kind === 'duckling' && !c.dead).length;
  for (let i = line; i < DUCKLINGS; i++) addDuckling(swamp);
  return true;
}

// A new duckling climbs in at the back of the line behind the duck.
export function addDuckling(swamp) {
  const duck = swamp.duck;
  if (!duck || duck.dead) return;
  const h = duck.heading;
  const line = swamp.creatures.filter((c) => c.kind === 'duckling' && !c.dead).length;
  const x = Phaser.Math.Clamp(duck.sprite.x - Math.cos(h) * DUCK_LINE * (line + 1), 24, WORLD_W - 24);
  const y = Phaser.Math.Clamp(duck.sprite.y - Math.sin(h) * DUCK_LINE * (line + 1), 24, WORLD_H - 24);
  const c = createCreature(swamp, 'duckling', x, y);
  c.index = line;
  swamp.creatures.push(c);
}

function duckling(swamp, c, dt) {
  const duck = swamp.duck;
  const s = c.sprite;
  if (!duck || duck.dead) {
    if (c.timer <= 0) wander(c);
    move(swamp, c, dt, isWater);
    return;
  }
  // It holds its place in the line, swimming to fill its slot behind the duck.
  const h = duck.heading;
  const tx = Phaser.Math.Clamp(duck.sprite.x - Math.cos(h) * DUCK_LINE * (c.index + 1), 24, WORLD_W - 24);
  const ty = Phaser.Math.Clamp(duck.sprite.y - Math.sin(h) * DUCK_LINE * (c.index + 1), 24, WORLD_H - 24);
  if (Phaser.Math.Distance.Between(s.x, s.y, tx, ty) > 14) {
    aim(c, tx, ty, c.def.speed * 1.6);
  } else {
    c.vx = 0;
    c.vy = 0;
  }
  move(swamp, c, dt, isWater);
  if (c.vx || c.vy) s.rotation = Math.atan2(c.vy, c.vx) + Math.PI / 2;
}

function duck(swamp, c, dt, dist) {
  const frog = swamp.frog;
  c.phaseT -= dt;
  if (c.phase === 'charge') {
    // Roused, she breaks from her line and paddles right at the frog, pecking
    // when she reaches it.
    approach(swamp, c, frog, dt, DUCK_CHARGE, isWater, DUCK_TOUCH);
    if (c.vx || c.vy) c.heading = Math.atan2(c.vy, c.vx);
    c.sprite.rotation = c.heading + Math.PI / 2;
    if (dist < DUCK_BITE && c.cool <= 0) {
      c.cool = 1.4;
      if (!swamp.isAirborne()) swamp.hurt(biteSize(swamp, DUCK_PECK_SHARE));
      // A peck settles her, and she paddles back to her line.
      c.phase = 'calm';
      c.phaseT = DUCK_CALM;
      c.vx = 0;
      c.vy = 0;
    }
    return;
  }
  // Calm or paddling, she cruises the deep water with the line behind her.
  if (c.phase === 'calm' && c.phaseT <= 0) c.phase = 'paddle';
  if (c.timer <= 0) wander(c);
  move(swamp, c, dt, isWater);
  if (c.vx || c.vy) c.heading = Math.atan2(c.vy, c.vx);
  c.sprite.rotation = c.heading + Math.PI / 2;
}

// A rival frog wanders the swamp lashing its own tongue at the flies and
// dragonflies before the frog can, so they are scarcer nearby. It never starts
// anything, and drifts away to another stretch now and then. Struck by the
// frog's lash it turns on the frog and fights back — the lash is its only
// attack, and it never fights as the bullfrog does — and every new hit starts
// that fight afresh.
// Rivals come in three sizes: the bigger one is harder to fight, hits harder
// and leaves more gems, all in proportion to its size.
const RIVAL_TONGUE = 130;
const RIVAL_REST = 1.1;
const RIVAL_DRIFT = 18;
const RIVAL_AWAY = 3.5;
const RIVAL_SIZES = [0.8, 1, 1.3];
// Its health at size 1: 2 hits small, 3 same and 4 big.
const RIVAL_HP = 3;
// Its lash's bite at size 1, as a share of the frog's maximum health: about
// 6% small, 8% same and 10% big.
const RIVAL_LASH_SHARE = 0.08;
// How close its tongue's tip must come to catch the frog, at size 1.
const RIVAL_TIP = 12;
// How long a struck rival keeps fighting, and how far the frog gets before it
// is lost to it.
const RIVAL_FIGHT = 7;
const RIVAL_LOSE = 520;

export function spawnRival(swamp) {
  const avoid = {
    x: swamp.frog.x,
    y: swamp.frog.y,
    r: 500
  };
  // In the old ruins a rival is never set on a wall line, so it walks its
  // rooms from the doorway they open on.
  const p = swamp.clearPoint
    ? swamp.clearPoint(['mud', 'moss'], avoid)
    : randomPoint(swamp.terrain, ['mud', 'moss'], avoid);
  if (!p) return;
  const c = createCreature(swamp, 'rival', p.x, p.y);
  // Every rival wears a random one of the first fifty morphs from the morph
  // menu, locked or not, baked light for the swamp, so no two rivals ever need
  // to look alike.
  const morph = RIVAL_MORPHS[Phaser.Math.Between(0, RIVAL_MORPHS.length - 1)];
  ensureFrogFrames(swamp, morph, true);
  c.morph = morph.key;
  c.sprite.setTexture(`${morph.prefix}frog`);
  // It is one of three sizes, picked when it is made: its body, the reach of
  // its lash, its health, its bite and the gems it leaves all go with its
  // size.
  const which = Phaser.Math.Between(0, RIVAL_SIZES.length - 1);
  const size = RIVAL_SIZES[which];
  c.sprite.setScale(HALF * size, HALF * size);
  c.size = size;
  c.gems = which + 1;
  c.hp = Math.max(1, Math.round(RIVAL_HP * size));
  Object.assign(c, { phase: 'wander', phaseT: RIVAL_DRIFT, tongue: null, fight: 0 });
  initFrogLook(swamp, c, `${morph.prefix}frog`, morph.pal, false);
  swamp.creatures.push(c);
}

// It lashes at the nearest bug it can see, and the bug is gone when the tip of
// its tongue reaches it.
function lashBug(swamp, c) {
  const s = c.sprite;
  let best = null;
  let bestD = RIVAL_TONGUE * (c.size || 1);
  for (const b of swamp.creatures) {
    if ((b.kind !== 'fly' && b.kind !== 'dragonfly') || b.dead || b.grabbed) continue;
    const d = Phaser.Math.Distance.Between(b.sprite.x, b.sprite.y, s.x, s.y);
    if (d > bestD) continue;
    // It cannot see a bug a frog hidden under the water is going for.
    if (swamp.hidden()) {
      const fd = Phaser.Math.Distance.Between(b.sprite.x, b.sprite.y, swamp.frog.x, swamp.frog.y);
      if (fd < d) continue;
    }
    bestD = d;
    best = b;
  }
  if (!best) return false;
  c.tongue = {
    bug: best,
    angle: Phaser.Math.Angle.Between(s.x, s.y, best.sprite.x, best.sprite.y),
    len: 0,
    reach: bestD + 8,
    phase: 'out'
  };
  c.facing = c.tongue.angle;
  c.frogLunge = LUNGE_TIME;
  return true;
}

// The rival's own tongue, let out after the bug and drawn back again: the same
// lash every frog has, at the rival's own size. A fighting rival lets it out
// after the frog instead — the same lash, aimed at where the frog is — and it
// takes its slice of the frog's health, never pulling the frog in except on
// the lash that fells it.
function rivalTongue(swamp, c, dt) {
  const t = c.tongue;
  const s = c.sprite;
  const g = swamp.tongueFor(c);
  const m = frogMouth(s, t.angle, FROG_PLAY_SCALE);
  const size = c.size || 1;
  const w = (s.scaleY || 1) * FROG_PLAY_SCALE;
  if (t.phase === 'out') {
    t.len = Math.min(t.reach, t.len + LASH_SPEED * dt);
    if (t.len >= t.reach) t.phase = 'back';
  } else {
    t.len -= LASH_BACK * dt;
    if (t.len <= 0) {
      const ate = t.ate;
      c.tongue = null;
      c.cool = RIVAL_REST;
      if (ate) c.frogGulp = GULP_TIME;
      return;
    }
  }
  const tip = { x: m.x + Math.cos(t.angle) * t.len, y: m.y + Math.sin(t.angle) * t.len };
  if (t.foe) {
    // The tip takes the frog once, only while it is in sight and on the ground:
    // the lash takes its slice of the frog's health, in proportion to the
    // rival's size, and only the lash that fells the frog pulls it in.
    const frog = swamp.frog;
    if (
      t.phase === 'out' &&
      !t.hit &&
      !swamp.hidden() &&
      !swamp.isAirborne() &&
      !(swamp.wallBetween && swamp.wallBetween(m.x, m.y, frog.x, frog.y)) &&
      Phaser.Math.Distance.Between(tip.x, tip.y, frog.x, frog.y) < RIVAL_TIP * size
    ) {
      t.hit = true;
      swamp.hurt(biteSize(swamp, RIVAL_LASH_SHARE * size));
      if (swamp.state && swamp.state.health <= 0) {
        t.phase = 'back';
        holdFrog(swamp, c, m, t.angle, w, t.len);
      }
    }
  } else {
    // The tip takes the bug it was after, and the bug is gone.
    const b = t.bug;
    if (
      t.phase === 'out' &&
      b &&
      !b.dead &&
      Phaser.Math.Distance.Between(tip.x, tip.y, b.sprite.x, b.sprite.y) < 15
    ) {
      b.dead = true;
      t.ate = true;
      swamp.tweens.add({
        targets: b.sprite,
        alpha: 0,
        scale: b.sprite.scale * 0.8,
        duration: 200,
        onComplete: () => b.sprite.destroy()
      });
      t.phase = 'back';
    }
  }
  drawLash(g, m, t.angle, t.len, w);
}

// The killing lash's pull: the frog is held on the tip and drawn in to the
// rival's mouth as the tongue comes back. A frog that is felled stops the
// swamp's step, so the pull is drawn by a tween of its own.
function holdFrog(swamp, c, m, angle, w, len0) {
  const g = swamp.tongueFor(c);
  const frog = swamp.frog;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  swamp.tweens.addCounter({
    from: len0,
    to: 0,
    duration: Math.max(80, (len0 / LASH_BACK) * 1000),
    onUpdate: (tw) => {
      const len = tw.getValue();
      frog.setPosition(m.x + cos * len, m.y + sin * len);
      g.clear();
      drawLash(g, m, angle, len, w);
    },
    onComplete: () => {
      g.clear();
      if (c.tongue) c.tongue = null;
    }
  });
}

// A rival lashed by the frog turns on it and fights back: it drops its bugs
// and hops after the frog at its own pace, and stops to lash at it when the
// frog is in reach. Its lash is its only attack — it never leaps, grips or
// croaks as the bullfrog does — and it loses the frog under the water, in a
// bush or far off.
function rivalFight(swamp, c, dt) {
  const frog = swamp.frog;
  const s = c.sprite;
  const size = c.size || 1;
  c.fight -= dt;
  const far = Phaser.Math.Distance.Between(s.x, s.y, frog.x, frog.y);
  // A wall of the old ruins hides the frog from a rival, as a bush or the deep
  // water does, and it goes back to its own bugs.
  const walled = !!(swamp.wallBetween && swamp.wallBetween(s.x, s.y, frog.x, frog.y));
  if (c.fight <= 0 || swamp.hidden() || walled || far > RIVAL_LOSE) {
    c.fight = 0;
    c.phase = 'wander';
    c.phaseT = RIVAL_DRIFT;
    c.timer = 0;
    return;
  }
  const pace = SPEED[terrainAt(swamp.terrain, s.x, s.y)];
  if (far <= RIVAL_TONGUE * size) {
    // In reach it holds still and lashes at the frog, once its rest is over.
    c.vx = 0;
    c.vy = 0;
    face(c, Phaser.Math.Angle.Between(s.x, s.y, frog.x, frog.y));
    if (c.cool <= 0) rivalLash(swamp, c);
    return;
  }
  // Out of reach it hops after the frog, as it hops about the swamp.
  if (c.timer <= 0) {
    aim(c, frog.x, frog.y, c.def.speed * pace);
    c.timer = 0.7;
    hopPulse(c);
  }
  move(swamp, c, dt);
  if (c.vx || c.vy) c.facing = Math.atan2(c.vy, c.vx);
}

// The fighting rival lets its tongue out after the frog: aimed at where the
// frog is, the same lash it lets out at a bug, and only ever at the frog.
function rivalLash(swamp, c) {
  const s = c.sprite;
  const frog = swamp.frog;
  const size = c.size || 1;
  const angle = Phaser.Math.Angle.Between(s.x, s.y, frog.x, frog.y);
  const m = frogMouth(s, angle, FROG_PLAY_SCALE);
  let reach = Phaser.Math.Distance.Between(m.x, m.y, frog.x, frog.y) + RIVAL_TIP * size;
  // A rival's tongue stops at the stone of the old ruins like the frog's: it is
  // clipped at the first wall on its line and draws back from the wall's face.
  if (swamp.wallClip) reach = Math.min(reach, swamp.wallClip(m.x, m.y, frog.x, frog.y));
  c.tongue = { foe: true, angle, len: 0, reach, phase: 'out', hit: false };
  c.vx = 0;
  c.vy = 0;
  c.facing = angle;
  c.frogLunge = LUNGE_TIME;
}

function rival(swamp, c, dt) {
  const frog = swamp.frog;
  // With its tongue out it holds still, so the lash reads as a lash.
  if (c.tongue) {
    rivalTongue(swamp, c, dt);
    return;
  }
  // Lashed by the frog, it turns on it and fights back; else it goes on
  // hopping about and lashing at the swamp's bugs.
  if ((c.fight || 0) > 0) {
    rivalFight(swamp, c, dt);
    return;
  }
  // It hops about at an easy pace, well short of the frog's own speed.
  const pace = SPEED[terrainAt(swamp.terrain, c.sprite.x, c.sprite.y)];
  c.phaseT -= dt;
  if (c.phase !== 'drift' && c.phaseT <= 0) {
    // It drifts away from the frog to another stretch of the swamp.
    c.phase = 'drift';
    c.phaseT = RIVAL_AWAY;
    c.timer = RIVAL_AWAY;
    aim(c, 2 * c.sprite.x - frog.x, 2 * c.sprite.y - frog.y, c.def.speed * pace);
    hopPulse(c);
  } else if (c.phase === 'drift' && c.phaseT <= 0) {
    c.phase = 'wander';
    c.phaseT = RIVAL_DRIFT;
    c.timer = 0;
  } else if (c.phase !== 'drift' && c.timer <= 0) {
    wander(c, pace);
    hopPulse(c);
  }
  move(swamp, c, dt);
  if (c.vx || c.vy) c.facing = Math.atan2(c.vy, c.vx);
  // Between hops it looks for a bug to lash at, a few times a second.
  if (c.cool <= 0) {
    c.cool = 0.25;
    if (lashBug(swamp, c)) {
      c.vx = 0;
      c.vy = 0;
    }
  }
}

// A small stretch and settle, so a rival reads as hopping rather than gliding.
function hopPulse(c) {
  startFrogHop(c);
}

// What a predator goes for at this moment: the nearest thing it can see — the
// frog or a rival frog — unless the bullfrog's croak has roused it (10h), when
// it turns on the frog for as long as the rouse lasts, whatever it was going
// for before. A frog hidden in a bush or under the water is still lost to it.
function preyFor(swamp, c, range) {
  if ((c.rouse || 0) > 0) {
    if (swamp.hidden()) return null;
    const frog = swamp.frog;
    return { x: frog.x, y: frog.y, rival: null };
  }
  return nearestPrey(swamp, c, range);
}

// The nearest thing a predator can go for: the frog, or a rival frog out in the
// open. A frog hidden in a bush or under the water is not a target.
function nearestPrey(swamp, c, range) {
  // Tracing a sight line steps through the ruins every six pixels. Only a
  // closer target within range can win, so reject the rest before tracing.
  const s = c.sprite;
  let bestSq = range * range;
  let target = null;
  const consider = (sprite, rival) => {
    const dx = s.x - sprite.x;
    const dy = s.y - sprite.y;
    const d = dx * dx + dy * dy;
    if (d >= bestSq) return;
    if (swamp.walls && swamp.wallBetween(s.x, s.y, sprite.x, sprite.y)) return;
    bestSq = d;
    target = { x: sprite.x, y: sprite.y, rival };
  };
  if (!swamp.hidden()) consider(swamp.frog, null);
  for (const o of swamp.rivalList) {
    if (o !== c && !o.dead && o.hp > 0) consider(o.sprite, o);
  }
  return target;
}

// A bite lands on the frog or on a rival frog, whichever the predator caught.
// The share it takes of the frog's health is given in; a rival frog takes a
// bite of its own (one of its health), whatever the share was.
function bitePrey(swamp, prey, share) {
  if (prey.rival) hurtRival(swamp, prey.rival);
  else swamp.hurt(biteSize(swamp, share));
}

// A rival frog bitten by a predator flinches, and after a few bites it is gone.
function hurtRival(swamp, r) {
  r.hp -= 1;
  flinch(swamp, r);
  if (r.hp > 0) return;
  r.dead = true;
  if (r.frogPulse) r.frogPulse.clear();
  if (r.tongueGfx) {
    r.tongueGfx.destroy();
    r.tongueGfx = null;
  }
  swamp.tweens.killTweensOf(r.sprite);
  swamp.tweens.add({
    targets: r.sprite,
    alpha: 0,
    scale: 0.8,
    duration: 300,
    onComplete: () => r.sprite.destroy()
  });
}

// A turtle walks the mud and moss and paddles the water, very slowly, and bites
// hard if it catches the frog. It has no tongue to reach with: it has to close on
// it first, and then it rests a moment before it can bite again.
const TURTLE_SEEK = 300;
const TURTLE_PACE = 12;
// In the water it paddles slower than it walks, carrying its shell.
const TURTLE_SWIM = 0.7;
const TURTLE_REACH = 22;
// Its bite: a share of the frog's maximum health.
const TURTLE_BITE_SHARE = 0.18;
const TURTLE_BITE_TIME = 0.3;
const TURTLE_REST = 1.2;
// It pulls into its shell when the frog or a rival comes close, and again most
// of the time at the first touch of the tongue while its shell is ready — but
// not every time, so now and then a lash lands on it and it takes the hit. It
// cannot be hurt at all while tucked in, but it can only stay in there briefly
// before it has to come out again, and then it cannot tuck in again for a
// moment.
const TURTLE_HIDE_AT = 86;
const TURTLE_HIDE = 1.8;
const TURTLE_SHELL_REST = 2.6;
// The share of first lashes, with the shell ready, that it slips into its
// shell for: eight in ten.
const TURTLE_HIDE_CHANCE = 0.8;

export function spawnTurtle(swamp, x, y) {
  const c = createCreature(swamp, 'turtle', x, y);
  Object.assign(c, { phase: 'wait', phaseT: 0, hiding: false, hideT: 0, shellCool: 0 });
  return c;
}

// Tucked into its shell: its head, legs and tail are drawn inside and it is
// safe from the tongue and from every bite while it waits in there.
function hideTurtle(swamp, c) {
  const s = c.sprite;
  c.hiding = true;
  c.hideT = TURTLE_HIDE;
  c.phase = 'wait';
  c.vx = 0;
  c.vy = 0;
  s.anims.stop();
  s.setTexture(`turtle-${c.skin}-shell`);
}

// Out of its shell again: it comes out slowly, and its shell cannot hide it
// again for a moment, so a frog waiting beside it can catch it in the open.
function outTurtle(swamp, c) {
  const s = c.sprite;
  c.hiding = false;
  c.shellCool = TURTLE_SHELL_REST;
  s.setTexture(`turtle-${c.skin}-0`);
  if (ANIMS.has(`turtle-${c.skin}-walk`)) s.play(`turtle-${c.skin}-walk`, true);
}

function turtle(swamp, c, dt, dist) {
  const s = c.sprite;
  c.shellCool -= dt;
  if (c.hiding) {
    c.hideT -= dt;
    if (c.hideT <= 0) outTurtle(swamp, c);
    return;
  }
  c.phaseT -= dt;
  if (c.phase === 'bite') {
    if (c.phaseT <= 0) c.phase = 'wait';
    return;
  }
  // It is slowest in the water, where it paddles under the weight of its shell.
  const wet = isWater(terrainAt(swamp.terrain, s.x, s.y));
  const pace = (wet ? TURTLE_PACE * TURTLE_SWIM : TURTLE_PACE) * pursuit(swamp);
  // It goes at the nearest frog, slowly, over the land or through the water.
  const prey = preyFor(swamp, c, sensed(swamp, TURTLE_SEEK));
  if (prey && c.shellCool <= 0) {
    const near = Phaser.Math.Distance.Between(s.x, s.y, prey.x, prey.y);
    if (near < TURTLE_HIDE_AT) {
      hideTurtle(swamp, c);
      return;
    }
  }
  if (prey && c.cool <= 0) {
    const a = Phaser.Math.Angle.Between(s.x, s.y, prey.x, prey.y);
    s.rotation = a;
    const reach = Phaser.Math.Distance.Between(s.x, s.y, prey.x, prey.y);
    if (reach > TURTLE_REACH) {
      // One slow step, on whatever ground it is on: the mud, the moss, the
      // shallows or the deep water.
      const step = Math.min(reach - TURTLE_REACH, pace * dt);
      const nx = s.x + Math.cos(a) * step;
      const ny = s.y + Math.sin(a) * step;
      // A turtle turns back from a stone wall of the old ruins like a snake.
      if (nx > 0 && nx < WORLD_W && ny > 0 && ny < WORLD_H && !(swamp.wallAt && swamp.wallAt(nx, ny))) {
        s.x = nx;
        s.y = ny;
      }
      c.timer = 2;
      return;
    }
    // Close enough: it bites hard, then rests before the next one.
    c.phase = 'bite';
    c.phaseT = TURTLE_BITE_TIME;
    c.cool = TURTLE_REST;
    if (!swamp.isAirborne()) bitePrey(swamp, prey, TURTLE_BITE_SHARE);
    swamp.tweens.add({ targets: s, scale: s.scale * 1.2, duration: 90, yoyo: true });
    return;
  }
  // Nothing to go for, it wanders very slowly over the land and the water.
  if (c.timer <= 0) wander(c, 0.25);
  move(swamp, c, dt);
}

// Mosquitoes hang in the air in clouds that drift across the swamp. A cloud is
// thick over the water and thin over the dry ground, and each mosquito gives a
// tiny bite to the frog it lands on. The swamp starts with six clouds and more
// drift in as the levels climb; every cloud is the same band of ten.
export const MOSQUITO_CLOUDS = 6;
export const MOSQUITO_PER_CLOUD = 10;
const MOSQUITO_THICK = 26;
const MOSQUITO_THIN = 110;
// Its bite: a share of the frog's maximum health, each second it lands on it.
const MOSQUITO_BITE_SHARE = 0.005;
const MOSQUITO_BITE_EVERY = 1;

export function spawnMosquitoes(swamp, clouds = MOSQUITO_CLOUDS) {
  swamp.mosquitoClouds = [];
  for (let i = 0; i < clouds; i++) spawnMosquitoCloud(swamp);
}

// A new cloud of mosquitoes drifts in over the water, at a new spot well away
// from the frog, with its own band of ten around it.
export function spawnMosquitoCloud(swamp) {
  const p = randomPoint(swamp.terrain, ['shallow', 'deep'], {
    x: swamp.frog.x,
    y: swamp.frog.y,
    r: 500
  });
  if (!p) return false;
  const cloud = {
    x: p.x,
    y: p.y,
    heading: Math.random() * Math.PI * 2,
    speed: 14
  };
  swamp.mosquitoClouds.push(cloud);
  for (let j = 0; j < MOSQUITO_PER_CLOUD; j++) addMosquito(swamp, cloud);
  return true;
}

// A new mosquito drifts into a cloud, at its own place in it.
export function addMosquito(swamp, cloud) {
  const spot = Math.random() * Math.PI * 2;
  const r = MOSQUITO_THICK * Math.sqrt(Math.random());
  const x = cloud.x + Math.cos(spot) * r;
  const y = cloud.y + Math.sin(spot) * r;
  const c = createCreature(swamp, 'mosquito', x, y);
  c.cloud = cloud;
  c.spot = spot;
  swamp.creatures.push(c);
}

// A mosquito hovers around its place in the cloud, darting in quick little
// bites, and turns toward it a little at a time: its body faces the way it is
// going, at the speed it has always kept. A tiny bite of health when one lands
// on the frog.
const MOSQUITO_TURN = 9;
function mosquito(swamp, c, dt, dist) {
  const cloud = c.cloud;
  const s = c.sprite;
  if (c.heading === undefined) {
    c.heading = c.vx || c.vy ? Math.atan2(c.vy, c.vx) : Math.random() * Math.PI * 2;
    c.bob = 0;
    c.dartT = Math.random() * 0.4;
    c.dashing = false;
    c.driftAngle = c.heading;
  }
  let target;
  let pace;
  if (!cloud) {
    if (c.timer <= 0) {
      c.driftAngle = Math.random() * Math.PI * 2;
      c.timer = Phaser.Math.FloatBetween(0.5, 1.5);
    }
    target = c.driftAngle !== undefined ? c.driftAngle : (c.driftAngle = c.heading);
    pace = c.def.speed;
  } else {
    // Its place in the cloud: tight over the water, loose over the dry ground.
    const wet = isWater(terrainAt(swamp.terrain, cloud.x, cloud.y));
    const spread = wet ? MOSQUITO_THICK : MOSQUITO_THIN;
    const tx = cloud.x + Math.cos(c.spot) * spread;
    const ty = cloud.y + Math.sin(c.spot) * spread;
    target = Phaser.Math.Angle.Between(s.x, s.y, tx, ty);
    const reach = Phaser.Math.Distance.Between(s.x, s.y, tx, ty);
    pace = Math.min(c.def.speed, reach * 2.4 + 12);
    // Over its spot it beats its wings and darts in quick little turns.
    c.dartT -= dt;
    if (c.dartT <= 0) {
      c.dashing = !c.dashing;
      c.dartT = c.dashing
        ? Phaser.Math.FloatBetween(0.12, 0.3)
        : Phaser.Math.FloatBetween(0.2, 0.5);
    }
    pace *= c.dashing ? 1.45 : 0.65;
    if (dist < 22) pace = Math.max(pace, c.def.speed * 0.9);
  }
  // It turns toward its place in the cloud quickly, never snapping round.
  let diff = target - c.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  c.heading += Phaser.Math.Clamp(diff, -MOSQUITO_TURN * dt, MOSQUITO_TURN * dt);
  c.vx = Math.cos(c.heading) * pace;
  c.vy = Math.sin(c.heading) * pace;
  move(swamp, c, dt, null, true);
  // A bank it had to bounce off turns it back the other way.
  c.heading = Math.atan2(c.vy, c.vx);
  // As it hovers its body rises and dips a little on its wings.
  c.bob += dt * (c.dashing ? 20 : 13);
  s.setScale(HALF * (1 + 0.035 * Math.sin(c.bob)));
  // A tiny bite of health when one lands on the frog.
  if (dist < 22) {
    if (c.biteT === undefined) c.biteT = MOSQUITO_BITE_EVERY;
    c.biteT -= dt;
    if (c.biteT <= 0) {
      c.biteT = MOSQUITO_BITE_EVERY;
      swamp.damage(biteSize(swamp, MOSQUITO_BITE_SHARE));
    }
  }
}

const AI = {
  fly,
  dragonfly,
  firefly,
  beetle,
  leech,
  snake,
  gator,
  bullfrog,
  heron,
  duck,
  duckling,
  rival,
  turtle,
  mosquito
};

export function stepCreature(swamp, c, dt) {
  if (c.grabbed || c.dead) {
    if ((c.kind === 'rival' || c.kind === 'bullfrog') && c.frogOrigin && c.sprite.active) {
      if (c.frogPulse) c.frogPulse.clear();
      c.sprite.setDisplayOrigin(c.frogOrigin.x, c.frogOrigin.y);
    }
    return;
  }
  // A gator swimming fast under a lily pad passes beneath the leaf, hidden and
  // dimmed, until it slows enough to rise over it, as the frog does.
  if (c.kind === 'gator') swamp.gatorPadState(c);
  // Below the surface, tucked into a bush or under a lily pad the frog is
  // hidden, so nothing in the swamp can find it; and a gator under a pad cannot
  // find a frog riding on top of it either.
  const dist =
    swamp.hidden() || (c.kind === 'gator' && c.padUnder)
      ? Infinity
      : Phaser.Math.Distance.Between(c.sprite.x, c.sprite.y, swamp.frog.x, swamp.frog.y);
  c.timer -= dt;
  c.cool -= dt;
  // A predator roused by the bullfrog's croak turns on the frog for a moment,
  // and that moment runs out whether or not it can see the frog.
  if (c.rouse > 0) c.rouse = Math.max(0, c.rouse - dt);
  AI[c.kind](swamp, c, dt, dist);
  // Anything on the ground is sorted by its y with the plants and the frog, so
  // it is drawn behind what is above it and in front of what is below. The
  // fliers stay over everything. A heron on the wing or a bullfrog in a leap
  // over the walls of the old ruins is drawn over the stone, and still under
  // the night shade, so it never reads as passing under a wall it flies over.
  if (c.def.depth < 30) {
    const over =
      swamp.walls &&
      ((c.kind === 'heron' && c.phase === 'fly') || (c.kind === 'bullfrog' && c.phase === 'leap'));
    const depth = over ? 18.6 : worldDepth(c.sprite.y);
    if (c.sprite.depth !== depth) c.sprite.setDepth(depth);
  }
  // A gator that has gone under a lily pad is dimmed and the pad is raised
  // over it, and both settle back once it comes clear.
  if (c.kind === 'gator') swamp.gatorPadDepth(c);
  if (c.kind === 'firefly') glow(swamp, c, dt);
  // The gator's clock: the attack loop while it bites, the bite flash, the
  // swim and rest sets otherwise.
  if (c.kind === 'gator') gatorTicks(swamp, c, dt);
  // The rival frogs and the Boss Frog move with the same feel as the player's
  // frog: breathing, blinking, sway, hops, landings, lash lunges and gulps.
  if (c.kind === 'rival' || c.kind === 'bullfrog') animateFrogCreature(swamp, c, dt);
}

function flinch(swamp, c) {
  c.sprite.setTint(0xff7070);
  // Struck, the bullfrog grunts low in pain.
  if (c.kind === 'bullfrog' && swamp.onScreen && swamp.onScreen(c.sprite.x, c.sprite.y, 40)) sfx.groan();
  swamp.time.delayedCall(140, () => {
    if (!c.sprite.active) return;
    // A creature with a colour of its own keeps it after flinching.
    if (c.tint) c.sprite.setTint(c.tint);
    else c.sprite.clearTint();
  });
}

// A creature felled gives back its own share of the frog's health, the same
// share swallowing it would give, so a predator put down is still a meal. A
// creature swallowed whole gets the same share when it reaches the mouth; a
// bullfrog gives its fifth on being felled, so its own share here is nothing.
function fellHeal(swamp, c) {
  swamp.heal(c.def.heal);
}

// The tongue touched a creature. A lash that was wound up hits harder than a
// quick flick: a fully wound one does two hits' worth of damage. The lash bought
// with gems at the pause screen adds a hit for each of its levels, and every
// bullfrog the run takes out makes the lash bite a little harder of its own, so
// the frog grows in strength as it grows in size and health. Returns 'grab' when
// the tongue can hold it, or 'hurt' when it only wounded it.
export function tongueHit(swamp, c, wound = 0) {
  const upgrades = (swamp.state && swamp.state.upgrades) || {};
  const level = (swamp.state && swamp.state.bossLevel) || 1;
  const grown = Math.floor((level - 1) / 5);
  // A lash that lands while the bullfrog is open (BOSS_RECOVER, after its own
  // attack) counts one more hit: the reward for reading its move and answering
  // in the moment it leaves.
  const rip = c.kind === 'bullfrog' && (c.open || 0) > 0 ? 1 : 0;
  const hits = 1 + Math.round(Phaser.Math.Clamp(wound, 0, 1)) + (upgrades.bite || 0) + grown + rip;
  c.hp -= hits;
  // A lash landed on the bullfrog starts its feed over: it only feeds on the
  // seconds in which the frog lands no lash on it. The first lash that lands is
  // the guided first run's last lesson done, so the tutorial never waits on
  // felling it.
  if (c.kind === 'bullfrog') {
    c.feed = 0;
    if (swamp.bossStruck) swamp.bossStruck();
  }
  // A heavy lash lands heavily, and the swamp shows it.
  if (hits > 1) {
    swamp.cameras.main.shake(90, 0.004);
    haptic('impact');
  }
  if (c.kind === 'gator' || c.kind === 'bullfrog') {
    flinch(swamp, c);
    if (c.hp <= 0) {
      c.dead = true;
      if (c.frogPulse) c.frogPulse.clear();
      // Felling the bullfrog clears the swamp's alert: it comes back later,
      // bigger, stronger and in another colour.
      if (c.kind === 'bullfrog') {
        swamp.bossDefeated();
        sfx.bossDown();
        // Felled, it lets the frog go: the grip ends and the crimson ring goes.
        c.grip = null;
        c.drag = null;
        if (c.tongueGfx) {
          c.tongueGfx.destroy();
          c.tongueGfx = null;
        }
        if (c.rimGfx) {
          c.rimGfx.destroy();
          c.rimGfx = null;
        }
        if (c.gripGfx) {
          c.gripGfx.destroy();
          c.gripGfx = null;
        }
      }
      swamp.award(c.def.points, c.sprite.x, c.sprite.y);
      // Felled, it gives back its share of the frog's health as well, and
      // leaves its gems behind for the tongue upgrades — the second bullfrog
      // carries twice as many as the first.
      fellHeal(swamp, c);
      swamp.dropGems(c.sprite.x, c.sprite.y, c.kind === 'bullfrog' ? c.gems || 5 : 2);
      swamp.tweens.add({
        targets: c.sprite,
        alpha: 0,
        scale: c.sprite.scale * 1.6,
        duration: 400,
        onComplete: () => c.sprite.destroy()
      });
    }
    // Every hit the bullfrog takes is answered at once: it turns on the frog
    // and fights straight back, dropping its rest and winding its lash or
    // gathering for a leap.
    if (c.kind === 'bullfrog' && !c.dead) bossRetaliate(swamp, c);
    return 'hurt';
  }
  if (c.kind === 'rival') {
    flinch(swamp, c);
    // Struck, it turns on the frog and fights back, and every new hit starts
    // that fight afresh. It is not pulled in: the lash comes back empty.
    if (c.hp > 0) {
      c.fight = RIVAL_FIGHT;
      c.tongue = null;
      c.phase = 'wander';
      return 'hurt';
    }
    // The killing lash takes it: the tongue holds it and pulls it in, and it is
    // swallowed like any creature the lash fells.
    c.dead = true;
    if (c.frogPulse) c.frogPulse.clear();
    return 'grab';
  }
  if (c.kind === 'duck') {
    flinch(swamp, c);
    if (c.hp > 0) return 'hurt';
    c.dead = true;
    swamp.award(c.def.points, c.sprite.x, c.sprite.y);
    fellHeal(swamp, c);
    swamp.dropGems(c.sprite.x, c.sprite.y, 2);
    swamp.tweens.add({
      targets: c.sprite,
      alpha: 0,
      scale: c.sprite.scale * 1.6,
      duration: 400,
      onComplete: () => c.sprite.destroy()
    });
    return 'hurt';
  }
  if (c.kind === 'turtle') {
    // Tucked into its shell it cannot be hurt: the tongue glances off it.
    if (c.hiding) {
      sfx.tap();
      return 'hurt';
    }
    // Its shell is ready: most of the time the first touch pulls it inside
    // before the lash can bite, and a frog has to wait for it to come out to
    // catch it in the open — but not every time, so a lash now and then lands
    // on it and takes the hit.
    if (c.shellCool <= 0 && Math.random() < TURTLE_HIDE_CHANCE) {
      hideTurtle(swamp, c);
      sfx.tap();
      return 'hurt';
    }
    flinch(swamp, c);
    if (c.hp > 0) return 'hurt';
    // Two hits fell it, and it leaves two gems behind.
    c.dead = true;
    swamp.award(c.def.points, c.sprite.x, c.sprite.y);
    fellHeal(swamp, c);
    swamp.dropGems(c.sprite.x, c.sprite.y, 2);
    swamp.tweens.add({
      targets: c.sprite,
      alpha: 0,
      scale: c.sprite.scale * 1.4,
      duration: 400,
      onComplete: () => c.sprite.destroy()
    });
    return 'hurt';
  }
  if (c.kind === 'heron') {
    if (c.hp > 0) {
      flinch(swamp, c);
      return 'hurt';
    }
    // Two hits and it takes wing, dropping gems as it goes.
    c.dead = true;
    swamp.award(c.def.points, c.sprite.x, c.sprite.y);
    fellHeal(swamp, c);
    swamp.dropGems(c.sprite.x, c.sprite.y, 3);
    flyOff(swamp, c);
    return 'hurt';
  }
  // A mosquito is never held on the tongue: the sweep swallows it outright.
  if (c.kind === 'mosquito') return 'grab';
  if (c.hp > 0) {
    flinch(swamp, c);
    return 'hurt';
  }
  return 'grab';
}

// The creature reached the frog's mouth and is swallowed.
export function eatCreature(swamp, c) {
  const def = c.def;
  c.dead = true;
  if (c.frogPulse) c.frogPulse.clear();
  if (c.tongueGfx) {
    c.tongueGfx.destroy();
    c.tongueGfx = null;
  }
  swamp.state.eaten += 1;
  // The swamp's challenge keeps count of what the frog is asked to eat.
  swamp.challengeEaten(c.kind);
  swamp.swallow(def.points, c.sprite.x, c.sprite.y);
  if (c.kind === 'snake') swamp.dropGems(c.sprite.x, c.sprite.y, 1);
  // A rival frog felled by the killing lash leaves gems in proportion to its
  // size: one small, two the same and three big.
  if (c.kind === 'rival') swamp.dropGems(c.sprite.x, c.sprite.y, c.gems || 1);
  if (c.kind === 'duckling') {
    // Taking a duckling is worth a gem and rouses the duck.
    swamp.dropGems(c.sprite.x, c.sprite.y, 1);
    swamp.rouseDuck();
  }
  // Every creature gives something back: its own share of the frog's health,
  // and any of it, even a mosquito, heals all the way towards a full bar.
  swamp.heal(def.heal);
  // A swarm is a cloud of tiny bites, so mosquitoes make one shimmer for the
  // whole mouthful, played by the tongue's sweep, rather than a gulp each.
  if (c.kind !== 'mosquito') {
    haptic('gulp');
    sfx.gulp();
  }
  swamp.tweens.add({
    targets: c.sprite,
    x: swamp.frog.x,
    y: swamp.frog.y,
    scale: c.sprite.scale * 0.4,
    alpha: 0,
    duration: 160,
    onComplete: () => c.sprite.destroy()
  });
}
