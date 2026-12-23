"use strict";
// The timed trial on the screen: the panel on New game, the board with its clock, the page after it for each way it can end,
// and the record's table and chart. (The level's own rule is tested in modes.js.)
//
//   node tools/test/trial.js suguru        (or sudoku; exit code 1 if anything fails)
const page = require("./page"),
  { same, holed, report } = require("./look"),
  BOARDS = require("./boards.json");
const game = process.argv[2] || "suguru",
  t = report(game + ", the timed trial");
const js = (x) => `JSON.parse(${JSON.stringify(JSON.stringify(x))})`;

(async () => {
  const app = page(game),
    say = (key, more = {}) => app.run(`tr(${JSON.stringify(key)}, ${js(more)})`),
    dec = (x) => app.run(`dec(${x}, 1)`),
    state = () => app.read("trialState()"),
    shut = () => app.until("$('sheet').hidden");
  await app.until("typeof go === 'function' && view === 'home'");
  const panel = () => app.run("closeSheet(); ui.mode = 'trial'; go('new')"),
    words = () => app.text("#v-new");

  // a known board as the search gives it: with its grade
  app.run("var graded = (code) => { const p = puzzleFromCode(code); p.grade = gradeFromSteps(solveProfile(createTutor(E.makeGeometry(p.rows, p.cols), p.region), p.givens)); return p; }");

  // ---------- The panel on New game
  panel();
  t.check("a new player sees the level it starts at, and no record", words().includes(say("Your level starts at {lv}.", { lv: dec(3) })) && !app.run('$("trialRec")'), words());
  const pressed = () => app.all('#trialSeg button[aria-pressed="true"]').map((b) => b.dataset.f).join();
  t.check("Soft is chosen first", pressed() === "soft");
  app.tap('#trialSeg button[data-f="hard"]');
  t.check("Hardcore can be chosen, is kept, and has its own rules", pressed() === "hard" && state().fl === "hard" && words().includes("The first wrong number ends the board."), pressed());
  app.tap('#trialSeg button[data-f="soft"]');
  t.check("... and Soft again, without them", pressed() === "soft" && !words().includes("The first wrong number ends the board."));
  const sizes = app.run("trialSizesText()");
  t.check("the rules say which boards come when, where there are several", game === "suguru" ? /6×6.*5.*7×7.*5.*8×8.*7/.test(sizes) : sizes === "", sizes);

  // ---------- Start: what is asked for, and the board that comes (made without looking for one)
  app.run(`var asked = null, ready = null; const make = generate; generate = (o, text, then) => { asked = o; ready = then; }`);
  app.run('{ const s = trialState(); s.hard.T = 7.4; s.hard.n = 3; s.hard.t = new Date().toISOString(); s.hard.rd = 80; trialSave(s); } trialStart("hard")');
  const o = app.read("asked");
  t.check("the board asked for is at your level, without pencil", o.level === 7 && o.lo === 2 && o.hi === 6 && o.np === true && o.must === 0 && same([o.rows, o.cols], game === "suguru" ? [8, 8] : [9, 9]), o);
  app.run('trialStart("soft")');
  t.check("each flavour has its own", app.run("asked.level") === 3 && app.run("asked.lo") === 0 && app.run("asked.hi") === 2, app.read("asked"));
  const LIM = app.run(`trialLimit(graded(${JSON.stringify(BOARDS[game][1])}))`);
  // a board of a flavour, begun as after the search
  const begin = async (fl) => {
    app.run("closeSheet()");
    await shut();
    app.run(`P = null; meta = null; trialStart("${fl}"); ready(graded(${JSON.stringify(BOARDS[game][1])}))`);
    await app.until("view === 'game' && meta.trial && !solved && $('sheet').hidden");
  };
  await begin("soft");
  const clock = (ms) => app.run(`fmt(${ms})`);
  t.check("the time for the board is told, some seconds to some minutes", LIM > 10 && LIM < 7200 && app.text("#msg") === say("{flavour}: {time} for the board.", { flavour: say("Soft"), time: clock(LIM * 1000) }), [LIM, app.text("#msg")]);
  const harder = app.run(`[...${js(BOARDS[game])}].map(graded).sort((a, b) => a.grade.lv.length - b.grade.lv.length).map(trialLimit)`);
  t.check("a longer board has more time than the shortest", harder[harder.length - 1] > harder[0], harder);
  t.check("there is no pencil and no hint in a trial", app.run("!noteMode") && ["#hintBtn", "#noteBtn"].every((b) => app.run(`(() => { const x = document.querySelector("${b}"); return !x || x.hidden || x.disabled || x.closest("[hidden]") !== null; })()`)), "");
  const at = (left) => (app.run(`clockSince = null; clockAcc = ${LIM * 1000 - left}; trialTick()`), app.text("#timer"));
  t.check("the clock counts down", at(90000) === "1:30" && !app.run('$("timer").classList.contains("short")'), app.text("#timer"));
  t.check("and warns in the last half minute", at(29000) === "0:29" && app.run('$("timer").classList.contains("short")') && !app.run("solved"));

  // ---------- Each way it can end, and the page after it
  const solve = (sec) => app.run(`clockSince = null; clockAcc = ${sec * 1000}; P.solution.forEach((v, i) => { if (!solved && !P.givens[i]) (selected = i), input(v); })`),
    one = () => app.run("selected = P.givens.findIndex((v) => !v); input(P.solution[selected])"),
    wrong = () => app.run("selected = P.givens.findIndex((v) => !v); input(P.solution[selected] === 1 ? 2 : 1)"),
    HEAD = { solved: "Solved in time: level {a} → {b}", timeout: "Time is up: level {a} → {b}", giveup: "Given up: level {a} → {b}", wrong: "Wrong number: level {a} → {b}" };
  const after = async (fl, how, end) => {
    await begin(fl);
    const was = state()[fl];
    end();
    await app.until("solved && !$('sheet').hidden && $('tNext')");
    await app.until("(trialState().boards.slice(-1)[0] || {}).moves && !trialState().boards.slice(-1)[0].routePending");
    const now = state()[fl],
      h = now.hist[now.hist.length - 1],
      text = app.text("#sheetBody");
    t.check("the page says how it ended, and where the level went", text.includes(say(HEAD[how], { a: dec(h.T0), b: dec(h.T1) })) && text.includes(say(how === "solved" ? "The next board is harder." : "The next board is easier.")) && !holed(text), [how, text.slice(0, 200)]);
    t.check("the level went that way, one board more", now.n === was.n + 1 && h.out === how && (how === "solved" ? h.T1 > h.T0 : h.T1 < h.T0) && now.T === h.T1 && h.lim === LIM, [how, h]);
    t.check("the board is locked, and not in the statistics", app.run("solved") && app.run("games.length") === 0);
    return text;
  };
  await after("soft", "solved", () => solve(LIM - 5));
  await after("soft", "timeout", () => (one(), app.run(`clockSince = null; clockAcc = ${LIM * 1000 + 10}; trialTick()`)));
  await after("hard", "wrong", wrong);
  t.check("the wrong number is shown on the board", app.run("checked") === true);
  await begin("soft");
  wrong();
  app.run("trialGiveUp()");
  t.check("giving up asks first", app.text("#sheetBody").includes(say("It counts as a time out: the next board is easier.")));
  app.tap("#cNo");
  await shut();
  t.check("... and Keep trying goes on", !app.run("solved") && state().soft.n === 2);
  await after("soft", "giveup", () => (one(), app.run("trialGiveUp()"), app.tap("#cOk")));

  // the page's ways on
  app.run("asked = null");
  app.tap("#tNext");
  await app.until("asked");
  t.check("Next board looks for one at the new level", app.run("asked.level") === Math.floor(state().soft.T), [app.run("asked.level"), state().soft.T]);
  await after("soft", "solved", () => solve(20));
  app.tap("#tView");
  await shut();
  t.check("Timed trial opens the record", app.run("view") === "trial");

  // ---------- The record: your level, the boards one by one, and the chart
  const day = (n) => new Date(Date.now() - (30 - n) * 36e5).toISOString(),
    OUT = { solved: "in time", timeout: "time out", giveup: "given up", wrong: "wrong number" },
    outs = Object.keys(OUT),
    hist = Array.from({ length: 12 }, (_, i) => ({ d: day(i), g: 3 + i / 10, T0: 3 + i / 5, T1: 3.2 + i / 5, rd: 200 - 10 * i, out: outs[i % 4], ms: (60 + i) * 1000, lim: 65 }));
  const record = (h) => app.run(`store.set("trials", ${js({ fl: "soft", soft: { T: h.length ? h[h.length - 1].T1 : 3, rd: 90, n: h.length, t: day(12), hist: h }, hard: { T: 5, rd: 100, n: 1, t: day(12), hist: [] }, boards: [] })}); go("trial")`);
  record(hist);
  const kpis = () => app.all("#trialBody .kpi b").map((x) => x.textContent);
  t.check("the level and the number of boards are on top", same(kpis(), [dec(5.4), "12"]), kpis());
  const rows = app.all("#trialBody .trialtab tr").slice(1).map((r) => [...r.querySelectorAll("td")].slice(1).map((c) => c.textContent));
  t.check("the latest eight boards, the newest first, a time never past its limit", same(rows, hist.slice(-8).reverse().map((h) => [dec(h.g), say(OUT[h.out]), `${clock(Math.min(h.ms, 65000))} / 1:05`, dec(h.T1)])), rows);
  const line = app.all(".trialchart polyline")[0].getAttribute("points").split(" ").map((p) => p.split(",").map(Number));
  t.check("the line goes to the right and up as the level did, evenly", line.length === 12 && line.every((p, i) => !i || (p[0] > line[i - 1][0] && p[1] < line[i - 1][1])) && Math.abs(line[0][1] - line[1][1] - (line[10][1] - line[11][1])) < 1e-6, line);
  const area = app.all(".trialchart polygon")[0].getAttribute("points").split(" ").map((p) => +p.split(",")[1]);
  t.check("the range is around it, and narrows as it gets surer", line.every((p, i) => area[i] < p[1] && area[23 - i] > p[1]) && area[23] - area[0] > 2 * (area[12] - area[11]), area);
  const tips = app.all(".trialchart rect").map((r) => r.dataset.tip);
  t.check("each board tells its own when tapped", tips.length === 12 && tips.every((x, i) => x.includes(dec(hist[i].g)) && x.includes(say(OUT[hist[i].out])) && x.includes(say("level {i}", { i: dec(hist[i].T1) })) && !holed(x)), tips[0]);
  const last = () => app.all(".trialchart circle")[0].getAttribute("fill");
  t.check("the latest is marked: hollow when not in time", app.all(".trialchart circle").length === 1 && last() === "var(--paper)", last());
  record(hist.slice(0, 9));
  t.check("... and filled when in time", last() === "var(--you)");
  record(hist.slice(0, 1));
  t.check("one board is no line", !app.all(".trialchart").length && app.all("#trialBody .trialtab tr").length === 2);
  app.tap('#trialBody #trialSeg button[data-f="hard"]');
  t.check("the other flavour has its own page", same(kpis(), [dec(5), "1"]) && state().fl === "hard" && !app.all("#trialBody table").length, kpis());
  record(hist);
  panel();
  t.check("New game then tells your level, with a way to the record", words().includes(say("Your level: {lv} after {n} boards.", { lv: dec(5.4), n: 12 })), words());
  app.tap("#trialRec");
  t.check("... which opens it", app.run("view") === "trial");

  // ---------- A record from before the rating is replayed into it
  app.run(`store.set("trials", ${js({ soft: { T: 4, n: 3, hist: [{ d: day(0), g: 3, out: "solved" }, { d: day(1), g: 3, out: "wrong" }, { d: day(2), g: 3, out: "timeout" }] } })})`);
  const old = state().soft;
  t.check("an old record becomes one of ratings: a board in time up, a wrong number left out as it was then, a time out down", old.hist[0].T1 > old.hist[0].T0 && old.hist[1].T1 === old.hist[1].T0 && old.hist[2].T1 < old.hist[2].T0 && old.T === old.hist[2].T1 && old.rd > 0, old);
  process.exit(t.end(app) ? 0 : 1);
})();
