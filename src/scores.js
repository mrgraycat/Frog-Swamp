// The best score reached on this device, kept in local storage so it survives
// closing the app. A browser that refuses storage just forgets it.
const KEY = 'frog-swamp-best';

export function loadBest() {
  try {
    const n = Number(localStorage.getItem(KEY));
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function saveBest(score) {
  try {
    localStorage.setItem(KEY, String(score));
  } catch {
    // Storage is unavailable: the run goes on without a saved best.
  }
}
