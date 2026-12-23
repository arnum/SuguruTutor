"use strict";
// The board's own tools: that every claim in the guide to them is true on its boards, what a tap with Colours on does, and
// what becomes of a debug note.
//
//   node tools/test/tools.js suguru        (or sudoku; exit code 1 if anything fails)
const page = require("./page"),
  { same, holed, report } = require("./look"),
  BOARDS = require("./boards.json");
const game = process.argv[2] || "suguru",
  t = report(game + ", the board's tools");
const js = (x) => `JSON.parse(${JSON.stringify(JSON.stringify(x))})`,
  bits = (m) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => m & (1 << d));

(async () => {
  const app = page(game),
    say = (key, more = {}) => app.run(`tr(${JSON.stringify(key)}, ${js(more)})`);
  await app.until("typeof go === 'function' && view === 'home'");

  // ---------- The guide's boards: what each step says about a number holds on the board's one solution
  const guide = app.read(`toolExamples().map((ex) => {
    const region = tgRegion(ex), start = tgState(ex, -1), geo = E.makeGeometry(ex.rows, ex.cols),
      u = E.createSolver(geo, region).uniqueSolution(start.givens);
    return { id: ex.id, count: u.count, right: Array.from(u.solution || []), region, peers: boardModel(geo, region).peers.map((x) => [...x]), notes: start.notes,
      frames: ex.frames.map((f, k) => Object.assign(tgState(ex, k), { text: f.text, peek: !!f.peek, digit: f.digit || 0, target: (f.target || []).map((n) => tgIdx(ex, n)), strike: Object.entries(f.strike || {}).map(([n, d]) => [tgIdx(ex, n), +d]) })) };
  })`);
  t.check("the guide has the pencil and the colours", ["pencil", "colours"].every((id) => guide.some((g) => g.id === id)), guide.map((g) => g.id));
  for (const g of guide) {
    t.check("a board in the guide has one solution", g.count === 1, g.id);
    g.frames.forEach((f, k) => {
      const at = [g.id, k];
      if (f.peek) t.check("where it ends is only shown first: the next step begins without it", Object.keys(f.col).length > 0 && Object.keys(f.col).some((key) => !g.frames[k + 1].col[key]), at);
      t.check("the numbers placed in it are right", f.values.every((v, i) => !v || v === g.right[i]), at);
      t.check("no marks under a number", f.notes.every((m, i) => !m || !f.values[i]), at);
      t.check("the marks leave the right number", f.notes.every((m, i) => !m || bits(m).includes(g.right[i])), at);
      t.check("no mark for a number the cell can see", f.notes.every((m, i) => bits(m).every((d) => !g.peers[i].some((j) => f.values[j] === d))), [at, f.notes.map((m, i) => bits(m).filter((d) => g.peers[i].some((j) => f.values[j] === d)).map((d) => [i, d]))]);
      t.check("a mark that goes is there to go, and is wrong", f.strike.every(([i, d]) => bits(f.notes[i]).includes(d) && g.right[i] !== d && f.target.includes(i)), at);
      // colours on marks: all the As are the number, or all the Bs; so what goes sees one of each
      const on = Object.entries(f.col).filter(([key]) => +key & 15).map(([key, c]) => ({ i: key >> 4, d: key & 15, c }));
      if (on.length) {
        const is = (c) => on.filter((x) => x.c === c).map((x) => g.right[x.i] === x.d);
        t.check("one colour is right, the other is not", [1, 2].every((c) => new Set(is(c)).size === 1) && is(1)[0] !== is(2)[0], [at, on]);
        t.check("a mark that goes sees both colours", f.strike.every(([i, d]) => [1, 2].every((c) => on.some((x) => x.c === c && x.d === d && g.peers[i].includes(x.i)))), at);
      }
      const cells = Object.keys(f.col).filter((key) => !(key & 15)).map((key) => key >> 4);
      t.check("cells with one colour have the same number", new Set(cells.map((i) => g.right[i])).size <= 1, at);
    });
  }

  // ---------- The guide on the screen: one step at a time
  app.run("openToolGuide('colours')");
  t.check("the guide opens, with Suppose in it too", app.run("view") === "tools" && ["pencil", "colours", "suppose"].every((id) => app.all("#tg-" + id).length === 1));
  t.check("no holes in it", !holed(app.text("#toolsBody")), app.text("#toolsBody").match(/.{0,40}(undefined|NaN|null|\{\w+\}).{0,40}/));
  for (const box of app.all("#toolsBody .mbsteps")) {
    const steps = [...box.querySelectorAll(".mbstep")],
      shown = () => steps.map((s, i) => (s.hidden ? -1 : i)).filter((i) => i >= 0),
      nav = (k, d) => steps[k].querySelector(`[data-mbstep="${d}"]`);
    t.check("an example starts at its first step, with nothing before it", same(shown(), [0]) && nav(0, -1).disabled && !nav(0, 1).disabled, shown());
    for (let k = 1; k < steps.length; k++) {
      nav(k - 1, 1).click();
      t.check("› goes one step on", same(shown(), [k]), [k, shown()]);
    }
    t.check("the last step has nothing after it", nav(steps.length - 1, 1).disabled);
    nav(steps.length - 1, -1).click();
    t.check("‹ goes one back", same(shown(), [steps.length - 2]), shown());
  }

  // ---------- Colours
  const fresh = async (n = 1) => {
    app.run(`closeSheet(); importCode(${JSON.stringify(BOARDS[game][n])})`);
    await app.until("view === 'game' && !solved && meta.moves.length === 0 && $('sheet').hidden");
  };
  await fresh();
  const col = () => app.read("chainState.col"),
    tap = (i) => app.run(`chainTap(${i}, null)`),
    said = () => app.text("#msg"),
    s = app.read("{ givens: P.givens, right: P.solution, size: regionSize, peers: peerSets.map((x) => [...x]) }"),
    empty = s.givens.map((g, i) => (g ? -1 : i)).filter((i) => i >= 0),
    i = empty.find((x) => s.right[x] === 1) ?? empty[0],
    d = s.right[i],
    near = s.peers[i].find((j) => !s.givens[j] && s.size[j] >= d),
    given = s.givens.findIndex((g) => g);
  app.tap("#chainBtn");
  t.check("Colours on: its bar comes, and Erase is off", app.run("chainOn()") && !app.run("$('chainBar').hidden") && app.run("$('eraseBtn').disabled") && app.run("$('chainClear').disabled"));
  app.run(`input(${d})`);
  t.check("a number on the pad is chosen, not placed", app.run("chainD") === d && !app.run("entries.some(Boolean)") && app.all("#pad button.cur").map((b) => +b.textContent).join() === String(d));
  const seen = [1, 2, 3, 4].map(() => (tap(i), col()[i * 16 + d] || 0));
  t.check("taps go A, B, none, and A again", same(seen, [1, 2, 0, 1]), seen);
  t.check("each colour put on is counted, not the one taken off", app.run("meta.col") === 3, app.run("meta.col"));
  t.check("colours are no moves, and no pencil", app.run("meta.moves.length") === 0 && !app.run("meta.pen"));
  app.run("undo()");
  t.check("Undo takes one tap back", !Object.keys(col()).length, col());
  app.run("undo()");
  t.check("... and the one before it", col()[i * 16 + d] === 2, col());
  tap(given);
  t.check("a number on the board has no marks to colour, and the app says so", Object.keys(col()).length === 1 && said() === say("Colours go on marks, or on the cells themselves."), said());
  const small = empty.find((x) => s.size[x] < app.run("P.maxRegion"));
  if (small !== undefined) {
    app.run(`settings.anyDigit = false; chainD = ${app.run("P.maxRegion")}`);
    tap(small);
    t.check("nor can a cell get a number its region does not have", Object.keys(col()).length === 1 && said() === say("This cell cannot be {v}.", { v: app.run("P.maxRegion") }), said());
  }
  app.run(`chainD = ${d}; chainPad(${d})`);
  t.check("the same number again chooses none", app.run("chainD") === 0);
  tap(given);
  t.check("then the colour is the cell's own, on a given one too", col()[given * 16] === 1, col());
  app.tap("#chainClear");
  t.check("Clear takes them all", !Object.keys(col()).length && app.run("$('chainClear').disabled") && said() === say("Colours cleared. Undo brings them back."), said());
  app.run("undo()");
  t.check("and Undo brings them back", Object.keys(col()).length === 2, col());
  // a number placed takes its colour off the cells it touches, with the pencil's help on
  for (const help of [true, false]) {
    await fresh();
    app.run(`settings.penHelp = ${help}; chainToggle(); chainPad(${d}); chainTap(${near}, null); chainPad(${d}); chainTap(${near}, null); chainToggle(); selected = ${i}; input(${d})`);
    const on = app.run("penHelp()");
    t.check("a number placed takes its colour off the marks around it, with the pencil's help on", !!col()[near * 16 + d] === !on, [help, on, col()]);
    t.check("... and leaves the cell's own colour", col()[near * 16] === 1, col());
  }
  app.run(`settings.penHelp = true; selected = ${near}; input(${s.right[near]}); entries[${near}] && erase()`);
  t.check("Erase leaves the cell's own colour too", col()[near * 16] === 1, col());
  app.run("chainToggle(); noteMode = false");
  app.tap("#noteBtn");
  t.check("the pencil and the colours are one or the other", app.run("noteMode") && !app.run("chainOn()"));
  app.tap("#chainBtn");
  t.check("... both ways", !app.run("noteMode") && app.run("chainOn()"));
  app.tap("#chainHelp");
  t.check("the ? opens the guide", app.run("view") === "tools");
  // a tap by its place in the cell: the nearest mark, or the cell itself
  await fresh();
  const at = app.read("notePos(P.maxRegion || 5)"),
    free = app.run("P.maxRegion || 5"),
    mark = (x, y) => app.run(`(() => { const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal; notes[${i}] = 0b110; return chainMarkAt(${i}, { pointerType: "mouse", clientX: r.left + ((${x} + (${i} % G.cols) * 100 - vb.x) / vb.width) * r.width, clientY: r.top + ((${y} + Math.floor(${i} / G.cols) * 100 - vb.y) / vb.height) * r.height }); })()`);
  // the page has no layout: the board is as large as its drawing says, on a screen of its own size
  app.run('{ const [x, y, width, height] = svg.getAttribute("viewBox").split(" ").map(Number); svg.viewBox = { baseVal: { x, y, width, height } }; svg.getBoundingClientRect = () => ({ left: 10, top: 90, width: 370, height: (370 * height) / width }); }');
  t.check("with a mouse the mark under it is meant", mark(...at[1]) === 1 && mark(at[2][0] + 3, at[2][1] - 3) === 2, [mark(...at[1]), at]);
  t.check("a place without a mark is the cell itself", mark(...at[free]) === 0, mark(...at[free]));

  // ---------- Debug notes: written, copied, deleted
  app.run('navigator.clipboard.writeText = async (x) => { window.__copied = x; }');
  const copied = () => JSON.parse(app.run("window.__copied || 'null'"));
  app.run(`games = ${js([1, 2, 3].map((n) => ({ id: "g" + n, end: `2026-12-0${n}T12:00:00.000Z`, day: `2026-12-0${n}`, rows: 6, cols: 6, solved: true, hints: 0, ms: 60000, value: 3, np: 3, lv: [101], code: "C" + n, moves: [{ c: 4, v: 2, t: 900, dt: 900 }] })))}; saveGames()`);
  const write = async (n, text, move) => {
    app.run(`closeSheet(); noteSheet(games[${n - 1}], "route")`);
    app.run(`$("noteText").value = ${JSON.stringify(text)}; $("noteMove").value = ${JSON.stringify(move || "")}`);
    app.tap("#noteSave");
    if (text.trim()) await app.until("$('sheet').hidden");
  };
  await write(1, "  ");
  t.check("an empty note is not saved", app.read("noteCount()").all === 0);
  app.run("closeSheet()");
  await app.until("$('sheet').hidden");
  await write(1, "the <b>board</b> is wrong", "1");
  await write(2, "too hard");
  const note = app.read("games[0].dbg[0]");
  t.check("a note has its text, its place, its move and the build", note.text === "the <b>board</b> is wrong" && note.area === "route" && note.move === 1 && note.build === app.run("APP_BUILD"), note);
  const later = page(game, { storage: app.storage });
  t.check("it is there the next time the app opens", same(later.read("games.map((g) => (g.dbg || []).length)"), [1, 1, 0]), later.read("games.map((g) => g.dbg)"));
  app.run("noteSheet(games[0])");
  t.check("the note is shown as it was written", app.text("#sheetBody .notes li").endsWith("the <b>board</b> is wrong") && !app.all("#sheetBody .notes b").length, app.text("#sheetBody .notes"));
  app.run("closeSheet(); notesSheet()");
  t.check("the settings count them", app.text("#sheetBody").includes(say("{n} new on {g} games, {s} copied before.", { n: 2, g: 2, s: 0 })), app.text("#sheetBody"));
  app.tap("#nNew");
  await app.until("$('sheet').hidden");
  const packet = copied();
  t.check("copied: each game with a note, its board and its moves", packet.kind === "debug-notes" && same(packet.games.map((g) => g.id), ["g1", "g2"]) && packet.games[0].code === "C1" && same(packet.games[0].moves, [[4, 2, 900]]), packet);
  t.check("then none is new", same(app.read("noteCount()"), { all: 2, fresh: 0, sent: 2, gamesNew: 0 }), app.read("noteCount()"));
  await write(3, "a later one");
  app.run("notesSheet()");
  app.tap("#nNew");
  await app.until("$('sheet').hidden");
  t.check("the next copy has only the new one", same(copied().games.map((g) => g.id), ["g3"]), copied().games);
  await write(2, "not copied yet");
  app.run("deleteSentNotes()");
  t.check("deleting the copied ones keeps the new one", same(app.read("games.map((g) => (g.dbg || []).map((n) => n.text))"), [[], ["not copied yet"], []]), app.read("games.map((g) => g.dbg)"));
  // one game's packet, from its sheet
  app.run("settings.debug = false; gameSheet(games[1])");
  t.check("the debug links are there with the debug tools on, not without", !app.all(".notelink").length && (app.run("settings.debug = true; gameSheet(games[1])"), app.all(".notelink").length === 2));
  app.tap("#sheetBody .notelink[data-copy]");
  await app.until("!hasNewNote(games[1])");
  t.check("a game's debug packet has the game, and its notes count as copied", copied().kind === "debug" && copied().game.id === "g2" && copied().game.dbg.length === 1, copied());
  await fresh();
  app.run(`selected = ${i}; input(${d}); showMenu()`);
  app.tap("#sheetBody .notelink[data-copy]");
  t.check("the board in progress has one too", copied().current.code === app.run("P.code") && copied().current.entries[i] === d && copied().current.solved === false, copied());
  process.exit(t.end(app) ? 0 : 1);
})();
