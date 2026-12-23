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

// Whether the phone's haptics are felt: on for every device that has not
// turned them off, and kept on the device like the rest of its settings.
const HAPTIC_KEY = 'frog-swamp-haptics';

export function hapticsOn() {
  try {
    return localStorage.getItem(HAPTIC_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setHapticsOn(on) {
  try {
    localStorage.setItem(HAPTIC_KEY, on ? 'on' : 'off');
  } catch {
    // Storage is unavailable: the choice lasts until the page is closed.
  }
}

// True when the device has haptics to play at all: they are felt through the
// app's own channel, since iOS has no web haptics API, so a browser without
// it is never offered the switch.
export function hapticsSupported() {
  return (
    typeof window !== 'undefined' &&
    !!(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.milqHaptics)
  );
}

// How much of the swamp the player likes to see: seven steps, from the widest to
// the closest, multiplying the camera's own zoom. The middle one is the view the
// game has always been played at, so it is what a player who has never touched
// the buttons — or who presses the one that resets them — sees. Each step is
// about a ninth more or less than the one beside it, so a press always moves the
// view by the same feel however far it has gone.
export const ZOOM_STEPS = [0.71, 0.8, 0.89, 1, 1.12, 1.25, 1.4];
export const DEFAULT_ZOOM = 3;

const ZOOM_KEY = 'frog-swamp-view';
// The view kept before the range grew: five steps whose factors are the middle
// five of these, so an old choice is read as the same view.
const OLD_ZOOM_KEY = 'frog-swamp-zoom';

function keepStep(step) {
  return Math.min(ZOOM_STEPS.length - 1, Math.max(0, step));
}

// Which step the view is standing at, kept on the device like the readings'
// setting, so a player who likes to see more of the swamp keeps it.
export function zoomStep() {
  try {
    const kept = Number.parseInt(localStorage.getItem(ZOOM_KEY), 10);
    if (Number.isFinite(kept)) return keepStep(kept);
    const older = Number.parseInt(localStorage.getItem(OLD_ZOOM_KEY), 10);
    if (Number.isFinite(older)) return keepStep(older + 1);
    return DEFAULT_ZOOM;
  } catch {
    return DEFAULT_ZOOM;
  }
}

export function setZoomStep(step) {
  try {
    localStorage.setItem(ZOOM_KEY, String(keepStep(step)));
  } catch {
    // Storage is unavailable: the choice lasts until the page is closed.
  }
}
