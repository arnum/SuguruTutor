"use strict";
// Single behaviours without a browser: what a tap, a hint, Undo, Suppose and Autopencil do to the marks and the record, and
// that a game's analysis keeps what happened when the techniques are rated again.
//
//   node tools/test/cases.js suguru        (or sudoku; exit code 1 if anything fails)
const page = require("./page"),
  { look, broken, same, holed, report } = require("./look"),
  BOARDS = require("./boards.json");
const game = process.argv[2] || "suguru",
  t = report(game + ", single cases"),
  plain = (x) => JSON.parse(JSON.stringify(x));
let app;

// ---------- What a player does
const fresh = async (n = 1) => {
  app.run(`closeSheet(); hint = null; importCode(${JSON.stringify(BOARDS[game][n])}); selected = -1`);
  await app.until("view === 'game' && !solved && meta.moves.length === 0");
};
const place = (i, d) => app.run(`noteMode = false; selected = ${i}; input(${d})`);
const mark = (i, d) => app.run(`noteMode = true; selected = ${i}; input(${d}); noteMode = false`); // writes it, or takes it away
const eraseIn = (i) => app.run(`noteMode = false; selected = ${i}; erase()`);
const undo = () => app.run("undo()");
const autopencil = () => app.run("autoToggle()");
const suppose = (i, d) => app.run(`supStart(${i}, ${d})`);
const end = (how) => app.run(`supEnd(${JSON.stringify(how)})`);
const wait = (s) => app.run(`clockAcc += ${s * 1000}`);
// every number left, in the board's order, so many seconds each
const solveNow = (s = 3) => app.run(`P.solution.forEach((v, i) => { if (solved || value(i) === v) return; noteMode = false; clockAcc += ${s * 1000}; selected = i; input(v); })`);
const said = () => app.run("$('msg').textContent");
const hint = async () => {
  app.run("setMsg('', ''); $('hintBtn').onclick()");
  await app.until("(hint && hint.data) || (!hint && $('msg').textContent)");
  return app.run("!!(hint && hint.data)");
};
const next = () => app.run("$('hintNext').onclick()");
const closeHint = () => app.run("hint && $('hintClose').onclick()");
const useHint = () => app.run("while (hint) $('hintNext').onclick()");
// ---------- What to do it to
const wrongMark = (s, i) => s.marks[i].find((d) => d !== s.right[i]);
const open = (s, k = 0) => s.allowed.map((a, i) => (a.length > 1 ? i : -1)).filter((i) => i >= 0)[k];
const wrongNumber = (s, i) => (s.right[i] === 1 ? 2 : 1);
const taken = (s, i, d) => s.taken.some(([c, x]) => c === i && x === d);
const inStep = (what, always) => t.check(what + ": the marks and the record agree", !broken(app, always).length, broken(app, always));

const CASES = {
  async "a mark taken away, put back and undone"() {
    await fresh();
    autopencil();
    let s = look(app);
    const i = open(s),
      d = wrongMark(s, i);
    mark(i, d);
    t.check("a mark you take away is on the record", taken(look(app), i, d));
    undo();
    t.check("Undo puts it back, on the board and on the record", !taken(look(app), i, d) && look(app).marks[i].includes(d));
    mark(i, d);
    mark(i, d);
    t.check("written again it is back", !taken(look(app), i, d));
    undo();
    s = look(app);
    t.check("Undo of that takes it away again, on the record too", taken(s, i, d) && !s.marks[i].includes(d));
    inStep("after undoing", true);
  },
  async "the right number's mark taken away"() {
    await fresh();
    autopencil();
    const s = look(app),
      i = open(s);
    mark(i, s.right[i]);
    const n = look(app).hints;
    t.check("a hint says it first", !(await hint()) && /right number has no mark/.test(said()), said());
    t.check("it counts as one hint, and the cell is chosen", look(app).hints === n + 1 && app.run("selected") === i);
    app.run("checkErrors()");
    t.check("Check for errors says it too", /right number has no mark/.test(said()), said());
    mark(i, s.right[i]);
    t.check("put back, the hint comes", await hint());
  },
  async "marks written by hand"() {
    await fresh();
    const s = look(app),
      i = open(s);
    mark(i, wrongNumber(s, i));
    t.check("a right number you never wrote is not complained about", await hint(), said());
    closeHint();
    mark(i, s.right[i]);
    mark(i, s.right[i]);
    t.check("one you took away is said first", !(await hint()) && /right number has no mark/.test(said()), said());
    eraseIn(i);
    t.check("Erase on a whole cell is not taking marks away", await hint(), said());
    closeHint();
    mark(i, s.right[i]);
    autopencil();
    const b = look(app);
    t.check("Autopencil keeps the marks you had in a cell", String(b.marks[i]) === String([s.right[i]]), b.marks[i]);
    t.check("and fills the other cells", b.marks.every((m, c) => c === i || String(m) === String(b.allowed[c])));
  },
  // a number written in its only two places in a region says where it goes, not that nothing else goes there
  async "a number marked in its two places"() {
    let boards = 0;
    for (let n = 1; n < BOARDS[game].length && boards < 3; n++) {
      await fresh(n);
      // to a place that needs more than a single, where a hint has something to give as its reason
      for (let e; (e = app.read("(() => { const h = tutor.easiest(P.givens.map((g, i) => g || entries[i])); return h && { c: h.cell, v: h.v, steps: h.ends.length }; })()")) && !e.steps; ) place(e.c, e.v);
      if (app.run("solved")) continue;
      const s = look(app),
        region = app.read("P.region"),
        in2 = (r, d) => s.allowed.map((a, i) => i).filter((i) => region[i] === r && s.allowed[i].includes(d)),
        two = [...new Set(region)].flatMap((r) => [1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => [d, in2(r, d)])).filter(([, at]) => at.length === 2);
      if (two.length < 2) continue;
      boards++;
      for (const [d, at] of two.slice(0, 4)) at.forEach((i) => mark(i, d));
      const steps = async () => {
        const texts = [];
        t.check("the hint comes", await hint(), said());
        for (let k = 0; app.run("!!hint") && k < 40; k++) {
          texts.push(app.run("hint.data.views[hint.k].text"));
          if (app.run("hint.k") === app.run("hint.data.views.length - 1")) break;
          next();
        }
        closeHint();
        return texts.join(" | ");
      };
      const by = await steps();
      t.check("the hint does not say that they rule anything out", !/[Yy]our marks/.test(by), by);
      autopencil();
      const auto = await steps();
      t.check("nor with Autopencil switched on after them, and it finds no error", !/[Yy]our marks/.test(auto) && !/right number has no mark/.test(said()), auto + said());
    }
    t.check("boards to try it on", boards === 3, boards);
  },
  async "a cell emptied by hand, then Autopencil"() {
    await fresh();
    const s = look(app),
      i = open(s);
    mark(i, s.allowed[i][0]);
    mark(i, s.allowed[i][0]);
    t.check("the mark is on the record as taken away", taken(look(app), i, s.allowed[i][0]));
    autopencil();
    inStep("Autopencil switched on", true);
  },
  async "Undo and Autopencil's switch"() {
    await fresh();
    const s = look(app),
      i = open(s),
      own = s.allowed[i].slice(0, 2),
      at = (c) => String(look(app).marks[c]),
      on = () => look(app).auto,
      other = s.allowed.findIndex((a, c) => c !== i && a.length > 2);
    own.forEach((d) => mark(i, d));
    mark(other, s.allowed[other][0]);
    const mine = String(look(app).marks);
    autopencil();
    undo();
    t.check("Undo switches it off again, and your own marks are as they were", !on() && String(look(app).marks) === mine, look(app).marks);
    undo();
    undo();
    t.check("Undo goes on through the marks you wrote before it", at(i) === String(own.slice(0, 1)) && !at(other), at(i));
    autopencil();
    const auto = String(look(app).marks);
    autopencil();
    mark(open(s, 3), look(app).marks[open(s, 3)][0]);
    undo();
    undo();
    t.check("Undo of switching it off switches it on", on() && String(look(app).marks) === auto);
  },
  async "Autopencil switched on inside a Suppose"() {
    for (const how of ["drop", "fail"]) {
      await fresh();
      const s = look(app),
        i = s.allowed.findIndex((a) => a.length > 2),
        c = open(s, 6);
      mark(i, s.allowed[i][0]);
      const mine = String(look(app).marks);
      suppose(c, wrongMark({ marks: s.allowed, right: s.right }, c));
      autopencil();
      end(how);
      t.check(how + ": the board is as it was, your marks too", !look(app).auto && String(look(app).marks) === mine, look(app).marks);
    }
  },
  async "a mark under a number"() {
    await fresh();
    const s = look(app);
    app.run("var easy = tutor.easiest(P.givens)");
    const i = app.run("easy.cell"),
      d = app.run("easy.v");
    mark(i, d);
    place(i, d);
    t.check("the marks go when the number comes", !look(app).notes[i]);
    await hint();
    t.check("with no mark to be seen, the hint is the one without marks", app.run("$('hintTag').textContent").includes("·"), app.run("$('hintTag').textContent"));
    closeHint();
    undo();
    t.check("Undo brings the marks back", String(look(app).marks[i]) === String([d]));
    t.check("the board is as it was", String(look(app).entries) === String(s.entries));
  },
  async "the pencil's help, off"() {
    await fresh();
    const s = look(app);
    s.allowed.forEach((a, i) => a.forEach((d) => mark(i, d)));
    app.run("settings.penHelp = false");
    let marks, h;
    for (let k = 0; k < 40; k++) {
      marks = look(app).notes;
      await hint();
      h = app.read("hint && hint.data && !hint.data.marks ? { cell: hint.data.cell, v: hint.data.v } : null");
      useHint();
      if (h) break;
    }
    const b = look(app);
    t.check("a hint's number leaves the marks around it, as your own does", !!h && b.notes.every((m, i) => i === h.cell || m === marks[i]));
    app.run("settings.penHelp = true");
  },
  async "a Suppose and its marks"() {
    for (const auto of [false, true]) {
      const name = auto ? "with Autopencil" : "by hand";
      await fresh();
      const s = look(app),
        i = open(s, 0),
        c = open(s, 6),
        d = s.right[c];
      if (auto) autopencil();
      else s.allowed[c].forEach((x) => mark(c, x));
      const go = () => {
        suppose(i, s.right[i]);
        mark(c, d);
      };
      go();
      t.check(name + ", inside a Suppose nothing is on the record", !look(app).taken.length);
      end("drop");
      t.check(name + ", dropped: the mark is back and nothing is on the record", look(app).marks[c].includes(d) && !look(app).taken.length);
      go();
      end("keep");
      t.check(name + ", kept: the mark is on the record", taken(look(app), c, d));
      t.check(name + ", and it is missed", !(await hint()) && /right number has no mark/.test(said()), said());
      inStep(name + ", kept", auto);
      undo();
      undo();
      t.check(name + ", undone, and the mark in it: it is back, on the record too", look(app).marks[c].includes(d) && !look(app).taken.length);
      inStep(name + ", undone", auto);
    }
  },
  async "a Suppose that fails"() {
    await fresh();
    autopencil();
    const s = look(app),
      i = open(s, 0),
      d = wrongMark(s, i);
    suppose(i, d);
    end("fail");
    const m = look(app).moves;
    t.check("its mark goes, on the record after the Suppose", taken(look(app), i, d) && m[m.length - 2].sp === 1);
    t.check("and it is said", /Its pencil mark is gone/.test(said()), said());
    undo();
    undo();
    t.check("Undo twice, and the mark is there", !app.run("!!sup") && look(app).marks[i].includes(d));
    inStep("a failed Suppose undone", true);
  },
  async "a Suppose that fails on a number the board has ruled out"() {
    await fresh();
    autopencil();
    const s = look(app),
      a = open(s, 0),
      b = s.peers[a].find((j) => !s.number[j] && s.size[j] >= s.right[a]);
    place(a, s.right[a]);
    suppose(b, s.right[a]);
    end("fail");
    eraseIn(a);
    t.check("its mark comes back when the number that ruled it out goes", look(app).marks[b].includes(s.right[a]));
    inStep("a ruled out number failed", true);
  },
  async "both ways, what they share"() {
    await fresh();
    const s = look(app),
      i = open(s, 0),
      c = open(s, 6);
    suppose(i, s.right[i]);
    place(c, s.right[c]);
    app.run("supOther()");
    place(i, wrongNumber(s, i));
    place(c, s.right[c]);
    end("shared");
    const b = look(app);
    t.check("the shared number stays, the assumption goes", b.entries[c] === b.right[c] && !b.entries[i]);
    undo();
    t.check("Undo goes back into the second way", app.run("sup.way === 2") && !!look(app).entries[c] && !!look(app).entries[i]);
  },
  async "Start over"() {
    await fresh();
    autopencil();
    const s = look(app),
      i = open(s),
      d = wrongMark(s, i);
    mark(i, d);
    place(open(s, 3), s.right[open(s, 3)]);
    await hint();
    const was = look(app).taken;
    app.run("restart()");
    t.check("the hint closes", app.run("hint === null && $('hintPanel').hidden"));
    t.check("every mark is back", look(app).marks.every((m, c) => String(m) === String(look(app).allowed[c])));
    inStep("started over", true);
    undo();
    t.check("Undo brings the game back", same(look(app).taken, was) && look(app).entries.some(Boolean));
    inStep("started over and undone", true);
  },
  async "when a hint counts"() {
    await fresh();
    const count = () => [look(app).hints, look(app).moves.filter((m) => m.hint).length].join();
    await hint();
    closeHint();
    t.check("closed at once: not", count() === "0,0", count());
    await hint();
    const h = app.read("[hint.data.cell, hint.data.v]");
    place(...h);
    t.check("a number placed at once, even the hint's: not, and the hint closes", count() === "0,0" && app.run("hint === null"), count());
    await hint();
    app.later();
    t.check("open for three seconds: it does", count() === "1,1", count());
    closeHint();
    await hint();
    next();
    t.check("read on: it does", count() === "2,2", count());
    const m = look(app).moves;
    t.check("on the record it comes after what you had placed", m[m.length - 1].hint && m.findIndex((x) => x.v) < m.length - 1);
    closeHint();
  },
  async "your own number while a hint on marks is open"() {
    await fresh();
    autopencil();
    let tried = 0;
    for (let k = 0; k < 90 && tried < 3 && !app.run("solved"); k++) {
      await hint();
      const marks = app.read("hint && hint.data ? hint.data.marks || null : null"),
        s = look(app);
      // a cell beside the hinted mark whose right number takes that mark away by itself
      const at = marks && marks[0],
        near = at ? s.peers[at.cell].find((j) => !s.number[j] && at.mask & (1 << s.right[j])) : undefined;
      if (near === undefined) {
        useHint();
        continue;
      }
      tried++;
      const n = s.hints;
      place(near, s.right[near]);
      t.check("your own number is not taken for the hint's", look(app).hints === n);
    }
    t.check("such a hint came up", tried > 0);
  },
  async "saved and opened again"() {
    await fresh();
    autopencil();
    const s = look(app),
      i = open(s);
    mark(i, wrongMark(s, i));
    suppose(open(s, 4), s.right[open(s, 4)]);
    mark(open(s, 6), s.right[open(s, 6)]);
    app.run("saveCurrent()");
    const first = app,
      again = page(game, { storage: app.storage });
    await again.until("typeof go === 'function' && !!P");
    const all = (a) => a.read("[entries, notes, autoX, Object.assign({}, sup, { u: 0 }), meta.moves]"); // u: the Undo steps are not saved
    t.check("the board, the Suppose and the record are the same", same(all(first), all(again)));
    app = again;
    end("keep");
    t.check("and the Suppose can be kept, with its marks", taken(look(app), open(s, 6), s.right[open(s, 6)]));
    app = first;
    app.errors.push(...again.errors);
    end("drop");
  },
  async "an artifact reloaded where nothing can be stored"() {
    let copy;
    const first = page(game, { claude: { hot: { snapshot: (f) => (copy = f) } } }),
      was = app;
    await first.until("typeof go === 'function' && view === 'home'");
    app = first;
    await fresh();
    autopencil();
    const s = look(app);
    mark(open(s), wrongMark(s, open(s)));
    app.run(`chainState.col[${open(s, 2)}] = 1`);
    suppose(open(s, 4), s.right[open(s, 4)]);
    const again = page(game, { claude: { hot: { snapshot() {}, data: plain(copy()) } } });
    await again.until("typeof go === 'function' && !!P");
    const all = (a) => a.read("[entries, notes, autoX, chainState, sup && Object.assign({}, sup, { u: 0 }), meta.moves]");
    t.check("the game goes on as it was, with its Suppose, colours and crossings", same(all(first), all(again)), all(again));
    was.errors.push(...first.errors, ...again.errors);
    app = was;
  },
  async "the result of a campaign board and of a timed trial"() {
    await fresh(0);
    app.run("P.solution.forEach((v, i) => { if (!P.givens[i]) { clockAcc += 4000; selected = i; input(v); } })");
    await app.until("solved && games.length && !games[games.length - 1].routePending");
    const kinds = { campResult: "camp: { L: TT.SINGLES, board: 1, part: 0 }", trialResult: 'trial: { fl: "soft", T: 3, lim: 60 }, trialOut: "solved", trialT: [3, 3.2]' },
      tap = (id) => app.run(`$("${id}").onclick && ($("${id}").onclick(), true)`);
    for (const [f, o] of Object.entries(kinds)) {
      const show = () => app.run(`${f}(Object.assign({}, games[games.length - 1], { ${o} }))`);
      const on = { sHome: "view === 'home'", [f === "campResult" ? "cPath" : "tView"]: f === "campResult" ? "view === 'camp'" : "view === 'trial'" };
      for (const [id, is] of Object.entries(on)) {
        app.run("go('stats')");
        show();
        t.check(f + ": the button leads where it says", tap(id) && app.run(is), [id, app.run("view")]);
      }
      const before = (show(), app.run("$('sheetBody').innerHTML"));
      tap("sFinal");
      t.check(f + ": See board opens the board", app.run("$('sheetBody').innerHTML") !== before);
      show();
      tap("routeLine");
      await app.until(`$('sheetBody').innerHTML !== ${JSON.stringify(before)}`);
      t.check(f + ": and the route line the route analysis", /route|map/i.test(app.run("$('sheetBody').innerHTML")));
    }
    app.run("closeSheet(); go('home')");
  },
  async "an export from a newer version"() {
    const bring = (v) => {
      app.run(`var out = JSON.parse(JSON.stringify(dataExport())); out.dataV = DATA_V + ${v}; out.history = [{ id: "new" + ${v}, end: "2026-12-01T10:00:00Z", day: "2026-12-01", rows: 6, cols: 6, ms: 60000, solved: true }]`);
      app.run("importData(); $('ioText').value = JSON.stringify(out); $('ioGo').onclick()");
      return app.run(`games.some((g) => g.id === "new" + ${v})`);
    };
    t.check("is not taken in, and it says why", !bring(1) && /newer version/.test(app.run("$('toast').textContent")), app.run("$('toast').textContent"));
    t.check("one from this version is", bring(0));
    app.run("closeSheet(); games = games.filter((g) => g.id !== 'new0'); store.set('dataV', DATA_V + 1); dataStart()");
    t.check("and data stored by a newer version is not marked as older", app.run("store.get('dataV') === DATA_V + 1"));
    app.run("store.set('dataV', DATA_V)");
  },
  async "a game in progress from the last version"() {
    await fresh();
    const s = look(app),
      i = open(s),
      c = open(s, 5);
    const d = app.run(`(() => {
      const n = entries.map(() => 0), e = n.slice();
      e[${i}] = P.solution[${i}]; n[${i}] = 6; n[${c}] = 6;
      const cur = { puzzle: P, entries: e, notes: n, meta: { moves: [], autoOn: 1 }, sup: { c: ${c}, v: 1, t0: 0, way: 1, n: 0, u: 0, base: { entries: e.slice(), notes: n.slice(), chain: { col: {} }, auto: n.map(() => 0) } } };
      return JSON.stringify(dataUpgrade({ start: true, history: [], current: cur, ui: {}, settings: {} }, 7).current); })()`);
    const cur = JSON.parse(d);
    t.check("marks under a number go, the others stay", !cur.notes[i] && cur.notes[c] === 6 && !cur.sup.base.notes[i] && cur.sup.base.notes[c] === 6);
    t.check("Autopencil is still on when its Suppose ends", !!cur.sup.base.autoOn);
    app.run(`{ const cur = ${d}; cur.meta = meta; loadPuzzle(cur.puzzle, cur); supEnd('drop'); }`);
    t.check("and its Suppose can end", look(app).entries[i] === s.right[i] && !look(app).sup);
  },
  // ---------- The analysis
  async "rated again, the game is as it was"() {
    await fresh(2);
    const s = look(app),
      route = [];
    app.run("var known = P.givens.slice()");
    while (route.length < 200) {
      const h = app.read("(() => { const h = tutor.easiest(known); if (!h) return null; known[h.cell] = h.v; return [h.cell, h.v]; })()");
      if (!h) break;
      route.push(h);
    }
    // a game with everything in it: [seconds since the last, event]
    const log = [];
    let now = 0;
    const put = (sec, e) => log.push(Object.assign(e, { t: (now += sec * 1000) }));
    const [a, b, c, d, e, f, g, ...rest] = route.map(([c, v]) => ({ c, v })),
      bad = ({ c }) => ({ c, v: wrongNumber(s, c) });
    put(4, { ...a });
    put(9, bad(b)); // a slip: put right at once
    put(2, { c: b.c, v: 0 });
    put(3, { ...b });
    put(20, bad(d)); // an error that stands, with another one and a right number after it, found by a check
    put(6, bad(e));
    put(5, { ...c });
    put(8, { chk: 1, n: 2 });
    put(3, { c: d.c, v: 0 });
    put(1, { c: e.c, v: 0 });
    put(7, { ...d });
    put(5, { ...e });
    put(2, { c: e.c, v: 0, u: 1 }); // undone, and placed again
    put(4, { ...e });
    put(1, { p: 60000, k: "h" });
    put(9, { ...f });
    put(30, { hint: 1, hc: g.c });
    put(2, { ...g });
    put(4, { x: rest[0].c * 16 + rest[0].v });
    put(1, { x: -(rest[0].c * 16 + rest[0].v) });
    put(1, { x: rest[1].c * 16 + rest[1].v, h: 1 });
    put(3, { sp: 1, c: rest[0].c, v: rest[0].v, t0: now, end: "keep", n: 1 });
    put(0, { ...rest[0], s: 1 });
    put(5, { ...rest[1], h: 1 });
    rest.slice(2).forEach((m, k) => put(3 + ((k * 7) % 40), m));
    const analyse = (l, typ) => app.read(`analyzeRoute(E, P, ${JSON.stringify(l)}, ${JSON.stringify(typ)})`),
      again = (l, typ) => app.read(`rateMoves(E, P, ${JSON.stringify(l)}, ${JSON.stringify(typ)})`);
    const one = analyse(log, null),
      two = again(one, null);
    const sum = (l) => app.read(`routeSummary(${JSON.stringify(l)})`),
      r = sum(one);
    t.check("the game is read right", r.slips === 1 && r.wrong === 1 && r.follow === 1 && r.amid === 1 && r.checks === 1 && r.pauses === 1 && r.sup === 1 && r.hints === 1, r);
    t.check("a number got past with a check is with help", one.some((m) => m.chk) && one.some((m) => m.hint) && one.filter((m) => m.shown).length === 2);
    t.check("a mark taken away and put back are both kept", one.some((m) => m.xs && m.xs.length === 3), one.map((m) => m.xs).filter(Boolean));
    t.check("rated again: the same", same(one, two));
    t.check("and once more", same(two, again(two, null)));
    const steps = (l) => app.read(`smStepLog({ rows: P.rows, cols: P.cols, empty: 0, moves: ${JSON.stringify(l)} })`);
    t.check("the statistics read the same steps", same(steps(one), steps(two)));
    const odd = plain(log);
    odd.splice(5, 0, { zz: 1, t: odd[5].t - 100 });
    t.check("a kind of event it does not know changes nothing", same(analyse(odd, null), one));
    // an older game: its moves without the board before them, and with techniques from other weights
    const old = plain(one).map(({ b, ...m }) => (m.avail ? { ...m, avail: 1, direct: 1, cls: m.cls === "hint" ? "hint" : "easy" } : m)),
      rated = again(old, null);
    t.check("an older game is rated too, and gets no board it never had", rated.every((m) => !m.b) && rated.filter((m, i) => m.avail === one[i].avail).length > 0.9 * rated.length);
    t.check("... and what happened in it stays", ["c", "v", "t", "dt", "fixT", "follow", "amid", "chk", "shown", "slip", "hint", "pzs", "xs", "sps"].every((k) => rated.every((m, i) => same(m[k], old[i][k]))));
  },
  async "a number kept from a Suppose is your own, not help"() {
    await fresh();
    const s = look(app),
      steps = (l) => app.read(`smSteps({ rows: P.rows, cols: P.cols, empty: P.givens.filter((g) => !g).length, hints: 0, moves: ${JSON.stringify(l)} })`);
    place(open(s, 0), s.right[open(s, 0)]);
    wait(60);
    suppose(open(s, 1), s.right[open(s, 1)]);
    end("keep");
    const l = app.read("analyzeRoute(E, P, meta.moves)"),
      k = l.findIndex((m) => m.sup),
      st = steps(l)[k];
    t.check("it is not got past with help, and its search counts as interrupted", k === 1 && !st.miss && !st.marked && st.away, st);
    const hinted = steps(l.map((m, i) => (i === k ? { ...m, sup: undefined } : m)))[k];
    t.check("a hint's number still is", hinted.miss && hinted.marked && !hinted.away, hinted);
    const L = l[k].avail,
      lead = app.run(`modeOutcome({ mode: "learn", modeL: ${JSON.stringify(L)}, rows: P.rows, cols: P.cols, moves: ${JSON.stringify([{ ...l[k], chk: undefined }])} }).lead`);
    t.check("Learn does not count it as missed", !/0 of 1/.test(lead), lead);
  },
  async "a message lasts until the board changes"() {
    await fresh();
    const s = look(app),
      i = open(s, 0);
    place(i, wrongNumber(s, i));
    await hint();
    t.check("Hint says which number to fix", /^Fix /.test(said()), said());
    eraseIn(i);
    t.check("fixed, the message goes", said() === "", said());
    place(i, s.right[i]);
    app.run("restart()");
    t.check("what a change says of itself stays", /Started over/.test(said()), said());
    suppose(i, s.right[i]);
    app.run("supOther()");
    t.check("the other way too", !said() && /^The other way/.test(app.text("#supWhat")), app.text("#supWhat"));
    end("drop");
  },
  async "Check for errors inside a Suppose"() {
    await fresh();
    const s = look(app),
      i = open(s, 0);
    suppose(i, s.right[i]);
    const before = app.read("[entries, meta.hints, meta.checks, meta.moves]");
    app.run("checkErrors()");
    t.check("it asks you to end the Suppose, which stays as it was, and costs nothing", app.run("!!sup") && same(app.read("[entries, meta.hints, meta.checks, meta.moves]"), before) && /^End the Suppose first/.test(said()), said());
    end("drop");
  },
  async "a broken rule is said in words"() {
    const kept = app.read("games");
    app.run("games = []"); // a new player
    await fresh();
    const s = look(app),
      i = s.allowed.findIndex((a, k) => a.length && s.peers[k].some((j) => s.givens[j] && s.givens[j] <= s.size[k])),
      d = s.givens[s.peers[i].find((j) => s.givens[j] && s.givens[j] <= s.size[i])],
      line = () => app.text("#padhint"),
      why = game === "suguru" ? / touch, and both have | both have . in the same region/ : / both have . in the same (box|row|column)/;
    place(i, d);
    t.check("under the numbers, as soon as it is red", why.test(line()) && line().includes(String(d)), line());
    app.run("settings.liveErrors = false; renderPad()");
    t.check("not when errors wait until the board is full", !why.test(line()), line());
    app.run("settings.liveErrors = true");
    await hint();
    t.check("Hint says the rule, not the solution", /^Fix /.test(said()) && why.test(said()) && !/solution/.test(said()), said());
    eraseIn(i);
    place(i, s.right[i]);
    t.check("a right number has no such line", !why.test(line()), line());
    // the rules stand under a new player's board, by the cell in hand, until a puzzle is solved
    await fresh();
    t.check("the rules are under a new player's board", line() === app.run("GAME.rulesFirst(P.maxRegion)") && /1/.test(line()), line());
    app.run("input(1)");
    t.check("a number before a cell says so", said() === "Tap a cell first." && !app.run("$('pad-1').disabled"), said());
    app.run(`select(${i})`);
    t.check("a cell has its own numbers", line().includes(game === "suguru" ? `This region has ${s.size[i]} cells: 1 to ${s.size[i]}` : "1 to 9, but none") && !said(), [line(), said()]);
    app.run(`select(${s.givens.findIndex((g) => g)})`);
    t.check("a given one says it is", line() === "This number is given. Tap an empty cell.", line());
    place(i, s.right[i]);
    app.run("select(-1)");
    t.check("still there after the first number", line() === app.run("GAME.rulesFirst(P.maxRegion)"), line());
    app.run("games = [{ id: 'one', solved: true, end: '2026-01-01', rows: 6, cols: 6, empty: 9, ms: 9 }]; renderPad()");
    t.check("and gone once a puzzle is solved", line() === "Tap a cell.", line());
    app.run("games = []; go('guide')");
    t.check("the guide begins with the rules and a solved board", app.all("#guideBody h3")[0].textContent === "The rules" && app.all("#guideBody .gdrules svg").length === 1 && app.text("#guideBody .gdrules").includes("not even at a corner") === (game === "suguru"), app.text("#guideBody .gdrules"));
    app.run("go('new')");
    t.check("New game has them for the size", /1 to|1–3/.test(app.text("#newRules")), app.text("#newRules"));
    // a full board with a rule broken: said for nothing
    await fresh();
    app.run(`P.solution.forEach((v, k) => { if (!value(k) && k !== ${i}) entries[k] = v; })`);
    place(i, d);
    t.check("a full board says the broken rule, not to pay for a check", why.test(said()) && !/Check for errors/.test(said()), said());
    app.run(`games = ${JSON.stringify(kept)}`);
  },
  async "Undo is off with nothing to undo"() {
    await fresh();
    const s = look(app),
      i = open(s, 0),
      off = () => app.run("$('undoBtn').disabled");
    t.check("on a new board", off() === true);
    place(i, s.right[i]);
    t.check("on after a number", off() === false);
    undo();
    t.check("and off again", off() === true);
    suppose(i, s.right[i]);
    t.check("inside a Suppose Hint can be asked, and says to end it first", app.run("$('hintBtn').disabled") === false && !(await hint()) && /^End the Suppose first/.test(said()), said());
    t.check("inside a Suppose it is on", off() === false);
    end("drop");
  },
  async "Erase with Autopencil says nothing of the cell"() {
    await fresh();
    autopencil();
    const s = look(app),
      i = open(s);
    eraseIn(i);
    t.check("the marks stay away", !look(app).marks[i].length, look(app).marks[i]);
    const h = await hint();
    t.check("and a hint does not take it for ruled out", !/right number has no mark/.test(said()) && !!app.run("hint && hint.data"), said());
    t.check("one mark taken away still counts", (app.run("closeHint()"), undo(), mark(i, s.right[i]), app.read("marksWrong()")).includes(i));
  },
  async "a wrong number erased, and brought back by Undo"() {
    await fresh();
    const s = look(app),
      [i, j, k] = [0, 1, 2].map((n) => open(s, n));
    wait(8);
    place(i, wrongNumber(s, i));
    wait(20);
    eraseIn(i);
    wait(1);
    undo();
    wait(9);
    place(j, s.right[j]);
    wait(5);
    eraseIn(i);
    wait(5);
    place(k, s.right[k]);
    const [bad, during, after] = app.read("analyzeRoute(E, P, meta.moves)");
    t.check("it stands again: a number placed meanwhile is not judged", bad.cls === "wrong" && during.amid === 1, during);
    t.check("it is mended when it goes for good, and the next number is judged", bad.fixT > during.t && !after.amid, [bad, after]);
  },
  async "a stored game that cannot be rated again"() {
    const code = JSON.stringify(BOARDS[game][1]);
    app.run(`games.push({ id: "odd", end: "2026-12-20T10:00:00Z", day: "2026-12-20", ms: 60000, rows: G.rows, cols: G.cols, solved: true, code: ${code}, fit: GW.fit, moves: [{ c: 999, v: 1, t: 1, dt: 1, cls: "easy", avail: 1, direct: 1 }] }); regradeOld()`);
    t.check("does not hold up the others, nor the statistics", (await app.until("!REGRADING", 3000)) && app.run("games.find((g) => g.id === 'odd').rfit === GW.fit"));
    app.run("REGRADING = false; games = games.filter((g) => g.id !== 'odd')");
  },
  async "the app rates its old games again at the start"() {
    app.run("selected = -1");
    await fresh(0);
    const s = look(app),
      i = open(s);
    wait(8);
    place(i, wrongNumber(s, i));
    wait(9);
    app.run("checkErrors()");
    wait(3);
    eraseIn(i);
    for (let k = 0; k < 90 && !app.run("solved"); k++) {
      wait(4);
      const [c, v] = app.read("(() => { const h = tutor.easiest(P.givens.map((g, i) => g || entries[i])); return [h.cell, h.v]; })()");
      place(c, v);
    }
    await app.until("solved && games.length && games[games.length - 1].moves && !games[games.length - 1].routePending");
    const before = app.read("games[games.length - 1].moves");
    t.check("the check is on the record", before.some((m) => m.chk) && before.some((m) => m.shown));
    app.run("closeSheet(); games[games.length - 1].rfit = 1; regradeOld()");
    await app.until("!REGRADING && games[games.length - 1].rfit === GW.fit");
    t.check("nothing that happened is lost", same(app.read("games[games.length - 1].moves"), before));
  },
  async "a game improvised with guesses, and one with errors that were mended"() {
    // wrong(k): how many wrong numbers the k'th cell gets before its right one, each standing for so many seconds
    const play = async (n, wrong, seconds = 9) => {
      await fresh(n);
      app.run("selected = -1");
      for (let k = 0; k < 90 && !app.run("solved"); k++) {
        const [c, v] = app.read("(() => { const h = tutor.easiest(P.givens.map((g, i) => g || entries[i])); return [h.cell, h.v]; })()");
        wait(2);
        for (let j = 0; j < wrong(k); j++) {
          place(c, v === 1 ? 2 : 1);
          wait(seconds);
          eraseIn(c);
        }
        place(c, v);
      }
      await app.until("solved && games.length && games[games.length - 1].moves && !games[games.length - 1].routePending");
      app.run("closeSheet(); showSolved(games[games.length - 1])");
      const text = app.run("$('sheetBody').innerHTML");
      app.run("closeSheet()");
      return text;
    };
    const errors = () => app.read("games[games.length - 1].moves.filter((m) => m.cls === 'wrong' && !m.slip).length");
    const learnt = async () => {
      await app.until("statRec()"); // the last test had it rebuilt
      return app.read("({ sg: (statRec().sg || []).length, tech: statRec().tech, usual: smUsual(games) })");
    };
    const a = await learnt(),
      improvised = await play(0, (k) => (k % 4 === 1 ? 2 : 0));
    t.check("the solved page says it was improvised", /Improvised/.test(improvised), improvised.slice(0, 300));
    t.check("... and it teaches the app nothing about the techniques", same(await learnt(), a));
    t.check("so is one where the tries are quick", /Improvised/.test(await play(0, (k) => (k % 4 === 1 ? 2 : 0), 3)));
    t.check("and they count as wrong numbers", errors() >= 10, errors());
    t.check("single wrong numbers, gone at once, are slips", !/Improvised/.test(await play(0, (k) => (k % 4 === 1 ? 1 : 0), 3)) && errors() === 0, errors());
    t.check("one error that was mended is not improvising", !/Improvised/.test(await play(0, (k) => (k === 6 ? 1 : 0))));
    t.check("nor are errors in many cells, each mended once", !/Improvised/.test(await play(0, (k) => (k % 4 === 1 ? 1 : 0))));
    t.check("nor is one hard cell tried five times", !/Improvised/.test(await play(0, (k) => (k === 6 ? 5 : 0))));
  },
  async "Undo goes back through a Suppose, one change at a time"() {
    await fresh();
    const s = look(app),
      [a, b, c, d, e] = [0, 1, 2, 3, 4].map((n) => open(s, n)),
      board = () => app.read("[entries, notes, autoX, !!meta.autoOn, chainState, sup && { ...sup, t0: 0, n: 0 }, supArmed]"),
      been = [];
    autopencil();
    const step = (f) => (been.push(board()), f());
    step(() => place(a, s.right[a]));
    step(() => suppose(b, wrongNumber(s, b)));
    step(() => place(c, s.right[c]));
    step(() => autopencil());
    step(() => app.run("supOther()"));
    step(() => place(d, s.right[d]));
    step(() => mark(e, look(app).marks[e][0]));
    step(() => app.run("supOther()") || end("keep"));
    step(() => place(e, s.right[e]));
    step(() => app.run("restart()"));
    let bad = null;
    for (let k = been.length - 1; k >= 0; k--) {
      undo();
      if (!bad && !same(board(), been[k])) bad = [k, board(), been[k]];
    }
    t.check("each Undo has the board exactly as it was one change before, in the Suppose and out of it", !bad, bad);
    t.check("down to the start", app.run("undoStack.length") === 1);
    t.check("and the Suppose is on the record, though it is taken back", app.run("meta.sups") >= 1 && !app.errors.length, app.read("meta.moves"));
  },
  async "an end of a Suppose taken back at once"() {
    for (const how of ["drop", "keep", "fail"]) {
      await fresh();
      const s = look(app),
        [b, c] = [open(s, 1), open(s, 2)];
      suppose(b, s.right[b]);
      place(c, s.right[c]);
      const in0 = app.read("[entries, sup, meta.moves, meta.sups || 0]");
      end(how);
      undo();
      t.check(how + ": you are in it again, and the end is not on the record", same(app.read("[entries, sup, meta.moves, meta.sups || 0]"), in0), [app.read("[entries, sup, meta.moves, meta.sups || 0]"), in0]);
      end("keep");
      t.check(how + ": its real end is, once", look(app).moves.filter((m) => m.sp).length === 1 && app.run("meta.sups") === 1, look(app).moves);
    }
    // later the board has been played on: the first use stays on the record, and the numbers are taken back on it
    await fresh();
    const s = look(app),
      [b, c, d] = [open(s, 1), open(s, 2), open(s, 3)];
    suppose(b, s.right[b]);
    place(c, s.right[c]);
    end("keep");
    place(d, s.right[d]);
    undo();
    undo();
    const now = {};
    look(app).moves.forEach((m) => m.c != null && !m.sp && (now[m.c] = m.v));
    t.check("taken back later, the record has the board without its numbers", app.run("!!sup") && Object.values(now).every((v) => !v), look(app).moves);
    end("keep");
    t.check("and the two uses do not overlap in time", ((sp) => sp.length === 2 && sp[1].t0 >= sp[0].t)(look(app).moves.filter((m) => m.sp)), look(app).moves.filter((m) => m.sp));
  },
  async "Undo after the app was closed"() {
    await fresh();
    const s = look(app),
      [a, b, c] = [open(s, 0), open(s, 1), open(s, 2)];
    place(a, s.right[a]);
    suppose(b, s.right[b]);
    place(c, s.right[c]);
    app.run("saveCurrent()");
    app.run("{ const g = JSON.parse(localStorage.getItem(keyOf('current'))); loadPuzzle(g.puzzle, g); }");
    undo();
    t.check("the last number goes", app.run("!!sup") && !app.run(`entries[${c}]`) && !!app.run(`entries[${b}]`));
    undo();
    undo();
    t.check("then the Suppose, and what came before it", !app.run("!!sup") && !look(app).entries.some(Boolean) && app.run("$('undoBtn').disabled"));
    for (let k = 0; k < 301; k++) mark(a, s.right[a]);
    app.run("saveCurrent()");
    t.check("only the last steps are kept with the game", app.run("undoStack.length") === 301 && app.read("JSON.parse(localStorage.getItem(keyOf('current'))).undo.length") === 20);
  },
  async "the menu and the keyboard on a solved board"() {
    await fresh();
    solveNow();
    await app.until("solved && games[games.length - 1].moves && !games[games.length - 1].routePending");
    app.run("closeSheet(); showMenu()");
    const gone = ["mRestart", "mCheck", "mReveal"].filter((id) => app.all("#" + id).length);
    t.check("the menu offers nothing that needs a board to solve", !gone.length, gone);
    t.check("and has no empty group", app.all("#sheetBody .menu").every((m) => m.querySelector("button")));
    app.run("closeSheet(); restart()");
    await app.until("$('sheet').hidden");
    t.check("a solved board cannot be emptied", app.run("solved && entries.every((v, i) => v || P.givens[i])"));
    app.key("n");
    t.check("N does nothing where the pencil is off", !app.run("noteMode"));
    app.run("noteMode = false");
  },
  async "keys that are not for the board"() {
    await fresh();
    await app.until("$('sheet').hidden");
    const s = look(app),
      [i, k] = [open(s), open(s, 1)],
      state = () => app.read("[entries, notes, noteMode, selected]");
    place(i, s.right[i]);
    const was = state();
    for (const mod of ["ctrlKey", "metaKey", "altKey"])
      for (const key of ["0", "1", "2", "n", "Backspace", "ArrowLeft"]) {
        const took = app.key(key, { [mod]: true });
        t.check("a shortcut of the browser leaves the board alone", !took && same(state(), was), [mod, key, took]);
      }
    app.key("z", { ctrlKey: true });
    t.check("Ctrl+Z is still Undo", !app.run(`entries[${i}]`));
    place(i, s.right[i]);
    app.run("chainToggle()");
    app.key("Backspace");
    t.check("with Colours on, Backspace erases nothing, as the Erase button", app.run(`entries[${i}]`) === s.right[i]);
    app.run(`chainOn() && chainToggle(); selected = ${k}; $("busy").hidden = false`);
    app.key(String(s.right[k]));
    t.check("while a puzzle is being made, the keys leave the old board alone", !app.run(`entries[${k}]`));
    app.run('$("busy").hidden = true');
    app.key(String(s.right[k]));
    t.check("and otherwise a number key places it", app.run(`entries[${k}]`) === s.right[k]);
    app.key("Backspace");
    t.check("and Backspace erases it", !app.run(`entries[${k}]`));
  },
  async "a debug note from the menu"() {
    const write = async (text) => {
      app.run("settings.debug = true; closeSheet(); showMenu()");
      app.tap('#sheetBody .notelink[data-area="play"]');
      await app.until("$('noteText')");
      app.run(`$("noteText").value = ${JSON.stringify(text)}`);
      app.tap("#noteSave");
      await app.until("$('mInfo')"); // back in the menu
      app.run("closeSheet()");
    };
    for (const during of [[], ["during"]]) {
      await fresh();
      for (const x of during) await write(x);
      solveNow();
      await app.until("solved && games[games.length - 1].moves && !games[games.length - 1].routePending");
      await write("after");
      const mine = app.read("allNotes().filter((g) => g.id === meta.id)").flatMap((g) => g.notes.map((n) => n.text));
      t.check("is kept with the game, written before or after it is solved", same(mine, [...during, "after"]), mine);
    }
  },
  async "a finished board has its result and the next puzzle"() {
    const kept = app.read("games"),
      mode = app.run("ui.mode"),
      shown = (id) => !app.run(`$("${id}").hidden`);
    await fresh();
    t.check("not while you play", !shown("doneBar"));
    app.run("ui.mode = 'relax'; P.solution.forEach((v, i) => { if (!solved && !P.givens[i]) (selected = i), input(v); })");
    await app.until("solved && !$('sheet').hidden && !routeQ.length");
    app.run("closeSheet()");
    await app.until("$('sheet').hidden");
    t.check("once the sheet is closed", shown("doneBar") && shown("doneNew") && app.text("#doneNew") === "New puzzle · Relax", app.text("#doneNew"));
    app.tap("#doneResult");
    t.check("Result opens it again", !app.run("$('sheet').hidden") && !!app.run("$('sNew')"));
    const id = app.run("meta.id"),
      say = () => app.text("#sheetBody .modelead") || "";
    app.run("ui.mode = 'challenge'; showSolved(games.find((g) => g.id === meta.id))");
    t.check("the next one is told for the mode you have chosen, as the button has it", say().endsWith(app.run("modeNextText()")) && /Challenge$/.test(app.text("#sNew")), [say(), app.text("#sNew"), id]);
    app.run("ui.mode = 'manual'; showSolved(games.find((g) => g.id === meta.id))");
    t.check("and in Manual there is nothing to tell", !say(), say());
    app.run(`closeSheet(); ui.mode = ${JSON.stringify(mode)}; games = ${JSON.stringify(kept)}; saveGames()`);
    await fresh();
    t.check("a new board has none", !shown("doneBar"));
  },
  async "Suppose tells what to do over the numbers"() {
    await fresh();
    app.run("supArm(true)");
    t.check("from the start", !app.run("$('supWhat').hidden") && app.text("#supWhat") === "Suppose: choose an empty cell and the number to try." && !/Suppose/.test(app.text("#padhint")), [app.text("#supWhat"), app.text("#padhint")]);
    app.run("supArm(false)");
    t.check("and not once it is off", app.run("$('supWhat').hidden"));
  },
  async "a record is for a puzzle you have not played before"() {
    const kept = app.read("games");
    app.run("closeSheet(); games = []");
    // plays board 1 in so many seconds a number; what the solved page says about a record
    const play = async (seconds, opts) => {
      app.run(`closeSheet(); importCode(${JSON.stringify(BOARDS[game][1])}, ${JSON.stringify(opts || {})})`);
      await app.until("view === 'game' && !solved && meta.moves.length === 0");
      solveNow(seconds);
      await app.until("solved && games.length && games[games.length - 1].moves && !games[games.length - 1].routePending");
      app.run("closeSheet(); showSolved(games[games.length - 1])");
      return [app.text("#sheetBody .record") || "", app.run("keepWhy(games[games.length - 1])").includes("r")];
    };
    const first = await play(9),
      again = await play(3, { replay: true }),
      better = await play(6),
      slower = await play(8);
    t.check("the first solve is told", /^First solve/.test(first[0]) && !first[1], first);
    t.check("the same puzzle again sets none", !again[0] && !again[1], again);
    t.check("a faster one does, and the replay is not what it has to beat", /^New record/.test(better[0]) && better[1], better);
    t.check("a slower one does not", !slower[0] && !slower[1], slower);
    app.run(`closeSheet(); games = ${JSON.stringify(kept)}; saveGames()`);
  },
};

(async () => {
  app = page(game);
  await app.until("typeof go === 'function' && view === 'home'");
  for (const [name, f] of Object.entries(CASES)) {
    try {
      await f();
    } catch (e) {
      t.check(name, false, String(e.stack).split("\n").slice(0, 3).join(" ~ "));
    }
    app.run("sup && supEnd('drop')");
    t.check("no holes in what is said", !holed(said()), said());
  }
  process.exit(t.end(app) ? 0 : 1);
})();
