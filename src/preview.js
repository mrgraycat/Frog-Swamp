// Where the game is being tried out: the preview build is served from its own
// freemilk address (or from a copy on the machine), so that is the only place
// the tester's tools — the level picker on the title screen and the stored test
// level it keeps — answer. Everywhere else, the published game included, the
// title starts a plain run at level one and any level a device has stored is
// ignored, so no published swamp can ever start above the first level.
import { MORPHS } from './morphs.js';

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
