// Pencil, colours and Suppose: a short guide to the board's own tools, with examples on real boards drawn as the game
// draws them (27 Nov. 2026; the links went and Suppose came on 7 Dec. 2026). Opened from the game's menu and from the "?"
// in the colours' bar. Each example steps through with the
// same ‹ › as the boards after a game (analysis.js, stepsHtml); the chips above a board are the buttons tapped in it.
//
// An example: a board (all its numbers drawn as given), pencil marks, and frames that add to it in turn:
//   notes {cell: "13"} (marks, "" for none), set {cell: v} (a number placed), col {"c4:1": "A"} (a colour on a mark);
// and, for that frame only: ring (the selected cell), target and strike (a cell that loses a mark), outline (a house),
// digit (the number chosen with Colours on: its marks stand out), keys (the buttons; "*" = pressed). An example's focus
// (cells) dims the rest of a big board in every frame.
// Every claim was checked on the board's solution: the colour boards were found by a search (27 Nov. 2026). The cell colours'
// board is the nook's guide page (28 Nov. 2026). A colour on a cell itself: {"c4:0": "A"}.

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
          { digit: 4, keys: [tr("Colours") + "*", "4*"], text: tr("Colours on. Choosing a number is up to you: its marks stand out.") },
          { col: { "e4:4": "A", "f4:4": "B" }, outline: row(4), digit: 4, text: tr("Tap a mark once for A, twice for B. 4 has two places in this row, so one of them is 4: one A, the other B.") },
          { col: { "e9:4": "B", "f9:4": "A" }, outline: [col("e"), row(9)], digit: 4, text: tr("Where 4 again has only two places, go on: the colours take turns.") },
          { target: ["f2", "f3"], strike: { f2: "4", f3: "4" }, digit: 4, text: tr("These cells see both colours, so they cannot be 4.") },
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
        { digit: 1, keys: [tr("Colours") + "*", "1*"], text: tr("Colours on. Choosing a number is up to you: its marks stand out.") },
        { col: { "c4:1": "A", "c5:1": "B" }, outline: ["c3", "c4", "c5"], digit: 1, text: tr("Tap a mark once for A, twice for B. 1 has two places in this region, so one of them is 1: one A, the other B.") },
        { target: ["d5"], strike: { d5: "1" }, digit: 1, text: tr("This cell touches both colours, so it cannot be 1.") },
        { notes: { d5: "3" }, ring: "d5", keys: [tr("Pencil") + "*", "1"], text: tr("Take its mark away with the pencil: only 3 is left.") },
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
        { col: { "c4:0": "A" }, keys: [tr("Colours") + "*"], text: tr("Tap a cell away from its marks: the colour goes on the cell itself. Here it means: these cells hold the same number.") },
        { col: { "a3:0": "A" }, outline: ["a3", "b3", "b4", "b5", "c5"], text: tr("c4 touches all of this region but a3, and its own region is no bigger: the two hold the same number (a nook).") },
        { set: { c4: 1 }, notes: { b3: "24", c3: "2", c5: "2" }, ring: "c4", keys: [tr("Colours"), "1"], text: tr("So when c4 turns out to be 1, a3 is 1 too.") },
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
  const keys = (f.keys || []).map((k) => `<span class="${k.endsWith("*") ? "on" : ""}">${esc(k.replace(/\*$/, ""))}</span>`).join("");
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
    // Suppose: in words, no board (7 Dec. 2026)
    `<section class="tg" id="tg-suppose"><h3>${tr("Suppose")}</h3><p class="tldr">${tr("What if this cell is that number? Try it in a layer you can drop.")}</p><ul class="tglist">` +
    [
      tr("Tap Suppose, then a cell and the number to try. The board gets a frame in the assumption's colour, and what you place now is in that colour."),
      tr("Play on as usual. You decide how it ends: It fails (the cell loses the number), Keep (the numbers become real) or Drop (the board as it was). Undo past the assumption drops it too."),
      tr("Other way tries a second number from the board as it was; the first way's numbers stay as small marks. Keep shared keeps what both ways give."),
      tr("A Suppose is on the record: the route analysis and Go through your game mark it like a hint, and the game counts by its own grade, a little lower where what-ifs and chains are what Suppose helps with."),
    ]
      .map((t) => `<li>${esc(t)}</li>`)
      .join("") +
    `</ul></section>` +
    `<section class="tg"><h3>${tr("Good to know")}</h3><ul class="tglist">` +
    [
      tr("The colours mean what you say they mean: the app adds no logic to them. A third tap clears a colour."),
      tr("Clear removes all colours. Undo brings them back."),
      tr("With the pencil's help on (settings), a placed number takes its marks, and their colours, from the cells around it."),
      tr("Colours are hidden while a hint is shown, and kept with the game."),
      tr("From mark {n} on, the game counts as played with pencil; its grade is settled when the game ends. Colours are not pencil: the game keeps the grade without pencil.", { n: PEN_MIN }),
      tr("Only a hint makes a game “with help”. The pencil, the colours and Suppose are your own tools on the board."),
      tr("The timed trial has no pencil, no colours and no Suppose."),
    ]
      .map((t) => `<li>${esc(t)}</li>`)
      .join("") +
    `</ul></section>`;
  // tapping a board goes one step on, as the guide does
  $("toolsBody")
    .querySelectorAll(".mbsteps")
    .forEach((box) =>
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
function openToolGuide(section) {
  go("tools");
  if (section) {
    const el = document.getElementById("tg-" + section);
    if (el) el.scrollIntoView();
  }
}
