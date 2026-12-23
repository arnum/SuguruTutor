"use strict";
// Practice, played: a set of five boards from the first tap to the page at its end, what each way to end a board counts as,
// the solution shown, the board that waits for you, and the positions from your own games. (The steps' rule is tested in
// modes.js, the tries in Suppose in screens.js.)
//
//   node tools/test/practice.js suguru        (or sudoku; exit code 1 if anything fails)
const page = require("./page"),
  { look, same, holed, report } = require("./look"),
  BOARDS = require("./boards.json");
const game = process.argv[2] || "suguru",
  t = report(game + ", practice, played");
const js = (x) => `JSON.parse(${JSON.stringify(JSON.stringify(x))})`;

(async () => {
  const app = page(game),
    say = (key, more = {}) => app.run(`tr(${JSON.stringify(key)}, ${js(more)})`),
    log = () => app.read('store.get("training", [])'),
    bar = () => app.text("#trainText"),
    shut = () => app.until("$('sheet').hidden");
  await app.until("typeof go === 'function' && view === 'home'");
  const PAIRS = app.run('TT.code("pairs")'),
    NAME = app.run(`TT.targetName(${PAIRS})`);
  // (the app looks for a board until its time is up: here its clock goes by how often it is read, so the boards are the same
  // on every computer)
  app.run("let ticks = Date.now(); Date.now = () => (ticks += 5)");

  // ---------- The board: where it starts, the technique is what comes next
  const board = () => app.until("view === 'game' && meta && meta.train && !meta.train.r && $('busy').hidden && $('sheet').hidden");
  // the numbers that need the technique, by the app's tutor (which the grade tests check): [cell, number]; and the ones that do not
  const next = () => app.read(`(() => { const k = trainKnown(), out = []; P.solution.forEach((v, c) => { if (!k[c]) out.push([c, v, tutor.moveLevel(k, c, v, ${PAIRS})]); }); return out; })()`);
  const put = (c, v) => app.run(`noteMode = false; selected = ${c}; input(${v})`);
  const wrongAt = () => {
    const s = look(app);
    for (let c = 0; c < s.number.length; c++) for (const v of s.allowed[c]) if (v !== s.right[c]) return [c, v];
  };
  // one board, ended in one of the ways there are
  const WAYS = {
    found: () => {},
    help: async () => {
      app.tap("#hintBtn");
      await app.until("hint && hint.data");
      app.later(); // a hint counts once it has been open for its three seconds
      t.check("the hint is counted", app.run("meta.hints") === 1);
    },
    lost: () => {
      const [c, v] = wrongAt();
      put(c, v);
      t.check("a wrong number on the way is not told", !/wrong|error/i.test(app.text("#msg")) && app.run("meta.train.w") === 1, app.text("#msg"));
      put(c, 0);
      app.run("undo()");
    },
  };
  const end = async (how) => {
    await WAYS[how]();
    app.run("entries = entries.map((v, i) => (v === P.solution[i] ? v : 0)); renderAll()");
    const it = next().find((x) => x[2] === PAIRS);
    if (!t.check("a board starts where a number needs the technique", !!it, next())) return;
    put(it[0], it[1]);
  };

  // ---------- The practice screen, before anything
  app.run("go('practice')");
  const targets = app.read("TT.targets().map((L) => TT.targetName(L))");
  t.check("every technique is there, with its first step next and an empty path", same(app.all("#practiceBody .drow .dname").map((x) => x.firstChild.textContent), targets) && app.all("#practiceBody .tpath b").length === 0 && !holed(app.text("#practiceBody")), app.text("#practiceBody"));
  t.check("nothing waits", !app.run('$("dcGoOn")'));
  t.check("what is suggested comes first", app.text("#dcSuggest") === app.run("practiceName(whatToPractise().L)"));

  // ---------- A set of five: found, with a hint, after a wrong number, found, found
  app.tap(`#practiceBody [data-train="${PAIRS}"]`);
  await board();
  const set = ["found", "help", "lost", "found", "found"],
    told = {
      found: say("✓ {tech} found.", { tech: NAME }),
      help: say("{tech} placed with a hint.", { tech: NAME }),
      lost: say("{tech} found, after a wrong number.", { tech: NAME }),
    };
  const codes = [];
  for (let k = 0; k < 5; k++) {
    t.check("the bar says which board it is, and there is a way to the solution", bar() === say("Board {k} of {n}", { k: k + 1, n: 5 }) && !app.run("$('trainShow').hidden") && app.run("$('trainNext').hidden"), bar());
    t.check("nothing on the board gives it away", app.run("!hint && !solved && !entries.some(Boolean) && !notes.some(Boolean)"));
    codes.push(app.run("P.givens.join() + P.solution.join()"));
    if (k === 1) {
      app.run("go('home')");
      t.check("left for a moment, it waits under Practice", app.text("#practiceStat") === say("Board {k} of {n}", { k: 2, n: 5 }) + " · " + app.run(`TT.targetLower(${PAIRS})`), app.text("#practiceStat"));
      app.run("go('practice')");
      app.tap("#dcGoOn");
      t.check("... and goes on where it was", app.run("view === 'game' && meta.train.k") === 1 && log().length === 1);
    }
    await end(set[k]);
    const e = log().pop();
    t.check("a board is judged by how the number was found", log().length === k + 1 && e.r === set[k] && e.k === k && e.st === 1 && e.L === PAIRS && e.used >= 0, [set[k], e]);
    t.check("the bar says so, and leads on", bar() === told[set[k]] && app.run("$('trainShow').hidden") && app.text("#trainNext") === (k < 4 ? say("Next board") : say("See how it went")), [bar(), app.text("#trainNext")]);
    app.tap("#trainNext");
    if (k < 4) await board();
  }
  t.check("five boards, none twice", new Set(codes).size === 5);
  t.check("none of it is in the statistics", app.run("games.length") === 0);
  await app.until("!$('sheet').hidden");
  t.check("the end counts what you found, board by board", app.text("#sheetBody .dscore b") === say("{k} of {n}", { k: 3, n: 5 }) && app.text(".dmarks") === "✓?×✓✓", [app.text("#sheetBody .dscore b"), app.text(".dmarks")]);
  t.check("three of five stays at the step", app.text("#sheetBody > * > .sub") === say("Next: {what} again.", { what: app.run(`trainStepLabel(${PAIRS}, 1)`).toLowerCase() }), app.text("#sheetBody"));
  t.check("and the path is filled so far", app.all("#sheetBody .tpath b").map((x) => x.getAttribute("style")).join() === "width:60%");
  app.tap("#tDone");
  await shut();
  t.check("Done goes back to Practice, where the path is the same", app.run("view") === "practice" && app.all(`#practiceBody [data-train="${PAIRS}"] .tpath b`).map((x) => x.getAttribute("style")).join() === "width:60%" && !app.run('$("dcGoOn")'));

  // ---------- The end of a set that moves you
  const past = (rs, st = 1) => app.run(`store.set("training", ${js(rs.map((r, k) => ({ id: "t" + k, end: "2026-01-0" + (k + 1), L: PAIRS, from: "practice", st, k, r })))}); trainSetEnd(${PAIRS})`),
    label = (st) => app.run(`trainStepLabel(${PAIRS}, ${st})`).toLowerCase();
  past(["found", "found", "lost", "found", "found"]);
  t.check("four of five is a step up", app.text("#sheetBody").includes(say("Next: {what}.", { what: label(2) })), app.text("#sheetBody"));
  past(["found", "lost", "found", "lost", "lost"], 2);
  t.check("two in a row missed is a step back", app.text("#sheetBody").includes(say("Next: back to {what}.", { what: label(1) })), app.text("#sheetBody"));
  past(["found", "left", "found", "lost", "found"]);
  t.check("a board you left is not one of them", app.text("#sheetBody .dscore b") === say("{k} of {n}", { k: 3, n: 4 }) && app.text(".dmarks") === "✓✓×✓", app.text(".dmarks"));
  app.run(`store.set("training", [])`);
  app.tap("#tAgain");
  await board();
  t.check("Five more starts a new set", app.run("meta.train.k") === 0 && bar() === say("Board {k} of {n}", { k: 1, n: 5 }));

  // ---------- The solution shown
  const [wc, wv] = wrongAt();
  put(wc, wv);
  app.tap("#trainShow");
  t.check("the solution is with help, and says so", log().pop().r === "help" && bar() === say("This is how."), [log().pop(), bar()]);
  t.check("the wrong number is gone, and the step is explained on the board", app.run(`entries[${wc}]`) === 0 && !!app.run("hint") && app.run("hint.data.hardestLevel") === PAIRS && !app.run("$('hintBox') && $('hintBox').hidden"));
  t.check("it costs no hint in a record", app.run("meta.hints") === 0);
  const n = log().length;
  app.run("trainShow()");
  t.check("a second tap does nothing more", log().length === n);

  // ---------- Left, passed another way, and harder than the technique
  app.run(`trainStart(${PAIRS})`);
  await board();
  put(...next().find((x) => x[2] !== PAIRS && !app.run(`TT.harder(${x[2]}, ${PAIRS})`)) || next()[0]);
  const judged = log().length > n;
  if (!judged) {
    app.run(`trainStart(${PAIRS})`);
    t.check("a board begun is asked about before it is left", app.text("#sheetBody").includes(say("You have a training board in progress")), app.text("#sheetBody"));
    app.tap("#cNo");
    await shut();
    t.check("No goes on with it", app.run("view === 'game' && !meta.train.r") && log().length === n);
    app.run(`trainStart(${PAIRS})`);
    app.tap("#cOk");
    await app.until("$('busy').hidden && meta.train && !meta.train.r && !entries.some(Boolean)");
    t.check("Yes counts it as left, once the next board is there", log().pop().r === "left" && log().length === n + 1, log().pop());
    await board();
  }
  const hard = next().find((x) => app.run(`TT.harder(${x[2]}, ${PAIRS})`));
  if (hard) {
    put(hard[0], hard[1]);
    t.check("a number that needs more is told so, and does not count as found", app.text("#msg") === say("That number needs more than {tech}: a harder step, or a guess.", { tech: app.run(`TT.targetLower(${PAIRS})`) }) && app.run("meta.train.harder") === 1, app.text("#msg"));
    const it = next().find((x) => x[2] === PAIRS);
    if (it) put(it[0], it[1]), t.check("... also when the technique comes after it", log().pop().r === "lost" && bar() === say("{tech} found, but a harder step or a guess came first.", { tech: NAME }), bar());
  }

  // ---------- One board from New game
  app.run(`trainLoad(findTrain(E, { L: ${PAIRS}, spec: trainSpec(${PAIRS}, 1), seed: 9, budget: 3000 }), ${PAIRS}, "new")`);
  t.check("a single board says what it trains, and counts no set", app.text("#msg") === say("Next step: {tech}.", { tech: app.run(`TT.targetLower(${PAIRS})`) }) && bar() === "" && app.run("trainWaits()") === app.run(`TT.targetLower(${PAIRS})`), app.text("#msg"));
  await end("found");
  t.check("... and leads to another board, not to the end of a set", app.text("#trainNext") === say("Next board") && app.run("trainOver()") === true && log().pop().from === "new", app.text("#trainNext"));

  // ---------- Positions from your own games: where you were stuck with the technique next, each once
  const own = app.read(`(() => {
    for (const code of ${js(BOARDS[game])}) {
      const p = puzzleFromCode(code), tu = createTutor(E.makeGeometry(p.rows, p.cols), p.region), k = p.givens.slice();
      for (let i = 0; i < 90; i++) { const h = tu.easiest(k); if (!h) break; if (h.hardestLevel === ${PAIRS}) return { code, b: k.join(""), c: h.cell, v: h.v }; k[h.cell] = h.v; }
    }
    return null;
  })()`);
  if (t.check("one of the test's boards needs the technique", !!own)) {
    const mv = (o) => Object.assign({ c: own.c, v: own.v, t: 5000, dt: 5000, direct: PAIRS, avail: PAIRS, cls: "easy", b: own.b }, o),
      g = (id, moves, o) => Object.assign({ id, code: own.code, end: "2026-05-01T10:00:00.000Z", day: "2026-05-01", rows: 6, cols: 6, solved: true, ms: 9000, value: 3, np: 3, moves }, o);
    app.run(`games = ${js([g("a", [mv({ hint: 1 })]), g("b", [mv({})]), g("c", [mv({ hint: 1 })], { train: 1 }), g("d", [mv({ hint: 1, avail: 1 })]), g("e", [mv({ hint: 1 })])])}; store.set("training", []); P = null; meta = null`);
    t.check("only where you took a hint or were stuck, with the technique next, the newest first", same(app.read(`trainOwnList(${PAIRS}).map((x) => x.g.id + ":" + x.i)`), ["e:0", "a:0"]), app.read(`trainOwnList(${PAIRS}).map((x) => x.g.id)`));
    const p = await app.run(`trainFetch(${PAIRS}, TRAIN_OWN())`);
    t.check("the last step's board is that position", p.own === "e:0" && p.givens.join("") === own.b && p.startAt === PAIRS, p.own);
    app.run(`store.set("training", [{ L: ${PAIRS}, own: "e:0", r: "found" }])`);
    t.check("one you have had does not come again", same(app.read(`trainOwnList(${PAIRS}).map((x) => x.g.id)`), ["a"]));
    app.run(`store.set("training", [{ L: ${PAIRS}, own: "e:0", r: "found" }, { L: ${PAIRS}, own: "a:0", r: "found" }])`);
    const fresh = await app.run(`trainFetch(${PAIRS}, TRAIN_OWN())`);
    t.check("with none left you get a new board", !!fresh && !fresh.own && fresh.startAt === PAIRS);
  }

  // ---------- No board, and a tap on Cancel while one is looked for
  app.run(`P = null; meta = null; trainAhead = null; trainFetch = () => Promise.resolve(null); trainStart(${PAIRS})`);
  await app.until("$('busy').hidden");
  t.check("when no board turns up it says so, and nothing is begun", app.text("#toast") === say("No board turned up this time. Try again.") && !app.run("P"), app.text("#toast"));
  app.run(`trainAhead = null; var give; trainFetch = () => new Promise((r) => (give = r)); trainStart(${PAIRS}); go('home')`);
  t.check("while it looks, it says for what", !app.run("$('busy').hidden") && app.text("#busyText") === say("Looking for a board where {tech} is next …", { tech: app.run(`TT.targetLower(${PAIRS})`) }));
  app.tap("#busyCancel");
  app.run(`give(puzzleFromCode(${JSON.stringify(BOARDS[game][0])}))`);
  await new Promise((r) => setTimeout(r, 30));
  t.check("a board that comes after Cancel is not opened", app.run("view") === "home" && !app.run("P"));

  // ---------- What has no training of its own is practised by playing; and the statistics' card
  app.run("var mode = null; startMode = (m) => (mode = m); practise(TT.SINGLES)");
  t.check("the easy numbers are practised in a Relax game", app.run("mode") === "relax");
  app.run('store.set("training", [])');
  t.check("the statistics have no practice card before you have trained", app.run("trainPanel()") === "");
  app.run(`store.set("training", [{ L: ${PAIRS}, st: 1, r: "found" }])`);
  t.check("and then one with every technique", (app.run("trainPanel()").match(/data-train=/g) || []).length === targets.length);
  process.exit(t.end(app) ? 0 : 1);
})();
