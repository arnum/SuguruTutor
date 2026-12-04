// Tutor: finds the easiest next number with an explanation (hints), and rates single moves (route analysis).

// The kind of a house as a key (box/row/column/region), from the model's own word for it
function houseKey(M, u) {
  const k = M && M.unitKind ? M.unitKind(u) : "";
  return k === tr("box") ? "box" : k === tr("row") ? "row" : k === tr("column") ? "column" : "region";
}
// "the row", "the region" …: a house named by its kind only, where the board shows which one
function theHouse(M, u) {
  return { box: tr("the box"), row: tr("the row"), column: tr("the column"), region: tr("the region") }[houseKey(M, u)];
}

// Finds the easiest next number from a position and explains the way there step by step.
function createTutor(G, region) {
  const { n, cols } = G;
  // The techniques come from the technique table (tools/grade/techniques.json, TT in gradew.js, 27 Nov. 2026): units (what
  // a player learns, named by a code that never changes, in the table's order) and methods (what the solver applies, the
  // technique numbers). "Level" below means a unit's code; levels are compared by the table's order (TT), never as numbers.
  const TECH_LEVEL = TECHS.methods.map((_, m) => TT.unitOf(m)); // per method: its unit
  const TECH_WEIGHT = TECHS.methods.map((m) => m.weight);
  const isChain = (t) => !!TT.method(t).chain;
  const SINGLES = TT.unitOf(0);
  // the units the solver tries after the singles, in order
  const LADDER = TT.all().filter((c) => c !== SINGLES);
  const CHAIN_MODE = { 7: "x", 8: "xy", 9: "all", 16: "x", 18: "xy", 19: "all" };
  // In Suguru the shortest two-option chain (three cells) is XY-Wing (18), and one mixed shape is W-Wing (19, 28 Nov. 2026):
  // x=y in a cell with options x and y, y between its two places in a region, y=x in a second cell with the same options.
  const isWing = (p) =>
    p.length === 6 &&
    p[0] >> 4 === p[1] >> 4 &&
    p[4] >> 4 === p[5] >> 4 &&
    p[2] >> 4 !== p[3] >> 4 &&
    (p[1] & 15) === (p[2] & 15) &&
    (p[2] & 15) === (p[3] & 15) &&
    (p[3] & 15) === (p[4] & 15) &&
    (p[0] & 15) === (p[5] & 15);
  // The game's rules come from the game's model (boardModel in the game's game.js): houses (RC: regions, or rows,
  // columns and boxes), which houses a cell lies in, the largest number per cell, and cells that may not have the same number.
  const MODEL = boardModel(G, region);
  const { RC, unitsOf, size, peers } = MODEL;
  const KING = !!MODEL.king; // Suguru: equal numbers may not touch (affects the texts)
  const nr = RC.length;
  const peerM = new Uint8Array(n * n);
  peers.forEach((p, a) => p.forEach((b) => (peerM[a * n + b] = 1)));
  const touch = MODEL.touch || (() => false);
  const peer = (a, b) => peerM[a * n + b] === 1;
  // Region shapes (Suguru): a cell that touches every cell of a region one smaller than its own region cannot be any of that
  // region's numbers, so it is its own region's largest number, whatever else is on the board (a cell in the bend of a
  // 4-cell L, in a region of 5: 5). Seen at a glance, so it counts as a single (decided 25 Nov. 2026). shapeVia: the region.
  const shapeV = new Array(n).fill(0),
    shapeVia = new Array(n).fill(-1);
  if (KING)
    for (let c = 0; c < n; c++)
      for (let r = 0; r < nr && !shapeV[c]; r++)
        if (RC[r].length === size[c] - 1 && !RC[r].includes(c) && RC[r].every((o) => touch(c, o))) {
          shapeV[c] = size[c];
          shapeVia[c] = r;
        }
  // The nook (28 Nov. 2026, method 17, a method of neighbour elimination's unit): a cell x that touches every cell of a
  // region but one, y, while x's own region is no bigger. x's number is one that region holds, and there only y is left
  // for it: x and y are the same number, so each keeps only the options the other has. The pairs follow from the shapes.
  const NOOKS = [];
  if (KING)
    for (let r = 0; r < nr; r++) {
      const cells = RC[r];
      if (cells.length < 2) continue;
      for (let x = 0; x < n; x++) {
        if (cells.includes(x) || size[x] > cells.length) continue;
        const miss = cells.filter((c) => !touch(x, c));
        if (miss.length === 1) NOOKS.push({ x, y: miss[0], r });
      }
    }
  // the houses two cells have in common
  const common = (a, b) => unitsOf[a].filter((u) => unitsOf[b].includes(u));
  const pc = (x) => {
    let c = 0;
    while (x) {
      x &= x - 1;
      c++;
    }
    return c;
  };
  const ctz = (x) => 31 - Math.clz32(x & -x);
  const bitsOf = (m) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((v) => m & (1 << v));

  // ---------- state
  function fresh() {
    return { cand: size.map((s) => (1 << (s + 1)) - 2), val: new Array(n).fill(0), broken: null };
  }
  const clone = (s) => ({ cand: s.cand.slice(), val: s.val.slice(), broken: s.broken });
  const solved = (s) => s.val.every((v) => v);
  function place(s, c, v) {
    const bit = 1 << v;
    if (!(s.cand[c] & bit)) {
      s.broken = s.broken || { kind: "cell", cell: c };
      return;
    }
    s.val[c] = v;
    s.cand[c] = bit;
    for (const p of peers[c])
      if (s.cand[p] & bit) {
        s.cand[p] &= ~bit;
        if (!s.cand[p]) s.broken = s.broken || { kind: "cell", cell: p };
      }
  }
  function elim(s, c, m) {
    if (s.val[c] || !(s.cand[c] & m)) return 0;
    const r = s.cand[c] & m;
    s.cand[c] &= ~m;
    if (!s.cand[c]) s.broken = s.broken || { kind: "cell", cell: c };
    return r;
  }
  function fromKnown(known) {
    const s = fresh();
    known.forEach((v, c) => {
      if (v) place(s, c, v);
    });
    return s;
  }
  // applies an elimination; true if it removed anything
  const apply = (s, a) => {
    let r = 0;
    for (const t of a.targets) r |= elim(s, t.cell, t.mask);
    return r !== 0;
  };

  // ---------- singles (all), with a simple human difficulty score
  function singles(s) {
    const best = new Map();
    const add = (x) => {
      const o = best.get(x.cell);
      if (!o || x.score < o.score) best.set(x.cell, x);
    };
    for (let r = 0; r < nr; r++) {
      const cells = RC[r],
        empty = cells.filter((c) => !s.val[c]);
      if (!empty.length) continue;
      let placed = 0;
      for (const c of cells) if (s.val[c]) placed |= 1 << s.val[c];
      const missing = bitsOf(((1 << (cells.length + 1)) - 2) & ~placed);
      if (empty.length === 1 && missing.length === 1 && s.cand[empty[0]] & (1 << missing[0]))
        add({ kind: "last", cell: empty[0], v: missing[0], region: r, score: 0 });
      for (const v of missing) {
        const spots = empty.filter((c) => s.cand[c] & (1 << v));
        // one house can be easier to scan than another (Sudoku: a box easier than a row or column)
        if (spots.length === 1) add({ kind: "hidden", cell: spots[0], v, region: r, score: 1 + cells.length / 10 + (MODEL.unitCost ? MODEL.unitCost(r) : 0) });
      }
    }
    for (let c = 0; c < n; c++)
      if (shapeV[c] && !s.val[c] && s.cand[c] & (1 << shapeV[c]))
        add({ kind: "shape", cell: c, v: shapeV[c], region: unitsOf[c][0], via: shapeVia[c], score: 0.5 });
    for (let c = 0; c < n; c++)
      if (!s.val[c] && pc(s.cand[c]) === 1)
        add({ kind: "naked", cell: c, v: ctz(s.cand[c]), region: unitsOf[c][0], score: 1.5 + size[c] / 10 });
    return [...best.values()].sort((a, b) => a.score - b.score || a.cell - b.cell);
  }
  function singleHolds(s, cell, v) {
    if (s.val[cell]) return null;
    for (const r of unitsOf[cell]) {
      const empty = RC[r].filter((c) => !s.val[c]);
      if (empty.length === 1 && empty[0] === cell && s.cand[cell] & (1 << v)) return "last";
    }
    if (shapeV[cell] === v && s.cand[cell] & (1 << v)) return "shape";
    for (const r of unitsOf[cell]) {
      const spots = RC[r].filter((c) => !s.val[c] && s.cand[c] & (1 << v));
      if (spots.length === 1 && spots[0] === cell && !RC[r].some((c) => s.val[c] === v)) return "hidden";
    }
    if (s.cand[cell] === 1 << v) return "naked";
    return null;
  }
  // The house that makes a single visible: where the cell is the only empty one ("last"), or where the number has only one place
  // ("hidden"). For "naked" the first of the cell's houses.
  function holdUnit(s, cell, v, kind) {
    if (kind === "shape") return shapeVia[cell]; // the region the cell touches all of
    for (const r of unitsOf[cell]) {
      const empty = RC[r].filter((c) => !s.val[c]);
      if (kind === "last" && empty.length === 1 && empty[0] === cell) return r;
      if (kind === "hidden" && !RC[r].some((c) => s.val[c] === v) && empty.filter((c) => s.cand[c] & (1 << v)).length === 1) return r;
    }
    return unitsOf[cell][0];
  }

  // ---------- applications of techniques (all, or only the first)
  // all: also patterns that remove nothing (the practice drills accept every real pattern; grading never asks for these)
  function neighborApps(s, first, all) {
    const out = [];
    for (let r = 0; r < nr; r++) {
      const cells = RC[r];
      for (let v = 1; v <= cells.length; v++) {
        if (cells.some((c) => s.val[c] === v)) continue;
        const bit = 1 << v,
          spots = cells.filter((c) => !s.val[c] && s.cand[c] & bit);
        if (spots.length < 2) continue;
        const targets = [];
        for (const x of peers[spots[0]]) {
          if (s.val[x] || !(s.cand[x] & bit) || spots.includes(x)) continue;
          if (spots.every((sp) => peer(x, sp))) targets.push({ cell: x, mask: bit });
        }
        if (targets.length || (all && seenByOne(spots, r))) {
          out.push({ tech: 2, region: r, v, spots, targets });
          if (first) return out;
        }
      }
    }
    return out;
  }
  // the nook's targets: x and y each lose the options the other cannot be
  const nookTargets = (s, x, y) => {
    const mx = s.val[x] ? 1 << s.val[x] : s.cand[x],
      my = s.val[y] ? 1 << s.val[y] : s.cand[y],
      out = [];
    if (!s.val[x] && s.cand[x] & ~my) out.push({ cell: x, mask: s.cand[x] & ~my });
    if (!s.val[y] && s.cand[y] & ~mx) out.push({ cell: y, mask: s.cand[y] & ~mx });
    return out;
  };
  function nookApps(s, first) {
    const out = [];
    for (const { x, y, r } of NOOKS) {
      const targets = nookTargets(s, x, y);
      if (!targets.length) continue;
      out.push({ tech: 17, cells: [x, y], nook: r, targets });
      if (first) return out;
    }
    return out;
  }
  // the places all see one cell outside their house (the pattern exists even if that cell has nothing to lose)
  const seenByOne = (spots, r) => peers[spots[0]].some((x) => !RC[r].includes(x) && spots.every((sp) => peer(x, sp)));
  // Naked pairs and triples. Their targets come in two kinds (pairs 26 Nov. 2026, triples 28 Nov. 2026): a target that
  // sees all the cells the same way (one house holds them all, or it touches them all) is an ordinary pair or triple
  // (technique 3 or 5); a target that sees them in different ways, some only by a house and the rest only by touching, is
  // a mixed pair or mixed triple (technique 14, unit 4; technique 15, unit 14), which is harder to spot. In Sudoku three
  // cells that see each other share a house, so there every target is ordinary.
  // want: "simple" (only 3 or 5), "mixed" (only 14 or 15), or anything else for both.
  const sameWay = (t, cells) => cells.every((q) => touch(t, q)) || unitsOf[t].some((u) => cells.every((q) => unitsOf[q].includes(u)));
  function nakedApps(s, k, first, all, want) {
    const out = [],
      cs = [];
    for (let c = 0; c < n; c++) {
      const b = pc(s.cand[c]);
      if (!s.val[c] && b >= 2 && b <= k) cs.push(c);
    }
    const ch = [];
    const rec = (st, d, m) => {
      if (d === k) {
        if (pc(m) !== k) return false;
        const targets = [];
        for (const p of peers[ch[0]]) {
          if (s.val[p] || ch.includes(p) || !(s.cand[p] & m)) continue;
          if (ch.every((q) => peer(p, q))) targets.push({ cell: p, mask: s.cand[p] & m });
        }
        const simple = targets.filter((t) => sameWay(t.cell, ch)),
          mixed = targets.filter((t) => !sameWay(t.cell, ch));
        let found = false;
        if (want !== "mixed" && (simple.length || all)) {
          out.push({ tech: k === 2 ? 3 : 5, cells: ch.slice(), mask: m, targets: simple });
          found = true;
        }
        if (want !== "simple" && mixed.length) {
          out.push({ tech: k === 2 ? 14 : 15, cells: ch.slice(), mask: m, targets: mixed });
          found = true;
        }
        return found && first;
      }
      for (let i = st; i < cs.length; i++) {
        const c = cs[i],
          m2 = m | s.cand[c];
        if (pc(m2) > k) continue;
        let ok = true;
        for (let j = 0; j < d; j++)
          if (!peer(ch[j], c)) {
            ok = false;
            break;
          }
        if (!ok) continue;
        ch[d] = c;
        if (rec(i + 1, d + 1, m2)) return true;
      }
      return false;
    };
    rec(0, 0, 0);
    return out;
  }
  function hiddenApps(s, k, first, all) {
    const out = [];
    for (let r = 0; r < nr; r++) {
      const cells = RC[r];
      let placed = 0;
      for (const c of cells) if (s.val[c]) placed |= 1 << s.val[c];
      const open = ((1 << (cells.length + 1)) - 2) & ~placed;
      if (pc(open) < k || (pc(open) === k && !all)) continue;
      for (let m = open; m > 0; m = (m - 1) & open) {
        if (pc(m) !== k) continue;
        const spots = cells.filter((c) => !s.val[c] && s.cand[c] & m);
        if (spots.length !== k) continue;
        const targets = [];
        for (const c of spots) {
          const extra = s.cand[c] & ~m;
          if (extra) targets.push({ cell: c, mask: extra });
        }
        if (targets.length || all) {
          out.push({ tech: k === 2 ? 4 : 6, region: r, mask: m, cells: spots, targets });
          if (first) return out;
        }
      }
    }
    return out;
  }
  // Chain: strong links (a cell with two options / a number with two places in a region) alternating with weak links.
  // The shortest possible chains are found first (iterative deepening).
  function strongLinks(s, mode = "all") {
    const strong = new Map();
    const addS = (a, b) => {
      if (!strong.has(a)) strong.set(a, []);
      if (!strong.has(b)) strong.set(b, []);
      strong.get(a).push(b);
      strong.get(b).push(a);
    };
    if (mode !== "x")
      for (let c = 0; c < n; c++)
        if (!s.val[c] && pc(s.cand[c]) === 2) {
          const [lo, hi] = bitsOf(s.cand[c]);
          addS(c * 16 + lo, c * 16 + hi);
        }
    if (mode !== "xy")
      for (let r = 0; r < nr; r++) {
        const cells = RC[r];
        for (let d = 1; d <= cells.length; d++) {
          if (cells.some((c) => s.val[c] === d)) continue;
          const sp = cells.filter((c) => !s.val[c] && s.cand[c] & (1 << d));
          if (sp.length === 2) addS(sp[0] * 16 + d, sp[1] * 16 + d);
        }
      }
    return strong;
  }
  const weakLink = (a, b, mode = "all") =>
    a !== b && ((a >> 4 === b >> 4 && mode !== "x") || ((a & 15) === (b & 15) && peer(a >> 4, b >> 4)));
  function weakNbrs(s, k, mode = "all") {
    const c = k >> 4,
      d = k & 15,
      out = [];
    if (mode !== "x") for (const e of bitsOf(s.cand[c])) if (e !== d) out.push(c * 16 + e);
    for (const p of peers[c]) if (!s.val[p] && s.cand[p] & (1 << d)) out.push(p * 16 + d);
    return out;
  }
  function groupTargets(keys) {
    const m = new Map();
    for (const z of keys) m.set(z >> 4, (m.get(z >> 4) || 0) | (1 << (z & 15)));
    return [...m].map(([cell, mask]) => ({ cell, mask }));
  }
  // kLo, kHi: the number of strong links searched (2: the three-link chain). In Suguru the shortest single-number chain is
  // its own method (16, 28 Nov. 2026), so the single-number chain (7) starts at 3 there; Sudoku keeps one chain.
  // accept: a test of the chain's nodes (the W-Wing's shape, 19; the mixed chain without it, 9).
  function chainApps(s, first, mode = "all", kLo = 2, kHi = 7, tech = mode === "x" ? 7 : mode === "xy" ? 8 : 9, accept = null) {
    const strong = strongLinks(s, mode);
    if (strong.size < 4) return [];
    const sl = new Array(n * 16); // the strong links by node, for fast lookup in the search (the Map keeps the order nodes are tried in)
    for (const [k, v] of strong) sl[k] = v;
    const out = [],
      seen = new Set(),
      wn = new Array(n * 16), // each node's weak neighbours, found once per search (the board does not change during it)
      nbrs = (k) => wn[k] || (wn[k] = weakNbrs(s, k, mode)),
      onPath = new Uint8Array(n * 16),
      path = [];
    for (let maxK = kLo; maxK <= kHi; maxK++) {
      let budget = 20000;
      const dfs = (A, Y, k) => {
        if (--budget < 0) return false;
        if (k === maxK) {
          const na = nbrs(A);
          let zs = null;
          for (let i = 0; i < na.length; i++) {
            const z = na[i];
            if (!onPath[z] && weakLink(z, Y, mode)) (zs || (zs = [])).push(z);
          }
          if (zs && (!accept || accept(path))) {
            const targets = groupTargets(zs);
            const sig = targets
              .map((t) => t.cell + ":" + t.mask)
              .sort()
              .join("|");
            if (!seen.has(sig)) {
              seen.add(sig);
              out.push({ tech, nodes: path.slice(), cells: [...new Set(path.map((x) => x >> 4))], targets, relCount: k, memPeak: 2 });
              if (first) return true;
            }
          }
          return false;
        }
        for (const W of nbrs(Y)) {
          if (onPath[W] || !sl[W]) continue;
          onPath[W] = 1;
          path.push(W);
          for (const Z of sl[W]) {
            if (onPath[Z]) continue;
            onPath[Z] = 1;
            path.push(Z);
            if (dfs(A, Z, k + 1)) return true;
            onPath[Z] = 0;
            path.pop();
          }
          onPath[W] = 0;
          path.pop();
        }
        return false;
      };
      for (const [A, list] of strong) {
        for (const B of list) {
          for (const x of path) onPath[x] = 0;
          path.length = 0;
          path.push(A, B);
          onPath[A] = onPath[B] = 1;
          if (dfs(A, B, 1)) return out;
        }
        if (budget < 0) break;
      }
      if (out.length) return out;
    }
    return out;
  }

  // Working memory: how many facts are "alive" (needed later) at the same time.
  // Like register allocation in a compiler: a fact lives from when it is found until it is last used.
  // The assumption (node 0) must be remembered all the way to the conclusion.
  function peakLive(nodes, rel, rootDeps) {
    const ids = [...rel].sort((a, b) => a - b),
      END = 1e9,
      last = new Map();
    for (const i of ids) last.set(i, -1);
    for (const j of ids) for (const d of nodes[j].deps) if (last.has(d)) last.set(d, Math.max(last.get(d), j));
    for (const d of rootDeps) if (last.has(d)) last.set(d, END);
    if (last.has(0)) last.set(0, END);
    let peak = 0;
    for (const t of [...ids, END]) {
      let live = 0;
      for (const i of ids) if (i < t && last.get(i) >= t) live++;
      if (live > peak) peak = live;
    }
    return peak;
  }

  // Single-number what-if: assume c0 = x and follow only the number x via "hidden single" in the regions.
  function nishioRun(s, c0, x) {
    const has = new Uint8Array(n),
      placedBy = new Map(),
      removedBy = new Map();
    for (let c = 0; c < n; c++) has[c] = !s.val[c] && s.cand[c] & (1 << x) ? 1 : 0;
    const nodes = [{ deps: new Set() }],
      chain = [];
    const put = (c, id) => {
      placedBy.set(c, id);
      has[c] = 0;
      for (const p of peers[c])
        if (has[p]) {
          has[p] = 0;
          removedBy.set(p, id);
        }
    };
    put(c0, 0);
    let broken = null,
      changed = true;
    // places first; only when no region has one place left, a region whose places all touch (see) a cell outside takes
    // the number from it (3 Dec. 2026: still following one number; before, the run stopped there). So a run that
    // reached the contradiction by places alone is the same as before.
    let elims = false;
    while ((changed || elims) && !broken) {
      const elimPass = !changed && elims;
      changed = false;
      elims = false;
      for (let r = 0; r < nr && !broken; r++) {
        const cells = RC[r];
        if (cells.length < x || cells.some((c) => s.val[c] === x || placedBy.has(c))) continue;
        const spots = cells.filter((c) => has[c]);
        const deps = new Set();
        for (const c of cells) if (!s.val[c] && s.cand[c] & (1 << x) && removedBy.has(c)) deps.add(removedBy.get(c));
        if (spots.length > 1) {
          const lose = peers[spots[0]].filter((q) => has[q] && !cells.includes(q) && spots.every((sp) => peer(q, sp)));
          if (!lose.length) continue;
          if (!elimPass) {
            elims = true; // one to take when the places run out
            continue;
          }
          const id = nodes.length;
          nodes.push({ deps });
          chain.push({ kind: "elim", own: true, app: { tech: 2, region: r, v: x, spots, targets: lose.map((q) => ({ cell: q, mask: 1 << x })) } });
          for (const q of lose) {
            has[q] = 0;
            removedBy.set(q, id);
          }
          changed = true;
          break; // back to the places
        }
        if (elimPass) continue;
        if (!spots.length) {
          broken = { kind: "region", region: r, v: x };
          nodes.push({ deps });
          break;
        }
        const id = nodes.length;
        nodes.push({ deps });
        chain.push({ kind: "place", single: { kind: "hidden", cell: spots[0], v: x, region: r } });
        put(spots[0], id);
        changed = true;
      }
    }
    if (!broken) return null;
    const rel = new Set(),
      stack = [nodes.length - 1];
    while (stack.length) {
      const k = stack.pop();
      if (rel.has(k)) continue;
      rel.add(k);
      for (const d of nodes[k].deps) stack.push(d);
    }
    chain.forEach((st, i) => {
      st.rel = rel.has(i + 1);
    });
    const brokenId = nodes.length - 1,
      relN = new Set([...rel].filter((k) => k !== brokenId));
    relN.add(0);
    return { chain, broken, relCount: chain.filter((st) => st.rel).length, memPeak: peakLive(nodes, relN, nodes[brokenId].deps) };
  }
  function nishioApps(s, first) {
    const out = [];
    for (let sz = 2; sz <= 6; sz++)
      for (let c = 0; c < n; c++) {
        if (s.val[c] || pc(s.cand[c]) !== sz) continue;
        for (const x of bitsOf(s.cand[c])) {
          const r = nishioRun(s, c, x);
          if (r) {
            out.push({
              tech: 10,
              cell: c,
              v: x,
              cells: [c],
              chain: r.chain,
              broken: r.broken,
              relCount: r.relCount,
              memPeak: r.memPeak,
              targets: [{ cell: c, mask: 1 << x }],
            });
            if (first) return out;
          }
        }
      }
    return out;
  }

  // Both ways: follow both options (a cell with two options / a number with two places) with simple moves
  // and trace which steps lead to the common result.
  function runBranch(s, c0, v0, maxSteps = 400) {
    const t = clone(s),
      removedBy = new Map(),
      placedBy = new Map();
    const record = (b, after, node) => {
      for (let c = 0; c < n; c++) {
        if (after.val[c] && !b.val[c]) placedBy.set(c, node);
        for (const d of bitsOf(b.cand[c] & ~after.cand[c])) if (!removedBy.has(c * 16 + d)) removedBy.set(c * 16 + d, node);
      }
    };
    const depsOfCell = (q, b, out) => {
      if (placedBy.has(q)) out.add(placedBy.get(q));
      for (const d of bitsOf(s.cand[q] & ~b.cand[q])) {
        const x = removedBy.get(q * 16 + d);
        if (x !== undefined) out.add(x);
      }
    };
    const nodes = [{ deps: new Set() }],
      chain = [];
    let b = clone(t);
    place(t, c0, v0);
    record(b, t, 0);
    let guard = 0;
    while (!t.broken && !solved(t) && guard++ < maxSteps) {
      const sg = singles(t);
      if (!sg.length) break;
      const x = sg[0],
        deps = new Set();
      b = clone(t);
      if (x.kind === "naked") depsOfCell(x.cell, b, deps);
      else if (x.kind !== "shape")
        // a region shape builds on nothing on the board
        for (const o of RC[x.region])
          if (o !== x.cell && !s.val[o] && (x.kind === "last" || s.cand[o] & (1 << x.v))) {
            if (placedBy.has(o)) deps.add(placedBy.get(o));
            else {
              const y = removedBy.get(o * 16 + x.v);
              if (y !== undefined) deps.add(y);
            }
          }
      place(t, x.cell, x.v);
      nodes.push({ deps });
      chain.push({ kind: "place", single: x });
      record(b, t, nodes.length - 1);
    }
    if (t.broken) return null;
    // relevant steps for a goal (cell g loses mask m)
    const relFor = (g, m) => {
      const root = new Set();
      if (placedBy.has(g)) root.add(placedBy.get(g));
      for (const d of bitsOf(m)) {
        const x = removedBy.get(g * 16 + d);
        if (x !== undefined) root.add(x);
      }
      const rel = new Set([0]),
        st = [...root];
      while (st.length) {
        const k = st.pop();
        if (rel.has(k)) continue;
        rel.add(k);
        for (const y of nodes[k].deps) st.push(y);
      }
      return chain.map((_, i) => rel.has(i + 1));
    };
    const peakFor = (g, m) => {
      const root = new Set();
      if (placedBy.has(g)) root.add(placedBy.get(g));
      for (const d of bitsOf(m)) {
        const x = removedBy.get(g * 16 + d);
        if (x !== undefined) root.add(x);
      }
      const rel = new Set([0]),
        st = [...root];
      while (st.length) {
        const k = st.pop();
        if (rel.has(k)) continue;
        rel.add(k);
        for (const y of nodes[k].deps) st.push(y);
      }
      return peakLive(nodes, rel, root);
    };
    return { t, chain, relFor, peakFor };
  }
  function bothWaysApps(s, first, maxSteps = 400) {
    const roots = [];
    for (let c = 0; c < n; c++)
      if (!s.val[c] && pc(s.cand[c]) === 2) {
        const [lo, hi] = bitsOf(s.cand[c]);
        roots.push({ kind: "cell", a: [c, lo], b: [c, hi] });
      }
    for (let r = 0; r < nr; r++) {
      const cells = RC[r];
      for (let d = 1; d <= cells.length; d++) {
        if (cells.some((c) => s.val[c] === d)) continue;
        const sp = cells.filter((c) => !s.val[c] && s.cand[c] & (1 << d));
        if (sp.length === 2) roots.push({ kind: "region", region: r, a: [sp[0], d], b: [sp[1], d] });
      }
    }
    const out = [];
    for (const root of roots) {
      const A = runBranch(s, root.a[0], root.a[1], maxSteps);
      if (!A) continue;
      const B = runBranch(s, root.b[0], root.b[1], maxSteps);
      if (!B) continue;
      for (let g = 0; g < n; g++) {
        if (s.val[g]) continue;
        const gone = s.cand[g] & ~A.t.cand[g] & ~B.t.cand[g];
        if (!gone) continue;
        const relA = A.relFor(g, gone),
          relB = B.relFor(g, gone);
        const chainA = A.chain.map((st, i) => ({ ...st, rel: relA[i] })),
          chainB = B.chain.map((st, i) => ({ ...st, rel: relB[i] }));
        out.push({
          tech: 12,
          root,
          goal: g,
          cells: root.a[0] === root.b[0] ? [root.a[0]] : [root.a[0], root.b[0]],
          branches: [
            { start: root.a, chain: chainA, val: A.t.val[g] },
            { start: root.b, chain: chainB, val: B.t.val[g] },
          ],
          targets: [{ cell: g, mask: gone }],
          relCount: relA.filter(Boolean).length + relB.filter(Boolean).length,
          memPeak: Math.max(A.peakFor(g, gone), B.peakFor(g, gone) + 1),
        });
        if (first) return out;
      }
    }
    return out;
  }

  // One step in a what-if chain (simplest first), with details for the explanation
  function chainStep(s, maxLevel, early) {
    // What-if with techniques: if a pair, a triple or a neighbour elimination gives a contradiction straight away (a cell without
    // options), it is taken first. Then the short reasoning is found, not only the one the singles lead to. Only in the
    // first steps (early): that is where the short reasoning is.
    // the methods allowed inside (the units up to maxLevel, in order), as finders
    const upTo = LADDER.filter((L) => !TT.harder(L, maxLevel)).flatMap((L) => TT.methods(L));
    if (upTo.length && early) {
      const quick = upTo.filter((m) => TT.method(m).pattern).map((m) => () => FIND[m](s, false));
      for (const f of quick)
        for (const a of f()) {
          const T = clone(s);
          apply(T, a);
          if (T.broken) {
            apply(s, a);
            return { kind: "elim", app: a };
          }
        }
    }
    const sg = singles(s);
    if (sg.length) {
      const x = sg[0];
      place(s, x.cell, x.v);
      return { kind: "place", single: x };
    }
    // empty region places are a contradiction
    for (let r = 0; r < nr; r++) {
      const cells = RC[r];
      for (let v = 1; v <= cells.length; v++) {
        if (cells.some((c) => s.val[c] === v)) continue;
        if (!cells.some((c) => !s.val[c] && s.cand[c] & (1 << v))) {
          s.broken = s.broken || { kind: "region", region: r, v };
          return { kind: "stop" };
        }
      }
    }
    const tries = upTo.filter((m) => TT.method(m).inner).map((m) => () => FIND[m](s, true));
    for (const f of tries) {
      const a = f();
      if (a.length) {
        apply(s, a[0]);
        return { kind: "elim", app: a[0] };
      }
    }
    return null;
  }
  // What-if with tracing: each step in the chain gets a list of the earlier steps it builds on.
  // Afterwards it is traced backwards from the contradiction, so only the steps that actually carry the argument are counted.
  function runTrial(s, cell, v, inner, maxSteps = 400) {
    const t = clone(s);
    const removedBy = new Map(),
      placedBy = new Map();
    const key = (c, d) => c * 16 + d;
    const record = (b, after, node) => {
      for (let c = 0; c < n; c++) {
        if (after.val[c] && !b.val[c]) placedBy.set(c, node);
        const gone = b.cand[c] & ~after.cand[c];
        for (const d of bitsOf(gone)) if (!removedBy.has(key(c, d))) removedBy.set(key(c, d), node);
      }
    };
    const depsOfCell = (q, b, out) => {
      if (placedBy.has(q)) out.add(placedBy.get(q));
      for (const d of bitsOf(s.cand[q] & ~b.cand[q])) {
        const x = removedBy.get(key(q, d));
        if (x !== undefined) out.add(x);
      }
    };
    const nodes = [{ deps: new Set() }]; // node 0 = the assumption
    let b = clone(t);
    place(t, cell, v);
    record(b, t, 0);
    const chain = [];
    let guard = 0;
    while (!t.broken && !solved(t) && guard++ < maxSteps) {
      b = clone(t);
      const st = chainStep(t, inner, guard <= 3);
      if (!st) break;
      if (st.kind === "stop") break;
      const id = nodes.length,
        deps = new Set();
      if (st.kind === "place") {
        const x = st.single,
          r = x.region;
        if (x.kind === "naked") depsOfCell(x.cell, b, deps);
        else if (x.kind !== "shape")
          for (const o of RC[r])
            if (o !== x.cell && !s.val[o] && (x.kind === "last" || s.cand[o] & (1 << x.v))) {
              if (placedBy.has(o)) deps.add(placedBy.get(o));
              else {
                const y = removedBy.get(key(o, x.v));
                if (y !== undefined) deps.add(y);
              }
            }
      } else {
        const a = st.app;
        const cells = new Set(a.tech === 2 ? a.spots : a.cells);
        if (a.region !== undefined) RC[a.region].forEach((c) => cells.add(c));
        for (const q of cells) depsOfCell(q, b, deps);
      }
      nodes.push({ deps });
      chain.push(st);
      record(b, t, id);
    }
    if (!t.broken) return null;
    // the contradiction's dependencies
    const br = t.broken,
      root = new Set();
    if (br.kind === "cell") depsOfCell(br.cell, t, root);
    else {
      const r = br.region;
      for (const o of RC[r]) depsOfCell(o, t, root);
    }
    const rel = new Set([0]),
      stack = [...root];
    while (stack.length) {
      const x = stack.pop();
      if (rel.has(x)) continue;
      rel.add(x);
      for (const y of nodes[x].deps) stack.push(y);
    }
    chain.forEach((st, i) => {
      st.rel = rel.has(i + 1);
    });
    return { chain, broken: t.broken, relCount: rel.size - 1, memPeak: peakLive(nodes, rel, root) };
  }
  function trialApps(s, inner, first, maxSteps = 400) {
    const out = [];
    for (let sz = 2; sz <= 5; sz++)
      for (let c = 0; c < n; c++) {
        if (s.val[c] || pc(s.cand[c]) !== sz) continue;
        for (const v of bitsOf(s.cand[c])) {
          const r = runTrial(s, c, v, inner, maxSteps);
          if (r) {
            out.push({
              tech: inner === SINGLES ? 11 : 13, // with singles only, or with techniques
              cell: c,
              v,
              chain: r.chain,
              broken: r.broken,
              relCount: r.relCount,
              memPeak: r.memPeak,
              targets: [{ cell: c, mask: 1 << v }],
            });
            if (first) return out;
          }
        }
      }
    return out;
  }
  // ---------- The what-if family (the units of family "whatif": single-number what-if, with singles, both ways, with techniques) is compared
  // on effort, not on kind: a short what-if with a pair is easier than a long one with singles. The effort is the grade's
  // (stepEffort in grade.js, "as you used to play"): recognition + the length of the whole reasoning + the techniques inside the chain +
  // memory, with the game's weights (GW). len = support steps + the assumption + the chain's relevant steps.
  const WHATIF_L = TT.first("whatif"); // the first unit of the what-if family: from there the family is compared as one
  // the techniques used inside a what-if (not the single-number what-if's own steps: following the number is the what-if)
  const innerTechs = (a) => (a.chain || []).filter((st) => st && st.rel !== false && st.kind === "elim" && st.app && !st.own).map((st) => st.app.tech);
  function whatIfCost(a, len) {
    const W = typeof GW !== "undefined" ? GW : null;
    if (!W) return TECH_WEIGHT[a.tech] / 100 + len;
    const T = a.tech,
      innerR = innerTechs(a).reduce((m, t) => Math.max(m, W.recog[t] || 0), 0),
      lg = Math.log2(Math.max(1, len));
    const c =
      W.recog[T] +
      W.len * lg +
      (W.link ? W.link[T] : 0) * Math.max(0, Math.max(1, len) - 1) +
      W.inner * innerR +
      W.pencil.mem[2][T] * Math.log2(1 + (a.memPeak || 0)) +
      (W.pencil.len ? W.pencil.len[2][T] : 0) * lg;
    return Math.round(c * 1e6) / 1e6;
  }
  // The lowest price a technique level can have: its easiest method at the shortest length (chains and what-ifs have at
  // least one link after the start; a chain keeps 2 things in mind). A level whose floor is not below the cheapest way
  // found cannot beat it, so it is not searched.
  const floorOf = [];
  const levelFloor = (L) => {
    if (floorOf[L] !== undefined) return floorOf[L];
    let m = Infinity;
    for (const T of TT.methods(L)) m = Math.min(m, TT.method(T).byLength ? whatIfCost({ tech: T, memPeak: isChain(T) ? 2 : 0 }, 2) : whatIfCost({ tech: T }, 1));
    return (floorOf[L] = m);
  };
  // Each method's finder: (s, first, all) -> applications. all: also patterns that give nothing (drills, Quick call).
  const FIND = {
    2: (s, first, all) => neighborApps(s, first, all),
    17: (s, first) => nookApps(s, first),
    3: (s, first, all) => nakedApps(s, 2, first, all, "simple"),
    4: (s, first, all) => hiddenApps(s, 2, first, all),
    14: (s, first, all) => nakedApps(s, 2, first, all, "mixed"),
    5: (s, first, all) => nakedApps(s, 3, first, all, "simple"),
    15: (s, first, all) => nakedApps(s, 3, first, all, "mixed"),
    6: (s, first, all) => hiddenApps(s, 3, first, all),
    16: (s, first) => (KING ? chainApps(s, first, "x", 2, 2, 16) : []),
    7: (s, first) => chainApps(s, first, "x", KING ? 3 : 2),
    18: (s, first) => (KING ? chainApps(s, first, "xy", 3, 3, 18) : []),
    8: (s, first) => chainApps(s, first, "xy", KING ? 4 : 2),
    19: (s, first) => (KING ? chainApps(s, first, "all", 3, 3, 19, isWing) : []),
    9: (s, first) => chainApps(s, first, "all", 2, 7, 9, KING ? (p) => !isWing(p) : null),
    10: (s, first) => nishioApps(s, first),
    11: (s, first) => trialApps(s, TT.method(11).within, first),
    12: (s, first) => bothWaysApps(s, first),
    13: (s, first) => trialApps(s, TT.method(13).within, first),
  };
  // everything a unit's methods find, in the table's order
  function levelApps(s, L) {
    return TT.methods(L).flatMap((m) => (FIND[m] ? FIND[m](s, false) : []));
  }

  // ---------- validity on replay (after pruning)
  function refresh(T, a) {
    // returns an updated copy of the application if its premise still holds in T, otherwise null
    if (a.place) {
      const k = singleHolds(T, a.cell, a.v);
      if (!k) return null;
      const b = placeApp(T, { kind: k, cell: a.cell, v: a.v, region: a.single.region });
      return b.targets.length ? b : null;
    }
    if (a.tech === 2) {
      const cells = RC[a.region],
        bit = 1 << a.v;
      if (cells.some((c) => T.val[c] === a.v)) return null;
      const spots = cells.filter((c) => !T.val[c] && T.cand[c] & bit);
      if (spots.length < 2 || !spots.every((c) => a.spots.includes(c))) return null;
      const targets = a.targets.filter((t) => !T.val[t.cell] && T.cand[t.cell] & bit && spots.every((sp) => peer(t.cell, sp)));
      return targets.length ? { ...a, spots, targets } : null;
    }
    if (a.tech === 17) {
      const now = nookTargets(T, a.cells[0], a.cells[1]);
      const targets = a.targets.map((t) => ({ cell: t.cell, mask: t.mask & ((now.find((u) => u.cell === t.cell) || { mask: 0 }).mask) })).filter((t) => t.mask);
      return targets.length ? { ...a, targets } : null;
    }
    if (a.tech === 3 || a.tech === 5 || a.tech === 14 || a.tech === 15) {
      if (a.cells.some((c) => T.val[c])) return null;
      const u = a.cells.reduce((m, c) => m | T.cand[c], 0);
      if (u & ~a.mask) return null;
      const targets = a.targets.map((t) => ({ cell: t.cell, mask: T.cand[t.cell] & a.mask })).filter((t) => !T.val[t.cell] && t.mask);
      return targets.length ? { ...a, targets } : null;
    }
    if (a.tech === 4 || a.tech === 6) {
      const cells = RC[a.region];
      if (cells.some((c) => T.val[c] && a.mask & (1 << T.val[c]))) return null;
      const spots = cells.filter((c) => !T.val[c] && T.cand[c] & a.mask);
      if (!spots.every((c) => a.cells.includes(c)) || spots.length !== a.cells.length) return null;
      const targets = a.cells.map((c) => ({ cell: c, mask: T.cand[c] & ~a.mask })).filter((t) => t.mask);
      return targets.length ? { ...a, targets } : null;
    }
    if (a.tech === 12) {
      const A = runBranch(T, a.root.a[0], a.root.a[1]),
        B = A && runBranch(T, a.root.b[0], a.root.b[1]);
      if (!A || !B || T.val[a.goal]) return null;
      const gone = T.cand[a.goal] & ~A.t.cand[a.goal] & ~B.t.cand[a.goal] & a.targets[0].mask;
      if (!gone) return null;
      const relA = A.relFor(a.goal, gone),
        relB = B.relFor(a.goal, gone);
      return {
        ...a,
        targets: [{ cell: a.goal, mask: gone }],
        branches: [
          { start: a.root.a, chain: A.chain.map((st, i) => ({ ...st, rel: relA[i] })), val: A.t.val[a.goal] },
          { start: a.root.b, chain: B.chain.map((st, i) => ({ ...st, rel: relB[i] })), val: B.t.val[a.goal] },
        ],
        relCount: relA.filter(Boolean).length + relB.filter(Boolean).length,
        memPeak: Math.max(A.peakFor(a.goal, gone), B.peakFor(a.goal, gone) + 1),
      };
    }
    if (isChain(a.tech)) {
      for (const k of a.nodes) if (T.val[k >> 4] || !(T.cand[k >> 4] & (1 << (k & 15)))) return null;
      for (let i = 0; i + 1 < a.nodes.length; i += 2) {
        const x = a.nodes[i],
          y = a.nodes[i + 1];
        if (x >> 4 === y >> 4) {
          if (pc(T.cand[x >> 4]) !== 2) return null;
        } else {
          // strong link: the number has exactly the two places in a shared house
          const d = x & 15;
          const ok = common(x >> 4, y >> 4).some((r) => {
            const sp = RC[r].filter((c) => !T.val[c] && T.cand[c] & (1 << d));
            return sp.length === 2 && !RC[r].some((c) => T.val[c] === d);
          });
          if (!ok) return null;
        }
      }
      const targets = a.targets.map((t) => ({ cell: t.cell, mask: T.cand[t.cell] & t.mask })).filter((t) => !T.val[t.cell] && t.mask);
      return targets.length ? { ...a, targets } : null;
    }
    // what-if
    if (T.val[a.cell] || !(T.cand[a.cell] & (1 << a.v))) return null;
    const r = a.tech === 10 ? nishioRun(T, a.cell, a.v) : runTrial(T, a.cell, a.v, TT.method(a.tech).within);
    return r ? { ...a, chain: r.chain, broken: r.broken, relCount: r.relCount, memPeak: r.memPeak } : null;
  }
  // A single as a step of an explanation (3 Dec. 2026): the cell is the number, so the cells it sees lose it (and the
  // cell its other options). Used after a what-if elsewhere: "b5 cannot be 3, so b5 = 2, so c4 loses 2".
  function placeApp(s, x) {
    const bit = 1 << x.v,
      targets = [];
    if (s.cand[x.cell] & ~bit) targets.push({ cell: x.cell, mask: s.cand[x.cell] & ~bit });
    for (const p of peers[x.cell]) if (!s.val[p] && s.cand[p] & bit) targets.push({ cell: p, mask: bit });
    return { tech: x.kind === "naked" ? 0 : 1, place: true, cell: x.cell, v: x.v, single: x, cells: [x.cell], targets };
  }
  // The few singles after which a cell is a single (at most maxN, each the one that gets there at once if any): what a
  // what-if elsewhere needs to explain the move. null when they do not get there.
  function followSingles(T0, cell, v, maxN) {
    const U = clone(T0),
      then = [],
      used = new Set();
    for (let k = 0; k < maxN; k++) {
      const cands = singles(U).filter((x) => x.cell !== cell && !used.has(x.cell));
      if (!cands.length) return null;
      let pick = null;
      for (const x of cands) {
        const V = clone(U);
        apply(V, placeApp(V, x));
        if (!V.broken && singleHolds(V, cell, v)) {
          pick = x;
          break;
        }
      }
      const x = pick || cands[0],
        a = placeApp(U, x);
      apply(U, a);
      used.add(x.cell);
      then.push(a);
      if (U.broken) return null;
      if (pick) return then;
    }
    return null;
  }
  function replay(S0, list, cell, v) {
    const T = clone(S0),
      out = [];
    for (const a of list) {
      const b = refresh(T, a);
      if (!b) continue; // the step is superfluous or no longer justified here

      out.push({ app: b, before: clone(T) });
      apply(T, b);
      if (T.broken) return null;
    }
    const kind = singleHolds(T, cell, v);
    return kind ? { steps: out, kind, after: T } : null;
  }

  // The what-if with the least effort (whatIfCost) that gives a number. The length is the whole reasoning: the steps it builds on
  // (support), the assumption and the relevant steps in the chain. Candidates are searched both in S (after the easier eliminations, steps) and
  // in S0 (without), so a short what-if that does not need the eliminations can beat a longer one that does.
  // want(T) gives the single that must come out of it, or null. Answer: { a, x, fromS0 } or null.
  // cap: the price of the cheapest way found so far (Infinity: none). A kind of what-if that cannot get under it at its
  // shortest is not searched, and the runs are cut at about twice the links it can afford.
  function whatIfBest(S0, S, steps, want, cap = Infinity) {
    const raw = [];
    // the most relevant links a what-if of kind T can have and still cost less than cap (-1: none)
    const relMax = (T) => {
      if (!(cap < Infinity)) return Infinity;
      let r = -1;
      while (r < 60 && whatIfCost({ tech: T }, 2 + r) < cap) r++;
      return r;
    };
    const run = (T) => (relMax(T) === Infinity ? 400 : 2 * relMax(T) + 2);
    const consider = (St, a, fromS0) => {
      const T = clone(St);
      apply(T, a);
      if (T.broken) return;
      const x = want(T);
      if (!x) return;
      const rel = a.relCount || 0,
        k = x.then ? x.then.length : 0, // singles after it (a what-if elsewhere)
        lb = whatIfCost(a, 1 + rel + k) + (x.score || 0) * 0.1;
      if (lb >= cap) return;
      raw.push({ a, x, fromS0, rel, k, lb, ub: (fromS0 ? 1 + rel : steps.length + 1 + rel) + k });
    };
    const base = (St) =>
      nishioApps(St, false).concat(relMax(11) >= 0 ? trialApps(St, SINGLES, false, run(11)) : [], relMax(12) >= 0 ? bothWaysApps(St, false, run(12)) : []);
    for (const a of base(S)) consider(S, a, false);
    if (steps.length) for (const a of base(S0)) consider(S0, a, true);
    if (!raw.length) return null;
    // what-if with techniques: only so far that it can become shorter than the best so far (ub: the length at most), and only with
    // techniques up to triples inside the chain (a short what-if with a chain inside is not short). The same run as with all
    // techniques as long as it succeeds (the chains are only used when nothing up to triples can be used), so the replay
    // finds it again.
    const lim = Math.min(...raw.map((r) => r.ub), relMax(13) + 1) - 1; // relCount < lim
    if (lim > 0)
      for (const [St, fromS0] of steps.length ? [[S0, true], [S, false]] : [[S, false]])
        for (const a of trialApps(St, TT.code("triples"), false, Math.max(2, 2 * lim + 2))) if ((a.relCount || 0) < lim) consider(St, a, fromS0);
    // the support steps that are actually needed (as in finish: remove one at a time as long as the number still holds)
    const support = (r) => {
      if (r.fromS0 || !steps.length) return 0;
      let kept = steps.concat([r.a], r.x.then || []);
      let res = replay(S0, kept, r.x.cell, r.x.v);
      const still = (r2) =>
        r2 && r2.steps.length && (r.x.then ? r2.steps.some((q) => q.app.tech === r.a.tech && q.app.cell === r.a.cell) : r2.steps[r2.steps.length - 1].app.tech === r.a.tech);
      if (res)
        for (let i = steps.length - 1; i >= 0; i--) {
          const t = kept.slice(0, i).concat(kept.slice(i + 1)),
            r2 = replay(S0, t, r.x.cell, r.x.v);
          if (still(r2)) {
            kept = t;
            res = r2;
          }
        }
      return res ? res.steps.length - 1 - (r.x.then ? r.x.then.length : 0) : steps.length;
    };
    // cheapest first (lower bound without support); the support is only computed as long as it can make a difference
    raw.sort((p, q) => p.lb - q.lb);
    let best = null;
    for (const r of raw) {
      if (best && r.lb >= best.key) break;
      const len = support(r) + 1 + r.rel + r.k;
      const key = whatIfCost(r.a, len) + (r.x.score || 0) * 0.1;
      if (!best || key < best.key) best = { a: r.a, x: r.x, fromS0: r.fromS0, len, key };
    }
    return best;
  }
  // ---------- the easiest next number
  // The price of support steps that only remove options: the dearest of them (the grade takes the hardest step)
  const stepsKey = (list) => list.reduce((m, a) => Math.max(m, whatIfCost(a, 1 + (a.relCount || 0))), 0);
  function easiest(known) {
    const S0 = fromKnown(known);
    if (S0.broken || solved(S0)) return null;
    const sg = singles(S0);
    if (sg.length) return build(S0, { steps: [], kind: sg[0].kind, after: S0 }, sg[0].cell, sg[0].v);
    const want = (T) => singles(T)[0] || null;
    // By price, not by the order of the techniques (decided 25 Nov. 2026). search(S, steps): the cheapest way from S (after the
    // support steps) to a number, as { key, steps, S, x }. The price is the grade's own (whatIfCost: the method's
    // recognition, the length of the reasoning, techniques inside, memory); a way's price is its dearest step. The techniques
    // are tried from the easiest; once a way is found, harder techniques are still tried as long as their recognition alone
    // is below its price, so a short chain or what-if can beat a triple or a long chain, while a pair is cheaper than even a
    // simple what-if. A technique that only removes options is applied in full (as before), and where that leads is compared
    // with the harder techniques that give a number directly.
    let calls = 0;
    const search = (S, steps) => {
      const ready = singles(S)[0];
      if (ready) return { key: stepsKey(steps), steps, S, x: ready };
      if (++calls > 300) return null;
      const base = stepsKey(steps);
      let best = null,
        triedOn = false,
        onWay = false; // best is where the option-removing steps lead: that search already compared the what-ifs
      for (const L of LADDER) {
        if (best && (TT.harder(L, WHATIF_L) || levelFloor(L) >= best.key || (L === WHATIF_L && onWay))) continue;
        if (L === WHATIF_L) {
          const w = whatIfBest(S0, S, steps, want, best ? best.key : Infinity);
          if (w) {
            const T = clone(w.fromS0 ? S0 : S);
            apply(T, w.a);
            const key = Math.max(w.fromS0 ? 0 : base, w.key);
            if (!best || key < best.key) best = { key, steps: (w.fromS0 ? [] : steps).concat([w.a]), S: T, x: w.x };
            continue;
          }
          if (best) continue;
        }
        const apps = levelApps(S, L);
        if (!apps.length) continue;
        let bestApp = null,
          bestSingle = null;
        for (const a of apps) {
          const T = clone(S);
          apply(T, a);
          if (T.broken) continue;
          const x = singles(T)[0];
          // within a technique: the easiest technique, the shortest chain (what-if), the easiest number afterwards
          const key = (y) => TECH_WEIGHT[y.a.tech] / 100 + (y.a.relCount || 0) + y.x.score * 0.1;
          if (x && (!bestSingle || key({ a, x }) < key({ a: bestApp, x: bestSingle }))) {
            bestApp = a;
            bestSingle = x;
          }
        }
        if (bestApp) {
          const key = Math.max(base, whatIfCost(bestApp, 1 + (bestApp.relCount || 0)) + bestSingle.score * 0.1);
          if (!best || key < best.key) {
            const T = clone(S);
            apply(T, bestApp);
            best = { key, steps: steps.concat([bestApp]), S: T, x: bestSingle };
          }
          continue;
        }
        if (best || triedOn) continue;
        // only removes options: all of them, and on from there
        const T = clone(S),
          st = steps.slice();
        for (const a of apps) if (apply(T, a)) st.push(a);
        if (st.length === steps.length) continue;
        triedOn = true;
        const on = search(T, st);
        if (on) {
          best = on;
          onWay = true;
        }
      }
      return best;
    };
    const plan = search(clone(S0), []);
    if (!plan) return null;
    const { steps, S } = plan,
      { cell, v } = plan.x;
    // prune steps that are not needed for exactly this number
    let kept = steps.slice();
    let res = replay(S0, kept, cell, v);
    for (let i = kept.length - 1; i >= 0 && res; i--) {
      const tryList = kept.slice(0, i).concat(kept.slice(i + 1));
      const r2 = replay(S0, tryList, cell, v);
      if (r2) {
        kept = tryList;
        res = r2;
      }
    }
    if (!res) res = { steps: steps.map((a) => ({ app: a, before: null })), kind: singleHolds(S, cell, v) || "naked", after: S };
    return build(S0, res, cell, v);
  }

  // ---------- texts (translated with tr(); see js/i18n.js)
  const nm = (c) => "abcdefghij"[c % cols] + (Math.floor(c / cols) + 1);
  const list = (arr) => (arr.length <= 1 ? arr.join("") : arr.slice(0, -1).join(", ") + " " + tr("and") + " " + arr[arr.length - 1]);
  const vals = (m) => list(bitsOf(m).map(String));
  // "cannot be 4" / "can be neither 1 nor 2" / "can be neither 2, 3 nor 4"
  const cannot = (m) => {
    const b = bitsOf(m);
    return b.length === 1
      ? tr("cannot be {v}", { v: b[0] })
      : tr("can be neither {a} nor {b}", { a: b.slice(0, -1).join(", "), b: b[b.length - 1] });
  };
  const groupByMask = (targets) => {
    const g = new Map();
    for (const t of targets) {
      if (!g.has(t.mask)) g.set(t.mask, []);
      g.get(t.mask).push(t.cell);
    }
    return [...g];
  };
  const regionName = (r) => MODEL.unitName(r, nm, list); // "the region with a1, b1 and c1" / "row 3"
  // The shared house where a number has exactly two places (a strong link between two cells) in the state st
  const strongUnit = (a, b, d, st) =>
    common(a, b).find((r) => !st || (RC[r].filter((c) => !st.val[c] && st.cand[c] & (1 << d)).length === 2 && !RC[r].some((c) => st.val[c] === d))) ??
    common(a, b)[0];

  // A mixed pair's or triple's target: the cells in its house (byHouse) and the ones it only touches (byTouch)
  const mixedSides = (a, t) => {
    const byHouse = a.cells.filter((q) => unitsOf[q].some((u) => unitsOf[t].includes(u)));
    return { byHouse, byTouch: a.cells.filter((q) => !byHouse.includes(q)), house: unitsOf[t].find((u) => unitsOf[byHouse[0]].includes(u)) };
  };
  const mixedWhy = (a, t) => {
    const m = mixedSides(a, t.cell);
    return tr("{cell} touches {a} and is in the same region as {b}, so it {cannot}.", { cell: nm(t.cell), a: list(m.byTouch.map(nm)), b: list(m.byHouse.map(nm)), cannot: cannot(t.mask) });
  };
  // the nook: why the two cells are the same number, and what each loses by it
  const nookWhy = (a) =>
    tr("{x} touches every cell of {region} except {y}, and its own region is no bigger. So {x}'s number is one that region has, and the only place left for it there is {y}: {x} and {y} are the same number.", {
      x: nm(a.cells[0]),
      y: nm(a.cells[1]),
      region: regionName(a.nook),
    });
  const nookLoses = (a, st) =>
    a.targets
      .map((t) => {
        const o = t.cell === a.cells[0] ? a.cells[1] : a.cells[0];
        return st.val[o]
          ? tr("{other} is {v}, so {cell} {cannot}.", { other: nm(o), v: st.val[o], cell: nm(t.cell), cannot: cannot(t.mask) })
          : tr("{other} has only {vals} left, so {cell} {cannot}.", { other: nm(o), vals: vals(st.cand[o]), cell: nm(t.cell), cannot: cannot(t.mask) });
      })
      .join(" ");
  function stepText(a, st) {
    if (a.place) {
      const others = a.targets.filter((t) => t.cell !== a.cell).map((t) => nm(t.cell));
      return others.length
        ? tr("Now {cell} can only be {v}, so {cells} cannot be {v}.", { cell: nm(a.cell), v: a.v, cells: list(others) })
        : tr("Now {cell} can only be {v}.", { cell: nm(a.cell), v: a.v });
    }
    if (a.tech === 17) return nookWhy(a) + " " + nookLoses(a, st);
    if (a.tech === 2) {
      const sp = list(a.spots.map(nm)),
        tg = list(a.targets.map((t) => nm(t.cell)));
      const all = a.spots.length === 2 ? tr("both cells") : tr("all {n} cells", { n: a.spots.length });
      return (
        tr("In {region}, {v} can only go in {spots}. We don't know where, but {v} lands in one of them.", { region: regionName(a.region), v: a.v, spots: sp }) +
        " " +
        (KING
          ? a.targets.length > 1
            ? tr("{cells} touch {all}, so they cannot be {v}.", { cells: tg, all, v: a.v })
            : tr("{cells} touches {all}, so it cannot be {v}.", { cells: tg, all, v: a.v })
          : a.targets.length > 1
            ? tr("{cells} see {all}, so they cannot be {v}.", { cells: tg, all, v: a.v })
            : tr("{cells} sees {all}, so it cannot be {v}.", { cells: tg, all, v: a.v }))
      );
    }
    if (a.tech === 3 || a.tech === 5 || a.tech === 14 || a.tech === 15) {
      const kk = a.cells.length,
        cs = list(a.cells.map(nm));
      const shared = a.cells.reduce((acc, c) => acc.filter((u) => unitsOf[c].includes(u)), unitsOf[a.cells[0]]);
      let s =
        (shared.length
          ? KING
            ? tr("{cells} are in the same region and between them can only be {vals}.", { cells: cs, vals: vals(a.mask) })
            : tr("{cells} lie in {unit} and between them can only be {vals}.", { cells: cs, unit: regionName(shared[0]), vals: vals(a.mask) })
          : KING && kk === 2
            ? tr("{cells} touch, so they cannot be the same number. Between them they can only be {vals}.", { cells: cs, vals: vals(a.mask) })
            : tr("{cells} see each other and between them can only be {vals}.", { cells: cs, vals: vals(a.mask) })) +
        " " +
        (kk === 2 ? tr("So those two numbers are used up by exactly those two cells.") : tr("So those three numbers are used up by exactly those three cells.")) +
        " ";
      // a mixed pair or triple: how each target sees the cells, some by the region and the rest by touching
      if (a.tech === 14 || a.tech === 15) return s + a.targets.map((t) => mixedWhy(a, t)).join(" ");
      s += groupByMask(a.targets)
        .map(([m, cs]) =>
          kk === 2
            ? tr("Seeing both of them, {cells} {cannot}.", { cells: list(cs.map(nm)), cannot: cannot(m) })
            : tr("Seeing all three of them, {cells} {cannot}.", { cells: list(cs.map(nm)), cannot: cannot(m) }),
        )
        .join(" ");
      if (KING && kk === 3 && a.targets.length === 1) {
        const four = a.cells.concat(a.targets[0].cell);
        const rs = four.map((c) => Math.floor(c / cols)),
          csx = four.map((c) => c % cols);
        if (Math.max(...rs) - Math.min(...rs) === 1 && Math.max(...csx) - Math.min(...csx) === 1)
          s += " " + tr("The four cells form a 2×2 block, so they must all be different.");
      }
      return s;
    }
    if (a.tech === 4 || a.tech === 6) {
      const cs = list(a.cells.map(nm));
      return (
        tr("In {region}, {vals} can only go in {cells}.", { region: regionName(a.region), vals: vals(a.mask), cells: cs }) +
        " " +
        (a.cells.length === 2
          ? tr("So those two cells are taken by those numbers, even though they have other options.")
          : tr("So those three cells are taken by those numbers, even though they have other options.")) +
        " " +
        groupByMask(a.targets)
          .map(([m, cs]) => tr("{cells} {cannot}.", { cells: list(cs.map(nm)), cannot: cannot(m) }))
          .join(" ")
      );
    }
    if (isChain(a.tech)) return chainText(a, st).text;
    if (a.tech === 12) return bothText(a).conclusion;
    // what-if
    return trialText(a).text;
  }
  function placeSentence(x) {
    if (x.kind === "shape") return tr("{cell} touches the whole region with {cells} and becomes {v}", { cell: nm(x.cell), cells: list(RC[x.via].map(nm)), v: x.v });
    return x.kind === "naked"
      ? tr("{cell} can only be {v}", { cell: nm(x.cell), v: x.v })
      : x.kind === "last"
        ? KING
          ? tr("{cell} is the last cell in its region and becomes {v}", { cell: nm(x.cell), v: x.v })
          : tr("{cell} is the last cell in {unit} and becomes {v}", { cell: nm(x.cell), unit: regionName(x.region), v: x.v })
        : KING
          ? tr("{v} can only go in {cell} in its region", { cell: nm(x.cell), v: x.v })
          : tr("{v} can only go in {cell} in {unit}", { cell: nm(x.cell), unit: regionName(x.region), v: x.v });
  }
  function bothText(a) {
    const r = a.root;
    const intro =
      r.kind === "cell"
        ? tr("{cell} can only be {a} or {b}. Try both ways.", { cell: nm(r.a[0]), a: r.a[1], b: r.b[1] })
        : tr("In {region}, {v} can only go in {a} or {b}. Try both ways.", { region: regionName(r.region), v: r.a[1], a: nm(r.a[0]), b: nm(r.b[0]) });
    const g = a.goal,
      m = a.targets[0].mask;
    const branchText = (br, k) => {
      const steps = br.chain.filter((x) => x.rel).map((x) => tr("then {step}", { step: placeSentence(x.single) }));
      const res = br.val ? `${nm(g)} = ${br.val}` : `${nm(g)} ${cannot(m)}`;
      return (
        tr("Way {k}: if {cell} = {v},", { k, cell: nm(br.start[0]), v: br.start[1] }) +
        " " +
        (steps.length ? steps.join(", ") + ". " : "") +
        tr("That gives {res}.", { res })
      );
    };
    const same = a.branches[0].val && a.branches[0].val === a.branches[1].val;
    const conclusion = same
      ? tr("Both ways give {cell} = {v}. So it is true, whichever way is the right one.", { cell: nm(g), v: a.branches[0].val })
      : tr("Both ways lead to the same thing: {cell} {cannot}. So it holds, whichever way is the right one.", { cell: nm(g), cannot: cannot(m) });
    return { intro, b1: branchText(a.branches[0], 1), b2: branchText(a.branches[1], 2), conclusion };
  }
  function chainText(a, st) {
    const N = a.nodes,
      nc = (k) => nm(k >> 4),
      dg = (k) => k & 15,
      parts = [];
    parts.push(tr("Assume {cell} is not {v}.", { cell: nc(N[0]), v: dg(N[0]) }));
    for (let i = 1; i < N.length; i++) {
      const prev = N[i - 1],
        cur = N[i];
      const p = { cell: nc(cur), v: dg(cur), prev: nc(prev) };
      if (i % 2 === 1)
        parts.push(
          prev >> 4 === cur >> 4
            ? tr("Then {cell} = {v}, the cell's only other option.", p)
            : KING
              ? tr("Then {v} must go in {cell}, the only other place in the region.", p)
              : tr("Then {v} must go in {cell}, the only other place in {unit}.", { ...p, unit: regionName(strongUnit(prev >> 4, cur >> 4, cur & 15, st)) }),
        );
      else
        parts.push(
          prev >> 4 === cur >> 4
            ? tr("Then {cell} is not {v}.", p)
            : !KING
              ? tr("Then {cell} cannot be {v}, because it sees {prev}.", p)
              : touch(prev >> 4, cur >> 4)
                ? tr("Then {cell} cannot be {v}, because it touches {prev}.", p)
                : tr("Then {cell} cannot be {v}, because it is in the same region as {prev}.", p),
        );
    }
    const Y = N[N.length - 1];
    const end =
      tr("So either {a} = {va} or {b} = {vb}.", { a: nc(N[0]), va: dg(N[0]), b: nc(Y), vb: dg(Y) }) +
      " " +
      groupByMask(a.targets)
        .map(([m, cs]) => tr("{cells} {cannot}, because that would rule out both options.", { cells: list(cs.map(nm)), cannot: cannot(m) }))
        .join(" ");
    const short = parts.length <= 7;
    const text = short
      ? parts.join(" ") + " " + end
      : tr("A chain of {n} strong links: if {a} is not {va}, it ends with {b} = {vb}.", { n: a.relCount, a: nc(N[0]), va: dg(N[0]), b: nc(Y), vb: dg(Y) }) +
        " " +
        end;
    return { text, chain: short ? [] : parts };
  }
  function ownElimText(b) {
    const p = { v: b.v, cells: list(b.targets.map((t) => nm(t.cell))), unit: regionName(b.region) };
    return KING
      ? tr("Then every place left for {v} in {unit} touches {cells}, so {cells} cannot be {v}.", p)
      : tr("Then every place left for {v} in {unit} sees {cells}, so {cells} cannot be {v}.", p);
  }
  function trialText(a) {
    const parts = [];
    for (const st of a.chain.filter((x) => x.rel)) {
      if (st.kind === "place") {
        const x = st.single,
          p = { cell: nm(x.cell), v: x.v };
        parts.push(
          x.kind === "shape"
            ? tr("Then {cell} touches the whole region with {cells} and becomes {v}.", { ...p, cells: list(RC[x.via].map(nm)) })
            : x.kind === "naked"
            ? tr("Then {cell} can only be {v}.", p)
            : x.kind === "last"
              ? KING
                ? tr("Then {cell} is the last cell in its region and becomes {v}.", p)
                : tr("Then {cell} is the last cell in {unit} and becomes {v}.", { ...p, unit: regionName(x.region) })
              : KING
                ? tr("Then {v} can only go in {cell} in its region.", p)
                : tr("Then {v} can only go in {cell} in {unit}.", { ...p, unit: regionName(x.region) }),
        );
      } else if (st.kind === "elim" && st.own) {
        // the single-number what-if: the region's places for the number all touch (see) the cells outside
        parts.push(ownElimText(st.app));
      } else if (st.kind === "elim") {
        const b = st.app;
        const what = list(b.targets.map((t) => tr("{vals} from {cell}", { vals: vals(t.mask), cell: nm(t.cell) })));
        const own = b.tech === 2 ? b.spots : b.cells;
        parts.push(
          own && own.length
            ? tr("{tech} in {cells} removes {what}.", { tech: TT.label(b.tech), cells: list(own.map(nm)), what })
            : tr("{tech} removes {what}.", { tech: TT.label(b.tech), what }),
        );
      }
    }
    const br = a.broken;
    const end =
      br.kind === "cell"
        ? tr("{cell} has no possible numbers left", { cell: nm(br.cell) })
        : br.kind === "region"
          ? tr("there is no room for {v} in {region}", { v: br.v, region: regionName(br.region) })
          : tr("the numbers do not add up");
    const relChain = a.chain.filter((st) => st.rel);
    const nPl = relChain.filter((st) => st.kind === "place").length;
    const contra = tr("That is a contradiction, so {cell} cannot be {v}.", { cell: nm(a.cell), v: a.v });
    if (a.tech === 10 && parts.length <= 6) {
      const mainEnd =
        br.kind === "region"
          ? tr("Now there is no room for {v} in {region}.", { v: br.v, region: regionName(br.region) })
          : tr("Now the numbers do not add up.");
      return {
        text:
          tr("Assume {cell} = {v} (ringed) and follow only the number {v}.", { cell: nm(a.cell), v: a.v }) +
          " " +
          parts.join(" ") +
          (parts.length ? " " : "") +
          mainEnd +
          " " +
          contra,
        chain: [],
      };
    }
    const intro =
      a.tech === 10
        ? tr("Assume {cell} = {v} (ringed) and follow only the number {v}:", { cell: nm(a.cell), v: a.v })
        : a.tech === 11
          ? tr("Assume {cell} = {v} (ringed). Follow the consequences with naked and hidden singles:", { cell: nm(a.cell), v: a.v })
          : tr("Assume {cell} = {v} (ringed). Follow the consequences with every technique up to the single-number what-if:", { cell: nm(a.cell), v: a.v });
    const after =
      relChain.length === 1 ? tr("after 1 step") : tr("after {n} steps", { n: relChain.length });
    const placedNote = nPl && nPl !== relChain.length ? " " + tr("({n} of them place a number)", { n: nPl }) : "";
    const text = intro + " " + after + placedNote + " " + tr("the result is that {end}.", { end }) + " " + contra;
    return { text, chain: parts };
  }

  function finalText(S0, res, cell, v, stepIdxOf) {
    const kind = res.kind,
      r = holdUnit(res.after || S0, cell, v, kind);
    if (kind === "shape")
      return tr("{cell} touches all of the region with {cells}, so it cannot be 1–{k}. Its own region has {v} cells, so {cell} = {v}.", {
        cell: nm(cell),
        cells: list(RC[r].map(nm)),
        k: RC[r].length,
        v,
      });
    if (kind === "last")
      return KING
        ? tr("{cell} is the only empty cell in {region}, and the region is only missing {v}. So {cell} = {v}.", { cell: nm(cell), region: regionName(r), v })
        : tr("{cell} is the only empty cell in {region}, which is only missing {v}. So {cell} = {v}.", { cell: nm(cell), region: regionName(r), v });
    if (kind === "naked") {
      const sz = size[cell],
        inReg = [],
        touching = [],
        fromStep = [];
      for (let u = 1; u <= sz; u++) {
        if (u === v) continue;
        if (KING ? RC[r].some((c) => S0.val[c] === u) : peers[cell].some((c) => S0.val[c] === u)) {
          inReg.push(u);
          continue;
        }
        const src = peers[cell].find((p) => S0.val[p] === u);
        if (src !== undefined) {
          touching.push(tr("{v} in {cell}", { v: u, cell: nm(src) }));
          continue;
        }
        fromStep.push([u, stepIdxOf(cell, u)]);
      }
      const bits = [];
      if (inReg.length)
        bits.push(
          KING
            ? tr("The region already has {vals}.", { vals: list(inReg.map(String)) })
            : tr("{cell} already sees {vals} in its row, column and box.", { cell: nm(cell), vals: list(inReg.map(String)) }),
        );
      if (touching.length)
        bits.push(tr("The cell is touched by {list}.", { list: list(touching) }));
      if (fromStep.length) {
        const byStep = new Map();
        for (const [u, k] of fromStep) {
          if (!byStep.has(k)) byStep.set(k, []);
          byStep.get(k).push(u);
        }
        bits.push([...byStep].map(([k, us]) => tr("Step {k} removed {vals}.", { vals: list(us.map(String)), k })).join(" "));
      }
      return (
        (KING ? tr("{cell} is in a region of {n} cells, so it can be 1–{n}.", { cell: nm(cell), n: sz }) + " " : "") +
        bits.join(" ") +
        " " +
        tr("Only {v} is left: {cell} = {v}.", { cell: nm(cell), v })
      );
    }
    // hidden
    const others = RC[r].filter((c) => c !== cell && !S0.val[c]);
    const bySrc = new Map(),
      stepped = [];
    for (const o of others) {
      const src = peers[o].find((p) => S0.val[p] === v && !RC[r].includes(p));
      if (src !== undefined) {
        if (!bySrc.has(src)) bySrc.set(src, []);
        bySrc.get(src).push(o);
      } else stepped.push(o);
    }
    const bits = [];
    for (const [src, cs] of bySrc)
      bits.push(
        KING
          ? tr("The {v} in {src} touches {cells}.", { cells: list(cs.map(nm)), v, src: nm(src) })
          : cs.length > 1
            ? tr("{cells} see the {v} in {src}.", { cells: list(cs.map(nm)), v, src: nm(src) })
            : tr("{cells} sees the {v} in {src}.", { cells: list(cs.map(nm)), v, src: nm(src) }),
      );
    if (stepped.length) {
      const byStep = new Map();
      for (const o of stepped) {
        const k = stepIdxOf(o, v);
        if (!byStep.has(k)) byStep.set(k, []);
        byStep.get(k).push(o);
      }
      bits.push([...byStep].map(([k, cs]) => tr("{cells} lost {v} in step {k}.", { cells: list(cs.map(nm)), v, k })).join(" "));
    }
    return (
      tr("{Region} is missing {v}.", { Region: regionName(r)[0].toUpperCase() + regionName(r).slice(1), v }) +
      " " +
      bits.join(" ") +
      " " +
      tr("So {v} can only go in {cell}: {cell} = {v}.", { cell: nm(cell), v })
    );
  }

  // Working memory for the whole way to one number. A step depends directly on an earlier fact if
  // the step's premise no longer holds when exactly that fact is removed (all other facts are kept).
  // A fact lives from when it is found to the last step that uses it; the peak also counts what a step itself needs.
  function outerPeak(S0, steps, cell, v) {
    const k = steps.length;
    if (!k) return 0;
    const without = (upto, skip) => {
      const T = clone(S0);
      for (let i = 0; i < upto; i++) if (i !== skip) apply(T, steps[i]);
      return T;
    };
    const last = new Array(k).fill(-1);
    for (let j = 1; j < k; j++) for (let i = 0; i < j; i++) if (!refresh(without(j, i), steps[j])) last[i] = Math.max(last[i], j);
    for (let i = 0; i < k; i++) if (singleHolds(without(k, i), cell, v) === null) last[i] = k;
    let peak = 0;
    for (let j = 0; j <= k; j++) {
      let live = 0;
      for (let i = 0; i < j; i++) if (last[i] >= j) live++;
      peak = Math.max(peak, live + (j < k ? steps[j].memPeak || 0 : 0));
    }
    return peak;
  }
  // ---------- Show, don't tell (25 Nov 2026). Every view also says what it says without cell names (say), pointing at what the
  // board shows: the blue cells (the pattern, with its own options picked out), the yellow cells (what changes), the
  // outlined region or house, the ringed numbers (the placed numbers that do the work), an assumption with arrows (the reasoning's colour)
  // to what follows from it, and red for a contradiction. The conclusion comes first. The text with cell names (text) stays,
  // for the setting "Cell names in explanations" and for screen readers. legend names the roles under the board.
  // whole phrases per kind of house, so each language can bend the words its own way
  const kindKey = (u) => houseKey(MODEL, u);
  const theKind = (u) => theHouse(MODEL, u);
  const outlinedKind = (u) =>
    ({ box: tr("the outlined box"), row: tr("the outlined row"), column: tr("the outlined column"), region: tr("the outlined region") })[kindKey(u)];
  const yellowLose = (targets) => {
    const g = groupByMask(targets);
    if (g.length > 1) return tr("The yellow cells lose the struck-out options.");
    return targets.length === 1 ? tr("The yellow cell {cannot}.", { cannot: cannot(g[0][0]) }) : tr("The yellow cells {cannot}.", { cannot: cannot(g[0][0]) });
  };
  // a chain of placements as arrows: from the start through every number that follows, in order
  const arrows = (from, cells) => {
    const out = [];
    let prev = from;
    for (const c of cells) {
      if (c !== prev) out.push({ from: prev, to: c });
      prev = c;
    }
    return out;
  };
  // what the board shows for one step, and its text without cell names
  function stepShow(a, st) {
    const nT = a.targets.length;
    if (a.place)
      return {
        say: tr("The blue cell can now only be {v}, so the yellow cells cannot be {v}.", { v: a.v }),
        digit: a.v,
        noTarget: true,
        legend: { pattern: tr("is {v}", { v: a.v }), target: tr("loses {v}", { v: a.v }) },
      };
    if (a.tech === 17)
      return {
        say:
          yellowLose(a.targets) +
          " " +
          tr("The arrow's first cell touches every cell of the outlined region but the last, and its own region is no bigger. So the two cells are the same number."),
        outline: RC[a.nook],
        links: [{ from: a.cells[0], to: a.cells[1] }],
        legend: { pattern: tr("the two cells"), outline: theKind(a.nook), links: tr("same number"), target: tr("loses options") },
      };
    if (a.tech === 2) {
      const opts = {};
      a.spots.forEach((c) => (opts[c] = 1 << a.v));
      return {
        say:
          yellowLose(a.targets) +
          " " +
          (KING
            ? nT === 1
              ? tr("In the outlined region, {v} must go in one of the blue cells, and the yellow cell touches all of them.", { v: a.v })
              : tr("In the outlined region, {v} must go in one of the blue cells, and the yellow cells touch all of them.", { v: a.v })
            : nT === 1
              ? tr("In {kind}, {v} can only go in the blue cells, and the yellow cell sees all of them.", { v: a.v, kind: outlinedKind(a.region) })
              : tr("In {kind}, {v} can only go in the blue cells, and the yellow cells see all of them.", { v: a.v, kind: outlinedKind(a.region) })),
        opts,
        digit: a.v,
        outline: RC[a.region],
        legend: { pattern: tr("where {v} must go", { v: a.v }), outline: theKind(a.region), target: tr("loses {v}", { v: a.v }) },
      };
    }
    if (a.tech === 3 || a.tech === 5 || a.tech === 14 || a.tech === 15) {
      const kk = a.cells.length,
        opts = {};
      a.cells.forEach((c) => (opts[c] = a.mask & st.cand[c]));
      const shared = a.cells.reduce((acc, c) => acc.filter((u) => unitsOf[c].includes(u)), unitsOf[a.cells[0]]);
      // why the cells use up the numbers: a pair in two regions is only held together by touching
      const why =
        kk === 2 && !shared.length && KING
          ? tr("The blue cells touch, so they cannot be the same number: between them they are {vals}.", { vals: vals(a.mask) })
          : kk === 2
            ? tr("The blue cells can only be {vals} between them, so those two numbers are used up there.", { vals: vals(a.mask) })
            : tr("The blue cells can only be {vals} between them, so those three numbers are used up there.", { vals: vals(a.mask) });
      if (a.tech === 14 || a.tech === 15) {
        // the outline: the region the yellow cell shares with some of the cells
        const houses = [...new Set(a.targets.map((t) => mixedSides(a, t.cell).house))];
        return {
          say:
            yellowLose(a.targets) +
            " " +
            why +
            " " +
            (kk === 2
              ? nT === 1
                ? tr("The yellow cell touches one of them and is in the outlined region with the other.")
                : tr("Each yellow cell touches one of them and is in an outlined region with the other.")
              : nT === 1
                ? tr("The yellow cell is in the outlined region with some of them and touches the rest.")
                : tr("Each yellow cell is in an outlined region with some of them and touches the rest.")),
          opts,
          outline: houses.map((u) => ({ cells: RC[u] })),
          legend: { pattern: kk === 2 ? tr("the pair") : tr("the triple"), opts: tr("their numbers"), outline: houses.length === 1 ? tr("the yellow cell's region") : tr("the yellow cells' regions"), target: tr("loses options") },
        };
      }
      return {
        say:
          yellowLose(a.targets) +
          " " +
          why +
          " " +
          (kk === 2 ? (nT === 1 ? tr("The yellow cell sees both of them.") : tr("The yellow cells see both of them.")) : nT === 1 ? tr("The yellow cell sees all three.") : tr("The yellow cells see all three.")),
        opts,
        outline: shared.length ? RC[shared[0]] : null,
        legend: { pattern: kk === 2 ? tr("the pair") : tr("the triple"), opts: tr("their numbers"), outline: shared.length ? theKind(shared[0]) : "", target: tr("loses options") },
      };
    }
    if (a.tech === 4 || a.tech === 6) {
      const kk = a.cells.length,
        opts = {};
      a.cells.forEach((c) => (opts[c] = a.mask & st.cand[c]));
      return {
        say:
          (kk === 2
            ? tr("The blue cells must be {vals}, so their other options go.", { vals: vals(a.mask) })
            : tr("The blue cells must be {vals} between them, so their other options go.", { vals: vals(a.mask) })) +
          " " +
          tr("In {kind}, {vals} can only go in the blue cells.", { kind: outlinedKind(a.region), vals: vals(a.mask) }),
        opts,
        outline: RC[a.region],
        noTarget: true, // the pattern's own cells lose the other options: they stay blue, the struck options show it
        legend: { pattern: kk === 2 ? tr("the hidden pair") : tr("the hidden triple"), opts: tr("their numbers"), outline: theKind(a.region) },
      };
    }
    if (isChain(a.tech)) {
      const N = a.nodes,
        Y = N[N.length - 1],
        opts = {};
      N.forEach((k) => (opts[k >> 4] = (opts[k >> 4] || 0) | (1 << (k & 15))));
      return {
        say:
          yellowLose(a.targets) +
          " " +
          tr("Follow the arrows: if the first blue cell is not {va}, the chain ends with {vb} in the last one. So one of the two ends holds, and the yellow cells see both.", {
            va: N[0] & 15,
            vb: Y & 15,
          }),
        opts,
        links: arrows(
          N[0] >> 4,
          N.map((k) => k >> 4),
        ),
        legend: { pattern: tr("the chain"), opts: tr("its numbers"), links: tr("follows"), target: tr("loses options") },
      };
    }
    if (a.tech === 10 || a.tech === 11 || a.tech === 13) {
      const br = a.broken,
        placed = a.chain.filter((x) => x.rel && x.kind === "place").map((x) => x.single.cell);
      const end =
        br.kind === "cell"
          ? tr("then the red cell has no options left")
          : br.kind === "region"
            ? tr("then there is no room for {v} in the red cells", { v: br.v })
            : tr("then the numbers do not add up");
      return {
        say: tr("The ringed cell where the arrows start cannot be {v}. If it were, the arrows show what follows, and {end}.", { v: a.v, end }),
        links: arrows(a.cell, placed),
        digit: a.tech === 10 ? a.v : 0,
        legend: { hypo: tr("assumed"), links: tr("follows"), bad: tr("contradiction") },
      };
    }
    return null;
  }
  // the answer: the numbers that rule the rest out (ringed), the region or house, and the text without cell names
  function finalShow(S0, res, cell, v, stepIdxOf) {
    const kind = res.kind,
      r = holdUnit(res.after || S0, cell, v, kind);
    if (kind === "shape")
      return {
        say: tr("This cell is {v}: it touches all {k} cells of the outlined region, which holds 1–{k}, and its own region has {v} cells.", { v, k: RC[r].length }),
        outline: RC[r],
        legend: { answer: tr("the answer"), outline: tr("the region it touches") },
      };
    if (kind === "last")
      return {
        say: tr("This cell is {v}: it is the last empty cell in {kind}, which is missing only {v}.", { v, kind: outlinedKind(r) }),
        outline: RC[r],
        legend: { answer: tr("the answer"), outline: theKind(r) },
      };
    if (kind === "naked") {
      const work = [],
        fromStep = new Map();
      for (let u = 1; u <= size[cell]; u++) {
        if (u === v) continue;
        const src = (KING ? RC[r].concat(peers[cell]) : peers[cell]).find((c) => S0.val[c] === u);
        if (src !== undefined) work.push(src);
        else fromStep.set(stepIdxOf(cell, u), (fromStep.get(stepIdxOf(cell, u)) || []).concat(u));
      }
      const steps = [...fromStep].map(([k, us]) => tr("Step {k} removed {vals}.", { k, vals: list(us.map(String)) })).join(" "),
        firstStep = [...fromStep.keys()].filter((k) => k !== "?").sort((p, q) => p - q)[0];
      const say =
        (!work.length
          ? tr("This cell is {v}: it is the only option left.", { v })
          : KING
            ? tr("This cell is {v}. In a region of {n} cells it can be 1–{n}, and the ringed numbers take the others.", { v, n: size[cell] })
            : tr("This cell is {v}. The ringed numbers take all its other options.", { v })) + (steps ? " " + steps : "");
      // the reach: from each ringed number to the cell; the step that removed the rest in the corner
      return {
        say,
        work,
        reach: work.map((w) => ({ from: w, to: cell })),
        badges: firstStep != null ? { [cell]: firstStep } : undefined,
        legend: { answer: tr("the answer"), work: tr("take the other numbers") },
      };
    }
    const others = RC[r].filter((c) => c !== cell && !S0.val[c]),
      work = new Set(),
      reach = [],
      badges = {};
    let stepped = 0;
    for (const o of others) {
      const src = peers[o].find((p) => S0.val[p] === v && !RC[r].includes(p));
      if (src !== undefined) {
        work.add(src);
        reach.push({ from: src, to: o });
      } else {
        stepped++;
        const k = stepIdxOf(o, v);
        if (k !== "?") badges[o] = k; // the step that ruled this cell out, in its corner
      }
    }
    return {
      say:
        tr("This cell is {v}: it is the only place for {v} in {kind}.", { v, kind: outlinedKind(r) }) +
        " " +
        (!work.size
          ? tr("The earlier steps ruled out the other cells.")
          : stepped
            ? tr("The ringed {v}s rule out the other cells, together with the earlier steps.", { v })
            : tr("The ringed {v}s rule out the other cells.", { v })) +
        (Object.keys(badges).length ? " " + tr("A number in a corner is the step that ruled that cell out.") : ""),
      work: [...work],
      reach,
      badges: Object.keys(badges).length ? badges : undefined,
      outline: RC[r],
      legend: { answer: tr("the answer"), pattern: tr("ruled out for {v}", { v }), work: tr("rule them out"), outline: theKind(r) },
    };
  }
  // the parts of the board that play a part in a view, so the rest can be dimmed (only when that is a clear minority)
  function withFocus(view) {
    const f = new Set([...(view.pattern || []), ...(view.target || []), ...(view.bad || []), ...(view.work || []), ...(view.outline || [])]);
    Object.keys(view.hypo || {}).forEach((c) => f.add(+c));
    (view.links || []).forEach((l) => (f.add(l.from), f.add(l.to)));
    if (f.size >= 2 && f.size <= 0.6 * n) view.focus = [...f];
    return view;
  }
  // A long what-if in stages (3 Dec. 2026; before, one picture with an arrow path through every assumed number, in
  // solving order, which read as cause and became a tangle): the assumption alone, then a few stages that each show
  // only what is new (at most three numbers, with the numbers that force them ringed; a technique inside drawn as its
  // own hint), then the clash. Only for what-ifs with more than four numbers or a technique inside.
  const TRIAL_SHORT = 4;
  function trialLong(a) {
    const rel = (a.chain || []).filter((x) => x.rel);
    return rel.filter((x) => x.kind === "place").length > TRIAL_SHORT || rel.some((x) => x.kind === "elim");
  }
  // the numbers that force a single on a board: for a number with one place, the cells outside the house that hold it
  // next to the other places; for a cell with one option, the cells that hold its other numbers
  function forcing(S, x) {
    const out = new Set(),
      reach = [];
    if (x.kind === "naked") {
      for (let u = 1; u <= size[x.cell]; u++) {
        if (u === x.v) continue;
        const src = (KING ? RC[unitsOf[x.cell][0]].concat(peers[x.cell]) : peers[x.cell]).find((c) => S.val[c] === u);
        if (src !== undefined && !out.has(src)) {
          out.add(src);
          reach.push({ from: src, to: x.cell });
        }
      }
    } else if (x.region != null) {
      for (const o of RC[x.region]) {
        if (o === x.cell || S.val[o]) continue;
        const src = peers[o].find((p) => S.val[p] === x.v && !RC[x.region].includes(p));
        if (src !== undefined) {
          out.add(src);
          reach.push({ from: src, to: o });
        }
      }
    }
    return { work: [...out], reach };
  }
  function trialStages(a, st, k) {
    const title = tr("Step {k}: {tech}", { k, tech: TT.label(a.tech) }),
      S = clone(st),
      hypo = { [a.cell]: a.v },
      views = [],
      // earlier assumed numbers are plain teal numbers (hypoNew: none), the assumption itself is ringed in the first and the last picture
      base = (extra) => Object.assign({ title, tech: a.tech, pattern: [], target: [], cand: {}, strike: {}, hypo: Object.assign({}, hypo), hypoNew: [] }, extra);
    place(S, a.cell, a.v);
    views.push(
      base({
        text: tr("Suppose {cell} is {v}.", { cell: nm(a.cell), v: a.v }),
        say: a.tech === 10 ? tr("Suppose the ringed cell is {v}, and follow only the number {v}.", { v: a.v }) : tr("Suppose the ringed cell is {v}.", { v: a.v }),
        digit: a.tech === 10 ? a.v : 0,
        hypoStart: a.cell,
        legend: {},
      }),
    );
    let group = [];
    const flush = () => {
      if (!group.length) return;
      const work = new Set(),
        reach = [];
      for (const g of group) for (const c of g.work) work.add(c);
      for (const g of group) reach.push(...g.reach);
      for (const g of group) hypo[g.cell] = g.v;
      views.push(
        base({
          text: tr("Then {list}.", { list: list(group.map((g) => nm(g.cell) + " = " + g.v)) }),
          say: group.length === 1 ? tr("Then the number in the dashed ring follows: the ringed numbers force it.") : tr("Then the numbers in dashed rings follow: the ringed numbers force them."),
          hypoNew: group.map((g) => g.cell),
          hypo: Object.assign({}, hypo),
          work: [...work].filter((c) => !group.some((g) => g.cell === c)),
          reach,
          digit: a.tech === 10 ? a.v : 0,
          legend: { hypo: tr("follows"), work: tr("force them") },
        }),
      );
      group = [];
    };
    for (const x of a.chain.filter((q) => q.rel)) {
      if (x.kind === "place") {
        const sg = x.single;
        const f = forcing(S, sg);
        group.push({ cell: sg.cell, v: sg.v, work: f.work, reach: f.reach });
        place(S, sg.cell, sg.v);
        if (group.length >= 3) flush();
      } else if (x.kind === "elim" && x.app) {
        flush();
        const b = x.app,
          prev = views[views.length - 1];
        // a run of the same simple technique (neighbour elimination) is one stage, up to three at a time
        if (b.tech === 2 && prev && prev.elimRun && prev.elimRun.length < 3) {
          prev.elimRun.push(b);
          // numbers of their own: the legend speaks of "a number", not one digit
          if (prev.elimRun.some((x) => x.v !== b.v))
            prev.legend = { pattern: tr("the only places for a number"), outline: tr("the region"), target: tr("loses that number") };
          for (const c of b.spots) if (!prev.pattern.includes(c)) prev.pattern.push(c);
          for (const t of b.targets) {
            if (!prev.target.includes(t.cell)) prev.target.push(t.cell);
            prev.strike[t.cell] = (prev.strike[t.cell] || 0) | t.mask;
          }
          for (const c of [...b.spots, ...b.targets.map((t) => t.cell)]) if (!S.val[c]) prev.cand[c] = S.cand[c] | (prev.cand[c] || 0);
          prev.text += " " + (x.own ? ownElimText(b) : stepText(b, S));
          prev.say = tr("In each outlined region the blue cells are the only places left for a number; the yellow cells touch all of them, so they lose it.");
          prev.digit = 0;
          prev.opts = Object.assign({}, prev.opts);
          for (const c of b.spots) prev.opts[c] = (prev.opts[c] || 0) | (1 << b.v);
          prev.outline = [...new Set([...(prev.outline || []), ...RC[b.region]])];
          apply(S, b);
          continue;
        }
        const sh = stepShow(b, S) || {},
          pat = b.tech === 2 ? b.spots.slice() : (b.cells || []).slice();
        const cand = {};
        for (const c of new Set([...pat, ...b.targets.map((t) => t.cell)])) if (!S.val[c]) cand[c] = S.cand[c];
        const strike = {};
        for (const t of b.targets) strike[t.cell] = (strike[t.cell] || 0) | t.mask;
        views.push(
          base({
            text: x.own ? ownElimText(b) : stepText(b, S),
            say: sh.say,
            pattern: pat,
            target: b.targets.map((t) => t.cell),
            cand,
            strike,
            opts: sh.opts,
            digit: sh.digit,
            outline: b.tech === 2 ? RC[b.region].slice() : sh.outline,
            links: sh.links,
            legend: sh.legend || {},
            elimRun: b.tech === 2 ? [b] : null,
          }),
        );
        apply(S, b);
      }
    }
    flush();
    for (const w of views) delete w.elimRun;
    const br = a.broken;
    views.push(
      base({
        text:
          br.kind === "cell"
            ? tr("Then {cell} has no options left. That is a contradiction.", { cell: nm(br.cell) })
            : br.kind === "region"
              ? tr("Then there is no room for {v} in {unit}. That is a contradiction.", { v: br.v, unit: regionName(br.region) })
              : tr("Then the numbers do not add up. That is a contradiction."),
        say:
          br.kind === "cell"
            ? tr("Now the red cell has no options left. That is a contradiction.")
            : br.kind === "region"
              ? tr("Now there is no room for {v} in the red cells. That is a contradiction.", { v: br.v })
              : tr("Now the numbers do not add up. That is a contradiction."),
        bad: br.kind === "cell" ? [br.cell] : br.kind === "region" ? RC[br.region].filter((c) => !st.val[c] && !(c in hypo)) : [],
        hypoStart: a.cell,
        legend: { bad: tr("contradiction") },
      }),
    );
    return views;
  }
  function build(S0, res, cell, v) {
    const steps = res.steps.map((s) => s.app);
    const stepIdxOf = (c, u) => {
      for (let i = 0; i < steps.length; i++) if (steps[i].targets.some((t) => t.cell === c && t.mask & (1 << u))) return i + 1;
      return "?";
    };
    const finalTech = res.kind === "naked" || res.kind === "shape" ? 0 : 1;
    // the hardest technique in the table's order (not the highest method number: the mixed pair, 14, is easier than a triple)
    const hardest = steps.reduce((m, a) => (TT.harderMethod(a.tech, m) ? a.tech : m), finalTech);
    const view = [];
    // 0: a nudge without the answer
    if (!steps.length) {
      view.push({
        nudge: true,
        text:
          res.kind === "shape"
            ? tr("The next number comes from the shape of the regions. Look at the marked cell and the region it touches all of.")
            : res.kind === "naked"
            ? tr("Technique for the next number: {tech}. Look at the marked cell: which numbers can it not be?", { tech: inText(TT.label(0)) })
            : KING
              ? tr("Technique for the next number: {tech}. Look at the marked region: which number can only go in one place?", { tech: inText(TT.label(1)) })
              : tr("The next number can be found with {tech}. Look at the highlighted {kind}: which number can only go in one place?", {
                  tech: inText(TT.label(1)),
                  kind: MODEL.unitKind(holdUnit(S0, cell, v, res.kind)),
                }),
        pattern: res.kind === "naked" ? [cell] : res.kind === "shape" ? [cell].concat(RC[shapeVia[cell]]) : RC[holdUnit(S0, cell, v, res.kind)].filter((c) => !S0.val[c]),
        target: [],
        cand: {},
        strike: {},
      });
    } else {
      const a0 = steps[0];
      const pat = a0.tech === 2 ? a0.spots : a0.cells ? a0.cells : [a0.cell];
      view.push({
        nudge: true,
        text: tr("Easiest next: {tech}. Start at the marked cells, try it, then tap Next.", {
          tech: inText(TT.label(hardest)),
        }),
        pattern: pat,
        target: [],
        cand: {},
        strike: {},
      });
    }
    // explanation steps
    res.steps.forEach((s, i) => {
      const a = s.app,
        st = s.before || S0;
      const pat = a.tech === 2 ? a.spots : a.cells ? a.cells : [a.cell];
      const show = new Set([...pat, ...a.targets.map((t) => t.cell)]);
      if (a.tech === 2 || a.tech === 4 || a.tech === 6)
        RC[a.region].forEach((c) => {
          if (!st.val[c]) show.add(c);
        });
      if (isChain(a.tech))
        a.nodes.forEach((k) => {
          for (const r of unitsOf[k >> 4])
            if (a.nodes.some((j, i) => i % 2 === 0 && (j & 15) === (k & 15) && unitsOf[j >> 4].includes(r) && j !== k))
              RC[r].forEach((c) => {
                if (!st.val[c]) show.add(c);
              });
        });
      const cand = {},
        strike = {};
      for (const c of show) if (!st.val[c]) cand[c] = st.cand[c];
      for (const t of a.targets) strike[t.cell] = (strike[t.cell] || 0) | t.mask;
      const v1 = {
        title: tr("Step {k}: {tech}", { k: i + 1, tech: TT.label(a.tech) }),
        tech: a.tech,
        text: stepText(a, st),
        pattern: pat,
        target: a.targets.map((t) => t.cell),
        cand,
        strike,
      };
      if (isChain(a.tech)) v1.chain = chainText(a, st).chain;
      const sh = stepShow(a, st);
      if (sh) {
        Object.assign(v1, { say: sh.say, opts: sh.opts, digit: sh.digit, outline: sh.outline, links: sh.links, legend: sh.legend });
        if (sh.noTarget) v1.target = v1.target.filter((c) => !v1.pattern.includes(c));
      }
      if (a.tech === 12) {
        const bt = bothText(a);
        const hyp = (br) => {
          const h = { [br.start[0]]: br.start[1] };
          for (const x of br.chain) if (x.rel) h[x.single.cell] = x.single.v;
          return h;
        };
        const rootCells = a.cells,
          r0 = a.root,
          m0 = a.targets[0].mask;
        // without cell names: what each way leads to, the way itself as arrows
        const res0 = (br) => (br.val ? tr("the yellow cell becomes {v}", { v: br.val }) : tr("the yellow cell {cannot}", { cannot: cannot(m0) }));
        const wayLinks = (br) =>
          arrows(
            br.start[0],
            br.chain.filter((x) => x.rel).map((x) => x.single.cell),
          );
        const intro =
          r0.kind === "cell"
            ? tr("The blue cell can only be {a} or {b}. Try both.", { a: r0.a[1], b: r0.b[1] })
            : tr("In {kind}, {v} can only go in one of the two blue cells. Try both.", { kind: outlinedKind(r0.region), v: r0.a[1] });
        const way = (k, br) =>
          r0.kind === "cell"
            ? tr("Way {k}: if it is {v} (ringed), the arrows show what follows: {res}.", { k, v: br.start[1], res: res0(br) })
            : tr("Way {k}: if {v} goes in the ringed cell, the arrows show what follows: {res}.", { k, v: br.start[1], res: res0(br) });
        const lg = { pattern: tr("the two ways"), hypo: tr("assumed"), links: tr("follows"), target: tr("the cell it is about") };
        const same = a.branches[0].val && a.branches[0].val === a.branches[1].val;
        // each way in its own colour (the first teal, the second magenta); a long way in stages, as a long what-if
        const wayCol = ["var(--why)", "var(--cellB)"];
        const wayViews = (k, br) => {
          const rel = br.chain.filter((x) => x.rel),
            col = wayCol[k - 1],
            title = tr("Step {k}: Both ways · way {w}", { k: i + 1, w: k }),
            common = { tech: 12, pattern: rootCells, target: [a.goal], cand: {}, strike: {}, outline: r0.kind === "cell" ? null : RC[r0.region], hypoCol: col },
            pre = (t, sy) => (k === 1 ? { text: bt.intro + " " + t, say: intro + " " + sy } : { text: t, say: sy });
          if (rel.length <= TRIAL_SHORT)
            return [
              withFocus({
                ...common,
                title,
                ...pre(bt["b" + k], way(k, br)),
                hypo: hyp(br),
                hypoStart: br.start[0],
                links: wayLinks(br).map((l) => ({ ...l, col })),
                legend: lg,
              }),
            ];
          const S = clone(st),
            hypo = { [br.start[0]]: br.start[1] },
            out = [];
          place(S, br.start[0], br.start[1]);
          out.push(
            withFocus({
              ...common,
              title,
              ...pre(
                tr("Way {k}: suppose {cell} = {v}.", { k, cell: nm(br.start[0]), v: br.start[1] }),
                tr("Way {k}: suppose the ringed cell is {v}.", { k, v: br.start[1] }),
              ),
              hypo: { ...hypo },
              hypoStart: br.start[0],
              legend: { pattern: lg.pattern, target: lg.target },
            }),
          );
          for (let j = 0; j < rel.length; j += 3) {
            const grp = rel.slice(j, j + 3).map((x) => x.single),
              work = new Set(),
              reach = [];
            for (const sg of grp) {
              const f = forcing(S, sg);
              f.work.forEach((c) => work.add(c));
              reach.push(...f.reach);
              place(S, sg.cell, sg.v);
              hypo[sg.cell] = sg.v;
            }
            out.push(
              withFocus({
                ...common,
                title,
                text: tr("Then {list}.", { list: list(grp.map((g) => nm(g.cell) + " = " + g.v)) }),
                say:
                  grp.length === 1
                    ? tr("Then the number in the dashed ring follows: the ringed numbers force it.")
                    : tr("Then the numbers in dashed rings follow: the ringed numbers force them."),
                hypo: { ...hypo },
                hypoNew: grp.map((g) => g.cell),
                work: [...work].filter((c) => !grp.some((g) => g.cell === c)),
                reach,
                legend: { hypo: tr("follows"), work: tr("force them") },
              }),
            );
          }
          out.push(
            withFocus({
              ...common,
              title,
              text: tr("That gives {res}.", { res: br.val ? `${nm(a.goal)} = ${br.val}` : `${nm(a.goal)} ${cannot(m0)}` }),
              say: tr("So {res}.", { res: res0(br) }),
              hypo: { ...hypo },
              hypoNew: [],
              legend: { target: lg.target },
            }),
          );
          return out;
        };
        for (const k of [1, 2]) for (const wv of wayViews(k, a.branches[k - 1])) view.push(wv);
        view.push(
          withFocus({
            title: tr("Step {k}: Both ways · conclusion", { k: i + 1 }),
            tech: 12,
            text: bt.conclusion,
            say: same
              ? tr("Both ways make the yellow cell {v}, so it is {v} whichever way is right.", { v: a.branches[0].val })
              : tr("Both ways: the yellow cell {cannot}. So that holds whichever way is right.", { cannot: cannot(m0) }),
            pattern: rootCells,
            target: [a.goal],
            cand: { [a.goal]: st.cand[a.goal] },
            strike: { [a.goal]: m0 },
            legend: { pattern: tr("the two ways"), target: tr("the cell it is about") },
          }),
        );
        return;
      }
      if (a.tech === 10 || a.tech === 11 || a.tech === 13) {
        v1.chain = trialText(a).chain;
        v1.hypo = { [a.cell]: a.v };
        v1.hypoStart = a.cell;
        for (const ch of a.chain) if (ch.kind === "place" && ch.rel) v1.hypo[ch.single.cell] = ch.single.v;
        v1.bad =
          a.broken.kind === "cell"
            ? [a.broken.cell]
            : a.broken.kind === "region"
              ? RC[a.broken.region].filter((c) => !st.val[c] && !(c in v1.hypo))
              : [];
        v1.pattern = [];
        v1.target = [];
        v1.cand = {};
        v1.strike = {};
        v1.after = {
          title: tr("Step {k}: conclusion", { k: i + 1 }),
          tech: a.tech,
          text: tr("The assumption led to a contradiction, so {cell} cannot be {v}.", { cell: nm(a.cell), v: a.v }),
          say: tr("The assumption led to a contradiction, so the yellow cell cannot be {v}.", { v: a.v }),
          legend: { target: tr("cannot be {v}", { v: a.v }) },
          pattern: [],
          target: [a.cell],
          cand: { [a.cell]: st.cand[a.cell] },
          strike: { [a.cell]: 1 << a.v },
        };
      }
      const after = v1.after;
      delete v1.after;
      if ((a.tech === 10 || a.tech === 11 || a.tech === 13) && trialLong(a)) for (const sv of trialStages(a, st, i + 1)) view.push(withFocus(sv));
      else view.push(withFocus(v1));
      if (after) view.push(withFocus(after));
    });
    // the answer
    const fin = res.after;
    const show = new Set([cell]);
    const hu = holdUnit(fin, cell, v, res.kind);
    if (res.kind === "shape") RC[hu].forEach((c) => show.add(c));
    else if (res.kind !== "naked")
      RC[hu].forEach((c) => {
        if (!fin.val[c]) show.add(c);
      });
    const cand = {};
    for (const c of show) if (!fin.val[c]) cand[c] = fin.cand[c];
    const fs = finalShow(S0, res, cell, v, stepIdxOf);
    view.push(
      withFocus({
        final: true,
        title: res.kind === "shape" ? tr("Region shape") : `${TT.label(finalTech)}`,
        tech: finalTech,
        text: finalText(S0, res, cell, v, stepIdxOf),
        say: fs.say,
        work: fs.work,
        reach: fs.reach,
        badges: fs.badges,
        outline: fs.outline,
        legend: fs.legend,
        pattern: res.kind === "naked" || res.kind === "shape" ? [] : RC[hu].filter((c) => !S0.val[c] && c !== cell),
        answer: cell, // a ring in your colour (yellow is only for cells that lose options)
        cand,
        strike: {},
      }),
    );
    const support = res.steps.map((s) => ({
      tech: s.app.tech,
      chain: s.app.relCount || 0,
      peak: s.app.memPeak || 0,
      fullChain: s.app.chain ? s.app.chain.length : 0,
    }));
    const mem = outerPeak(S0, steps, cell, v);
    const len = support.reduce((m, x) => m + 1 + x.chain, 0);
    // Techniques inside a what-if / both ways (only steps that carry the contradiction). Singles do not count.
    const inner = [
      ...new Set(
        steps
          .filter((a) => a.tech === hardest)
          .flatMap((a) => (a.branches ? a.branches.flatMap((b) => b.chain) : a.chain || []))
          .filter((st) => st && st.rel !== false && st.kind === "elim" && st.app && !st.own)
          .map((st) => st.app.tech),
      ),
    ].sort((x, y) => x - y);
    // Cells the hardest step eliminates in but that still have several options afterwards. With pencil they are on
    // the board; without pencil they must be remembered (used for the grade without pencil).
    let multi = 0;
    {
      const Tm = clone(S0);
      for (const a of steps) {
        apply(Tm, a);
        if (a.tech === hardest) for (const t of a.targets) if (t.cell !== cell && !Tm.val[t.cell] && pc(Tm.cand[t.cell]) >= 2) multi++;
      }
    }
    // Features at the first step with the hardest technique, measured just before it (for the grade; see tools/grade/weights.json):
    //   trial   what-if from a cell with 3+ options: the contradiction eliminates only one number, which must be remembered without pencil
    //   built   the pattern's cells whose options build on earlier eliminations and not only on the placed numbers
    //           (for hidden pairs/triples: the region's cells where the numbers' places have changed)
    //   partial partial triple: not all three cells have all three numbers ({1,2},{2,3},{1,3})
    //   sig     the pattern's identity (technique, cells, numbers), so a later placement can see that the pattern was used before
    let trial = 0,
      built = 0,
      partial = 0,
      sig = null;
    {
      const i = steps.findIndex((a) => a.tech === hardest);
      if (i >= 0) {
        const a = steps[i],
          Tb = clone(S0);
        for (let j = 0; j < i; j++) apply(Tb, steps[j]);
        const own = (a.tech === 2 ? a.spots : a.cells || [a.cell]).filter((c) => c >= 0);
        if (a.tech === 4 || a.tech === 6) {
          for (const c of RC[a.region]) if (!S0.val[c] && (Tb.cand[c] ^ S0.cand[c]) & a.mask) built++;
        } else for (const c of own) if (Tb.cand[c] !== S0.cand[c]) built++;
        if ((a.tech === 10 || a.tech === 11 || a.tech === 13) && pc(Tb.cand[a.cell]) >= 3) trial = 1;
        if ((a.tech === 5 || a.tech === 6 || a.tech === 15) && a.cells.some((c) => pc(Tb.cand[c] & a.mask) < 3)) partial = 1;
        sig = a.tech + ":" + own.slice().sort((x, y) => x - y).join(",") + ":" + (a.mask != null ? a.mask : a.v != null ? a.v : "");
      }
    }
    // How visible is the hardest step? The shape, how full the area is, and how many cells' options you need to know.
    let vis = null;
    res.steps.forEach((s) => {
      const a = s.app,
        st = S0;
      if (a.tech !== hardest || vis) return;
      const pat = (a.tech === 2 ? a.spots : a.cells ? a.cells : [a.cell]).filter((c) => c >= 0);
      if (!pat.length) return;
      const tg = a.targets.map((t) => t.cell);
      const rows = new Set(pat.map((c) => Math.floor(c / G.cols))),
        cols = new Set(pat.map((c) => c % G.cols));
      const area = new Set([...pat, ...tg]);
      for (const c of [...pat, ...tg]) for (const k of MODEL.near[c]) area.add(k);
      let filled = 0;
      for (const c of area) if (st.val[c]) filled++;
      const need = new Set([...pat, ...tg]);
      if (a.region !== undefined && RC[a.region]) RC[a.region].forEach((c) => need.add(c));
      let work = 0;
      for (const c of need) if (!st.val[c]) work++;
      vis = {
        size: pat.length,
        bent: pat.length > 1 && rows.size > 1 && cols.size > 1 ? 1 : 0,
        fill: filled / Math.max(1, area.size),
        work,
      };
    });
    return {
      cell,
      v,
      hardest,
      hardestLevel: TECH_LEVEL[hardest],
      hardestName: TT.label(hardest),
      views: view,
      support,
      vis,
      opts: singles(S0).length,
      mem,
      len,
      inner,
      multi,
      trial,
      built,
      partial,
      sig,
      eliminations: steps.flatMap((a) => a.targets),
    };
  }

  // ---------- route analysis: how hard was exactly this move, and what was the easiest possible at that moment?
  // One round: use techniques up to level L, lowest first. true if something changed.
  function sweepTo(S, L) {
    for (const l of LADDER) {
      if (TT.harder(l, L)) break;
      const apps = levelApps(S, l);
      if (!apps.length) continue;
      let changed = false;
      for (const a of apps) {
        if (apply(S, a)) changed = true;
        if (S.broken) return false;
      }
      if (changed) return true;
    }
    return false;
  }
  // The lowest level at which there is a next number at all
  // n = how many cells could be placed at that level (few options are harder to spot)
  function availLevel(S0) {
    const cnt = (S) => new Set(singles(S).map((x) => x.cell)).size;
    let n = cnt(S0);
    if (n) return { level: SINGLES, n };
    for (const L of LADDER) {
      const S = clone(S0);
      for (let g = 0; g < 300; g++) {
        if ((n = cnt(S))) return { level: L, n };
        if (!sweepTo(S, L)) break;
      }
    }
    return { level: TT.GUESS, n: 0 };
  }
  // The lowest level at which exactly (cell, v) can be seen directly, without placing other numbers first
  function directLevel(S0, cell, v, maxL = TT.last()) {
    if (singleHolds(S0, cell, v)) return SINGLES;
    for (const L of LADDER) {
      if (TT.harder(L, maxL)) break;
      const S = clone(S0);
      for (let g = 0; g < 300; g++) {
        if (S.broken || !(S.cand[cell] & (1 << v))) break;
        if (singleHolds(S, cell, v)) return L;
        if (!sweepTo(S, L)) break;
      }
    }
    return TT.GUESS;
  }
  // The lowest level up to maxL at which (cell, v) can be found by first placing other numbers in your head.
  // placed = the smallest number of other numbers that must be placed (greedily pruned, each number still justified).
  function closureWith(S0, cell, v, L, allowed) {
    const S = clone(S0),
      order = [],
      vals = [];
    let depth = 0;
    for (let g = 0; g < 400; g++) {
      if (S.broken || !(S.cand[cell] & (1 << v))) return null;
      if (singleHolds(S, cell, v)) return { order, vals, depth };
      const sg = singles(S).filter((x) => x.cell !== cell && (!allowed || allowed.has(x.cell)));
      if (sg.length) {
        for (const x of sg)
          if (!S.val[x.cell] && S.cand[x.cell] & (1 << x.v)) {
            place(S, x.cell, x.v);
            order.push(x.cell);
            vals.push(x.v);
          }
        depth++;
        continue;
      }
      if (L === SINGLES || !sweepTo(S, L)) return null;
    }
    return null;
  }
  function aheadLevel(S0, cell, v, maxL) {
    for (const L of TT.upTo(maxL)) {
      const r = closureWith(S0, cell, v, L, null);
      if (!r) continue;
      let keep = new Set(r.order),
        best = r;
      for (const c of r.order.slice().reverse()) {
        const t = new Set(keep);
        t.delete(c);
        const r2 = closureWith(S0, cell, v, L, t);
        if (r2) {
          keep = new Set(r2.order);
          best = r2;
        }
      }
      // via: the numbers to be placed in your head first, as [cell, number]
      return { level: L, depth: best.depth, placed: best.order.length, via: best.order.map((c, i) => [c, best.vals[i]]) };
    }
    return null;
  }
  // Explanation of exactly (cell, v): the steps it takes, with the easiest techniques first, pruned to what is needed.
  // Used in the route analysis to show what the player actually did.
  // All numbers that can be seen directly (naked single / hidden single) in the position: [[cell, v], ...]
  // All the numbers ready at the easiest level right now, with that level: the easy numbers, or, when there are none, the
  // numbers the easiest technique makes visible (the same count as routeMove's nAvail)
  function readyList(known) {
    const S0 = fromKnown(known);
    if (S0.broken) return { level: TT.GUESS, list: [] };
    const pick = (S) => singles(S).map((x) => [x.cell, x.v]);
    let l = pick(S0);
    if (l.length) return { level: SINGLES, list: l };
    for (const L of LADDER) {
      const S = clone(S0);
      for (let g = 0; g < 300; g++) {
        if ((l = pick(S)).length) return { level: L, list: l };
        if (!sweepTo(S, L)) break;
      }
    }
    return { level: TT.GUESS, list: [] };
  }
  function easyList(known) {
    const S0 = fromKnown(known);
    if (S0.broken) return [];
    return singles(S0).map((x) => [x.cell, x.v]);
  }
  // Practice drills (drill.js): every pattern at technique level L (2 neighbour elimination or locked candidates, 3 pairs,
  // 4 triples) in the position, with its cells and the numbers it makes directly visible. A pattern that gives nothing new
  // is still a correct find, just not a useful one here.
  // What the pattern is, without what it removes (the Sweep game asks for that part)
  function premiseText(apps) {
    const a0 = apps[0];
    if (apps.every((a) => a.tech === 2 && a.region === a0.region)) {
      const sp = list(a0.spots.map(nm));
      return apps.length > 1
        ? tr("In {region}, {vals} can only go in {cells}.", {
            region: regionName(a0.region),
            vals: list(apps.map((a) => a.v).sort((x, y) => x - y).map(String)),
            cells: sp,
          }) +
            " " +
            tr("We don't know where, but each of them lands in one of those cells.")
        : tr("In {region}, {v} can only go in {spots}. We don't know where, but {v} lands in one of them.", { region: regionName(a0.region), v: a0.v, spots: sp });
    }
    return apps
      .map((a) => {
        if (a.tech === 2)
          return tr("In {region}, {v} can only go in {spots}. We don't know where, but {v} lands in one of them.", {
            region: regionName(a.region),
            v: a.v,
            spots: list(a.spots.map(nm)),
          });
        if (a.tech === 17) return nookWhy(a);
        const cs = list((a.cells || []).map(nm));
        if (a.tech === 3 || a.tech === 5 || a.tech === 14 || a.tech === 15) {
          const kk = a.cells.length;
          const shared = a.cells.reduce((acc, c) => acc.filter((u) => unitsOf[c].includes(u)), unitsOf[a.cells[0]]);
          return (
            (shared.length
              ? KING
                ? tr("{cells} are in the same region and between them can only be {vals}.", { cells: cs, vals: vals(a.mask) })
                : tr("{cells} lie in {unit} and between them can only be {vals}.", { cells: cs, unit: regionName(shared[0]), vals: vals(a.mask) })
              : tr("{cells} see each other and between them can only be {vals}.", { cells: cs, vals: vals(a.mask) })) +
            " " +
            (kk === 2 ? tr("So those two numbers are used up by exactly those two cells.") : tr("So those three numbers are used up by exactly those three cells."))
          );
        }
        if (a.tech === 4 || a.tech === 6)
          return (
            tr("In {region}, {vals} can only go in {cells}.", { region: regionName(a.region), vals: vals(a.mask), cells: cs }) +
            " " +
            (a.cells.length === 2
              ? tr("So those two cells are taken by those numbers, even though they have other options.")
              : tr("So those three cells are taken by those numbers, even though they have other options."))
          );
        return "";
      })
      .join(" ");
  }
  // Several numbers locked to the same places in the same region: one text for all of them
  function joinedText(apps, S) {
    const a0 = apps[0];
    if (apps.length < 2 || !apps.every((a) => a.tech === 2 && a.region === a0.region)) return apps.map((a) => stepText(a, S)).join(" ");
    const masks = new Map();
    apps.forEach((a) => a.targets.forEach((t) => masks.set(t.cell, (masks.get(t.cell) || 0) | t.mask)));
    const all = a0.spots.length === 2 ? tr("both cells") : tr("all {n} cells", { n: a0.spots.length });
    return (
      tr("In {region}, {vals} can only go in {cells}.", {
        region: regionName(a0.region),
        vals: list(apps.map((a) => a.v).sort((x, y) => x - y).map(String)),
        cells: list(a0.spots.map(nm)),
      }) +
      " " +
      tr("We don't know where, but each of them lands in one of those cells.") +
      " " +
      groupByMask([...masks].map(([cell, mask]) => ({ cell, mask })))
        .map(([m, cs]) => {
          const o = { cells: list(cs.map(nm)), all, cannot: cannot(m) };
          return KING
            ? cs.length > 1
              ? tr("{cells} touch {all}, so they {cannot}.", o)
              : tr("{cells} touches {all}, so it {cannot}.", o)
            : cs.length > 1
              ? tr("{cells} see {all}, so they {cannot}.", o)
              : tr("{cells} sees {all}, so it {cannot}.", o);
        })
        .join(" ")
    );
  }
  // Patterns on exactly the same cells count as one find (two numbers locked to the same two places, say): their
  // eliminations are joined, and so are their texts, so the board and the text show everything those cells do.
  function drillApps(known, L) {
    const S = fromKnown(known);
    // the drill units with patterns (not the singles)
    if (S.broken || !TT.is(L, "drill") || L === SINGLES) return [];
    const before = new Set(singles(S).map((x) => x.cell * 16 + x.v));
    const groups = new Map();
    const every = TT.methods(L)
      .filter((m) => !TT.method(m).noDrill)
      .flatMap((m) => FIND[m](S, false, true));
    for (const a of every) {
      const cells = (a.tech === 2 ? a.spots : a.cells || []).filter((c) => c >= 0),
        key = cells.slice().sort((x, y) => x - y).join(",");
      if (!groups.has(key)) groups.set(key, { cells, apps: [] });
      groups.get(key).apps.push(a);
    }
    return [...groups.values()].map(({ cells, apps }) => {
      const T = clone(S);
      apps.forEach((a) => apply(T, a));
      const gives = T.broken ? [] : singles(T).filter((x) => !before.has(x.cell * 16 + x.v));
      const masks = new Map();
      apps.forEach((a) => a.targets.forEach((t) => masks.set(t.cell, (masks.get(t.cell) || 0) | t.mask)));
      // the pattern that gives a number is explained first
      const useful = (a) => {
        const U = clone(S);
        apply(U, a);
        return !U.broken && singles(U).some((x) => !before.has(x.cell * 16 + x.v));
      };
      // the text is about what the pattern removes; a pattern that removes nothing only joins it when it is alone
      const acts = apps.filter((a) => a.targets.length).length ? apps.filter((a) => a.targets.length) : apps;
      const order = acts.length > 1 ? acts.filter(useful).concat(acts.filter((a) => !useful(a))) : acts;
      return {
        tech: apps[0].tech,
        cells,
        targets: [...masks].map(([cell, mask]) => ({ cell, mask })),
        gives: gives.map((x) => ({ cell: x.cell, v: x.v })),
        text: joinedText(order, S),
        premise: premiseText(order),
      };
    });
  }
  function explainMove(known, cell, v) {
    const S0 = fromKnown(known);
    if (S0.broken || S0.val[cell] || !(S0.cand[cell] & (1 << v))) return null;
    const k0 = singleHolds(S0, cell, v);
    if (k0) return build(S0, { steps: [], kind: k0, after: S0 }, cell, v);
    const S = clone(S0),
      steps = [];
    for (let g = 0; g < 300; g++) {
      if (S.broken || !(S.cand[cell] & (1 << v))) return null;
      if (singleHolds(S, cell, v)) break;
      // Like directLevel: use all applications at the lowest level that moves something, together. In the what-if family: the
      // what-if with the least effort that on its own gives exactly this number (as in hints).
      let done = false;
      for (const L of LADDER) {
        if (done) break;
        if (L === WHATIF_L) {
          // the what-if that gives this number on its own, or one elsewhere followed by a few singles, whichever is
          // shorter (3 Dec. 2026: before, only the first kind; a long what-if on the cell beat four steps elsewhere)
          const w = whatIfBest(S0, S, steps, (T) => {
            if (singleHolds(T, cell, v)) return { cell, v, score: 0 };
            const then = followSingles(T, cell, v, 3);
            return then ? { cell, v, score: 0, then } : null;
          });
          if (w) {
            if (w.fromS0) {
              steps.length = 0;
              Object.assign(S, clone(S0));
            }
            apply(S, w.a);
            steps.push(w.a);
            for (const t of w.x.then || []) {
              const b = refresh(S, t);
              if (b) {
                apply(S, b);
                steps.push(b);
              }
            }
            done = true;
            break;
          }
        }
        for (const a of levelApps(S, L)) {
          const ch = apply(S, a);
          if (S.broken) return null;
          if (ch) {
            steps.push(a);
            done = true;
          }
        }
      }
      if (!done) return null;
    }
    let kept = steps.slice(),
      res = replay(S0, kept, cell, v);
    for (let i = kept.length - 1; i >= 0 && res; i--) {
      const t = kept.slice(0, i).concat(kept.slice(i + 1)),
        r2 = replay(S0, t, cell, v);
      if (r2) {
        kept = t;
        res = r2;
      }
    }
    if (!res) res = { steps: steps.map((a) => ({ app: a, before: null })), kind: singleHolds(S, cell, v) || "naked", after: S };
    return build(S0, res, cell, v);
  }
  function routeMove(known, cell, v) {
    const S0 = fromKnown(known);
    if (S0.broken) return null;
    const a = availLevel(S0),
      avail = a.level,
      direct = directLevel(S0, cell, v);
    const ahead = TT.harder(direct, avail) ? aheadLevel(S0, cell, v, TT.below(direct)) : null;
    // the next number is chosen by price, so a harder technique can be the cheapest way (a short chain before a triple):
    // then the move is one of the easiest all the same
    const e = TT.harder(direct, avail) ? easiest(known) : null,
      cheapest = !!(e && e.cell === cell && e.v === v && e.hardestLevel === direct);
    // the length of the reasoning for a move with a technique (pairs and up), for calibrating the price per link later
    const ex = TT.known(direct) && TT.harder(direct, TT.code("neighbour")) ? explainMove(known, cell, v) : null;
    return { avail, nAvail: a.n, direct, ahead, cheapest, len: ex ? ex.len : 0 };
  }

  // Solving on from here the easiest way, without the cell itself, until the cell is placed: the hardest level that takes.
  // If a move on the cell was at most that hard, it was needed anyway, only done early. A unit, or TT.GUESS if it cannot be done.
  function hardestUntil(known, cell) {
    const k = known.slice();
    let top = SINGLES;
    for (let g = 0; g < 200; g++) {
      const r = readyList(k);
      if (!r.list.length) return TT.GUESS;
      top = TT.max(top, r.level);
      if (r.list.some(([c]) => c === cell)) return top;
      r.list.forEach(([c, x]) => (k[c] = x));
    }
    return TT.GUESS;
  }
  const st = (cand, val) => ({ cand: cand.slice(), val: val.slice(), broken: null });
  // A fast logical solver for the generator: place singles, and otherwise use all moves at the easiest level that helps,
  // at most maxL. The same techniques as hints. { solved, level (the hardest unit used, or TT.GUESS), uses: moves per unit,
  // tech: moves per technique (the method numbers: 0 naked single, 1 hidden single, …; TT.label) }
  function rate(givens, maxL = TT.last()) {
    const S = fromKnown(givens);
    const tech = new Array(TECHS.methods.length).fill(0);
    if (S.broken) return { solved: false, level: TT.GUESS, uses: {}, tech };
    let level = SINGLES;
    const uses = {};
    for (let guard = 0; guard < 2000; guard++) {
      if (solved(S)) return { solved: true, level, uses, tech };
      const sg = singles(S);
      if (sg.length) {
        for (const x of sg)
          if (!S.val[x.cell] && S.cand[x.cell] & (1 << x.v)) {
            place(S, x.cell, x.v);
            tech[x.kind === "naked" ? 0 : 1]++;
          }
        if (S.broken) return { solved: false, level: TT.GUESS, uses, tech };
        continue;
      }
      let moved = false;
      for (const L of LADDER) {
        if (moved || TT.harder(L, maxL)) break;
        const apps = levelApps(S, L);
        if (!apps.length) continue;
        let changed = false;
        for (const a of apps)
          if (apply(S, a)) {
            changed = true;
            if (a.tech != null) tech[a.tech]++;
          }
        if (S.broken) return { solved: false, level: TT.GUESS, uses, tech };
        if (changed) {
          moved = true;
          level = TT.max(level, L);
          uses[L] = (uses[L] || 0) + 1;
        }
      }
      if (!moved) return { solved: false, level: TT.GUESS, uses, tech };
    }
    return { solved: false, level: TT.GUESS, uses, tech };
  }
  return {
    easiest,
    rate,
    singles,
    fromKnown,
    routeMove,
    // the lowest unit, up to maxL, at which (cell, v) is seen directly from the known numbers; TT.GUESS above maxL or broken
    moveLevel: (known, cell, v, maxL = TT.last()) => {
      const S0 = fromKnown(known);
      return S0.broken ? TT.GUESS : directLevel(S0, cell, v, maxL);
    },
    explainMove,
    easyList,
    readyList,
    hardestUntil,
    drillApps,
    // for the Quick call game (games.js): the houses, whether two cells see each other, and a house's short name
    houses: RC,
    peer,
    houseName: (u) => regionName(u),
    houseKey: (u) => houseKey(MODEL, u),
    king: KING,
    chainsAt: (cand, val, mode) => chainApps(st(cand, val), false, mode || "all"),
    bothAt: (cand, val) => bothWaysApps(st(cand, val), false),
  };
}
