// Where the game is being tried out: the preview build is served from its own
// freemilk address (or from a copy on the machine), so that is the only place
// the tester's tools — the level picker on the title screen and the stored test
// level it keeps — answer. Everywhere else, the published game included, the
// title starts a plain run at level one and any level a device has stored is
// ignored, so no published swamp can ever start above the first level.
export function isPreview() {
  try {
    const host = window.location.hostname;
    return host === 'localhost' || host === '127.0.0.1' || host.endsWith('.freemilk.app');
  } catch {
    return false;
  }
}
