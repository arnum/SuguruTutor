// Route analysis: replays the player's moves and compares each with the easiest one available at that moment.

// The what-if family is one tier when a move is compared with the easiest: which what-if is easiest is decided by
// length, not by kind (see whatIfCost in tutor.js). A tier is a place in the technique table's order (TT), so compare tiers.
const tierOf = (L) => TT.rank(TT.family(L) === "whatif" ? TT.first("whatif") : L);
// Two steps, kept apart since 22 Dec. 2026: what happened in the game (readMoves, from the log, once) and which techniques it
// took (rateMoves, which follows the weights and the solver, so an older game is rated again: main.js reanalyseOld). Before,
// rating again meant making a log from the analysis first, and what the analysis does not keep was lost: when you erased a
// wrong number, and the checks for errors.
const analyzeRoute = (SE, p, moves, typ) => rateMoves(SE, p, readMoves(p, moves), typ);

// What else went on, kept for the next number, whose search it belongs to (s: what is waiting, see readMoves):
//   pzs: stops of the clock (core.js syncClock) [[game time, ms stopped, kind], ...]; xs: pencil marks you took away, or put
//   back (minus) (autopen.js markEvent) [cell * 16 + number, time, 1 by a hint]; sps: uses of Suppose (suppose.js)
//   [{ c, v, c2, v2, t0, t, end, n }, ...]; chk: checks for errors; hint: a hint that counted, waiting for the number it was for
// true when the move is such an event, or of a kind this version does not know
function readEvent(m, s, errorsShown) {
  if (m.p) (s.pzs = s.pzs || []).push([m.t, m.p, m.k || "p"]);
  else if (m.x) (s.xs = s.xs || []).push(m.h ? [m.x, m.t, 1] : [m.x, m.t]);
  else if (m.sp) {
    const e = { c: m.c, v: m.v, t0: m.t0, t: m.t, end: m.end, n: m.n || 0 };
    if (m.c2 != null) Object.assign(e, { c2: m.c2, v2: m.v2 });
    (s.sps = s.sps || []).push(e);
  } else if (m.hint) s.hint = { L: m.hint, c: m.hc, t: m.t };
  else if (m.chk) {
    errorsShown();
    s.chk = s.chk || { n: 0, t: m.t };
    s.chk.n++;
  } else return m.c == null;
  return true;
}
// ... and handed to the number (rec) that came next
function takeEvents(rec, m, s) {
  if (s.chk) (rec.chk = s.chk.n), (rec.chkT = s.chk.t);
  if (s.pzs) rec.pzs = s.pzs;
  if (s.xs) rec.xs = s.xs;
  // a Suppose during the search: the number kept from it is marked sup; one found after it was not an ordinary search
  // (supd: its time holds the Suppose)
  if (s.sps) {
    rec.sps = s.sps;
    if (!m.s) rec.supd = 1;
  }
  s.chk = s.pzs = s.xs = s.sps = null;
}
// What happened: each number you placed, with its time, the board before it, and what else went on since the last one
function readMoves(p, moves) {
  const n = p.givens.length,
    ent = new Array(n).fill(0),
    out = [];
  const onBoard = new Map(); // wrong numbers standing on the board right now: cell -> index in out
  const shown = new Array(n).fill(0); // correct numbers, as the stored moves show (without the eraser)
  const since = { pzs: null, xs: null, sps: null, chk: null, hint: null }; // what went on since the last number (readEvent)
  const errorsShown = () => onBoard.forEach((idx) => (out[idx].shown = 1));
  let lastT = 0;
  // a number of yours, a hint's or one kept from a Suppose
  const placed = (m, dt) => {
    const rec = { c: m.c, v: m.v, t: m.t, dt },
      right = m.v === p.solution[m.c];
    // The board exactly as it stood just before the move (your numbers, wrong ones too; 0 = empty). Used to draw it.
    rec.b = ent.map((x) => x || 0).join("");
    takeEvents(rec, m, since);
    // Correct numbers that were erased again: the stored moves show them, but they were not on the board
    const er = [];
    for (let i = 0; i < n; i++) if (shown[i] && ent[i] !== shown[i] && i !== m.c) er.push(i);
    if (er.length) rec.er = er;
    tagError(rec, onBoard, out);
    // the number a counted hint was for (or the next one, if the hint named no cell): got past with help
    if (since.hint && right && (since.hint.c == null || since.hint.c === m.c)) {
      rec.hint = since.hint.L;
      rec.hintT = since.hint.t;
      since.hint = null;
    }
    if (!right) rec.cls = "wrong";
    else if (m.h) rec.cls = "hint";
    else if (m.s) (rec.cls = "hint"), (rec.sup = 1); // kept from a Suppose: not rated, as a hint is not, but your own (hintPlaced tells them apart)
    settleError(rec);
    if (rec.cls === "wrong") onBoard.set(m.c, out.length);
    else shown[m.c] = m.v;
    out.push(rec);
  };
  // Undo brought a wrong number back: the same error stands again, until it goes for good
  const backAgain = (m) => {
    const idx = out.findLastIndex((x) => x.c === m.c && x.v === m.v);
    if (idx < 0) return;
    delete out[idx].fixT;
    onBoard.set(m.c, idx);
  };
  for (const m of moves) {
    if (readEvent(m, since, errorsShown)) continue;
    const dt = Math.max(0, m.t - lastT);
    lastT = m.t;
    // If a cell with a wrong number is changed (overwritten, erased or undone), the error is corrected
    if (onBoard.has(m.c)) {
      out[onBoard.get(m.c)].fixT = m.t;
      onBoard.delete(m.c);
    }
    if (m.v && !m.u) placed(m, dt);
    else if (m.v && m.v !== p.solution[m.c]) backAgain(m);
    ent[m.c] = m.v;
  }
  return out;
}

// Which techniques it took: each right number against the position just before it. Only these fields, and the class (easy,
// ahead, harder or guess; a wrong number and a hint keep theirs); all the rest is what happened, and stays as it is.
// typ (optional): your typical seconds per level, to tell which route a long move most likely took
const RATED = ["avail", "nAvail", "direct", "len", "ahead", "depth", "placed", "via", "aheadSlow", "early", "best"];
function rateMoves(SE, p, moves, typ) {
  const tu = createTutor(SE.makeGeometry(p.rows, p.cols), p.region),
    placed = p.givens.slice(),
    pre = [];
  const out = moves.map((m) => {
    const o = Object.assign({}, m);
    for (const k of RATED) delete o[k];
    return o;
  });
  markErrors(out); // the errors and slips first: a slip's time belongs to the next number
  out.forEach((rec, i) => {
    if (rec.cls === "wrong") return;
    // the right numbers on the board: kept with the move (b), else (games from before it was) the ones placed until then
    const known = rec.b ? p.givens.map((g, c) => g || (+rec.b[c] === p.solution[c] ? p.solution[c] : 0)) : placed.slice();
    known[rec.c] = 0;
    placed[rec.c] = rec.v;
    const r = tu.routeMove(known, rec.c, rec.v);
    if (!r) return void (rec.cls = "wrong");
    pre[i] = known;
    rec.avail = r.avail;
    rec.nAvail = r.nAvail;
    rec.direct = r.direct;
    if (r.len) rec.len = r.len;
    if (r.ahead) {
      rec.ahead = r.ahead.level;
      rec.depth = r.ahead.depth;
      rec.placed = r.ahead.placed;
      rec.via = r.ahead.via.slice(0, 4);
    }
    // a hint's number is rated like any other (so the technique it needed, avail, is known), but stays a hint
    if (rec.cls !== "hint")
      rec.cls =
        tierOf(r.direct) <= tierOf(r.avail) || r.cheapest
          ? "easy"
          : r.ahead && tierOf(r.ahead.level) <= tierOf(r.avail)
            ? "ahead"
            : r.direct === TT.GUESS && !r.ahead
              ? "guess"
              : "harder";
  });
  // Two corrections, now that the whole game is known:
  // - A move that could be reached by easier numbers in your head (ahead), but took far longer than that route usually
  //   takes you and is closer to your time for its direct technique, was most likely seen directly (as players report).
  //   Its time counts for the direct technique (aheadSlow); the route in your head stays for the explanation.
  // - A harder move is not harder than needed if solving on the easiest way would need a technique at least as hard before
  //   that cell is filled: it was needed anyway, only done early. It counts as one of the easiest, with its time for its
  //   own technique (early).
  const easyT = out.filter((m) => m.cls === "easy" && m.avail === TT.SINGLES && m.dt > 0).map((m) => m.dt).sort((a, b) => a - b);
  const easyMed = easyT.length ? easyT[Math.floor(easyT.length / 2)] / 1000 : 4;
  const typAt = (L) => (typ && typ[L]) || (L === TT.SINGLES ? easyMed : null);
  const slowAhead = (m) => {
    if (!m.ahead || !TT.harder(m.direct, m.ahead) || !(m.dt > 0)) return false;
    const sec = m.dt / 1000,
      tA = typAt(m.ahead),
      tD = typAt(m.direct);
    if (!tA || sec <= Math.max(20, 3 * tA)) return false;
    return !tD || Math.abs(Math.log(sec / tD)) < Math.abs(Math.log(sec / tA));
  };
  out.forEach((m, i) => {
    if ((m.cls === "ahead" || m.cls === "harder") && slowAhead(m)) {
      m.aheadSlow = 1;
      if (m.cls === "ahead") m.cls = m.direct === TT.GUESS ? "guess" : "harder";
    }
    if (m.cls === "harder" && pre[i] && tierOf(tu.hardestUntil(pre[i], m.c)) >= tierOf(ownLevel(m))) {
      m.cls = "easy";
      m.early = 1;
    }
  });
  // The longest searches: what was the easiest move while you were searching?
  out
    .map((m, i) => ({ m, i }))
    .filter((x) => pre[x.i] && x.m.dt >= 15000)
    .sort((a, b) => b.m.dt - a.m.dt)
    .slice(0, 5)
    .forEach(({ m, i }) => {
      const h = tu.easiest(pre[i]);
      if (h) m.best = { c: h.cell, v: h.v, L: h.hardestLevel, tech: h.hardest };
    });
  return out;
}
// Errors are counted as episodes: the first error is the main error; wrong numbers placed while it stands on the board
// are follow-on errors, and correct numbers placed meanwhile (amid) are not rated, because they were found on a wrong board.
// cause = the index of the main error in the episode.
function tagError(rec, onBoard, out) {
  if (!onBoard.size) return;
  const first = out[Math.min(...onBoard.values())];
  rec.cause = first.follow ? first.cause : out.indexOf(first);
  rec.pending = true; // decided when the class is known (see below)
}
function settleError(rec) {
  if (!rec.pending) return;
  delete rec.pending;
  if (rec.cls === "wrong") rec.follow = 1;
  else if (rec.cls !== "hint") rec.amid = 1;
  else delete rec.cause;
}
// Older analyses without episodes: rebuild them from the stored moves. The eraser is not stored, so it is not known when
// a wrong number disappeared; at the latest when the cell got a new number. Therefore:
// - a wrong number at most 5 moves after another wrong number that has not yet been overwritten counts as a follow-on error;
// - correct numbers placed in that period are not rated (unsure), because the board may have looked different from what the analysis assumes.
function markErrors(list) {
  markEpisodes(list);
  markSlips(list);
  return list;
}
// Slip: a single wrong number, gone within a few seconds, before any other number was placed, with neither the number before it
// nor the one after it wrong. It is typically a tap on the wrong button or the wrong cell, not a reasoning error; two wrong
// numbers in a row are tries. A slip does not count as an error, and the search time is moved over to the next number
// (that was what you were looking for).
const SLIP_MS = 6000;
function markSlips(list) {
  const wrong = (m) => !!m && m.cls === "wrong";
  list.forEach((m, i) => {
    if (m.cls !== "wrong" || m.follow || m.slip !== undefined) return;
    if (m.shown) return void (m.slip = 0); // found with "Check for errors", not a slip
    const next = list[i + 1];
    const quick = m.fixT !== undefined && m.fixT - m.t <= SLIP_MS && (!next || next.t >= m.fixT);
    const alone = !wrong(list[i - 1]) && !wrong(next) && !list.some((x) => x.cause === i);
    m.slip = quick && alone && next ? 1 : 0;
    if (m.slip && !next.slipDt) {
      next.slipDt = m.dt;
      next.dt += m.dt;
    }
  });
}
function markEpisodes(list) {
  if (!list.some((m) => m.cls === "wrong")) return list;
  if (list.some((m) => !m.legacy && (m.fixT !== undefined || m.follow || m.amid))) return list; // real episodes
  if (list.some((m) => m.legacy === 2)) return list;
  list.forEach((m) => {
    delete m.fixT;
    delete m.follow;
    delete m.cause;
    delete m.unsure;
  });
  const onBoard = new Map();
  list.forEach((rec, i) => {
    if (onBoard.has(rec.c)) {
      list[onBoard.get(rec.c)].fixT = rec.t;
      onBoard.delete(rec.c);
    }
    if (onBoard.size && rec.cls !== "wrong" && rec.cls !== "hint") {
      const first = list[Math.min(...onBoard.values())];
      rec.unsure = 1;
      rec.cause = first.follow ? first.cause : list.indexOf(first);
    }
    if (rec.cls === "wrong") {
      const recent = [...onBoard.values()].filter((j) => i - j <= 5);
      if (recent.length) {
        const first = list[Math.min(...recent)];
        rec.cause = first.follow ? first.cause : list.indexOf(first);
        rec.follow = 1;
      }
      onBoard.set(rec.c, i);
    }
    rec.legacy = 2;
  });
  return list;
}
// The move judgement, in one place: what a placed number's time says, against your usual time for the technique the board
// needed (statmodel.js smUsual). A step has one time, its own (not the wrong numbers before it), and one usual, so nothing
// is judged against another technique's.
//   away  a stop of the clock of MJ.PZ_CUT or more during the step (pzs: a pause, the app in the background, the
//         screen off, leaving the game): you were not there, and the chain of thought was broken (7 Dec. 2026). Only
//         the clock says so: a break you take with the app open, and do not pause for, counts as play (17 Dec. 2026,
//         the user's decision; before, an easy step over 6 times your normal and 60 s was away too, by its time alone,
//         which cannot tell a break from a long search: on the exports to 17 Dec. 57 steps, 11 of them since stops of
//         the clock are logged, 8 Dec.). Every judgement after the game skips it (the moments, the practice
//         suggestion, the mode's step, Focus and Skill); the time and Performance count the game as it went. A pause
//         you take yourself is not in the time at all.
//   stuck a long search (longSearch): over MJ.STUCK times your usual, and at least MJ.STUCK_S seconds (without a usual:
//         MJ.STUCK_GAME times this game's median move, at least MJ.STUCK_S0). The moments, Relax's stalls and what a
//         technique costs you (skill.js smCosts) read the one rule. Not the first number: it holds the opening look.
//   quick a hard step, found by the technique it needed, at under MJ.QUICK times your usual (the campaign's and the
//         timed trial's note on your quickest hard step).
// Away is read off the move (awayAt); stuck and quick depend on your usual as it is now, so they are worked out when a game
// is shown (analysis.js judgedMoves) and never stored.
const MJ = { STUCK: 2.5, STUCK_S: 30, STUCK_GAME: 3, STUCK_S0: 45, QUICK: 0.6, PZ_CUT: 5000 };
const longSearch = (sec, usual) => sec >= Math.max(MJ.STUCK_S, MJ.STUCK * usual);
const timed = (m) => m.cls !== "wrong" && m.cls !== "hint" && m.dt > 0 && !!m.avail; // a number you placed, right, with its time
const awayAt = (m) => timed(m) && !!m.pzs && m.pzs.some((x) => x[1] >= MJ.PZ_CUT);
// The moves with their marks, on copies: stuck or quick, and nrm: the usual it was judged against (seconds), for the
// screens to say so. typ: your usual seconds per technique; the singles' falls back on this game's own easy moves.
function judgeMoves(moves, typ) {
  const med = (a) => (a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : null),
    sec = (m) => m.dt / 1000,
    easyMed = med(moves.filter((m) => m.cls === "easy" && m.avail === TT.SINGLES && m.dt > 0).map(sec)),
    gameMed = med(moves.filter((m) => m.cls !== "hint" && m.cls !== "wrong" && m.dt > 0).map(sec)) || 8;
  return moves.map((m, i) => {
    const o = Object.assign({}, m);
    if (!i || !timed(m) || awayAt(m)) return o;
    const usual = (typ && typ[m.avail]) || (m.avail === TT.SINGLES ? easyMed : null);
    if (usual ? longSearch(sec(m), usual) : sec(m) >= Math.max(MJ.STUCK_S0, MJ.STUCK_GAME * gameMed)) o.stuck = 1;
    else if (usual && smHard(m.avail) && moveLevel(m) === m.avail && sec(m) <= MJ.QUICK * usual) o.quick = 1;
    if (usual && (o.stuck || o.quick)) o.nrm = Math.round(usual * 10) / 10;
    return o;
  });
}
// A long search for an easy number while several were ready (at least 3): a lapse of attention, shown as such
const isLapse = (m) => !!m.stuck && m.avail === TT.SINGLES && (m.nAvail || 0) >= 3 && !m.early;
// Moves that count in rating the route: not hints (nor numbers kept from a Suppose), not follow-on errors, not moves placed
// on a wrong board, not away (nor cut by a stop of the clock), not the first number after a Suppose
const judged = (m) => m.cls !== "hint" && !m.amid && !m.unsure && !m.slip && !awayAt(m) && !m.supd && !(m.cls === "wrong" && m.follow);
// A number a hint placed. One kept from a Suppose is marked like it, since the app cannot rate it, but it is your own
const hintPlaced = (m) => m.cls === "hint" && !m.sup;
// Technique families on the strips: 1 singles, 2 neighbour elimination, 3 pairs and triples, 4 chains, 5 what-ifs
function famOf(L) {
  if (!L) return 0;
  if (L === TT.GUESS) return 5;
  const f = TT.family(L);
  return f === "whatif" ? 5 : f === "chain" ? 4 : L === TT.SINGLES ? 1 : L === TT.code("neighbour") ? 2 : 3;
}
// The level of the move itself: the route in your head if it was easier, unless the move took too long for that (aheadSlow)
const ownLevel = (m) => (m.aheadSlow ? m.direct : TT.min(m.direct, m.ahead || TT.GUESS));
// Which level the move really needed (the one the time is attributed to)
function moveLevel(m) {
  return m.cls === "easy"
    ? m.early
      ? ownLevel(m)
      : m.avail
    : m.cls === "ahead"
      ? m.ahead
      : m.cls === "harder"
        ? ownLevel(m)
        : m.cls === "guess"
          ? TT.GUESS
          : 0;
}
function routeSummary(list) {
  markErrors(list);
  const a = list.filter(judged),
    cnt = (k) => a.filter((m) => m.cls === k).length;
  const avgT = (arr) => (arr.length ? arr.reduce((s, m) => s + m.dt, 0) / arr.length : 0);
  const harder = a.filter((m) => m.cls === "harder");
  return {
    n: a.length,
    easy: cnt("easy"),
    ahead: cnt("ahead"),
    harder: harder.length,
    wrong: cnt("wrong"),
    guess: cnt("guess"),
    hints: list.filter(hintPlaced).length,
    sup: list.filter((m) => m.sup).length, // numbers kept from a Suppose
    sups: list.reduce((a, m) => a + (m.sps ? m.sps.length : 0), 0), // uses of Suppose
    pauses: list.reduce((a, m) => a + (m.pzs ? m.pzs.length : 0), 0), // stops of the clock
    follow: list.filter((m) => m.cls === "wrong" && m.follow).length,
    amid: list.filter((m) => m.amid).length,
    unsure: list.filter((m) => m.unsure).length,
    slips: list.filter((m) => m.slip).length,
    checks: list.reduce((a, m) => a + (m.chk || 0), 0),
    excess: harder.length ? harder.reduce((s, m) => s + (TT.rank(ownLevel(m)) - TT.rank(m.avail)), 0) / harder.length : 0,
    tEasy: avgT(a.filter((m) => m.cls === "easy")),
    tOther: avgT(a.filter((m) => m.cls === "harder" || m.cls === "ahead")),
    // Moves with context for the progress measure: [technique level, time in tenths of a second, number of possible places]
    // per move: level, tenths of seconds, places to make progress, and the length of the reasoning (0 for singles)
    ctx: a.filter((m) => m.cls !== "wrong" && m.dt > 0 && moveLevel(m)).map((m) => [moveLevel(m), Math.round(m.dt / 100), m.nAvail || 1, m.len || 0]),
    longest: a.reduce((x, m) => Math.max(x, m.dt), 0),
    // spot[L] = [times L was the easiest, times you took the easiest]
    spot: a.reduce((o, m) => {
      if (m.avail && m.cls !== "wrong") {
        const e = (o[m.avail] = o[m.avail] || [0, 0]);
        e[0]++;
        if (m.cls === "easy" && !m.early) e[1]++; // done early is not taking the easiest
      }
      return o;
    }, {}),
  };
}
