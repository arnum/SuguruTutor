// ---------- Stored data: which keys there are, whose they are, and how they travel (28 Nov 2026)
// The one place that knows the keys. The store, guest mode, export, import and reset all go through DATA_KEYS, and
// tools/check.py checks that every key the code stores is listed here.
//   mine:  your own data. A guest gets keys of their own (<game>.guest.<key>), deleted when guest mode ends.
//   exp:   its name in an export. Without it the key stays on this device (a cache, or this device's own).
//   merge: how an import joins it with what is here: games (by id), list (every entry once, by time), fill (what is
//          missing here), newer (the side used last, by the key's stamp), or the key's own (DATA_HOOKS).
//   reset: deleted by "Reset statistics": your games and what is computed from them.
// Modules with their own merge or upgrade for a key register it in DATA_HOOKS (campaign.js, trial.js).
const DATA_KEYS = {
  settings: { about: "the settings on this device" },
  ui: { about: "the choices on screen: size, mode, level" },
  guest: { about: "guest mode on, and when the app was last used in it" },
  test: { about: "test mode on (its own data is a copy of every other key, <game>.test.<key>)" },
  daily: { about: "today's puzzle, made once (a cache)" },
  campex: { about: "the campaign's example boards (a cache)" },
  dataV: { mine: true, about: "the version of the stored data (DATA_V)" },
  levelsV: { mine: true, about: "before 28 Nov. 2026: the levels' version (now dataV; removed at start)" },
  keepV: { about: "before 28 Nov. 2026: the kept moves' version (now dataV; removed at start)" },
  history: { mine: true, exp: "history", merge: "games", reset: true, about: "your newest games" },
  archive: { mine: true, reset: true, about: "your older games, compressed (exported with history)" },
  current: { mine: true, about: "the game in progress" },
  statrec: { mine: true, reset: true, about: "the statistics' record, read from the games (a cache)" },
  play: { mine: true, exp: "play", merge: "fill", reset: true, about: "before 3 Dec. 2026: the modes' distances from your Skill (now fixed; emptied by step 6)" },
  drills: { mine: true, about: "before 11 Dec. 2026: the drills' ratings (training replaced the drills; removed at start)" },
  drillstash: { mine: true, about: "before 11 Dec. 2026: drill boards made ahead (removed at start)" },
  practicelog: { mine: true, about: "before 11 Dec. 2026: every drill board (removed at start)" },
  campaign: { mine: true, exp: "campaign", merge: "newer", about: "the campaign's steps, ratings and boards" },
  trials: { mine: true, exp: "trials", merge: "newer", about: "the timed trials' ratings and boards" },
  training: { mine: true, exp: "training", merge: "list", about: "the training boards and their results (train.js)" },
};
const DATA_HOOKS = {}; // key → { merge(here, there), stamp(value), upgrade(value) }, registered by the key's module

let DATA_NS = "";
// whose: "guest." has keys of its own for what is yours; "test." for everything, the settings too
const DATA_MODE = ["guest", "test"]; // which of them is on: the device's own, always
const keyOf = (k) => {
  const def = DATA_KEYS[k];
  if (!def) console.warn("not in DATA_KEYS:", k);
  return APP.id + "." + ((def && def.mine) || (DATA_NS === "test." && !DATA_MODE.includes(k)) ? DATA_NS : "") + k;
};
// Everything is wrapped in try/catch: in some views storage is turned off, and then the app only remembers in memory.
// Frozen: a wipe is done and the page reloads; until then nothing more is written (leaving the page saves the game in
// progress, which would put a guest's game back after ending guest mode).
const MEM = {};
let DATA_FROZEN = false;
const dataFreeze = () => (DATA_FROZEN = true);
const store = {
  get(k, d) {
    if (k in MEM) return MEM[k];
    try {
      const v = localStorage.getItem(keyOf(k));
      if (v != null) return (MEM[k] = JSON.parse(v));
    } catch (e) {}
    return d;
  },
  set(k, v) {
    MEM[k] = v;
    if (DATA_FROZEN) return true;
    try {
      localStorage.setItem(keyOf(k), JSON.stringify(v));
      return true;
    } catch (e) {
      return false; // typically: the storage is full
    }
  },
  del(k) {
    delete MEM[k];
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
    if (!DATA_FROZEN) localStorage.setItem(keyOf(k), s);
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
        if (DATA_MODE.includes(k) || (slim && (k === "daily" || k === "campex"))) continue;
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
const DATA_V = 7;
const upL = (L) => (typeof L === "number" && L >= 4 ? L + 1 : L); // numeric: the codes before 26 Nov. 2026, renumbered
const upLv = (x) => (typeof x === "number" && Math.floor(x / 100) >= 4 ? x + 100 : x);
const upKeys = (o) => {
  const n = {};
  for (const k in o || {}) n[/^\d+$/.test(k) ? upL(+k) : k] = o[k];
  return n;
};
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
};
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
  const v = dataVersion();
  if (v < DATA_V) {
    const d = { start: true, history: games, current: store.get("current", null), ui, settings };
    for (const [k, def] of Object.entries(DATA_KEYS)) if (def.exp && k !== "history") d[def.exp] = store.get(k, null);
    dataUpgrade(d, v);
    for (const [k, def] of Object.entries(DATA_KEYS)) if (def.exp && k !== "history" && d[def.exp] != null) store.set(k, d[def.exp]);
    saveGames(true);
    if (d.current) store.set("current", d.current);
    saveUi();
    saveSettings();
    if (d.caches) store.del("daily");
  }
  store.set("dataV", DATA_V);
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
// typFor(g): your normal seconds per technique for a game's scope (analysis.js typicalTimes), for judging an export's
// older moves again
function dataImport(d, typFor) {
  dataUpgrade(d, d.dataV || (d.levelsV >= 2 ? 2 : 1)); // the export's shape moved to this version's
  let added = 0,
    filled = 0;
  for (const [k, def] of Object.entries(DATA_KEYS)) {
    if (!def.exp || d[def.exp] == null) continue;
    if (def.merge === "games") {
      const byId = new Map(games.map((g) => [g.id, g]));
      const add = d.history.filter((g) => g && g.id && !byId.has(g.id) && typeof g.ms === "number");
      // a game here whose moves were cleared before its step log was kept (16 Dec. 2026) has neither: the export's moves
      // or step log give it one, so it feeds Skill again. Only where both are missing here. Moves analysed by an older
      // version are judged again first (route.js judgeMoves; 17 Dec. 2026: a long search is no longer taken for time
      // away), so the log holds today's judgement; their techniques stay the export's.
      for (const g of d.history) {
        const h = g && byId.get(g.id);
        if (!h || h.moves || h.stepLog) continue;
        const fresh = g.moves && g.moves.length && g.rfit !== routeVer() ? Object.assign({}, g, { moves: judgeMoves(g.moves.map((m) => Object.assign({}, m)), typFor && typFor(g)) }) : g;
        const log = g.stepLog || smStepLog(fresh);
        if (log) {
          h.stepLog = log;
          filled++;
        }
      }
      games = games.concat(add).sort((a, b) => (a.end < b.end ? -1 : 1));
      ARCH_N = 0; // the order may have changed: rewrite all of it
      saveGames(true);
      added = add.length;
      continue;
    }
    const hook = DATA_HOOKS[k] || {},
      here = store.get(k, null);
    const there = hook.upgrade ? hook.upgrade(d[def.exp]) : d[def.exp];
    store.set(k, hook.merge ? hook.merge(hook.upgrade ? hook.upgrade(here) : here, there) : DATA_MERGE[def.merge](here, there, k));
  }
  return { added, filled };
}
// "Reset statistics": your games and what is computed from them
function dataReset() {
  games = [];
  saveGames(true);
  for (const [k, def] of Object.entries(DATA_KEYS)) if (def.reset && def.merge !== "games" && k !== "archive") store.del(k);
}
