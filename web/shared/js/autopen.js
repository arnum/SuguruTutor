// Autopencil (17 Dec. 2026; as the New York Times' auto-candidate mode). While it is on, every empty cell shows the numbers
// it can still have by the numbers on the board: 1 to its region's size (Sudoku: 1 to 9), less the numbers in the cells
// a placed number rules out (peerSets: the cells around it and its region; Sudoku: its row, column and box). Nothing more
// is worked out for you: no neighbour elimination, no pairs or triples. The marks are worked out again after every change,
// so a number that is erased gives its marks back. A mark you take away yourself stays away: autoX keeps, per cell, the
// numbers you crossed out while Autopencil was on (saved with the game, in the undo steps and in Suppose's base).
// Switched on, it keeps the marks you already have where a cell has any and fills the rest; switched off, the marks
// stay as ordinary pencil marks. The switch is in the pencil's bar, for this game only (meta.autoOn): every game starts
// with it off (the user's decision, 17 Dec. 2026; before, the same day, it was a setting kept from game to game, so every
// later game was recorded as Autopencil from its start).
// Recorded as its own aid, used as the pencil (the user's decision, 17 Dec. 2026): a game where it was on is marked
// meta.auto (g.auto), the aid "Autopencil" on the record (core.js AID: between the pencil and Suppose, its own name and
// dot), and counts as played with pencil in the grade and the statistics (core.js penUsed). It is there wherever the
// pencil is: games, the campaign and training boards. A timed trial has no pencil, so no Autopencil.
let autoX = [];
const autoOn = () => !!meta && !!meta.autoOn && !meta.trial;
// the numbers cell i can have by the numbers on the board (yours, wrong ones too, and the givens): a bit per number
function autoMarks(i) {
  if (value(i)) return 0;
  let m = 0;
  for (let d = 1; d <= regionSize[i]; d++) m |= 1 << d;
  for (const j of peerSets[i]) {
    const v = value(j);
    if (v) m &= ~(1 << v);
  }
  return m;
}
// the marks as the board has them now, less what you crossed out (play.js afterChange, and when it is switched on)
function autoSync() {
  if (!autoOn() || solved) return;
  meta.auto = 1;
  for (let i = 0; i < G.n; i++) notes[i] = autoMarks(i) & ~(autoX[i] || 0);
}
// a mark you toggled in the pencil (play.js input): taken away, it stays away; put back, it is a mark again
function autoNoted(i, d) {
  if (!autoOn()) return;
  const b = 1 << d;
  autoX[i] = notes[i] & b ? (autoX[i] || 0) & ~b : (autoX[i] || 0) | b;
}
// a mark taken away by something you did (Erase on a cell's marks, a Suppose that failed): it stays away
function autoCross(i, mask) {
  if (autoOn() && mask) autoX[i] = (autoX[i] || 0) | mask;
}
// a game loaded or started (store.js): its crossings, and the marks if Autopencil is on
function autoLoad(saved) {
  autoX = saved && saved.length === G.n ? saved.slice() : new Array(G.n).fill(0);
  autoSync();
}
const autoSave = () => (autoX.some(Boolean) ? autoX.slice() : undefined);
function autoToggle() {
  if (solved || !meta || meta.trial) return;
  meta.autoOn = meta.autoOn ? undefined : 1;
  if (meta.autoOn) {
    // the marks you have stay: in a cell with marks, the numbers you did not mark count as crossed out
    for (let i = 0; i < G.n; i++) if (notes[i] && !value(i)) autoX[i] = (autoX[i] || 0) | (autoMarks(i) & ~notes[i]);
    autoSync();
  }
  saveCurrent();
  renderGrid();
  renderPad();
}
// the pencil's bar (shown while the pencil is on, board.js renderPad)
function renderPenBar() {
  const on = noteMode && !solved && !!meta && !meta.trial,
    a = autoOn();
  $("penBar").hidden = !on;
  if (!on) return;
  $("autoBtn").setAttribute("aria-pressed", a);
  $("penHint").innerHTML = `${esc(tr("Pencil"))} <span>${esc(a ? tr("the marks follow the board") : tr("your own marks"))}</span>`;
}
$("autoBtn").onclick = autoToggle;
$("penHelpBtn").onclick = () => openToolGuide("pencil"); // the guide to the pencil, the colours and Suppose (toolguide.js)
