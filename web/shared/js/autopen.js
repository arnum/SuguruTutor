// The pencil's marks: Autopencil, what your marks say (the hints start from them), and what you crossed out (on the record).
//
// Autopencil (17 Dec. 2026; as the New York Times' auto-candidate mode). While it is on, every empty cell shows the numbers
// it can still have by the numbers on the board: 1 to its region's size (Sudoku: 1 to 9), less the numbers in the cells a
// placed number rules out (peerSets: the cells around it and its region; Sudoku: its row, column and box). Nothing more is
// worked out for you: no neighbour elimination, no pairs or triples. The marks are worked out again after every change, so a
// number that is erased gives its marks back. A mark you take away yourself stays away: autoX keeps, per cell, the numbers
// it does not show (saved with the game, in the undo steps and in Suppose's base). The switch is in them too: Undo takes it
// back, as anything else that changes the board, and a Suppose dropped has the board as it was. Switched on, it keeps the
// marks you already have where a cell has any and fills the rest; switched off, the marks stay as ordinary pencil marks. The
// switch is in the pencil's bar, for this game only (meta.autoOn): every game starts with it off (the user's decision, 17
// Dec. 2026). Recorded as its own aid, used as the pencil (the user's decision, 17 Dec. 2026): a game where it was on is
// marked meta.auto (g.auto), the aid "Autopencil" on the record (grade.js AIDS: between the pencil and Suppose, its own name
// and dot), and counts as played with pencil in the grade and the statistics (grade.js penUsed). It is there wherever the
// pencil is: games, the campaign and training boards. A timed trial has no pencil, so no Autopencil.
let autoX = [];
const autoOn = () => !!meta && !!meta.autoOn && !meta.trial;
const autoSet = (on) => (meta.autoOn = on ? 1 : undefined);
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
// a mark you write in the pencil (play.js input): with Autopencil on, it is no longer crossed out
function markOn(i, d) {
  notes[i] |= 1 << d;
  if (autoOn()) autoX[i] = (autoX[i] || 0) & ~(1 << d);
}
// Marks you take away: with the pencil, Erase on a cell's marks with Autopencil on, a Suppose that failed, a hint's step
// (byHint). With Autopencil on they stay away, and they are on the record, if the board still allowed them: one it had ruled out is tidying.
// Returns the marks that were there.
function crossOut(i, mask, byHint) {
  const can = autoMarks(i),
    had = notes[i] & mask,
    out = had & can;
  notes[i] &= ~mask;
  if (autoOn()) autoX[i] = (autoX[i] || 0) | (mask & can);
  for (let d = 1; d <= 9; d++) if (out & (1 << d)) markEvent(i * 16 + d, byHint);
  return had;
}
// The marks you take away are on the record (22 Dec. 2026), each at its time: { x: cell * 16 + number, t }, with h: 1 by a hint;
// put back: { x: minus the same }. Inside a Suppose nothing is on the record yet: it waits in the layer (sup.xs), and what it
// comes to goes on the record if you keep it (suppose.js supEnd).
function markEvent(x, byHint) {
  if (sup) sup.xs.push(x);
  else meta.moves.push(Object.assign({ x, t: elapsed() }, byHint ? { h: 1 } : null));
}
// The marks you took away that are still away (cell * 16 + number)
function marksTaken() {
  const s = new Set();
  const say = (x) => (x > 0 ? s.add(x) : s.delete(-x));
  for (const m of meta.moves) if (m.x) say(m.x);
  if (sup) sup.xs.forEach(say);
  return [...s];
}
// The record brought to say that these are away and no others: after Undo, Start over, and a Suppose you keep
function marksRecord(taken) {
  const now = marksTaken();
  for (const k of taken) if (!now.includes(k)) markEvent(k);
  for (const k of now) if (!taken.includes(k)) markEvent(-k);
}
// A mark that is on the board again is put back (play.js afterChange)
function marksBack() {
  for (const k of marksTaken()) if (notes[k >> 4] & (1 << (k & 15))) markEvent(-k);
}
// What you have ruled out, a mask per cell: the marks you took away that are still away, where the board allows the number.
// A mark you never wrote says nothing: whoever writes a number in its only two places has not ruled out the others there.
// Nor does a cell without marks, by hand or with Erase: no number at all is never what you mean.
function marksOut() {
  const out = notes.map(() => 0);
  for (const k of marksTaken()) if (notes[k >> 4]) out[k >> 4] |= autoMarks(k >> 4) & (1 << (k & 15));
  return out;
}
// The cells where you ruled out the right number (a hint and "Check for errors" say so first)
const marksWrong = () => marksOut().flatMap((m, i) => (m & (1 << P.solution[i]) ? [i] : []));
// Where a hint starts, once no right number is ruled out (tutor.js easiest); null without marks on the board
const marksCut = () => (notes.some(Boolean) ? marksOut() : null);
// a game loaded or started (store.js): its crossings, and the marks if Autopencil is on
function autoLoad(saved) {
  autoX = saved && saved.length === G.n ? saved.slice() : new Array(G.n).fill(0);
  autoSync();
}
const autoSave = () => (autoX.some(Boolean) ? autoX.slice() : undefined);
function autoToggle() {
  if (solved || !meta || meta.trial) return;
  pushUndo();
  autoSet(!meta.autoOn);
  // switched on, a cell with marks keeps the ones it has: the others stay hidden there (a hint does not count them as ruled out)
  if (meta.autoOn) autoX = autoX.map((x, i) => (notes[i] ? x | (autoMarks(i) & ~notes[i]) : x));
  afterChange();
}
// the pencil's bar (shown while the pencil is on, board.js renderPad)
function renderPenBar() {
  const on = noteMode && !solved && !!meta && !meta.trial,
    a = autoOn();
  $("penBar").hidden = !on;
  if (!on) return;
  $("autoBtn").setAttribute("aria-pressed", a);
  $("penHint").innerHTML = `${esc(tr("Pencil"))} <span>${esc(a ? tr("the marks follow the board") : beginner() ? tr("tap numbers for small notes") : tr("your own marks"))}</span>`;
}
$("autoBtn").onclick = autoToggle;
$("penHelpBtn").onclick = () => openToolGuide("pencil"); // the guide to the pencil, the colours and Suppose (toolguide.js)
