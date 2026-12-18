// The game: input, hints, menu, explanation of the difficulty and the solved sheet.

function pushUndo() {
  undoStack.push({ entries: entries.slice(), notes: notes.slice(), chain: chainSnapshot(), autoX: autoX.slice() });
  if (undoStack.length > 300) undoStack.shift();
}
// a pencil mark written: counted, and the grade with or without pencil is settled when the game ends (gradeFor; the
// colours are counted on their own, chains.js)
function penAdded() {
  meta.pen = (meta.pen || 0) + 1;
}
function input(d) {
  if (chainOn() && !solved) return chainPad(d); // Colours: the numbers choose the number to colour (chains.js)
  if (selected < 0 || P.givens[selected] || solved || d > digitMax(selected)) return;
  const cur = entries[selected];
  if (noteMode) {
    if (cur) {
      setMsg(tr("The cell already has {v}. Erase it if you want to write notes.", { v: cur }), "warn");
      return;
    }
    pushUndo();
    checked = false;
    hintCell = -1;
    pendingOverwrite = null;
    notes[selected] ^= 1 << d;
    if (notes[selected] & (1 << d)) penAdded();
    autoNoted(selected, d); // with Autopencil on, a mark taken away stays away (autopen.js)
    afterChange();
    return;
  }
  // a training task (a what-if, a chain or both ways): outside the try, the number starts the one that is yours (train.js)
  if (trainTask() && (!sup || sup.wait)) return trainTry(selected, d);
  // Suppose armed: this number is the assumption (suppose.js)
  if (supArmed) {
    if (cur) return setMsg(tr("Suppose goes in an empty cell."), "warn");
    return supStart(selected, d);
  }
  if (cur === d) {
    if (pendingOverwrite) {
      pendingOverwrite = null;
      setMsg("", "");
      renderGrid();
    }
    return;
  }
  if (cur && settings.confirm && !(pendingOverwrite && pendingOverwrite.cell === selected && pendingOverwrite.d === d)) {
    pendingOverwrite = { cell: selected, d };
    setMsg(tr("The cell already has {v}. Tap {d} again to change it.", { v: cur, d }), "warn");
    renderGrid();
    return;
  }
  pushUndo();
  checked = false;
  hintCell = -1;
  pendingOverwrite = null;
  // a training board: did this number need the technique? (train.js) The numbers known before the move are needed.
  const tKnown = !sup && meta.train && meta.train.part && !meta.train.used && d === P.solution[selected] ? trainKnown() : null;
  if (!sup && meta.train && d !== P.solution[selected]) trainWrong();
  if (sup && trainSup()) trainFollow(selected, d);
  entries[selected] = d;
  // pn: how many cells had pencil notes when the number was placed. Inside a Suppose a number is not a move (the use is
  // logged when it ends, suppose.js).
  const pn = notes.reduce((a, x) => a + (x ? 1 : 0), 0);
  if (sup) sup.n++;
  else meta.moves.push(pn ? { c: selected, v: d, t: elapsed(), pn } : { c: selected, v: d, t: elapsed() });
  // the pencil's help (a setting since 7 Dec. 2026): the number goes from the pencil marks of the cells around it
  if (penHelp()) for (const j of peerSets[selected]) notes[j] &= ~(1 << d);
  chainPlaced(selected, d);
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
  if (!entries[selected]) autoCross(selected, notes[selected]); // Erase on a cell's marks: with Autopencil they stay away
  entries[selected] = 0;
  notes[selected] = 0;
  chainClearCell(selected);
  checked = false;
  pendingOverwrite = null;
  afterChange();
}
function undo() {
  if (sup && !solved && undoStack.length <= sup.u) return trainTask() ? trainDrop() : supEnd("drop"); // past the assumption: the layer goes
  const h = undoStack.pop();
  if (!h || solved) return;
  const t = elapsed();
  if (!sup)
    h.entries.forEach((v, i) => {
      if (v !== entries[i]) meta.moves.push({ c: i, v, t, u: 1 });
    });
  entries = h.entries;
  notes = h.notes;
  if (h.autoX) autoX = h.autoX;
  chainRestore(h.chain);
  checked = false;
  hintCell = -1;
  pendingOverwrite = null;
  afterChange();
}
let saveT = 0;
function afterChange() {
  autoSync(); // Autopencil: the marks as the board has them now (autopen.js)
  if (hint) {
    // A hint that does not count yet counts after all if the hint's number was just placed in a cell that was first chosen
    // after the hint. If the cell was chosen already before, you hit the hint button instead of the number you had found yourself.
    if (hint.data && !hint.counted) {
      if (entries[hint.data.cell] === hint.data.v && hint.sel !== hint.data.cell) commitHint();
      else dropHint(hint.sel === hint.data.cell && entries[hint.data.cell] === hint.data.v);
    }
    hint = null;
    renderHint();
  }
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
  if (!done && $("msg").classList.contains("good")) setMsg("", "");
  if (!done && boardFull()) setMsg(tr("The board is full, but something is wrong. “Check for errors” shows what (counts as a hint)."), "bad");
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
  selected = +i === selected ? -1 : +i;
  if (pendingOverwrite) {
    pendingOverwrite = null;
    if ($("msg").classList.contains("warn")) setMsg("", "");
  }
  renderGrid();
  renderPad();
});
document.addEventListener("keydown", (e) => {
  if (view !== "game" || !P || !$("sheet").hidden || e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
  if (e.key >= "1" && e.key <= "9" && +e.key <= (P.maxRegion || 5)) {
    input(+e.key);
    e.preventDefault();
  } else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") {
    erase();
    e.preventDefault();
  } else if (e.key.startsWith("Arrow")) {
    if (selected < 0) selected = 0;
    else {
      const r = Math.floor(selected / G.cols),
        c = selected % G.cols;
      const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
      selected = Math.min(G.rows - 1, Math.max(0, r + d[0])) * G.cols + Math.min(G.cols - 1, Math.max(0, c + d[1]));
      if (pendingOverwrite) {
        pendingOverwrite = null;
        if ($("msg").classList.contains("warn")) setMsg("", "");
      }
    }
    renderGrid();
    renderPad();
    e.preventDefault();
  } else if ((e.key === "n" || e.key === "N") && !(meta && meta.trial)) {
    noteMode = !noteMode;
    if (noteMode && chainOn()) chainToggle();
    if (noteMode && supArmed) supArmed = false;
    renderPad();
  } else if ((e.ctrlKey || e.metaKey) && e.key === "z") {
    undo();
    e.preventDefault();
  }
});
fastTap($("noteBtn"), () => {
  if (solved || (meta && meta.trial)) return;
  noteMode = !noteMode;
  if (noteMode && chainOn()) chainToggle(); // the pencil and the colours are one or the other
  if (noteMode && supArmed) supArmed = false;
  renderPad();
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
  if (sup) return setMsg(tr("End the Suppose first: It fails, Keep or Drop."), "warn");
  if (meta && (meta.camp || meta.trial)) return;
  const wrongIdx = entries.findIndex((v, i) => v && v !== P.solution[i]);
  if (wrongIdx >= 0) {
    selected = wrongIdx;
    checked = true;
    logCheck(entries.filter((v, i) => v && v !== P.solution[i]).length);
    saveCurrent();
    setMsg(tr("Fix {cell} first: the number does not match the solution.", { cell: cellName(wrongIdx) }), "bad");
    renderGrid();
    renderPad();
    return;
  }
  const sel = selected; // the cell that was chosen when hint was pressed
  hint = { data: null, k: 0 };
  renderHint();
  setTimeout(() => {
    const known = P.givens.map((g, i) => g || entries[i]);
    const data = tutor.easiest(known);
    if (!data) {
      hint = null;
      renderHint();
      setMsg(tr("Found no logical way forward from here."), "bad");
      return;
    }
    // The hint counts only when it is used (Next, Insert, the guide) or has been open for HINT_GRACE ms.
    // If it is closed before that, it was a mis-tap (e.g. next to a number), and it does not count.
    const h = { data, k: 0, counted: false, sel };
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
function commitHint() {
  if (!hint || !hint.data || hint.counted) return;
  hint.counted = true;
  clearTimeout(hintTimer);
  meta.hints++;
  meta.hintTechs.push(hint.data.hardest);
  // the hint as an event in the moves, always before the number it was for: the route analysis marks that number as got
  // past with help (statmodel.js). Placing the hinted number commits the hint, so then it goes in just before that move.
  const ev = { hint: hint.data.hardestLevel, hc: hint.data.cell, t: elapsed() },
    last = meta.moves[meta.moves.length - 1];
  if (last && last.v && !last.u && last.c === hint.data.cell && last.v === hint.data.v) {
    ev.t = last.t;
    meta.moves.splice(meta.moves.length - 1, 0, ev);
  } else meta.moves.push(ev);
  saveCurrent();
  renderStatus();
}
// closed within HINT_GRACE without being used: does not count
function dropHint(own) {
  clearTimeout(hintTimer);
  toast(own ? tr("The hint does not count: you had already chosen the cell before the hint appeared.") : tr("The hint does not count: it was closed right away."));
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
  $("hintTag").textContent = tr("Hint") + " · " + (v.nudge ? TT.label(d.hardest) : v.title);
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
  $("hintNext").textContent = last ? (d.v ? tr("Place {v}", { v: d.v }) : tr("Close")) : v.nudge ? tr("Show explanation") : tr("Next");
  // a long explanation (several hard steps) counts its steps instead of a row of dashes
  $("hintDots").innerHTML =
    d.views.length > 8
      ? `<span class="hcount">${hint.k + 1} / ${d.views.length}</span>`
      : d.views.map((_, i) => '<i class="' + (i <= hint.k ? "on" : "") + '"></i>').join("");
  const tech = v.tech !== undefined ? v.tech : d.hardest;
  $("hintGuide").hidden = !guideHas(tech); // a technique without a page (Suguru's hidden triple) has no link
  $("hintGuide").dataset.tech = tech;
  $("hintGuide").textContent = tr("Read about {tech} in the guide", { tech: inText(TT.label(tech)) });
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
  if (!d.v) return $("hintClose").onclick(); // a try's solution ends without a number (train.js trainShow)
  pushUndo();
  entries[d.cell] = d.v;
  notes[d.cell] = 0;
  hintCell = d.cell;
  selected = d.cell;
  pendingOverwrite = null;
  meta.moves.push({ c: d.cell, v: d.v, t: elapsed(), h: 1 });
  for (const j of peerSets[d.cell]) notes[j] &= ~(1 << d.v);
  const name = cellName(d.cell);
  afterChange();
  if (!solved && beginner()) setMsg(tr("Placed: {cell} = {v}.", { cell: name, v: d.v }), "good");
};
$("hintClose").onclick = () => {
  if (hint && hint.data && !hint.counted) dropHint();
  hint = null;
  renderHint();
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
// tap it. Not in a timed trial, where the clock is the point. A break you did not announce is judged after the game
// (route.js judgeMoves: away).
function setPause(on) {
  if (on && (!P || solved || (meta && meta.trial))) return;
  paused = !!on;
  syncClock();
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
  renderStatus();
}
function showMenu() {
  openSheet(
    `<div class="menu">` +
      (meta.camp || meta.trial
        ? solved
          ? ""
          : menuItem("mReveal", IC.eye, tr("Give up"), meta.trial ? tr("counts as a time out") : tr("ends the board"))
        : menuItem("mCheck", IC.check, tr("Check for errors"), (meta.checks ? tr("used {n}×", { n: meta.checks }) + " · " : "") + tr("counts as a hint")) +
          menuItem("mReveal", IC.eye, reveal ? tr("Hide the solution") : trainOpen() ? tr("Show the solution") : tr("Give up"), reveal ? "" : trainOpen() ? tr("ends the board") : tr("shows the solution"))) +
      menuItem("mRestart", IC.restart, tr("Start over")) +
      (meta.trial || solved ? "" : menuItem("mPause", IC.pause, tr("Pause"), tr("the time stops"))) +
      `</div><div class="menu">` +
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
      const on = (id, f) => {
        const x = b.querySelector("#" + id);
        if (x) x.onclick = f;
      };
      on("mTools", () => {
        closeSheet();
        openToolGuide();
      });
      on("mCheck", () => {
        closeSheet();
        checkErrors();
      });
      on("mReveal", () => {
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
      b.querySelector("#mRestart").onclick = () => {
        closeSheet();
        restart();
      };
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
        setTimeout(() => replaceGame(newSame), 280);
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
  if (sup) supEnd("drop"); // the check is for the board, not the assumption
  checked = true;
  const wrong = entries.filter((v, i) => v && v !== P.solution[i]).length;
  logCheck(wrong);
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
  if (trainTask()) return trainDrop();
  if (!entries.some(Boolean) && !notes.some(Boolean)) {
    toast(tr("There is nothing to clear."));
    return;
  }
  if (sup) supEnd("drop");
  pushUndo();
  const t = elapsed();
  entries.forEach((v, i) => {
    if (v) meta.moves.push({ c: i, v: 0, t, u: 1 });
  });
  entries = entries.map(() => 0);
  notes = notes.map(() => 0);
  chainClearAll();
  checked = false;
  hintCell = -1;
  reveal = false;
  setMsg(tr("Started over. Undo brings your numbers back."), "");
  renderAll();
  saveCurrent();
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
  const items = TT.list()
    .flatMap((c) => TT.methods(c))
    .filter((i) => TT.label(i))
    .map((i) => {
      const used = uses[i] > 0;
      return (
        `<li class="${used ? "" : "unused"} ${i === hardestIdx ? "hardest" : ""}"><span class="name"${i === hardestIdx ? ` data-hardest="${tr("hardest")}"` : ""}>${TT.label(i)}</span>` +
        `<span class="n">${used ? "×" + uses[i] : "–"}</span><span class="d">${TT.desc(i)}</span></li>`
      );
    })
    .join("");
  openSheet(
    `<div class="rating"><h2>${tr("Why {v}?", { v: levelValue(P) })}</h2>` +
      penLineHtml(P.grade) +
      profileHtml(P.grade) +
      `<h3>${tr("Puzzle code")}</h3><p>${GAME.codeNote}</p><div class="codebox">${P.code}</div>` +
      `<div class="actions row2"><button class="secondary" type="button" id="rCopy">${tr("Copy code")}</button><button class="secondary" type="button" id="rShare">${tr("Share")}</button></div>` +
      `<h3>${tr("Techniques")}</h3><p>${tr("The techniques a solver needs, and how many times. They no longer decide the number on their own.")}</p><ul class="tech">${items}</ul>` +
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
  let rows;
  if (g.tech === TT.SINGLES) {
    const way = g.avgOpts < 2 ? tr("Narrow path.") : g.avgOpts < 3.5 ? tr("Some options.") : tr("Many options.");
    rows =
      row(dec(1), tr("Only simple moves."), tr("Every number can be found directly from the numbers in the grid.")) +
      row(
        "+" + f(g.value - 1),
        way,
        tr("On average {n} places to make progress from. Fewer places make the next number harder to spot.", { n: f(g.avgOpts) }),
      );
  } else {
    const techName = TT.label(h.T);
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
    `<div class="decbar" aria-hidden="true">${bar}</div>` +
    tldr(
      esc(tr("The hardest step, plus a little for each other heavy step.")),
      esc(tr("The number is the heaviest step (peak) plus an addition for how many heavy steps there are (load). It measures effort, not which technique is used.")),
    ) +
    effortStrip(g) +
    `<dl class="profile">${rows}<dt><b>${f(total)}</b></dt><dd><b>${BAND[band]}</b>${total >= GW.cap ? " " + tr("(the scale stops at {max})", { max: dec(GW.cap) }) : ""}</dd></dl>`
  );
}

// The solved page (7 Dec. 2026: quiet unless there is something to say; before, one full report after every game, which
// after a couple of games was noise between you and the next one). Always: the seal, the time against your normal, in a
// mode the next game's target, and the next puzzle. Beyond that only what is worth saying (takeaway.js quietHtml: a
// pattern you missed that cost real time, a first find of a technique) and a break after two low-Focus games. Everything
// else is one tap away: the route analysis (the map; Go through your game, the GPS, opens from it), the board, the
// seal's details.
// While the route analysis runs it shows what is known; when the analysis and the statistics are done (analysis.js), it
// is drawn again in one go.
function showSolved(rec) {
  if (view !== "game") return;
  const gNow = games.find((g) => g.id === rec.id),
    done = !!(gNow && gNow.moves && !gNow.routePending),
    // Learn's lead is its aim (did you find the technique?); Relax and Challenge say their next target only
    out = done && gNow.mode === "learn" ? modeOutcome(gNow) : null,
    next = gNow && !gNow.routePending ? modeNextText(gNow) : null;
  let record = "";
  if (rec.solved && !rec.hints) {
    const prev = games.filter(
      (g) => g.id !== rec.id && g.solved && !g.hints && g.rows === rec.rows && g.cols === rec.cols && gBand(g) === gBand(rec),
    );
    if (prev.length && rec.ms < Math.min(...prev.map((g) => g.ms)))
      record = `<span class="record">${tr("New record on {size}, grade {g}", { size: rec.cols + "×" + rec.rows, g: gBand(rec) })}</span>`;
    else if (!prev.length)
      record = `<span class="record">${tr("First solve on {size}, grade {g} without hints", { size: rec.cols + "×" + rec.rows, g: gBand(rec) })}</span>`;
  }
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
      `<div id="takeaway">${done ? quietHtml(gNow) + focusNoteHtml(gNow) : gNow && gNow.routePending ? `<p class="sub mwait">${tr("Analysing your solving route …")}</p>` : ""}</div>` +
      `<div class="actions sbtns"><button class="primary big" type="button" id="sNew">${tr("New puzzle")} · ${esc(newSameLabel())}</button></div>` +
      // one tap away: the route analysis (Go through your game opens from it, by a tap on a move: 9 Dec. 2026, no
      // button of its own here)
      `<div class="actions row2 smore">` +
      (done ? `<button class="secondary" type="button" id="routeLine">${tr("Route analysis")}</button>` : "") +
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
// "Practise {technique}" after the game: what to practise next (statui.js whatToPractise, the same answer as home,
// Statistics and Learn)
function fillPractice(root, g) {
  const slot = root.querySelector("#sPractice");
  if (!slot) return;
  const w = whatToPractise(),
    L = w ? w.L : null;
  slot.innerHTML = L ? `<button class="secondary" type="button" id="sPractise">${tr("Practise {tech}", { tech: TT.lower(L) })}</button>` : "";
  const b = slot.querySelector("#sPractise");
  if (b)
    b.onclick = () => {
      closeSheet();
      setTimeout(() => practise(L), 280);
    };
}
