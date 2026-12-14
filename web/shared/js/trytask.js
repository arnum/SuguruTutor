// Tries for training (14 Dec. 2026): the what-ifs, the chains and both ways, as something you do in Suppose (train.js).
// A try starts from a number in a cell and places what it forces. A what-if is one try that fails; a chain and both ways
// are two, of which at least one is right, so what both rule out is ruled out. No page here: the finder (traingen.js)
// and the judge (train.js) ask the same questions, always of the board as it stands, number by number, never of the
// steps the finder had in mind.
//
// A task, for a board where L can be used:
//   { L, ways: [way] }                  one way, that fails (the technique table's tries: 1)
//   { L, ways: [way, way], lost: [k…] }  two ways, and the options both of them take (tries: 2)
// way = { c, v, path: [k…] }: the number supposed, and the numbers that follow, in order. k = cell * 16 + number.

// the hardest technique that may place a number along the way (no what-if inside a what-if)
const tryTop = () => TT.prev(TT.first("whatif"));

// Do the numbers on the board clash? A cell with nothing left, a number with nowhere to go in a house, or two numbers
// that follow at this moment and cannot both be there (two cells that see each other with only 3 left). Null, or where:
// { cells: […] }, with two: [v, w] when two numbers can only go in that one cell, or { house, v }. known may hold numbers that break a rule.
function tryClash(tu, known) {
  const s = tu.fromKnown(known);
  if (s.broken) return { cells: [s.broken.cell] };
  const must = new Map(); // cell -> the number it has to be
  let hit = null;
  const add = (c, v) => {
    if (must.has(c) && must.get(c) !== v) hit = hit || { cells: [c], two: [must.get(c), v] };
    else must.set(c, v);
  };
  for (let r = 0; r < tu.houses.length; r++) {
    const H = tu.houses[r];
    for (let v = 1; v <= H.length; v++) {
      if (H.some((c) => s.val[c] === v)) continue;
      const at = H.filter((c) => !s.val[c] && s.cand[c] & (1 << v));
      if (!at.length) return { house: r, v };
      if (at.length === 1) add(at[0], v);
    }
  }
  s.cand.forEach((m, c) => {
    if (!s.val[c] && !(m & (m - 1))) add(c, 31 - Math.clz32(m));
  });
  if (hit) return hit;
  const list = [...must];
  for (let i = 0; i < list.length; i++)
    for (let j = 0; j < i; j++) if (list[i][1] === list[j][1] && tu.peer(list[i][0], list[j][0])) return { cells: [list[j][0], list[i][0]] };
  return null;
}
// Does (cell, v) follow from the numbers on the board? Once they clash, everything does.
function tryFollows(tu, known, cell, v) {
  return !!tryClash(tu, known) || tu.follows(known, cell, v, tryTop());
}
const bitsIn = (m) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((v) => m & (1 << v));
const tryPut = (known, keys) => {
  const k = known.slice();
  for (const x of keys) k[x >> 4] = x & 15;
  return k;
};
// The options that two tries both take from the board: k…, as far as each has been followed, and the numbers that follow
// at this moment with it (seen, if not written). a and b: their numbers.
function tryLost(tu, known, a, b) {
  const s = tu.fromKnown(known),
    way = (keys) => {
      const on = tryPut(known, keys);
      return tu.fromKnown(tryPut(on, tu.easyList(on).map(([c, v]) => c * 16 + v)));
    },
    A = way(a),
    B = way(b),
    out = [];
  s.cand.forEach((m, c) => {
    if (s.val[c]) return;
    const gone = m & ~A.cand[c] & ~B.cand[c];
    bitsIn(gone).forEach((v) => out.push(c * 16 + v));
  });
  return out;
}
// Does taking the options k… from the board lead to a number? One the simple moves did not give before
function tryGives(tu, known, keys) {
  const had = tu.easyAfter(known, []);
  return tu.easyAfter(known, keys).some((k) => !had.includes(k));
}
// What has to be right if (c, v) is not: the other number of a cell with two, the other place in a house with two
function tryOthers(tu, known, c, v) {
  const s = tu.fromKnown(known),
    out = new Set(),
    rest = s.cand[c] & ~(1 << v);
  if (s.val[c] || !(s.cand[c] & (1 << v))) return [];
  if (rest && !(rest & (rest - 1))) out.add(c * 16 + (31 - Math.clz32(rest)));
  for (const H of tu.houses) {
    if (!H.includes(c) || v > H.length) continue;
    const at = H.filter((x) => x !== c && !s.val[x] && s.cand[x] & (1 << v));
    if (at.length === 1) out.add(at[0] * 16 + v);
  }
  return [...out];
}

// A chain of the technique's own kind: a mixed chain mixes, the others are of one number, or from cell to cell
function ownChain(L, N) {
  const one = N.every((k) => (k & 15) === (N[0] & 15)),
    cells = N.every((k, i) => i % 2 || k >> 4 === N[i + 1] >> 4);
  return L === TT.code("chain1") ? one : L === TT.code("chain2") ? cells : !one && !cells;
}

// ---------- The tasks a position has for unit L: short ones only (the hints' limit), each played through as the player
// will: every number follows when its turn comes, and at the end the clash, or what both ways take, is on the board.
function tryTasks(tu, known, L) {
  const simple = tu.simpleIn,
    // a path is stricter than the judge: each number is the very next one to see, by the simple moves, or where the
    // technique allows it by one technique
    max = TT.methods(L).some((m) => TT.harder(TT.method(m).within || simple, simple)) ? tryTop() : simple,
    out = [];
  // follow a way to the end: the numbers needed until done(numbers so far) says so; null if it does not get there
  const follow = (start, path, done) => {
    const got = [start];
    for (const k of path) {
      if (done(got)) break;
      if (TT.harder(tu.moveLevel(tryPut(known, got), k >> 4, k & 15, max), max)) return null;
      got.push(k);
    }
    return done(got) && got.length - 1 <= tu.tryMax ? got : null;
  };
  const places = (chain) => chain.filter((x) => x.rel !== false && x.kind === "place").map((x) => x.single.cell * 16 + x.single.v);
  const gives = (lost) => tryGives(tu, known, lost);
  // plain: an easier technique takes it as well (both ways: the what-ifs are no easier, they are the other kind)
  const easier = new Set();
  for (const u of TT.list().filter((u) => TT.beyond(u) && TT.harder(L, u) && !(TT.tries(L) === 2 && TT.tries(u) === 1)))
    for (const a of tu.appsAt(known, u)) for (const t of a.targets) bitsIn(t.mask).forEach((v) => easier.add(t.cell * 16 + v));
  if (TT.tries(L) === 1)
    for (const a of tu.appsAt(known, L)) {
      if (TT.unitOf(a.tech) !== L) continue;
      // one technique on the way at most, as in the hints
      const inner = a.chain.filter((x) => x.rel !== false && x.kind === "elim" && !x.own && TT.harder(TT.unitOf(x.app.tech), simple));
      if (inner.length > 1) continue;
      const start = a.cell * 16 + a.v,
        got = follow(start, places(a.chain), (g) => !!tryClash(tu, tryPut(known, g)));
      if (!got || got.length < 2) continue;
      out.push({ L, ways: [{ c: a.cell, v: a.v, path: got.slice(1) }], gives: gives([start]), plain: easier.has(start) });
    }
  if (TT.tries(L) === 2) {
    for (const a of tu.appsAt(known, L)) {
      const want = a.targets.flatMap((t) => bitsIn(t.mask).map((v) => t.cell * 16 + v));
      // (both ways that make a cell the same number are left out: the task asks for a cell that loses one)
      if (a.nodes ? !ownChain(L, a.nodes) : a.branches[0].val && a.branches[0].val === a.branches[1].val) continue;
      // the pairs "one of these two" to start from, each with what follows: a chain has one at each of its strong links
      // (the colours take turns from any of them), both ways has its own
      const pairs = [];
      if (a.nodes)
        for (let i = 0; i < a.nodes.length; i += 2) {
          const back = [],
            on = [];
          for (let j = i - 2; j >= 0; j -= 2) back.push(a.nodes[j]);
          for (let j = i + 3; j < a.nodes.length; j += 2) on.push(a.nodes[j]);
          pairs.push([a.nodes[i], back, a.nodes[i + 1], on]);
        }
      else pairs.push([a.root.a[0] * 16 + a.root.a[1], places(a.branches[0].chain), a.root.b[0] * 16 + a.root.b[1], places(a.branches[1].chain)]);
      let best = null;
      for (const [ka, pa, kb, pb] of pairs) {
        const took = (g) => {
          const s = tu.fromKnown(tryPut(known, g));
          return want.every((k) => !(s.cand[k >> 4] & (1 << (k & 15))));
        };
        const ga = follow(ka, pa, took),
          gb = follow(kb, pb, took);
        if (!ga || !gb) continue;
        const ways = [ga, gb].map((g) => ({ c: g[0] >> 4, v: g[0] & 15, path: g.slice(1) }));
        // the first start is the one with the fewest others, so "find the other" has one answer if it can
        const others = [ka, kb].map((k) => tryOthers(tu, known, k >> 4, k & 15).length);
        if (others[1] < others[0]) ways.reverse();
        const len = Math.max(ga.length, gb.length);
        if (!best || len < best.len) best = { len, ways };
      }
      // both ways with nothing to follow is an easier technique in disguise
      if (!best || best.len < 2) continue;
      // neither way may clash: then it is a what-if
      if (best.ways.some((w) => tryClash(tu, tryPut(known, [w.c * 16 + w.v].concat(w.path))))) continue;
      out.push({ L, ways: best.ways, lost: want, gives: gives(want), plain: want.every((k) => easier.has(k)) });
    }
  }
  return out;
}
// The task's answer, as a hint shows it (the same form as tutor.easiest, but it ends without a number): of the places the
// technique has on the board, the one the task was made from, and the shortest of those
function tryShown(tu, known, task) {
  const len = (a) => (a.nodes || a.chain || a.branches.flatMap((b) => b.chain)).length,
    same = (a) =>
      TT.tries(task.L) === 1
        ? a.cell === task.ways[0].c && a.v === task.ways[0].v
        : a.targets.flatMap((t) => bitsIn(t.mask).map((v) => t.cell * 16 + v)).join() === task.lost.join();
  const a = tu
    .appsAt(known, task.L)
    .filter((x) => TT.unitOf(x.tech) === task.L && same(x))
    .sort((x, y) => len(x) - len(y))[0];
  if (!a) return null;
  const views = tu.viewsOf(known, a),
    w = task.ways[0];
  return {
    hardest: a.tech,
    hardestLevel: task.L,
    // (a hint leaves a long one to Suppose, but the task's own way is short)
    views: views.some((v) => v.tryIt) ? tu.pathViews(known, a.tech, task.ways, task.lost, tryClash(tu, tryPut(known, [w.c * 16 + w.v].concat(w.path)))) : views,
  };
}
