"use strict";
// After a game: its page in the statistics, the route analysis with its lessons and boards, and Go through your game. One
// made-up game is played with a clock that only goes when the test says so, and with everything in it that these screens
// tell about; then every screen is opened and tapped through, in English, and in Danish with the cells' names. What was
// played is written down here, move by move, and that is what the screens have to show.
//
//   node tools/test/after.js suguru        (or sudoku; exit code 1 if anything fails)
const page = require("./page"),
  { look, drawn, easyNumbers, holed, report } = require("./look"),
  BOARDS = require("./boards.json");
const game = process.argv[2] || "suguru",
  t = report(game + ", after a game"),
  BAD = "var(--bad)",
  YOU = "var(--you)",
  WARN = "var(--warn)";
const BOARD = BOARDS[game][game === "suguru" ? 1 : 2]; // one where everything in play()'s list can happen

// The houses, as the rules have them: Suguru's regions; Sudoku's boxes, rows and columns
function housesOf(region) {
  const by = (f) => Object.values(region.reduce((o, r, i) => ((o[f(r, i)] = o[f(r, i)] || []).push(i), o), {}));
  return game === "suguru" ? by((r) => r) : [...by((r) => r), ...by((_, i) => Math.floor(i / 9)), ...by((_, i) => i % 9)];
}

// ---------- The game
// did: every number that was placed: { c, v, was: the board before it, s: the seconds it took, is: what it was, … }
async function play(app) {
  const did = [];
  app.run("const realNow = Date.now; let nowAt = realNow(); Date.now = () => nowAt"); // the clock stands still
  app.run(`importCode(${JSON.stringify(BOARD)})`);
  await app.until("view === 'game' && !solved");
  const s0 = look(app),
    houses = housesOf(app.read("P.region"));
  let spent = 0; // seconds since the last number was placed or erased
  const wait = (s) => ((spent += s), app.run(`nowAt += ${s * 1000}`));
  const put = (c, v, s, is) => {
    wait(s);
    const now = look(app);
    did.push({ c, v, s: spent, is, was: now.number, n: easyNumbers(now, houses).size }); // n: the easy numbers there were
    spent = 0;
    app.run(`noteMode = false; selected = ${c}; input(${v})`);
  };
  const erase = (c) => ((spent = 0), app.run(`selected = ${c}; erase()`));
  const tap = (id) => app.tap("#" + id);
  // The player asks the app where to go next, as one would who always finds the easiest number; what a move was is said here
  const easiest = () => app.read("((h) => h && { c: h.cell, v: h.v })(tutor.easiest(trainKnown()))"),
    ready = () => app.read("tutor.readyList(trainKnown())").list.length;
  // a number that would need a harder technique, but follows once easier ones are placed in the head
  const ahead = (easy) =>
    app.read(`(() => {
      const known = trainKnown(), now = tutor.readyList(known);
      if (${!!easy} && now.level !== TT.SINGLES) return null;
      for (let c = 0; c < known.length; c++) {
        if (known[c] || now.list.some((x) => x[0] === c)) continue;
        const r = tutor.routeMove(known, c, P.solution[c]);
        if (r && !r.cheapest && r.ahead && (r.ahead.level === TT.SINGLES || !${!!easy}) && !TT.harder(r.ahead.level, r.avail) && TT.harder(r.direct, r.avail) && TT.harder(r.direct, tutor.hardestUntil(known, c))) return { c, v: P.solution[c] };
      }
      return null;
    })()`);
  const wrongAt = (s, not = []) => s.allowed.map((a, c) => ({ c, v: a.find((d) => d !== s.right[c]) })).find((x) => x.v && !not.includes(x.c));

  // What the game is to have in it. Each is done as soon as the board allows it, with an ordinary number between them
  const WISHES = {
    "a long search for the only number": (_, e) => ready() === 1 && (() => (put(e.c, e.v, 100, "search"), (did[did.length - 1].of = 1))),
    "a long search for one of two": (_, e) => ready() === 2 && (() => (put(e.c, e.v, 80, "search"), (did[did.length - 1].of = 2))),
    "thought ahead"() {
      const a = ahead();
      return a && (() => put(a.c, a.v, 5, "ahead"));
    },
    "a harder move"() {
      const a = ahead(true);
      return a && (() => put(a.c, a.v, 200, "harder"));
    },
    "a lapse"(s, e) {
      const n = easyNumbers(s, houses);
      return n.size >= 3 && n.has(e.c) && (() => put(e.c, e.v, 90, "lapse"));
    },
    "a slip"(s, e) {
      const w = s.right[e.c] === 1 ? 2 : 1;
      return () => {
        put(e.c, w, 3, "slip");
        app.run("nowAt += 2000");
        erase(e.c);
        put(e.c, e.v, 1, "easy");
        did[did.length - 1].s += 3; // the time belongs to the number you were looking for
      };
    },
    "an error"(s, e) {
      // a number that already stands in a cell it sees
      const w = s.allowed.map((a, c) => ({ c, v: a.length && c !== e.c ? s.peers[c].map((p) => s.number[p]).find((v) => v && v <= s.size[c]) : 0 })).find((x) => x.v);
      return (
        w &&
        (() => {
          put(w.c, w.v, 12, "wrong");
          did.sees = s.peers[w.c].filter((p) => s.number[p] === w.v);
          put(e.c, e.v, 7, "amid");
          const x = wrongAt(look(app), [w.c]);
          put(x.c, x.v, 9, "follow");
          wait(20);
          app.run("checkErrors()");
          erase(x.c);
          wait(10);
          erase(w.c);
          did.fixed = 7 + 9 + 20 + 10;
          const next = easiest();
          put(next.c, next.v, 4, "easy");
        })
      );
    },
    "a Suppose that fails"(s, e) {
      const w = wrongAt(s);
      return (
        w &&
        (() => {
          app.run(`supStart(${w.c}, ${w.v})`);
          wait(15);
          tap("supFail");
          put(e.c, e.v, 5, "easy");
          did[did.length - 1].supposed = w.v;
        })
      );
    },
    "a Suppose you keep": (s, e) => () => {
      wait(8);
      did.push({ c: e.c, v: e.v, s: 8, is: "kept", was: s.number });
      spent = 0;
      app.run(`supStart(${e.c}, ${e.v})`);
      tap("supKeep");
    },
    "a pause": (_, e) => () => {
      wait(6);
      app.run("setPause(true); nowAt += 25000; setPause(false)");
      put(e.c, e.v, 5, "easy");
      did[did.length - 1].paused = 25;
    },
    "a hint": (s) => () => did.push({ hint: true, was: s.number }),
  };
  const wishes = Object.keys(WISHES);
  for (let k = 0, last = 2; !app.run("solved") && k < 90; k++) {
    const s = look(app),
      e = easiest();
    let doIt = null;
    if (did.length > last)
      for (const w of wishes)
        if ((doIt = WISHES[w](s, e))) {
          wishes.splice(wishes.indexOf(w), 1);
          break;
        }
    if (!doIt) {
      put(e.c, e.v, 4, "easy");
      continue;
    }
    doIt();
    const d = did[did.length - 1];
    if (d.hint) {
      wait(6);
      tap("hintBtn");
      await app.until("hint && hint.data");
      while (app.run("!!hint")) tap("hintNext");
      const now = look(app).number;
      d.c = now.findIndex((v, i) => v !== s.number[i]);
      Object.assign(d, { v: now[d.c], s: 6, is: "hint" });
      spent = 0;
    }
    last = did.length;
  }
  t.check("the made-up game is solved, with everything in it", app.run("solved") && !wishes.length, wishes);
  app.run("Date.now = realNow");
  await app.until("games.length && games[games.length - 1].route");
  return { did, right: s0.right, given: s0.givens.map(Boolean), houses, cols: app.run("P.cols") };
}

// ---------- What the screens show of it
// app: a page with the game among its games; G: what was played; how: the pass, for the report
async function screens(app, { did, right, given, houses, cols }, how) {
  const n = did.length,
    say = (key, more = {}) => app.run(`tr(${JSON.stringify(key)}, ${JSON.stringify(more)})`).replace(/<[^>]+>/g, ""), // the sentence in the page's language
    time = (sec) => app.run(`fmt(${sec * 1000})`),
    coords = app.run("settings.coords"),
    cell = (c) => "abcdefghij"[c % cols] + (Math.floor(c / cols) + 1),
    text = () => app.text("#sheetBody") || "",
    has = (key, more) => text().includes(say(key, more)),
    check = (what, holds, detail) => t.check(`${how}: ${what}`, holds, detail),
    sees = app.read("boardModel(routePuzzle(games[0]).G, routePuzzle(games[0]).d.region).peers.map((x) => [...x])"), // the cells a cell sees
    whole = (where) => check(where + " has no holes in its text", text().length > 40 && !holed(text()), text().match(/.{0,40}(undefined|NaN|null|\{\w+\}).{0,40}/)),
    closed = () => app.until("$('sheet').hidden");
  // a drawn board has every number that stood on it before move k, right and wrong; and a ring in your colour is right
  const board = (where, svg, k) => {
    const b = drawn(svg),
      off = did[k].was.findIndex((v, i) => v && i !== did[k].c && b.number[i] !== v);
    check(where + " is the board just before that move", off < 0 && !(did[k].was.filter(Boolean).length > b.number.filter(Boolean).length + 1), [k, off, did[k].was[off], b.number[off]]);
    for (const c in b.head) check(where + ": a number placed in the head is right", b.head[c] === right[c], [k, +c, b.head[c]]);
    for (const c in b.ring) if (b.ring[c].col === YOU) check(where + ": the number it points out is right", b.ring[c].v === right[c], [k, +c, b.ring[c]]);
    return b;
  };
  // the words over a board name the number that has the ring on it
  const caption = (where, col) => {
    const tag = coords ? (col.querySelector("figcaption").textContent.match(/([a-j]\d+) = (\d)/) || []).slice(1) : [null, (col.querySelector(".cvtag") || { firstChild: {} }).firstChild.nodeValue],
      rings = [...col.querySelectorAll("svg")].flatMap((p) => Object.entries(drawn(p).ring));
    if (rings.length && tag[1]) check(where + ": the words over it name a number with a ring on it", rings.some(([c, r]) => r.v === +tag[1] && (!coords || cell(+c) === tag[0])), [tag, rings]);
  };
  // every ‹ 1 / 3 › on the sheet: forward to its last step and back, one board at a time
  const steps = (where) => {
    for (const box of app.all("#sheetBody .mbsteps")) {
      const all = box.children,
        shown = () => all.map((x, j) => (x.hidden ? -1 : j)).filter((j) => j >= 0),
        press = (d) => all[shown()[0]].querySelector(`[data-mbstep="${d}"]`).click(),
        seen = [shown()];
      check(where + ": each picture says which one it is", all.every((x, j) => x.querySelector(".mbstepnav span").textContent === say("Step {k} of {n}", { k: j + 1, n: all.length })));
      const could = !press(-1);
      for (let j = 1; j < all.length; j++) press(1), seen.push(shown());
      const past = !press(1);
      check(where + ": an explanation steps from its first picture to its last, one at a time", could && past && String(seen) === String(all.map((_, j) => j)), [could, past, seen]);
      press(-1);
      check(where + ": and back", shown()[0] === all.length - 2, shown());
    }
  };

  // ---------- The game's page, from the list in the statistics
  const gamePage = async () => {
    app.run("go('stats')");
    app.tap('#statTabs [data-k="opgaver"]');
    check("the game is in the list", app.tap(".game"));
    await app.until("!$('sheet').hidden && $('gRoute')");
  };
  await gamePage();
  whole("the game's page");
  const secs = app.run("games[0].ms / 1000");
  check("it says how long it took", has("solved in {time}", { time: time(secs) }), text());
  // the aid it was played with, told in one line; the grade over it is that aid's
  const head = () => text().match(/\d+[.,]\d/)[0],
    kept = app.read("(({ sups, pen, penOn, auto, col }) => ({ sups, pen, penOn, auto, col }))(games[0])"),
    as = async (aid) => {
      app.run(`closeSheet(); Object.assign(games[0], ${JSON.stringify(Object.assign({ sups: 0, pen: 0, penOn: 0, auto: 0, col: 0 }, aid))})`);
      await gamePage();
      return head();
    },
    none = await as({}),
    pen = await as({ pen: 9 });
  if (none !== pen) {
    check("played with pencil: it says so, and the grade without", has("Played with pencil. Without pencil: {v}.", { v: none }), text());
    await as({ auto: 1 });
    check("with Autopencil", head() === pen && has("Played with Autopencil. Without pencil: {v}.", { v: none }), text());
    await as({ penOn: 1 });
    check("with pencil by the setting", head() === pen && has("Counted with pencil (your setting). Without pencil: {v}.", { v: none }), text());
    await as({});
    check("without pencil: the grade with it", has("Played without pencil. With pencil: {v}.", { v: pen }), text());
  }
  await as({ col: 1 });
  check("with colours, which cost nothing", head() === none && has("Played with colours, which keep the grade without pencil."), text());
  const sup = await as(kept);
  check("with Suppose: its own grade, and the two others", sup === none || has("Played with Suppose: its own grade. With pencil: {a}. Without pencil: {b}.", { a: pen, b: none }), text());
  app.tap("#gFinal");
  const end = drawn(app.all("#sheetBody .finalboard svg")[0]);
  check("the final board is the solution", String(end.number) === String(right));
  const corners = app.all("#sheetBody .finalboard path").filter((x) => x.getAttribute("fill") === BAD).length;
  check("with a corner where a number was wrong, but not for a slip", corners === new Set(did.filter((d) => /wrong|follow/.test(d.is)).map((d) => d.c)).size, corners);
  whole("the final board");
  const grey = right.map((_, c) => c).filter((c) => end.colour[c] === "var(--mute)");
  check("only a hint's number is grey there, not one kept from a Suppose", String(grey) === String(did.filter((d) => d.is === "hint").map((d) => d.c)) && right.every((_, c) => given[c] || grey.includes(c) || end.colour[c] === YOU), grey);
  check("and the words under it say what the colours are", has("from hints") && has("your numbers") && !has("revealed solution") && has("wrong numbers stood here during play"), text());
  const kpi = app.all("#sheetBody .kpi").map((x) => x.textContent);
  check("the time, the hints (a look for errors is one) and the errors", String(kpi) === String([time(secs) + say("Time"), "2" + say("Hints"), "1" + say("Error")]), kpi);
  app.tap("#fBack");
  check("Back is the game's page again", !!app.all("#gRoute").length);

  // ---------- The route analysis
  const analysis = async () => {
    app.tap("#gRoute");
    await app.until("$('rtClose')");
  };
  await analysis();
  whole("the route analysis");
  // the moves that say something about the way you took: not a slip, what followed from an error, a hint, or a search that was cut
  const judged = did.filter((d) => ["easy", "ahead", "harder", "wrong", "lapse", "search"].includes(d.is) && !d.supposed && !d.paused),
    best = judged.filter((d) => ["easy", "lapse", "search"].includes(d.is)).length;
  check("how many of your moves were one of the easiest", has("{a} of {n} moves were one of the easiest available.", { a: best, n: judged.length }), [best, judged.length, text().slice(0, 200)]);
  check("it counts one error, and the one that followed from it apart", has("<b>1 error</b>") && has(", 1 follow-on error"), text().slice(0, 300));
  check("the slip and the look for errors are only a note", has("1 slip (does not count).") && has("Errors shown once (counts as a hint)."));
  check("the number thought ahead, the hint and the Suppose are counted", has("You thought ahead once and got it right.") && has("1 number placed with a hint.") && has("You used Suppose {n} times.", { n: 2 }) && has("1 number kept from it."), text().slice(0, 400));
  const section = (key) => app.all("#sheetBody .rdet").find((x) => x.querySelector("summary span").textContent === say(key)),
    k1 = did.findIndex((d) => d.is === "wrong"),
    errs = section("Errors"),
    lapses = section("Lapses in concentration"),
    learn = section("What you can learn");
  const err = errs.textContent;
  check("the error: which number, at which move, and how long it stood", errs.querySelectorAll("li").length === 1 && err.includes(coords ? `${cell(did[k1].c)} = ${did[k1].v}` : say("A wrong {v}", { v: did[k1].v })) && err.includes(say("move {k}", { k: k1 + 1 })) && err.includes(say("Fixed after {time}.", { time: time(did.fixed) })), err.slice(0, 300));
  check("and why it could not be right: a number it sees", !err.includes(say("Nothing on the board ruled it out directly.")) && (!coords || did.sees.some((p) => err.includes(cell(p)))), [did.sees.map(cell), err.slice(0, 200)]);
  check("how it was found, what followed, and what is not judged", err.includes(say("Found with “Check for errors”.")) && err.includes(say("1 follow-on error.")) && err.includes(say("1 correct number placed meanwhile is not judged.")), err.slice(0, 400));
  const long = did.map((d, k) => k).filter((k) => did[k].s > 60 && did[k].n >= 3),
    k2 = did.findIndex((d) => d.is === "lapse");
  check("a long search with three easy numbers or more to find is a lapse, and only that", lapses.querySelectorAll("li").length === long.length && long.includes(k2), [long, lapses.textContent.slice(0, 300)]);
  for (const k of long) check("a lapse: the move, the time and how many easy numbers there were", lapses.textContent.includes(say("Move {k}", { k: k + 1 })) && lapses.textContent.includes(say("Searched for {time}, even though {n} easy numbers were available. An easy number usually takes you {s} sec.", { time: time(did[k].s), n: did[k].n, s: 4 })), lapses.textContent.slice(0, 300));
  check("the harder move and the two long searches are what you can learn from", learn.textContent.includes(say("Waiting during {parts}", { parts: say("a harder move") })) && learn.querySelectorAll(".lsfold").length >= 3, learn.textContent.slice(0, 500));
  const nl = learn.querySelectorAll(".lshead").length;
  check("the main points count them", has(nl === 1 ? "<b>1 overlooked number.</b>" : "<b>{n} overlooked numbers.</b>", { n: nl }) && learn.querySelector("small").textContent === String(nl), [nl, text().slice(0, 300)]);
  for (const li of learn.querySelectorAll("li")) {
    const k = +li.querySelector(".mboard").dataset.mi,
      d = did[k],
      words = li.textContent,
      [, name, v] = li.querySelector(".k").textContent.match(coords ? /^([a-j]\d+) = (\d)/ : /^(\D+)(\d)/);
    check("a lesson is about a number that was right", coords ? right.some((r, c) => r === +v && cell(c) === name) : +v > 0, [name, v]);
    if (d.is === "search") check("a long search for the easiest number is told as that", words.includes(say("Searched for it")) && words.includes(say("the only number at that level")) === (d.of === 1) && (!coords || name === cell(d.c)), [d.of, words.slice(0, 200)]);
    if (d.is === "harder") check("a harder move: what was waiting meanwhile", words.includes(say("Waiting during {parts}", { parts: say("a harder move") })) && (d.n < 2 || words.includes(say("{n} numbers were waiting", { n: d.n }))), [d.n, words.slice(0, 200)]);
    const later = coords && did.find((x, j) => j > k && cell(x.c) === name); // when you came to it yourself
    if (later) check("a number that was waiting: how you came to it", words.includes(say(later.is === "hint" ? "placed with a hint" : "found later")), [name, later.is, words.slice(0, 200)]);
  }
  // every fold opened, every board drawn
  for (const fold of app.all("#sheetBody .rdet, #sheetBody .lsfold")) if (!fold.open) fold.firstElementChild.click();
  await app.until("!document.querySelector('#sheetBody .mbwait')");
  const kinds = new Set();
  for (const slot of app.all("#sheetBody .mboard")) {
    const k = +slot.dataset.mi,
      kind = slot.dataset.mode,
      pics = slot.querySelectorAll("svg"),
      where = "its board (" + kind + ")";
    kinds.add(kind);
    check(where + " is drawn", pics.length > 0, slot.textContent);
    const all = pics.map((p) => board(where, p, k)),
      mine = { c: did[k].c, v: did[k].v },
      first = (all[0] || { ring: {} }).ring[mine.c];
    for (const col of slot.querySelectorAll(".mbcol")) caption(where, col);
    if (kind === "err") check(where + " shows what you placed in red, and the right number beside it", first && first.v === mine.v && first.col === BAD && all.slice(1).some((b) => (b.ring[mine.c] || {}).v === right[mine.c]), [k, first]);
    if (kind === "one") check(where + " shows how the number could be found", all.some((b) => (b.ring[mine.c] || {}).col === YOU), k);
    if (kind === "cmp" && did[k].n > 1) check(where + " says how many there were", slot.textContent.includes(say("There were {n} numbers to find at the easiest level. One of them is shown here.", { n: did[k].n })), [k, did[k].n]);
    if (kind === "cmp") check(where + " shows your number beside the easiest", all.some((b) => (b.ring[mine.c] || {}).col === WARN) && all.some((b) => Object.values(b.ring).some((r) => r.col === YOU)), k);
    if (kind === "easy" && slot.querySelectorAll(".mbcol").length === 2) {
      const others = Object.keys(all[all.length - 1].ring).filter((c) => +c !== mine.c).length;
      check(where + " shows the others that were as easy", others > 0 && (did[k].is !== "lapse" || others === did[k].n - 1) && slot.textContent.includes(others === 1 ? say("One other to choose") : say("{n} others to choose from", { n: others })), [k, others, did[k].n]);
    }
  }
  check("all four kinds of board came up", ["err", "one", "cmp", "easy"].every((x) => kinds.has(x)), [...kinds]);
  whole("the route analysis, unfolded,");
  steps("the route analysis");

  // ---------- The chart: a column for each move, and a tap opens the game there
  const columns = app.all("#sheetBody svg.race [data-mi]");
  check("the chart has a column for each move, in their order", String(columns.map((x) => x.dataset.mi)) === String(did.map((_, i) => i)), columns.length);
  check("each says what happened", columns.every((x, i) => x.dataset.tip.length > 5 && !holed(x.dataset.tip)));
  const at = () => +(app.text("#rpCount") || "").match(/\d+/) - 1; // the move Go through your game is at
  columns[k2].click();
  await app.until("$('rpCount')");
  check("a tap on a move opens Go through your game at it", at() === k2, app.text("#rpCount"));
  app.tap("#rpBack");
  check("and Back is the route analysis", !!app.all("#rtClose").length);

  // ---------- Go through your game
  app.tap("#rtReplay");
  await app.until("$('rpCount')");
  const press = (d) => app.tap(`[data-go="${d}"]`),
    dot = app.all(".rpstrip button"),
    colour = (k) => (dot[k].getAttribute("style").match(/--c:(var\(--\w+\))/) || [])[1],
    marked = did.map((_, k) => k).filter((k) => colour(k) !== "var(--grid)");
  check("there is a dot for each move", dot.length === n, dot.length);
  check("it opens at the first marked move", at() === marked[0], [at(), marked[0]]);
  const COLOUR = { wrong: BAD, follow: BAD, hint: "var(--mute)", kept: "var(--supA)", harder: WARN, lapse: WARN, search: WARN };
  did.forEach((d, k) => {
    const want = d.supposed ? "var(--supA)" : COLOUR[d.is];
    if (want) check(`the dot of a move that was "${d.is}" has its colour`, colour(k) === want, [k, colour(k)]);
    else check("an ordinary move has a dot only for its technique", ["var(--grid)", "var(--why)"].includes(colour(k)), [k, d.is, colour(k)]);
  });
  dot[0].click();
  const jumps = [];
  if (marked[0] === 0) jumps.push(0);
  while (press(2) && jumps.length < n) jumps.push(at());
  check("» goes to each marked move in turn", String(jumps) === String(marked), [jumps, marked]);
  while (press(-2));
  check("« back to the first", at() === marked[0], at());
  check("each dot says which move it is, and a gap stands where the clock stopped", dot.every((x, k) => x.getAttribute("aria-label") === say("Move {k}", { k: k + 1 })) && app.all(".rpstrip .rppz").length === did.filter((d) => d.paused).length);
  check("the colours that are there are named, and no others", [[BAD, "wrong"], ["var(--supA)", "Suppose"], [WARN, "slow or harder"], ["var(--why)", "a technique"], ["var(--mute)", "hint"]].every(([c, name]) => app.text(".rplegend").includes(say(name)) === marked.some((k) => colour(k) === c)), app.text(".rplegend"));
  dot[0].click();
  check("there is nothing before the first move", !press(-1) && at() === 0);
  for (let k = 0; k < n; k++) {
    const d = did[k];
    check("› goes on by one, and the dot follows", at() === k && String(dot.map((x, j) => (x.classList.contains("on") ? j : -1)).filter((j) => j >= 0)) === String(k), [at(), k]);
    check("the time is the one the move took", !d.s || app.text("#rpCount").endsWith(" · " + app.run(`fmtS(${d.s})`)), [d.is, d.s, app.text("#rpCount")]);
    await app.until("document.querySelector('#rpBody .mswitch')");
    whole("a move");
    const line = app.text("#rpBody .rpsay"),
      says = (key, more) => line.includes(say(key, more)),
      slow = says("You searched for {time}.", { time: time(d.s) });
    const fits = {
      wrong: () => line === say("A wrong number."),
      follow: () => line === say("A wrong number that followed from an earlier one."),
      slip: () => says("A slip, put right at once. It does not count."),
      hint: () => says("You took a hint here."),
      kept: () => says("Kept from a Suppose.") && says("You supposed a {v}; {how}.", { v: d.v, how: say("you kept it") }),
      amid: () => says("Not judged: an error was on the board."),
      ahead: () => says("You thought ahead: you placed it after finding others in your head."),
      lapse: () => slow,
      search: () => slow,
      harder: () => slow,
      easy: () => !slow,
    }[d.is];
    check(`your move, when it was "${d.is}", is told as that`, fits(), line);
    if (d.supposed) check("a Suppose that failed is told at the next number", says("You supposed a {v}; {how}.", { v: d.supposed, how: say("it failed") }), line);
    if (d.paused) check("and so is a stop of the clock", says("The clock stopped for {time} during this search.", { time: time(d.paused) }), line);
    const mine = board("your move's board", app.all("#rpBody svg")[0], k).ring;
    check("it shows your number where you put it", Object.keys(mine).length === 1 && mine[d.c] && mine[d.c].v === d.v && mine[d.c].col === ({ wrong: BAD, slip: BAD, follow: BAD, hint: "var(--mute)", kept: "var(--supA)" }[d.is] || YOU), [k, d.is, mine]);
    check("and says it", app.text("#rpBody .mtext").includes(coords ? `${cell(d.c)} = ${d.v}` : String(d.v)), app.text("#rpBody .mtext"));
    const tabs = () => String(app.all("#rpBody .mswitch button").map((x) => x.getAttribute("aria-pressed")));
    check("your move is the board shown first", tabs() === "true,false");
    // the hint's board: the move the hint would have been, whatever you did
    app.tap('#rpBody [data-s="1"]');
    const pics = app.all("#rpBody svg").map((p) => board("the hint's board", p, k).ring),
      to = pics.flatMap((r) => Object.keys(r).filter((c) => r[c].col === YOU));
    check("and the other tab is the hint's", tabs() === "false,true");
    check("the hint's board points out one number", pics.length > 0 && new Set(to).size === 1, [k, to]);
    check("it says whether that was your move", app.text("#rpBody .rphint").startsWith(say("The hint leads to your move: {tech}.", { tech: "" }).slice(0, -1).trim()) === (+to[0] === d.c && right[d.c] === d.v), [k, to[0], d.c, app.text("#rpBody .rphint")]);
    steps("the hint");
    app.tap('#rpBody [data-s="0"]');
    press(1);
  }
  check("after the last move comes the end", app.text("#rpCount") === say("The end") && !press(1) && String(drawn(app.all("#rpBody svg")[0]).number) === String(right), app.text("#rpCount"));
  app.tap("#rpBack");
  await app.until("$('rtClose')");

  // ---------- The advice for an easy number: whatever it says made it easy is true of the board
  const said = new Set();
  did.forEach((d, k) => {
    if (d.v !== right[d.c]) return;
    const tip = app.run(`spotTip(games[0], { c: ${d.c}, v: ${d.v} }, ${k})`),
      free = (h, b = d.was) => h.filter((c) => !b[c]).length,
      mine = houses.filter((h) => h.includes(d.c)),
      clean = d.was.every((v, c) => !v || v === right[c]),
      s = { number: d.was, allowed: d.was.map((v, c) => (v ? [] : Array.from({ length: Math.max(...houses.filter((h) => h.includes(c)).map((h) => h.length)) }, (_, x) => x + 1).filter((x) => !sees[c].some((p) => d.was[p] === x)))) };
    if (!clean) return;
    check("there is advice for an easy number, and only for one", !!tip === easyNumbers(s, houses).has(d.c), [k, tip]);
    if (!tip) return;
    const starts = (key, more) => tip.startsWith(say(key, more)),
      places = (h) => h.filter((c) => s.allowed[c].includes(d.v)),
      size = mine[0].length,
      before = [1, 2, 3].map((j) => did[k - j]).filter(Boolean).filter((x) => (coords ? starts("It became possible when you placed {cell} = {v}.", { cell: cell(x.c), v: x.v }) : starts("Your {v} just before made it possible.", { v: x.v })));
    const about = before.length
      ? (said.add("opened"), before.some((x) => sees[d.c].includes(x.c) || mine.some((h) => h.some((c) => c === x.c || sees[c].includes(x.c)))))
      : game === "sudoku" && starts("{v} was already placed {k} of {n} times.", { v: d.v, k: d.was.filter((v) => v === d.v).length, n: size })
        ? (said.add("number"), d.was.filter((v) => v === d.v).length >= size - 2)
        : mine.some((h) => free(h) <= 3 && tip.includes(free(h) === 1 ? say("{house} had only one empty cell.", { house: "" }).trim() : say("{house} had only {k} empty cells.", { house: "", k: free(h) }).trim()))
          ? said.add("house")
          : starts(coords ? "{cell} could only be {v}: all other numbers were already around it." : "It could only be {v}: all other numbers were already around it.", { cell: cell(d.c), v: d.v })
            ? (said.add("cell"), String(s.allowed[d.c]) === String(d.v))
            : (said.add("place"), mine.some((h) => String(places(h)) === String(d.c)) && tip.includes(String(d.v)) && (!coords || tip.includes(cell(d.c))));
    check("and what it says made it easy is so", !!about && !holed(tip), [k, d.c, d.v, tip]);
  });
  check("the advice came in more than one way", said.size > 1, [...said]);
  app.tap("#rtClose");
  await closed();
  check("Close closes the route analysis", app.run("view") === "stats");
  return { gamePage, analysis, say, text, check };
}

(async () => {
  const app = page(game);
  await app.until("typeof go === 'function' && view === 'home'");
  const G = await play(app);

  // The page after the game keeps its places: Route analysis is there from the start, and works when the analysis is done
  app.run("{ const g = games[games.length - 1]; g.routePending = true; showSolved(g); }");
  t.check("Route analysis has its place while it waits", app.run("!!$('routeLine') && $('routeLine').disabled") === true);
  app.run("{ const g = games[games.length - 1]; delete g.routePending; showSolved(g); }");
  t.check("and can be tapped when it is done", app.run("$('routeLine').disabled") !== true);

  // From the page after the game: there and back, and on to a new one
  await app.until("$('routeLine')");
  app.tap("#routeLine");
  await app.until("$('rtNew')");
  t.check("from the solved page the route analysis has a new puzzle and a way back", app.text("#rtNew").startsWith("New puzzle · ") && app.text("#rtClose") === "Back", app.text("#rtNew"));
  app.tap("#rtReplay");
  await app.until("$('rpCount')");
  app.tap("#rpBack");
  await app.until("$('rtNew')");
  app.tap("#rtClose");
  await app.until("$('routeLine')");
  t.check("and Back is the solved page", app.run("!$('sheet').hidden && !!$('sNew')"));
  app.run("closeSheet()");
  await app.until("$('sheet').hidden");
  await screens(app, G, "in English");

  // New puzzle counts it, at its size and its grade
  app.run("go('new'); ui.sizeIdx = SIZES.findIndex((x) => x.r === games[0].rows && x.c === games[0].cols); renderNew()");
  const counts = app.all("#levels .band").filter((x) => /\d/.test(x.querySelector("small").textContent));
  t.check("New puzzle says how many you have solved at each grade", counts.length === 1 && counts[0].querySelector("small").textContent === "1 solved" && counts[0].dataset.l === String(app.run("Math.floor(gradeFor(games[0]))")), counts.map((x) => x.textContent));

  // The same game in Danish, with the cells' names
  const da = page(game, { lang: "da", storage: app.storage });
  await da.until("typeof go === 'function' && games.length");
  da.run("settings.coords = true");
  await screens(da, G, "in Danish");

  // ---------- Where the screens lead
  app.run("go('stats')");
  app.tap('#statTabs [data-k="opgaver"]');
  app.tap(".game");
  app.tap("#gRoute");
  await app.until("$('rtClose')");
  app.tap("#sheetBody [data-guide]");
  await app.until("view === 'guide'");
  app.tap("[data-back]");
  await app.until("$('rtClose')");
  t.check("the guide leads back to the route analysis it was opened from", app.run("view") === "stats" && app.run("!$('sheet').hidden"), app.run("view"));
  app.tap("#rtAgain");
  await app.until("view === 'game' && $('sheet').hidden");
  t.check("Play again is the same puzzle from the start", app.run("P.code") === BOARD && !app.run("solved") && app.read("entries").every((v) => !v));

  // ---------- A game given up: the solution is shown, and what is left of the game is its row in the list
  app.run(`selected = ${G.given.indexOf(false)}; input(${G.right[G.given.indexOf(false)]}); showMenu()`);
  app.tap("#mReveal");
  await app.until("$('cOk')");
  app.tap("#cOk");
  t.check("given up, the solution is on the board", String(app.read("Array.from(P.solution)")) === String(G.right) && app.all("#v-game svg text").filter((x) => x.getAttribute("opacity") === "0.7").length === G.given.filter((x) => !x).length - 1);
  await app.until("$('sheet').hidden");
  app.run(`beginGame(() => importCode(${JSON.stringify(BOARDS[game][0])}))`);
  t.check("going on to another puzzle asks first: it counts as abandoned", app.text("#sheetBody").includes("counts as abandoned"), app.text("#sheetBody"));
  app.tap("#cOk");
  await app.until("games.length === 2");
  app.run("go('stats')");
  const lost = app.all(".game.lost");
  t.check("in the list it is not a solved one", app.all(".game").length === 2 && lost.length === 1 && lost[0].textContent.includes("Solution shown"), app.all(".game").map((x) => x.textContent));
  lost[0].click();
  t.check("and a tap on it asks to play it again", app.text("#sheetBody").startsWith("Play again?"), app.text("#sheetBody"));
  app.tap("#cNo");

  // ---------- A game from before the app kept the whole board at each move: a board is right, or it is not drawn
  const old = page(game, { storage: app.storage });
  await old.until("typeof go === 'function' && games.length");
  old.run("for (const m of games[0].moves) delete m.b; go('stats')");
  old.tap('#statTabs [data-k="opgaver"]');
  old.tap(".game:not(.lost)");
  old.tap("#gReplay");
  await old.until("$('rpCount')");
  let drew = 0;
  for (let k = 0; k < G.did.length; k++) {
    old.all(".rpstrip button")[k].click();
    await old.until("!document.querySelector('#rpBody .mwait')");
    const svg = old.all("#rpBody svg")[0];
    if (!svg) {
      t.check("an older game: a board that is not known says so", old.text("#rpBody").includes("cannot be drawn"), old.text("#rpBody"));
      continue;
    }
    drew++;
    const b = drawn(svg),
      was = G.did[k].was.map((v, i) => (v === G.right[i] ? v : 0)); // (its wrong numbers are not known)
    t.check("an older game: a board that is drawn is right", was.every((v, i) => i === G.did[k].c || b.number[i] === v), [k, G.did[k].is]);
  }
  t.check("an older game: most of its boards are known", drew > G.did.length / 2, drew);

  app.errors.push(...da.errors, ...old.errors);
  process.exit(t.end(app) ? 0 : 1);
})();
