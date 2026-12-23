// After the game: what you did well, and up to three moments worth a second look, each shown on a board straight away
// (afterGameHtml). A moment is an overlooked easy number, a long search while easy numbers were ready, or an error. What
// counts as quick, a long search or being away is the move judgement's (route.js), not this file's.

// What to look for when you overlooked a technique is the technique table's tip (TT.tip).

function takeaway(g) {
  if (!g || !g.moves || !g.moves.length) return null;
  const list = judgedMoves(g); // with the marks errors have, and stuck and quick
  const r = g.route || routeSummary(list);
  const nm = (c) => "abcdefghij"[c % g.cols] + (Math.floor(c / g.cols) + 1);
  const primary = list.map((m, i) => Object.assign({ i }, m)).filter((m) => m.cls === "wrong" && !m.follow && !m.slip);

  // ---------- Good
  let good = null,
    noErrSaid = false;
  const fast = list
    .map((m, i) => Object.assign({ i }, m))
    .filter((m) => !smImprovised(g) && judged(m) && m.quick && m.dt >= 1000)
    .sort((a, b) => TT.order(moveLevel(b), moveLevel(a)) || a.dt - b.dt)[0];
  const pct = r.n ? Math.round((100 * r.easy) / r.n) : 0;
  // without a board beside it: no cell names (3 Dec. 2026), unless you asked for them
  if (fast)
    good = settings.coords
      ? tr("Move {k}: you found {cell} = {v} with {tech} in {time}. That usually takes you {usual}.", { k: fast.i + 1, cell: nm(fast.c), v: fast.v, tech: TT.lower(moveLevel(fast)), time: fmtS(fast.dt / 1000), usual: fmtS(fast.nrm) })
      : tr("Move {k}: {tech} in {time}. That usually takes you {usual}.", { k: fast.i + 1, tech: TT.lower(moveLevel(fast)), time: fmtS(fast.dt / 1000), usual: fmtS(fast.nrm) });
  // the same expected time as the bar above it (statui.js): faster than most of your normal
  else if (g.solved && expectedAfter(g) && expectedAfter(g).place >= 0.75) good = placeText(expectedAfter(g).place);
  else if (!primary.length && pct >= 90) (good = tr("No errors, and {a} of your {n} moves were the easiest available.", { a: r.easy, n: r.n })), (noErrSaid = true);
  else if (r.ahead) good = r.ahead === 1 ? tr("You thought ahead once and got it right.") : tr("You thought ahead {n} times and got it right.", { n: r.ahead });
  else if (pct >= 75) good = tr("{a} of your {n} moves were the easiest available.", { a: r.easy, n: r.n });
  else good = tr("You finished it: {n} numbers in {time}.", { n: list.filter((m) => m.cls !== "wrong").length, time: fmt(g.ms) });
  if (!primary.length && !noErrSaid && list.length >= 8) good += " " + tr("And no errors.");

  // ---------- To learn: what cost the most time. Overlooked numbers are the same lessons as in the route analysis ("What you can learn"),
  // so the two places say the same thing.
  const cands = [];
  routeLessons(g).forEach((L) => {
    const text = lessonShort(L, nm, g);
    if (!text) return;
    const e = L.e,
      tech = TT.lower(e.L);
    // the lesson's number has the colour it has on the board that is shown first (your own number in a long search: orange)
    const tag = cvTag(nm, e.c, e.v, L.mode === "easy" ? "var(--warnText)" : "var(--you)");
    const head = settings.coords
      ? L.parts.some((x) => x.type !== "self")
        ? tr("{cell} = {v} ({tech}) was waiting during {parts}.", { cell: nm(e.c), v: e.v, tech, parts: lessonParts(L) })
        : tr("You searched {time} for {cell} = {v} ({tech}).", { cell: nm(e.c), v: e.v, tech, time: fmt(L.selfDt * 1000) })
      : L.parts.some((x) => x.type !== "self")
        ? tr("{num} ({tech}) was waiting during {parts}.", { num: tag, tech, parts: lessonParts(L) })
        : tr("You searched {time} for {num} ({tech}).", { num: tag, tech, time: fmt(L.selfDt * 1000) });
    // advice about exactly this number when there is some, otherwise how to spot the technique
    const tip = (e.L === TT.SINGLES && spotTip(g, e, L.parts[0].i)) || TT.tip(e.L) || null;
    cands.push({ cost: L.cost, prio: 2, mode: L.mode, i: L.board, L: e.L, cell: e.c, text, head, tip });
  });
  list
    .map((m, i) => (judged(m) && isLapse(m) ? i : -1))
    .filter((i) => i >= 0)
    .forEach((i) => {
      const m = list[i],
        lp = lapseInfo(g, i),
        tip = lp.tip;
      cands.push({
        cost: m.dt / 1000 - (m.nrm || 4),
        prio: 1,
        mode: "easy",
        i,
        L: TT.SINGLES,
        cell: lp.cell,
        text: tr("Move {k}: you searched {time} for an easy number, even though {n} were ready.", { k: i + 1, time: fmt(m.dt), n: m.nAvail }) + " " + tip,
        head: tr("You searched {time} for an easy number, even though {n} were ready.", { time: fmt(m.dt), n: m.nAvail }),
        tip,
      });
    });
  primary.forEach((m) => {
    const fixed = m.fixT !== undefined && !m.legacy ? (m.fixT - m.t) / 1000 : 30,
      why = errWhy(g, m, nm);
    cands.push({
      cost: fixed + 20,
      prio: 3,
      mode: "err",
      i: m.i,
      L: null,
      cell: m.c,
      text: tr("Move {k}: {cell} = {v} was wrong.", { k: m.i + 1, cell: nm(m.c), v: m.v }) + " " + why,
      head: settings.coords ? tr("{cell} = {v} was wrong.", { cell: nm(m.c), v: m.v }) : tr("{num} was wrong.", { num: cvTag(nm, m.c, m.v, "var(--bad)") }),
      tip: why,
    });
  });
  cands.sort((a, b) => b.cost - a.cost || b.prio - a.prio);
  // up to three moments, one per number
  const seen = new Set(),
    moments = [];
  for (const x of cands) {
    if (x.cost < 8 || moments.length >= 3) continue;
    if (x.cell != null && seen.has(x.cell)) continue;
    if (x.cell != null) seen.add(x.cell);
    moments.push(x);
  }
  return { good, learn: moments[0] || null, moments };
}

// Advice for a long search while several easy numbers were ready (tip): the advice for the easiest of them, otherwise the
// general one; with the cell of the example (so two moments about the same number are not both shown)
function lapseInfo(g, i) {
  const P2 = g.code ? routePuzzle(g) : null;
  if (!P2) return { tip: GAME.stuckTip };
  try {
    const known = boardBefore(P2, g.moves, i);
    if (known.unsure.length) return { tip: GAME.stuckTip };
    const h = P2.tu.easiest(known);
    const nm = (c) => "abcdefghij"[c % P2.d.cols] + (Math.floor(c / P2.d.cols) + 1);
    const t = h && h.hardestLevel === TT.SINGLES ? spotTip(g, { c: h.cell, v: h.v, L: TT.SINGLES }, i) : null;
    const ex = settings.coords ? tr("For example {cell} = {v}:", { cell: nm(h.cell), v: h.v }) : tr("For example {num}:", { num: cvTag(nm, h.cell, h.v, "var(--you)") });
    return t ? { tip: ex + " " + t, cell: h.cell } : { tip: GAME.stuckTip };
  } catch (e) {
    return { tip: GAME.stuckTip };
  }
}
// The two boards of a moment and what the switch calls them (a moment with one board has no switch)
const momentSwitch = (mode, L) =>
  ({
    cmp: [tr("Your move"), tr("Easier then")],
    easy: [tr("What you found"), TT.beyond(L) ? tr("Just as easy then") : tr("Easy numbers then")],
    err: [tr("What you placed"), tr("The right number")],
  })[mode] || null;
// ---------- The solved page's one thing to say (7 Dec. 2026: quiet unless there is something to say; before, the same
// report after every game, noise after a couple of games). Worth saying is what you cannot know yourself: a number that was
// waiting while you did something else, and your first find of a technique beyond the singles without help. Not a long
// search for the number you then found (you felt that one; the route analysis and the technique list have it), nor an error
// (usually a slip). On the 96 games since 7 Dec. it speaks after 20, the aim being about one in five. More is one tap away.
// Your first find of a technique without help: the earliest such move in this game whose technique no earlier game had
// (found or met: the moves, or for older games their summary). A lucky guess is no find: no improvised game has one
function firstFind(g) {
  if (!g.moves || smImprovised(g)) return null;
  const found = g.moves.map((m, i) => [m, i]).filter(([m]) => judged(m) && m.cls !== "wrong" && m.cls !== "guess" && TT.beyond(moveLevel(m)) && moveLevel(m) !== TT.GUESS);
  if (!found.length) return null;
  const met = new Set();
  for (const x of games) {
    if (x.id === g.id || !(x.end < g.end) || smImprovised(x)) continue;
    if (x.moves) x.moves.forEach((m) => m.cls !== "wrong" && moveLevel(m) && met.add(moveLevel(m)));
    else ((x.route && x.route.ctx) || []).forEach((c) => met.add(c[0]));
  }
  const f = found.find(([m]) => !met.has(moveLevel(m)));
  return f ? { L: moveLevel(f[0]), i: f[1] } : null;
}
function quietNote(g) {
  const t = takeaway(g);
  if (!t) return null;
  const miss = t.moments.find((m) => m.mode === "cmp") || null, // your move against the number that was waiting
    first = firstFind(g);
  return miss || first ? { miss, first } : null;
}
function quietHtml(g) {
  // an improvised game: what it does not count in; what was waiting or found on the way says nothing there
  const im = improvisedHtml(g);
  if (im) return `<div class="quiet"><p class="qfirst">${im}</p></div>`;
  const q = quietNote(g);
  if (!q) return "";
  let s = "";
  if (q.first)
    s += `<p class="qfirst"><b>${tr("A first")}</b> ${tr("You found {tech} on your own for the first time.", { tech: TT.lower(q.first.L) })} <button class="link" type="button" data-replay="${q.first.i}">${tr("See it")}</button></p>`;
  if (q.miss) s += momentsHtml(g, [q.miss], tr("Worth a look"));
  return `<div class="quiet">${s}</div>`;
}
// The board comes first: up to three moments, each on its board, with what happened in one line. On a phone one board at a
// time (the lesson first; tap the board or the switch for your own move); on a wide screen both side by side.
// A clean game shows the board as it ended.
function afterGameHtml(g) {
  const t = takeaway(g);
  if (!t) return "";
  const good = `<p class="mgood"><b>${tr("Well done")}</b> ${t.good}</p>`;
  // nothing worth a second look: a line, without a heading or the board again ("See board" has it)
  if (!t.moments.length) return `<div class="moment clean"><p class="mtext">${tr("Nothing worth a second look this time.")}</p>${good}</div>`;
  return momentsHtml(g, t.moments, null, good);
}
// The moments on their boards (a pager when more than one); head: a heading over them, tail: a line under them
function momentsHtml(g, moments, head, tail = "") {
  const n = moments.length;
  return (
    `<div class="moments">` +
    (head ? `<p class="mhead2"><b>${esc(head)}</b></p>` : "") +
    moments
      .map((m, k) => {
        const sw = momentSwitch(m.mode, m.L);
        return (
          `<div class="moment" data-k="${k}" data-show="1"${k ? " hidden" : ""}>` +
          `<div class="mhead"><b>${tr("Move {k}", { k: m.i + 1 })}</b>` +
          (sw
            ? `<div class="mswitch" role="group" aria-label="${esc(tr("Which board to show"))}"><button type="button" data-s="0" aria-pressed="false">${sw[0]}</button><button type="button" data-s="1" aria-pressed="true">${sw[1]}</button></div>`
            : "") +
          `</div>` +
          (g.code ? mboardSlot(g, { i: m.i }, m.mode) : "") +
          `<p class="mtext">${m.head}${m.tip ? " " + m.tip : ""}</p></div>`
        );
      })
      .join("") +
    (n > 1
      ? `<div class="mpager"><button type="button" data-step="-1" aria-label="${esc(tr("Previous"))}">‹</button><span class="mcount">1 / ${n}</span><button type="button" data-step="1" aria-label="${esc(tr("Next"))}">›</button></div>`
      : "") +
    tail +
    `</div>`
  );
}
function bindAfterGame(root, g) {
  const box = root.querySelector(".moments");
  if (!box) return;
  const ms = [...box.querySelectorAll(".moment")];
  const draw = (mo) => {
    const el = mo.querySelector(".mboard:not([data-done])");
    if (!el) return;
    el.dataset.done = 1;
    try {
      el.innerHTML = mboardHtml(g, +el.dataset.mi, el.dataset.mode) || "";
    } catch (e) {
      el.innerHTML = "";
    }
    // only one board after all (nothing else was ready): no switch
    if (el.querySelector(".mbpair.one")) mo.querySelectorAll(".mswitch").forEach((x) => x.remove());
  };
  const show = (mo, s) => {
    mo.dataset.show = s;
    mo.querySelectorAll(".mswitch button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.s === String(s)));
  };
  ms.forEach((mo) => {
    mo.querySelectorAll(".mswitch button").forEach((b) => (b.onclick = () => show(mo, +b.dataset.s)));
    // tapping the board shows the other one
    mo.addEventListener("click", (e) => {
      if (e.target.closest(".mbstepnav")) return; // stepping through an explanation
      if (e.target.closest(".mbpair:not(.one)") && mo.querySelector(".mswitch")) show(mo, mo.dataset.show === "1" ? 0 : 1);
    });
  });
  let k = 0;
  const go2 = (d) => {
    ms[k].hidden = true;
    k = (k + d + ms.length) % ms.length;
    ms[k].hidden = false;
    draw(ms[k]);
    const c = box.querySelector(".mcount");
    if (c) c.textContent = k + 1 + " / " + ms.length;
  };
  box.querySelectorAll(".mpager button").forEach((b) => (b.onclick = () => go2(+b.dataset.step)));
  setTimeout(() => draw(ms[0]), 30);
}
// The sheet after a campaign board or a timed trial: its moments, the route line, See board and Home (again: opens the sheet
// again, on the way back). Returns on(id, f) for the buttons of its own
function resultTaps(sheet, rec, again, onward = {}) {
  if (rec.moves && !rec.routePending) bindAfterGame(sheet, rec);
  const on = tapsIn(sheet);
  on("routeLine", () => {
    if (!rec.moves) return;
    closeSheet();
    setTimeout(() => showRoute(rec, again), 280);
  });
  on("sFinal", () => showFinal(rec, again));
  on("sHome", () => {
    closeSheet();
    go("home", { back: true });
  });
  for (const id in onward)
    on(id, () => {
      closeSheet();
      onward[id]();
    });
}

// Why was the number wrong? From the board just before: did it break a rule (the game's ruleBreak in js/game.js), or was
// it the reasoning itself that went wrong?
function errWhy(g, m, nm) {
  const P2 = g.code ? routePuzzle(g) : null;
  if (!P2) return GAME.checkTip;
  const known = boardBefore(P2, g.moves, m.i);
  if (known.unsure.length) return GAME.checkTip;
  const vis = known.slice();
  known.wrong.forEach(([c, v]) => (vis[c] = v)); // wrong numbers that stood on the board too
  const broke = GAME.ruleBreak(P2, vis, m.c, m.v, settings.coords ? nm : null);
  if (broke) return broke;
  return (
    tr("Nothing on the board ruled it out directly, so it was the reasoning that went wrong. The cell had to be {right}.", { right: P2.sol[m.c] }) +
    " " +
    tr("When in doubt, pencil in the options before placing the number.")
  );
}
