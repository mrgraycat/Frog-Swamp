// What the player wants on the screen while the swamp runs: all of its readings,
// or only the health bars, the score and the bullfrog's level, so the swamp
// itself has the whole screen. It is kept on the device, since it is a matter of
// taste rather than of the run.
const KEY = 'frog-swamp-hud';

// 'full' shows the best, the day, the lives, the minimap and all the rest;
// 'bars' shows the frog's health and breath, the score, the bullfrog's level and
// its health, with the controls.
export function barsOnly() {
  try {
    return localStorage.getItem(KEY) === 'bars';
  } catch {
    return false;
  }
}

export function setBarsOnly(on) {
  try {
    localStorage.setItem(KEY, on ? 'bars' : 'full');
  } catch {
    // Storage is unavailable: the choice lasts until the page is closed.
  }
}

// How much of the swamp the player likes to see: five steps, from the widest to
// the closest, multiplying the camera's own zoom. The middle one is the view the
// game has always been played at, so it is what a player who has never touched
// the buttons — or who presses the one that resets them — sees.
export const ZOOM_STEPS = [0.8, 0.89, 1, 1.12, 1.25];
export const DEFAULT_ZOOM = 2;

const ZOOM_KEY = 'frog-swamp-zoom';

// Which step the view is standing at, kept on the device like the readings'
// setting, so a player who likes to see more of the swamp keeps it.
export function zoomStep() {
  try {
    const step = Number.parseInt(localStorage.getItem(ZOOM_KEY), 10);
    if (!Number.isFinite(step)) return DEFAULT_ZOOM;
    return Math.min(ZOOM_STEPS.length - 1, Math.max(0, step));
  } catch {
    return DEFAULT_ZOOM;
  }
}

export function setZoomStep(step) {
  try {
    localStorage.setItem(ZOOM_KEY, String(step));
  } catch {
    // Storage is unavailable: the choice lasts until the page is closed.
  }
}
