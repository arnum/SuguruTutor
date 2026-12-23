// Loading a puzzle, saving games in progress and finished games, and puzzle codes.

function loadPuzzle(p, saved, opts = {}) {
  if (!saved) makeRoom(!!opts.daily); // (newgame.js)
  doneSheet = null;
  P = p;
  paused = false;
  G = E.makeGeometry(p.rows, p.cols);
  tutor = createTutor(G, p.region);
  hint = null;
  if (!p.maxRegion) p.maxRegion = 5;
  NOTE_POS = notePos(p.maxRegion);
  if (!gradeCurrent(p.grade)) {
    const st = solveProfile(tutor, p.givens);
    p.grade = st ? gradeFromSteps(st) : null;
  }
  const n = G.n,
    count = {};
  p.region.forEach((r) => (count[r] = (count[r] || 0) + 1));
  regionSize = p.region.map((r) => count[r]);
  // cells that may not have the same number (the game's rules, see boardModel in js/game.js)
  peerSets = boardModel(G, p.region).peers.map((x) => new Set(x));
  entries = saved ? saved.entries : new Array(n).fill(0);
  notes = saved ? saved.notes : new Array(n).fill(0);
  chainLoad(saved && saved.chain); // the colours (chains.js)
  supLoad(saved && saved.sup); // a Suppose in progress (suppose.js)
  undoStack = (saved && saved.undo) || [];
  selected = -1;
  reveal = false;
  checked = false;
  hintCell = -1;
  noteMode = false;
  solved = saved ? !!saved.solved : false;
  clockAcc = saved ? saved.elapsed : 0;
  clockSince = null;
  clockStop = saved && saved.stop ? saved.stop : null; // a stop of the clock that went on across a restart (core.js)
  meta =
    saved && saved.meta
      ? saved.meta
      : {
          id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          daily: opts.daily || null,
          hints: 0,
          hintTechs: [],
          checks: 0,
          revealed: false,
          started: new Date().toISOString(),
          replay: !!opts.replay,
          mode: opts.mode || null, // the play mode it was started in, and the grade it aimed at (newgame.js)
          modeT: opts.modeT != null ? opts.modeT : null,
          modeL: opts.modeL || null, // Learn: the technique (its moments move the mode)
          camp: opts.camp || null, // a campaign board: { L, board, part } (campaign.js)
          trial: opts.trial || null, // a timed trial board: { fl, T, lim } (trial.js)
          train: opts.train || null, // a training board: { L, from, part, used } (train.js)
          moves: [],
        };
  if (!meta.moves) meta.moves = [];
  autoLoad(saved && saved.autoX); // Autopencil: your crossings, and the marks if it is on (autopen.js)
  if (!p.code) p.code = encodePuzzle(p);
  setMsg("", "");
  renderHint();
  saveCurrent();
}
// The game in progress as it is kept: in the storage, and by an artifact when it is reloaded (main.js)
const currentGame = () => ({ v: DATA_V, puzzle: P, entries, notes, chain: chainEmpty() ? undefined : chainState, autoX: autoSave(), sup: supSave(), elapsed: elapsed(), solved, meta, stop: clockStop || undefined, undo: solved ? undefined : undoStack.slice(-UNDO_KEPT) });
// Another game waits from now on (newgame.js): stored in one with the board, or a full storage could lose one of them. Until there
// is room the storage has both as they last were
let waitNext = null; // { game }
function saveCurrent() {
  if (!P) return;
  if (!waitNext) store.set("current", currentGame());
  else if (store.setAll({ waits: waitNext.game, current: currentGame() })) waitNext = null;
}
function recordGame(won) {
  if (!P || !meta) return;
  const rec = {
    id: meta.id,
    end: new Date().toISOString(),
    day: dayKey(new Date()),
    rows: P.rows,
    cols: P.cols,
    maxRegion: P.maxRegion,
    // the grade with and without pencil, and with Suppose when it was used (grade.js gradeFields)
    ...(P.grade ? gradeFields(P.grade, meta.sups) : { level: TT.band(techOf(P)), value: TT.band(techOf(P)), np: null, npk: null, npl: null, peak: null, load: null, nHard: null }),
    tech: techOf(P),
    scale: 2,
    fit: GW.fit,
    pen: meta.pen || 0, // number of pencil notes written in the game (0 = played without pencil)
    col: meta.col || undefined, // colours put on (chains.js): the aid "colours" (grade.js AIDS)
    sups: meta.sups || undefined, // times Suppose was used (suppose.js): the aid "Suppose"
    auto: meta.auto || undefined, // Autopencil was on (autopen.js): its own aid on the record, counted as the pencil
    penOn: noPen() || meta.trial ? undefined : 1, // the setting "with pencil": the game counts as with pencil, notes or not
    ms: elapsed(),
    hints: meta.hints,
    hintTechs: meta.hintTechs.slice(),
    checks: meta.checks,
    revealed: meta.revealed,
    solved: won && !meta.revealed,
    code: P.code,
    daily: meta.daily,
    replay: meta.replay || undefined,
    mode: meta.mode || undefined,
    modeT: meta.mode && meta.modeT != null ? meta.modeT : undefined,
    modeL: meta.mode && meta.modeL ? meta.modeL : undefined,
    dbg: meta.dbg && meta.dbg.length ? meta.dbg : undefined,
    lv: P.grade ? P.grade.lv : null,
    filled: entries.filter(Boolean).length,
    empty: P.givens.filter((g) => !g).length,
  };
  // The moves as they were played, stored with the game at once: the route analysis is made from them, now or, if the app is
  // closed first, at the next start (analysis.js startRoute). Not of a board you left, nor in training
  if ((won || meta.camp || meta.trial) && !meta.train && meta.moves.some((m) => m.v && !m.u && !m.h)) rec.raw = meta.moves.slice();
  // a timed trial board is kept by the trials, not in the statistics
  if (meta.trial) {
    if (meta.trialDone) return null;
    meta.trialDone = true;
    trialRecord(rec);
    return rec;
  }
  // a training board is kept in the training log, not in the statistics
  if (meta.train) {
    if (meta.trainDone) return null;
    meta.trainDone = true;
    rec.train = meta.train;
    trainRecord(rec);
    return rec;
  }
  // a campaign board is kept by the campaign, not in the statistics
  if (meta.camp) {
    if (meta.campDone) return null;
    meta.campDone = true;
    rec.camp = meta.camp;
    campRecord(rec);
    return rec;
  }
  games = games.filter((g) => g.id !== rec.id);
  games.push(rec);
  saveGames();
  return rec;
}

// Load a puzzle from a code. The code contains the puzzle itself, so it works across the JS and Java versions.
function puzzleFromCode(text) {
  const d = decodePuzzle(text);
  const G2 = E.makeGeometry(d.rows, d.cols);
  const u = E.createSolver(G2, d.region).uniqueSolution(d.givens);
  if (u.count === 0) throw new Error(tr("The code gives a puzzle with no solution."));
  if (u.count !== 1) throw new Error(tr("The code gives a puzzle with more than one solution."));
  const rating = E.createRater(G2, d.region).rate(d.givens);
  const sizes = {};
  d.region.forEach((r) => (sizes[r] = (sizes[r] || 0) + 1));
  return {
    rows: d.rows,
    cols: d.cols,
    region: d.region,
    solution: u.solution,
    givens: d.givens,
    rating,
    target: rating.level,
    seed: null,
    tries: 0,
    maxRegion: Math.max(...Object.values(sizes)),
    code: encodePuzzle(d),
  };
}
function importCode(text, opts = {}) {
  let p;
  try {
    p = puzzleFromCode(text);
  } catch (e) {
    toast(e.message);
    return false;
  }
  loadPuzzle(p, null, opts);
  go("game");
  toast(opts.replay ? tr("The same puzzle again. Good luck!") : tr("The puzzle was loaded from the code."));
  return true;
}
