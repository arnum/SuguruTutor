// Training boards: finding a position where one technique is the next step (train.js). Runs in the background worker
// (js/worker.js), and in the page if the worker cannot start. No DOM here. Also the tasks of the first steps (findTry) and
// the campaign's example board.

// The board of a training position: the position as givens, startAt, and its grade, so it loads as any puzzle
function trainBoardAt(SE, p, known, U) {
  const q = Object.assign({}, p, { givens: known.slice(), code: null, startAt: U });
  const st = solveProfile(createTutor(SE.makeGeometry(p.rows, p.cols), p.region), q.givens);
  q.grade = st ? gradeFromSteps(st) : null;
  return q;
}
// A what-if, a chain or both ways short enough to train on (the hints' limit): the number itself is ready after it, and
// the hint shows it number by number instead of leaving it to you
const shortStep = (h) => !h.views.some((v) => v.tryIt);

// d = { L (a training target, TT.targets: a unit, or one method's id), spec: { size: [rows, cols], maxRegion, empty: [lo, hi] }, seed, budget (ms) }
// Generates puzzles that need technique L and walks their easiest route with the tutor, as startAtTechnique (grade.js)
// does. A position fits when the route's next number needs L. Among the fitting positions one inside the wanted range of
// empty cells (the share of cells still empty: the haystack) is picked at random, otherwise the nearest. A what-if too long
// to follow does not fit (14 Dec. 2026): as a next step it was too long on most boards (with singles: 17 of 24 in
// Suguru, 21 of 24 in Sudoku). If none turns up within the budget, a board will do where a short one is a step you can do
// and leads to a number, if not the easiest (findTry).
function findTrain(SE, d) {
  const t0 = Date.now(),
    [rows, cols] = d.spec.size,
    total = rows * cols,
    [lo, hi] = d.spec.empty,
    geo = SE.makeGeometry(rows, cols),
    U = TT.targetUnit(d.L),
    M = TT.targetMethod(d.L);
  let seed = d.seed >>> 0,
    rnd = seed || 1,
    best = null,
    bestDist = Infinity;
  const rand = () => ((rnd = (rnd * 1103515245 + 12345) >>> 0) % 100000) / 100000;
  const board = (p, known) => trainBoardAt(SE, p, known, U);
  // one method (the nook) is in fewer of its unit's puzzles, and they are quick to make: then only the time is the limit
  for (let round = 0; round < (M < 0 ? 60 : 5000); round++) {
    const p = SE.generate(rows, cols, TT.max(TT.SINGLES, U), seed++, 1500, null, d.spec.maxRegion || 5);
    if (p) {
      const tu = createTutor(geo, p.region),
        known = Array.from(p.givens),
        inRange = [];
      for (let guard = 0; guard < total; guard++) {
        const h = tu.easiest(known);
        if (!h) break;
        if (h.hardestLevel === U && shortStep(h) && (M < 0 || tu.nextNeeds(known, M))) {
          const empty = known.filter((v) => !v).length / total,
            dist = empty < lo ? lo - empty : empty > hi ? empty - hi : 0;
          if (dist === 0) inRange.push(known.slice());
          else if (dist < bestDist) (bestDist = dist), (best = { p, known: known.slice() });
        }
        known[h.cell] = h.v;
      }
      if (inRange.length) return board(p, inRange[Math.floor(rand() * inRange.length)]);
    }
    if ((best || TT.tries(U)) && Date.now() - t0 > d.budget) break;
    if (Date.now() - t0 > 3 * d.budget) break;
  }
  return best ? board(best.p, best.known) : TT.tries(U) ? findTry(SE, Object.assign({}, d, { part: "find", budget: 3000 })) : null;
}

// The first two steps of the what-ifs, the chains and both ways (train.js): a board and a task on it (trytask.js), where
// L is a step you can do, not necessarily the easiest one. d as above, with part: "follow" (the tries are given: shorter)
// or "choose" (one is yours to find: a cell with few numbers to choose from); "find" is the board alone, without its task,
// for the steps after them (findTrain). Of the tasks found, one that gives a number
// and that nothing easier would do; otherwise the best there is. The task is in the board: task.
// How well a task (t) suits: it gives a number, nothing easier would do, few enough numbers stand; to choose from, few
// starts, and else a short way; a way with a step in it; and the technique is the board's next one anyway
function tryScore(t, { choose, find, fail, starts, len, room, next }) {
  return (t.gives ? 4 : 0) + (t.plain ? 0 : 3) + (room ? 2 : 0) + (choose ? (starts <= (fail ? 3 : 1) ? 3 : 0) : find || len <= 4 ? 1 : 0) + (len >= 2 || !fail ? 2 : 0) + (next ? 1 : 0);
}
function findTry(SE, d) {
  const t0 = Date.now(),
    [rows, cols] = d.spec.size,
    [lo, hi] = d.spec.empty,
    geo = SE.makeGeometry(rows, cols),
    choose = d.part === "choose",
    fail = TT.tries(d.L) === 1,
    // a what-if can be done in most puzzles with a chain, and those are five times as fast to make as puzzles that need one
    from = TT.family(d.L) === "whatif" ? TT.first("chain") : d.L;
  let seed = d.seed >>> 0,
    rnd = seed || 1,
    best = null;
  const rand = () => ((rnd = (rnd * 1103515245 + 12345) >>> 0) % 100000) / 100000;
  for (let round = 0; round < 60 && (!best || Date.now() - t0 < d.budget); round++) {
    const p = SE.generate(rows, cols, from, seed++, 1500, null, d.spec.maxRegion || 5);
    if (!p) {
      if (Date.now() - t0 > 3 * d.budget) break;
      continue;
    }
    const tu = createTutor(geo, p.region),
      known = Array.from(p.givens);
    for (let guard = 0; guard < known.length; guard++) {
      const h = tu.easiest(known);
      if (!h) break;
      const empty = known.filter((v) => !v).length / known.length;
      if (TT.beyond(h.hardestLevel) && empty <= hi)
        for (const t of tryTasks(tu, known, d.L)) {
          const len = Math.max(...t.ways.map((w) => w.path.length)),
            // what there is to choose from: the cell's numbers, or the others the first start has
            starts = fail ? tu.options(known, t.ways[0].c).length : tryOthers(tu, known, t.ways[0].c, t.ways[0].v).length;
          const score = tryScore(t, { choose, find: d.part === "find", fail, starts, len, room: empty >= lo, next: h.hardestLevel === d.L }) + rand();
          if (!best || score > best.score) best = { p, known: known.slice(), task: t, score };
        }
      known[h.cell] = h.v;
    }
    if (best && best.score >= (choose ? 14 : 12)) break; // nothing left to wish for
    if (Date.now() - t0 > 3 * d.budget) break;
  }
  if (!best) return null;
  const q = trainBoardAt(SE, best.p, best.known, d.L),
    { L, ways, lost } = best.task;
  if (d.part === "find") return q;
  q.task = { L, part: d.part, ways, lost };
  return q;
}

// ---------- the campaign's example board (campaign.js)
// d = { L, rows, cols, band, maxRegion, seed, budget }: a board where technique L is the next step, found as a training board
// is (generateGraded with startAt), and of the few found in the time the cleanest: the fewest steps to follow, then the
// smallest pattern. The board is the position itself: every number on it drawn as a given.
function findExample(SE, d) {
  const t0 = Date.now();
  let seed = d.seed >>> 0,
    best = null;
  for (let k = 0; k < 6 && (k < 1 || Date.now() - t0 < d.budget); k++) {
    const p = generateGraded(SE, {
      rows: d.rows,
      cols: d.cols,
      level: d.band,
      must: d.L,
      startAt: d.L,
      seed: seed++,
      budget: Math.min(4000, d.budget),
      lo: 0,
      hi: 9,
      nuance: "alle",
      kind: "alle",
      maxRegion: d.maxRegion || 5,
      np: false,
    });
    if (!p || !p.startAt) continue;
    const region = Array.from(p.region),
      givens = Array.from(p.givens);
    const h = createTutor(SE.makeGeometry(d.rows, d.cols), region).easiest(givens);
    if (!h || h.hardestLevel !== d.L) continue;
    const score = h.support.reduce((s, x) => s + 1 + x.chain, 0) + 0.1 * ((h.vis && h.vis.size) || 0);
    if (!best || score < best.score) best = { L: d.L, rows: d.rows, cols: d.cols, region, givens, score };
  }
  return best;
}
