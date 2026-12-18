#!/usr/bin/env node
// The technique guide's pictures (14 Dec. 2026): writes web/<game>/js/guidedata.js from positions.json.
//
//   node tools/guide/build.js            write
//   node tools/guide/build.js --check    only check the positions and that the files are up to date
//
// Each position is solved one number on by the app's own tutor, and the hint's pictures become the guide's, in the
// guide's order: the answer first, then why, then what is left. The words are in web/shared/js/guide.js (a picture has
// the key of its text, t, or the keys of its sentences, and the numbers in it, p), so both languages are with the app's other texts.
// Checked here: one solution, the technique is the only step before the number, the number is right, and nothing
// that is struck out is part of the solution.
"use strict";
const fs = require("fs"),
  path = require("path");
const ROOT = path.resolve(__dirname, "..", ".."),
  { load } = require("../lib/load"),
  POS = JSON.parse(fs.readFileSync(path.join(__dirname, "positions.json"), "utf8")),
  WORDS = fs.readFileSync(path.join(ROOT, "web", "shared", "js", "guide.js"), "utf8"),
  CHECK = process.argv.includes("--check");
const digits = (m) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => m & (1 << d));
const CHAINS = ["shortChain", "chain1", "xyWing", "chain2", "wWing", "chainMixed"];

function pictures(id, h) {
  const vs = h.views.filter((v) => !v.nudge),
    last = vs[vs.length - 1],
    steps = vs.slice(0, -1),
    v = steps[0],
    c = h.cell,
    out = [];
  const L = (v, over = {}) => {
    const o = {};
    for (const k of ["pattern", "target", "bad", "cand", "strike", "hypo", "hypoStart", "hypoWay", "tone", "ways", "out", "work", "opts", "digit", "outline", "links", "focus"]) {
      const x = k in over ? over[k] : v[k];
      if (!x && x !== 0) continue;
      if (k === "digit" && !x) continue;
      if (x === "" || (typeof x === "object" && !Object.keys(x).length)) continue;
      o[k] = x instanceof Set ? [...x] : x;
    }
    return o;
  };
  const add = (t, l, p) => out.push({ t, p: Object.assign({ v: h.v }, p), v: l });
  const end = (extra) => add(last.outline && Object.keys(last.outline).length ? "endPlace" : "endCell", L(last, { target: [], focus: null }), extra);
  const bare = { cand: {}, strike: {}, hypo: {}, tone: {}, ways: [], out: [], links: [], opts: {}, outline: [], bad: [], target: [], work: [], digit: 0, hypoStart: null, focus: null };
  const abc = (m) => Object.fromEntries(digits(m).map((d, i) => ["abc"[i], d]));
  const all = (o) => Object.values(o || {}).reduce((a, x) => a | x, 0);
  if (!v) {
    add("answer", {});
    add(id === "nakedSingle" ? "only" : id === "regionShape" ? "shape" : "place", L(last, { target: [] }), { n: h.v - 1 });
    return out;
  }
  // a chain: its two ends, then what ties them together, each way on its own, and what is left when one of the ends is
  // right. All from the hint's last picture, which has the whole chain (tutor.js chainShow)
  if (CHAINS.includes(id)) {
    const full = steps[steps.length - 1],
      ends = full.ways.map((w) => w[w.length - 1]),
      [a, b] = ends.map((k) => k & 15),
      kind = ends[0] >> 4 === ends[1] >> 4 ? "Loop" : a !== b ? "End" : "",
      x = digits(all(full.strike))[0],
      own = (i) => (o) => !o.way || o.way === i + 1,
      cand = (ks) => Object.fromEntries([...new Set(ks.map((k) => k >> 4))].filter((c) => full.cand[c] && !full.digit).map((c) => [c, full.cand[c]])),
      places = full.pattern.length > 1,
      way = (i) => {
        const w = full.ways[i],
          o = full.out[i],
          f = o[o.length - 1],
          u = w[w.length - 1],
          then = !o.length ? "thenEnd" : o.length > 1 ? "thenLong" : f >> 4 === u >> 4 ? "thenCell" : "thenPlace";
        add(
          [...(i ? [] : [places ? "tiePlaces" : "tieCell"]), (i ? "second" : "first") + (places ? "Place" : "Cell"), then],
          L(full, {
            target: [],
            strike: {},
            ways: i ? [[], w] : [w, []],
            out: i ? [[], o] : [o, []],
            outline: full.outline.filter(own(i)),
            cand: cand(w.concat(o, places ? [] : full.pattern.map((c) => c * 16))),
            focus: null,
          }),
          { a: full.ways[0][0] & 15, b: full.ways[1][0] & 15, d: full.ways[0][0] & 15, e: f & 15, x: u & 15 },
        );
      };
    add("chain" + kind, L(full, Object.assign({}, bare, { ways: ends.map((k) => [k]), digit: full.digit, cand: cand(ends), pattern: [], target: kind === "Loop" ? full.target : [] })), { a, b, x });
    way(0);
    way(1);
    add("claim" + kind, L(full), { a, b, x });
    end();
    return out;
  }
  // a what-if: the number tried, then the hint's own pictures (tutor.js trialViews)
  if (id === "whatIf1" || id === "whatIfSingles" || id === "whatIfTech") {
    const x = v.hypo && v.hypo[v.hypoStart];
    if (!x) return null; // only a verdict: too long for the guide
    add("tried", L(v, Object.assign({}, bare, { pattern: [], target: [v.hypoStart] })), { x });
    // with neighbour elimination as the only technique on the way, the try gets its own picture first
    if (id === "whatIfTech" && steps.length === 1) {
      add("then" + (Object.keys(v.hypo).length > 2 ? "" : "One"), L(v, { pattern: [], cand: {}, opts: {}, strike: {}, bad: [], work: [], outline: [] }), { x });
      add("stuckPlaces", L(v), { x, d: digits(all(v.opts))[0] });
      end();
      return out;
    }
    steps.forEach((w, i) => {
      const bad = w.bad || [],
        n = Object.keys(w.hypo).length - 1;
      if (w.hypo && !bad.length && (w.target || [])[0] !== w.hypoStart) {
        if (w.digit) add("thenPlaces", L(w), { d: w.digit });
        else add("thenPair", L(w), abc(all(w.opts)));
      } else if (!bad.length) add(n ? "then" : "thenTry", L(w), { x });
      else add((id === "whatIf1" ? "stuck1" : "stuck") + (i ? "Here" : ""), L(w), { x });
    });
    end();
    return out;
  }
  if (id === "bothWays") {
    if (steps.length < 3) return null;
    const [a, b] = steps.map((w) => w.hypo && w.hypo[w.hypoStart]);
    add("both", L(v, Object.assign({}, bare, { pattern: v.pattern })));
    add("way1", L(steps[0]), { a });
    add("way2", L(steps[1]), { b });
    add("bothSo", L(steps[2]));
    end();
    return out;
  }
  const p = abc(all(v.opts)),
    lost = abc(all(v.strike));
  if (id === "nook") {
    const [c1, c2] = v.links.map((l) => [l.from, l.to])[0];
    add("nook", L(v, Object.assign({}, bare, { pattern: [c1, c2] })));
    add("nookWhy", L(v, { strike: {}, target: [], pattern: [c1, c2] }));
    add("nookSo", L(v, { pattern: [c1], target: [c2] }), abc(v.cand[c1]));
    end();
    return out;
  }
  add(id, L(v, Object.assign({}, bare, { pattern: v.pattern })));
  add(id + "Why", L(v), Object.assign(p, { x: lost.a, d: v.digit }));
  end();
  return out;
}

let bad = 0;
const fail = (s) => (console.error("FAIL  " + s), bad++);
for (const game of ["suguru", "sudoku"]) {
  const A = load(game, "return{E:engineFactory(),createTutor,TT,TECHS};", { lang: "en" }),
    out = {};
  A.TECHS.methods.forEach((m, n) => {
    const e = POS[game][m.id];
    if (!e || !m.label) return;
    const rows = e.givens.length,
      cols = e.givens[0].length,
      num = (a) => [...a.join("")].map(Number),
      region = e.region ? [...e.region.join("")].map((x) => x.charCodeAt(0) - 65) : Array.from(A.E.boxes(rows, cols)),
      givens = num(e.givens),
      known = num(e.known),
      G = A.E.makeGeometry(rows, cols),
      sol = A.E.createSolver(G, region).uniqueSolution(givens).solution,
      h = A.createTutor(G, region).easiest(known),
      say = `${game} ${m.id}`;
    if (!sol) return fail(say + ": not one solution");
    if (known.some((v, i) => v && v !== sol[i])) return fail(say + ": a wrong number on the board");
    if (!h || h.hardest !== n || h.support.length > 1) return fail(say + ": the technique is not the one step before the number");
    if (h.v !== sol[h.cell]) fail(say + ": the answer is wrong");
    const pics = pictures(m.id, h);
    if (!pics) return fail(say + ": too long for pictures");
    for (const f of pics) for (const c in f.v.strike || {}) if (f.v.strike[c] & (1 << sol[c]) && !Object.keys(f.v.hypo || {}).length) fail(`${say}: ${f.t} strikes out the solution`);
    for (const f of pics) for (const t of [].concat(f.t)) if (!new RegExp("^  " + t + ": ", "m").test(WORDS)) fail(`${say}: no words for the picture ${t} (guide.js, GUIDE_TEXT)`);
    // a chain: the way that is right has only right numbers, and what it rules out is wrong
    const chain = pics.find((f) => /^claim/.test(f.t));
    if (chain) {
      const right = (k) => sol[k >> 4] === (k & 15),
        i = chain.v.ways.findIndex((w) => right(w[0]));
      if (i < 0 || !chain.v.ways[i].every(right) || chain.v.out[i].some(right)) fail(say + ": neither way of the chain holds");
    }
    out[n] = { rows, cols, region: region.join(" "), givens: givens.join(""), known: known.join(""), cell: h.cell, v: h.v, from: e.from, pics };
  });
  const file = path.join(ROOT, "web", game, "js", "guidedata.js"),
    text =
      `// The technique guide's boards and pictures, by method number (guide.js). Written by tools/guide/build.js from\n// tools/guide/positions.json: edit there, not here.\nconst GUIDE = {\n` +
      Object.entries(out)
        .map(([n, x]) => `  ${n}: ${JSON.stringify(x)},\n`)
        .join("") +
      `};\n`;
  if (CHECK) {
    if (!fs.existsSync(file) || fs.readFileSync(file, "utf8") !== text) fail(`web/${game}/js/guidedata.js is not up to date: run node tools/guide/build.js`);
  } else fs.writeFileSync(file, text);
  console.log(`${game}: ${Object.keys(out).length} techniques, ${Object.values(out).reduce((a, x) => a + x.pics.length, 0)} pictures, ${(text.length / 1024).toFixed(0)} KB`);
}
process.exit(bad ? 1 : 0);
