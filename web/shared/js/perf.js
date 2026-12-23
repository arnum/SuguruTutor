// Performance (statmodel.js has what the indices share): the level one game showed, a grade: its time against what your
// own record predicts (smExpected), read against Skill. Its interface: smPerf(R, f, g, skill) for a game's seal;
// smExpected(R, f) and smPlace(draws, sec) for the expected time before and after a game (statui.js).

// Your median find time for a technique (÷ reference): what a hint adds to the step
function smMedFind(R, L, parts) {
  const a = R.tech[L] ? R.tech[L].att : [];
  if (a.length) return smMedian(a);
  const p = parts || smSpeedParts(R);
  return Math.exp(p.mu[L] != null ? p.mu[L] : p.own);
}
// The expected time of a game (its median, with the 10 % and 90 % draws), from the record before it: the basics and
// the first move at one of the readings your normal is made of; each step the board needed a hard technique for, at
// one of that technique's needs (a find at its time; a miss at its time plus your median find time, as Performance
// charges it), or at your typical time for it if it has no needs yet. A move made with a harder technique than needed
// is drawn as its need. Seeded, so the same game gives the same number.
// How long you search before a hint, ÷ your typical find: from your own misses once there are 5
function smMissTime(R) {
  const r = [];
  for (const L in R.tech) {
    const T = R.tech[L],
      fm = T.att.length ? smMedian(T.att) : null;
    if (fm) for (const x of T.need) if (!x[0] && x[1] != null) r.push(x[1] / fm);
  }
  return r.length >= 5 ? smMedian(r) : SM.MISS_SEARCH;
}
function smExpected(R, f) {
  const pool = smNormalPool(R, f.size, f.grade, RD.time),
    parts = smSpeedParts(R),
    spot = smSpotting(R),
    missTime = smMissTime(R);
  // a step the board needed a basic for is expected as that basic, at your usual pace on such steps (readingT)
  const hard = f.steps.filter((s) => s.i > 0 && smHard(s.N || s.U));
  const baseRef = f.steps.filter((s) => !hard.includes(s)).reduce((a, s) => a + (s.refN || s.refU), 0);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const totals = [];
  for (let d = 0; d < SM.DRAWS; d++) {
    let t = baseRef * Math.exp(pool[Math.floor(rnd() * pool.length)]);
    for (const s of hard) {
      const L = s.N || s.U,
        ref = s.refN || s.refU,
        needs = R.tech[L] ? R.tech[L].need.filter((x) => x[1] != null) : [];
      // its own needs with weight n ÷ (n + K_TECH); otherwise your typical time and spotting for it (as for speed)
      if (needs.length && rnd() < needs.length / (needs.length + SM.K_TECH)) {
        const x = needs[Math.floor(rnd() * needs.length)];
        t += ref * (x[1] + (x[0] ? 0 : smMedFind(R, L, parts)));
      } else {
        const mu = parts.mu[L] != null ? parts.mu[L] : parts.own,
          z = Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd()),
          find = Math.exp(mu + smSpreadHard() * z); // mu is the middle of your finds
        const p = spot[L] ? spot[L].mean : SM.START_SPOT;
        t += ref * (rnd() < p ? find : missTime * find + smMedFind(R, L, parts));
      }
    }
    totals.push(t);
  }
  totals.sort((a, b) => a - b);
  return { median: totals[totals.length >> 1], lo: totals[Math.floor(0.1 * totals.length)], hi: totals[Math.floor(0.9 * totals.length)], draws: totals };
}
// A time's place among the draws of your normal: the share of them that are slower (0.7 = faster than 70 % of your
// normal). A time is read by its place, never as a share of the expected time: placing a number takes about a second
// however well you know it, so a share would ask every second to shrink alike (the refactor's package 2, changelog of 2 Dec. 2026).
function smPlace(draws, sec) {
  if (!draws || !draws.length) return null;
  let k = 0;
  while (k < draws.length && draws[k] <= sec) k++;
  return (draws.length - k) / draws.length;
}

// The forecast's draws for the game last added (9 Dec. 2026): the solved page draws your normal's real shape from them
// (statui.js). Kept in memory only; the seal keeps the median and the 10 % and 90 % points.
let SM_DRAWS = null;

// Performance for a game, from the record before it and the Skill it is read against: {perf, perfLo, perfHi, perfNoAway,
// expected, expLo, expHi, place}. Performance = Skill + how much faster or slower than your normal this game went, in
// grades (PER_GRADE): it centres on Skill by construction.
function smPerf(R, f, g, skill) {
  const ex = smExpected(R, f),
    parts = smSpeedParts(R);
  SM_DRAWS = ex.draws;
  const paceE = Math.exp(smMedian(smNormalPool(R, f.size, f.grade, RD.time))); // your usual pace on the easy steps, ÷ reference
  // a step got past with help costs the time spent plus your usual time for it (Performance only): a hard one's median find,
  // an easy one a hint placed at your usual pace
  const helped = (s) => (s.miss && smHard(s.N) ? s.refN * smMedFind(R, s.N, parts) : s.marked ? (s.refN || s.refU) * paceE : 0);
  const actual = (g.ms || 0) / 1000 + f.steps.reduce((a, s) => a + helped(s), 0);
  const lg = Math.log(SM.PER_GRADE);
  const pg = (e) => (skill == null ? null : skill + Math.log(e / actual) / lg); // no Skill yet: no Performance either
  // the same with each away move at your normal pace (an easy one at your normal's median, a hard one at your median
  // find for it): the Debug page's check that Performance − Skill has no trend with the board size or the grade
  // (C5). An interruption costs Performance by design, and a longer game holds more of them (16 Dec. 2026).
  const calm = f.steps
    .filter((s) => s.away)
    .reduce((a, s) => {
      const L = s.N || s.U,
        ref = s.refN || s.refU;
      return a - s.t + (ref ? ref * (smHard(L) ? smMedFind(R, L, parts) : paceE) : 0);
    }, actual);
  return {
    perf: pg(ex.median),
    perfLo: pg(ex.lo),
    perfHi: pg(ex.hi),
    perfNoAway: skill != null && calm > 0 ? pg(ex.median) - Math.log(calm / actual) / lg : null,
    expected: ex.median,
    expLo: ex.lo,
    expHi: ex.hi,
    place: smPlace(ex.draws, actual), // the game's place in your normal (statui.js placeText)
  };
}
