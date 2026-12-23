// Skill (statmodel.js has what the indices share): what you can do, a grade: the grades you are comfortable up to plus
// how fast you find the hard steps. Skill models live side by side (SKILL_MODELS, 17 Dec. 2026, like the grade's aid
// models): each keeps what it needs of a game (add) and gives Skill from the record (skill). SK.model is the one in
// use; the others keep their data alongside, so the Debug page sets them side by side, and a change of model or of its
// numbers re-seals the games (statmodel.js smFingerprint). The screens and the tools reach Skill only through:
//   smSkill(R, band, aid) → { model, grade, lo, hi (90 %), level, speed, ... }: the level is "comfortable up to"
//   smSkillNow(R, aid): the current Skill with its band, once per state of the record
//   smCosts(games) → per technique what it costs you: how often you get stuck in it, and the time a game goes on it
//   smPractise(cost) → { L, share, lost, ... } or null: what to practise next, from that, whatever the model
//   smGameStruggle(R, end): a game's struggle, for its seal
//   smModeAim(sk, mode): Relax's and Challenge's grade
// The models:
//   struggle (in use since 17 Dec. 2026): the grade where your games turn into struggles, a curve fitted to your games
//   techniques (until 17 Dec. 2026): how far up the grade profile the techniques you find carry you

const SK = {
  model: "struggle", // the Skill model in use
  // The struggle model's numbers (conventions, TUNING.md): a struggle is a game in which a hard step needed help, or
  // took more than LONG × your usual hard step
  LONG: 3,
  EDGE: 6, // how sharp that line is: a hard step at 2 × your usual counts 0.08 of a struggle, at 2.5 × 0.25, at 3 × half, at 4 × 0.85
  Q: 0.25, // the level ("comfortable up to"): where 1 game in 4 has a struggle
  TOP: 100, // your usual hard step and the curve: from your TOP hardest games (an easy game's hard steps are quicker)
  HALF: 30, // days: a game weighs half for every HALF days before your last game
  // The curve starts from a typical player's, comfortable up to this grade (the grade the app starts new players at), as
  // if you had played n such games among your hardest. So the first struggle does not decide everything
  START: { grade: 3.5, n: 3 },
  WIDTH: 2.7, // the curve's width: the grades from 1 in 4 to 3 in 4 games with a struggle (your record, 18 Dec.)
  // The modes' aims (smModeAim): the share of your games with a struggle there (q); where there is a Skill but no curve
  // (the techniques model), the distance (d) from Skill; newgame.js takes d from your usual grade where there is none
  MODES: { relax: { q: 0.1, d: -1 }, challenge: { q: 1 / 3, d: 0.5 } },
};

// ---------- The techniques model
// Skill's table (the grade profile, STAT_PROFILE) on one aid's grade: { top, puzzles: [[grade, units]] }. It holds each
// puzzle's grade without pencil, with pencil and with Suppose, so Skill is on the scale of the grade it is set against: a
// game's seal on the grade of how that game was played, the Statistics page and the modes on the grade you are shown
const SM_PROF = {};
function smProfile(aid = "none") {
  const P = STAT_PROFILE;
  return SM_PROF[aid] || (SM_PROF[aid] = { top: P.top[aid], puzzles: P.units.map((u, i) => [P.grades[aid][i], u]) });
}
// 1 + the area under the clean-solve curve of the profile, for mastery m[code] (0..1), up to the profile's top: the
// highest grade the techniques alone give. Above it only the length of the what-ifs differs, and the curve knows nothing
// of length: it would lie flat and pay for every grade the scale is stretched by (14 Dec. 2026).
function smRepertoire(m, aid = "none") {
  const P = smProfile(aid),
    bin = 0.25,
    bins = {};
  for (const [gr, units] of P.puzzles) {
    let ch = 1;
    for (const u of units) ch *= m[u] != null ? m[u] : SM.START_SPOT;
    const k = Math.floor(gr / bin);
    (bins[k] = bins[k] || []).push(ch);
  }
  const ks = Object.keys(bins)
    .map(Number)
    .sort((a, b) => a - b);
  if (!ks.length) return 1;
  const top = P.top || (ks[ks.length - 1] + 1) * bin;
  const avg = (k) => bins[k].reduce((a, b) => a + b, 0) / bins[k].length;
  let prev = null,
    area = 0;
  for (let k = Math.floor(1 / bin); k * bin < top; k++) {
    let v = bins[k] ? avg(k) : prev;
    if (v == null) v = avg(ks[0]);
    if (prev != null) v = Math.min(v, prev); // the curve only falls as the grade rises
    area += v * bin;
    prev = v;
  }
  return 1 + area;
}
// How often each hard technique appears in the profile's puzzles up to one grade above a repertoire
function smWeights(rep, aid = "none") {
  const w = {};
  for (const [gr, units] of smProfile(aid).puzzles) if (gr <= rep + 1) for (const u of units) if (smHard(u)) w[u] = (w[u] || 0) + 1;
  return w;
}
// Speed in grades: the weighted mean, over the techniques, of log(typical player ÷ your time) ÷ log(PER_GRADE)
function smSpeedShift(mu, w) {
  let s = 0,
    n = 0;
  const la = Math.log(smSpeedAnchor());
  for (const u in w) {
    s += w[u] * (la - (mu[u] != null ? mu[u] : la));
    n += w[u];
  }
  return n ? s / n / Math.log(SM.PER_GRADE) : 0;
}
// The techniques model's Skill: {grade, lo, hi (90 %), level (the repertoire), speed, mastery, aid}, on aid's grade
// (smProfile). The band: SAMPLES draws of
// every technique's spotting, completion and speed from their own uncertainty (seeded, so the same record gives the same
// band). The band is most of the cost (95 % of a rebuild), so only the current Skill has one (smSkillNow, 2 Dec. 2026);
// the seals keep the value.
function skTechniques(R, band = true, aid = "none") {
  const sp = smSpotting(R),
    fl = smFluent(R),
    parts = smSpeedParts(R);
  const mastery = {};
  for (const c of TT.list()) {
    if (smIsBasic(c)) mastery[c] = fl;
    else if (sp[c]) mastery[c] = sp[c].mean * sp[c].conf;
  }
  const rep = smRepertoire(mastery, aid),
    w = smWeights(rep, aid),
    speed = smSpeedShift(parts.mu, w);
  if (!band) return { model: "techniques", grade: rep + speed, lo: null, hi: null, level: rep, speed, mastery, spotting: sp, speedParts: parts, aid };
  // the band
  const { gauss, beta } = smRandom(11);
  const draws = [];
  for (let k = 0; k < SM.SAMPLES; k++) {
    const m = {},
      mu = {},
      spk = smSpotting(R, beta(SM.K_START * SM.START_SPOT, SM.K_START * (1 - SM.START_SPOT))),
      dOwn = parts.sdOwn * gauss(); // your speed on all hard techniques: one draw shared by every technique
    for (const c of TT.list()) {
      if (smIsBasic(c)) m[c] = fl;
      else if (spk[c]) {
        m[c] = beta(spk[c].a, spk[c].b) * spk[c].conf;
        mu[c] = parts.mu[c] + parts.share[c] * dOwn + parts.sd[c] * gauss();
      }
    }
    const r = smRepertoire(m, aid);
    draws.push(r + smSpeedShift(mu, smWeights(r, aid)));
  }
  draws.sort((a, b) => a - b);
  return {
    model: "techniques",
    grade: rep + speed,
    lo: draws[Math.floor(0.05 * draws.length)],
    hi: draws[Math.floor(0.95 * draws.length)],
    level: rep,
    speed,
    mastery,
    spotting: sp,
    speedParts: parts,
    aid,
  };
}

// ---------- The struggle model (17 Dec. 2026; one fitted curve since 18 Dec.)
// Skill is where your games turn into struggles. A game is a struggle when a hard step (pairs and up, not cut by a stop of
// the clock) needed help, or took more than LONG × your usual hard step. For the curve the line is soft (EDGE): a game
// counts as how much of a struggle it was, 0 to 1, half on the line, so a usual that moves by a few seconds moves every game
// a little and turns none over. Your usual: the middle-half mean (smMid) of the hard steps you got past on your own in your
// TOP hardest games, one for every board size (each step scaled to 6×6 by the reference's size factor). The curve: the
// chance that a game at a grade is a struggle, a logistic (as in Elo and the Rasch model), fitted to every game at its own
// grade, by how much of a struggle it was, recent ones weighing more (HALF). Two numbers: its middle (half your games a
// struggle) and its width (the grades from 1 in 4 to 3 in 4), the width pulled towards the typical WIDTH while you have few
// games (as if the typical were K_OWN games, as speed is). The level ("comfortable up to") is where it reaches Q: its middle
// less half its width. Above your games the curve is the estimate. No buckets and no cap (until 18 Dec.: whole-grade buckets
// joined by straight lines, capped at the mean of your 12 hardest games; the fitted curve predicts games left out of the fit
// better, log loss 0.410 against 0.418). It starts from a typical player's (START), as if you had played a few such games.
// Every game is judged against your usual as it is now, so Skill comes from the record alone. Speed: your hard finds in all
// games, recent ones weighing more, against the typical player. The band: the curve's own uncertainty (a game counting by
// its weight), where its band reaches Q, with speed's. R.sg, one entry per game with a hard step: [end (s), grade, board
// size ("6x6"), help (1: shown the solution, or an older hinted game, whose hinted steps are unknown), steps: [[technique
// needed, seconds, 1 got past with help]], finds: [time ÷ reference]]. Every game is kept.
function sgAdd(R, f, g) {
  if (g.rows * g.cols < SM.MIN_CELLS || !f.full) return;
  const skip = new Set(f.oldHints),
    steps = f.steps.filter((s) => s.i > 0 && !s.away && smHard(s.N)).map((s) => [s.N, Math.round(s.t * 10) / 10, s.miss ? 1 : 0]),
    finds = f.steps.filter((s) => s.i > 0 && !s.away && !s.miss && s.own > 0 && smHard(s.N) && smHard(s.U) && s.refU && !skip.has(s.U)).map((s) => Math.round((1e4 * s.own) / s.refU) / 1e4),
    help = g.revealed || f.oldHints.length ? 1 : 0;
  // a game without a hard step (37 of your 161 games at grade 5 needed none: singles alone reach it) cannot be a
  // struggle, so it says nothing of the level; counted as one without, it lifted the level from 6.3 to 7.0
  if (!steps.length && !help) return;
  R.sg = R.sg || [];
  R.sg.push([f.end, Math.round(100 * f.grade) / 100, f.size, help, steps, finds]);
}
const sgFac = (sz) => Math.exp((STAT_REF.sizeHard || 0) * Math.log(sz.split("x").reduce((a, b) => a * b, 1) / 36));
// Your TOP hardest games (by grade, the later first among equals): what your usual and the curve read
const sgHardest = (list) => list.slice().sort((x, y) => y[1] - x[1] || y[0] - x[0]).slice(0, SK.TOP);
// Your usual hard step (seconds, by board size: "6x6"): the middle-half mean of the hard steps you got past on your own in
// your TOP hardest games, scaled from 6×6 by the reference's size factor; null before any
function sgUsual(list) {
  const a = [];
  for (const e of sgHardest(list)) for (const s of e[4]) if (!s[2] && s[1] > 0) a.push(s[1] / sgFac(e[2]));
  const m = a.length ? Math.exp(smMid(a)) : null;
  return (sz) => (m == null ? null : m * sgFac(sz));
}
const sgLogit = (q) => Math.log(q / (1 - q)),
  sgSig = (z) => 1 / (1 + Math.exp(-z)),
  SG_B = (2 * Math.log(3)) / SK.WIDTH, // the curve's steepness, from its width
  SG_Z = 1.645; // the band: 9 in 10 (5 to 95 %)
// How much of a struggle, 0 to 1: a step (1 when it needed help, else by its time against LONG × your usual, u), and a
// game, its hardest step's. It is called a struggle from half, which is the line itself
const sgStep = (s, u) => (s[2] ? 1 : u == null || !(s[1] > 0) ? 0 : sgSig(SK.EDGE * Math.log(s[1] / (SK.LONG * u))));
const sgHow = (e, usual) => (e[3] ? 1 : Math.max(0, ...e[4].map((s) => sgStep(s, usual(e[2])))));
const sgIs = (how) => how >= 0.5;
const sgStruggle = (e, usual) => sgIs(sgHow(e, usual));
// The curve through games [{ g: grade, s: how much of a struggle, w: weight }]: { mid, sd } with the chance of a struggle at
// grade g sgSig(SG_B (g − mid)), sd the uncertainty of its middle (a game counting by its weight, so a game of HALF days ago
// gives half a game's certainty). It includes the typical player's START.n games, at the middle of that player's curve, half
// of them struggles, so there is a curve from your first game on, whether you struggle always or never. They weigh what your
// games do on average: a fixed weight gains on yours as they get older (Skill -0.44 after 300 easy games), and one that
// fades leaves a player who never struggles without a hold (Relax at grade 14 after a year at grade 3)
function sgFit(own) {
  const w = own.reduce((s, x) => s + x.w, 0) / own.length,
    obs = own.concat({ g: SK.START.grade - sgLogit(SK.Q) / SG_B, s: 0.5, w: SK.START.n * w });
  let W = 0,
    Y = 0,
    G = 0;
  for (const x of obs) {
    W += x.w;
    Y += x.w * x.s;
    G += x.w * x.g;
  }
  let m = G / W - sgLogit(Y / W) / SG_B,
    h = 0;
  for (let it = 0; it < 100; it++) {
    let u = 0;
    h = 0;
    for (const x of obs) {
      const p = sgSig(SG_B * (x.g - m));
      u += x.w * (x.s - p);
      h += x.w * p * (1 - p);
    }
    const d = Math.max(-1, Math.min(1, -u / (SG_B * h)));
    m += d;
    if (Math.abs(d) < 1e-9) break;
  }
  return { mid: m, sd: 1 / (SG_B * Math.sqrt(h)) };
}
// On curve c: where it reaches share q; its share at grade g; the band of its share at g ([lo, hi])
const sgAt = (c, q) => c.mid + sgLogit(q) / SG_B;
const sgShare = (c, g) => sgSig(SG_B * (g - c.mid));
const sgShareBand = (c, g) => [sgSig(SG_B * (g - c.mid - SG_Z * c.sd)), sgSig(SG_B * (g - c.mid + SG_Z * c.sd))];
// The level, from your games: { level (null without games), usual, curve, seen: whether you have had a struggle, games: [[grade, how much of a struggle, weight, 1 read by
// the curve]], band: the level's [lo, hi], fit: { loss, flat } (log loss per game the curve reads, of the curve and of
// one share for every grade) }
function sgLevel(list) {
  if (!list.length) return { level: null, usual: () => null, curve: null, seen: false, games: [], band: [null, null], fit: null };
  const usual = sgUsual(list),
    tl = list[list.length - 1][0],
    top = new Set(sgHardest(list)),
    obs = list.map((e) => ({ g: e[1], s: sgHow(e, usual), w: Math.pow(0.5, (tl - e[0]) / (SK.HALF * 86400)), top: top.has(e) })),
    read = obs.filter((x) => x.top),
    c = sgFit(read),
    level = sgAt(c, SK.Q);
  let W = 0,
    Y = 0,
    L = 0;
  for (const x of read) {
    const p = Math.min(1 - 1e-9, Math.max(1e-9, sgShare(c, x.g)));
    W += x.w;
    Y += x.w * x.s;
    L -= x.w * (x.s * Math.log(p) + (1 - x.s) * Math.log(1 - p));
  }
  const r = Y / W;
  return {
    level,
    usual,
    curve: c,
    seen: obs.some((x) => sgIs(x.s)), // in any game: a Skill you have had does not go away when that game leaves your hardest
    games: obs.map((x) => [x.g, x.s, x.w, x.top ? 1 : 0]),
    band: [level - SG_Z * c.sd, level + SG_Z * c.sd],
    fit: r > 0 && r < 1 ? { loss: L / W, flat: -(r * Math.log(r) + (1 - r) * Math.log(1 - r)) } : null,
  };
}
// Speed: your hard finds in all your games (an easy game's finds are as much your speed as a hard one's), recent ones
// weighing more as in the curve (HALF), against the typical player (smSpeedAnchor), pulled towards it while there are
// few (K_OWN), in grades (PER_GRADE)
function sgSpeed(list) {
  const r = [],
    w = [],
    tl = list.length ? list[list.length - 1][0] : 0;
  for (const e of list)
    for (const x of e[5]) {
      r.push(x);
      w.push(Math.pow(0.5, (tl - e[0]) / (SK.HALF * 86400)));
    }
  const la = Math.log(smSpeedAnchor()),
    n = w.reduce((a, b) => a + b, 0),
    mu = r.length ? (n * smMid(r, w) + SM.K_OWN * la) / (n + SM.K_OWN) : la,
    lg = Math.log(SM.PER_GRADE);
  return { speed: (la - mu) / lg, sd: (1.093 * smSpreadHard()) / Math.sqrt(n + SM.K_OWN) / lg, n };
}
// The struggle model's Skill: { model, grade and level (null until your first struggle: until then the curve is mostly the
// typical player's, so it steers the modes but is not told as yours; 22 Dec. 2026), lo, hi, levelBand: [lo, hi], speed, mid,
// width, at(q): where the curve reaches share q, share(g), shareBand(g): its band at grade g, games: [[grade, how much of a
// struggle, weight, read]], fit, usual }. The band (lo, hi): the level's and speed's, joined as the root of their squares
function skStruggle(R, band = true) {
  const list = R.sg || [],
    lv = sgLevel(list),
    sp = sgSpeed(list),
    c = lv.curve,
    out = {
      model: "struggle",
      grade: lv.seen ? lv.level + sp.speed : null,
      lo: null,
      hi: null,
      level: lv.seen ? lv.level : null,
      levelBand: lv.band,
      speed: sp.speed,
      mid: c ? c.mid : null,
      width: c ? SK.WIDTH : null,
      at: c ? (q) => sgAt(c, q) : null,
      share: c ? (g) => sgShare(c, g) : null,
      shareBand: c ? (g) => sgShareBand(c, g) : null,
      games: lv.games,
      fit: lv.fit,
      usual: lv.usual,
    };
  if (!band || !lv.seen) return out;
  const s = Math.hypot(lv.level - lv.band[0], SG_Z * sp.sd);
  return Object.assign(out, { lo: out.grade - s, hi: out.grade + s });
}

// ---------- The models and the interface
const SKILL_MODELS = {
  techniques: { skill: (R, band, aid) => skTechniques(R, band, aid) },
  struggle: { skill: (R, band) => skStruggle(R, band), add: sgAdd },
};
// Skill from the record, by the model in use (or the one named): aid is the grade the techniques model reads Skill on
// (the struggle model has one scale: each game's grade as played)
function smSkill(R, band = true, aid = "none", model = SK.model) {
  return SKILL_MODELS[model].skill(R, band, aid);
}
// What each technique costs you, over your games (list; 4×4 left out, as for Skill), whatever the model. You were stuck in a
// step when it needed help or was a long search, the move judgement's (route.js longSearch), against your usual time for
// the technique the board needed (smUsual). Per technique, by code: { steps, helped: how many; usual (seconds, or null);
// share: how much of its steps you were stuck in; time: seconds a game goes on it, lost: the part of it over your usual
// when you were stuck }. Recent games weigh more (HALF) in the last three.
function smCosts(list) {
  const G = list.filter((g) => g.rows * g.cols >= SM.MIN_CELLS).map((g) => [Date.parse(g.end) / 1000, smNeeds(g)]).filter((x) => x[1].length),
    usual = smUsual(list.filter((g) => g.rows * g.cols >= SM.MIN_CELLS)),
    tl = Math.max(0, ...G.map((x) => x[0])),
    out = {};
  let W = 0; // the games, by their weight
  for (const [end, steps] of G) {
    const w = Math.pow(0.5, (tl - end) / (SK.HALF * 86400));
    W += w;
    for (const [N, t, miss] of steps) {
      const u = usual[N] != null ? usual[N] : null,
        o = (out[N] = out[N] || { steps: 0, helped: 0, usual: u, n: 0, share: 0, time: 0, lost: 0 });
      o.steps++;
      o.helped += miss;
      o.n += w;
      o.time += w * t;
      if (!miss && (u == null || !longSearch(t, u))) continue;
      o.share += w;
      o.lost += w * Math.max(0, t - (u || 0));
    }
  }
  for (const o of Object.values(out)) {
    o.share /= o.n;
    o.time /= W;
    o.lost /= W;
  }
  return out;
}
// Practise next, from what each technique costs you (cost: smCosts'): the hard technique you get stuck in for the
// largest share of its steps, among those you have met often enough to say (smOften); null before there is one. The
// share, not the time lost: the time follows how common a technique is, so it names the most common hard one whatever you
// do (pairs after every one of 359 games on your record, 22 Dec. 2026; the share, pairs, a chain and triples).
const smOften = (x) => x.steps >= SM.OFTEN;
function smPractise(cost) {
  let best = null;
  for (const c of TT.list()) {
    const x = cost[c];
    if (x && smHard(c) && smOften(x) && x.share > (best ? best.share : 0)) best = Object.assign({ L: c }, x);
  }
  return best;
}

// A mode's aim on Skill sk (newgame.js reads it; tools/stats/reqs.js plays it): on the struggle curve, where the mode's
// share of your games is a struggle (Relax under the level, Challenge over it, as the curve rises); on a Skill without
// a curve (the techniques model), the mode's distance from Skill; null before your first hard game. The
// curve alone, not speed: a quick player's Relax is not harder for being quick. { grade, on: "curve" | "skill" }
function smModeAim(sk, mode) {
  const A = SK.MODES[mode];
  if (sk.at) return { grade: sk.at(A.q), on: "curve" };
  return sk.grade == null ? null : { grade: sk.grade + A.d, on: "skill" };
}
// A game's struggle (end: its end, in seconds), judged against your usual as it is now: null (not in the record: no
// hard step, or improvised), { struggle: false, usual }, or { struggle: true, usual, and help: shown the solution, or N (the
// technique), t (seconds), miss (got past it with help) }; the step that took longest stands for the game
function smGameStruggle(R, end) {
  const list = R.sg || [],
    e = list.find((x) => x[0] === end);
  if (!e) return null;
  const usual = sgUsual(list)(e[2]);
  if (e[3]) return { struggle: true, usual, help: true };
  const s = e[4].filter((x) => sgIs(sgStep(x, usual))).sort((a, b) => b[2] - a[2] || b[1] - a[1])[0];
  return s ? { struggle: true, usual, N: s[0], t: s[1], miss: !!s[2] } : { struggle: false, usual };
}

// The current Skill with its band, on aid's grade (the screens pass the grade you are shown), worked out once per state
// of the record (its games and its last game's end) and aid
let SK_NOW = { R: null, key: null, sk: null };
function smSkillNow(R, aid = "none") {
  const key = R.n + ":" + R.lastEnd + ":" + aid + ":" + SK.model;
  if (SK_NOW.R !== R || SK_NOW.key !== key) SK_NOW = { R, key, sk: smSkill(R, true, aid) };
  return SK_NOW.sk;
}
