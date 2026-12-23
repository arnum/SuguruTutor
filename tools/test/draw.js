"use strict";
// What a board shows (draw.js), without the page: in each cell the first that applies, and each layer in its order.
//
//   node tools/test/draw.js suguru        (or sudoku; exit code 1 if anything fails)
const page = require("./page"),
  { report } = require("./look");
const game = process.argv[2] || "suguru",
  t = report(game + ", the drawing");

(async () => {
  const app = page(game);
  await app.until("typeof boardParts === 'function' && view === 'home'");
  // two rows of three cells, a region to each row; cell 0 is given a 1
  const base = { rows: 2, cols: 3, region: [0, 0, 0, 1, 1, 1], givens: [1, 0, 0, 0, 0, 0], maxR: 5 };
  // Sets are written { set: […] }
  const draw = (b, v) => app.run(`boardParts(...JSON.parse(${JSON.stringify(JSON.stringify([Object.assign({}, base, b), v]))}, (k, x) => (x && x.set ? new Set(x.set) : x))).inner`);
  const words = (svg) => [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]).join("");
  const shows = (b, v) => words(draw(b, Object.assign({ labels: false }, v)));
  const count = (s, x) => s.split(x).length - 1;

  // ---------- In a cell, the first that applies. Each step takes the top one away
  const b = { values: [1, 2, 0, 0, 0, 0], notes: [0, 1 << 3, 0, 0, 0, 0], reveal: [0, 4, 0, 0, 0, 0] },
    v = { head: { 1: 5 }, marks: [{ c: 1, v: 3, col: "red" }], hypo: { 1: 4 }, cand: { 1: (1 << 1) | (1 << 2) | (1 << 3) } };
  t.check("a number on the board hides everything else in its cell", shows(b, v) === "12", shows(b, v));
  b.values = base.givens;
  t.check("then a number placed in your head", shows(b, v) === "15", shows(b, v));
  delete v.head;
  t.check("then a circled number", shows(b, v) === "13", shows(b, v));
  delete v.marks;
  t.check("then what is assumed", shows(b, v) === "14", shows(b, v));
  delete v.hypo;
  t.check("then the options", shows(b, v) === "1123", shows(b, v));
  delete v.cand;
  t.check("then the solution, faintly", shows(b, v) === "14" && /opacity="0.7"/.test(draw(b, v)), shows(b, v));
  delete b.reveal;
  t.check("then the pencil marks", shows(b, v) === "13", shows(b, v));
  delete b.notes;
  t.check("and an empty cell shows nothing", shows(b, v) === "1", shows(b, v));

  // ---------- Options, chains and marks
  const line = 'stroke="var(--bad)"';
  t.check("a struck option has a line through it, the others not", count(draw({}, { cand: { 1: 14 }, strike: { 1: 4 } }), line) === 1);
  t.check("a wrong number is crossed out", count(draw({ values: [1, 2, 0, 0, 0, 0], crossed: { set: [1] } }, {}), line) === 1);
  t.check("a given number never is", count(draw({ crossed: { set: [0] } }, {}), line) === 0);
  const chain = { cand: { 1: 14, 2: 14 }, ways: [[1 * 16 + 1], [2 * 16 + 3]] };
  t.check("a cell in a chain shows only the chain's numbers", shows({}, chain) === "113", shows({}, chain));
  const lost = Object.assign({ strike: { 1: 1 << 2 } }, chain);
  t.check("unless it also loses another option", shows({}, lost) === "11233", shows({}, lost));
  const ways = draw({}, chain);
  t.check("one way is a disc in its colour, the other a square in its own", /<circle[^>]*var\(--supA\)/.test(ways) && /<rect[^>]*var\(--supB\)/.test(ways));
  t.check("a coloured number shows without its pencil mark", shows({}, { ucol: { [1 * 16 + 4]: 1 } }) === "14");

  // ---------- The layers
  const fill = (svg, i) => (svg.match(new RegExp(`fill="([^"]*)" data-i="${i}"`)) || [])[1];
  const all = draw({}, { pattern: [1, 2, 3], work: [4], target: [2, 3], bad: [3], fill: { 5: "pink", 1: "pink" } });
  t.check("a cell's colour: a contradiction, then what changes, then the reason, then the state", [1, 2, 3, 4, 5].map((i) => fill(all, i)).join() === "var(--pat),var(--tgt),var(--badbg),var(--pat),pink", [1, 2, 3, 4, 5].map((i) => fill(all, i)));
  t.check("the cells that play no part are dimmed", count(draw({}, { focus: [0, 1] }), 'opacity="0.55"') === 4 && count(draw({}, {}), 'opacity="0.55"') === 0);
  const [thin, thick] = ["2", "7"].map((w) => count(draw({}, {}).match(new RegExp(`<path d="([^"]*)"[^>]*stroke-width="${w}"`))[1], "M"));
  t.check("thin lines inside the regions, thick ones between them", thin === 4 && thick === 3, [thin, thick]);
  t.check("an outline goes round its cells and not between them", count(draw({}, { outline: [0, 1] }).match(/<path d="([^"]*)" stroke="var\(--outline\)"/)[1], "M") === 6);
  t.check("the answer, the frame, an arrow and a reach are drawn once", ['r="44"', 'x="107" y="7"', "Z\" fill=\"blue\"", 'opacity="0.16"'].every((x) => count(draw({}, { answer: 2, ring: { c: 1 }, links: [{ from: 0, to: 4, col: "blue" }], reach: [{ from: 0, to: 2 }] }), x) === 1));
  t.check("no answer and no frame outside the board", draw({}, { answer: -1, ring: { c: -1 } }) === draw({}, {}));
  t.check("the columns are letters and the rows numbers", words(draw({}, {})) === "abc121", words(draw({}, {})));
  t.check("a screen reader hears each cell's place and number", /aria-label="Row 1, column 1, 1"/.test(draw({}, { aria: true })) && /aria-label="Row 2, column 3, empty"/.test(draw({}, { aria: true })));
  process.exit(t.end(app) ? 0 : 1);
})();
