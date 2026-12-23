"use strict";
// Speed: what the player waits for, against a limit each. Not how fast it could be, but that nothing has become several
// times slower without anyone noticing. A computer's own speed is measured first with a fixed piece of work, and the limits go
// by it, so the test says the same on a slow computer. Each time is the best of several, and check.py runs this when the
// other tests are done.
//
//   node tools/test/speed.js suguru        (or sudoku; exit code 1 if anything is over its limit; -v: every time)
const page = require("./page"),
  { report } = require("./look"),
  BOARDS = require("./boards.json");
const game = process.argv[2] || "suguru",
  t = report(game + ", the speed");

// The fixed work: lists, bits and a sort, as in the tutor. REF: its time on the computer the limits were set on (23 Dec. 2026)
const REF = 11;
function work() {
  let x = 7;
  const m = new Map();
  for (let i = 0; i < 1500; i++) {
    const a = Array.from({ length: 40 }, () => (x = (x * 16807) % 2147483647) & 1023);
    const b = a.filter((v) => v & 5).sort((p, q) => p - q);
    m.set(x & 255, b.reduce((s, v) => s + (31 - Math.clz32(v & -v)), 0));
  }
  return m.size;
}
const time = (f) => ((t0) => (f(), performance.now() - t0))(performance.now());
const best = (f, n) => Math.min(...Array.from({ length: n }, () => time(f)));

(async () => {
  const app = page(game);
  await app.until("typeof go === 'function' && view === 'home'");
  best(work, 20); // (warmed up)
  const times = [];
  // code, run n times, may take so many ms on that computer [in Suguru, in Sudoku]. A limit is about four times what it took
  // there, and at least 5 ms.
  const within = (what, limits, code, n = 9) => {
    const ms = limits[game === "suguru" ? 0 : 1],
      slow = Math.max(1, best(work, 5) / REF), // measured beside it: the computer may have got busy
      took = best(() => app.run(code), n) / slow;
    times.push([what, took.toFixed(1), ms]);
    t.check(what + " takes no longer than it should", took <= ms, `${took.toFixed(1)} ms, the limit is ${ms}`);
  };

  // ---------- A record of 500 games: one really played, with its analysis, on 500 days
  app.run(`importCode(${JSON.stringify(BOARDS[game][1])})`);
  await app.until("view === 'game'");
  app.run(`{ const known = P.givens.slice(); for (let h; !solved && (h = tutor.easiest(known)); ) { clockAcc += 2000 + 3000 * TT.rank(h.hardestLevel); selected = h.cell; known[h.cell] = h.v; input(h.v); } }`);
  await app.until("solved && games.length === 1 && games[0].moves && !games[0].routePending && ST.R && !ST.busy && !ST.wait.length");
  await new Promise((r) => setTimeout(r, 100)); // the solved page is drawn once more with the analysis
  app.run(`closeSheet(); { const g = games[0], day = 864e5; games = Array.from({ length: 500 }, (_, i) => { const end = new Date(Date.now() - (501 - i) * day), o = structuredClone(g); return Object.assign(o, { id: "v" + i, end: end.toISOString(), day: dayKey(end), ms: g.ms + ((i * 7919) % 60000) }); }); games.slice(0, 300).forEach(dropMoves); ARCH_N = 0; }`);
  t.check("the record is there", app.run("games.length") === 500 && app.run("games.filter((g) => g.moves).length") === 200);

  // ---------- In a game, on the hardest board: every tap
  await app.until("$('sheet').hidden");
  app.run(`P = null; meta = null; importCode(${JSON.stringify(BOARDS[game][BOARDS[game].length - 1])})`);
  await app.until("view === 'game' && !solved && $('sheet').hidden");
  app.run("var free = P.givens.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0), at = 0");
  within("a number, and Undo", [8, 12], "at = (at + 1) % free.length; selected = free[at]; input(P.solution[selected]); undo()");
  within("another cell", [5, 5], "at = (at + 1) % free.length; select(free[at])");
  within("Autopencil on and off", [12, 15], "autoToggle(); autoToggle()");
  within("a hint at the start", [5, 5], "tutor.easiest(P.givens)");
  // the hardest hint on the way to the solution
  app.run("var worst = P.givens.slice(), cost = -1; { const k = P.givens.slice(); for (let h; (h = tutor.easiest(k)); k[h.cell] = h.v) { const r = TT.rank(h.hardestLevel); if (r > cost) (cost = r), (worst = k.slice()); } }");
  within("the hardest hint", [360, 1500], "tutor.easiest(worst)", 4);
  within("the grade of a puzzle", [420, 2200], "solveProfile(createTutor(G, P.region), P.givens)", 3);

  // ---------- After a game
  app.run("var mv = games[499].moves, pz = puzzleFromCode(games[499].code)");
  within("the route analysis", [8, 20], "rateMoves(E, pz, mv)", 4);
  within("saving 500 games", [16, 20], "saveGames()", 5);
  await app.until("ARCH_N > 0");
  within("the archive packed", [450, 650], "LZ.pack(JSON.stringify(games.slice(0, ARCH_N).map(archForm)))", 3);
  within("opening the record at start", [65, 100], "loadGames()", 5);

  // ---------- The screens, with that record
  app.run("go('stats')");
  await app.until("ST.R && !ST.busy && !ST.wait.length");
  within("home", [5, 6], "go('home')");
  within("New game", [5, 8], "go('new')");
  within("Practice", [5, 5], "go('practice')");
  within("Settings", [20, 45], "go('settings')");
  within("the overview", [20, 30], "statOverview()", 5);
  within("the week table", [8, 10], "weeksHtml()", 5);
  within("Curiosities", [1700, 2400], "withScope('main', () => curios(games, E, games))", 3);

  // ---------- A puzzle, made (always the same six)
  const s = game === "sudoku" ? 9 : 7;
  within("six new puzzles", [2000, 16000], `for (let i = 1; i < 7; i++) generateGraded(E, { rows: ${s}, cols: ${s}, level: 3, must: 0, seed: i * 77, budget: 1e9, lo: 0, hi: 9, nuance: "alle", kind: "alle", maxRegion: 5 }, () => {})`, 1);

  if (process.argv.includes("-v")) for (const [what, took, ms] of times) console.log(`${what.padEnd(32)} ${took.padStart(8)} ms   limit ${ms}`);
  process.exit(t.end(app) ? 0 : 1);
})();
