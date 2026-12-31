// The family accessories of the Ad Morphs: the small signature details of the
// Tier A families (Marsh Classics, Metal & Ore, Tropical & Dart) and the Tier B
// families (Gemstones, Neon, Frost & Ice, Fire & Ember, Candy & Pastel, Retro &
// Vapor, Cyber & Circuit, Nature & Botanical). Each morph names its own pieces
// in its palette's `gear` list, so a piece is worn only by the morph that asks
// for it.
//
// Pieces that spread behind the frog are drawn before its limbs and body; pieces
// on its back are drawn over the body and cut to its outline through outlineAt(),
// and head pieces are drawn before the eyes so the eyes always sit on top. The
// back-mounted wings are drawn over the back in drawMorphWings(), before the
// eyes. Nothing here touches a skin, a rival or a boss: they carry no gear at
// all.
import { accMove, flapWings, moved } from './flutter.js';

// How bright a colour reads, so a detail can pick the palette colour that stands
// clearest against the frog's own back.
function lum(hex) {
  const r = ((hex >> 16) & 255) / 255;
  const g = ((hex >> 8) & 255) / 255;
  const b = (hex & 255) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(pal, body) {
  const base = lum(body);
  let best = pal.light;
  let bestD = -1;
  for (const c of [pal.dark, pal.light, pal.eye, pal.mark, 0xffffff, 0x101014]) {
    if (c === undefined) continue;
    const d = Math.abs(lum(c) - base);
    if (d > bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}

function darken(hex, amt = 0.45) {
  const r = Math.round(((hex >> 16) & 255) * (1 - amt));
  const g = Math.round(((hex >> 8) & 255) * (1 - amt));
  const b = Math.round((hex & 255) * (1 - amt));
  return (r << 16) | (g << 8) | b;
}

// The ambient backdrops worn behind the frog, drawn before its limbs and body
// so soft glows and drifting light sit behind its silhouette. Every solid
// accessory is drawn over the body in drawMorphOverGear(), below the eyes.
export function drawMorphBackGear(d, pal, k, at) {
  const gear = pal.gear;
  if (!gear || !gear.length) return;
  const u = (v) => v * k;
  const { head, body, by, origin, outlineAt, snout } = at;
  const has = (g) => gear.includes(g);
  const half = (y) => outlineAt(snout(y));

  // A soft warm body aura (#060 Inferno).
  if (has('warmaura')) {
    const aura = pal.eyeAura || pal.eye;
    d.fillStyle(aura, 0.14);
    d.fillEllipse(body.x, u(30) + by, u(54), u(64));
  }

  // Paired koi pectoral fins flaring from the flanks (#132 Koi): small, rounded
  // and translucent, spread out behind the body so they read as fins and never
  // as legs.
  if (has('koifins')) {
    const edge = darken(pal.dark || 0xff5a2a, 0.35);
    const patch = pal.mark || 0xf05a32;
    for (const side of [-1, 1]) {
      const y0 = 29.4;
      const ax = origin.x + side * half(y0) * 0.94;
      const ay = snout(y0);
      const fin = [
        { x: ax, y: ay - u(3.4) },
        { x: ax + side * u(6.4), y: ay - u(1.2) },
        { x: ax + side * u(8.2), y: ay + u(3.6) },
        { x: ax + side * u(4.6), y: ay + u(5.8) },
        { x: ax + side * u(0.6), y: ay + u(4.2) }
      ];
      d.fillStyle(pal.light, 0.9);
      d.fillPoints(fin, true);
      d.lineStyle(u(1.3), edge, 0.85);
      d.strokePoints(fin, true);
      d.fillStyle(patch, 0.85);
      d.fillEllipse(ax + side * u(4.2), ay + u(2.2), u(5.2), u(4.2));
      d.lineStyle(u(0.7), 0xc98a5a, 0.6);
      d.lineBetween(ax + side * u(1.2), ay + u(0.4), ax + side * u(6.6), ay + u(2.8));
      d.fillStyle(0xffffff, 0.45);
      d.fillCircle(ax + side * u(2.4), ay + u(1.4), u(0.8));
    }
  }

  // Soft aurora ribbons drifting behind the frog (#049 Aurora).
  if (has('aurora')) {
    for (const [col, y0, amp, ph] of [[0x7affc0, 21, 2.6, 0], [0xff9ad8, 31, 3.0, 1.7], [0x8fe8ff, 40, 2.2, 3.1]]) {
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        const x = origin.x + (t * 2 - 1) * u(23.5);
        const y = u(y0) + by + Math.sin(t * Math.PI * 2.2 + ph) * u(amp) - u((t - 0.5) * (t - 0.5) * 8);
        pts.push({ x, y });
      }
      d.lineStyle(u(3.8), col, 0.2);
      d.strokePoints(pts, false);
      d.lineStyle(u(1.7), col, 0.62);
      d.strokePoints(pts, false);
    }
  }

  // Short sun rays fanning out behind the back (#053 Sunburst).
  if (has('sunrays')) {
    const edge = darken(pal.eye, 0.5);
    const centre = { x: origin.x, y: u(31) + by };
    for (const deg of [12, 46, 90, 134, 168]) {
      const a = (deg * Math.PI) / 180;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const r0 = u(11.5);
      const r1 = u(deg === 90 ? 20.5 : 17.5);
      const w = u(2.1);
      const p0 = { x: centre.x + ca * r0 - sa * w, y: centre.y + sa * r0 + ca * w };
      const p1 = { x: centre.x + ca * r0 + sa * w, y: centre.y + sa * r0 - ca * w };
      const tip = { x: centre.x + ca * r1, y: centre.y + sa * r1 };
      d.fillStyle(pal.light, 1);
      d.fillTriangle(p0.x, p0.y, p1.x, p1.y, tip.x, tip.y);
      d.lineStyle(u(1.1), edge, 0.75);
      d.strokePoints([p0, p1, tip], true);
    }
  }

  // A small striped retro sun setting behind the frog (#101, #109).
  if (has('sunset')) {
    const cxs = origin.x;
    const cys = u(45) + by;
    const r = u(10.5);
    const top = pal.eye || 0xffe08a;
    const bot = pal.eyeAura || pal.body;
    for (let i = 0; i < 8; i++) {
      const dy = u(-10.5 + (i + 0.5) * 2.6);
      if (Math.abs(dy) > r - u(0.4)) continue;
      const chord = Math.sqrt(Math.max(0, r * r - dy * dy));
      d.fillStyle(i < 4 ? top : bot, 0.95);
      d.fillRoundedRect(cxs - chord, cys + dy - u(0.72), chord * 2, u(1.44), u(0.5));
    }
    d.lineStyle(u(1.0), darken(pal.dark, 0.3), 0.7);
    d.strokeCircle(cxs, cys, r);
  }

  // Tiny bubbles drifting beside the rear flanks (#079, #080).
  if (has('bubbles')) {
    const rim = pal.padHi || pal.light;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const y = 37 + i * 4.2;
        const bx = origin.x + side * (half(y) + u(2.4 + (i % 2) * 1.9 + i * 0.5));
        const by2 = snout(y) + u((i % 2) * 2.0);
        const r = u(1.0 + (i % 2) * 0.45);
        d.fillStyle(pal.eye, 0.4);
        d.fillCircle(bx, by2, r);
        d.lineStyle(u(0.7), rim, 0.9);
        d.strokeCircle(bx, by2, r);
        d.fillStyle(0xffffff, 0.85);
        d.fillCircle(bx - r * 0.34, by2 - r * 0.34, r * 0.28);
      }
    }
  }

  // A soft glowing aura behind the whole frog, for the Swamp Deity (#150).
  if (has('greenaura')) {
    d.fillStyle(0x4affa0, 0.13);
    d.fillEllipse(body.x, u(29) + by, u(50), u(62));
    d.fillStyle(0x8affc0, 0.08);
    d.fillEllipse(body.x, u(29) + by, u(62), u(74));
  }

  // Dark smoky wisps curling behind the rump (#082 Shadow).
  if (has('shadowwisps')) {
    const smoke = darken(pal.dark, 0.15);
    for (const [dx, y0, len, amp] of [[-6.5, 40, 9, 2.6], [5.6, 42, 8, 2.2], [0.4, 45, 10, 3.0]]) {
      const pts = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        pts.push({
          x: origin.x + u(dx) + Math.sin(t * Math.PI * 2) * u(amp) * (dx < 0 ? 1 : -1),
          y: snout(y0 + t * len)
        });
      }
      d.lineStyle(u(3.4), pal.light, 0.16);
      d.strokePoints(pts, false);
      d.lineStyle(u(1.8), smoke, 0.7);
      d.strokePoints(pts, false);
    }
  }

  // A few glowing fireflies drifting behind the shoulders (#083 Firefly glow).
  if (has('fireflies')) {
    const glow = pal.eyeAura || pal.eye || 0xe0ff3c;
    for (const [dx, y, ph] of [[-16, 22, 0], [15, 30, 1], [-11, 42, 2], [13, 15, 3], [2, 48, 4]]) {
      const fx = origin.x + u(dx);
      const fy = u(y) + by + u(Math.sin(ph * 1.7) * 1.2);
      d.fillStyle(glow, 0.16);
      d.fillCircle(fx, fy, u(4.4));
      d.fillStyle(glow, 0.3);
      d.fillCircle(fx, fy, u(2.6));
      d.fillStyle(glow, 1);
      d.fillCircle(fx, fy, u(1.15));
      d.fillStyle(0xffffff, 0.85);
      d.fillCircle(fx - u(0.35), fy - u(0.35), u(0.45));
      d.fillStyle(pal.light, 0.5);
      d.fillEllipse(fx - u(1.6), fy - u(1.2), u(2.2), u(1.1));
      d.fillEllipse(fx + u(1.6), fy - u(1.2), u(2.2), u(1.1));
    }
  }

  // A pale full moon rising above the head (#084 Moonlit).
  if (has('moondisc')) {
    const mx = head.x;
    const my = u(0.8) + by;
    const R = u(10.4);
    d.fillStyle(pal.eyeAura || pal.light, 0.18);
    d.fillCircle(mx, my, R + u(3.4));
    d.fillStyle(pal.light, 0.98);
    d.fillCircle(mx, my, R);
    d.lineStyle(u(1.6), darken(pal.dark, 0.2), 0.85);
    d.strokeCircle(mx, my, R);
    d.fillStyle(darken(pal.light, 0.16), 0.7);
    for (const [dx, dy, r] of [[-4.2, -2.4, 2.1], [3.6, 1.2, 2.6], [-1.4, 4.4, 1.6], [4.6, -5.0, 1.2]]) {
      d.fillCircle(mx + u(dx), my + u(dy), u(r));
    }
    d.fillStyle(0xffffff, 0.5);
    d.fillCircle(mx - u(4.8), my - u(4.8), u(1.4));
  }

  // A scatter of four-point star glints behind the shoulders (#085 Starlight).
  if (has('sparkles')) {
    const star = (sx, sy, s, col, a) => {
      d.fillStyle(col, a);
      d.fillTriangle(sx - s, sy, sx, sy - s * 0.26, sx + s, sy);
      d.fillTriangle(sx - s, sy, sx, sy + s * 0.26, sx + s, sy);
      d.fillTriangle(sx, sy - s, sx - s * 0.26, sy, sx + s * 0.26, sy);
      d.fillTriangle(sx, sy + s, sx - s * 0.26, sy, sx + s * 0.26, sy);
    };
    const col = pal.eye || 0xffe08a;
    for (const [dx, y, s, a] of [[-17, 17, 3.0, 0.95], [16, 24, 2.4, 0.9], [-14, 37, 2.2, 0.85], [13, 44, 2.8, 0.9], [0, 8, 2.2, 0.8]]) {
      star(origin.x + u(dx), u(y) + by, u(s), col, a);
    }
    d.fillStyle(0xffffff, 0.9);
    for (const [dx, y] of [[-10, 28], [9, 34], [-4, 12]]) {
      d.fillCircle(origin.x + u(dx), u(y) + by, u(0.8));
    }
  }

  // Soft violet twilight ribbons drifting behind the shoulders (#086 Twilight).
  if (has('twilightveil')) {
    const cols = [0x8a7ab8, 0xff9ad0, 0x6a5a9a];
    for (let i = 0; i < 3; i++) {
      const cols2 = cols[i];
      const ry = 20 + i * 8;
      d.fillStyle(cols2, 0.24);
      d.fillEllipse(origin.x + u((i - 1) * 5.5), u(ry) + by, u(31 + i * 3), u(7.4));
      d.fillStyle(0xffffff, 0.18);
      d.fillEllipse(origin.x + u((i - 1) * 5.5), u(ry) + by, u(23 + i * 2), u(2.6));
    }
  }

  // A dark eclipse disc ringed in a golden corona above the head (#089 Eclipse).
  if (has('eclipsecorona')) {
    const ex = head.x;
    const ey = u(1.4) + by;
    const R = u(9.2);
    const gold = pal.eyeAura || 0xffb01a;
    d.fillStyle(gold, 0.2);
    d.fillCircle(ex, ey, R + u(5.4));
    d.lineStyle(u(3.4), gold, 0.9);
    d.strokeCircle(ex, ey, R + u(2.2));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.26;
      const r0 = R + u(3.6);
      const r1 = R + u(i % 2 ? 5.2 : 6.8);
      d.lineStyle(u(1.4), gold, 0.72);
      d.lineBetween(ex + Math.cos(a) * r0, ey + Math.sin(a) * r0, ex + Math.cos(a) * r1, ey + Math.sin(a) * r1);
    }
    d.fillStyle(darken(pal.body, 0.2), 1);
    d.fillCircle(ex, ey, R);
    d.lineStyle(u(1.2), gold, 0.85);
    d.strokeCircle(ex, ey, R);
    d.fillStyle(0xffffff, 0.75);
    d.fillCircle(ex + R * 0.62, ey - R * 0.5, u(2.0));
  }

  // Pale moon dust and fluffy motes drifting behind a lunar moth (#090 Lunar Moth).
  if (has('mothdust')) {
    for (const [dx, y, r, a] of [[-15, 20, 2.4, 0.34], [14, 28, 2.9, 0.3], [-12, 39, 2.2, 0.28], [11, 45, 2.5, 0.3]]) {
      const px = origin.x + u(dx);
      const py = u(y) + by;
      d.fillStyle(pal.light, a);
      d.fillCircle(px, py, u(r));
      d.fillStyle(0xffffff, a + 0.14);
      d.fillCircle(px - u(r * 0.3), py - u(r * 0.3), u(r * 0.4));
    }
    d.fillStyle(pal.eye || 0xffe08a, 0.85);
    for (const [dx, y, r] of [[-9, 13, 0.9], [8, 17, 0.8], [-13, 31, 0.85], [12, 35, 0.75], [0, 5, 0.9]]) {
      d.fillCircle(origin.x + u(dx), u(y) + by, u(r));
    }
  }

  // Swirling nebula gas in the morph's own magenta and cyan (#091 Nebula).
  if (has('nebula')) {
    d.fillStyle(0xff2fa8, 0.18);
    d.fillEllipse(origin.x - u(7), u(24) + by, u(32), u(20));
    d.fillStyle(0x00f0ff, 0.14);
    d.fillEllipse(origin.x + u(8), u(34) + by, u(30), u(18));
    d.fillStyle(0xa06aff, 0.16);
    d.fillEllipse(origin.x, u(43) + by, u(30), u(14));
    d.fillStyle(0xffffff, 0.55);
    for (const [dx, y] of [[-13, 20], [11, 25], [-8, 36], [13, 41], [2, 14], [-2, 47]]) {
      d.fillCircle(origin.x + u(dx), u(y) + by, u(0.85));
    }
  }

  // A small spiral galaxy turning behind the shoulders (#092 Galaxy).
  if (has('galaxydisc')) {
    const gx = origin.x;
    const gy = u(27) + by;
    const arm = (rot, col, a, w) => {
      const pts = [];
      for (let i = 0; i <= 26; i++) {
        const t = i / 26;
        const r = u(1.6 + t * 15.4);
        const ang = rot + t * Math.PI * 2.6;
        pts.push({ x: gx + Math.cos(ang) * r, y: gy + Math.sin(ang) * r * 0.72 });
      }
      d.lineStyle(u(w), col, a);
      d.strokePoints(pts, false);
    };
    d.fillStyle(pal.eye || 0xffd0ff, 0.18);
    d.fillEllipse(gx, gy, u(34), u(25));
    arm(0, pal.eye || 0xffd0ff, 0.62, 3.0);
    arm(0, 0xffffff, 0.45, 1.4);
    arm(Math.PI, pal.dark || 0xa06aff, 0.62, 3.0);
    arm(Math.PI, 0xffffff, 0.4, 1.4);
    d.fillStyle(0xffffff, 0.95);
    d.fillCircle(gx, gy, u(2.2));
    d.fillStyle(pal.eye || 0xffd0ff, 0.85);
    for (const [dx, dy] of [[-11, -5], [10, 6], [-6, 8], [7, -8]]) {
      d.fillCircle(gx + u(dx), gy + u(dy), u(0.85));
    }
  }

  // A black hole ringed in bright blue light above the head (#095 Black Hole).
  if (has('blackhole')) {
    const bx = head.x;
    const by2 = u(1.2) + by;
    const R = u(9.8);
    d.fillStyle(pal.eyeAura || 0x2fa8ff, 0.2);
    d.fillCircle(bx, by2, R + u(4.4));
    d.lineStyle(u(2.8), pal.eyeAura || 0x2fa8ff, 0.92);
    d.strokeCircle(bx, by2, R + u(1.8));
    d.lineStyle(u(1.0), 0xffffff, 0.8);
    d.strokeCircle(bx, by2, R + u(1.1));
    d.fillStyle(0x050509, 1);
    d.fillCircle(bx, by2, R);
    d.lineStyle(u(1.1), pal.mark || 0x9fe8ff, 0.65);
    d.strokeCircle(bx, by2, R);
  }

  // A bright burst of rays behind a supernova (#096 Supernova).
  if (has('supernovaburst')) {
    const sx = origin.x;
    const sy = u(29) + by;
    const rays = 12;
    d.fillStyle(pal.eye || 0xff8a3c, 0.16);
    d.fillCircle(sx, sy, u(24));
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2 + 0.13;
      const r0 = u(13);
      const r1 = u(i % 2 ? 22 : 28);
      const w = u(i % 2 ? 2.0 : 2.8);
      const nx = -Math.sin(a) * w;
      const ny = Math.cos(a) * w;
      d.fillStyle(i % 2 ? pal.eye || 0xff8a3c : 0xfff0d0, 0.75);
      d.fillTriangle(
        sx + Math.cos(a) * r0 - nx,
        sy + Math.sin(a) * r0 - ny,
        sx + Math.cos(a) * r0 + nx,
        sy + Math.sin(a) * r0 + ny,
        sx + Math.cos(a) * r1,
        sy + Math.sin(a) * r1
      );
    }
  }

  // Twin glowing ring arcs of a pulsar behind the head (#097 Pulsar).
  if (has('pulsarrings')) {
    const px = head.x;
    const py = u(3.0) + by;
    const col = pal.eye || 0x7affff;
    for (const [rx, ry, a, w] of [[16, 8.2, 0.75, 2.6], [11.5, 11.8, 0.45, 1.6], [20, 4.8, 0.55, 1.4]]) {
      d.lineStyle(u(w), col, a);
      d.strokeEllipse(px, py, u(rx * 2), u(ry * 2));
    }
    d.fillStyle(col, 0.2);
    d.fillCircle(px, py, u(10));
    d.fillStyle(0xffffff, 0.9);
    d.fillCircle(px - u(0.6), py - u(0.6), u(1.4));
  }

  // Golden solar wind arcs sweeping off the shoulders (#098 Solar Wind).
  if (has('solarflares')) {
    const col = pal.eyeAura || 0xffcf6a;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const pts = [];
        for (let j = 0; j <= 8; j++) {
          const t = j / 8;
          pts.push({
            x: origin.x + side * u(9 + t * (13 + i * 2.4)),
            y: u(18 + i * 8.5 + t * (5.5 + i * 1.4)) + by - u(Math.sin(t * Math.PI) * 3.4)
          });
        }
        d.lineStyle(u(3.0), col, 0.2);
        d.strokePoints(pts, false);
        d.lineStyle(u(1.5), i % 2 ? pal.light : col, 0.8);
        d.strokePoints(pts, false);
      }
    }
  }

  // Fine cosmic dust drifting behind the frog (#099 Cosmic Dust).
  if (has('cosmicdust')) {
    const col = pal.light || 0xd8d0e8;
    d.fillStyle(col, 0.2);
    d.fillEllipse(origin.x - u(5), u(24) + by, u(26), u(15));
    d.fillStyle(pal.dark || 0xd0c0e0, 0.16);
    d.fillEllipse(origin.x + u(6), u(39) + by, u(24), u(14));
    for (let i = 0; i < 12; i++) {
      const y = 8 + ((i * 5.3) % 44);
      const dx = Math.cos(i * 2.1 + 0.6) * (15 + (i % 3) * 2.2);
      d.fillStyle(i % 3 ? col : pal.eye || 0xa0e0ff, 0.85);
      d.fillCircle(origin.x + u(dx), u(y) + by, u(0.7 + (i % 3) * 0.28));
    }
  }

  // A tilted ring of stars behind an andromeda morph (#100 Andromeda).
  if (has('andromedaring')) {
    const ax = origin.x;
    const ay = u(27) + by;
    const ring = (rx, ry, tilt, col, a, w) => {
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const t = (i / 24) * Math.PI * 2;
        const x = Math.cos(t) * u(rx);
        const y = Math.sin(t) * u(ry);
        pts.push({ x: ax + x * Math.cos(tilt) - y * Math.sin(tilt), y: ay + x * Math.sin(tilt) + y * Math.cos(tilt) });
      }
      d.lineStyle(u(w), col, a);
      d.strokePoints(pts, false);
    };
    d.fillStyle(pal.eyeAura || 0xff8ad0, 0.14);
    d.fillEllipse(ax, ay, u(38), u(26));
    ring(18, 9.5, -0.48, pal.dark || 0xff8ad0, 0.6, 2.6);
    ring(18, 9.5, -0.48, 0xffffff, 0.4, 1.2);
    ring(12.5, 6.6, -0.48, pal.eye || 0xffffff, 0.55, 1.8);
    d.fillStyle(0xffffff, 0.9);
    for (const [dx, dy] of [[-14, 3], [13, -4], [-9, -7], [8, 8], [2, 0]]) {
      d.fillCircle(ax + u(dx), ay + u(dy), u(dx === 2 ? 1.8 : 0.9));
    }
  }
}

// Every solid, physical morph accessory, drawn over the body and limbs and
// below the eyes so nothing is ever hidden by the frog's body. The soft
// glows and ambient backdrops stay behind the frog in drawMorphBackGear().
export function drawMorphOverGear(d, pal, k, at, motion = 0) {
  const gear = pal.gear;
  if (!gear || !gear.length) return;
  const u = (v) => v * k;
  const { head, body, by, origin, outlineAt, snout } = at;
  const has = (g) => gear.includes(g);
  const half = (y) => outlineAt(snout(y));
  const withAcc = (kind, rx, ry, strength, fn) => moved(d, rx, ry, accMove(motion, kind, k, strength), fn);

  // Two short glowing tubes crossed over the back (#040 Glow Stick).
  if (has('tubes')) {
    const edge = darken(pal.dark, 0.35);
    const glow = pal.pads || pal.eye;
    const cx0 = origin.x;
    const cy0 = u(47.5) + by;
    withAcc('ruffle', cx0, cy0, 0.6, () => {
      for (const ang of [-0.62, 0.62]) {
        const dx = Math.cos(ang) * u(10.5);
        const dy = Math.sin(ang) * u(10.5);
        d.lineStyle(u(4.6), glow, 0.18);
        d.lineBetween(cx0 - dx, cy0 - dy, cx0 + dx, cy0 + dy);
        d.lineStyle(u(3.0), edge, 1);
        d.lineBetween(cx0 - dx, cy0 - dy, cx0 + dx, cy0 + dy);
        d.fillStyle(edge, 1);
        d.fillCircle(cx0 - dx, cy0 - dy, u(1.5));
        d.fillCircle(cx0 + dx, cy0 + dy, u(1.5));
        d.lineStyle(u(1.9), glow, 1);
        d.lineBetween(cx0 - dx, cy0 - dy, cx0 + dx, cy0 + dy);
        d.fillStyle(glow, 1);
        d.fillCircle(cx0 - dx, cy0 - dy, u(0.95));
        d.fillCircle(cx0 + dx, cy0 + dy, u(0.95));
      }
    });
  }

  // Icicle shards hanging from the rear flanks (#046 Icicle).
  if (has('icicles')) {
    const edge = darken(pal.dark, 0.45);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const y = 35 + i * 4.4;
        const ax = origin.x + side * half(y) * 0.94;
        const ay = snout(y);
        const w = u(1.5 - i * 0.12);
        const len = u(5.2 + (i === 1 ? 1.6 : 0));
        withAcc('ruffle', ax, ay, 0.7, () => {
          d.fillStyle(edge, 1);
          d.fillTriangle(ax - w, ay, ax + w, ay, ax + side * u(1.3), ay + len + u(0.9));
          d.fillStyle(pal.light, 1);
          d.fillTriangle(ax - w + u(0.35), ay, ax + w - u(0.35), ay, ax + side * u(1.0), ay + len);
          d.lineStyle(u(0.7), 0xffffff, 0.85);
          d.lineBetween(ax, ay + u(0.6), ax + side * u(0.5), ay + len * 0.72);
        });
      }
    }
  }

  // A flame crest rising along the shoulders and upper back (#058, #059, #060).
  if (has('flamecrest')) {
    const edge = darken(pal.body, 0.3);
    const outer = pal.eyeAura || 0xff7a2a;
    const inner = pal.eye || 0xffe08a;
    const baseY = u(40) + by;
    withAcc('ruffle', origin.x, baseY, 0.9, () => {
      for (const [bx, tipX, tipY, w] of [
        [-13.5, -18.0, 17, 3.2],
        [-6.2, -8.8, 10, 3.4],
        [0, 0.6, 8, 3.6],
        [6.2, 8.8, 10.5, 3.4],
        [13.5, 18.0, 17.5, 3.2]
      ]) {
        const pts = [
          { x: origin.x + u(bx - w), y: baseY },
          { x: origin.x + u(bx - w * 0.72), y: u(33) + by },
          { x: origin.x + u(tipX), y: u(tipY) + by },
          { x: origin.x + u(bx + w * 0.8), y: u(34) + by },
          { x: origin.x + u(bx + w), y: baseY }
        ];
        d.fillStyle(outer, 0.95);
        d.fillPoints(pts, true);
        d.lineStyle(u(1.1), edge, 0.85);
        d.strokePoints(pts, true);
        d.fillStyle(inner, 0.95);
        d.fillPoints(
          [
            { x: origin.x + u(bx - w * 0.44), y: baseY - u(1.2) },
            { x: origin.x + u((bx + tipX) * 0.5), y: u((tipY + 40) * 0.5 + 2) + by },
            { x: origin.x + u(bx + w * 0.44), y: baseY - u(1.2) }
          ],
          true
        );
      }
    });
  }

  // A small crescent moon above the head (#081 Midnight indigo).
  if (has('crescent')) {
    const hx = head.x - u(0.6);
    const hy = u(0.8) + by;
    const R = u(9.0);
    const glow = pal.eyeAura || pal.light;
    withAcc('float', hx, hy, 0.8, () => {
      d.fillStyle(glow, 0.16);
      d.fillCircle(hx, hy, u(11.4));
      const pts = [];
      for (let i = 0; i <= 18; i++) {
        const a = -Math.PI * 0.8 + (i / 18) * Math.PI * 1.6;
        pts.push({ x: hx + Math.cos(a) * R, y: hy + Math.sin(a) * R });
      }
      for (let i = 18; i >= 0; i--) {
        const a = -Math.PI * 0.8 + (i / 18) * Math.PI * 1.6;
        pts.push({ x: hx + u(3.8) + Math.cos(a) * R * 0.86, y: hy + Math.sin(a) * R * 0.86 });
      }
      d.fillStyle(pal.light, 0.97);
      d.fillPoints(pts, true);
      d.lineStyle(u(1.1), darken(pal.dark, 0.25), 0.85);
      d.strokePoints(pts, true);
      d.fillStyle(0xffffff, 0.85);
      d.fillCircle(hx - R * 0.36, hy - R * 0.4, u(1.0));
      for (const [dx, dy, s] of [[-13.5, 2.2, 1.6], [12.8, -2.6, 1.4], [10.4, 6.4, 1.2]]) {
        d.fillStyle(pal.light, 0.9);
        d.fillTriangle(head.x + u(dx) - u(s), hy + u(dy), head.x + u(dx), hy + u(dy) - u(0.3), head.x + u(dx) + u(s), hy + u(dy));
        d.fillTriangle(head.x + u(dx), hy + u(dy) - u(s), head.x + u(dx) - u(0.3), hy + u(dy), head.x + u(dx) + u(0.3), hy + u(dy));
      }
    });
  }

  // A streaming comet tail of ice and starlight sweeping off the rump (#093 Comet).
  if (has('comettail')) {
    const col = pal.light || 0xa0c0ff;
    withAcc('swish', origin.x, u(48.5) + by, 1, () => {
      for (const [dx, x1, y1, w] of [[-5.5, -12, 62, 3.2], [0, 0, 66, 3.8], [5.5, 12, 61, 3.0]]) {
        const x0 = origin.x + u(dx);
        const y0 = u(48.5) + by;
        const xe = origin.x + u(x1);
        const ye = u(y1) + by;
        d.lineStyle(u(w + 1.6), darken(pal.dark || 0xc0e0ff, 0.35), 0.55);
        d.lineBetween(x0, y0, xe, ye);
        d.lineStyle(u(w), col, 0.78);
        d.lineBetween(x0, y0, xe, ye);
        d.lineStyle(u(w * 0.4), 0xffffff, 0.85);
        d.lineBetween(x0, y0, xe, ye);
        d.fillStyle(0xffffff, 0.9);
        d.fillCircle(xe, ye, u(1.0));
      }
      d.fillStyle(0xffffff, 0.85);
      for (const [dx, y, r] of [[-13, 50, 0.8], [13, 47, 0.9], [0, 55, 0.8]]) {
        d.fillCircle(origin.x + u(dx), u(y) + by, u(r));
      }
    });
  }

  // Three small flaming rocks trailing over the back (#094 Meteor).
  if (has('meteorrocks')) {
    for (const [dx, y, r] of [[-16, 18, 2.4], [15, 27, 2.0], [-13, 40, 1.7]]) {
      const mx = origin.x + u(dx);
      const my = u(y) + by;
      withAcc('float', mx, my, 0.9, () => {
        d.lineStyle(u(2.6), pal.eyeAura || 0xffb01a, 0.55);
        d.lineBetween(mx, my, mx + u(dx < 0 ? 6.0 : -6.0), my - u(5.0));
        d.fillStyle(darken(pal.body || 0x6a3a2a, 0.2), 1);
        d.fillCircle(mx, my, u(r + 0.8));
        d.fillStyle(pal.light || 0xa86a4a, 1);
        d.fillCircle(mx - u(0.3), my - u(0.3), u(r));
        d.fillStyle(pal.eye || 0xffdf6a, 0.95);
        d.fillCircle(mx - u(0.5), my - u(0.6), u(r * 0.45));
      });
    }
  }

  // The koi's one joined fan tail (#132 Koi): a single short root at the rump
  // opening into a broad, rounded tail of translucent cream tissue, with curved
  // fin rays and bold orange-red patches.
  if (has('koifins')) {
    const edge = darken(pal.dark || 0xff5a2a, 0.35);
    const patch = pal.mark || 0xf05a32;
    const rootY = u(49.2) + by;
    withAcc('swish', origin.x, rootY - u(0.8), 1.2, () => {
      const rays = 6;
      const R = u(17.4);
      const steps = rays * 6;
      const out = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const a = ((156 - t * 132) * Math.PI) / 180;
        const scallop = 0.8 + 0.2 * Math.cos(t * Math.PI * 2 * rays);
        out.push({
          x: origin.x + Math.cos(a) * R * scallop,
          y: rootY + Math.sin(a) * R * scallop
        });
      }
      const fan = [{ x: origin.x, y: rootY - u(1.2) }, ...out];
      d.fillStyle(pal.light, 0.94);
      d.fillPoints(fan, true);
      d.lineStyle(u(1.5), edge, 0.9);
      d.strokePoints(fan, true);
      // The bold orange-red koi patches, kept inside the tail's own tissue.
      for (const [deg, dist, rx, ry] of [
        [106, 0.62, 3.4, 3],
        [58, 0.66, 2.6, 2.2],
        [140, 0.6, 2.4, 2]
      ]) {
        const a = (deg * Math.PI) / 180;
        d.fillStyle(patch, 0.92);
        d.fillEllipse(
          origin.x + Math.cos(a) * R * dist,
          rootY + Math.sin(a) * R * dist,
          u(rx * 2),
          u(ry * 2)
        );
      }
      // Curved fin rays running out from the one root, and a wet highlight.
      for (let i = 1; i < rays; i++) {
        const a = ((156 - (i / rays) * 132) * Math.PI) / 180;
        d.lineStyle(u(0.8), 0xc98a5a, 0.55);
        d.lineBetween(origin.x, rootY - u(0.4), origin.x + Math.cos(a) * R * 0.92, rootY + Math.sin(a) * R * 0.92);
      }
      d.fillStyle(0xffffff, 0.5);
      d.fillEllipse(origin.x - u(2.6), rootY + u(4.4), u(3.4), u(6.4));
      // One root scale over the tailbone, so the fan reads as a single tail.
      d.fillStyle(edge, 1);
      d.fillEllipse(origin.x, rootY - u(0.4), u(7.4), u(4.2));
      d.fillStyle(patch, 0.9);
      d.fillEllipse(origin.x, rootY - u(0.6), u(5.2), u(2.8));
      d.fillStyle(pal.light, 0.85);
      d.fillCircle(origin.x - u(1.2), rootY - u(1.4), u(0.7));
    });
  }

  // Fine golden foxfire glints drifting round the kitsune's spirit tails
  // (#134 Kitsune). The tails themselves fan out behind the body, in art.js.
  if (has('foxfire')) {
    const gold = 0xffd76a;
    for (const [dx, y, s] of [[16, 44, 1.5], [21, 51, 1.2], [10, 56, 1.1], [24, 41, 1.0]]) {
      const fx = origin.x + u(dx);
      const fy = u(y) + by;
      withAcc('float', fx, fy, 0.9, () => {
        d.fillStyle(gold, 0.2);
        d.fillCircle(fx, fy, u(s * 2.2));
        d.fillStyle(gold, 0.95);
        d.fillCircle(fx, fy, u(s * 0.5));
        d.fillStyle(0xffffff, 0.9);
        d.fillCircle(fx - u(0.3), fy - u(0.4), u(s * 0.24));
      });
    }
  }

  // A flowing watery mane draped over the shoulders and flanks (#135 Kelpie).
  if (has('kelpiemane')) {
    const edge = darken(pal.body || 0x2a6a6a, 0.42);
    const glow = pal.dark || 0xb0f0e8;
    const rootY = 20.8;
    const endY = 50.2;
    withAcc('ruffle', origin.x, snout(21), 1, () => {
      d.fillStyle(glow, 0.12);
      d.fillEllipse(origin.x, u(35) + by, u(30), u(34));
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const pts = [];
          const inset = 0.78 - i * 0.14;
          for (let j = 0; j <= 8; j++) {
            const t = j / 8;
            const y = rootY + i * 1.4 + t * (endY - rootY - i * 1.2);
            const hw = outlineAt(snout(y));
            const wob = Math.sin(t * Math.PI * 2.4 + i * 1.3) * u(1.4 + i * 0.3);
            pts.push({
              x: origin.x + side * Math.max(u(1.2), hw * inset + wob),
              y: snout(y)
            });
          }
          d.lineStyle(u(3.8), edge, 0.9);
          d.strokePoints(pts, false);
          d.lineStyle(u(2.2), i % 2 ? pal.light : glow, 0.95);
          d.strokePoints(pts, false);
          const e = pts[pts.length - 1];
          d.fillStyle(0xffffff, 0.6);
          d.fillCircle(e.x, e.y, u(1.3));
        }
      }
      for (const [side, yy, inset] of [[-1, 21, 0.95], [1, 22.5, 0.9], [-1, 27, 0.86]]) {
        const bx = origin.x + side * outlineAt(snout(yy)) * inset;
        const by2 = snout(yy);
        d.fillStyle(0xffffff, 0.32);
        d.fillCircle(bx, by2, u(2.4));
        d.lineStyle(u(0.9), 0xffffff, 0.8);
        d.strokeCircle(bx, by2, u(2.4));
        d.fillStyle(0xffffff, 0.85);
        d.fillCircle(bx - u(0.7), by2 - u(0.7), u(0.8));
      }
    });
  }

  // A spiked wyvern tail sweeping low out from the rump, below the wing, its
  // barb turned outward so the whole tail shows clear of the wing (#136 Wyvern).
  if (has('wyverntail')) {
    const edge = darken(pal.dark || 0xc0a0ff, 0.55);
    const root = { x: origin.x + u(4.5), y: u(46.0) + by };
    const c = { x: origin.x + u(18.0), y: u(55.0) + by };
    const tip = { x: origin.x + u(26.0), y: u(50.0) + by };
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const q = (1 - t) * (1 - t);
      const r2 = 2 * (1 - t) * t;
      const s = t * t;
      pts.push({ x: q * root.x + r2 * c.x + s * tip.x, y: q * root.y + r2 * c.y + s * tip.y });
    }
    withAcc('swish', root.x, root.y, 1.15, () => {
      for (const [col, w] of [[edge, u(4.6)], [pal.dark, u(2.6)]]) {
        d.lineStyle(w, col, 1);
        d.strokePoints(pts, false);
        d.fillStyle(col, 1);
        d.fillCircle(pts[0].x, pts[0].y, w / 2);
      }
      d.fillStyle(edge, 1);
      d.fillTriangle(tip.x - u(2.3), tip.y - u(2.3), tip.x + u(0.5), tip.y + u(2.9), tip.x + u(6.3), tip.y - u(3.3));
      d.fillStyle(pal.eye || 0xd0ff6a, 1);
      d.fillTriangle(tip.x - u(1.5), tip.y - u(1.6), tip.x + u(0.4), tip.y + u(1.8), tip.x + u(4.7), tip.y - u(2.4));
      d.lineStyle(u(0.9), pal.light, 0.85);
      d.lineBetween(pts[2].x, pts[2].y - u(1.6), pts[2].x - u(0.4), pts[2].y - u(4.6));
      d.lineBetween(pts[5].x, pts[5].y - u(1.6), pts[5].x + u(0.6), pts[5].y - u(4.8));
    });
  }

  // A swept-back feather crest fanning out behind the head (#137 Gryphon).
  if (has('gryphoncrest')) {
    const edge = darken(pal.body || 0xc8a05a, 0.45);
    for (const [dx, tipX, tipY, w] of [[-4.2, -13.5, -4.2, 2.8], [0, 0, -7.6, 3.2], [4.2, 13.5, -4.2, 2.8]]) {
      const bx = head.x + u(dx);
      const by0 = u(8.5) + by;
      const tip = { x: head.x + u(tipX), y: u(tipY) + by };
      withAcc('ruffle', bx, by0, 1, () => {
        d.lineStyle(u(w + 1.6), edge, 1);
        d.lineBetween(bx, by0, tip.x, tip.y);
        d.fillStyle(edge, 1);
        d.fillCircle(tip.x, tip.y, u((w + 1.6) / 2));
        d.lineStyle(u(w), pal.light, 1);
        d.lineBetween(bx, by0, tip.x, tip.y);
        d.fillStyle(pal.light, 1);
        d.fillCircle(tip.x, tip.y, u(w / 2));
        d.lineStyle(u(0.7), pal.eye || 0xffb01a, 0.75);
        d.lineBetween(bx, by0, tip.x, tip.y);
      });
    }
  }

  // A hooded basilisk frill around the sides and back of the head, open over
  // the snout so the face stays clear (#139 Basilisk).
  if (has('basiliskfrill')) {
    const edge = darken(pal.body || 0x2a3a1a, 0.4);
    const fx = head.x;
    const fy = u(15.5) + by;
    const inner = u(12.4);
    const outer = u(19.4);
    const step = (Math.PI * 1.5) / 14;
    withAcc('ruffle', fx, fy, 1.15, () => {
      for (let i = 0; i < 14; i++) {
        const a = -Math.PI * 0.25 + i * step;
        const da = step * 0.46;
        const rr = outer * (i % 2 ? 0.82 : 1.0);
        const pts = [
          { x: fx + Math.cos(a - da) * inner, y: fy + Math.sin(a - da) * inner * 0.86 },
          { x: fx + Math.cos(a) * rr, y: fy + Math.sin(a) * rr * 0.86 },
          { x: fx + Math.cos(a + da) * inner, y: fy + Math.sin(a + da) * inner * 0.86 }
        ];
        d.fillStyle(pal.dark, 0.95);
        d.fillPoints(pts, true);
        d.lineStyle(u(1.2), edge, 1);
        d.strokePoints(pts, true);
        if (i % 2 === 0) {
          d.lineStyle(u(0.95), pal.eye || 0xc0ff3c, 0.75);
          d.lineBetween(pts[0].x, pts[0].y, pts[1].x, pts[1].y);
          d.fillStyle(pal.light, 0.85);
          d.fillCircle(pts[1].x, pts[1].y, u(1.0));
        }
      }
    });
  }

  // A pastel flowing mane draped over the shoulders and flanks (#140 Unicorn).
  if (has('unicornmane')) {
    const cols = [pal.light, pal.dark || 0xffb0e0, 0xc0e0ff];
    withAcc('ruffle', origin.x, snout(21.2), 1, () => {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const pts = [];
          const inset = 0.7 + i * 0.12;
          for (let j = 0; j <= 7; j++) {
            const t = j / 7;
            const y = 21.2 + i * 1.5 + t * (24.4 + i * 1.6);
            const hw = outlineAt(snout(y));
            const wob = Math.sin(t * Math.PI * 2 + i) * u(1.2);
            pts.push({
              x: origin.x + side * Math.max(u(1.2), hw * inset + wob),
              y: snout(y)
            });
          }
          d.lineStyle(u(2.6), darken(cols[i], 0.25), 0.8);
          d.strokePoints(pts, false);
          d.lineStyle(u(1.4), cols[i], 0.95);
          d.strokePoints(pts, false);
        }
      }
    });
  }

  // Pale ghost orbs drifting behind the frog (#143 Ghost).
  if (has('ghostorbs')) {
    for (const [dx, y, r] of [[-16, 20, 2.4], [15, 30, 2.8], [-13, 42, 2.2]]) {
      const px = origin.x + u(dx);
      const py = u(y) + by;
      withAcc('float', px, py, 0.9, () => {
        d.fillStyle(pal.eyeAura || 0x8ad8ff, 0.2);
        d.fillCircle(px, py, u(r * 2.0));
        d.fillStyle(pal.light, 0.62);
        d.fillCircle(px, py, u(r));
        d.lineStyle(u(0.8), pal.eyeAura || 0x8ad8ff, 0.85);
        d.strokeCircle(px, py, u(r));
        d.fillStyle(0xffffff, 0.85);
        d.fillCircle(px - u(r * 0.3), py - u(r * 0.3), u(r * 0.32));
      });
    }
  }

  // A scythe strapped across the shoulders and back (#144 Reaper).
  if (has('reaperscythe')) {
    const topX = origin.x + u(14.2);
    const topY = u(19.5) + by;
    const botX = origin.x + u(4.6);
    const botY = u(50.2) + by;
    withAcc('billow', topX, topY, 0.7, () => {
      d.lineStyle(u(3.2), darken(pal.body || 0x14161a, 0.35), 1);
      d.lineBetween(botX + u(0.4), botY, topX, topY);
      d.lineStyle(u(1.8), 0x6a5a48, 1);
      d.lineBetween(botX + u(0.4), botY, topX, topY);
      const blade = [];
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        const ang = Math.PI * 1.06 - t * Math.PI * 0.68;
        blade.push({
          x: topX + Math.cos(ang) * u(14.2) - u(11.8),
          y: topY + Math.sin(ang) * u(8.2) + u(4.6)
        });
      }
      d.lineStyle(u(3.4), darken(0xb0b8c0, 0.55), 1);
      d.strokePoints(blade, false);
      d.lineStyle(u(2.0), 0xd8e0e8, 1);
      d.strokePoints(blade, false);
      d.lineStyle(u(0.8), 0xffffff, 0.85);
      d.strokePoints(blade, false);
      d.fillStyle(pal.eyeAura || 0xff3a3a, 0.9);
      d.fillCircle(topX + u(0.6), topY + u(1.0), u(1.2));
      if (motion === 2) {
        const gp = blade[6];
        d.fillStyle(0xffffff, 0.9);
        d.fillCircle(gp.x, gp.y, u(1.3));
        d.lineStyle(u(0.8), 0xffffff, 0.85);
        d.lineBetween(gp.x - u(3.4), gp.y, gp.x + u(3.4), gp.y);
        d.lineBetween(gp.x, gp.y - u(3.4), gp.x, gp.y + u(3.4));
      }
    });
  }

  // Floating rune stones behind a golem (#145 Golem).
  if (has('golemstones')) {
    const seam = pal.eyeAura || 0xffb01a;
    for (const [dx, y, s] of [[-17, 17, 2.6], [16, 26, 2.2], [-14, 38, 2.0], [13, 44, 2.4]]) {
      const px = origin.x + u(dx);
      const py = u(y) + by;
      withAcc('float', px, py, 0.9, () => {
        d.fillStyle(darken(pal.body || 0x6a5a48, 0.25), 1);
        d.fillPoints(
          [
            { x: px - u(s), y: py - u(s * 0.4) },
            { x: px + u(s * 0.5), y: py - u(s) },
            { x: px + u(s), y: py + u(s * 0.3) },
            { x: px - u(s * 0.2), y: py + u(s) }
          ],
          true
        );
        d.lineStyle(u(0.9), seam, 0.85);
        d.lineBetween(px - u(s * 0.5), py - u(s * 0.2), px + u(s * 0.4), py + u(s * 0.4));
        d.fillStyle(0xffffff, 0.55);
        d.fillCircle(px - u(s * 0.3), py - u(s * 0.4), u(0.55));
      });
    }
  }

  // Tiny glowing alien orbs orbiting behind the shoulders (#146 Alien).
  if (has('alienorbs')) {
    const col = pal.body || 0x4aff8a;
    for (const [dx, y, r] of [[-16, 21, 2.2], [15, 32, 2.5], [-12, 43, 1.9]]) {
      const px = origin.x + u(dx);
      const py = u(y) + by;
      withAcc('float', px, py, 0.9, () => {
        d.fillStyle(col, 0.2);
        d.fillCircle(px, py, u(r * 2.1));
        d.fillStyle(col, 0.92);
        d.fillCircle(px, py, u(r));
        d.lineStyle(u(0.7), pal.light, 0.85);
        d.strokeCircle(px, py, u(r));
        d.fillStyle(0x101010, 0.85);
        d.fillCircle(px, py, u(r * 0.42));
        d.fillStyle(0xffffff, 0.85);
        d.fillCircle(px - u(r * 0.3), py - u(r * 0.35), u(r * 0.22));
      });
    }
  }

  // Two small steel cogs behind the shoulders (#147 Robot).
  if (has('robotcog')) {
    const cog = (px, py, r, teeth) => {
      const col = pal.light || 0xe0e6ea;
      const edge = darken(pal.dark || 0x5a6068, 0.35);
      withAcc('cog', px, py, 1, () => {
        d.fillStyle(edge, 1);
        d.fillCircle(px, py, u(r + 0.9));
        for (let i = 0; i < teeth; i++) {
          const a = (i / teeth) * Math.PI * 2;
          d.fillRect(
            px + Math.cos(a) * u(r) - u(r * 0.22),
            py + Math.sin(a) * u(r) - u(r * 0.22),
            u(r * 0.44),
            u(r * 0.44)
          );
        }
        d.fillStyle(col, 1);
        d.fillCircle(px, py, u(r));
        d.fillStyle(pal.dark, 1);
        d.fillCircle(px, py, u(r * 0.36));
        d.fillStyle(0xffffff, 0.6);
        d.fillCircle(px - u(r * 0.4), py - u(r * 0.4), u(r * 0.24));
      });
    };
    cog(origin.x - u(13.2), u(23) + by, 3.4, 8);
    cog(origin.x + u(11.6), u(35) + by, 2.8, 7);
  }
}

// The back-mounted wings of the winged Ad Morphs: Dragon Scale, Phoenix, Demon
// and Vampire. They are drawn after the body, its markings and the back gear so
// they rest on top of the frog's back, anchored at the shoulder blades with a
// soft shadow on the back and flanks beneath them. The eyes and head pieces are
// drawn after this pass, so the wings never cover the face. `wing` lifts the
// wings a few degrees from their roots for a flutter pose, or sweeps them back;
// at 0 they lie at rest.
export function drawMorphWings(d, pal, k, at, wing = 0) {
  const gear = pal.gear;
  if (!gear || !gear.length) return;
  const u = (v) => v * k;
  const { body, snout, outlineAt } = at;
  const has = (g) => gear.includes(g);
  if (!has('dragonwings') && !has('flamewings') && !has('batwings')) return;
  const X = (side, lx) => body.x + side * u(lx);
  const Y = (y) => snout(y);
  // A soft drop shadow under a wing, clipped to the frog's back and flanks.
  const wingShadow = (shape, root) => {
    for (const side of [-1, 1]) {
      d.fillStyle(0x000000, 0.07);
      d.fillEllipse(X(side, root[0] + 0.6), Y(root[1] + 3.4), u(5.6), u(14.5));
      const pts = shape.map(([lx, y]) => {
        const sx = root[0] + (lx - root[0]) * 0.78;
        const sy = root[1] + (y - root[1]) * 0.78 + 1.5;
        const px = X(side, sx);
        const py = Y(sy);
        const half = outlineAt(py) * 0.94;
        const dx = Math.max(-half, Math.min(half, px - body.x));
        return { x: body.x + dx, y: py };
      });
      d.fillStyle(0x000000, 0.14);
      d.fillPoints(pts, true);
    }
  };
  // The visible root of a wing on the shoulder blade.
  const rootKnob = (side, root, edge, fill) => {
    const rx = X(side, root[0] + 0.5);
    const ry = Y(root[1] + 0.4);
    d.fillStyle(edge, 1);
    d.fillEllipse(rx, ry, u(3.8), u(5.2));
    d.fillStyle(fill, 1);
    d.fillEllipse(rx, ry - u(0.3), u(2.6), u(3.8));
  };
  // Each wing is drawn with the flutter's few degrees of lift or sweep back,
  // turned around its shoulder-blade root so the root stays anchored on the back.
  const eachSide = (root, draw) => {
    for (const side of [-1, 1]) {
      flapWings(d, X(side, root[0]), Y(root[1]), side, wing, () => draw(side));
    }
  };

  // Small dragon wings with gold rims (#131 Dragon Scale).
  if (has('dragonwings')) {
    const edge = darken(pal.dark || 0xd0a82a, 0.45);
    const root = [9.0, 25.0];
    const shape = [
      [9.0, 25.0], [14.6, 22.2], [20.8, 22.0], [26.6, 24.4], [30.4, 29.4],
      [26.4, 31.2], [27.6, 36.6], [23.2, 36.0], [21.4, 41.4], [17.0, 38.4],
      [13.0, 39.6], [9.2, 34.6], [8.4, 29.8]
    ];
    wingShadow(shape, root);
    eachSide(root, (side) => {
      const Xs = (lx) => X(side, lx);
      const pts = shape.map(([lx, y]) => ({ x: Xs(lx), y: Y(y) }));
      d.fillStyle(pal.eyeAura || 0xffb01a, 0.2);
      d.fillPoints(pts, true);
      d.fillStyle(pal.dark || 0xd0a82a, 0.96);
      d.fillPoints(pts, true);
      d.fillStyle(pal.light, 0.3);
      d.fillPoints(
        [
          { x: Xs(11.0), y: Y(26.2) },
          { x: Xs(19.8), y: Y(23.8) },
          { x: Xs(27.4), y: Y(26.8) },
          { x: Xs(20.4), y: Y(30.0) }
        ],
        true
      );
      d.lineStyle(u(2.2), edge, 1);
      d.strokePoints(pts, true);
      const shoulder = { x: Xs(9.2), y: Y(25.4) };
      const wrist = { x: Xs(23.4), y: Y(23.2) };
      d.lineStyle(u(2.2), edge, 1);
      d.lineBetween(shoulder.x, shoulder.y, wrist.x, wrist.y);
      d.lineBetween(wrist.x, wrist.y, Xs(30.0), Y(29.2));
      d.lineStyle(u(1.2), edge, 0.85);
      for (const [tx, ty] of [[26.6, 31.0], [27.2, 36.4], [21.2, 40.8]]) {
        d.lineBetween(wrist.x, wrist.y, Xs(tx), Y(ty));
      }
      for (const [tx, ty] of [[30.0, 29.4], [27.6, 36.4], [21.4, 41.2]]) {
        d.fillStyle(pal.eyeAura || 0xffb01a, 0.95);
        d.fillCircle(Xs(tx), Y(ty), u(1.0));
      }
    });
    for (const side of [-1, 1]) rootKnob(side, root, edge, pal.body);
  }

  // Phoenix flame wings: layered feathers of fire sweeping out and back (#133 Phoenix).
  if (has('flamewings')) {
    const outer = 0xff5a1e;
    const mid = pal.eyeAura || 0xff8a3c;
    const inner = 0xffe08a;
    const root = [9.0, 25.4];
    const silhouette = [
      [9.0, 25.4], [19.0, 24.8], [27.0, 27.2], [29.4, 31.8], [27.6, 34.4],
      [28.4, 37.4], [23.6, 36.6], [21.4, 41.2], [17.2, 38.6], [13.0, 40.4],
      [9.2, 34.8], [8.4, 30.0]
    ];
    wingShadow(silhouette, root);
    eachSide(root, (side) => {
      const rx = X(side, root[0]);
      const ry = Y(root[1]);
      for (const [deg, len, w, col] of [
        [-2, 17.5, 3.3, mid],
        [12, 20.5, 4.0, outer],
        [27, 22.5, 4.2, mid],
        [44, 21.0, 4.0, outer],
        [62, 18.5, 3.6, mid],
        [80, 14.5, 3.2, outer]
      ]) {
        const a = (deg * Math.PI) / 180;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const rt = { x: rx, y: ry };
        const tip = { x: rx + side * ca * u(len), y: ry + sa * u(len) };
        const mid2 = { x: rx + side * ca * u(len * 0.55) - side * sa * u(w * 0.6), y: ry + sa * u(len * 0.55) + ca * u(w * 0.6) };
        const back = { x: rx + side * ca * u(len * 0.5) + side * sa * u(w * 0.7), y: ry + sa * u(len * 0.5) - ca * u(w * 0.7) };
        d.fillStyle(col, 0.92);
        d.fillPoints([rt, mid2, tip, back], true);
        d.lineStyle(u(1.4), darken(outer, 0.35), 0.85);
        d.strokePoints([rt, mid2, tip, back], true);
        d.lineStyle(u(2.0), inner, 0.85);
        d.lineBetween(rt.x, rt.y, tip.x, tip.y);
      }
    });
    for (const side of [-1, 1]) rootKnob(side, root, darken(outer, 0.35), inner);
  }

  // Bat wings spread wide from the shoulder blades (#141 Demon, #148 Vampire).
  if (has('batwings')) {
    const edge = darken(pal.body || 0x2a0e10, 0.35);
    const root = [9.0, 25.4];
    const shape = [
      [9.0, 25.4], [15.6, 22.4], [23.0, 22.0], [29.6, 24.8], [31.8, 30.0],
      [27.4, 32.2], [29.0, 37.4], [23.8, 36.8], [22.0, 41.8], [17.2, 39.2],
      [13.2, 40.8], [9.2, 35.2], [8.4, 30.2]
    ];
    wingShadow(shape, root);
    eachSide(root, (side) => {
      const Xs = (lx) => X(side, lx);
      const pts = shape.map(([lx, y]) => ({ x: Xs(lx), y: Y(y) }));
      d.fillStyle(pal.eyeAura || pal.eye || 0xff2a2a, 0.18);
      d.fillPoints(pts, true);
      d.fillStyle(pal.dark, 0.96);
      d.fillPoints(pts, true);
      d.fillStyle(pal.light, 0.28);
      d.fillPoints(
        [
          { x: Xs(11.8), y: Y(26.0) },
          { x: Xs(21.2), y: Y(23.6) },
          { x: Xs(28.6), y: Y(26.0) },
          { x: Xs(22.6), y: Y(29.4) }
        ],
        true
      );
      d.lineStyle(u(2.4), edge, 1);
      d.strokePoints(pts, true);
      const shoulder = { x: Xs(9.2), y: Y(25.6) };
      const wrist = { x: Xs(22.8), y: Y(22.8) };
      d.lineStyle(u(2.6), edge, 1);
      d.lineBetween(shoulder.x, shoulder.y, wrist.x, wrist.y);
      d.lineBetween(wrist.x, wrist.y, Xs(31.2), Y(29.8));
      d.lineStyle(u(1.6), edge, 0.9);
      for (const [tx, ty] of [[27.4, 32.0], [28.6, 37.0], [22.0, 41.2], [13.2, 40.2]]) {
        d.lineBetween(wrist.x, wrist.y, Xs(tx), Y(ty));
      }
      d.lineStyle(u(1.1), pal.eye || pal.mark || 0xff2a2a, 0.75);
      d.lineBetween(shoulder.x, shoulder.y - u(0.6), wrist.x, wrist.y - u(0.6));
      d.fillStyle(pal.eye || pal.mark || 0xff5a3c, 0.95);
      d.fillCircle(wrist.x, wrist.y, u(1.15));
      d.fillStyle(0xffffff, 0.85);
      d.fillCircle(wrist.x - u(0.35), wrist.y - u(0.35), u(0.45));
    });
    for (const side of [-1, 1]) rootKnob(side, root, edge, pal.dark || pal.body);
  }
}

// The accessories worn on the frog's back and head, drawn over its body and
// before its eyes. Body pieces are held inside the outline through outlineAt().
export function drawMorphFrontGear(d, pal, k, at, motion = 0) {
  const gear = pal.gear;
  if (!gear || !gear.length) return;
  const u = (v) => v * k;
  const { head, body, by, origin, outlineAt, snout } = at;
  const has = (g) => gear.includes(g);
  const half = (y) => outlineAt(snout(y));
  const withAcc = (kind, rx, ry, strength, fn) => moved(d, rx, ry, accMove(motion, kind, k, strength), fn);

  // A small five-petal blossom, set on the back in the morph's own colours.
  const flower = (fx, fy, r, petalCol, centreCol, edgeCol, petals = 5) => {
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2 - Math.PI / 2;
      const px = fx + Math.cos(a) * u(r * 0.62);
      const py = fy + Math.sin(a) * u(r * 0.62);
      d.fillStyle(petalCol, 1);
      d.fillCircle(px, py, u(r * 0.5));
      d.lineStyle(u(0.6), edgeCol, 0.75);
      d.strokeCircle(px, py, u(r * 0.5));
    }
    d.fillStyle(centreCol, 1);
    d.fillCircle(fx, fy, u(r * 0.34));
  };

  // A small cut gem between and behind the eyes (#021, #022, #025, #026, #030).
  if (has('gemcrest')) {
    const gy = u(19.8) + by;
    const trim = pal.padHi || 0xfff2a8;
    d.fillStyle(darken(pal.dark, 0.4), 1);
    d.fillCircle(head.x, gy, u(2.75));
    d.fillStyle(trim, 1);
    d.fillCircle(head.x, gy, u(2.25));
    d.fillStyle(pal.light, 1);
    d.fillCircle(head.x, gy, u(1.55));
    d.lineStyle(u(0.5), 0xffffff, 0.85);
    d.lineBetween(head.x - u(0.9), gy - u(0.9), head.x + u(0.9), gy + u(0.9));
    d.lineBetween(head.x + u(0.9), gy - u(0.9), head.x - u(0.9), gy + u(0.9));
    d.fillStyle(0xffffff, 0.9);
    d.fillCircle(head.x - u(0.5), gy - u(0.6), u(0.4));
  }

  // Small glowing antennae with round tips above the head (#035, #039).
  if (has('glowantennae')) {
    const glow = pal.eyeAura || pal.eye;
    const edge = darken(pal.dark, 0.4);
    for (const side of [-1, 1]) {
      const ax = head.x + side * u(4.4);
      const ay = u(6) + by;
      const tx = ax + side * u(3.2);
      const ty = ay - u(8.2);
      d.lineStyle(u(2.2), edge, 1);
      d.lineBetween(ax, ay, tx, ty);
      d.fillStyle(edge, 1);
      d.fillCircle(tx, ty, u(2.3));
      d.lineStyle(u(1.2), glow, 1);
      d.lineBetween(ax, ay, tx, ty);
      d.fillStyle(glow, 1);
      d.fillCircle(tx, ty, u(1.75));
      d.fillStyle(0xffffff, 0.85);
      d.fillCircle(tx - u(0.5), ty - u(0.5), u(0.6));
    }
  }

  // A small ice-crystal crown behind the eyes (#050 Blue Ice).
  if (has('icecrown')) {
    const edge = darken(pal.dark, 0.45);
    const bandY = u(18.9) + by;
    const peaks = [[-5.2, 13.6, 2.0], [0, 11.8, 2.4], [5.2, 13.6, 2.0]];
    for (const [dx, peak, w] of peaks) {
      const px = head.x + u(dx);
      d.fillStyle(edge, 1);
      d.fillTriangle(px - u(w), bandY + u(0.4), px + u(w), bandY + u(0.4), px, u(peak) + by);
    }
    for (const [dx, peak, w] of peaks) {
      const px = head.x + u(dx);
      d.fillStyle(pal.light, 1);
      d.fillTriangle(px - u(w * 0.66), bandY, px + u(w * 0.66), bandY, px, u(peak + 1.1) + by);
    }
    d.fillStyle(darken(pal.dark, 0.25), 0.95);
    d.fillRoundedRect(head.x - u(7.2), bandY - u(0.4), u(14.4), u(3.2), u(1.2));
    d.fillStyle(0xdff4ff, 1);
    d.fillRoundedRect(head.x - u(6.6), bandY, u(13.2), u(2.4), u(1));
    d.fillStyle(0xffffff, 0.9);
    d.fillCircle(head.x, bandY + u(1.2), u(0.6));
  }

  // Small metal ear fins behind the eyes (#118 Cyber Hound).
  if (has('earfins')) {
    const edge = darken(pal.body, 0.2);
    for (const side of [-1, 1]) {
      const pts = [
        { x: head.x + side * u(12.6), y: u(9.6) + by },
        { x: head.x + side * u(18.4), y: u(6.6) + by },
        { x: head.x + side * u(16.2), y: u(15.6) + by },
        { x: head.x + side * u(12.4), y: u(16.4) + by }
      ];
      d.fillStyle(0x9aa4b4, 1);
      d.fillPoints(pts, true);
      d.lineStyle(u(1.4), edge, 1);
      d.strokePoints(pts, true);
      d.lineStyle(u(0.8), pal.eye || 0xff8a2f, 0.9);
      d.lineBetween(head.x + side * u(13.4), u(10.4) + by, head.x + side * u(17.2), u(7.8) + by);
    }
  }

  // Two thin reed blades lying along the back (#002 Reed Stripe).
  if (has('reedblades')) {
    for (const [x0, y0, x1, y1] of [[-2.2, 22, -4.0, 39], [2.2, 23, 4.2, 38]]) {
      d.lineStyle(u(2.0), pal.dark, 0.95);
      d.lineBetween(origin.x + u(x0), snout(y0), origin.x + u(x1), snout(y1));
      d.fillStyle(pal.dark, 0.95);
      d.fillCircle(origin.x + u(x1), snout(y1), u(1.0));
      d.lineStyle(u(0.75), pal.light, 0.85);
      d.lineBetween(origin.x + u(x0 + 0.5), snout(y0 + 1), origin.x + u(x1 + 0.5), snout(y1 - 2));
    }
  }

  // Small moss tufts on the rump (#004 Mossback).
  if (has('mosstufts')) {
    const edge = darken(pal.dark, 0.35);
    for (const [dx, y, r] of [[-4.2, 39, 2.2], [0, 41.5, 2.6], [4.4, 39.4, 2.1], [-1.8, 36.5, 1.8]]) {
      const hx = origin.x + u(dx);
      const hy = snout(y);
      d.fillStyle(edge, 0.85);
      d.fillCircle(hx, hy, u(r + 0.7));
      d.fillStyle(pal.dark, 1);
      d.fillCircle(hx, hy, u(r));
      d.fillStyle(pal.light, 0.7);
      d.fillCircle(hx - u(r * 0.3), hy - u(r * 0.3), u(r * 0.4));
    }
  }

  // A cattail-brown saddle band across the back (#005 Cattail).
  if (has('saddle')) {
    const y0 = 31;
    const hw = half(y0) * 0.95;
    d.fillStyle(pal.dark, 0.88);
    d.fillRoundedRect(origin.x - hw, snout(y0) - u(2.6), hw * 2, u(5.2), u(2.2));
    d.lineStyle(u(1), pal.light, 0.75);
    d.lineBetween(origin.x - hw * 0.85, snout(y0) - u(1.6), origin.x + hw * 0.85, snout(y0) - u(1.6));
    d.lineStyle(u(0.8), pal.light, 0.5);
    d.lineBetween(origin.x - hw * 0.85, snout(y0) + u(1.6), origin.x + hw * 0.85, snout(y0) + u(1.6));
  }

  // Brighter dried mud, frost or magma crackle across the back (#007, #047, #055).
  if (has('brightcrackle')) {
    const edge = darken(pal.body, 0.3);
    for (let i = 0; i < 4; i++) {
      const baseY = 23 + i * 4.6;
      const w = half(baseY) * 0.55;
      const pts = [{ x: origin.x - w, y: snout(baseY) }];
      let x = -w;
      let y = baseY;
      for (let j = 0; j < 3; j++) {
        x += w * 0.42;
        y += j % 2 ? 1.3 : -1.1;
        pts.push({ x: origin.x + u(x), y: snout(y) });
      }
      d.lineStyle(u(1.8), edge, 0.65);
      d.strokePoints(pts, false);
      d.lineStyle(u(1.0), pal.light, 0.95);
      d.strokePoints(pts, false);
    }
  }

  // A lily-pad notch motif on the back (#009 Lily Pad).
  if (has('lilypad')) {
    const cxL = origin.x;
    const cyL = snout(32);
    const r = u(4.8);
    d.fillStyle(darken(pal.dark, 0.35), 1);
    d.fillCircle(cxL, cyL, r + u(0.8));
    d.fillStyle(pal.dark, 1);
    d.fillCircle(cxL, cyL, r);
    d.fillStyle(pal.light, 0.55);
    d.fillCircle(cxL, cyL, r * 0.72);
    d.fillStyle(pal.body, 1);
    d.fillTriangle(cxL, cyL, cxL - u(1.0), cyL - r - u(0.6), cxL + u(1.0), cyL - r - u(0.6));
    d.lineStyle(u(0.7), pal.light, 0.75);
    for (const [dx, dy] of [[r * 0.5, -r * 0.35], [-r * 0.45, -r * 0.4], [0, r * 0.5]]) {
      d.lineBetween(cxL, cyL, cxL + dx, cyL + dy);
    }
  }

  // Algae speckles down the back (#008 Pond Algae).
  if (has('speckles')) {
    d.fillStyle(pal.light, 0.8);
    for (let i = 0; i < 12; i++) {
      const y = 24 + ((i * 7.3) % 18);
      const h = half(y) * 0.78;
      d.fillCircle(origin.x + Math.cos(i * 2.4) * h, snout(y), u(0.8 + (i % 3) * 0.25));
    }
    d.fillStyle(darken(pal.dark, 0.2), 0.7);
    for (let i = 0; i < 7; i++) {
      const y = 26 + ((i * 5.1) % 15);
      const h = half(y) * 0.62;
      d.fillCircle(origin.x + Math.sin(i * 1.9) * h, snout(y), u(0.75 + (i % 2) * 0.2));
    }
  }

  // Tiny foam bubbles at the rear flanks, inside the outline (#010 Seafoam).
  if (has('foam')) {
    for (const [dx, y, r] of [[-5.2, 37, 1.15], [-3.4, 41.2, 0.9], [4.8, 36.2, 1.05], [3.6, 40.6, 1.25], [0.6, 43.4, 0.85], [-1.8, 32.8, 0.8]]) {
      const hx = origin.x + u(dx);
      const hy = snout(y);
      d.fillStyle(0xffffff, 0.75);
      d.fillCircle(hx, hy, u(r));
      d.lineStyle(u(0.6), pal.light, 0.9);
      d.strokeCircle(hx, hy, u(r));
      d.fillStyle(pal.light, 0.6);
      d.fillCircle(hx - u(r * 0.3), hy - u(r * 0.3), u(r * 0.32));
    }
  }

  // Rust-flake speckles on the back (#014 Rust).
  if (has('rustflakes')) {
    for (let i = 0; i < 14; i++) {
      const y = 23 + ((i * 6.7) % 19);
      const h = half(y) * 0.78;
      const x = origin.x + Math.sin(i * 2.7 + 0.5) * h;
      const fy = snout(y);
      d.fillStyle(i % 2 ? pal.light : pal.dark, 0.85);
      d.fillTriangle(x - u(1.0), fy + u(0.5), x + u(0.9), fy - u(0.6), x + u(0.4), fy + u(0.9));
    }
  }

  // Glassy facet edges with a lit rim (#017 Obsidian).
  if (has('glassfacet')) {
    const rim = 0x8fa4bc;
    for (const f of [
      [[0, 12], [6.5, 20], [0, 28]],
      [[0, 28], [7.5, 36], [0, 45]],
      [[0, 12], [-6.2, 20], [0, 28]],
      [[0, 28], [-7.2, 36], [0, 45]]
    ]) {
      const pts = f.map(([dx, y]) => ({ x: origin.x + u(dx), y: snout(y) }));
      d.fillStyle(rim, 0.2);
      d.fillPoints(pts, true);
      d.lineStyle(u(1.2), rim, 0.85);
      d.strokePoints(pts, true);
    }
    d.lineStyle(u(0.8), 0xffffff, 0.8);
    d.lineBetween(origin.x, snout(14), origin.x, snout(43));
    d.lineBetween(origin.x, snout(14), origin.x + u(5.4), snout(20));
    d.lineStyle(u(1.4), 0xcfe4ff, 0.85);
    d.lineBetween(origin.x - half(30) * 0.82, snout(30), origin.x - half(40) * 0.82, snout(40));
  }

  // A thin metallic sheen stripe down the spine (#011 Gold Leaf, #016 Chrome).
  if (has('sheen')) {
    const hi = pal.padHi || 0xffffff;
    d.fillStyle(hi, 0.22);
    d.fillEllipse(origin.x, snout(31), u(3.2), u(20));
    d.lineStyle(u(1.1), hi, 0.9);
    d.lineBetween(origin.x, snout(22), origin.x, snout(41));
    d.lineStyle(u(0.6), 0xffffff, 0.85);
    d.lineBetween(origin.x - u(0.6), snout(24), origin.x - u(0.6), snout(36));
  }

  // A bronze shoulder stud on each flank (#020 Bronze Age).
  if (has('studs')) {
    for (const side of [-1, 1]) {
      const y = 25.5;
      const hx = origin.x + side * half(y) * 0.68;
      const hy = snout(y);
      d.fillStyle(darken(pal.dark, 0.35), 1);
      d.fillCircle(hx, hy, u(2.35));
      d.fillStyle(pal.light, 1);
      d.fillCircle(hx, hy, u(1.75));
      d.fillStyle(pal.dark, 1);
      d.fillCircle(hx, hy, u(1.0));
      d.fillStyle(0xffffff, 0.8);
      d.fillCircle(hx - u(0.5), hy - u(0.5), u(0.45));
    }
  }

  // A pastel iridescent flank rim (#027 Opal).
  if (has('opalrim')) {
    const cols = [0xffb8e8, 0xa8ffe0, 0xb8c8ff, 0xfff0a8];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const y0 = 25 + i * 4.2;
        const y1 = y0 + 3.2;
        d.lineStyle(u(1.5), cols[i], 0.8);
        d.lineBetween(
          origin.x + side * half(y0) * 0.88,
          snout(y0),
          origin.x + side * half(y1) * 0.88,
          snout(y1)
        );
      }
    }
  }

  // A silver rim light down the flanks (#028 Onyx).
  if (has('silverrim')) {
    for (const side of [-1, 1]) {
      const pts = [];
      for (let y = 22; y <= 44; y += 3.2) {
        pts.push({ x: origin.x + side * half(y) * 0.86, y: snout(y) });
      }
      d.lineStyle(u(1.7), 0xc8d4e8, 0.9);
      d.strokePoints(pts, false);
      d.lineStyle(u(0.6), 0xffffff, 0.7);
      d.strokePoints(pts, false);
    }
  }

  // A tiny trapped-bubble glint in the amber (#029 Amber).
  if (has('bubbleglint')) {
    const bx = origin.x - u(2.8);
    const by2 = snout(31);
    d.fillStyle(0xfff0b8, 0.55);
    d.fillCircle(bx, by2, u(1.7));
    d.lineStyle(u(0.7), 0x9a6a10, 0.85);
    d.strokeCircle(bx, by2, u(1.7));
    d.fillStyle(0xffffff, 0.9);
    d.fillCircle(bx - u(0.55), by2 - u(0.55), u(0.5));
  }

  // Small lightning-bolt marks on the flanks (#036, #037).
  if (has('bolts')) {
    const col = pal.eye || 0xffffff;
    const edge = darken(pal.body, 0.35);
    for (const side of [-1, 1]) {
      const bx = origin.x + side * half(30) * 0.62;
      const by0 = snout(26);
      const pts = [
        { x: bx + u(1.6), y: by0 },
        { x: bx - u(1.0), y: by0 + u(3.4) },
        { x: bx + u(0.9), y: by0 + u(3.6) },
        { x: bx - u(1.6), y: by0 + u(7.4) }
      ];
      d.lineStyle(u(2.2), edge, 0.8);
      d.strokePoints(pts, false);
      d.lineStyle(u(1.1), col, 0.95);
      d.strokePoints(pts, false);
    }
  }

  // Coral-branch speckles on the back (#062 Coral reef).
  if (has('coral')) {
    const coral = (x, y, s) => {
      d.lineStyle(u(1.3), pal.light, 0.95);
      d.lineBetween(x, y, x, y - u(s));
      d.lineBetween(x, y - u(s * 0.5), x - u(s * 0.55), y - u(s));
      d.lineBetween(x, y - u(s * 0.62), x + u(s * 0.55), y - u(s * 1.05));
      d.fillStyle(pal.light, 0.9);
      d.fillCircle(x, y - u(s), u(0.65));
      d.fillCircle(x - u(s * 0.55), y - u(s), u(0.6));
      d.fillCircle(x + u(s * 0.55), y - u(s * 1.05), u(0.6));
    };
    coral(origin.x - half(33) * 0.45, snout(37), 4.4);
    coral(origin.x + half(31) * 0.5, snout(35), 4.0);
    coral(origin.x + u(1), snout(41), 3.2);
    d.fillStyle(pal.dark, 0.7);
    for (const [dx, y] of [[-2.4, 29], [3.0, 27], [-0.6, 34]]) {
      d.fillCircle(origin.x + u(dx), snout(y), u(0.9));
    }
  }

  // A small blossom on the back (#063 Orchid, #066 Strawberry).
  if (has('blossom')) {
    flower(origin.x, snout(31), 3.2, pal.light, pal.eye, darken(pal.dark, 0.3));
  }

  // A small lily blossom behind the shoulder (#070 River Frog).
  if (has('lilyblossom')) {
    flower(origin.x - half(26) * 0.35, snout(26), 3.4, pal.light, pal.eye, darken(pal.dark, 0.25), 6);
  }

  // Strong bands trimmed with a bright outline (#065 Poison Dart).
  if (has('bandrim')) {
    const rim = pal.dark;
    for (const dy of [-10, -3, 4, 11]) {
      const yy = body.y + u(dy);
      const w = Math.max(u(1.4), outlineAt(body.y + u(dy) + by) * 0.92 - u(2.4));
      d.lineStyle(u(1.0), rim, 0.85);
      d.lineBetween(origin.x - w, yy - u(1.85), origin.x + w, yy - u(1.85));
      d.lineBetween(origin.x - w, yy + u(1.85), origin.x + w, yy + u(1.85));
    }
  }

  // Feather-colour flank bars: green, yellow and red (#068 Parrot).
  if (has('featherbars')) {
    const cols = [0x1ac07a, 0xffd020, 0xff5a3c];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const y = 26.5 + i * 4.6;
        const bx = origin.x + side * half(y) * 0.66;
        const by0 = snout(y);
        d.lineStyle(u(1.8), cols[i], 0.95);
        d.lineBetween(bx - side * u(0.8), by0 - u(1.7), bx + side * u(1.0), by0 + u(1.9));
      }
    }
  }

  // Sprinkle speckles across the back (#071–#080 Candy & Pastel).
  if (has('sprinkles')) {
    const cols = [pal.dark, pal.light, pal.eye, pal.pads || 0xfff6fb];
    for (let i = 0; i < 14; i++) {
      const y = 23 + ((i * 5.3) % 19);
      const h = half(y) * 0.78;
      const px = origin.x + Math.sin(i * 2.3 + 0.7) * h;
      const py = snout(y);
      const a = i * 1.7;
      d.lineStyle(u(1.5), cols[i % cols.length], 0.9);
      d.lineBetween(px - Math.cos(a) * u(1.1), py - Math.sin(a) * u(1.1), px + Math.cos(a) * u(1.1), py + Math.sin(a) * u(1.1));
    }
  }

  // Two cherries with stems on the back (#072 Cherry red).
  if (has('cherries')) {
    const leafCol = 0x4a9a3a;
    d.lineStyle(u(1.1), darken(leafCol, 0.35), 1);
    d.strokePoints(
      [{ x: origin.x - u(2.5), y: snout(32) }, { x: origin.x - u(1.4), y: snout(27.6) }, { x: origin.x, y: snout(24.4) }],
      false
    );
    d.strokePoints(
      [{ x: origin.x + u(2.5), y: snout(32) }, { x: origin.x + u(1.3), y: snout(27.8) }, { x: origin.x, y: snout(24.4) }],
      false
    );
    for (const side of [-1, 1]) {
      const bx = origin.x + side * u(2.6);
      const by2 = snout(33.4);
      d.fillStyle(darken(0x9c1020, 0.2), 1);
      d.fillCircle(bx, by2, u(2.65));
      d.fillStyle(0xff2a4a, 1);
      d.fillCircle(bx, by2, u(2.2));
      d.fillStyle(0xffc0c8, 0.85);
      d.fillCircle(bx - u(0.7), by2 - u(0.8), u(0.55));
    }
    d.fillStyle(leafCol, 1);
    d.fillEllipse(origin.x + u(2.6), snout(24.6), u(3.4), u(1.7));
  }

  // Fluffy cloud puffs on the flanks, inside the outline (#075 Cotton Candy).
  if (has('cloudpuffs')) {
    for (const side of [-1, 1]) {
      for (const [y, f, r] of [[28, 0.62, 2.4], [32.6, 0.72, 2.8], [37.4, 0.58, 2.3]]) {
        const px = origin.x + side * half(y) * f;
        const py = snout(y);
        d.fillStyle(darken(pal.dark, 0.25), 0.55);
        d.fillCircle(px, py, u(r + 0.6));
        d.fillStyle(pal.light, 0.96);
        d.fillCircle(px, py, u(r));
        d.fillStyle(0xffffff, 0.85);
        d.fillCircle(px - u(r * 0.3), py - u(r * 0.32), u(r * 0.42));
      }
    }
  }

  // A swirl of peppermint across the back (#076 Peppermint).
  if (has('swirl')) {
    const pts = [];
    for (let i = 0; i <= 22; i++) {
      const t = i / 22;
      const a = t * Math.PI * 4.2;
      const r = u(0.6 + t * 4.2);
      pts.push({ x: origin.x + Math.cos(a) * r, y: snout(31) + Math.sin(a) * r });
    }
    d.lineStyle(u(1.5), pal.mark || pal.dark, 0.9);
    d.strokePoints(pts, false);
  }

  // A soft pastel bow on the back behind the shoulders (#078 Marshmallow).
  if (has('bow')) {
    const bx = origin.x;
    const by2 = snout(26.5);
    const edge = darken(pal.eye, 0.35);
    for (const side of [-1, 1]) {
      const pts = [
        { x: bx, y: by2 },
        { x: bx + side * u(4.6), y: by2 - u(2.6) },
        { x: bx + side * u(4.9), y: by2 + u(2.2) }
      ];
      d.fillStyle(pal.eye, 1);
      d.fillPoints(pts, true);
      d.lineStyle(u(0.9), edge, 0.75);
      d.strokePoints(pts, true);
      d.fillStyle(0xffffff, 0.45);
      d.fillCircle(bx + side * u(2.8), by2 - u(0.4), u(0.7));
    }
    d.fillStyle(pal.light, 1);
    d.fillCircle(bx, by2, u(1.45));
    d.lineStyle(u(0.8), edge, 0.7);
    d.strokeCircle(bx, by2, u(1.45));
    d.lineStyle(u(1.3), pal.dark, 0.75);
    d.lineBetween(bx - u(1.1), by2 + u(1.2), bx - u(2.0), by2 + u(3.6));
    d.lineBetween(bx + u(1.1), by2 + u(1.2), bx + u(2.0), by2 + u(3.6));
  }

  // A retro grid across the back (#102 Sunset Grid).
  if (has('grid')) {
    const col = pal.eye || 0xffdf6a;
    for (let i = 0; i < 4; i++) {
      const y = 25 + i * 5.2;
      const w = half(y) * 0.86;
      d.lineStyle(u(0.9), col, 0.7);
      d.lineBetween(origin.x - w, snout(y), origin.x + w, snout(y));
    }
    for (const t of [-0.62, -0.24, 0.24, 0.62]) {
      d.lineStyle(u(0.8), col, 0.55);
      d.lineBetween(
        origin.x + half(22) * 0.86 * t,
        snout(22),
        origin.x + half(43) * 0.86 * t * 1.45,
        snout(43)
      );
    }
  }

  // Slight colour-fringe edges inside the flanks (#103 VHS).
  if (has('fringe')) {
    for (const side of [-1, 1]) {
      for (const [col, off] of [[0x4ad8ff, 0.9], [0xff3a6a, 0.8]]) {
        const pts = [];
        for (let y = 24; y <= 42; y += 4) {
          pts.push({ x: origin.x + side * (half(y) * off - u(0.6)), y: snout(y) });
        }
        d.lineStyle(u(1.1), col, 0.65);
        d.strokePoints(pts, false);
      }
    }
  }

  // Tiny pixel hearts on the flanks (#104 Arcade).
  if (has('pixelhearts')) {
    const heart = (hx, hy, pix) => {
      d.fillStyle(pal.dark, 0.95);
      for (const [sx, sy] of [[-1, -1], [1, -1], [-2, 0], [0, 0], [2, 0], [-1, 1], [1, 1], [0, 2]]) {
        d.fillRect(hx + u(sx * pix), hy + u(sy * pix), u(pix * 0.95), u(pix * 0.95));
      }
    };
    heart(origin.x - u(4.2), snout(27), 0.8);
    heart(origin.x + u(4.4), snout(34.5), 0.8);
    heart(origin.x - u(2.4), snout(37.4), 0.6);
  }

  // Two small cassette reels on the back (#105 Cassette).
  if (has('reels')) {
    for (const side of [-1, 1]) {
      const bx = origin.x + side * u(4.2);
      const by2 = snout(31);
      d.fillStyle(darken(pal.dark, 0.35), 1);
      d.fillCircle(bx, by2, u(3.5));
      d.fillStyle(pal.dark, 1);
      d.fillCircle(bx, by2, u(2.7));
      d.fillStyle(pal.light, 1);
      d.fillCircle(bx, by2, u(1.25));
      d.fillStyle(darken(pal.dark, 0.3), 1);
      d.fillCircle(bx, by2, u(0.5));
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        d.lineStyle(u(0.7), pal.light, 0.8);
        d.lineBetween(
          bx + Math.cos(a) * u(1.4),
          by2 + Math.sin(a) * u(1.4),
          bx + Math.cos(a) * u(2.3),
          by2 + Math.sin(a) * u(2.3)
        );
      }
    }
  }

  // Concentric groove rings on the back (#108 Vinyl).
  if (has('grooves')) {
    for (const r of [3.0, 5.0, 7.0]) {
      d.lineStyle(u(0.85), pal.dark, 0.5);
      d.strokeEllipse(origin.x, snout(31), u(r * 2), u(r * 1.8));
    }
    d.fillStyle(pal.eye || 0xff3a8a, 0.95);
    d.fillCircle(origin.x, snout(31), u(1.5));
    d.fillStyle(0xffffff, 0.7);
    d.fillCircle(origin.x - u(0.4), snout(31) - u(0.4), u(0.45));
  }

  // Blocky pixel-stepped accents on the back (#110 Pixel).
  if (has('pixelsteps')) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const y = 25 + i * 4.6;
        const px = origin.x + side * (half(y) * 0.82 - u(i % 2 ? 0.6 : 0));
        const py = snout(y);
        d.fillStyle(pal.dark, 0.85);
        d.fillRect(px - u(1.2), py - u(1.2), u(2.4), u(2.4));
        d.fillStyle(pal.light, 0.65);
        d.fillRect(px - u(0.55), py - u(0.55), u(1.1), u(1.1));
      }
    }
  }

  // Circuit-trace lines along the spine and flanks (#111–#120 Cyber & Circuit).
  if (has('circuittraces')) {
    const line = pal.dark;
    const node = pal.padHi || 0xffffff;
    d.lineStyle(u(1.0), line, 0.75);
    d.lineBetween(origin.x, snout(22), origin.x, snout(43));
    for (const side of [-1, 1]) {
      const bx = origin.x + side * half(30) * 0.58;
      d.lineBetween(bx, snout(25), bx, snout(29.5));
      d.lineBetween(bx, snout(29.5), bx + side * half(31) * 0.16, snout(32));
      d.lineBetween(bx + side * half(31) * 0.16, snout(32), bx + side * half(36) * 0.1, snout(38));
      d.fillStyle(node, 0.9);
      d.fillCircle(bx, snout(25), u(1.05));
      d.fillCircle(bx + side * half(36) * 0.1, snout(38), u(1.05));
      d.fillCircle(bx, snout(29.5), u(0.7));
    }
    d.fillStyle(node, 0.9);
    d.fillCircle(origin.x, snout(22), u(1.1));
    d.fillCircle(origin.x, snout(43), u(1.1));
  }

  // Scan-line stripes and a cyan rim (#112 Hologram).
  if (has('scanlines')) {
    for (let y = 22; y <= 42; y += 3.2) {
      const w = half(y) * 0.84;
      d.lineStyle(u(1.1), 0x6ae0ff, 0.42);
      d.lineBetween(origin.x - w, snout(y), origin.x + w, snout(y));
    }
    for (const side of [-1, 1]) {
      const pts = [];
      for (let y = 21; y <= 44; y += 4) {
        pts.push({ x: origin.x + side * half(y) * 0.9, y: snout(y) });
      }
      d.lineStyle(u(1.6), 0x8af0ff, 0.8);
      d.strokePoints(pts, false);
    }
  }

  // Small shoulder plates on the body (#115 Mecha).
  if (has('shoulderplates')) {
    for (const side of [-1, 1]) {
      const px = origin.x + side * half(24) * 0.52;
      const py = snout(24.2);
      d.fillStyle(darken(pal.dark || 0xff5a1a, 0.25), 1);
      d.fillRoundedRect(px - u(3.1), py - u(2.4), u(6.2), u(4.8), u(1.4));
      d.fillStyle(pal.light, 1);
      d.fillRoundedRect(px - u(2.5), py - u(1.8), u(5), u(3.6), u(1.1));
      d.fillStyle(pal.dark, 1);
      d.fillCircle(px - u(1.1), py, u(0.6));
      d.fillCircle(px + u(1.1), py, u(0.6));
    }
  }

  // Offset colour blocks on the flanks (#117 Glitch).
  if (has('glitchblocks')) {
    const cols = [0xff2f6a, 0x4ad8ff, 0xffffff];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const y = 26 + i * 5;
        const w = u(2.6);
        const px = origin.x + side * half(y) * 0.52 - (side > 0 ? 0 : w);
        const py = snout(y) - u(0.9);
        d.fillStyle(cols[i], 0.8);
        d.fillRect(px, py, w * (i % 2 ? 1.5 : 1), u(1.8));
      }
    }
  }

  // Small node lights on the back (#119 Mainframe).
  if (has('nodelights')) {
    const glow = pal.dark;
    for (const [dx, y, r] of [[0, 23.4, 1.4], [-3.6, 30, 1.1], [3.8, 33.6, 1.1], [0, 39.6, 1.3]]) {
      const px = origin.x + u(dx);
      const py = snout(y);
      d.fillStyle(glow, 0.28);
      d.fillCircle(px, py, u(r * 2.1));
      d.fillStyle(glow, 1);
      d.fillCircle(px, py, u(r));
      d.fillStyle(0xffffff, 0.9);
      d.fillCircle(px - u(r * 0.25), py - u(r * 0.25), u(r * 0.42));
    }
  }

  // A glowing wire outline just inside the body's edge (#120 Neon Wireframe).
  if (has('wireoutline')) {
    const col = pal.dark;
    const pts = [];
    for (let y = 12; y <= 50; y += 1.5) {
      pts.push({ x: origin.x + half(y) * 0.93, y: snout(y) });
    }
    for (let y = 50; y >= 12; y -= 1.5) {
      pts.push({ x: origin.x - half(y) * 0.93, y: snout(y) });
    }
    d.lineStyle(u(3), col, 0.18);
    d.strokePoints(pts, true);
    d.lineStyle(u(1.2), col, 0.85);
    d.strokePoints(pts, true);
  }

  // Leaf-vein flank lines (#121–#130 Nature & Botanical).
  if (has('leafveins')) {
    const col = contrast(pal, pal.body);
    for (const side of [-1, 1]) {
      const pts = [];
      for (let y = 23; y <= 42; y += 3.8) {
        pts.push({ x: origin.x + side * half(y) * 0.6, y: snout(y) });
      }
      d.lineStyle(u(0.9), col, 0.55);
      d.strokePoints(pts, false);
      for (let y = 25; y <= 40; y += 3.8) {
        d.lineStyle(u(0.7), col, 0.45);
        d.lineBetween(
          origin.x + side * half(y) * 0.6,
          snout(y),
          origin.x + side * half(y - 1.8) * 0.86,
          snout(y - 1.8)
        );
      }
    }
  }

  // A lotus petal collar behind the shoulders (#121 Lotus).
  if (has('petalcollar')) {
    const edge = darken(pal.eye, 0.25);
    for (let i = 0; i < 5; i++) {
      const px = origin.x + u((i - 2) * 3.1);
      const py = snout(i === 2 ? 24 : 25);
      d.fillStyle(pal.light, 0.98);
      d.fillEllipse(px, py, u(4.6), u(7.2));
      d.lineStyle(u(0.8), edge, 0.7);
      d.strokeEllipse(px, py, u(4.6), u(7.2));
      d.fillStyle(0xffffff, 0.5);
      d.fillCircle(px, py - u(1.6), u(0.7));
    }
  }

  // Ivy leaves along the flanks (#122 Poison Ivy).
  if (has('ivyleaves')) {
    const edge = darken(pal.body, 0.25);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const y = 27 + i * 5.2;
        const px = origin.x + side * half(y) * 0.62;
        const py = snout(y);
        const pts = [
          { x: px, y: py - u(2.2) },
          { x: px + u(2.1), y: py - u(0.2) },
          { x: px, y: py + u(2.2) },
          { x: px - u(2.1), y: py - u(0.2) }
        ];
        d.fillStyle(pal.dark, 0.95);
        d.fillPoints(pts, true);
        d.lineStyle(u(0.8), edge, 0.8);
        d.strokePoints(pts, true);
        d.lineStyle(u(0.5), 0xffffff, 0.45);
        d.lineBetween(px, py - u(1.6), px, py + u(1.6));
      }
    }
  }

  // Small mushroom caps on the back (#124 Fungal).
  if (has('mushrooms')) {
    const edge = darken(pal.body, 0.35);
    for (const [dx, y, r] of [[-3.8, 33, 2.3], [2.6, 28.5, 1.9], [3.4, 37, 2.0]]) {
      const px = origin.x + u(dx);
      const py = snout(y);
      d.fillStyle(pal.light, 0.95);
      d.fillRoundedRect(px - u(0.8), py, u(1.6), u(2.8), u(0.6));
      d.fillStyle(edge, 1);
      d.fillEllipse(px, py, u(r * 2 + 1.0), u(r * 1.5 + 0.9));
      d.fillStyle(pal.dark, 1);
      d.fillEllipse(px, py - u(0.2), u(r * 2), u(r * 1.4));
      d.fillStyle(0xffffff, 0.85);
      d.fillCircle(px - u(r * 0.4), py - u(r * 0.35), u(0.55));
      d.fillCircle(px + u(r * 0.45), py - u(r * 0.1), u(0.45));
    }
  }

  // Small trap shapes on the rear flanks (#125 Venus Flytrap).
  if (has('traps')) {
    const edge = darken(pal.body, 0.25);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        const y = 34.5 + i * 6;
        const px = origin.x + side * half(y) * 0.58;
        const py = snout(y);
        d.fillStyle(pal.dark, 1);
        d.fillTriangle(px - u(2.5), py - u(1.9), px + u(2.5), py - u(1.9), px, py + u(1.5));
        d.fillStyle(pal.light, 0.95);
        d.fillTriangle(px - u(1.5), py - u(1.1), px + u(1.5), py - u(1.1), px, py + u(0.7));
        d.lineStyle(u(0.7), edge, 0.85);
        for (let j = -2; j <= 2; j++) {
          d.lineBetween(px + u(j * 0.7), py - u(1.7), px + u(j * 0.7), py - u(0.7));
        }
      }
    }
  }

  // Scattered autumn leaves on the back (#127 Autumn Leaf).
  if (has('autumnleaves')) {
    const leaf = (px, py, ang, s, col) => {
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const P = (lx, ly) => ({ x: px + ca * u(lx) - sa * u(ly), y: py + sa * u(lx) + ca * u(ly) });
      const a = P(-s, 0);
      const b = P(0, -s * 0.62);
      const c = P(s, 0);
      const d2 = P(0, s * 0.62);
      d.fillStyle(col, 0.95);
      d.fillPoints([a, b, c, d2], true);
      d.lineStyle(u(0.55), darken(col, 0.4), 0.8);
      d.lineBetween(a.x, a.y, c.x, c.y);
      const st = P(s * 1.25, 0);
      d.lineBetween(c.x, c.y, st.x, st.y);
    };
    leaf(origin.x - u(3.8), snout(27.5), 0.5, 2.1, pal.dark);
    leaf(origin.x + u(3.4), snout(30.4), -0.7, 2.2, pal.light);
    leaf(origin.x - u(2.0), snout(35.8), 1.2, 2.0, pal.eye);
    leaf(origin.x + u(3.0), snout(39.2), 0.2, 1.8, pal.dark);
    leaf(origin.x - u(4.4), snout(41.2), -0.4, 1.7, pal.light);
  }

  // Sakura blossoms on the back and flanks (#128 Sakura).
  if (has('sakurablossoms')) {
    flower(origin.x - u(3.6), snout(27.2), 2.6, pal.light, 0xa05a8a, 0xff9ac0);
    flower(origin.x + u(4.0), snout(31.4), 2.9, pal.light, 0xa05a8a, 0xff9ac0);
    flower(origin.x - u(1.8), snout(37.4), 2.4, pal.light, 0xa05a8a, 0xff9ac0);
    flower(origin.x + u(3.2), snout(41.2), 2.0, pal.light, 0xa05a8a, 0xff9ac0);
  }

  // A tiny stone torii with moss on the back (#130 Moss Temple).
  if (has('torii')) {
    const stone = 0x8a8a6a;
    const darkS = darken(stone, 0.4);
    const tx = origin.x;
    const ty = snout(29);
    d.fillStyle(darkS, 1);
    d.fillRect(tx - u(4.4), ty - u(0.9), u(8.8), u(1.7));
    d.fillStyle(stone, 1);
    d.fillRect(tx - u(4.0), ty - u(0.6), u(8.0), u(1.1));
    d.fillStyle(darkS, 1);
    d.fillRect(tx - u(5.0), ty + u(1.9), u(10), u(1.5));
    d.fillStyle(stone, 1);
    d.fillRect(tx - u(4.6), ty + u(2.1), u(9.2), u(1.0));
    d.fillStyle(darkS, 1);
    d.fillRect(tx - u(2.9), ty, u(1.8), u(6.4));
    d.fillRect(tx + u(1.1), ty, u(1.8), u(6.4));
    d.fillStyle(stone, 1);
    d.fillRect(tx - u(2.6), ty, u(1.2), u(5.8));
    d.fillRect(tx + u(1.4), ty, u(1.2), u(5.8));
    d.fillStyle(0x8ac06a, 0.85);
    d.fillCircle(tx - u(3.6), ty + u(2.4), u(0.8));
    d.fillCircle(tx + u(3.4), ty + u(0.2), u(0.7));
    d.fillCircle(tx - u(1.6), ty + u(5.6), u(0.65));
  }

  // Frost speckles on the rump (#041–#050 Frost & Ice).
  if (has('frostspeckles')) {
    for (let i = 0; i < 9; i++) {
      const y = 34 + ((i * 4.3) % 11);
      const h = half(y) * 0.74;
      const px = origin.x + Math.cos(i * 2.1 + 0.4) * h;
      const py = snout(y);
      const r = u(0.8 + (i % 3) * 0.25);
      d.fillStyle(0xffffff, 0.85);
      d.fillCircle(px, py, r * 0.7);
      d.lineStyle(u(0.6), pal.light, 0.9);
      for (let j = 0; j < 4; j++) {
        const a = (j / 4) * Math.PI;
        d.lineBetween(px - Math.cos(a) * r, py - Math.sin(a) * r, px + Math.cos(a) * r, py + Math.sin(a) * r);
      }
    }
  }

  // Glowing green runes in the deity's own light (#150 Swamp Deity).
  if (has('runes')) {
    const glow = 0x8affc0;
    const core = 0xd8ffe8;
    const glyph = (px, py, s, kind) => {
      d.lineStyle(u(2.8), glow, 0.22);
      d.lineStyle(u(1.3), glow, 0.95);
      const seg = (ax, ay, bx, by) => {
        d.lineStyle(u(2.8), glow, 0.2);
        d.lineBetween(px + u(ax * s), py + u(ay * s), px + u(bx * s), py + u(by * s));
        d.lineStyle(u(1.2), core, 0.95);
        d.lineBetween(px + u(ax * s), py + u(ay * s), px + u(bx * s), py + u(by * s));
      };
      if (kind === 0) {
        seg(0, -1, 0, 1);
        seg(0, -0.2, 0.9, -0.9);
        seg(0, 0.3, -0.85, 0.9);
      } else if (kind === 1) {
        seg(-0.8, -1, 0.8, -1);
        seg(0, -1, -0.6, 0.6);
        seg(-0.6, 0.6, 0.7, 1);
      } else if (kind === 2) {
        seg(-0.9, 0.8, 0, -1);
        seg(0, -1, 0.9, 0.8);
        seg(-0.5, 0.2, 0.5, 0.2);
      } else {
        seg(0, -1, 0, 1);
        seg(-0.8, -0.4, 0.8, -0.4);
        seg(-0.7, 0.5, 0.7, 0.5);
      }
    };
    const spots = [
      [0, 25.5, 1.45, 0],
      [-0.3, 32.4, 1.25, 1],
      [0.2, 38.8, 1.3, 2],
      [0, 44.4, 1.05, 3],
      [-0.62, 28.8, 1.0, 2],
      [0.62, 35.6, 1.0, 0]
    ];
    for (const [fx, y, s, kind] of spots) {
      const px = origin.x + fx * half(y) * 1.0;
      const py = snout(y);
      glyph(px, py, s, kind);
    }
  }

  // A cluster of nightshade berries and leaves on the back (#087 Nightshade).
  if (has('nightshade')) {
    const leaf = 0x3a6a3a;
    const edge = darken(leaf, 0.35);
    for (const side of [-1, 1]) {
      const lx = origin.x + side * u(3.6);
      const ly = snout(28.4);
      d.fillStyle(leaf, 0.95);
      d.fillEllipse(lx, ly, u(5.0), u(2.4));
      d.lineStyle(u(0.7), edge, 0.85);
      d.strokeEllipse(lx, ly, u(5.0), u(2.4));
    }
    d.lineStyle(u(1.0), edge, 0.9);
    d.lineBetween(origin.x, snout(29.6), origin.x, snout(35.2));
    for (const [dx, y, r] of [[-1.8, 31.2, 1.6], [1.8, 32.2, 1.5], [0, 35.0, 1.75]]) {
      const bx = origin.x + u(dx);
      const by2 = snout(y);
      d.fillStyle(darken(pal.dark, 0.25), 1);
      d.fillCircle(bx, by2, u(r + 0.65));
      d.fillStyle(0x5a2a8a, 1);
      d.fillCircle(bx, by2, u(r));
      d.fillStyle(0xc8a0ff, 0.85);
      d.fillCircle(bx - u(r * 0.32), by2 - u(r * 0.34), u(r * 0.36));
    }
  }

  // Soft owl ear tufts and a feather collar (#088 Owl).
  if (has('owltufts')) {
    const edge = darken(pal.body || 0x6a5a4a, 0.4);
    for (const side of [-1, 1]) {
      const pts = [
        { x: head.x + side * u(6.6), y: u(4.2) + by },
        { x: head.x + side * u(12.8), y: u(1.2) + by },
        { x: head.x + side * u(12.6), y: u(8.6) + by },
        { x: head.x + side * u(8.4), y: u(7.4) + by }
      ];
      d.fillStyle(edge, 1);
      d.fillPoints(pts, true);
      d.fillStyle(pal.dark, 1);
      d.fillPoints(
        [
          { x: head.x + side * u(7.4), y: u(4.8) + by },
          { x: head.x + side * u(11.6), y: u(2.6) + by },
          { x: head.x + side * u(11.6), y: u(7.4) + by }
        ],
        true
      );
      d.fillStyle(pal.light, 0.85);
      d.fillCircle(head.x + side * u(10.2), u(4.6) + by, u(0.8));
    }
    for (const [y, w] of [[25.5, 0.8], [29.5, 0.72], [33.5, 0.62]]) {
      const hw = half(y) * w;
      const py = snout(y);
      d.lineStyle(u(1.9), pal.light, 0.55);
      d.strokePoints(
        [
          { x: origin.x - hw, y: py - u(1.2) },
          { x: origin.x, y: py + u(2.4) },
          { x: origin.x + hw, y: py - u(1.2) }
        ],
        false
      );
      d.lineStyle(u(0.8), pal.dark, 0.7);
      d.strokePoints(
        [
          { x: origin.x - hw, y: py - u(1.2) + u(1.5) },
          { x: origin.x, y: py + u(2.4) + u(1.5) },
          { x: origin.x + hw, y: py - u(1.2) + u(1.5) }
        ],
        false
      );
    }
  }

  // Two short curled koi barbels beside the mouth (#132 Koi).
  if (has('koibarbels')) {
    const edge = darken(pal.dark || 0xff5a2a, 0.3);
    for (const side of [-1, 1]) {
      const pts = [];
      for (let i = 0; i <= 6; i++) {
        const t = i / 6;
        pts.push({
          x: head.x + side * u(4.2 + t * 2.2 - t * t * 1.1),
          y: snout(7.6 + t * 3.4 - t * t * 1.8) + u(Math.sin(t * Math.PI) * 0.8)
        });
      }
      withAcc('ruffle', head.x + side * u(4.2), snout(7.6), 0.9, () => {
        d.lineStyle(u(1.8), edge, 1);
        d.strokePoints(pts, false);
        d.fillStyle(edge, 1);
        d.fillCircle(pts[6].x, pts[6].y, u(0.9));
        d.lineStyle(u(0.9), pal.light, 0.95);
        d.strokePoints(pts, false);
        d.fillStyle(pal.light, 0.95);
        d.fillCircle(pts[6].x, pts[6].y, u(0.5));
      });
    }
  }

  // A small fin ridge down a leviathan's spine (#138 Leviathan).
  if (has('seacrest')) {
    const edge = darken(pal.dark || 0x7ad0ff, 0.5);
    for (const [y, w, h] of [[25.5, 2.3, 3.4], [31.0, 2.6, 4.0], [36.8, 2.3, 3.5], [42.0, 1.8, 2.8]]) {
      const py = snout(y);
      withAcc('ruffle', origin.x, py + u(0.8), 0.9, () => {
        d.fillStyle(edge, 0.95);
        d.fillTriangle(origin.x - u(w), py + u(0.8), origin.x + u(w), py + u(0.8), origin.x, py - u(h));
        d.fillStyle(pal.light, 0.95);
        d.fillTriangle(
          origin.x - u(w * 0.6),
          py + u(0.4),
          origin.x + u(w * 0.6),
          py + u(0.4),
          origin.x,
          py - u(h * 0.72)
        );
        d.lineStyle(u(0.7), 0xffffff, 0.65);
        d.lineBetween(origin.x, py + u(0.2), origin.x, py - u(h * 0.66));
      });
    }
  }

  // A small gold circlet with a pair of plumes behind the eyes (#149 Moth King).
  if (has('mothcirclet')) {
    const gold = pal.pads || 0xffe08a;
    const trim = darken(gold, 0.45);
    const bandY = u(19.4) + by;
    for (const side of [-1, 1]) {
      const bx = head.x + side * u(4.6);
      const pts = [
        { x: bx, y: bandY - u(0.4) },
        { x: bx + side * u(3.0), y: u(11.8) + by },
        { x: bx + side * u(1.0), y: bandY - u(1.2) }
      ];
      d.fillStyle(trim, 1);
      d.fillPoints(pts, true);
      d.fillStyle(pal.light, 1);
      d.fillPoints(
        [
          { x: bx, y: bandY - u(0.8) },
          { x: bx + side * u(2.2), y: u(13.2) + by },
          { x: bx + side * u(0.7), y: bandY - u(1.6) }
        ],
        true
      );
    }
    d.fillStyle(trim, 1);
    d.fillRoundedRect(head.x - u(8.0), bandY - u(0.5), u(16.0), u(3.8), u(1.6));
    d.fillStyle(gold, 1);
    d.fillRoundedRect(head.x - u(7.4), bandY, u(14.8), u(2.8), u(1.2));
    d.fillStyle(pal.eye || 0xffe08a, 1);
    d.fillCircle(head.x, bandY + u(1.4), u(1.0));
    d.fillStyle(0xffffff, 0.85);
    d.fillCircle(head.x - u(0.3), bandY + u(1.1), u(0.36));
  }
}
