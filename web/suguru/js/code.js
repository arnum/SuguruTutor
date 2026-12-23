// Puzzle codes (SU1-...): the puzzle itself packed into text, so it can be moved between the app, print and Java.

// Puzzle code "SU1": the puzzle itself (the regions' walls + the given numbers) packed into characters that are easy to copy.
// Independent of the generator's version: the code can be read by both the game and the Java program.
//
// Format: SU1-<width>X<height>-<data in groups of 5 characters>
// Data (bit by bit): walls to the right of each cell (height × (width-1)), walls below each cell
// ((height-1) × width), for each cell 1 bit "given?" + 3 bits (number-1) if given, and finally a 10-bit check.
// Character set: Crockford base32 (no I, L, O, U). Upper/lower case, spaces and hyphens do not matter.
function encodePuzzle(p) {
  const { rows, cols, region, givens } = p,
    bits = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c + 1 < cols; c++) bits.push(region[r * cols + c] !== region[r * cols + c + 1] ? 1 : 0);
  for (let r = 0; r + 1 < rows; r++) for (let c = 0; c < cols; c++) bits.push(region[r * cols + c] !== region[(r + 1) * cols + c] ? 1 : 0);
  for (let i = 0; i < rows * cols; i++) {
    if (givens[i]) {
      const v = givens[i] - 1;
      bits.push(1, (v >> 2) & 1, (v >> 1) & 1, v & 1);
    } else bits.push(0);
  }
  return codeText("SU1", rows, cols, bits);
}

/** Returns { rows, cols, region, givens } or throws an error with an explanation. */
function decodePuzzle(text) {
  const t = String(text).toUpperCase().replace(/#/g, "").trim().replace(/\s+/g, "-").replace(/-+/g, "-").replace(/×/g, "X");
  const m = t.match(/^SU1-(\d{1,2})X(\d{1,2})-([0-9A-Z-]+)$/) || t.match(/^SU1(\d{1,2})X(\d{1,2})-?([0-9A-Z-]+)$/);
  if (!m) throw new Error(tr("The code should look like this: SU1-6X6-…"));
  const cols = +m[1],
    rows = +m[2];
  if (cols < 2 || rows < 2 || cols > 12 || rows > 12) throw new Error(tr("The size in the code does not make sense."));
  const { take, end } = codeBits(m[3], rows, cols);
  const right = [],
    down = [];
  for (let i = 0; i < rows * (cols - 1); i++) right.push(take());
  for (let i = 0; i < (rows - 1) * cols; i++) down.push(take());
  const givens = new Array(rows * cols).fill(0);
  for (let i = 0; i < rows * cols; i++) if (take()) givens[i] = ((take() << 2) | (take() << 1) | take()) + 1;
  end();
  // regions: cells connected without a wall between them, numbered in reading order
  const region = new Array(rows * cols).fill(-1);
  let next = 0;
  for (let s = 0; s < rows * cols; s++) {
    if (region[s] !== -1) continue;
    const stack = [s];
    region[s] = next;
    while (stack.length) {
      const i = stack.pop(),
        r = Math.floor(i / cols),
        c = i % cols;
      const nb = [];
      if (c + 1 < cols && !right[r * (cols - 1) + c]) nb.push(i + 1);
      if (c > 0 && !right[r * (cols - 1) + c - 1]) nb.push(i - 1);
      if (r + 1 < rows && !down[r * cols + c]) nb.push(i + cols);
      if (r > 0 && !down[(r - 1) * cols + c]) nb.push(i - cols);
      for (const j of nb)
        if (region[j] === -1) {
          region[j] = next;
          stack.push(j);
        }
    }
    next++;
  }
  const size = {};
  region.forEach((r) => (size[r] = (size[r] || 0) + 1));
  if (Object.values(size).some((z) => z > 6)) throw new Error(tr("The code gives a region with more than 6 cells."));
  for (let i = 0; i < rows * cols; i++) if (givens[i] > size[region[i]]) throw new Error(tr("The code has a number larger than its region."));
  return { rows, cols, region, givens };
}
