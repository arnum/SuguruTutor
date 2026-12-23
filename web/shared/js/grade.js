// Difficulty: simulated human solution -> effort per step -> peak, load and the overall number.

// Finer difficulty: simulate a human solution (always the easiest next number) and measure
//  - memory: how many invisible facts (eliminations/chain steps) you must at most keep in mind to find one number
//  - timing: how early in the solution the hardest step comes
//  - load:   how large a share of the numbers needs more than the simple techniques
// The level (technique) decides the whole number; the profile decides the decimal within the level.
function solveProfile(tutor, givens) {
  const known = givens.slice();
  const empty0 = known.filter((v) => !v).length;
  const steps = [],
    seen = new Set(); // patterns used at earlier placements
  let placed = 0;
  while (known.some((v) => !v)) {
    const h = tutor.easiest(known);
    if (!h) return null;
    const repeat = h.sig != null && seen.has(h.sig) ? 1 : 0;
    if (h.sig != null) seen.add(h.sig);
    steps.push({
      L: h.hardestLevel,
      T: h.hardest,
      vis: h.vis,
      mem: h.mem,
      len: h.len,
      inner: h.inner || [],
      multi: h.multi || 0,
      trial: h.trial || 0,
      built: h.built || 0,
      partial: h.partial || 0,
      repeat,
      opts: h.opts,
      progress: placed / empty0,
    });
    known[h.cell] = h.v;
    placed++;
  }
  return steps;
}
// Difficulty as effort, not as a ladder of techniques.
// Each step in a simulated human solution gets an effort as a sum of named terms:
//   recognition (how hard the pattern is to spot), memory (things to keep in mind at once),
//   length (the number of links in the reasoning), overview (how few places there were to make progress), and terms that depend on
//   whether you use the pencil. The puzzle's number is the heaviest step plus a small addition for many heavy steps and for them
//   coming early.
// Three layers: features (tutor.js describes each step: technique, cells, memory, ...), weights (GW below, written from
// tools/grade/weights.json) and effort (stepEffort). A calibration only changes weights.json; see tools/grade/README.md.
// History: fitted to 17 puzzles with measured time (Nov. 2026, correlation with log(time) 0.89); pairs and triples raised after
// 93 puzzles (18 Nov., 0.75 -> 0.80); techniques inside what-ifs (19 Nov.); the grade without pencil (20 Nov.).
// The aids (see AID_MODELS below): without pencil (the default) some things must be kept in your head that the
// pencil keeps on the board: weights.json has the numbers without pencil and, per technique, how much the pencil takes off
// (gen.py). Until 17 Dec. 2026 there was a third grade, as you used to play (the mixed way of the first games), which both
// were derived from; games from before pencil use was recorded now take the grade without pencil.
// The weights (GW) are in the game's own js/gradew.js, written by tools/grade/gen.py.
// ---------- The aids (17 Dec. 2026)
// What an aid does to the grade is one aid model's business. A model gives, for an aid and a method, the weights of the
// terms an aid may change (weights: memory, the pencil terms, and a price of its own added last), and may adjust a
// step's effort at the end (adjust). The route never depends on it: the tutor prices its choices with the memory weight
// no aid changes (GW.mem; whatIfCost in tutor.js), so a model can move grades, never a route, a hint or a judged move.
// One model is active (GW.aidModel, from weights.json); another can sit beside it and be compared on played games
// (tools/grade/features.js prints every model's fit).
// Suppose, in both models: the pencil's weights, then the chains and what-ifs part of the way to the rung below (supCut)
const supAdjust = (s, e, aid) => (aid === "suppose" ? e - supCut(s, e) : e);
const AID_MODELS = {
  // The pencil terms (20 Nov. 2026): without pencil, what the pencil would keep on the board must be remembered, term by
  // term (rows of GW.pencil: [0] with pencil, [1] without).
  terms: {
    weights(T, aid) {
      const P = GW.pencil,
        m = aid === "none" ? 1 : 0;
      return { mem: P.mem[m][T], tech: P.tech[m][T], multi: P.multi[m][T], trial: P.trial[m][T], built: P.built[m][T], repeat: P.repeat[m][T], partial: P.partial[m][T], len: P.len ? P.len[m][T] : 0, price: 0 };
    },
    adjust: supAdjust,
  },
  // A price per technique (17 Dec. 2026): the effort no aid changes (memory GW.mem, no pencil terms) plus one number per
  // technique and aid (rows of GW.aidPrice: [0] with pencil, [1] without; fitted by tools/grade/fitprice.js).
  price: {
    weights(T, aid) {
      return { mem: GW.mem, tech: 0, multi: 0, trial: 0, built: 0, repeat: 0, partial: 0, len: 0, price: GW.aidPrice[aid === "none" ? 1 : 0][T] };
    },
    adjust: supAdjust,
  },
};
const aidModel = () => AID_MODELS[GW.aidModel || "terms"];
// aid: "none", "pencil" or "suppose"; true and false still mean with and without pencil
const aidKey = (aid) => (aid === true ? "pencil" : aid === false ? "none" : aid);
// The effort for one step. The terms are added in a fixed order (the same as Java).
function stepEffort(s, aid = "pencil") {
  const T = s.T,
    A = aidModel().weights(T, aidKey(aid));
  // Recognition = the pattern's base price + how well this particular case hides
  const base = 1.0 * (GW.recog[T] || 0),
    v = s.vis;
  let shapeT = 0,
    openT = 0,
    workT = 0;
  if (v) {
    if (TT.method(T).pattern) shapeT = GW.vis * (GW.shapeSize * Math.min(GW.shapeSizeCap, Math.max(0, v.size - 2)) + GW.shapeBent * v.bent);
    openT = GW.vis * GW.open * (GW.openMid - v.fill); // crowded gives a discount, open gives an addition
    workT = GW.vis * Math.max(GW.workLo, Math.min(GW.workHi, GW.workPer * (v.work - GW.workMid)));
  }
  const R = base + shapeT + openT + workT;
  const memT = A.mem * Math.log2(1 + (s.mem || 0));
  // length: log2 of the links for every step, plus a price per link by method (chains and what-ifs, GW.link)
  const lenT = GW.len * Math.log2(1 + Math.max(0, (s.len || 1) - 1)) + (GW.link ? GW.link[T] : 0) * Math.max(0, (s.len || 1) - 1);
  const spot = GW.spot[Math.max(0, Math.min(4, s.opts == null ? 4 : s.opts))];
  const innerT = s.inner && s.inner.length ? GW.inner * Math.max(...s.inner.map((t) => GW.recog[t])) : 0;
  const cap = GW.pencil.multiCap,
    nopenT = A.tech,
    multiT = Math.max(-cap, Math.min(cap, A.multi * (s.multi || 0))),
    trialT = A.trial * (s.trial || 0),
    builtT = A.built * Math.log2(1 + (s.built || 0)),
    repeatT = -A.repeat * (s.repeat ? R : 0),
    partialT = A.partial * (s.partial || 0),
    // the length of the reasoning counts more without pencil (what-if: all the assumed numbers must be remembered)
    lenPT = A.len * Math.log2(1 + Math.max(0, (s.len || 1) - 1)),
    aidT = A.price; // the aid's own price for the method (0 in the terms model); last, so the sum is otherwise unchanged
  return {
    e: 1 + R + memT + lenT + spot + innerT + nopenT + multiT + trialT + builtT + repeatT + partialT + lenPT + aidT,
    R,
    base,
    shapeT,
    openT,
    workT,
    memT,
    lenT,
    spot,
    innerT,
    nopenT,
    multiT,
    trialT,
    builtT,
    repeatT,
    partialT,
    lenPT,
    aidT,
  };
}
// Terms that depend on the aid (for explaining the difference between the grades): the pencil terms ("terms") and the
// aid's price per technique ("price")
const PEN_TERMS = ["memT", "nopenT", "multiT", "trialT", "builtT", "repeatT", "partialT", "lenPT", "aidT"];
// The grade with Suppose (7 Dec. 2026): Suppose keeps the bookkeeping on the board, as the pencil makes eliminations
// cheaper, so the steps it helps with (the what-ifs, and the chains an assumption can stand in for) move SUP_SHARE of the
// way from their own effort towards the same step's effort priced as the technique a rung lower (its last method, with
// the step's own features), and without the price per step of a long what-if (GW.link): the numbers that follow stand on
// the board. Never up. The share is a guess until there are games played with Suppose to set it from (TUNING.md).
const SUP_SHARE = 0.5;
function supCut(s, e) {
  const u = TT.unitOf(s.T),
    fam = TT.family(u);
  if (fam !== "chain" && fam !== "whatif") return 0;
  const lower = TT.prev(u);
  if (lower === u) return 0;
  const lm = TT.methods(lower)[TT.methods(lower).length - 1],
    own = e != null ? e : stepEffort(s, true).e;
  const links = Math.max(0, (s.len || 1) - 1),
    low = stepEffort(Object.assign({}, s, { T: lm }), true).e - (GW.link ? GW.link[lm] * links : 0);
  return SUP_SHARE * Math.max(0, own - low);
}
// One loop for every aid: "pencil" (the default; true), "none" (false) or "suppose". The grade with pencil carries the one
// without as a whole object (np) and the one with Suppose as a number (sg); gradeOf reads them.
function gradeFromSteps(steps, aid = "pencil") {
  aid = aidKey(aid);
  const clamp = (x) => Math.max(0, Math.min(1, x)),
    model = aidModel();
  const N = steps.length,
    ef = steps.map((s) => {
      const x = stepEffort(s, aid);
      x.e = model.adjust(s, x.e, aid);
      return x;
    });
  let hi = 0;
  ef.forEach((x, i) => {
    if (x.e > ef[hi].e + 1e-9) hi = i;
  });
  const top = ef[hi],
    hs = steps[hi];
  const tech = steps.reduce((m, s) => TT.max(m, s.L), 0);
  // uses: per method, how many numbers on the route need it, as the step or inside it (a what-if's techniques), for
  // "About this puzzle"
  const uses = new Array(TECHS.methods.length).fill(0);
  for (const s of steps) for (const m of new Set([s.T, ...(s.inner || [])])) if (m != null && uses[m] != null) uses[m]++;
  // Overview: the average number of places to make progress. singlesFirst > 0: only the first steps (Pelánek 2011: the number
  // of easy moves over the first 20-30 steps predicts the time best for easy Sudoku; later everything becomes easy).
  const SF = GW.singlesFirst || 0,
    early = SF ? steps.slice(0, SF) : steps,
    avgOpts = early.reduce((a, s) => a + s.opts, 0) / early.length,
    narrow = steps.filter((s) => s.opts <= 1).length / N,
    nakedShare = steps.filter((s) => TT.method(s.T).naked).length / N; // steps where only a naked single (or a region shape) was possible
  const advCount = steps.filter((s) => TT.beyond(s.L)).length;
  let value,
    loadT = 0,
    earlyT = 0,
    nHard = 0,
    W = 0,
    peak;
  // Load: the sum of the effort in all non-trivial steps beyond the heaviest. Repeats of the same technique count less and less.
  const seen = {};
  ef.forEach((x, i) => {
    if (!TT.beyond(steps[i].L)) return;
    nHard++;
    const k = (seen[steps[i].T] = (seen[steps[i].T] || 0) + 1);
    if (i !== hi) W += Math.max(0, x.e - GW.loadOver) / (1 + GW.loadTechRepeat * (k - 1));
  });
  if (tech === TT.SINGLES) {
    // Only simple moves: the difficulty is how narrow the path is
    value =
      1 +
      GW.singlesK *
        (GW.singlesOptsW * clamp((GW.singlesOptsMid - avgOpts) / GW.singlesOptsSpan) +
          GW.singlesNarrowW * clamp(narrow / GW.singlesNarrowSpan) +
          (GW.singlesNakedW ? GW.singlesNakedW * clamp(nakedShare / GW.singlesNakedSpan) : 0));
  } else {
    loadT = GW.loadWeight * (1 - Math.exp(-W / GW.loadScale));
    earlyT = GW.early * (1 - hs.progress);
    peak = top.e + earlyT;
    value = peak + loadT;
  }
  if (tech === TT.SINGLES) peak = value;
  const load = tech === TT.SINGLES ? 0 : Math.max(1, Math.min(10, Math.round(10 * (1 - Math.exp(-(W + Math.max(0, top.e - GW.loadOver)) / GW.loadCountScale)))));
  value = Math.max(1, Math.min(GW.cap, Math.round(value * 10) / 10));
  const band = Math.min(9, Math.floor(value)); // level 9 (Diabolical) covers everything from 9 up
  // The grade without pencil (the default, see tools/grade/weights.json) as a full grade object, so the explanation can show its own terms
  const np = aid === "pencil" ? gradeFromSteps(steps, "none") : null;
  // the grade with Suppose, as a number (the same as with pencil when there is no what-if or chain to help with)
  const sg = aid === "pencil" ? gradeFromSteps(steps, "suppose").value : undefined;
  return {
    np,
    sg,
    value,
    level: band,
    band,
    decimal: Math.min(9, Math.round((value - band) * 10)), // 10 and above count as the top of level 9
    tech,
    uses,
    total: N,
    advCount,
    avgOpts,
    narrow,
    mem: Math.max(...steps.map((s) => s.mem)),
    len: Math.max(...steps.map((s) => s.len || 0)),
    hard: {
      T: hs.T,
      L: hs.L,
      mem: hs.mem,
      len: hs.len,
      opts: hs.opts,
      progress: hs.progress,
      e: top.e,
      R: top.R,
      base: top.base,
      shapeT: top.shapeT,
      openT: top.openT,
      workT: top.workT,
      vis: hs.vis || null,
      memT: top.memT,
      lenT: top.lenT,
      spot: top.spot,
      innerT: top.innerT,
      inner: hs.inner || [],
      multi: hs.multi || 0,
      nopenT: top.nopenT,
      multiT: top.multiT,
      trialT: top.trialT,
      builtT: top.builtT,
      repeatT: top.repeatT,
      partialT: top.partialT,
      lenPT: top.lenPT,
      aidT: top.aidT,
      trial: hs.trial || 0,
      built: hs.built || 0,
      repeat: hs.repeat || 0,
      partial: hs.partial || 0,
    },
    fit: GW.fit,
    nHard,
    W,
    loadT,
    earlyT,
    peak: Math.round(Math.min(GW.cap, peak) * 10) / 10,
    load,
    series: ef.map((x, i) => (!TT.beyond(steps[i].L) ? 0 : Math.round(x.e * 10) / 10)),
    lv: steps.map((s) => s.L * 100 + Math.min(99, s.opts || 1)), // for the personal time estimate
  };
}
// ---------- How a grade is kept, and the one way to read it (17 Dec. 2026)
// Each aid with a grade of its own: "none" (no aid or colours: the default), "pencil" and "suppose". A grade object
// (gradeFromSteps, a puzzle's p.grade) holds the grade with pencil, the one without as a whole object (np) and the one
// with Suppose as a number (sg); a stored game keeps them as fields (value, np, npk, npl, sg, peak, load). Only gradeOf
// reads them and only gradeFields writes a game's, so nothing else knows how a grade is kept.
// gradeOf(x, aid): { value, peak, load, full, own } for a grade object, a puzzle or a stored game. full: the grade object,
// where there is one (the explanation needs its heaviest step). own: false when that aid has no grade of its own there
// and the one with pencil stands in. null for a puzzle without a grade.
function gradeOf(x, aid) {
  const o = x && x.value === undefined && "grade" in x ? x.grade : x;
  if (!o) return null;
  const num = (v) => (v == null ? v : +v); // a game without a grade keeps saying so
  if (aid === "none" && o.np != null) {
    if (typeof o.np === "object") return { value: num(o.np.value), peak: o.np.peak, load: o.np.load, full: o.np, own: true };
    return { value: num(o.np), peak: o.npk != null ? o.npk : o.peak, load: o.npk != null ? o.npl : o.load, full: null, own: true };
  }
  if (aid === "suppose" && o.sg != null) return { value: num(o.sg), peak: o.peak, load: o.load, full: null, own: true };
  return { value: num(o.value), peak: o.peak, load: o.load, full: o.hard ? o : null, own: aid === "pencil" };
}
// The aids, from least to most (7 Dec. 2026; Autopencil 17 Dec.): one row each, and everything that asks about a game's
// aid reads its row: its name, the words beside a game's grade ("with pencil"), its dot in the charts (statui.js aidDot)
// and the grade it counts by. A game counts by the grade of how it was played (17 Dec. 2026: the statistics, the lists,
// the sheets and the solved page). Colours keep the grade without pencil (they do no work), Autopencil is the pencil in
// use (recorded as its own aid, the user's decision), Suppose has its own grade (g.sg). Only a hint makes a game "with
// help" (a hint gives away a number); the others are your own tools on the board. (Before, four places each worked out
// a game's aid with their own rules, and the game sheet called an Autopencil game "counted with pencil (your setting)".)
const AIDS = [
  { id: "none", name: tr("no aid"), with: "", grade: "none", dot: "disc" },
  { id: "colours", name: tr("colours"), with: tr("with colours"), grade: "none", dot: "diamond" },
  { id: "pencil", name: tr("pencil"), with: tr("with pencil"), grade: "pencil", dot: "square" },
  { id: "auto", name: tr("Autopencil"), with: tr("with Autopencil"), grade: "pencil", dot: "star" },
  { id: "suppose", name: tr("Suppose"), with: tr("with Suppose"), grade: "suppose", dot: "triangle" },
  { id: "hint", name: tr("hint"), with: "", grade: null, dot: null },
];
const AID = Object.fromEntries(AIDS.map((a, i) => [a.id.toUpperCase(), i])); // AID.NONE … AID.HINT
const PEN_MIN = 3; // this many pencil notes before a game counts as played with pencil
// The most a game used of the board's own tools (hints aside). Below Suppose: Autopencil (g.auto, autopen.js), the pencil
// (PEN_MIN notes, or the setting "with pencil": penOn, the player's declaration), colours (g.col), none. A game from
// before pencil use was stored (g.pen null) has none.
const penAid = (g) => (g.auto ? AID.AUTO : g.pen >= PEN_MIN || g.penOn ? AID.PENCIL : g.col ? AID.COLOURS : AID.NONE);
const aidTools = (g) => (g.sups ? AID.SUPPOSE : penAid(g));
// whether the game counts as played with pencil (null: from before the app stored it)
const penUsed = (g) => (g.pen == null ? null : AIDS[penAid(g)].grade === "pencil");
// gradeAid: the grade a played game counts by (Suppose without a grade of its own: the aid below it); gradeFor: that grade
const gradeAid = (g) => (g.sups && gradeOf(g, "suppose").own ? "suppose" : AIDS[penAid(g)].grade);
const gradeFor = (g) => gradeOf(g, gradeAid(g)).value;
// A grade's band (its whole part, 1 to 9), and a played game's
const bandOf = (v) => Math.min(9, Math.max(1, Math.floor(+v || 1)));
const gBand = (g) => bandOf(gradeFor(g));
// A puzzle's grade object is whole and made with today's weights (else store.js grades the puzzle again)
const gradeCurrent = (gr) => !!(gr && gr.hard && gr.load !== undefined && gr.fit === GW.fit && gr.lv);
// The fields a game keeps of its grade (store.js when the game ends, main.js when it is graded again). sups: the game
// used Suppose, so it keeps that grade too.
function gradeFields(gr, sups) {
  const n = gradeOf(gr, "none"),
    f = { value: gr.value, level: gr.band, tech: gr.tech, peak: gr.peak, load: gr.load, nHard: gr.nHard, np: n.value, npk: n.peak, npl: n.load };
  if (sups && gr.sg != null) f.sg = gr.sg;
  return f;
}
// A played game graded anew with today's weights from its puzzle code: the app's regrade of old games (main.js) and the
// tools' reading of exports (tools/stats/exports.js), so both read the same grades. A game is stale when it was graded
// with other weights (or before the levels were kept). false: the code gives no grade.
const gameGradeStale = (g) => (g.fit !== GW.fit || (!g.lv && !g.arc)) && !!g.code && !g.noRegrade;
function regradeGame(SE, g) {
  const d = decodePuzzle(g.code),
    st = solveProfile(createTutor(SE.makeGeometry(d.rows, d.cols), d.region), d.givens),
    gr = st && gradeFromSteps(st);
  if (!gr) return false;
  Object.assign(g, gradeFields(gr, g.sups)); // with the grade with Suppose when it was played with it
  g.scale = 2;
  g.fit = GW.fit;
  g.lv = gr.lv;
  // the grade as you used to play went on 17 Dec. 2026
  delete g.tg;
  delete g.tgk;
  delete g.tgl;
  return true;
}
// Campaign: the same puzzle started where technique L is the next step. The easiest way is walked from the start until its
// next number needs L; the numbers placed on the way become givens. null if the way never needs L.
function startAtTechnique(SE, p, L) {
  const geo = SE.makeGeometry(p.rows, p.cols),
    tu = createTutor(geo, p.region),
    known = p.givens.slice();
  for (let k = 0; k < known.length; k++) {
    const h = tu.easiest(known);
    if (!h) return null;
    if (h.hardestLevel === L) {
      const q = Object.assign({}, p, { givens: known.slice(), code: null, startAt: L });
      const st = solveProfile(createTutor(geo, p.region), q.givens);
      q.grade = st ? gradeFromSteps(st) : null;
      return q;
    }
    known[h.cell] = h.v;
  }
  return null;
}
// Where within the band a puzzle's grade lies (its decimals). Words of their own: only the grade's bands have difficulty
// words.
const NUANCES = [
  { id: "alle", label: tr("All"), lo: 0, hi: 9 },
  { id: "mild", label: tr("Low|nuance"), lo: 0, hi: 3 },
  { id: "middel", label: tr("Middle|nuance"), lo: 4, hi: 6 },
  { id: "haard", label: tr("High|nuance"), lo: 7, hi: 9 },
];
// A puzzle's technique: the hardest on its cheapest route (the grade's), as the hints and the grade see it. Only a board
// without a route (one that needs guessing) falls back on the rater's ladder.
const techOf = (p) => (p.grade && p.grade.tech ? p.grade.tech : p.rating.level);
// How far a board made is from what was asked for (0: all of it): the technique first, then the band, then the place within it
// (dec) and how long it is (load, only where a short or a long one was asked for)
function missedBy(p, d, { band, dec, steps, load }) {
  const tech = d.startAt ? (steps && steps.some((s) => s.L === d.startAt) ? 0 : 100) : d.must ? Math.abs(TT.rank(techOf(p)) - TT.rank(d.must)) * 100 : 0,
    place = dec < d.lo ? d.lo - dec : dec > d.hi ? dec - d.hi : 0,
    length = load == null ? 0 : d.kind === "kort" ? Math.max(0, load - 3) : d.kind === "lang" ? Math.max(0, 6 - load) : 0;
  return tech + Math.abs(band - d.level) * 10 + place + length;
}
// Generate for a level AND a decimal range. Runs both in the background worker and as a fallback in the page.
function generateGraded(SE, d, onProgress) {
  // d.level is a difficulty band (1-9); d.must is an optional technique unit (a code, see TT) the puzzle must need.
  const t0 = Date.now();
  let best = null,
    bestKey = Infinity,
    tries = 0,
    seed = d.seed,
    tt = d.must || TT.start(d.level); // the unit a band starts from (the technique table's bands)
  while (true) {
    const left = d.budget - (Date.now() - t0);
    const p = SE.generate(d.rows, d.cols, tt, seed++, Math.max(1200, Math.min(4000, left)), null, d.maxRegion || 5);
    const steps = solveProfile(createTutor(SE.makeGeometry(d.rows, d.cols), p.region), p.givens);
    p.grade = steps ? gradeFromSteps(steps) : null;
    p.target = d.level;
    p.targetNp = !!d.np; // the band was looked for on the grade without pencil (core.js pTargetBand)
    tries++;
    // d.np: the player plays without pencil, so the band applies to the grade without pencil
    const g = p.grade ? gradeOf(p, d.np ? "none" : "pencil") : null,
      gv = g && g.value;
    const band = p.grade ? Math.min(9, Math.floor(gv)) : TT.band(p.rating.level),
      dec = p.grade ? Math.min(9, Math.round((gv - band) * 10)) : 0;
    // d.startAt (training, campaign): the easiest way must use the technique, so the board can start where it is next.
    const key = missedBy(p, d, { band, dec, steps, load: g ? g.load : null });
    if (key < bestKey) {
      best = p;
      bestKey = key;
    }
    if (onProgress) onProgress(tries, band, dec);
    if (key === 0 || Date.now() - t0 > d.budget) break;
    // Search for the technique that hits the band most often: too easy -> a harder technique, too hard -> an easier one
    if (!d.must) tt = band < d.level ? TT.above(tt) : band > d.level ? TT.max(d.level === 1 ? TT.SINGLES : TT.code("neighbour"), TT.below(tt)) : tt;
  }
  best.nuance = d.nuance;
  if (d.startAt) {
    const q = startAtTechnique(SE, best, d.startAt);
    if (q) return q;
  }
  return best;
}
