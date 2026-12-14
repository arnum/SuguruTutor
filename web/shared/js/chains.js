// The colours (7 Dec. 2026; before, "Chains" with four tools: colour A, colour B, strong and weak links): two
// highlighters, nothing more. A colour means what you say it means, so the app adds no logic to it.
//   With Colours on, choose a number on the pad: its marks stand out, and a tap anywhere in a cell cycles that number
//   there: no colour → A → B → no colour. With no number chosen the tap is for the cell itself. A on a mark is a disc, B a
//   square; on a cell, a frame.
//   Where the marks are far enough apart for a finger (small boards, large screens) or with a mouse, a mark can be tapped
//   directly too, with no number chosen. On the larger boards they are not (12 px apart on an 8×10 board on a phone), so
//   there the number always comes from the pad (14 Dec. 2026; before, the nearest mark was taken, or the cell).
//   The links went (decided 3 Dec. 2026): they made the tool hard to use. Saved games with links drop them.
// Colours are not pencil (they do no work, so the game keeps the grade without pencil): they are counted on their own
// (meta.col, the aid "colours", core.js aidOf). A timed trial has none. Hidden while a hint is shown, saved with the
// game, undone with Undo. With the pencil's help on (settings), a placed number takes its colour off the marks it removes.

let chainTool = null, // null (off) | "" (on)
  chainD = 0, // the number chosen on the pad (0: none)
  chainState = { col: {} }; // col: { cell*16+d: 1 (A) | 2 (B); d 0: the cell }

const chainKey = (c, d) => c * 16 + d;
const chainOn = () => chainTool !== null;
const chainEmpty = () => !Object.keys(chainState.col).length;
function chainLoad(saved) {
  chainState = { col: saved && saved.col ? Object.assign({}, saved.col) : {} };
  chainTool = null;
  chainD = 0;
}
const chainSnapshot = () => ({ col: Object.assign({}, chainState.col) });
function chainRestore(s) {
  if (s) chainState = { col: s.col || {} };
}
// a number placed: with the pencil's help on, its marks go from the cells around it, and so do their colours
function chainPlaced(cell, d) {
  if (!penHelp()) return;
  for (const j of peerSets[cell]) delete chainState.col[chainKey(j, d)];
}
// a cell erased or the board started over (its own colour stays: it is yours to clear)
function chainClearCell(cell) {
  for (let d = 1; d <= 9; d++) delete chainState.col[chainKey(cell, d)];
}
function chainClearAll() {
  chainState = { col: {} };
}

// ---------- Input
function chainToggle() {
  if (solved || (meta && meta.trial)) return;
  if (chainOn()) chainTool = null;
  else {
    if (typeof supArmed !== "undefined" && supArmed) supArm(false);
    chainTool = "";
    chainD = 0;
    noteMode = false;
  }
  renderChain();
  renderPad();
  renderGrid();
}
// a number button: choose the number (again: none)
function chainPad(d) {
  chainD = chainD === d ? 0 : d;
  renderChain();
  renderPad();
  renderGrid();
}
// Can the marks be tapped one by one? Their smallest distance on the screen against what a finger can tell apart
const CHAIN_FINGER = 20; // px
function chainMarksFit(e) {
  if (e && e.pointerType ? e.pointerType === "mouse" : !(window.matchMedia && matchMedia("(pointer: coarse)").matches)) return true;
  const pos = Object.values(notePos(P.maxRegion || 5)).filter(Boolean),
    gap = Math.min(...pos.flatMap((p, i) => pos.slice(0, i).map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))));
  return (gap * svg.getBoundingClientRect().width) / svg.viewBox.baseVal.width >= CHAIN_FINGER;
}
// Which pencil mark a tap hit: the nearest mark drawn in the cell (or coloured) within reach, else 0 (the cell itself)
function chainMarkAt(cell, e) {
  if (!e || e.clientX == null || !chainMarksFit(e)) return 0;
  const r = svg.getBoundingClientRect(),
    vb = svg.viewBox.baseVal,
    x = ((e.clientX - r.left) / r.width) * vb.width + vb.x - (cell % G.cols) * 100,
    y = ((e.clientY - r.top) / r.height) * vb.height + vb.y - Math.floor(cell / G.cols) * 100,
    pos = notePos(P.maxRegion || 5);
  let best = 0,
    bd = 26 * 26; // within 26 units of the mark's middle (a cell is 100)
  for (let d = 1; d <= 9; d++) {
    if (!pos[d] || !(notes[cell] & (1 << d) || chainState.col[chainKey(cell, d)])) continue;
    const dd = (pos[d][0] - x) ** 2 + (pos[d][1] - y) ** 2;
    if (dd < bd) (bd = dd), (best = d);
  }
  return best;
}
function chainTap(cell, e) {
  if (solved) return;
  if (value(cell) && chainD) return setMsg(tr("Colours go on the pencil marks of empty cells, or on the cells themselves."), "warn");
  const d = value(cell) ? 0 : chainD ? (chainD <= digitMax(cell) ? chainD : -1) : chainMarkAt(cell, e);
  if (d < 0) return setMsg(tr("This cell cannot be {v}.", { v: chainD }), "warn");
  const k = chainKey(cell, d),
    next = ((chainState.col[k] || 0) + 1) % 3; // no colour → A → B → no colour
  pushUndo();
  if (next) {
    chainState.col[k] = next;
    meta.col = (meta.col || 0) + 1;
  } else delete chainState.col[k];
  setMsg(d || !notes[cell] || chainMarksFit(e) ? "" : tr("The cell itself got the colour. To colour a number in it, choose the number first."), "");
  chainChanged();
}
function chainChanged() {
  renderGrid();
  renderPad();
  renderChain();
  clearTimeout(saveT);
  saveT = setTimeout(saveCurrent, 600);
}
function chainClear() {
  if (chainEmpty()) return;
  pushUndo();
  chainClearAll();
  setMsg(tr("Colours cleared. Undo brings them back."), "");
  chainChanged();
}

// ---------- Drawing
// what renderGrid adds to the board (nothing while a hint is shown)
function chainLayer() {
  if (chainEmpty() && !chainOn()) return {};
  return { ucol: chainState.col, noteDigit: chainOn() ? chainD : 0 };
}
function renderChain() {
  if (solved) chainTool = null;
  const on = chainOn(),
    bar = $("chainBar");
  $("chainBtn").setAttribute("aria-pressed", on);
  bar.hidden = !on;
  if (on)
    $("chainHint").innerHTML = `<i class="cmark a" aria-hidden="true"></i>A <i class="cmark b" aria-hidden="true"></i>B <span>${esc(chainMarksFit() ? tr("tap a mark or a cell") : tr("choose a number, then tap cells"))}</span>`;
  $("chainClear").disabled = chainEmpty();
}
// the line under the numbers while Colours is on (board.js)
function chainPadHint() {
  return chainD
    ? tr("Tap a cell to colour its {v}: once for A, twice for B, a third time to clear it.", { v: chainD })
    : chainMarksFit()
      ? tr("Tap a pencil mark: once for A, twice for B, a third time to clear it. Away from the marks, the cell itself gets the colour.")
      : tr("Choose a number, then tap the cells to colour it there. With no number chosen, the cell itself gets the colour.");
}

$("chainBtn").onclick = chainToggle;
$("chainClear").onclick = chainClear;
$("chainHelp").onclick = () => openToolGuide("colours"); // the guide to the pencil, the colours and Suppose (toolguide.js)
