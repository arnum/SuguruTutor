// Pencil, colours and Suppose: a short guide to the board's own tools, with examples on real boards drawn as the game
// draws them (27 Nov. 2026; the links went and Suppose came on 7 Dec. 2026). Opened from the game's menu and from the "?"
// in the colours' bar. As in the technique guide (guide.js), what it is for comes first, then how (14 Dec. 2026). Each
// example steps through with the same ‹ › as the boards after a game; the chips above a board are the buttons tapped in it.
//
// An example: a board (all its numbers drawn as given), pencil marks, and frames that add to it in turn (a frame with
// peek: true shows where it ends: what it adds is not carried on to the next):
//   notes {cell: "13"} (marks, "" for none), set {cell: v} (a number placed), col {"c4:1": "A"} (a colour on a mark);
// and, for that frame only: ring (the selected cell), target and strike (a cell that loses a mark), outline (a house),
// digit (the number chosen with Colours on: its marks stand out), keys (the buttons; "*" = pressed). An example's focus
// (cells) dims the rest of a big board in every frame.
// Every claim was checked on the board's solution: the colour boards were found by a search (27 Nov. 2026). The cell colours'
// board is a nook (28 Nov. 2026). A colour on a cell itself: {"c4:0": "A"}.

const TG_COLS = "abcdefghij";

function toolExamples() {
  if (APP.id === "sudoku") {
    const D1 = "26...54.9...72.63.....6..2.3796....2416832597.2....34668..9..54.54.86..31.25...68",
      N1 = { c1: "1378", d1: "13", e1: "1", h1: "178", a2: "589", b2: "49", c2: "158", f2: "1489", i2: "15", a3: "5789", b3: "349", c3: "13578", d3: "1349", f3: "13489", g3: "178", i3: "15", e4: "145", f4: "14", g4: "18", h4: "18", a6: "58", c6: "58", d6: "19", e6: "157", f6: "179", c7: "37", d7: "123", f7: "137", g7: "127", a8: "79", d8: "12", g8: "1279", h8: "17", b9: "39", e9: "47", f9: "347", g9: "79" },
      row = (r) => Array.from({ length: 9 }, (_, c) => TG_COLS[c] + r),
      col = (c) => Array.from({ length: 9 }, (_, r) => c + (r + 1)),
      box = (br, bc) => Array.from({ length: 9 }, (_, k) => TG_COLS[bc * 3 + (k % 3)] + (br * 3 + Math.floor(k / 3) + 1));
    return [
      {
        id: "pencil",
        title: tr("Pencil"),
        tldr: tr("Small marks for the numbers a cell can still be."),
        rows: 9,
        cols: 9,
        board: D1,
        notes: Object.assign({}, N1, { d1: "" }),
        frames: [
          { ring: "d1", keys: [tr("Pencil") + "*"], text: tr("Pencil on, then a cell, then the numbers it can be.") },
          { notes: { d1: "13" }, ring: "d1", keys: [tr("Pencil") + "*", "1", "3"], text: tr("Each becomes a small mark. Tap a number again to take its mark away.") },
          {
            set: { e1: 1 },
            notes: { c1: "378", d1: "3", h1: "78", e4: "45", e6: "57", f2: "489", d3: "349", f3: "3489" },
            ring: "e1",
            keys: [tr("Pencil"), "1"],
            text: tr("Pencil off, place a number: it leaves the marks in its row, column and box."),
          },
        ],
      },
      {
        id: "colours",
        title: tr("Colours"),
        tldr: tr("Two highlighters: A and B mean what you say they mean."),
        rows: 9,
        cols: 9,
        board: D1,
        notes: N1,
        focus: ["b2", "b3", "d3", "f2", "f3", "e4", "f4", "e9", "f9"], // the cells where 4 can go
        frames: [
          {
            peek: true,
            col: { "e4:4": "A", "f4:4": "B", "e9:4": "B", "f9:4": "A" },
            target: ["f2", "f3"],
            strike: { f2: "4", f3: "4" },
            digit: 4,
            text: tr("What it is for: 4 is in all the As or in all the Bs. The yellow cells see both, so they lose the 4."),
          },
          { digit: 4, keys: [tr("Colours") + "*", "4*"], text: tr("Colours on, then the number: its marks stand out.") },
          { col: { "e4:4": "A", "f4:4": "B" }, outline: row(4), digit: 4, text: tr("Tap a cell once for A, twice for B. 4 has two places in this row, so one of them is 4: one A, the other B.") },
          { col: { "e9:4": "B", "f9:4": "A" }, outline: [col("e"), row(9)], digit: 4, text: tr("Where 4 again has only two places, go on: the colours take turns.") },
          { target: ["f2", "f3"], strike: { f2: "4", f3: "4" }, digit: 4, text: tr("Then look for cells that see both an A and a B.") },
        ],
      },
    ];
  }
  const S1 = ".3.53.5.424.3...5.4234...",
    R1 = ["AABBB", "AABBC", "ADECC", "DDECF", "DDEFF"],
    N1 = { a1: "12", c1: "12", a2: "12", c2: "12", b3: "12", d3: "1", e3: "13", a4: "12", c4: "12", c5: "12", d5: "13", e5: "13" };
  return [
    {
      id: "pencil",
      title: tr("Pencil"),
      tldr: tr("Small marks for the numbers a cell can still be."),
      rows: 5,
      cols: 5,
      regions: R1,
      board: S1,
      notes: Object.assign({}, N1, { e3: "" }),
      frames: [
        { ring: "e3", keys: [tr("Pencil") + "*"], text: tr("Pencil on, then a cell, then the numbers it can be.") },
        { notes: { e3: "13" }, ring: "e3", keys: [tr("Pencil") + "*", "1", "3"], text: tr("Each becomes a small mark. Tap a number again to take its mark away.") },
        { set: { d3: 1 }, notes: { c2: "2", e3: "3", c4: "2" }, ring: "d3", keys: [tr("Pencil"), "1"], text: tr("Pencil off, place a number: it leaves the marks of the cells it touches and of its region.") },
      ],
    },
    {
      id: "colours",
      title: tr("Colours"),
      tldr: tr("Two highlighters: A and B mean what you say they mean."),
      rows: 5,
      cols: 5,
      regions: R1,
      board: S1,
      notes: N1,
      frames: [
        {
          peek: true,
          col: { "c4:1": "A", "c5:1": "B" },
          target: ["d5"],
          strike: { d5: "1" },
          digit: 1,
          text: tr("What it is for: either A is 1, or B is. The yellow cell sees both, so it loses the 1."),
        },
        { digit: 1, keys: [tr("Colours") + "*", "1*"], text: tr("Colours on, then the number: its marks stand out.") },
        { col: { "c4:1": "A", "c5:1": "B" }, outline: ["c3", "c4", "c5"], digit: 1, text: tr("Tap a cell once for A, twice for B. 1 has two places in this region, so one of them is 1: one A, the other B.") },
        { notes: { d5: "3" }, ring: "d5", keys: [tr("Pencil") + "*", "1"], text: tr("A cell that sees both colours loses the 1: take the mark away with the pencil. Here only 3 is left.") },
      ],
    },
    {
      id: "same",
      title: tr("Same number"),
      tldr: tr("Colour the cells themselves: one colour, one number."),
      rows: 5,
      cols: 5,
      regions: ["AAAAA", "BBBBB", "CCDEE", "FCDEE", "FCCEG"],
      board: "4..3.........51.3.42.5.31",
      notes: { b1: "125", c1: "125", e1: "125", a2: "1235", b2: "1235", c2: "124", d2: "24", e2: "24", a3: "124", b3: "124", c3: "12", a4: "12", c4: "12", a5: "12", c5: "12" },
      frames: [
        { peek: true, col: { "c4:0": "A", "a3:0": "A" }, text: tr("What it is for: the two framed cells hold the same number, whatever it is. When you find one, you have the other.") },
        { col: { "c4:0": "A" }, outline: ["a3", "b3", "b4", "b5", "c5"], keys: [tr("Colours") + "*"], text: tr("With no number chosen, tap a cell away from its marks: the colour goes on the cell itself. This one sees all of the outline except one cell, and its own region is no bigger.") },
        { col: { "a3:0": "A" }, outline: ["a3", "b3", "b4", "b5", "c5"], text: tr("So its number can only be in that one cell of the outline (a nook). Give it the same colour.") },
        { set: { c4: 1 }, notes: { b3: "24", c3: "2", c5: "2" }, ring: "c4", keys: [tr("Colours"), "1"], text: tr("When one of them turns out to be 1, so is the other.") },
      ],
    },
  ];
}

const tgIdx = (ex, name) => TG_COLS.indexOf(name[0]) + (parseInt(name.slice(1), 10) - 1) * ex.cols;
const tgMask = (ds) => [...String(ds)].reduce((m, d) => m | (1 << +d), 0);
// The board after frame k
function tgState(ex, k) {
  const n = ex.rows * ex.cols,
    givens = [...ex.board].map((ch) => (ch === "." ? 0 : +ch)),
    values = givens.slice(),
    notes = new Array(n).fill(0),
    col = {};
  const put = (m) => Object.entries(m || {}).forEach(([nm, ds]) => (notes[tgIdx(ex, nm)] = tgMask(ds)));
  put(ex.notes);
  for (let i = 0; i <= k; i++) {
    const f = ex.frames[i];
    if (f.peek && i < k) continue;
    if (f.set)
      Object.entries(f.set).forEach(([nm, v]) => {
        values[tgIdx(ex, nm)] = v;
        notes[tgIdx(ex, nm)] = 0;
      });
    put(f.notes);
    Object.entries(f.col || {}).forEach(([key, c]) => {
      const [nm, d] = key.split(":");
      col[tgIdx(ex, nm) * 16 + +d] = c === "A" ? 1 : 2;
    });
  }
  return { givens, values, notes, col };
}
function tgRegion(ex) {
  if (!ex.regions) return sudokuBoxes(ex.rows, ex.cols);
  const s = ex.regions.join(""),
    letters = [...new Set(s)];
  return [...s].map((ch) => letters.indexOf(ch));
}
function tgFrameHtml(ex, k, region) {
  const f = ex.frames[k],
    st = tgState(ex, k),
    sizes = {};
  region.forEach((r) => (sizes[r] = (sizes[r] || 0) + 1));
  const strike = {};
  Object.entries(f.strike || {}).forEach(([nm, ds]) => (strike[tgIdx(ex, nm)] = tgMask(ds)));
  const outline = !f.outline ? null : Array.isArray(f.outline[0]) ? f.outline.map((cells) => ({ cells: cells.map((nm) => tgIdx(ex, nm)) })) : f.outline.map((nm) => tgIdx(ex, nm));
  const svg = boardSvg(
    { rows: ex.rows, cols: ex.cols, region, givens: st.givens, values: st.values, notes: st.notes, maxR: Math.max(...Object.values(sizes)) },
    {
      labels: false,
      ucol: st.col,
      noteDigit: f.digit || 0,
      ring: f.ring ? { c: tgIdx(ex, f.ring) } : null,
      target: (f.target || []).map((nm) => tgIdx(ex, nm)),
      strike,
      outline,
      focus: (f.focus || ex.focus || []).map((nm) => tgIdx(ex, nm)),
      label: f.text,
    },
  );
  const keys = keyChips(f.keys || []);
  const n = ex.frames.length;
  return (
    `<div class="mbstep"${k ? " hidden" : ""}>` +
    `<div class="tgkeys" aria-label="${esc(tr("Buttons"))}">${keys}</div>` +
    `<div class="tgboard">${svg}</div>` +
    `<div class="mbstepnav"><button type="button" data-mbstep="-1" aria-label="${esc(tr("Previous step"))}"${k ? "" : " disabled"}>‹</button>` +
    `<span>${tr("Step {k} of {n}", { k: k + 1, n })}</span>` +
    `<button type="button" data-mbstep="1" aria-label="${esc(tr("Next step"))}"${k === n - 1 ? " disabled" : ""}>›</button></div>` +
    `<p class="mbtext">${esc(f.text)}</p></div>`
  );
}
// Suppose on the technique guide's board for a what-if: what it is for, then how
function supposeSteps() {
  const ex = GUIDE[TT.targetMethod("whatIfSingles")],
    p = ex.pics.find((f) => f.v.bad),
    x = p.p.x,
    c = p.v.hypoStart,
    tried = { [c]: x };
  return guideSteps(ex, [
    { v: { pattern: [c] }, text: tr("What it is for: the ringed cell is {v}, because {x} does not work there. Suppose is how you find out.", { v: ex.v, x }) },
    { v: { hypo: tried, hypoStart: c }, keys: [tr("Suppose") + "*", String(x)], text: tr("Tap Suppose, then the cell, then the number to try: here {x}.", { x }) },
    { v: { hypo: p.v.hypo, hypoStart: c }, keys: [tr("Suppose") + "*"], text: tr("Play on as usual. What you place now has Suppose's colour.") },
    { v: { hypo: p.v.hypo, hypoStart: c, bad: p.v.bad }, keys: [tr("It fails") + "*"], text: tr("The red cell has nothing left. Tap It fails: the board goes back to before, and the cell loses {x}.", { x }) },
  ]);
}
function renderToolGuide() {
  const exs = toolExamples();
  $("toolsBody").innerHTML =
    exs
      .map((ex) => {
        const region = tgRegion(ex);
        return (
          `<section class="tg" id="tg-${ex.id}"><h3>${esc(ex.title)}</h3><p class="tldr">${esc(ex.tldr)}</p>` +
          `<div class="mbsteps" data-k="0">${ex.frames.map((_, k) => tgFrameHtml(ex, k, region)).join("")}</div></section>`
        );
      })
      .join("") +
    `<section class="tg" id="tg-suppose"><h3>${tr("Suppose")}</h3><p class="tldr">${tr("What if this cell is that number? Try it in a layer you can drop.")}</p>` +
    supposeSteps() +
    `<ul class="tglist">` +
    [
      tr("If it works out instead: Keep makes the numbers real, and Drop takes them all back."),
      tr("Other way tries a second number; the first way's numbers stay as small marks. Keep shared keeps what both ways give."),
      tr("A game with Suppose counts by its own grade, a little lower where Suppose helps."),
    ]
      .map((t) => `<li>${esc(t)}</li>`)
      .join("") +
    `</ul></section>` +
    `<section class="tg"><h3>${tr("Good to know")}</h3><ul class="tglist">` +
    [
      tr("The colours mean what you want them to mean. A third tap clears one, and Clear clears them all."),
      tr("Where the marks are big enough, you can also tap a mark to colour it, with no number chosen."),
      tr("With the pencil's help on (Settings), a number you place takes its marks away around it."),
      tr("Autopencil (in the pencil's bar) fills in the numbers each cell can still have and keeps them up to date as you place numbers. Nothing more: pairs and the rest are yours. A mark you take away stays away. It counts as the pencil."),
      tr("With pencil marks on the board, Hint starts from them and takes one step at a time: first where to look, then the marks that can go, or the number."),
      tr("From mark {n} on, the game counts as played with pencil. If that changes the grade, a badge on the pencil shows the new one.", { n: PEN_MIN }),
      tr("Only a hint makes a game “with help”. The pencil, the colours and Suppose are your own tools."),
      tr("The timed trial has none of these tools."),
    ]
      .map((t) => `<li>${esc(t)}</li>`)
      .join("") +
    `</ul></section>`;
  bindGuideTap($("toolsBody")); // tapping a board goes one step on, as in the guide
}
function openToolGuide(section) {
  go("tools");
  if (section) {
    const el = document.getElementById("tg-" + section);
    if (el) el.scrollIntoView();
  }
}
