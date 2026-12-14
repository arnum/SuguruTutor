"use strict";
// Reads exports the way the app imports them: each export's data moved to this version first, by the app's own steps
// (data.js dataUpgrade, 28 Nov 2026; for example an export from before the levels were renumbered on 26 Nov, where the
// old levels 4–12 are now 5–13). Then the exports are merged: per game the version that kept the most (its moves, else
// its per-move summary), the newest export on a tie. fit_reference.py and moves.py read them through this file.
//
// Games that keep their moves are analysed again with today's solver when their analysis is older than the weights
// (g.rfit, as the app does at start, main.js reanalyseOld), so each move's technique is the one the newest solver
// finds. Without your typical times (the app passes them; they only decide which way a long move most likely went).
// The results are kept in tools/stats/.cache, by game and weights' version, as a game's moves never change.
const fs = require("fs");
const path = require("path");
const { load } = require("../lib/load");
const APPS = {};
const app = (game) =>
  (APPS[game] =
    APPS[game] ||
    load(game, "return { dataUpgrade, E: engineFactory(), analyzeRoute, routeSummary, decodePuzzle, GW, routeVer };", { extra: ["shared/js/data.js"] }));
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
  for (const g of list) {
    if (!g.moves || !g.moves.length || !g.code || g.rfit === A.routeVer()) continue;
    if (!cache[g.id]) {
      try {
        const d = A.decodePuzzle(g.code),
          u = A.E.createSolver(A.E.makeGeometry(d.rows, d.cols), d.region).uniqueSolution(d.givens);
        const raw = [];
        g.moves.forEach((m) => {
          if (m.hint) raw.push({ hint: m.hint, hc: m.c, t: m.hintT != null ? m.hintT : m.t });
          raw.push({ c: m.c, v: m.v, t: m.t, h: m.cls === "hint" ? 1 : 0 });
        });
        const out = A.analyzeRoute(A.E, Object.assign({}, d, { solution: Array.from(u.solution) }), raw, null, null);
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
      const rank = g.moves && g.moves.length ? 2 : g.route && g.route.ctx ? 1 : 0;
      if (rank && rank >= ((best[g.id] && best[g.id][0]) || 0)) best[g.id] = [rank, g];
    }
  }
  const list = Object.values(best)
    .map((x) => x[1])
    .sort((a, b) => Date.parse(a.end) - Date.parse(b.end));
  if (docs.length) reanalyse(gameOf(docs[docs.length - 1]), list);
  return list;
}
module.exports = { loadExports };
// node tools/stats/exports.js OUT.json EXPORT.json ...: the merged history, as the app would hold it (browser tests)
if (require.main === module) {
  const [out, ...paths] = process.argv.slice(2);
  const h = loadExports(paths);
  h.forEach((g) => delete g.seal);
  fs.writeFileSync(out, JSON.stringify(h));
  console.log(h.length, "games,", h.filter((g) => g.moves).length, "with moves");
}
