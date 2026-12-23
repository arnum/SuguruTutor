// Drawing: grid, number buttons and status line.

function value(i) {
  return P.givens[i] || entries[i];
}
const boardFull = () => P.givens.every((g, i) => g || entries[i]);
function conflicts() {
  const bad = new Set();
  for (let i = 0; i < G.n; i++) {
    const v = value(i);
    if (!v) continue;
    if (v > regionSize[i]) bad.add(i); // larger than the region (only possible with "Allow all numbers")
    for (const j of peerSets[i])
      if (value(j) === v) {
        bad.add(i);
        bad.add(j);
      }
  }
  return bad;
}
// Rule breaks are shown at once (default), or only when the board is full or after "Check for errors"
const rulesShown = () => settings.liveErrors !== false || checked || boardFull();
// The rule your number in a cell breaks, in words, or null
const ruleSaid = (i) => (entries[i] ? GAME.ruleNow({ G, region: P.region }, P.givens.map((g, k) => g || entries[k]), i, entries[i], cellName) : null);
const NOTE_POS5 = { 1: [24, 24], 2: [76, 24], 3: [50, 50], 4: [24, 76], 5: [76, 76] };
const NOTE_POS4 = { 1: [30, 30], 2: [70, 30], 3: [30, 70], 4: [70, 70] }; // a 4×4 Sudoku: two by two, like its boxes
const NOTE_POS6 = { 1: [22, 30], 2: [50, 30], 3: [78, 30], 4: [22, 72], 5: [50, 72], 6: [78, 72] };
const NOTE_POS9 = { 1: [22, 26], 2: [50, 26], 3: [78, 26], 4: [22, 54], 5: [50, 54], 6: [78, 54], 7: [22, 82], 8: [50, 82], 9: [78, 82] };
let NOTE_POS = NOTE_POS5;

// How each cell of the board in play looks: a number in red (it breaks a rule, or a check found it wrong: crossed out too), and
// what lies behind it: the selected cell, those it sees, and those with the same number (not while a hint is shown)
function cellLooks(values, hinting) {
  const bad = rulesShown() ? conflicts() : new Set(),
    color = {},
    crossed = new Set(),
    fill = {},
    sees = !hinting && settings.peers && selected >= 0 ? peerSets[selected] : new Set(),
    same = !hinting && settings.same && selected >= 0 ? value(selected) : 0;
  for (let i = 0; i < G.n; i++) {
    const wrong = !P.givens[i] && entries[i] && checked && entries[i] !== P.solution[i];
    if (values[i] && (bad.has(i) || wrong)) color[i] = "var(--bad)";
    if (wrong) crossed.add(i);
    if (chainOn()) {
      // Colours: no selection (a tap colours); the number chosen is picked out where it is placed
      if (chainD && values[i] === chainD) fill[i] = "var(--same)";
    } else if (i === selected) fill[i] = "var(--sel)";
    else if (same && values[i] === same) fill[i] = "var(--same)";
    else if (sees.has(i) && !P.givens[i]) fill[i] = "var(--peer)";
  }
  return { color, crossed, fill };
}
// The game board, drawn by the shared drawing code (draw.js): the player's numbers and notes, the selection with its
// neighbours and matching numbers, rule breaks, and a hint's view on top
function renderGrid() {
  if (!P) return;
  const hv = hint && hint.data ? hint.data.views[hint.k] : null,
    values = P.givens.map((g, i) => g || entries[i]),
    { color, crossed, fill } = cellLooks(values, !!hv);
  // a Suppose: its numbers in its colour (a rule break stays red), the assumption ringed (suppose.js)
  const sl = !hv && supLayer();
  if (sl) for (const i in sl.color) if (!color[i]) color[i] = sl.color[i];
  const parts = boardParts(
    { rows: G.rows, cols: G.cols, region: P.region, givens: P.givens, values, color, crossed, notes, reveal: reveal ? P.solution : null, maxR: P.maxRegion },
    Object.assign(viewLayers(hv), hv ? {} : chainLayer(), sl ? { supRing: sl.ring, side: sl.side } : {}, hv ? {} : trainMarks(), {
      fill,
      dashed: hintCell,
      ring: selected >= 0 && !chainOn() ? { c: selected } : null,
      flash: solved,
      aria: true,
    }),
  );
  svg.setAttribute("viewBox", parts.viewBox);
  // the board's aspect ratio, so the layout can size it to the screen (see "iPhone and iPad" in app.css)
  svg.parentNode.style.setProperty("--ar", parts.ratio.toFixed(4));
  svg.innerHTML = parts.inner;
}
// The number buttons
function renderDigits() {
  const pad = $("pad"),
    top = P.maxRegion || 5,
    colours = chainOn() && !solved, // the numbers choose the number to colour, whatever cell is selected
    max = selected >= 0 ? digitMax(selected) : top,
    none = selected < 0 && !solved, // they look off, and a tap says why (play.js input)
    locked = selected < 0 || !!P.givens[selected] || solved;
  pad.innerHTML = "";
  pad.style.setProperty("--padn", top);
  pad.style.setProperty("--padl", top > 6 ? Math.ceil(top / 2) : top); // in landscape 1-9 go in two rows (see app.css)
  pad.classList.toggle("notes", noteMode);
  pad.classList.toggle("chain", chainOn());
  pad.classList.toggle("suparm", supArmed);
  for (let d = 1; d <= top; d++) {
    const b = document.createElement("button"),
      chosen = colours ? chainD === d : !locked && !noteMode && entries[selected] === d, // the cell's number, or the one to colour
      noted = !colours && !locked && noteMode && !!(notes[selected] & (1 << d));
    b.type = "button";
    b.id = "pad-" + d;
    b.textContent = d;
    b.dataset.d = d;
    if (!colours && none) b.setAttribute("aria-disabled", "true");
    else if (!colours) b.disabled = locked || d > max;
    if (chosen || noted) b.classList.add("cur");
    if (chosen) b.setAttribute("aria-pressed", "true");
    pad.appendChild(b);
  }
}
// What the pencil does to the grade, on its button (core.js penStake)
function renderStake() {
  const stake = penStake(),
    sb = $("penStake"),
    say = !stake
      ? ""
      : stake.used
        ? tr("This game now counts as played with pencil: {a}.", { a: dec(stake.pen) })
        : tr("With pencil the puzzle counts as {a} instead of {b}.", { a: dec(stake.pen), b: dec(stake.nopen) });
  sb.hidden = !stake;
  sb.textContent = stake ? dec(stake.pen) : "";
  sb.classList.toggle("used", !!(stake && stake.used));
  $("noteBtn").title = say;
  $("noteBtn").setAttribute("aria-label", tr("Pencil") + (say ? ". " + say : ""));
}
// The line below the numbers: the colours' or Suppose's hint; guidance on use (tap a cell, which numbers a cell can have,
// etc.) only for new players (the first BEGINNER_GAMES games), not for those who know the game
function padHintText() {
  if (solved) return "";
  if (chainOn()) return chainPadHint();
  if (!beginner()) return "";
  if (noteMode) return ""; // the pencil's bar says it (autopen.js)
  const first = !games.some((g) => g.solved); // the rules, until you have solved a puzzle
  if (selected < 0) return first ? GAME.rulesFirst(P.maxRegion) : tr("Tap a cell.");
  if (P.givens[selected]) return tr("This number is given. Tap an empty cell.");
  if (!entries[selected]) return first ? GAME.rulesCell(regionSize[selected]) : GAME.cellRange(digitMax(selected));
  const broken = rulesShown() && ruleSaid(selected);
  if (broken) return broken;
  return tr("The cell has {v}.", { v: entries[selected] });
}
// Which tools this game has, and which can be used now
function renderTools() {
  const trial = meta && meta.trial,
    off = {
      noteBtn: solved,
      chainBtn: solved,
      eraseBtn: solved || chainOn(), // the colours have their own Clear
      undoBtn: solved || !undoStack.length,
      hintBtn: solved, // (in a Suppose it says that you end it first)
    };
  for (const id in off) $(id).disabled = !!off[id];
  $("hintBtn").hidden = !!(meta && (meta.camp || trial)); // the campaign and the timed trials have no hints
  $("noteBtn").hidden = $("chainBtn").hidden = !!trial; // ... and a trial has no pencil, nor colours, nor Suppose
  $("eraseBtn").hidden = $("undoBtn").hidden = !!(trial && trial.fl === "hard"); // hardcore: nothing to correct
}
function renderPad() {
  if (!P) return;
  renderDigits();
  renderStake();
  $("padhint").textContent = padHintText();
  $("noteBtn").setAttribute("aria-pressed", noteMode);
  renderChain(); // the colours' button and bar (chains.js)
  renderPenBar(); // the pencil's bar with Autopencil (autopen.js)
  renderSup(); // Suppose's button and bar (suppose.js)
  renderTools();
  renderDone();
}
// A finished board, once its result has been shown: the result again and the next puzzle, where the numbers and tools were
function renderDone() {
  const done = solved && !!doneSheet;
  $("v-game").classList.toggle("done", done);
  $("doneBar").hidden = !done;
  $("doneNew").hidden = !!(meta && (meta.camp || meta.trial)); // (their result has the next step)
  if (done) $("doneNew").textContent = tr("New puzzle") + " · " + newSameLabel();
}
// What the game is, under the band and grade: the mode (and its technique where that is the point: Learn, training and
// the campaign; elsewhere the technique would give the puzzle away), or the daily puzzle; nothing in Manual
function gameSubText(m = meta) {
  if (!m) return "";
  if (m.train) return tr("Training · {tech}", { tech: TT.targetLower(m.train.L) });
  if (m.camp) return tr("Campaign · {tech}", { tech: TT.lower(m.camp.L) });
  if (m.trial) return modeName("trial") + " · " + trialName(m.trial.fl);
  if (m.daily) return tr("Daily");
  if (m.mode === "learn" && m.modeL) return modeName("learn") + " · " + TT.lower(m.modeL);
  return m.mode ? modeName(m.mode) : "";
}
// The header holds the band word and the grade only (2 Dec. 2026: no technique, peak and load, nor grade dots)
function renderStatus() {
  if (!P) return;
  const lv = pBand(P);
  $("levelPill").innerHTML =
    `${esc(BAND[lv])} <span class="val">${levelValue(P)}</span><svg class="i" viewBox="0 0 24 24">${IC.info}</svg>`;
  $("gameSub").textContent = gameSubText();
  $("status").innerHTML =
    (P.seed != null && P.target && pTargetBand(P) !== P.target && !P.startAt ? `<span class="wanted">${tr("wanted {g}", { g: P.target })}</span>` : "") +
    (meta && meta.hints ? `<span>${meta.hints === 1 ? tr("1 hint") : tr("{n} hints", { n: meta.hints })}</span>` : "") +
    (meta && meta.trial
      ? `<span class="timer${meta.trial.lim * 1000 - elapsed() < 30000 ? " short" : ""}" id="timer">${fmt(Math.max(0, meta.trial.lim * 1000 - elapsed()))}</span>` // the time left
      : settings.timer
        ? `<button type="button" class="timer tap" id="timer" aria-label="${esc(tr("Pause"))}">${fmt(elapsed())}</button>`
        : `<span class="timer" id="timer" hidden></span>`);
  const tb = $("timer");
  if (tb && tb.tagName === "BUTTON") tb.onclick = () => setPause(!paused); // tap the clock: pause
  renderPause();
  renderTrain();
}
function renderAll() {
  if (!P) return;
  renderGrid();
  renderPad();
  renderStatus();
  renderHint();
}
function setMsg(text, kind) {
  const m = $("msg");
  m.textContent = text;
  m.className = "msg " + (kind || "");
}

// ---------- input, shared by the main game and the small boards (the campaign's examples, the guides)
// Fast taps: we react to pointerdown, not click. A click needs the finger to be lifted on the same element,
// and both the number buttons and the grid are redrawn after every tap, so fast taps got lost.
function fastTap(node, fn) {
  node.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    fn(e);
  });
  node.addEventListener("click", (e) => {
    if (e.detail === 0) fn(e);
  }); // keyboard and screen reader
}
// The cell under a tap on a board drawing. Every board (the game's and the small ones) puts cell (0,0) at 0,0 with
// 100 units per cell; the viewBox says where the margin is.
function svgCellAt(svg, cols, rows, e) {
  const r = svg.getBoundingClientRect(),
    vb = svg.viewBox.baseVal;
  const x = ((e.clientX - r.left) / r.width) * vb.width + vb.x,
    y = ((e.clientY - r.top) / r.height) * vb.height + vb.y;
  const c = Math.floor(x / 100),
    row = Math.floor(y / 100);
  return x < 0 || y < 0 || c >= cols || row >= rows ? -1 : row * cols + c;
}

// ---------- Region colours (setting "regionTint", off by default): every region gets one of six faint tints, and
// regions that share an edge never get the same one (Sudoku's boxes end up in two alternating tints). Used by the game
// board and the small boards (miniBoard). Colours are in app.css (--rt0..5, and --rtg0..5 for given cells).
const tintCache = new Map();
function regionTints(region, rows, cols) {
  const key = rows + "x" + cols + ":" + Array.from(region).join(",");
  if (tintCache.has(key)) return tintCache.get(key);
  const nb = new Map(),
    add = (a, b) => {
      if (a === b) return;
      if (!nb.has(a)) nb.set(a, new Set());
      if (!nb.has(b)) nb.set(b, new Set());
      nb.get(a).add(b);
      nb.get(b).add(a);
    };
  for (let i = 0; i < rows * cols; i++) {
    if (!nb.has(region[i])) nb.set(region[i], new Set());
    if ((i % cols) + 1 < cols) add(region[i], region[i + 1]);
    if (i + cols < rows * cols) add(region[i], region[i + cols]);
  }
  // DSatur: colour the region with the most differently coloured neighbours first, with the lowest free colour
  const col = new Map();
  while (col.size < nb.size) {
    let best = null,
      bs = -1,
      bd = -1;
    for (const [r, ns] of nb) {
      if (col.has(r)) continue;
      const sat = new Set([...ns].filter((x) => col.has(x)).map((x) => col.get(x))).size;
      if (sat > bs || (sat === bs && ns.size > bd)) (best = r), (bs = sat), (bd = ns.size);
    }
    const used = new Set([...nb.get(best)].map((x) => col.get(x)));
    let c = 0;
    while (used.has(c) && c < 5) c++;
    col.set(best, c);
  }
  tintCache.set(key, col);
  if (tintCache.size > 50) tintCache.delete(tintCache.keys().next().value);
  return col;
}
// The resting colour of a cell: the cell or given colour, or with region colours on, its region's tint
function baseFill(i, region, rows, cols, given) {
  if (!settings.regionTint || !region) return given ? "var(--given)" : "var(--cell)";
  const t = regionTints(region, rows, cols).get(region[i]);
  return `var(--rt${given ? "g" : ""}${t})`;
}
