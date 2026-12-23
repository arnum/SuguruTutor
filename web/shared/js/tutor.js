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

  // The method a single is seen with: the region shape (20, 15 Dec. 2026), the naked single (0), else the hidden one (1)
  const singleTech = (kind) => (kind === "shape" ? 20 : kind === "naked" ? 0 : 1);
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
  function neighborApps(s, first) {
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
        if (targets.length) {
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
  // Naked pairs and triples. Their targets come in two kinds (pairs 26 Nov. 2026, triples 28 Nov. 2026): a target that
  // sees all the cells the same way (one house holds them all, or it touches them all) is an ordinary pair or triple
  // (technique 3 or 5); a target that sees them in different ways, some only by a house and the rest only by touching, is
  // a mixed pair or mixed triple (technique 14, unit 4; technique 15, unit 14), which is harder to spot. In Sudoku three
  // cells that see each other share a house, so there every target is ordinary.
  // want: "simple" (only 3 or 5), "mixed" (only 14 or 15), or anything else for both.
  const sameWay = (t, cells) => cells.every((q) => touch(t, q)) || unitsOf[t].some((u) => cells.every((q) => unitsOf[q].includes(u)));
  function nakedApps(s, k, first, want) {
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
        if (want !== "mixed" && simple.length) {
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
  function hiddenApps(s, k, first) {
    const out = [];
    for (let r = 0; r < nr; r++) {
      const cells = RC[r];
      let placed = 0;
      for (const c of cells) if (s.val[c]) placed |= 1 << s.val[c];
      const open = ((1 << (cells.length + 1)) - 2) & ~placed;
      if (pc(open) <= k) continue;
      for (let m = open; m > 0; m = (m - 1) & open) {
        if (pc(m) !== k) continue;
        const spots = cells.filter((c) => !s.val[c] && s.cand[c] & m);
        if (spots.length !== k) continue;
        const targets = [];
        for (const c of spots) {
          const extra = s.cand[c] & ~m;
          if (extra) targets.push({ cell: c, mask: extra });
        }
        if (targets.length) {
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
    // places first; only when no region has one place left, a region whose places all touch (see) a cell outside takes the
    // number from it (3 Dec. 2026: still following one number). So a run that reached the contradiction by places alone is
    // the same as before.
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
    // what a goal (cell g loses mask m) rests on: the steps that lead straight to it (root), and every step behind them (rel)
    const behind = (g, m) => {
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
      return { root, rel };
    };
    const relFor = (g, m) => {
      const { rel } = behind(g, m);
      return chain.map((_, i) => rel.has(i + 1));
    };
    const peakFor = (g, m) => {
      const { root, rel } = behind(g, m);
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
        const cells = new Set(patternOf(a));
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
  // The simple moves inside a what-if (the table's within for the what-if with singles): singles and neighbour elimination
  // (Sudoku: locked candidates). They are not techniques there (14 Dec. 2026): they give no name, no price and no picture
  // of their own.
  const SIMPLE_IN = TT.method(11).within;
  // the techniques used inside a what-if or both ways (only steps that carry it; not the single-number what-if's own steps:
  // following the number is the what-if)
  const innerTechs = (a) =>
    (a.branches ? a.branches.flatMap((b) => b.chain) : a.chain || [])
      .filter((st) => st && st.rel !== false && st.kind === "elim" && st.app && !st.own && TT.harder(TECH_LEVEL[st.app.tech], SIMPLE_IN))
      .map((st) => st.app.tech);
  // which what-if it is, by what carries it: with techniques, or with the simple moves only
  const tryTech = (r) => (innerTechs(r).length ? 13 : 11);
  // the same what-if on a replay (it may then do without its technique)
  const sameTry = (a, b) => a.cell === b.cell && a.v === b.v && (a.tech === b.tech || (TT.method(a.tech).within != null && TT.method(b.tech).within != null));
  function trialApps(s, inner, first, maxSteps = 400) {
    const out = [];
    for (let sz = 2; sz <= 5; sz++)
      for (let c = 0; c < n; c++) {
        if (s.val[c] || pc(s.cand[c]) !== sz) continue;
        for (const v of bitsOf(s.cand[c])) {
          const r = runTrial(s, c, v, inner, maxSteps);
          if (r) {
            out.push({
              tech: tryTech(r),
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
  // terms that no aid changes (grade.js): recognition + the length of the whole reasoning + the price per link + the
  // techniques inside the chain + memory (GW.mem), with the game's weights (GW). So no aid model moves a route. (On 17 Dec.
  // 2026 it was priced without pencil for a day) len = support steps + the assumption + the chain's relevant steps.
  const WHATIF_L = TT.first("whatif"); // the first unit of the what-if family: from there the family is compared as one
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
      W.mem * Math.log2(1 + (a.memPeak || 0));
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
  // Each method's finder: (s, first) -> applications
  const FIND = {
    2: (s, first) => neighborApps(s, first),
    17: (s, first) => nookApps(s, first),
    3: (s, first) => nakedApps(s, 2, first, "simple"),
    4: (s, first) => hiddenApps(s, 2, first),
    14: (s, first) => nakedApps(s, 2, first, "mixed"),
    5: (s, first) => nakedApps(s, 3, first, "simple"),
    15: (s, first) => nakedApps(s, 3, first, "mixed"),
    // (not in Suguru: in a region of at most six cells, the other cells are then a single, a pair or a triple that is easier)
    6: (s, first) => (KING ? [] : hiddenApps(s, 3, first)),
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
  let skip = -1; // a method left out for the moment (without)
  function levelApps(s, L) {
    return TT.methods(L).flatMap((m) => (FIND[m] && m !== skip ? FIND[m](s, false) : []));
  }
  // What f answers when method m is not there
  function without(m, f) {
    skip = m;
    try {
      return f();
    } finally {
      skip = -1;
    }
  }

  // ---------- validity on replay (after pruning)
  // An updated copy of the application if its premise still holds in T, otherwise null: one function per kind of technique
  function refresh(T, a) {
    if (a.place) return refreshPlace(T, a);
    if (a.tech === 2) return refreshPointing(T, a);
    if (a.tech === 17) return refreshNook(T, a);
    if (a.tech === 3 || a.tech === 5 || a.tech === 14 || a.tech === 15) return refreshNakedSet(T, a);
    if (a.tech === 4 || a.tech === 6) return refreshHiddenSet(T, a);
    if (a.tech === 12) return refreshBothWays(T, a);
    return isChain(a.tech) ? refreshChain(T, a) : refreshWhatIf(T, a);
  }
  const withTargets = (a, targets, more) => (targets.length ? { ...a, ...more, targets } : null);
  function refreshPlace(T, a) {
    const k = singleHolds(T, a.cell, a.v);
    if (!k) return null;
    const b = placeApp(T, { kind: k, cell: a.cell, v: a.v, region: a.single.region });
    return b.targets.length ? b : null;
  }
  function refreshPointing(T, a) {
    const cells = RC[a.region],
      bit = 1 << a.v;
    if (cells.some((c) => T.val[c] === a.v)) return null;
    const spots = cells.filter((c) => !T.val[c] && T.cand[c] & bit);
    if (spots.length < 2 || !spots.every((c) => a.spots.includes(c))) return null;
    return withTargets(a, a.targets.filter((t) => !T.val[t.cell] && T.cand[t.cell] & bit && spots.every((sp) => peer(t.cell, sp))), { spots });
  }
  function refreshNook(T, a) {
    const now = nookTargets(T, a.cells[0], a.cells[1]);
    return withTargets(a, a.targets.map((t) => ({ cell: t.cell, mask: t.mask & ((now.find((u) => u.cell === t.cell) || { mask: 0 }).mask) })).filter((t) => t.mask));
  }
  function refreshNakedSet(T, a) {
    if (a.cells.some((c) => T.val[c])) return null;
    const u = a.cells.reduce((m, c) => m | T.cand[c], 0);
    if (u & ~a.mask) return null;
    return withTargets(a, a.targets.map((t) => ({ cell: t.cell, mask: T.cand[t.cell] & a.mask })).filter((t) => !T.val[t.cell] && t.mask));
  }
  function refreshHiddenSet(T, a) {
    const cells = RC[a.region];
    if (cells.some((c) => T.val[c] && a.mask & (1 << T.val[c]))) return null;
    const spots = cells.filter((c) => !T.val[c] && T.cand[c] & a.mask);
    if (!spots.every((c) => a.cells.includes(c)) || spots.length !== a.cells.length) return null;
    return withTargets(a, a.cells.map((c) => ({ cell: c, mask: T.cand[c] & ~a.mask })).filter((t) => t.mask));
  }
  function refreshBothWays(T, a) {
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
  // Is the link between two of a chain's nodes still strong? In one cell: only its two numbers are left; between cells: the
  // number has exactly these two places in a house they share
  function strongHolds(T, x, y) {
    if (x >> 4 === y >> 4) return pc(T.cand[x >> 4]) === 2;
    const d = x & 15;
    return common(x >> 4, y >> 4).some((r) => {
      const sp = RC[r].filter((c) => !T.val[c] && T.cand[c] & (1 << d));
      return sp.length === 2 && !RC[r].some((c) => T.val[c] === d);
    });
  }
  function refreshChain(T, a) {
    for (const k of a.nodes) if (T.val[k >> 4] || !(T.cand[k >> 4] & (1 << (k & 15)))) return null;
    for (let i = 0; i + 1 < a.nodes.length; i += 2) if (!strongHolds(T, a.nodes[i], a.nodes[i + 1])) return null;
    return withTargets(a, a.targets.map((t) => ({ cell: t.cell, mask: T.cand[t.cell] & t.mask })).filter((t) => !T.val[t.cell] && t.mask));
  }
  function refreshWhatIf(T, a) {
    if (T.val[a.cell] || !(T.cand[a.cell] & (1 << a.v))) return null;
    const r = a.tech === 10 ? nishioRun(T, a.cell, a.v) : runTrial(T, a.cell, a.v, TT.method(a.tech).within);
    return r ? { ...a, tech: a.tech === 10 ? 10 : tryTech(r), chain: r.chain, broken: r.broken, relCount: r.relCount, memPeak: r.memPeak } : null;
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
      nishioApps(St, false).concat(relMax(11) >= 0 ? trialApps(St, SIMPLE_IN, false, run(11)) : [], relMax(12) >= 0 ? bothWaysApps(St, false, run(12)) : []);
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
        r2 && r2.steps.length && (r.x.then ? r2.steps.some((q) => sameTry(q.app, r.a)) : sameTry(r2.steps[r2.steps.length - 1].app, r.a));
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
  // cut (hints with pencil marks on the board, 22 Dec. 2026): the numbers your marks rule out, a mask per cell (autopen.js
  // marksCut). The search starts from them, so what you have crossed out is not explained again.
  function easiest(known, cut) {
    const S0 = fromKnown(known);
    if (cut) {
      cut.forEach((m, c) => elim(S0, c, m));
      S0.cut = cut; // for the words: which options your marks took, and which the steps
    }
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
  // A chain from its middle (14 Dec. 2026): one of its strong links, as near the middle as it gets, has only two
  // possibilities (a cell with two options, or a number with two places), and each of them decides one end. So a chain
  // reads as both ways does: it is this or that, and each leads somewhere. Before, two colours took turns from end to
  // end: that showed that the ends are tied together, but not what ties them.
  //   tie    { cell, v: [a, b] } or { house, v, cells }
  //   ways   what is right in each way, from the tie to the end (cell*16+d)
  //   out    what each step rules out on the way (one between each two of ways)
  //   in     the house of each step where the number then has one place left (null: the cell had two options)
  function chainWays(a, st) {
    const N = a.nodes,
      p = 2 * Math.floor((N.length / 2 - 1) / 2),
      q = p + 1,
      way = (from, d) => {
        const w = { keys: [N[from]], out: [], in: [] };
        for (let i = from + d; i >= 0 && i < N.length; i += 2 * d) {
          w.out.push(N[i]);
          w.keys.push(N[i + d]);
          w.in.push(N[i] >> 4 === N[i + d] >> 4 ? null : strongUnit(N[i] >> 4, N[i + d] >> 4, N[i] & 15, st));
        }
        return w;
      },
      ws = [way(p, -1), way(q, 1)],
      cells = [N[p] >> 4, N[q] >> 4];
    return {
      tie: cells[0] === cells[1] ? { cell: cells[0], v: [N[p] & 15, N[q] & 15] } : { house: strongUnit(cells[0], cells[1], N[p] & 15, st), v: N[p] & 15, cells },
      ways: ws.map((w) => w.keys),
      out: ws.map((w) => w.out),
      in: ws.map((w) => w.in),
    };
  }
  // in words with the cells' names: the tie and what each way leads to, and what that leaves
  function chainText(a, st) {
    const w = chainWays(a, st),
      nc = (k) => nm(k >> 4),
      dg = (k) => k & 15,
      way = (keys, out) =>
        !out.length
          ? ""
          : " " +
            tr("If {cell} is {v}: {list}.", {
              cell: nc(keys[0]),
              v: dg(keys[0]),
              list: out
                .map((f, i) => {
                  const u = keys[i + 1];
                  return f >> 4 === u >> 4 ? tr("{cell} is not {v}, so it is {w}", { cell: nc(f), v: dg(f), w: dg(u) }) : tr("{cell} is not {v}, so {v} goes in {b}", { cell: nc(f), v: dg(f), b: nc(u) });
                })
                .join("; "),
            }),
      [A, Z] = w.ways.map((x) => x[x.length - 1]),
      tie =
        (w.tie.cells
          ? tr("In {region}, {v} can only go in {a} or {b}.", { region: regionName(w.tie.house), v: w.tie.v, a: nm(w.tie.cells[0]), b: nm(w.tie.cells[1]) })
          : tr("{cell} can only be {a} or {b}.", { cell: nm(w.tie.cell), a: w.tie.v[0], b: w.tie.v[1] })) +
        way(w.ways[0], w.out[0]) +
        way(w.ways[1], w.out[1]),
      so =
        tr("So either {a} = {va} or {b} = {vb}.", { a: nc(A), va: dg(A), b: nc(Z), vb: dg(Z) }) +
        " " +
        groupByMask(a.targets)
          .map(([m, cs]) => tr("{cells} {cannot}, because that would rule out both options.", { cells: list(cs.map(nm)), cannot: cannot(m) }))
          .join(" ");
    return { tie, so, text: tie + " " + so };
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
          tr("Assume {cell} = {v} and follow only the number {v}.", { cell: nm(a.cell), v: a.v }) +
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
        ? tr("Assume {cell} = {v} and follow only the number {v}:", { cell: nm(a.cell), v: a.v })
        : a.tech === 11
          ? tr("Assume {cell} = {v}. Follow the consequences with singles and {tech}:", { cell: nm(a.cell), v: a.v, tech: TT.lower(SIMPLE_IN) })
          : tr("Assume {cell} = {v}. Follow the consequences with every technique up to the single-number what-if:", { cell: nm(a.cell), v: a.v });
    const after =
      relChain.length === 1 ? tr("after 1 step") : tr("after {n} steps", { n: relChain.length });
    const placedNote = nPl && nPl !== relChain.length ? " " + tr("({n} of them place a number)", { n: nPl }) : "";
    const text = intro + " " + after + placedNote + " " + tr("the result is that {end}.", { end }) + " " + contra;
    return { text, chain: parts };
  }

  function finalText(S0, res, cell, v) {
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
        fromMarks = [],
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
        (byMarks(S0, cell, u) ? fromMarks : fromStep).push(u);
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
      if (fromMarks.length) bits.push(tr("Your marks rule out {vals}.", { vals: list(fromMarks.map(String)) }));
      if (fromStep.length) bits.push(tr("The steps before removed {vals}.", { vals: list(fromStep.map(String)) }));
      return (
        bits.join(" ") +
        " " +
        tr("Only {v} is left: {cell} = {v}.", { cell: nm(cell), v })
      );
    }
    // hidden
    const others = RC[r].filter((c) => c !== cell && !S0.val[c]);
    const bySrc = new Map(),
      marked = [],
      stepped = [];
    for (const o of others) {
      const src = peers[o].find((p) => S0.val[p] === v && !RC[r].includes(p));
      if (src !== undefined) {
        if (!bySrc.has(src)) bySrc.set(src, []);
        bySrc.get(src).push(o);
      } else (byMarks(S0, o, v) ? marked : stepped).push(o);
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
    if (marked.length) bits.push(tr("Your marks rule out {v} in {cells}.", { cells: list(marked.map(nm)), v }));
    if (stepped.length) bits.push(tr("{cells} lost {v} in the steps before.", { cells: list(stepped.map(nm)), v }));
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
  // ---------- Show, don't tell (25 Nov 2026; simpler 11 Dec. 2026). Every view also says what it says without cell names
  // (say), and the board does the talking: blue is the reason (the pattern, the numbers that do the work, the outlined
  // region), yellow is what changes (the cells that lose options, the cell that gets the number), red a contradiction.
  // What might be so has Suppose's colours, one colour per way: a what-if is one way that fails, a chain and both ways
  // are two, of which one is right (below). Every fact the sentence uses is marked on the
  // board, and the sentence names nothing the board does not show. The reason comes first, the conclusion after "So";
  // the rules of the game (touching cells differ, a region has each number once) are never spelt out. The text with
  // cell names (text) stays, for the setting "Cell names in explanations" and for screen readers.
  // whole phrases per kind of house, so each language can bend the words its own way
  const kindKey = (u) => houseKey(MODEL, u);
  const theKind = (u) => theHouse(MODEL, u);
  const outlinedKind = (u) =>
    ({ box: tr("the outlined box"), row: tr("the outlined row"), column: tr("the outlined column"), region: tr("the outlined region") })[kindKey(u)];
  const yellowLose = (targets) => {
    const g = groupByMask(targets);
    if (g.length > 1) return tr("So the yellow cells lose the struck-out numbers.");
    return targets.length === 1 ? tr("So the yellow cell {cannot}.", { cannot: cannot(g[0][0]) }) : tr("So the yellow cells {cannot}.", { cannot: cannot(g[0][0]) });
  };
  // A chain on one board, from its middle (chainWays): the tie is blue, each way has its colour, and its end is filled,
  // because only the ends count. tie: why one of the ends is right; say: what that leaves. Never "only one of them": both
  // ends can be right.
  function chainShow(a, st) {
    const w = chainWays(a, st),
      [A, Z] = w.ways.map((x) => x[x.length - 1]),
      x = A & 15,
      y = Z & 15,
      T = a.targets,
      one = a.nodes.every((k) => (k & 15) === x),
      houses = w.in.flatMap((hs, i) => hs.map((h) => h !== null && h !== w.tie.house && { cells: RC[h], col: `var(--sup${i ? "B" : "A"})`, way: i + 1 }).filter(Boolean));
    return {
      tie:
        (w.tie.cells
          ? tr("In {kind}, {v} only fits in the two blue cells.", { kind: outlinedKind(w.tie.house), v: w.tie.v })
          : tr("The blue cell can only be {a} or {b}.", { a: w.tie.v[0], b: w.tie.v[1] })) +
        " " +
        (x === y ? tr("Each of the two leads to a filled {v}.", { v: x }) : tr("One leads to the filled {a}, the other to the filled {b}.", { a: x, b: y })),
      say:
        x === y
          ? tr("So one of the two filled {v}s is right.", { v: x }) +
            " " +
            (T.length === 1 ? tr("The yellow cell sees both, so it cannot be {v}.", { v: x }) : tr("The yellow cells see both, so they cannot be {v}.", { v: x }))
          : A >> 4 === Z >> 4 // two numbers: the yellow cell is itself both ends, or one of them
            ? tr("So the yellow cell is {a} or {b}.", { a: x, b: y }) + " " + yellowLose(T)
            : tr("So one of the two filled numbers is right: {a} or {b}.", { a: x, b: y }) +
              " " +
              (T.length === 1 ? tr("Both ways, the yellow cell {cannot}.", { cannot: cannot(T[0].mask) }) : tr("Both ways, the yellow cells lose the struck-out numbers.")),
      ways: w.ways,
      out: w.out,
      digit: one ? x : 0,
      pattern: w.tie.cells || [w.tie.cell],
      outline: houses.concat(w.tie.cells ? { cells: RC[w.tie.house] } : []), // (the tie's last: over the others)
    };
  }
  // what the board shows for one step, and its text without cell names
  function stepShow(a, st) {
    const nT = a.targets.length;
    if (a.place) {
      const others = a.targets.filter((t) => t.cell !== a.cell); // none: the number only fills its own cell
      return { say: tr("The blue cell can only be {v}.", { v: a.v }) + (others.length ? " " + yellowLose(others) : ""), digit: a.v, noTarget: true };
    }
    if (a.tech === 17)
      return {
        say:
          tr("The first blue cell touches all of the outlined region but the second, and its own region is no bigger. So the two are the same number.") +
          " " +
          yellowLose(a.targets),
        outline: RC[a.nook],
        links: [{ from: a.cells[0], to: a.cells[1] }],
      };
    if (a.tech === 2) {
      const opts = {};
      a.spots.forEach((c) => (opts[c] = 1 << a.v));
      return {
        say:
          (KING
            ? nT === 1
              ? tr("{v} must go in one of the blue cells, and the yellow cell touches them all.", { v: a.v })
              : tr("{v} must go in one of the blue cells, and the yellow cells touch them all.", { v: a.v })
            : nT === 1
              ? tr("In {kind}, {v} can only go in the blue cells, and the yellow cell sees them all.", { v: a.v, kind: outlinedKind(a.region) })
              : tr("In {kind}, {v} can only go in the blue cells, and the yellow cells see them all.", { v: a.v, kind: outlinedKind(a.region) })) +
          " " +
          yellowLose(a.targets),
        opts,
        digit: a.v,
        outline: RC[a.region],
      };
    }
    if (a.tech === 3 || a.tech === 5 || a.tech === 14 || a.tech === 15) {
      const kk = a.cells.length,
        opts = {};
      a.cells.forEach((c) => (opts[c] = a.mask & st.cand[c]));
      const shared = a.cells.reduce((acc, c) => acc.filter((u) => unitsOf[c].includes(u)), unitsOf[a.cells[0]]);
      const what = kk === 2 ? tr("The two blue cells can only be {vals}.", { vals: vals(a.mask) }) : tr("The three blue cells can only be {vals}.", { vals: vals(a.mask) });
      if (a.tech === 14 || a.tech === 15) {
        // the outline: the region the yellow cell shares with some of the cells
        const houses = [...new Set(a.targets.map((t) => mixedSides(a, t.cell).house))];
        return {
          say:
            what +
            " " +
            (nT === 1
              ? tr("The yellow cell touches some of them and shares the outlined region with the rest.")
              : tr("Each yellow cell touches some of them and shares an outlined region with the rest.")) +
            " " +
            yellowLose(a.targets),
          opts,
          outline: houses.map((u) => ({ cells: RC[u] })),
        };
      }
      return { say: what + " " + yellowLose(a.targets), opts, outline: shared.length ? RC[shared[0]] : null };
    }
    if (a.tech === 4 || a.tech === 6) {
      const kk = a.cells.length,
        opts = {};
      a.cells.forEach((c) => (opts[c] = a.mask & st.cand[c]));
      return {
        say:
          tr("In {kind}, {vals} can only go in the blue cells.", { kind: outlinedKind(a.region), vals: vals(a.mask) }) +
          " " +
          (kk === 2 ? tr("So the two blue cells lose their other options.") : tr("So the three blue cells lose their other options.")),
        opts,
        outline: RC[a.region],
        noTarget: true, // the pattern's own cells lose the other options: they stay blue, the struck options show it
      };
    }
    if (isChain(a.tech)) return chainShow(a, st);
    return null;
  }
  // the answer: the yellow cell gets the number; the numbers that rule the rest out are blue, with the region or house
  // Was number v ruled out in cell c by your pencil marks? (S0: the board a hint started from)
  const byMarks = (S0, c, v) => !!(S0.cut && S0.cut[c] & (1 << v));
  // who takes the options, as the start of a sentence: "The blue numbers, your marks and the steps before"
  const takers = (blue, marked, stepped) => {
    const who = list([blue, marked && tr("your marks"), stepped && tr("the steps before")].filter(Boolean));
    return who && who[0].toUpperCase() + who.slice(1);
  };
  function finalShow(S0, res, cell, v) {
    const kind = res.kind,
      r = holdUnit(res.after || S0, cell, v, kind);
    if (kind === "shape")
      return {
        say:
          RC[r].length === 2
            ? tr("The yellow cell touches both cells of the outlined region, and its own region has {v} cells. So it is {v}.", { v })
            : tr("The yellow cell touches all {k} cells of the outlined region, and its own region has {v} cells. So it is {v}.", { v, k: RC[r].length }),
        outline: RC[r],
      };
    if (kind === "last") return { say: tr("The yellow cell is the last empty cell in {kind}. So it is {v}.", { v, kind: outlinedKind(r) }), outline: RC[r] };
    if (kind === "naked") {
      const work = [];
      let marked = false,
        stepped = false;
      for (let u = 1; u <= size[cell]; u++) {
        if (u === v) continue;
        const src = (KING ? RC[r].concat(peers[cell]) : peers[cell]).find((c) => S0.val[c] === u);
        if (src !== undefined) {
          if (!work.includes(src)) work.push(src);
        } else if (byMarks(S0, cell, u)) marked = true;
        else stepped = true;
      }
      const who = takers(work.length && tr("the blue numbers"), marked, stepped);
      return {
        say: who
          ? tr("{who} take the other options.", { who }) + " " + tr("So only {v} fits in the yellow cell.", { v })
          : tr("Only {v} fits in the yellow cell.", { v }),
        work,
        reach: work.map((w) => ({ from: w, to: cell })),
      };
    }
    const others = RC[r].filter((c) => c !== cell && !S0.val[c]),
      work = new Set(),
      reach = [];
    let marked = false,
      stepped = false;
    for (const o of others) {
      const src = peers[o].find((p) => S0.val[p] === v && !RC[r].includes(p));
      if (src !== undefined) {
        work.add(src);
        reach.push({ from: src, to: o });
      } else if (byMarks(S0, o, v)) marked = true;
      else stepped = true;
    }
    return {
      say:
        tr("{who} take {v} from the rest of {kind}.", { who: takers(work.size && tr("the blue {v}s", { v }), marked, stepped), v, kind: outlinedKind(r) }) +
        " " +
        tr("So {v} goes in the yellow cell.", { v }),
      work: [...work],
      reach,
      outline: RC[r],
    };
  }
  // the parts of the board that play a part in a view, so the rest can be dimmed (only when that is a clear minority)
  function withFocus(view) {
    const ol = (view.outline || []).flatMap((o) => (typeof o === "object" ? o.cells : [o]));
    const f = new Set([...(view.pattern || []), ...(view.target || []), ...(view.bad || []), ...(view.work || []), ...ol]);
    Object.keys(view.hypo || {}).forEach((c) => f.add(+c));
    (view.ways || []).concat(view.out || []).forEach((w) => w.forEach((k) => f.add(k >> 4)));
    (view.links || []).forEach((l) => (f.add(l.from), f.add(l.to)));
    if (f.size >= 2 && f.size <= 0.6 * n) view.focus = [...f];
    return view;
  }
  // the cells a step is seen in
  const patternOf = (a) => (a.tech === 2 ? a.spots : a.cells || [a.cell]);
  // One step as a picture: its pattern blue, what it changes yellow, and the options in both (st: the board it is made on)
  function stepView(a, st) {
    const chain = isChain(a.tech),
      pat = patternOf(a),
      targets = a.targets.map((t) => t.cell),
      show = new Set([...pat, ...targets]),
      sh = stepShow(a, st) || {},
      cand = {},
      strike = {};
    if (a.tech === 2 || a.tech === 4 || a.tech === 6) RC[a.region].forEach((c) => show.add(c));
    for (const c of show) if (!st.val[c] && !(chain && sh.digit && !targets.includes(c))) cand[c] = st.cand[c];
    for (const t of a.targets) strike[t.cell] = (strike[t.cell] || 0) | t.mask;
    return {
      title: TT.label(a.tech),
      tech: a.tech,
      text: stepText(a, st),
      say: chain ? sh.tie + " " + sh.say : sh.say,
      pattern: chain ? sh.pattern : pat.slice(), // a chain's other cells have its colours instead
      target: sh.noTarget ? targets.filter((c) => !pat.includes(c)) : targets,
      cand,
      strike,
      opts: sh.opts,
      digit: sh.digit,
      outline: sh.outline,
      links: sh.links,
      ways: sh.ways,
      out: sh.out,
    };
  }
  // A chain in a hint: first what ties its ends together, then what that leaves. The second one alone (a board after a
  // game) needs both sentences: why has the first (analysis.js keyView).
  function chainViews(a, st) {
    const v = stepView(a, st),
      sh = chainShow(a, st),
      t = chainText(a, st),
      tied = new Set(sh.ways.concat(sh.out).flatMap((w) => w.map((k) => k >> 4)));
    return [
      { ...v, text: t.tie, say: sh.tie, target: [], strike: {}, cand: Object.fromEntries(Object.entries(v.cand).filter(([c]) => tied.has(+c) && !sh.digit)) },
      { ...v, text: t.so, say: sh.say, why: { text: t.tie, say: sh.tie } },
    ];
  }

  // ---------- What-ifs and both ways (14 Dec. 2026): at most three pictures. One colour is one way things could be, as in
  // Suppose: what is tried is filled, what follows is paler, the later the paler. The easy steps in between are not
  // explained (whoever is here knows them); one harder technique on the way gets its own picture.
  //   up to TRY_ONE numbers that follow     one picture: the try, what follows, and where it fails
  //   up to TRY_MAX                         the try; the harder technique, if any; the wall, where only what shuts it is filled
  //   more, or two techniques on the way    the verdict alone, and Suppose to try it yourself (tryIt). That this is the
  //                                         easiest way is the help: following it number by number is not (before, up to 12
  //                                         pictures)
  const TRY_ONE = 3,
    TRY_MAX = 6;
  const filled = 1,
    fade = (k, n) => +(0.44 - (n > 1 ? (0.28 * k) / (n - 1) : 0)).toFixed(2);
  // the numbers that follow, in words (their order is in how strong they stand: fade)
  const followSay = (n) => (!n ? "" : " " + (n === 1 ? tr("Then the pale number follows.") : tr("Then the pale numbers follow, the strongest first.")));
  const followText = (xs) => (xs.length ? " " + tr("Then {list}.", { list: list(xs.map((x) => nm(x.cell) + " = " + x.v)) }) : "");
  // What shuts a contradiction: for each number the red cell could have had, or each place the number could have gone in
  // the region, a number on the board (blue), one that is only tried (filled), or a number that must go in one of a few
  // cells (either: blue with the number in them, as in neighbour elimination; from the easy steps on the way, elims)
  function wallOf(br, st, hypo, elims) {
    const blue = new Set(),
      tried = new Set(),
      either = {},
      nook = [],
      blocks = (c, v) => {
        const from = KING ? RC[unitsOf[c][0]].concat(peers[c]) : peers[c],
          b = from.find((p) => st.val[p] === v),
          h = from.find((p) => hypo[p] === v);
        if (b !== undefined) return blue.add(b);
        if (h !== undefined) return tried.add(h);
        const e = elims.find((x) => (x.spots || x.tech === 17) && x.targets.some((t) => t.cell === c && t.mask & (1 << v)));
        if (e && e.spots) for (const p of e.spots) if (hypo[p] === undefined) either[p] = (either[p] || 0) | (1 << v);
        if (e && !e.spots) nook.push({ from: e.cells[0], to: e.cells[1] }); // the nook's two cells, as in its own hint
      };
    if (br.kind === "cell") {
      for (let u = 1; u <= size[br.cell]; u++) blocks(br.cell, u);
      return { bad: [br.cell], blue, tried, either, nook, say: tr("Now the red cell has no options left."), text: tr("Then {cell} has no options left. That is a contradiction.", { cell: nm(br.cell) }) };
    }
    if (br.kind !== "region") return { bad: [], blue, tried, either, nook, say: tr("Now the numbers do not add up."), text: tr("Then the numbers do not add up. That is a contradiction.") };
    const empty = RC[br.region].filter((c) => !st.val[c]),
      bad = empty.filter((c) => hypo[c] === undefined);
    for (const c of empty) hypo[c] === undefined ? blocks(c, br.v) : tried.add(c);
    return {
      bad,
      blue,
      tried,
      either,
      nook,
      outline: [{ cells: RC[br.region], col: "var(--bad)" }],
      say:
        bad.length > 1
          ? tr("Now there is no room for {v} in the red cells.", { v: br.v })
          : bad.length
            ? tr("Now there is no room for {v} in the red cell.", { v: br.v })
            : tr("Now there is no room for {v} inside the red outline.", { v: br.v }),
      text: tr("Then there is no room for {v} in {unit}. That is a contradiction.", { v: br.v, unit: regionName(br.region) }),
    };
  }
  function trialViews(a, st) {
    const rel = a.chain.filter((x) => x.rel),
      places = rel.filter((x) => x.kind === "place").map((x) => x.single),
      hard = rel.filter((x) => innerTechs({ chain: [x] }).length),
      base = { title: TT.label(a.tech), tech: a.tech, pattern: [], target: [a.cell], cand: {}, strike: {} },
      gone = { [a.cell]: 1 << a.v },
      so = tr("So the yellow cell {cannot}.", { cannot: cannot(1 << a.v) }),
      soText = tr("So {cell} cannot be {v}.", { cell: nm(a.cell), v: a.v }),
      words = trialText(a).chain; // the whole way in words, for the cell names
    if (places.length > TRY_MAX || hard.length > 1)
      return [
        {
          ...base,
          text: tr("The easiest way here is a long what-if: {v} in {cell} fails, {n} numbers later.", { v: a.v, cell: nm(a.cell), n: places.length }) + " " + soText,
          say: tr("The easiest way here is a long what-if: {v} in the yellow cell fails in the end.", { v: a.v }) + " " + so,
          cand: { [a.cell]: st.cand[a.cell] },
          strike: gone,
          tryIt: { cell: a.cell, v: a.v },
          chain: words,
        },
      ];
    const hypo = { [a.cell]: a.v },
      tone = { [a.cell]: filled },
      add = (xs) => xs.forEach((x) => ((hypo[x.cell] = x.v), (tone[x.cell] = fade(places.indexOf(x), places.length)))),
      trySay = a.tech === 10 ? tr("Suppose the yellow cell is {v}, and follow only the {v}s.", { v: a.v }) : tr("Suppose the yellow cell is {v}.", { v: a.v }),
      tryText = tr("Suppose {cell} is {v}.", { cell: nm(a.cell), v: a.v }),
      end = () => {
        const w = wallOf(a.broken, st, hypo, rel.filter((x) => x.kind === "elim" && x.app).map((x) => x.app));
        return {
          w,
          view: { ...base, pattern: Object.keys(w.either).map(Number), cand: w.either, opts: w.either, hypo, hypoStart: a.cell, tone, bad: w.bad, work: [...w.blue], links: w.nook.slice(0, 1), outline: w.outline, strike: gone, chain: words },
        };
      };
    if (!hard.length && places.length <= TRY_ONE) {
      add(places);
      const { w, view } = end();
      return [{ ...view, text: tryText + followText(places) + " " + w.text + " " + soText, say: trySay + followSay(places.length) + " " + w.say + " " + so }];
    }
    const cut = hard.length ? rel.indexOf(hard[0]) : rel.length,
      before = rel.slice(0, cut).filter((x) => x.kind === "place").map((x) => x.single),
      later = places.slice(before.length),
      out = [];
    add(before);
    out.push({ ...base, text: tryText + followText(before), say: trySay + followSay(before.length), hypo: { ...hypo }, hypoStart: a.cell, tone: { ...tone } });
    if (hard.length) {
      // the harder technique on the way, on the board as it is by then: what is tried stands as in Suppose
      const S = clone(st);
      place(S, a.cell, a.v);
      for (const x of rel.slice(0, cut)) x.kind === "place" ? place(S, x.single.cell, x.single.v) : x.app && apply(S, x.app);
      out.push({ ...stepView(hard[0].app, S), title: base.title, tech: a.tech, hypo: { ...hypo }, hypoStart: a.cell });
    }
    add(later);
    const { w, view } = end();
    for (const c in tone) tone[c] = +c === a.cell || w.tried.has(+c) ? filled : 0.16; // only what shuts it stands out
    out.push({ ...view, text: followText(later).trim() + " " + w.text + " " + soText, say: (later.length ? tr("The rest follows.") + " " : "") + w.say + " " + so });
    return out;
  }
  // Both ways: each way in its own colour, as Suppose's two, and then, as in a chain, that one of the two is right
  function bothViews(a, st) {
    const r0 = a.root,
      m0 = a.targets[0].mask,
      bt = bothText(a),
      title = TT.label(12),
      base = { tech: 12, pattern: a.cells, target: [a.goal], cand: {}, strike: {}, outline: r0.kind === "cell" ? null : RC[r0.region] },
      follow = a.branches.map((br) => br.chain.filter((x) => x.rel).map((x) => x.single)),
      same = a.branches[0].val && a.branches[0].val === a.branches[1].val,
      keys = a.branches.map((br) => br.start[0] * 16 + br.start[1]),
      cells = [...new Set(a.cells.concat(a.goal))],
      last = {
        ...base,
        title,
        ways: keys.map((k) => [k]),
        digit: r0.kind === "cell" ? 0 : r0.a[1],
        cand: Object.fromEntries(cells.filter((c) => !st.val[c] && (r0.kind === "cell" || c === a.goal)).map((c) => [c, st.cand[c]])),
        strike: { [a.goal]: m0 },
      };
    if (Math.max(...follow.map((f) => f.length)) > TRY_MAX)
      return [
        {
          ...last,
          text: tr("The easiest way here is to try both, and it is long.") + " " + bt.intro + " " + bt.conclusion,
          say:
            tr("The easiest way here is to try both filled numbers, and it is long.") +
            " " +
            (same ? tr("Both ways make the yellow cell {v}.", { v: a.branches[0].val }) : tr("Both ways, the yellow cell {cannot}.", { cannot: cannot(m0) })),
          tryIt: { cell: r0.a[0], v: r0.a[1] },
        },
      ];
    const intro =
      r0.kind === "cell"
        ? tr("The blue cell can only be {a} or {b}. Try both.", { a: r0.a[1], b: r0.b[1] })
        : tr("In {kind}, {v} can only go in one of the two blue cells. Try both.", { kind: outlinedKind(r0.region), v: r0.a[1] });
    const way = (br, i) => {
      const hypo = { [br.start[0]]: br.start[1] },
        tone = { [br.start[0]]: filled },
        xs = follow[i],
        res = br.val ? tr("the yellow cell becomes {v}", { v: br.val }) : tr("the yellow cell {cannot}", { cannot: cannot(m0) });
      xs.forEach((x, k) => ((hypo[x.cell] = x.v), (tone[x.cell] = fade(k, xs.length))));
      return {
        ...base,
        title: tr("Both ways · way {w}", { w: i + 1 }),
        text: (i ? "" : bt.intro + " ") + bt["b" + (i + 1)],
        say: (i ? "" : intro + " ") + tr("Way {k}: suppose the filled {v} is right.", { k: i + 1, v: br.start[1] }) + followSay(xs.length) + " " + tr("So {res}.", { res }),
        hypo,
        hypoStart: br.start[0],
        hypoWay: i + 1,
        tone,
      };
    };
    return [
      ...a.branches.map(way),
      {
        ...last,
        text: bt.conclusion,
        say: same
          ? tr("Both ways make the yellow cell {v}. So it is {v}, whichever way is right.", { v: a.branches[0].val })
          : tr("Both ways, the yellow cell {cannot}. So that holds, whichever way is right.", { cannot: cannot(m0) }),
      },
    ];
  }
  // A training task's own tries, in the same pictures (trytask.js tryShown): ways and lost as in the task, clash as from
  // tryClash. For a step whose own explanation is too long to show: the task stops where it can be seen.
  function pathViews(st, tech, ways, lost, clash) {
    const pics = ways.map((w, i) => {
      const xs = w.path.map((k) => ({ cell: k >> 4, v: k & 15 })),
        hypo = { [w.c]: w.v },
        tone = { [w.c]: filled };
      xs.forEach((x, k) => ((hypo[x.cell] = x.v), (tone[x.cell] = fade(k, xs.length))));
      return { title: TT.label(tech), tech, pattern: [], target: [], cand: {}, strike: {}, hypo, hypoStart: w.c, hypoWay: i + 1, tone, n: xs.length };
    });
    const done = (v, say) => ({ ...v, say, text: say });
    if (ways.length === 1) {
      const w = ways[0],
        house = clash.house !== undefined && RC[clash.house],
        bad = house ? house.filter((c) => !st.val[c] && pics[0].hypo[c] === undefined) : clash.cells,
        wall = house
          ? tr("Now there is no room for {v} inside the red outline.", { v: clash.v })
          : clash.two
            ? tr("Now both {a} and {b} can only go in the red cell.", { a: clash.two[0], b: clash.two[1] })
            : bad.length > 1
              ? tr("Now the two red cells can only be the same number, and they see each other.")
              : tr("Now the red cell has no options left.");
      return [
        done(
          { ...pics[0], target: [w.c], bad, strike: { [w.c]: 1 << w.v }, outline: house ? [{ cells: house, col: "var(--bad)" }] : undefined },
          tr("Suppose the yellow cell is {v}.", { v: w.v }) + followSay(pics[0].n) + " " + wall + " " + tr("So the yellow cell {cannot}.", { cannot: cannot(1 << w.v) }),
        ),
      ];
    }
    const cell = lost[0] >> 4,
      gone = { [cell]: lost.filter((k) => k >> 4 === cell).reduce((m, k) => m | (1 << (k & 15)), 0) },
      res = tr("the yellow cell {cannot}", { cannot: cannot(gone[cell]) }),
      from = [...new Set(ways.map((w) => w.c))];
    return [
      ...pics.map((v, i) =>
        done({ ...v, pattern: from, target: [cell] }, tr("Way {k}: suppose the filled {v} is right.", { k: i + 1, v: ways[i].v }) + followSay(v.n) + " " + tr("So {res}.", { res })),
      ),
      done(
        { title: TT.label(tech), tech, pattern: from, target: [cell], cand: { [cell]: st.cand[cell] }, strike: gone, ways: ways.map((w) => [w.c * 16 + w.v]) },
        tr("Both ways, the yellow cell {cannot}. So that holds, whichever way is right.", { cannot: cannot(gone[cell]) }),
      ),
    ];
  }
  // easy steps in one picture: their patterns blue, what they cross out yellow and struck, their regions outlined
  function mergeEasy(run) {
    const m = { title: tr("The easy steps"), tech: run[0].tech, text: run.map((w) => w.text).join(" "), pattern: [], target: [], cand: {}, strike: {}, outline: [] };
    for (const w of run) {
      for (const c of w.pattern || []) if (!m.pattern.includes(c)) m.pattern.push(c);
      for (const c of w.target || []) if (!m.target.includes(c)) m.target.push(c);
      for (const c in w.cand || {}) m.cand[c] = (m.cand[c] || 0) | w.cand[c];
      for (const c in w.strike || {}) m.strike[c] = (m.strike[c] || 0) | w.strike[c];
      const ol = !w.outline ? [] : typeof w.outline[0] === "object" ? w.outline : [{ cells: w.outline }];
      for (const o of ol) if (!m.outline.some((x) => x.cells.join() === o.cells.join())) m.outline.push(o);
    }
    if (!m.outline.length) delete m.outline;
    m.say =
      m.target.length === 1
        ? tr("First the easy steps: the yellow cell loses the struck-out numbers.")
        : tr("First the easy steps: the yellow cells lose the struck-out numbers.");
    return m;
  }
  // One step's pictures, whatever the technique. short: a chain in one picture instead of two
  const appViews = (a, st, short) =>
    (a.tech === 12 ? bothViews(a, st) : a.tech === 10 || a.tech === 11 || a.tech === 13 ? trialViews(a, st) : isChain(a.tech) && !short ? chainViews(a, st) : [stepView(a, st)]).map(withFocus);
  function build(S0, res, cell, v) {
    const steps = res.steps.map((s) => s.app);
    const finalTech = singleTech(res.kind);
    // the hardest technique in the table's order (not the highest method number: the mixed pair, 14, is easier than a triple)
    const hardest = steps.reduce((m, a) => (TT.harderMethod(a.tech, m) ? a.tech : m), finalTech);
    const view = [];
    // 0: a nudge without the answer
    if (!steps.length) {
      view.push({
        nudge: true,
        text:
          res.kind === "shape"
            ? tr("Look at the blue cells: one of them touches all of a region.")
            : res.kind === "naked"
              ? tr("Which numbers can the blue cell not be?")
              : tr("Which number has only one place in the blue cells?"),
        pattern: res.kind === "naked" ? [cell] : res.kind === "shape" ? [cell].concat(RC[shapeVia[cell]]) : RC[holdUnit(S0, cell, v, res.kind)].filter((c) => !S0.val[c]),
        target: [],
        cand: {},
        strike: {},
      });
    } else {
      // the nudge points at the technique that matters, not at the easy steps before it
      const a0 = steps.find((a) => a.tech === hardest) || steps[0];
      view.push({
        nudge: true,
        text: tr("Look at the blue cells."),
        pattern: patternOf(a0),
        target: [],
        cand: {},
        strike: {},
      });
    }
    // explanation steps (several chains in a row: one picture each, or the hint gets too long)
    const chains = steps.filter((a) => isChain(a.tech)).length;
    res.steps.forEach((s, i) => {
      const a = s.app,
        st = s.before || S0;
      const vs = appViews(a, st, chains > 1);
      // the easy steps before a trained technique are shown together, in one picture (below)
      for (const w of vs) w.easy = !TT.is(TECH_LEVEL[a.tech], "train");
      vs[vs.length - 1].ends = { tech: a.tech, from: patternOf(a), targets: a.targets };
      view.push(...vs);
    });
    // a run of easy steps (singles placed on the way, neighbour elimination, the nook) before a trained technique is one
    // picture: what they cross out, all at once
    if (TT.is(TECH_LEVEL[hardest], "train")) {
      const out = [view[0]];
      let run = [];
      const flushRun = () => {
        if (run.length >= 2)
          out.push(
            Object.assign(withFocus(mergeEasy(run)), {
              ends: {
                tech: run.reduce((m, w) => (TT.harderMethod(w.ends.tech, m) ? w.ends.tech : m), run[0].ends.tech),
                from: [...new Set(run.flatMap((w) => w.ends.from))],
                targets: run.flatMap((w) => w.ends.targets),
              },
            }),
          );
        else out.push(...run);
        run = [];
      };
      for (const w of view.slice(1)) {
        if (w.easy) run.push(w);
        else {
          flushRun();
          out.push(w);
        }
      }
      flushRun();
      view.splice(0, view.length, ...out);
    }
    // where each step ends: its last picture and what it rules out (hintStep)
    const ends = [];
    view.forEach((w, k) => {
      if (w.ends) ends.push(Object.assign({ k }, w.ends));
      delete w.easy;
      delete w.ends;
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
    const fs = finalShow(S0, res, cell, v);
    view.push(
      withFocus({
        final: true,
        title: TT.label(finalTech),
        tech: finalTech,
        text: finalText(S0, res, cell, v),
        say: fs.say,
        work: fs.work,
        reach: fs.reach,
        outline: fs.outline,
        pattern: [],
        target: [cell], // yellow: what changes, here the cell that gets the number
        answer: cell, // and a ring in your colour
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
    // Techniques inside a what-if / both ways (innerTechs: the simple moves do not count)
    const inner = [...new Set(steps.filter((a) => a.tech === hardest).flatMap(innerTechs))].sort((x, y) => x - y);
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
        const own = patternOf(a).filter((c) => c >= 0);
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
      const pat = patternOf(a).filter((c) => c >= 0);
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
      ends,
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

  // A hint with pencil marks on the board (22 Dec. 2026) goes as far as the first thing you can put on the board: marks to
  // take away, or the number. A step that rules out something you have no marks for is only shown on the way. Its first
  // picture says where to look and no more (light: the technique is not named yet, play.js renderHint).
  // h: from easiest(known, cut); marks: your pencil marks, a mask per cell.
  function hintStep(h, marks) {
    const own = (e) => {
      const m = new Map();
      for (const t of e.targets) if (marks[t.cell] & t.mask) m.set(t.cell, (m.get(t.cell) || 0) | (marks[t.cell] & t.mask));
      return [...m].map(([cell, mask]) => ({ cell, mask }));
    };
    const i = h.ends.findIndex((e) => own(e).length);
    if (i < 0) return Object.assign({}, h, { light: 1 });
    const e = h.ends[i],
      gone = own(e),
      n = gone.reduce((a, t) => a + pc(t.mask), 0),
      hardest = h.ends.slice(0, i).reduce((m, x) => (TT.harderMethod(x.tech, m) ? x.tech : m), e.tech),
      nudge = {
        nudge: true,
        text: n === 1 ? tr("The blue cells show that a mark can go.") : tr("The blue cells show that {n} marks can go.", { n }),
        pattern: e.from,
        target: [],
        cand: {},
        strike: {},
      };
    return { light: 1, marks: gone, n, cell: null, v: 0, hardest, hardestLevel: TECH_LEVEL[hardest], views: [nudge, ...h.views.slice(1, e.k + 1)] };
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
  function availLevel(S0, maxL = TT.last()) {
    const cnt = (S) => new Set(singles(S).map((x) => x.cell)).size;
    let n = cnt(S0);
    if (n) return { level: SINGLES, n };
    for (const L of LADDER) {
      if (TT.harder(L, maxL)) break;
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
  // Does (cell, v) follow inside a try (trytask.js), with the techniques up to maxL? The try may be failing: so one step at a
  // time, and past a contradiction, which whoever follows it has not seen yet. Then also with the numbers in between left
  // out: whoever sees two steps ahead is not wrong.
  function followsFrom(S0, cell, v, maxL) {
    const gone = (S) => !(S.cand[cell] & (1 << v));
    let S = clone(S0);
    if (singleHolds(S, cell, v)) return true;
    for (let more = true; more && !gone(S); ) {
      more = false;
      for (const L of LADDER) {
        if (more || TT.harder(L, maxL)) break; // from the easiest again
        for (const a of levelApps(S, L))
          if (apply(S, a)) {
            more = true;
            if (singleHolds(S, cell, v)) return true;
          }
      }
    }
    S = clone(S0);
    while (!gone(S)) {
      const x = singles(S)[0];
      if (x) place(S, x.cell, x.v);
      else if (S.broken || !sweepTo(S, SIMPLE_IN)) break;
      if (S.val[cell] === v || singleHolds(S, cell, v)) return true;
    }
    return false;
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
  // Training one method (the nook): is it what the next step needs? No number at the method's unit without it, one with it
  function nextNeeds(known, m) {
    const S0 = fromKnown(known),
      u = TT.unitOf(m);
    return !S0.broken && availLevel(S0, u).level === u && without(m, () => availLevel(S0, u).level) === TT.GUESS;
  }
  // ... and did this number need it: seen at the method's unit, but not without the method
  function moveNeeds(known, cell, v, m) {
    const S0 = fromKnown(known),
      u = TT.unitOf(m);
    return !S0.broken && directLevel(S0, cell, v, u) === u && without(m, () => directLevel(S0, cell, v, u)) === TT.GUESS;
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
          // the what-if that gives this number on its own, or one elsewhere followed by a few singles, whichever is shorter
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
            tech[singleTech(x.kind)]++;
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
    hintStep,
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
    nextNeeds,
    moveNeeds,
    // for the tries in training (trytask.js): the houses, whether two cells see each other, a technique's places on the
    // board, and the numbers the simple moves give once the options k (cell * 16 + number) are gone
    houses: RC,
    peer,
    follows: (known, cell, v, maxL) => followsFrom(fromKnown(known), cell, v, maxL),
    appsAt: (known, L) => levelApps(fromKnown(known), L),
    viewsOf: (known, a) => appViews(a, fromKnown(known)), // one of them, in pictures as in a hint
    pathViews: (known, tech, ways, lost, clash) => pathViews(fromKnown(known), tech, ways, lost, clash).map(withFocus),
    easyAfter: (known, keys) => {
      const S = fromKnown(known);
      for (const k of keys) elim(S, k >> 4, 1 << (k & 15));
      while (!S.broken) {
        const l = singles(S);
        if (l.length) return l.map((x) => x.cell * 16 + x.v);
        if (!sweepTo(S, SIMPLE_IN)) break;
      }
      return [];
    },
    houseOf: (r) => theHouse(MODEL, r),
    options: (known, cell) => bitsOf(fromKnown(known).cand[cell]),
    tryMax: TRY_MAX,
    simpleIn: SIMPLE_IN,
  };
}
