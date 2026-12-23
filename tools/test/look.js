"use strict";
// What the tests look at. The rules are stated as the player meets them and worked out here from the board itself, never
// with the app's own helpers: a test that asks the app's rule whether the app's rule holds cannot find it wrong.
const bits = (m) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => m & (1 << d));

// The board as the player sees it, and the record
function look(app) {
  const s = app.read("{ givens: P.givens, entries, notes, right: P.solution, size: regionSize, peers: peerSets.map((x) => [...x]), moves: meta.moves, hints: meta.hints, auto: !!meta.autoOn, sup: !!sup, solved }");
  s.number = s.givens.map((g, i) => g || s.entries[i]);
  s.marks = s.notes.map((m, i) => (s.number[i] ? [] : bits(m))); // the marks that can be seen
  s.anyMarks = s.marks.some((m) => m.length);
  // the numbers the board allows in a cell: 1 to its region's size, without those in the cells around it and in its region
  s.allowed = s.number.map((v, i) => (v ? [] : Array.from({ length: s.size[i] }, (_, k) => k + 1).filter((d) => !s.peers[i].some((j) => s.number[j] === d))));
  // the marks the record has as taken away: [cell, number]
  const taken = new Set();
  for (const m of s.moves) if (m.x) m.x > 0 ? taken.add(m.x) : taken.delete(-m.x);
  s.taken = [...taken].map((k) => [k >> 4, k & 15]);
  return s;
}

// What has to hold after everything the player does. always: Autopencil has been on since the game began.
function broken(app, always) {
  const s = look(app),
    out = [];
  if (s.notes.some((m, i) => m && s.number[i])) out.push("marks are kept under a number");
  if (s.solved || s.sup) return out; // inside a Suppose nothing is on the record yet
  if (s.taken.some(([i, d]) => s.marks[i].includes(d))) out.push("a mark on the board is on the record as taken away");
  if (always)
    for (let i = 0; i < s.marks.length; i++) {
      const away = s.taken.filter(([c]) => c === i).map(([, d]) => d);
      if (String(s.marks[i]) !== String(s.allowed[i].filter((d) => !away.includes(d)))) {
        out.push("with Autopencil, a mark is gone (or back) and the record does not say so");
        break;
      }
    }
  return out;
}

// A drawn board (an <svg>), read off the picture: the number in each cell, and the ones with a ring round them: by cell
// { v, col }. A number in a dashed ring is one placed in the head. colour: of the number in each cell.
function drawn(svg) {
  const at = {};
  for (const r of svg.querySelectorAll(".cellbg")) at[+r.getAttribute("x") + 50 + "," + (+r.getAttribute("y") + 50)] = +r.dataset.i;
  const out = { number: Object.values(at).map(() => 0), colour: [], ring: {}, head: {} },
    near = (x, y) => at[x + "," + Math.round(y / 50) * 50]; // (a number stands a little below the middle)
  for (const x of svg.querySelectorAll("text")) {
    const i = near(x.getAttribute("x"), +x.getAttribute("y"));
    if (+x.getAttribute("font-size") >= 44) (out.number[i] = +x.textContent), (out.colour[i] = x.getAttribute("fill"));
  }
  for (const c of svg.querySelectorAll("circle")) {
    const i = near(c.getAttribute("cx"), +c.getAttribute("cy")),
      col = c.getAttribute("stroke");
    if (i === undefined || c.getAttribute("fill") !== "none") continue;
    if (c.hasAttribute("stroke-dasharray")) out.head[i] = out.number[i];
    else if (c.getAttribute("stroke-width") === "6") out.ring[i] = { v: out.number[i], col };
  }
  return out;
}

// The easy numbers on a board: a cell where only one number is allowed, or a number with only one place left in a house
function easyNumbers(s, houses) {
  const out = new Set();
  s.allowed.forEach((a, i) => a.length === 1 && out.add(i));
  for (const h of houses)
    for (let d = 1; d <= h.length; d++) {
      const at = h.filter((i) => s.allowed[i].includes(d));
      if (at.length === 1 && !h.some((i) => s.number[i] === d)) out.add(at[0]);
    }
  return out;
}

// The same data, whatever order its fields were written in
const text = (x) => JSON.stringify(x, (k, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
const same = (a, b) => text(a) === text(b);

// A text with a hole in it
const holed = (t) => /undefined|NaN|null|\{\w+\}/.test(t);

// Counts what fails, and says so at the end
function report(name) {
  const bad = new Map();
  let ok = 0;
  return {
    check(what, holds, detail) {
      if (holds) return ok++, true;
      const e = bad.get(what) || { n: 0, detail };
      e.n++;
      bad.set(what, e);
      return false;
    },
    end(app) {
      for (const e of app.errors) this.check("an error in the app", false, e);
      for (const [what, e] of bad) console.log(`FAIL  ${name}: ${what}${e.n > 1 ? " (" + e.n + " times)" : ""}${e.detail === undefined ? "" : ": " + JSON.stringify(e.detail).slice(0, 400)}`);
      console.log(`${name}: ${ok} checks hold, ${bad.size} fail`);
      return bad.size === 0;
    },
  };
}
module.exports = { look, broken, drawn, easyNumbers, same, holed, report };
