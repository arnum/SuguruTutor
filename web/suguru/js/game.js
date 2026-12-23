// Suguru: the game's rules as a model that the tutor, board and analysis build on. Each technique's names and texts are
// in the technique table (tools/grade/techniques.json, read through TT).

const SIZES = [
  { r: 4, c: 4, t: tr("Micro") },
  { r: 5, c: 5, t: tr("Quick") },
  { r: 6, c: 6, t: tr("Classic") },
  { r: 7, c: 7, t: tr("Larger") },
  { r: 8, c: 8, t: tr("Large") },
  { r: 10, c: 8, t: tr("Tall") },
];


// ---------- Texts and rules the shared code looks up here
const CHECK_TIP = tr("Check the eight neighbours before placing a number: the same number must not touch, not even diagonally.");
const GAME = {
  // the timed trial's board by level (3 Dec. 2026: higher levels on larger boards): [from level, rows, cols]
  trialSizes: [
    [0, 6, 6],
    [5, 7, 7],
    [7, 8, 8],
  ],
  tintLabel: tr("Colour the regions"),
  peersLabel: tr("Highlight neighbours and region"),
  anyDigit: tr("Also numbers larger than the region. They count as rule breaks."),
  ruleText: tr("Rule breaks are equal numbers that touch, two equal numbers in a region, or a number larger than the region. Numbers that are only wrong compared with the solution are never shown on their own. “Check for errors” always shows all errors."),
  aboutNote: tr("puzzle codes (SU1) also work in the Java version."),
  codePrefix: "SU1", // puzzle codes and shared links (#SU1-…)
  curioRegions: true, // Curiosities, what makes a number quick: also its region's size and the cells still empty in it
  codeNote: tr("The code contains the puzzle itself. It can be loaded under New game, also on another phone, and in the Java program."),
  directAll: tr("All the numbers that could be seen directly: the only number in a cell, or the only place for a number in a region."),
  // Advice for an overlooked easy number, chosen from the situation on the board (see spotTip in analysis.js)
  followTip: tr("After each number, look at its region and neighbours: a new easy number often appears there."),
  fullTip: tr("Start with the regions that are almost full."),
  nakedTip: tr("Look for empty cells surrounded by many numbers."),
  hiddenTip: tr("Take one missing number at a time and see which cells in the region it touches."),
  digitTip: null, // the numbers do not repeat across the board, so "almost finished numbers" make no sense here
  stuckTip: tr("When you are stuck, go through the regions one at a time and ask: which number is missing, and where can it go?"),
  checkTip: CHECK_TIP,
  // Training (train.js, traingen.js): the steps of the haystack, from a small board late in the puzzle to a full board early
  // in it. size [rows, cols], the largest region, the share of cells still empty in the position. After the last step come
  // the positions from your own games (then boards of the last step). A rare technique (the table's "rare") is only found
  // on the largest board, so all its steps use the last step's size.
  trainSteps: [
    { size: [6, 6], maxRegion: 5, empty: [0.2, 0.45], label: tr("Small boards, late in the puzzle") },
    { size: [6, 6], maxRegion: 5, empty: [0.4, 0.65], label: tr("Small boards") },
    { size: [7, 7], maxRegion: 5, empty: [0.4, 0.65], label: tr("Larger boards") },
    { size: [8, 8], maxRegion: 5, empty: [0.55, 0.85], label: tr("Full boards, early in the puzzle") },
  ],

  rareNote: tr("This technique is rare and almost only appears on 8×8."),
  // the rules: in full, and on a new player's first board, where the cell in hand makes them concrete (board.js padHintText).
  // n: the largest number of the board, or of the cell
  rules: () => tr("Fill each outlined region: 3 cells hold 1–3, 5 cells hold 1–5. Equal numbers may never touch, not even at a corner."),
  rulesFirst: () => tr("Tap a cell. A region of 3 holds 1, 2 and 3, and so on. Equal numbers never touch, not even at a corner."),
  rulesCell: (n) => (n === 1 ? tr("This region has 1 cell, so it is 1.") : tr("This region has {n} cells: 1 to {n}, once each. Equal numbers may not touch.", { n })),
  rulesBoard: "SU1-4X4-B22AZ-8M101-WP", // a small one, solved in the guide
  cellRange: (n) => tr("The region has {n} cells, so the cell can be 1–{n}.", { n }),
  // Did the number v in cell c break a rule on the board vis? The text, otherwise null.
  // short: only what was wrong (the route analysis's list of errors), without the advice afterwards. nm null: no cell names
  // (the board is shown next to the text)
  // The rule as the board stands now, for a number in red (ruleBreak: afterwards, what it broke when it was placed)
  ruleNow(P2, vis, c, v, nm) {
    const reg = P2.region,
      touch = P2.G.king[c].find((x) => vis[x] === v),
      dup = reg.findIndex((g, x) => g === reg[c] && x !== c && vis[x] === v),
      size = reg.filter((g) => g === reg[c]).length;
    // (both cells, and not which one is wrong: that is not known from the rule)
    if (dup >= 0) return tr("{a} and {b} both have {v} in the same region.", { v, a: nm(c), b: nm(dup) });
    if (touch !== undefined) return tr("{a} and {b} touch, and both have {v}.", { v, a: nm(c), b: nm(touch) });
    return v > size ? tr("The region has only {n} cells.", { n: size }) : null;
  },
  ruleBreak(P2, vis, c, v, nm, short) {
    const reg = P2.d.region,
      cells = reg.map((r, i) => i).filter((i) => reg[i] === reg[c]);
    const touch = P2.G.king[c].find((x) => vis[x] === v);
    if (touch !== undefined) return (nm ? tr("It touched {nb} = {v}.", { nb: nm(touch), v }) : tr("It touched another {v}.", { v })) + (short ? "" : " " + CHECK_TIP);
    const dup = cells.find((x) => x !== c && vis[x] === v);
    if (dup !== undefined)
      return (nm ? tr("The region already had {v} in {nb}.", { v, nb: nm(dup) }) : tr("The region already had a {v}.", { v })) + (short ? "" : " " + tr("Check which numbers the region is missing before placing one."));
    if (v > cells.length) return tr("The region has only {n} cells, so {v} cannot go there.", { n: cells.length, v });
    return null;
  },
};

// ---------- Houses (RC): the regions; a house of k cells holds the numbers 1..k. Cells that may not have the same number (peers): the same
// region, or they touch (also diagonally).
function boardModel(G, region) {
  const { n } = G;
  const nr = Math.max(...region) + 1;
  const RC = Array.from({ length: nr }, () => []);
  region.forEach((r, c) => RC[r].push(c));
  const touchM = new Uint8Array(n * n);
  G.king.forEach((near, a) => near.forEach((b) => (touchM[a * n + b] = 1)));
  const peers = region.map((r, a) => [...new Set(G.king[a].concat(RC[r]))].filter((b) => b !== a).sort((x, y) => x - y));
  return {
    king: true, // the neighbour rule: equal numbers may not touch (also steers the wording of the texts)
    RC, // the houses' cells
    unitsOf: region.map((r) => [r]), // the houses a cell lies in
    size: region.map((r) => RC[r].length), // the largest number in the cell
    peers,
    touch: (a, b) => touchM[a * n + b] === 1,
    near: G.king, // the area around a cell (for how visible a pattern is)
    unitName: (u, nm, list) => tr("the region with {cells}", { cells: list(RC[u].map(nm)) }),
  };
}
