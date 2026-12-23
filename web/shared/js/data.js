// ---------- Stored data: which keys there are, whose they are, and how they travel (28 Nov 2026)
// The one place that knows the keys. The store, guest mode, export, import and reset all go through DATA_KEYS, and
// tools/check.py checks that every key the code stores is listed here.
//   mine:  your own data. A guest gets keys of their own (<game>.guest.<key>), deleted when guest mode ends.
//   exp:   its name in an export. Without it the key stays on this device (a cache, or this device's own).
//   merge: how an import joins it with what is here: games (by id), list (every entry once, by time), fill (what is
//          missing here), newer (the side used last, by the key's stamp), or the key's own (DATA_HOOKS).
//   cache: made again when it is gone, so when the storage is full these go first (writeKey).
//   bad:   what is said when it cannot be read (main.js): what it is, and what happens now.
//   reset: deleted by "Reset statistics": your games and what is computed from them.
// Modules with their own merge or upgrade for a key register it in DATA_HOOKS (campaign.js, trial.js).
const DATA_KEYS = {
  settings: { bad: [tr("Your settings could not be read"), tr("They are back to how the app comes.")], about: "the settings on this device" },
  ui: { mine: true, bad: [tr("Your choices for a new game could not be read"), tr("They are back to how the app comes.")], about: "the choices on screen: size, mode, level" },
  guest: { about: "guest mode on, and when the app was last used in it" },
  live: { about: "which open copy of the app is the live one (see below)" },
  test: { about: "test mode on (its own data is a copy of every other key, <game>.test.<key>)" },
  daily: { cache: true, about: "today's puzzle, made once (a cache)" },
  campex: { cache: true, about: "the campaign's example boards (a cache)" },
  dataV: { mine: true, about: "the version of the stored data (DATA_V)" },
  levelsV: { mine: true, about: "before 28 Nov. 2026: the levels' version (now dataV; removed at start)" },
  keepV: { about: "before 28 Nov. 2026: the kept moves' version (now dataV; removed at start)" },
  history: { mine: true, exp: "history", merge: "games", reset: true, bad: [tr("Your newest games could not be read"), tr("The statistics go on without them.")], about: "your newest games" },
  archive: { mine: true, reset: true, bad: [tr("Your older games could not be read"), tr("The statistics go on without them.")], about: "your older games, compressed (exported with history)" },
  current: { mine: true, bad: [tr("Your game in progress could not be read"), tr("You can start a new one.")], about: "the game in progress" },
  waits: { mine: true, bad: [tr("The game that waited could not be read"), tr("You can start a new one.")], about: "the game under way beside the one in progress: a daily puzzle or one of your own (newgame.js)" },
  statrec: { mine: true, cache: true, reset: true, about: "the statistics' record, read from the games (a cache)" },
  play: { mine: true, exp: "play", merge: "fill", reset: true, about: "before 3 Dec. 2026: the modes' distances from your Skill (now fixed; emptied by step 6)" },
  drills: { mine: true, about: "before 11 Dec. 2026: the drills' ratings (training replaced the drills; removed at start)" },
  drillstash: { mine: true, about: "before 11 Dec. 2026: drill boards made ahead (removed at start)" },
  practicelog: { mine: true, about: "before 11 Dec. 2026: every drill board (removed at start)" },
  campaign: { mine: true, exp: "campaign", merge: "newer", bad: [tr("Your campaign could not be read"), tr("It starts again from the beginning.")], about: "the campaign's steps, ratings and boards" },
  trials: { mine: true, exp: "trials", merge: "newer", bad: [tr("Your timed trials could not be read"), tr("They start again from the beginning.")], about: "the timed trials' ratings and boards" },
  training: { mine: true, exp: "training", merge: "list", bad: [tr("Your practice could not be read"), tr("It starts again from the beginning.")], about: "the training boards and their results (train.js)" },
};
// A text of yours that cannot be read is put aside, as it was, under a key of its own (store.putAside). Its name is as long as the
// key's own, so there is always room for it
const asideKey = (k) => "~" + k.slice(1);
for (const k of Object.keys(DATA_KEYS)) if (!DATA_KEYS[k].cache) DATA_KEYS[asideKey(k)] = { mine: DATA_KEYS[k].mine, about: "what could not be read of " + k };
const damagedKeys = () => Object.keys(DATA_KEYS).filter((k) => k[0] === "~" && store.getText(k) != null);
const DATA_HOOKS = {}; // key → { merge(here, there), stamp(value), upgrade(value) }, registered by the key's module

let DATA_NS = "";
// whose: "guest." has keys of its own for what is yours; "test." for everything, the settings too
const DATA_MODE = ["guest", "test", "live"]; // which of them is on, and the live copy: the device's own, always
const keyOf = (k) => {
  const def = DATA_KEYS[k];
  if (!def) console.warn("not in DATA_KEYS:", k);
  return APP.id + "." + ((def && def.mine) || (DATA_NS === "test." && !DATA_MODE.includes(k)) ? DATA_NS : "") + k;
};
// Everything is wrapped in try/catch: in some views storage is turned off, and then the app only remembers in memory.
// Frozen: a wipe is done and the page reloads; until then nothing more is written (leaving the page saves the game in
// progress, which would put a guest's game back after ending guest mode).
const MEM = {};
const UNSAVED = new Set(); // keys that did not fit: saved again as soon as something does (store.retry)
let DATA_FROZEN = false;
const dataFreeze = () => (DATA_FROZEN = true);
// The app says it on the screen: something of yours did not fit in the storage (core.js; not when the storage is turned off, nor
// for the games, which make room for themselves, core.js saveGames), and something of yours could not be read (main.js)
let STORE_SAYS = () => {};
const UNREAD = []; // { k, kept } for each since the start, until it has been said
let UNREAD_SAYS = () => {};
const storeFull = (e) => /quota/i.test((e && e.name) || "");
const isCache = (k) => !!(DATA_KEYS[k] || {}).cache;

// ---------- One live copy. The app can be open twice on a device (a second tab, or the one on the home screen), each with your
// data in memory. Only one is live: the one last opened or come back to, whose mark is in the storage. Every write looks at
// it first, so an older copy can never write over the live one's; it is left for good (its data is old), and starts again
// from what is saved when you come back to it (main.js awake).
const LIVE_ID = (Math.random().toString(36) + "00000000").slice(2, 10); // (always as long, so it fits in a full storage)
let LIVE_LOST = () => {}; // main.js: the screen is covered
function liveTake() {
  try {
    localStorage.setItem(keyOf("live"), LIVE_ID);
  } catch (e) {}
}
function isLive() {
  let id = null;
  try {
    id = localStorage.getItem(keyOf("live"));
  } catch (e) {}
  if (id === null || id === LIVE_ID) return true; // (none: no copy has said so, or the storage is turned off)
  if (!DATA_FROZEN) {
    dataFreeze();
    LIVE_LOST();
  }
  return false;
}
if (document.visibilityState !== "hidden") liveTake(); // (opened out of sight: when you come to it)
// Into the storage; when it is full, the caches are deleted and it is tried once more. Throws when there is still no room.
function writeKey(k, s) {
  try {
    localStorage.setItem(keyOf(k), s);
  } catch (e) {
    const caches = (DATA_KEYS[k] || {}).cache ? [] : Object.keys(DATA_KEYS).filter((c) => DATA_KEYS[c].cache && localStorage.getItem(keyOf(c)) != null);
    if (!caches.length) throw e;
    caches.forEach((c) => localStorage.removeItem(keyOf(c)));
    localStorage.setItem(keyOf(k), s);
  }
}
const store = {
  get(k, d) {
    if (k in MEM) return MEM[k];
    const v = store.getText(k);
    if (v == null) return d;
    try {
      return (MEM[k] = JSON.parse(v));
    } catch (e) {
      store.putAside(k);
      return d;
    }
  },
  // A text that cannot be read: the next save would write over it, so it moves to a key of its own, after what was put there
  // before if there is room for both (a cache is just made again)
  putAside(k) {
    const text = store.getText(k),
      was = store.getText(asideKey(k));
    if (text == null || !isLive()) return;
    store.del(k);
    if (isCache(k)) return;
    let kept = false;
    for (const s of was ? [was + "\n\n" + text, text] : [text])
      if (!kept)
        try {
          writeKey(asideKey(k), s);
          kept = true;
        } catch (e) {}
    UNREAD.push({ k, kept });
    UNREAD_SAYS();
  },
  set(k, v) {
    MEM[k] = v;
    if (DATA_FROZEN || !isLive()) return true;
    try {
      writeKey(k, JSON.stringify(v));
    } catch (e) {
      if (storeFull(e) && k !== "history" && !isCache(k)) {
        UNSAVED.add(k);
        STORE_SAYS();
      }
      return false; // typically: the storage is full
    }
    UNSAVED.delete(k);
    store.retry();
    return true;
  },
  // Several keys, all of them or none (null: deleted): what does not fit leaves the storage as it was. false: not stored
  setAll(vals) {
    const was = {};
    for (const k in vals) MEM[k] = vals[k];
    if (DATA_FROZEN || !isLive()) return true;
    const put = (texts) => {
      for (const k in texts) if (texts[k] == null) localStorage.removeItem(keyOf(k));
      for (const k in texts) if (texts[k] != null) writeKey(k, texts[k]);
    };
    for (const k in vals) was[k] = store.getText(k);
    try {
      put(Object.fromEntries(Object.entries(vals).map(([k, v]) => [k, v == null ? null : JSON.stringify(v)])));
    } catch (e) {
      try {
        for (const k in was) localStorage.removeItem(keyOf(k));
        put(was);
      } catch (e2) {}
      if (storeFull(e)) STORE_SAYS();
      return false;
    }
    for (const k in vals) UNSAVED.delete(k);
    store.retry();
    return true;
  },
  // what did not fit, once more: there may be room now
  retry() {
    for (const k of [...UNSAVED]) {
      UNSAVED.delete(k);
      if (k in MEM) store.set(k, MEM[k]);
    }
  },
  del(k) {
    delete MEM[k];
    if (!isLive()) return;
    try {
      localStorage.removeItem(keyOf(k));
    } catch (e) {}
  },
  // a value kept as text in its own form (the archive, compressed); setText throws when the storage is full
  getText(k) {
    try {
      return localStorage.getItem(keyOf(k));
    } catch (e) {
      return null;
    }
  },
  setText(k, s) {
    if (!DATA_FROZEN && isLive()) writeKey(k, s);
  },
};
// How much each key takes up in storage (characters, its name and its value): the keys of whoever plays now
function dataSizes() {
  const out = {};
  try {
    for (const k of Object.keys(DATA_KEYS)) {
      const v = localStorage.getItem(keyOf(k));
      if (v != null) out[k] = keyOf(k).length + v.length;
    }
  } catch (e) {}
  return out;
}
// A guest's ("guest.") or test mode's ("test.") keys, all of them, whatever their names (so a new key needs nothing here)
function wipeKeys(ns) {
  if (!isLive()) return;
  try {
    const pre = APP.id + "." + ns,
      ks = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(pre)) ks.push(k);
    }
    ks.forEach((k) => localStorage.removeItem(k));
  } catch (e) {}
}
// Test mode's data: a copy of every key. If there is no room for all of it, the copy does without the caches and without
// the moves of all but the newest TEST_MOVES games (their statistics are in it all the same). false: no room for that either.
const TEST_MOVES = 20;
function copyForTest() {
  const copy = (slim) => {
    wipeKeys("test.");
    try {
      for (const k of Object.keys(DATA_KEYS)) {
        if (DATA_MODE.includes(k) || (slim && DATA_KEYS[k].cache)) continue;
        let v = localStorage.getItem(APP.id + "." + k);
        if (v == null) continue;
        if (slim && k === "history") {
          const l = JSON.parse(v);
          l.slice(0, -TEST_MOVES).forEach(dropMoves);
          v = JSON.stringify(l);
        }
        localStorage.setItem(APP.id + ".test." + k, v);
      }
      return true;
    } catch (e) {
      wipeKeys("test.");
      return false;
    }
  };
  return copy(false) || copy(true);
}

// ---------- The data's version, and the steps from older versions (used at start, and on an import's data)
// d has the export's shape: { history, campaign, trials, training } (an export from before 11 Dec. 2026 also has drills and
// practiceLog, which nothing reads); at start also { current, ui, settings } (start: true), for the steps that touch this device's own keys. Each step moves d from v - 1 to v.
const DATA_V = 9;
const upL = (L) => (typeof L === "number" && L >= 4 ? L + 1 : L); // numeric: the codes before 26 Nov. 2026, renumbered
const upLv = (x) => (typeof x === "number" && Math.floor(x / 100) >= 4 ? x + 100 : x);
const upKeys = (o) => {
  const n = {};
  for (const k in o || {}) n[/^\d+$/.test(k) ? upL(+k) : k] = o[k];
  return n;
};
// A game as it comes in (from the storage or an export): an entry that is not a game is left out, and among its moves what is
// not a move. An analysis that was under way when it was stored is not under way now
function soundGame(g) {
  if (!g || typeof g !== "object") return false;
  if (Array.isArray(g.moves)) {
    if (!g.moves.every((m) => m && typeof m === "object")) g.moves = g.moves.filter((m) => m && typeof m === "object");
  } else delete g.moves;
  if (!Array.isArray(g.raw)) delete g.raw;
  delete g.routePending;
  return true;
}
// A stored game in progress has all it needs to be shown and played
function wholeGame(c) {
  const p = c.puzzle,
    n = p && p.rows * p.cols;
  return n > 0 && !!c.meta && [p.region, p.givens, p.solution, c.entries, c.notes].every((l) => Array.isArray(l) && l.length === n);
}
const soundGames = (l) => (Array.isArray(l) ? l.filter(soundGame) : []);
function levelsGame(g) {
  if (!g || typeof g !== "object") return g;
  if (typeof g.tech === "number") g.tech = upL(g.tech);
  if (Array.isArray(g.lv)) g.lv = g.lv.map(upLv);
  if (Array.isArray(g.moves))
    g.moves.forEach((m) => {
      for (const k of ["direct", "avail", "ahead"]) if (typeof m[k] === "number") m[k] = upL(m[k]);
    });
  if (g.route) {
    if (Array.isArray(g.route.ctx)) g.route.ctx.forEach((x) => (x[0] = upL(x[0])));
    if (g.route.times) g.route.times = upKeys(g.route.times);
  }
  if (g.camp && typeof g.camp.L === "number") g.camp.L = upL(g.camp.L);
  if (g.train && typeof g.train.L === "number") g.train.L = upL(g.train.L);
  return g;
}
const DATA_STEPS = {
  // 26 Nov. 2026: the mixed pair came in as level 4, so the levels from triples up (old 4-12) moved one up (5-13). The
  // grades and step codes are recomputed anyway by the regrade (fit 12).
  2: (d) => {
    (d.history || []).forEach(levelsGame);
    const c = d.campaign;
    if (c)
      d.campaign = Object.assign({}, c, {
        passed: upKeys(c.passed),
        practice: upKeys(c.practice),
        run: c.run ? Object.assign({}, c.run, { L: upL(c.run.L) }) : c.run,
        log: (c.log || []).map((e) => Object.assign({}, e, { L: upL(e.L) })),
        boards: (c.boards || []).map(levelsGame),
      });
    if (d.trials) d.trials = Object.assign({}, d.trials, { boards: (d.trials.boards || []).map(levelsGame) });
    if (d.training) d.training = d.training.map((e) => Object.assign({}, e, { L: upL(e.L) }));
    if (!d.start) return;
    const cur = d.current;
    if (cur && cur.puzzle) {
      if (cur.puzzle.rating) cur.puzzle.rating.level = upL(cur.puzzle.rating.level);
      if (typeof cur.puzzle.startAt === "number") cur.puzzle.startAt = upL(cur.puzzle.startAt);
      if (cur.meta) levelsGame(cur.meta);
    }
    if (typeof d.ui.must === "number" && d.ui.must) d.ui.must = upL(d.ui.must);
    d.caches = true; // the daily puzzle is made again
  },
  // 27 Nov. 2026: the route analysis is kept for 200 games instead of 40; a setting of 40 (the old default and maximum)
  // is raised once, a smaller choice is kept
  3: (d) => {
    if (d.start && d.settings.keepMoves === 40) d.settings.keepMoves = KEEP_MOVES;
  },
  // 28 Nov. 2026: fields nothing reads any more (the personal grade, the grade before a regrade, the old concentration)
  4: (d) => {
    const strip = (g) => {
      if (g && typeof g === "object") for (const f of ["pv", "oldValue", "thirds", "pace"]) delete g[f];
    };
    (d.history || []).forEach(strip);
    if (d.campaign) (d.campaign.boards || []).forEach(strip);
    if (d.trials) (d.trials.boards || []).forEach(strip);
  },
  // 2 Dec. 2026: the feel question, the old concentration and the stored estimate are gone (each game's expected time
  // is in its seal); the modes keep a distance from your Skill instead of a grade per board size, so the old grades
  // go and each mode starts again from its default
  5: (d) => {
    const strip = (g) => {
      if (g && typeof g === "object") for (const f of ["felt", "feltOld", "conc", "est"]) delete g[f];
    };
    (d.history || []).forEach(strip);
    if (d.campaign) (d.campaign.boards || []).forEach(strip);
    if (d.trials) (d.trials.boards || []).forEach(strip);
    if (d.play) d.play = {};
    if (d.start && d.current && d.current.meta) strip(d.current.meta);
  },
  // 3 Dec. 2026: the modes are fixed distances from your Skill (newgame.js MODE), so the stored distances go
  6: (d) => {
    if (d.play) d.play = {};
  },
  // 11 Dec. 2026: training replaced the drills and the practice games (train.js). A training board's result is judged
  // once (r: found, help, lost, left); the boards from before get theirs from what was logged then.
  7: (d) => {
    if (d.training)
      d.training = d.training.map((e) => (e.r ? e : Object.assign({}, e, { r: e.used != null ? (e.uh ? "help" : "found") : e.solved ? "lost" : "left" })));
  },
  // 22 Dec. 2026: what a move's time says (stuck, quick, away) is worked out when a game is shown (analysis.js
  // judgedMoves), so the stored marks go, and an analysis is dated by the weights alone, not by the judgement too. pn (how
  // many cells had pencil marks at a number) was never read; the marks you take away are kept instead (autopen.js markEvent).
  // The game in hand: a placed number clears its cell's marks (play.js placeNumber), and a Suppose has the marks taken away in it
  8: (d) => {
    const strip = (g) => {
      if (!g || typeof g !== "object") return;
      if (typeof g.rfit === "string") g.rfit = parseInt(g.rfit, 10);
      if (soundGame(g) && g.moves) for (const m of g.moves) for (const f of ["stuck", "quick", "away", "nrm", "pn"]) delete m[f];
    };
    (d.history || []).forEach(strip);
    if (d.campaign) (d.campaign.boards || []).forEach(strip);
    if (d.trials) (d.trials.boards || []).forEach(strip);
    if (d.start && d.current && d.current.meta) {
      const c = d.current;
      strip(c.meta);
      if (c.notes) c.notes = c.notes.map((m, i) => (c.entries[i] ? 0 : m));
      if (c.sup && c.sup.base) {
        const { auto, ...b } = c.sup.base;
        c.sup.xs = [];
        c.sup.base = Object.assign(b, { autoOn: !!c.meta.autoOn, autoX: auto || b.entries.map(() => 0), taken: [], notes: b.notes.map((m, i) => (b.entries[i] ? 0 : m)) });
      }
    }
  },
  // 23 Dec. 2026: the debug links are there only with the debug tools on (the setting was for the Debug tab alone), so it is
  // switched on for whoever has debug notes
  9: (d) => {
    if (d.start && (d.history || []).some((g) => g && g.dbg && g.dbg.length)) d.settings.debug = true;
  },
};
// Data from a newer version of the app (an export, or this device's own after an older copy of the app opened): there are no
// steps back, so an export is not taken in (settings.js), and the mark on your own stays, so no step runs on it twice
const dataNewer = (v) => v > DATA_V;
function dataUpgrade(d, from) {
  for (let v = from + 1; v <= DATA_V; v++) DATA_STEPS[v](d);
  return d;
}
// The stored data's version. Before 28 Nov. 2026 two markers (levelsV for the levels, keepV for the kept moves); a new
// install or a new guest starts at this version.
function dataVersion() {
  const v = store.get("dataV", null);
  if (v != null) return v;
  const lv = store.get("levelsV", null),
    kv = store.get("keepV", null);
  if (lv == null && kv == null && !games.length) return DATA_V;
  return lv >= 2 ? (kv >= 2 ? 3 : 2) : 1;
}
// At start (main.js): the stored data moved to this version, once
function dataStart() {
  if (!isLive()) return;
  const v = dataVersion();
  if (v < DATA_V) {
    const d = { start: true, history: games, current: null, ui, settings };
    for (const [k, def] of Object.entries(DATA_KEYS)) if (def.exp && k !== "history") d[def.exp] = store.get(k, null);
    dataUpgrade(d, v);
    for (const [k, def] of Object.entries(DATA_KEYS)) if (def.exp && k !== "history" && d[def.exp] != null) store.set(k, d[def.exp]);
    saveGames(true);
    saveUi();
    saveSettings();
    if (d.caches) store.del("daily");
  }
  // The game in progress says itself which version it is of (since 9): the version before left open in another window (it knows
  // no live copy) may have saved its game under this version's mark
  for (const k of ["current", "waits"]) {
    const cur = store.get(k, null);
    if (!cur) continue;
    try {
      if (!wholeGame(cur)) throw 0;
      if (cur.v >= DATA_V) continue;
      dataUpgrade({ start: true, history: [], current: cur, ui: {}, settings: {} }, cur.v || Math.min(v, 7));
    } catch (e) {
      store.putAside(k);
      continue;
    }
    cur.v = DATA_V;
    store.set(k, cur);
  }
  if (!dataNewer(v) && !UNSAVED.size) store.set("dataV", DATA_V);
  if (DATA_NS === "test.") return; // your own keys are not touched in test mode
  try {
    for (const k of ["levelsV", "keepV", "drills", "drillstash", "practicelog"]) {
      localStorage.removeItem(APP.id + "." + k);
      localStorage.removeItem(APP.id + ".guest." + k);
    }
  } catch (e) {}
}

// ---------- Export, import and reset, all from DATA_KEYS
function dataExport() {
  const d = { app: APP.id, dataV: DATA_V, build: APP_BUILD, exported: new Date().toISOString(), history: games };
  for (const [k, def] of Object.entries(DATA_KEYS)) if (def.exp && k !== "history") d[def.exp] = store.get(k, null);
  if (DATA_NS === "test.") d.test = true; // only test mode takes it back (settings.js), and the tools leave it out
  return d;
}
// The time a list entry or a board happened, for the order of a joined list
const dataWhen = (e) => (e && (e.end || e.d || e.t)) || "";
const DATA_MERGE = {
  // every entry once (by its content), in time order
  list(here, there) {
    const seen = new Set(),
      out = [];
    for (const e of (here || []).concat(there || [])) {
      const k = JSON.stringify(e);
      if (!seen.has(k)) {
        seen.add(k);
        out.push(e);
      }
    }
    return out.sort((a, b) => (dataWhen(a) < dataWhen(b) ? -1 : dataWhen(a) > dataWhen(b) ? 1 : 0));
  },
  // what is missing here, taken from there, one level down (play: mode → size → grade)
  fill(here, there) {
    const out = Object.assign({}, there || {}, here || {});
    for (const k in out) if (here && there && typeof here[k] === "object" && typeof there[k] === "object") out[k] = Object.assign({}, there[k], here[k]);
    return out;
  },
  // the side used last, by the key's stamp
  newer(here, there, key) {
    if (!here) return there;
    if (!there) return here;
    const st = (DATA_HOOKS[key] && DATA_HOOKS[key].stamp) || (() => "");
    return st(there) > st(here) ? there : here;
  },
};
// Joins an export into what is here. Returns the games added and the games here that got their step log from it; the
// caller regrades them before the statistics read them (main.js regradeOld) and redraws.
function dataImport(d) {
  if (d.history) d.history = soundGames(d.history);
  dataUpgrade(d, d.dataV || (d.levelsV >= 2 ? 2 : 1)); // the export's shape moved to this version's
  let added = 0,
    filled = 0;
  const sets = []; // stored last, all of it: a file that cannot be joined changes nothing
  for (const [k, def] of Object.entries(DATA_KEYS)) {
    if (!def.exp || d[def.exp] == null) continue;
    if (def.merge === "games") {
      const byId = new Map(games.map((g) => [g.id, g]));
      const add = d.history.filter((g) => g && g.id && !byId.has(g.id) && typeof g.ms === "number");
      // a game here whose moves were cleared before its step log was kept (16 Dec. 2026) has neither: the export's moves
      // or step log give it one, so it feeds Skill again. Only where both are missing here. Its
      // techniques stay the export's.
      const logs = [];
      for (const g of d.history) {
        const h = g && byId.get(g.id);
        if (!h || h.moves || h.stepLog) continue;
        const log = g.stepLog || smStepLog(g);
        if (log) logs.push([h, log]);
      }
      const all = games.concat(add).sort((a, b) => (a.end < b.end ? -1 : 1));
      sets.push(() => {
        for (const [h, log] of logs) h.stepLog = log;
        games = all;
        ARCH_N = 0; // the order may have changed: rewrite all of it
        saveGames(true);
      });
      filled = logs.length;
      added = add.length;
      continue;
    }
    const hook = DATA_HOOKS[k] || {},
      here = store.get(k, null);
    const there = hook.upgrade ? hook.upgrade(d[def.exp]) : d[def.exp];
    const joined = hook.merge ? hook.merge(hook.upgrade ? hook.upgrade(here) : here, there) : DATA_MERGE[def.merge](here, there, k);
    sets.push(() => store.set(k, joined));
  }
  sets.forEach((f) => f());
  return { added, filled };
}
// "Reset statistics": your games and what is computed from them
function dataReset() {
  games = [];
  saveGames(true);
  for (const [k, def] of Object.entries(DATA_KEYS)) if (def.reset && def.merge !== "games" && k !== "archive") store.del(k);
}
