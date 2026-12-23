"use strict";
// The ways to play outside an ordinary game: what training gives you next, how a timed trial's level moves, what passes a step
// of the campaign, and what each mode aims at. By made-up results, without a browser.
//
//   node tools/test/modes.js suguru        (or sudoku; exit code 1 if anything fails)
const page = require("./page"),
  { report } = require("./look"),
  BOARDS = require("./boards.json");
const game = process.argv[2] || "suguru",
  t = report(game + ", training, trials, campaign and modes");
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

(async () => {
  const app = page(game);
  await app.until("typeof go === 'function' && view === 'home'");
  const js = (x) => `JSON.parse(${JSON.stringify(JSON.stringify(x))})`;
  const PAIRS = app.run('TT.code("pairs")'),
    DAY = 864e5,
    T0 = Date.UTC(2026, 5, 1, 10),
    when = (days) => new Date(T0 + days * DAY).toISOString();

  // ---------- Training: the step from the last boards. f: found on your own, n: not
  const log = (st, rs, L = PAIRS) => [...rs].map((r) => ({ L, st, r: r === "f" ? "found" : r === "l" ? "left" : "lost" }));
  const step = (l, L = PAIRS) => app.run(`trainStep(${JSON.stringify(L)}, ${js(l)})`),
    far = (l) => app.read(`trainProgress(${PAIRS}, ${js(l)})`);
  const steps = app.read(`trainSteps(${PAIRS})`),
    last = steps[steps.length - 1];
  t.check("training starts at the first step", step([]) === steps[0] && same(far([]), { n: steps.length, done: 0, part: 0 }), far([]));
  t.check("four of the last five found is the next step", step(log(1, "fnfff")) === 2 && step(log(1, "nnfffnf")) === 2, step(log(1, "fnfff")));
  t.check("three of five is not, nor four of four", step(log(1, "fnfnf")) === 1 && step(log(1, "ffff")) === 1);
  t.check("two in a row not found is a step back, but not below the first", step(log(2, "ffnn")) === 1 && step(log(2, "fnfn")) === 2 && step(log(1, "nn")) === 1);
  t.check("only the boards since you came to the step count", step(log(1, "fffff").concat(log(2, "f"))) === 2 && step(log(2, "nn").concat(log(1, "f"))) === 1);
  t.check("a board you left does not count, nor another technique's", step(log(1, "fffflllf")) === 2 && step(log(1, "fnfn").concat(log(1, "fffff", PAIRS + 1))) === 1);
  t.check("the last step has none after it, and done is the whole path", step(log(last, "fffff")) === last && same(far(log(last, "fffff")), { n: steps.length, done: steps.length, part: 0 }), far(log(last, "fffff")));
  t.check("the progress: the steps passed, and the share found at this one", same(far(log(1, "fffff").concat(log(2, "fnf"))), { n: steps.length, done: 1, part: 0.4 }), far(log(1, "fffff").concat(log(2, "fnf"))));
  const tried = app.read("TT.targets().filter((L) => trainTries(L))");
  t.check("what is a try in Suppose starts with its two parts, also for who only had the first boards before them", tried.length > 0 && tried.every((L) => step([], L) === "follow" && step(log(1, "ffff", L), L) === "follow" && step(log("follow", "fffff", L), L) === "choose"), tried);
  const kept = app.read(`trainKept(${js(log(1, "f".repeat(70)).concat({ L: PAIRS, own: "g:1" }, log(1, "n", PAIRS + 1)))})`);
  t.check("the log keeps the latest 60 of each technique and every one from your own games", kept.length === 62 && kept.some((e) => e.own) && kept[61].L === PAIRS + 1, kept.length);

  // ---------- A training board: the technique is what the board needs next
  const b = app.read(`findTrain(E, { L: ${PAIRS}, spec: trainSpec(${PAIRS}, 1), seed: 5, budget: 8000 })`);
  const need = b && app.read(`(() => { const tu = createTutor(E.makeGeometry(${b.rows}, ${b.cols}), ${js(b.region)}), h = tu.easiest(${js(b.givens)}); return h && h.hardestLevel; })()`);
  t.check("a training board starts where the technique is next", need === PAIRS, need);
  t.check("and has one solution", !!b && app.run(`E.createSolver(E.makeGeometry(${b.rows}, ${b.cols}), ${js(b.region)}).uniqueSolution(${js(b.givens)}).count`) === 1);

  // ---------- The timed trial's level
  const glicko = (T, rd, g, s) => app.read(`trialGlicko({ T: ${T}, rd: ${rd} }, ${g}, ${s})`);
  const win = glicko(3, 250, 3, 1),
    loss = glicko(3, 250, 3, 0);
  t.check("a board at your level moves it as far up as down", win.T > 3 && Math.abs(win.T - 3 - (3 - loss.T)) < 0.011, [win, loss]);
  t.check("a harder board in time moves it further, and the first boards the most", glicko(3, 250, 4, 1).T > win.T && glicko(3, 80, 3, 1).T - 3 < win.T - 3);
  t.check("it is surer after each board, but never quite sure", win.rd < 250 && glicko(3, 70, 3, 1).rd >= 70, win);
  t.check("it stays from 1 to 9.5", glicko(9.4, 250, 9.9, 1).T === 9.5 && glicko(1, 250, 1, 0).T === 1);
  t.check("it is less sure after a break, up to where it began", app.run(`trialAged({ T: 3, rd: 80, t: ${JSON.stringify(when(0))} }, ${T0 + 4 * DAY}).rd`) === 100 && app.run(`trialAged({ T: 3, rd: 80, t: ${JSON.stringify(when(0))} }, ${T0 + 900 * DAY}).rd`) === 250);
  const trial = (out, ms, fl = "hard") => {
    app.run('store.set("trials", null)');
    return app.read(`(() => { const was = meta; meta = { trial: { fl: "${fl}", T: 3, lim: 60 }, trialOut: ${JSON.stringify(out)} }; try { const rec = { id: "t", end: ${JSON.stringify(when(0))}, solved: ${out === "solved"}, ms: ${ms}, rows: 6, cols: 6, value: 3, np: 3 }; trialRecord(rec); return { rec, now: trialState() }; } finally { meta = was; } })()`);
  };
  const done = trial("solved", 59000);
  t.check("solved in time the next is harder", done.now.hard.T > 3 && done.rec.trialOut === "solved" && same(done.rec.trialT, [3, done.now.hard.T]), done);
  t.check("only that flavour's level moves, and it is the one you play", done.now.soft.T === 3 && done.now.soft.n === 0 && done.now.hard.n === 1 && done.now.fl === "hard");
  t.check("solved too late is a time out", trial("solved", 61000).rec.trialOut === "timeout" && trial("solved", 61000).now.hard.T < 3);
  for (const out of ["timeout", "giveup", "wrong"]) t.check(out + " is a loss", trial(out, 1000).now.hard.T < 3 && trial(out, 1000).rec.trialOut === out);
  // played: a wrong number, and the clock
  const board = async (fl) => {
    app.run(`store.set("trials", null); closeSheet(); loadPuzzle(puzzleFromCode(${JSON.stringify(BOARDS[game][0])}), null, { trial: { fl: "${fl}", T: 3, lim: 60 } }); go("game")`);
    await app.until("view === 'game' && !solved");
  };
  const err = () => app.run("noteMode = false; selected = P.givens.findIndex((v) => !v); input(P.solution[selected] === 1 ? 2 : 1)"),
    now = () => app.read("({ solved, out: meta.trialOut || null, n: trialState()[meta.trial.fl].n, games: games.length })");
  await board("hard");
  err();
  t.check("Hardcore: the first wrong number ends the board, outside the statistics", same(now(), { solved: true, out: "wrong", n: 1, games: 0 }), now());
  app.run("trialEnd('giveup')");
  t.check("an ended board does not end again", now().out === "wrong" && now().n === 1, now());
  await board("soft");
  err();
  t.check("Soft: it goes on", same(now(), { solved: false, out: null, n: 0, games: 0 }), now());
  app.run("clockAcc += 50000; trialTick()");
  const early = now();
  app.run("clockAcc += 11000; trialTick()");
  t.check("until the time is up", !early.solved && same(now(), { solved: true, out: "timeout", n: 1, games: 0 }), [early, now()]);
  app.run(`closeSheet(); go("home"); for (let i = 0; i < 25; i++) trialKeep({ id: "k" + i, moves: [1] }); trialKeep({ id: "k24", moves: [2] })`);
  const boards = app.read("trialState().boards");
  t.check("the latest 20 boards are kept once each, the latest 5 with their moves", boards.length === 20 && boards.filter((x) => x.moves).length === 5 && same(boards[19], { id: "k24", moves: [2] }), boards);
  const size = (T) => app.run(`trialSize(${T}).r`);
  t.check("the board grows with the level", game === "suguru" ? same([1, 4.9, 5, 6.9, 7, 9].map(size), [6, 6, 7, 7, 8, 8]) : [1, 9].every((T) => size(T) === 9), [1, 4.9, 5, 6.9, 7, 9].map(size));

  // ---------- The campaign
  app.run('store.set("trials", null); games = []; store.set("campaign", null)');
  const score = (clean, sec, hi) => app.run(`campScore(${clean}, ${sec}, ${hi})`);
  t.check("a board within your normal counts in full, at twice its slow end nothing, with help nothing", score(true, 50, 100) === 1 && score(true, 100, 100) === 1 && score(true, 200, 100) === 0 && score(false, 10, 100) === 0 && score(true, 141, 100) > 0.45 && score(true, 142, 100) < 0.55);
  t.check("where your normal is not known a clean board counts three quarters", score(true, 999, 0) === 0.75);
  const need1 = app.run(`campMore(campFresh(${PAIRS}))`);
  app.run(`games = ${js([1, 2, 3].map((i) => ({ id: "h" + i, end: when(i), rows: 6, cols: 6, solved: true, lv: [PAIRS * 100 + 1] })))}`);
  t.check("a technique you know takes one quick board, a new one more", app.run(`campMore(campFresh(${PAIRS}))`) === 1 && need1 > 1, need1);
  t.check("without a normal, where a board counts less, it takes more", app.run(`campMore(campFresh(${PAIRS}), 0.75)`) > app.run(`campMore(campFresh(${PAIRS}))`), app.run(`campMore(campFresh(${PAIRS}), 0.75)`));
  t.check("a lost board moves the bar back", app.run(`campPct(campGlicko(campGlicko(campFresh(${PAIRS}), 0.6), 0)) < campPct(campGlicko(campFresh(${PAIRS}), 0.6))`));
  const first = app.run("campStep()");
  app.run(`store.set("campaign", { passed: { [${first}]: ${JSON.stringify(when(0))} } })`);
  t.check("the step you are on is the first not passed", first === app.run("TT.list()[0]") && app.run("campStep()") === app.run("TT.list()[1]") && app.run(`campStatus(${first}).kind`) === "passed");
  app.run(`store.set("campaign", { passed: Object.fromEntries(TT.list().map((L) => [L, "x"])) })`);
  t.check("with all passed there is none", app.run("campStep()") === null);
  // practice towards a new try, since day 10
  const practice = (gs, tr = []) => {
    app.run(`games = ${js(gs.map((g, i) => Object.assign({ id: "p" + i, end: when(11 + i), rows: 6, cols: 6, solved: true, lv: [PAIRS * 100 + 1], seal: { perf: 5, skill: 5 } }, g)))}; store.set("training", ${js(tr)}); store.set("campaign", { practice: { [${PAIRS}]: { since: ${JSON.stringify(when(10))} } } })`);
    return Object.assign(app.read(`campPracticeDone(${PAIRS}, ${JSON.stringify(when(10))})`), { kind: app.run(`campStatus(${PAIRS}).kind`) });
  };
  t.check("three puzzles at your Skill open a new try, two do not", practice([{}, {}, {}]).kind === "ready" && practice([{}, {}]).kind === "practice");
  t.check("one played a grade below your Skill counts nothing, half a grade half", practice([{ seal: { perf: 4, skill: 5 } }]).amount === 0 && Math.abs(practice([{ seal: { perf: 4.5, skill: 5 } }]).amount - 1 / 6) < 1e-9);
  t.check("with a hint, unsolved, without the technique or from before it does not count", practice([{ hints: 1 }, { solved: false }, { revealed: true }, { lv: [101] }, { end: when(9) }]).n === 0);

  // ---------- The modes
  const plan = (mode) => app.read(`(ui.mode = ${JSON.stringify(mode)}, modePlan(${JSON.stringify(mode)}))`);
  app.run("statReset(); games = []; ui.sizeIdx = SIZES.findIndex((s) => s.r * s.c >= 36)");
  const relax = plan("relax"),
    chall = plan("challenge");
  t.check("Relax aims lower than Challenge", relax.t < chall.t && relax.level === Math.floor(relax.t), [relax.t, chall.t]);
  app.run(`games = ${js([1, 2, 3].map((i) => ({ id: "h" + i, end: when(i), rows: 6, cols: 6, solved: true, lv: [101] })))}`); // past the first games
  t.check("they ask for no technique, and Learn for one, at its grade", !relax.must && !chall.must && plan("learn").must > 0 && Math.abs(plan("learn").t - app.run(`TT.band(${plan("learn").must})`) - 0.3) < 0.051, plan("learn"));
  if (game === "suguru") {
    app.run("ui.sizeIdx = SIZES.findIndex((s) => s.r * s.c === 16); ui.maxRegion = 4; SK.START.grade = 8.5");
    const small = plan("challenge");
    t.check("a board too small for the grade gets the nearest it can have", small.near && small.t === 4.9 && small.level === 4, small);
    app.run("SK.START.grade = 3.5");
  }
  // a new player: Relax first, at a calm grade, whatever was tapped in Manual
  const fresh = page(game);
  await fresh.until("typeof go === 'function' && view === 'home'");
  t.check("New game opens on Relax", fresh.run("ui.mode") === "relax");
  t.check("its first grade does not follow Manual's", same(...[2, 8].map((l) => fresh.read(`(ui.level = ${l}, ui.sizeIdx = SIZES.length - 1, modePlan("relax").t)`))) && fresh.run('modePlan("relax").t') < 3.5, fresh.run('modePlan("relax").t'));
  const learn = fresh.read("(ui.mode = 'learn', modePlan('learn'))"),
    relax0 = fresh.read("modePlan('relax')");
  t.check("Learn begins with the easy numbers: a Relax game", learn.mode === "relax" && !learn.must && learn.t === relax0.t && /Relax/.test(learn.why), learn);
  fresh.run("go('new')");
  t.check("and the button says so", fresh.text("#startBtn").includes(fresh.run('modeName("relax")')), fresh.text("#startBtn"));
  fresh.run("go('stats')");
  fresh.tap("#stFirst");
  t.check("the empty statistics lead to New game", fresh.run("view") === "new", fresh.run("view"));
  const known = page(game, { storage: new Map([[game + ".ui", JSON.stringify({ size: "6x6", scale: 2, level: 4 })]]) });
  await known.until("typeof go === 'function' && view === 'home'");
  t.check("whoever has played before keeps Manual", known.run("ui.mode") === "manual");
  // the size you have chosen decides, whichever board was loaded last
  const seen = app.read(`(() => {
    const was = [P, statRec, smSkillNow];
    ui.sizeIdx = SIZES.findIndex((s) => s.r * s.c === 36);
    statRec = () => ({ n: 9 });
    smSkillNow = () => ({ grade: 5, at: null });
    const out = [4, 6].map((n) => {
      P = { rows: n, cols: n };
      return [skillNow({ r: 6, c: 6 }), typicalTimes() === typicalTimes(false), ownGames().length === ownGames(false).length];
    });
    [P, statRec, smSkillNow] = was;
    return out;
  })()`);
  t.check("a 4×4 on the board changes nothing for the other sizes", same(seen[0], seen[1]) && !!seen[1][0] === app.run("smFitted()"), seen);
  // Learn and Practice give one answer
  {
    const both = (a) => a.read("(ui.mode = 'learn', [modePlan('learn').must, TT.beyond(whatToPractise().L) ? whatToPractise().L : 0])"),
      first = both(fresh);
    fresh.run(`games = ${js([1, 2, 3, 4].map((i) => ({ id: "b" + i, end: when(i), rows: 6, cols: 6, empty: 20, ms: 60000, solved: true })))}`);
    const later = both(fresh);
    t.check("Learn and Practice agree: the easy numbers for a new player, then pairs", first[0] === first[1] && first[0] === 0 && later[0] === later[1] && later[0] === PAIRS, [first, later]);
  }
  // what the solved page says of a game in Learn: the times the board needed the technique, and those you found it
  const moves = [
    { cls: "easy", avail: PAIRS, dt: 5000 },
    { cls: "easy", avail: PAIRS, dt: 5000, hint: 1 },
    { cls: "wrong", avail: PAIRS, dt: 5000 },
    { cls: "easy", avail: 1, dt: 5000 },
  ].map((m, i) => Object.assign({ c: i, v: 1, direct: m.avail, t: (i + 1) * 5000 }, m));
  const said = (o) => app.read(`modeOutcome(${js(Object.assign({ rows: 6, cols: 6, empty: 20, solved: true, ms: 20000, mode: "learn", modeL: PAIRS, moves, value: 4, np: 4 }, o))})`);
  t.check("Learn tells how often you found the technique", /1 of 2 times/.test(said({}).lead), said({}));
  const other = said({ modeL: app.run(`TT.list().filter((L) => L !== ${PAIRS}).pop()`) });
  t.check("or that it was not needed", /not needed/.test(other.lead), other);
  t.check("Relax and Challenge say when there was help", /With help/.test(said({ mode: "relax", hints: 1 }).lead) && /With help/.test(said({ mode: "challenge", hints: 1 }).lead));
  t.check("a game of your own choice has no such line", said({ mode: "manual" }) === null && said({ moves: undefined }) === null);
  process.exit(t.end(app) ? 0 : 1);
})();
