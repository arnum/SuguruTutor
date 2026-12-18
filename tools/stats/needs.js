"use strict";
// What the tuning items still need, counted from exports (7 Dec. 2026). Prints one line per item: what it needs, what
// the exports hold, and whether it has enough. The summary at the top of TUNING.md is copied from this, and is
// brought up to date with every new export (CLAUDE.md).
//   node tools/stats/needs.js EXPORT.json [EXPORT.json …]   (every Suguru export you have: they are merged as in the app)
const fs = require("fs");
const { load } = require("../lib/load");
const { loadExports } = require("./exports");
const A = load("suguru", "return { TT, SM, statRebuild, smSteady, smSpreadOf, gradeFor };");
const paths = process.argv.slice(2);
if (!paths.length) {
  console.error("usage: node tools/stats/needs.js EXPORT.json [EXPORT.json …]");
  process.exit(1);
}
const list = loadExports(paths);
const raw = paths.map((p) => JSON.parse(fs.readFileSync(p, "utf8"))).filter((d) => d.app !== "sudoku");
const newest = raw.reduce((a, d) => (!a || (d.exported || "") > (a.exported || "") ? d : a), null) || {};
const { R, seals } = A.statRebuild(list);
const TT = A.TT;
const byName = (n) => TT.list().find((c) => TT.lower(c) === n);
const sorted = list.slice().sort((a, b) => Date.parse(a.end) - Date.parse(b.end));
const rows = [];
const row = (item, need, have, enough) => rows.push({ item, need, have, ok: enough ? "enough" : "not yet" });

// price per link: hard steps found directly (not ahead, not a hint), with their length; from the moves, or the step log
// the app keeps when it clears them (statmodel.js smStepLog: D the technique found directly, len, own time)
const direct = (L) => {
  let n = 0;
  for (const g of list) {
    if (g.moves) for (const m of g.moves) n += (m.direct || 0) === L && (m.cls === "easy" || m.cls === "harder") && m.len && m.dt > 0 ? 1 : 0;
    else for (const e of g.stepLog || []) n += e[9] === L && e[7] && e[4] > 0 ? 1 : 0;
  }
  return n;
};
const wi = direct(byName("single-number what-if")),
  ch = direct(byName("single-number chain")),
  others = ["bivalue chain", "mixed chain", "what-if with singles", "both ways", "what-if with techniques"].map((n) => n + " " + direct(byName(n)));
row("Price per link", "about 150 single-number what-ifs and 150 single-number chains found directly", `${wi} and ${ch} (${others.join(", ")})`, wi >= 150 && ch >= 150);

// the mixed pair and mixed triple: finds in games (cued finds come later, from training)
const finds = (L) => (R.tech[L] ? R.tech[L].att.length : 0);
const mp = finds(byName("mixed pair")),
  mt = finds(byName("mixed triple"));
row("Mixed pair and mixed triple price", "about 30 finds of each", `${mp} and ${mt}`, mp >= 30 && mt >= 30);

// campaign: boards in the newest export's log
const camp = ((newest.campaign || {}).log || []).length;
row("Campaign rating numbers", "about 20 campaign boards", `${camp}`, camp >= 20);

// timed trial: boards per size
const tb = ((newest.trials || {}).boards || []).reduce((m, b) => ((m[b.cols + "×" + b.rows] = (m[b.cols + "×" + b.rows] || 0) + 1), m), {});
const sizes = Object.keys(tb);
row(
  "Timed trial limit per size",
  "about 10 trials on each size (needs the larger boards at higher levels)",
  sizes.length ? sizes.map((k) => `${k} ${tb[k]}`).join(", ") : "none",
  sizes.length > 1 && sizes.every((k) => tb[k] >= 10),
);

// steadiness: techniques with SM.STEADY.n finds, and how many get a word
const st = TT.list()
  .filter((c) => R.tech[c] && R.tech[c].att.length >= A.SM.STEADY.n)
  .map((c) => {
    const s = A.smSteady(R, c);
    return `${TT.lower(c)} ${A.smSpreadOf(R.tech[c].att).toFixed(2)}${s && s.word ? " (" + s.word + ")" : ""}`;
  });
row("Steadiness bars", "about 437 games (100 more than the 337 of 3 Dec.), and other players' exports", `${list.length} games; ${st.join(", ")}`, list.length >= 437);

// board size: games with a Performance, after the first 40
const by = {};
sorted.slice(40).forEach((g) => {
  const s = seals[g.id];
  if (!s || s.perf == null) return;
  const k = g.cols + "×" + g.rows;
  (by[k] = by[k] || []).push(s.perf - s.skill);
});
const med = (a) => (a && a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : NaN);
const n7 = (by["7×7"] || []).length;
row(
  "Board size",
  "about 60 games on 7×7 (then: a size term if 7×7 stays more than 0.15 below)",
  Object.keys(by)
    .sort()
    .map((k) => `${k} ${by[k].length} (${med(by[k]).toFixed(2)})`)
    .join(", "),
  n7 >= 60,
);

// the hint constants: games that took a hint since hints became events in the moves (27 Nov. 2026)
const hinted = list.filter((g) => g.end >= "2026-11-27" && g.hints > 0).length;
row("Hint constants (statistics)", "about 30 games with a hint since 27 Nov.", `${hinted}`, hinted >= 30);

// Suppose's price: games played with it (7 Dec. 2026)
// games played with Suppose: counted on the game (g.sups, since 7 Dec. 2026), or by the moves kept from one
const sup = list.filter((g) => g.sups || (g.moves || []).some((m) => m.sup || m.sps)).length;
row("Suppose's price in the grade", "about 30 games played with Suppose", `${sup}`, sup >= 30);

// the modes' progression: games from other levels (other players)
const lastSkill = sorted.map((g) => seals[g.id]).filter((x) => x && x.skill != null).pop();
row("Modes: a step rule that follows difficulty", "games from other levels: other players' exports", `your games only (Skill ${lastSkill ? lastSkill.skill.toFixed(1) : "?"})`, false);

// Skill's struggle threshold (LONG, 18 Dec. 2026): a sanity check, not a fit (fitted to the curve, any LONG fits
// itself): the level ("comfortable up to") should sit at or a little above the grades you choose yourself, the games
// without a mode, not the daily, over the last 14 days of play (TUNING.md)
const tEnd = sorted.length ? Date.parse(sorted[sorted.length - 1].end) : 0,
  chosen = sorted.filter((g) => !g.mode && !g.daily && !g.replay && A.gradeFor(g) && Date.parse(g.end) > tEnd - 14 * 86400e3).map((g) => A.gradeFor(g)).sort((a, b) => a - b),
  chosenMid = chosen.length ? chosen[chosen.length >> 1] : null,
  level = lastSkill && lastSkill.level != null ? lastSkill.level : null;
row(
  "Skill's struggle threshold: a sanity check",
  "the level at or up to a grade above the grades you choose (14 days)",
  `level ${level != null ? level.toFixed(1) : "?"}, you choose ${chosenMid != null ? chosenMid.toFixed(1) : "?"} (${chosen.length} games)`,
  level != null && chosenMid != null && chosen.length >= 10 && level >= chosenMid && level <= chosenMid + 1,
);

console.log(`Exports: ${paths.length} (newest ${String(newest.exported || "?").slice(0, 10)}), ${list.length} games, ${sorted[0] ? sorted[0].end.slice(0, 10) : "?"} to ${sorted.length ? sorted[sorted.length - 1].end.slice(0, 10) : "?"}`);
for (const r of rows) console.log(`- ${r.item.padEnd(42)} ${r.ok.padEnd(8)} has ${r.have}\n  ${"".padEnd(42)}          needs ${r.need}`);
