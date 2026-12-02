// Practice drills: short rounds of five boards where one technique is the next step. Find the pattern, then use it.
// The boards come from drillgen.js (in the background worker). While you play, the screen shows only the board and the task:
// no clock, no level, no nudges. Your rating adapts quietly after each board, and what it means comes after the round: the
// score, your rating after each round, which boards moved it, and all your techniques.
// Fun without pull: no badges or streaks, and the round always ends after five boards with going back as the main button.
// The practice games (games.js) use the same rounds, ratings and screens; D.L is then the game's name instead of a level.

const DRILL_ROUND = 5,
  DRILL_MAX = 6, // board levels per drill (GAME.drillLevels)
  DRILL_TOP = 7; // the board ladder, 1.0 to 7.0: the whole part picks the board level (1 to 6), the decimals move inside it
let D = null; // the round in progress: { L, r0, res: [], cur, next, nextLv, token, over }

// ---------- The rating (2 Dec. 2026): a chess-puzzle rating on the board ladder (rating.js, Glicko-1), the drills and the
// practice games only (the ordinary games have Skill, Focus and Performance). Each board is judged against its own
// difficulty, not your level: a result from 0 to 1 (found within the normal time for that board step: 1; three times it or
// slower: 0; "Show me": 0), with a quarter of the time added per wrong tap, and never above 1, so the speed your fingers
// allow never pulls you down. The rating moves by how much better or worse the board went than it predicted, times how
// unsure it is: very unsure at first (it moves about a step per board), surer with every board (after 20 boards one
// botched board moves it a seventh of a step), unsure again after a break. It starts in the middle of the ladder. The next
// board is one you would make about three times in four (at first, while it is unsure, one you would make half the time:
// harder boards until the trend levels). It is shown as your step on the board ladder, 1 to 6: the boards themselves.
// A board you were away for (over six times the normal time and a minute) does not count. Before 2 Dec. 2026: a level
// 0 to 10 of speed as a share of par, judged against your level, so most players started at 0 and stayed there.
const PRAC_PTS = 200, // rating points per step of the board ladder
  PRAC_R0 = 4 * PRAC_PTS, // the middle of the ladder (1.0 to 7.0)
  PRAC_RD0 = 350, // the uncertainty at the start: the first board moves it about a step
  PRAC_RDMIN = 60,
  PRAC_DAY = 20, // the uncertainty grows by this per day without a board (added as squares)
  PRAC_ORD = 100, // a board's difficulty is known to within half a step
  PRAC_SETTLED = 120, // surer than this: the next board is one you make three times in four; before, half the time
  PRAC_ZERO = 3, // the result falls to 0 at this many times the normal time
  PRAC_AWAY = 6, // over this many times the normal time, and PRAC_AWAY_S seconds: you were away, the board does not count
  PRAC_AWAY_S = 60;
const ladOf = (r) => Math.max(1, Math.min(DRILL_TOP - 0.01, r / PRAC_PTS)); // a rating as a place on the ladder
const pracAged = (s, now = Date.now()) => glickoAged(s, now, PRAC_DAY, PRAC_RD0);
// The ladder place of the next board: the one you make three times in four, or half the time while the rating is unsure
function pracNext(s) {
  const a = pracAged(s);
  return ladOf(glickoAt(a.r, a.rd > PRAC_SETTLED ? 0.5 : 0.75, PRAC_ORD));
}
// A board's result from its time against the normal for it (x = time ÷ normal, wrong taps added): 1 at the normal or
// faster, 0 at PRAC_ZERO times it
const pracResult = (x) => Math.max(0, Math.min(1, 1 - Math.log(Math.max(1e-9, x)) / Math.log(PRAC_ZERO)));
// Par per board in seconds, on a 6×6 board: a first look at the new board, plus a time per find (a drill has one find;
// the games count theirs: numbers to place, new numbers, cells, the count; Quick call: per claim). Bigger boards scale by
// (cells/36)^0.45, as in the time curve, and a game can scale all of it (GAME.parScale: Sudoku). Provisional, 25 Nov 2026:
// from one player's practice log (77 boards) at the lowest levels; to be calibrated on more boards. A technique's par is in
// the technique table (TT.par); the games' here.
const PAR = {
  cascade: { look: 1.5, per: 0.75 }, // per number, without choosing it on the pad
  changed: { look: 1.5, per: 1.4 },
  sweep: { look: 2.5, per: 0.8 },
  count: { look: 3, per: 2.5 },
  quick: { look: 0, per: 3.7 }, // per claim
};
const parSize = (c) => Math.pow((c.b.rows * c.b.cols) / 36, 0.45) * (GAME.parScale || 1);
function parOf(L, c) {
  const p = (isGame(L) ? PAR[L] : TT.par(L)) || TT.par(TT.code("triples")),
    finds = isGame(L) && PG[L].finds ? Math.max(1, PG[L].finds(c)) : 1;
  return (p.look + p.per * finds) * parSize(c);
}

// ---------- stored per drill: the rating (r, rd, n, t: the last board), the rating after each round, and a log of boards
// Ratings from before 2 Dec. 2026 were a level 0 to 10 (v 2; before 25 Nov. 2026 a place on the ladder, v 1): the level
// becomes the ladder place that got the same boards, as a rating that is not very sure (the history says something).
function drillMigrate(s) {
  if (!s || s.v === 3) return s;
  const lv1 = (x) => (s.v === 2 ? x : (x || 1) + 2), // a v-1 ladder place as a v-2 level
    lad = (lv) => Math.max(1, Math.min(DRILL_TOP - 0.01, lv1(lv) - 2)),
    log = (s.log || []).map((x) => Object.assign({}, x, { lv: Math.round(lad(x.lv) * 100) / 100 })),
    last = log.length ? log[log.length - 1].d : null,
    rounds = Object.entries(s.days || {})
      .sort((a, b) => (a[0] < b[0] ? -1 : 1))
      .map(([d, x]) => ({ d, r: Math.round(lad(x) * PRAC_PTS) }));
  return { v: 3, r: Math.round(lad(s.lv != null ? s.lv : 3) * PRAC_PTS), rd: log.length >= 20 ? 100 : 200, n: log.length, t: last ? last + "T12:00:00" : null, rounds, log };
}
// Practice from another device (an import, data.js): the logs and rounds are joined, and the rating is taken from the
// device that practised last
function drillMerge(here, there) {
  const all = Object.assign({}, here || {});
  for (const L of Object.keys(there || {})) {
    const a = drillMigrate(all[L]),
      b = drillMigrate(there[L]);
    if (!b || !Array.isArray(b.log)) continue;
    if (!a) {
      all[L] = b;
      continue;
    }
    const join = (x, y, n) => {
      const seen = new Set();
      return (x || [])
        .concat(y || [])
        .filter((e) => {
          const k = JSON.stringify(e);
          return seen.has(k) ? false : seen.add(k);
        })
        .sort((p, q) => (p.d < q.d ? -1 : p.d > q.d ? 1 : 0))
        .slice(-n);
    };
    const newer = (b.t || "") > (a.t || "") ? b : a;
    all[L] = Object.assign({}, newer, { log: join(a.log, b.log, 400), rounds: join(a.rounds, b.rounds, 200) });
  }
  return all;
}
DATA_HOOKS.drills = {
  merge: drillMerge,
  // levels from before 2 Dec. 2026 into ratings
  upgrade: (all) => Object.fromEntries(Object.entries(all || {}).map(([L, s]) => [L, drillMigrate(s)])),
};
function drillAll() {
  const all = store.get("drills", {});
  if (!Object.values(all).some((s) => s && s.v !== 3)) return all;
  const m = {};
  for (const k in all) m[k] = drillMigrate(all[k]);
  store.set("drills", m);
  return m;
}
const drillNew = () => ({ v: 3, r: PRAC_R0, rd: PRAC_RD0, n: 0, t: null, rounds: [], log: [] });
function drillOf(L) {
  const s = drillAll()[L];
  return s ? Object.assign(drillNew(), s) : drillNew();
}
function drillPut(L, s) {
  const all = Object.assign({}, drillAll());
  all[L] = s;
  store.set("drills", all);
}
const drillWhole = (lv) => Math.max(1, Math.min(DRILL_MAX, Math.floor(lv + 1e-9)));
// The board for a ladder place: its whole part picks the board level; the decimals move the position later into the empty
// cells (more empty cells to scan), up to half the level's range at .9
function drillSpec(L, lad) {
  const lv = Math.max(1, Math.min(DRILL_TOP - 0.01, lad)),
    base = (isGame(L) ? GAME.games[L] : L === TT.SINGLES ? GAME.drillSingles : GAME.drillLevels)[drillWhole(lv) - 1],
    f = Math.max(0, Math.min(0.9, lv - drillWhole(lv))),
    [lo, hi] = base.empty,
    sh = f * 0.5 * (hi - lo);
  return Object.assign({}, base, { empty: [Math.min(0.9, lo + sh), Math.min(0.95, hi + sh)] });
}
const ladTxt = (r) => dec(Math.floor(ladOf(r) * 10 + 1e-6) / 10); // a rating as shown: the step, one decimal
const sameBoards = (a, b) => drillWhole(a) === drillWhole(b); // two ladder places that get the same board level
const drillName = (L) => (isGame(L) ? PG[L].name() : cap(TT.lower(L)));
const roundLen = (L) => (isGame(L) && PG[L].round) || DRILL_ROUND;
// a drill or game from a data-drill attribute: "3" is a technique, "cascade" a game
const drillKey = (v) => (/^\d+$/.test(v) ? +v : v);

// ---------- boards from the background worker (in the page if it cannot start)
let drillWorker = null,
  drillWait = {};
function drillFetch(L, lv) {
  const req = { type: isGame(L) ? "game" : "drill", L, game: L, spec: drillSpec(L, lv), seed: (Math.random() * 1e9) >>> 0, budget: 2500 };
  return askWorker(req, (r) => (r.type === "game" ? findGame(E, r) : findDrill(E, r)));
}
// A request to the practice worker (drills, practice games, the campaign's example boards), done in the page (inPage) if the
// worker cannot start. Resolves with the board it found (or null).
function askWorker(req, inPage) {
  req.id = Math.random().toString(36).slice(2);
  return new Promise((resolve) => {
    const local = () => setTimeout(() => resolve(inPage(req)), 30);
    try {
      if (!drillWorker) {
        drillWorker = newWorker();
        drillWorker.onmessage = (e) => {
          const w = drillWait[e.data.id];
          if (!w) return;
          delete drillWait[e.data.id];
          w.resolve(e.data.board);
        };
        drillWorker.onerror = () => {
          drillWorker = null;
          const ws = drillWait;
          drillWait = {};
          Object.values(ws).forEach((w) => w.resolve(w.inPage(w.req)));
        };
      }
      drillWait[req.id] = { req, resolve, inPage };
      drillWorker.postMessage(req);
    } catch (e) {
      local();
    }
  });
}

// One board kept ready for the next round of each drill, fetched while the last board of a round is played, so a round
// does not start with a wait (Sudoku triples can take seconds to find). Kept on the device; used if its whole level fits.
let drillStash = null;
function stashFetch(L, lv) {
  drillFetch(L, lv).then((b) => {
    if (!b) return;
    drillStash = drillStash || store.get("drillstash", {});
    drillStash[L] = { v: 3, lv, b };
    store.set("drillstash", drillStash);
  });
}
function stashTake(L, lv) {
  drillStash = drillStash || store.get("drillstash", {});
  const st = drillStash[L];
  if (!st || !st.b || st.v !== 3 || !sameBoards(st.lv, lv)) return null;
  delete drillStash[L];
  store.set("drillstash", drillStash);
  return Promise.resolve(st.b);
}

// ---------- a round
function startDrill(L) {
  const s = drillOf(L),
    lad = pracNext(s);
  D = { L, r0: s.r, res: [], cur: null, next: stashTake(L, lad) || drillFetch(L, lad), nextLv: lad, token: 0, over: false };
  go("drill");
  drillNext();
}
function drillNext() {
  const s = drillOf(D.L),
    lad = pracNext(s);
  // the board fetched in advance fits unless the board level changed since (a few tenths only move the position a little)
  const p = D.next && sameBoards(D.nextLv, lad) ? D.next : drillFetch(D.L, lad);
  D.cur = null;
  const tok = ++D.token;
  renderDrill();
  p.then((b) => {
    if (!D || D.token !== tok) return;
    if (!b) {
      D.cur = { failed: true };
      renderDrill();
      return;
    }
    D.cur = drillBoard(b, lad);
    if (D.res.length + 1 < roundLen(D.L)) {
      D.next = drillFetch(D.L, lad);
      D.nextLv = lad;
    } else {
      D.next = null;
      stashFetch(D.L, lad); // the first board of the next round
    }
    renderDrill();
  });
}
function drillBoard(b, lv) {
  const tu = createTutor(E.makeGeometry(b.rows, b.cols), b.region);
  const size = {};
  b.region.forEach((r) => (size[r] = (size[r] || 0) + 1));
  const P2 = { d: { rows: b.rows, cols: b.cols, region: b.region, givens: b.givens }, maxR: Math.max(...Object.values(size)), sol: b.sol };
  const known = b.known.slice();
  const game = isGame(D.L);
  const c = {
    b,
    lv,
    spec: drillSpec(D.L, lv),
    P2,
    tu,
    known,
    cand: tu.fromKnown(known).cand,
    apps: !game && TT.beyond(D.L) ? tu.drillApps(known, D.L) : [],
    easy: D.L === TT.SINGLES ? tu.easyList(known).map(([cell, v]) => ({ cell, v })) : [],
    phase: D.L === TT.SINGLES ? "use" : "find",
    sel: [],
    wrong: 0,
    penalty: 0,
    app: null,
    placed: null,
    t0: performance.now(),
    hiddenMs: 0,
    flash: null,
    msg: "",
  };
  if (game) PG[D.L].init(c);
  return c.failed ? { failed: true } : c;
}
// a wrong tap: the cells flash red for a moment and it costs a quarter of the expected time
function drillFlash(c, cells) {
  plog(c, "wrong");
  c.wrong++;
  c.flash = cells;
  renderDrill();
  setTimeout(() => {
    if (c.flash === cells) (c.flash = null), renderDrill();
  }, 650);
}
// the time you spend away from the app does not count
let drillHiddenAt = 0;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) drillHiddenAt = performance.now();
  else if (drillHiddenAt && D && D.cur && D.cur.phase && D.cur.phase !== "done") D.cur.hiddenMs += performance.now() - drillHiddenAt;
});

function drillTap(cell) {
  const c = D && D.cur;
  if (!c || !c.phase || c.phase === "done") return;
  plog(c, "tap", cell);
  if (isGame(D.L)) return PG[D.L].tap(c, cell);
  if (c.known[cell]) return;
  const flash = (cells) => drillFlash(c, cells);
  if (c.phase === "find") {
    const at = c.sel.indexOf(cell);
    c.msg = "";
    if (at >= 0) {
      c.sel.splice(at, 1);
      renderDrill();
      return;
    }
    c.sel.push(cell);
    const key = (cells) => cells.slice().sort((x, y) => x - y).join(",");
    const k = key(c.sel),
      same = c.apps.filter((a) => key(a.cells) === k),
      useful = same.find((a) => a.gives.length);
    if (useful) {
      c.app = useful;
      c.phase = "use";
      plog(c, "found");
      c.pop = true;
      renderDrill();
      return;
    }
    // a real pattern that gives nothing: say so, unless a bigger useful one starts with the same cells
    if (same.length && !c.apps.some((a) => a.gives.length && a.cells.length > c.sel.length && c.sel.every((x) => a.cells.includes(x)))) {
      c.msg = tr("That pattern is real, but it gives no number here. Find another.");
      c.sel = [];
      renderDrill();
      return;
    }
    // no pattern starts with these cells: a miss-tap
    if (!c.apps.some((a) => c.sel.every((x) => a.cells.includes(x)))) {
      const cells = c.sel.slice();
      c.sel = [];
      flash(cells);
      return;
    }
    renderDrill();
    return;
  }
  const gives = D.L === TT.SINGLES ? c.easy : c.app.gives;
  const g = gives.find((x) => x.cell === cell);
  if (g) {
    c.placed = g;
    drillFinish(false);
    return;
  }
  // a number one step later (it needs one of the right ones first) is not wrong, just not yet: say so, no cost
  if (followOn(c, gives, cell)) {
    c.msg = tr("{cell} comes one step later: it needs one of the other numbers first.", { cell: drillNm(c, cell) });
    renderDrill();
    return;
  }
  flash([cell]);
}
const drillNm = (c, i) => "abcdefghij"[i % c.b.cols] + (Math.floor(i / c.b.cols) + 1);
// Does the cell become easy once the given numbers are placed? (with the pattern's eliminations, when there is one)
function followOn(c, gives, cell) {
  if (c.known[cell]) return false;
  const after = c.known.slice();
  gives.forEach((x) => (after[x.cell] = x.v));
  return c.tu.easyList(after).some(([i]) => i === cell);
}
function drillShow() {
  const c = D && D.cur;
  if (!c || !c.phase || c.phase === "done") return;
  if (isGame(D.L)) return PG[D.L].show(c);
  const h = c.tu.easiest(c.known);
  c.shown = h;
  c.placed = h ? { cell: h.cell, v: h.v } : null;
  drillFinish(true);
}
function drillSkip() {
  const c = D && D.cur;
  if (!c || !c.phase || c.phase === "done") return;
  plog(c, "skip");
  plogSave(c, null, "skip");
  D.res.push({ verdict: "skip" });
  if (D.res.length >= roundLen(D.L)) {
    D.over = true;
    pracRoundEnd();
  }
  D.over ? renderDrill() : drillNext();
}
// Each board against the normal time for its step (par, see The rating above): the result from 0 to 1, then the rating
// moves against the board's place on the ladder. A board you were away for does not count.
function drillFinish(miss) {
  const c = D.cur;
  c.phase = "done";
  c.pop = true;
  let sec = Math.max(0.5, (performance.now() - c.t0 - c.hiddenMs) / 1000);
  const pg = isGame(D.L) ? PG[D.L] : {};
  // a game can leave finger work out of the time (Cascade: choosing the number after the cell)
  if (pg.measured) sec = pg.measured(c, sec);
  const par = parOf(D.L, c),
    x = pg.score ? pg.score(c) : (sec * (1 + 0.25 * c.wrong + (c.penalty || 0))) / par,
    away = !miss && !pg.score && sec >= Math.max(PRAC_AWAY_S, PRAC_AWAY * par), // a game with its own score has a fixed time
    res = miss ? 0 : pracResult(x);
  const s = drillOf(D.L),
    before = s.r,
    now = new Date();
  if (!away) {
    const a = glickoAdd(pracAged(s, +now), c.lv * PRAC_PTS, res, { ord: PRAC_ORD, rdMin: PRAC_RDMIN });
    Object.assign(s, { r: Math.round(a.r), rd: Math.round(a.rd), n: a.n, t: now.toISOString() });
  }
  const verdict = miss ? "miss" : away ? "away" : res >= 0.75 ? "quick" : res >= 0.25 ? "ok" : "slow";
  s.log = (s.log || [])
    .concat([{ d: dayKey(now), lv: Math.round(c.lv * 100) / 100, s: Math.round(sec * 10) / 10, w: c.wrong, r: verdict, p: Math.round(par * 10) / 10, x: Math.round(res * 100) / 100, dr: s.r - before }])
    .slice(-400);
  drillPut(D.L, s);
  D.res.push({ verdict, sec, exp: par, wrong: c.wrong, lv: c.lv, res, dr: s.r - before, board: c });
  plogSave(c, { sec, exp: par }, verdict);
  if (D.res.length >= roundLen(D.L)) pracRoundEnd();
  renderDrill();
}
// A round's end: the rating after it, for the chart (each round, not each day's last)
function pracRoundEnd() {
  if (D.saved) return;
  D.saved = true;
  const s = drillOf(D.L);
  s.rounds = (s.rounds || []).concat([{ d: new Date().toISOString(), r: s.r, rd: s.rd }]).slice(-200);
  drillPut(D.L, s);
}

// ---------- drawing
function drillBoardSvg(c) {
  if (isGame(D.L)) {
    const v = PG[D.L].view(c),
      color = v.color || {};
    if (!v.color) c.known.forEach((x, i) => x && !c.b.givens[i] && (color[i] = "var(--ink)"));
    return miniBoard(c.P2, c.known, v.hv, v.marks || null, v.head || {}, { color, label: tr("The practice board") });
  }
  const color = {};
  c.known.forEach((v, i) => {
    if (v && !c.b.givens[i]) color[i] = "var(--ink)";
  });
  const hv = { pattern: [], target: [], bad: c.flash || [], cand: {}, strike: {} };
  const showCand = TT.beyond(D.L) && c.spec.pencil;
  if (showCand) c.known.forEach((v, i) => !v && (hv.cand[i] = c.cand[i]));
  let marks = null;
  if (c.phase === "find") hv.pattern = c.sel;
  if (c.phase === "use" && c.app) hv.pattern = c.app.cells;
  if (c.phase === "done") {
    if (c.shown) {
      const kv = keyView(c.shown);
      Object.assign(hv, { pattern: kv.pattern || [], target: kv.target || [], strike: kv.strike || {}, outline: kv.outline || null }); // the text can name "the outlined region"
      if (kv.cand) for (const k in kv.cand) hv.cand[k] = kv.cand[k];
    } else if (c.app) {
      hv.pattern = c.app.cells;
      c.app.targets.forEach((t) => {
        hv.target.push(t.cell);
        hv.cand[t.cell] = c.cand[t.cell];
        hv.strike[t.cell] = t.mask;
      });
    }
    if (c.placed) {
      hv.target = hv.target.concat([c.placed.cell]);
      delete hv.cand[c.placed.cell];
      marks = { c: c.placed.cell, v: c.placed.v, col: "var(--indigo)" };
    }
  }
  return miniBoard(c.P2, c.known, hv, marks, {}, { color, label: tr("The practice board") });
}
function drillSegs() {
  let s = "";
  for (let i = 0; i < roundLen(D.L); i++) {
    const r = D.res[i];
    s += `<i class="${r ? (r.verdict === "skip" ? "skip" : r.verdict === "miss" ? "miss" : "on") : i === D.res.length ? "now" : ""}"></i>`;
  }
  return `<div class="dsegs" aria-hidden="true">${s}</div>`;
}
function renderDrill() {
  if (!D) return;
  $("drillTitle").textContent = drillName(D.L);
  const at = D.res.length + (D.cur && D.cur.phase === "done" ? 0 : 1);
  const pg = isGame(D.L) ? PG[D.L] : {};
  $("drillCount").textContent = D.over ? "" : pg.count && D.cur && D.cur.phase ? pg.count(D.cur) : Math.min(roundLen(D.L), at) + " / " + roundLen(D.L);
  const body = $("drillBody");
  if (D.over) {
    body.innerHTML = drillSummaryHtml();
    bindDrillSummary(body);
    return;
  }
  const c = D.cur;
  if (!c) {
    body.innerHTML = drillSegs() + `<div class="dwait"><div class="spinner" aria-hidden="true">${esc((document.querySelector(".hero .stamp") || {}).textContent || "")}</div>${tr("Finding a board …")}</div>`;
    return;
  }
  if (c.failed) {
    body.innerHTML =
      drillSegs() +
      `<p class="dwait">${tr("No board turned up this time.")}</p><div class="actions"><button class="primary" type="button" id="dRetry">${tr("Try again")}</button></div>`;
    body.querySelector("#dRetry").onclick = () => drillNext();
    return;
  }
  const [title, line] = isGame(D.L) ? ["", ""] : GAME.drillFind[D.L];
  let task;
  if (isGame(D.L)) task = PG[D.L].task(c);
  else if (c.phase === "find") task = `<h3>${title}</h3><p>${line}</p>`;
  else if (c.phase === "use")
    task = D.L === TT.SINGLES ? `<h3>${title}</h3><p>${line}</p>` : `<h3>${tr("Now use it")}</h3><p>${tr("Tap the cell that gets a number.")}</p>`;
  else {
    // the text explains what is on the board: the pattern you found (or the one "Show me" found)
    let text = "";
    if (c.app && !c.shown) text = c.app.text;
    else {
      const h = c.shown || (c.placed ? c.tu.explainMove(c.known, c.placed.cell, c.placed.v) : null),
        kv = h ? keyView(h) : null;
      text = viewText(kv);
    }
    const nm = (i) => "abcdefghij"[i % c.b.cols] + (Math.floor(i / c.b.cols) + 1);
    task =
      `<h3 class="${c.shown ? "" : "ok"}">${c.shown ? tr("Here it is") : "✓ " + nm(c.placed.cell) + " = " + c.placed.v}</h3>` +
      (text ? `<p>${esc(text)}</p>` : "");
  }
  const fb = c.flashRight === true ? " okflash" : c.flashRight === false ? " badflash" : "";
  c.flashRight = null;
  body.innerHTML =
    (pg.top ? pg.top(c) : drillSegs()) +
    `<div class="drillboard${c.pop ? " pop" : ""}${fb}${c.phase === "ready" ? " wait" : ""}" id="drillBoard">${drillBoardSvg(c)}</div>` +
    `<div class="drilltask" aria-live="polite">${task}${c.msg ? `<p class="dmsg">${esc(c.msg)}</p>` : ""}</div>` +
    (isGame(D.L) && PG[D.L].pad ? PG[D.L].pad(c) : "") +
    (c.phase === "done"
      ? `<div class="actions"><button class="primary big" type="button" id="dNext">${D.res.length >= roundLen(D.L) ? tr("See how it went") : tr("Next board")}</button></div>`
      : pg.noHelp
        ? ""
        : `<div class="dhelp"><button type="button" class="link" id="dShow">${isGame(D.L) && PG[D.L].showLabel ? PG[D.L].showLabel() : tr("Show me")}</button><button type="button" class="link" id="dSkip">${tr("Skip board")}</button></div>`);
  c.pop = false;
  const st = body.querySelector("#dqStart");
  if (st) st.onclick = () => PG[D.L].start(c);
  const nx = body.querySelector("#dNext");
  if (nx) {
    const drawn = performance.now();
    nx.onclick = (e) => !ghost(e, drawn) && (D.res.length >= roundLen(D.L) ? ((D.over = true), renderDrill()) : drillNext());
  }
  const sh = body.querySelector("#dShow");
  if (sh) sh.onclick = drillShow;
  const sk = body.querySelector("#dSkip");
  if (sk) sk.onclick = drillSkip;
}

// ---------- after the round
// The rating after each of the latest 30 rounds, as a place on the ladder (1 to 6), with its likely range (one rd either
// side) as a band and a dot per round. The axis is always the whole ladder.
function drillChart(s) {
  const pts = (s.rounds || []).slice(-30);
  if (pts.length < 2) return "";
  const W = 308,
    x0 = 16,
    top = 8,
    bottom = 108;
  const y = (l) => bottom - ((Math.max(1, Math.min(DRILL_TOP, l)) - 1) / (DRILL_TOP - 1)) * (bottom - top),
    x = (i) => x0 + (i * (W - x0)) / Math.max(1, pts.length - 1),
    w = (p) => (p.rd || 0) / PRAC_PTS;
  const band = pts.map((p, i) => x(i) + "," + y(ladOf(p.r) + w(p))).concat(pts.map((p, i) => x(i) + "," + y(ladOf(p.r) - w(p))).reverse());
  let grid = "",
    labels = "";
  for (let l = 1; l <= DRILL_MAX; l++) {
    grid += `M ${x0} ${y(l)} H ${W} `;
    labels += `<text x="0" y="${y(l)}" font-size="11" fill="var(--mute)" dominant-baseline="middle">${l}</text>`;
  }
  return (
    `<svg class="dchart" viewBox="0 0 316 132" role="img" aria-label="${esc(tr("Your step in {tech} after each round", { tech: isGame(D.L) ? drillName(D.L) : TT.lower(D.L) }))}">` +
    `<path d="${grid}" stroke="var(--grid)" stroke-width="1" fill="none"/>` +
    `<polygon points="${band.join(" ")}" fill="var(--indigo)" opacity="0.12"/>` +
    `<polyline points="${pts.map((p, i) => x(i) + "," + y(ladOf(p.r))).join(" ")}" stroke="var(--indigo)" stroke-width="2.5" fill="none" stroke-linejoin="round"/>` +
    `<path d="${pts.map((p, i) => `M ${x(i)} ${y(ladOf(p.r))} h 0.01`).join(" ")}" stroke="var(--indigo)" stroke-width="6" stroke-linecap="round" fill="none"/>` +
    labels +
    `<text x="${x0}" y="128" font-size="11" fill="var(--mute)">${tr("{n} rounds ago", { n: pts.length - 1 })}</text>` +
    `<text x="316" y="128" font-size="11" fill="var(--mute)" text-anchor="end">${tr("now")}</text></svg>`
  );
}
// What the next round looks like
function drillLevelText(L, lv) {
  const sp = drillSpec(L, lv),
    parts = [];
  const sizes = new Set((L === TT.SINGLES ? GAME.drillSingles : GAME.drillLevels).map((x) => x.size.join("x")));
  if (sizes.size > 1) parts.push(sp.size[1] + "×" + sp.size[0]);
  if (TT.beyond(L)) parts.push(sp.pencil ? tr("with pencil marks") : tr("without pencil marks"));
  const mid = (sp.empty[0] + sp.empty[1]) / 2;
  parts.push(mid < 0.45 ? tr("late in the puzzle") : mid < 0.62 ? tr("mid-puzzle") : tr("early in the puzzle"));
  if (L === TT.SINGLES && sp.opts) parts.push(sp.opts === 1 ? tr("only one easy number to find") : tr("at most {n} easy numbers to find", { n: sp.opts }));
  return parts.join(", ");
}
// Faster on the boards you play now than a week ago? Needs at least 3 boards of the level in each period.
function drillFaster(L, s) {
  if (isGame(L)) return "";
  const weekAgo = dayKey(new Date(Date.now() - 7 * 864e5)),
    lad = pracNext(s);
  const at = (s.log || []).filter((x) => sameBoards(x.lv, lad) && x.r !== "miss" && x.r !== "away");
  const now = at.filter((x) => x.d > weekAgo).map((x) => x.s),
    before = at.filter((x) => x.d <= weekAgo).map((x) => x.s);
  if (now.length < 3 || before.length < 3) return "";
  const a = median(before),
    b = median(now);
  if (b > 0.85 * a) return "";
  return tr("On the same boards you find {tech} faster than a week ago: {a} → {b}.", { tech: TT.lower(L), a: fmtS(a), b: fmtS(b) });
}
// six bars, one per step of the board ladder; the decimals fill part of the next one. lad: a ladder place (0: none)
function drillBars(lad) {
  let s = "";
  for (let i = 1; i <= DRILL_MAX; i++) {
    const f = Math.max(0, Math.min(1, lad - i + 1));
    s += f >= 1 ? `<i class="on"></i>` : f > 0 ? `<i style="--f:${Math.round(f * 100)}%"></i>` : `<i></i>`;
  }
  return `<span class="dbar" aria-hidden="true">${s}</span>`;
}
// All drills with their level; each row starts a round
function drillListHtml(cur) {
  return DRILL_TECHS.map((L) => {
    const s = drillOf(L),
      started = s.log && s.log.length;
    return (
      `<button type="button" class="drow${L === cur ? " cur" : ""}" data-drill="${L}"><span class="dname">${esc(drillName(L))}</span>` +
      drillBars(started ? ladOf(s.r) : 0) +
      `<span class="dlv">${started ? tr("step {n}", { n: ladTxt(s.r) }) : tr("new")}</span></button>`
    );
  }).join("");
}
// Which boards moved your rating, and why: the result against what the rating predicted, the time against the normal
// for that board (a board you were away for does not count)
function boardsLine() {
  const rs = D.res.filter((r) => r.verdict !== "skip"),
    note = isGame(D.L) && PG[D.L].paceNote ? `<p class="dpace">${PG[D.L].paceNote()}</p>` : "";
  // a game with its own score (Quick call) shows it above, against the normal for the boards
  if (!rs.length || (isGame(D.L) && PG[D.L].score)) return note;
  const why = (r) =>
    r.verdict === "miss"
      ? tr("shown")
      : r.verdict === "away"
        ? tr("not counted: you were away")
        : (r.wrong ? (r.wrong === 1 ? tr("found after a wrong tap") : tr("found after {n} wrong taps", { n: r.wrong })) : tr("found")) +
          ", " +
          tr("{t}, normal there {n}", { t: fmtS(r.sec), n: fmtS(r.exp) });
  const mv = (d) => (!d ? "±0" : (d > 0 ? "+" : "−") + dec(Math.abs(d) / PRAC_PTS, 2));
  return (
    `<ul class="dboards">` +
    D.res
      .map((r, i) => (r.verdict === "skip" ? "" : `<li><b>${tr("Board {k}", { k: i + 1 })}</b> ${esc(why(r))} <span class="ddr">${mv(r.dr)}</span></li>`))
      .join("") +
    `</ul>` +
    note
  );
}
function drillSummaryHtml() {
  const s = drillOf(D.L),
    done = D.res.filter((r) => r.verdict !== "miss" && r.verdict !== "skip").length,
    n = roundLen(D.L),
    game = isGame(D.L);
  const marks = D.res
    .map((r) => {
      const cls = { quick: "q", ok: "k", slow: "s", miss: "m", skip: "x", away: "x" }[r.verdict];
      return `<span class="dmark ${cls}">${r.verdict === "miss" ? "×" : r.verdict === "skip" ? "–" : "✓"}</span>`;
    })
    .join("");
  const missAt = D.res.findIndex((r) => r.verdict === "miss");
  const now = ladTxt(s.r),
    was = ladTxt(D.r0);
  const change = now === was ? tr("same as before") : s.r > D.r0 ? tr("up from {n}", { n: was }) : tr("down from {n}", { n: was });
  const faster = drillFaster(D.L, s);
  const inGame = P && !solved && meta;
  return (
    `<div class="dsum">` +
    (game && PG[D.L].scoreHtml && D.res[0] && D.res[0].board
      ? `<div class="dscore">${PG[D.L].scoreHtml(D.res[0].board)}</div>` +
        (PG[D.L].misses(D.res[0].board).length
          ? `<button type="button" class="link dagain" id="dMisses">${tr("See what you got wrong ({n})", { n: PG[D.L].misses(D.res[0].board).length })}</button>`
          : "")
      : `<div class="dscore"><div><b>${tr("{k} of {n}", { k: done, n })}</b><span>${tr("this round")}</span></div>` +
        `<div class="dmarks" role="img" aria-label="${esc(tr("{k} of {n} boards found", { k: done, n }))}">${marks}</div></div>` +
        (missAt >= 0 ? `<button type="button" class="link dagain" id="dAgain">${tr("See board {k} again", { k: missAt + 1 })}</button>` : "")) +
    boardsLine() +
    `<div class="panelcard dlevel"><div class="dlhead"><b>${tr("{tech}: step {n}", { tech: drillName(D.L), n: now })}</b><span>${change}</span></div>` +
    drillChart(s) +
    `<p>${faster ? esc(faster) + " " : ""}${esc(tr("Next round: {what}.", { what: game ? gameLevelText(D.L, pracNext(s)) : drillLevelText(D.L, pracNext(s)) }))}</p></div>` +
    (game
      ? `<h3 class="dhead">${tr("Your games")}</h3><div class="dlist">${gameListHtml(D.L)}</div>`
      : `<h3 class="dhead">${tr("Your techniques")}</h3><div class="dlist">${drillListHtml(D.L)}</div>`) +
    `<div class="actions"><button class="primary big" type="button" id="dBack">${inGame ? tr("Back to your puzzle") : tr("Done")}</button>` +
    `<button class="secondary" type="button" id="dAnother">${tr("Another round")}</button></div></div>`
  );
}
function bindDrillSummary(root) {
  root.querySelector("#dBack").onclick = () => {
    const inGame = P && !solved && meta;
    D = null;
    go(inGame ? "game" : "home", { back: true });
  };
  root.querySelector("#dAnother").onclick = () => startDrill(D.L);
  root.querySelectorAll("[data-drill]").forEach((b) => (b.onclick = () => startDrill(drillKey(b.dataset.drill))));
  const ms = root.querySelector("#dMisses");
  if (ms)
    ms.onclick = () => {
      const c = D.res[0].board,
        list = PG[D.L].misses(c);
      openSheet(
        `<h2>${tr("What you got wrong")}</h2>` +
          list.slice(0, 8).map((a) => PG[D.L].missHtml(a)).join("") +
          (list.length > 8 ? `<p class="sub">${tr("and {n} more", { n: list.length - 8 })}</p>` : "") +
          `<div class="actions"><button class="secondary" type="button" id="dClose">${tr("Close")}</button></div>`,
        (b) => (b.querySelector("#dClose").onclick = closeSheet),
      );
    };
  const ag = root.querySelector("#dAgain");
  if (ag)
    ag.onclick = () => {
      const r = D.res.find((x) => x.verdict === "miss");
      const c = r && r.board;
      if (!c) return;
      const h = isGame(D.L) ? null : c.shown,
        kv = h ? keyView(h) : null;
      openSheet(
        `<h2>${esc(isGame(D.L) ? drillName(D.L) : GAME.drillFind[D.L][0])}</h2><div class="drillboard">${drillBoardSvg(c)}</div>` +
          (isGame(D.L) ? `<div class="drilltask">${PG[D.L].task(c)}</div>` : viewText(kv) ? `<p>${esc(viewText(kv))}</p>` : "") +
          `<div class="actions"><button class="secondary" type="button" id="dClose">${tr("Close")}</button></div>`,
        (b) => (b.querySelector("#dClose").onclick = closeSheet),
      );
    };
}

// ---------- where practice starts: home, the solved sheet and the statistics
// The suggestion: what to practise next (statui.js whatToPractise, the same answer everywhere); a technique without a
// drill is practised on training boards (train.js)
function drillSuggest() {
  const w = whatToPractise();
  return w ? w : { L: TT.code("pairs"), why: "start" };
}
// Start practising a technique: its drill, or training boards for the chains and what-ifs
const practise = (L) => (DRILL_TECHS.includes(L) || isGame(L) ? startDrill(L) : trainStart(L, "practice"));
// The practice sheet (from home): the suggested drill first, then all of them. sg: drillSuggest()
function drillChooser(sg) {
  openSheet(
    `<h2>${tr("Practice")}</h2>` +
      (sg && sg.L
        ? `<button class="primary big" type="button" id="dcSuggest">${esc(drillName(sg.L))}</button>` +
          `<p class="sub">${sg.why === "basics" ? tr("The easy numbers are where you have most to gain") : sg.why === "skill" ? tr("Where your Skill has most to gain") : sg.why === "campaign" ? tr("The campaign's next step") : tr("5 boards, a few minutes")}</p>`
        : "") +
      `<h3 class="dhead">${tr("Techniques")}</h3><p class="sub">${tr("Five boards where one technique is the next step.")}</p>` +
      `<div class="dlist">${drillListHtml(null)}</div>` +
      `<h3 class="dhead">${tr("Chains and what-ifs")}</h3><p class="sub">${tr("A whole board that starts where the technique is next. Not part of the statistics.")}</p>` +
      `<div class="dlist">${trainListHtml()}</div>` +
      `<h3 class="dhead">${tr("Games")}</h3><div class="dlist">${gameListHtml(null, true)}</div>` +
      `<div class="actions"><button class="secondary" type="button" id="dcClose">${tr("Cancel")}</button></div>`,
    (b) => {
      b.querySelectorAll("[data-drill]").forEach(
        (x) =>
          (x.onclick = () => {
            closeSheet();
            startDrill(drillKey(x.dataset.drill));
          }),
      );
      b.querySelectorAll("[data-train]").forEach(
        (x) =>
          (x.onclick = () => {
            closeSheet();
            trainStart(+x.dataset.train, "practice");
          }),
      );
      b.querySelector("#dcClose").onclick = closeSheet;
      const s = b.querySelector("#dcSuggest");
      if (s)
        s.onclick = () => {
          closeSheet();
          practise(sg.L);
        };
    },
  );
}
// For the statistics (Technique tab): the level per drill, once you have practised
function drillPanel() {
  const played = (k) => (drillOf(k).log || []).length > 0;
  if (!DRILL_TECHS.some(played) && !PRACTICE_GAMES.some(played)) return "";
  return (
    `<div class="panelcard"><h3>${tr("Practice")}</h3>` +
    tldr(esc(tr("Your step on each board ladder.")), esc(tr("Your step on each drill's board ladder: 1 is the easiest boards, 6 the hardest. Each board is judged against the normal time for it: found in that time or faster counts fully, slower less, shown not at all. Your step moves a lot at first and little once it has settled. Tap one to practise it."))) +
    `<div class="dlist">${drillListHtml(null)}</div>` +
    (PRACTICE_GAMES.some(played) ? `<h3 class="dhead">${tr("Games")}</h3><div class="dlist">${gameListHtml(null)}</div>` : "") +
    `</div>`
  );
}
function bindDrillPanel(root) {
  root.querySelectorAll(".dlist [data-drill]").forEach((b) => (b.onclick = () => startDrill(drillKey(b.dataset.drill))));
}
$("drillBack").onclick = () => {
  const inGame = P && !solved && meta;
  D = null;
  go(backTo === "game" && inGame ? "game" : "home", { back: true });
};
// Number keys on a keyboard, like the game: the pad's numbers (Cascade, Count them), Escape lets go of the cell
document.addEventListener("keydown", (e) => {
  if (view !== "drill" || !D || !D.cur || !D.cur.phase || D.cur.phase === "done" || !$("sheet").hidden || !isGame(D.L)) return;
  const b = e.key >= "1" && e.key <= "9" && document.querySelector(`#drillBody .dpad [data-d="${e.key}"]`);
  if (b && !b.disabled) {
    PG[D.L].padTap(D.cur, +e.key);
    e.preventDefault();
  } else if (e.key === "Escape" && D.L === "cascade" && D.cur.sel != null) {
    D.cur.sel = null;
    renderDrill();
  }
});
// Quick call on a keyboard: ← or F for false, → or T for true, Enter to start
document.addEventListener("keydown", (e) => {
  if (view !== "drill" || !D || D.L !== "quick" || !D.cur || !D.cur.phase || !$("sheet").hidden) return;
  const c = D.cur;
  if (c.phase === "ready" && e.key === "Enter") return PG.quick.start(c);
  if (c.phase !== "find") return;
  if (e.key === "ArrowLeft" || e.key === "f" || e.key === "F") PG.quick.answer(c, false), e.preventDefault();
  else if (e.key === "ArrowRight" || e.key === "t" || e.key === "T") PG.quick.answer(c, true), e.preventDefault();
});
// Taps on the board, the number pad and true/false react on touch, like the main game (fastTap in play.js), through one
// listener on the practice view that survives every redraw. A tap is never lost because the button under the finger was
// redrawn, and the board answers as the finger lands instead of when it lifts.
let lastFast = 0,
  downAt = 0;
document.addEventListener("pointerdown", () => (downAt = performance.now()), true);
// The click that ends a touch can land on a button that the touch itself drew there ("Next board" appears where the
// last number was tapped): a click whose press began before the button existed is ignored. Keyboard clicks (detail 0)
// always count.
const ghost = (e, drawn) => e && e.detail !== 0 && downAt < drawn;
fastTap($("drillBody"), (e) => {
  const c = D && D.cur;
  if (!c || !c.phase || D.over || !e.target.closest) return;
  const pad = e.target.closest(".dpad [data-d]");
  if (pad) {
    if (!pad.disabled) (lastFast = performance.now()), PG[D.L].padTap(c, +pad.dataset.d);
    return;
  }
  const tf = e.target.closest(".dtf [data-tf]");
  if (tf) {
    lastFast = performance.now();
    PG[D.L].answer(c, tf.dataset.tf === "1");
    return;
  }
  const svg = e.target.closest("#drillBoard svg");
  if (!svg || !c.b) return;
  const cell = svgCellAt(svg, c.b.cols, c.b.rows, e);
  if (cell < 0) return;
  lastFast = performance.now();
  drillTap(cell);
});

// ---------- Temporary practice log (TODO.md: "Practice expects game speed on boards you have never seen")
// Every practice board with the time of each tap since the board appeared, to measure the first look at a new board:
// time to the first find against the later ones. Kept on this device, included in the export, the last 600 boards.
// Remove when the analysis is done.
const PLOG_MAX = 600;
function plog(c, kind, ...data) {
  if (!c || !c.t0) return;
  (c.ev = c.ev || []).push([Math.round(performance.now() - c.t0 - (c.hiddenMs || 0)), kind, ...data]);
}
function plogSave(c, times, verdict) {
  try {
    const log = store.get("practicelog", []);
    log.push({
      d: new Date().toISOString(),
      k: D.L,
      lad: Math.round(c.lv * 100) / 100, // the place on the board ladder (before 2 Dec. 2026: lv, the level 0 to 10)
      size: c.b.rows + "x" + c.b.cols,
      empty: c.b.empty != null ? Math.round(c.b.empty * 100) / 100 : null,
      pen: !!(c.spec && c.spec.pencil),
      sec: times ? Math.round(times.sec * 10) / 10 : null,
      exp: times ? Math.round(times.exp * 10) / 10 : null,
      w: c.wrong,
      r: verdict,
      ev: c.ev || [],
    });
    store.set("practicelog", log.slice(-PLOG_MAX));
  } catch (e) {}
}
