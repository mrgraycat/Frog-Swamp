// What a fresh run is, as the Phaser registry holds it. A swamp restarted in
// place keeps the registry, and a life spent is kept in it on purpose, so a run
// that truly begins starts by clearing it here rather than in each caller.

// Three lives, the bullfrog back at level one, and nothing of the last run: its
// score, the gems it gathered, the tongue it bought and the lessons it had
// reached. A run's saved data — the best score, the records and the skins — is
// not the registry's, and is left alone.
export function resetRunRegistry(registry) {
  registry.set('lives', 3);
  registry.set('bossLevel', 1);
  // A heart given back by an ad is once per run, so a new run may earn one again.
  registry.set('reviveUsed', false);
  registry.remove('score');
  registry.remove('gems');
  registry.remove('upgrades');
  registry.remove('lesson');
  // The boons the bullfrog learned past level 100 belong to the run that
  // taught them, so the next run meets a bullfrog that has learned none.
  registry.remove('bossBoons');
}
