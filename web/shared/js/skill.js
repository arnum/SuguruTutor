// Skill (statmodel.js has what the indices share): what you can do, a grade: the grades you are comfortable up to plus
// how fast you find the hard steps. Skill models live side by side (SKILL_MODELS, 17 Dec. 2026, like the grade's aid
// models): each keeps what it needs of a game (add) and gives Skill from the record (skill). SK.model is the one in
// use; the others keep their data alongside, so the Debug page sets them side by side, and a change of model or of its
// numbers re-seals the games (statmodel.js smFingerprint). The screens and the tools reach Skill only through:
//   smSkill(R, band, aid) → { model, grade, lo, hi (90 %), level, speed, ... }: the level is "comfortable up to"
//   smSkillNow(R, aid): the current Skill with its band, once per state of the record
//   smPractise(R) → { L, held, steps, found, needs, speed } or null: what to practise next, whatever the model
//   smGameStruggle(R, end): a game's struggle, for its seal
//   smModeAim(sk, mode): Relax's and Challenge's grade
// The models:
//   struggle (in use since 17 Dec. 2026): the grade where your games turn into struggles, from the games themselves
//   techniques (until 17 Dec. 2026): how far up the grade profile the techniques you find carry you

const SK = {
  model: "struggle", // the Skill model in use
  // The struggle model's numbers (conventions, TUNING.md): a struggle is a game in which a hard step needed help, or
  // took more than LONG × your usual hard step
  LONG: 3,
  Q: 0.25, // the level ("comfortable up to"): where 1 game in 4 has a struggle
  TOP: 100, // your usual hard step: from your TOP hardest games (an easy game's hard steps are quicker)
  HALF: 30, // days: a game weighs half for every HALF days before your last game (within a grade, so a grade you have
  // not played lately keeps its share: a long Relax stretch does not move the grades above it)
  START: 3, // the level before any game with a hard step
  // The modes' aims (smModeAim): the share of your games with a struggle there (q), and the distance (d) from the level
  // where your games have not reached that share, or from Skill without a curve
  MODES: { relax: { q: 0.1, d: -1 }, challenge: { q: 1 / 3, d: 0.5 } },
};
// The level cannot pass what you have shown: the mean grade of your SK_SHOWN hardest games, as many as it takes to
// show that fewer than 1 in 4 struggles, with none among them (the rule of three: 3 ÷ Q = 12)
const SK_SHOWN = Math.round(3 / SK.Q);

// ---------- The techniques model
function smCompletion(R, c) {
  const d = (R.tech[c] && R.tech[c].done) || [],
    k = d.filter((x) => x).length;
  return { a: k + SM.K_DONE * SM.START_DONE, b: d.length - k + SM.K_DONE * (1 - SM.START_DONE) };
}
// Skill's table (the grade profile, STAT_PROFILE) on one aid's grade: { top, puzzles: [[grade, units]] }. It holds each
// puzzle's grade without pencil, with pencil and with Suppose, so Skill is on the scale of the grade it is set against:
// a game's seal on the grade of how that game was played, the Statistics page and the modes on the grade you are shown
// (17 Dec. 2026; before, always the grade with pencil)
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
    else if (sp[c]) {
      const d = smCompletion(R, c);
      mastery[c] = sp[c].mean * sp[c].conf * (d.a / (d.a + d.b));
    }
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
        const d = smCompletion(R, c);
        m[c] = beta(spk[c].a, spk[c].b) * spk[c].conf * beta(d.a, d.b);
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

// ---------- The struggle model (17 Dec. 2026)
// Skill is where your games turn into struggles. A game is a struggle when a hard step (pairs and up, not cut by a stop
// of the clock) needed help, or took more than LONG × your usual hard step. Your usual: the median of the hard steps you
// got past on your own in your TOP hardest games, one for every board size (each step scaled to 6×6 by the reference's
// size factor). The curve: per whole grade, the share of your games with a struggle, recent ones weighing more within
// the grade; made to only rise (falling neighbours are pooled by their weight), each pooled run one point at its
// grades' weighted middle, joined by straight lines from none at your lowest grade's lower edge. The level ("comfortable
// up to") is where the line reaches Q, but no higher than the mean grade of your SK_SHOWN hardest games: beyond your
// games there is no line, and a lucky game moves the mean by a twelfth of its distance. Nothing in it is a window
// around the level or a share assumed for grades you have not played, so no single game can tip it a grade (the review
// of 17 Dec.: the usual from the games at the level was a circle with two answers a grade apart, and bands that started
// at half a struggle sank as your games faded and jumped at their edges). Every game is judged against your usual as it
// is now, so Skill comes from the record alone. Speed: your hard finds in all games, recent ones weighing more, against
// the typical player.
// R.sg, one entry per game with a hard step: [end (s), grade, board size ("6x6"), help (1: shown the solution, or an
// older hinted game, whose hinted steps are unknown), steps: [[technique needed, seconds, 1 got past with help]],
// finds: [time ÷ reference]]. Every game is kept.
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
// Your usual hard step (seconds, by board size: "6x6"): the median of the hard steps you got past on your own in your
// TOP hardest games, scaled from 6×6 by the reference's size factor; null before any
function sgUsual(list) {
  const a = [];
  for (const e of list.slice().sort((x, y) => y[1] - x[1] || y[0] - x[0]).slice(0, SK.TOP))
    for (const s of e[4]) if (!s[2]) a.push(s[1] / sgFac(e[2]));
  const m = smMedian(a);
  return (sz) => (m == null ? null : m * sgFac(sz));
}
// A step's verdict and a game's: a step needed help, or took longer than LONG × your usual
const sgLong = (s, u) => !!(s[2] || (u != null && s[1] > SK.LONG * u));
const sgStruggle = (e, usual) => !!(e[3] || e[4].some((s) => sgLong(s, usual(e[2]))));
// The curve over the games given: { grades: per whole grade { k, games, struggles (counted), n, y (weighed) }, line }
function sgCurve(list, usual, tl) {
  const b = {};
  for (const e of list) {
    const k = Math.floor(e[1]),
      w = Math.pow(0.5, (tl - e[0]) / (SK.HALF * 86400)),
      x = (b[k] = b[k] || { k, games: 0, struggles: 0, n: 0, y: 0 });
    x.n += w;
    x.games++;
    if (sgStruggle(e, usual)) {
      x.y += w;
      x.struggles++;
    }
  }
  const grades = Object.values(b).sort((a, c) => a.k - c.k);
  return { grades, line: sgLine(grades.map((x) => ({ g: x.k + 0.5, r: x.y / x.n, w: x.n }))) };
}
// The line through the grades' shares ({ g: the grade's middle, r: its share, w: its weight }): only rising, falling
// neighbours pooled into one point at their weighted middle; from none at the lowest grade's lower edge
function sgLine(pts) {
  const st = [];
  for (const x of pts) {
    st.push({ g: x.g, r: x.r, w: x.w });
    while (st.length > 1 && st[st.length - 2].r > st[st.length - 1].r) {
      const c = st.pop(),
        a = st.pop();
      st.push({ g: (a.g * a.w + c.g * c.w) / (a.w + c.w), r: (a.r * a.w + c.r * c.w) / (a.w + c.w), w: a.w + c.w });
    }
  }
  return st.length ? [{ g: pts[0].g - 0.5, r: 0, w: 0 }].concat(st) : [];
}
// Where the line reaches the share q (null: not within your games)
function sgAt(line, q) {
  for (let i = 1; i < line.length; i++)
    if (line[i].r >= q) {
      const a = line[i - 1],
        c = line[i];
      return a.g + ((q - a.r) / (c.r - a.r)) * (c.g - a.g);
    }
  return null;
}
// The line's share at grade g (its last share beyond it)
function sgShare(line, g) {
  if (!line.length) return null;
  for (let i = 1; i < line.length; i++) if (line[i].g >= g) return line[i - 1].r + ((g - line[i - 1].g) / (line[i].g - line[i - 1].g)) * (line[i].r - line[i - 1].r);
  return line[line.length - 1].r;
}
// What you have shown: the mean grade of your SK_SHOWN hardest games
function sgShown(list) {
  const g = list.map((e) => e[1]).sort((a, b) => b - a).slice(0, SK_SHOWN);
  return g.reduce((s, x) => s + x, 0) / g.length;
}
// The level: where the line reaches Q, no higher than what you have shown
function sgLevel(list) {
  if (!list.length) return { level: SK.START, usual: () => null, grades: [], line: [], shown: null };
  const usual = sgUsual(list),
    { grades, line } = sgCurve(list, usual, list[list.length - 1][0]),
    shown = sgShown(list),
    at = sgAt(line, SK.Q);
  return { level: at == null ? shown : Math.min(at, shown), usual, grades, line, shown };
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
// The struggle model's Skill: { model, grade, lo, hi, level, speed, at(q): where the line reaches a share (null: not
// within your games), share: the line's share at the level (under Q where the cap holds it), line, grades, usual,
// shown }. The band: SAMPLES draws of each grade's share (a Beta of its
// games, weighed) and of speed
function skStruggle(R, band = true) {
  const list = R.sg || [],
    L = sgLevel(list),
    sp = sgSpeed(list),
    out = { model: "struggle", grade: L.level + sp.speed, lo: null, hi: null, level: L.level, speed: sp.speed, at: (q) => sgAt(L.line, q), share: sgShare(L.line, L.level), line: L.line, grades: L.grades, usual: L.usual, shown: L.shown };
  if (!band || !L.grades.length) return out;
  const { gauss, beta } = smRandom(11),
    draws = [];
  for (let k = 0; k < SM.SAMPLES; k++) {
    const a = sgAt(sgLine(L.grades.map((x) => ({ g: x.k + 0.5, r: beta(x.y + 0.5, x.n - x.y + 0.5), w: x.n }))), SK.Q);
    draws.push((a == null ? L.shown : Math.min(a, L.shown)) + sp.speed + sp.sd * gauss());
  }
  draws.sort((a, b) => a - b);
  return Object.assign(out, { lo: draws[Math.floor(0.05 * draws.length)], hi: draws[Math.floor(0.95 * draws.length)] });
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
// Practise next, whatever the model: the technique that holds you up most against its own usual. A step held you up
// when it needed help or took more than LONG × your usual for that technique (the median of its steps you got past on
// your own); per technique the share of its steps that did, recent games weighing more (HALF), counted as if PR_K more
// had gone fine, so one slow step of a rare technique is not yet a habit. Against your usual hard step of any kind
// (until 17 Dec.), it named the technique that is slow by nature: a chain takes 1.6 × a pair's time.
const PR_K = 5;
function smPractise(R) {
  const list = R.sg || [],
    tl = list.length ? list[list.length - 1][0] : 0,
    by = {};
  for (const e of list) {
    const w = Math.pow(0.5, (tl - e[0]) / (SK.HALF * 86400));
    for (const s of e[4]) (by[s[0]] = by[s[0]] || []).push([s[1], s[2], w]);
  }
  let best = null;
  for (const c in by) {
    if (!TT.known(+c)) continue;
    const u = smMedian(by[c].filter((x) => !x[1]).map((x) => x[0]));
    let h = 0,
      n = 0,
      held = 0;
    for (const [t, miss, w] of by[c]) {
      n += w;
      if (miss || (u != null && t > SK.LONG * u)) {
        h += w;
        held++;
      }
    }
    const rate = h / (n + PR_K);
    if (held && (!best || rate > best.rate)) best = { L: +c, rate, held, steps: by[c].length };
  }
  if (!best) return null;
  const T = R.tech[best.L] || { need: [] },
    parts = smSpeedParts(R);
  return Object.assign(best, { found: T.need.filter((x) => x[0]).length, needs: T.need.length, speed: parts.mu[best.L] != null ? (Math.log(smSpeedAnchor()) - parts.mu[best.L]) / Math.log(SM.PER_GRADE) : null });
}

// A mode's aim on Skill sk (newgame.js reads it; tools/stats/reqs.js plays it): on the struggle curve, where the mode's
// share of your games has a struggle (Relax never over the level, Challenge never under it); where your games have not
// reached that share, the mode's distance from the level; without a curve (the techniques model), from Skill. The
// curve alone, not speed: a quick player's Relax is not harder for being quick. { grade, on: "curve" | "level" | "skill" }
function smModeAim(sk, mode) {
  const A = SK.MODES[mode];
  if (!sk.at) return { grade: sk.grade + A.d, on: "skill" };
  const a = sk.at(A.q),
    g = a != null ? a : sk.level + A.d;
  return { grade: mode === "relax" ? Math.min(g, sk.level) : Math.max(g, sk.level), on: a != null ? "curve" : "level" };
}
// A game's struggle (end: its end, in seconds), judged against your usual as it is now: null (not in the record: no
// hard step), { struggle: false, usual }, or { struggle: true, usual, and help: shown the solution, or N (the
// technique), t (seconds), miss (got past it with help) }; the step that took longest stands for the game
function smGameStruggle(R, end) {
  const list = R.sg || [],
    e = list.find((x) => x[0] === end);
  if (!e) return null;
  const usual = sgUsual(list)(e[2]);
  if (e[3]) return { struggle: true, usual, help: true };
  const s = e[4].filter((x) => sgLong(x, usual)).sort((a, b) => b[2] - a[2] || b[1] - a[1])[0];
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
