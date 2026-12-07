// The swamp's art. Every sprite and ground tile is drawn here with Graphics and
// baked into a texture once, at boot. Nothing is loaded from disk.
import { TILE } from './world.js';

const FROG = 0x6cc23e;
const FROG_DARK = 0x2f6b22;
const FROG_LIGHT = 0xb7e26a;
const GOLD = 0xf2c230;

const GROUND = {
  mud: { base: [0x5a4632, 0x634e36], speck: 0x3b2c1d, light: 0x7a6248, ripples: 3 },
  moss: { base: [0x4f6b2e, 0x557431], speck: 0x30431a, light: 0x7fa04a, ripples: 3 },
  shallow: { base: [0x3f7a6e, 0x457f72], speck: 0x2a5a52, light: 0x8fd0bb, ripples: 6 },
  deep: { base: [0x1d4a55, 0x1f5060], speck: 0x123040, light: 0x3f8898, ripples: 6 },
};

export function makeArt(scene) {
  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  const bake = (key, w, h, draw) => {
    g.clear();
    draw(g);
    g.generateTexture(key, w, h);
  };

  for (const [type, p] of Object.entries(GROUND)) {
    for (let v = 0; v < 2; v++) {
      bake(`tile-${type}-${v}`, TILE, TILE, (d) => {
        d.fillStyle(p.base[v], 1);
        d.fillRect(0, 0, TILE, TILE);
        for (let i = 0; i < 26; i++) {
          d.fillStyle(p.speck, 0.5);
          d.fillCircle(Phaser.Math.Between(0, TILE), Phaser.Math.Between(0, TILE), Phaser.Math.Between(1, 4));
        }
        for (let i = 0; i < p.ripples; i++) {
          d.lineStyle(1.5, p.light, 0.3);
          d.strokeEllipse(
            Phaser.Math.Between(10, TILE - 10),
            Phaser.Math.Between(10, TILE - 10),
            Phaser.Math.Between(18, 40),
            Phaser.Math.Between(6, 12)
          );
        }
      });
    }
  }

  // The frog, seen from above, facing up.
  bake('frog', 48, 48, (d) => {
    d.fillStyle(FROG_DARK, 1);
    d.fillEllipse(9, 17, 10, 8);
    d.fillEllipse(39, 17, 10, 8);
    d.fillEllipse(8, 36, 14, 10);
    d.fillEllipse(40, 36, 14, 10);
    d.fillStyle(FROG, 1);
    d.fillEllipse(24, 28, 30, 34);
    d.fillCircle(15, 12, 8);
    d.fillCircle(33, 12, 8);
    d.fillStyle(FROG_LIGHT, 0.45);
    d.fillEllipse(24, 27, 11, 20);
    d.fillStyle(FROG_DARK, 0.5);
    d.fillCircle(19, 36, 2.5);
    d.fillCircle(30, 38, 2);
    d.fillCircle(24, 22, 2);
    d.fillStyle(GOLD, 1);
    d.fillCircle(15, 11, 5.5);
    d.fillCircle(33, 11, 5.5);
    d.fillStyle(0x0b0f08, 1);
    d.fillCircle(15, 11, 2.6);
    d.fillCircle(33, 11, 2.6);
    d.lineStyle(2, FROG_DARK, 1);
    d.strokeEllipse(24, 28, 30, 34);
  });

  // Snakes, gators and dragonflies are drawn with the head to the right.
  bake('snake', 64, 14, (d) => {
    for (let i = 0; i < 7; i++) {
      d.fillStyle(i % 2 ? 0xc2c24e : 0x6b7a2a, 1);
      d.fillCircle(6 + i * 7, 7, 3 + i * 0.6);
    }
    d.fillStyle(0xd7d86a, 1);
    d.fillCircle(56, 7, 6.5);
    d.fillStyle(0x111111, 1);
    d.fillCircle(59, 5, 1.4);
    d.fillCircle(59, 9, 1.4);
  });

  bake('gator', 120, 56, (d) => {
    d.fillStyle(0x3d4f2a, 1);
    d.fillTriangle(2, 28, 36, 16, 36, 40);
    d.fillEllipse(60, 28, 92, 32);
    d.fillEllipse(96, 28, 40, 26);
    d.fillStyle(0x2b3a1e, 0.7);
    for (let i = 0; i < 7; i++) {
      d.fillCircle(Phaser.Math.Between(30, 88), Phaser.Math.Between(20, 36), Phaser.Math.Between(3, 6));
    }
    d.lineStyle(2, 0x1d2814, 1);
    d.strokeEllipse(60, 28, 92, 32);
    d.fillStyle(GOLD, 1);
    d.fillCircle(90, 16, 4.5);
    d.fillCircle(90, 40, 4.5);
    d.fillStyle(0x0b0f08, 1);
    d.fillCircle(91, 16, 2.2);
    d.fillCircle(91, 40, 2.2);
  });

  bake('dragonfly', 44, 16, (d) => {
    d.fillStyle(0xbfe6ff, 0.45);
    d.fillEllipse(20, 3, 18, 6);
    d.fillEllipse(20, 13, 18, 6);
    d.fillStyle(0x2f7fd0, 1);
    d.fillEllipse(22, 8, 34, 4);
    d.fillCircle(40, 8, 4);
  });

  bake('leech', 32, 12, (d) => {
    d.fillStyle(0x3e2140, 1);
    d.fillEllipse(16, 6, 30, 9);
    d.lineStyle(1, 0x8a5a92, 0.8);
    for (let i = 0; i < 5; i++) d.lineBetween(7 + i * 4, 2, 7 + i * 4, 10);
  });

  bake('fly', 16, 16, (d) => {
    d.fillStyle(0xe6f0ff, 0.7);
    d.fillEllipse(5, 5, 7, 6);
    d.fillEllipse(11, 5, 7, 6);
    d.fillStyle(0x161616, 1);
    d.fillCircle(8, 9, 3.8);
    d.fillStyle(0xd6463c, 1);
    d.fillCircle(6.5, 8, 1.2);
    d.fillCircle(9.5, 8, 1.2);
  });

  bake('firefly', 16, 16, (d) => {
    d.fillStyle(0xfff27a, 0.18);
    d.fillCircle(8, 8, 8);
    d.fillStyle(0xfff27a, 0.4);
    d.fillCircle(8, 8, 5);
    d.fillStyle(0xfffbe0, 1);
    d.fillCircle(8, 8, 2.4);
  });

  bake('reed', 20, 60, (d) => {
    d.lineStyle(2, 0x7f9a3e, 1);
    d.lineBetween(5, 60, 3, 8);
    d.lineBetween(10, 60, 10, 4);
    d.lineBetween(15, 60, 17, 8);
    d.lineStyle(2, 0x9bb85a, 1);
    d.lineBetween(10, 40, 2, 28);
    d.lineBetween(10, 46, 18, 30);
    d.fillStyle(0x6b4a22, 1);
    d.fillRoundedRect(7, 4, 6, 16, 3);
  });

  bake('trunk', 40, 40, (d) => {
    d.fillStyle(0x3b2a1a, 1);
    d.fillCircle(20, 20, 17);
    d.lineStyle(4, 0x2b1d11, 1);
    for (let a = 0; a < 8; a++) {
      const t = (a * Math.PI) / 4;
      d.lineBetween(20 + Math.cos(t) * 8, 20 + Math.sin(t) * 8, 20 + Math.cos(t) * 18, 20 + Math.sin(t) * 18);
    }
    d.lineStyle(2, 0x24190f, 1);
    d.strokeCircle(20, 20, 10);
    d.fillStyle(0x5a4128, 0.8);
    d.fillCircle(20, 20, 5);
  });

  bake('canopy', 110, 110, (d) => {
    d.fillStyle(0x2d4a25, 0.95);
    d.fillCircle(55, 55, 52);
    for (let i = 0; i < 9; i++) {
      d.fillStyle(0x3a5e2f, 0.9);
      d.fillCircle(Phaser.Math.Between(25, 85), Phaser.Math.Between(25, 85), Phaser.Math.Between(14, 22));
    }
    d.lineStyle(2, 0x1d3018, 0.8);
    d.strokeCircle(55, 55, 52);
  });

  bake('lilypad', 44, 44, (d) => {
    d.fillStyle(0x3d8f3a, 1);
    d.fillCircle(22, 22, 20);
    d.fillStyle(0x58b04e, 0.6);
    d.fillCircle(18, 18, 11);
    d.lineStyle(1.5, 0x2a6a2a, 0.8);
    d.lineBetween(22, 22, 40, 22);
    d.lineStyle(2, 0x1f4f22, 0.9);
    d.strokeCircle(22, 22, 20);
  });

  bake('lotus', 16, 16, (d) => {
    d.fillStyle(0xf6b7d2, 1);
    d.fillCircle(8, 8, 6.5);
    d.fillStyle(GOLD, 1);
    d.fillCircle(8, 8, 2.5);
  });

  bake('fog', 256, 160, (d) => {
    d.fillStyle(0xbfd8c8, 0.09);
    for (let i = 0; i < 12; i++) {
      d.fillCircle(Phaser.Math.Between(60, 196), Phaser.Math.Between(50, 110), Phaser.Math.Between(36, 70));
    }
  });

  bake('bullfrog', 72, 72, (d) => {
    // Same silhouette as the frog, bigger and darker, with a brown warty back.
    d.fillStyle(0x2f4a1c, 1);
    d.fillEllipse(12, 26, 16, 12);
    d.fillEllipse(60, 26, 16, 12);
    d.fillEllipse(11, 58, 20, 14);
    d.fillEllipse(61, 58, 20, 14);
    d.fillStyle(0x4f7a2c, 1);
    d.fillEllipse(36, 42, 46, 52);
    d.fillCircle(22, 18, 12);
    d.fillCircle(50, 18, 12);
    d.fillStyle(0x7f9a3e, 0.5);
    d.fillEllipse(36, 40, 16, 30);
    d.fillStyle(0x6b4a22, 0.8);
    for (let i = 0; i < 9; i++) {
      d.fillCircle(Phaser.Math.Between(20, 52), Phaser.Math.Between(28, 60), Phaser.Math.Between(2, 4));
    }
    d.fillStyle(0xf2c230, 1);
    d.fillCircle(22, 16, 7);
    d.fillCircle(50, 16, 7);
    d.fillStyle(0x0b0f08, 1);
    d.fillCircle(22, 16, 3.4);
    d.fillCircle(50, 16, 3.4);
    d.lineStyle(3, 0x2f4a1c, 1);
    d.strokeEllipse(36, 42, 46, 52);
  });

  bake('gem', 18, 18, (d) => {
    // A small green gem, dropped by slain creatures.
    d.fillStyle(0x2fb691, 1);
    d.fillTriangle(9, 2, 16, 9, 9, 16);
    d.fillTriangle(9, 2, 2, 9, 9, 16);
    d.fillStyle(0x9ef2d4, 0.9);
    d.fillTriangle(9, 4, 13, 9, 9, 10);
    d.lineStyle(1.5, 0x0e6b52, 1);
    d.strokeTriangle(9, 2, 16, 9, 9, 16);
    d.strokeTriangle(9, 2, 2, 9, 9, 16);
  });

  bake('heron', 48, 64, (d) => {
    // A heron seen from above: a slim body, a long neck and a pointed beak.
    d.lineStyle(2, 0x1f2529, 1);
    d.lineBetween(16, 56, 12, 64);
    d.lineBetween(32, 56, 36, 64);
    d.fillStyle(0x6c7b86, 1);
    d.fillEllipse(24, 44, 20, 26);
    d.fillStyle(0x8b9aa4, 1);
    d.fillEllipse(24, 16, 14, 30);
    d.fillCircle(24, 9, 7);
    d.fillStyle(0x2b3339, 1);
    d.fillTriangle(24, 0, 20, 11, 28, 11);
    d.fillStyle(0xe8e2c8, 1);
    d.fillCircle(24, 9, 3);
    d.lineStyle(2, 0x4c5a63, 1);
    d.strokeEllipse(24, 44, 20, 26);
  });

  bake('duck', 48, 48, (d) => {
    // A mallard seen from above: a brown body with a green head forward.
    d.fillStyle(0x8a6a44, 1);
    d.fillEllipse(24, 28, 30, 34);
    d.fillStyle(0xa8875c, 0.7);
    d.fillEllipse(24, 26, 16, 22);
    d.fillStyle(0x2f7a4a, 1);
    d.fillCircle(24, 10, 9);
    d.fillStyle(0xf2c230, 1);
    d.fillTriangle(24, 0, 20, 9, 28, 9);
    d.fillStyle(0x0b0f08, 1);
    d.fillCircle(20, 10, 2);
    d.fillCircle(28, 10, 2);
    d.lineStyle(2, 0x5a4023, 1);
    d.strokeEllipse(24, 28, 30, 34);
  });

  bake('duckling', 22, 22, (d) => {
    // A small brown-and-yellow duckling, beak forward.
    d.fillStyle(0xd8b352, 1);
    d.fillEllipse(11, 12, 14, 16);
    d.fillStyle(0xf0d36a, 0.8);
    d.fillEllipse(11, 11, 8, 10);
    d.fillStyle(0xf2c230, 1);
    d.fillCircle(11, 5, 5);
    d.fillStyle(0x2a2410, 1);
    d.fillCircle(9, 4, 1.4);
    d.fillCircle(13, 4, 1.4);
    d.lineStyle(1.5, 0x9a7a2e, 1);
    d.strokeEllipse(11, 12, 14, 16);
  });

  bake('rival', 48, 48, (d) => {
    // Another frog of the same size, in a duller olive with an orange back.
    d.fillStyle(0x6b7a3a, 1);
    d.fillEllipse(12, 26, 16, 12);
    d.fillEllipse(36, 26, 16, 12);
    d.fillEllipse(11, 38, 20, 14);
    d.fillEllipse(37, 38, 20, 14);
    d.fillStyle(0x8c9a4c, 1);
    d.fillEllipse(24, 26, 30, 34);
    d.fillStyle(0xc9a24a, 0.6);
    d.fillEllipse(24, 26, 14, 22);
    d.fillStyle(0xf2c230, 1);
    d.fillCircle(15, 12, 8);
    d.fillCircle(33, 12, 8);
    d.fillStyle(0x0b0f08, 1);
    d.fillCircle(15, 12, 4);
    d.fillCircle(33, 12, 4);
    d.lineStyle(2, 0x3d4a1e, 1);
    d.strokeEllipse(24, 26, 30, 34);
  });

  bake('log', 96, 32, (d) => {
    // A fallen log seen from above, lying along its length.
    d.fillStyle(0x6b5133, 1);
    d.fillRoundedRect(2, 6, 92, 20, 9);
    d.fillStyle(0x86663f, 0.8);
    d.fillRoundedRect(6, 9, 84, 8, 4);
    d.fillStyle(0x4a3622, 1);
    d.fillEllipse(8, 16, 12, 20);
    d.fillEllipse(88, 16, 12, 20);
    d.fillStyle(0xa08350, 1);
    d.fillEllipse(8, 16, 5, 9);
    d.fillEllipse(88, 16, 5, 9);
    d.lineStyle(2, 0x3a2a18, 1);
    d.strokeRoundedRect(2, 6, 92, 20, 9);
  });

  bake('turtle', 52, 46, (d) => {
    // A snapping turtle half buried: a ridged shell with a head poking out.
    d.fillStyle(0x4a5a3a, 1);
    d.fillEllipse(26, 26, 44, 34);
    d.fillStyle(0x5f7346, 1);
    d.fillEllipse(26, 24, 36, 26);
    d.lineStyle(2, 0x37452a, 1);
    d.lineBetween(14, 24, 38, 24);
    d.lineBetween(26, 12, 26, 36);
    d.strokeEllipse(26, 26, 44, 34);
    d.fillStyle(0x7d8f5c, 1);
    d.fillEllipse(26, 6, 16, 14);
    d.fillStyle(0x2a2a1a, 1);
    d.fillCircle(21, 4, 2);
    d.fillCircle(31, 4, 2);
    d.lineStyle(2, 0x8a7a4a, 1);
    d.lineBetween(18, 9, 34, 9);
  });

  bake('bloom', 36, 36, (d) => {
    // A lily flower in bloom: white petals round a gold heart, with a soft halo.
    d.fillStyle(0xf6fbff, 0.22);
    d.fillCircle(18, 18, 17);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      d.fillStyle(i % 2 ? 0xf2f8ff : 0xffffff, 0.95);
      d.fillEllipse(18 + Math.cos(a) * 7, 18 + Math.sin(a) * 7, 12, 8);
    }
    d.fillStyle(0xffffff, 1);
    d.fillCircle(18, 18, 5);
    d.fillStyle(0xf2c230, 1);
    d.fillCircle(18, 18, 3);
  });

  bake('bush', 84, 84, (d) => {
    // A leafy bush: a dark clump with lit leaves on top, wide enough for the frog to sink into.
    d.fillStyle(0x1f3a1c, 0.5);
    d.fillEllipse(42, 74, 62, 16);
    d.fillStyle(0x2c5226, 1);
    d.fillCircle(42, 46, 32);
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2;
      d.fillStyle(i % 3 === 0 ? 0x4a7d38 : i % 3 === 1 ? 0x3a6630 : 0x548c3e, 1);
      d.fillCircle(42 + Math.cos(a) * 22, 46 + Math.sin(a) * 20, 13 + (i % 3) * 2);
    }
    d.fillStyle(0x6aa348, 0.9);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      d.fillEllipse(42 + Math.cos(a) * 13, 40 + Math.sin(a) * 11, 11, 7);
    }
    d.fillStyle(0x2c5226, 1);
    d.fillCircle(42, 46, 12);
    d.lineStyle(2, 0x1a2f16, 0.8);
    d.strokeCircle(42, 46, 32);
  });

  g.destroy();
}
