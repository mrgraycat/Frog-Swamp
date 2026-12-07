// The swamp's creatures: where each kind lives, how it moves, and what happens
// when the tongue reaches it or when it reaches the frog. The swamp scene is
// passed in as `swamp`, and gives access to the frog, the terrain and the state.
import { terrainAt, randomPoint, isWater, isLand, WORLD_W, WORLD_H } from './world.js';
import { haptic } from './haptics.js';

export const KINDS = {
  fly: { key: 'fly', depth: 60, r: 10, points: 10, heal: 6, hp: 1, speed: 70 },
  dragonfly: { key: 'dragonfly', depth: 60, r: 14, points: 15, heal: 3, hp: 1, speed: 125 },
  firefly: { key: 'firefly', depth: 60, r: 10, points: 25, heal: 0, hp: 1, speed: 28, heat: 25 },
  leech: { key: 'leech', depth: 13, r: 12, points: 20, heal: 10, hp: 1, speed: 22 },
  snake: { key: 'snake', depth: 15, r: 14, points: 40, heal: 15, hp: 2, speed: 50 },
  gator: { key: 'gator', depth: 14, r: 46, points: 150, heal: 0, hp: 5, speed: 22 },
  bullfrog: { key: 'bullfrog', depth: 20, r: 60, points: 1000, heal: 0, hp: 12, speed: 40 },
  heron: { key: 'heron', depth: 12, r: 26, points: 80, heal: 0, hp: 2, speed: 0 },
  duck: { key: 'duck', depth: 13, r: 26, points: 120, heal: 0, hp: 3, speed: 60 },
  duckling: { key: 'duckling', depth: 13, r: 12, points: 25, heal: 2, hp: 1, speed: 60 },
};

export function createCreature(swamp, kind, x, y) {
  const def = KINDS[kind];
  const sprite = swamp.add.image(x, y, def.key).setDepth(def.depth);
  const c = {
    kind, def, sprite, hp: def.hp, vx: 0, vy: 0, timer: 0, cool: 0,
    grabbed: false, dead: false, glow: Math.random() * 6, night: false
  };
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
  c.sprite.setScale(1 + 0.4 * n * pulse);
}

function wander(c) {
  const a = Math.random() * Math.PI * 2;
  c.vx = Math.cos(a) * c.def.speed;
  c.vy = Math.sin(a) * c.def.speed;
  c.timer = 1 + Math.random() * 2;
}

function aim(c, x, y, speed) {
  const a = Phaser.Math.Angle.Between(c.sprite.x, c.sprite.y, x, y);
  c.vx = Math.cos(a) * speed;
  c.vy = Math.sin(a) * speed;
}

// Moves the creature, and turns it round where its kind may not go.
function move(swamp, c, dt, allowed) {
  const s = c.sprite;
  const nx = s.x + c.vx * dt;
  const ny = s.y + c.vy * dt;
  const inside = nx > 0 && nx < WORLD_W && ny > 0 && ny < WORLD_H;
  if (inside && (!allowed || allowed(terrainAt(swamp.terrain, nx, ny)))) {
    s.x = nx;
    s.y = ny;
  } else {
    c.vx = -c.vx;
    c.vy = -c.vy;
    c.timer = 0;
  }
  if (c.kind !== 'fly' && c.kind !== 'firefly' && (c.vx || c.vy)) {
    s.rotation = Math.atan2(c.vy, c.vx);
  }
}

function flier(swamp, c, dt, dist) {
  const frog = swamp.frog;
  if (c.kind !== 'firefly' && dist < 110) {
    // Flies and dragonflies bolt away from the frog.
    const s = c.sprite;
    aim(c, 2 * s.x - frog.x, 2 * s.y - frog.y, c.def.speed * 1.8);
    c.timer = 0.4;
  } else if (c.timer <= 0) {
    wander(c);
  }
  move(swamp, c, dt);
}

function leech(swamp, c, dt, dist) {
  if (dist < 60 && !swamp.isAirborne()) {
    aim(c, swamp.frog.x, swamp.frog.y, 26);
    swamp.damage(6 * dt);
  } else if (c.timer <= 0) {
    wander(c);
  }
  move(swamp, c, dt, (t) => t === 'deep');
}

function snake(swamp, c, dt, dist) {
  if (dist < 200 && !swamp.isAirborne()) {
    aim(c, swamp.frog.x, swamp.frog.y, 95);
    if (dist < 26 && c.cool <= 0) {
      c.cool = 1;
      swamp.hurt(10);
    }
  } else if (c.timer <= 0) {
    wander(c);
  }
  move(swamp, c, dt, isLand);
}

function gator(swamp, c, dt, dist) {
  // Gators lunge at anything close, and at anyone once the swamp is alerted.
  // At night they strike from further off, lunge faster and bite more often.
  const n = swamp.state.night;
  const aggro = dist < 130 + 110 * n || (swamp.state.heat >= 20 && dist < 520);
  if (aggro && !swamp.isAirborne()) {
    aim(c, swamp.frog.x, swamp.frog.y, 115 + 40 * n);
    if (dist < 56 && c.cool <= 0) {
      c.cool = 1.6 - 0.6 * n;
      swamp.hurt(25);
    }
  } else if (c.timer <= 0) {
    wander(c);
  }
  move(swamp, c, dt, isWater);
}

// The bullfrog roams the deep water. When the frog comes within range it crouches,
// leaps at the frog's spot, and on landing croaks a ring of sound that hurts anyone
// on the ground close by. It rests a while between attacks.
const BOSS_RANGE = 260;
const BOSS_SCALE = 1.4;
const BITE_REACH = 70;
const SHOCK_R = 150;

export function spawnBullfrog(swamp, x, y) {
  const c = createCreature(swamp, 'bullfrog', x, y);
  c.sprite.setScale(BOSS_SCALE);
  Object.assign(c, { phase: 'roam', phaseT: 0, hit: false });
  return c;
}

// The bullfrog texture faces up, like the frog's.
function face(c, angle) {
  c.sprite.rotation = angle + Math.PI / 2;
}

function croak(swamp, c) {
  const { x, y } = c.sprite;
  const ring = swamp.add.graphics().setDepth(30);
  swamp.tweens.addCounter({
    from: 0,
    to: 1,
    duration: 600,
    ease: 'Quad.easeOut',
    onUpdate: (tw) => {
      const v = tw.getValue();
      ring.clear();
      ring.lineStyle(6, 0xb7e26a, 1 - v);
      ring.strokeCircle(x, y, SHOCK_R * v);
    },
    onComplete: () => ring.destroy()
  });
  const frog = swamp.frog;
  if (!swamp.isAirborne() && Phaser.Math.Distance.Between(x, y, frog.x, frog.y) < SHOCK_R) {
    swamp.hurt(15);
  }
}

function bullfrog(swamp, c, dt, dist) {
  const frog = swamp.frog;
  const s = c.sprite;
  c.phaseT -= dt;
  if (c.phase === 'roam') {
    if (dist < BOSS_RANGE && c.cool <= 0) {
      c.phase = 'windup';
      c.phaseT = 0.7;
      c.vx = 0;
      c.vy = 0;
      return;
    }
    if (c.timer <= 0) wander(c);
    move(swamp, c, dt, (t) => t === 'deep');
    face(c, Math.atan2(c.vy, c.vx));
  } else if (c.phase === 'windup') {
    // Crouch and turn to the frog before the leap.
    face(c, Phaser.Math.Angle.Between(s.x, s.y, frog.x, frog.y));
    s.setScale(BOSS_SCALE * (0.85 + (0.15 * Math.max(0, c.phaseT)) / 0.7));
    if (c.phaseT <= 0) {
      c.phase = 'leap';
      c.phaseT = 0.5;
      c.hit = false;
      s.setScale(BOSS_SCALE);
      aim(c, frog.x, frog.y, 340);
    }
  } else {
    // The leap bites once if it lands on the frog on the ground. A leap that
    // reaches the edge of the water lands there, rather than bouncing back.
    const nx = s.x + c.vx * dt;
    const ny = s.y + c.vy * dt;
    const ground = nx > 0 && nx < WORLD_W && ny > 0 && ny < WORLD_H ? terrainAt(swamp.terrain, nx, ny) : null;
    if (isWater(ground)) {
      s.x = nx;
      s.y = ny;
    } else {
      c.phaseT = 0;
    }
    face(c, Math.atan2(c.vy, c.vx));
    if (!c.hit && !swamp.isAirborne() && dist < BITE_REACH) {
      c.hit = true;
      swamp.hurt(20);
    }
    if (c.phaseT <= 0) {
      c.phase = 'roam';
      c.cool = 2.5;
      c.timer = 0;
      c.vx = 0;
      c.vy = 0;
      croak(swamp, c);
    }
  }
}

// The heron wades in the shallows and stands still. When the frog comes close,
// a shadow marks where its beak will stab down, then it rests a while.
const HERON_RANGE = 200;
const HERON_MARK = 0.9;
const STRIKE_R = 34;

export function spawnHeron(swamp, x, y) {
  const c = createCreature(swamp, 'heron', x, y);
  Object.assign(c, { phase: 'wait', phaseT: 0, target: null, shadow: null });
  return c;
}

// The beak stabs down into the marked spot.
function heronStrike(swamp, c) {
  const t = c.target;
  if (c.shadow) {
    c.shadow.destroy();
    c.shadow = null;
  }
  if (!t) return;
  const beak = swamp.add.graphics().setDepth(17);
  beak.lineStyle(4, 0xcfd8c4, 1);
  beak.lineBetween(c.sprite.x, c.sprite.y, t.x, t.y);
  beak.fillStyle(0x2b3339, 1);
  beak.fillCircle(t.x, t.y, 4);
  swamp.tweens.add({ targets: beak, alpha: 0, duration: 260, onComplete: () => beak.destroy() });
  const frog = swamp.frog;
  if (!swamp.isAirborne() && Phaser.Math.Distance.Between(frog.x, frog.y, t.x, t.y) < STRIKE_R) {
    swamp.hurt(18);
  }
}

// Felled, it takes wing and leaves the swamp.
function flyOff(swamp, c) {
  if (c.shadow) {
    c.shadow.destroy();
    c.shadow = null;
  }
  swamp.tweens.add({
    targets: c.sprite,
    x: c.sprite.x + Phaser.Math.Between(-140, 140),
    y: c.sprite.y - 260,
    scale: 0.7,
    alpha: 0,
    duration: 900,
    ease: 'Sine.easeIn',
    onComplete: () => c.sprite.destroy()
  });
}

function heron(swamp, c, dt, dist) {
  const frog = swamp.frog;
  c.phaseT -= dt;
  if (c.phase !== 'mark' && c.phase !== 'stab') {
    // It stands still, hidden among the reeds, until the frog comes close.
    if (dist < HERON_RANGE && c.cool <= 0) {
      c.phase = 'mark';
      c.phaseT = HERON_MARK;
      c.target = { x: frog.x, y: frog.y };
      c.sprite.rotation =
        Phaser.Math.Angle.Between(c.sprite.x, c.sprite.y, frog.x, frog.y) + Math.PI / 2;
      c.shadow = swamp.add.ellipse(frog.x, frog.y, 64, 40, 0x08130c, 0.55).setDepth(9);
    }
    return;
  }
  if (c.phase === 'mark') {
    if (c.phaseT <= 0) {
      c.phase = 'stab';
      c.phaseT = 0.28;
      heronStrike(swamp, c);
    }
    return;
  }
  if (c.phaseT <= 0) {
    c.phase = 'wait';
    c.cool = 2.2;
  }
}

// A duck paddles the deep water with her ducklings in a line behind her. Taking
// one of them rouses her, and she paddles at the frog to peck it.
export const DUCKLINGS = 5;
const DUCK_LINE = 40;
const DUCK_CHARGE = 210;
const DUCK_PECK = 62;
const DUCK_CALM = 2.5;

export function spawnDuck(swamp) {
  const p = randomPoint(swamp.terrain, ['deep'], { x: swamp.frog.x, y: swamp.frog.y, r: 600 });
  if (!p) return;
  const duck = createCreature(swamp, 'duck', p.x, p.y);
  duck.phase = 'paddle';
  duck.phaseT = 0;
  duck.heading = Math.atan2(duck.vy, duck.vx);
  swamp.duck = duck;
  swamp.creatures.push(duck);
  for (let i = 0; i < DUCKLINGS; i++) addDuckling(swamp);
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
    // Roused, she breaks from her line and paddles straight at the frog.
    aim(c, frog.x, frog.y, DUCK_CHARGE);
    move(swamp, c, dt, isWater);
    if (c.vx || c.vy) c.heading = Math.atan2(c.vy, c.vx);
    c.sprite.rotation = c.heading + Math.PI / 2;
    if (dist < DUCK_PECK) {
      if (!swamp.isAirborne()) swamp.hurt(28);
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

const AI = { fly: flier, dragonfly: flier, firefly: flier, leech, snake, gator, bullfrog, heron, duck, duckling };

export function stepCreature(swamp, c, dt) {
  if (c.grabbed || c.dead) return;
  // Below the surface the frog is hidden, so nothing in the swamp can find it.
  const dist = swamp.hidden()
    ? Infinity
    : Phaser.Math.Distance.Between(c.sprite.x, c.sprite.y, swamp.frog.x, swamp.frog.y);
  c.timer -= dt;
  c.cool -= dt;
  AI[c.kind](swamp, c, dt, dist);
  if (c.kind === 'firefly') glow(swamp, c, dt);
}

function flinch(swamp, c) {
  c.sprite.setTint(0xff7070);
  swamp.time.delayedCall(140, () => {
    if (c.sprite.active) c.sprite.clearTint();
  });
}

// The tongue touched a creature. Returns 'grab' when the tongue can hold it, or
// 'hurt' when it only wounded it.
export function tongueHit(swamp, c) {
  c.hp -= 1;
  if (c.kind === 'gator' || c.kind === 'bullfrog') {
    flinch(swamp, c);
    if (c.hp <= 0) {
      c.dead = true;
      // Felling the bullfrog clears the swamp's alert.
      if (c.kind === 'bullfrog') swamp.state.heat = 0;
      swamp.award(c.def.points, c.sprite.x, c.sprite.y);
      // Big creatures leave gems behind for the tongue upgrades.
      swamp.dropGems(c.sprite.x, c.sprite.y, c.kind === 'bullfrog' ? 5 : 2);
      swamp.tweens.add({
        targets: c.sprite,
        alpha: 0,
        scale: 1.6,
        duration: 400,
        onComplete: () => c.sprite.destroy()
      });
    }
    return 'hurt';
  }
  if (c.kind === 'duck') {
    flinch(swamp, c);
    if (c.hp > 0) return 'hurt';
    c.dead = true;
    swamp.award(c.def.points, c.sprite.x, c.sprite.y);
    swamp.dropGems(c.sprite.x, c.sprite.y, 2);
    swamp.tweens.add({
      targets: c.sprite,
      alpha: 0,
      scale: 1.6,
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
    swamp.dropGems(c.sprite.x, c.sprite.y, 3);
    flyOff(swamp, c);
    return 'hurt';
  }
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
  swamp.award(def.points, c.sprite.x, c.sprite.y);
  if (c.kind === 'snake') swamp.dropGems(c.sprite.x, c.sprite.y, 1);
  if (c.kind === 'duckling') {
    // Taking a duckling is worth a gem and rouses the duck.
    swamp.dropGems(c.sprite.x, c.sprite.y, 1);
    swamp.rouseDuck();
  }
  swamp.heal(def.heal);
  swamp.addHeat(def.heat || 0);
  haptic('gulp');
  swamp.tweens.add({
    targets: c.sprite,
    x: swamp.frog.x,
    y: swamp.frog.y,
    scale: 0.2,
    alpha: 0,
    duration: 160,
    onComplete: () => c.sprite.destroy()
  });
}
