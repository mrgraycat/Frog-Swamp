// Where the game is being tried out: the preview build is served from its own
// freemilk address (or from a copy on the machine), so that is the only place
// the tester's tools — the level picker on the title screen and the stored test
// level it keeps — answer. Everywhere else, the published game included, the
// title starts a plain run at level one and any level a device has stored is
// ignored, so no published swamp can ever start above the first level.
import { MORPHS } from './morphs.js';
import { UNIVERSES } from './universes.js';

export function isPreview() {
  try {
    const host = window.location.hostname;
    return host === 'localhost' || host === '127.0.0.1' || host.endsWith('.freemilk.app');
  } catch {
    return false;
  }
}

// The tester's morph switch, behind the level picker only: every morph unlocked
// at once so any one can be worn and looked at, or every one locked again. It
// is never seen in the published game, since the picker it lives in never opens
// there.
export function testMorphsOn() {
  try {
    const saved = JSON.parse(localStorage.getItem('frog-swamp-morphs') || '{}') || {};
    const list = Array.isArray(saved.unlocked) ? saved.unlocked : [];
    return MORPHS.every((m) => list.includes(m.key));
  } catch {
    return false;
  }
}

// Flip the switch: all of the hundred and fifty unlocked, or all of them locked
// again. The day's own unlock is left as it was, so turning the switch back off
// never takes the daily ad away. The completion is kept in step too: turning the
// switch on marks the set as already celebrated, so the tester is not
// congratulated every time the page opens, and turning it off clears that, so a
// real last unlock (or turning it back on) behaves as on a player's device.
export function toggleTestMorphs() {
  try {
    const saved = JSON.parse(localStorage.getItem('frog-swamp-morphs') || '{}') || {};
    const list = Array.isArray(saved.unlocked) ? saved.unlocked : [];
    const all = MORPHS.every((m) => list.includes(m.key));
    saved.unlocked = all ? [] : MORPHS.map((m) => m.key);
    if (all) delete saved.done;
    else saved.done = MORPHS.length;
    localStorage.setItem('frog-swamp-morphs', JSON.stringify(saved));
    return !all;
  } catch {
    return false;
  }
}

// The tester's universe pick: '' for the random deal, or the key of the one
// place the picker names. The swamp reads it when a run is dealt, so a run can
// be started in any universe; the published game never sees it, since the menu
// that sets it never opens there.
export function testUniverse() {
  try {
    const key = localStorage.getItem('frog-swamp-test-universe');
    return key && UNIVERSES.some((u) => u.key === key) ? key : '';
  } catch {
    return '';
  }
}

// Step the tester's universe on: the random deal first, then each place in
// turn, and back to the random deal again. The choice holds for the next run.
export function cycleTestUniverse() {
  const order = ['', ...UNIVERSES.map((u) => u.key)];
  const next = order[(order.indexOf(testUniverse()) + 1) % order.length];
  try {
    if (next) localStorage.setItem('frog-swamp-test-universe', next);
    else localStorage.removeItem('frog-swamp-test-universe');
  } catch {
    // Storage is unavailable: the choice is not kept.
  }
  return next;
}

// Unlock one morph for the tester, so any one of them can be worn and looked
// at on the title screen and in the next run. A key that is not a morph's is
// left out.
export function unlockTestMorph(key) {
  if (!MORPHS.some((m) => m.key === key)) return false;
  try {
    const saved = JSON.parse(localStorage.getItem('frog-swamp-morphs') || '{}') || {};
    const list = Array.isArray(saved.unlocked) ? saved.unlocked : [];
    if (!list.includes(key)) list.push(key);
    saved.unlocked = list;
    localStorage.setItem('frog-swamp-morphs', JSON.stringify(saved));
    return true;
  } catch {
    return false;
  }
}
