// Puzzle codes for Sudoku: SD1-... (compact, with a check) or an ordinary puzzle of 81 characters (digits and . or 0),
// which most Sudoku sites use (16 or 36 characters for 4×4 and 6×6). The same character set and check as Suguru's SU1 codes.
//
// SD1 format: SD1-9X9-<data in groups of 5 characters> (SD1-6X6-…, SD1-4X4-… for the small boards). For each cell 1 bit "given?" + 4 bits (number-1) if given, and finally
// a 10-bit check. Character set: Crockford base32 (no I, L, O, U). Upper/lower case, spaces and hyphens do not matter.
const sudokuBoxes = (rows, cols) => engineFactory().boxes(rows, cols);

function encodePuzzle(p) {
  const { rows, cols, givens } = p,
    bits = [];
  for (let i = 0; i < rows * cols; i++) {
    if (givens[i]) {
      const v = givens[i] - 1;
      bits.push(1, (v >> 3) & 1, (v >> 2) & 1, (v >> 1) & 1, v & 1);
    } else bits.push(0);
  }
  return codeText("SD1", rows, cols, bits);
}

/** Returns { rows, cols, region, givens } or throws an error with an explanation. */
function decodePuzzle(text) {
  const raw = String(text).trim();
  // ordinary puzzle: 81 characters of digits and . or 0 (spaces, line breaks and | are ignored); 36 or 16 for the small boards
  const plain = raw.replace(/[\s|+-]/g, "");
  for (const k of SUDOKU_SIZES)
    if (plain.length === k * k && /^[0-9.]+$/.test(plain)) {
      const givens = [...plain].map((ch) => (ch === "." ? 0 : +ch));
      if (givens.some((v) => v > k)) break;
      return { rows: k, cols: k, region: sudokuBoxes(k, k), givens };
    }
  const t = raw.toUpperCase().replace(/#/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").replace(/×/g, "X");
  const m = t.match(/^SD1-(\d{1,2})X(\d{1,2})-([0-9A-Z-]+)$/) || t.match(/^SD1(\d{1,2})X(\d{1,2})-?([0-9A-Z-]+)$/);
  if (!m) throw new Error(tr("The code should look like SD1-9X9-… or be a puzzle of 81 characters."));
  const cols = +m[1],
    rows = +m[2];
  if (cols !== rows || !SUDOKU_SIZES.includes(rows)) throw new Error(tr("The size in the code does not make sense."));
  const { take, end } = codeBits(m[3], rows, cols);
  const givens = new Array(rows * cols).fill(0);
  for (let i = 0; i < rows * cols; i++) if (take()) givens[i] = ((take() << 3) | (take() << 2) | (take() << 1) | take()) + 1;
  end();
  if (givens.some((v) => v > rows)) throw new Error(tr("The code is too long or has a typo."));
  return { rows, cols, region: sudokuBoxes(rows, cols), givens };
}
