"use strict";
// The statistics on the screen: made-up games where every number is known beforehand, read off the tables and the charts
// as they are drawn (the height of a dot, the length of a bar), never from the app's own workings.
//
//   node tools/test/stats.js suguru        (or sudoku; exit code 1 if anything fails)
const page = require("./page"),
  { same, holed, report } = require("./look"),
  BOARDS = require("./boards.json");
const game = process.argv[2] || "suguru",
  t = report(game + ", the statistics");
const js = (x) => `JSON.parse(${JSON.stringify(JSON.stringify(x))})`,
  run = (n, f) => Array.from({ length: n }, (_, i) => f(i)),
  near = (a, b, e = 1e-6) => Math.abs(a - b) <= e,
  middle = (a) => ((s) => (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2))(a.slice().sort((x, y) => x - y)),
  rising = (a) => a.every((x, i) => !i || x > a[i - 1]);

(async () => {
  const app = page(game),
    say = (key, more = {}) => app.run(`tr(${JSON.stringify(key)}, ${js(more)})`);
  await app.until("typeof go === 'function' && view === 'home'");
  const HARD = app.run("TT.list().find((c) => smHard(c))"),
    EASY = app.run("TT.SINGLES"),
    fitted = app.run("smFitted()"),
    NOW = Date.now(),
    DAY = 864e5,
    noon = (daysAgo) => new Date(new Date(NOW - daysAgo * DAY).setHours(12, 0, 0, 0)).getTime(),
    num = (el, a) => +el.getAttribute(a),
    draw = (html) => (app.run(`{ let d = document.getElementById("probe") || document.body.appendChild(Object.assign(document.createElement("div"), { id: "probe" })); d.innerHTML = ${JSON.stringify(html)}; }`), html),
    show = (code) => draw(app.run(code) || ""), // draws what a screen's function gives, to be read
    all = (s) => app.all("#probe " + s),
    text = () => app.text("#probe") || "";
  // a game as the statistics keep it; steps: [technique, seconds, wrong numbers, flags] (flags: 1 missed, 4 interrupted)
  let id = 0;
  const gameOf = (o = {}, steps = run(20, () => [EASY, 4])) => {
    const end = o.at || noon(1) + ++id * 60000,
      ms = o.ms || steps.reduce((a, x) => a + x[1] * 1000, 0);
    return Object.assign(
      {
        id: "s" + ++id, end: new Date(end).toISOString(), day: app.run(`dayKey(new Date(${end}))`), rows: 6, cols: 6, maxRegion: 5, code: BOARDS[game][1], solved: true, hints: 0, checks: 0, revealed: false, hintTechs: [],
        ms, value: 3.4, np: 3.4, level: 3, tech: HARD, fit: app.run("GW.fit"), rfit: app.run("GW.fit"), scale: 2, empty: steps.length, filled: steps.length,
        lv: steps.map(([L]) => L * 100 + 1),
        route: { n: steps.length, easy: steps.length - 2, ahead: 1, harder: 1, wrong: steps.reduce((a, x) => a + (x[2] || 0), 0), pauses: 0 },
        stepLog: steps.map(([L, s, wrong = 0, flags = 0], i) => [L, L, flags, s * 1000, s * 1000, wrong, 1, 0, 36 - steps.length + i, 0, 0]),
      },
      o,
    );
  };
  const put = (list) => app.run(`games = ${js(list)}; ST.R = statRecNew(); ST.busy = false; COSTS = { R: null, n: 0, cost: null }`); // as they are: the record is not built, so the seals stay

  // ---------- Performance: a hint does not make a game look quick
  if (fitted) {
    const long = (sec, hinted, hs) => run(40, (i) => (i < 40 - hinted ? [EASY, sec, 0] : [EASY, hs, 0, 3])); // flags 3: a hint
    app.run(`{ var RP = statRecNew(); for (const g of ${js(run(20, (i) => gameOf({ at: noon(40 - i) }, long(3.6 + (i % 5) * 0.2, 0, 0))))}) statAddGame(RP, g, true); }`);
    const perf = (steps) => app.run(`{ const g = ${js(gameOf({ at: noon(1) }, steps))}; smPerf(RP, smFacts(g), g, 7).perf; }`),
      plain = perf(long(4, 0, 0));
    t.check("with every number but one from a quick hint it is under a game of your own", perf(long(4, 39, 1)) < plain, [plain, perf(long(4, 39, 1))]);
    t.check("one hint neither lifts it nor costs much", perf(long(4, 1, 0.5)) < plain + 0.02 && perf(long(4, 1, 4)) > plain - 0.3, [plain, perf(long(4, 1, 0.5)), perf(long(4, 1, 4))]);
  }

  // ---------- Overview
  put([gameOf({ at: noon(0), ms: 600000 }), gameOf({ at: noon(1), hints: 2, ms: 1200000 }), gameOf({ at: noon(2), ms: 1800000 }), gameOf({ at: noon(4), solved: false, revealed: true, ms: 720000 }), gameOf({ at: noon(9), ms: 600000 })]);
  show("statOverview()");
  const kpi = all(".kpi b").map((b) => b.textContent.replace(/\s+/g, " ").trim());
  t.check("Overview counts the solved games, the days in a row, those without hints and the time", same(kpi, ["4", "3", "75 %", "1 h 22 min"]), kpi);
  t.check("... and the one given up", all(".kpi small")[0].textContent === say("{n} given up", { n: 1 }), text());

  // ---------- Games: week by week
  const monday = new Date(noon(0));
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) - 14); // a Monday two weeks back
  const inWeek = (w, d) => monday.getTime() + (7 * w + d) * DAY;
  put([
    gameOf({ at: inWeek(0, 0), value: 5.2, np: 5.2, seal: { perf: 4, skill: 5, focus: 90 }, route: { n: 50, wrong: 1 } }),
    gameOf({ at: inWeek(0, 6), value: 8.1, np: 8.1, hints: 1, seal: { perf: 6, skill: 5, focus: 110 }, route: { n: 50, wrong: 2 } }),
    gameOf({ at: inWeek(0, 3), solved: false, route: { n: 0 } }),
    gameOf({ at: inWeek(1, 0), value: 2.3, np: 2.3, route: { n: 19, wrong: 3 } }),
  ]);
  show("weeksHtml()");
  const cells = all("tr").slice(1).map((r) => [...r.querySelectorAll("td")].slice(1).map((c) => c.textContent.replace(/\s+/g, " ").trim())),
    wide = (row, perf) => (app.run("showsSkill()") ? [row[0], perf, ...row.slice(1)] : row);
  t.check("weeks run from Monday to Sunday, the latest first", cells.length === 2 && cells[1][0] === "2 / 3" && cells[0][0] === "1", cells);
  t.check("a week's middle Performance and Focus, wrong numbers per 100, and the hardest without hints", same(cells[1], wide(["2 / 3", "100", app.run("dec(3)"), app.run("dec(5.2)")], app.run("gr1(5)"))), cells[1]);
  t.check("under 20 numbers there is no rate", same(cells[0], wide(["1", "–", "–", app.run("dec(2.3)")], "–")), cells[0]);

  // ---------- Games: times by grade and size
  put([60, 90, 300].map((s) => gameOf({ ms: s * 1000 })).concat(gameOf({ ms: 40000, replay: true }), gameOf({ ms: 30000, hints: 1 }), gameOf({ ms: 500000, rows: 8, cols: 8, value: 6.5, np: 6.5 })));
  show("gradeSizeHtml()");
  const times = all("tr").map((r) => [...r.querySelectorAll("th, td")].slice(1).map((c) => c.textContent));
  t.check("the middle time for each grade and size, without games with hints and replays", same(times, [["6×6", "8×8"], [app.run("fmt(90000)"), "–"], ["–", app.run("fmt(500000)")]]), times);

  // ---------- Focus
  const focus = [[100, 90, 112, 1], [80, 70, 92, 1], [130, 115, 145, 1], [95, 88, 104, 2], [60, 50, 71, 2]],
    FG = focus.map(([f, lo, hi, sess], i) => gameOf({ at: noon(3) + i * 3600e3, seal: { focus: f, focusLo: lo, focusHi: hi, sess } }));
  put(FG);
  show("focusChart(games)");
  const dots = all("circle"),
    byHeight = dots.map((c, i) => [num(c, "cy"), focus[i][0]]).sort((a, b) => b[0] - a[0]).map(([, f]) => f);
  t.check("the Focus chart: a dot per game, from left to right, the higher the better", dots.length === 5 && rising(dots.map((c) => num(c, "cx"))) && same(byHeight, [60, 80, 95, 100, 130]), byHeight);
  t.check("its colour says whether it is under, in or over your usual", same(dots.map((c) => c.getAttribute("fill")), ["var(--ink)", "var(--warn)", "var(--good)", "var(--ink)", "var(--warn)"]), dots.map((c) => c.getAttribute("fill")));
  t.check("each has its number and its place in the session", all("rect[data-tip]").map((r, i) => r.dataset.tip.includes(say("Focus {v} %", { v: focus[i][0] })) && r.dataset.tip.includes(say("game {k} of the session", { k: [1, 2, 3, 1, 2][i] }))).every(Boolean), all("rect[data-tip]").map((r) => r.dataset.tip));
  const note = (k) => app.run(`focusNoteHtml(games[${k}])`);
  t.check("two low games in a row in a session ask for a break, one does not", !note(1) && !note(4) && (put([FG[1], FG[4]].map((g) => Object.assign({}, g, { seal: Object.assign({}, g.seal, { sess: 7 }) }))), !!note(1) && !note(0)));
  put(FG);
  show("focusPanelNew()");
  t.check("the latest session's games are told", text().includes(say("Latest session: {list}", { list: "95 · 60" })), text());
  put(FG.slice(0, 2));
  t.check("under three games there is no Focus tab yet", app.run("focusPanelNew()") === "");
  // what moves it: the first game of a session at 80, the second at 125
  put(run(24, (i) => gameOf({ at: noon(40 - i) , rows: i % 2 ? 6 : 8, cols: i % 2 ? 6 : 8, seal: { focus: (i % 2 ? 125 : 80) + (i % 3), focusLo: 70, focusHi: 130, sess: i >> 1 } })));
  show("focusFactorsHtml(games, sessionIndex(games))");
  const rowsOf = () => all(".frow").map((r) => [r.querySelector(".fl").textContent, r.querySelector(".fv").textContent]);
  t.check("what moves your Focus: the game in the session and the size, with how many games", same(rowsOf(), [[say("1st game") + "12", "81"], [say("2nd game") + "12", "126"], ["6×612", "126"], ["8×812", "81"]]), rowsOf());
  const place = (r) => parseFloat(r.querySelector("b").getAttribute("style").match(/left:([\d.]+)/)[1]);
  t.check("... each at its place on the line, the low ones marked", place(all(".frow")[0]) < place(all(".frow")[1]) && all(".frow b")[0].classList.contains("low") && all(".frow b")[1].classList.contains("high"));

  // ---------- The seal, and a time against your normal
  put([gameOf({ seal: { perf: 5.5, skill: 5, perfLo: 5, perfHi: 6, skillLo: 4.8, skillHi: 5.2, focus: 104, focusLo: 95, focusHi: 113, sess: 1 } })]);
  show("sealHtml(games[0].seal)");
  t.check("the seal has the three numbers, and names them", same(all("b, .sr > span").map((x) => x.textContent), [5.5, 5].map((v) => app.run(`gr1(${v})`)).concat("104")) && all(".seal")[0].getAttribute("aria-label").includes(say("Focus {v} %", { v: 104 })), text());
  show("sealHtml({ focus: 97 })");
  t.check("with Focus alone it is one number", text() === "97" && all(".seal.one").length === 1, text());
  show("sealHtml(null)");
  t.check("without either it is the stamp", text() === "解");
  app.run("sealSheet(games[0])");
  t.check("a tap tells the ranges", ["5–6", "4.8–5.2"].every((x) => app.text("#sheetBody").includes(x.split("–").map((v) => app.run(`gr1(${v})`)).join("–"))) && app.text("#sheetBody").includes("95–113"), app.text("#sheetBody"));
  app.tap("#sealStats");
  await app.until("view === 'stats'");
  t.check("and leads to the statistics", app.run("ui.statsTab") === "skill");
  app.run("go('home')");
  const EX = { median: 100, lo: 70, hi: 160, place: 0.7 };
  show(`timeMeterHtml(90000, ${js(EX)})`);
  t.check("a time in words: the expected one, your normal and its place in it", text().startsWith(app.run("fmt(90000)")) && text().includes(say("Faster than {n} % of your normal.", { n: 70 })) && text().includes(app.run("estFmt(70)")) && text().includes(app.run("estFmt(160)")), text());
  const draws = run(100, (i) => 60 + i);
  show(`timeMeterHtml(90000, ${js(Object.assign({}, EX, { median: 110, draws }))}, { shape: true })`);
  const [axis, zero, ref, you] = all("svg line"),
    shape = all("polygon")[0].getAttribute("points").split(" ").map((p) => p.split(",").map(Number)),
    fat = shape.slice(0, 91).reduce((a, p) => (p[1] < a[1] ? p : a));
  t.check("the solved page's shape: your time and the expected one on one scale from zero", near(num(you, "x1") / num(ref, "x1"), 90 / 110, 0.002) && num(zero, "x1") === 0 && num(axis, "x2") === 100, [num(you, "x1"), num(ref, "x1")]);
  t.check("... thick where most of the games are", fat[0] > num(you, "x1") * (60 / 90) && fat[0] < num(you, "x1") * (160 / 90), fat);
  show(`timeMeterHtml(30000, { median: 60 }, { label: "limit" })`);
  const wide1 = (s) => parseFloat(all(s)[0].getAttribute("style").match(/(?:width|left):([\d.]+)/)[1]);
  t.check("a timed trial's bar: half the limit is half the way to it", near(wide1(".tm-fill") * 2, wide1(".tm-ref"), 0.11) && !text().includes("%"), text());

  // ---------- The dots: a shape for each aid, hollow with a hint
  const shapes = app.read('AIDS.map((x, a) => [aidShape(10, 10, a, false, "red"), aidShape(10, 10, a, true, "red")])'),
    outline = (s) => s.replace(/(fill|stroke|stroke-width)="[^"]*"/g, "");
  t.check("each aid has a shape of its own", new Set(shapes.slice(0, app.run("AID.HINT")).map(([s]) => outline(s))).size === app.run("AID.HINT"), shapes.map(([s]) => s));
  t.check("with a hint the same shape is hollow", shapes.every(([a, b]) => outline(a) === outline(b) && a.includes('fill="red"') && b.includes('stroke="red"') && !b.includes('fill="red"')));

  // ---------- Skill over time: a dot for each day, at the day's middle Performance
  const perf = [[4, 5, 9], [6], [2, 3]], // three days
    SG = perf.flatMap((ps, d) => ps.map((p, k) => gameOf({ at: noon(20 - 5 * d) + k * 60000, seal: { perf: p, skill: 5 + d, skillLo: 4.5 + d, skillHi: 5.5 + d } })));
  put(SG);
  show("skillChart(games, { grade: 7, lo: 6.5, hi: 7.5 })");
  const pd = all("circle").filter((c) => num(c, "r") < 5);
  t.check("Skill over time: one dot a day, by date", pd.length === 3 && near(num(pd[1], "cx") - num(pd[0], "cx"), num(pd[2], "cx") - num(pd[1], "cx"), 0.5), pd.length);
  const line = all("polyline")[0].getAttribute("points").split(" ").map((p) => +p.split(",")[1]),
    unit = line[0] - line[1]; // one grade
  t.check("... at the day's middle game, on the same scale as the line", unit > 0 && near(num(pd[0], "cy"), line[0], 0.01) && near(num(pd[1], "cy"), line[1], 0.01) && near(num(pd[2], "cy") - line[2], (7 - 2.5) * unit, 0.01), [pd.map((c) => num(c, "cy")), line]);
  t.check("... and orange under its range", same(pd.map((c) => c.getAttribute("fill")), ["var(--ink)", "var(--ink)", "var(--warn)"]));
  t.check("... with what it says", all("circle[data-tip]")[0].dataset.tip.includes(say("{n} games", { n: 3 })), all("circle[data-tip]")[0].dataset.tip);
  show("skillChart(games.slice(0, 2), null)");
  t.check("on fewer than three days each game has its own", all("circle").filter((c) => num(c, "r") < 5).length === 2);

  // ---------- Debug: the model against your games
  const DG = run(40, (i) => gameOf({ at: noon(60 - i), rows: i % 2 ? 6 : 8, cols: i % 2 ? 6 : 8, ms: 100000 + 1000 * i, value: 2 + (i % 5), np: 2 + (i % 5), seal: { perf: 5 + (i % 2 ? 0.5 : -0.25), skill: 5, level: 4.5, speed: 0.5, focus: i % 4 ? 100 : 60, focusLo: i % 4 ? 90 : 50, focusHi: i % 4 ? 110 : 70, fed: 50 + i, place: i / 40, expected: 120, nAway: i < 4 ? 1 : 0, sess: i } }));
  put(DG);
  show("sizeTable(games)");
  const sizes = all("tr").slice(1).map((r) => [...r.querySelectorAll("td")].slice(0, 3).map((c) => c.textContent.split(" ")[0]));
  t.check("Performance against Skill by size, small boards first", same(sizes, [["6×6", "20", app.run("dec(0.5, 2)")], ["8×8", "20", app.run("d1(-0.25, 2)")]]), sizes);
  show("placeHtml(games)");
  const calm = all('rect[fill="var(--you)"]').map((r) => num(r, "height"));
  t.check("where your times fall: ten bars, as high as their games", calm.length === 10 && calm[0] === 0 && calm.slice(1).every((h) => near(h, calm[1], 1e-6)) && all('rect[fill="var(--warn)"]').length === 1, calm);
  t.check("... and the share inside the middle 80 %, without the interrupted ones", text().includes(say("Without interruptions: {a} of {b} games inside your normal's middle 80 % ({pct} %)", { a: 33, b: 36, pct: 92 })), text());
  show("partsHtml(games)");
  const [level, skill] = all("polyline").map((p) => p.getAttribute("points").split(" ").map((x) => +x.split(",")[1]));
  t.check("Skill's two parts: Skill lies its speed above the level", level.length === 40 && skill.every((y, i) => y < level[i]));
  show("debugPanel()");
  const quick = DG.filter((g) => g.ms / 1000 < 120).length;
  if (fitted) t.check("expected against actual: how many were faster", text().includes(say("Faster than expected: {a} of {b} ({pct} %)", { a: quick, b: 40, pct: Math.round((100 * quick) / 40) })), text().slice(0, 1500));
  t.check("no holes on Debug", !holed(text()), text().match(/.{0,40}(undefined|NaN|null|\{\w+\}).{0,40}/));
  // the scatter itself: a known point on known axes, and the bins' medians
  show(`fitScatter([{ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 5, y: 5, ring: true }], { x0: 0, x1: 10, y0: 0, y1: 10, ref: 5, label: "l", axes: "a" })`);
  const [p0, p1, p2] = all("svg circle").map((c) => [num(c, "cx"), num(c, "cy")]);
  t.check("a point in the middle is drawn in the middle, on the line there", near(p2[0], (p0[0] + p1[0]) / 2) && near(p2[1], (p0[1] + p1[1]) / 2) && all("line[stroke-dasharray]").some((l) => near(num(l, "y1"), p2[1])) && all('circle[stroke="var(--warn)"]').length === 1, [p0, p1, p2]);
  const bins = app.read(`binMedians(${js([1, 2, 3, 9].map((y, i) => ({ x: i < 3 ? 1 : 5, y })))}, [0, 2, 4, 6], false, (a, b, m) => a + "-" + b + ":" + m.n)`);
  t.check("medians by bin: empty bins are left out", same(bins.map((b) => [b.x, b.m, b.n, b.tip]), [[1, 2, 3, "0-2:3"], [5, 9, 1, "4-6:1"]]), bins);

  // ---------- The techniques: what each costs, from the steps
  const slow = (s) => run(30, (i) => (i % 6 === 5 ? [HARD, s] : [EASY, 4])),
    CG = run(12, (i) => gameOf({ at: noon(5) + i * 1800e3 }, slow(i % 4 ? 30 : 400)));
  put(CG);
  show("ladderHtml(ST.R)");
  const rows = all(".lad").map((r) => [r.querySelector(".lname").textContent, ...r.querySelectorAll("span, b").slice(1, 4).map((x) => x.textContent)]),
    rowOf = (L) => rows.find((r) => r[0] === app.run(`TT.name(${L})`));
  t.check("the techniques: your usual time, how often stuck, and what it costs a game", rows.length === 2 && rowOf(EASY)[1] === app.run("fmtS(4)") && rowOf(EASY)[2] === "0 %" && rowOf(HARD)[1] === app.run("fmtS(30)") && rowOf(HARD)[2] === "25 %", rows);
  t.check("the easy numbers come first", rows[0][0] === app.run(`TT.name(${EASY})`));
  show("practiseHtml()");
  t.check("and the one you get stuck in is the one to practise", all("[data-train]").length === 1 && +all("[data-train]")[0].dataset.train === HARD && text().includes("25 %"), text());

  // ---------- Curiosities
  const cu = (f, C) => show(`${f}(${js(C)})`);
  cu("cuSlowest", { slowest: { bands: [{ band: 3, n: 9, even: 0.1, fam: [0, 0.2, 0.1, 0, 0, 0] }, { band: 6, n: 7, even: 0.08, fam: [0, 0.1, 0.1, 0.4, 0, 0] }] } });
  const bars = all("rect").map((r) => num(r, "height") + 1),
    high = bars[0] / 0.2;
  t.check("Two moves decide the game: each bar as high as its share", bars.length === 5 && [0.2, 0.1, 0.1, 0.1, 0.4].every((v, i) => near(bars[i], v * high, 0.01)), bars);
  const even = all('line[stroke-width="2.5"]').map((l) => all("line")[0].getAttribute("y1") - num(l, "y1"));
  t.check("... with a line where two moves of many would be, if all took alike", near(even[0], 0.1 * high, 0.01) && near(even[1], 0.08 * high, 0.01), even);
  t.check("... and it is said: 30 and 60 %", text().includes(say("They take {p} % of the time at grade {a} and {q} % at grade {b}.", { a: 3, p: 30, b: 6, q: 60 })), text());
  cu("cuTrail", { trail: { wait: [1, 2, 3, 4, 5].map((k) => ({ k, sec: k, n: 1200 })), fresh: [], share: [0.5, 0.2, 0.1, 0.1, 0.1] } });
  const trail = all("svg circle").map((c) => num(c, "cy"));
  t.check("The trail of your eye: twice the seconds is twice the height", trail.length === 5 && near(trail[0] - trail[1], trail[3] - trail[4], 0.01) && trail[0] > trail[1], trail);
  t.check("... from next door to five cells away", text().includes(say("A single next door to your last number takes you {a}, one five cells away or more {b}.", { a: app.run("fmtS(1)"), b: app.run("fmtS(5)") })), text());
  const last = app.run("CU.SEARCH.length - 1"),
    bin = (k, n, wrong) => ({ k, n, wrong, share: wrong / n }),
    tries = [{ n: 1000, wrong: 10, bins: [bin(0, 500, 5), bin(1, 500, 5)] }, { n: 500, wrong: 20, bins: [bin(1, 300, 4), bin(last, 200, 16)] }, { n: 100, wrong: 14, bins: [bin(1, 50, 2), bin(last, 50, 12)] }];
  cu("cuWrong", { tries, stumble: { usual: 2, stood: 0.2, wrong: [1, 2, 3, 4].map((k) => ({ k, sec: 6 - k, n: 50 })), away: [] }, totals: { wrongPer100: 1.5 } });
  t.check("When numbers go wrong: 1 % with a single ready, 28 of 250 after the longest searches", text().includes(say("With a single ready, {a} % of your numbers are wrong. When the board needed more and you searched for over {s} seconds: {b} %.", { a: app.run("dec(1, 1)"), s: app.run(`CU.SEARCH[${last}]`), b: app.run("dec(11.2, 0)") })), text());
  t.check("... and then: the first easy number after it", text().includes(say("The first easy number after a wrong one takes you {w} (your usual is {u}).", { w: app.run("fmtS(5)"), u: app.run("fmtS(2)") })) && text().includes(say("While a wrong number stands, {p} % of the numbers you place are wrong too (otherwise {q} %).", { p: 20, q: app.run("dec(1.5, 1)") })), text());
  const none = { hard: [0, 0, 0, 0, 0, 0], ahead: 0 };
  cu("cuMiddle", { middle: run(10, (i) => Object.assign({}, none, { easy: 2 + i / 10 }, i === 4 ? { hard: [0, 0, 6, 2, 0, 0] } : i === 7 ? { ahead: 4 } : {})) });
  t.check("The middle of the puzzle: where the hard steps and the thinking ahead come most", text().includes(say("Most hard steps come at {a}–{b} %.", { a: 40, b: 50 })) && text().includes(say("You think ahead most at {a}–{b} %.", { a: 70, b: 80 })) && text().includes(say("An easy number takes you {a} at the start and {b} at the end.", { a: app.run("fmtS(2)"), b: app.run("fmtS(2.9)") })), text());
  const stack = all("rect").map((r) => num(r, "height"));
  t.check("... stacked by how many", stack.length === 3 && near(stack[0], 3 * stack[1], 0.01) && near(stack[2], 2 * stack[1], 0.01), stack);
  cu("cuQuick", { quick: [{ f: "crowd", levels: [{ l: 5, sec: 8, n: 90 }, { l: 0, sec: 2, n: 90 }, { l: 2, sec: 4, n: 90 }] }, { f: "inner", levels: [{ l: 0, sec: 4, n: 9 }, { l: 1, sec: 4.4, n: 9 }] }] });
  const q = all("svg circle").map((c) => num(c, "cx"));
  t.check("What makes a number quick: from the quickest to the slowest, twice as long as far each time", near(q[2] - q[1], q[0] - q[2], 0.01) && q[1] < q[2] && text().includes(app.run("fmtS(2)")) && text().includes(app.run("fmtS(8)")), q);
  cu("cuFastest", { fastest: { "9×9": { 3: { ms: 240000, end: "2026-12-01T12:00:00Z" } }, "6×6": { 3: { ms: 61000, end: "2026-12-02T12:00:00Z" }, 5: { ms: 120000, end: "2026-12-03T12:00:00Z" } } }, beaten: null });
  const fast = all("tr").map((r) => [...r.querySelectorAll("th, td")].slice(1).map((c) => c.textContent));
  t.check("Your fastest solves: small boards first, and a dash where there is none", same(fast, [["6×6", "9×9"], [61, 240].map((s) => app.run(`fmtS(${s})`)), [app.run("fmtS(120)"), "–"]]), fast);

  // ---------- Long texts fold: the first sentence stays, the rest is behind More
  const words = "This is one sentence of a card. " + "And here is more about it, at some length. ".repeat(4);
  draw(`<div class="panelcard"><p>${words}</p><p>Short.</p></div>`);
  app.run('foldLong(document.getElementById("probe"))');
  t.check("a long introduction keeps its first sentence, and loses none of its words", all("details.lead").length === 1 && all("details.lead summary")[0].textContent.startsWith("This is one sentence of a card.") && !all("details.lead summary")[0].textContent.includes("And here") && all("details.lead p")[0].textContent.trim() === words.slice(32).trim() && all(".panelcard > p").length === 1, app.run('document.getElementById("probe").innerHTML'));
  app.run('document.getElementById("probe").remove()');

  // ---------- The tabs, with a record built from the games
  const mixed = run(45, (i) => gameOf({ at: noon(70 - i) + (i % 3) * 600e3, hints: i % 9 === 8 ? 1 : 0, hintTechs: i % 9 === 8 ? [app.run(`TT.targetMethod ? TECHS.methods.findIndex((m, k) => TT.unitOf(k) === ${HARD}) : 0`)] : [], value: 2 + (i % 6), np: 2 + (i % 6), rows: i % 2 ? 6 : 8, cols: i % 2 ? 6 : 8 }, run(30, (k) => (k % 7 === 6 ? [HARD, i % 6 > 3 && k === 13 ? 500 : 25 + (i % 5)] : [EASY, 3 + ((i + k) % 3), k === 9 && i % 4 === 0 ? 1 : 0]))));
  app.run(`games = ${js(mixed)}; saveGames(); settings.debug = true; ST.R = undefined; statReset(); go("stats")`);
  await app.until("ST.R && !ST.busy");
  t.check("every game has its seal from the record", app.run("games.filter((g) => g.seal).length") > 30, app.run("games.filter((g) => g.seal).length"));
  t.check("and the model had no errors", !app.run("ST.R.err"), app.read("ST.R.err"));
  for (const tab of app.read("statTabs().map(([k]) => k)")) {
    app.tap(`#statTabs [data-k="${tab}"]`);
    const body = app.text("#statsBody");
    t.check("each tab opens, and has something on it", app.run("ui.statsTab") === tab && body.length > 300, [tab, body.length]);
    t.check("... without holes, in the texts and in the drawings", !holed(body) && !/NaN|undefined|Infinity/.test(app.run('$("statsBody").innerHTML')), [tab, app.run('$("statsBody").innerHTML').match(/.{0,60}(undefined|NaN|Infinity).{0,40}/)]);
  }
  app.tap('#statTabs [data-k="skill"]');
  t.check("the hints are counted by technique", app.all("#statsBody .barrow").some((r) => r.querySelector(".cnt").textContent === "5" && r.querySelector(".name").textContent === app.run(`TT.name(${HARD})`)), app.all("#statsBody .barrow").map((r) => r.textContent));
  if (fitted) {
    t.check("Skill is told with its range, and the struggle curve comes with it", app.text("#statsBody").includes(say("Struggles by grade")) && app.all("#statsBody .hval small").length > 0, app.text("#statsBody").slice(0, 300));
    app.tap('#statTabs [data-k="overblik"]');
    app.tap('#statsBody .idx[data-tab="fokus"]');
    t.check("a tap on an index opens its tab", app.run("ui.statsTab") === "fokus");
  } else t.check("without a reference of its own there is no Skill", !app.text("#statsBody").includes(say("Struggles by grade")));
  process.exit(t.end(app) ? 0 : 1);
})().catch((e) => {
  console.log("FAIL ", e.stack);
  process.exit(1);
});
