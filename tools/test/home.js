"use strict";
// The home screen: the daily puzzle's card before, during and after it, the game to go on with, what each row opens and
// when it is there, and guest and test mode from the first tap until your own data is back.
//
//   node tools/test/home.js suguru        (or sudoku; exit code 1 if anything fails)
const page = require("./page"),
  { same, holed, report } = require("./look"),
  BOARDS = require("./boards.json");
const game = process.argv[2] || "suguru",
  t = report(game + ", the home screen");
const js = (x) => `JSON.parse(${JSON.stringify(JSON.stringify(x))})`;

(async () => {
  const open = async (storage) => {
    const a = page(game, { storage });
    await a.until("typeof go === 'function' && view === 'home'");
    a.run("var reloads = 0; location.reload = () => reloads++");
    return a;
  };
  const app = await open();
  const say = (key, more = {}, a = app) => a.run(`tr(${JSON.stringify(key)}, ${js(more)})`),
    shown = (id, a = app) => !a.run(`$("${id}").hidden`),
    home = (a = app) => a.run("closeSheet(); go('home')"),
    shut = (a = app) => a.until("$('sheet').hidden"),
    put = (list) => app.run(`games = ${js(list)}; ARCH_N = 0; saveGames(true); statReset()`),
    dayAgo = (n) => app.read(`(() => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ${n}); return { end: d.toISOString(), day: dayKey(d) }; })()`),
    played = (n, o = {}) => Object.assign({ id: "h" + n, rows: 6, cols: 6, empty: 20, solved: true, hints: 0, ms: 65000, value: 3.4, np: 3.4, level: 3 }, dayAgo(n), o),
    KEY = app.run("dayKey(new Date())"),
    load = async (code, more = {}, a = app) => {
      a.run(`closeSheet(); loadPuzzle(puzzleFromCode(${JSON.stringify(code)}), null, ${js(more)}); go("game")`);
      await a.until("view === 'game' && $('sheet').hidden");
    },
    fill = (n, a = app) => a.run(`for (let i = 0, k = 0; k < ${n}; i++) if (!P.givens[i]) (selected = i), input(P.solution[i]), k++`);

  // ---------- A new player
  home();
  t.check("with nothing played there is no game to go on with, no practice, no days in a row", !shown("contCard") && !shown("practiceRow") && !shown("dailySub") && !shown("dailySeal"));
  t.check("the campaign says Start, and someone else can be let in", app.text("#campStat") === say("Start") && shown("guestRow"), app.text("#campStat"));
  t.check("the calendar shows today", app.text("#dailyDay") === String(new Date().getDate()) && app.text("#dailyDow") === ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date().getDay()]);

  // ---------- Which puzzle is the day's
  const spec = (y, m, d, h) => app.read(`dailySpec(new Date(${y}, ${m}, ${d}, ${h}))`),
    month = Array.from({ length: 28 }, (_, i) => spec(2026, 1, i + 1, 9));
  t.check("it is the same all day, and another the next", same(spec(2026, 1, 3, 0), spec(2026, 1, 3, 23)) && new Set(month.map((x) => x.seed)).size === 28);
  t.check("each weekday has its size and level", month.every((x, i) => same([x.rows, x.cols, x.level], [month[i % 7].rows, month[i % 7].cols, month[i % 7].level])));

  // ---------- The daily puzzle's card, through a day
  put([played(1), played(2)]);
  home();
  t.check("the days in a row are told", app.text("#dailySub") === say("Played {n} days in a row", { n: 2 }), app.text("#dailySub"));
  put([played(1)]);
  home();
  t.check("... also a single one", app.text("#dailySub") === say("Played 1 day in a row"), app.text("#dailySub"));
  put([played(3)]);
  home();
  t.check("a day missed ends them", !shown("dailySub"));
  put([]);
  // the day's puzzle as it waits in the store, so none has to be made
  app.run(`store.set("daily", { key: ${JSON.stringify(KEY)}, puzzle: puzzleFromCode(${JSON.stringify(BOARDS[game][1])}) })`);
  app.tap("#dailyCard");
  await app.until("view === 'game'");
  t.check("the card opens the day's puzzle", app.run("meta.daily") === KEY && app.run("P.code") === app.run('store.get("daily").puzzle.code'));
  fill(2);
  app.run("clockAcc = 65000; clockSince = null");
  home();
  t.check("begun, the card says so, with its time", app.text("#dailySub").startsWith(say("In progress")) && app.text("#dailySub").includes("1:05"), app.text("#dailySub"));
  t.check("and it is not on the Continue card too", !shown("contCard"));
  const id = app.run("meta.id");
  app.tap("#dailyCard");
  t.check("the card goes on with it, and asks nothing", app.run("view === 'game' && meta.id") === id && app.run("$('sheet').hidden") && app.run("entries.filter(Boolean).length") === 2);
  app.run("clockAcc = 125000; clockSince = null; P.solution.forEach((v, i) => { if (!solved && !P.givens[i] && !entries[i]) (selected = i), input(v); })");
  await app.until("solved && games.length === 1 && !$('sheet').hidden");
  home();
  await shut();
  t.check("solved, the card has the time and the game's seal, not the arrow", app.text("#dailySub").includes(say("Solved in {time}", { time: app.run("fmt(games[0].ms)") })) && shown("dailySeal") && app.run("$('dailyChev').hasAttribute('hidden')") && app.text("#dailySeal") === "解", app.text("#dailySub")); // (a first game has nothing to be judged by: the plain stamp)
  app.run("games[0].seal = { perf: 4.1, skill: 3.9, focus: 104 }");
  home();
  t.check("... and once there is a seal, its numbers", app.text("#dailySeal").includes(app.run("gr1(4.1)")) && !app.run("$('dailySeal').querySelector('button')"), app.text("#dailySeal"));
  app.tap("#dailyCard");
  t.check("solved, it can be opened again on its page or as a game that says so", app.run("view === 'game'") && app.run("solved || $('msg').textContent === tr(\"You have already solved today's puzzle. This time it counts as a normal game.\")"));
  // on another day, with it unsolved but opened before: a new puzzle, not yesterday's
  app.run(`store.set("daily", { key: "2020-01-01", puzzle: { code: "old" } }); P = null; meta = null; games = []`);
  home();
  t.check("yesterday's puzzle is not today's grade", !/undefined|NaN/.test(app.text("#dailyTitle")) && app.text("#dailyTitle").startsWith(app.run("BAND[dailySpec().level]")), app.text("#dailyTitle"));

  // ---------- The game in progress
  await load(BOARDS[game][2]);
  const empty = app.run("P.givens.filter((v) => !v).length");
  fill(5);
  app.run("clockAcc = 185000; clockSince = null; meta.hints = 1");
  home();
  t.check("Continue has the board's size, the time, how much is filled in, and the hint", shown("contCard") && app.text("#contTitle").includes(app.run('P.cols + "×" + P.rows')) && app.text("#contSub").includes("3:05") && app.text("#contSub").includes(Math.round(500 / empty) + " %") && app.text("#contSub").endsWith(say("1 hint")), [app.text("#contTitle"), app.text("#contSub")]);
  app.run("meta.hints = 3");
  home();
  t.check("... or how many", app.text("#contSub").endsWith(say("{n} hints", { n: 3 })));
  t.check("its picture has every given number and every one of yours", app.all("#contThumb circle").length === 5 && app.all("#contThumb rect").length === 2 + app.run("P.givens.filter(Boolean).length"), app.all("#contThumb circle").length);
  app.tap("#contCard");
  t.check("the card goes on with it", app.run("view") === "game" && app.run("entries.filter(Boolean).length") === 5);
  app.run("solved = true");
  home();
  t.check("a solved game is not to go on with", !shown("contCard"));
  await load(BOARDS[game][2], { train: { L: app.run('TT.code("pairs")'), from: "practice", k: 2, part: true } });
  home();
  t.check("a training board waits under Practice, not here", !shown("contCard") && shown("practiceRow") && app.text("#practiceStat") === app.run("trainWaits()") && app.text("#practiceStat").startsWith(say("Board {k} of {n}", { k: 3, n: 5 })), app.text("#practiceStat"));
  app.run("P = null; meta = null; solved = false");
  put([played(1)]);
  home();
  t.check("Practice names what to practise once you have played", shown("practiceRow") && app.text("#practiceStat") === app.run("practiceName(whatToPractise().L)") && !holed(app.text("#practiceStat")), app.text("#practiceStat"));

  // ---------- The daily puzzle and your own game are under way side by side
  {
    const own = () => app.read("[P && !solved && !meta.daily ? meta.id : null, waiting() && !waiting().meta.daily ? waiting().meta.id : null].find(Boolean) || null"),
      title = () => (app.text("#sheetBody h2") || ""),
      asks = () => !app.run("$('sheet').hidden") && title() === say("You have a game in progress"),
      daily = () => app.run(`store.set("daily", { key: ${JSON.stringify(KEY)}, puzzle: puzzleFromCode(${JSON.stringify(BOARDS[game][1])}) })`);
    put([]);
    daily();
    await load(BOARDS[game][2]);
    fill(4);
    app.run("clockAcc = 100000; clockSince = null");
    const id = app.run("meta.id");
    home();
    app.tap("#dailyCard");
    await app.until("!!(meta && meta.daily)");
    t.check("the daily puzzle starts beside your own game, and asks nothing", app.run("$('sheet').hidden") && app.run("view") === "game" && own() === id && app.run("games.length") === 0);
    fill(3);
    app.run("clockAcc = 50000; clockSince = null; saveCurrent()");
    home();
    t.check("both are on the home screen, each with its time", shown("contCard") && app.text("#contSub").includes("1:40") && app.text("#dailySub").includes("0:50"), [app.text("#contSub"), app.text("#dailySub")]);
    // the app is closed and opened
    const again = await open(app.storage);
    t.check("after a restart too", shown("contCard", again) && again.text("#contSub").includes("1:40") && again.text("#dailySub").includes("0:50") && !again.errors.length, [again.text("#contSub"), again.text("#dailySub")]);
    app.run("liveTake()"); // (this copy goes on)
    app.tap("#contCard");
    t.check("Continue has your own game as it was", app.run("meta.id") === id && app.run("entries.filter(Boolean).length") === 4 && app.run("view") === "game" && app.run("undoStack.length") === 4);
    home();
    t.check("... and the daily puzzle waits", app.text("#dailySub").includes("0:50"));
    app.tap("#dailyCard");
    t.check("which goes on where you were", app.run("!!(meta && meta.daily)") && app.run("entries.filter(Boolean).length") === 3 && own() === id);
    // a new game of your own replaces your own, not the daily
    app.run("closeSheet(); beginGame(() => (window.ran = 1))");
    t.check("a new game asks about your own one", asks() && !app.run("window.ran"));
    t.check("to go on with it is the first choice", app.run("$('cNo').classList.contains('primary')") && app.all("#sheetBody .actions button")[0].id === "cNo");
    app.tap("#cOk");
    await app.until("window.ran");
    app.run(`loadPuzzle(puzzleFromCode(${JSON.stringify(BOARDS[game][0])}), null, {})`);
    t.check("the old one is recorded as left, and the daily puzzle waits", app.read("games.map((g) => [g.id, g.solved])").join() === id + ",false" && app.run("!!waiting().meta.daily"));
    // solved, the daily leaves your own game
    fill(2);
    const mine = app.run("meta.id");
    home();
    app.tap("#dailyCard");
    app.run("P.solution.forEach((v, i) => { if (!solved && !P.givens[i] && !entries[i]) (selected = i), input(v); })");
    await app.until("solved && !$('sheet').hidden && !routeQ.length");
    home();
    await shut();
    t.check("the daily puzzle solved, your own is there to go on with", shown("contCard") && own() === mine);
    app.run("window.ran = 0; beginGame(() => (window.ran = 1))");
    t.check("and a new game asks about it", asks() && !app.run("window.ran"));
    app.tap("#cNo");
    await shut();
    const has = (id) => app.run("meta && !solved && meta.id") === id || app.run("waiting() && waiting().meta.id") === id,
      clean = () => app.run("closeSheet(); store.del('waits'); waitNext = null; P = null; meta = null; solved = false; games = []"),
      begun = async (how) => {
        clean();
        await shut();
        await load(BOARDS[game][2]);
        app.run(how);
        return app.run("meta.id");
      },
      cell = "P.givens.findIndex((g) => !g)";
    // whatever you did on the board, it is under way
    for (const [name, how] of [
      ["marks only", `selected = ${cell}; togglePencil(); input(1); input(2)`],
      ["colours only", `selected = ${cell}; chainToggle(); chainTap(${cell})`],
      ["Autopencil only", "togglePencil(); autoToggle()"],
      ["emptied by Start over, which Undo can bring back", `selected = ${cell}; input(P.solution[${cell}]); restart()`],
      ["nothing done yet", ""],
    ]) {
      const id = await begun(how);
      home();
      app.tap("#dailyCard");
      await app.until("meta.daily");
      t.check("your own game waits beside the daily puzzle: " + name, has(id), app.run("waiting() && waiting().meta.id"));
      app.tap("#gameBack");
      app.tap("#contCard");
      t.check("... and is taken up again: " + name, app.run("meta.id") === id);
      app.run("closeSheet(); window.ran = 0; beginGame(() => (window.ran = 1))");
      t.check("a new one asks when something was done: " + name, app.run("!!window.ran") === (name === "nothing done yet") && asks() === (name !== "nothing done yet"));
    }
    // the question: nothing happens to a game before the new one is there
    {
      const id = await begun("");
      fill(3);
      home();
      app.tap("#dailyCard");
      await app.until("meta.daily");
      const day = app.run("meta.id");
      app.run("P.solution.forEach((v, i) => { if (!solved && !P.givens[i] && !entries[i]) (selected = i), input(v); })");
      await app.until("solved && !$('sheet').hidden && !routeQ.length");
      app.tap("#sNew");
      t.check("New puzzle on the solved daily asks about your own", asks() && app.run("meta.id") === day);
      app.tap("#sheetBackdrop");
      await shut();
      t.check("closed beside it, all is as it was", app.run("solved && meta.id") === day && has(id) && app.run("games.length") === 1);
      app.tap("#doneNew");
      t.check("so does the finished board", asks());
      app.tap("#cOk");
      app.tap("#busyCancel");
      t.check("the search for the new one given up: your own is still there", has(id) && app.run("games.length") === 1);
      home();
      t.check("... on the home screen too", shown("contCard"));
    }
    // midnight: a game keeps its place
    {
      const id = await begun("");
      fill(3);
      home();
      app.tap("#dailyCard");
      await app.until("meta.daily");
      fill(2);
      app.run('meta.daily = "2020-01-01"; clockAcc = 70000; clockSince = null'); // a Wednesday
      const old = app.run("meta.id");
      home();
      t.check("the day after, both are still there", shown("contCard") && app.text("#dailySub") === say("From {day}: in progress", { day: app.run('dailyDay("2020-01-01")') }) + " · 1:10" && /Wednesday/.test(app.text("#dailySub")), app.text("#dailySub"));
      app.tap("#dailyCard");
      t.check("today's asks about the old one", /from Wednesday is in progress/.test(title()) && has(id) && has(old), title());
      app.tap("#cNo");
      t.check("which can be finished", app.run("meta.id") === old && app.run("view") === "game");
      await shut();
      home();
      app.tap("#dailyCard");
      app.tap("#cOk");
      await app.until("meta.daily && meta.daily !== '2020-01-01'");
      t.check("or left: recorded once, and your own still waits", app.read("games.map((g) => [g.id, g.solved])").join() === old + ",false" && has(id));
    }
    {
      const id = await begun("");
      fill(3);
      app.run('window.specWas = dailySpec; startDaily(); ');
      await app.until("meta.daily");
      app.run('meta.daily = "2020-01-01"; saveCurrent()');
      t.check("a daily puzzle ready just after midnight does not replace your own", has(id));
    }
    // no room in the storage: it keeps both games as they last were
    {
      const id = await begun("");
      fill(3);
      home();
      app.run(`setWas = localStorage.setItem; {
        const size = () => { let n = 0; for (let i = 0; i < localStorage.length; i++) n += localStorage.key(i).length + localStorage.getItem(localStorage.key(i)).length; return n; };
        const cap = size() + 300;
        localStorage.setItem = (k, v) => {
          if (size() - (localStorage.getItem(k) || "").length + String(v).length > cap) throw Object.assign(new Error("full"), { name: "QuotaExceededError" });
          setWas(k, v);
        };
      }`);
      app.tap("#dailyCard");
      await app.until("meta.daily");
      fill(2);
      app.run("saveCurrent()");
      t.check("with no room both are still in hand", has(id));
      const later = await open(new Map(app.storage));
      t.check("... and your own is in the storage", later.run("P && meta.id") === id, later.run("P && meta.id"));
      app.errors.push(...later.errors);
      app.run("localStorage.setItem = setWas");
      app.run("saveCurrent()");
      const after = await open(new Map(app.storage));
      t.check("both, once there is room", after.run("meta.daily && waiting() && waiting().meta.id") === id);
      app.errors.push(...after.errors);
    }
    app.run("ui.mode = 'trial'");
    await begun("");
    fill(2);
    app.run("newSame()");
    app.tap("#cOk");
    await shut();
    t.check("the timed trial asks once", !app.run("$('busy').hidden") || !!app.run("meta.trial"));
    app.run("$('busyCancel').onclick(); ui.mode = 'relax'");
    clean();
    await shut();
  }
  put([played(1)]);

  t.check("New game comes before the daily puzzle", app.run('[...$("v-home").querySelectorAll("button")].map((b) => b.id).filter((x) => x === "homeNew" || x === "dailyCard").join()') === "homeNew,dailyCard");

  // ---------- Where each row leads
  for (const [row, to] of [["homeNew", "new"], ["homeStats", "stats"], ["homeSettings", "settings"], ["homeGuide", "guide"], ["campCard", "camp"], ["practiceRow", "practice"]]) {
    home();
    app.tap("#" + row);
    t.check("each row opens its screen", app.run("view") === to, [row, app.run("view")]);
  }

  // ---------- A puzzle's code
  const enter = (text) => {
    app.run(`go("new"); $("codeInput").value = ${JSON.stringify(text)}`);
    app.run('$("codeForm")').tell("submit", {});
  };
  enter("   ");
  t.check("an empty code does nothing", app.run("view") === "new" && !app.run("P"));
  enter("no code");
  t.check("what is no code is not taken, and stays to be mended", app.run("view") === "new" && !app.run("P") && app.run('$("codeInput").value') === "no code");
  enter(BOARDS[game][1]);
  await app.until("view === 'game'");
  t.check("a code opens its puzzle, and the field is empty again", app.run("P.code") === BOARDS[game][1] && app.run('$("codeInput").value') === "");
  fill(3);
  enter(BOARDS[game][2]);
  t.check("with a game in progress it asks first", app.run("P.code") === BOARDS[game][1] && !!app.run('$("cOk")'));
  app.tap("#cNo");
  t.check("... and No goes back to that game", app.run("view === 'game' && P.code") === BOARDS[game][1] && app.run("entries.filter(Boolean).length") === 3);

  // ---------- The card about the home screen, on an iPhone's browser only
  t.check("elsewhere there is nothing to install", !shown("installCard"));
  app.run("settings.installHidden = false; $('installCard').hidden = false");
  app.tap("#installX");
  t.check("the install card is gone for good once closed", !shown("installCard") && app.run('store.get("settings").installHidden') === true);

  // ---------- Guest mode, from your game to the guest's and back
  await shut();
  const mine = () => JSON.stringify([...app.storage].filter(([k]) => !/\.(guest|test)/.test(k)).sort());
  home();
  app.tap("#guestRow");
  t.check("guest mode asks first", !!app.run('$("cOk")') && app.run("reloads") === 0);
  app.tap("#cNo");
  await shut();
  t.check("... and No starts nothing", app.run("reloads") === 0 && !app.run('store.get("guest", null)'));
  app.tap("#guestRow");
  app.tap("#cOk");
  t.check("Yes keeps your game and starts again", app.run("reloads") === 1 && app.run('store.get("guest").on') === true && app.run('store.get("current").entries.filter(Boolean).length') === 3);
  app.run("ui.mode = 'manual'; saveUi()");
  const before = mine();
  let guest = await open(app.storage);
  t.check("the guest meets an empty app, with the band that ends it", guest.run("GUEST && !games.length && !P") && guest.text("#modeBand") === say("Guest mode · tap to end") && !shown("guestRow", guest) && !shown("practiceRow", guest));
  t.check("and starts as a new player: Relax, whatever you had chosen", guest.run("ui.mode") === "relax" && app.run("ui.mode = 'manual', saveUi(), store.get('ui').mode") === "manual");
  guest.run("liveTake(); ui.mode = 'challenge'; saveUi()");
  await load(BOARDS[game][0], {}, guest);
  guest.run("P.solution.forEach((v, i) => { if (!solved && !P.givens[i]) (selected = i), input(v); })");
  await guest.until("solved && games.length === 1");
  t.check("what the guest plays leaves your data as it was", mine() === before);
  guest.tap("#modeBand");
  guest.tap("#cOk");
  t.check("the end deletes the guest's games", guest.run("reloads") === 1 && ![...app.storage.keys()].some((k) => /\.guest/.test(k)) && mine() === before, [...app.storage.keys()]);
  const back = await open(app.storage);
  t.check("and your own game and record are back", back.run("P && P.code") === BOARDS[game][1] && back.run("entries.filter(Boolean).length") === 3 && back.run("games.length") === 1 && shown("contCard", back) && !back.run('$("modeBand")'));
  // left lying: over the limit it ends by itself, within it it does not
  for (const [min, on] of [[29, true], [31, false]]) {
    back.run(`store.set("guest", { on: true, last: Date.now() - ${min} * 60000 })`);
    const later = await open(app.storage);
    t.check("a guest away for more than half an hour is gone", later.run("GUEST") === on && later.run("games.length") === (on ? 0 : 1), min);
    app.errors.push(...later.errors);
    app.run('wipeKeys("guest."); store.del("guest")');
  }

  // ---------- Test mode: the same, on a copy
  const asked = (a, code) => (a.run("closeSheet()"), a.run(code), a.tap("#cOk"));
  const own = mine();
  asked(back, "startTest()");
  const test = await open(app.storage);
  t.check("test mode has a copy of your games and your game in progress", back.run("reloads") === 1 && !!test.run("TEST") && test.run("games.length") === 1 && test.run("P.code") === BOARDS[game][1] && test.text("#modeBand") === say("Test mode · tap to end") && !shown("guestRow", test));
  test.run("P.solution.forEach((v, i) => { if (!solved && !P.givens[i] && !entries[i]) (selected = i), input(v); })");
  await test.until("solved && games.length === 2");
  test.run("closeSheet(); endTest()");
  t.check("without new notes the end does not speak of them", !test.text("#sheetBody").includes(say("There are new debug notes: copy them first (Settings, Debug notes), or they are deleted too.")));
  test.run('closeSheet(); games[1].dbg = [{ text: "x" }]; endTest()');
  t.check("a new debug note is mentioned before it goes", test.text("#sheetBody").includes(say("There are new debug notes: copy them first (Settings, Debug notes), or they are deleted too.")), test.text("#sheetBody"));
  test.tap("#cOk");
  t.check("the end deletes the copy, and yours was never touched", test.run("reloads") === 1 && ![...app.storage.keys()].some((k) => /\.test/.test(k)) && mine() === own);
  // no room for a copy: said, and nothing begun
  const full = await open(new Map(app.storage));
  full.run("copyForTest = () => false");
  asked(full, "startTest()");
  t.check("without room for a copy it does not start", full.run("reloads") === 0 && !full.run('store.get("test", null)') && full.text("#toast") === say("There is not enough storage for a copy of your data."));

  for (const a of [guest, back, test, full]) app.errors.push(...a.errors);
  process.exit(t.end(app) ? 0 : 1);
})();
