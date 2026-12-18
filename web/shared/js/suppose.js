// Suppose (7 Dec. 2026): an assumption with one meaning only, "what if this cell is 4?". Tap Suppose, then a cell and its
// number: a layer goes over the board in the assumption's colour, and you play on as usual inside it (the pencil and its
// help work as on the board). You end it yourself, the app does not judge:
//   It fails     the cell loses the number (its pencil mark goes);
//   Keep         the layer's numbers become real;
//   Other way    both ways: the first way's numbers stay as small marks, and a second layer (its own colour) starts from
//                the board as it was, with the next number you place; it ends with It fails, Keep, Keep shared (the
//                numbers both ways give) or Drop;
//   Drop         back to the board as it was (Undo past the assumption does the same).
// A guess is not forbidden, but it is on the record: each use is logged in the moves at its place ({ sp: 1, c, v, c2, v2,
// t0, t, end, n }; numbers kept from it are placed with s: 1), counted in meta.sups (the aid "Suppose", core.js aidOf;
// the game gets the grade with Suppose, grade.js), and marked like a hint in the route analysis and Go through your game
// (route.js). Inside the layer, numbers are not moves. Not in a timed trial. A Suppose that was dropped without a number
// placed in it is not counted.
//
// The training of the what-ifs, the chains and both ways begins as tasks in Suppose (train.js): there the start can be
// given, and the end is checked ("Rule out" is only there).

let supArmed = false, // Suppose pressed: the next number placed starts the assumption
  sup = null; // the layer: { c, v, t0, base: { entries, notes, chain }, u, way: 1 | 2, n, first: { vals }, wait, c2, v2 }

const supOn = () => !!sup;
const supCol = (way) => (way === 2 ? "var(--supB)" : "var(--supA)");
function supLoad(saved) {
  sup = saved && saved.base ? saved : null;
  if (sup) sup.u = 0; // the undo steps are not saved: Undo now drops the layer
  supArmed = !!(sup && sup.wait);
}
const supSave = () => sup || undefined;
const supSnap = () => ({ entries: entries.slice(), notes: notes.slice(), chain: chainSnapshot(), auto: autoX.slice() });
function supSet(b) {
  entries = b.entries.slice();
  notes = b.notes.slice();
  if (b.auto) autoX = b.auto.slice(); // Autopencil's crossings (autopen.js)
  chainRestore({ col: Object.assign({}, (b.chain && b.chain.col) || {}) });
}

// ---------- Input
function supArm(on) {
  if (on && (solved || (meta && meta.trial))) return;
  supArmed = !!on;
  if (supArmed) {
    if (chainOn()) chainToggle();
    noteMode = false;
  }
  renderPad();
  renderGrid();
}
function supButton() {
  if (sup) return trainTask() ? undefined : setMsg(tr("End the Suppose first: It fails, Keep or Drop."), "warn");
  supArm(!supArmed);
}
// the number placed while armed: the assumption (the first way, or the other way)
function supStart(cell, d) {
  pushUndo();
  if (sup && sup.wait) {
    sup.c2 = cell;
    sup.v2 = d;
    sup.wait = false;
  } else sup = { c: cell, v: d, t0: elapsed(), base: supSnap(), way: 1, n: 0 };
  sup.u = undoStack.length;
  supArmed = false;
  entries[cell] = d;
  if (penHelp()) for (const j of peerSets[cell]) notes[j] &= ~(1 << d);
  chainPlaced(cell, d);
  checked = false;
  hintCell = -1;
  setMsg("", "");
  afterChange();
}
// the numbers that differ from the board before the assumption
function supDiff() {
  const out = [];
  for (let i = 0; i < G.n; i++) if (entries[i] !== sup.base.entries[i]) out.push(i);
  return out;
}
function supOther() {
  if (!sup || sup.way === 2) return;
  const vals = {};
  supDiff().forEach((i) => entries[i] && (vals[i] = entries[i]));
  sup.first = { vals };
  sup.way = 2;
  sup.wait = true;
  supSet(sup.base);
  undoStack.length = Math.max(0, sup.u - 1);
  sup.u = undoStack.length;
  supArmed = true;
  noteMode = false;
  setMsg(trainTask() ? "" : tr("The other way: choose a cell and the number to suppose."), "");
  // a training task with both starts given: the second one starts by itself (train.js)
  const t = trainTask();
  if (t && t.part === "follow") {
    selected = t.ways[1].c;
    return supStart(t.ways[1].c, t.ways[1].v);
  }
  afterChange();
}
// how: "fail" | "keep" | "shared" | "drop"
function supEnd(how) {
  if (!sup) return;
  const s = sup,
    t = elapsed(),
    c = s.way === 2 && s.c2 != null ? s.c2 : s.c,
    v = s.way === 2 && s.v2 != null ? s.v2 : s.v,
    layer = supSnap();
  undoStack.length = Math.max(0, s.u - 1); // the steps inside the layer go
  let msg = "";
  if (how === "keep" || how === "shared") {
    undoStack.push({ entries: s.base.entries.slice(), notes: s.base.notes.slice(), chain: s.base.chain, autoX: s.base.auto });
    if (how === "keep") supSet(layer);
    else {
      supSet(s.base);
      const vals = (s.first && s.first.vals) || {};
      for (const k in vals) {
        const i = +k;
        if (i === s.c || i === s.c2 || s.base.entries[i] || layer.entries[i] !== vals[k]) continue;
        entries[i] = vals[k];
        if (penHelp()) for (const j of peerSets[i]) notes[j] &= ~(1 << vals[k]);
      }
    }
  } else {
    supSet(s.base);
    if (how === "fail" && !s.wait) {
      undoStack.push({ entries: s.base.entries.slice(), notes: s.base.notes.slice(), chain: s.base.chain, autoX: s.base.auto });
      const had = notes[c] & (1 << v);
      notes[c] &= ~(1 << v);
      autoCross(c, 1 << v); // with Autopencil on, the mark stays away (autopen.js)
      msg = had ? tr("It fails: not {v} there. Its pencil mark is gone.", { v }) : tr("It fails: not {v} there.", { v });
    }
  }
  sup = null;
  supArmed = false;
  const kept = how === "keep" || how === "shared" ? [] : null;
  if (kept) for (let i = 0; i < G.n; i++) if (entries[i] !== s.base.entries[i]) kept.push(i);
  if (how === "keep") msg = tr("Kept: the numbers are yours now.");
  if (how === "shared") msg = kept.length ? tr("Kept what both ways give: {n} numbers.", { n: kept.length }) : tr("The two ways give no number in common.");
  if (how === "drop") msg = tr("Dropped: the board is as it was.");
  // on the record: each use at its place, and the numbers kept from it
  if (how !== "drop" || s.n || s.first) {
    meta.sups = (meta.sups || 0) + 1;
    const e = { sp: 1, c: s.c, v: s.v, t0: s.t0, t, end: how, n: s.n };
    if (s.c2 != null) Object.assign(e, { c2: s.c2, v2: s.v2 });
    meta.moves.push(e);
    (kept || []).forEach((i) => meta.moves.push(entries[i] ? { c: i, v: entries[i], t, s: 1 } : { c: i, v: 0, t }));
  }
  checked = false;
  hintCell = -1;
  pendingOverwrite = null;
  afterChange();
  if (!solved) setMsg(msg, "");
}

// ---------- Drawing
// what renderGrid adds: the layer's numbers in its colour, the assumption ringed, the first way as small marks
function supLayer() {
  if (!sup) return null;
  const col = supCol(sup.way),
    color = {},
    ring = {},
    side = {};
  if (!sup.wait) {
    for (let i = 0; i < G.n; i++) if (entries[i] && entries[i] !== sup.base.entries[i]) color[i] = col;
    ring[sup.way === 2 ? sup.c2 : sup.c] = col;
  }
  if (sup.first) for (const k in sup.first.vals) if (!entries[k] || sup.wait) side[k] = [sup.first.vals[k], supCol(1)];
  return { color, ring, side };
}
function renderSup() {
  const bar = $("supBar"),
    btn = $("supBtn");
  btn.setAttribute("aria-pressed", !!(sup || supArmed));
  btn.hidden = !!(meta && meta.trial);
  btn.disabled = solved;
  const task = trainTask(), // a training task: its words, and only the ends that are judged (train.js)
    ways = trainSup();
  bar.hidden = (!sup && !task) || solved;
  const box = svg.parentNode;
  box.classList.toggle("supon", !!sup && !solved);
  if (sup) $("v-game").style.setProperty("--supc", supCol(sup.way)); // the frame and the bar, in the way's colour
  const show = (id, on) => ($(id).hidden = !on);
  show("supFail", sup && !sup.wait && ways < 2);
  show("supKeep", sup && !sup.wait && !ways);
  show("supShared", sup && sup.way === 2 && !sup.wait && !task);
  show("supBoth", sup && sup.way === 2 && !sup.wait && ways === 2);
  show("supOther", sup && sup.way === 1 && ways !== 1);
  show("supDrop", sup);
  $("supWhat").parentNode.classList.toggle("asks", !sup);
  if (ways && (sup || task)) $("supWhat").innerHTML = (sup && !sup.wait ? `<i class="supdot" style="background:${supCol(sup.way)}" aria-hidden="true"></i>` : "") + `<span>${esc(trainAsk())}</span>`;
  if (!sup || ways) return;
  const v = sup.way === 2 && !sup.wait ? sup.v2 : sup.v;
  $("supWhat").innerHTML = sup.wait
    ? esc(tr("The other way: choose a cell and the number to suppose. The first way's numbers are the small ones."))
    : `<i class="supdot" style="background:${supCol(sup.way)}" aria-hidden="true"></i>` +
      esc(sup.way === 2 ? tr("The other way: the ringed {v}. Play on, then end it.", { v }) : tr("Suppose the ringed {v}. Play on, then end it.", { v }));
}
// the line under the numbers while armed (board.js)
const supPadHint = () => tr("Suppose: choose an empty cell and the number to try.");

$("supBtn").onclick = supButton;
$("supFail").onclick = () => (trainSup() ? trainFails() : supEnd("fail"));
$("supBoth").onclick = trainBoth;
$("supKeep").onclick = () => supEnd("keep");
$("supShared").onclick = () => (trainSup() ? trainShared() : supEnd("shared"));
$("supOther").onclick = supOther;
$("supDrop").onclick = () => (trainTask() ? trainDrop() : supEnd("drop"));
