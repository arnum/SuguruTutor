// What both games' engines (js/engine.js) and puzzle codes (js/code.js) are built from: the board's geometry, the random
// numbers, the rater, and a code's characters and check.

// Random numbers from a seed: the same seed gives the same puzzle, on every device
function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The cells beside each cell: ortho those that share an edge, king the diagonal ones too
function makeGeometry(rows, cols) {
  const n = rows * cols,
    ortho = [],
    king = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const o = [],
        k = [];
      for (let dr = -1; dr <= 1; dr++)
        for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          const rr = r + dr,
            cc = c + dc;
          if (rr < 0 || rr >= rows || cc < 0 || cc >= cols) continue;
          k.push(rr * cols + cc);
          if (!dr || !dc) o.push(rr * cols + cc);
        }
      ortho.push(o);
      king.push(k);
    }
  return { rows, cols, n, ortho, king };
}

// ---------- Difficulty rating: the tutor's ladder (tutor.js)
// The generator asks it whether a board can be solved with the techniques up to a target, and which is the hardest it needs, so
// the generator, the hints and the grade agree. A puzzle's shown technique comes from its cheapest route instead
// (grade.tech, see techOf in grade.js).
function createRater(G, region) {
  const tu = createTutor(G, region);
  return {
    rate(givens, maxL = TT.last()) {
      const r = tu.rate(givens, maxL);
      // uses: moves per technique, so "About this puzzle" can show which techniques the puzzle uses
      return { level: r.solved ? r.level : TT.GUESS, score: 0, solved: r.solved, uses: r.tech, perLevel: r.uses };
    },
  };
}

// ---------- Puzzle codes: bits as text. Each game says what its bits are; the characters, the check and the errors are the same.
// Character set: Crockford base32 (no I, L, O, U). Upper/lower case, spaces and hyphens do not matter.
const CODE_ALPHA = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

function codeChecksum(bits, rows, cols) {
  let h = 2166136261 | 0;
  const feed = (x) => {
    h ^= x;
    h = Math.imul(h, 16777619);
  };
  feed(rows);
  feed(cols);
  for (const b of bits) feed(b);
  return h & 1023;
}
// The code of a puzzle's bits: <kind>-<width>X<height>-<the bits and a 10-bit check, in groups of 5 characters>
function codeText(kind, rows, cols, data) {
  const bits = data.slice(),
    chk = codeChecksum(data, rows, cols);
  for (let k = 9; k >= 0; k--) bits.push((chk >> k) & 1);
  while (bits.length % 5) bits.push(0);
  let s = "";
  for (let i = 0; i < bits.length; i += 5) s += CODE_ALPHA[bits[i] * 16 + bits[i + 1] * 8 + bits[i + 2] * 4 + bits[i + 3] * 2 + bits[i + 4]];
  return kind + "-" + cols + "X" + rows + "-" + s.match(/.{1,5}/g).join("-");
}
// Reading one, from the part after its size: { take: the next bit, end: after the puzzle's last bit, that the check holds and
// nothing follows }. Both throw an error that says what is wrong
function codeBits(text, rows, cols) {
  const bits = [];
  for (const ch of text.replace(/-/g, "").replace(/O/g, "0").replace(/[IL]/g, "1")) {
    const v = CODE_ALPHA.indexOf(ch);
    if (v < 0) throw new Error(tr("Unknown character in the code: {ch}", { ch }));
    for (let k = 4; k >= 0; k--) bits.push((v >> k) & 1);
  }
  let pos = 0;
  const take = () => {
    if (pos >= bits.length) throw new Error(tr("The code is too short. Is a part missing?"));
    return bits[pos++];
  };
  const end = () => {
    const data = bits.slice(0, pos);
    let chk = 0;
    for (let k = 0; k < 10; k++) chk = (chk << 1) | take();
    if (bits.length - pos >= 5 || bits.slice(pos).some((b) => b)) throw new Error(tr("The code is too long or has a typo."));
    if (chk !== codeChecksum(data, rows, cols)) throw new Error(tr("The check does not match. There is probably a typo in the code."));
  };
  return { take, end };
}
