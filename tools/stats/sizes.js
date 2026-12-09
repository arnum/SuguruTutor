"use strict";
// The board-size check (TUNING.md, "Statistics: board size"; run with every new export, CLAUDE.md): Performance − Skill
// and Focus by board size, after the first 40 games, as the app has them and with the "away" moves counted as ordinary
// ones (an away move's time is in Performance but not in Skill, so games with an interruption sit low whatever the
// size). The rule: a size term in the reference if 7×7 stays more than 0.15 below the others with about 60 games on it.
//   node tools/stats/sizes.js EXPORT.json [EXPORT.json …]
const { load } = require("../lib/load");
const { loadExports } = require("./exports");
const M = load("suguru", "return { statRebuild };");
const paths = process.argv.slice(2).filter((a) => a.endsWith(".json"));
if (!paths.length) {
  console.error("usage: node tools/stats/sizes.js EXPORT.json [EXPORT.json …]");
  process.exit(1);
}
const list = loadExports(paths);
const plain = JSON.parse(JSON.stringify(list));
plain.forEach((g) => (g.moves || []).forEach((m) => delete m.away));
const seals = M.statRebuild(list).seals,
  sealsP = M.statRebuild(plain).seals;
const med = (a) => (a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : NaN);
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const se = (a) => Math.sqrt(a.reduce((x, y) => x + (y - mean(a)) ** 2, 0) / Math.max(1, a.length - 1) / a.length);
const by = {};
list.slice(40).forEach((g) => {
  const s = seals[g.id],
    p = sealsP[g.id];
  if (!s || s.perf == null) return;
  const k = g.cols + "×" + g.rows;
  const b = (by[k] = by[k] || { d: [], dp: [], focus: [], grade: [], away: 0 });
  b.d.push(s.perf - s.skill);
  if (p && p.perf != null) b.dp.push(p.perf - p.skill);
  if (s.focus != null) b.focus.push(s.focus);
  b.grade.push(g.value || 0);
  if ((g.moves || []).some((m) => m.away)) b.away++;
});
const f = (x) => (x >= 0 ? "+" : "") + x.toFixed(2);
console.log(`${list.length} games; after the first 40, with a Performance:`);
for (const k of Object.keys(by).sort()) {
  const b = by[k];
  console.log(
    `  ${k}: ${b.d.length} games, Performance − Skill ${f(med(b.d))} (mean ${f(mean(b.d))} ± ${se(b.d).toFixed(2)}); ` +
      `away moves counted as ordinary ${f(med(b.dp))}; Focus ${med(b.focus).toFixed(0)}; grade ${med(b.grade).toFixed(1)}; ` +
      `${b.away} with an away move`,
  );
}
const n7 = by["7×7"] ? by["7×7"].d.length : 0,
  others = ["5×5", "6×6"].flatMap((k) => (by[k] ? by[k].dp : [])),
  gap = by["7×7"] ? med(by["7×7"].dp) - med(others) : NaN;
console.log(
  `7×7 against 5×5 and 6×6 (away counted as ordinary): ${f(gap)} with ${n7} games on 7×7. ` +
    (n7 < 60 ? "Not enough games on 7×7 yet (about 60)." : gap < -0.15 ? "More than 0.15 below: add a size term." : "Within 0.15: no size term."),
);
