// The swamp's art. Every sprite and ground tile is drawn here with Graphics and
// baked into a texture once, at boot. Nothing is loaded from disk.
//
// Creatures that move are baked as a few frames under keys like `snake-0`,
// `snake-1`, and makeAnims() below turns each set into a looping animation.
import { TILE } from './world.js';

const FROG = 0x6cc23e;
const FROG_DARK = 0x2f6b22;
const FROG_LIGHT = 0xb7e26a;
const GOLD = 0xf2c230;

const GROUND = {
  mud: { base: [0x5a4632, 0x634e36], speck: 0x3b2c1d, light: 0x7a6248, ripples: 2 },
  moss: { base: [0x4f6b2e, 0x557431], speck: 0x30431a, light: 0x7fa04a, ripples: 2 },
  shallow: { base: [0x3f7a6e, 0x457f72], speck: 0x2a5a52, light: 0x8fd0bb, ripples: 6 },
  deep: { base: [0x1d4a55, 0x1f5060], speck: 0x123040, light: 0x3f8898, ripples: 6 }
};

// A frog from above, facing up: head and eyes at the top, back legs behind. The
// legs change with the mode, so a hop and a paddle read differently.
function drawFrog(d, pal, mode) {
  const cx = 28;
  // Back legs, drawn behind the body.
  d.fillStyle(pal.dark, 1);
  if (mode === 'swim') {
    // Splayed out and trailing, with wide webbed feet.
    d.fillEllipse(cx - 19, 34, 16, 12);
    d.fillEllipse(cx + 19, 34, 16, 12);
    d.fillTriangle(cx - 26, 40, cx - 38, 52, cx - 16, 50);
    d.fillTriangle(cx + 26, 40, cx + 16, 50, cx + 38, 52);
  } else if (mode === 'hop') {
    // Kicked back and stretched out behind.
    d.fillEllipse(cx - 18, 40, 18, 11);
    d.fillEllipse(cx + 18, 40, 18, 11);
    d.fillEllipse(cx - 15, 49, 20, 8);
    d.fillEllipse(cx + 15, 49, 20, 8);
  } else {
    // Folded in against the body, ready to spring.
    d.fillEllipse(cx - 15, 33, 13, 22);
    d.fillEllipse(cx + 15, 33, 13, 22);
    d.fillEllipse(cx - 12, 45, 17, 9);
    d.fillEllipse(cx + 12, 45, 17, 9);
  }
  // Body and head.
  d.fillStyle(pal.body, 1);
  d.fillEllipse(cx, 33, 30, 33);
  d.fillEllipse(cx, 19, 31, 23);
  // Front legs.
  d.fillStyle(pal.dark, 1);
  d.fillEllipse(cx - 16, 22, 8, 13);
  d.fillEllipse(cx + 16, 22, 8, 13);
  // Pale belly stripe and a few back spots.
  d.fillStyle(pal.light, 0.45);
  d.fillEllipse(cx, 31, 11, 22);
  d.fillStyle(pal.dark, 0.4);
  d.fillCircle(cx - 7, 36, 2.4);
  d.fillCircle(cx + 6, 40, 2);
  d.fillCircle(cx, 26, 1.8);
  d.fillCircle(cx + 9, 30, 1.6);
  // Eyes: raised bulges with a gold iris.
  d.fillStyle(pal.body, 1);
  d.fillCircle(cx - 10, 11, 7.5);
  d.fillCircle(cx + 10, 11, 7.5);
  d.fillStyle(GOLD, 1);
  d.fillCircle(cx - 10, 10, 5);
  d.fillCircle(cx + 10, 10, 5);
  d.fillStyle(0x0b0f08, 1);
  d.fillCircle(cx - 10, 10, 2.4);
  d.fillCircle(cx + 10, 10, 2.4);
  d.fillStyle(0xffffff, 0.9);
  d.fillCircle(cx - 11.5, 8.5, 1.1);
  d.fillCircle(cx + 8.5, 8.5, 1.1);
  // Nostrils and a mouth line.
  d.fillStyle(pal.dark, 0.9);
  d.fillCircle(cx - 3, 16, 1);
  d.fillCircle(cx + 3, 16, 1);
  d.lineStyle(1.5, pal.dark, 0.7);
  d.lineBetween(cx - 8, 20, cx + 8, 20);
  d.lineStyle(2, pal.dark, 1);
  d.strokeEllipse(cx, 31, 33, 39);
}

// A snake from above, head to the right, its body waving. `phase` shifts the
// wave so the frames read as a slither.
function drawSnake(d, phase) {
  const pts = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    pts.push({ x: 6 + t * 44, y: 9 + Math.sin(t * Math.PI * 2.4 + phase) * 4.2, t });
  }
  for (const p of pts) {
    const r = 1.8 + Math.sin(p.t * Math.PI) * 3.4;
    d.fillStyle(p.t > 0.62 && p.t < 0.86 ? 0xc9c95a : p.t % 0.24 < 0.12 ? 0x6b7a2a : 0x8a9a38, 1);
    d.fillCircle(p.x, p.y, r);
  }
  // A pale stripe down the back, drawn as dots along the same wave.
  d.fillStyle(0xd7d86a, 0.5);
  for (const p of pts) d.fillCircle(p.x, p.y, 1.2);
  // Head.
  const head = pts[pts.length - 1];
  d.fillStyle(0xb9c24e, 1);
  d.fillEllipse(head.x + 3, head.y, 15, 12);
  d.fillStyle(0x111111, 1);
  d.fillCircle(head.x + 2, head.y - 3.4, 1.6);
  d.fillCircle(head.x + 2, head.y + 3.4, 1.6);
  d.fillStyle(0xd7d86a, 0.9);
  d.fillCircle(head.x + 6, head.y - 3.4, 0.7);
  d.fillCircle(head.x + 6, head.y + 3.4, 0.7);
  // Forked tongue.
  d.lineStyle(1.2, 0xe86a7a, 1);
  d.lineBetween(head.x + 10, head.y, head.x + 16, head.y);
  d.lineBetween(head.x + 16, head.y, head.x + 19, head.y - 2.5);
  d.lineBetween(head.x + 16, head.y, head.x + 19, head.y + 2.5);
}

// A gator from above, snout to the right, tail to the left. `sway` moves the tail.
function drawGator(d, sway) {
  // Tail.
  d.fillStyle(0x36482a, 1);
  d.fillTriangle(2, 28 + sway, 42, 17, 42, 39);
  // Legs, four of them, tucked out at the sides.
  d.fillStyle(0x33452a, 1);
  d.fillEllipse(42, 12, 18, 11);
  d.fillEllipse(42, 44, 18, 11);
  d.fillEllipse(80, 12, 18, 11);
  d.fillEllipse(80, 44, 18, 11);
  // Body and snout.
  d.fillStyle(0x415630, 1);
  d.fillEllipse(58, 28, 88, 30);
  d.fillStyle(0x4a6136, 1);
  d.fillEllipse(96, 28, 44, 24);
  d.fillEllipse(112, 28, 18, 14);
  // Scutes down the back.
  d.fillStyle(0x2b3a1e, 0.85);
  for (let i = 0; i < 9; i++) d.fillCircle(34 + i * 7, i % 2 ? 19 : 37, 3);
  // Teeth along the jaw.
  d.lineStyle(1.5, 0xe8e2c8, 0.85);
  for (let i = 0; i < 5; i++) {
    d.lineBetween(100 + i * 4, 20, 100 + i * 4, 24);
    d.lineBetween(100 + i * 4, 32, 100 + i * 4, 36);
  }
  // Raised eyes.
  d.fillStyle(0x8f7a3a, 1);
  d.fillCircle(88, 14, 5.5);
  d.fillCircle(88, 42, 5.5);
  d.fillStyle(0x0b0f08, 1);
  d.fillCircle(89, 14, 2.6);
  d.fillCircle(89, 42, 2.6);
  d.lineStyle(2, 0x1d2814, 1);
  d.strokeEllipse(58, 28, 88, 30);
}

// A fly, wings to the sides. `open` lifts them.
function drawFly(d, open) {
  d.fillStyle(0xdff0ff, 0.55);
  if (open) {
    d.fillEllipse(4, 6, 8, 5);
    d.fillEllipse(16, 6, 8, 5);
  } else {
    d.fillEllipse(5, 9, 8, 4);
    d.fillEllipse(15, 9, 8, 4);
  }
  d.fillStyle(0x1b1b1b, 1);
  d.fillEllipse(10, 10, 8, 11);
  d.fillStyle(0x333333, 1);
  d.fillCircle(10, 6, 4);
  d.fillStyle(0xd6463c, 1);
  d.fillCircle(8.2, 5.4, 1.4);
  d.fillCircle(11.8, 5.4, 1.4);
  d.lineStyle(1, 0x0b0b0b, 1);
  d.lineBetween(8, 14, 6, 17);
  d.lineBetween(12, 14, 14, 17);
}

// A dragonfly, head to the right, four wings. `open` sweeps them.
function drawDragonfly(d, open) {
  d.fillStyle(0xbfe6ff, 0.4);
  if (open) {
    d.fillEllipse(18, 2, 22, 6);
    d.fillEllipse(18, 16, 22, 6);
    d.fillEllipse(28, 3, 18, 5);
    d.fillEllipse(28, 15, 18, 5);
  } else {
    d.fillEllipse(22, 5, 24, 5);
    d.fillEllipse(22, 13, 24, 5);
  }
  d.fillStyle(0x2f7fd0, 1);
  d.fillEllipse(22, 9, 30, 4);
  d.fillStyle(0x2465a8, 1);
  d.fillEllipse(34, 9, 10, 7);
  d.fillStyle(0x9fe0ff, 1);
  d.fillCircle(40, 9, 4.5);
  d.fillStyle(0x0b1a2a, 1);
  d.fillCircle(41, 8, 1.6);
}

// A firefly: dark body with a glowing tail.
function drawFirefly(d, open) {
  d.fillStyle(0xfff27a, 0.16);
  d.fillCircle(9, 9, 9);
  d.fillStyle(0xfff27a, 0.42);
  d.fillCircle(9, 11, 5.5);
  if (open) {
    d.fillStyle(0xdff0ff, 0.5);
    d.fillEllipse(4, 5, 6, 4);
    d.fillEllipse(14, 5, 6, 4);
  }
  d.fillStyle(0x2a2a1a, 1);
  d.fillEllipse(9, 7, 5, 7);
  d.fillStyle(0xfffbe0, 1);
  d.fillCircle(9, 12, 2.6);
  d.fillStyle(0xfff27a, 0.7);
  d.fillCircle(9, 12, 4);
}

// A leech: segmented, with a sucker at each end.
function drawLeech(d, phase) {
  d.fillStyle(0x3e2140, 1);
  for (let i = 0; i < 7; i++) {
    const x = 5 + i * 4;
    const y = 7 + Math.sin(i * 0.9 + phase) * 1.6;
    d.fillCircle(x, y, 3.6 - Math.abs(i - 3) * 0.25);
  }
  d.fillStyle(0x5a2f5e, 1);
  d.fillEllipse(6, 7, 6, 8);
  d.fillEllipse(28, 7, 6, 8);
  d.lineStyle(1, 0x8a5a92, 0.55);
  for (let i = 0; i < 5; i++) d.lineBetween(9 + i * 4, 3, 9 + i * 4, 11);
}

// A duck from above, head forward, with a wing on each side.
function drawDuck(d, tilt) {
  d.fillStyle(0x8a6a44, 1);
  d.fillEllipse(24, 28 + tilt, 30, 33);
  d.fillStyle(0x6f5335, 1);
  d.fillEllipse(14, 30, 11, 18);
  d.fillEllipse(34, 30, 11, 18);
  d.fillStyle(0xa8875c, 0.75);
  d.fillEllipse(24, 26, 15, 20);
  d.fillStyle(0x5a4023, 1);
  d.fillTriangle(24, 44, 18, 50, 30, 50);
  d.fillStyle(0x2f7a4a, 1);
  d.fillCircle(24, 11, 9);
  d.fillStyle(0x3d9a5e, 0.7);
  d.fillCircle(21, 9, 5);
  d.fillStyle(0xf2c230, 1);
  d.fillEllipse(24, 2.5, 10, 7);
  d.fillStyle(0x0b0f08, 1);
  d.fillCircle(20, 10, 2);
  d.fillCircle(28, 10, 2);
  d.lineStyle(1.5, 0xf2f8ff, 0.8);
  d.lineBetween(17, 12, 31, 12);
  d.lineStyle(2, 0x5a4023, 1);
  d.strokeEllipse(24, 28, 30, 33);
}

function drawDuckling(d, tilt) {
  d.fillStyle(0xd8b352, 1);
  d.fillEllipse(12, 13 + tilt, 14, 15);
  d.fillStyle(0xf0d36a, 0.85);
  d.fillEllipse(12, 12, 8, 10);
  d.fillStyle(0x5a4a1a, 1);
  d.fillTriangle(12, 20, 8, 23, 16, 23);
  d.fillStyle(0xf2c230, 1);
  d.fillCircle(12, 5.5, 5);
  d.fillStyle(0x2a2410, 1);
  d.fillCircle(10, 5, 1.5);
  d.fillCircle(14, 5, 1.5);
  d.lineStyle(1.5, 0x9a7a2e, 1);
  d.strokeEllipse(12, 13, 14, 15);
}

// A snapping turtle: a scuted shell with its head out.
function drawTurtle(d) {
  d.fillStyle(0x2f3a22, 1);
  d.fillEllipse(10, 22, 12, 10);
  d.fillEllipse(42, 22, 12, 10);
  d.fillEllipse(14, 40, 12, 9);
  d.fillEllipse(38, 40, 12, 9);
  d.fillStyle(0x4a5a3a, 1);
  d.fillEllipse(26, 27, 44, 34);
  d.fillStyle(0x5f7346, 1);
  d.fillEllipse(26, 25, 36, 26);
  // Scutes.
  d.lineStyle(1.5, 0x37452a, 0.95);
  d.strokeEllipse(26, 25, 22, 16);
  d.lineBetween(4, 27, 48, 27);
  d.lineBetween(26, 9, 26, 43);
  d.lineBetween(12, 14, 40, 36);
  d.lineBetween(40, 14, 12, 36);
  // Head and beak.
  d.fillStyle(0x7d8f5c, 1);
  d.fillEllipse(26, 7, 17, 14);
  d.fillStyle(0x5f7346, 1);
  d.fillTriangle(26, 0, 21, 8, 31, 8);
  d.fillStyle(0x2a2a1a, 1);
  d.fillCircle(21, 5, 2);
  d.fillCircle(31, 5, 2);
  d.lineStyle(2, 0x2f3a22, 1);
  d.strokeEllipse(26, 27, 44, 34);
}

// A heron: long legs, slim body, long neck and a dagger beak.
function drawHeron(d) {
  d.lineStyle(2.5, 0x2b2f26, 1);
  d.lineBetween(19, 46, 16, 62);
  d.lineBetween(29, 46, 32, 62);
  d.lineBetween(16, 62, 10, 64);
  d.lineBetween(32, 62, 38, 64);
  d.fillStyle(0x6c7b86, 1);
  d.fillEllipse(24, 40, 24, 30);
  d.fillStyle(0x7f8f9a, 1);
  d.fillEllipse(24, 38, 16, 22);
  d.fillStyle(0x8b9aa4, 1);
  d.fillEllipse(24, 20, 12, 26);
  d.fillCircle(24, 10, 8);
  d.fillStyle(0xd8d2b8, 1);
  d.fillEllipse(24, 10, 12, 10);
  d.fillStyle(0x2b3339, 1);
  d.fillTriangle(24, 0, 20, 10, 28, 10);
  d.fillStyle(0xe8e2c8, 1);
  d.fillCircle(21, 9, 2.2);
  d.fillCircle(27, 9, 2.2);
  d.fillStyle(0x111111, 1);
  d.fillCircle(21, 9, 1);
  d.fillCircle(27, 9, 1);
  d.lineStyle(2, 0x4c5a63, 1);
  d.strokeEllipse(24, 40, 24, 30);
}

export function makeArt(scene) {
  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  const bake = (key, w, h, draw) => {
    g.clear();
    draw(g);
    g.generateTexture(key, w, h);
  };

  // Ground: a base colour, clumped speckles, and ripples on the water.
  for (const [type, p] of Object.entries(GROUND)) {
    for (let v = 0; v < 2; v++) {
      bake(`tile-${type}-${v}`, TILE, TILE, (d) => {
        d.fillStyle(p.base[v], 1);
        d.fillRect(0, 0, TILE, TILE);
        for (let i = 0; i < 20; i++) {
          d.fillStyle(p.light, 0.06);
          d.fillCircle(Phaser.Math.Between(0, TILE), Phaser.Math.Between(0, TILE), Phaser.Math.Between(8, 22));
        }
        for (let i = 0; i < 34; i++) {
          d.fillStyle(p.speck, 0.45);
          d.fillCircle(Phaser.Math.Between(0, TILE), Phaser.Math.Between(0, TILE), Phaser.Math.Between(1, 3));
        }
        for (let i = 0; i < p.ripples; i++) {
          d.lineStyle(1.5, p.light, 0.26);
          d.strokeEllipse(
            Phaser.Math.Between(10, TILE - 10),
            Phaser.Math.Between(10, TILE - 10),
            Phaser.Math.Between(18, 44),
            Phaser.Math.Between(6, 13)
          );
        }
      });
    }
  }

  // The player's frog: idle, mid-hop, and paddling.
  const frogPal = { body: FROG, dark: FROG_DARK, light: FROG_LIGHT };
  bake('frog', 56, 56, (d) => drawFrog(d, frogPal, 'idle'));
  bake('frog-hop-0', 56, 56, (d) => drawFrog(d, frogPal, 'idle'));
  bake('frog-hop-1', 56, 56, (d) => drawFrog(d, frogPal, 'hop'));
  bake('frog-swim-0', 56, 56, (d) => drawFrog(d, frogPal, 'swim'));
  bake('frog-swim-1', 56, 56, (d) => drawFrog(d, frogPal, 'hop'));

  // Rival frogs: the same shape in other colours.
  const rivals = [
    { body: 0x8c9a4c, dark: 0x3d4a1e, light: 0xc9a24a },
    { body: 0x6f8fb0, dark: 0x2c4257, light: 0xa8cfe8 },
    { body: 0xb07a4a, dark: 0x5a3518, light: 0xe0a878 }
  ];
  rivals.forEach((pal, i) => {
    bake(`rival-${i}-0`, 56, 56, (d) => drawFrog(d, pal, 'idle'));
    bake(`rival-${i}-1`, 56, 56, (d) => drawFrog(d, pal, 'hop'));
  });
  bake('rival', 56, 56, (d) => drawFrog(d, rivals[0], 'idle'));

  // Snakes, three frames of the same wave.
  bake('snake-0', 64, 18, (d) => drawSnake(d, 0));
  bake('snake-1', 64, 18, (d) => drawSnake(d, 2.1));
  bake('snake-2', 64, 18, (d) => drawSnake(d, 4.2));
  bake('snake', 64, 18, (d) => drawSnake(d, 0));

  // Gators, tail swaying either way.
  bake('gator-0', 120, 56, (d) => drawGator(d, 6));
  bake('gator-1', 120, 56, (d) => drawGator(d, -6));
  bake('gator', 120, 56, (d) => drawGator(d, 6));

  // Bugs.
  bake('fly-0', 20, 20, (d) => drawFly(d, true));
  bake('fly-1', 20, 20, (d) => drawFly(d, false));
  bake('fly', 20, 20, (d) => drawFly(d, true));
  bake('dragonfly-0', 46, 18, (d) => drawDragonfly(d, true));
  bake('dragonfly-1', 46, 18, (d) => drawDragonfly(d, false));
  bake('dragonfly', 46, 18, (d) => drawDragonfly(d, true));
  bake('firefly-0', 18, 18, (d) => drawFirefly(d, true));
  bake('firefly-1', 18, 18, (d) => drawFirefly(d, false));
  bake('firefly', 18, 18, (d) => drawFirefly(d, true));
  bake('leech-0', 34, 14, (d) => drawLeech(d, 0));
  bake('leech-1', 34, 14, (d) => drawLeech(d, 1.6));
  bake('leech', 34, 14, (d) => drawLeech(d, 0));

  // Birds and turtles.
  bake('duck-0', 48, 52, (d) => drawDuck(d, 0));
  bake('duck-1', 48, 52, (d) => drawDuck(d, 1.6));
  bake('duck', 48, 52, (d) => drawDuck(d, 0));
  bake('duckling-0', 24, 24, (d) => drawDuckling(d, 0));
  bake('duckling-1', 24, 24, (d) => drawDuckling(d, 1.2));
  bake('duckling', 24, 24, (d) => drawDuckling(d, 0));
  bake('heron', 48, 66, (d) => drawHeron(d));
  bake('turtle', 52, 46, (d) => drawTurtle(d));

  // The bullfrog: the frog's shape, bigger and darker, with a warty brown back.
  bake('bullfrog', 84, 84, (d) => {
    const pal = { body: 0x4f7a2c, dark: 0x2f4a1c, light: 0x7f9a3e };
    d.fillStyle(pal.dark, 1);
    d.fillEllipse(14, 50, 20, 14);
    d.fillEllipse(70, 50, 20, 14);
    d.fillEllipse(20, 68, 24, 12);
    d.fillEllipse(64, 68, 24, 12);
    d.fillStyle(pal.body, 1);
    d.fillEllipse(42, 50, 46, 50);
    d.fillEllipse(42, 28, 46, 34);
    d.fillStyle(pal.dark, 1);
    d.fillEllipse(22, 34, 11, 18);
    d.fillEllipse(62, 34, 11, 18);
    d.fillStyle(pal.light, 0.45);
    d.fillEllipse(42, 46, 16, 32);
    // Warts.
    d.fillStyle(0x6b4a22, 0.85);
    for (let i = 0; i < 11; i++) {
      d.fillCircle(Phaser.Math.Between(26, 58), Phaser.Math.Between(34, 68), Phaser.Math.Between(2, 4));
    }
    // Eyes.
    d.fillStyle(pal.body, 1);
    d.fillCircle(28, 17, 11);
    d.fillCircle(56, 17, 11);
    d.fillStyle(GOLD, 1);
    d.fillCircle(28, 16, 7.5);
    d.fillCircle(56, 16, 7.5);
    d.fillStyle(0x0b0f08, 1);
    d.fillCircle(28, 16, 3.6);
    d.fillCircle(56, 16, 3.6);
    d.fillStyle(0xffffff, 0.85);
    d.fillCircle(26, 14, 1.4);
    d.fillCircle(54, 14, 1.4);
    d.lineStyle(2.5, pal.dark, 0.9);
    d.lineBetween(34, 30, 50, 30);
    d.lineStyle(3, pal.dark, 1);
    d.strokeEllipse(42, 48, 48, 52);
  });

  // A cypress tree: roots and a trunk, under a layered crown.
  bake('tree', 120, 140, (d) => {
    d.fillStyle(0x08130c, 0.35);
    d.fillEllipse(60, 126, 76, 20);
    // Trunk with roots.
    d.fillStyle(0x3b2a1a, 1);
    d.fillRoundedRect(52, 78, 16, 48, 6);
    d.fillStyle(0x4a3624, 1);
    d.fillEllipse(60, 80, 20, 10);
    d.lineStyle(2, 0x2b1d11, 0.9);
    d.lineBetween(56, 84, 56, 122);
    d.lineBetween(64, 84, 64, 122);
    d.fillStyle(0x3b2a1a, 1);
    d.fillTriangle(52, 120, 40, 132, 58, 124);
    d.fillTriangle(68, 120, 80, 132, 62, 124);
    // Crown: dark base, then layered clumps, then lit leaves on top.
    d.fillStyle(0x24401e, 1);
    d.fillCircle(60, 54, 44);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      d.fillStyle(i % 3 === 0 ? 0x33552a : i % 3 === 1 ? 0x2b4a23 : 0x3d6330, 1);
      d.fillCircle(60 + Math.cos(a) * 27, 54 + Math.sin(a) * 25, 15 + (i % 3) * 3);
    }
    d.fillStyle(0x4a7a38, 0.95);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.5;
      d.fillEllipse(60 + Math.cos(a) * 17, 46 + Math.sin(a) * 15, 15, 10);
    }
    d.fillStyle(0x5d8f45, 0.9);
    d.fillEllipse(52, 40, 14, 9);
    d.lineStyle(2, 0x1a2f16, 0.7);
    d.strokeCircle(60, 54, 44);
  });

  // A leafy bush the frog can sink into.
  bake('bush', 92, 84, (d) => {
    d.fillStyle(0x0d1c0b, 0.4);
    d.fillEllipse(46, 74, 66, 16);
    d.fillStyle(0x24461e, 1);
    d.fillCircle(46, 44, 34);
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * Math.PI * 2;
      d.fillStyle(i % 3 === 0 ? 0x4a7d38 : i % 3 === 1 ? 0x37602c : 0x548c3e, 1);
      d.fillCircle(46 + Math.cos(a) * 24, 44 + Math.sin(a) * 21, 12 + (i % 3) * 3);
    }
    // Lit leaf tips on top.
    d.fillStyle(0x74b052, 0.95);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      d.fillEllipse(46 + Math.cos(a) * 15, 36 + Math.sin(a) * 12, 13, 8);
    }
    d.fillStyle(0x24461e, 1);
    d.fillCircle(46, 44, 11);
    d.lineStyle(2, 0x14280f, 0.85);
    d.strokeCircle(46, 44, 34);
  });

  // Reeds: blades and a cattail.
  bake('reed', 24, 66, (d) => {
    d.lineStyle(2.5, 0x6f8a36, 1);
    d.lineBetween(6, 66, 3, 10);
    d.lineBetween(12, 66, 12, 4);
    d.lineBetween(18, 66, 21, 10);
    d.lineStyle(2, 0x9bb85a, 1);
    d.lineBetween(12, 44, 3, 30);
    d.lineBetween(12, 50, 21, 34);
    d.fillStyle(0x7a5a2a, 1);
    d.fillRoundedRect(9, 3, 6, 18, 3);
    d.fillStyle(0x8f6b34, 1);
    d.fillRoundedRect(10, 4, 2, 16, 1);
  });

  // A lily pad with its notch and veins.
  bake('lilypad', 48, 48, (d) => {
    d.fillStyle(0x3d8f3a, 1);
    d.fillCircle(24, 24, 21);
    d.fillStyle(0x58b04e, 0.55);
    d.fillCircle(20, 19, 12);
    d.fillStyle(0x2a6a2a, 1);
    d.fillTriangle(24, 24, 44, 14, 44, 34);
    d.lineStyle(1.2, 0x2a6a2a, 0.7);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      d.lineBetween(24, 24, 24 + Math.cos(a) * 19, 24 + Math.sin(a) * 19);
    }
    d.lineStyle(2, 0x1f4f22, 0.9);
    d.strokeCircle(24, 24, 21);
  });

  bake('lotus', 18, 18, (d) => {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      d.fillStyle(0xf6b7d2, 1);
      d.fillEllipse(9 + Math.cos(a) * 3, 9 + Math.sin(a) * 3, 8, 6);
    }
    d.fillStyle(GOLD, 1);
    d.fillCircle(9, 9, 2.6);
  });

  bake('fog', 256, 160, (d) => {
    d.fillStyle(0xbfd8c8, 0.09);
    for (let i = 0; i < 12; i++) {
      d.fillCircle(Phaser.Math.Between(60, 196), Phaser.Math.Between(50, 110), Phaser.Math.Between(36, 70));
    }
  });

  // A gem dropped by a slain creature.
  bake('gem', 18, 18, (d) => {
    d.fillStyle(0x2fb691, 1);
    d.fillTriangle(9, 2, 16, 9, 9, 16);
    d.fillTriangle(9, 2, 2, 9, 9, 16);
    d.fillStyle(0x9ef2d4, 0.9);
    d.fillTriangle(9, 4, 13, 9, 9, 10);
    d.lineStyle(1.5, 0x0e6b52, 1);
    d.strokeTriangle(9, 2, 16, 9, 9, 16);
    d.strokeTriangle(9, 2, 2, 9, 9, 16);
  });

  // A fallen log seen from above.
  bake('log', 96, 34, (d) => {
    d.fillStyle(0x0d1c0b, 0.3);
    d.fillEllipse(48, 26, 92, 10);
    d.fillStyle(0x6b5133, 1);
    d.fillRoundedRect(2, 7, 92, 20, 9);
    d.fillStyle(0x86663f, 0.8);
    d.fillRoundedRect(7, 10, 82, 7, 4);
    d.lineStyle(1.5, 0x4a3622, 0.7);
    for (let i = 0; i < 5; i++) d.lineBetween(16 + i * 15, 10, 20 + i * 15, 24);
    d.fillStyle(0x4a3622, 1);
    d.fillEllipse(8, 17, 13, 21);
    d.fillEllipse(88, 17, 13, 21);
    d.fillStyle(0xa08350, 1);
    d.fillEllipse(8, 17, 6, 10);
    d.fillEllipse(88, 17, 6, 10);
    d.lineStyle(1.5, 0x8a7040, 0.9);
    d.strokeEllipse(88, 17, 6, 10);
    d.lineStyle(2, 0x3a2a18, 1);
    d.strokeRoundedRect(2, 7, 92, 20, 9);
  });

  // A lily flower in bloom: white petals round a gold heart, with a soft halo.
  bake('bloom', 36, 36, (d) => {
    d.fillStyle(0xf6fbff, 0.22);
    d.fillCircle(18, 18, 17);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      d.fillStyle(i % 2 ? 0xf2f8ff : 0xffffff, 0.95);
      d.fillEllipse(18 + Math.cos(a) * 7, 18 + Math.sin(a) * 7, 12, 8);
    }
    d.fillStyle(0xffffff, 1);
    d.fillCircle(18, 18, 5);
    d.fillStyle(GOLD, 1);
    d.fillCircle(18, 18, 3);
  });

  // The collider for a tree is a small invisible trunk patch.
  bake('trunk', 40, 40, (d) => {
    d.fillStyle(0x3b2a1a, 1);
    d.fillCircle(20, 20, 16);
  });

  g.destroy();
}

// Every looping animation the creatures use, built from the baked frames. A set
// whose textures are missing is skipped rather than breaking the boot, and the
// keys that were built are listed in ANIMS so the creatures can ask.
export const ANIMS = new Set();

export function makeAnims(scene) {
  const sets = {
    'frog-hop': ['frog-hop-0', 'frog-hop-1'],
    'frog-swim': ['frog-swim-0', 'frog-swim-1'],
    'rival-hop-0': ['rival-0-0', 'rival-0-1'],
    'rival-hop-1': ['rival-1-0', 'rival-1-1'],
    'rival-hop-2': ['rival-2-0', 'rival-2-1'],
    'snake-slither': ['snake-0', 'snake-1', 'snake-2'],
    'gator-swim': ['gator-0', 'gator-1'],
    'fly-flap': ['fly-0', 'fly-1'],
    'dragonfly-flap': ['dragonfly-0', 'dragonfly-1'],
    'firefly-flap': ['firefly-0', 'firefly-1'],
    'leech-squirm': ['leech-0', 'leech-1'],
    'duck-paddle': ['duck-0', 'duck-1'],
    'duckling-paddle': ['duckling-0', 'duckling-1']
  };
  const rates = {
    'frog-hop': 10,
    'frog-swim': 7,
    'rival-hop-0': 6,
    'rival-hop-1': 6,
    'rival-hop-2': 6,
    'snake-slither': 6,
    'gator-swim': 3,
    'fly-flap': 22,
    'dragonfly-flap': 26,
    'firefly-flap': 8,
    'leech-squirm': 4,
    'duck-paddle': 3,
    'duckling-paddle': 5
  };
  for (const [key, frames] of Object.entries(sets)) {
    if (!frames.every((f) => scene.textures.exists(f))) continue;
    scene.anims.create({
      key,
      frames: frames.map((f) => ({ key: f })),
      frameRate: rates[key] || 8,
      repeat: -1
    });
    ANIMS.add(key);
  }
}
