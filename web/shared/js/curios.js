"use strict";
// The Curiosities tab's numbers (16 Dec. 2026): fun facts and charts from all your games, drawn by curiosui.js. Pure: it
// gets the games (sorted by end) and two of the app's rules, o.fam (a technique's family on the strips, analysis.js
// famOf) and o.band (a game's grade band, core.js gBand), and returns plain numbers. The games' steps come from the
// statistics (statmodel.js smSteps: the moves, the step log, else the per-move summary); the cells and numbers placed,
// the clock of each placement, where your next number lies, what made it quick and what became of your wrong numbers,
// only from games that keep their moves.

const CU = {
  QUICK: 3, // seconds: an easy number this quick counts toward the run of quick easy numbers
  MIN_CELL: 12, // easy numbers on a cell before the board's heat shows it
  MIN_DIGIT: 20, // easy numbers of a digit before it gets a bar
  MIN_WEEK: 30, // easy numbers on a size in a week before the week gets a point
  MIN_FOCUS: 5, // games in a part of the week before its Focus is shown
  MIN_LEVEL: 30, // easy numbers at a level of a factor (what makes a number quick) before it is shown
  MIN_QUICK: 500, // easy numbers before what makes a number quick is shown
  AFTER: 8, // after a stumble: this many numbers after it
  MIN_AFTER: 20, // easy numbers at a place after a stumble before it gets a point
  KNOCK: 5, // a wrong number's knock-on: the moves just after it
  PARTS: [5, 11, 17, 22], // the parts of the day start at these hours (as the Focus tab's): morning, afternoon, evening, night
  EDGES: [0, 0.5, 1, 2, 4, 8, 15, 30, 60, 120, 240, 480], // seconds: where the bins of the two speeds start (about doubling)
};
const cuMedian = (a) => {
  if (!a.length) return null;
  const s = a.slice().sort((x, y) => x - y),
    k = s.length >> 1;
  return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2;
};
const cuOrdinary = (g) => !g.camp && !g.trial && !g.train; // a whole puzzle of your own choice (not a board of a mode's)
const cuClean = (g) => g.solved !== false && !g.hints && !g.revealed;
const cuSize = (g) => g.cols + "×" + g.rows;
const cuPart = (h) => (h >= CU.PARTS[0] && h < CU.PARTS[1] ? 0 : h >= CU.PARTS[1] && h < CU.PARTS[2] ? 1 : h >= CU.PARTS[2] && h < CU.PARTS[3] ? 2 : 3);
const cuDay = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
// A game's placements with the cell, the number and the clock where the game keeps its moves (in step order: the same
// marking and the same moves as smStepLog), else the steps alone. With the moves also its wrong numbers (slips): how
// long each stayed on the board (seconds), and how many of the moves just after one, in other cells, were wrong too
// (knock: wrong, moves) against the rest (base).
function cuPlaced(g) {
  const steps = smSteps(g);
  if (g.moves && g.moves.some((m) => m.cls)) {
    const all = markErrors(g.moves.map((m) => Object.assign({}, m))),
      mv = all.filter((m) => m.cls !== "wrong");
    if (mv.length === steps.length) steps.forEach((s, i) => Object.assign(s, { c: mv[i].c, v: mv[i].v, at: mv[i].t, head: mv[i].cls === "ahead" ? mv[i].placed || 1 : 0 }));
    const sl = { lives: [], knock: [0, 0], base: [0, 0] };
    let since = Infinity,
      cell = -1;
    all.forEach((m) => {
      const w = m.cls === "wrong" ? 1 : 0;
      if (w && m.fixT != null && m.t != null) sl.lives.push((m.fixT - m.t) / 1000);
      if (since <= CU.KNOCK) {
        if (m.c !== cell) (sl.knock[0] += w), sl.knock[1]++;
      } else (sl.base[0] += w), sl.base[1]++;
      if (w) (since = 1), (cell = m.c);
      else since++;
    });
    steps.slips = sl;
  }
  return steps;
}
// What makes an easy number quick: the log of its seconds fitted on all the factors at once (one reference level each,
// the controls as factors that are not shown), so that each factor's line is its own, the others as they were in your
// games; scaled so that your median easy number stays as it is. Factors with two levels or more, the biggest first.
function cuFit(rows, facs, controls) {
  const all = facs.concat(controls),
    lv = {};
  for (const f of all) {
    const c = {};
    rows.forEach((r) => (c[r[f]] = (c[r[f]] || 0) + 1));
    lv[f] = Object.keys(c)
      .filter((k) => c[k] >= CU.MIN_LEVEL)
      .sort((a, b) => (isNaN(a) || isNaN(b) ? a.localeCompare(b) : a - b));
  }
  const use = rows.filter((r) => all.every((f) => lv[f].includes(String(r[f]))));
  if (use.length < CU.MIN_QUICK) return null;
  const cols = [];
  all.forEach((f) => lv[f].slice(1).forEach((l) => cols.push([f, l])));
  const p = cols.length + 1,
    X = (r) => [1].concat(cols.map(([f, l]) => (String(r[f]) === l ? 1 : 0))),
    A = Array.from({ length: p }, () => new Float64Array(p + 1));
  use.forEach((r) => {
    const x = X(r),
      y = Math.log(r.own);
    for (let i = 0; i < p; i++) {
      if (!x[i]) continue;
      for (let j = 0; j < p; j++) A[i][j] += x[j];
      A[i][p] += y;
    }
  });
  for (let i = 0; i < p; i++) A[i][i] += 1e-6;
  for (let i = 0; i < p; i++) {
    let m = i;
    for (let k = i + 1; k < p; k++) if (Math.abs(A[k][i]) > Math.abs(A[m][i])) m = k;
    [A[i], A[m]] = [A[m], A[i]];
    for (let k = 0; k < p; k++) {
      if (k === i || !A[k][i]) continue;
      const q = A[k][i] / A[i][i];
      for (let j = i; j <= p; j++) A[k][j] -= q * A[i][j];
    }
  }
  const b = A.map((r, i) => r[p] / r[i]),
    beta = (f, l) => {
      const k = cols.findIndex(([g, m]) => g === f && m === String(l));
      return k < 0 ? 0 : b[k + 1];
    },
    mp = use.reduce((a, r) => a + X(r).reduce((s, x, i) => s + x * b[i], 0), 0) / use.length,
    scale = cuMedian(use.map((r) => r.own)) / Math.exp(mp);
  return facs
    .filter((f) => lv[f].length >= 2)
    .map((f) => {
      const mf = use.reduce((a, r) => a + beta(f, r[f]), 0) / use.length,
        levels = lv[f].map((l) => ({ l: +l, sec: scale * Math.exp(mp - mf + beta(f, l)), n: use.filter((r) => String(r[f]) === l).length })),
        secs = levels.map((x) => x.sec);
      return { f, levels, range: Math.max(...secs) / Math.min(...secs) };
    })
    .sort((a, b) => b.range - a.range);
}
function curios(list, o) {
  const fam = o.fam,
    band = o.band;
  const T = { games: 0, placed: 0, placedFull: 0, wrong: 0, hardFound: 0, chain: null };
  const speeds = CU.EDGES.map(() => [0, 0, 0, 0, 0, 0]), // per bin (CU.EDGES), per family 1-5
    easyT = [],
    hardT = [];
  const clock = new Array(24).fill(0),
    week = Array.from({ length: 7 }, () => Array.from({ length: 4 }, () => ({ n: 0, focus: [] })));
  const pace = {}, // size → week → easy seconds
    middle = Array.from({ length: 10 }, () => ({ easy: [], hard: [0, 0, 0, 0, 0, 0], ahead: 0 })), // hard: per family 1-5; ahead: numbers thought ahead
    heat = {}, // size → cell → easy seconds (games with moves)
    digits = {};
  // your next number, seen from the one before (games that keep their moves): where it lies (rows and columns within 3),
  // and the seconds per easy number by how far it is (cells, the larger of the two; 5 = 5 or more)
  const near = { n: 0, rel: {} };
  // what makes a number quick: each easy number with its factors (games of your own choice that keep their moves);
  // after a stumble: easy seconds in the numbers after a wrong number and after an interruption, and the wrong numbers
  const quick = [],
    after = { wrong: [], away: [] },
    lives = [],
    knock = [0, 0],
    base = [0, 0];
  const climb = [],
    fastest = {}, // size → band → { ms, end }
    beaten = [], // each time you beat your fastest solve on a size and band: { end, grade, ms, was, skill (just before) }
    skill = [], // your Skill after each game: { end, v }
    finds = [];
  let lastSkill = null;
  const R = { minute: null, quickRun: null, day: null, session: null, focus: null, perf: null };
  const perDay = {},
    perSess = {};
  const better = (k, v, at, extra) => {
    if (v != null && (!R[k] || v > R[k].v)) R[k] = Object.assign({ v, end: at }, extra);
  };
  for (const g of list) {
    if (!g.end) continue;
    T.games++;
    const end = new Date(g.end),
      start = new Date(Date.parse(g.end) - (g.ms || 0)),
      wd = (start.getDay() + 6) % 7,
      part = cuPart(start.getHours());
    clock[start.getHours()]++;
    week[wd][part].n++;
    if (g.seal && g.seal.focus != null) {
      week[wd][part].focus.push(g.seal.focus);
      better("focus", g.seal.focus, g.end, { size: cuSize(g) });
    }
    const gv = gradeFor(g); // the grade of how the game was played (grade.js)
    if (g.seal && g.seal.perf != null && g.seal.skill != null) better("perf", g.seal.perf - g.seal.skill, g.end, { size: cuSize(g), grade: gv });
    const dk = cuDay(start);
    perDay[dk] = (perDay[dk] || 0) + 1;
    if (g.seal && g.seal.sess != null) (perSess[g.seal.sess] = perSess[g.seal.sess] || []).push(g.end);
    if (cuOrdinary(g) && g.solved !== false && !g.revealed && gv != null && g.ms > 0) {
      climb.push({ x: gv, y: g.ms / 1000, size: cuSize(g), clean: cuClean(g), end: g.end });
      if (cuClean(g)) {
        const b = band(g),
          f = (fastest[cuSize(g)] = fastest[cuSize(g)] || {});
        if (f[b] && g.ms < f[b].ms) beaten.push({ end: g.end, grade: gv, size: cuSize(g), ms: g.ms, was: f[b].ms, skill: lastSkill });
        if (!f[b] || g.ms < f[b].ms) f[b] = { ms: g.ms, end: g.end };
      }
    }
    if (g.seal && g.seal.skill != null) {
      lastSkill = g.seal.skill;
      skill.push({ end: g.end, v: g.seal.skill });
    }
    const steps = cuPlaced(g),
      full = !!(g.moves || g.stepLog),
      n = steps.length,
      wk = Math.floor((smDay(Date.parse(g.end)) + 3) / 7),
      size = cuSize(g);
    T.placed += n;
    if (full) T.placedFull += n;
    let run = 0,
      times = [],
      prevC = null,
      sinceW = Infinity,
      sinceA = Infinity;
    if (steps.slips) {
      lives.push(...steps.slips.lives);
      knock[0] += steps.slips.knock[0];
      knock[1] += steps.slips.knock[1];
      base[0] += steps.slips.base[0];
      base[1] += steps.slips.base[1];
    }
    // the board as you saw it: givens and the numbers placed so far, and the cells still empty in each region
    let bd = null;
    if (cuOrdinary(g) && steps.length && steps[0].c != null)
      try {
        const d = decodePuzzle(g.code),
          size = {},
          left = {};
        d.region.forEach((r, i) => {
          size[r] = (size[r] || 0) + 1;
          if (!d.givens[i]) left[r] = (left[r] || 0) + 1;
        });
        bd = { region: d.region, size, left, filled: d.givens.map((v) => !!v) };
      } catch (e) {
        bd = null;
      }
    steps.forEach((s, i) => {
      if (full) T.wrong += s.wrong || 0;
      sinceW++;
      sinceA++;
      if (s.wrong) sinceW = 1;
      if (s.at != null) times.push(s.at);
      const easy = !smHard(s.U) && s.U !== TT.GUESS,
        ok = s.i > 0 && !s.away && !s.marked && s.own > 0;
      if (ok) {
        let k = CU.EDGES.length - 1;
        while (k > 0 && s.own < CU.EDGES[k]) k--;
        speeds[k][fam(s.U) || 1]++;
        (easy ? easyT : hardT).push(s.own);
      }
      if (ok && easy) {
        ((pace[size] = pace[size] || {})[wk] = pace[size][wk] || []).push(s.own);
        middle[Math.min(9, Math.floor((10 * i) / Math.max(1, n)))].easy.push(s.own);
        if (s.c != null) ((heat[size] = heat[size] || { rows: g.rows, cols: g.cols, cells: {} }).cells[s.c] = heat[size].cells[s.c] || []).push(s.own);
        if (s.v) (digits[s.v] = digits[s.v] || []).push(s.own);
        if (sinceW <= CU.AFTER) (after.wrong[sinceW] = after.wrong[sinceW] || []).push(s.own);
        if (sinceA <= CU.AFTER) (after.away[sinceA] = after.away[sinceA] || []).push(s.own);
      }
      if (s.away) sinceA = 0;
      if (s.c != null) {
        if (prevC != null) {
          const dr = Math.floor(s.c / g.cols) - Math.floor(prevC / g.cols),
            dc = (s.c % g.cols) - (prevC % g.cols),
            d = Math.max(Math.abs(dr), Math.abs(dc));
          if (d) {
            near.n++;
            if (Math.abs(dr) <= 3 && Math.abs(dc) <= 3) near.rel[dr + "," + dc] = (near.rel[dr + "," + dc] || 0) + 1;
          }
          if (bd && d && ok && easy) {
            const r = Math.floor(s.c / g.cols),
              c = s.c % g.cols,
              reg = bd.region[s.c];
            let empty = 0;
            for (let y = Math.max(0, r - 1); y <= Math.min(g.rows - 1, r + 1); y++)
              for (let x = Math.max(0, c - 1); x <= Math.min(g.cols - 1, c + 1); x++) if ((y !== r || x !== c) && !bd.filled[y * g.cols + x]) empty++;
            const row = {
              own: s.own,
              dist: Math.min(5, d),
              crowd: Math.min(5, empty),
              choice: s.places >= 5 ? 5 : s.places >= 3 ? 3 : s.places || 1,
              head: Math.min(3, s.head || 0),
              part: Math.min(9, Math.floor((10 * i) / Math.max(1, n))),
              size,
            };
            if (GAME.curioRegions) Object.assign(row, { region: Math.min(6, bd.size[reg]), left: Math.min(5, bd.left[reg]) });
            if (!bd.filled[s.c]) quick.push(row);
          }
        }
        if (bd && !bd.filled[s.c]) {
          bd.filled[s.c] = true;
          bd.left[bd.region[s.c]]--;
        }
        prevC = s.c;
      }
      if (s.i > 0 && smHard(s.U)) middle[Math.min(9, Math.floor((10 * i) / Math.max(1, n)))].hard[fam(s.U) || 3]++;
      if (s.i > 0 && s.ahead) middle[Math.min(9, Math.floor((10 * i) / Math.max(1, n)))].ahead++;
      // a hard step you found yourself: the board needed it, no help, not cut by an interruption
      if (full && smHard(s.N) && smHard(s.U) && !s.miss && !s.away && s.own > 0) {
        T.hardFound++;
        finds.push({ sec: s.own, L: s.U, end: g.end, size });
        if (s.len && (!T.chain || s.len > T.chain.len)) T.chain = { len: s.len, L: s.U, end: g.end };
      }
      run = easy && !s.away && s.own > 0 && s.own < CU.QUICK ? run + 1 : 0;
      better("quickRun", run || null, g.end, { size });
    });
    // most numbers in one minute: a sliding minute over the clock of each placement (games that keep their moves)
    for (let a = 0, b = 0; b < times.length; b++) {
      while (times[b] - times[a] > 60000) a++;
      better("minute", b - a + 1, g.end, { size });
    }
  }
  for (const [d, k] of Object.entries(perDay)) better("day", k, d);
  for (const ends of Object.values(perSess)) better("session", ends.length, ends[ends.length - 1]);
  // the climb: a factor per grade, from the slope of log time on the grade within each size (clean solves)
  let sxy = 0,
    sxx = 0;
  const bySize = {};
  climb.filter((p) => p.clean).forEach((p) => (bySize[p.size] = bySize[p.size] || []).push(p));
  for (const ps of Object.values(bySize)) {
    if (ps.length < 5) continue;
    const mx = ps.reduce((a, p) => a + p.x, 0) / ps.length,
      my = ps.reduce((a, p) => a + Math.log(p.y), 0) / ps.length;
    ps.forEach((p) => {
      sxy += (p.x - mx) * (Math.log(p.y) - my);
      sxx += (p.x - mx) ** 2;
    });
  }
  const climbMed = {};
  for (const [size, ps] of Object.entries(bySize)) {
    const m = {};
    ps.forEach((p) => (m[Math.round(p.x)] = m[Math.round(p.x)] || []).push(p.y));
    climbMed[size] = Object.entries(m)
      .filter(([, a]) => a.length >= 3)
      .map(([x, a]) => ({ x: +x, y: cuMedian(a), n: a.length }))
      .sort((a, b) => a.x - b.x);
  }
  // the board's heat: the most played size among the games that keep their moves, each cell against your median there
  const hs = Object.entries(heat).sort((a, b) => Object.values(b[1].cells).flat().length - Object.values(a[1].cells).flat().length)[0];
  let board = null;
  if (hs) {
    const all = cuMedian(Object.values(hs[1].cells).flat());
    board = {
      size: hs[0],
      rows: hs[1].rows,
      cols: hs[1].cols,
      median: all,
      cells: Array.from({ length: hs[1].rows * hs[1].cols }, (_, c) => {
        const a = hs[1].cells[c] || [];
        return { n: a.length, r: a.length >= CU.MIN_CELL ? cuMedian(a) / all : null };
      }),
    };
  }
  finds.sort((a, b) => b.sec - a.sec);
  const share = (k) => (near.rel[k] || 0) / Math.max(1, near.n),
    points = (l) =>
      l
        .map((a, k) => (a && a.length >= CU.MIN_AFTER ? { k, sec: cuMedian(a), n: a.length } : null))
        .filter(Boolean);
  return {
    totals: Object.assign(T, { wrongPer100: T.placedFull ? (100 * T.wrong) / T.placedFull : null }),
    speeds: { bins: speeds, easy: cuMedian(easyT), hard: cuMedian(hardT), nEasy: easyT.length, nHard: hardT.length },
    clock,
    week: week.map((r) => r.map((c) => ({ n: c.n, focus: c.focus.length >= CU.MIN_FOCUS ? cuMedian(c.focus) : null }))),
    pace: Object.fromEntries(
      Object.entries(pace)
        .map(([size, w]) => [
          size,
          Object.entries(w)
            .filter(([, a]) => a.length >= CU.MIN_WEEK)
            .map(([k, a]) => ({ t: (+k * 7 - 3) * 864e5, sec: cuMedian(a), n: a.length }))
            .sort((a, b) => a.t - b.t),
        ])
        .filter(([, l]) => l.length >= 2),
    ),
    middle: middle.map((m) => ({ easy: m.easy.length >= 20 ? cuMedian(m.easy) : null, hard: m.hard, ahead: m.ahead })),
    board,
    digits: Object.entries(digits)
      .filter(([, a]) => a.length >= CU.MIN_DIGIT)
      .map(([v, a]) => ({ v: +v, sec: cuMedian(a), n: a.length }))
      .sort((a, b) => a.v - b.v),
    climb: { points: climb, medians: climbMed, perGrade: sxx > 0 ? Math.exp(sxy / sxx) : null },
    fastest,
    beaten: {
      list: beaten,
      skill,
      below: beaten.filter((x) => x.skill != null).length ? beaten.filter((x) => x.skill != null && x.grade < x.skill).length / beaten.filter((x) => x.skill != null).length : null,
    },
    records: Object.assign(R, {
      quickest: finds.length ? finds.reduce((a, f) => (f.sec < a.sec ? f : a)) : null,
      longest: finds[0] || null,
    }),
    patience: finds.slice(0, 5),
    next: near.n
      ? {
          n: near.n,
          share: Array.from({ length: 7 }, (_, r) => Array.from({ length: 7 }, (_, c) => share(r - 3 + "," + (c - 3)))),
          straight: ["-1,0", "1,0", "0,-1", "0,1"].reduce((a, k) => a + share(k), 0),
          diagonal: ["-1,-1", "-1,1", "1,-1", "1,1"].reduce((a, k) => a + share(k), 0),
        }
      : null,
    quick: cuFit(quick, ["dist", "crowd", "left", "region", "choice", "head"].filter((f) => quick.length && quick.every((r) => r[f] != null)), ["part", "size"]),
    stumble: {
      usual: cuMedian(easyT),
      wrong: points(after.wrong),
      away: points(after.away),
      life: cuMedian(lives),
      knock: knock[1] >= 100 ? knock[0] / knock[1] : null,
      base: base[1] ? base[0] / base[1] : null,
    },
  };
}
