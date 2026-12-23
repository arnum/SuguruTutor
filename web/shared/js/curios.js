"use strict";
// The Curiosities tab's numbers (16 Dec. 2026): fun facts and charts from all your games, drawn by curiosui.js. Pure: it
// gets the games (sorted by end) and the engine, and returns plain numbers. The games' steps come from the statistics
// (statmodel.js smSteps: the moves, the step log, else the per-move summary); the cells and numbers placed, the clock of
// each placement, how far your next number is, what made it quick and what became of your wrong numbers, only from games
// that keep their moves. Words: a single is a single; an easy number is any easy step (a single or neighbour elimination);
// a wrong number is one the route analysis counts (route.js judged: no slip, nor one that followed from another).

const CU = {
  QUICK: 3, // seconds: an easy number this quick counts toward the run of quick easy numbers
  MIN_LEVEL: 100, // easy numbers at a level of a factor (what makes a number quick) before it is shown
  MIN_QUICK: 500, // easy numbers before what makes a number quick is shown
  AFTER: 8, // after a stumble: this many numbers after it
  MIN_AFTER: 20, // easy numbers at a place after a stumble before it gets a point
  MIN_NUMS: 15, // numbers placed in a game before its two slowest say anything
  MIN_BAND: 10, // games in a grade band before the two slowest are shown for it
  SEARCH: [0, 5, 15, 60], // seconds: where the bins of the search before a number start (wrong numbers)
  MIN_SEARCH: 40, // numbers in a bin before its share of wrong ones is shown
};
const cuOrdinary = (g) => !g.camp && !g.trial && !g.train; // a whole puzzle of your own choice (not a board of a mode's)
const cuClean = (g) => g.solved !== false && !g.hints && !g.revealed;
const cuSize = (g) => g.cols + "×" + g.rows;
// A game's placements with the cell, the number and the clock where the game keeps its moves (in step order: the same
// marking and the same moves as smStepLog), else the steps alone. With the moves also its wrong numbers (slips): the
// numbers placed while a wrong one stood on the board, and how many of them were wrong too (stood: wrong, numbers); and
// every number you tried (tries): the search before it (seconds), 1 wrong, and what the board needed (0 a
// single, 1 neighbour elimination, 2 a hard step; a wrong one stands before the step it was tried for, so it takes that
// step's need).
function cuPlaced(g) {
  const steps = smSteps(g);
  if (g.moves && g.moves.some((m) => m.cls)) {
    const all = markErrors(g.moves.map((m) => Object.assign({}, m))),
      mv = all.filter((m) => m.cls !== "wrong");
    if (mv.length === steps.length) steps.forEach((s, i) => Object.assign(s, { c: mv[i].c, v: mv[i].v, at: mv[i].t, head: mv[i].cls === "ahead" ? mv[i].placed || 1 : 0 }));
    const after = all.filter((m) => m.follow || m.amid),
      sl = { stood: [after.filter((m) => m.follow).length, after.length], tries: [] };
    for (let i = all.length - 1, N = 0; i > 0; i--) {
      const m = all[i],
        w = m.cls === "wrong";
      if (!w) N = m.avail || 0;
      if (!N || N === TT.GUESS || !judged(m) || !(m.dt > 0)) continue;
      sl.tries.push([m.dt / 1000, w ? 1 : 0, N === TT.SINGLES ? 0 : smIsBasic(N) ? 1 : 2]);
    }
    steps.slips = sl;
  }
  return steps;
}
// What makes an easy number quick: the log of its seconds fitted on all the factors at once (one reference level each,
// the controls as factors that are not shown), so that each factor's line is its own, the others as they were in your
// games; scaled so that your median easy number stays as it is. Factors with two levels or more, the biggest first.
function cuFit(rows, facs, controls) {
  const all = facs.concat(controls),
    lv = {};
  for (const f of all) {
    const c = {};
    rows.forEach((r) => (c[r[f]] = (c[r[f]] || 0) + 1));
    lv[f] = Object.keys(c)
      .filter((k) => c[k] >= CU.MIN_LEVEL)
      .sort((a, b) => (isNaN(a) || isNaN(b) ? a.localeCompare(b) : a - b));
  }
  const use = rows.filter((r) => all.every((f) => lv[f].includes(String(r[f]))));
  if (use.length < CU.MIN_QUICK) return null;
  const cols = [];
  all.forEach((f) => lv[f].slice(1).forEach((l) => cols.push([f, l])));
  const p = cols.length + 1,
    X = (r) => [1].concat(cols.map(([f, l]) => (String(r[f]) === l ? 1 : 0))),
    A = Array.from({ length: p }, () => new Float64Array(p + 1));
  const xs = use.map(X);
  use.forEach((r, k) => {
    const x = xs[k],
      y = Math.log(r.own);
    for (let i = 0; i < p; i++) {
      if (!x[i]) continue;
      for (let j = 0; j < p; j++) A[i][j] += x[j];
      A[i][p] += y;
    }
  });
  for (let i = 0; i < p; i++) A[i][i] += 1e-6;
  for (let i = 0; i < p; i++) {
    let m = i;
    for (let k = i + 1; k < p; k++) if (Math.abs(A[k][i]) > Math.abs(A[m][i])) m = k;
    [A[i], A[m]] = [A[m], A[i]];
    for (let k = 0; k < p; k++) {
      if (k === i || !A[k][i]) continue;
      const q = A[k][i] / A[i][i];
      for (let j = i; j <= p; j++) A[k][j] -= q * A[i][j];
    }
  }
  const b = A.map((r, i) => r[p] / r[i]),
    beta = (f, l) => {
      const k = cols.findIndex(([g, m]) => g === f && m === String(l));
      return k < 0 ? 0 : b[k + 1];
    },
    mp = xs.reduce((a, x) => a + x.reduce((s, v, i) => s + v * b[i], 0), 0) / use.length,
    scale = smMedian(use.map((r) => r.own)) / Math.exp(mp);
  return facs
    .filter((f) => lv[f].length >= 2)
    .map((f) => {
      const mf = use.reduce((a, r) => a + beta(f, r[f]), 0) / use.length,
        levels = lv[f].map((l) => ({ l: +l, sec: scale * Math.exp(mp - mf + beta(f, l)), n: use.filter((r) => String(r[f]) === l).length })),
        secs = levels.map((x) => x.sec);
      return { f, levels, range: Math.max(...secs) / Math.min(...secs) };
    })
    .sort((a, b) => b.range - a.range);
}
// ---------- The games as the curiosities read them, once
// Per game: its placements (cuPlaced), the grade it was played at, and whether it keeps what the board needed (full)
const cuRead = (g) => ({ g, steps: cuPlaced(g), full: !!(g.moves || g.stepLog), gv: gradeFor(g), size: cuSize(g) });
// a whole puzzle you chose and solved yourself
const cuSolved = (g) => cuOrdinary(g) && g.solved !== false && !g.revealed;
// a step whose time is a search of yours: not the opening look, not cut by a stop, not a hint
const cuOwn = (s) => s.i > 0 && !s.away && !s.marked && s.own > 0;
const cuEasy = (s) => !smHard(s.U) && s.U !== TT.GUESS;
// a hard step you found yourself: the board needed it, no help, not cut by an interruption
const cuFind = (s) => smHard(s.N) && smHard(s.U) && !s.miss && !s.away && s.own > 0;
// which tenth of the puzzle the i'th of n placements is in
const cuTenth = (i, n) => Math.min(9, Math.floor((10 * i) / Math.max(1, n)));
// how far two cells are apart: rows or columns, the larger
const cuApart = (a, b, cols) => Math.max(Math.abs(Math.floor(a / cols) - Math.floor(b / cols)), Math.abs((a % cols) - (b % cols)));
// lists of seconds by place → [{ k, sec: the median, n }], where there are enough
const cuPoints = (l) => l.map((a, k) => (a && a.length >= CU.MIN_AFTER ? { k, sec: smMedian(a), n: a.length } : null)).filter(Boolean);

// ---------- One curiosity each, from the games read (plays)
// all: every game, 4×4 too. Wrong numbers as everywhere: the route analysis's (route.js routeSummary), of the moves it judged
function cuTotalsOf(plays, all) {
  const T = { games: all.length, placed: all.reduce((a, g) => a + smSteps(g).length, 0), moves: 0, wrong: 0, chain: null };
  for (const { g, steps, full } of plays) {
    if (g.route && g.route.n) (T.moves += g.route.n), (T.wrong += g.route.wrong || 0);
    if (full) for (const s of steps) if (cuFind(s) && s.len && (!T.chain || s.len > T.chain.len)) T.chain = { len: s.len, L: s.U, end: g.end };
  }
  return Object.assign(T, { wrongPer100: T.moves ? (100 * T.wrong) / T.moves : null });
}
// Your fastest solve per size and band, a puzzle played again left out ({ size: { band: { ms, end } } }), and the last time you beat one ({ end, size, band, ms, was })
function cuFastestOf(plays) {
  const fastest = {};
  let beaten = null;
  for (const { g, gv, size } of plays) {
    if (!cuSolved(g) || !cuClean(g) || g.replay || gv == null || !(g.ms > 0)) continue;
    const band = gBand(g),
      f = (fastest[size] = fastest[size] || {}),
      was = f[band];
    if (was && g.ms >= was.ms) continue;
    if (was) beaten = { end: g.end, size, band, ms: g.ms, was: was.ms };
    f[band] = { ms: g.ms, end: g.end };
  }
  return { fastest, beaten };
}
// A game's two slowest numbers: per grade band their share of its time, by the family of what the board needed (1-5), and
// what it would be if every number took as long (even). A step an interruption cut is left out: its time is not the search's
function cuSlowestOf(plays) {
  const slow = {};
  for (const { g, steps, full, gv } of plays) {
    if (!full || !cuSolved(g) || steps.length < CU.MIN_NUMS || gv == null) continue;
    const own = steps.filter((s) => !s.away && s.t > 0),
      sum = own.reduce((a, s) => a + s.t, 0);
    if (!sum) continue;
    own.sort((a, b) => b.t - a.t);
    const e = (slow[gBand(g)] = slow[gBand(g)] || { n: 0, fam: [0, 0, 0, 0, 0, 0], even: 0 });
    e.n++;
    e.even += 2 / own.length;
    own.slice(0, 2).forEach((s) => (e.fam[famOf(s.N || s.U) || 1] += s.t / sum));
  }
  const bands = Object.entries(slow)
    .filter(([, e]) => e.n >= CU.MIN_BAND)
    .map(([b, e]) => ({ band: +b, n: e.n, fam: e.fam.map((x) => x / e.n), even: e.even / e.n }))
    .sort((a, b) => a.band - b.band);
  return { bands };
}
// Wrong numbers by the search before them: what the board needed (0 to 2, cuPlaced), then per bin (CU.SEARCH) their share
function cuTriesOf(plays) {
  const tries = [0, 1, 2].map(() => CU.SEARCH.map(() => [0, 0])); // [numbers, wrong]
  for (const { steps } of plays)
    for (const [t, w, need] of steps.slips ? steps.slips.tries : []) {
      const b = tries[need][CU.SEARCH.filter((x) => t >= x).length - 1];
      b[0]++;
      b[1] += w;
    }
  const sum = (l, j) => l.reduce((a, b) => a + b[j], 0);
  return tries.map((l) => ({ n: sum(l, 0), wrong: sum(l, 1), bins: l.map(([n, w], k) => (n >= CU.MIN_SEARCH ? { k, share: w / n, n, wrong: w } : null)).filter(Boolean) }));
}
// By tenth of the puzzle: your median easy number, the hard steps by family (1-5) and the numbers thought ahead
function cuMiddleOf(plays) {
  const M = Array.from({ length: 10 }, () => ({ easy: [], hard: [0, 0, 0, 0, 0, 0], ahead: 0 }));
  for (const { steps } of plays)
    steps.forEach((s, i) => {
      const m = M[cuTenth(i, steps.length)];
      if (cuOwn(s) && cuEasy(s)) m.easy.push(s.own);
      if (s.i > 0 && smHard(s.U)) m.hard[famOf(s.U) || 3]++;
      if (s.i > 0 && s.ahead) m.ahead++;
    });
  return M.map((m) => ({ easy: m.easy.length >= 20 ? smMedian(m.easy) : null, hard: m.hard, ahead: m.ahead }));
}
// After a stumble: your easy numbers by how many numbers ago it was (up to CU.AFTER), a wrong number or an interruption, and
// how many of the numbers placed while a wrong one stood were wrong too
function cuStumbleOf(plays) {
  const usual = [],
    wrong = [],
    away = [],
    stood = [0, 0];
  const put = (l, k, sec) => k <= CU.AFTER && (l[k] = l[k] || []).push(sec);
  for (const { steps } of plays) {
    if (steps.slips) steps.slips.stood.forEach((x, k) => (stood[k] += x));
    let sinceW = Infinity,
      sinceA = Infinity;
    for (const s of steps) {
      sinceW = s.wrong ? 1 : sinceW + 1;
      sinceA++;
      if (cuOwn(s) && cuEasy(s)) {
        usual.push(s.own);
        put(wrong, sinceW, s.own);
        put(away, sinceA, s.own);
      }
      if (s.away) sinceA = 0;
    }
  }
  return { usual: smMedian(usual), wrong: cuPoints(wrong), away: cuPoints(away), stood: stood[1] >= 100 ? stood[0] / stood[1] : null };
}
// The board of a game as you saw it, number by number (games of your own choice that keep their moves; else null): filled and
// known (the right numbers on it), before (known, before your last number), and the cells still empty in each region (left)
function cuBoard({ g, steps }, E) {
  if (!cuOrdinary(g) || !steps.length || steps[0].c == null) return null;
  let d, tu;
  try {
    d = decodePuzzle(g.code);
    tu = createTutor(E.makeGeometry(g.rows, g.cols), d.region);
  } catch (e) {
    return null;
  }
  const count = (is) => d.region.reduce((o, r, i) => (is(i) && (o[r] = (o[r] || 0) + 1), o), {}),
    b = { region: d.region, size: count(() => true), left: count((i) => !d.givens[i]), filled: d.givens.map((v) => !!v), known: d.givens.map((v) => v || 0) };
  b.before = b.known.slice();
  b.put = (s) => {
    if (b.filled[s.c]) return;
    b.before = b.known.slice();
    b.known[s.c] = s.v;
    b.filled[s.c] = true;
    b.left[b.region[s.c]]--;
  };
  b.single = (on, s) => tu.moveLevel(on, s.c, s.v, TT.SINGLES) === TT.SINGLES; // was s a single on that board?
  return b;
}
// What may make an easy number quick (cuFit): s, placed on board b at a distance from the last one, the i'th in the game
function cuFactors({ g, steps, size }, b, s, i, dist) {
  const r = Math.floor(s.c / g.cols),
    c = s.c % g.cols,
    reg = b.region[s.c];
  let empty = 0;
  for (let y = Math.max(0, r - 1); y <= Math.min(g.rows - 1, r + 1); y++)
    for (let x = Math.max(0, c - 1); x <= Math.min(g.cols - 1, c + 1); x++) if ((y !== r || x !== c) && !b.filled[y * g.cols + x]) empty++;
  return Object.assign(
    {
      own: s.own,
      dist: Math.min(5, dist),
      crowd: Math.min(5, empty),
      inner: r && c && r < g.rows - 1 && c < g.cols - 1 ? 1 : 0,
      choice: s.places >= 5 ? 5 : s.places >= 3 ? 3 : s.places || 1,
      head: Math.min(3, s.head || 0),
      part: cuTenth(i, steps.length),
      size,
    },
    GAME.curioRegions ? { region: Math.min(6, b.size[reg]), left: Math.min(5, b.left[reg]) } : null,
  );
}
// Your next number, seen from the last one. trail: by how far it is (cells; 5 = 5 or more), how many there were, and the seconds
// of the singles that were already there before your last number (wait) and of those it opened (fresh). quick: what makes an easy
// number quick
function cuNextOf(plays, E) {
  const at = [0, 0, 0, 0, 0],
    wait = [[], [], [], [], [], []], // by the distance itself, so 0 is empty
    fresh = [[], [], [], [], [], []],
    rows = [];
  for (const p of plays) {
    const b = cuBoard(p, E);
    if (!b) continue;
    let last = null;
    p.steps.forEach((s, i) => {
      if (s.c == null) return;
      const d = last == null ? 0 : cuApart(s.c, last, p.g.cols),
        k = Math.min(5, d);
      if (d) at[k - 1]++;
      if (d && cuOwn(s) && cuEasy(s) && !b.filled[s.c]) {
        if (b.single(b.before, s)) wait[k].push(s.own);
        else if (b.single(b.known, s)) fresh[k].push(s.own);
        rows.push(cuFactors(p, b, s, i, d));
      }
      b.put(s);
      last = s.c;
    });
  }
  const n = at.reduce((a, x) => a + x, 0),
    facs = ["crowd", "left", "region", "choice", "inner"].filter((f) => rows.length && rows.every((r) => r[f] != null));
  return {
    trail: { n, share: at.map((k) => k / Math.max(1, n)), wait: cuPoints(wait), fresh: cuPoints(fresh) },
    quick: cuFit(rows, facs, ["part", "size", "head", "dist"]),
  };
}
// The most numbers in one minute: a sliding minute over the clock of each placement (games that keep their moves)
function cuMinute(steps) {
  const times = steps.filter((s) => s.at != null).map((s) => s.at);
  let most = null;
  for (let a = 0, b = 0; b < times.length; b++) {
    while (times[b] - times[a] > 60000) a++;
    most = Math.max(most, b - a + 1);
  }
  return most;
}
// The longest run of quick easy numbers in a game
function cuRun(steps) {
  let run = 0,
    most = 0;
  for (const s of steps) {
    run = cuEasy(s) && !s.away && s.own > 0 && s.own < CU.QUICK ? run + 1 : 0;
    most = Math.max(most, run);
  }
  return most || null;
}
// Your records, each { v, end, … }: the first time you reached it
function cuRecordsOf(plays, all) {
  const R = { minute: null, quickRun: null, day: null, session: null, focus: null, perf: null, longest: null };
  const better = (k, v, end, extra) => {
    if (v != null && (!R[k] || v > R[k].v)) R[k] = Object.assign({ v, end }, extra);
  };
  for (const { g, steps, full, gv, size } of plays) {
    const seal = g.seal || {};
    better("focus", seal.focus, g.end, { size });
    if (seal.perf != null && seal.skill != null) better("perf", seal.perf - seal.skill, g.end, { size, grade: gv });
    better("quickRun", cuRun(steps), g.end, { size });
    better("minute", cuMinute(steps), g.end, { size });
    if (full) for (const s of steps) if (cuFind(s) && (!R.longest || s.own > R.longest.sec)) R.longest = { sec: s.own, L: s.U, end: g.end, size };
  }
  const perDay = {},
    perSess = {};
  for (const g of all) {
    const day = dayKey(new Date(Date.parse(g.end) - (g.ms || 0)));
    perDay[day] = (perDay[day] || 0) + 1;
    if (g.seal && g.seal.sess != null) (perSess[g.seal.sess] = perSess[g.seal.sess] || []).push(g.end);
  }
  for (const [d, k] of Object.entries(perDay)) better("day", k, null, { day: d + "T12:00:00" });
  for (const ends of Object.values(perSess)) better("session", ends.length, ends[ends.length - 1]);
  return R;
}

// all: every game, 4×4 too: what is counted (games, numbers, a day's and a session's games) is counted over them; what is
// timed or judged only over the list's
function curios(list, E, all = list) {
  const ended = (l) => l.filter((g) => g.end),
    plays = ended(list).map(cuRead),
    { trail, quick } = cuNextOf(plays, E),
    { fastest, beaten } = cuFastestOf(plays);
  return {
    totals: cuTotalsOf(plays, ended(all)),
    slowest: cuSlowestOf(plays),
    trail,
    tries: cuTriesOf(plays),
    middle: cuMiddleOf(plays),
    fastest,
    beaten,
    records: cuRecordsOf(plays, ended(all)),
    quick,
    stumble: cuStumbleOf(plays),
  };
}
