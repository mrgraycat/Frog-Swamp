// The best score reached on this device, kept in local storage so it survives
// closing the app. A browser that refuses storage just forgets it.
import { chosenSkin, skinTexture, skinHeroTexture } from './skins.js';

const KEY = 'frog-swamp-best';
const RECORDS_KEY = 'frog-swamp-records';
const HISTORY_KEY = 'frog-swamp-history';
// How many finished runs are kept: the last ten, newest first.
const HISTORY_MAX = 10;

// The skin the frog wears: the one picked on the title screen while its rank has
// been reached, and the best one the device has earned when it has not.
export function frogSkin() {
  return chosenSkin(loadRecords().rank);
}

// The texture key of that skin's still pose, for any screen that draws the frog.
export function frogTexture() {
  return skinTexture(frogSkin().key);
}

// The texture key of that skin's still pose drawn at high detail, for the title
// screen, where the frog is shown large and floating on the start page.
export function frogHeroTexture() {
  return skinHeroTexture(frogSkin().key);
}


const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
};

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage is unavailable: the run goes on without a saved record.
  }
}

// The records of the best runs so far: the best score, the longest run, the
// most gems gathered and the most creatures eaten in one run.
export function loadRecords() {
  let saved = {};
  try {
    saved = JSON.parse(read(RECORDS_KEY) || '{}') || {};
  } catch {
    saved = {};
  }
  return {
    best: num(saved.best),
    longest: num(saved.longest),
    gems: num(saved.gems),
    eaten: num(saved.eaten),
    // The best rank reached so far, as an index into the ranks.
    rank: Math.max(0, num(saved.rank))
  };
}

export function loadBest() {
  const records = loadRecords();
  return records.best > 0 ? records.best : num(read(KEY));
}

export function saveBest(score) {
  write(KEY, String(num(score)));
}

// A snapshot of everything a finished run writes — the best score, the records
// and the history — so a run that is given a heart back can be taken out of them
// again: it goes on and is counted once, at its own end, and never twice.
export function snapshotScores() {
  return { best: read(KEY), records: read(RECORDS_KEY), history: read(HISTORY_KEY) };
}

// Put back a snapshot taken when a run ended, so a run that carries on after a
// heart is never counted twice. A record that was not there before goes again.
export function restoreScores(snap) {
  if (!snap) return;
  put(KEY, snap.best);
  put(RECORDS_KEY, snap.records);
  put(HISTORY_KEY, snap.history);
}

function put(key, value) {
  if (value === null || value === undefined) {
    try {
      localStorage.removeItem(key);
    } catch {
      // Storage is unavailable: nothing was kept to put back.
    }
  } else write(key, value);
}

// The last ten finished runs, newest first, kept on the device so a player can
// see how they have been getting on: each carries its score and whether it was a
// new best, the rank's badge, the bullfrog level it reached, the gems gathered,
// the time survived and the universe it was played in.
export function loadHistory() {
  try {
    const saved = JSON.parse(read(HISTORY_KEY) || '[]');
    if (!Array.isArray(saved)) return [];
    return saved
      .filter((r) => r && typeof r === 'object')
      .map((r) => ({
        score: num(r.score),
        time: num(r.time),
        gems: num(r.gems),
        // A run from before the level was kept in the history reached at least
        // the first, so it is shown as the level one it was.
        level: Math.max(1, num(r.level)),
        rank: Math.max(0, num(r.rank)),
        universe: typeof r.universe === 'string' ? r.universe : '',
        best: !!r.best
      }))
      .slice(0, HISTORY_MAX);
  } catch {
    return [];
  }
}

// Called when a run ends: any record it beat is kept, and the whole set is
// returned so the caller can show it. The run also goes into the history, newest
// first, marked when it set a new best and with the universe it was played in.
export function recordRun({ score, time, gems, eaten, rank, level, universe = '' }) {
  const records = loadRecords();
  const newBest = num(score) > records.best;
  records.best = Math.max(records.best, num(score));
  records.longest = Math.max(records.longest, num(time));
  records.gems = Math.max(records.gems, num(gems));
  records.eaten = Math.max(records.eaten, num(eaten));
  records.rank = Math.max(records.rank, Number(rank) || 0);
  write(RECORDS_KEY, JSON.stringify(records));
  write(KEY, String(records.best));
  const history = loadHistory();
  history.unshift({
    score: num(score),
    time: num(time),
    gems: num(gems),
    level: Math.max(1, num(level)),
    rank: Math.max(0, Number(rank) || 0),
    universe: String(universe || ''),
    best: newBest
  });
  write(HISTORY_KEY, JSON.stringify(history.slice(0, HISTORY_MAX)));
  return records;
}
