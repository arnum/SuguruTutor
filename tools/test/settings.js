"use strict";
// Settings: every switch and choice does what it says, on the board and the next time the app opens; and your data: export,
// import, storage and reset, tapped through as you would.
//
//   node tools/test/settings.js suguru        (or sudoku; exit code 1 if anything fails)
const page = require("./page"),
  { look, same, holed, report } = require("./look"),
  BOARDS = require("./boards.json");
const game = process.argv[2] || "suguru",
  t = report(game + ", the settings");
const js = (x) => `JSON.parse(${JSON.stringify(JSON.stringify(x))})`;

(async () => {
  const app = page(game),
    say = (key, more = {}) => app.run(`tr(${JSON.stringify(key)}, ${js(more)})`),
    kept = (k) => app.read(`(store.get("settings", {}) || {})[${JSON.stringify(k)}]`),
    open = () => app.run("closeSheet(); go('settings')"),
    shut = () => app.until("$('sheet').hidden"),
    said = () => app.text("#toast"),
    pressed = (seg) => app.all(`#${seg} button`).filter((b) => b.getAttribute("aria-pressed") === "true");
  await app.until("typeof go === 'function' && view === 'home'");
  app.run("var reloads = 0, copied = []; location.reload = () => reloads++; navigator.clipboard.writeText = async (x) => void copied.push(x)");
  app.run(`importCode(${JSON.stringify(BOARDS[game][1])})`);
  await app.until("view === 'game'");

  // ---------- The switches: on is off and off is on, kept, and shown so when you come back
  open();
  const keys = app.all("#setBody .switch").map((b) => b.dataset.key);
  t.check("there are switches, each named", keys.length >= 7 && new Set(keys).size === keys.length && app.all("#setBody .switch").every((b) => b.getAttribute("aria-label")), keys);
  for (const k of keys) {
    const sw = `#setBody .switch[data-key="${k}"]`,
      state = () => app.all(sw)[0].getAttribute("aria-checked"),
      was = state();
    app.tap(sw);
    const now = state();
    open();
    t.check("a switch turns, is kept, and is shown turned", now !== was && String(kept(k)) === now && state() === now, [k, was, now, kept(k)]);
    app.tap(sw);
    t.check("and turns back", state() === was && String(kept(k)) === was, k);
  }
  // what they do on the board
  const on = (k, v) => {
    open();
    if (app.run(`!!settings.${k}`) !== v) app.tap(`#setBody .switch[data-key="${k}"]`);
    app.run("go('game')");
  };
  const picture = () => app.run("svg.innerHTML");
  const cell = app.run("P.givens.findIndex(Boolean)");
  for (const k of ["same", "peers", "regionTint"]) {
    const [without, withIt] = [false, true].map((v) => (on(k, v), app.run(`selected = ${cell}; renderAll()`), picture()));
    t.check("a highlight is on the board when it is on, and only then", without !== withIt, k);
  }
  on("timer", false);
  t.check("without the timer there is no time over the board", app.run("$('timer').hidden || !$('timer').textContent.trim() || $('timer').classList.contains('off')"), app.text("#timer"));
  on("timer", true);
  t.check("with it there is", !app.run("$('timer').hidden") && /\d:\d\d/.test(app.text("#timer")), app.text("#timer"));
  const s = look(app),
    free = s.number.findIndex((v, i) => !v && s.size[i] >= 3),
    [a, b] = [1, 2, 3].filter((d) => d !== s.right[free]);
  app.run(`go('game'); selected = ${free}; noteMode = false`);
  app.key(String(a));
  app.key(String(b));
  t.check("another number in a cell takes the place of the first: Undo has it", look(app).number[free] === b && (app.run("undo()"), look(app).number[free] === a));
  app.key("0");
  // the pencil's help
  const pair = (() => {
    for (let i = 0; i < s.number.length; i++) for (const j of s.peers[i]) if (!s.number[i] && !s.number[j] && s.size[j] >= s.right[i]) return [i, j, s.right[i]];
  })();
  for (const help of [false, true]) {
    on("penHelp", help);
    app.run(`notes[${pair[1]}] = 1 << ${pair[2]}; entries[${pair[0]}] = 0; selected = ${pair[0]}; noteMode = false`);
    app.key(String(pair[2]));
    t.check("a number placed takes its marks around it with the pencil's help only", look(app).marks[pair[1]].includes(pair[2]) === !help, [help, look(app).marks[pair[1]]]);
    app.key("0");
  }
  app.run("notes = notes.map(() => 0); noteMode = false");

  // ---------- The choices of several
  const choose = (seg, at, v) => (open(), app.tap(`#${seg} button[data-${at}="${v}"]`));
  for (const [v, want] of [["dark", "dark"], ["light", "light"], ["system", null]]) {
    choose("themeSeg", "t", v);
    t.check("the theme is worn at once, and kept", app.run('document.documentElement.getAttribute("data-theme")') === want && kept("theme") === v && same(pressed("themeSeg").map((x) => x.dataset.t), [v]), [v, kept("theme")]);
  }
  const grade = {};
  for (const v of ["uden", "med"]) {
    choose("penSeg", "p", v);
    t.check("one way to be graded is chosen", kept("pencil") === v && same(pressed("penSeg").map((x) => x.dataset.p), [v]));
    app.run("go('game')");
    grade[v] = app.run("dec(shownGrade(P))");
    t.check("... and it is the grade over the board", app.text("#gameTitle").includes(grade[v]), [v, app.text("#gameTitle"), grade[v]]);
  }
  // errors: a number that breaks a rule is shown, or waits until the board is full
  const [i, j] = pair,
    clash = () => {
      app.run(`entries = entries.map(() => 0); selected = ${i}; input(${pair[2]}); selected = ${j}; input(${pair[2]}); selected = -1; renderAll()`);
      return picture();
    },
    looks = {};
  for (const v of ["live", "end"]) {
    choose("errSeg", "e", v);
    t.check("when errors are shown is chosen", kept("liveErrors") === (v === "live") && same(pressed("errSeg").map((x) => x.dataset.e), [v]), kept("liveErrors"));
    app.run("go('game')");
    looks[v] = (clash().match(/var\(--bad\)/g) || []).length;
  }
  t.check("a rule break is shown at once, or not yet", looks.live > 0 && looks.end === 0, looks);
  app.run("entries = entries.map(() => 0); settings.liveErrors = true; saveSettings()");

  // ---------- The language: the page starts again in it, with the game as it was
  open();
  app.tap('#langSeg button[aria-pressed="true"]');
  t.check("the language you have changes nothing", app.run("reloads") === 0);
  app.run(`selected = ${free}; input(${s.right[free]})`);
  app.tap('#langSeg button[data-l="da"]');
  t.check("another starts the app again", app.run("reloads") === 1 && kept("lang") === "da");
  const da = page(game, { storage: app.storage });
  await da.until("typeof go === 'function'");
  da.run("go('settings')");
  t.check("in that language, with your game as it was", da.text("#setBody h3") === "Sprog" && da.run(`entries[${free}]`) === s.right[free] && !holed(da.text("#setBody")), da.text("#setBody h3"));
  t.check("every setting is there in both", da.all("#setBody .switch").length === keys.length);
  app.errors.push(...da.errors);
  app.run("settings.lang = 'system'; saveSettings()");

  // ---------- Export
  const DAY = 864e5,
    gameOf = (n, o = {}) => Object.assign({ id: "g" + n, end: new Date(Date.UTC(2026, 0, 1, 10) + n * DAY).toISOString(), day: new Date(Date.UTC(2026, 0, 1, 10) + n * DAY).toISOString().slice(0, 10), rows: 6, cols: 6, empty: 20, solved: true, hints: 0, ms: 600000 + n, value: 3, np: 3, level: 3, code: BOARDS[game][1] }, o),
    move = { c: 1, v: 1, t: 1000, dt: 1000, direct: 1, avail: 1, cls: "easy" },
    put = (list) => app.run(`games = ${js(list)}; ARCH_N = 0; saveGames(true); statReset()`);
  put([gameOf(1), gameOf(2, { dbg: [{ text: "look" }] })]);
  open();
  t.check("the screen counts your games and the new note", app.text("#dExport").includes(say("{n} games", { n: 2 })) && app.text("#dNotes").includes(say("1 new note")));
  app.tap("#dExport");
  const text = app.run('$("ioText").value'),
    out = JSON.parse(text);
  t.check("the export is your data", out.app === game && same(out.history.map((g) => g.id), ["g1", "g2"]) && app.text("#sheetBody").includes(say("The new debug notes come along and count as copied.")));
  app.tap("#ioCopy");
  await app.until("copied.length");
  t.check("Copy copies all of it, and the notes count as copied", app.run("copied[0]") === text && said() === say("Copied") && app.run("noteCount().fresh") === 0);
  app.run("navigator.clipboard.writeText = async () => { throw Error('no'); }; games[1].dbg.push({ text: 'again' })");
  app.tap("#ioCopy");
  await app.until(`$("toast").textContent !== tr("Copied")`);
  t.check("where copying is not allowed it says how, and the notes stay new", said() === say("Select and copy the text") && app.run("noteCount().fresh") === 1, said());
  app.run("var saved = []; URL.createObjectURL = () => 'blob:x'; const real = document.createElement.bind(document); document.createElement = (n) => { const e = real(n); if (n === 'a') e.click = () => saved.push(e.download); return e; }");
  app.tap("#ioFile");
  t.check("the file has the game's name and the day", new RegExp(`^${game}-statistik-\\d{4}-\\d\\d-\\d\\d\\.json$`).test(app.run("saved[0]")) && app.run("noteCount().fresh") === 0, app.read("saved"));
  app.tap("#ioClose");
  await shut();

  // ---------- Import: what is not an export is turned away, and nothing changes
  const bring = (x) => {
    open();
    app.run("$('toast').textContent = ''");
    app.tap("#dImport");
    app.run(`$("ioText").value = ${JSON.stringify(typeof x === "string" ? x : JSON.stringify(x))}`);
    app.tap("#ioGo");
    return said();
  };
  // from a file, as Save as file makes one
  open();
  app.tap("#dImport");
  app.run(`$("ioPick").files = [{ text: async () => ${JSON.stringify("not json")} }]; $("ioPick").onchange()`);
  await app.until(`$("toast").textContent === tr("The text could not be read")`, 3000);
  t.check("a file is read like the text", said() === say("The text could not be read"), said());
  const all = () => app.read("games.map((g) => g.id)");
  const NAME = app.run("APP.name");
  for (const [x, why] of [
    ["not json", say("The text could not be read")],
    ["null", say("That is not a {name} export", { name: NAME })],
    [Object.assign({}, out, { app: "other" }), say("That is not a {name} export", { name: NAME })],
    [Object.assign({}, out, { history: 3 }), say("That is not a {name} export", { name: NAME })],
    [Object.assign({}, out, { test: true }), say("That export is from test mode, so it is not added to your statistics.")],
    [Object.assign({}, out, { dataV: 999 }), say("That export is from a newer version of the app. Update the app here first.")],
  ]) {
    const got = bring(x);
    t.check("what cannot be imported is turned away, with the reason, and the text stays to be mended", got === why && same(all(), ["g1", "g2"]) && !!app.run('$("ioGo")') && !app.run("$('sheet').hidden"), [got, why]);
  }
  t.check("an export already here adds nothing", bring(out) === say("No new games to import") && all().length === 2, said());
  await shut();
  t.check("the new games are added, and counted", bring(Object.assign({}, out, { history: [gameOf(1), gameOf(3), gameOf(4)] })) === say("{n} games imported", { n: 2 }) && same(all(), ["g1", "g2", "g3", "g4"]) && app.text("#dExport").includes(say("{n} games", { n: 4 })), [said(), all()]);
  await shut();

  // ---------- Storage
  put(Array.from({ length: 60 }, (_, n) => gameOf(n, { moves: [move], mom: 0, why: "" })));
  app.run("settings.keepMoves = 40; saveSettings()");
  open();
  t.check("the row says for how many games the route is kept", app.text("#dStorage").includes(say("route analysis for {n} games", { n: 60 })), app.text("#dStorage"));
  app.tap("#dStorage");
  t.check("the sheet has your choice pressed and no holes", same(pressed("keepSeg").map((x) => x.dataset.k), ["40"]) && !holed(app.text("#sheetBody")), app.text("#sheetBody"));
  const info = () => app.text("#keepInfo"),
    told = {};
  for (const k of [200, 40, 10, 1]) (app.tap(`#keepSeg button[data-k="${k}"]`), (told[k] = info()));
  const cleared = (k) => +(told[k].match(/analysis for (\d+) older/) || [0, 0])[1];
  t.check("the fewer you keep the more it clears", cleared(200) === 0 && cleared(40) > 0 && cleared(10) > cleared(40) && cleared(1) > cleared(10), told);
  t.check("looking clears nothing", app.run("games.filter((g) => g.moves).length") === 60 && kept("keepMoves") === 40);
  app.tap('#keepSeg button[data-k="10"]');
  app.tap("#stTrim");
  await shut();
  const left = app.read("games.map((g) => !!g.moves)");
  t.check("Save and clean up clears as many as it said, never the latest, and keeps every game", left.length === 60 && left.filter((x) => !x).length === cleared(10) && left.slice(-10).every(Boolean) && kept("keepMoves") === 10 && said() === say("Route analysis cleared for {n} games. The statistics are kept.", { n: cleared(10) }), [left.filter((x) => !x).length, cleared(10), said()]);
  app.tap("#dStorage");
  app.tap("#stTrim");
  t.check("a second time there is nothing to clear", said() === say("Saved"), said());
  await shut();
  t.check("sizes are in KB, and MB from a million", app.run("kb(10)") === "1 KB" && app.run("kb(2048)") === "2 KB" && app.run("kb(1024 * 1024 * 2.5)") === "2.5 MB");

  // ---------- Sharing
  open();
  app.run("copied = []; navigator.clipboard.writeText = async (x) => void copied.push(x); location.pathname = '/x/index.html'; renderSettings()");
  app.tap("#dLink");
  await app.until("copied.length");
  t.check("the link is the app's own address, without the page's name", app.run("copied[0]") === "http://test/x/", app.read("copied"));
  app.run("location.protocol = 'file:'; renderSettings()");
  t.check("where there is no address there is no link", !app.run('$("dLink")') && app.text("#setBody").includes(say("The link can only be shared from the page itself, not from the preview in Claude.")));
  app.run("location.protocol = 'http:'; var shared = []; navigator.share = async (x) => void shared.push(x.url); renderSettings()");
  app.tap("#dShare");
  await app.until("shared.length");
  t.check("the phone's own Share gets the same", app.run("shared[0]") === "http://test/x/");

  // ---------- Reset
  app.run('store.set("training", [{ L: 5, r: "found" }]); store.set("campaign", { passed: { 1: "x" } })');
  open();
  app.tap("#dReset");
  t.check("a reset says how many games go", app.text("#sheetBody").includes(say("All {n} saved games will be deleted from this device. This cannot be undone.", { n: 60 })));
  app.tap("#cNo");
  await shut();
  t.check("No deletes nothing", app.run("games.length") === 60 && app.run('store.get("history").length') === 60);
  app.tap("#dReset");
  app.tap("#cOk");
  await shut();
  t.check("Yes deletes them, and your settings stay", app.run("games.length") === 0 && app.read('store.get("history", [])').length === 0 && kept("keepMoves") === 10 && said() === say("Statistics have been reset") && app.text("#dExport").includes(say("{n} games", { n: 0 })), said());
  process.exit(t.end(app) ? 0 : 1);
})();
