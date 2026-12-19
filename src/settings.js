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
