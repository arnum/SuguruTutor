#!/usr/bin/env node
// Fits the aid model "price" (grade.js AID_MODELS): each technique's price without pencil, on played games.
//
//   node tools/grade/fitprice.js export.json [--weights weights.json] [--game sudoku]
//
// The games: clean (solved, no hint, check or reveal) and played without pencil: fewer than 3 notes, or from before
// pencil use was recorded (the two sets features.js reports). The route does not depend on the aid model, so each
// puzzle is solved once and only graded again for each try.
// The aim: the grade without pencil follows log(time) as closely as it can: r within each set, weighted by its size.
// A coordinate search, 0.1 at a time, starting from every price at 0. A technique that is the heaviest step in fewer
// than MIN games has too little to go on and shares the price of the nearest one below it that has enough; singles
// keep 0, the floor of the scale.
// The prices must hold on games they were not fitted on: fitted on one set and tried on the other, and on alternate
// halves of the recorded games (in time order). Only if they beat every price at 0 in all four checks are they
// proposed; otherwise the proposal is 0, the effort no aid changes.
// "diff" (what the pencil saves) has no games to be fitted on yet; it is proposed so that the grade with pencil stays
// where the "terms" model has it today: per technique, the median over the export's puzzles whose heaviest step with
// pencil it is (the step that decides the grade).
// Prints all of this, and "aidPrice" for the weights file. It changes no file.
"use strict";
const fs = require("fs"),
  path = require("path");
const args = process.argv.slice(2);
if (!args.length) {
  console.error("usage: node tools/grade/fitprice.js export.json [--weights weights.json] [--game sudoku]");
  process.exit(1);
}
const opt = (k, d) => (args.indexOf(k) >= 0 ? args[args.indexOf(k) + 1] : d);
const GAMEID = opt("--game", "suguru"),
  weightsPath = opt("--weights", path.join(__dirname, GAMEID === "suguru" ? "weights.json" : GAMEID + ".json")),
  MIN = 20,
  STEP = 0.1,
  LO = -1,
  HI = 3;
const GWsrc = require("child_process").execFileSync("python3", ["-B", path.join(__dirname, "gen.py"), "--print-js", "--weights", weightsPath], { encoding: "utf8" });
const M = require("../lib/load").load(GAMEID, "return {E:engineFactory(),createTutor,solveProfile,gradeFromSteps,stepEffort,decodePuzzle,TT,GW};", {
  source: { [GAMEID + "/js/gradew.js"]: GWsrc },
});
const { TT, GW } = M;
const units = TT.list(); // this game's techniques, in the ladder's order
const id = (u) => TT.id(u);

// the games and their routes
const exp = JSON.parse(fs.readFileSync(args[0], "utf8"));
const all = (exp.history || exp.games || exp).filter((g) => g && g.code);
const routes = new Map();
const routeOf = (code) => {
  if (!routes.has(code)) {
    const d = M.decodePuzzle(code);
    routes.set(code, d ? M.solveProfile(M.createTutor(M.E.makeGeometry(d.rows, d.cols), d.region), d.givens) : null);
  }
  return routes.get(code);
};
const sets = { recorded: [], before: [], half1: [], half2: [] };
for (const g of all.slice().sort((a, b) => Date.parse(a.end) - Date.parse(b.end))) {
  if (!(g.solved && !g.hints && !g.checks && !g.revealed && g.ms > 0)) continue;
  if (g.pen != null && g.pen >= 3) continue;
  const st = routeOf(g.code);
  if (!st || !st.length) continue;
  const x = { st, t: Math.log(g.ms / 1000) };
  if (g.pen == null) sets.before.push(x);
  else {
    (sets.recorded.length % 2 ? sets.half2 : sets.half1).push(x);
    sets.recorded.push(x);
  }
}

const corr = (xs, ys) => {
  const n = xs.length,
    mx = xs.reduce((a, b) => a + b, 0) / n,
    my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0,
    sxx = 0,
    syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
  }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
};
const rOf = (set) => corr(set.map((x) => M.gradeFromSteps(x.st, "none").value), set.map((x) => x.t));
const score = (which) => {
  let s = 0,
    n = 0;
  for (const k of which) {
    s += sets[k].length * rOf(sets[k]);
    n += sets[k].length;
  }
  return s / n;
};

// which techniques get a price of their own: enough heaviest steps (with every price at 0)
GW.aidModel = "price";
GW.aidPrice = [GW.aidPrice[0].map(() => 0), GW.aidPrice[1].map(() => 0)];
const heaviest = new Map();
for (const x of sets.recorded.concat(sets.before)) {
  const ef = x.st.map((s) => M.stepEffort(s, "none").e);
  const u = TT.unitOf(x.st[ef.indexOf(Math.max(...ef))].T);
  heaviest.set(u, (heaviest.get(u) || 0) + 1);
}
const owner = new Map(); // unit -> the unit whose price it takes (itself or one below; null: singles, always 0)
let last = null;
for (const u of units) {
  if (TT.rung(u) <= 1) owner.set(u, null);
  else if ((heaviest.get(u) || 0) >= MIN || last == null) owner.set(u, (last = u));
  else owner.set(u, last);
}
const free = units.filter((u) => owner.get(u) === u);

// prices per unit -> GW.aidPrice[1] (without pencil), on every method of the unit and of the ones that share it
const setPrices = (p) => {
  for (const u of units) for (const m of TT.methods(u)) GW.aidPrice[1][m] = owner.get(u) == null ? 0 : p[owner.get(u)];
};
const zero = {};
for (const u of free) zero[u] = 0;
const fit = (which) => {
  const p = Object.assign({}, zero);
  setPrices(p);
  let best = score(which);
  for (let pass = 0; pass < 12; pass++) {
    let moved = false;
    for (const u of free)
      for (const dir of [1, -1])
        for (;;) {
          const v = Math.round((p[u] + dir * STEP) * 10) / 10;
          if (v < LO || v > HI) break;
          const was = p[u];
          p[u] = v;
          setPrices(p);
          const s = score(which);
          if (s > best + 1e-6) {
            best = s;
            moved = true;
          } else {
            p[u] = was;
            setPrices(p);
            break;
          }
        }
    if (!moved) break;
  }
  return p;
};
const rWith = (p, k) => {
  setPrices(p);
  return rOf(sets[k]);
};
const f3 = (x) => x.toFixed(3);

console.log(`${GAMEID} · ${all.length} games; clean without pencil: ${sets.recorded.length} recorded, ${sets.before.length} from before pencil use was recorded`);
console.log(`techniques with a price of their own (heaviest step in ${MIN}+ games): ${free.map((u) => `${id(u)} ${heaviest.get(u) || 0}`).join(", ")}`);
console.log(`sharing the price below: ${units.filter((u) => owner.get(u) != null && owner.get(u) !== u).map((u) => `${id(u)} -> ${id(owner.get(u))}`).join(", ") || "none"}`);
console.log("\nr(grade without pencil, log time)       recorded  before");
GW.aidModel = "terms";
console.log(`  ${"terms (today)".padEnd(36)} ${f3(rOf(sets.recorded))}   ${f3(rOf(sets.before))}`);
GW.aidModel = "price";
console.log(`  ${"price, every price 0".padEnd(36)} ${f3(rWith(zero, "recorded"))}   ${f3(rWith(zero, "before"))}`);
const both = fit(["recorded", "before"]);
console.log(`  ${"price, fitted on both sets".padEnd(36)} ${f3(rWith(both, "recorded"))}   ${f3(rWith(both, "before"))}   (in sample)`);

console.log("\nthe check: fitted on one set, r on another (out of sample), against every price at 0 there");
const checks = [
  ["recorded", "before"],
  ["before", "recorded"],
  ["half1", "half2"],
  ["half2", "half1"],
];
const fitted = {};
let held = 0;
for (const [on, test] of checks) {
  const p = (fitted[on] = fitted[on] || fit([on]));
  const a = rWith(p, test),
    z = rWith(zero, test);
  if (a > z) held++;
  console.log(`  fitted on ${on.padEnd(9)} r on ${test.padEnd(9)} ${f3(a)}  (every price 0: ${f3(z)})`);
}
console.log("\nprice without pencil, as fitted on:   both  recorded  before  half1  half2");
for (const u of free)
  console.log(`  ${id(u).padEnd(34)} ${[both, fitted.recorded, fitted.before, fitted.half1, fitted.half2].map((p) => p[u].toFixed(1).padStart(5)).join("  ")}`);
const keep = held === checks.length;
console.log(`\nthe fitted prices beat every price at 0 out of sample in ${held} of ${checks.length} checks: ${keep ? "proposed" : "not proposed; the proposal is every price at 0"}`);
const chosen = keep ? both : zero;

// diff: the grade with pencil where "terms" has it today. Per technique, over the puzzles whose heaviest step with
// pencil ("terms") is of it: the median of (that step's effort without pencil in "price") - (its effort with pencil in "terms").
setPrices(chosen);
const gap = new Map();
for (const st of routes.values()) {
  if (!st || !st.length) continue;
  GW.aidModel = "terms";
  const b = st.map((s) => M.stepEffort(s, "pencil").e),
    i = b.indexOf(Math.max(...b)),
    u = TT.unitOf(st[i].T);
  GW.aidModel = "price";
  const a = M.stepEffort(st[i], "none").e;
  if (!gap.has(u)) gap.set(u, []);
  gap.get(u).push(a - b[i]);
}
const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
const none = {},
  diff = {};
let lastGap = 0;
for (const u of units) {
  const p = owner.get(u) == null ? 0 : chosen[owner.get(u)];
  if (p) none[id(u)] = p;
  const v = gap.has(u) ? Math.round(med(gap.get(u)) * 10) / 10 : lastGap; // no step in any route: as the one below
  if (v) diff[id(u)] = v;
  lastGap = v;
}
console.log("\nfor the weights file (diff: the grade with pencil kept where the 'terms' model has it):");
console.log(`  "aidPrice": ${JSON.stringify({ none, diff })}`);
