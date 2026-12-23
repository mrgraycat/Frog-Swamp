// The haptics the swamp plays, hushed when the player has turned them off:
// the effects themselves live in haptics.js, and every one of them is played
// through here, so the Settings switch is heard by the whole game. There are
// no haptics in a plain browser, since iOS has no web haptics API: every call
// there is safe and simply plays nothing.
import { haptic as play } from './haptics.js';
import { hapticsOn } from './settings.js';

export function haptic(name, id) {
  if (!hapticsOn()) return;
  play(name, id);
}
