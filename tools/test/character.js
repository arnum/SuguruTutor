"use strict";
// The character sheet (character.js), without the page: made-up players who play one way on purpose must stand where that
// way is, and an ordinary one in the middle.
//
//   node tools/test/character.js suguru        (or sudoku; exit code 1 if anything fails)
const { report } = require("./look"),
  BOARDS = require("./boards.json");
const game = process.argv[2] || "suguru",
  A = require("../lib/load").load(game, "return {E:engineFactory(),decodePuzzle,characterOf,smImprovised,gradeFor,TT};"),
  t = report(game + ", the character sheet");

const boards = BOARDS[game].map((code) => {
  const p = A.decodePuzzle(code);
  p.code = code;
  p.solution = Array.from(A.E.createSolver(A.E.makeGeometry(p.rows, p.cols), p.region).uniqueSolution(p.givens).solution);
  p.empty = p.givens.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  return p;
});
let seed = 7;
const rnd = () => ((seed = (seed * 48271) % 2147483647) - 1) / 2147483646;
const DAY = 864e5,
  NOW = new Date(2026, 5, 30, 12).getTime();
// A game n days ago. next(p, from, left): how good a choice each cell left is after the last one (the best is taken);
// wrong(k): the wrong numbers the k'th cell gets first; slow: how much longer the number after an error takes
function gameOf(k, ago, { next = () => 0, wrong = () => 0, slow = 1, pen = 0, over = 0, hard = true } = {}) {
  const p = boards[k % boards.length],
    left = p.empty.slice(),
    moves = [];
  let c = left[Math.floor(rnd() * left.length)],
    clock = 0,
    after = false;
  const add = (m) => moves.push(Object.assign(m, { t: (clock += m.dt) }));
  for (let i = 0; left.length; i++) {
    if (i) c = left.map((x) => [next(p, c, x) + rnd() * 1e-3, x]).sort((a, b) => b[0] - a[0])[0][1];
    left.splice(left.indexOf(c), 1);
    for (let j = 0; j < wrong(i); j++) add({ c, v: p.solution[c] === 1 ? 2 : 1, cls: "wrong", dt: 9000 }), (after = true);
    add({ c, v: p.solution[c], cls: "easy", avail: hard && i === 9 ? 3 : 1, nAvail: 2, dt: 8000 * (after ? slow : 1) }); // (an error mended within 6 s is a slip)
    after = false;
  }
  const g = { id: "g" + k + "_" + ago, code: p.code, rows: p.rows, cols: p.cols, empty: p.empty.length, solved: true, ms: clock, pen, moves, value: 5, np: 5 };
  g.end = new Date(NOW - ago * DAY + k).toISOString();
  g.seal = { level: (A.gradeFor(g) || 5) - over };
  return g;
}
const player = (o, days = (i) => i, n = 28) => {
  const games = Array.from({ length: n }, (_, i) => gameOf(i, days(i), typeof o === "function" ? o(i) : o)).sort((a, b) => (a.end < b.end ? -1 : 1));
  const by = {};
  A.characterOf(games).forEach((x) => (by[x.k] = x));
  return by;
};
const dist = (p, a, b) => Math.max(Math.abs(Math.floor(a / p.cols) - Math.floor(b / p.cols)), Math.abs((a % p.cols) - (b % p.cols)));
const at = (what, x, lo, hi) => t.check(what, !!x && x.now >= lo && x.now <= hi, x ? x.now.toFixed(2) + " (" + lo + " to " + hi + ")" : "not on the sheet");

const any = player({});
at("cells at random: neither by region nor by number", any.region, 0.4, 0.6);
at("cells at random: neither close nor far", any.jumps, 0.4, 0.6);
at("by region", player({ next: (p, a, b) => (p.region[a] === p.region[b] ? 1 : 0) }).region, 0.8, 1);
at("by number", player({ next: (p, a, b) => (p.solution[a] === p.solution[b] ? 1 : 0) }).region, 0, 0.2);
at("the nearest cell", player({ next: (p, a, b) => -dist(p, a, b) }).jumps, 0, 0.2);
at("the farthest cell", player({ next: (p, a, b) => dist(p, a, b) }).jumps, 0.8, 1);
at("no errors: proves", any.tries, 0, 0);
at("an error in every fourth cell, mended: still proves", player({ wrong: (i) => (i % 4 === 1 ? 1 : 0) }).tries, 0, 0);
at("one error with a trail of 12, each mended once: still proves", player({ wrong: (i) => (i > 4 && i < 17 ? 1 : 0) }).tries, 0, 0);
at("every fourth cell tried twice: tries", player({ wrong: (i) => (i % 4 === 1 ? 2 : 0) }).tries, 1, 1);
at("twice as slow after an error", player({ wrong: (i) => (i % 6 === 1 ? 1 : 0), slow: 2 }).goesOn, 0.49, 0.51);
at("as quick after an error", player({ wrong: (i) => (i % 6 === 1 ? 1 : 0) }).goesOn, 1, 1);
t.check("no errors: nothing to say about after one", !any.goesOn);
at("no aids", any.aids, 0, 0);
at("a pencil in every other game", player((i) => ({ pen: i % 2 ? 40 : 0 })).aids, 0.4, 0.6);
at("over your level", player({ over: 0.5 }).stretch, 1, 1);
at("under your level", player({ over: -1 }).stretch, 0, 0);
at("every day", any.days, 1, 1);
at("every third day", player({}, (i) => 3 * i).days, 0.28, 0.4);
// the last 50 games against all of them
const turned = player((i) => ({ pen: i < 50 ? 40 : 0 }), undefined, 100);
t.check("with a pencil in the last 50 of 100 games: now with, all your games half", !!turned.aids && turned.aids.now === 1 && turned.aids.all === 0.5, JSON.stringify(turned.aids));
t.check("too few games: nothing on aids, tries or level", ["aids", "tries", "stretch"].every((k) => !A.characterOf([gameOf(1, 1), gameOf(0, 0)]).some((x) => x.k === k)));
t.check("no games: no sheet", A.characterOf([]).length === 0);
process.exit(t.end({ errors: [] }) ? 0 : 1);
