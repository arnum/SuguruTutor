// The technique guide. Every technique has the same parts in the same order, so you know what to expect: in one line what it
// gives you, then pictures: the answer first (as after a game), why it holds, and what that leaves; then what to look for,
// and its training. The boards are drawn as every board is (draw.js), with the hints' colours: blue the reason, yellow what
// changes, red a contradiction, Suppose's colour for what is only tried. The text names no cells: it points at what is
// marked. The boards and what is marked in each picture are in guidedata.js (GUIDE, by method number; tools/guide/build.js);
// the words are here: a picture's text by its key (t; or several, put together), with its numbers (p).

const GUIDE_SU = APP.id === "suguru";
const guideHas = (m) => !!GUIDE[m];

// A picture's text. v is always the number found.
const GUIDE_TEXT = {
  // the answer first
  answer: tr("The ringed cell is {v}."),
  neighbour: tr("The ringed cell is {v}. The two blue cells show it, though we don't know which of them is {v}."),
  nook: tr("The ringed cell is {v}. The two blue cells are the same number, and that shows it."),
  nakedPair: tr("The ringed cell is {v}. The two blue cells are the pair that shows it."),
  hiddenPair: tr("The ringed cell is {v}. The two blue cells are taken by other numbers, and that shows it."),
  mixedPair: tr("The ringed cell is {v}. The blue pair shows it, even though its cells are in two regions."),
  nakedTriple: tr("The ringed cell is {v}. The three blue cells are the triple that shows it."),
  hiddenTriple: tr("The ringed cell is {v}. The three blue cells are taken by other numbers, and that shows it."),
  mixedTriple: tr("The ringed cell is {v}. The blue triple shows it, even though its cells are in two regions."),
  chain: tr("The ringed cell is {v}. One of the two filled {x}s must be right, and that is enough to show it."),
  chainEnd: tr("The ringed cell is {v}. One of the two filled numbers must be right, {a} or {b}, and that is enough to show it."),
  chainLoop: tr("The ringed cell is {v}. The yellow cell can only be one of the two filled numbers, and that is enough to show it."),
  tried: tr("The ringed cell is {v}. We find it by trying {x} in the yellow cell, and failing."),
  both: tr("The ringed cell is {v}, whichever of its two numbers the blue cell has."),
  // why
  only: tr("The blue numbers rule out all the others. Only {v} is left."),
  place: tr("The blue {v}s rule out the rest of the outline. This is the only place left for {v}."),
  shape: tr("The ringed cell touches every cell of the outlined region. That region holds 1 to {n}, so the ringed cell is none of those, and in its own region only {v} is left."),
  neighbourWhy: tr("{d} must go in one of the blue cells. The yellow cell sees them both, so it cannot be {d} either way."),
  nookWhy: tr("The arrow starts in a cell that sees all of the outline except one cell. Its own region is no bigger, so its number is in the outline too, and fits only in that one cell."),
  nookSo: tr("So the two are the same number. The first can only be {a} or {b}, so the yellow one loses the rest."),
  nakedPairWhy: tr("The blue cells see each other and can only be {a} and {b}: one each. The yellow cell sees both, so it cannot be {x}."),
  hiddenPairWhy: tr("Inside the outline, {a} and {b} only fit in the blue cells. They take one each, so there is no room there for anything else."),
  mixedPairWhy: tr("The blue cells can only be {a} and {b}: one each. The yellow cell touches one of them and shares the outlined region with the other, so it cannot be {x}."),
  nakedTripleWhy: tr("The blue cells see each other and share only {a}, {b} and {c}: one each. A yellow cell sees all three, so it gets none of those."),
  hiddenTripleWhy: tr("Inside the outline, {a}, {b} and {c} only fit in the blue cells. They take one each, so there is no room there for anything else."),
  mixedTripleWhy: tr("The blue cells share only {a}, {b} and {c}: one each. The yellow cell sees all three, some by touching and some through the outlined region, so it gets none of those."),
  // a chain: what ties the two ends together, where each way leads, and what that leaves (sentences put together, build.js)
  tiePlaces: tr("What ties them together are the blue cells: inside the outline, {d} only fits in those two."),
  tieCell: tr("What ties them together is the blue cell: it can only be {a} or {b}."),
  firstPlace: tr("Say it is here."),
  firstCell: tr("Say it is {a}."),
  secondPlace: tr("If not, it is here."),
  secondCell: tr("If not, it is {b}."),
  thenEnd: tr("Then one of the two is right already."),
  thenCell: tr("Then the cell with the filled {x} cannot be {e}, so it is {x}."),
  thenPlace: tr("Then {x} is out where it is crossed out, and the thin outline has only one place left for it."),
  thenLong: tr("Then one number follows from another, until the filled {x}."),
  claim: tr("It is one or the other, so one of the two filled {x}s is right. A yellow cell sees both, so it cannot be {x}."),
  claimEnd: tr("It is one or the other, so one of the two filled numbers is right: {a} or {b}. Either way, the yellow cell is not {x}."),
  claimLoop: tr("It is one or the other, so the yellow cell is {a} or {b}. It loses the rest."),
  // trying a number
  stuck1: tr("Try {x} in the yellow cell, and follow only the {x}s. One of the red cells must be {x} too, but there is no room left for it. So the yellow cell is not {x}."),
  stuck: tr("Try {x} in the yellow cell. The pale numbers follow, the strongest first, until the red cell has nothing left. So the yellow cell is not {x}."),
  way1: tr("First way: the blue cell is {a}. The pale numbers follow, the strongest first, and the yellow cell is not {v}."),
  way2: tr("Second way: the blue cell is {b}. The pale numbers follow, and the yellow cell is not {v} this time either."),
  bothSo: tr("One of the two ways is right. So the yellow cell is not {v}, and we never needed to know which."),
  then: tr("Try {x} in the yellow cell. The pale numbers follow, the strongest first."),
  thenOne: tr("Try {x} in the yellow cell. The pale number follows."),
  thenTry: tr("Try {x} in the yellow cell."),
  thenPair: tr("Now the two blue cells are a pair, {a} and {b}. The yellow cell loses both."),
  thenPlaces: tr("Now {d} must go in one of the blue cells. The yellow cell sees them both and loses {d}."),
  stuckPlaces: tr("Now {d} must go in one of the blue cells. So the red cell has nothing left, and the yellow cell is not {x}."),
  stuckHere: tr("Now the red cell has nothing left. So the cell we tried is not {x}."),
  // what it leaves
  endCell: tr("That leaves only {v} in the ringed cell."),
  endPlace: tr("That leaves only one place for {v} inside the outline."),
};

// Each technique, by its method's id: what it gives you in one line, and what to look for
const GUIDE_WORDS = {
  nakedSingle: [tr("A cell with only one number left."), GUIDE_SU ? tr("Cells in small regions, and cells with many numbers around them.") : tr("Cells whose row, column and box are nearly full.")],
  hiddenSingle: [tr("A number with only one place left."), GUIDE_SU ? tr("The highest numbers in a region, 4 and 5: they have the fewest places.") : tr("A number that is already in many rows and columns. Scan one box at a time.")],
  regionShape: [
    tr("A cell that is its region's largest number, whatever else is on the board."),
    tr("A cell that touches every cell of a region one smaller than its own: in the bend of a region that wraps around a small one, or beside a short straight one."),
  ],
  neighbour: [
    tr("Wherever the number lands, it blocks the same cell."),
    GUIDE_SU ? tr("A number with two places close together in a region, and regions of two cells.") : tr("A box where a number only fits in one row or column, or a row or column where it only fits in one box."),
  ],
  nook: [tr("Two cells that must be the same number."), tr("A cell in the bend of an S-shaped region, or beside a straight line of four. Check that its own region is no bigger.")],
  nakedPair: [tr("Two cells share two numbers, and use them up."), GUIDE_SU ? tr("Two touching cells with the same two options. They may be in different regions.") : tr("Two cells with the same two pencil marks in a row, column or box.")],
  hiddenPair: [tr("Two numbers share two places, and take them."), tr("Two numbers that only fit in the same two places. Look at the numbers, not the cells.")],
  mixedPair: [tr("A pair seen two ways: by touching, and through the region."), tr("A pair in two regions. In each region, look for a cell that touches the other half.")],
  nakedTriple: [
    tr("Three cells share three numbers, and use them up."),
    GUIDE_SU ? tr("Blocks of 2×2: all four cells see each other, so three of them often decide the fourth.") : tr("Three cells in a row, column or box with three numbers between them. Each cell may have only two of the three."),
  ],
  hiddenTriple: [tr("Three numbers share three places, and take them."), tr("Three numbers that only fit in the same three places. The other empty cells are often a pair or a triple that is easier to see.")],
  mixedTriple: [tr("A triple seen two ways: by touching, and through the region."), tr("A triple in two regions. In the region with two of its cells, look for a cell that touches the third.")],
  shortChain: [tr("One number in two regions: one of the two ends has it."), tr("A number with only two places in each of two regions. If one place in the first sees one in the second, they can't both have it, so one of the two others does.")],
  chain1: [tr("One number, followed from place to place: one of the two ends has it."), GUIDE_SU ? tr("A number with only two places in a region. Follow each of them: does it take the number from a cell in a region that then has only one place left?") : tr("A number with only two places in a row, column or box. Follow each of them: does it take the number from a cell in another that then has only one place left?")],
  xyWing: [tr("Three cells in a bend: one of the two ends has the number they share."), tr("A cell with two options, say 1 and 2, that sees a cell with 1 and 3 and a cell with 2 and 3. Whatever it is, one of those two becomes 3.")],
  chain2: [tr("Cells with two options, each deciding the next: one of the two ends has the number."), tr("A cell with two options. Follow each of them through other cells with two options: do both ways end at the same number?")],
  wWing: [tr("Two cells with the same two options, tied together by a number with only two places."), tr("Two cells far apart with the same two options, say 1 and 2. They are tied together if a region has only two places for 1, one beside each of them. Then one of the two cells loses its 1 and is 2.")],
  chainMixed: [tr("A chain of both kinds: cells with two options, and numbers with two places."), tr("Follow a number with two places or a cell with two options, and go on through either kind: do both ways end at the same number?")],
  whatIf1: [tr("Try a number, follow only that number, and see where it gets stuck."), tr("A number with few places left in several regions, rows or columns close together.")],
  whatIfSingles: [tr("Try a number, follow the easy numbers, and see where they get stuck."), tr("A cell with two options that quickly decides several others.")],
  bothWays: [tr("Try both options: what is true both times is true."), tr("A cell with two options that both reach the same place.")],
  whatIfTech: [tr("Try a number, and use the other techniques on the way."), tr("A cell with two options, when nothing else works. Suppose lets you take it all back.")],
};
const GUIDE_GROUPS = [
  { is: (u) => u === TT.SINGLES, name: tr("Easy numbers"), about: tr("Most of every puzzle. Look for these first, and again after every number you place.") },
  { is: (u) => TT.family(u) === "basic", name: tr("Patterns"), about: tr("When no easy number is left: a few cells that rule a number out in another.") },
  { is: (u) => TT.family(u) === "chain", name: tr("Chains"), about: tr("Two cells far apart can still be tied together. Somewhere between them there are only two possibilities: the one decides one cell, the other decides the other. So one of the two cells must be right, and what sees both loses the number.") },
  { is: (u) => TT.family(u) === "whatif", name: tr("What-if"), about: tr("Try a number, and see what happens.") },
];

// One picture. The number found is ringed in every one of them: with its number, or only the ring where the cell shows
// its options or a number being tried.
function guideBoard(ex, f) {
  const region = ex.region.split(" ").map(Number),
    nums = (s) => [...s].map(Number),
    sizes = {},
    v = f.v,
    c = ex.cell,
    busy = (v.hypo && v.hypo[c] !== undefined) || (v.strike && v.strike[c]) || (v.ways || []).concat(v.out || []).flat().some((k) => k >> 4 === c);
  region.forEach((r) => (sizes[r] = (sizes[r] || 0) + 1));
  return boardSvg(
    { rows: ex.rows, cols: ex.cols, region, givens: nums(ex.givens), values: nums(ex.known), maxR: Math.max(...Object.values(sizes)) },
    Object.assign({ labels: false, label: guideText(f) }, v, busy ? { answer: c } : { marks: [{ c, v: ex.v, col: "var(--you)" }] }),
  );
}
// (a picture of the tools' guide has its own text, and the buttons tapped in it: keys, "*" = pressed; toolguide.js)
const guideText = (f) => f.text || [].concat(f.t).map((t) => trFill(GUIDE_TEXT[t], f.p)).join(" ");
const keyChips = (keys) => keys.map((k) => `<span class="${k.endsWith("*") ? "on" : ""}">${esc(k.replace(/\*$/, ""))}</span>`).join("");
// pictures with ‹ ›, as the boards after a game (the arrows are handled for the whole page, analysis.js); a tap on the
// board goes one on (bindGuideTap)
function guideSteps(ex, pics) {
  const n = pics.length;
  return (
    `<div class="mbsteps" data-k="0">` +
    pics
      .map(
        (f, k) =>
          `<div class="mbstep"${k ? " hidden" : ""}>${f.keys ? `<div class="tgkeys" aria-label="${esc(tr("Buttons"))}">${keyChips(f.keys)}</div>` : ""}<div class="tgboard">${guideBoard(ex, f)}</div>` +
          `<div class="mbstepnav"><button type="button" data-mbstep="-1" aria-label="${esc(tr("Previous step"))}"${k ? "" : " disabled"}>‹</button>` +
          `<span>${tr("Step {k} of {n}", { k: k + 1, n })}</span>` +
          `<button type="button" data-mbstep="1" aria-label="${esc(tr("Next step"))}"${k === n - 1 ? " disabled" : ""}>›</button></div>` +
          `<p class="mbtext">${esc(guideText(f))}</p></div>`,
      )
      .join("") +
    `</div>`
  );
}
// tapping a board goes one picture on, and from the last back to the first
function bindGuideTap(root) {
  root.querySelectorAll(".mbsteps").forEach((box) =>
    box.querySelectorAll(".tgboard").forEach(
      (b) =>
        (b.onclick = () => {
          const st = [...box.querySelectorAll(":scope > .mbstep")],
            k = (+box.dataset.k + 1) % st.length;
          st.forEach((x, j) => (x.hidden = j !== k));
          box.dataset.k = k;
        }),
    ),
  );
}
// What can be trained for a method: its own training (the nook), its technique's, or 0 (practised by playing)
const guideTrain = (m) => TT.targets().find((t) => TT.targetMethod(t) === m) || TT.targets().find((t) => t === TT.unitOf(m)) || 0;
// A technique's inside, made when it is opened
function guideOpen(d) {
  const m = +d.dataset.m,
    ex = GUIDE[m],
    box = d.querySelector(".gdbody"),
    t = guideTrain(m);
  if (box.firstChild) return;
  box.innerHTML =
    guideSteps(ex, ex.pics) +
    `<p class="gdlook"><b>${tr("Look for")}</b> ${esc(GUIDE_WORDS[TT.method(m).id][1])}</p>` +
    (t ? `<div class="actions"><button class="secondary" type="button">${esc(tr("Practise {tech}", { tech: TT.targetLower(t) }))}</button></div>` : "");
  bindGuideTap(box);
  if (t) box.querySelector(".actions button").onclick = () => trainStart(t, "practice");
}
function renderGuide() {
  const body = $("guideBody");
  if (body.firstChild) return; // as you left it
  const left = TT.list().flatMap((u) => TT.methods(u).filter(guideHas));
  // the rules first, beside a small board that is solved
  const p = puzzleFromCode(GAME.rulesBoard),
    small = { d: { rows: p.rows, cols: p.cols, region: p.region, givens: p.givens }, maxR: p.maxRegion };
  body.innerHTML =
    `<h3>${tr("The rules")}</h3><div class="gdrules"><div>${miniBoard(small, p.solution, null, null, {}, { label: tr("A solved board") })}</div><p>${GAME.rules(Math.max(...SIZES.map((s) => (GUIDE_SU ? 5 : s.r))))}${GAME.rulesNote ? " " + GAME.rulesNote : ""}</p></div>` +
    `<h3>${tr("The techniques")}</h3><p class="gdintro">${tr("Every technique is shown the same way: the answer first, then why, then what to look for.")}</p>` +
    `<ul class="gdkey">` +
    [
      [`<i class="ring"></i>`, tr("the number you find")],
      [`<i style="background:var(--pat)"></i>`, tr("the reason")],
      [`<i style="background:var(--tgt)"></i>`, tr("what changes")],
      [`<i style="background:var(--badbg)"></i>`, tr("impossible")],
      [`<i class="way"></i><i class="way b"></i>`, tr("one way and the other: one of them is right")],
    ]
      .map(([i, t]) => `<li>${i}${t}</li>`)
      .join("") +
    `</ul>` +
    `<p class="gdnote">${GUIDE_SU ? tr("Two cells see each other when they touch, also at a corner, or share a region.") : tr("Two cells see each other when they share a row, a column or a box.")}</p>` +
    GUIDE_GROUPS.map((g) => {
      const ms = left.filter((m) => g.is(TT.unitOf(m)));
      ms.forEach((m) => left.splice(left.indexOf(m), 1));
      if (!ms.length) return "";
      return (
        `<h3>${g.name}</h3><p class="gdabout">${g.about}</p>` +
        ms
          .map(
            (m) =>
              `<details class="gd" id="gd-${m}" data-m="${m}"><summary><b>${esc(TT.label(m))}</b><span>${esc(GUIDE_WORDS[TT.method(m).id][0])}</span></summary><div class="gdbody"></div></details>`,
          )
          .join("")
      );
    }).join("");
  body.querySelectorAll(".gd").forEach((d) => d.addEventListener("toggle", () => d.open && guideOpen(d)));
}
// Opens the guide, at a technique (its method's number) if it is in it. From a link on a sheet, the sheet closes (it lies
// over every screen) and reopen opens it again on the way back
function openGuide(m, reopen) {
  if (reopen) {
    sheetOnClose = null;
    closeSheet();
  }
  backSheet = reopen || null;
  go("guide");
  const d = m != null && $("gd-" + m);
  if (!d) return;
  guideOpen(d);
  d.open = true;
  d.scrollIntoView();
}
