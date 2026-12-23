"use strict";
// The Curiosities tab's numbers (curios.js), without the page: made-up games where each answer is known beforehand.
//
//   node tools/test/curios.js suguru        (or sudoku; exit code 1 if anything fails)
const { report } = require("./look"),
  BOARDS = require("./boards.json");
const game = process.argv[2] || "suguru",
  A = require("../lib/load").load(game, "return {E:engineFactory(),decodePuzzle,curios,cuFit,cuFactors,createTutor,CU,GAME,TT,smHard,famOf};"),
  t = report(game + ", the curiosities");
const near = (a, b, e = 1e-9) => a != null && Math.abs(a - b) <= e;
const HARD = A.TT.list().map((x) => (typeof x === "object" ? x.code : x)).find((c) => A.smHard(c));

// ---------- A game from its steps (the step log's form). Each step { s: seconds, hard, wrong, miss, away, hint, ahead, len }
let id = 0;
const NOON = new Date(2026, 5, 1, 12).getTime();
const gameOf = (steps, o = {}) => {
  const ms = steps.reduce((a, x) => a + (x.s || 4) * 1000, 0);
  return Object.assign(
    {
      id: "g" + ++id,
      rows: 6,
      cols: 6,
      empty: steps.length,
      solved: true,
      ms,
      value: 5,
      np: 5,
      end: new Date(NOON + id * 60000).toISOString(),
      route: { n: steps.length, wrong: steps.reduce((a, x) => a + (x.wrong || 0), 0), pauses: steps.some((x) => x.away) ? 1 : 0 },
      stepLog: steps.map((x, i) => {
        const L = x.hard ? HARD : A.TT.SINGLES,
          t0 = (x.s || 4) * 1000;
        return [L, L, (x.miss ? 1 : 0) | (x.hint ? 2 : 0) | (x.away ? 4 : 0) | (x.ahead ? 32 : 0), t0, t0, x.wrong || 0, 1, x.len || 0, 36 - steps.length + i, 0, 0];
      }),
    },
    o,
  );
};
const run = (n, f = () => ({})) => Array.from({ length: n }, (_, i) => f(i));
const of = (list, all) => A.curios(list, A.E, all);

// ---------- Nothing yet
const none = of([]);
t.check("no games: no records, no shares and nothing to divide by", none.totals.games === 0 && none.totals.wrongPer100 === null && none.stumble.usual === null && none.beaten === null && none.quick === null && Object.values(none.records).every((x) => x === null), none);
t.check("a game that is not finished counts nowhere", of([gameOf(run(20), { end: null })]).totals.games === 0);

// ---------- The totals
const small = gameOf(run(10), { rows: 4, cols: 4 }),
  two = [gameOf(run(20, (i) => ({ wrong: i === 3 ? 2 : 0 }))), gameOf(run(30))];
const T = of(two, two.concat(small)).totals;
t.check("games and numbers are counted over every game, wrong numbers over the list's", T.games === 3 && T.placed === 60 && T.moves === 50 && T.wrong === 2 && near(T.wrongPer100, 4), T);

// ---------- Records
const R = (list) => of(list).records;
t.check("the longest run of quick easy numbers is broken by a slow one", R([gameOf(run(20, (i) => ({ s: i === 8 ? 9 : 2 })))]).quickRun.v === 11);
t.check("... by a hard one and by an interruption", R([gameOf(run(20, (i) => ({ s: 2, hard: i === 5 })))]).quickRun.v === 14 && R([gameOf(run(20, (i) => ({ s: 2, away: i === 4 })))]).quickRun.v === 15);
const f1 = gameOf(run(20, (i) => ({ s: i === 6 ? 40 : 4, hard: i === 6, len: i === 6 ? 7 : 0 }))),
  f2 = gameOf(run(20, (i) => ({ s: i === 6 ? 90 : 4, hard: i === 6, miss: i === 6, len: 9 })));
const F = of([f1, f2]);
t.check("the longest find is one you made yourself, not one you had help with", F.records.longest.sec === 40 && F.records.longest.end === f1.end, F.records.longest);
t.check("so is the longest chain", F.totals.chain.len === 7 && F.totals.chain.end === f1.end, F.totals.chain);
const days = [0, 0, 1].map((d, i) => gameOf(run(20), { end: new Date(NOON + d * 864e5 + i * 6e5).toISOString(), seal: { sess: d, focus: 100 + (i % 2) * 5 } }));
const D = R(days);
t.check("the day and the session with the most games", D.day.v === 2 && D.day.day === "2026-06-01T12:00:00" && D.session.v === 2 && D.session.end === days[1].end, D);
const perf = R([gameOf(run(20), { seal: { perf: 9, skill: 7 } }), gameOf(run(20), { seal: { perf: 6, skill: 3 } }), gameOf(run(20), { seal: { perf: 12 } })]).perf;
t.check("the best Performance is the most above your Skill, where there was one", perf.v === 3, perf);
t.check("a record is the first time you reached it", R([days[1], Object.assign({}, days[1], { id: "x", end: days[2].end })]).focus.end === days[1].end);

// ---------- Your fastest solve
const timed = (ms, o) => gameOf(run(20), Object.assign({ ms }, o)),
  slow = timed(300000),
  quick = timed(200000),
  B = of([slow, timed(400000), quick, timed(100000, { hints: 1 }), timed(90000, { revealed: true }), timed(80000, { trial: { fl: "soft" } })]);
const best = Object.values(B.fastest["6×6"])[0];
t.check("the fastest solve is without hints, not revealed and of your own choice", best.ms === 200000 && best.end === quick.end, B.fastest);
t.check("beating it is told with what it was", B.beaten.ms === 200000 && B.beaten.was === 300000 && B.beaten.end === quick.end, B.beaten);
t.check("the same puzzle again beats nothing", of([slow, Object.assign(timed(200000), { replay: true })]).beaten === null);
t.check("equalling it is not beating it", of([slow, timed(300000)]).beaten === null);

// ---------- The two slowest numbers: 18 at 4 s, an easy one at 20 s and a hard one at 28 s, so 48 of 120 s
const heavy = () => gameOf(run(20, (i) => ({ s: i === 9 ? 28 : i === 12 ? 20 : 4, hard: i === 9 })));
const W = of(run(A.CU.MIN_BAND, heavy)).slowest.bands;
t.check("the two slowest numbers' share of the time, by family", W.length === 1 && W[0].n === A.CU.MIN_BAND && near(W[0].fam[A.famOf(HARD)], 28 / 120) && near(W[0].fam.reduce((a, x) => a + x, 0), 48 / 120) && near(W[0].even, 2 / 20), W);
const cut = () => gameOf(run(20, (i) => ({ s: i === 9 ? 28 : i === 12 ? 20 : i === 15 ? 500 : 4, hard: i === 9, away: i === 15 })));
t.check("a number cut by an interruption is not among them", near(of(run(A.CU.MIN_BAND, cut)).slowest.bands[0].fam[A.famOf(HARD)], 28 / 116), of(run(A.CU.MIN_BAND, cut)).slowest);
for (const [what, o] of Object.entries({ "a game whose solution was shown": { revealed: true }, "one not solved": { solved: false }, "a campaign board": { camp: { L: 1 } }, "one without its steps": { stepLog: undefined } }))
  t.check(what + " is not among them", of(run(A.CU.MIN_BAND, () => Object.assign(heavy(), o))).slowest.bands.length === 0);
t.check("nor is one of few numbers", of(run(A.CU.MIN_BAND, () => gameOf(run(A.CU.MIN_NUMS - 1)))).slowest.bands.length === 0 && of(run(A.CU.MIN_BAND, () => gameOf(run(A.CU.MIN_NUMS)))).slowest.bands.length === 1);
t.check("one game too few shows none", of(run(A.CU.MIN_BAND - 1, heavy)).slowest.bands.length === 0);

// ---------- The middle of the puzzle: easy numbers 2 s in the first half and 6 s in the second, a hard one in the last tenth
const M = of(run(12, () => gameOf(run(20, (i) => ({ s: i < 10 ? 2 : 6, hard: i === 19, ahead: i === 10 }))))).middle;
t.check("easy numbers by tenth of the puzzle", M[1].easy === 2 && M[4].easy === 2 && M[5].easy === 6 && M[8].easy === 6, M.map((m) => m.easy));
t.check("the first number of a game is not timed, so its tenth has too few", M[0].easy === null && M[9].easy === null, M);
t.check("hard steps and numbers thought ahead in theirs", M[9].hard[A.famOf(HARD)] === 12 && M[5].ahead === 12 && M[4].ahead === 0, M);

// ---------- After a stumble: 9 s for the number after a wrong one, 7 s for the number after an interruption, else 3 s
const S = of(run(25, () => gameOf(run(30, (i) => ({ s: i === 5 ? 9 : i === 21 ? 7 : 3, wrong: i === 5 ? 1 : 0, away: i === 20 }))))).stumble;
t.check("your usual easy number", S.usual === 3, S);
t.check("the number after an error, then as usual", S.wrong[0].k === 1 && S.wrong[0].sec === 9 && S.wrong[1].sec === 3 && S.wrong[0].n === 25, S.wrong);
t.check("the number after an interruption, then as usual", S.away[0].k === 1 && S.away[0].sec === 7 && S.away[1].sec === 3, S.away);
t.check(`up to ${A.CU.AFTER} numbers after`, S.wrong.length === A.CU.AFTER && S.away.length === A.CU.AFTER, [S.wrong.length, S.away.length]);

// ---------- Games that keep their moves: a real board, each number in reading order, 5 s apart
const boards = BOARDS[game].map((code) => {
  const p = A.decodePuzzle(code);
  p.code = code;
  p.solution = A.E.createSolver(A.E.makeGeometry(p.rows, p.cols), p.region).uniqueSolution(p.givens).solution;
  return p;
});
const moved = (p, { dt = 5000, wrongAt = -1, search = 9000 } = {}) => {
  const moves = [];
  let clock = 0;
  p.givens.forEach((g, c) => {
    if (g) return;
    const v = p.solution[c];
    if (moves.length === wrongAt) moves.push({ c, v: v === 1 ? 2 : 1, cls: "wrong", dt: search, t: (clock += search) });
    moves.push({ c, v, cls: "easy", avail: A.TT.SINGLES, direct: A.TT.SINGLES, nAvail: 2, dt, t: (clock += dt) });
  });
  return gameOf([], { rows: p.rows, cols: p.cols, code: p.code, empty: p.givens.filter((v) => !v).length, stepLog: undefined, moves, ms: clock, route: { n: moves.length, wrong: wrongAt < 0 ? 0 : 1 } });
};
const p0 = boards.find((p) => p.givens.filter((v) => !v).length >= 14),
  empty = p0.givens.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0),
  apart = empty.slice(1).map((c, i) => Math.max(Math.abs(Math.floor(c / p0.cols) - Math.floor(empty[i] / p0.cols)), Math.abs((c % p0.cols) - (empty[i] % p0.cols)))),
  Tr = of([moved(p0)]);
t.check("the most numbers in a minute, one each 5 seconds", Tr.records.minute.v === Math.min(13, empty.length), Tr.records.minute);
t.check("how far the next number was", Tr.trail.n === apart.length && Tr.trail.share.every((x, k) => near(x, apart.filter((d) => Math.min(5, d) === k + 1).length / apart.length)), [Tr.trail, apart]);
t.check("a timed trial's board is not in the trail", of([Object.assign(moved(p0), { trial: { fl: "soft" } })]).trail.n === 0);
t.check("nor is one whose code cannot be read, and the rest still is", of([Object.assign(moved(p0), { code: "?" })]).trail.n === 0 && of([Object.assign(moved(p0), { code: "?" })]).records.minute.v > 1);
// every number took the same time, so nothing makes one quicker (a single there before or opened: the same 5 s)
const many = of(run(60, (i) => moved(boards[i % boards.length])));
t.check("a single costs the same near and far when each took 5 s", many.trail.wait.length > 0 && many.trail.wait.concat(many.trail.fresh).every((x) => near(x.sec, 5)), many.trail);
t.check("and nothing makes a number quick", !!many.quick && many.quick.every((f) => near(f.range, 1, 1e-6)), many.quick);
t.check("only Suguru looks at the region", !!many.quick && many.quick.every((f) => A.GAME.curioRegions || (f.f !== "region" && f.f !== "left")));
// a single that was there before your last number takes 3 s, one that number opened 9 s, the rest 5 s
const told = (p) => {
  const g = moved(p),
    tu = A.createTutor(A.E.makeGeometry(p.rows, p.cols), p.region),
    single = (b, m) => tu.moveLevel(b, m.c, m.v, A.TT.SINGLES) === A.TT.SINGLES,
    b = p.givens.slice();
  let before = b.slice();
  for (const m of g.moves) {
    m.dt = single(before, m) ? 3000 : single(b, m) ? 9000 : 5000;
    before = b.slice();
    b[m.c] = m.v;
  }
  return g;
};
const Wf = of(run(150, (i) => told(boards[i % boards.length]))).trail;
t.check("a single that waited and one just opened are told apart", Wf.wait.length > 0 && Wf.fresh.length > 0 && Wf.wait.every((x) => near(x.sec, 3)) && Wf.fresh.every((x) => near(x.sec, 9)), Wf);
// the factors of one number, on a board of 4 rows of 4 (a region to each row) where only the cells in `on` are filled
const factors = (c, on, s = {}) => {
  const region = run(16, (i) => i >> 2),
    left = [0, 1, 2, 3].map((r) => run(4, (i) => r * 4 + i).filter((i) => !on.includes(i)).length);
  return A.cuFactors({ g: { rows: 4, cols: 4 }, steps: run(20), size: "4×4" }, { region, size: [4, 4, 4, 4], left, filled: run(16, (i) => on.includes(i)) }, Object.assign({ c, own: 4, places: 1 }, s), 10, 2);
};
t.check("the empty cells around it: up to 5, and only those beside it", factors(5, []).crowd === 5 && factors(5, [0, 1, 2, 4, 6]).crowd === 3 && factors(0, [1]).crowd === 2 && factors(15, []).crowd === 3 && factors(3, [4, 8, 12]).crowd === 3, [factors(5, []), factors(0, [1]), factors(15, [])]);
t.check("inside or at the edge", [5, 6, 9, 10].every((c) => factors(c, []).inner === 1) && [0, 1, 3, 4, 7, 8, 11, 12, 13, 15].every((c) => !factors(c, []).inner));
t.check("how many places there were: 1, 2, 3 to 4, 5 or more", [1, 2, 3, 4, 5, 9, 0].map((places) => factors(5, [], { places }).choice).join() === "1,2,3,3,5,5,1");
t.check("the tenth of the puzzle, the distance and the numbers thought ahead", factors(5, [], { head: 7 }).part === 5 && factors(5, []).dist === 2 && factors(5, [], { head: 7 }).head === 3 && factors(5, []).head === 0);
if (A.GAME.curioRegions) t.check("the region's size and what is empty in it", factors(5, [4, 6]).region === 4 && factors(5, [4, 6]).left === 2);
// wrong numbers by the search before them: 45 games with one after 20 s
const tried = (dt) => of(run(45, () => moved(p0, { dt, wrongAt: 6, search: 20000 }))).tries[0],
  Wr = tried(8000),
  Sl = tried(5000);
t.check("a wrong number is counted by the search before it", Wr.wrong === 45 && Wr.bins.find((b) => b.k === 2).share === 1 && Wr.bins.find((b) => b.k === 1).wrong === 0, Wr);
t.check("one mended within 6 seconds is a slip, and no wrong number", Sl.wrong === 0, Sl);

// ---------- What makes a number quick: a factor that doubles the time, and one that does nothing
const rows = run(2000, (i) => ({ own: 4 * (i % 2 ? 2 : 1), crowd: i % 2, inner: (i >> 1) % 2, size: "6×6" })),
  fit = A.cuFit(rows, ["crowd", "inner"], ["size"]);
t.check("what doubles the time comes first, twice as long", fit[0].f === "crowd" && near(fit[0].range, 2, 1e-4) && near(fit[0].levels[1].sec / fit[0].levels[0].sec, 2, 1e-4), fit);
t.check("what does nothing is flat", fit[1].f === "inner" && near(fit[1].range, 1, 1e-4), fit);
t.check("too few numbers say nothing", A.cuFit(rows.slice(0, A.CU.MIN_QUICK - 1), ["crowd"], ["size"]) === null);

process.exit(t.end({ errors: [] }) ? 0 : 1);
