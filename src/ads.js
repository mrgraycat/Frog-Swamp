import { holdSilence, releaseSilence, isMuted, onMuteChange } from './sound.js';
import { intent } from './intent.js';

// Google AdSense H5 Games Ads, through the Ad Placement API (adBreak / adConfig).
//
// The one place to turn ads on is PUBLISHER_ID below. It is the site's own
// AdSense account, and the same ID is in the AdSense code snippet in the page's
// <head> and in ads.txt at the site root. Leave it empty and the game loads no
// Google script: rewards are given exactly as they were before ads, and nothing
// here pauses the game or touches the sound. Open the game as /?ads=test to
// preview Google's mock ads. That query is never part of the Home Screen start
// URL, so an installed copy stays on the normal path.

// The publisher ID from the AdSense account, including the ca-pub- prefix:
// sixteen digits. Anything else is ignored, so a half-written ID cannot start
// loading ads.
export const PUBLISHER_ID = 'ca-pub-5050433542107774';

// Google AdMob inside the native Capacitor app (iOS and Android). The web site
// keeps the AdSense path below untouched. While this is true every native ad
// request is made as a test ad and as a non-personalized ad (npa), so no iOS
// App Tracking Transparency prompt is needed yet. Set it false for production
// ad units once the AdMob account is live.
export const ADMOB_TESTING = true;

// Native AdMob ad units, one pair per platform.
const ADMOB_IDS = {
  ios: {
    rewarded: 'ca-app-pub-5050433542107774/6638739428',
    interstitial: 'ca-app-pub-5050433542107774/8059632309'
  },
  android: {
    rewarded: 'ca-app-pub-5050433542107774/5924423557',
    interstitial: 'ca-app-pub-5050433542107774/5509848401'
  }
};

// True inside the Capacitor shell, false in every browser tab and Home Screen PWA.
export function isNativeShell() {
  try {
    const cap = typeof window !== 'undefined' ? window.Capacitor : null;
    return !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  } catch {
    return false;
  }
}

// The AdMob plugin object Capacitor injects into the WebView before any page
// script runs. It has no module import: the native bridge provides it.
function nativeAdMob() {
  if (!isNativeShell()) return null;
  const cap = window.Capacitor;
  return (cap && cap.Plugins && cap.Plugins.AdMob) || null;
}

// The run summary can offer one interstitial, type "next", when the player
// starts another run from that screen. It never runs during play, and it is
// skipped entirely while ads are off. Set this false to keep only the two
// rewarded placements (a heart back, and gems saved for the next run).
export const SUMMARY_INTERSTITIAL = true;

// The game is a general-audience skill game: teens and adults, roughly 8 and
// up, and a younger player may still open it. It is not a site made for
// children, so requests are not tagged child-directed
// (data-tag-for-child-directed-treatment). That tag is a COPPA designation, and
// turning it on would tell Google every request is from a children's site.
// Set this true only if that designation is actually decided.
export const CHILD_DIRECTED = false;

// Tag European Economic Area, UK and Switzerland requests for under-age
// restricted data processing (data-tag-for-under-age-of-consent) only with
// actual knowledge that this player is under the age of consent there. The
// game never asks an age, so this stays off. Non-personalized ads, below,
// already apply to every request.
export const UNDER_AGE_OF_CONSENT = false;

// A hint, in Google's form: ads no more often than about once every two
// minutes. The Ad Placement API may still skip a placement, and a skipped
// reward is given anyway (see rewardGranted).
const FREQUENCY_HINT = '120s';

// The sample publisher ID from Google's Ad Placement API testing snippet. It is
// sent only for /?ads=test while PUBLISHER_ID is empty, together with
// data-adbreak-test="on", which asks for mock ads. A real ID, when one is set,
// is what /?ads=test uses instead, still in test mode.
const TEST_CLIENT = 'ca-pub-1234567890123456';

const PUBLISHER_RE = /^ca-pub-\d{16}$/;

let installed = false;
let scriptFailed = false;
let breaks = 0;
let holds = 0;
let pausedByAd = false;

export function publisherConfigured() {
  return PUBLISHER_RE.test(PUBLISHER_ID);
}

export function testModeRequested() {
  if (typeof location === 'undefined' || !location || !location.search) return false;
  try {
    return new URLSearchParams(location.search).get('ads') === 'test';
  } catch {
    return false;
  }
}

// True only when a real publisher ID is set, or this page was opened with
// ?ads=test. Callers use it to decide whether to load the script and whether
// to ask for an ad.
export function adsEnabled() {
  if (isNativeShell()) return !!nativeAdMob();
  return publisherConfigured() || testModeRequested();
}

// A rewarded placement grants the reward unless the player closed the ad
// before it finished. No fill, a blocked script, a frequency cap, a timeout
// and any error still grant it: that is what the game does when it has no ad,
// and a failed ad must not quietly take the heart or the gems away.
export function rewardGranted(status) {
  return status !== 'dismissed';
}

// True while a mock or real ad is on screen.
export function adShowing() {
  return holds > 0;
}

// True from the moment a placement is asked for until it has finished, including
// the wait before an ad appears. The summary ignores taps during that wait.
export function adBusy() {
  return breaks > 0;
}

export function installAds() {
  if (installed || !adsEnabled()) return;
  if (nativeAdMob()) {
    installed = true;
    syncNativeAdSound();
    onMuteChange(() => syncNativeAdSound());
    return;
  }
  if (typeof document === 'undefined' || !document.head) return;
  installed = true;

  const client = publisherConfigured() ? PUBLISHER_ID : TEST_CLIENT;
  const testing = testModeRequested();
  const queue = (window.adsbygoogle = window.adsbygoogle || []);
  // Non-personalized ads for every request: contextual, not a profile, and not
  // based on activity on other sites. Google still uses a cookie to cap
  // frequency, to count ads in aggregate, and to fight fraud. Where ePrivacy
  // requires consent for that cookie (EEA, UK), turn on AdSense's own privacy
  // messaging before ads go live. This line has to be set before any placement
  // is pushed. adBreak looks up adsbygoogle.push at call time, so a placement
  // made after the H5 script has replaced that function still reaches it.
  queue.requestNonPersonalizedAds = 1;
  const push = (o) => {
    const live = (window.adsbygoogle = window.adsbygoogle || []);
    if (live.requestNonPersonalizedAds !== 1) live.requestNonPersonalizedAds = 1;
    live.push(o);
  };
  window.adBreak = push;
  window.adConfig = push;

  // The page carries Google's code snippet in its <head> on the published site:
  // that one tag is the script loaded, so no second copy is added. Only a page
  // without it, such as a local copy, gets the script made here.
  let script = document.querySelector('script[src*="adsbygoogle.js"]');
  if (!script) {
    script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
    script.setAttribute('data-ad-client', client);
    script.onerror = () => {
      scriptFailed = true;
    };
    document.head.appendChild(script);
  }
  if (!script.hasAttribute('data-ad-client')) script.setAttribute('data-ad-client', client);
  if (!script.hasAttribute('data-ad-frequency-hint')) {
    script.setAttribute('data-ad-frequency-hint', FREQUENCY_HINT);
  }
  if (testing) script.setAttribute('data-adbreak-test', 'on');
  if (CHILD_DIRECTED) script.setAttribute('data-tag-for-child-directed-treatment', '1');
  if (UNDER_AGE_OF_CONSENT) script.setAttribute('data-tag-for-under-age-of-consent', '1');
  syncAdSound();
  onMuteChange(() => syncAdSound());
}

// Ask for one placement and resolve with the placementInfo the API passes to
// adBreakDone. Resolves even when no ad is shown, the script never arrives, or
// the call is not available, so a reward can fall back and a new run can start.
export function placeAd(fields) {
  if (nativeAdMob()) return nativePlaceAd(fields);
  return new Promise((resolve) => {
    // With ads off, or no Ad Placement API in the page, there is nothing to
    // ask for: the game keeps playing, and the reward falls back.
    if (!adsEnabled() || typeof window === 'undefined' || typeof window.adBreak !== 'function') {
      resolve({ breakStatus: 'other' });
      return;
    }
    let settled = false;
    let sawAd = false;
    let holding = false;
    let tick = 0;
    const started = Date.now();
    const payload = {
      type: fields.type,
      name: fields.name
    };
    const settle = (info) => {
      if (settled) return;
      settled = true;
      if (tick) clearInterval(tick);
      if (holding) {
        holding = false;
        releaseGame();
      }
      breaks = Math.max(0, breaks - 1);
      resolve(info && info.breakStatus ? info : { breakStatus: (info && info.breakStatus) || 'other' });
    };
    payload.beforeAd = () => {
      if (settled) return;
      sawAd = true;
      if (!holding) {
        holding = true;
        holdGame();
      }
    };
    payload.afterAd = () => {
      if (!holding) return;
      holding = false;
      releaseGame();
    };
    if (fields.type === 'reward') {
      // The summary already asked, and the player already said yes by tapping
      // the offer. beforeReward means a rewarded ad is actually available, so
      // show it now. If this never runs, there was nothing to show.
      payload.beforeReward = (showAdFn) => {
        if (settled) return;
        sawAd = true;
        try {
          showAdFn();
        } catch {
          // adBreakDone still runs, and the reward is decided there.
        }
      };
      payload.adViewed = () => {};
      payload.adDismissed = () => {};
    }
    payload.adBreakDone = (info) => settle(info);

    breaks += 1;
    try {
      window.adBreak(payload);
    } catch {
      settle({ breakStatus: 'error' });
      return;
    }
    if (settled) return;

    tick = setInterval(() => {
      if (settled) return;
      const waited = Date.now() - started;
      // An ad that has started is allowed to finish. The ceiling is only so a
      // lost callback cannot leave the game paused on "Bonus!" forever.
      if (sawAd) {
        if (waited > 120000) {
          dropQueued(payload);
          settle({ breakStatus: 'timeout' });
        }
        return;
      }
      if (scriptFailed || waited > 8000) {
        dropQueued(payload);
        settle({ breakStatus: scriptFailed ? 'error' : 'timeout' });
      }
    }, 300);
  });
}

// The interstitial at the run summary: the player has already chosen to start
// the next run. done() runs when the ad closes, or straight away when there is
// nothing to show, so the next run is never stuck waiting.
export function offerRunSummaryAd(done) {
  const finish = typeof done === 'function' ? done : () => {};
  if (!adsEnabled() || !SUMMARY_INTERSTITIAL) {
    finish();
    return;
  }
  placeAd({ type: 'next', name: 'run_summary' }).then(finish, finish);
}

function syncAdSound() {
  if (typeof window === 'undefined' || typeof window.adConfig !== 'function') return;
  window.adConfig({
    preloadAdBreaks: 'on',
    sound: isMuted() ? 'off' : 'on'
  });
}

function dropQueued(payload) {
  const queue = window.adsbygoogle;
  if (!queue || typeof queue.indexOf !== 'function') return;
  const i = queue.indexOf(payload);
  if (i >= 0) queue.splice(i, 1);
}

function holdGame() {
  holds += 1;
  if (holds !== 1) return;
  holdSilence();
  if (document.documentElement) document.documentElement.setAttribute('data-ad-showing', '');
  releaseInput();
  const game = window.game;
  if (game && !game.isPaused) {
    game.pause();
    pausedByAd = true;
  }
}

function releaseGame() {
  if (holds === 0) return;
  holds -= 1;
  if (holds > 0) return;
  releaseSilence();
  if (document.documentElement) document.documentElement.removeAttribute('data-ad-showing');
  const game = window.game;
  if (pausedByAd && game) game.resume();
  pausedByAd = false;
  releaseInput();
}

// A finger that was down when the ad covered the screen is not still a lash
// or a hop when the game comes back.
function releaseInput() {
  intent.move.x = 0;
  intent.move.y = 0;
  intent.fire = false;
  intent.charge = false;
  intent.hop = false;
  intent.hopCharge = false;
  intent.dive = false;
  const game = window.game;
  if (!game || !game.scene) return;
  if (game.scene.isActive('Hud')) {
    const hud = game.scene.getScene('Hud');
    if (hud && hud.releasePointers) hud.releasePointers();
  }
  if (game.scene.isActive('Swamp')) {
    const swamp = game.scene.getScene('Swamp');
    if (swamp) {
      swamp.aimId = null;
      swamp.aimHeld = false;
    }
  }
}

// ---------------------------------------------------------------------------
// Native Capacitor AdMob (iOS and Android only). Everything above this line
// is the web AdSense path and stays exactly as it was. The plugin object comes
// from the Capacitor bridge (window.Capacitor.Plugins.AdMob); nothing here is
// imported from npm, so the served web modules stay dependency-free.
// ---------------------------------------------------------------------------

let nativeReady = null;
let nativeShowing = false;

function nativePlatform() {
  try {
    const cap = window.Capacitor;
    return cap && typeof cap.getPlatform === 'function' ? cap.getPlatform() : 'web';
  } catch {
    return 'web';
  }
}

function nativeUnit(kind) {
  const ids = nativePlatform() === 'ios' ? ADMOB_IDS.ios : ADMOB_IDS.android;
  return ids[kind];
}

function nativeOptions(kind) {
  return {
    adId: nativeUnit(kind),
    isTesting: ADMOB_TESTING,
    npa: true,
    immersiveMode: true
  };
}

// Consent via Google's UMP flow, then initialize the Mobile Ads SDK. Called on
// the first ad request, not at boot. Any failure leaves nativeReady null and
// placeAd resolves with 'other', so a missing or refused ad never blocks the
// game or the reward.
function nativeSetup() {
  if (nativeReady) return nativeReady;
  const admob = nativeAdMob();
  if (!admob) return Promise.resolve(false);
  nativeReady = (async () => {
    try {
      if (typeof admob.requestConsentInfo === 'function') {
        let info = await admob.requestConsentInfo({ tagForUnderAgeOfConsent: UNDER_AGE_OF_CONSENT });
        if (info && info.isConsentFormAvailable && info.status === 'REQUIRED' && typeof admob.showConsentForm === 'function') {
          info = await admob.showConsentForm();
        }
        if (info && info.canRequestAds === false) return false;
      }
      await admob.initialize({
        initializeForTesting: ADMOB_TESTING,
        tagForChildDirectedTreatment: CHILD_DIRECTED,
        tagForUnderAgeOfConsent: UNDER_AGE_OF_CONSENT
      });
      return true;
    } catch {
      nativeReady = null;
      return false;
    }
  })();
  return nativeReady;
}

function syncNativeAdSound() {
  const admob = nativeAdMob();
  if (!admob || typeof admob.setApplicationMuted !== 'function') return;
  try {
    admob.setApplicationMuted({ muted: isMuted() });
  } catch {
    // Sound state is only a hint to the SDK.
  }
}

// Subscribes to dismissal/failure events for one full-screen ad, then starts
// it. Resolves with true once the ad has closed or failed to show, or false on
// a short ceiling so a lost event can never leave the game paused forever.
async function nativeRunAndWait(admob, events, start) {
  let closed = false;
  let wake = null;
  const signal = () => {
    closed = true;
    if (wake) wake();
  };
  const handles = [];
  for (const name of events) {
    try {
      if (typeof admob.addListener === 'function') {
        const p = admob.addListener(name, signal);
        const h = p && typeof p.then === 'function' ? await p : p;
        if (closed) {
          if (h && typeof h.remove === 'function') {
            try { const r = h.remove(); if (r && typeof r.catch === 'function') r.catch(() => {}); } catch {}
          }
        } else if (h) {
          handles.push(h);
        }
      }
    } catch {
      // Without listeners the show promise and the ceiling still settle it.
    }
  }
  let started;
  try {
    started = await start();
  } catch (err) {
    for (const h of handles) {
      try { h.remove(); } catch {}
    }
    throw err;
  }
  if (!closed) {
    await new Promise((resolve) => {
      wake = resolve;
      setTimeout(resolve, 120000);
    });
  }
  for (const h of handles) {
    try { h.remove(); } catch {}
  }
  return started;
}

function nativePlaceAd(fields) {
  return new Promise((resolve) => {
    const admob = nativeAdMob();
    if (!admob || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
      resolve({ breakStatus: 'other' });
      return;
    }
    const rewarded = fields && fields.type === 'reward';
    breaks += 1;
    let holding = false;
    let done = false;
    const finish = (status) => {
      if (done) return;
      done = true;
      if (holding) {
        holding = false;
        releaseGame();
      }
      nativeShowing = false;
      breaks = Math.max(0, breaks - 1);
      resolve({ breakStatus: status });
    };
    nativeSetup()
      .then(async (ready) => {
        if (!ready || nativeShowing) {
          finish('other');
          return;
        }
        nativeShowing = true;
        holding = true;
        holdGame();
        if (rewarded) {
          let status = 'viewed';
          try {
            await nativeRunAndWait(
              admob,
              ['onRewardedVideoAdDismissed', 'onRewardedVideoAdFailedToShow'],
              async () => {
                await admob.prepareRewardVideoAd(nativeOptions('rewarded'));
                await admob.showRewardVideoAd({ adId: nativeUnit('rewarded') });
              }
            );
          } catch (err) {
            const code = err && (err.code || err.message) ? String(err.code || err.message) : '';
            if (code === 'REWARDED_AD_CANCELLED' || /dismissed/i.test(code)) status = 'dismissed';
            else status = 'error';
          }
          finish(status);
          return;
        }
        // Interstitial ("next" at the run summary). Hold the game until the
        // ad is dismissed, with a ceiling so a lost event cannot freeze it.
        try {
          await nativeRunAndWait(
            admob,
            ['interstitialAdDismissed', 'interstitialAdFailedToShow'],
            async () => {
              await admob.prepareInterstitial(nativeOptions('interstitial'));
              await admob.showInterstitial({ adId: nativeUnit('interstitial') });
            }
          );
          finish('shown');
        } catch {
          finish('error');
        }
      })
      .catch(() => finish('error'));
  });
}
