"use strict";
// Reads exports the way the app imports them: each export's data moved to this version first, by the app's own steps
// (data.js dataUpgrade, 28 Nov 2026; for example an export from before the levels were renumbered on 26 Nov, where the
// old levels 4–12 are now 5–13). Then the exports are merged: per game the version that kept the most (its moves, else
// its step log, else its per-move summary), the newest export on a tie. fit_reference.py and moves.py read them through
// this file. The step log (statmodel.js smStepLog) is what a game keeps of its moves when the app clears them, since
// 16 Dec. 2026: the statistics read it as the moves; only moves are analysed again.
//
// Every game is graded anew with today's weights when it was graded with others (grade.js regradeGame, as the app does
// at start, main.js regradeOld; 17 Dec. 2026: before, the tools read the grades the export was made with).
// Games that keep their moves are analysed again with today's solver when their analysis is older than the weights
// (g.rfit, as the app does at start, main.js reanalyseOld), so each move's technique is the one the newest solver
// finds. The analysis reads the moves as the app's does (route.js routeRaw: with the stops of the clock and Suppose's
// events) and judges them against your typical times per scope, from the games' analyses before it (route.js
// routeTypical, as the app's typicalTimes; 17 Dec. 2026: before, the tools had neither, so a search cut by a stop of the
// clock was not judged away here, and a long step that needed neighbour elimination never was). The results are kept in
// tools/stats/.cache, by game and the analysis's version (routeVer), as a game's moves never change.
const fs = require("fs");
const path = require("path");
const { load } = require("../lib/load");
const APPS = {};
const app = (game) =>
  (APPS[game] =
    APPS[game] ||
    load(game, "return { dataUpgrade, E: engineFactory(), gameGradeStale, regradeGame, gradeFor, analyzeRoute, routeSummary, routeRaw, routeTypical, decodePuzzle, GW, routeVer, smStepLog };", {
      extra: ["shared/js/data.js"],
    }));
const gameOf = (d) => (d.app === "sudoku" ? "sudoku" : "suguru");
const upgrade = (d) => app(gameOf(d)).dataUpgrade(d, d.dataV || (d.levelsV >= 2 ? 2 : 1));
const CACHE = path.join(__dirname, ".cache");
function reanalyse(game, list) {
  const A = app(game),
    file = path.join(CACHE, "routes-" + game + "-" + A.routeVer() + ".json");
  let cache = {};
  try {
    cache = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {}
  let fresh = 0;
  // your typical seconds per level, per scope (4×4 or not, as core.js isMicro), from the analyses as they stand
  const micro = (g) => g.rows * g.cols <= 16,
    typ = {};
  for (const m of [true, false]) {
    const t = A.routeTypical(list.filter((g) => micro(g) === m));
    typ[m] = Object.fromEntries(Object.entries(t).map(([L, x]) => [L, x.med]));
  }
  for (const g of list) {
    if (!g.moves || !g.moves.length || !g.code || g.rfit === A.routeVer()) continue;
    if (!cache[g.id]) {
      try {
        const d = A.decodePuzzle(g.code),
          u = A.E.createSolver(A.E.makeGeometry(d.rows, d.cols), d.region).uniqueSolution(d.givens);
        const out = A.analyzeRoute(A.E, Object.assign({}, d, { solution: Array.from(u.solution) }), A.routeRaw(g.moves), null, typ[micro(g)]);
        cache[g.id] = out.map((m) => {
          const o = Object.assign({}, m);
          for (const k in o) if (o[k] === undefined) delete o[k];
          return o;
        });
        fresh++;
      } catch (e) {
        cache[g.id] = null;
      }
    }
    if (cache[g.id]) {
      g.moves = cache[g.id];
      g.route = A.routeSummary(g.moves);
      g.rfit = A.routeVer();
    }
  }
  if (fresh) {
    fs.mkdirSync(CACHE, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(cache));
  }
}
function loadExports(paths) {
  const docs = paths
    .filter((p) => p.endsWith(".json"))
    .map((p) => JSON.parse(fs.readFileSync(p, "utf8")))
    .filter((d) => !d.test) // made in test mode: not real play
    .sort((a, b) => ((a.exported || "") < (b.exported || "") ? -1 : 1));
  const best = {};
  for (const d of docs.map(upgrade)) {
    for (const g of d.history || []) {
      const rank = g.moves && g.moves.length ? 3 : g.stepLog ? 2 : g.route && g.route.ctx ? 1 : 0;
      if (rank && rank >= ((best[g.id] && best[g.id][0]) || 0)) best[g.id] = [rank, g];
    }
  }
  const list = Object.values(best)
    .map((x) => x[1])
    .sort((a, b) => Date.parse(a.end) - Date.parse(b.end));
  if (docs.length) {
    const A = app(gameOf(docs[docs.length - 1]));
    for (const g of list)
      if (A.gameGradeStale(g))
        try {
          if (!A.regradeGame(A.E, g)) g.noRegrade = 1;
        } catch (e) {
          g.noRegrade = 1;
        }
    reanalyse(gameOf(docs[docs.length - 1]), list);
  }
  return list;
}
// The same, with each game's step log made from its moves where it has them (the app's own reading: the techniques,
// the error marking), and its grade as played (grade.js gradeFor, as the statistics read it), so a tool reads every
// game one way: moves.py
function loadSteps(paths) {
  const list = loadExports(paths),
    A = app(gameOf(JSON.parse(fs.readFileSync(paths.filter((p) => p.endsWith(".json")).slice(-1)[0], "utf8"))));
  for (const g of list) {
    if (g.moves) g.stepLog = A.smStepLog(g) || g.stepLog;
    g.played = A.gradeFor(g);
  }
  return list;
}
module.exports = { loadExports, loadSteps };
// node tools/stats/exports.js OUT.json EXPORT.json ...: the merged history, as the app would hold it (browser tests). Store
// it with the data's version (<game>.dataV, data.js DATA_V): history without one is taken for the oldest version, and
// its levels are renumbered again (16 Dec. 2026: a test copy read Skill 7.31 for 6.92 that way)
if (require.main === module) {
  const [out, ...paths] = process.argv.slice(2);
  const h = loadExports(paths);
  h.forEach((g) => delete g.seal);
  fs.writeFileSync(out, JSON.stringify(h));
  console.log(h.length, "games,", h.filter((g) => g.moves).length, "with moves,", h.filter((g) => !g.moves && g.stepLog).length, "with a step log");
}
