"use strict";
// The screens before and during a game, tapped through: New puzzle, the keyboard, Why this difficulty, and the tries that
// training begins with, done by nothing but what their hints say.
//
//   node tools/test/screens.js suguru        (or sudoku; exit code 1 if anything fails)
const page = require("./page"),
  { look, holed, report } = require("./look"),
  BOARDS = require("./boards.json");
const game = process.argv[2] || "suguru",
  t = report(game + ", the screens around a game");

(async () => {
  const app = page(game),
    say = (key, more = {}) => app.run(`tr(${JSON.stringify(key)}, ${JSON.stringify(more)})`),
    text = () => app.text("#sheetBody") || "";
  await app.until("typeof go === 'function' && view === 'home'");

  // ---------- New puzzle: in each row one choice stands, the one you tapped, and the start button says what you get
  app.run("ui.mode = 'manual'; go('new')");
  const row = (id) => app.all(`#${id} button[aria-pressed]`),
    pressed = (id) => row(id).filter((b) => b.getAttribute("aria-pressed") === "true"),
    start = () => app.text("#startBtn"),
    note = () => app.text("#newNote");
  // taps each choice of a row, by its place: the row is written again at every tap
  const each = (id, then) => {
    for (let k = 0; k < row(id).length; k++) {
      const b = row(id)[k];
      if (b.disabled) continue;
      b.click();
      const now = pressed(id);
      t.check(`New puzzle (${id}): the choice you tap is the one that stands`, now.length === 1 && now[0] === row(id)[k], [k, now.length]);
      t.check("New puzzle: its texts have no holes", !holed(app.text("#v-new")), app.text("#v-new").match(/.{0,40}(undefined|NaN|null|\{\w+\}).{0,40}/));
      if (then) then(row(id)[k], k);
    }
  };
  t.check("New puzzle opens with one choice in each row", ["modes", "sizes", "levels", "musts", "nuances", "kinds"].every((id) => pressed(id).length === 1), ["modes", "sizes", "levels", "musts", "nuances", "kinds"].map((id) => pressed(id).length));
  each("sizes", (size) => {
    const name = size.querySelector("b").textContent;
    each("levels", (level) => {
      const word = level.querySelector("span").textContent;
      t.check("the start button says the size", start().endsWith(name), [name, start()]);
      if (name !== "4×4") {
        const g = +level.dataset.l;
        t.check("the note under it warns of a rare grade, and of the narrow one", note().startsWith(say("Rare. Can take 20 seconds.")) === g >= 8 && note().startsWith(say("A narrow band.")) === (g === 2), [name, g, note()]);
      }
      t.check("and the grade; where the board cannot be that hard, the note says so", start().includes(word) || (name === "4×4" && note().includes("4×4")), [name, word, start(), note()]);
    });
  });
  each("nuances");
  each("kinds");
  const regions = () => pressed("maxsizes")[0].dataset.m;
  row("sizes")[0].click();
  each("maxsizes", () => {
    let m = regions();
    each("sizes", (b) => {
      const [c, r] = b.querySelector("b").textContent.split("×");
      if (c * r > 49 && m === "4") m = "5"; // regions of 4 cells at most only go on boards up to 7×7
      t.check("the largest regions stay as chosen, unless the size does not allow them", regions() === m && !pressed("maxsizes")[0].disabled, [b.textContent, m, regions()]);
    });
    row("sizes")[0].click();
  });
  each("musts", (b, k) => {
    const name = b.querySelector(".t").textContent.toLowerCase();
    if (!k) return t.check("without a technique chosen there is no training to start", !app.all("#startAtSw").length);
    t.check("the note names the technique", note().toLowerCase().includes(name), [name, note()]);
    const sw = app.all("#startAtSw")[0];
    if (!sw) return;
    const plain = start();
    sw.click();
    t.check("the note says where such a board starts", note().includes(say("Starts where {tech} is next.", { tech: name })), [name, note()]);
    t.check("Start where it is next is training, and the start button says so", app.all("#startAtSw")[0].getAttribute("aria-checked") === "true" && start().startsWith(say("Start training")), start());
    app.tap("#startAtSw");
    t.check("and off again it is a game", start() === plain, [plain, start()]);
  });
  each("modes", (b, k) => {
    t.check("a mode chooses for you: only Manual shows the choices", app.run("$('manualOpts').hidden") === k > 0 && app.run("$('modeWhy').hidden") === !k);
    t.check("the start button names the mode, or the trial's flavour", !k || start().split(" · ")[1] === (b.dataset.m === "trial" ? say("Soft") : app.run(`modeName(modePlan(${JSON.stringify(b.dataset.m)}).mode)`)), [b.textContent, start()]);
  });
  // what you chose is there again, also after the app is closed; and it is what you get
  row("modes")[0].click();
  row("musts")[0].click();
  row("sizes")[0].click();
  row("levels")[1].click();
  row("nuances")[0].click();
  row("kinds")[0].click();
  if (row("maxsizes").length) row("maxsizes")[1].click();
  const label = start(),
    again = page(game, { storage: app.storage });
  await again.until("typeof go === 'function' && view === 'home'");
  again.run("go('new')");
  t.check("your choices are kept", again.text("#startBtn") === label, [label, again.text("#startBtn")]);
  app.errors.push(...again.errors);
  app.tap("#startBtn");
  await app.until("view === 'game' && $('busy').hidden && !!P", 30000);
  t.check("Start gives a game of that size, with nothing on it yet", app.read("[P.rows, P.cols]").join() === "4,4" && app.read("entries").every((v) => !v));

  // ---------- The keyboard
  const load = async (n) => {
    app.run(`closeSheet(); importCode(${JSON.stringify(BOARDS[game][n])}); selected = -1`);
    await app.until("view === 'game' && $('sheet').hidden && !meta.moves.length");
    return look(app);
  };
  let s = await load(1);
  const rows = app.run("P.rows"),
    cols = app.run("P.cols"),
    at = () => app.run("selected");
  app.key("ArrowDown");
  t.check("the first arrow chooses the first cell", at() === 0, at());
  const walk = (key, times) => {
    for (let k = 0; k < times; k++) app.key(key);
    return at();
  };
  t.check("the arrows move one cell", walk("ArrowDown", 1) === cols && walk("ArrowRight", 1) === cols + 1 && walk("ArrowUp", 1) === 1 && walk("ArrowLeft", 1) === 0, at());
  t.check("and stop at the edges", walk("ArrowLeft", 2) === 0 && walk("ArrowRight", 20) === cols - 1 && walk("ArrowDown", 20) === rows * cols - 1 && walk("ArrowUp", 20) === cols - 1, at());
  const free = s.number.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0),
    [a, b] = free,
    given = s.givens.findIndex((v) => v),
    choose = (i) => app.run(`selected = ${i}; renderAll()`),
    number = (i) => look(app).number[i],
    most = Math.max(...s.size);
  choose(a);
  t.check("a number key places the number", app.key(String(s.right[a])) && number(a) === s.right[a], number(a));
  for (const key of ["Backspace", "Delete", "0"]) {
    app.key(key);
    t.check(key + " erases it", number(a) === 0);
    app.key(String(s.right[a]));
  }
  app.key("0");
  const large = s.size.findIndex((n, i) => n === most && !s.number[i]);
  choose(large);
  t.check("the highest number there is has a key too", app.key(String(most)) && number(large) === most, number(large));
  app.key("0");
  choose(a);
  app.key(String(s.right[a]));
  t.check("Ctrl+Z takes it back", app.key("z", { ctrlKey: true }) && number(a) === 0);
  t.check("Z alone does nothing", !app.key("z"));
  if (most < 9) t.check("a number no region has is not taken", !app.key(String(most + 1)) && number(a) === 0);
  choose(given);
  app.key("Delete");
  app.key(String((s.givens[given] % most) + 1));
  t.check("a given number stays", number(given) === s.givens[given]);
  choose(b);
  app.key("n");
  app.key(String(s.right[b]));
  t.check("N is the pencil: the key writes a mark", number(b) === 0 && look(app).marks[b].includes(s.right[b]));
  app.key("n");
  const quiet = (what) => t.check("the keys rest " + what, !app.key(String(s.right[b])) && !app.key("Backspace") && number(b) === 0, number(b));
  app.run("showRating()");
  quiet("while a sheet is open");
  app.run("closeSheet()");
  await app.until("$('sheet').hidden");
  app.run("setPause(true)");
  quiet("in a pause");
  app.run("setPause(false)");
  t.check("and in a text field, which gets its own letters", app.run("$('codeInput') || document.querySelector('input')").tell("keydown", { key: String(s.right[b]) }) && number(b) === 0);
  app.run("go('home')");
  quiet("on another screen");

  // ---------- Why this difficulty: said first, and the sum only with the debug tools
  app.run(`closeSheet(); importCode(${JSON.stringify(BOARDS[game][1])})`);
  app.run("showRating()");
  t.check("Why this difficulty: the hardest step in a sentence, no sum", /The hardest step: /.test(app.text("#sheetBody")) && !app.all("#sheetBody .profile dt").length && !holed(app.text("#sheetBody")), app.text("#sheetBody"));
  app.run("settings.debug = true; saveSettings()");
  // ---------- and there the rows add up to what is said, and it is the number over the board
  const num = (x) => +x.replace("−", "-").replace(",", ".").replace("+", "");
  for (const lang of ["en", "da"]) {
    const a = lang === "en" ? app : page(game, { lang, storage: app.storage });
    await a.until("typeof go === 'function'");
    for (let n = 0; n < (lang === "en" ? BOARDS[game].length : 2); n++) {
      const other = {};
      a.run(`closeSheet(); importCode(${JSON.stringify(BOARDS[game][n])})`);
      for (const aid of ["none", "med"]) {
        a.run(`closeSheet(); settings.pencil = "${aid}"; renderAll()`);
        await a.until("view === 'game' && $('sheet').hidden");
        const over = a.text("#gameTitle");
        a.tap("#gameTitle");
        const words = a.text("#sheetBody"),
          total = (a.text("#sheetBody h2").match(/\d+[.,]\d/) || [])[0],
          where = [lang, n, aid];
        t.check("Why this difficulty: its text has no holes", !!total && !holed(words), words.match(/.{0,40}(undefined|NaN|null|\{\w+\}).{0,40}/) || where);
        t.check("it is about the number over the board", over.includes(total), [over, total]);
        // each number in bold is the ones above it added up, as far as rounded numbers can tell
        let up = 0,
          k = 0,
          bold = 0;
        for (const dt of a.all("#sheetBody .profile dt")) {
          const v = num(dt.textContent);
          if (isNaN(v)) continue; // a remark
          if (!dt.querySelector("b")) (up += v), k++;
          else t.check("its rows add up", Math.abs(up - v) <= 0.05 * (k + 1) + 1e-9, [...where, up, v]), bold++;
        }
        t.check("they end at the number itself", bold > 0 && num(a.all("#sheetBody .profile dt").pop().textContent) === num(total), where);
        t.check("the nine marks over it are filled up to the grade", a.all("#sheetBody .decbar i").length === 9 && a.all("#sheetBody .decbar .on").length === Math.min(9, Math.floor(num(total))), [...where, total]);
        const bars = a.all("#sheetBody svg.trend rect"),
          high = bars.map((x) => +x.getAttribute("height")),
          top1 = bars[high.indexOf(Math.max(...high))];
        t.check("a puzzle that takes more than singles has the drawing of its steps", !bars.length === (a.all("#sheetBody .profile dt").length < 4), [...where, bars.length]);
        if (bars.length) t.check("a bar for each number to find, and the highest stands out", bars.length === a.run("P.givens.filter((v) => !v).length") && top1.getAttribute("fill") === "var(--ink)" && bars.some((x) => x.getAttribute("fill") === "var(--grid)"), [...where, bars.length]);
        const list = a.all("#sheetBody .tech li"),
          top = list.filter((x) => x.classList.contains("hardest"));
        t.check("one of the techniques it uses is the hardest", top.length === 1 && /^×\d+$/.test(top[0].querySelector(".n").textContent) && !top[0].closest("details"), [...where, top.length]);
        t.check("it is the one marked as the hardest", list.every((x) => !!x.querySelector("[data-hardest]") === (x === top[0])), where);
        t.check("and the ones it does not use are faint", list.every((x) => x.classList.contains("unused") === (x.querySelector(".n").textContent === "–")) && list.every((x) => x.classList.contains("unused") === !!x.closest("details")), where);
        t.check("the code is the puzzle's", a.text(".codebox") === BOARDS[game][n]);
        other[aid] = [num(total), num((a.text("#sheetBody .estline") || "").match(/\d+[.,]\d/)?.[0] || total)];
      }
      t.check("what it says of the other way to play is what that way says", Math.abs(other.none[1] - other.med[0]) < 0.11 && Math.abs(other.med[1] - other.none[0]) < 0.11, [lang, n, other]);
    }
    a.tap("#rCopy");
    await a.until(`$("toast").textContent === tr("The code has been copied")`);
    a.tap("#rClose");
    await a.until("$('sheet').hidden");
    if (a !== app) app.errors.push(...a.errors);
  }
  app.run("settings.pencil = 'none'");

  // ---------- Training's tries: one who only does what the hints say gets there; and one who knows it, without them
  const DO = [
    [/^Try (\d) in the yellow cell/, (d) => app.run(`input(${d})`)],
    [/^If it is not \d in the blue cell, it is (\d) in the chosen cell/, (d) => app.run(`input(${d})`)],
    [/^(\d) follows in the chosen cell/, (d) => app.run(`input(${d})`)],
    [/tap It fails/, () => app.tap("#supFail")],
    [/Tap Other way/, () => app.tap("#supOther")],
    [/Tap Rule out/, () => app.tap("#supBoth")],
  ];
  // (the app looks for a board until its time is up: here its clock goes by how often it is read, so the boards are the same
  // on every computer)
  app.run("let ticks = 0; const realNow = Date.now; Date.now = () => (ticks += 5)");
  const hasty = new Set();
  let guessed = 0;
  for (const L of app.read('["chain1", "whatIf1", "whatIfSingles", "bothWays"].map((id) => TT.code(id))'))
    for (const part of ["follow", "choose"]) {
      const name = `${app.run(`TT.targetName(${L})`)}, ${part}`,
        b = app.read(`findTry(E, { L: ${L}, part: "${part}", spec: trainSpec(${L}, "${part}"), seed: 7, budget: 400 })`);
      if (!t.check("a try is found", !!(b && b.task), name)) continue;
      const begin = () => app.run(`closeSheet(); trainLoad(JSON.parse(${JSON.stringify(JSON.stringify(b))}), ${L}, "new", { st: "${part}" })`),
        judged = () => app.run("trainJudged()"),
        bar = () => app.text("#trainText"),
        path = []; // what the hints had one do: [the cell, the step, its number]
      begin();
      while (!judged() && path.length < 40) {
        app.run("setMsg('', '')");
        app.tap("#hintBtn");
        const told = app.text("#msg"),
          step = DO.find(([re]) => re.test(told));
        if (!t.check("a try's hint says what to do", !!step, [name, told, path.length])) break;
        path.push([app.run("selected"), step[1], (told.match(step[0]) || [])[1]]);
        step[1](path[path.length - 1][2]);
      }
      t.check("the hints lead a try to its end", judged() && bar() === say("Done, with a hint.") && app.run("meta.hints") === path.length, [name, bar(), path.length]);
      const gone = app.read("[meta.train.gone, P.solution]");
      t.check("what a try rules out is wrong", gone[0].length > 0 && gone[0].every((k) => gone[1][k >> 4] !== (k & 15)), [name, gone[0]]);
      const again = (how) => {
        begin();
        for (const [cell, step, d] of path) {
          app.run(`selected = ${cell}`);
          if (how) how(step);
          step(d);
        }
      };
      again();
      t.check("and what it ruled out is told", app.text("#msg").includes(`${gone[0].map((k) => k & 15).join(", ")}`) && app.text("#msg").startsWith(app.run(`TT.tries(${L})`) === 1 ? "It fails: not" : "Both ways: not"), [name, app.text("#msg")]);
      t.check("the same without hints is found on your own", judged() && bar() === (part === "follow" ? say("✓ Followed to the end.") : say("✓ Found and followed.")), [name, bar()]);
      // too early: the end is asked for before anything was followed
      let early = false;
      again((step) => {
        if (early || path[path.length - 1][1] === step || !(app.tap("#supFail") || app.tap("#supBoth"))) return;
        early = true;
        t.check("an end that is not there yet is not taken", !judged() && /not yet/i.test(app.text("#msg")), [name, app.text("#msg")]);
      });
      if (early) t.check("and it is what the bar says went wrong", judged() && [say("Done, but you said it fails before it did."), say("Done, but you chose a cell too early.")].includes(bar()), [name, bar()]);
      hasty.add(early && app.run(`trainTries(${L})`));
      // when the number supposed is the right one, a wrong number cannot follow from it: Hint says to take it back
      begin();
      app.run(`selected = ${path[0][0]}`);
      path[0][1](path[0][2]);
      const now = look(app),
        wrong = now.allowed.map((a, c) => ({ c, v: a.find((d) => d !== now.right[c]) })).find((x) => x.v && !now.number[x.c]);
      if (!app.run("sup.wait") && app.run("sup.v === P.solution[sup.c]")) {
        app.run(`selected = ${wrong.c}; input(${wrong.v}); selected = -1`);
        app.tap("#hintBtn");
        t.check("a number that does not follow is pointed out", app.run("selected") === wrong.c && app.text("#msg") === say("The {v} in the chosen cell does not follow from the start. Take it back.", { v: wrong.v }), [name, wrong, app.run("selected"), app.text("#msg")]);
        guessed++;
      }
    }
  t.check("both kinds of try were ended too early once", hasty.has(1) && hasty.has(2), [...hasty]);
  t.check("a wrong number was tried at least once", guessed > 0);
  process.exit(t.end(app) ? 0 : 1);
})();
