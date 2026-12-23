"use strict";
// What both games are built from (kit.js) and their puzzle codes and generators, without the page: a code gives back the
// puzzle it was made from and a mistyped one is refused; the same seed makes the same puzzle, with one solution.
//
//   node tools/test/kit.js suguru        (or sudoku; exit code 1 if anything fails)
const { report } = require("./look"),
  BOARDS = require("./boards.json");
const game = process.argv[2] || "suguru",
  A = require("../lib/load").load(game, "return {E:engineFactory(),TT,encodePuzzle,decodePuzzle,mulberry32};"),
  t = report(game + ", codes and puzzles");
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const refused = (code) => {
  try {
    A.decodePuzzle(code);
    return "";
  } catch (e) {
    return e.message;
  }
};

// ---------- The geometry, on 3 rows of 4
const G = A.E.makeGeometry(3, 4);
t.check("a corner has 2 cells beside it and 3 around it", same(G.ortho[0], [1, 4]) && same(G.king[0], [1, 4, 5]), [G.ortho[0], G.king[0]]);
t.check("a cell inside has 4 and 8", same(G.ortho[5], [1, 4, 6, 9]) && same(G.king[5], [0, 1, 2, 4, 6, 8, 9, 10]), [G.ortho[5], G.king[5]]);
t.check("the last cell of a row is not beside the first of the next", !G.king[3].includes(4), G.king[3]);

// ---------- Codes
for (const code of BOARDS[game]) {
  const p = A.decodePuzzle(code),
    s = A.encodePuzzle(p);
  t.check("a puzzle comes back from its code", same(A.decodePuzzle(s), p), code);
  t.check("the numbers are within the board", p.givens.length === p.rows * p.cols && p.region.length === p.givens.length && p.givens.some((v) => v), code);
  t.check("small letters, spaces, O for 0 and I for 1 do not matter", same(A.decodePuzzle(" " + s.toLowerCase().replace(/-/g, "  ")), p) && same(A.decodePuzzle(s.slice(0, 8) + s.slice(8).replace(/0/g, "O").replace(/1/g, "I")), p), s);
  // every single mistyped character
  const from = s.indexOf("-", 4) + 1;
  for (let i = from; i < s.length; i++) if (s[i] !== "-") t.check("a mistyped character is caught", refused(s.slice(0, i) + (s[i] === "7" ? "8" : "7") + s.slice(i + 1)), [s, i]);
  t.check("a code that lost its end is too short", /too short/.test(refused(s.slice(0, -4))), refused(s.slice(0, -4)));
  t.check("one with more after its end is too long", /too long/.test(refused(s + "-00000")), refused(s + "-00000"));
  t.check("a character no code has is named", /Unknown character.*U/.test(refused(s.slice(0, from) + "U" + s.slice(from + 1))));
}
for (const bad of ["", "hello", "SU1-99X99-00000", "SD1-5X5-00000"]) t.check("what is no code is refused", refused(bad), bad);

// ---------- The random numbers, the generator and the rater
const draw = (seed) => {
  const r = A.mulberry32(seed);
  return Array.from({ length: 200 }, () => r());
};
t.check("the same seed gives the same numbers, another seed others", same(draw(5), draw(5)) && !same(draw(5), draw(6)));
t.check("they are from 0 to 1", draw(5).every((x) => x >= 0 && x < 1));
const target = 2,
  make = () => A.E.generate(6, 6, target, 77, 1e9),
  p = make(),
  geo = A.E.makeGeometry(6, 6),
  one = A.E.createSolver(geo, p.region).uniqueSolution(p.givens),
  rater = A.E.createRater(geo, p.region);
t.check("the same seed makes the same puzzle", same(make(), p));
t.check("it has one solution, the one it came with", one.count === 1 && same(Array.from(one.solution), Array.from(p.solution)), one.count);
t.check("and needs the technique asked for", p.rating.level === target && p.rating.solved, p.rating);
t.check("so without it, it cannot be solved", !rater.rate(p.givens, A.TT.below(target)).solved && rater.rate(p.givens, A.TT.below(target)).level === A.TT.GUESS);
t.check("an empty board is left to guessing", rater.rate(p.givens.map(() => 0)).level === A.TT.GUESS);

process.exit(t.end({ errors: [] }) ? 0 : 1);
