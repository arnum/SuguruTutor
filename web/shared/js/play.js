// The game: input, hints, menu, explanation of the difficulty and the solved sheet.

// The board as it stands, for Undo and for Suppose's base: the numbers, the marks, whether Autopencil is on and what you crossed
// out with it, the colours, and the marks that are on the record as taken away (autopen.js)
const boardSnap = () => ({ entries: entries.slice(), notes: notes.slice(), autoOn: autoOn(), autoX: autoX.slice(), chain: chainSnapshot(), taken: marksTaken() });
function boardSet(b) {
  entries = b.entries.slice();
  notes = b.notes.slice();
  autoSet(b.autoOn);
  autoX = b.autoX.slice();
  chainRestore(b.chain);
}
// Undo has one rule: every change to the board or to Suppose (suppose.js) is one step, with the board and the Suppose as they were
// before it. The last UNDO_KEPT are saved with the game (store.js currentGame)
const UNDO_KEPT = 20;
const supCopy = (s) => (s ? Object.assign({}, s, { xs: s.xs.slice() }) : null);
function pushUndo() {
  undoStack.push(Object.assign(boardSnap(), { sup: supCopy(sup) }));
  return undoStack[undoStack.length - 1];
}
// A number on the board, however it comes there (you, a hint, Suppose): the cell's own marks go, and with the pencil's help on
// (a setting since 7 Dec. 2026) it goes from the marks of the cells around it, and so do their colours (chains.js)
function placeNumber(cell, v) {
  entries[cell] = v;
  notes[cell] = 0;
  if (penHelp()) for (const j of peerSets[cell]) notes[j] &= ~(1 << v);
  chainPlaced(cell, v);
}
// a pencil mark written: counted, and the grade with or without pencil is settled when the game ends (gradeFor; the
// colours are counted on their own, chains.js)
function penAdded() {
  meta.pen = (meta.pen || 0) + 1;
}
// a new step: what the last one left on the board (a check's marks, a hinted cell) goes
function newStep() {
  pushUndo();
  checked = false;
  hintCell = -1;
}
// with the pencil: the mark is written, or taken away when it is there
function inputMark(d) {
  if (entries[selected]) return setMsg(tr("The cell has {v}. Erase it to write notes.", { v: entries[selected] }), "warn");
  newStep();
  if (notes[selected] & (1 << d)) crossOut(selected, 1 << d);
  else {
    markOn(selected, d);
    penAdded();
  }
  afterChange();
}
function input(d) {
  if (chainOn() && !solved) return chainPad(d); // Colours: the numbers choose the number to colour (chains.js)
  if (selected < 0 && !solved) return setMsg(tr("Tap a cell first."), "warn");
  if (selected < 0 || P.givens[selected] || solved || d > digitMax(selected)) return;
  if (noteMode) return inputMark(d);
  const cur = entries[selected];
  // a training task (a what-if, a chain or both ways): outside the try, the number starts the one that is yours (train.js)
  if (trainTask() && (!sup || sup.wait)) return trainTry(selected, d);
  // Suppose armed: this number is the assumption (suppose.js)
  if (supArmed) {
    if (cur) return setMsg(tr("Suppose goes in an empty cell."), "warn");
    return supStart(selected, d);
  }
  if (cur === d) return; // (it is there already)
  newStep();
  // a training board: did this number need the technique? (train.js) The numbers known before the move are needed.
  const tKnown = !sup && meta.train && meta.train.part && !meta.train.used && d === P.solution[selected] ? trainKnown() : null;
  if (!sup && meta.train && d !== P.solution[selected]) trainWrong();
  if (sup && trainSup()) trainFollow(selected, d);
  placeNumber(selected, d);
  // inside a Suppose a number is not a move (the use is logged when it ends, suppose.js)
  if (sup) sup.n++;
  else meta.moves.push({ c: selected, v: d, t: elapsed() });
  if (!sup && trialWrong(selected, d)) return;
  const tNote = tKnown ? trainCheck(selected, d, tKnown) : "";
  afterChange();
  if (tNote && !solved) setMsg(tNote, "");
}
function erase() {
  if (selected < 0 || P.givens[selected] || solved) return;
  if (!entries[selected] && !notes[selected]) return;
  if (entries[selected] && !sup) meta.moves.push({ c: selected, v: 0, t: elapsed() });
  pushUndo();
  if (!entries[selected] && autoOn()) crossOut(selected, notes[selected]); // Erase on a cell's marks: with Autopencil they stay away
  entries[selected] = 0;
  notes[selected] = 0;
  chainClearCell(selected);
  checked = false;
  afterChange();
}
function undo() {
  const h = !solved && undoStack.pop();
  if (!h) return;
  const t = elapsed(),
    real = (sup ? sup.base : { entries }).entries; // the numbers that are yours: a Suppose's are not moves
  if (h.sup && !sup) {
    // Back into a Suppose that had ended. When nothing has happened since, its end is taken off the record; else it stays there,
    // and the Suppose counts as opened again
    if (h.end && meta.moves.length === h.end.at + h.end.n) {
      meta.moves.length = h.end.at;
      meta.sups = h.end.sups;
    } else {
      h.sup.t0 = t;
      h.sup.base.entries.forEach((v, i) => v !== real[i] && meta.moves.push({ c: i, v, t, u: 1 }));
      marksRecord(h.sup.base.taken);
    }
  } else if (!h.sup) h.entries.forEach((v, i) => v !== real[i] && meta.moves.push({ c: i, v, t, u: 1 }));
  // what was placed in the Suppose has been tried, though it is taken back
  else h.sup.n = Math.max(sup.n, sup.first ? 1 : 0);
  if (sup && !h.sup) supLog(sup, "drop", []); // back past its start
  boardSet(h);
  sup = h.sup;
  supArmed = !!(sup && sup.wait);
  marksRecord(h.taken);
  checked = false;
  hintCell = -1;
  afterChange();
}
let saveT = 0;
// Everything that changes the board ends here
function afterChange() {
  setMsg("", ""); // a message is about the board as it was; what a change says of itself is set after it
  autoSync(); // Autopencil: the marks as the board has them now (autopen.js)
  marksBack();
  if (hint) closeHint();
  let done = true;
  for (let i = 0; i < G.n; i++)
    if (value(i) !== P.solution[i]) {
      done = false;
      break;
    }
  if (done && sup) return supEnd("keep"); // solved inside a Suppose: it was right, so it is kept
  if (done && !solved && meta && meta.trial) {
    renderGrid();
    trialEnd("solved");
    return;
  }
  if (done && !solved) {
    syncClock();
    clockAcc = elapsed();
    clockSince = null;
    solved = true;
    selected = -1;
    const rec = recordGame(true);
    saveCurrent();
    renderGrid();
    renderPad();
    renderStatus();
    if (rec && rec.camp) {
      setMsg(tr("Solved in {time}.", { time: fmt(rec.ms) }), rec.campOut === "practice" ? "" : "good");
      startRoute(rec);
      setTimeout(() => campResult(rec), 650);
      return;
    }
    if (meta.train) {
      // a training board: judged when the technique was used (train.js), or now; the bar offers the next board
      setMsg(tr("Solved in {time}.", { time: fmt(elapsed()) }), "good");
      trainSolved();
      return;
    }
    if (!rec) return; // already recorded (a board left and then finished)
    setMsg(rec.solved ? tr("Solved in {time}.", { time: fmt(rec.ms) }) : tr("Filled in, but the solution was shown along the way."), rec.solved ? "good" : "");
    try {
      navigator.storage && navigator.storage.persist && navigator.storage.persist();
    } catch (e) {}
    startRoute(rec);
    setTimeout(() => showSolved(rec), 650);
    return;
  }
  if (!done && boardFull()) {
    // a broken rule is on the board to see, so it is said; what only the solution knows is behind the check
    const at = [selected, ...entries.keys()].find((i) => i >= 0 && ruleSaid(i));
    setMsg(at != null ? ruleSaid(at) : meta.camp || meta.trial ? tr("The board is full, but something is wrong.") : tr("Something is wrong. See Check for errors in the menu."), "bad");
  }
  renderGrid();
  renderPad();
  renderStatus();
  clearTimeout(saveT);
  saveT = setTimeout(saveCurrent, 600);
}
fastTap($("pad"), (e) => {
  const b = e.target.closest && e.target.closest("button");
  if (b && !b.disabled && b.dataset.d) input(+b.dataset.d);
});
function cellAt(e) {
  if (e.detail === 0 && e.type === "click") {
    const a = e.target.getAttribute && e.target.getAttribute("data-i");
    return a == null ? -1 : +a;
  }
  return svgCellAt(svg, G.cols, G.rows, e);
}
fastTap(svg, (e) => {
  if (!P) return;
  const i = cellAt(e);
  if (i < 0) return;
  if (chainOn() && !solved) return chainTap(+i, e); // Colours: a tap cycles a mark's or the cell's colour (chains.js)
  select(+i === selected ? -1 : +i);
});
function select(cell) {
  selected = cell;
  if ($("msg").classList.contains("warn")) setMsg("", ""); // it was about the last tap
  renderGrid();
  renderPad();
}
const ARROWS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
// the cell an arrow leads to: the first one when none is chosen, and never over the edge
function cellTowards(key) {
  if (selected < 0) return 0;
  const [dr, dc] = ARROWS[key],
    within = (v, n) => Math.min(n - 1, Math.max(0, v));
  return within(Math.floor(selected / G.cols) + dr, G.rows) * G.cols + within((selected % G.cols) + dc, G.cols);
}
function togglePencil() {
  setMsg("", ""); // it was about the tool you had
  noteMode = !noteMode;
  if (noteMode && chainOn()) chainToggle(); // the pencil and the colours are one or the other
  if (noteMode && supArmed) supArmed = false;
  renderPad();
}
// The keyboard does what the buttons do, and only where they can be used (board.js renderTools)
const usable = (id) => !$(id).disabled && !$(id).hidden;
document.addEventListener("keydown", (e) => {
  if (view !== "game" || !P || paused || !$("sheet").hidden || !$("busy").hidden || e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
  if (e.ctrlKey || e.metaKey || e.altKey) {
    // the browser's own shortcuts are left to it
    if (e.key !== "z" || e.altKey) return;
    if (usable("undoBtn")) undo();
    e.preventDefault();
  } else if (e.key >= "1" && e.key <= "9" && +e.key <= (P.maxRegion || 5)) {
    input(+e.key);
    e.preventDefault();
  } else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") {
    if (usable("eraseBtn")) erase();
    e.preventDefault();
  } else if (ARROWS[e.key]) {
    select(cellTowards(e.key));
    e.preventDefault();
  } else if ((e.key === "n" || e.key === "N") && usable("noteBtn")) togglePencil();
});
fastTap($("noteBtn"), () => {
  if (solved || (meta && meta.trial)) return;
  togglePencil();
});
fastTap($("eraseBtn"), erase);
fastTap($("undoBtn"), undo);
$("gameBack").onclick = () => go("home", { back: true });
$("gameTitle").onclick = showRating;
$("menuBtn").onclick = showMenu;

// ---------- Hint
$("hintBtn").onclick = () => {
  if (solved) return;
  if (trainTask()) return trainHint();
  if (sup) return supFirst();
  if (meta && (meta.camp || meta.trial)) return;
  const wrongIdx = entries.findIndex((v, i) => v && v !== P.solution[i]);
  if (wrongIdx >= 0) {
    selected = wrongIdx;
    checked = true;
    logCheck(entries.filter((v, i) => v && v !== P.solution[i]).length);
    saveCurrent();
    const rule = ruleSaid(wrongIdx),
      cell = cellName(wrongIdx);
    setMsg(rule ? tr("Fix {cell} first. {why}", { cell, why: rule }) : tr("Fix {cell} first: its number is wrong.", { cell }), "bad");
    renderGrid();
    renderPad();
    return;
  }
  const off = marksWrong();
  if (off.length) {
    logCheck(0);
    sayMarkWrong(off[0]);
    return;
  }
  hint = { data: null, k: 0 };
  renderHint();
  setTimeout(() => {
    const known = P.givens.map((g, i) => g || entries[i]),
      cut = marksCut(); // your pencil marks: the hint starts from them, and stops at the first marks that can go
    let data = tutor.easiest(known, cut);
    if (!data) {
      hint = null;
      renderHint();
      setMsg(tr("Found no logical way forward from here."), "bad");
      return;
    }
    if (cut) data = tutor.hintStep(data, notes);
    // The hint counts only when it is used (Next, Insert, the guide) or has been open for HINT_GRACE ms.
    // If it is closed before that, by its button or by anything you do on the board, it does not count (closeHint).
    const h = { data, k: 0, counted: false };
    hint = h;
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => hint === h && commitHint(), HINT_GRACE);
    renderHint();
    renderGrid();
    renderStatus();
    $("hintPanel").scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, 30);
};
const HINT_GRACE = 3000;
let hintTimer = 0;
// The right number is crossed out in a cell: said before a hint, and by "Check for errors"
function sayMarkWrong(cell) {
  selected = cell;
  setMsg(tr("Fix {cell} first: its right number has no mark.", { cell: cellName(cell) }), "bad");
  renderGrid();
  renderPad();
  saveCurrent();
}
function commitHint() {
  if (!hint || !hint.data || hint.counted) return;
  hint.counted = true;
  clearTimeout(hintTimer);
  meta.hints++;
  meta.hintTechs.push(hint.data.hardest);
  // the hint as an event in the moves, before the number it was for: the route analysis marks that number as got past with
  // help (statmodel.js)
  meta.moves.push({ hint: hint.data.hardestLevel, hc: hint.data.cell, t: elapsed() });
  saveCurrent();
  renderStatus();
}
// Unused and within HINT_GRACE it does not count, whatever you did instead: its first picture only says where to look.
function closeHint() {
  clearTimeout(hintTimer);
  if (hint && hint.data && !hint.counted) setMsg(tr("The hint does not count: it was closed right away."), "warn");
  hint = null;
  renderHint();
}
function renderHint() {
  const panel = $("hintPanel");
  if (!hint) {
    panel.hidden = true;
    return;
  }
  panel.hidden = false;
  if (!hint.data) {
    $("hintTag").textContent = tr("Hint");
    $("hintText").textContent = tr("Finding the easiest next number …");
    $("hintNav").hidden = true;
    $("hintGuide").hidden = true;
    $("hintChain").hidden = true;
    $("hintTry").hidden = true;
    return;
  }
  const d = hint.data,
    v = d.views[hint.k],
    last = hint.k === d.views.length - 1;
  $("hintNav").hidden = false;
  // the technique's name is a tag, out of the sentence
  // the technique's name is not in the first picture of a hint on your marks: it only says where to look
  const light = v.nudge && d.light;
  $("hintTag").textContent = tr("Hint") + (light ? "" : " · " + (v.nudge ? TT.label(d.hardest) : v.title));
  // without cell names the text points at the board; a screen reader gets the version with cell names instead
  $("hintText").innerHTML =
    viewText(v) === (v.text || "") ? esc(viewText(v)) : `<span aria-hidden="true">${esc(viewText(v))}</span><span class="vh">${esc(v.text || "")}</span>`;
  const ch = $("hintChain");
  // the whole chain in words, step by step, goes with the cell names; without them the board shows it
  if (v.chain && v.chain.length && settings.coords) {
    ch.hidden = false;
    ch.open = false;
    $("hintChainSum").textContent = tr("See the whole chain ({n} steps)", { n: v.chain.length });
    $("hintChainList").innerHTML = "";
    v.chain.forEach((t) => {
      const li = document.createElement("li");
      li.textContent = t;
      $("hintChainList").appendChild(li);
    });
  } else ch.hidden = true;
  // a what-if too long to show number by number: try it yourself, in Suppose
  $("hintTry").hidden = !v.tryIt;
  $("hintTry").textContent = tr("Try it with Suppose");
  $("hintPrev").disabled = hint.k === 0;
  $("hintNext").textContent = last ? hintEnd(d) : v.nudge ? tr("Show explanation") : tr("Next");
  // a long explanation (several hard steps) counts its steps instead of a row of dashes
  $("hintDots").innerHTML =
    d.views.length > 8
      ? `<span class="hcount">${hint.k + 1} / ${d.views.length}</span>`
      : d.views.map((_, i) => '<i class="' + (i <= hint.k ? "on" : "") + '"></i>').join("");
  const tech = v.tech !== undefined ? v.tech : d.hardest;
  $("hintGuide").hidden = light || !guideHas(tech); // a technique without a page (Suguru's hidden triple) has no link
  $("hintGuide").dataset.tech = tech;
  $("hintGuide").textContent = tr("Read about {tech} in the guide", { tech: inText(TT.label(tech)) });
}
// what the last picture's button does: the number, the marks, or nothing (a try's solution, train.js trainShow)
function hintEnd(d) {
  if (d.marks) return d.n === 1 ? tr("Remove the mark") : tr("Remove the marks");
  return d.v ? tr("Place {v}", { v: d.v }) : tr("Close");
}
$("hintTry").onclick = () => {
  const t = hint && hint.data && hint.data.views[hint.k].tryIt;
  if (!t) return;
  commitHint();
  hint = null;
  selected = t.cell;
  renderHint();
  supStart(t.cell, t.v);
};
$("hintPrev").onclick = () => {
  if (hint && hint.data && hint.k > 0) {
    hint.k--;
    renderHint();
    renderGrid();
  }
};
$("hintNext").onclick = () => {
  if (!hint || !hint.data) return;
  commitHint();
  const d = hint.data;
  if (hint.k < d.views.length - 1) {
    hint.k++;
    renderHint();
    renderGrid();
    return;
  }
  if (d.marks) {
    pushUndo();
    d.marks.forEach((t) => crossOut(t.cell, t.mask, true));
    checked = false;
    return afterChange();
  }
  if (!d.v) return $("hintClose").onclick(); // a try's solution ends without a number (train.js trainShow)
  pushUndo();
  placeNumber(d.cell, d.v);
  hintCell = d.cell;
  selected = d.cell;
  meta.moves.push({ c: d.cell, v: d.v, t: elapsed(), h: 1 });
  const name = cellName(d.cell);
  afterChange();
  if (!solved && beginner()) setMsg(tr("Placed: {cell} = {v}.", { cell: name, v: d.v }), "good");
};
$("hintClose").onclick = () => {
  closeHint();
  renderGrid();
};
$("hintChain").addEventListener("toggle", () => $("hintChain").open && commitHint());
$("hintGuide").onclick = () => {
  commitHint();
  openGuide(+$("hintGuide").dataset.tech);
};

// ---------- Menu
function menuItem(id, icon, label, small, cls) {
  return `<button type="button" id="${id}" class="${cls || ""}"><svg class="i" viewBox="0 0 24 24">${icon}</svg>${label}${small ? `<small>${small}</small>` : ""}</button>`;
}
// The icons (IC) are in icons.js, from tools/look/look.json.
// A pause you take yourself (tap the clock, or Pause in the menu): the time stops and the board is covered until you
// tap it, and nothing under the board can be used (nor the keys). Not in a timed trial, where the clock is the point. A
// break you did not announce is judged after the game (route.js awayAt).
function setPause(on) {
  if (on && (!P || solved || (meta && meta.trial))) return;
  paused = !!on;
  syncClock();
  renderStatus();
}
// The game screen as the pause has it (board.js renderStatus), so a puzzle loaded during one is not left covered
function renderPause() {
  for (const el of $("v-game").children) if (!el.matches(".bar, .status, .board")) el.inert = paused;
  const board = document.querySelector("#v-game .board");
  let cov = $("pauseCover");
  if (paused && board && !cov) {
    cov = document.createElement("button");
    cov.type = "button";
    cov.id = "pauseCover";
    cov.className = "pausecover";
    cov.innerHTML = `<b>${tr("Paused")}</b><span>${tr("The time has stopped. Tap to go on.")}</span>`;
    cov.onclick = () => setPause(false);
    board.appendChild(cov);
  } else if (!paused && cov) cov.remove();
}
function showMenu() {
  openSheet(
    // a solved board has nothing left to check, give up or clear (the same puzzle again: from the game's own page)
    (solved
      ? ""
      : `<div class="menu">` +
        (meta.camp || meta.trial
          ? menuItem("mReveal", IC.eye, tr("Give up"), meta.trial ? tr("counts as a time out") : tr("ends the board"))
          : menuItem("mCheck", IC.check, tr("Check for errors"), (meta.checks ? tr("used {n}×", { n: meta.checks }) + " · " : "") + tr("counts as a hint")) +
            menuItem("mReveal", IC.eye, reveal ? tr("Hide the solution") : trainOpen() ? tr("Show the solution") : tr("Give up"), reveal ? "" : trainOpen() ? tr("ends the board") : tr("shows the solution"))) +
        menuItem("mRestart", IC.restart, tr("Start over")) +
        (meta.trial ? "" : menuItem("mPause", IC.pause, tr("Pause"), tr("the time stops"))) +
        `</div>`) +
      `<div class="menu">` +
      menuItem("mInfo", IC.info, tr("About the puzzle and its difficulty")) +
      (meta.trial ? "" : menuItem("mTools", IC.pen, tr("Pencil, colours and Suppose"), tr("how they work"))) +
      menuItem("mShare", IC.share, tr("Share puzzle"), FRAMED ? tr("copy code") : "") +
      `</div><div class="menu">` +
      menuItem("mAgain", IC.plus, ui.mode === "manual" ? tr("New puzzle with the same settings") : tr("New puzzle in the same mode"), newSameLabel()) +
      menuItem("mNew", IC.sliders, tr("Choose a new puzzle")) +
      menuItem("mHome", IC.home, tr("Back to home")) +
      `</div>` +
      noteLink("play"),
    (b) => {
      bindNoteLinks(b, null, showMenu);
      const on = tapsIn(b);
      on("mTools", () => {
        closeSheet();
        openToolGuide();
      });
      on("mCheck", () => {
        closeSheet();
        setPause(false); // what the menu does to the board is seen on it: it ends a pause
        checkErrors();
      });
      on("mReveal", () => {
        setPause(false);
        if (meta.camp || meta.trial) {
          closeSheet();
          setTimeout(meta.trial ? trialGiveUp : campGiveUp, 280);
          return;
        }
        if (reveal || solved || meta.revealed || trainOpen()) {
          closeSheet();
          toggleReveal();
          return;
        }
        closeSheet();
        setTimeout(
          () =>
            confirmSheet({
              title: tr("Give up?"),
              text: tr("The solution is shown, and the puzzle won't count as solved in your statistics. You can hide the solution again afterwards."),
              ok: tr("Give up"),
              onOk: toggleReveal,
            }),
          280,
        );
      });
      on("mPause", () => {
        closeSheet();
        setPause(true);
      });
      on("mRestart", () => {
        closeSheet();
        setPause(false);
        restart();
      });
      b.querySelector("#mInfo").onclick = () => {
        closeSheet();
        setTimeout(showRating, 280);
      };
      b.querySelector("#mShare").onclick = () => {
        closeSheet();
        shareCode();
      };
      b.querySelector("#mAgain").onclick = () => {
        closeSheet();
        setTimeout(newSame, 280);
      };
      b.querySelector("#mNew").onclick = () => {
        closeSheet();
        go("new");
      };
      b.querySelector("#mHome").onclick = () => {
        closeSheet();
        go("home", { back: true });
      };
    },
  );
}
// The largest number that can be written in the cell: the region's size, or the board's largest region with "Allow all numbers"
const digitMax = (i) => (settings.anyDigit ? P.maxRegion || 5 : regionSize[i]);
// Having errors shown counts as a hint and is written to the log, so the route analysis knows the errors were found that way
function logCheck(wrong) {
  meta.checks++;
  meta.hints++;
  meta.moves.push({ chk: 1, n: wrong, t: elapsed() });
  renderStatus();
}
function checkErrors() {
  if (solved) return;
  if (meta && (meta.camp || meta.trial)) return;
  if (trainTask()) return trainHint(); // on a training task the try is all there is to check
  if (sup) return supFirst(); // the check is for the board, not the assumption
  checked = true;
  const wrong = entries.filter((v, i) => v && v !== P.solution[i]).length;
  logCheck(wrong);
  const off = wrong ? [] : marksWrong();
  if (off.length) return sayMarkWrong(off[0]);
  setMsg(
    wrong ? (wrong === 1 ? tr("1 error is marked.") : tr("{n} errors are marked.", { n: wrong })) : tr("No errors so far."),
    wrong ? "bad" : "good",
  );
  renderGrid();
  saveCurrent();
}
function toggleReveal() {
  if (meta && meta.camp && !solved && !reveal) return campGiveUp();
  if (meta && meta.trial && !solved && !reveal) return trialGiveUp();
  if (trainOpen()) return trainShow(); // a training board: the step itself, not a board of numbers
  if (sup && !reveal) supEnd("drop");
  reveal = !reveal;
  if (reveal && !solved) meta.revealed = true;
  renderGrid();
  renderPad();
  saveCurrent();
}
function restart() {
  if (solved) return;
  if (trainTask()) return trainDrop();
  if (!entries.some(Boolean) && !notes.some(Boolean)) {
    toast(tr("There is nothing to clear."));
    return;
  }
  pushUndo();
  if (sup) supEnd("drop", true);
  const t = elapsed();
  entries.forEach((v, i) => {
    if (v) meta.moves.push({ c: i, v: 0, t, u: 1 });
  });
  entries = entries.map(() => 0);
  notes = notes.map(() => 0);
  autoX = autoX.map(() => 0); // with Autopencil on, every mark is back
  marksRecord([]);
  chainClearAll();
  checked = false;
  hintCell = -1;
  reveal = false;
  afterChange();
  setMsg(tr("Started over. Undo brings your numbers back."), "");
}
async function shareCode() {
  const url = appUrl() ? appUrl() + "#" + P.code : null;
  const text = APP.name + " · " + BAND[pBand(P)] + " " + levelValue(P) + " · " + P.cols + "×" + P.rows + "\n" + P.code;
  if (url && navigator.share) {
    try {
      await navigator.share({ title: APP.name, text, url });
      return;
    } catch (e) {
      if (e.name === "AbortError") return;
    }
  }
  try {
    await navigator.clipboard.writeText(url || P.code);
    toast(url ? tr("Link copied") : tr("The code has been copied"));
  } catch (e) {
    showRating();
    toast(tr("Could not copy. Select the code here."));
  }
}

// ---------- About the puzzle (difficulty)
function showRating() {
  // the techniques the puzzle's route uses (the grade's; an older game's rating has the rater's), the hardest marked
  const uses = (P.grade && P.grade.uses) || P.rating.uses,
    top = TT.methods(techOf(P)).filter((i) => uses[i] > 0),
    hardestIdx = top.length ? top.reduce((a, b) => (uses[b] >= uses[a] ? b : a)) : -1;
  // this game's methods, in the table's order (from easy to hard)
  const all = TT.list()
    .flatMap((c) => TT.methods(c))
    .filter((i) => TT.label(i));
  const items = (list) =>
    `<ul class="tech">${list.map((i) => {
      const used = uses[i] > 0;
      return (
        `<li class="${used ? "" : "unused"} ${i === hardestIdx ? "hardest" : ""}"><span class="name"${i === hardestIdx ? ` data-hardest="${tr("hardest")}"` : ""}>${TT.label(i)}</span>` +
        `<span class="n">${used ? "×" + uses[i] : "–"}</span><span class="d">${TT.desc(i)}</span></li>`
      );
    }).join("")}</ul>`;
  const not = all.filter((i) => !(uses[i] > 0));
  openSheet(
    `<div class="rating"><h2>${tr("Why {v}?", { v: levelValue(P) })}</h2>` +
      penLineHtml(P.grade) +
      profileHtml(P.grade) +
      `<h3>${tr("Techniques")}</h3><p>${tr("What this puzzle needs, and how many times.")}</p>${items(all.filter((i) => uses[i] > 0))}` +
      (not.length ? `<details class="fold notneeded"><summary>${tr("Not needed here ({n})", { n: not.length })}</summary>${items(not)}</details>` : "") +
      `<h3>${tr("Puzzle code")}</h3><p>${GAME.codeNote}</p><div class="codebox">${P.code}</div>` +
      `<div class="actions row2"><button class="secondary" type="button" id="rCopy">${tr("Copy code")}</button><button class="secondary" type="button" id="rShare">${tr("Share")}</button></div>` +
      `<div class="actions"><button class="primary big" type="button" id="rClose">${tr("Close")}</button></div>` +
      noteLink("grade") +
      `</div>`,
    (b) => {
      bindNoteLinks(b, null, showRating);
      b.querySelector("#rClose").onclick = closeSheet;
      b.querySelector("#rCopy").onclick = async () => {
        try {
          await navigator.clipboard.writeText(P.code);
          toast(tr("The code has been copied"));
        } catch (e) {
          toast(tr("Select the code and copy it"));
        }
      };
      b.querySelector("#rShare").onclick = () => {
        closeSheet();
        shareCode();
      };
    },
  );
}
// The effort step by step through the whole solution: one spike or a plateau?
function effortStrip(g) {
  if (!g.series || g.tech === TT.SINGLES) return "";
  const n = g.series.length,
    W = 320,
    H = 54,
    bw = W / n,
    mx = Math.max(3, ...g.series);
  let s = `<svg class="trend" viewBox="0 0 ${W} ${H + 14}" role="img" aria-label="${tr("Effort for each step of the solution")}" style="margin:4px 0 2px">`;
  g.series.forEach((e, i) => {
    const h = e ? Math.max(4, (H * e) / mx) : 2,
      top = e && Math.abs(e - g.hard.e) < 0.06;
    s +=
      `<rect x="${(i * bw + 0.5).toFixed(1)}" y="${(H - h).toFixed(1)}" width="${Math.max(1, bw - 1).toFixed(1)}" height="${h.toFixed(1)}" rx="1.5" fill="${e ? (top ? "var(--ink)" : "var(--you)") : "var(--grid)"}"` +
      ` data-tip="${tr("Step {k} of {n}:", { k: i + 1, n })} ${e ? tr("effort {x}", { x: dec(e) }) : tr("direct number")}"/>`;
  });
  return (
    s +
    `<text x="0" y="${H + 11}" font-size="10" fill="var(--mute)">${tr("first number")}</text><text x="${W}" y="${H + 11}" font-size="10" text-anchor="end" fill="var(--mute)">${tr("last number")}</text></svg>` +
    tldr(esc(tr("Tallest bar: the hardest step.")), esc(tr("Each bar is one number in the solution. Tall bars are heavy steps, and the heaviest stands out; the grey ones are direct numbers.")))
  );
}
// Why exactly this pattern is easy or hard to spot
function visText(h) {
  const v = h.vis,
    f = (x) => (x < -0.04 ? "−" : "+") + dec(Math.abs(x)),
    parts = [];
  parts.push(tr("the pattern itself {x}", { x: f(h.base) }));
  if (TT.method(h.T).pattern)
    parts.push(
      (v.size === 1
        ? tr("1 cell")
        : v.bent
          ? tr("{n} cells around a corner", { n: v.size })
          : tr("{n} cells in a line", { n: v.size })) +
        " " +
        f(h.shapeT),
    );
  const pctF = Math.round(v.fill * 100);
  const area = pctF >= 60 ? tr("crowded area") : pctF >= 40 ? tr("half-open area") : tr("open area");
  parts.push(tr("{area} ({pct} % of the surrounding cells have numbers) {x}", { area, pct: pctF, x: f(h.openT) }));
  parts.push(
    v.work === 1
      ? tr("1 empty cell whose options you need to know {x}", { x: f(h.workT) })
      : tr("{n} empty cells whose options you need to know {x}", { n: v.work, x: f(h.workT) }),
  );
  return tr("Breakdown: {parts}.", { parts: parts.join("; ") });
}
// Why the grade without pencil is higher
// One explanation per pencil term (see PEN_TERMS in grade.js); h is the heaviest step of a grade with or without pencil.
function penReason(k, h) {
  switch (k) {
    case "nopenT":
    case "aidT": // the aid model "price": the technique's own price per aid, for the same thing
      return tr("{tech} requires remembering the cells' options", { tech: inText(TT.label(h.T)) });
    case "multiT":
      return h.multi === 1 ? tr("1 cell is left with several options after the elimination") : tr("{n} cells are left with several options after the elimination", { n: h.multi });
    case "memT":
      return tr("more must be kept in mind");
    case "trialT":
      return tr("the assumption starts in a cell with 3 or more options, so the contradiction removes only one number, which you must remember");
    case "builtT":
      return tr("the pattern rests on earlier eliminations that cannot be seen from the numbers on the board");
    case "repeatT":
      return tr("the pattern was used before, and with pencil it is already on the board");
    case "partialT":
      return tr("a partial triple requires knowing each cell's exact options");
    case "lenPT":
      return tr("the whole chain of assumed numbers ({n} links) has to be kept in your head", { n: h.len });
  }
  return "";
}
// Why the grade without pencil is higher: the pencil terms that cost more without pencil (g: a grade object)
function penWhy(g) {
  const n = gradeOf(g, "none"),
    a = g.hard || {},
    b = (n.own && n.full && n.full.hard) || {};
  return PEN_TERMS.filter((k) => (b[k] || 0) - (a[k] || 0) > 0.05).map((k) => penReason(k, Math.abs(a[k] || 0) >= Math.abs(b[k] || 0) ? a : b));
}
// One row for the pencil terms in the step shown (memory has its own row). With pencil they are deductions.
function penRow(h, row, f) {
  const ks = PEN_TERMS.filter((k) => k !== "memT" && Math.abs(h[k] || 0) >= 0.05),
    sum = ks.reduce((a, k) => a + h[k], 0);
  if (Math.abs(sum) < 0.05) return "";
  const why = list2(ks.map((k) => penReason(k, h)));
  return sum < 0
    ? row("−" + f(-sum), tr("With pencil."), tr("The notes keep track of what you would otherwise have to remember: {why}.", { why }))
    : row("+" + f(sum), tr("Without pencil."), tr("What the pencil would otherwise keep track of must be remembered: {why}.", { why }));
}
// The grade with and without pencil, and why they differ
function penLineHtml(g) {
  if (!g || !gradeOf(g, "none").own) return "";
  const pen = gradeOf(g, "pencil").value,
    nopen = gradeOf(g, "none").value,
    other = showNoPen() ? pen : nopen,
    otherName = showNoPen() ? tr("With pencil") : tr("Without pencil");
  if (Math.abs(nopen - pen) < 0.1)
    return `<p class="estline"><b>${tr("Same grade with and without pencil.")}</b></p>`;
  const why = penWhy(g);
  return (
    `<p class="estline"><b>${tr("{name}: {v}.", { name: otherName, v: dec(other) })}</b> ` +
    (why.length ? tr("Without pencil it is harder because {why}.", { why: list2(why) }) : "") +
    `</p>`
  );
}
function profileHtml(g0) {
  if (!g0 || !g0.hard) return "";
  // Explain the grade that is shown: without pencil is the anchor (no pencil terms); with pencil has deductions for the notes
  const shown = gradeOf(g0, shownAid()).full,
    g = shown && shown.hard ? shown : g0;
  const f = (v) => dec(v),
    h = g.hard,
    pct = Math.round(h.progress * 100),
    total = g.value,
    band = g.band;
  const bar = Array.from({ length: 9 }, (_, i) => `<i class="${i < band ? "on" : ""}"></i>`).join("");
  const row = (num, lead, text) => `<dt>${num}</dt><dd>${lead ? "<b>" + lead + "</b> " : ""}${text}</dd>`;
  let rows, lead;
  if (g.tech === TT.SINGLES) {
    const way = g.avgOpts < 2 ? tr("Narrow path.") : g.avgOpts < 3.5 ? tr("Some options.") : tr("Many options.");
    lead = tr("Only simple moves.") + " " + way;
    rows =
      row(dec(1), tr("Only simple moves."), tr("Every number can be found directly from the numbers in the grid.")) +
      row(
        "+" + f(g.value - 1),
        way,
        tr("On average {n} places to make progress from. Fewer places make the next number harder to spot.", { n: f(g.avgOpts) }),
      );
  } else {
    const techName = TT.label(h.T);
    lead =
      tr("The hardest step: {tech}.", { tech: esc(inText(techName)) }) +
      " " +
      (g.nHard === 1 ? tr("It is the only step that needs more than a direct number.") : tr("{n} steps need more than a direct number.", { n: g.nHard }));
    const mem =
      h.mem === 0
        ? tr("Nothing needs to be remembered.")
        : (h.mem === 1 ? tr("1 thing must be kept in mind at once") : tr("{n} things must be kept in mind at once", { n: h.mem })) +
          (h.mem >= 7 ? tr("; the pencil helps here.") : h.mem >= 4 ? tr("; that takes concentration.") : ".");
    rows =
      row(dec(1), "", tr("Base value for a number you can see directly.")) +
      row(
        "+" + f(h.R),
        tr("Recognition."),
        tr("The heaviest step ({tech}) comes {pct} % into the puzzle.", { tech: esc(inText(techName)), pct }) + (h.vis ? " " + visText(h) : ""),
      ) +
      row("+" + f(h.memT), tr("Memory."), mem) +
      row("+" + f(h.lenT), tr("Length."), h.len === 1 ? tr("The reasoning has 1 link.") : tr("The reasoning has {n} links.", { n: h.len })) +
      (h.innerT
        ? row("+" + f(h.innerT), tr("Along the way."), tr("Along the way in the assumption you need {tech}.", { tech: list2((h.inner || []).map((t) => esc(inText(TT.label(t))))) }))
        : TT.method(h.T).within != null
          ? row("+0", tr("Along the way."), tr("Along the way in the assumption there are only singles and {tech}.", { tech: esc(TT.lower(TT.method(h.T).within)) }))
          : "") +
      (h.spot
        ? row("+" + f(h.spot), tr("Overview."), h.opts <= 1 ? tr("There was only one place to make progress.") : tr("There were only {n} places to make progress.", { n: h.opts }))
        : "") +
      penRow(h, row, f) +
      (g.earlyT >= 0.05 ? row("+" + f(g.earlyT), tr("Early."), tr("The heavy step comes while the board is still open.")) : "") +
      row(`<b>${f(g.peak)}</b>`, tr("Peak:"), tr("the heaviest step on its own.")) +
      row(
        "+" + f(g.loadT),
        tr("Load {n} of 10.", { n: g.load }),
        (g.nHard === 1
          ? tr("It is the only step that needs more than a direct number.")
          : tr("{n} steps need more than a direct number.", { n: g.nHard })) +
          " " +
          tr("Each of the others adds a little, and repeats of the same technique count less and less. The addition is at most {max}.", { max: dec(1) }),
      );
    if (TT.unitOf(h.T) !== g.tech)
      rows += row(
        tr("NB"),
        "",
        tr("The most advanced technique in the puzzle is {tech}, but it is not the heaviest step here.", { tech: esc(TT.lower(g.tech)) }),
      );
  }
  return (
    `<div class="decbar" aria-hidden="true">${bar}</div><p class="estline">${lead}</p>` +
    tldr(
      esc(tr("The hardest step, plus a little for each other heavy step.")),
      esc(tr("The number is the heaviest step (peak) plus an addition for how many heavy steps there are (load). It measures effort, not which technique is used.")),
    ) +
    effortStrip(g) +
    // how the number is added up: only with the debug tools
    (!settings.debug ? "" : `<dl class="profile">${rows}<dt><b>${f(total)}</b></dt><dd><b>${BAND[band]}</b>${total >= GW.cap ? " " + tr("(the scale stops at {max})", { max: dec(GW.cap) }) : ""}</dd></dl>`)
  );
}

// The solved page (7 Dec. 2026: quiet unless there is something to say). Always: the seal, the time against your normal, in
// a mode the next game's target, and the next puzzle. Beyond that only what is worth saying (takeaway.js quietHtml: a
// pattern you missed that cost real time, a first find of a technique) and a break after two low-Focus games. Everything
// else is one tap away: the route analysis (the map; Go through your game, the GPS, opens from it), the board, the seal's
// details. While the route analysis runs it shows what is known; when the analysis and the statistics are done
// (analysis.js), it is drawn again in one go.
// Closed, the sheet leaves its way back in place of the numbers and tools (board.js renderDone)
let doneSheet = null;
function doneWith(open) {
  doneSheet = open;
  renderPad();
}
$("doneResult").onclick = () => doneSheet && doneSheet();
$("doneNew").onclick = () => newSame();
function showSolved(rec) {
  if (view !== "game") return;
  doneWith(() => showSolved(rec));
  const gNow = games.find((g) => g.id === rec.id),
    done = !!(gNow && gNow.moves && !gNow.routePending),
    // Learn's lead is its aim (did you find the technique?); Relax and Challenge say their next target only
    out = done && gNow.mode === "learn" ? modeOutcome(gNow) : null,
    next = gNow && !gNow.routePending ? modeNextText() : null;
  const best = recordOf(rec),
    where = { size: rec.cols + "×" + rec.rows, g: gBand(rec) },
    record = best ? `<span class="record">${best === "best" ? tr("New record on {size}, grade {g}", where) : tr("First solve on {size}, grade {g} without hints", where)}</span>` : "";
  // the grade once, as it was played, with the aid it was played with (core.js aidText)
  const facts = [
    esc(BAND[gBand(rec)]) + " " + dec(gradeFor(rec)),
    aidText(rec),
    rec.cols + "×" + rec.rows,
    rec.daily ? tr("Daily puzzle") : "",
    rec.solved ? "" : fmt(rec.ms), // a solved game's time has its own line below, with the bar once the seal has come
    rec.hints ? (rec.hints === 1 ? tr("1 hint") : tr("{n} hints", { n: rec.hints })) : "",
  ].filter(Boolean);
  openSheet(
    // the 解 stamp until the route analysis is done; then the seal (statui.js) takes its place
    `<div class="solved v3" data-id="${esc(rec.id)}"><div class="shead"><div id="sStamp">${gNow && gNow.seal && !gNow.routePending ? sealHtml(gNow.seal, { id: "sealBtn" }) : `<div class="smallstamp" aria-hidden="true">解</div>`}</div>` +
      `<div><h2>${rec.solved ? (rec.hints || rec.revealed ? tr("Solved!") : tr("Good job!")) : tr("Filled in")}</h2><p class="sub">${facts.join(" · ")}</p></div></div>${record}` +
      (rec.solved ? `<div id="sMeter">${sealMeterHtml(gNow && !gNow.routePending ? gNow : rec)}</div>` : "") +
      (rec.solved ? "" : `<p class="sub">${tr("The solution was shown along the way, so it doesn't count as solved.")}</p>`) +
      (out || next ? `<p class="modelead">${esc([out && out.lead, next].filter(Boolean).join(" "))}</p>` : "") +
      `<div id="takeaway">${done ? quietHtml(gNow) + focusNoteHtml(gNow) : gNow && gNow.routePending ? `<p class="sub mwait">${tr("Analysing your solving route …")}</p>` : gNow && gNow.raw ? `<p class="sub mwait">${routeFailed()}</p>` : ""}</div>` +
      `<div class="actions sbtns"><button class="primary big" type="button" id="sNew">${tr("New puzzle")} · ${esc(newSameLabel())}</button></div>` +
      // one tap away: the route analysis (Go through your game opens from it, by a tap on a move: 9 Dec. 2026, no
      // button of its own here)
      `<div class="actions row2 smore">` +
      // (there from the start, so nothing moves under your finger when the analysis is done)
      (done || (gNow && gNow.routePending) ? `<button class="secondary" type="button" id="routeLine"${done ? "" : " disabled"}>${tr("Route analysis")}</button>` : "") +
      `</div>` +
      `<div class="actions row2"><button class="secondary" type="button" id="sFinal">${tr("See board")}</button><button class="secondary" type="button" id="sStats">${tr("Statistics")}</button><button class="secondary" type="button" id="sHome">${tr("Home")}</button></div></div>`,
    (b) => {
      if (done) {
        bindAfterGame(b, gNow);
        const sb = b.querySelector("#sealBtn");
        if (sb) sb.onclick = () => sealSheet(gNow, () => showSolved(gNow));
      }
      b.querySelector("#sNew").onclick = () => {
        closeSheet();
        newSame();
      };
      const replayAt = (i) => {
        const g = games.find((x) => x.id === rec.id);
        if (!g || !g.moves) return;
        closeSheet();
        setTimeout(() => showReplay(g, () => showSolved(rec), Math.max(0, i)), 280);
      };
      const rl = b.querySelector("#routeLine");
      if (rl)
        rl.onclick = () => {
          const g = games.find((x) => x.id === rec.id);
          if (g && g.moves) {
            closeSheet();
            setTimeout(() => showRoute(g, () => showSolved(rec)), 280);
          }
        };
      b.querySelectorAll("[data-replay]").forEach((x) => (x.onclick = () => replayAt(+x.dataset.replay)));
      b.querySelector("#sFinal").onclick = () => {
        const g = games.find((x) => x.id === rec.id);
        if (g) showFinal(g, () => showSolved(rec));
      };
      b.querySelector("#sStats").onclick = () => {
        closeSheet();
        go("stats");
      };
      b.querySelector("#sHome").onclick = () => {
        closeSheet();
        go("home", { back: true });
      };
    },
  );
}
