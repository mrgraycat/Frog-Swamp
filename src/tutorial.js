// The guided first run: a player who has never finished it is taught one thing
// at a time, each lesson waiting until the thing it is about has been done. The
// lessons are done once, and kept as a flag on the device, so a player who has
// learned them is never taught again. The how-to-play pages replay them.
import { setTipsEnabled, disableTipsIfUnset } from './tips.js';

// The lessons, in the order they are taught. Each is one short line, said at the
// top of the screen while the run is playing: the basics and the hints, so the
// player can get on with the game's aim, to level up by taking down the boss
// frog.
export const LESSONS = [
  'Drag the pad to move',
  'Tap the tongue button, or anywhere on the swamp, to lash a fly',
  'Hold it to wind a long lash',
  'Tap the up arrows to hop',
  'Hold the up arrows to jump further',
  'Hold down: dive in water, crouch to guard on land',
  'Beaten creatures drop gems: pause and buy an upgrade',
  'Snakes keep to the land. Leeches and gators keep to the water',
  'Follow the gold arrow and lash the boss frog to grow'
];

// The control each lesson points at, for the gold ring the HUD draws round it:
// the pad, the lash button, the hop arrows, the dive chevron and the pause
// button. An empty name is a lesson that points at no control.
export const LESSON_CONTROLS = [
  'pad',
  'tongue',
  'tongue',
  'hop',
  'hop',
  'dive',
  'pause',
  '',
  'tongue'
];

// The lesson the gems are taught at: with the gems every run starts with,
// enough for the first upgrade, the lesson is done in the pause screen at once.
export const GEMS_LESSON = 6;

// The lesson the predators come out at: until it is reached, the swamp is food
// only, so a new player learns to move, lash, hop, dive and buy an upgrade
// before anything can bite them.
export const PREDATOR_LESSON = 7;

// The last lesson: the bullfrog is felled, and the tutorial is done.
export const BOSS_LESSON = 8;

const KEY = 'frog-swamp-tutorial';

// True until the first run has taught everything, which is when the flag is
// written. A browser that refuses storage is taught again on every run.
export function tutorialOn() {
  try {
    return localStorage.getItem(KEY) !== 'done';
  } catch {
    return true;
  }
}

// The lessons have all been done: no run is taught again unless it is asked for.
export function finishTutorial() {
  try {
    localStorage.setItem(KEY, 'done');
  } catch {
    // Storage is unavailable: the flag is forgotten with the page.
  }
}

// The lessons turned on or off from the title screen, so a run can be started
// taught or simply hunting. Turning them on also turns strategy tips on; turning
// them off keeps an explicitly chosen tips setting independent.
export function setTutorial(on) {
  if (on) replayTutorial();
  else {
    disableTipsIfUnset();
    finishTutorial();
  }
}

// Asking for the lessons again also turns strategy tips on. Their seen history
// stays intact, so replaying the tutorial does not make old advice repeat.
export function replayTutorial() {
  setTipsEnabled(true);
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Storage is unavailable: nothing was saved to forget.
  }
}
