// Engine: geometry, regions, backtracking solver, the difficulty rater (the tutor's ladder) and generator.
// Calling engineFactory() returns the API, and it is also put in self.SuguruEngine.

function engineFactory() {
  "use strict";
  const MAX_VALUE = 6; // the largest supported region size
  // Weighted distribution of the wanted region sizes for each max size
  const TARGET_SIZES = {
    4: [2, 3, 3, 4, 4, 4, 4],
    5: [2, 3, 3, 4, 4, 4, 5, 5, 5, 5],
    6: [2, 3, 3, 4, 4, 5, 5, 5, 6, 6, 6],
  };
  // the methods (technique numbers), each with its unit and weight, from the technique table (texts: TT.label, TT.desc)
  const LIMIT = { limit: true };

  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function popcount(x) {
    let c = 0;
    while (x) {
      x &= x - 1;
      c++;
    }
    return c;
  }
  function ctz(x) {
    return 31 - Math.clz32(x & -x);
  }

  function makeGeometry(rows, cols) {
    const n = rows * cols,
      ortho = [],
      king = [];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const o = [],
          k = [];
        for (let dr = -1; dr <= 1; dr++)
          for (let dc = -1; dc <= 1; dc++) {
            if (!dr && !dc) continue;
            const rr = r + dr,
              cc = c + dc;
            if (rr < 0 || rr >= rows || cc < 0 || cc >= cols) continue;
            k.push(rr * cols + cc);
            if (!dr || !dc) o.push(rr * cols + cc);
          }
        ortho.push(o);
        king.push(k);
      }
    return { rows, cols, n, ortho, king };
  }

  function buildRegions(n, region) {
    const nr = Math.max(...region) + 1;
    const cells = Array.from({ length: nr }, () => []);
    for (let c = 0; c < n; c++) cells[region[c]].push(c);
    return cells;
  }

  // ------------------------------------------------------------- Regions
  function createRegionMaker(G, rand, maxRegion) {
    const SIZES = TARGET_SIZES[maxRegion] || TARGET_SIZES[5];
    const { rows, cols, n, ortho } = G;
    const rint = (k) => Math.floor(rand() * k);
    function shuffled() {
      const a = Array.from({ length: n }, (_, i) => i);
      for (let i = n - 1; i > 0; i--) {
        const j = rint(i + 1);
        const t = a[i];
        a[i] = a[j];
        a[j] = t;
      }
      return a;
    }
    function grow(reg, nextId) {
      for (const start of shuffled()) {
        if (reg[start] !== -1) continue;
        const target = SIZES[rint(SIZES.length)];
        const cells = [start];
        reg[start] = nextId;
        while (cells.length < target) {
          const frontier = [];
          for (const c of cells) for (const nb of ortho[c]) if (reg[nb] === -1) frontier.push(nb);
          if (!frontier.length) break;
          const pick = frontier[rint(frontier.length)];
          reg[pick] = nextId;
          cells.push(pick);
        }
        nextId++;
      }
      return nextId;
    }
    function sizes(reg, numIds) {
      const s = new Int32Array(numIds);
      for (const r of reg) s[r]++;
      return s;
    }
    function mergeSingletons(reg, numIds) {
      let changed = true;
      while (changed) {
        changed = false;
        const size = sizes(reg, numIds);
        for (const c of shuffled()) {
          if (size[reg[c]] !== 1) continue;
          let best = -1;
          for (const nb of ortho[c]) {
            const r = reg[nb];
            if (r !== reg[c] && size[r] < maxRegion && (best === -1 || size[r] < size[best])) best = r;
          }
          if (best !== -1) {
            size[reg[c]]--;
            reg[c] = best;
            size[best]++;
            changed = true;
          }
        }
      }
    }
    function windowSolvable(reg, size, r0, c0, h, w) {
      const cells = [];
      for (let i = 0; i < h * w; i++) cells.push((r0 + Math.floor(i / w)) * cols + c0 + (i % w));
      const vals = new Int32Array(cells.length);
      const rec = (i) => {
        if (i === cells.length) return true;
        const c = cells[i];
        for (let v = 1; v <= size[reg[c]]; v++) {
          let ok = true;
          for (let j = 0; j < i && ok; j++) {
            if (vals[j] !== v) continue;
            const o = cells[j];
            const touching = Math.abs(Math.floor(o / cols) - Math.floor(c / cols)) <= 1 && Math.abs((o % cols) - (c % cols)) <= 1;
            if (touching || reg[o] === reg[c]) ok = false;
          }
          if (ok) {
            vals[i] = v;
            if (rec(i + 1)) return true;
          }
        }
        vals[i] = 0;
        return false;
      };
      return rec(0);
    }
    function relabel(reg) {
      const map = new Map(),
        out = [];
      for (let c = 0; c < n; c++) {
        if (!map.has(reg[c])) map.set(reg[c], map.size);
        out.push(map.get(reg[c]));
      }
      return out;
    }
    // Make a partition and repair it locally: 2x2 blocks (Hall) and 3x3 windows solved in isolation.
    function generate() {
      const reg = new Int32Array(n).fill(-1);
      let nextId = grow(reg, 0);
      for (let iter = 0; iter < 10000; iter++) {
        mergeSingletons(reg, nextId);
        const dissolve = new Set();
        const size = sizes(reg, nextId);
        for (let r = 0; r + 1 < rows; r++)
          for (let c = 0; c + 1 < cols; c++) {
            const cs = [r * cols + c, r * cols + c + 1, (r + 1) * cols + c, (r + 1) * cols + c + 1];
            const s = cs.map((x) => size[reg[x]]).sort((a, b) => a - b);
            if (s.some((v, k) => v < k + 1)) cs.forEach((x) => dissolve.add(reg[x]));
          }
        if (!dissolve.size) {
          for (let r = 0; r < rows; r++)
            for (let c = 0; c < cols; c++) {
              const h = Math.min(3, rows - r),
                w = Math.min(3, cols - c);
              if (h < 2 || w < 2) continue;
              if (!windowSolvable(reg, size, r, c, h, w))
                for (let dr = 0; dr < h; dr++) for (let dc = 0; dc < w; dc++) dissolve.add(reg[(r + dr) * cols + c + dc]);
            }
        }
        if (!dissolve.size) return relabel(reg);
        for (let c = 0; c < n; c++) if (dissolve.has(reg[c])) reg[c] = -1;
        nextId = grow(reg, nextId);
      }
      return relabel(reg);
    }
    return { generate, shuffled };
  }

  // ------------------------------------------------------------- Backtracking solver (filling + uniqueness)
  function createSolver(G, region) {
    const { n, king } = G;
    const regionCells = buildRegions(n, region);
    const regionSize = new Int32Array(n),
      peers = [];
    for (let c = 0; c < n; c++) {
      regionSize[c] = regionCells[region[c]].length;
      const s = new Set(king[c]);
      for (const k of regionCells[region[c]]) if (k !== c) s.add(k);
      peers.push([...s]);
    }
    let nodes = 0,
      nodeLimit = 0,
      order = null,
      first = null;
    function place(dom, val, c, v) {
      const bit = 1 << v;
      if (!(dom[c] & bit)) return false;
      val[c] = v;
      dom[c] = bit;
      for (const p of peers[c])
        if (dom[p] & bit) {
          dom[p] &= ~bit;
          if (!dom[p]) return false;
        }
      return true;
    }
    function propagate(dom, val) {
      let changed = true;
      while (changed) {
        changed = false;
        for (let c = 0; c < n; c++) {
          if (val[c]) continue;
          const d = dom[c];
          if (!d) return false;
          if (!(d & (d - 1))) {
            if (!place(dom, val, c, ctz(d))) return false;
            changed = true;
          }
        }
        for (const cells of regionCells) {
          for (let v = 1; v <= cells.length; v++) {
            const bit = 1 << v;
            let count = 0,
              where = -1,
              placed = false;
            for (const c of cells) {
              if (val[c] === v) {
                placed = true;
                break;
              }
              if (!val[c] && dom[c] & bit) {
                count++;
                where = c;
              }
            }
            if (placed) continue;
            if (!count) return false;
            if (count === 1) {
              if (!place(dom, val, where, v)) return false;
              changed = true;
            }
          }
        }
      }
      return true;
    }
    function search(dom, val, limit) {
      if (++nodes > nodeLimit) throw LIMIT;
      if (!propagate(dom, val)) return 0;
      let best = -1,
        bestCount = 99;
      for (let c = 0; c < n; c++)
        if (!val[c]) {
          const k = popcount(dom[c]);
          if (k < bestCount) {
            best = c;
            bestCount = k;
          }
        }
      if (best === -1) {
        if (!first) first = Array.from(val);
        return 1;
      }
      const values = [];
      for (let v = 1; v <= MAX_VALUE; v++) if (dom[best] & (1 << v)) values.push(v);
      if (order)
        for (let i = values.length - 1; i > 0; i--) {
          const j = Math.floor(order() * (i + 1));
          [values[i], values[j]] = [values[j], values[i]];
        }
      let total = 0;
      for (const v of values) {
        const d2 = dom.slice(),
          v2 = val.slice();
        if (place(d2, v2, best, v)) {
          total += search(d2, v2, limit - total);
          if (total >= limit) return total;
        }
      }
      return total;
    }
    function count(givens, limit, nl, rnd) {
      nodes = 0;
      nodeLimit = nl;
      order = rnd || null;
      first = null;
      const dom = new Int32Array(n),
        val = new Int32Array(n);
      for (let c = 0; c < n; c++) dom[c] = (1 << (regionSize[c] + 1)) - 2;
      for (let c = 0; c < n; c++) if (givens[c] && !place(dom, val, c, givens[c])) return 0;
      try {
        return search(dom, val, limit);
      } catch (e) {
        if (e === LIMIT) return -1;
        throw e;
      }
    }
    return {
      count,
      randomSolution(rnd, limit) {
        return count(new Int32Array(n), 1, limit, rnd) === 1 ? first : null;
      },
      uniqueSolution(givens) {
        const k = count(givens, 2, 2000000, null);
        return { count: k, solution: k === 1 ? first : null };
      },
    };
  }

  // ------------------------------------------------------------- Difficulty rating: the tutor's ladder (tutor.js), as in Sudoku.
  // The generator asks it whether a board can be solved with the techniques up to a target, and which is the hardest it needs.
  // A puzzle's shown technique comes from its cheapest route instead (grade.tech, see techOf in grade.js).
  function createRater(G, region) {
    const tu = createTutor(G, region);
    return {
      rate(givens, maxL = TT.last()) {
        const r = tu.rate(givens, maxL);
        // uses: moves per technique, so "About this puzzle" can show which techniques the puzzle uses
        return { level: r.solved ? r.level : TT.GUESS, score: 0, solved: r.solved, uses: r.tech, perLevel: r.uses };
      },
    };
  }

  // ------------------------------------------------------------- Generation towards a target level
  function generate(rows, cols, target, seed, budgetMs, onProgress, maxRegion = 5) {
    const t0 = Date.now();
    const G = makeGeometry(rows, cols);
    const rand = mulberry32(seed >>> 0);
    const maker = createRegionMaker(G, rand, maxRegion);
    let best = null,
      bestDist = Infinity,
      tries = 0;
    while (true) {
      let region, solver, solution;
      do {
        region = maker.generate();
        solver = createSolver(G, region);
        solution = solver.randomSolution(rand, 5000);
      } while (!solution);
      const rater = createRater(G, region);
      for (let o = 0; o < 4; o++) {
        tries++;
        const givens = solution.slice();
        for (const c of maker.shuffled()) {
          const saved = givens[c];
          givens[c] = 0;
          if (!rater.rate(givens, target).solved) givens[c] = saved;
        }
        const rating = rater.rate(givens, TT.last());
        const dist = Math.abs(TT.rank(rating.level) - TT.rank(target)); // steps apart in the table's order
        if (dist < bestDist) {
          bestDist = dist;
          best = { rows, cols, region, solution, givens, rating, target, seed, tries, maxRegion };
        }
        if (dist === 0 || Date.now() - t0 > budgetMs) return best;
      }
      if (onProgress) onProgress(tries, best ? best.rating.level : 0);
    }
  }

  const api = { makeGeometry, createRater, createSolver, generate };
  if (typeof self !== "undefined") self.SuguruEngine = api;
  return api;
}
