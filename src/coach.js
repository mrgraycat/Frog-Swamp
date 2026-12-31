// Where the coach card — the tutorial's lesson or a swamp tip — sits on the
// screen. It is measured against the real rectangles of the HUD, the frog and
// the controls, so it never covers anything the player must read or press,
// whatever shape the panel is: just under the top HUD, in the top band between
// the corners, or above the controls on a very short panel.

// True when two rectangles overlap, with `pad` of breathing room round the
// second one.
export function rectsHit(a, b, pad = 0) {
  return (
    a.x < b.x + b.w + pad &&
    a.x + a.w > b.x - pad &&
    a.y < b.y + b.h + pad &&
    a.y + a.h > b.y - pad
  );
}

// The first slot the card fits in, or null when it fits nowhere. Each obstacle
// carries its kind: 'hud' for the readings and the map, 'frog' for the frog at
// the centre of the view, 'controls' for the touch controls at the foot.
export function pickCoachSlot({ w, h, ui, cardW, cardH, obstacles, pad = 8 }) {
  const p = pad * ui;
  const inside = (r) => r.x >= 2 && r.x + r.w <= w - 2 && r.y >= 2 && r.y + r.h <= h - 2;
  const clear = (r) => inside(r) && obstacles.every((o) => !rectsHit(r, o, p));

  // 1. Just under the top HUD, centred across the panel: the upright default,
  //    about a quarter of the way down and right above the frog.
  let topBottom = 0;
  for (const o of obstacles) if (o.kind === 'hud') topBottom = Math.max(topBottom, o.y + o.h);
  const top = { slot: 'top', x: (w - cardW) / 2, y: topBottom + 10 * ui, w: cardW, h: cardH };
  if (clear(top)) return top;

  // 2. The top band between the corners: the room left between whatever the
  //    card would meet at that height on its left and on its right.
  const bandY = 6 * ui;
  const bandBottom = bandY + cardH;
  let left = 4;
  let right = w - 4;
  for (const o of obstacles) {
    if (!(o.y < bandBottom + p && o.y + o.h > bandY - p)) continue;
    if (o.x + o.w <= w / 2) left = Math.max(left, o.x + o.w + p);
    else if (o.x >= w / 2) right = Math.min(right, o.x - p);
  }
  const room = right - left;
  if (room >= Math.min(cardW, 140 * ui)) {
    const cw = Math.min(cardW, room);
    const band = { slot: 'band', x: left + (room - cw) / 2, y: bandY, w: cw, h: cardH };
    if (clear(band)) return band;
  }

  // 3. Above the controls, for a very short panel.
  let controlsTop = h;
  for (const o of obstacles) if (o.kind === 'controls') controlsTop = Math.min(controlsTop, o.y);
  const foot = { slot: 'foot', x: (w - cardW) / 2, y: controlsTop - 10 * ui - cardH, w: cardW, h: cardH };
  if (clear(foot)) return foot;
  return null;
}
