// The family accessories of the Ad Morphs: the small signature details of the
// Tier A families (Marsh Classics, Metal & Ore, Tropical & Dart) and the Tier B
// families (Gemstones, Neon, Frost & Ice, Fire & Ember, Candy & Pastel, Retro &
// Vapor, Cyber & Circuit, Nature & Botanical). Each morph names its own pieces
// in its palette's `gear` list, so a piece is worn only by the morph that asks
// for it.
//
// Pieces that spread behind the frog are drawn before its limbs and body; pieces
// on its back are drawn over the body and cut to its outline through outlineAt(),
// and head pieces are drawn before the eyes so the eyes always sit on top.
// Nothing here touches a skin, a rival or a boss: they carry no gear at all.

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

// The accessories worn behind the frog, drawn before its limbs and body so they
// spread out past its silhouette.
export function drawMorphBackGear(d, pal, k, at) {
  const gear = pal.gear;
  if (!gear || !gear.length) return;
  const u = (v) => v * k;
  const { body, by, origin, outlineAt, snout } = at;
  const has = (g) => gear.includes(g);
  const half = (y) => outlineAt(snout(y));

  // A soft warm body aura (#060 Inferno).
  if (has('warmaura')) {
    const aura = pal.eyeAura || pal.eye;
    d.fillStyle(aura, 0.14);
    d.fillEllipse(body.x, u(30) + by, u(54), u(64));
  }

  // Two short glowing tubes crossed behind the back (#040 Glow Stick).
  if (has('tubes')) {
    const edge = darken(pal.dark, 0.35);
    const glow = pal.pads || pal.eye;
    const cx0 = origin.x;
    const cy0 = u(47.5) + by;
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
        d.fillStyle(edge, 1);
        d.fillTriangle(ax - w, ay, ax + w, ay, ax + side * u(1.3), ay + len + u(0.9));
        d.fillStyle(pal.light, 1);
        d.fillTriangle(ax - w + u(0.35), ay, ax + w - u(0.35), ay, ax + side * u(1.0), ay + len);
        d.lineStyle(u(0.7), 0xffffff, 0.85);
        d.lineBetween(ax, ay + u(0.6), ax + side * u(0.5), ay + len * 0.72);
      }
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

  // A flame crest rising behind the shoulders and back (#058, #059, #060).
  if (has('flamecrest')) {
    const edge = darken(pal.body, 0.3);
    const outer = pal.eyeAura || 0xff7a2a;
    const inner = pal.eye || 0xffe08a;
    const baseY = u(40) + by;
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
}

// The accessories worn on the frog's back and head, drawn over its body and
// before its eyes. Body pieces are held inside the outline through outlineAt().
export function drawMorphFrontGear(d, pal, k, at) {
  const gear = pal.gear;
  if (!gear || !gear.length) return;
  const u = (v) => v * k;
  const { head, body, by, origin, outlineAt, snout } = at;
  const has = (g) => gear.includes(g);
  const half = (y) => outlineAt(snout(y));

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
}
