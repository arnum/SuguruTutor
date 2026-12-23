"use strict";
// Whole games without a browser: every board in boards.json solved with the Hint button, without marks, with Autopencil and
// with marks written by hand in all or some of the cells; then random taps of every kind.
//
//   node tools/test/games.js suguru        (or sudoku; exit code 1 if anything fails)
const page = require("./page"),
  { look, broken, same, holed, report } = require("./look"),
  BOARDS = require("./boards.json");
const game = process.argv[2] || "suguru";

async function start(app, code, marks) {
  app.run(`closeSheet(); hint = null; importCode(${JSON.stringify(code)})`);
  await app.until("view === 'game' && !solved && meta.moves.length === 0");
  if (marks === "auto") app.run("autoToggle(); undoStack = []"); // on from the start: Undo does not take the switch back
  if (marks === "all" || marks === "some") {
    const s = look(app);
    app.run("noteMode = true");
    s.allowed.forEach((a, i) => (marks === "all" || i % 3) && a.forEach((d) => app.run(`selected = ${i}; input(${d})`)));
    app.run("noteMode = false");
  }
  app.run("selected = -1");
}
async function pressHint(app) {
  app.run("setMsg('', ''); $('hintBtn').onclick()");
  await app.until("(hint && hint.data) || (!hint && $('msg').textContent)");
  return app.read("hint && hint.data ? { cell: hint.data.cell, v: hint.data.v, marks: hint.data.marks || null, pictures: hint.data.views.length, title: $('hintTag').textContent } : null");
}

// One game, solved with nothing but the Hint button
async function byHints(app, t, code, marks) {
  await start(app, code, marks);
  for (let step = 0; step < 300 && !app.run("solved"); step++) {
    const a = look(app),
      h = await pressHint(app);
    if (!t.check("a hint comes", !!h, app.run("$('msg').textContent"))) return;
    t.check("the first picture names the technique only when there are no marks on the board", h.title.includes("·") === !a.anyMarks, h.title);
    for (let k = 0; k < h.pictures; k++) {
      const text = app.run("$('hintText').innerHTML + ' | ' + $('hintNext').textContent");
      t.check("no holes in the text", !holed(text), text);
      app.run("$('hintNext').onclick()");
    }
    const b = look(app);
    t.check("the hint closes when it is used", app.run("hint === null"));
    if (h.marks) {
      const said = h.marks.flatMap((m) => a.marks[m.cell].filter((d) => m.mask & (1 << d)).map((d) => [m.cell, d]));
      t.check("a hint on marks has marks to take away", said.length > 0);
      t.check("no right number is taken away", said.every(([i, d]) => a.right[i] !== d));
      t.check("the marks it says are the marks that go", a.marks.every((m, i) => String(m.filter((d) => !said.some(([c, x]) => c === i && x === d))) === String(b.marks[i])));
      t.check("no number comes with them", String(a.entries) === String(b.entries));
    } else t.check("one number is placed, the right one", b.entries.filter((v, i) => v !== a.entries[i]).length === 1 && b.entries[h.cell] === b.right[h.cell]);
    t.check("it counts as one hint", b.hints === a.hints + 1);
    if (!b.solved) broken(app, marks === "auto").forEach((x) => t.check(x, false, { marks, code }));
    if (step % 19 === 18) app.run("undo()");
  }
  if (!t.check("the game is solved", app.run("solved"), code)) return;
  // the route analysis, and the same with new weights: what happened in the game stays as it was
  const one = app.read("analyzeRoute(E, P, meta.moves)"),
    two = app.read(`rateMoves(E, P, ${JSON.stringify(one)})`);
  t.check("the analysis has every number, and each is right", one.length > 0 && one.every((m) => m.cls && m.cls !== "wrong"));
  t.check("rated again, the analysis is the same", same(one, two), code);
}

// Random taps: numbers, marks, Erase, Undo, Suppose and its ends, Start over, hints used or closed, checks
async function byChance(app, t, code, marks, seed) {
  await start(app, code, marks);
  let s = seed;
  const rnd = (n) => (s = (s * 16807) % 2147483647) % n;
  const cells = look(app).givens.map((g, i) => (g ? -1 : i)).filter((i) => i >= 0),
    log = [];
  const cell = () => cells[rnd(cells.length)];
  const number = (i) => (rnd(4) ? app.run(`P.solution[${i}]`) : 1 + rnd(app.run(`regionSize[${i}]`)));
  for (let k = 0; k < 260 && !app.run("solved"); k++) {
    const i = cell(),
      what = rnd(40);
    let act;
    if (what < 9) act = `noteMode = false; selected = ${i}; input(${number(i)}); input(entries[${i}] || 1)`;
    else if (what < 21) act = `noteMode = true; selected = ${i}; input(${1 + rnd(app.run(`regionSize[${i}]`))}); noteMode = false`;
    else if (what < 24) act = `noteMode = false; selected = ${i}; erase()`;
    else if (what < 30) act = "undo()";
    else if (what < 33) act = `noteMode = false; if (!sup && !entries[${i}]) supStart(${i}, ${number(i)})`;
    else if (what < 34) act = "sup && sup.way === 1 && supOther()";
    else if (what < 37) act = `sup && !sup.wait && supEnd(sup.way === 2 && ${rnd(2)} ? "shared" : ${JSON.stringify(["fail", "keep", "keep", "drop"][rnd(4)])})`;
    else if (what < 38) act = ["checkErrors()", "checkErrors()", "restart()", marks === "auto" ? "undo()" : "autoToggle()"][rnd(4)];
    else {
      if (!app.run("sup") && (await pressHint(app))) for (let n = rnd(9); n && app.run("hint"); n--) app.run("$('hintNext').onclick()");
      act = "hint && $('hintClose').onclick()";
    }
    app.run(act);
    log.push(act);
    const b = broken(app, marks === "auto");
    b.forEach((x) => t.check(x, false, { marks, seed, last: log.slice(-3) }));
    if (b.length) return; // what follows only follows from it
  }
  t.check("random taps leave the marks, the numbers and the record in step", true);
}

(async () => {
  const t = report(game + ", whole games"),
    apps = [page(game, { lang: "en" }), page(game, { lang: "da" })];
  for (const app of apps) await app.until("typeof go === 'function' && view === 'home'");
  let n = 0;
  for (const [k, code] of BOARDS[game].entries()) for (const marks of ["none", "auto", k % 2 ? "all" : "some"]) await byHints(apps[n++ % 2], t, code, marks);
  for (let seed = 1; seed <= 12; seed++) await byChance(apps[0], t, BOARDS[game][seed % BOARDS[game].length], seed % 3 ? "auto" : "some", seed * 7919);
  apps[0].errors.push(...apps[1].errors);
  process.exit(t.end(apps[0]) ? 0 : 1);
})();
