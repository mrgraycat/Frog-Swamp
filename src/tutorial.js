// The guided first run: a player who has never finished it is taught one thing
// at a time, each lesson waiting until the thing it is about has been done. The
// lessons are done once, and kept as a flag on the device, so a player who has
// learned them is never taught again. The how-to-play pages replay them.

// The lessons, in the order they are taught. Each is one short line, said at the
// top of the screen while the run is playing: the basics and the hints, so the
// player can get on with the game's aim, to level up by taking down the boss
// frog.
export const LESSONS = [
  'Drag the pad to move',
  'Tap the crosshair or the screen to lash a fly',
  'Hold the crosshair or the screen to wind a long lash',
  'Tap the up chevrons to hop',
  'Hold the up chevrons to wind a longer hop',
  'Hold the down chevrons to dive under the water',
  'Felled creatures leave gems: pause the run and buy an upgrade',
  'Snakes keep to the land. Leeches and gators keep to the water',
  'Follow the crown arrow to find the boss frog, then take it down to level up'
];

// The lesson the gems are taught at: enough gems to buy the first upgrade are
// given there, so the lesson can be done in the pause screen at once.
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
// taught or simply hunting. Turning them on asks for them again from the first
// lesson, exactly as the how-to-play pages do; turning them off is the same as
// having finished them, and is kept on the device.
export function setTutorial(on) {
  if (on) replayTutorial();
  else finishTutorial();
}

// Asking for the lessons again, from the how-to-play pages: the next run starts
// them from the first, and the player is taught as a new player is.
export function replayTutorial() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Storage is unavailable: nothing was saved to forget.
  }
}
