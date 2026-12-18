// Training (11 Dec. 2026, decided in the talk of 3 Dec.): one technique, one board after another, until the pattern is
// there. Every board starts where the technique is the next step, on the ordinary game screen: your pencil, no marks
// filled in (unless you have Autopencil on: it is your pencil too, autopen.js), nothing that shows where it is. A board is done when you place a number that needed the technique; it is
// judged by whether you found it on your own, never by time. The boards grow from a small board late in the puzzle to a
// full board early in it (the haystack, GAME.trainSteps), and then to the positions from your own games where you were
// stuck with the technique next. Speed is not trained here: it comes from playing (Relax).
// Before 11 Dec. 2026: drills on a small tap-only board and five practice games, rated by time against a par per rung,
// with training boards only for the chains and what-ifs.
//
// The what-ifs, the chains and both ways are trained in three parts (14 Dec. 2026). They are something you do, in Suppose,
// and finding one on a whole board asks for both at once: where to start, and how to follow it. So first the start is given
// and you follow it ("follow"), then a part of the start is yours to choose ("choose"), then the ordinary boards above,
// where you find it all. The first two steps have a task (trytask.js); in all three only short ones come up.
//
// L, here and in the log, is a training target (TT.targets): a technique's code, or one method of a technique that has
// training of its own by its id ("nook", 14 Dec. 2026: it belongs to neighbour elimination, but has to be spotted as a
// pair has; in the user's games it was stuck on as often as pairs and twice as often as the rest of its technique).
//
// meta.train = { L, from ("practice": a set; "new": one board from New game), part (the board starts where L is next),
//   st (the step: "follow", "choose", or a board step from 1), task (the first two: { L, part, ways, lost }), slip (what
//   went wrong in a try first: "num", "early", "other"), gone (what your tries proved), gave (you asked for the solution), k (the board's place in its set, 0 to TRAIN_SET - 1), own (from your games: "gameId:move"),
//   w (wrong numbers on the way), harder (numbers that needed more than L), used: { t, hint } once a number that needed
//   L was placed, r (the result, once judged) }
// The training log (store "training") holds one entry per board: the results, the steps and the campaign's count.
const TRAIN_KEEP = 60, // boards kept in the log per technique (and every one from your own games: each is used once)
  TRAIN_SET = 5, // boards in a set
  TRAIN_UP = 4, // found on your own in this many of the last TRAIN_SET at a step: the next step
  TRAIN_DOWN = 2; // not found this many times in a row: a step back

const trainLog = () => store.get("training", []);
const trainable = (L) => TT.targets().includes(L);
const trainTarget = (s) => (isNaN(+s) ? s : +s); // from a button's data
// The training for a technique: its own, or that of its method (neighbour elimination: the nook); 0 without any
const trainFor = (U) => TT.targets().find((t) => TT.targetUnit(t) === U) || 0;
const TRAIN_OWN = () => GAME.trainSteps.length + 1; // the step after the last board step: your own games
const TRAIN_PARTS = ["follow", "choose"]; // the steps before the boards, for what is a try (TT.tries)
const trainTries = (L) => TT.tries(TT.targetUnit(L));
// A technique's steps in order. The board steps keep their numbers (the log has them from before the parts)
const trainSteps = (L) => (trainTries(L) ? TRAIN_PARTS : []).concat(GAME.trainSteps.map((x, i) => i + 1), TRAIN_OWN());
const counted = (e) => e.r && e.r !== "left"; // a board left before it was judged does not count

// ---------- The step and the progress, from the log
// The step for the next board: the last board's step, one up after TRAIN_UP found of the last TRAIN_SET at it, one
// down after TRAIN_DOWN in a row not found at it
function trainStep(L, log = trainLog()) {
  const steps = trainSteps(L),
    at = log.filter((e) => e.L === L && steps.includes(e.st) && counted(e));
  // who only had boards of the first board step, from before the parts, starts with the parts
  if (!at.length || (trainTries(L) && at.every((e) => e.st === 1))) return steps[0];
  const s = at[at.length - 1].st,
    n = steps.indexOf(s);
  let i = at.length;
  while (i > 0 && at[i - 1].st === s) i--;
  const tail = at.slice(i),
    last = tail.slice(-TRAIN_SET);
  if (last.length >= TRAIN_SET && last.filter((e) => e.r === "found").length >= TRAIN_UP) return steps[Math.min(steps.length - 1, n + 1)];
  const run = tail.slice(-TRAIN_DOWN);
  if (run.length >= TRAIN_DOWN && run.every((e) => e.r !== "found")) return steps[Math.max(0, n - 1)];
  return s;
}
// How far you have come with a technique (15 Dec. 2026; before, only how many of your last five you found): of its n
// steps, the ones passed (done), and at the one you are on, the share of your last TRAIN_SET boards there you found on
// your own (part; TRAIN_UP of them passes it). A step you just moved to, up or back, starts empty. The last step passed
// is the whole path.
function trainProgress(L, log = trainLog()) {
  const steps = trainSteps(L),
    st = trainStep(L, log),
    at = steps.indexOf(st),
    mine = log.filter((e) => e.L === L && steps.includes(e.st) && counted(e));
  let i = mine.length;
  while (i > 0 && mine[i - 1].st === st) i--;
  const tail = mine.slice(i).slice(-TRAIN_SET),
    found = tail.filter((e) => e.r === "found").length,
    all = at === steps.length - 1 && tail.length >= TRAIN_SET && found >= TRAIN_UP;
  return { n: steps.length, done: all ? steps.length : at, part: all ? 0 : found / TRAIN_SET };
}
// The log as it is kept: each technique's latest TRAIN_KEEP boards, so one you have not trained for a while keeps its
// progress, and every board from your own games, so none comes twice
function trainKept(log) {
  const seen = {};
  return log
    .slice()
    .reverse()
    .filter((e) => e.own || (seen[e.L] = (seen[e.L] || 0) + 1) <= TRAIN_KEEP)
    .reverse();
}
const trainStepLabel = (L, st) =>
  st === "follow"
    ? tr("Following a given start")
    : st === "choose"
      ? trainTries(L) === 1
        ? tr("Choosing the number yourself")
        : tr("Finding the other way yourself")
      : st >= TRAIN_OWN()
        ? tr("Positions from your own games")
        : GAME.trainSteps[Math.max(1, st) - 1].label;

// ---------- Boards
// A step's board: its size and how far into the puzzle; a rare technique only turns up on the largest board
function trainSpec(L, st) {
  const S = GAME.trainSteps;
  if (TRAIN_PARTS.includes(st)) return S[TRAIN_PARTS.indexOf(st)];
  const s = S[Math.min(st, S.length) - 1],
    big = S[S.length - 1];
  return TT.is(L, "rare") ? Object.assign({}, s, { size: big.size, maxRegion: big.maxRegion }) : s;
}
// Your own positions for L, newest first: a move in a game of yours where L was the easiest step and you were stuck or
// took a hint (route.js: avail, stuck, hint), each used once. The board before the move is in the move (b).
function trainOwnList(L) {
  const U = TT.targetUnit(L),
    used = new Set(trainLog().map((e) => e.own).filter(Boolean)),
    out = [];
  if (meta && meta.train && meta.train.own) used.add(meta.train.own); // the board in hand, not judged yet
  for (const g of games) {
    if (!g.moves || !g.code || g.camp || g.trial || g.train) continue;
    g.moves.forEach((m, i) => {
      if (m.avail === U && (m.stuck || m.hint) && m.b && !used.has(g.id + ":" + i)) out.push({ g, i, m });
    });
  }
  return out.reverse();
}
// The position as a board: the givens and the right numbers you had placed, if L is still the next step there
function trainOwnBoard(o, L) {
  try {
    const p = puzzleFromCode(o.g.code),
      known = p.givens.map((v, i) => v || (+o.m.b[i] === p.solution[i] ? p.solution[i] : 0)),
      geo = E.makeGeometry(p.rows, p.cols),
      tu = createTutor(geo, p.region),
      U = TT.targetUnit(L),
      M = TT.targetMethod(L);
    if (M >= 0 && !tu.nextNeeds(known, M)) return null;
    const h = tu.easiest(known);
    if (!h || h.hardestLevel !== U || !shortStep(h)) return null;
    const st = solveProfile(createTutor(geo, p.region), known);
    return Object.assign({}, p, { givens: known, code: null, startAt: U, own: o.g.id + ":" + o.i, grade: st ? gradeFromSteps(st) : null });
  } catch (e) {
    return null;
  }
}
// A board for L at step st: one of your own positions at the last step while there are any, otherwise a new one from the
// helper (traingen.js findTrain)
function trainFetch(L, st) {
  // (the list for one method holds all its technique's positions, about one in ten of them with the method: all are tried,
  // about 1 ms each)
  if (st >= TRAIN_OWN())
    for (const o of trainOwnList(L).slice(0, TT.targetMethod(L) < 0 ? 8 : undefined)) {
      const b = trainOwnBoard(o, L);
      if (b) return Promise.resolve(b);
    }
  const part = TRAIN_PARTS.includes(st) ? st : undefined,
    req = { type: "train", L, part, spec: trainSpec(L, st), seed: (Math.random() * 1e9) >>> 0, budget: TT.is(L, "rare") && !part ? 8000 : 3000 };
  return askWorker(req, (r) => (r.part ? findTry(E, r) : findTrain(E, r)));
}
// A request to the training helper (training boards, the campaign's example boards), done in the page (inPage) if the
// helper cannot start. Resolves with the board it found (or null).
let trainWorker = null,
  trainWait = {};
function askWorker(req, inPage) {
  req.id = Math.random().toString(36).slice(2);
  return new Promise((resolve) => {
    try {
      if (!trainWorker) {
        trainWorker = newWorker();
        trainWorker.onmessage = (e) => {
          const w = trainWait[e.data.id];
          if (!w) return;
          delete trainWait[e.data.id];
          w.resolve(e.data.board);
        };
        trainWorker.onerror = () => {
          trainWorker = null;
          const ws = trainWait;
          trainWait = {};
          Object.values(ws).forEach((w) => w.resolve(w.inPage(w.req)));
        };
      }
      trainWait[req.id] = { req, resolve, inPage };
      trainWorker.postMessage(req);
    } catch (e) {
      setTimeout(() => resolve(inPage(req)), 30);
    }
  });
}

// ---------- A set
// The next board, made while you play the one before (so a set has no waits): { L, st, p }
let trainAhead = null,
  trainTok = 0;
$("busyCancel").addEventListener("click", () => trainTok++);

// Start training technique L: a set from practice (k: the board's place in it), or one board from New game. A technique
// without training (singles, neighbour elimination) is practised by playing: a Relax game.
function trainStart(L, from = "practice", k = 0) {
  if (!trainable(L)) return practiseByPlaying();
  const run = () => (from === "new" ? generateFromUi(L) : trainBoard(L, k));
  replaceGame(run);
}
function trainBoard(L, k) {
  const st = trainStep(L),
    pr = trainAhead && trainAhead.L === L && trainAhead.st === st ? trainAhead.p : trainFetch(L, st),
    tok = ++trainTok;
  trainAhead = null;
  $("busy").hidden = false;
  $("busyText").textContent = TRAIN_PARTS.includes(st)
    ? tr("Looking for a board for {tech} …", { tech: TT.targetLower(L) })
    : tr("Looking for a board where {tech} is next …", { tech: TT.targetLower(L) });
  $("busySub").textContent = "";
  pr.then((p) => {
    if (tok !== trainTok) return;
    $("busy").hidden = true;
    if (!p) return toast(tr("No board turned up this time. Try again."));
    trainLoad(p, L, "practice", { st, k });
    trainAhead = { L, st, p: trainFetch(L, st) };
  });
}
function trainLoad(p, L, from, set = {}) {
  // a board left before it was judged is kept as left, not as an abandoned game
  if (P && meta && meta.train && !meta.trainDone && !solved && trainTouched()) recordGame(false);
  const task = p.task;
  delete p.task;
  loadPuzzle(p, null, { train: { L, from, part: !!p.startAt, st: set.st || null, task, k: set.k || 0, own: p.own || undefined } });
  go("game");
  if (task) trainBegin();
  setMsg(
    // (the technique is over the board, and the bar says which board it is: renderTrain)
    task
      ? ""
      : !p.startAt
      ? tr("No board where {tech} is next turned up in time. This one starts from the beginning.", { tech: TT.targetLower(L) })
      : from === "practice"
        ? trainTries(L)
          ? tr("Next step: {tech}. Find where one gives a number.", { tech: TT.targetLower(L) })
          : tr("Next step: {tech}.", { tech: TT.targetLower(L) })
        : tr("Training: the board starts where {tech} is the next step.", { tech: TT.targetLower(L) }),
    p.startAt ? "" : "bad",
  );
}

// ---------- During the board
// The known numbers before a move: the givens and the correct numbers placed
function trainKnown() {
  return P.givens.map((g, i) => g || (entries[i] === P.solution[i] ? entries[i] : 0));
}
// A wrong number on the way (play.js): judged with the board, never shown as wrong
function trainWrong() {
  if (meta.train && !meta.train.used) meta.train.w = (meta.train.w || 0) + 1;
}
// A correct number was placed (before afterChange). If it needed the technique, the board is judged now.
// Returns a message for numbers that needed more than the technique.
function trainCheck(cell, v, known) {
  const t = meta.train;
  const U = TT.targetUnit(t.L),
    M = TT.targetMethod(t.L),
    lv = tutor.moveLevel(known, cell, v, U);
  if (lv === U && (M < 0 || tutor.moveNeeds(known, cell, v, M))) {
    // with a hint: one taken earlier on this board, or the open hint for exactly this number (see afterChange)
    const viaHint = meta.hints > 0 || !!(hint && hint.data && hint.data.cell === cell && hint.data.v === v && hint.sel !== cell);
    t.used = { t: elapsed(), hint: viaHint ? 1 : 0 };
    recordGame(false); // judged and logged now; the rest of the board is yours to finish or leave
    setMsg("", ""); // the bar says it now
    return "";
  }
  if (TT.harder(lv, U)) {
    t.harder = (t.harder || 0) + 1;
    return tr("That number needs more than {tech}: a harder step, or a guess.", { tech: TT.targetLower(t.L) });
  }
  return "";
}
// The result: found on your own, with help (a hint, or the solution), lost (a wrong number, or the step passed another
// way), or left
function trainJudge(t, rec) {
  if (t.used) return t.used.hint ? "help" : t.w || t.harder ? "lost" : "found";
  if (t.gave) return "help";
  if (!rec.solved) return "left";
  return rec.hints ? "help" : "lost";
}
// Is the board in hand a training board that is judged? And is its set over too (a board from New game is a set of one)?
// Until it is, Practice leads back to it (not home's Continue, which is for puzzles; 14 Dec. 2026).
const trainJudged = () => !!(meta && meta.train && meta.train.r);
const trainOver = () => trainJudged() && !(meta.train.from === "practice" && (meta.train.k || 0) + 1 < TRAIN_SET);
const trainOpen = () => !!(meta && meta.train && !meta.train.r && !solved); // a training board not judged yet
const trainCount = (t) => tr("Board {k} of {n}", { k: (t.k || 0) + 1, n: TRAIN_SET });
// The training that waits for you, in words: "Board 3 of 5 · pairs"; "" if none does
function trainWaits() {
  if (!P || !meta || !meta.train || trainOver() || (solved && !trainJudged())) return "";
  const t = meta.train;
  return (t.from === "practice" ? trainCount(t) + " · " : "") + TT.targetLower(t.L);
}
// The bar under the board: which board it is and the solution, if you want to go past it; once it is judged, what
// happened and the next board
function renderTrain() {
  const bar = $("trainBar");
  if (!bar) return;
  const t = meta && meta.train;
  bar.hidden = !t || t.r === "left" || (solved && !t.r);
  if (bar.hidden) return;
  $("trainShow").hidden = !!t.r;
  $("trainNext").hidden = !t.r;
  if (!t.r) return void ($("trainText").textContent = t.from === "practice" ? trainCount(t) : "");
  const tech = TT.targetName(t.L);
  $("trainText").textContent = t.gave
    ? tr("This is how.")
    : t.task
    ? trainTaskText(t)
    : t.r === "found"
      ? tr("✓ {tech} found.", { tech })
      : t.r === "help"
        ? tr("{tech} placed with a hint.", { tech })
        : !t.used
          ? tr("Solved, but the step was passed another way.")
          : t.slip
            ? trainSlipText(t)
            : t.w
              ? tr("{tech} found, after a wrong number.", { tech })
              : tr("{tech} found, but a harder step or a guess came first.", { tech });
  $("trainNext").textContent = t.from === "practice" && (t.k || 0) + 1 >= TRAIN_SET ? tr("See how it went") : tr("Next board");
}
$("trainNext").onclick = () => {
  const t = meta && meta.train;
  if (!t) return;
  const k = (t.k || 0) + 1;
  if (t.from === "practice" && k >= TRAIN_SET) trainSetEnd(t.L);
  else trainStart(t.L, t.from, t.from === "practice" ? k : 0);
};

// "Show the solution" (14 Dec. 2026; before, only a whole board of numbers in the menu): the board is over, with help, and
// the step it was about is explained on the board as a hint explains it; then the next board.
$("trainShow").onclick = trainShow;
function trainShow() {
  const t = meta && meta.train;
  if (!t || t.r) return;
  if (sup) supEnd("drop");
  t.gave = 1;
  if (entries.some((v, i) => v && v !== P.solution[i])) {
    pushUndo();
    entries = entries.map((v, i) => (v && v !== P.solution[i] ? 0 : v));
  }
  const known = trainKnown(),
    h = t.task ? tryShown(tutor, known, t.task) : tutor.easiest(known);
  recordGame(false);
  selected = -1;
  checked = false;
  // (counted: a judged board has no hints to count; a hint's first picture only says where to look, so it is left out)
  if (h) hint = { data: Object.assign({}, h, { views: h.views.filter((v) => !v.nudge) }), k: 0, counted: true, sel: -1 };
  setMsg("", "");
  renderAll();
  saveCurrent();
}

// ---------- The task of the first two steps: the try itself, in Suppose
// What is played is the ordinary Suppose (suppose.js) with the start given, or a part of it, and an end that is checked:
// the clash, or the cell that loses a number both ways, has to be on the board. Only the first end counts, and it counts
// on your own if every number placed in the try follows from it. Outside the try there is nothing to place until then.
// On the boards after them a try is judged the same way, and then it also has to lead to a number; a number that needed the
// technique, placed on the board, counts as before (trainCheck).
const trainTask = () => (meta && meta.train && meta.train.task && !meta.train.r && !solved ? meta.train.task : null);
// How many ways the try has that the board in hand waits for, in any of its steps; 0: not such a board, or it is judged
const trainSup = () => (meta && meta.train && meta.train.part && !meta.train.used && !meta.train.r && !solved ? trainTries(meta.train.L) : 0);
const trainNow = () => P.givens.map((g, i) => g || entries[i]); // the board with the try on it
const trainBase = () => P.givens.map((g, i) => g || (sup ? sup.base.entries[i] : entries[i]));
// anything done on the board yet? (a given start is not)
const trainTouched = () => (trainTask() ? !!(sup && (sup.n || sup.first)) : entries.some(Boolean));
function trainSlip(what) {
  const t = meta.train;
  t.w = (t.w || 0) + 1;
  t.slip = t.slip || what;
  saveCurrent();
}
// The given start goes on the board by itself; otherwise the cell to choose a number for is selected
function trainBegin() {
  const t = trainTask(),
    w = t.ways[0];
  selected = w.c;
  if (t.part === "choose" && t.ways.length === 1) return renderAll();
  supStart(w.c, w.v);
}
// Back to the start of the task (Drop, Undo past the start, Start over)
function trainDrop() {
  if (sup) supEnd("drop");
  trainBegin();
}
// A number outside a try (play.js): it starts the one that is yours to start
function trainTry(cell, d) {
  const t = trainTask(),
    known = trainBase();
  if (!sup) {
    if (cell !== t.ways[0].c) return setMsg(tr("Choose a number for the yellow cell."), "warn");
    if (!tutor.options(known, cell).includes(d)) return setMsg(tr("{v} is already ruled out there. Try one of the cell's own numbers.", { v: d }), "warn");
    return supStart(cell, d);
  }
  const k = cell * 16 + d,
    w = t.ways[1];
  if (k === w.c * 16 + w.v) return supStart(cell, d);
  if (cell === t.ways[0].c && d === t.ways[0].v) return;
  if (tryOthers(tutor, known, t.ways[0].c, t.ways[0].v).includes(k)) return setMsg(tr("One of those two is right as well, but it leads nowhere here. There is another one."), "warn");
  trainSlip("other");
  setMsg(tr("No: both could be wrong. Find what has to be right if the blue cell is not {v}.", { v: t.ways[0].v }), "warn");
}
// A number placed inside the try (play.js, before it is on the board): does it follow? Never shown as wrong.
function trainFollow(cell, d) {
  const known = trainNow();
  known[cell] = 0;
  if (!tryFollows(tutor, known, cell, d)) trainSlip("num");
}
// "It fails": the contradiction has to be there. A number that was no option to begin with needed no try.
function trainFails() {
  if (!tutor.options(trainBase(), sup.c).includes(sup.v)) return supEnd("fail");
  if (!tryClash(tutor, trainNow())) {
    trainSlip("early");
    return setMsg(tr("Not yet: there is no contradiction on the board. Place what follows."), "warn");
  }
  trainProved("fail", [sup.c * 16 + sup.v]);
}
// "Rule out": the selected cell has to lose a number in both
function trainBoth() {
  if (selected < 0 || trainBase()[selected]) return setMsg(tr("Choose the empty cell where a number is ruled out both ways."), "warn");
  if (!trainEither()) return;
  const cell = selected,
    lost = tryLost(tutor, trainBase(), trainWay(1), trainWay(2)).filter((k) => k >> 4 === cell);
  if (!lost.length) {
    trainSlip("early");
    return setMsg(tr("Not that cell, or not yet: the same number has to be ruled out there both ways."), "warn");
  }
  trainProved("drop", lost);
}
// "Keep shared": numbers both ways give, so the cells lose the rest
function trainShared() {
  if (!trainEither()) return;
  const b = trainWay(2);
  trainProved("shared", tryLost(tutor, trainBase(), trainWay(1), b).filter((k) => b.some((x) => x >> 4 === k >> 4)));
}
// Two ways prove something only if one of the starts has to be right
function trainEither() {
  if (tryOthers(tutor, trainBase(), sup.c, sup.v).includes(sup.c2 * 16 + sup.v2)) return true;
  trainSlip("other");
  setMsg(tr("No: both starts could be wrong, so this proves nothing."), "warn");
  return false;
}
// What the try proved is gone from the board, and its pencil marks with it. A task is done with that. On a board where you
// find it yourself it has to lead to a number too, alone or with what you proved before it (gone).
function trainProved(how, lost) {
  const t = meta.train,
    base = trainBase();
  t.gone = (t.gone || []).concat(lost);
  const on = !t.task && !tryGives(tutor, base, t.gone);
  if (!on) t.used = { t: elapsed(), hint: meta.hints > 0 ? 1 : 0 };
  supEnd(how);
  if (how !== "fail") for (const k of lost) notes[k >> 4] &= ~(1 << (k & 15));
  if (!on) recordGame(false); // judged and logged; the rest of the board is yours to finish or leave
  else saveCurrent();
  renderAll();
  if (how === "shared") return;
  const v = lost.map((k) => k & 15).join(", ");
  setMsg((how === "fail" ? tr("It fails: not {v} there.", { v }) : tr("Both ways: not {v} there.", { v })) + (on ? " " + tr("Right, but it gives no number yet.") : ""), "");
}
// the numbers of the first and the second way, as they stand: cell * 16 + number
function trainWay(n) {
  const vals = {};
  if (n === 1 && sup.first) Object.assign(vals, sup.first.vals);
  else supDiff().forEach((i) => entries[i] && (vals[i] = entries[i]));
  return Object.keys(vals).map((i) => +i * 16 + vals[i]);
}
// The task's own hint: the next thing to do, and the cell it is in. Also for "Check for errors": a number that does not
// follow is what stands in the way.
function trainHint() {
  const t = trainTask();
  meta.hints++;
  const say = (text, cell) => {
    if (cell != null) selected = cell;
    renderAll();
    setMsg(text, "");
    saveCurrent();
  };
  if (!sup) return say(tr("Try {v} in the yellow cell.", { v: t.ways[0].v }), t.ways[0].c);
  if (sup.wait) {
    const w = t.ways[1];
    return say(tr("If it is not {a} in the blue cell, it is {b} in the chosen cell.", { a: t.ways[0].v, b: w.v }), w.c);
  }
  const way = t.ways.length === 1 && sup.v !== t.ways[0].v ? null : t.ways[sup.way - 1],
    mine = trainWay(sup.way === 2 ? 2 : 1),
    start = sup.way === 2 ? sup.c2 * 16 + sup.v2 : sup.c * 16 + sup.v;
  // the numbers placed, taken in as they follow from the start; what is left over does not
  let on = tryPut(trainBase(), [start]),
    rest = mine.filter((k) => k !== start);
  for (let more = true; more; ) {
    const ok = rest.filter((k) => tryFollows(tutor, on, k >> 4, k & 15));
    more = ok.length > 0;
    on = tryPut(on, ok);
    rest = rest.filter((k) => !ok.includes(k));
  }
  if (rest.length) return say(tr("The {v} in the chosen cell does not follow from the start. Take it back.", { v: rest[0] & 15 }), rest[0] >> 4);
  if (t.ways.length === 1) {
    const clash = tryClash(tutor, on);
    if (clash) {
      const at = clash.cells ? clash.cells[0] : tutor.houses[clash.house].find((c) => !on[c]);
      return say(
        clash.cells
          ? clash.cells.length > 1
            ? tr("The chosen cell and another one it sees can both only be the same number. That is a contradiction: tap It fails.")
            : clash.two
              ? tr("Both {a} and {b} can only go in the chosen cell. That is a contradiction: tap It fails.", { a: clash.two[0], b: clash.two[1] })
              : tr("There is nothing left for the chosen cell. That is a contradiction: tap It fails.")
          : tr("{v} has no place left in {house} of the chosen cell. That is a contradiction: tap It fails.", { v: clash.v, house: tutor.houseOf(clash.house) }),
        at,
      );
    }
    if (!way) return say(tr("This one does not fail soon. Drop it, and try {v}.", { v: t.ways[0].v }));
  }
  const next = way.path.find((k) => on[k >> 4] !== (k & 15));
  if (next) return say(tr("{v} follows in the chosen cell.", { v: next & 15 }), next >> 4);
  if (sup.way === 1) return say(tr("That is all you need from this way. Tap Other way."));
  const lost = tryLost(tutor, trainBase(), trainWay(1), trainWay(2)).find((k) => t.lost.includes(k));
  if (!lost) return say(tr("The first way was not followed far enough. Drop, and start again."));
  say(tr("{v} is ruled out in the chosen cell both ways. Tap Rule out.", { v: lost & 15 }), lost >> 4);
}
// What the task asks, in Suppose's bar (suppose.js); on the boards after it only the try itself
function trainAsk() {
  const t = trainTask(),
    v = sup && (sup.way === 2 && !sup.wait ? sup.v2 : sup.v);
  if (!sup) return tr("One number in the yellow cell fails. Try the one you think it is.");
  if (trainSup() === 1) return tr("Suppose the ringed {v}. Place what follows until there is a contradiction.", { v });
  if (sup.wait && !t) return tr("The other way: choose a cell and the number to suppose. The first way's numbers are the small ones.");
  if (sup.wait) return tr("The other way: what has to be right if the blue cell is not {v}? Place it.", { v });
  if (sup.way === 1) return tr("One of two ways: the ringed {v}. Place what follows, then tap Other way.", { v });
  return tr("The other way: the ringed {v}. Place what follows. Then choose the cell where a number is ruled out both ways, and tap Rule out.", { v });
}
// What the board marks for it (board.js), as in a hint: the cell that will lose a number, or the one the two ways start from
function trainMarks() {
  const t = trainTask();
  return !t ? {} : !sup ? (t.ways.length === 1 ? { target: [t.ways[0].c] } : {}) : sup.wait ? { pattern: [t.ways[0].c] } : {};
}
// The bar's words once the task is judged
function trainTaskText(t) {
  if (t.r === "found") return t.task.part === "follow" ? tr("✓ Followed to the end.") : tr("✓ Found and followed.");
  if (t.r === "help") return tr("Done, with a hint.");
  return trainSlipText(t);
}
function trainSlipText(t) {
  return t.slip === "num"
    ? tr("Done, but a number on the way did not follow.")
    : t.slip === "other"
      ? tr("Done, but your first choice was not the only other way.")
      : trainTries(t.L) === 1
        ? tr("Done, but you said it fails before it did.")
        : tr("Done, but you chose a cell too early.");
}

// ---------- After the board
// Called from recordGame instead of storing the game in the statistics
function trainRecord(rec) {
  const t = rec.train;
  t.r = trainJudge(t, rec);
  const log = trainLog();
  log.push({
    id: rec.id,
    end: rec.end,
    L: t.L,
    from: t.from,
    st: t.st || undefined,
    k: t.from === "practice" ? t.k : undefined,
    own: t.own || undefined,
    r: t.r,
    used: t.used ? t.used.t : null, // ms from the start to the number that needed the technique (TUNING.md: the cue factors)
    w: t.w || undefined,
    harder: t.harder || undefined,
    ms: rec.ms,
    size: rec.cols + "x" + rec.rows,
    empty: rec.empty,
    code: rec.code,
  });
  store.set("training", trainKept(log));
  saveCurrent();
  renderTrain();
  // the step may have moved: the next board, made ahead, should be from the new one (a board you left has no next)
  const st = trainStep(t.L, log);
  if (t.from === "practice" && t.r !== "left" && !(trainAhead && trainAhead.L === t.L && trainAhead.st === st)) trainAhead = { L: t.L, st, p: trainFetch(t.L, st) };
}
// A training board was solved (play.js): judged if it was not yet, and the bar offers the next one
function trainSolved() {
  renderTrain();
}
// The set's end: how the five went, and where the next set starts
function trainSetEnd(L) {
  const log = trainLog(),
    set = [];
  for (let i = log.length - 1; i >= 0 && set.length < TRAIN_SET; i--) {
    const e = log[i];
    if (e.L !== L || e.from !== "practice") break;
    set.unshift(e);
    if (e.k === 0) break;
  }
  const done = set.filter(counted),
    found = done.filter((e) => e.r === "found").length,
    steps = trainSteps(L),
    was = set.length && steps.includes(set[0].st) ? set[0].st : steps[0],
    now = trainStep(L, log),
    moved = steps.indexOf(now) - steps.indexOf(was),
    tech = TT.targetName(L);
  const marks = done
    .map((e) => `<span class="dmark ${e.r === "found" ? "q" : e.r === "help" ? "s" : "m"}">${e.r === "found" ? "✓" : e.r === "help" ? "?" : "×"}</span>`)
    .join("");
  const next =
    moved > 0
      ? tr("Next: {what}.", { what: trainStepLabel(L, now).toLowerCase() })
      : moved < 0
        ? tr("Next: back to {what}.", { what: trainStepLabel(L, now).toLowerCase() })
        : tr("Next: {what} again.", { what: trainStepLabel(L, now).toLowerCase() });
  openSheet(
    `<div class="dsum"><h2>${esc(tech)}</h2>` +
      `<div class="dscore"><div><b>${tr("{k} of {n}", { k: found, n: done.length })}</b><span>${tr("found on your own")}</span></div>` +
      `<div class="dmarks" role="img" aria-label="${esc(tr("{k} of {n} found on your own", { k: found, n: done.length }))}">${marks}</div></div>` +
      trainPathHtml(trainProgress(L, log)) +
      `<p class="sub">${esc(next)}</p>` +
      `<div class="actions"><button class="primary big" type="button" id="tAgain">${tr("Five more")}</button>` +
      `<button class="secondary" type="button" id="tDone">${tr("Done")}</button></div></div>`,
    (b) => {
      b.querySelector("#tAgain").onclick = () => {
        closeSheet();
        trainStart(L, "practice", 0);
      };
      b.querySelector("#tDone").onclick = () => {
        closeSheet();
        go("practice", { back: true });
      };
    },
  );
}
// For the campaign: training boards since a time where the technique was found on your own
function trainFound(L, since) {
  return trainLog().filter((e) => e.end > since && TT.targetUnit(e.L) === L && e.r === "found").length;
}

// ---------- Where training starts: the practice screen, home, the solved page, the statistics
// What to practise next (statui.js whatToPractise, the same answer everywhere); pairs to begin with
const practiceSuggest = () => whatToPractise() || { L: TT.code("pairs"), why: "start" };
const practiceName = (L) => (trainable(L) ? TT.targetName(L) : tr("A Relax game"));
// Practise a technique: its training, or for the easy numbers and neighbour elimination a Relax game
const practise = (L) => (trainable(L) ? trainStart(L, "practice") : practiseByPlaying());
function practiseByPlaying() {
  replaceGame(() => startMode("relax"));
}
// A technique's path: one piece per step, filled as far as you have come (trainProgress)
const trainPathHtml = (p) =>
  `<span class="tpath" role="img" aria-label="${esc(tr("{k} of {n} steps", { k: p.done, n: p.n }))}">` +
  Array.from({ length: p.n }, (_, i) => `<i>${i < p.done ? "<b></b>" : i === p.done && p.part ? `<b style="width:${Math.round(p.part * 100)}%"></b>` : ""}</i>`).join("") +
  `</span>`;
// The techniques with their path; each row starts a set
function trainListHtml() {
  const log = trainLog();
  return TT.targets()
    .map(
      (L) =>
        `<button type="button" class="drow trow" data-train="${L}"><span class="dname">${esc(TT.targetName(L))}` +
        `<small>${esc(tr("Next: {what}", { what: trainStepLabel(L, trainStep(L, log)).toLowerCase() }))}</small></span>` +
        trainPathHtml(trainProgress(L, log)) +
        `</button>`,
    )
    .join("");
}
function bindTrainList(root) {
  root.querySelectorAll("[data-train]").forEach((x) => (x.onclick = () => trainStart(trainTarget(x.dataset.train), "practice")));
}
// The practice screen: the suggestion first, then every technique
function renderPractice() {
  const sg = practiceSuggest();
  const waits = trainWaits();
  $("practiceBody").innerHTML =
    (waits ? `<button class="primary big" type="button" id="dcGoOn">${esc(tr("Go on: {what}", { what: waits }))}</button>` : "") +
    `<button class="${waits ? "secondary" : "primary"} big" type="button" id="dcSuggest">${esc(practiceName(sg.L))}</button>` +
    `<p class="sub">${
      !trainable(sg.L)
        ? tr("The easy numbers are where you have most to gain: play a game a little below your level")
        : sg.why === "skill"
          ? tr("Where you were held up most")
          : sg.why === "campaign"
            ? tr("The campaign's next step")
            : tr("Five boards, a few minutes")
    }</p>` +
    `<h3 class="dhead">${tr("Techniques")}</h3><p class="sub">${tr("Five boards, one after another, each with the technique as a step to find on your own. What-ifs and chains start with following one. The bar is how far you have come, from the first boards to positions from your own games.")}</p>` +
    `<div class="dlist">${trainListHtml()}</div>`;
  const b = $("practiceBody");
  bindTrainList(b);
  b.querySelector("#dcSuggest").onclick = () => practise(sg.L);
  if (waits) b.querySelector("#dcGoOn").onclick = () => go("game");
}
// For the statistics (Technique tab): how far you have come with each technique, once you have trained
function trainPanel() {
  if (!trainLog().some(counted)) return "";
  return (
    `<div class="panelcard"><h3>${tr("Practice")}</h3>` +
    tldr(
      esc(tr("How far you have come with each technique.")),
      esc(tr("Each piece of the bar is a step, from the first boards to positions from your own games. You pass one by finding the technique on your own, without a hint and without a wrong number on the way. Under the name: where your next boards start. Tap one to train it.")),
    ) +
    `<div class="dlist">${trainListHtml()}</div></div>`
  );
}
