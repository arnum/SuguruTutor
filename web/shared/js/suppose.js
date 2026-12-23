// Suppose (7 Dec. 2026): an assumption with one meaning only, "what if this cell is 4?". Tap Suppose, then a cell and its
// number: a layer goes over the board in the assumption's colour, and you play on as usual inside it (the pencil and its
// help work as on the board). You end it yourself, the app does not judge:
//   It fails     the cell loses the number (its pencil mark goes);
//   Keep         the layer's numbers become real;
//   Other way    both ways: the first way's numbers stay as small marks, and a second layer (its own colour) starts from
//                the board as it was, with the next number you place; it ends with It fails, Keep, Keep shared (the
//                numbers both ways give) or Drop;
//   Drop         back to the board as it was.
// Undo goes back through all of it, one change at a time: the start, the numbers, Other way and how it ended (play.js undo).
// A guess is not forbidden, but it is on the record: each use is logged in the moves at its place ({ sp: 1, c, v, c2, v2,
// t0, t, end, n }; numbers kept from it are placed with s: 1), counted in meta.sups (the aid "Suppose", grade.js AIDS;
// the game gets the grade with Suppose, grade.js), and shown in its own colour in the route analysis and Go through your
// game. It is no help: the statistics leave the search out, as an interrupted one (statmodel.js smFlags). Inside the layer, numbers are not moves. Not in a timed trial. A Suppose that was dropped without a number
// placed in it is not counted.
//
// The training of the what-ifs, the chains and both ways begins as tasks in Suppose (train.js): there the start can be
// given, and the end is checked ("Rule out" is only there).

let supArmed = false, // Suppose pressed: the next number placed starts the assumption
  sup = null; // the layer: { c, v, t0, base (play.js boardSnap), way: 1 | 2, n, xs (marks taken away or put back in it, autopen.js), first: { vals }, wait, c2, v2 }

const supCol = (way) => (way === 2 ? "var(--supB)" : "var(--supA)");
function supLoad(saved) {
  sup = saved && saved.base ? saved : null;
  supArmed = !!(sup && sup.wait);
}
const supSave = () => sup || undefined;

// ---------- Input
function supArm(on) {
  if (on && (solved || (meta && meta.trial))) return;
  supArmed = !!on;
  setMsg("", "");
  if (supArmed) {
    if (chainOn()) chainToggle();
    noteMode = false;
  }
  renderPad();
  renderGrid();
}
// Hint and Check for errors are about the board, so they wait until the Suppose has ended: only you end it
const supFirst = () => setMsg(tr("End the Suppose first: It fails, Keep or Drop."), "warn");
function supButton() {
  if (sup) return trainTask() ? undefined : supFirst();
  supArm(!supArmed);
}
// the number placed while armed: the assumption (the first way, or the other way)
// part: it comes with another change, which has its step for Undo (also supEnd)
function supStart(cell, d, part) {
  if (!part) pushUndo();
  if (sup && sup.wait) {
    sup.c2 = cell;
    sup.v2 = d;
    sup.wait = false;
  } else sup = { c: cell, v: d, t0: elapsed(), base: boardSnap(), way: 1, n: 0, xs: [] };
  supArmed = false;
  placeNumber(cell, d);
  checked = false;
  hintCell = -1;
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
  pushUndo();
  const vals = {};
  supDiff().forEach((i) => entries[i] && (vals[i] = entries[i]));
  sup.first = { vals };
  sup.way = 2;
  sup.wait = true;
  sup.xs = [];
  boardSet(sup.base);
  supArmed = true;
  noteMode = false;
  // a training task with both starts given: the second one starts by itself (train.js)
  const t = trainTask();
  if (t && t.part === "follow") {
    selected = t.ways[1].c;
    return supStart(t.ways[1].c, t.ways[1].v, true);
  }
  afterChange();
}
// A use of Suppose on the record, at its place, and the numbers kept from it. One dropped without a number placed is not
function supLog(s, how, kept) {
  if (how === "drop" && !s.n && !s.first) return;
  const t = elapsed(),
    e = { sp: 1, c: s.c, v: s.v, t0: s.t0, t, end: how, n: s.n };
  meta.sups = (meta.sups || 0) + 1;
  if (s.c2 != null) Object.assign(e, { c2: s.c2, v2: s.v2 });
  meta.moves.push(e, ...kept.map((i) => (entries[i] ? { c: i, v: entries[i], t, s: 1 } : { c: i, v: 0, t })));
}
const supSaid = (how, kept) =>
  how === "keep"
    ? tr("Kept: the numbers are yours now.")
    : how === "drop"
      ? tr("Dropped: the board is as it was.")
      : how === "shared"
        ? kept.length
          ? tr("Kept what both ways give: {n} numbers.", { n: kept.length })
          : tr("The two ways give no number in common.")
        : "";
// how: "fail" | "keep" | "shared" | "drop"
function supEnd(how, part) {
  if (!sup) return;
  const step = part ? null : pushUndo(),
    end = { at: meta.moves.length, sups: meta.sups }, // where its end is on the record (play.js undo)
    s = sup,
    c = s.way === 2 && s.c2 != null ? s.c2 : s.c,
    v = s.way === 2 && s.v2 != null ? s.v2 : s.v,
    layer = entries,
    taken = marksTaken(),
    failed = how === "fail" && !s.wait,
    keeps = how === "keep" || how === "shared";
  // Keep leaves the board as it is; the other ends go back to the board before it, and Keep shared adds what both ways gave
  if (how !== "keep") boardSet(s.base);
  if (how === "shared") {
    const vals = (s.first && s.first.vals) || {};
    for (const k in vals) if (+k !== s.c && +k !== s.c2 && !s.base.entries[k] && layer[k] === vals[k]) placeNumber(+k, vals[k]);
  }
  sup = null;
  supArmed = false;
  const kept = keeps ? entries.map((v, i) => i).filter((i) => entries[i] !== s.base.entries[i]) : [];
  let msg = supSaid(how, kept);
  supLog(s, how, kept);
  // the marks you took away in it are away for good now, and what a failed one showed cannot be: its mark goes (autopen.js)
  if (how === "keep") marksRecord(taken);
  if (failed) msg = crossOut(c, 1 << v) ? tr("It fails: not {v} there. Its pencil mark is gone.", { v }) : tr("It fails: not {v} there.", { v });
  checked = false;
  hintCell = -1;
  if (part) return;
  afterChange();
  step.end = Object.assign(end, { n: meta.moves.length - end.at });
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
  bar.hidden = !sup || solved;
  const what = $("supWhat");
  const armed = supArmed && !sup && !task;
  what.hidden = (!sup && !task && !armed) || solved;
  what.classList.toggle("task", !!task);
  $("msgLine").classList.toggle("task", !!task);
  const box = svg.parentNode;
  box.classList.toggle("supon", !!sup && !solved);
  $("v-game").style.setProperty("--supc", supCol(sup ? (sup.wait ? 2 : sup.way) : 1)); // the frame and the bar, in the way's colour
  const show = (id, on) => ($(id).hidden = !on);
  show("supFail", sup && !sup.wait && ways < 2);
  show("supKeep", sup && !sup.wait && !ways);
  show("supShared", sup && sup.way === 2 && !sup.wait && !task);
  show("supBoth", sup && sup.way === 2 && !sup.wait && ways === 2);
  show("supOther", sup && sup.way === 1 && ways !== 1);
  show("supDrop", sup);
  if (ways && (sup || task)) what.innerHTML = (sup && !sup.wait ? `<i class="supdot" style="background:${supCol(sup.way)}" aria-hidden="true"></i>` : "") + `<span>${esc(trainAsk())}</span>`;
  if (armed) what.textContent = tr("Suppose: choose an empty cell and the number to try.");
  if (!sup || ways) return;
  const v = sup.way === 2 && !sup.wait ? sup.v2 : sup.v;
  what.innerHTML = sup.wait
    ? esc(tr("The other way: choose a cell and its number."))
    : `<i class="supdot" style="background:${supCol(sup.way)}" aria-hidden="true"></i>` +
      esc(sup.way === 2 ? tr("The other way: the ringed {v}. Play on.", { v }) : tr("Suppose the ringed {v}. Play on, then end it.", { v }));
}

$("supBtn").onclick = supButton;
$("supFail").onclick = () => (trainSup() ? trainFails() : supEnd("fail"));
$("supBoth").onclick = trainBoth;
$("supKeep").onclick = () => supEnd("keep");
$("supShared").onclick = () => (trainSup() ? trainShared() : supEnd("shared"));
$("supOther").onclick = supOther;
$("supDrop").onclick = () => (trainTask() ? trainDrop() : supEnd("drop"));
