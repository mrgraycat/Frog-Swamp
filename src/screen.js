// The panel fills the visible viewport, in a browser tab or a Home Screen app,
// edge to edge: the game draws behind the status bar and the home indicator. iOS
// Safari's toolbars change the visual viewport without a reliable window resize,
// and a rotation reports the new size late, so the stage is pinned to
// visualViewport and measured again as that viewport settles. Turning the phone
// releases a finger that was down. It does not pause the game.
//
// The safe area — the status bar, the notch and the home indicator — is handed to
// the game instead of being taken out of the picture, so every phone, foldable and
// tablet fills its screen whatever its shape, and the readings and the controls
// keep inside the part of it the player can see and reach.

import { intent, safeArea } from './intent.js';

// The four insets, in the order the probe's padding names them.
const EDGES = [
  ['top', 'paddingTop'],
  ['right', 'paddingRight'],
  ['bottom', 'paddingBottom'],
  ['left', 'paddingLeft']
];

export function installScreenFit(game) {
  const stage = document.getElementById('stage');
  const footer = document.getElementById('site-footer');
  const standalone = window.matchMedia('(display-mode: standalone)');
  const inCapacitor = () =>
    !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
  const inStandalone = () => standalone.matches || window.navigator.standalone === true || inCapacitor();
  const query = window.matchMedia('(orientation: landscape)');
  let landscape = query.matches;
  let timers = [];
  // Whether a run is in progress. While it is, the footer steps out of the
  // page's column and the stage takes the whole viewport, as on the Home
  // Screen; the Start Menu and the other menus keep the footer below the game.
  let playing = false;
  let scenesWired = false;

  // A finger that was down when the phone turned is no longer on a control.
  const release = () => {
    intent.move.x = 0;
    intent.move.y = 0;
    intent.fire = false;
    intent.charge = false;
    intent.hop = false;
    intent.hopCharge = false;
    intent.dive = false;
    if (!game.isBooted) return;
    if (game.scene.isActive('Hud')) {
      const hud = game.scene.getScene('Hud');
      if (hud && hud.releasePointers) hud.releasePointers();
    }
    // A finger winding a lash on the swamp is not a HUD pointer. Turning the
    // phone takes it away, and the lash must not go out afterwards.
    if (game.scene.isActive('Swamp')) {
      const swamp = game.scene.getScene('Swamp');
      swamp.aimId = null;
      swamp.aimHeld = false;
    }
  };

  const turned = () => {
    const now = query.matches;
    if (now === landscape) return;
    landscape = now;
    release();
  };

  // The insets are read from a hidden probe whose padding is set from env() in
  // the stylesheet: a padding is the one place the browser is certain to have
  // worked the safe area out, and it is the same in a tab and on the Home Screen.
  let probe = document.getElementById('safe-probe');
  if (!probe) {
    probe = document.createElement('div');
    probe.id = 'safe-probe';
    probe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(probe);
  }

  const inset = (style, prop) => {
    const n = parseFloat(style[prop]);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
  };

  // Hands the insets to the game. They are kept whole in intent.js, where every
  // screen reads them when it lays itself out. In an ordinary browser tab the
  // footer below the stage takes the home indicator onto itself, so the game
  // does not also inset the bottom of the stage above it.
  const publish = () => {
    const style = getComputedStyle(probe);
    const footerShown = !!footer && window.getComputedStyle(footer).display !== 'none';
    const footerHoldsBottom = footerShown && !inStandalone();
    let moved = false;
    for (const [name, prop] of EDGES) {
      let value = inset(style, prop);
      if (name === 'bottom' && footerHoldsBottom) value = 0;
      if (safeArea[name] !== value) {
        safeArea[name] = value;
        moved = true;
      }
    }
    return moved;
  };

  // Every screen with a layout is laid out again, so a turn that moves the notch
  // to the other side, or a browser bar that settles, moves the readings and the
  // controls with it.
  const relayout = () => {
    if (!game.isBooted || !game.scale) return;
    const size = game.scale.gameSize;
    if (!size.width || !size.height) return;
    for (const scene of game.scene.getScenes(true)) {
      if (typeof scene.layout === 'function') scene.layout(size);
    }
  };

  // Pin #stage to the whole visible viewport in a Home Screen app. A fixed box
  // with an explicit size does not grow when the canvas still has the previous
  // size, which is what left the game as a strip after Safari rotated. The
  // visible viewport the browser reports can be smaller than the screen the page
  // is drawn on — an app view often leaves the home indicator's strip out of it
  // — so the larger of the two is what the picture fills: the game is drawn edge
  // to edge, and the safe area inside it keeps the readings and the controls
  // clear. Taking the smaller one left a dark strip of page below the game.
  //
  // In an ordinary browser tab the stage is the page's flex column item: the
  // footer sits below it when the Start Menu or a menu is showing, and while a
  // run is in progress the hidden-footer attribute lets the stage take the
  // whole viewport. Measuring the stage box in both states keeps the canvas and
  // the touch controls fitted to exactly the space the page gives the game.
  const clearPin = () => {
    stage.style.position = '';
    stage.style.left = '';
    stage.style.top = '';
    stage.style.right = '';
    stage.style.bottom = '';
    stage.style.width = '';
    stage.style.height = '';
  };

  const pin = () => {
    if (!stage) return null;
    if (inStandalone() || !footer) {
      const vv = window.visualViewport;
      const width = Math.round(Math.max(vv ? vv.width : 0, window.innerWidth));
      const height = Math.round(Math.max(vv ? vv.height : 0, window.innerHeight));
      if (width < 50 || height < 50) return null;
      stage.style.position = 'fixed';
      stage.style.left = '0px';
      stage.style.top = '0px';
      stage.style.right = 'auto';
      stage.style.bottom = 'auto';
      stage.style.width = `${width}px`;
      stage.style.height = `${height}px`;
      return { w: width, h: height };
    }
    clearPin();
    const rect = stage.getBoundingClientRect();
    const width = Math.round(rect.width || window.innerWidth);
    const height = Math.round(rect.height || window.innerHeight);
    if (width < 50 || height < 50) return null;
    return { w: width, h: height };
  };

  const refit = () => {
    if (!scenesWired) wireScenes();
    const box = pin();
    const moved = publish();
    if (!box || !game.isBooted || !game.scale || !game.canvas) {
      if (moved) relayout();
      return;
    }
    const canvas = game.canvas;
    canvas.style.marginLeft = '0px';
    canvas.style.marginTop = '0px';
    const sized =
      game.scale.gameSize.width !== box.w || game.scale.gameSize.height !== box.h;
    // Measure before refresh. Refreshing first would apply the previous size
    // and only record the new one.
    if (sized) {
      game.scale.getParentBounds();
      game.scale.refresh();
      return;
    }
    // The toolbars moved the panel without changing its size. Input follows
    // the canvas; the picture does not need to be laid out again.
    game.scale.updateBounds();
    // The safe area can change without the panel changing size, so the screens
    // are laid out again when it does.
    if (moved) relayout();
  };

  const clearTimers = () => {
    timers.forEach((id) => window.clearTimeout(id));
    timers = [];
  };

  // Safari applies the rotated viewport over the next second, and a Home
  // Screen app may not fire window resize at all. Measuring on the frames
  // after the turn, and again on a short schedule, catches the settled size.
  const settle = () => {
    turned();
    refit();
    clearTimers();
    let frames = 0;
    const frame = () => {
      refit();
      frames += 1;
      if (frames < 8) window.requestAnimationFrame(frame);
    };
    window.requestAnimationFrame(frame);
    [80, 200, 400, 700, 1200].forEach((ms) => {
      timers.push(window.setTimeout(refit, ms));
    });
  };

  // Show or put away the site footer for a run. Toggling the attribute changes
  // the page's column, so the stage is measured and Phaser is resized right
  // away, and the safe-area insets follow the footer in refit.
  const setPlaying = (on) => {
    const next = !!on;
    if (playing === next) return;
    playing = next;
    if (next) document.documentElement.setAttribute('data-playing', 'true');
    else document.documentElement.removeAttribute('data-playing');
    settle();
  };

  // Watch the play and start scenes, attaching once the scenes exist. A life
  // spent or a run restarted keeps the Swamp scene in play without going
  // through the Start Menu, so the footer stays away; returning to the Start
  // Menu starts Title and brings it back.
  const wireScenes = () => {
    if (scenesWired || !game.isBooted || !game.scene) return;
    const swamp = game.scene.getScene('Swamp');
    const title = game.scene.getScene('Title');
    if (!swamp || !title) return;
    scenesWired = true;
    swamp.events.on('start', () => setPlaying(true));
    title.events.on('start', () => setPlaying(false));
    if (game.scene.isActive('Swamp')) setPlaying(true);
  };

  // The scenes are built during boot: wire them as soon as the first frame or
  // the first resize measure runs, whichever comes first.
  if (!game.isBooted) game.events.once('prestep', wireScenes);
  wireScenes();

  // The insets are read before the first screen is laid out, so nothing is ever
  // drawn under the island or the home indicator, not even for a frame.
  publish();
  settle();
  query.addEventListener('change', settle);
  window.addEventListener('resize', settle);
  window.addEventListener('orientationchange', settle);
  window.addEventListener('pageshow', refit);
  window.addEventListener('focus', refit);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', refit);
    window.visualViewport.addEventListener('scroll', refit);
  }
  if (!game.isBooted) game.events.once('ready', refit);
}
