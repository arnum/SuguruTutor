"use strict";
// Your data is not lost (data.js): each step from an older version, an import joined with what is here, the storage when it is
// full, guest and test mode, and a reset.
//
//   node tools/test/data.js suguru        (or sudoku; exit code 1 if anything fails)
const page = require("./page"),
  { report } = require("./look");
const game = process.argv[2] || "suguru",
  t = report(game + ", the stored data");
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const old = (id, day, o) => Object.assign({ id, end: `2026-0${day}-01T10:00:00.000Z`, day: `2026-0${day}-01`, rows: 6, cols: 6, empty: 20, ms: 60000, solved: true }, o);

(async () => {
  let app = page(game);
  await app.until("typeof go === 'function' && view === 'home'");
  const js = (x) => `JSON.parse(${JSON.stringify(JSON.stringify(x))})`;
  const step = (v, d) => app.read(`(() => { const d = ${js(d)}; DATA_STEPS[${v}](d); return d; })()`);
  const bring = (d) => app.read(`dataImport(${js(Object.assign({ app: game, dataV: 8 }, d))})`);
  const ids = () => app.read("games.map((g) => g.id)");
  const out0 = () => app.read("dataExport()");
  const clear = (list = []) => app.run(`games = ${js(list)}; ARCH_N = 0; saveGames(true)`);

  // ---------- The steps from older versions
  t.check("there is a step to every version", app.run("Array.from({ length: DATA_V - 1 }, (_, i) => i + 2).every((v) => typeof DATA_STEPS[v] === 'function')"));
  let d = step(2, {
    history: [old("a", 1, { tech: 5, lv: [300, 402], moves: [{ direct: 1, avail: 4, ahead: 12 }], route: { ctx: [[7, 1]], times: { 3: 1, 6: 2, n: 9 } }, camp: { L: 4 } })],
    campaign: { passed: { 3: 1, 4: 2 }, practice: {}, run: { L: 6 }, log: [{ L: 2 }, { L: 8 }], boards: [{ tech: 4 }] },
    trials: { soft: { T: 3 }, boards: [{ tech: 9 }] },
    training: [{ L: 3 }, { L: 5 }],
  });
  const g = d.history[0];
  t.check("2: the levels from 4 up move one up, those below stay", g.tech === 6 && same(g.lv, [300, 502]) && same(g.moves[0], { direct: 1, avail: 5, ahead: 13 }) && same(g.route, { ctx: [[8, 1]], times: { 3: 1, 7: 2, n: 9 } }) && g.camp.L === 5, g);
  t.check("2: in the campaign, the trials and the training too", same(d.campaign.passed, { 3: 1, 5: 2 }) && d.campaign.run.L === 7 && same(d.campaign.log.map((e) => e.L), [2, 9]) && d.campaign.boards[0].tech === 5 && d.trials.boards[0].tech === 10 && d.trials.soft.T === 3 && same(d.training.map((e) => e.L), [3, 6]), d);
  const keep = (n) => step(3, { start: true, settings: { keepMoves: n } }).settings.keepMoves;
  t.check("3: the old 40 games with moves becomes today's number, a smaller choice is kept", keep(40) === app.run("KEEP_MOVES") && keep(10) === 10);
  d = step(4, { history: [old("a", 1, { pv: 1, oldValue: 2, thirds: 3, pace: 4 })] });
  t.check("4: only the fields nothing reads go", same(d.history[0], old("a", 1)), d);
  d = step(5, { history: [old("a", 1, { felt: 1, conc: 2, est: 3 })], play: { relax: 1 }, trials: { boards: [{ est: 1, ms: 2 }] } });
  t.check("5: the feel question and the estimate go, the games stay", same(d, { history: [old("a", 1)], play: {}, trials: { boards: [{ ms: 2 }] } }), d);
  t.check("6: the modes' distances go", same(step(6, { play: { relax: { a: 1 } } }).play, {}));
  d = step(7, { training: [{ r: "left" }, { used: 1 }, { used: 1, uh: 1 }, { solved: true }, {}] });
  t.check("7: a training board gets its result once", same(d.training.map((e) => e.r), ["left", "found", "help", "lost", "left"]), d);
  d = step(8, { history: [old("a", 1, { rfit: "12b", moves: [{ c: 1, v: 2, dt: 9, stuck: 1, quick: 1, away: 1, nrm: 3, pn: 2 }] })] });
  t.check("8: a move keeps what happened and loses what was judged", same(d.history[0].moves, [{ c: 1, v: 2, dt: 9 }]) && d.history[0].rfit === 12, d);
  t.check("the last step is taken too", same(app.read(`dataUpgrade({ history: [{ moves: [{ c: 1, pn: 2 }] }] }, 7)`).history[0].moves, [{ c: 1 }]));
  // at start also the game in progress and the choices on screen
  d = step(2, { start: true, history: [], ui: { must: 5 }, settings: {}, current: { puzzle: { rating: { level: 4 }, startAt: 6 }, meta: { tech: 3, train: { L: 7 } } } });
  t.check("2: the game in progress and the level you had chosen move too, and the daily puzzle is made again", d.current.puzzle.rating.level === 5 && d.current.puzzle.startAt === 7 && d.current.meta.tech === 3 && d.current.meta.train.L === 8 && d.ui.must === 6 && d.caches === true, d);
  d = step(2, { start: true, history: [], ui: { must: "any" }, settings: {}, current: { puzzle: {}, meta: null } });
  t.check("2: what is no level stays as it is", d.ui.must === "any" && !("startAt" in d.current.puzzle), d);
  for (const v of [2, 4, 5, 8]) t.check(v + ": a campaign and trials without boards are no trouble", !!step(v, { history: [null], campaign: {}, trials: {} }));
  const oldest = { history: [old("a", 1, { tech: 4, pv: 1, felt: 2 })] };
  const all = (v) => app.read(`dataUpgrade(${js(oldest)}, ${v})`).history[0];
  t.check("from the first version every step is taken, from this one none", all(1).tech === 5 && !("pv" in all(1)) && !("felt" in all(1)) && same(all(8), oldest.history[0]), [all(1), all(8)]);
  t.check("an empty export goes through every step", same(app.read("dataUpgrade({ history: [] }, 1)"), { history: [] }));

  // ---------- A file that cannot be joined changes nothing
  {
    const all = () => JSON.stringify([...app.storage].sort()),
      was = all(),
      n = app.run("games.length");
    app.run('var mergeWas = DATA_HOOKS.campaign.merge; DATA_HOOKS.campaign.merge = () => { throw new Error("odd"); }');
    const threw = app.run(`(() => { try { dataImport({ app: APP.id, dataV: DATA_V, history: [{ id: "odd1", ms: 5000, end: "2026-01-01", rows: 6, cols: 6, solved: true }], campaign: { log: [] }, trials: {} }); return false; } catch (e) { return true; } })()`);
    t.check("a file that cannot be joined changes nothing", threw && all() === was && app.run("games.length") === n, [threw, all() === was]);
    app.run("DATA_HOOKS.campaign.merge = mergeWas");
  }

  // ---------- An import
  clear([old("a", 1), old("c", 3, { ms: 1 })]);
  let r = bring({ history: [old("c", 3, { ms: 2 }), old("b", 2), old("d", 4), null, { id: "x" }, { ms: 5 }] });
  t.check("the new games come in by date, and what is no game does not", r.added === 2 && same(ids(), ["a", "b", "c", "d"]), [r, ids()]);
  t.check("a game that is here stays as it is", app.run("games[2].ms") === 1);
  r = bring({ history: [old("b", 2), old("d", 4)] });
  t.check("the same import again adds nothing", r.added === 0 && ids().length === 4, r);
  r = bring({ history: [old("b", 2, { stepLog: [[1, 1, 0, 5, 5, 0, 1, 0, 9, 1, 0]] })] });
  t.check("a game here without its details gets them from the export", r.filled === 1 && app.run("games[1].stepLog.length") === 1, r);
  r = bring({ history: [old("b", 2, { stepLog: [[2, 2, 0, 9, 9, 0, 1, 0, 9, 1, 0]] })] });
  t.check("and keeps them from then on", r.filled === 0 && app.run("games[1].stepLog[0][0]") === 1, r);
  r = bring({ dataV: undefined, levelsV: 1, history: [old("e", 5, { tech: 4 })] });
  t.check("an export from before the versions is brought up to date on the way in", app.run("games[4].tech") === 5);
  const camp = (end, k) => ({ passed: { [k]: 1 }, log: [{ L: k, end }] });
  app.run(`store.set("campaign", ${js(camp("2026-03-01", 1))})`);
  bring({ history: [], campaign: camp("2026-02-01", 2) });
  t.check("the campaign used last is kept: here", same(app.read('store.get("campaign").passed'), { 1: 1 }));
  bring({ history: [], campaign: camp("2026-04-01", 3) });
  t.check("... or in the export", same(app.read('store.get("campaign").passed'), { 3: 1 }));
  bring({ history: [] });
  t.check("an export without a campaign leaves yours alone", same(app.read('store.get("campaign").passed'), { 3: 1 }));
  const e = (day, L) => ({ L, end: "2026-0" + day + "-01", r: "found" });
  app.run(`store.set("training", ${js([e(1, 1), e(3, 3)])})`);
  bring({ history: [], training: [e(2, 2), e(3, 3)] });
  t.check("training boards: every one once, by date", same(app.read('store.get("training").map((x) => x.L)'), [1, 2, 3]), app.read('store.get("training")'));

  app.run('store.set("play", { a: { x: 1 } })');
  bring({ history: [], play: { a: { x: 2, y: 2 }, b: { z: 3 } } });
  t.check("what is missing here is filled in, what is here stays", same(app.read('store.get("play")'), { a: { x: 1, y: 2 }, b: { z: 3 } }), app.read('store.get("play")'));
  t.check("only test mode's export says it is a test", !app.read("dataExport()").test && app.read('(() => { DATA_NS = "test."; try { return dataExport(); } finally { DATA_NS = ""; } })()').test === true);
  t.check("an export has the version and the build, and not what stays on the device", same(app.read("Object.keys(dataExport())").slice(0, 5), ["app", "dataV", "build", "exported", "history"]) && !["current", "archive", "statrec", "settings"].some((k) => k in out0()));

  // ---------- There and back: a new device that takes an export has the same
  const out = app.read("dataExport()");
  t.check("an export has every key that travels", app.run("Object.values(DATA_KEYS).filter((x) => x.exp).every((x) => x.exp in dataExport())"));
  const first = app;
  app = page(game);
  await app.until("typeof go === 'function' && view === 'home'");
  bring(out);
  t.check("an export brought into a new device gives the same games, campaign and training", same(app.read("games"), out.history) && same(app.read('store.get("campaign")'), out.campaign) && same(app.read('store.get("training")'), out.training));
  first.errors.push(...app.errors);
  app = first;

  // ---------- At start, on this device's own data
  const at = (dataV, levelsV, keepV, n = 1) => {
    clear(n ? [old("a", 1)] : []);
    for (const [k, v] of Object.entries({ dataV, levelsV, keepV })) app.run(v == null ? `store.del("${k}")` : `store.set("${k}", ${v})`);
    return app.run("dataVersion()");
  };
  const NOW = app.run("DATA_V");
  t.check("which version the data is, by the marks of its time", same([at(5), at(null, 2, 2), at(null, 2), at(null, null, null), at(null, null, null, 0)], [5, 3, 2, 1, NOW]));
  clear([old("a", 1, { tech: 4, pv: 1 })]);
  app.run('store.set("dataV", 1); store.set("trials", { boards: [{ tech: 4 }] }); dataStart()');
  t.check("your own data is moved once, stored and marked", app.run("games[0].tech") === 5 && app.run('store.get("trials").boards[0].tech') === 5 && app.run('store.get("dataV")') === NOW);
  app.run(`store.set("dataV", 1); store.set("daily", { a: 1 }); ui.must = 5; store.set("current", { puzzle: Object.assign(puzzleFromCode(${JSON.stringify(require("./boards.json")[game][0])}), { startAt: 4 }), entries: Array(puzzleFromCode(${JSON.stringify(require("./boards.json")[game][0])}).givens.length).fill(0), notes: Array(puzzleFromCode(${JSON.stringify(require("./boards.json")[game][0])}).givens.length).fill(0), meta: {} }); dataStart()`);
  t.check("with the game in progress and your choices, and today's puzzle is made again", app.run('store.get("current").puzzle.startAt') === 5 && app.run('JSON.parse(localStorage.getItem(keyOf("ui"))).must') === 6 && app.run('store.get("daily", null)') === null);
  app.run("ui.must = 0; games[0].tech = 5");
  app.run("dataStart()");
  t.check("a second start changes nothing", app.run("games[0].tech") === 5);

  // ---------- A full storage: the caches go, never your data
  // while f runs, the first n things written do not fit
  const full = (n, f) => app.run(`(() => { const was = localStorage.setItem; let k = 0; localStorage.setItem = function (...a) { if (k++ < ${n}) throw new Error("full"); return was.apply(localStorage, a); }; try { return ${f}; } finally { localStorage.setItem = was; } })()`);
  app.run('store.set("daily", { a: 1 }); store.set("training", [1])');
  full(1, 'store.set("training", [1, 2])');
  t.check("when it is full a cache makes room", app.run("localStorage.getItem(keyOf('training'))") === "[1,2]" && app.run("localStorage.getItem(keyOf('daily'))") == null);
  const kept = full(1e9, 'store.set("training", [9])');
  t.check("with no room at all it says so, and what was stored stays", kept === false && app.run("localStorage.getItem(keyOf('training'))") === "[1,2]");

  t.check("9: whoever has debug notes keeps the debug tools", step(9, { start: true, settings: {}, history: [old("a", 1, { dbg: [{}] })] }).settings.debug === true && !step(9, { start: true, settings: {}, history: [old("a", 1)] }).settings.debug);

  // ---------- What cannot be saved is said, once; what cannot be read is kept
  app.run("$('toast').textContent = ''; full0 = localStorage.setItem; localStorage.setItem = () => { const e = new Error('no'); e.name = 'QuotaExceededError'; throw e; }; store.set('campaign', { a: 1 }); localStorage.setItem = full0");
  await app.until("$('toast').textContent", 2000);
  t.check("a full storage is said for the campaign too", /storage is full/.test(app.text("#toast")), app.text("#toast"));
  {
    const start = async (data) => {
      const a = page(game, { storage: new Map(Object.entries(data).map(([k, v]) => [game + "." + k, typeof v === "string" ? v : JSON.stringify(v)])) });
      await a.until("typeof go === 'function' && view === 'home' && !REGRADING");
      return a;
    };
    const whole = old("w", 1, { value: 3, np: 3 }),
      cut = old("n", 2, { value: 3, np: 3, moves: [null, { c: 1, v: 1, t: 5, cls: "easy", dt: 5, avail: 1, direct: 1 }], routePending: true });
    let a = await start({ history: [whole, null, cut], dataV: 7 });
    t.check("a damaged game does not stop the app, and the others are there", !a.errors.length && same(a.read("games.map((g) => g.id)"), ["w", "n"]) && a.run("games[1].moves.length") === 1 && !a.run("games[1].routePending"), a.errors);
    a.run("go('stats')");
    await a.until("ST.R && !ST.busy");
    t.check("nor the statistics", a.run("ST.R.n") === 2 && !a.errors.length, [a.errors, a.read("ST.R.n")]);
    a = await start({ history: [whole], archive: "not an archive", campaign: "{broken", dataV: 9 });
    a.run("saveGames(true); store.set('campaign', { passed: {} })");
    const aside = (x, k) => x.storage.get(game + "." + x.run(`asideKey("${k}")`));
    t.check("what cannot be read is put aside, not written over", aside(a, "archive") === "not an archive" && aside(a, "campaign") === "{broken", [...a.storage.keys()]);
    await a.until("!$('sheet').hidden", 2000);
    const said = a.text("#sheetBody");
    t.check("and you are told once, by name, and what it means", /Your older games could not be read/.test(said) && /Your campaign could not be read/.test(said) && /starts again from the beginning/.test(said) && /Storage/.test(said), said);
    a.run("closeSheet(); go('settings'); storageSheet()");
    t.check("the Storage sheet shows it", /could not be read/.test(a.text("#sheetBody")), a.text("#sheetBody"));
    a.tap("#stDamagedDel");
    t.check("deleting it asks first", aside(a, "archive") === "not an archive", a.text("#sheetBody"));
    a.tap("#cOk");
    await a.until(`localStorage.getItem("${game}." + asideKey("archive")) == null`, 2000);
    t.check("and then it is gone", !aside(a, "archive") && !aside(a, "campaign") && !a.errors.length, a.errors);
    a = await start({ history: [whole], dataV: 9 });
    t.check("the next start says nothing more", a.run("$('sheet').hidden"));
    // damaged in a second place later: both are kept
    a = await start({ history: [whole], campaign: "{first", dataV: 9 });
    a.run("campState()");
    a.storage.set(game + ".campaign", "{second");
    a = await start(Object.fromEntries([...a.storage].filter(([k]) => k !== game + ".live").map(([k, v]) => [k.slice(game.length + 1), v])));
    a.run("campState()");
    t.check("a second time is kept beside the first", /first[^]*second/.test(aside(a, "campaign")), aside(a, "campaign"));
    // a game in progress that cannot be opened is no reason to lose it without a word
    a = await start({ history: [whole], current: { v: 9, puzzle: { rows: 5 } }, dataV: 9 });
    await a.until("!$('sheet').hidden", 2000);
    t.check("a game in progress that cannot be opened is put aside too", /game in progress could not be read/.test(a.text("#sheetBody")) && /"rows":5/.test(aside(a, "current") || "") && !a.errors.length, [a.text("#sheetBody"), a.errors]);
    // a storage without room for one more character, as a browser has: a damaged history is never lost, and the app goes on
    {
      const box = new Map([[game + ".history", '[{"id":"' + "x".repeat(400)], [game + ".dataV", "9"], [game + ".live", "x".repeat(8)]]),
        text = box.get(game + ".history"),
        set = box.set.bind(box),
        size = () => [...box].reduce((n, [k, v]) => n + k.length + v.length, 0),
        max = size();
      box.set = (k, v) => {
        const was = box.get(k);
        set(k, v);
        if (size() <= max) return box;
        was === undefined ? box.delete(k) : set(k, was);
        throw Object.assign(new Error("full"), { name: "QuotaExceededError" });
      };
      const x = page(game, { storage: box });
      await x.until("typeof go === 'function' && view === 'home'");
      x.run("saveGames(); saveGames(true)");
      t.check("a damaged history is kept in a full storage, and the app starts", !x.errors.length && aside(x, "history") === text, [x.errors, [...box.keys()]]);
    }
    a = await start({ history: [whole], dataV: 9 });
    // what did not fit is saved again once there is room
    a.run("full0 = localStorage.setItem; localStorage.setItem = () => { throw Object.assign(new Error('no'), { name: 'QuotaExceededError' }); }; store.set('campaign', { passed: { 1: 'x' } }); localStorage.setItem = full0; store.set('training', [])");
    t.check("what did not fit is saved again once there is room", /"1":"x"/.test(a.storage.get(game + ".campaign") || ""), a.storage.get(game + ".campaign"));
    // an analysis that fails: the game is finished without its route, and nothing waits for it
    {
      const x = page(game);
      await x.until("typeof go === 'function' && view === 'home'");
      x.run(`importCode(${JSON.stringify(require("./boards.json")[game][1])})`);
      await x.until("view === 'game' && !solved && meta.moves.length === 0");
      x.run("rateMoves = () => { throw new Error('no'); }; P.solution.forEach((v, i) => { if (solved || value(i) === v) return; noteMode = false; clockAcc += 3000; selected = i; input(v); })");
      await x.until("games.length && !games[0].routePending && !$('sheet').hidden", 4000);
      await x.until("!/Analysing/.test($('sheetBody').textContent)", 4000);
      t.check("an analysis that fails does not keep the solved page waiting", !/Analysing/.test(x.text("#sheetBody")) && !x.errors.length && !x.run("games.some((g) => g.routePending)"), [x.text("#sheetBody").slice(0, 200), x.errors]);
      t.check("and it says so, without a button to nowhere", /could not be analysed/.test(x.text("#sheetBody")) && !x.all("#routeLine").length && !x.run("routeQ.length"), x.text("#sheetBody"));
      x.run("closeSheet(); go('stats')");
      await x.until("ST.R && !ST.busy");
      t.check("nor the statistics", x.run("ST.R.n") === 1 && !x.errors.length, x.errors);
      x.run("saveGames(); gameSheet(games[0])");
      t.check("its moves are kept", x.run("games[0].raw.length") > 5 && !x.all("#gRoute").length);
      const again = page(game, { storage: x.storage });
      await again.until("typeof go === 'function' && view === 'home'");
      t.check("the same build does not try again", !again.run("routeQ.length") && !again.run("games[0].moves"));
      again.run("games[0].rawTry = 'older'; saveGames()");
      const next = page(game, { storage: x.storage });
      await next.until("games[0].moves && !games[0].raw && !routeQ.length && ST.R && !ST.busy && !saveSoonT");
      t.check("the next one does, and the statistics have it", next.run("!!games[0].route.n && ST.R.n === 1") && /"moves"/.test(x.storage.get(game + ".history")) && !next.errors.length, next.errors);
    }
    // closed right after the last number, before the analysis was done
    const one = page(game),
      B = require("./boards.json")[game][1];
    await one.until("typeof go === 'function' && view === 'home'");
    one.run(`importCode(${JSON.stringify(B)})`);
    await one.until("view === 'game' && !solved && meta.moves.length === 0");
    one.run("startRoute = () => {}; P.solution.forEach((v, i) => { if (solved || value(i) === v) return; noteMode = false; clockAcc += 3000; selected = i; input(v); })");
    await one.until("solved");
    one.run(`closeSheet(); importCode(${JSON.stringify(require("./boards.json")[game][0])})`);
    await one.until("!solved");
    const two = page(game, { storage: one.storage });
    await two.until("games.length && games[0].moves && !games[0].routePending");
    await two.until("ST.R && !ST.busy");
    t.check("(another puzzle on the board by then is no hindrance)", !two.errors.length);
    t.check("a game closed before its analysis gets it at the next start", two.run("!!(games[0].moves && games[0].route && (games[0].seal || !smFitted()))") && two.run("ST.R.n") === 1, two.read("Object.keys(games[0])"));
  }

  // ---------- A campaign or a trial board closed before its analysis gets it at the next start too
  {
    const B = require("./boards.json")[game][1],
      one = page(game);
    await one.until("typeof go === 'function' && view === 'home'");
    one.run(`startRoute = () => {}; importCode(${JSON.stringify(B)})`);
    await one.until("!solved && meta.moves.length === 0");
    one.run("P.solution.forEach((v, i) => { if (solved || value(i) === v) return; clockAcc += 3000; selected = i; input(v); })");
    await one.until("solved");
    one.run(`{ const g = games[0], c = campState(), t = trialState(), L = campStep(c);
      c.boards.push(Object.assign({}, g, { id: "c", camp: { L, board: 0 } })); campSave(c);
      t.boards.push(Object.assign({}, g, { id: "t", trial: { fl: "soft", lim: 9 } })); trialSave(t); }`);
    const two = page(game, { storage: one.storage });
    await two.until("games[0].moves && campState().boards[0].moves && trialState().boards[0].moves && !routeQ.length");
    const has = (k) => ((b) => !!b.moves && !b.raw && !b.routePending)(JSON.parse(one.storage.get(game + "." + k)).boards[0]);
    t.check("a campaign board and a trial board closed before their analysis get it at the next start", has("campaign") && has("trials") && !two.errors.length, two.errors);
  }

  // ---------- Two copies of the app open at once, on the same storage: only one is live (data.js)
  {
    const box = new Map();
    let seed = 1; // (a copy's mark is random)
    const open = async (hidden) => {
        const x = page(game, { storage: box, hidden, seed: ++seed });
        await x.until("typeof go === 'function' && view === 'home'");
        return x;
      },
      BOARD = require("./boards.json")[game][1],
      cur = () => JSON.parse(box.get(game + ".current")).entries.filter(Boolean).length,
      put = (x, n) => x.run(`{ let k = ${n}; P.solution.forEach((v, i) => { if (k && !value(i)) k--, (noteMode = false), (selected = i), input(v); }); saveCurrent(); }`);
    const one = await open();
    one.run(`importCode(${JSON.stringify(BOARD)})`);
    await one.until("view === 'game' && !solved");
    put(one, 3);
    t.check("a copy alone saves as always", cur() === 3 && !one.reloads);
    const two = await open();
    t.check("the one opened last has the game as it was left", two.run("entries.filter(Boolean).length") === 3);
    two.run("go('game')");
    put(two, 3);
    put(one, 1);
    one.run("campSave(campState()); saveGames(true); saveSettings(); store.del('current'); wipeKeys(''); store.setText('archive', 'x'); dataReset()");
    t.check("the older one writes nothing any more, whatever it does", cur() === 6 && !box.has(game + ".archive") && !box.has(game + ".campaign"), [...box.keys()]);
    t.check("it is covered, and its clock stands", /another window/i.test(one.text("#otherCover") || "") && one.run("clockSince") === null, one.text("#otherCover"));
    const before = one.reloads;
    one.tap("#otherCover");
    t.check("a tap opens it again from what is saved", one.reloads === before + 1);
    const three = await open(); // (the page after the reload)
    t.check("with the other one's moves", three.run("entries.filter(Boolean).length") === 6);
    two.run("awake()");
    t.check("a copy you come back to starts again by itself", two.reloads === 1 && three.reloads === 0);
    three.run("awake()");
    t.check("the live one goes on where it was", three.reloads === 0);
    const back = await open(true);
    three.run("go('game')");
    put(three, 1);
    t.check("a copy started out of sight takes nothing over", cur() === 7 && !three.text("#otherCover"));
    back.run("saveCurrent(); document.visibilityState = 'visible'; awake()");
    t.check("until you come to it", back.reloads === 1);
    t.check("no errors in any", ![one, two, three, back].some((x) => x.errors.length), [one, two, three, back].flatMap((x) => x.errors));
    // the storage is turned off: nothing to share, so every copy is live
    const off = page(game, { storage: { has: () => { throw Error("off"); }, set: () => { throw Error("off"); }, delete() {}, keys: () => [], size: 0 } });
    await off.until("typeof go === 'function' && view === 'home'");
    off.run("awake()");
    t.check("without a storage the app is as before", !off.reloads && !off.text("#otherCover") && !off.errors.length, off.errors);
  }
  // ---------- A game in progress that is not whole is put aside, on the board or waiting, and the app opens
  for (const key of ["current", "waits"])
    for (const bad of ['{"puzzle":{},"meta":{},"notes":[1]}', '{"v":9,"puzzle":{},"meta":{}}', '{"v":9,"puzzle":{"rows":2,"cols":2,"region":[0],"givens":[0],"solution":[1]},"meta":{},"entries":[0],"notes":[0]}', "7"]) {
      const x = page(game, { storage: new Map([[game + "." + key, bad], [game + ".dataV", String(NOW)]]) });
      await x.until("typeof go === 'function' && view === 'home'");
      t.check("a game that is not whole is put aside, and the app opens", x.storage.get(game + ".~" + key.slice(1)) === bad && !x.storage.has(game + "." + key) && x.run("$('contCard').hidden") && !x.errors.length, [key, bad, x.errors]);
    }

  // ---------- An older version left open in another window can save its game in the old shape under the new mark
  {
    const box = new Map(),
      one = page(game, { storage: box });
    await one.until("typeof go === 'function' && view === 'home'");
    one.run(`importCode(${JSON.stringify(require("./boards.json")[game][1])})`);
    await one.until("view === 'game' && !solved");
    const c = JSON.parse(box.get(game + ".current")),
      cell = one.run("P.givens.findIndex((g) => !g)"),
      e = c.entries.slice();
    t.check("the game in progress says which version it is of", c.v === one.run("DATA_V"));
    e[cell] = one.run(`P.solution[${cell}]`);
    delete c.v;
    c.entries = e;
    c.notes[cell] = 6;
    c.sup = { c: cell, v: e[cell], t0: 0, u: 1, way: 1, n: 1, base: { entries: c.entries.map(() => 0), notes: c.notes.map(() => 0), auto: null, chain: null } };
    box.set(game + ".current", JSON.stringify(c));
    const two = page(game, { storage: box });
    await two.until("typeof go === 'function' && view === 'home'");
    two.run("go('game'); supEnd('drop')");
    t.check("an old version's Suppose opens and ends", !two.errors.length && two.run("sup") === null && two.run("entries.filter(Boolean).length") === 0, two.errors);
  }

  // ---------- Test mode's copy, a guest's keys, and a reset
  app.run('store.set("training", [1, 2])');
  t.check("test mode is a copy, and wiping it leaves yours", app.run("copyForTest()") === true && app.run(`localStorage.getItem("${game}.test.training")`) === "[1,2]" && (app.run('wipeKeys("test.")'), app.run(`localStorage.getItem("${game}.test.training")`) == null) && app.run(`localStorage.getItem("${game}.training")`) === "[1,2]");
  clear([old("a", 1)]);
  app.run("dataReset()");
  t.check("a reset takes the games and what is made from them, and leaves the campaign and training", app.run("games.length") === 0 && app.run('store.get("statrec", null)') === null && same(app.read('store.get("training")'), [1, 2]) && app.run('!!store.get("campaign", null)'));
  process.exit(t.end(app) ? 0 : 1);
})();
