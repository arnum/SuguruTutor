"use strict";
// The campaign, played: what a board that ends writes to its record, what it means for the step, what the page after it
// says, and what the path shows. (The rating itself is tested in modes.js.)
//
//   node tools/test/campaign.js suguru        (or sudoku; exit code 1 if anything fails)
const page = require("./page"),
  { same, holed, report } = require("./look"),
  BOARDS = require("./boards.json");
const game = process.argv[2] || "suguru",
  t = report(game + ", the campaign, played");
const js = (x) => `JSON.parse(${JSON.stringify(JSON.stringify(x))})`;

(async () => {
  const app = page(game),
    say = (key, more = {}) => app.run(`tr(${JSON.stringify(key)}, ${js(more)})`),
    cut = (key) => say(key, { tech: "\u0001", n: "\u0001" }).split("\u0001").sort((a, b) => b.length - a.length)[0], // the longest piece of a text that is the same for every technique
    camp = () => app.read('store.get("campaign", null)'),
    sheet = () => app.text("#sheetBody") || "",
    step = () => app.run("campStep()"),
    last = (l) => l[l.length - 1];
  await app.until("typeof go === 'function' && view === 'home'");

  // a campaign board of the step you are on, on a board that is known
  const begin = async (n = 1, part = false) => {
    app.run("closeSheet()");
    app.run(`(() => { const L = campStep(), c = campState(); loadPuzzle(puzzleFromCode(${JSON.stringify(BOARDS[game][n])}), null, { camp: { L, board: c.run ? c.run.board : 0, part: ${part} } }); go("game"); })()`);
    await app.until("$('sheet').hidden && view === 'game' && !solved");
  };
  // the seconds the slow end of your normal takes on it
  const slowEnd = () => app.run("expectedBefore(P.grade ? P.grade.lv : null, P.rows, P.cols, P.grade ? gradeFor(gradeFields(P.grade, 0)) : 1).hi");
  // every number right, in so many seconds in all; then the page after the board, with its route analysis
  const solve = async (seconds) => {
    app.run(`clockAcc = ${seconds * 1000}; P.solution.forEach((v, i) => { if (solved || P.givens[i]) return; selected = i; input(v); })`);
    await app.until("solved && !$('sheet').hidden && $('cPath')");
    await app.until("(campState().boards.slice(-1)[0] || {}).moves && !campState().boards.slice(-1)[0].routePending");
  };
  // a player with a normal of their own: three games before today
  const three = js(Array.from({ length: 3 }, (_, i) => ({ id: "n" + i, end: `2026-01-0${i + 1}T10:00:00.000Z`, day: `2026-01-0${i + 1}`, rows: 6, cols: 6, empty: 20, ms: 60000, solved: true, hints: 1, lv: [] })));
  const fresh = (own = three) => app.run(`closeSheet(); store.set("campaign", null); games = ${own}; saveGames()`);

  // ---------- A new player: solved without help counts, whatever the time, and nothing is said of a normal there is not
  fresh("[]");
  await begin();
  await solve(slowEnd() * 3);
  t.check("a new player's slow board counts, and the step goes on", camp().log[0].ok && camp().run.board === 1 && !Object.keys(camp().practice).length, camp().log);
  t.check("... and the page has no word of a normal, or of too slow", !/normal|slow/i.test(sheet()) && sheet().includes(say("Solved without help, so it counts.")), sheet());
  app.run("closeSheet(); go('camp')");
  t.check("nor has the path", !/within your normal/i.test(app.all("#campBody .campstep.cur")[0].textContent), app.text("#campBody .campstep.cur"));

  // ---------- Two quick boards pass a step
  fresh();
  const L = step(),
    second = app.run("TT.list()[1]");
  await begin();
  t.check("a campaign board has no hints, and no check for errors", app.run("$('hintBtn').hidden") && (app.run("showMenu()"), !app.all("#mCheck").length));
  app.run("closeSheet(); checkErrors()");
  t.check("... also when asked for another way", app.run("meta.checks") === 0);
  await solve(20);
  let c = camp(),
    e = last(c.log);
  t.check("a quick board is on the campaign's record, not in your statistics", c.log.length === 1 && app.run("games.length") === 3, c.log);
  t.check("... with what happened: solved, in how long, in full", e.L === L && e.board === 0 && e.s === 1 && e.ok === true && e.solved === true && e.ms >= 20000 && e.ms < 60000 && e.code === app.run("P.code") && !!Date.parse(e.end), e);
  t.check("the step goes on to its next board", !c.passed[L] && c.run.L === L && c.run.board === 1 && c.run.results.length === 1 && !c.practice[L], c.run);
  t.check("the bar went up, and one more like it is asked for", c.boards[0].campProg.from === 0 && c.boards[0].campProg.to > 0.3 && c.boards[0].campProg.more === 1, c.boards[0].campProg);
  t.check("the board is kept with its moves, for the route analysis", c.boards.length === 1 && c.boards[0].moves.length === app.run("P.givens.filter((g) => !g).length"), c.boards.length);
  t.check("the page after it says so", sheet().includes(cut("Good board: one more like it can pass {tech}")) && sheet().includes(say("Within your normal, so it counts in full.")) && app.text("#cNext") === say("Next board"), sheet());
  app.run("recordGame(true)");
  t.check("a board counts once", camp().log.length === 1);
  await begin(2);
  await solve(20);
  c = camp();
  t.check("the second one passes the step", !!c.passed[L] && c.run === null && step() === second && last(c.log).board === 1, c.log);
  t.check("the page after it says it is passed, and leads to the next step", sheet().includes(cut("{tech} passed")) && app.text("#cNext").toLowerCase().includes(app.run(`TT.lower(${second})`).toLowerCase()), sheet());

  // ---------- Slower than your normal
  fresh();
  await begin();
  await solve(slowEnd() * 1.4);
  c = camp();
  e = last(c.log);
  t.check("a slower board counts for less, and the step goes on", e.s > 0.3 && e.s < 0.7 && e.ok === true && c.run.board === 1 && !c.practice[L], e);
  t.check("... and the page says why", sheet().includes(say("Slower than your normal, so it counts for less.")) || sheet().includes(say("Slower than your normal, so the bar went down a little.")), sheet());
  await begin(2);
  await solve(slowEnd() * 2.2);
  c = camp();
  e = last(c.log);
  t.check("twice as slow is nothing: the step needs practice first", e.s === 0 && e.ok === false && e.solved === true && c.run === null && c.practice[L].since === e.end && !c.passed[L], [e, c.practice]);
  t.check("... which the page says, with a puzzle to practise on", sheet().includes(say("Much slower than your normal, so practise first.")) && app.all("#cPlay").length === 1 && !app.all("#cNext").length, sheet());

  // ---------- Practice opens it again
  app.run("closeSheet(); go('camp')");
  const rows = () => app.all("#campBody .campstep"),
    cur = () => app.all("#campBody .campstep.cur")[0];
  t.check("the path has a row for each technique, and one is yours", rows().length === app.run("TT.list().length") && app.all("#campBody .campstep.cur").length === 1 && rows()[0] === cur());
  t.check("it shows the practice, and no start", app.all("#campBody .campbar.practice").length === 1 && !app.all("#campGo").length && app.all("#campBody [data-cplay]").length === 1, app.text("#campBody"));
  const puzzles = (n, o = {}) =>
    app.run(`games = ${js(Array.from({ length: n }, (_, i) => Object.assign({ id: "p" + i, end: new Date(Date.parse(e.end) + (i + 1) * 60000).toISOString(), rows: 6, cols: 6, solved: true, hints: 0, ms: 60000, lv: [L * 100 + 1], seal: { perf: 5, skill: 5 } }, o)))}`);
  const amount = () => app.read(`campStatus(${L})`);
  puzzles(2);
  t.check("two of three puzzles are not enough", amount().kind === "practice" && Math.abs(amount().amount - 2 / 3) < 1e-9, amount());
  puzzles(5, { hints: 1 });
  t.check("puzzles with hints do not count", amount().amount === 0, amount());
  puzzles(3);
  app.run("renderCamp()");
  t.check("three are: the step can be tried again", amount().kind === "ready" && app.text("#campGo") === say("Try again"), amount());

  // ---------- Given up
  fresh();
  await begin();
  app.run("selected = P.givens.findIndex((g) => !g); input(P.solution[selected]); campGiveUp()");
  t.check("giving up asks first", app.run("!solved") && camp() === null, sheet());
  app.tap("#cfOk") || app.all("#sheetBody button").find((b) => b.textContent === say("Give up")).click();
  await app.until("solved && $('cPath')");
  c = camp();
  e = last(c.log);
  t.check("a board given up is nothing, and needs practice", e.s === 0 && e.solved === false && !!c.practice[L] && c.run === null && app.run("games.length") === 3, e);
  t.check("... which the page says", sheet().includes(cut("Given up: practise {tech} first")), sheet());

  // ---------- What is kept
  fresh();
  const boards = Array.from({ length: 30 }, (_, i) => ({ id: "b" + i, camp: { L }, moves: [{ c: i, v: 1, t: 1 }] })),
    log = Array.from({ length: 400 }, (_, i) => ({ L, board: i, s: 1, end: new Date(1.78e12 + i * 1000).toISOString() }));
  app.run(`campSave(Object.assign(campState(), { boards: ${js(boards)}, log: ${js(log)} }))`);
  c = camp();
  t.check("the latest 20 boards are kept, 5 of them with their moves", same(c.boards.map((b) => b.id), boards.slice(-20).map((b) => b.id)) && same(c.boards.map((b) => !!b.moves), boards.slice(-20).map((_, i) => i >= 15)));
  t.check("and the latest 300 lines of the log", c.log.length === 300 && last(c.log).board === 399);
  // boards from before the rating (27 Nov. 2026) have no score: they are played into it once
  const old = (n, ok) => Array.from({ length: n }, (_, i) => ({ L, board: i, ok, solved: ok, ms: 60000, est: 60, end: new Date(Date.UTC(2026, 10, 26, 10, i)).toISOString() }));
  app.run(`store.set("campaign", { log: ${js(old(3, true))} })`);
  t.check("old boards that went well pass their step, on the one that filled the bar", app.read("campState().passed")[L] === old(3, true)[1].end && !!camp().rate[L], app.read("campState().passed"));
  app.run(`store.set("campaign", { log: ${js(old(3, false))} })`);
  t.check("those that did not, do not", !app.read("campState().passed")[L] && app.read("campState().rate")[L].n === 3, app.read("campState().rate"));

  // ---------- The path, from the first step to the last
  app.run(`store.set("campaign", { passed: Object.fromEntries(TT.list().slice(0, 2).map((x) => [x, "2026-12-01T12:00:00Z"])) }); go("camp"); renderCamp()`);
  t.check("steps passed, the one you are on, and later ones look different", same(rows().map((r) => r.classList.contains("done")).slice(0, 4), [true, true, false, false]) && rows()[2] === cur() && app.all("#campBody .campstep.later").length === rows().length - 3);
  t.check("no holes in the path", !holed(app.text("#campBody")), app.text("#campBody"));
  t.check("home says which step you are on", app.run("campStat()") === say("Step {i} of {n}", { i: 3, n: rows().length }), app.run("campStat()"));
  app.run(`store.set("campaign", { passed: Object.fromEntries(TT.list().map((x) => [x, "2026-12-01T12:00:00Z"])) }); renderCamp()`);
  t.check("all passed: nothing left to start", !cur() && !app.all("#campGo").length && app.run("campStat()") === say("All passed"));
  process.exit(t.end(app) ? 0 : 1);
})();
