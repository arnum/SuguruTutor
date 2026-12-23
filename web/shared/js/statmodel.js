// The statistics model: Focus, Skill and Performance (tools/stats/README.md documents every number). This file is what they
// share: what a game says (its steps, smFacts), the reference time of a move (smRef), the record (statRec) and what it holds
// per technique, and statAddGame, which seals a game and updates the record. Each index is in its own file and is reached
// only through its interface:
//   focus.js  smFocus(R, f): Focus for a game, {focus, lo, hi}
//   skill.js  smSkill(R, band, aid) / smSkillNow(R, aid): {model, grade, lo, hi, level, speed, ...}; smPractise(R);
//             the Skill models side by side (SKILL_MODELS), one in use (SK.model)
// smFingerprint(): what the record depends on; a stored record with another is rebuilt from the games
//   perf.js   smPerf(R, f, g, skill): Performance and the expected time of a game; smExpected, smPlace
// Focus: this game's easy moves (the basics) against your normal on that board size. Skill (a grade): the grades you are
// comfortable up to plus how fast you find the hard steps. Performance (a grade): the level this game showed, from its time against what
// your own record predicts. Focus and Skill are made from different moves. Pure functions on a small record, updated
// once per game; it can be rebuilt from the games. Needs route.js (markErrors, moveLevel) and STAT_REF, STAT_PROFILE
// loaded first. Numbers come out unrounded: the screens round them (grades to one decimal, Focus to a whole %).

const SM = {
  V: "2026-12-23b", // the model's version: a stored record from another version is rebuilt from the games (statui.js)
  N_NORMAL: 15, // your normal: the median of your last N readings on a board size
  FOCUS_MIN: 3, // Focus waits for this many readings of your own: before that there is no usual to compare with
  SESSION_GAP: 1800, // seconds without play that end a session; the normal is held still during a session
  // an improvised game: this many cells or more had a wrong number, and most of them got a wrong one again when mended
  // (smTriedOut). An error is mended once, with the right number, however long its trail; a guess is mended by a new guess
  IMPROVISED: 5,
  W_WRONG: 5, // seconds added to Focus's reading per wrong number on a basic
  WIN: 40, // needs (spotting) kept per technique
  WIN_FIND: 80, // finds (speed) kept per technique: a find varies 3 to 5 times by itself, so speed needs more of them
  BASIC_GAMES: 40, // games in the normal pace (the basics' part of the repertoire)
  FLUENT: 3, // the basics' bar (÷ reference): an ordinary player is fluent; their score falls to 0 at K × FLUENT
  K: 10,
  START_SPOT: 0.3, // spotting before anything is known
  K_SPOT: 1, // a technique's own needs weigh against its start as if the start were 1 need
  K_START: 3, // in Skill's band, the start itself is uncertain and shared by all techniques (a player who spots well
  // tends to spot well everywhere): drawn once per draw, weighing as 3 needs
  K_CONF: 5, // confidence in a technique: your finds of it where the board needed it, all time, weigh against K_CONF
  // (half the credit after 5 finds, 90 % after 45; the user's choice, 17 Dec. 2026)
  K_OWN: 10, // your speed on all hard techniques together weighs against the typical player's as if it were 10 finds
  K_TECH: 5, // a technique's own speed weighs against your speed on all of them as if that were 5 finds
  MISS_SEARCH: 2, // a miss drawn without records of its own: the time before the hint ÷ the typical find, until you
  // have 5 misses of your own (then your own median ratio)
  MIN_CELLS: 25, // Skill and Performance need at least a 5×5 board (a 4×4 has too few moves); Focus shows on any
  OFTEN: 20, // steps that needed a technique before what it costs you is told (skill.js smOften)
  Z90: 1.645,
  DRAWS: 301, // draws for the expected time (its median)
  SAMPLES: 200, // draws for Skill's band
  // Skill's band (14 Dec. 2026: by date, as the Skill chart): worked out for each new game, and in a rebuild for the last
  // game of each day in the latest BAND_DAYS days and of each week before that; the chart joins them into a ribbon. About
  // 10 ms each: a band for every game was 95 % of a rebuild
  BAND_DAYS: 60,
  PER_GRADE: (typeof STAT_REF !== "undefined" && STAT_REF.perGrade) || 1.7, // one grade of speed: how much longer the
  // hard steps take per grade, measured on exports at the profile's size (tools/stats/fit_reference.py)
};
// A reference is the game's own when it says what it was fitted on; Sudoku's is a copy of Suguru's until it has exports
const smFitted = () => typeof STAT_REF !== "undefined" && !!STAT_REF.fitted;
// What the record depends on: the model's version, every number of the Skill models (a change of the struggle
// threshold re-seals the games too: before 17 Dec., only the model's name was in it, and a retuned number left the old
// seals and the Skill chart on the old setting), the grade's weights, the reference and the profile
const smFingerprint = () => [SM.V, JSON.stringify(SK), GW.fit, STAT_REF.perGrade, (STAT_REF.readStart || {}).focus, STAT_PROFILE.made, smFitted() ? "f" : "u"].join("|");
const smBasics = () => [TT.SINGLES, TT.code("neighbour")].filter((c) => c && TT.known(c));
const smIsBasic = (L) => smBasics().includes(L);
const smHard = (L) => !!L && L !== TT.GUESS && TT.known(L) && !smIsBasic(L);
const smAnchor = () => 1 / STAT_REF.expert; // the fitted typical player's time ÷ reference
// speed 0: the fitted player's hard steps, read as yours are (STAT_REF.hardMid: the middle-half mean of their log
// residuals against the fit)
const smSpeedAnchor = () => smAnchor() * Math.exp(STAT_REF.hardMid || 0);
// The middle-half mean of the logs of a list of ratios (the 25 % at each end left out, the edges by their share): steady
// where a median flips between quick spots and long searches, and still deaf to a lucky or an interrupted find. With
// weights w (the struggle model's recency), the quarters are of the weight.
function smMid(a, w) {
  const n = a.length;
  if (!n) return null;
  const s = a.map((x, i) => [Math.log(x), w ? w[i] : 1]).sort((x, y) => x[0] - y[0]),
    W = s.reduce((t, x) => t + x[1], 0),
    lo = W / 4,
    hi = (3 * W) / 4;
  let sum = 0,
    cw = 0,
    at = 0;
  for (const [v, wi] of s) {
    const k = Math.max(0, Math.min(at + wi, hi) - Math.max(at, lo));
    sum += k * v;
    cw += k;
    at += wi;
  }
  return sum / cw;
}

// The frozen reference time of a move, in seconds (STAT_REF, fitted by tools/stats/fit_reference.py)
function smRef(L, places, fill, cells, len, grade) {
  const R = STAT_REF,
    b = smIsBasic(L);
  let x = R.lv[L] != null ? R.lv[L] : R.lv[TT.last()];
  const p2 = places === 2 ? 1 : 0,
    p3 = places >= 3 ? 1 : 0;
  x += b ? p2 * R.p2Basic + p3 * R.p3Basic + (R.pMoreBasic || 0) * Math.log(Math.max(places, 3) / 3) : p2 * R.p2Hard + p3 * R.p3Hard;
  if (b) x += R.fill * fill + R.fill2 * fill * fill;
  x += (b ? R.sizeBasic : R.sizeHard) * Math.log(cells / 36);
  if (TT.family(L) === "chain" || TT.family(L) === "whatif") x += R.len * Math.log(1 + (len || 0));
  if (grade) x += (b ? R.gradeBasic || 0 : R.gradeHard || 0) * (grade - 4);
  return Math.exp(x);
}

// A game's placements as the statistics read them, compact: the step log. Each placement: [N, U, flags, t, own, wrong,
// places, len, filled, D, tried]: the technique the board needed (the route analysis's avail) and the one you used, flags (1
// you got past it with help: a hint, a guess, a check for errors; 2 a hint marked in the moves; 4 away: you were not there,
// or a stop of the clock or a Suppose cut the search, a number kept from one too; 8 the number was a hint; 16 a guess; 32
// thought ahead: placed after others found in your head), its time with the wrong numbers on the way and its own time (ms),
// the wrong numbers, the places it could be made, the chain's length, the numbers on the board, and the technique that
// placed it directly when you found it yourself (easy or harder; else 0: the tools' price per link), and how many wrong
// numbers its cell had had (since 22 Dec. 2026: smTriedOut). Made from the moves, and kept in the game when they are cleared
// (core.js dropMoves), so the statistics and the tools read a game the same with them or without. The techniques are those
// of the route analysis when the moves were cleared. The errors and slips are marked on a copy, whether or not the stored
// moves were marked; a slip's time is already in the next move's (markSlips), so it is not added again.
const smFlags = (m) => {
  const hint = hintPlaced(m),
    guess = m.cls === "guess";
  return (hint || guess || m.chk || m.hint ? 1 : 0) | (hint || m.hint ? 2 : 0) | (awayAt(m) || m.supd || m.sup ? 4 : 0) | (hint ? 8 : 0) | (guess ? 16 : 0) | (m.cls === "ahead" ? 32 : 0);
};
function smStepLog(g) {
  if (!(g.moves && g.moves.length && g.moves.some((m) => m.cls))) return null;
  const given = g.rows * g.cols - (g.empty || 0),
    moves = markErrors(g.moves.map((m) => Object.assign({}, m))),
    out = [];
  let pend = 0,
    wrong = 0;
  const tried = {}; // cell → its wrong numbers so far
  for (const m of moves) {
    if (m.cls === "wrong") {
      if (!m.slip) {
        pend += m.dt || 0;
        wrong++;
        if (m.c != null) tried[m.c] = (tried[m.c] || 0) + 1;
      }
      continue;
    }
    const N = m.avail || 0,
      U = m.cls === "hint" || m.cls === "guess" ? N : moveLevel(m);
    const filled = m.b ? [...m.b].filter((ch) => ch !== "0").length : given + out.length,
      D = m.cls === "easy" || m.cls === "harder" ? m.direct || 0 : 0;
    out.push([N, U, smFlags(m), (m.dt || 0) + pend, m.dt || 0, wrong, m.nAvail || 1, m.len || 0, filled, D, tried[m.c] || 0]);
    pend = 0;
    wrong = 0;
  }
  return out;
}
// One game as steps, from its moves or its step log: per placement N, U, whether you got past it with help (miss), a
// hint marked in the moves, away, the times in seconds, the reference times for N and U, and the chain's length. A game played before
// 28 Nov. 2026 whose moves were cleared has neither: its per-move summary knows only U (speed and Focus, no needs).
function smSteps(g) {
  const cells = g.rows * g.cols,
    given = cells - (g.empty || 0),
    gr = gradeFor(g) || 0; // the grade of how the game was played (grade.js)
  const fresh = smStepLog(g),
    log = fresh || g.stepLog;
  // away is a stop of the clock (or a Suppose) cutting the step (route.js awayAt). A step log kept from before
  // 17 Dec. 2026 may also mark an easy step away by its time alone; a game with no stop of the clock and no Suppose had
  // no such cut, so its marks are read as play. (A game with a stop keeps its marks: which step was which is not known.)
  const cut = !!fresh || !!((g.route && g.route.pauses) || g.sups);
  if (log)
    return log.map(([N, U, f, t, own, wrong, pl, len, filled, , tried], i) => {
      const fill = Math.min(1, filled / cells);
      return {
        N,
        U,
        miss: !!(f & 1),
        marked: !!(f & 2),
        away: !!(f & 4) && cut,
        ahead: !!(f & 32),
        t: t / 1000,
        own: own / 1000,
        wrong,
        tried: tried || 0,
        i,
        refN: N && N !== TT.GUESS ? smRef(N, pl, fill, cells, len, gr) : 0,
        refU: U && U !== TT.GUESS ? smRef(U, pl, fill, cells, len, gr) : 0,
        len,
        places: pl,
      };
    });
  const out = [];
  if (g.route && g.route.ctx) {
    g.route.ctx.forEach((e, j) => {
      if (!(e[1] > 0) || !e[0] || e[0] === TT.GUESS) return;
      const r = smRef(e[0], e[2] || 1, Math.min(1, (given + j) / cells), cells, e[3], gr);
      out.push({ N: 0, U: e[0], miss: false, marked: false, t: e[1] / 10, own: e[1] / 10, wrong: 0, i: j, refN: 0, refU: r, len: e[3] || 0, places: e[2] || 1 });
    });
  }
  return out;
}

// Whether a game was improvised, from its steps: numbers tried until they fitted, not proved. Told by the mending: most of the
// cells that had a wrong number got a wrong one again. (Until later on 22 Dec. it was the share of right numbers that came after a
// wrong one, which one error with a long trail reached too.) A lucky guess at a hard step looks like a very quick find, so
// such a game says nothing of what you can prove: it is left out of Skill, the techniques and your usual times. It has no
// Focus either: trying is not slow easy numbers. Its time and Performance stand. Nothing to declare or store
function smTriedOut(steps) {
  const wrong = steps.filter((s) => s.tried > 0).length;
  return wrong >= SM.IMPROVISED && steps.filter((s) => s.tried > 1).length > wrong / 2;
}
// What a game says, once
function smFacts(g) {
  const steps = smSteps(g),
    end = Date.parse(g.end) / 1000,
    full = !!((g.moves && g.moves.some((m) => m.cls)) || g.stepLog); // what the board needed is known
  // the easy moves: a basic that the board needed and you used (the first move, the opening look, left out)
  const bas = steps.filter((s) => s.i > 0 && smIsBasic(s.U) && (!s.N || smIsBasic(s.N)) && !s.marked && !s.away);
  const actual = bas.reduce((a, s) => a + s.t, 0) + SM.W_WRONG * bas.reduce((a, s) => a + s.wrong, 0),
    ref = bas.reduce((a, s) => a + s.refU, 0),
    ref2 = bas.reduce((a, s) => a + s.refU * s.refU, 0);
  // the expected time's own reading: seconds on every step the board needed a basic for, whatever you used for it
  // (a harder way round is part of how you usually play), against the basic's reference
  const easy = steps.filter((s) => s.i > 0 && !smHard(s.N || s.U) && (s.refN || s.refU) && !s.away),
    timeE = easy.reduce((a, s) => a + s.t, 0),
    refE = easy.reduce((a, s) => a + (s.refN || s.refU), 0);
  const improvised = smTriedOut(steps);
  const ratios = bas.map((s) => s.own / s.refU).sort((a, b) => a - b);
  // the spread of this game's easy moves (log, robust): the ordinary luck Focus's band is made of
  const lr = ratios.filter((x) => x > 0).map(Math.log),
    lm = smMedian(lr);
  const spread = !improvised && lr.length >= 5 ? 1.4826 * smMedian(lr.map((x) => Math.abs(x - lm))) : null;
  // hints of games from before hints were marked in the moves: only the techniques are known (hintTechs, methods)
  const marked = steps.some((s) => s.marked);
  const oldHints = full && !marked && g.hints ? (g.hintTechs || []).map((m) => TT.unitOf(m)).filter(smHard) : [];
  return {
    id: g.id,
    end,
    start: end - (g.ms || 0) / 1000,
    size: g.cols + "x" + g.rows,
    full,
    grade: gradeFor(g) || 0,
    nBasic: bas.length,
    nEff: ref2 > 0 ? (ref * ref) / ref2 : 0, // the reading is a sum: moves with long references weigh more
    reading: !improvised && bas.length >= 3 && ref > 0 ? Math.log(actual / ref) : null, // Focus: with W_WRONG per wrong number
    readingT: easy.length >= 3 && refE > 0 && timeE > 0 ? Math.log(timeE / refE) : null, // the expected time's
    spread,
    medBasic: ratios.length ? ratios[ratios.length >> 1] : null,
    steps,
    improvised,
    oldHints,
  };
}

function statRecNew() {
  return { v: 3, tech: {}, basic: [], read: {}, sg: [], lastEnd: 0, sessStart: 0, n: 0 };
}
const smMedian = (a) => {
  if (!a.length) return null;
  const s = a.slice().sort((x, y) => x - y),
    k = s.length >> 1;
  return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2;
};
// What the board needed in a game, step by step: [[technique, seconds (the step's own, as the move judgement's), 1 got past
// with help]], without the opening look and the steps you were away for; nothing for an improvised game (smTriedOut), nor
// for one with neither moves nor a step log. Kept as long as its moves are the same ones, since every reader of your usual
// times goes through all your games
const SM_NEEDS = new WeakMap();
const smNeeds = (g) => smRead(g).list;
const smImprovised = (g) => smRead(g).improvised;
function smRead(g) {
  const src = g.moves || g.stepLog || null,
    kept = SM_NEEDS.get(g);
  if (kept && kept.src === src) return kept;
  const steps = src ? smSteps(g) : [],
    improvised = smTriedOut(steps),
    list = improvised ? [] : steps.filter((s) => s.i > 0 && !s.away && s.N && TT.known(s.N)).map((s) => [s.N, s.own, s.miss ? 1 : 0]),
    read = { src, list, improvised };
  SM_NEEDS.set(g, read);
  return read;
}
// Your usual time per technique over some games: { code: seconds }, the median of the steps where the board needed it and
// you got past on your own (at least 3). The one usual time: a long search, a quick step and what a technique costs you are
// all told from it. The same games give the same object back, so a reader can see that nothing has changed (analysis.js
// judgedMoves).
const SM_USUAL = []; // the last few answers: [the games' needs, their usual]
function smUsual(list) {
  const needs = list.map(smNeeds),
    kept = SM_USUAL.find(([n]) => n.length === needs.length && n.every((x, i) => x === needs[i]));
  if (kept) return kept[1];
  const by = {},
    out = {};
  for (const steps of needs) for (const [N, t, miss] of steps) if (!miss) (by[N] = by[N] || []).push(t);
  for (const N in by) if (by[N].length >= 3) out[N] = smMedian(by[N]);
  SM_USUAL.unshift([needs, out]);
  SM_USUAL.length = Math.min(SM_USUAL.length, 4);
  return out;
}
const smPush = (a, x, n) => {
  a.push(x);
  if (a.length > n) a.splice(0, a.length - n);
};
// per technique: need = [[found 0/1, time ÷ reference]], att = finds' time ÷ reference,
// nFound = needs found, all time (Skill's confidence in it)
const smTech = (R, L) => (R.tech[L] = R.tech[L] || { need: [], att: [] });

// ---------- Your normal: the readings of your easy moves (Focus's, and the expected time's)
// A record's reading: [end, reading (Focus), grade, reading (seconds only), spread of its easy moves]
const RD = { focus: 1, time: 3 };
// The readings your normal is made of: the last N on this size from before this session, each moved to this game's grade
// (a harder puzzle has longer searches before its easy moves: gradeGame per grade, fitted on exports); a size with fewer
// than 5 borrows the pooled readings (all sizes), shifted towards its own as its readings come in. Before any reading:
// the fitted player's typical game (STAT_REF.readStart, read the same way). k: RD.focus or RD.time.
function smNormalPool(R, size, grade, k = RD.focus) {
  const gg = STAT_REF.gradeGame || 0,
    at = (x) => x[k] + (grade && x[2] ? gg * (grade - x[2]) : 0);
  const before = (x) => x[0] < R.sessStart && x[k] != null;
  const own = (R.read[size] || []).filter(before).slice(-SM.N_NORMAL).map(at);
  if (own.length >= 5) return own;
  const all = Object.values(R.read)
    .flat()
    .filter(before)
    .sort((a, b) => a[0] - b[0])
    .slice(-SM.N_NORMAL)
    .map(at);
  if (all.length < SM.FOCUS_MIN) {
    // too few from before this session: the readings so far, once they are enough. Focus is "100 = your usual", so it waits
    // for them; the time does not
    const sofar = Object.values(R.read)
      .flat()
      .filter((x) => x[k] != null)
      .sort((a, b) => a[0] - b[0])
      .slice(-SM.N_NORMAL)
      .map(at);
    if (sofar.length >= SM.FOCUS_MIN) return sofar;
    if (k === RD.focus) return null;
    if (!all.length) return [(STAT_REF.readStart || {}).time + gg * ((grade || 4) - 4)];
  }
  const off = own.length ? ((smMedian(own) - smMedian(all)) * own.length) / 5 : 0;
  return all.map((v) => v + off);
}
// ---------- Per technique: what the record says (the techniques panel, the expected time, the techniques model)
// Spotting per hard technique: how consistently you find it where the board needs it, a Beta posterior over its last WIN
// needs from start0 (START_SPOT) weighing K_SPOT; and the confidence in it, conf = finds ÷ (finds + K_CONF) over all your
// finds of it where the board needed it, so credit takes many examples, not one or two. Skill's mastery uses both; the
// expected time uses the consistency alone. Returns {a, b, mean, n, conf} per code.
function smSpotting(R, start0 = SM.START_SPOT) {
  const out = {};
  for (const c of TT.list()) {
    if (!smHard(c)) continue;
    const T = R.tech[c] || { need: [] },
      found = T.need.filter((x) => x[0]).length,
      n = T.need.length,
      all = T.nFound || 0;
    const a = found + SM.K_SPOT * start0,
      b = n - found + SM.K_SPOT * (1 - start0);
    out[c] = { a, b, mean: a / (a + b), n, conf: all / (all + SM.K_CONF) };
  }
  return out;
}
// The basics' score from your normal pace: 1 at or under FLUENT, falling in a straight line to 0 at K × FLUENT
function smFluent(R) {
  const pace = smMedian(R.basic) ?? smAnchor();
  return pace <= SM.FLUENT ? 1 : Math.max(0, 1 - (pace - SM.FLUENT) / ((SM.K - 1) * SM.FLUENT));
}
// ---------- Per technique: speed
// Per hard technique, the log of its typical time ÷ reference: the middle-half mean of its finds (smMid), pulled
// towards your speed on all hard techniques together, which is pulled towards the fitted typical player (speed 0) while
// you have few finds. Returns {mu: {code: log ratio}, sd: {code: its own uncertainty}, share: {code: how much of it is
// your speed on all of them}, own, sdOwn (that speed's uncertainty, shared by every technique in Skill's band)}
const smSpreadHard = () => STAT_REF.spreadHard || 1.25;
function smSpeedParts(R) {
  const all = [];
  for (const L in R.tech) for (const r of R.tech[L].att) all.push(r);
  const la = Math.log(smSpeedAnchor()),
    n0 = all.length;
  const own = n0 ? (n0 * smMid(all) + SM.K_OWN * la) / (n0 + SM.K_OWN) : la;
  const mu = {},
    sd = {},
    share = {};
  for (const c of TT.list()) {
    if (!smHard(c)) continue;
    const a = (R.tech[c] && R.tech[c].att) || [],
      n = a.length;
    mu[c] = n ? (n * smMid(a) + SM.K_TECH * own) / (n + SM.K_TECH) : own;
    sd[c] = (1.093 * smSpreadHard()) / Math.sqrt(n + SM.K_TECH); // the middle-half mean's uncertainty, with the start's weight
    share[c] = SM.K_TECH / (n + SM.K_TECH);
  }
  return { mu, sd, share, own, sdOwn: (1.093 * smSpreadHard()) / Math.sqrt(n0 + SM.K_OWN) };
}
// Seeded draws for the bands (the same record gives the same band): uniform, normal and Beta (Marsaglia–Tsang gamma)
function smRandom(seed) {
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
  const gamma = (k) => {
    if (k < 1) return gamma(k + 1) * Math.pow(rnd(), 1 / k);
    const d = k - 1 / 3,
      c = 1 / Math.sqrt(9 * d);
    for (;;) {
      let x, v;
      do {
        x = gauss();
        v = 1 + c * x;
      } while (v <= 0);
      v = v * v * v;
      const u = rnd();
      if (u < 1 - 0.0331 * x ** 4 || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
    }
  };
  const beta = (a, b) => {
    const x = gamma(a),
      y = gamma(b);
    return x / (x + y);
  };
  return { rnd, gauss, beta };
}

// A game's seal, from the record before it (null when the solution was shown, or nothing in it was timed).
// band: work out Skill's band for it too (skillLo, skillHi; about 10 ms)
function statSeal(R, g, f, band) {
  if (g.revealed || g.solved === false || !f.steps.length) return null;
  const cells = g.rows * g.cols;
  const fo = smFocus(R, f);
  // sess: the session's start (seconds), so the statistics can mark sessions nAway: the moves judged away (route.js awayAt:
  // you were not there, or a stop of the clock cut the search). fed: how many games had fed Skill before this one (the Debug
  // page's checks start at the 40th: the record is young before). A game with neither moves nor a step log (its moves
  // cleared before 16 Dec. 2026, and no export imported since had them) gets Focus only: its data is missing, so it is not
  // used for Skill or Performance (decided 16 Dec. 2026)
  const seal = { v: SM.V, focus: fo ? fo.focus : null, focusLo: fo ? fo.lo : null, focusHi: fo ? fo.hi : null, nBasic: f.nBasic, nAway: f.steps.filter((s) => s.away).length, fed: R.nFed || 0, sess: R.sessStart };
  if (smFitted() && cells >= SM.MIN_CELLS && f.full) {
    // Skill from the record before the game, on the grade of how the game was played (the techniques model reads the
    // aid; the struggle model has one scale); the band only where asked for: it is most of the cost
    // (none before there is a Skill; the expected time and its place need none)
    const sk = smSkill(R, band, gradeAid(g));
    Object.assign(seal, { skill: sk.grade, skillLo: sk.lo, skillHi: sk.hi, level: sk.level, speed: sk.speed }, smPerf(R, f, g, sk.grade));
  }
  return seal;
}
// What a game says of your techniques: how often you find each where the board needs it, and how fast
function statLearnTechs(R, f) {
  if (f.medBasic != null) smPush(R.basic, f.medBasic, SM.BASIC_GAMES);
  const skip = new Set(f.oldHints); // older hinted games: which steps were hinted is unknown, so those are left out
  for (const s of f.steps) {
    // a find counts where the board needed a hard technique, so it must be known. An interrupted search (away: a stop of the
    // clock cut it, or a Suppose was in it) is left out: interruptions may cost Performance and Focus, never Skill (decided
    // 9 Dec. 2026)
    if (s.i === 0 || !f.full || s.away) continue;
    if (smHard(s.N) && !skip.has(s.N)) {
      const T = smTech(R, s.N);
      smPush(T.need, [s.miss ? 0 : 1, s.t / s.refN], SM.WIN);
      if (!s.miss) T.nFound = (T.nFound || 0) + 1; // all time: the window keeps only the last WIN
    }
    // (a find in no time at all has no speed: its logarithm would spoil Skill)
    if (!s.miss && s.own > 0 && smHard(s.N) && smHard(s.U) && s.refU && !skip.has(s.U)) smPush(smTech(R, s.U).att, s.own / s.refU, SM.WIN_FIND);
  }
  for (const c of f.oldHints) smPush(smTech(R, c).need, [0, null], SM.WIN);
  if (f.full) R.nFed = (R.nFed || 0) + 1;
}
// The record updated with a game
function statLearn(R, g, f) {
  // Focus's readings from every size; Skill's data only from boards that can show Skill (a 4×4 has
  // too few moves, and its spotting and speed would carry over unadjusted), and never from an improvised game (smTriedOut)
  if (f.reading != null || (f.improvised && f.readingT != null)) smPush((R.read[f.size] = R.read[f.size] || []), [f.end, f.reading, f.grade, f.readingT, f.spread], 60);
  if (g.rows * g.cols >= SM.MIN_CELLS && !f.improvised) statLearnTechs(R, f);
  // each Skill model keeps what it needs of the game (all of them, so the Debug page can set them side by side)
  if (!f.improvised) for (const m of Object.values(SKILL_MODELS)) if (m.add) m.add(R, f, g);
  R.lastEnd = Math.max(R.lastEnd, f.end);
  R.n++;
}
// A new game: its seal, from the record before it; then the record is updated with it (band: statSeal)
function statAddGame(R, g, band = false) {
  SM_DRAWS = null; // perf.js: the draws of the game last added
  const f = smFacts(g);
  if (f.start - R.lastEnd > SM.SESSION_GAP) R.sessStart = f.start;
  const seal = statSeal(R, g, f, band);
  statLearn(R, g, f);
  return seal;
}

// A date as text, by the local calendar: "2026-12-23"
const dayKey = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
// A date as a whole number of days (local time), and its week (from Monday)
const smDay = (t) => {
  const d = new Date(t);
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
};
const smWeek = (t) => Math.floor((smDay(t) + 3) / 7);
// Which games of a rebuild get a band (list: oldest first): the last of each day, and of each week before BAND_DAYS ago
function smBandAt(list, i) {
  if (i === list.length - 1) return true;
  const t = Date.parse(list[i].end),
    next = Date.parse(list[i + 1].end),
    per = Date.parse(list[list.length - 1].end) - t > SM.BAND_DAYS * 864e5 ? smWeek : smDay;
  return per(t) !== per(next);
}
// Rebuild the record from the games (oldest first); returns the record and each game's seal by id
function statRebuild(list) {
  const R = statRecNew(),
    seals = {},
    all = list.slice().sort((a, b) => Date.parse(a.end) - Date.parse(b.end));
  for (let i = 0; i < all.length; i++) {
    const g = all[i],
      s = statAddGame(R, g, smBandAt(all, i));
    if (s) seals[g.id] = s;
  }
  return { R, seals };
}
