// One drawing code for every board (25 Nov 2026): the game board (renderGrid in board.js) and the small boards in practice,
// after the game and in the route analysis (miniBoard in analysis.js). They differ only in what they put on the board, so
// the look, and any fix, is the same everywhere. The home screen's thumbnail is a sketch of its own (thumbSvg in home.js).
//
// A board is drawn from two parts:
//   b, the puzzle and its numbers:
//     rows, cols, region, givens  the puzzle
//     values     the numbers on the board (0 = empty); givens may be included
//     color      {cell: colour} for numbers that are not the default (placed: indigo, given: ink)
//     crossed    Set of cells whose number is crossed out (wrong after "Check for errors")
//     notes      [mask] the player's pencil marks
//     reveal     [number] the solution, shown faintly in empty cells
//     maxR       the largest region (where the pencil marks go: 5, 6 or 9 positions)
//   v, what is shown on top (all optional):
//     fill       {cell: colour}: the state (selection, the selected cell's neighbours, the same number)
//     pattern, target, bad   cells (arrays or sets): the teaching highlights (the pattern, the cells it changes, a contradiction)
//     cand, strike           {cell: mask}: the options in a cell, the struck ones in red. A cell with two options shows
//                them side by side and larger: "it is this or that" is what most explanations turn on
//     hypo       {cell: number}: an assumption and what follows from it, in Suppose's colour as in the game: plain numbers,
//                and a ring on the one it starts from (hypoStart). hypoWay 2: the other way, in its colour
//     tone       {cell: 0 to 1}: how strong an assumed number stands, as a mark in its way's colour: 1 is filled (it
//                counts), less is paler (it only follows; the paler, the later)
//     ways       [[cell*16+d, …], […]]: the two ways of a chain (or of both ways), each from where they part to its end.
//                Each has its colour (Suppose's one way and other way, a disc and a square), and only its end is
//                filled, because only the ends count. No line joins them: it made the board harder to read. With digit (a chain of one number) the marks are large
//     out        [[cell*16+d, …], […]]: what each step of the two ways rules out, struck in the way's colour
//     head       {cell: number}: numbers placed in your head first (dashed)
//     marks      [{c, v, col}]: circled numbers (the answer, the numbers to choose from)
//     work       cells whose numbers do the work (rule the options out): blue, as the pattern
//     opts       {cell: mask}: options that belong to the pattern, picked out in blue (the pair's two numbers)
//     digit      only this number matters: the other options are drawn faintly
//     outline    cells (or [{cells, col, way}]) whose outer border is drawn in colour: the region or house it is about;
//                thinner for one that belongs to one of the ways
//     links      [{from, to, col}]: arrows between cells (the nook's two cells)
//     badges     {cell: n}: small step numbers in the corner, when the order matters
//     reach      [{from, to}]: a shading from a number to a cell it rules out (under the numbers)
//     focus      cells that play a part: the rest is dimmed
//     corner     {cell: colour}: a small corner (whose number it was)
//     dashed     a cell whose number gets a dashed circle (the hint's cell on the game board)
//     ucol       {cell*16+d: 1 | 2}: the player's colours on pencil marks (A: a disc, B: a square; chains.js); d 0: on
//                the cell (A: a frame, B: a dashed frame)
//     noteDigit  the number chosen with Colours on: the other pencil marks are drawn faintly
//     supRing    {cell: colour}: a Suppose's assumed number, ringed in its colour (suppose.js)
//     side       {cell: [v, colour]}: a small number in the cell's top-left corner (the first way of a Suppose both ways)
//     ring       {c}: the selected cell's frame
//     answer     a cell: the answer of a hint, a ring in your colour
//     flash      the numbers flash in (solved)
//     labels     the column letters and row numbers along the edges (default on)
//     aria       the game board: every cell a grid cell with its own label (otherwise one label for the picture)
//     label      that one label
// What a cell shows, first that applies: its number; a number placed in your head; a circled number; an assumption; options;
// the faint solution; pencil marks. Layers from the bottom: cell colours, contents, region borders, the selection frame.

const DRAW_S = 100;
const FONT_UI = "Zen Kaku Gothic New, system-ui, sans-serif",
  FONT_GIVEN = "Shippori Mincho B1, Georgia, serif";
// where the pencil marks go: by the largest region (a 4×4 Sudoku's marks two by two, GAME.boxNotes; Suguru's as on a die)
const notePos = (maxR) => (maxR >= 7 ? NOTE_POS9 : maxR >= 6 ? NOTE_POS6 : maxR === 4 && GAME.boxNotes ? NOTE_POS4 : NOTE_POS5);
const asSet = (x) => (x instanceof Set ? x : new Set(x || []));
const num = (x, y, size, weight, fill, txt, extra = "") =>
  `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="${FONT_UI}" font-weight="${weight}" font-size="${size}" fill="${fill}"${extra}>${txt}</text>`;
// A mark in the colour of one way (a disc) or the other (a square): what is tried, and a chain's options. full: 1 filled,
// less a paler fill, 0 only the outline (with the cell's own colour inside, over the chain's line).
function wayMark(x, y, r, way, full, txt, struck) {
  const col = `var(--sup${way === 2 ? "B" : "A"})`,
    box = (size, extra) =>
      way === 2
        ? `<rect x="${x - size}" y="${y - size}" width="${2 * size}" height="${2 * size}" rx="${(size * 0.3).toFixed(1)}" ${extra}/>`
        : `<circle cx="${x}" cy="${y}" r="${size}" ${extra}/>`,
    size = way === 2 ? r * 0.9 : r; // as large to the eye as the disc
  return (
    (full === 1 ? box(size, `fill="${col}"`) : full ? box(size, `fill="${col}" fill-opacity="${full}"`) : box(size, `fill="var(--cell)" stroke="${col}" stroke-width="${r > 20 ? 4 : 2.5}"`)) +
    num(x, y + 1, Math.round(r * 1.4), full === 1 ? 800 : 700, full === 1 ? "var(--onaccent)" : col, txt) +
    (struck ? `<line x1="${x - r}" y1="${y + r * 0.85}" x2="${x + r}" y2="${y - r * 0.85}" stroke="var(--bad)" stroke-width="${r > 20 ? 7 : 3.5}" stroke-linecap="round"/>` : "")
  );
}
const ringAt = (x, y, r, col, w, dash) => `<circle cx="${x + 50}" cy="${y + 50}" r="${r}" fill="none" stroke="${col}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const wayCol = (w) => `var(--sup${w === 2 ? "B" : "A"})`;
const cellXY = (i, cols) => [(i % cols) * DRAW_S, Math.floor(i / cols) * DRAW_S];
// a red stroke through a pencil mark that goes, z times as large
const strikeAt = (x, y, z = 1) =>
  `<line x1="${x - 13 * z}" y1="${y + 11 * z}" x2="${x + 13 * z}" y2="${y - 11 * z}" stroke="var(--bad)" stroke-width="${3.5 * z}" stroke-linecap="round"/>`;
// a number ruled out on the way, at x, y: struck in the way's colour
const outMark = (x, y, size, way, d) =>
  num(x, y + 1, size, 500, "var(--ink)", d, ` opacity="0.75"`) +
  `<line x1="${x - size * 0.5}" y1="${y + size * 0.42}" x2="${x + size * 0.5}" y2="${y - size * 0.42}" stroke="${wayCol(way)}" stroke-width="${size > 30 ? 6 : 4}" stroke-linecap="round"/>`;

// The two ways of a chain, by cell*16+d: of (1 or 2: the way an option is on), out (the way that rules it out), ends (the
// options the ways end in), and big: the numbers of each cell that shows them large
function drawWays({ ways = [], out = [], cand = {}, strike = {} }) {
  const byWay = (lists) => new Map(lists.flatMap((w, i) => w.map((k) => [k, i + 1]))),
    W = { any: ways.length > 0, of: byWay(ways), out: byWay(out), ends: new Set(ways.map((w) => w[w.length - 1])), big: new Map() };
  // a cell in a chain shows only the numbers that play a part there, large: one in the middle, or two side by side (the
  // cell's two options). Small, at their own places, only when the cell also loses other options.
  for (const i of new Set([...W.of.keys(), ...W.out.keys()].map((k) => k >> 4))) {
    const own = DIGITS.filter((d) => W.of.has(i * 16 + d) || W.out.has(i * 16 + d)),
      opt = DIGITS.filter((d) => (cand[i] || 0) & (1 << d)),
      ds = opt.length === 2 && own.every((d) => opt.includes(d)) ? opt : own;
    if (own.length && ds.length <= 2 && !DIGITS.some((d) => (strike[i] || 0) & (1 << d) && !own.includes(d))) W.big.set(i, ds);
  }
  return W;
}

// ---------- What one cell shows (c: the cell i at x, y; b, v and what drawCells made of them), first that applies (below)
function cellNumber({ i, x, y, b, v, val, crossed }) {
  const col = b.color && b.color[i];
  if (b.givens[i])
    return `<text x="${x + 50}" y="${y + 52}" text-anchor="middle" dominant-baseline="central" font-family="${FONT_GIVEN}" font-weight="800" font-size="64" fill="${col || "var(--ink)"}">${val}</text>`;
  let s = num(x + 50, y + 52, 56, 500, col || "var(--you)", val, v.flash ? ` class="solved-flash"` : "");
  if (crossed.has(i)) s += `<line x1="${x + 22}" y1="${y + 80}" x2="${x + 78}" y2="${y + 20}" stroke="var(--bad)" stroke-width="4" stroke-linecap="round"/>`;
  if (i === v.dashed) s += ringAt(x, y, 40, "var(--you)", 3, "6 6");
  if (v.supRing && v.supRing[i]) s += ringAt(x, y, 40, v.supRing[i], 5);
  return s;
}
const cellHead = ({ i, x, y, v }) => ringAt(x, y, 36, "var(--why)", 3, "5 6") + num(x + 50, y + 53, 48, 700, "var(--why)", v.head[i]);
function cellMark({ i, x, y, marks }) {
  const m = marks.get(i);
  return ringAt(x, y, 40, m.col, 6) + num(x + 50, y + 52, 56, 800, m.col, m.v);
}
function cellHypo({ i, x, y, v, struck }) {
  const d = v.hypo[i],
    t = v.tone && v.tone[i],
    col = wayCol(v.hypoWay); // as a Suppose in the game
  if (t) return wayMark(x + 50, y + 50, t === 1 ? 34 : 31, v.hypoWay, t, d, struck(d));
  return (i === v.hypoStart ? ringAt(x, y, 39, col, 6) : "") + num(x + 50, y + 53, 52, 700, col, d);
}
function cellBigWay({ i, x, y, W, struck }) {
  const ds = W.big.get(i),
    two = ds.length > 1,
    py = y + 50;
  return ds
    .map((d, j) => {
      const k = i * 16 + d,
        px = x + (two ? [27, 73][j] : 50),
        end = W.ends.has(k);
      if (W.out.has(k)) return outMark(px, py, two ? 38 : 46, W.out.get(k), d);
      if (W.of.has(k)) return wayMark(px, py, (end ? 34 : 28) * (two ? 0.68 : 1), W.of.get(k), end ? 1 : 0, d, struck(d));
      return num(px, py + 1, 38, 500, "var(--ink)", d);
    })
    .join("");
}
function cellOptions({ i, x, y, v, W, pos, struck }) {
  const ds = DIGITS.filter((d) => v.cand[i] & (1 << d)),
    two = ds.length === 2,
    z = two ? 1.6 : 1; // larger
  const option = (d) => {
    const k = i * 16 + d,
      st = struck(d),
      end = W.ends.has(k),
      px = x + (two ? (d === ds[0] ? 27 : 73) : pos[d][0]),
      py = y + (two ? 50 : pos[d][1]);
    if (W.out.has(k) && !st) return outMark(px, py, 26, W.out.get(k), d);
    if (W.of.has(k)) return wayMark(px, py, end ? 18 : 16, W.of.get(k), end ? 1 : 0, d, st);
    const mine = ((v.opts && v.opts[i]) || 0) & (1 << d),
      faint = (W.any || v.digit) && d !== v.digit && !st, // with a chain, the options that are not in it
      [size, col] = st ? [26, "var(--bad)"] : mine ? [25, "var(--you)"] : [23, "var(--ink)"];
    return (
      (mine ? `<circle cx="${px}" cy="${py}" r="${15 * Math.min(z, 1.5)}" fill="var(--optbg)"/>` : "") +
      num(px, py, size * z, st || mine ? 700 : 500, col, d, faint ? ` opacity="0.45"` : "") +
      (st ? strikeAt(px, py, z) : "")
    );
  };
  return ds
    .filter((d) => pos[d])
    .map(option)
    .join("");
}
const cellReveal = ({ i, x, y, b }) => num(x + 50, y + 52, 44, 400, "var(--mute)", b.reveal[i], ` opacity="0.7"`);
// pencil marks, and the colours on them (a coloured number shows even without its pencil mark)
function cellNotes({ i, x, y, b, v, pos, struck }) {
  const note = (d) => {
    const k = v.ucol && v.ucol[i * 16 + d];
    if (!k && !(b.notes && b.notes[i] & (1 << d))) return "";
    const px = x + pos[d][0],
      py = y + pos[d][1],
      picked = v.noteDigit === d,
      strong = k || (v.noteDigit && picked),
      st = struck(d), // a mark that goes (the pencil and chains guide, toolguide.js)
      disc = k === 1 ? `<circle cx="${px}" cy="${py}" r="17" fill="var(--colA)"/>` : k === 2 ? `<rect x="${px - 16}" y="${py - 16}" width="32" height="32" rx="6" fill="var(--colB)"/>` : "",
      col = st ? "var(--bad)" : k ? "var(--colInk)" : picked ? "var(--ink)" : "var(--mute)";
    return disc + num(px, py, st ? 26 : strong ? 24 : 22, st || k || picked ? 700 : 500, col, d, v.noteDigit && !picked && !k ? ` opacity="0.3"` : "") + (st ? strikeAt(px, py) : "");
  };
  return DIGITS.filter((d) => pos[d])
    .map(note)
    .join("");
}
// [does it apply, what it draws]
const CELL_SHOWS = [
  [(c) => c.val, cellNumber],
  [({ i, v }) => v.head && v.head[i] !== undefined, cellHead],
  [({ i, marks }) => marks.has(i), cellMark],
  [({ i, v }) => v.hypo && v.hypo[i] !== undefined, cellHypo],
  [({ i, W }) => W.big.has(i), cellBigWay],
  [({ i, v }) => v.cand && v.cand[i] !== undefined, cellOptions],
  [({ i, b }) => b.reveal && b.reveal[i], cellReveal],
  [({ i, b, v }) => (b.notes && b.notes[i]) || v.ucol, cellNotes],
];
// What stands on top of a cell's content: a corner, the other way's number, the player's colour on the cell, a step number
function cellExtras({ i, x, y, v }) {
  const at = (o) => (o ? o[i] : undefined),
    corner = at(v.corner),
    side = at(v.side),
    own = v.ucol && v.ucol[i * 16],
    badge = at(v.badges);
  let s = "";
  if (corner) s += `<path d="M${x + DRAW_S - 30} ${y + 2}h28v28z" fill="${corner}"/>`;
  if (side) s += `<rect x="${x + 3}" y="${y + 3}" width="30" height="32" rx="8" fill="var(--cell)" stroke="${side[1]}" stroke-width="2"/>` + num(x + 18, y + 20, 24, 700, side[1], side[0]);
  if (own) s += `<rect x="${x + 5}" y="${y + 5}" width="${DRAW_S - 10}" height="${DRAW_S - 10}" rx="12" fill="none" stroke="var(--cell${own === 1 ? "A" : "B"})" stroke-width="5"${own === 2 ? ` stroke-dasharray="12 8"` : ""}/>`;
  if (badge != null) s += `<circle cx="${x + 19}" cy="${y + 19}" r="14" fill="var(--ink)"/>` + num(x + 19, y + 20, 18, 700, "var(--paper)", badge);
  return s;
}

// ---------- The layers of a board
// The cells' colours
function drawFills(b, v) {
  const { rows, cols, region, givens } = b,
    values = b.values || givens,
    blue = new Set([...asSet(v.pattern), ...asSet(v.work)]), // the reason (the pattern, the numbers that do the work)
    tgt = asSet(v.target),
    bad = asSet(v.bad),
    colour = (i) => (bad.has(i) ? "var(--badbg)" : tgt.has(i) ? "var(--tgt)" : blue.has(i) ? "var(--pat)" : (v.fill && v.fill[i]) || baseFill(i, region, rows, cols, !!givens[i]));
  let s = "";
  for (let i = 0; i < rows * cols; i++) {
    const [x, y] = cellXY(i, cols),
      say = v.aria ? ` role="gridcell" aria-label="${esc(tr("Row {r}, column {c}", { r: Math.floor(i / cols) + 1, c: (i % cols) + 1 }) + ", " + (values[i] || tr("empty")))}"` : "";
    s += `<rect x="${x}" y="${y}" width="${DRAW_S}" height="${DRAW_S}" fill="${colour(i)}" data-i="${i}" class="cellbg"${say}/>`;
  }
  return s;
}
function drawLabels(rows, cols) {
  let s = `<g pointer-events="none" font-family="${FONT_UI}" font-size="22" fill="var(--mute)" text-anchor="middle">`;
  for (let c = 0; c < cols; c++) s += `<text x="${c * DRAW_S + 50}" y="-14">${"abcdefghij"[c]}</text>`;
  for (let r = 0; r < rows; r++) s += `<text x="-18" y="${r * DRAW_S + 58}">${r + 1}</text>`;
  return s + `</g>`;
}
function drawCells(b, v) {
  const values = b.values || b.givens,
    all = { b, v, pos: notePos(b.maxR || 5), W: drawWays(v), crossed: asSet(b.crossed), marks: new Map((v.marks || []).map((m) => [m.c, m])) };
  let s = "";
  for (let i = 0; i < b.rows * b.cols; i++) {
    const [x, y] = cellXY(i, b.cols),
      struck = (d) => ((v.strike && v.strike[i]) || 0) & (1 << d),
      c = Object.assign({ i, x, y, val: values[i], struck }, all),
      show = CELL_SHOWS.find(([when]) => when(c));
    s += (show ? show[1](c) : "") + cellExtras(c);
  }
  return `<g pointer-events="none">${s}</g>`;
}
// the cells that play no part, dimmed (under the grid lines, so the board stays crisp)
function drawDim({ rows, cols }, focus) {
  if (!focus || !focus.length) return "";
  const keep = asSet(focus);
  let s = "";
  for (let i = 0; i < rows * cols; i++) {
    const [x, y] = cellXY(i, cols);
    if (!keep.has(i)) s += `<rect x="${x}" y="${y}" width="${DRAW_S}" height="${DRAW_S}" fill="var(--paper)" opacity="0.55"/>`;
  }
  return s && `<g pointer-events="none">${s}</g>`;
}
// the grid: thin lines inside regions, thick ones between them, and the frame
function drawGrid({ rows, cols, region }) {
  const S = DRAW_S;
  let thin = "",
    thick = "";
  const line = (i, j, seg) => (region[i] === region[j] ? (thin += seg) : (thick += seg));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (c + 1 < cols) line(i, i + 1, `M${(c + 1) * S} ${r * S}V${(r + 1) * S}`);
      if (r + 1 < rows) line(i, i + cols, `M${c * S} ${(r + 1) * S}H${(c + 1) * S}`);
    }
  return (
    `<path d="${thin}" stroke="var(--grid)" stroke-width="2" fill="none" pointer-events="none"/>` +
    `<path d="${thick}" stroke="var(--ink)" stroke-width="7" stroke-linecap="square" fill="none" pointer-events="none"/>` +
    `<rect x="0" y="0" width="${cols * S}" height="${rows * S}" stroke="var(--ink)" stroke-width="9" fill="none" pointer-events="none"/>`
  );
}
// a coloured outline around the region or house it is about (o: { cells, col, way })
function drawOutline({ rows, cols }, o) {
  const S = DRAW_S,
    set = asSet(o.cells);
  let d = "";
  set.forEach((i) => {
    const r = Math.floor(i / cols),
      c = i % cols,
      [x, y] = cellXY(i, cols);
    if (r === 0 || !set.has(i - cols)) d += `M${x} ${y}H${x + S}`;
    if (r === rows - 1 || !set.has(i + cols)) d += `M${x} ${y + S}H${x + S}`;
    if (c === 0 || !set.has(i - 1)) d += `M${x} ${y}V${y + S}`;
    if (c === cols - 1 || !set.has(i + 1)) d += `M${x + S} ${y}V${y + S}`;
  });
  return d && `<path d="${d}" stroke="${o.col || "var(--outline)"}" stroke-width="${o.way ? 5 : 8}" stroke-linecap="round" fill="none" pointer-events="none"/>`;
}
const outlinesOf = (o) => (!o ? [] : Array.isArray(o) && typeof o[0] === "object" ? o : [{ cells: o }]);
// an arrow from cell to cell, slightly bent, with the head drawn at the end
function drawLink(cols, l) {
  const mid = (k) => cellXY(k, cols).map((z) => z + 50),
    [x1, y1] = mid(l.from),
    [x2, y2] = mid(l.to),
    len = Math.hypot(x2 - x1, y2 - y1) || 1,
    ux = (x2 - x1) / len,
    uy = (y2 - y1) / len,
    sx = x1 + ux * 30,
    sy = y1 + uy * 30,
    ex = x2 - ux * 34,
    ey = y2 - uy * 34,
    bend = Math.min(30, len * 0.15),
    cx = (sx + ex) / 2 - uy * bend,
    cy = (sy + ey) / 2 + ux * bend,
    tl = Math.hypot(ex - cx, ey - cy) || 1,
    hx = (ex - cx) / tl,
    hy = (ey - cy) / tl,
    col = l.col || "var(--outline)",
    at = (x, y) => x.toFixed(1) + " " + y.toFixed(1);
  return (
    `<path d="M${at(sx, sy)}Q${at(cx, cy)} ${at(ex, ey)}" stroke="${col}" stroke-width="5" fill="none" stroke-linecap="round" pointer-events="none"/>` +
    `<path d="M${at(ex + hx * 12, ey + hy * 12)}L${at(ex - hx * 10 - hy * 10, ey - hy * 10 + hx * 10)}L${at(ex - hx * 10 + hy * 10, ey - hy * 10 - hx * 10)}Z" fill="${col}" pointer-events="none"/>`
  );
}
// the reach of a number that does the work: a soft band from it to the cell it rules out, under the numbers
function drawReach(cols, r) {
  const [ax, ay] = cellXY(r.from, cols),
    [bx, by] = cellXY(r.to, cols);
  return `<line x1="${ax + 50}" y1="${ay + 50}" x2="${bx + 50}" y2="${by + 50}" stroke="var(--outline)" stroke-width="26" stroke-linecap="round" opacity="0.16" pointer-events="none"/>`;
}
// the answer of a hint: a ring in your colour (yellow is only for cells that lose options)
const drawAnswer = (cols, c) => (c != null && c >= 0 ? ringAt(...cellXY(c, cols), 44, "var(--you)", 5) : "");
// the selected cell's frame
function drawRing(cols, ring) {
  if (!ring || !(ring.c >= 0)) return "";
  const [x, y] = cellXY(ring.c, cols);
  return `<rect x="${x + 7}" y="${y + 7}" width="${DRAW_S - 14}" height="${DRAW_S - 14}" rx="8" fill="none" pointer-events="none" stroke="var(--you)" stroke-width="8"/>`;
}

function boardParts(b, v = {}) {
  const { rows, cols } = b,
    w = cols * DRAW_S + 40,
    h = rows * DRAW_S + 40,
    each = (list, draw) => (list || []).map(draw).join("");
  return {
    viewBox: `-34 -34 ${w} ${h}`,
    ratio: w / h,
    inner:
      `<g>${drawFills(b, v)}</g>` +
      each(v.reach, (r) => drawReach(cols, r)) +
      (v.labels !== false ? drawLabels(rows, cols) : "") +
      drawCells(b, v) +
      drawDim(b, v.focus) +
      drawGrid(b) +
      each(outlinesOf(v.outline), (o) => drawOutline(b, o)) +
      each(v.links, (l) => drawLink(cols, l)) +
      drawAnswer(cols, v.answer) +
      drawRing(cols, v.ring),
  };
}
// A whole board as an <svg> picture (the small boards)
function boardSvg(b, v = {}) {
  const p = boardParts(b, v);
  return `<svg viewBox="${p.viewBox}" role="img" aria-label="${esc(v.label || tr("The board before the move"))}">${p.inner}</svg>`;
}

// ---------- An explanation's text: without cell names, pointing at the board (say), or with them when the setting "Cell
// names in explanations" is on (text, which is also what screen readers get)
const viewText = (v) => (!v ? "" : settings.coords || !v.say ? v.text || "" : v.say);
// The teaching layers of an explanation view (a hint's step) for boardParts/boardSvg
function viewLayers(hv) {
  if (!hv) return {};
  return {
    pattern: hv.pattern,
    target: hv.target,
    bad: hv.bad,
    cand: hv.cand,
    strike: hv.strike,
    hypo: hv.hypo,
    hypoStart: hv.hypoStart,
    hypoWay: hv.hypoWay,
    tone: hv.tone,
    ways: hv.ways,
    out: hv.out,
    work: hv.work,
    opts: hv.opts,
    digit: hv.digit,
    outline: hv.outline,
    links: hv.links,
    focus: hv.focus,
    answer: hv.answer,
    badges: hv.badges,
    reach: hv.reach,
  };
}

// A number on the board named in a caption or sentence: with cell names "b3 = 4"; without, the number in a small ring of the
// colour it has on the board, so the eye finds it there (the cell name stays for screen readers)
const cvTag = (nm, c, v, col) =>
  settings.coords ? `${nm(c)} = ${v}` : `<span class="cvtag" style="--c:${col}">${v}<span class="vh"> (${nm(c)})</span></span>`;
