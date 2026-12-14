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
//     ring       {c, warn}: the selected cell's frame (warn: about to be overwritten)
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

function boardParts(b, v = {}) {
  const { rows, cols, region, givens } = b,
    S = DRAW_S,
    n = rows * cols,
    pos = notePos(b.maxR || 5);
  const values = b.values || givens,
    color = b.color || {},
    crossed = asSet(b.crossed),
    fill = v.fill || {},
    pat = asSet(v.pattern),
    tgt = asSet(v.target),
    bad = asSet(v.bad),
    cand = v.cand || {},
    strike = v.strike || {},
    hypo = v.hypo || {},
    head = v.head || {},
    marks = new Map((v.marks || []).map((m) => [m.c, m])),
    corner = v.corner || {},
    work = asSet(v.work),
    opts = v.opts || {},
    badges = v.badges || {},
    focus = v.focus && v.focus.length ? asSet(v.focus) : null,
    ucol = v.ucol || {},
    ways = v.ways || [],
    wayOut = v.out || [],
    byWay = (lists) => new Map(lists.flatMap((w, i) => w.map((k) => [k, i + 1]))),
    wayOf = byWay(ways),
    outOf = byWay(wayOut),
    wayFull = new Set(ways.map((w) => w[w.length - 1])),
    // a cell in a chain shows only the numbers that play a part there, large: one in the middle, or two side by side (the
    // cell's two options). Small, at their own places, only when the cell also loses other options.
    wayNums = (i) => {
      const own = [];
      for (let d = 1; d <= 9; d++) if (wayOf.has(i * 16 + d) || outOf.has(i * 16 + d)) own.push(d);
      if (!own.length || [1, 2, 3, 4, 5, 6, 7, 8, 9].some((d) => (strike[i] || 0) & (1 << d) && !own.includes(d))) return null;
      const opt = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => (cand[i] || 0) & (1 << d)),
        ds = opt.length === 2 && own.every((d) => opt.includes(d)) ? opt : own;
      return ds.length > 2 ? null : ds;
    },
    bigWay = new Map([...new Set([...wayOf.keys(), ...outOf.keys()].map((k) => k >> 4))].map((i) => [i, wayNums(i)]).filter(([, ds]) => ds)),
    bigAt = (i, d) => [bigWay.get(i).length === 1 ? 50 : d === bigWay.get(i)[0] ? 27 : 73, 50],
    wayCol = (w) => `var(--sup${w === 2 ? "B" : "A"})`,
    // a number ruled out on the way, at x, y: struck in the way's colour
    outMark = (x, y, size, way, d) =>
      num(x, y + 1, size, 500, "var(--ink)", d, ` opacity="0.75"`) +
      `<line x1="${x - size * 0.5}" y1="${y + size * 0.42}" x2="${x + size * 0.5}" y2="${y - size * 0.42}" stroke="${wayCol(way)}" stroke-width="${size > 30 ? 6 : 4}" stroke-linecap="round"/>`,
    supRing = v.supRing || {},
    side = v.side || {};
  let cells = "",
    texts = "";
  if (v.labels !== false) {
    texts += `<g pointer-events="none" font-family="${FONT_UI}" font-size="22" fill="var(--mute)" text-anchor="middle">`;
    for (let c = 0; c < cols; c++) texts += `<text x="${c * S + 50}" y="-14">${"abcdefghij"[c]}</text>`;
    for (let r = 0; r < rows; r++) texts += `<text x="-18" y="${r * S + 58}">${r + 1}</text>`;
    texts += `</g>`;
  }
  texts += `<g pointer-events="none">`;
  for (let i = 0; i < n; i++) {
    const x = (i % cols) * S,
      y = Math.floor(i / cols) * S,
      val = values[i],
      given = !!givens[i];
    let f = fill[i] || baseFill(i, region, rows, cols, given);
    if (pat.has(i) || work.has(i)) f = "var(--pat)"; // blue: the reason (the pattern, the numbers that do the work)
    if (tgt.has(i)) f = "var(--tgt)";
    if (bad.has(i)) f = "var(--badbg)";
    cells +=
      `<rect x="${x}" y="${y}" width="${S}" height="${S}" fill="${f}" data-i="${i}" class="cellbg"` +
      (v.aria ? ` role="gridcell" aria-label="${esc(tr("Row {r}, column {c}", { r: Math.floor(i / cols) + 1, c: (i % cols) + 1 }) + ", " + (val || tr("empty")))}"` : "") +
      `/>`;
    if (val && given)
      texts += `<text x="${x + 50}" y="${y + 52}" text-anchor="middle" dominant-baseline="central" font-family="${FONT_GIVEN}" font-weight="800" font-size="64" fill="${color[i] || "var(--ink)"}">${val}</text>`;
    else if (val) {
      texts += num(x + 50, y + 52, 56, 500, color[i] || "var(--you)", val, v.flash ? ` class="solved-flash"` : "");
      if (crossed.has(i)) texts += `<line x1="${x + 22}" y1="${y + 80}" x2="${x + 78}" y2="${y + 20}" stroke="var(--bad)" stroke-width="4" stroke-linecap="round"/>`;
      if (i === v.dashed) texts += ringAt(x, y, 40, "var(--you)", 3, "6 6");
      if (supRing[i]) texts += ringAt(x, y, 40, supRing[i], 5);
    } else if (head[i] !== undefined) texts += ringAt(x, y, 36, "var(--why)", 3, "5 6") + num(x + 50, y + 53, 48, 700, "var(--why)", head[i]);
    else if (marks.has(i)) {
      const m = marks.get(i);
      texts += ringAt(x, y, 40, m.col, 6) + num(x + 50, y + 52, 56, 800, m.col, m.v);
    } else if (hypo[i] !== undefined) {
      const t = v.tone && v.tone[i],
        gone = (strike[i] || 0) & (1 << hypo[i]);
      if (t) texts += wayMark(x + 50, y + 50, t === 1 ? 34 : 31, v.hypoWay, t, hypo[i], gone);
      else {
        const hc = `var(--sup${v.hypoWay === 2 ? "B" : "A"})`; // as a Suppose in the game
        texts += (i === v.hypoStart ? ringAt(x, y, 39, hc, 6) : "") + num(x + 50, y + 53, 52, 700, hc, hypo[i]);
      }
    } else if (bigWay.has(i)) {
      const ds = bigWay.get(i),
        two = ds.length > 1;
      for (const d of ds) {
        const k = i * 16 + d,
          [px, py] = bigAt(i, d),
          end = wayFull.has(k);
        texts += outOf.has(k)
          ? outMark(x + px, y + py, two ? 38 : 46, outOf.get(k), d)
          : wayOf.has(k)
            ? wayMark(x + px, y + py, (end ? 34 : 28) * (two ? 0.68 : 1), wayOf.get(k), end ? 1 : 0, d, (strike[i] || 0) & (1 << d))
            : num(x + px, y + py + 1, 38, 500, "var(--ink)", d);
      }
    } else if (cand[i] !== undefined) {
      const two = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => cand[i] & (1 << d)),
        z = two.length === 2 ? 1.6 : 1; // larger
      for (let d = 1; d <= 9; d++) {
        if (!(cand[i] & (1 << d)) || !pos[d]) continue;
        const [px, py] = two.length === 2 ? [d === two[0] ? 27 : 73, 50] : pos[d],
          st = (strike[i] || 0) & (1 << d),
          mine = (opts[i] || 0) & (1 << d),
          way = wayOf.get(i * 16 + d),
          faint = (ways.length || v.digit) && d !== v.digit && !st; // with a chain, the options that are not in it
        if (outOf.has(i * 16 + d) && !st) {
          texts += outMark(x + px, y + py, 26, outOf.get(i * 16 + d), d);
          continue;
        }
        if (way) {
          const full = wayFull.has(i * 16 + d);
          texts += wayMark(x + px, y + py, full ? 18 : 16, way, full ? 1 : 0, d, st);
          continue;
        }
        if (mine) texts += `<circle cx="${x + px}" cy="${y + py}" r="${15 * Math.min(z, 1.5)}" fill="var(--optbg)"/>`;
        texts += num(x + px, y + py, (st ? 26 : mine ? 25 : 23) * z, st || mine ? 700 : 500, st ? "var(--bad)" : mine ? "var(--you)" : "var(--ink)", d, faint ? ` opacity="0.45"` : "");
        if (st) texts += `<line x1="${x + px - 13 * z}" y1="${y + py + 11 * z}" x2="${x + px + 13 * z}" y2="${y + py - 11 * z}" stroke="var(--bad)" stroke-width="${3.5 * z}" stroke-linecap="round"/>`;
      }
    } else if (b.reveal && b.reveal[i]) texts += num(x + 50, y + 52, 44, 400, "var(--mute)", b.reveal[i], ` opacity="0.7"`);
    else if ((b.notes && b.notes[i]) || v.ucol) {
      // pencil marks, and the colours on them (a coloured number shows even without its pencil mark)
      for (let d = 1; d <= 9; d++) {
        if (!pos[d]) continue;
        const k = ucol[i * 16 + d],
          has = b.notes && b.notes[i] & (1 << d);
        if (!has && !k) continue;
        const [px, py] = pos[d];
        if (k === 1) texts += `<circle cx="${x + px}" cy="${y + py}" r="17" fill="var(--colA)"/>`;
        else if (k === 2) texts += `<rect x="${x + px - 16}" y="${y + py - 16}" width="32" height="32" rx="6" fill="var(--colB)"/>`;
        const faint = v.noteDigit && d !== v.noteDigit && !k,
          st = (strike[i] || 0) & (1 << d); // a mark that goes (the pencil and chains guide, toolguide.js)
        texts += num(x + px, y + py, st ? 26 : k || (v.noteDigit && d === v.noteDigit) ? 24 : 22, st || k || v.noteDigit === d ? 700 : 500, st ? "var(--bad)" : k ? "var(--colInk)" : v.noteDigit === d ? "var(--ink)" : "var(--mute)", d, faint ? ` opacity="0.3"` : "");
        if (st) texts += `<line x1="${x + px - 13}" y1="${y + py + 11}" x2="${x + px + 13}" y2="${y + py - 11}" stroke="var(--bad)" stroke-width="3.5" stroke-linecap="round"/>`;
      }
    }
    if (corner[i]) texts += `<path d="M${x + S - 30} ${y + 2}h28v28z" fill="${corner[i]}"/>`;
    if (side[i]) texts += `<rect x="${x + 3}" y="${y + 3}" width="30" height="32" rx="8" fill="var(--cell)" stroke="${side[i][1]}" stroke-width="2"/>` + num(x + 18, y + 20, 24, 700, side[i][1], side[i][0]);
    if (ucol[i * 16]) texts += `<rect x="${x + 5}" y="${y + 5}" width="${S - 10}" height="${S - 10}" rx="12" fill="none" stroke="var(--cell${ucol[i * 16] === 1 ? "A" : "B"})" stroke-width="5"${ucol[i * 16] === 2 ? ` stroke-dasharray="12 8"` : ""}/>`;
    if (badges[i] != null) texts += `<circle cx="${x + 19}" cy="${y + 19}" r="14" fill="var(--ink)"/>` + num(x + 19, y + 20, 18, 700, "var(--paper)", badges[i]);
  }
  texts += `</g>`;
  // the cells that play no part, dimmed (under the grid lines, so the board stays crisp)
  let dim = "";
  if (focus) for (let i = 0; i < n; i++) if (!focus.has(i)) dim += `<rect x="${(i % cols) * S}" y="${Math.floor(i / cols) * S}" width="${S}" height="${S}" fill="var(--paper)" opacity="0.55"/>`;
  if (dim) texts += `<g pointer-events="none">${dim}</g>`;
  // the grid: thin lines inside regions, thick ones between them, and the frame
  let thin = "",
    thick = "";
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (c + 1 < cols) {
        const seg = `M${(c + 1) * S} ${r * S}V${(r + 1) * S}`;
        if (region[i] === region[i + 1]) thin += seg;
        else thick += seg;
      }
      if (r + 1 < rows) {
        const seg = `M${c * S} ${(r + 1) * S}H${(c + 1) * S}`;
        if (region[i] === region[i + cols]) thin += seg;
        else thick += seg;
      }
    }
  let lines =
    `<path d="${thin}" stroke="var(--grid)" stroke-width="2" fill="none" pointer-events="none"/>` +
    `<path d="${thick}" stroke="var(--ink)" stroke-width="7" stroke-linecap="square" fill="none" pointer-events="none"/>` +
    `<rect x="0" y="0" width="${cols * S}" height="${rows * S}" stroke="var(--ink)" stroke-width="9" fill="none" pointer-events="none"/>`;
  // coloured outlines around the region or house it is about
  const outlines = !v.outline ? [] : Array.isArray(v.outline) && v.outline.length && typeof v.outline[0] === "object" ? v.outline : [{ cells: v.outline }];
  for (const o of outlines) {
    const set = asSet(o.cells);
    let d = "";
    set.forEach((i) => {
      const r = Math.floor(i / cols),
        c = i % cols,
        x = c * S,
        y = r * S;
      if (r === 0 || !set.has(i - cols)) d += `M${x} ${y}H${x + S}`;
      if (r === rows - 1 || !set.has(i + cols)) d += `M${x} ${y + S}H${x + S}`;
      if (c === 0 || !set.has(i - 1)) d += `M${x} ${y}V${y + S}`;
      if (c === cols - 1 || !set.has(i + 1)) d += `M${x + S} ${y}V${y + S}`;
    });
    if (d) lines += `<path d="${d}" stroke="${o.col || "var(--outline)"}" stroke-width="${o.way ? 5 : 8}" stroke-linecap="round" fill="none" pointer-events="none"/>`;
  }
  // arrows from cell to cell, slightly bent, with the head drawn at the end
  for (const l of v.links || []) {
    const c = (k) => [(k % cols) * S + 50, Math.floor(k / cols) * S + 50],
      [x1, y1] = c(l.from),
      [x2, y2] = c(l.to),
      dx = x2 - x1,
      dy = y2 - y1,
      len = Math.hypot(dx, dy) || 1,
      ux = dx / len,
      uy = dy / len,
      sx = x1 + ux * 30,
      sy = y1 + uy * 30,
      ex = x2 - ux * 34,
      ey = y2 - uy * 34,
      bend = Math.min(30, len * 0.15),
      cx = (sx + ex) / 2 - uy * bend,
      cy = (sy + ey) / 2 + ux * bend,
      tx = ex - cx,
      ty = ey - cy,
      tl = Math.hypot(tx, ty) || 1,
      hx = tx / tl,
      hy = ty / tl,
      col = l.col || "var(--outline)";
    lines +=
      `<path d="M${sx.toFixed(1)} ${sy.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="${col}" stroke-width="5" fill="none" stroke-linecap="round" pointer-events="none"/>` +
      `<path d="M${(ex + hx * 12).toFixed(1)} ${(ey + hy * 12).toFixed(1)}L${(ex - hx * 10 - hy * 10).toFixed(1)} ${(ey - hy * 10 + hx * 10).toFixed(1)}L${(ex - hx * 10 + hy * 10).toFixed(1)} ${(ey - hy * 10 - hx * 10).toFixed(1)}Z" fill="${col}" pointer-events="none"/>`;
  }
  // the reach of the numbers that do the work: a soft band from each to the cell it rules out, under the numbers
  let reach = "";
  for (const r of v.reach || []) {
    const ax = (r.from % cols) * S + S / 2,
      ay = Math.floor(r.from / cols) * S + S / 2,
      bx = (r.to % cols) * S + S / 2,
      by = Math.floor(r.to / cols) * S + S / 2;
    reach += `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="var(--outline)" stroke-width="26" stroke-linecap="round" opacity="0.16" pointer-events="none"/>`;
  }
  // the answer of a hint: a ring in your colour (yellow is only for cells that lose options)
  if (v.answer != null && v.answer >= 0) lines += ringAt((v.answer % cols) * S, Math.floor(v.answer / cols) * S, 44, "var(--you)", 5);
  if (v.ring && v.ring.c >= 0) {
    const x = (v.ring.c % cols) * S,
      y = Math.floor(v.ring.c / cols) * S;
    lines += `<rect x="${x + 7}" y="${y + 7}" width="${S - 14}" height="${S - 14}" rx="8" fill="none" pointer-events="none" stroke="${v.ring.warn ? "var(--warn)" : "var(--you)"}" stroke-width="8"${v.ring.warn ? ` stroke-dasharray="14 9"` : ""}/>`;
  }
  return { viewBox: `-34 -34 ${cols * S + 40} ${rows * S + 40}`, ratio: (cols * S + 40) / (rows * S + 40), inner: `<g>${cells}</g>${reach}${texts}${lines}` };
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
