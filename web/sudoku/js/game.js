// Sudoku: the game's rules as a model that the tutor, board and analysis build on, and the texts that are Sudoku-specific.
// The techniques are the same table as Suguru's (tools/grade/techniques.json, read through TT), with Sudoku's own names
// and explanations there.

// The board sizes: the classic 9×9 and the small ones (27 Nov. 2026), 6×6 with 2×3 boxes and 4×4 with 2×2 boxes
const SUDOKU_SIZES = [4, 6, 9];
const SIZES = [
  { r: 4, c: 4, t: tr("Micro") },
  { r: 6, c: 6, t: tr("Mini") },
  { r: 9, c: 9, t: tr("Classic") },
];

// ---------- Texts and rules the shared code looks up here
const CHECK_TIP = tr("Check the row, column and box before you place a number: each number may appear only once in each.");
const GAME = {
  // defaults on "New game": 9×9 (a Sudoku choice stored before the small sizes came in, 27 Nov. 2026, has no ui.size and
  // gets this one, which is what it meant)
  ui: { size: "9x9", maxRegion: 9 },
  // the daily puzzle per weekday (Sunday first): always 9×9, harder through the week and at the weekend
  daily: [
    [9, 9, 6],
    [9, 9, 2],
    [9, 9, 3],
    [9, 9, 4],
    [9, 9, 4],
    [9, 9, 5],
    [9, 9, 5],
  ],
  // Sudoku grades assume written candidates from pairs up (see tools/grade/sudoku.json), so the grade with pencil is shown
  settings: { pencil: "med" },
  // the technique level the generator starts with per difficulty band (with pencil: pairs ~4-5, X-chains ~5-6, XY ~6, mixed ~8)
  dailyMaxRegion: 9,
  trialSizes: [[0, 9, 9]], // the timed trial stays on 9×9 (the largest board); [from level, rows, cols]
  // 4×4 (2×2 boxes) only ever needs singles, so its grade stays low: a board for speed
  microTop: 1.9,
  boxNotes: true, // pencil marks on 4×4 two by two (draw.js)
  microNote: tr("A 4×4 Sudoku is always solved with singles, so its grade stays under 2. These boards are for speed."),
  tintLabel: tr("Colour the boxes"),
  peersLabel: tr("Highlight row, column and box"),
  anyDigit: null, // all numbers 1-9 are legal in all cells
  ruleText: tr(
    "A rule break is two equal numbers in the same row, column or box. Numbers that are only wrong compared with the solution are never shown by themselves. “Check errors” always shows all errors.",
  ),
  aboutNote: tr("Puzzle codes (SD1) and ordinary 81-character puzzles can be loaded under New game."),
  curioRegions: false, // Curiosities, what makes a number quick: not by the box (all boxes are alike, and a row or column counts as much)
  codePrefix: "SD1", // puzzle codes and shared links (#SD1-…)
  // Starting value for the time estimate before you have played Sudoku: the typical time for an easy move (a in calib.js). Suguru's starting value
  // (3.1 s) gave about 2 minutes for a puzzle with only hidden/naked singles; a number in Sudoku needs you to go through the row, column
  // and box for nine numbers. With 8 s an easy puzzle becomes about 5-6 minutes and a medium one about 10, which is what is typically
  // given for practised players (not experts); the world record for an easy puzzle was 2:08 (Thomas Snyder, 2006).
  // Already after the first game the estimate builds mostly on your own times (the starting value weighs as 3 moves).
  calPrior: { c: Math.log(8), cells: 81 },
  codeNote: tr("The code contains the puzzle itself. It can be loaded under New game, also on another phone."),
  directAll: tr("All the numbers that could be seen directly: the only number in a cell, or the only place for a number in a row, column or box."),
  // Advice for an overlooked easy number, chosen from the situation on the board (see spotTip in analysis.js)
  followTip: tr("After each number, look at its row, column and box: a new easy number often appears there."),
  fullTip: tr("Start with the rows, columns and boxes that are almost full."),
  nakedTip: tr("Look for empty cells where a well-filled row, column and box meet."),
  hiddenTip: tr("Take one number at a time and, in each row, column and box, see where it can still go."),
  digitTip: tr("Numbers that are almost complete have few places left: check them first."),
  stuckTip: tr("When you are stuck, go through the boxes one at a time and ask: which number is missing, and where can it go?"),
  checkTip: CHECK_TIP,
  // Training (train.js, traingen.js): the steps of the haystack. Always 9×9, so the steps differ in the share of cells still
  // empty in the position: late in the puzzle first, early last. After the last step come the positions from your own
  // games (then boards of the last step).
  trainSteps: [
    { size: [9, 9], maxRegion: 9, empty: [0.25, 0.45], label: tr("Late in the puzzle") },
    { size: [9, 9], maxRegion: 9, empty: [0.4, 0.6], label: tr("Mid-puzzle") },
    { size: [9, 9], maxRegion: 9, empty: [0.5, 0.7], label: tr("Earlier in the puzzle") },
    { size: [9, 9], maxRegion: 9, empty: [0.6, 0.85], label: tr("Early in the puzzle") },
  ],

  rareNote: tr("The technique is rare, so finding a puzzle can take a while."),
  // the rules: in full, and on a new player's first board (board.js padHintText). n: the largest number of the board
  rules: (n) => tr("Every row, column and box holds the numbers 1 to {n}, once each.", { n }),
  rulesFirst: (n) => tr("Tap a cell. Every row, column and box holds 1 to {n}, once each.", { n }),
  rulesCell: (n) => tr("1 to {n}, but none that is already in the row, column or box.", { n }),
  rulesNote: tr("This one is 4×4, so it holds 1 to 4."),
  rulesBoard: "SD1-4X4-9H424-9320", // a small one, solved in the guide
  cellRange: (n) => tr("The cell can be 1–{n}.", { n }),
  // Did the number v in cell c break a rule on the board vis? The text, otherwise null.
  // short: only what was wrong (the route analysis's list of errors), without the advice afterwards
  // The rule as the board stands now, for a number in red (ruleBreak: afterwards, what it broke when it was placed)
  ruleNow(P2, vis, c, v, nm) {
    const M = boardModel(P2.G, P2.region);
    for (const u of M.unitsOf[c]) {
      const dup = M.RC[u].find((x) => x !== c && vis[x] === v),
        k = M.kindOf(u);
      if (dup === undefined) continue;
      const nb = nm(dup);
      // (both cells, and not which one is wrong: that is not known from the rule)
      const p = { v, a: nm(c), b: nb };
      return k === "box" ? tr("{a} and {b} both have {v} in the same box.", p) : k === "row" ? tr("{a} and {b} both have {v} in the same row.", p) : tr("{a} and {b} both have {v} in the same column.", p);
    }
    return null;
  },
  ruleBreak(P2, vis, c, v, nm, short) {
    const M = boardModel(P2.G, P2.d.region);
    for (const u of M.unitsOf[c]) {
      const dup = M.RC[u].find((x) => x !== c && vis[x] === v);
      if (dup === undefined) continue;
      const k = M.kindOf(u);
      // nm null: no cell names (the board is shown next to the text)
      const t = !nm
        ? k === "box"
          ? tr("The box already had a {v}.", { v })
          : k === "row"
            ? tr("The row already had a {v}.", { v })
            : tr("The column already had a {v}.", { v })
        : k === "box"
          ? tr("The box already had {v} in {nb}.", { v, nb: nm(dup) })
          : k === "row"
            ? tr("The row already had {v} in {nb}.", { v, nb: nm(dup) })
            : tr("The column already had {v} in {nb}.", { v, nb: nm(dup) });
      return t + (short ? "" : " " + CHECK_TIP);
    }
    return null;
  },
};

// ---------- Houses: the boxes (region = the box's number), the rows and the columns. Each house holds the numbers 1..9.
// The boxes come first: a single is easiest to see in a box (Sudoku Explainer: hidden single in a box 1.2, in a
// row or column 1.5), and on an equal score the tutor picks the first house.
function boardModel(G, region) {
  const { n, rows, cols } = G;
  const nb = Math.max(...region) + 1;
  const RC = Array.from({ length: nb }, () => []);
  region.forEach((b, c) => RC[b].push(c));
  for (let r = 0; r < rows; r++) RC.push(Array.from({ length: cols }, (_, k) => r * cols + k));
  for (let k = 0; k < cols; k++) RC.push(Array.from({ length: rows }, (_, r) => r * cols + k));
  const unitsOf = Array.from({ length: n }, () => []);
  RC.forEach((cells, u) => cells.forEach((c) => unitsOf[c].push(u)));
  const peers = [];
  for (let a = 0; a < n; a++) {
    const p = [];
    for (let b = 0; b < n; b++) if (a !== b && unitsOf[a].some((u) => unitsOf[b].includes(u))) p.push(b);
    peers.push(p);
  }
  const kindOf = (u) => (u < nb ? "box" : u < nb + rows ? "row" : "col");
  return {
    king: false,
    RC,
    unitsOf,
    size: new Array(n).fill(rows),
    peers,
    near: peers, // the area around a cell: its row, column and box
    kindOf,
    // a hidden single in a row or column is a little harder to see than in a box
    unitCost: (u) => (u < nb ? 0 : 0.3),
    unitKind: (u) => (u < nb ? tr("box") : u < nb + rows ? tr("row") : tr("column")),
    unitName: (u) =>
      u < nb
        ? tr("box {n}", { n: u + 1 })
        : u < nb + rows
          ? tr("row {n}", { n: u - nb + 1 })
          : tr("column {c}", { c: "abcdefghij"[u - nb - rows] }),
  };
}
