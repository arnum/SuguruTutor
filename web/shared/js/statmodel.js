// The statistics model: Focus, Skill and Performance (tools/stats/README.md documents every number). This file is what
// they share: what a game says (its steps, smFacts), the reference time of a move (smRef), the record (statRec) and what
// it holds per technique, and statAddGame, which seals a game and updates the record. Each index is in its own file and
// is reached only through its interface (17 Dec. 2026: before, one file, and the screens read the Skill's insides):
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
  V: "2026-12-18a", // the model's version: a stored record from another version is rebuilt from the games (statui.js)
  N_NORMAL: 15, // your normal: the median of your last N readings on a board size
  FOCUS_MIN: 3, // Focus waits for this many readings of your own: before that there is no usual to compare with
  SESSION_GAP: 1800, // seconds without play that end a session; the normal is held still during a session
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
  START_DONE: 0.95, // completion (attempts not given up) before anything is known, weighing as 3 attempts
  K_DONE: 3,
  K_OWN: 10, // your speed on all hard techniques together weighs against the typical player's as if it were 10 finds
  K_TECH: 5, // a technique's own speed weighs against your speed on all of them as if that were 5 finds
  CUE: { camp: 1.3, train: 1.3 }, // a cued find's time × this = the same find in a game
  MISS_SEARCH: 2, // a miss drawn without records of its own: the time before the hint ÷ the typical find, until you
  // have 5 misses of your own (then your own median ratio)
  MIN_CELLS: 25, // Skill and Performance need at least a 5×5 board (a 4×4 has too few moves); Focus shows on any
  // steadiness per technique (3 Dec. 2026): words only once a technique has n finds of your own; steady at a spread of the
  // finds (log time, the middle half's width as a standard deviation) up to lo, hit-or-miss from hi (an ordinary player's
  // is about 1.2); getting steadier when the newer half is steady and the older one was at least mid, both at least n.
  // tools/stats/sim.js sets them: an ordinary player is called steady or hit-or-miss at most 1 in 10 times each way
  STEADY: { n: 20, lo: 0.78, hi: 1.65, mid: 1.1, missed: 1 / 3 },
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
const smFitted = () => typeof STAT_REF !== "undefined" && !(STAT_REF.fitted && STAT_REF.fitted.unfitted);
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
// places, len, filled, D]: the technique the board needed (the route analysis's avail) and the one you used, flags (1 you
// got past it with help: a hint, a guess, a check for errors; 2 a hint marked in the moves; 4 away: you were not there, or
// a stop of the clock or a Suppose cut the search; 8 the number was a hint; 16 a guess; 32 thought ahead: placed after
// others found in your head), its time with the wrong numbers
// on the way and its own time (ms), the wrong numbers, the places it could be made, the chain's length, the numbers on the
// board, and the technique that placed it directly when you found it yourself (easy or harder; else 0: the tools' price
// per link). Made from the moves, and kept in the game when they are cleared (core.js dropMoves), so the statistics and
// the tools read a game the same with them or without (16 Dec. 2026: before, the clearing kept only the per-move
// summary, which knows only the technique you used, so on a rebuild the cleared games fed Focus but not Skill). The
// techniques are those of the route analysis when the moves were cleared. The errors and slips are marked on a copy,
// whether or not the stored moves were marked; a slip's time is already in the next move's (markSlips), so it is not
// added again.
function smStepLog(g) {
  if (!(g.moves && g.moves.length && g.moves.some((m) => m.cls))) return null;
  const given = g.rows * g.cols - (g.empty || 0),
    moves = markErrors(g.moves.map((m) => Object.assign({}, m))),
    out = [];
  let pend = 0,
    wrong = 0;
  for (const m of moves) {
    if (m.cls === "wrong") {
      if (!m.slip) {
        pend += m.dt || 0;
        wrong++;
      }
      continue;
    }
    const N = m.avail || 0,
      U = m.cls === "hint" || m.cls === "guess" ? N : moveLevel(m);
    const flags =
      (m.cls === "hint" || m.cls === "guess" || m.chk || m.hint ? 1 : 0) |
      (m.cls === "hint" || m.hint ? 2 : 0) |
      (m.away || m.supd ? 4 : 0) |
      (m.cls === "hint" ? 8 : 0) |
      (m.cls === "guess" ? 16 : 0) |
      (m.cls === "ahead" ? 32 : 0);
    const filled = m.b ? [...m.b].filter((ch) => ch !== "0").length : given + out.length,
      D = m.cls === "easy" || m.cls === "harder" ? m.direct || 0 : 0;
    out.push([N, U, flags, (m.dt || 0) + pend, m.dt || 0, wrong, m.nAvail || 1, m.len || 0, filled, D]);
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
  // away is a stop of the clock (or a Suppose) cutting the step (route.js judgeMoves). A step log kept from before
  // 17 Dec. 2026 may also mark an easy step away by its time alone; a game with no stop of the clock and no Suppose had
  // no such cut, so its marks are read as play. (A game with a stop keeps its marks: which step was which is not known.)
  const cut = !!fresh || !!((g.route && g.route.pauses) || g.sups);
  if (log)
    return log.map(([N, U, f, t, own, wrong, pl, len, filled], i) => {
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
  const ratios = bas.map((s) => s.own / s.refU).sort((a, b) => a - b);
  // the spread of this game's easy moves (log, robust): the ordinary luck Focus's band is made of
  const lr = ratios.filter((x) => x > 0).map(Math.log),
    lm = smMedian(lr);
  const spread = lr.length >= 5 ? 1.4826 * smMedian(lr.map((x) => Math.abs(x - lm))) : null;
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
    reading: bas.length >= 3 && ref > 0 ? Math.log(actual / ref) : null, // Focus: with W_WRONG per wrong number
    readingT: easy.length >= 3 && refE > 0 && timeE > 0 ? Math.log(timeE / refE) : null, // the expected time's
    spread,
    medBasic: ratios.length ? ratios[ratios.length >> 1] : null,
    steps,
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
const smPush = (a, x, n) => {
  a.push(x);
  if (a.length > n) a.splice(0, a.length - n);
};
// per technique: need = [[found 0/1, time ÷ reference]], att = finds' time ÷ reference, done = cued attempts [1/0],
// nFound = needs found, all time (Skill's confidence in it)
const smTech = (R, L) => (R.tech[L] = R.tech[L] || { need: [], att: [], done: [] });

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
  if (!all.length) {
    // nothing before this session (a first session): the readings so far. Focus is "100 = your usual", so it waits for
    // a few of your own (2 Dec. 2026: before, the first game got one from the reference player); the time does not
    const sofar = Object.values(R.read)
      .flat()
      .filter((x) => x[k] != null)
      .sort((a, b) => a[0] - b[0])
      .slice(-SM.N_NORMAL)
      .map(at);
    if (sofar.length >= SM.FOCUS_MIN) return sofar;
    if (k === RD.focus) return null;
    const st = STAT_REF.readStart || {};
    return [st.time + gg * ((grade || 4) - 4)];
  }
  const off = own.length ? ((smMedian(own) - smMedian(all)) * own.length) / 5 : 0;
  return all.map((v) => v + off);
}
// ---------- Per technique: what the record says (the techniques panel, the expected time, the techniques model)
// Spotting per hard technique: how consistently you find it where the board needs it, a Beta posterior over its last
// WIN needs from start0 (START_SPOT) weighing K_SPOT; and the confidence in it, conf = finds ÷ (finds + K_CONF) over
// all your finds of it where the board needed it, so credit takes many examples, not one or two (17 Dec. 2026; before,
// a technique started from its family's rate, which gave a mixed chain 91 % after one board). Skill's mastery uses
// both; the expected time uses the consistency alone. Returns {a, b, mean, n, conf} per code.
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
// Met: a board in your games needed the technique (a need, found or not); the Skill screen lists the others ("Not met
// yet"). Until you find it where the board needs it, a technique gives Skill no credit (its confidence is 0): a find
// where an easier step was there, or a training or campaign board, shows you can do it, not that you spot it when the
// board needs it (17 Dec. 2026; before, its start counted: on the export of 17 Dec. the three hardest what-ifs, never
// needed, held 0.7 of a Skill of 7.6).
const smMet = (R, c) => !!(R.tech[c] && R.tech[c].need.length);
// The basics' score from your normal pace: 1 at or under FLUENT, falling in a straight line to 0 at K × FLUENT
function smFluent(R) {
  const pace = smMedian(R.basic) ?? smAnchor();
  return pace <= SM.FLUENT ? 1 : Math.max(0, 1 - (pace - SM.FLUENT) / ((SM.K - 1) * SM.FLUENT));
}
// ---------- Steadiness per technique (3 Dec. 2026): two players with the same speed can differ in how much their finds
// vary; the spread says what to practise (a hit-or-miss technique: the pattern, until you see it every time).
// The spread of finds (÷ reference): the middle half's width in log time, as a standard deviation
function smSpreadOf(a) {
  const l = a.map(Math.log).sort((x, y) => x - y),
    q = (p) => {
      const i = (l.length - 1) * p,
        lo = Math.floor(i),
        hi = Math.ceil(i);
      return l[lo] + (l[hi] - l[lo]) * (i - lo);
    };
  return (q(0.75) - q(0.25)) / 1.349;
}
// { word: "steady" | "erratic" | null, narrowing } for a technique, or null before it has SM.STEADY.n finds of your own
// (until then the model takes the spread from everyone's, so a word would be the ordinary player's under your name).
// Needs not found (a long search, then help) count against it as in spotting.
function smSteady(R, L) {
  const T = R.tech[L],
    S = SM.STEADY;
  if (!T || T.att.length < S.n) return null;
  const s = smSpreadOf(T.att),
    miss = T.need.length >= S.n ? T.need.filter((x) => !x[0]).length / T.need.length : 0;
  const word = s >= S.hi || miss >= S.missed ? "erratic" : s <= S.lo ? "steady" : null;
  const h = Math.floor(T.att.length / 2),
    narrowing = h >= S.n && smSpreadOf(T.att.slice(h)) <= S.lo && smSpreadOf(T.att.slice(0, h)) >= S.mid ? smSpreadOf(T.att.slice(0, h)) - smSpreadOf(T.att.slice(h)) : 0;
  return { word, spread: s, narrowing };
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

// The seal for a game, from the record before it; then the record is updated with the game.
// band: work out Skill's band for this game's seal too (skillLo, skillHi; about 10 ms)
function statAddGame(R, g, band = false) {
  SM_DRAWS = null; // perf.js: the draws of the game last added
  const f = smFacts(g);
  if (f.start - R.lastEnd > SM.SESSION_GAP) R.sessStart = f.start;
  let seal = null;
  if (!g.revealed && g.solved !== false && f.steps.length) {
    const cells = g.rows * g.cols;
    const fo = smFocus(R, f);
    // sess: the session's start (seconds), so the statistics can mark sessions
    // nAway: the moves judged away (route.js judgeMoves: you were not there, or a stop of the clock cut the search).
    // fed: how many games had fed Skill before this one (the Debug page's checks start at the 40th: the record is young
    // before). A game with neither moves nor a step log (its moves cleared before 16 Dec. 2026, and no export imported
    // since had them) gets Focus only: its data is missing, so it is not used for Skill or Performance (decided 16 Dec.
    // 2026; before, its seal compared with a Skill its like had never fed, in the app its start value)
    seal = { v: SM.V, focus: fo ? fo.focus : null, focusLo: fo ? fo.lo : null, focusHi: fo ? fo.hi : null, nBasic: f.nBasic, nAway: f.steps.filter((s) => s.away).length, fed: R.nFed || 0, sess: R.sessStart };
    if (smFitted() && cells >= SM.MIN_CELLS && f.full) {
      // Skill from the record before the game, on the grade of how the game was played (the techniques model reads the
      // aid; the struggle model has one scale); the band only where asked for: it is most of the cost
      const sk = smSkill(R, band, gradeAid(g));
      Object.assign(seal, { skill: sk.grade, skillLo: sk.lo, skillHi: sk.hi, level: sk.level, speed: sk.speed }, smPerf(R, f, g, sk.grade));
    }
  }
  // update the record. Focus's readings from every size; Skill's data only from boards that can show Skill (a 4×4 has
  // too few moves, and its spotting and speed would carry over unadjusted)
  if (f.reading != null) smPush((R.read[f.size] = R.read[f.size] || []), [f.end, f.reading, f.grade, f.readingT, f.spread], 60);
  if (g.rows * g.cols >= SM.MIN_CELLS) {
    if (f.medBasic != null) smPush(R.basic, f.medBasic, SM.BASIC_GAMES);
    const skip = new Set(f.oldHints); // older hinted games: which steps were hinted is unknown, so those are left out
    for (const s of f.steps) {
      // a find counts where the board needed a hard technique, so it must be known. An interrupted search (away: a stop
      // of the clock cut it, or a Suppose was in it) is left out: interruptions may cost Performance and Focus, never
      // Skill (decided 9 Dec. 2026; before, a hard step cut by a stop still counted)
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
  // each Skill model keeps what it needs of the game (all of them, so the Debug page can set them side by side)
  for (const m of Object.values(SKILL_MODELS)) if (m.add) m.add(R, f, g);
  R.lastEnd = Math.max(R.lastEnd, f.end);
  R.n++;
  return seal;
}

// A cued attempt (campaign step, training board) at a hard technique: time in seconds, or -1 for a give-up
function statAddCued(R, L, sec, ref, source) {
  if (!smHard(L)) return;
  const T = smTech(R, L);
  smPush(T.done, sec < 0 ? 0 : 1, SM.WIN);
  if (sec >= 0) smPush(T.att, (sec / ref) * (SM.CUE[source] || 1), SM.WIN_FIND);
}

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
