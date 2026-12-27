// The intro video plays once on the first open of an app session, over the
// start menu and before the title is seen. Its overlay is plain markup in
// index.html, and one of three cuts of its video is chosen to fill the panel
// edge to edge — portrait on a tall phone, landscape on a wide panel, square
// between. This takes the overlay away however it ends — the video's own end, a
// tap, a click or a key, an error, or the fallback that every stall and every
// blocked autoplay answers to — so the menu beneath always comes and always
// takes every tap.

const SEEN = 'frog-swamp-intro';
const FALLBACK_MS = 7000;
// The overlay fades in the time it is styled to; that much and a moment after,
// the overlay is gone even if the fade's end never comes (a reduced-motion
// setting, say).
const FADE_MS = 350;
// The three cuts of the video: 9:16 portrait, 1:1 square and 16:9 landscape,
// each cut to fill its own shape of panel.
const PORTRAIT = './assets/intro-portrait.mp4';
const SQUARE = './assets/intro.mp4';
const LANDSCAPE = './assets/intro-landscape.mp4';

export function installIntro() {
  const overlay = document.getElementById('intro');
  const video = document.getElementById('intro-video');
  if (!overlay || !video) return;
  // A reload in the same session has already seen the intro: index.html has
  // kept the overlay out of the picture from the start, and it is dropped here.
  let seen = false;
  try {
    seen = !!sessionStorage.getItem(SEEN);
  } catch {
    // Storage that is closed simply plays the intro again, as a fresh open.
  }
  if (seen || document.documentElement.hasAttribute('data-intro-seen')) {
    overlay.remove();
    return;
  }
  let done = false;
  let fallback = 0;

  const markSeen = () => {
    try {
      sessionStorage.setItem(SEEN, 'seen');
    } catch {
      // Storage that is closed simply plays it again the next open.
    }
  };

  // Taking the overlay away: the video is stopped where it is, the dark fades
  // out over the start menu, and the overlay is dropped from the page so that
  // the menu beneath takes every tap. It is called by the video's end, by a tap
  // or a key, by an error and by the fallback, so it may be called again.
  const finish = () => {
    if (done) return;
    done = true;
    clearTimeout(fallback);
    window.removeEventListener('keydown', onKey);
    markSeen();
    video.pause();
    overlay.classList.add('intro-out');
    let removed = false;
    const remove = () => {
      if (removed) return;
      removed = true;
      overlay.remove();
    };
    overlay.addEventListener('transitionend', remove, { once: true });
    setTimeout(remove, FADE_MS + 60);
  };

  const onKey = (e) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') finish();
  };

  video.addEventListener('ended', finish);
  video.addEventListener('error', finish);
  // A tap or a click anywhere on the overlay, its own Skip pill included.
  overlay.addEventListener('pointerdown', finish);
  window.addEventListener('keydown', onKey);
  // The fallback: an autoplay held back, a video that never starts, or one
  // that stalls part-way through all still leave the start menu beneath.
  fallback = setTimeout(finish, FALLBACK_MS);
  // The cut that fills this panel edge to edge, so its picture and its title
  // have no dark bar at the sides or the top and foot: portrait on a tall
  // phone, landscape on a wide panel, square between. The panel's own shape is
  // read as the intro starts.
  const ratio = window.innerWidth / Math.max(1, window.innerHeight);
  video.src = ratio < 0.75 ? PORTRAIT : ratio > 1.33 ? LANDSCAPE : SQUARE;
  // The video is muted and plays in the page, as its markup says too: the
  // browser lets it start by itself and never hands the phone to a full-screen
  // player. A refusal to play is left to a tap, a key or the fallback.
  video.muted = true;
  video.playsInline = true;
  const played = video.play && video.play();
  if (played && played.catch) played.catch(() => {});
}
