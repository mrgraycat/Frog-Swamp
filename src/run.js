// What a fresh run is, as the Phaser registry holds it. A swamp restarted in
// place keeps the registry, and a life spent is kept in it on purpose, so a run
// that truly begins starts by clearing it here rather than in each caller.
import { BEGIN_GEMS } from './upgrades.js';

// Three lives, the bullfrog back at level one, and a fresh run: its score
// cleared, the pouch holding the gems every run starts with, the upgrades it
// bought cleared and the lessons it had reached. A run's saved data — the best
// score, the records and the skins — is not the registry's, and is left alone.
export function resetRunRegistry(registry) {
  registry.set('lives', 3);
  registry.set('bossLevel', 1);
  // A heart given back by an ad is once per run, so a new run may earn one again.
  registry.set('reviveUsed', false);
  registry.remove('score');
  // Every run starts with enough gems for one first upgrade, whether or not the
  // lessons are played, so nobody is left behind for skipping them.
  registry.set('gems', BEGIN_GEMS);
  registry.remove('upgrades');
  registry.remove('lesson');
  registry.remove('runTotals');
  // Whether the run was started with the lessons on is the run's own, so a
  // fresh run is dealt the universe the title screen gives it and never one
  // left over from a run that was taught.
  registry.remove('tutorialRun');
  // The boons the bullfrog learned past level 100 belong to the run that
  // taught them, so the next run meets a bullfrog that has learned none.
  registry.remove('bossBoons');
}
