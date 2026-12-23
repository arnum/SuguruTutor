// Background work, so the screen does not freeze: generating puzzles, route analysis and training boards.
// Started from newgame.js (generation) and analysis.js (route analysis).
// tools/files.py writes this from web/files.json: the pure layers
importScripts(
  "app.js",
  "../../shared/js/build.js",
  "../../shared/js/lang/da.js",
  "../../shared/js/i18n.js",
  "../../shared/js/lz.js",
  "../../shared/js/icons.js",
  "game.js",
  "gradew.js",
  "statref.js",
  "statprof.js",
  "../../shared/js/kit.js",
  "engine.js",
  "../../shared/js/tutor.js",
  "../../shared/js/grade.js",
  "../../shared/js/rating.js",
  "code.js",
  "../../shared/js/route.js",
  "../../shared/js/statmodel.js",
  "../../shared/js/focus.js",
  "../../shared/js/skill.js",
  "../../shared/js/perf.js",
  "../../shared/js/curios.js",
  "../../shared/js/character.js",
  "../../shared/js/trytask.js",
  "../../shared/js/traingen.js",
);

const SE = engineFactory();

self.onmessage = (e) => {
  const d = e.data;
  if (d.type === "train") {
    self.postMessage({ type: "train", id: d.id, board: d.part ? findTry(SE, d) : findTrain(SE, d) });
    return;
  }
  if (d.type === "example") {
    self.postMessage({ type: "example", id: d.id, board: findExample(SE, d) });
    return;
  }
  if (d.type === "route") {
    self.postMessage({ type: "route", list: analyzeRoute(SE, d.puzzle, d.moves, d.typ) });
    return;
  }
  if (d.type === "rate") {
    self.postMessage({ type: "rate", list: rateMoves(SE, d.puzzle, d.moves, d.typ) });
    return;
  }
  let puzzle = generateGraded(SE, d, (tries, level, decimal) => self.postMessage({ type: "progress", tries, level, decimal }));
  // campaign and training: generateGraded starts the board where the technique is the next step (startAt)
  self.postMessage({ type: "done", puzzle });
};
