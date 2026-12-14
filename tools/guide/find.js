#!/usr/bin/env node
// Finds positions for the technique guide (14 Dec. 2026): generates puzzles, follows their easiest route, and keeps the
// plainest place per technique where it is the only hard step before the next number.
//
//   node tools/guide/find.js suguru|sudoku [seconds, default 120] [method id]
//
// Prints them in positions.json's form, with a score (lower is plainer: fewer pictures, pencil marks, links and empty
// cells). Copy the ones you want into positions.json, then run build.js. With a method id it only looks for that one.
"use strict";
const { load } = require("../lib/load");
const [, , game, secs = 120, only] = process.argv;
if (game !== "suguru" && game !== "sudoku") throw new Error("which game? node tools/guide/find.js suguru|sudoku [seconds] [method id]");
const A = load(game, "return { E: engineFactory(), createTutor, TT, TECHS };", { lang: "en" }),
  { TT } = A,
  ids = A.TECHS.methods.map((_, m) => TT.method(m).id),
  SIZES = game === "suguru" ? [[5, 5], [5, 5], [6, 6]] : [[9, 9]], // prettier-ignore
  best = {};
const bits = (m) => (m ? (m & 1) + bits(m >> 1) : 0),
  count = (o) => Object.keys(o || {}).length;

function score(h, known, m) {
  if (m > 1 && h.support.filter((s) => s.tech === m).length !== 1) return Infinity;
  if (m > 1 && h.support.length !== 1) return Infinity; // build.js wants it alone
  let s = h.support.length * 30 + known.filter((v) => !v).length * (game === "suguru" ? 0.25 : 0.1);
  for (const v of h.views.filter((x) => !x.nudge && !x.final)) {
    s += 4 + (v.ways || []).concat(v.out || []).flat().length * 2 + count(v.hypo) * 1.5 + (v.tryIt ? 100 : 0) + (v.target || []).length * 0.8 + (v.pattern || []).length * 0.5;
    for (const c in v.cand || {}) s += bits(v.cand[c]) * 0.15;
  }
  // a chain's ends and tie show best when the number found is not in one of its cells
  if (h.views.some((v) => (v.ways || []).concat(v.out || []).flat().some((k) => k >> 4 === h.cell))) s += 40;
  // following a number shows at least one that follows, and nothing that only must be in one of two cells
  if (ids[m] === "whatIf1" && !h.views.some((v) => v.hypo && count(v.hypo) > 1 && !count(v.opts))) s += 50;
  // a what-if with techniques shows one, in a picture between the try and the wall
  if (ids[m] === "whatIfTech" && h.views.filter((v) => v.hypo).length < 3) s += 100;
  return s;
}
function walk(p, rows, cols) {
  const tu = A.createTutor(A.E.makeGeometry(rows, cols), p.region),
    known = Array.from(p.givens);
  for (let h; (h = tu.easiest(known)); known[h.cell] = h.v) {
    const m = h.hardest;
    if (m == null || (only && ids[m] !== only)) continue;
    const s = score(h, known, m);
    if (s < Infinity && (!best[m] || s < best[m].s)) best[m] = { s, rows, cols, region: Array.from(p.region), givens: Array.from(p.givens), known: known.slice() };
  }
}

const end = Date.now() + secs * 1000,
  units = only ? [TT.unitOf(ids.indexOf(only))] : TT.list();
for (let seed = Date.now() % 1e6; Date.now() < end; )
  for (const u of units) {
    if (Date.now() > end) break;
    const [r, c] = SIZES[seed % SIZES.length],
      p = A.E.generate(r, c, u, seed++, TT.beyond(u) ? 4000 : 1500, null, 5);
    if (p) walk(p, r, c);
  }
for (const m in best) {
  const b = best[m],
    rowsOf = (a, f) => Array.from({ length: b.rows }, (_, r) => a.slice(r * b.cols, (r + 1) * b.cols).map(f).join("")),
    out = { givens: rowsOf(b.givens, String), known: rowsOf(b.known, String) };
  console.log(`${ids[m]} (score ${b.s.toFixed(1)})\n` + JSON.stringify({ [ids[m]]: game === "suguru" ? Object.assign({ region: rowsOf(b.region, (x) => String.fromCharCode(65 + x)) }, out) : out }));
}
