// What the player asks for. The controls (keyboard and touch) write it, and the
// swamp reads it, so gameplay never looks at a device.

// `charge` is held down to wind the lash back; `fire` is the one-shot let-go.
// `hopCharge` is held down to wind a hop; `hop` is the one-shot let-go.
export const intent = {
  move: { x: 0, y: 0 },
  fire: false,
  charge: false,
  hop: false,
  hopCharge: false,
  dive: false
};

// This Home Screen build always shows the on-screen controls, including when
// the same URL is opened on a desktop.
export function isTouch() {
  return true;
}

// Height kept clear at the bottom of the panel for the on-screen controls.
export const CONTROL_BAND = 190;

// The status bar, the notch and the home indicator, in the page's own pixels, as
// the browser reports them. They are published by src/screen.js, which reads them
// from the stylesheet's hidden probe; nothing is under them until it has, and a
// screen that has none of them reports zero.
export const safeArea = { top: 0, right: 0, bottom: 0, left: 0 };

// The part of the panel that is not under the screen's own furniture: the box that
// the readings, the words and the controls keep inside. The picture still fills the
// whole panel — a screen lays its words out in this box and shifts its camera onto
// it — so the game reaches every edge of every screen, and nothing the player must
// read or press is ever behind the island or the home indicator.
export function safeBox(width, height) {
  const x = Math.max(0, Math.round(safeArea.left || 0));
  const y = Math.max(0, Math.round(safeArea.top || 0));
  const right = Math.max(0, Math.round(safeArea.right || 0));
  const bottom = Math.max(0, Math.round(safeArea.bottom || 0));
  const w = Math.max(160, Math.round(width || 0) - x - right);
  const h = Math.max(160, Math.round(height || 0) - y - bottom);
  return { x, y, w, h };
}

// The size of the controls and of the readings the panel asks for: a tablet is
// wide enough for a pad and buttons a thumb can find at arm's length, and a
// phone's are exactly the size they have always been. A phone turned sideways
// is still that phone: the shorter side decides, so the controls do not grow
// to a tablet's just because the screen is wide. Upright, the width decides,
// as it always has. Never smaller than 1, so nothing is shrunk, and never more
// than 1.6, so nothing is grown past a tablet.
export function uiScale(width, height) {
  const basis = typeof height === 'number' && height > 0 && height < width ? height : width;
  return basis >= 600 ? Math.min(1.6, basis / 450) : 1;
}

// True when the panel is wider than it is tall. The controls then float on the
// playfield instead of reserving a band across the bottom.
export function isLandscape(width, height) {
  return typeof height === 'number' && height > 0 && width > height;
}

function clamp(value, lo, hi) {
  return Math.min(hi, Math.max(lo, value));
}

// Where the pad and the buttons sit, and how much of the foot the camera keeps
// clear. The controls float over the swamp in both shapes of panel: the pad in
// the lower-left corner and the lash, hop and dive in a row along the lower
// right, so the swamp fills the whole panel and the player sees more of it. The
// buttons stand apart far enough for the ring of dots a wound-up button draws
// round itself (it reaches 16 px past the button), so the dots never reach the
// button beside it.
export function controlLayout(width, height) {
  const ui = uiScale(width, height);
  const edge = ui > 1 ? 24 : 16;
  const bottom = Math.max(12, Math.round(height * 0.035));
  if (!isLandscape(width, height)) {
    const btnR = clamp(Math.min(CONTROL_BAND * 0.19, width * 0.085), 20, 34) * ui;
    const gap = Math.max(26, Math.round(btnR * 0.75));
    const rightX = width - edge - btnR;
    const diveX = rightX - (btnR * 2 + gap) * 2;
    const joyR = Math.max(24 * ui, Math.min(52 * ui, (diveX - btnR - 26 * ui) / 2));
    const y = height - bottom - Math.max(joyR, btnR);
    return {
      overlay: true,
      band: 0,
      ui,
      btnR,
      joyR,
      joyX: edge + joyR,
      joyY: y,
      tongueX: rightX,
      hopX: rightX - btnR * 2 - gap,
      diveX,
      tongueY: y,
      hopY: y,
      diveY: y
    };
  }
  // Sideways the pad stays below the readings at the top of the screen.
  const joyR = Math.min(clamp(height * 0.15, 36, 56), Math.max(28, (height - bottom - 168) / 2));
  const btnR = clamp(height * 0.09, 24, 34);
  const gap = Math.max(26, Math.round(btnR * 0.75));
  const y = height - bottom - joyR;
  const rightX = width - edge - btnR;
  return {
    overlay: true,
    band: 0,
    ui,
    btnR,
    joyR,
    joyX: edge + joyR,
    joyY: y,
    tongueX: rightX,
    hopX: rightX - btnR * 2 - gap,
    diveX: rightX - (btnR * 2 + gap) * 2,
    tongueY: y,
    hopY: y,
    diveY: y
  };
}

// The band the touch controls sit in. The controls float on the swamp in both
// shapes of panel, so the band is zero and the swamp uses the whole of it.
export function bandHeight(width, height) {
  return controlLayout(width, height).band;
}

// True when a point belongs to the pad or a button, so the swamp does not take
// it as a lash.
export function onControl(x, y, width, height) {
  const c = controlLayout(width, height);
  const hit = (cx, cy, r) => Math.hypot(x - cx, y - cy) < r;
  return (
    hit(c.joyX, c.joyY, c.joyR * 1.2) ||
    hit(c.tongueX, c.tongueY, (c.btnR + 5) * 1.25) ||
    hit(c.hopX, c.hopY, c.btnR * 1.25) ||
    hit(c.diveX, c.diveY, c.btnR * 1.3)
  );
}

// The pause button sits in the top-right corner, shared by the HUD and the swamp.
export function onPauseButton(x, y, width, height) {
  const ui = uiScale(width, height);
  return Math.hypot(x - (width - 36 * ui), y - 36 * ui) < 28 * ui;
}
