// Sudoku: the difficulty's numbers. Written by tools/grade/gen.py from tools/grade/sudoku.json; edit there.
// <gen:weights> Written by tools/grade/gen.py from tools/grade/sudoku.json. Edit there, not here.
// Pencil terms: [with pencil, without pencil, as you used to play], each a list per technique (derived from base, diff and anchor).
const GW = {
  fit: 6,
  recog: [0, 0, 0.6, 1.8, 2.4, 3, 3.6, 2.1, 2.8, 3.2, 3.4, 3.6, 3.8, 3.6, 1.8, 3, 2.1, 0.6, 2.8, 3.2],
  link: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.1, 0.1, 0.1, 0.1, 0, 0, 0, 0, 0, 0],
  spot: [0.5, 0.5, 0.3, 0.15, 0],
  cap: 19.9,
  inner: 0.6,
  vis: 0.35,
  shapeSize: 0.15,
  shapeSizeCap: 3,
  shapeBent: 0.2,
  open: 0.8,
  openMid: 0.55,
  workPer: 0.12,
  workMid: 4,
  workLo: -0.25,
  workHi: 0.5,
  len: 0.35,
  loadOver: 1.5,
  loadTechRepeat: 0.25,
  loadScale: 9,
  loadWeight: 1,
  loadCountScale: 12,
  early: 0.3,
  singlesK: 0.9,
  singlesOptsW: 0.55,
  singlesOptsMid: 8,
  singlesOptsSpan: 5,
  singlesNarrowW: 0.15,
  singlesNarrowSpan: 0.15,
  singlesFirst: 25,
  singlesNakedW: 0.3,
  singlesNakedSpan: 0.3,
  pencil: {
    mem: [[0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3], [0.3, 0.3, 0.3, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.3, 0.5, 0.5], [0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3]],
    tech: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0.3, 0.5, 1, 1.2, 0.4, 1, 1.2, 0.3, 1.5, 1.5, 1.5, 0.3, 1, 0.4, 0, 1, 1.2], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
    multi: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0.25, 0.25, 0.25, 0.25, 0, 0.25, 0.25, 0, 0, 0.25, 0, 0.25, 0.25, 0, 0, 0.25, 0.25], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
    trial: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.3, 0.3, 0, 0.3, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
    built: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0, 0.4, 0.4], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
    repeat: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
    partial: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
    len: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.2, 0.2, 0.2, 0.2, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
    multiCap: 1,
  },
};
// The technique table, from tools/grade/techniques.json:
const TECHS = {"guess": 13, "guessText": {"name": "Guessing"}, "units": [{"code": 1, "id": "singles", "family": "basic", "rung": 1, "methods": [0, 1], "band": 1, "name": "Singles", "info": "Only naked and hidden singles.", "tip": "Scan box by box and row by row: is only one number missing, or can a number only go in one place?"}, {"code": 2, "id": "neighbour", "family": "basic", "rung": 2, "learn": true, "methods": [2, 17], "band": 2, "name": "Locked candidates", "info": "A number is locked to one line in a box, or to one box in a line.", "tip": "If a number in a box can only go in one row or column, it cannot go anywhere else in that row or column. The same holds the other way round."}, {"code": 3, "id": "pairs", "family": "basic", "rung": 3, "train": true, "learn": true, "methods": [3, 4], "band": 4, "name": "Pairs", "info": "Pairs: two cells share the same two numbers.", "tip": "Find two cells in the same row, column or box with the same two options: those two numbers can be crossed out everywhere else there."}, {"code": 4, "id": "mixedPair", "family": "basic", "rung": 3.5, "train": true, "learn": true, "games": ["suguru"], "methods": [14], "variant": true}, {"code": 5, "id": "triples", "family": "basic", "rung": 4, "train": true, "learn": true, "methods": [5, 6], "band": 4, "name": "Triples", "info": "Triples of cells and numbers.", "tip": "Three cells in the same row, column or box that have only three options between them lock those three numbers, just like a pair."}, {"code": 14, "id": "mixedTriple", "family": "basic", "rung": 4.5, "train": true, "learn": true, "games": ["suguru"], "methods": [15], "variant": true}, {"code": 6, "id": "chain1", "family": "chain", "rung": 5, "train": true, "tries": 2, "learn": true, "methods": [16, 7], "band": 5, "name": "Single-number chain", "info": "Follow one number: X-wing and similar chains.", "tip": "If a number can only go in two places in each of two rows, and the places are in the same columns (X-wing), the number cannot go anywhere else in those columns."}, {"code": 7, "id": "chain2", "family": "chain", "rung": 6, "train": true, "tries": 2, "learn": true, "methods": [18, 8], "band": 6, "name": "Bivalue chain", "info": "Chains of cells with two options, e.g. XY-wing.", "tip": "Follow a chain of cells with only two options (e.g. XY-wing): the ends can remove options from cells that see both of them."}, {"code": 8, "id": "chainMixed", "family": "chain", "rung": 7, "train": true, "tries": 2, "methods": [19, 9], "band": 7, "name": "Mixed chain", "info": "Chains that mix both kinds of link.", "tip": "Mix the two kinds of chain: switch between 'the number can only go in two places' and 'the cell has only two options'."}, {"code": 9, "id": "whatIf1", "family": "whatif", "rung": 8, "train": true, "tries": 1, "methods": [10], "band": 8, "name": "Single-number what-if", "info": "Assume a number and follow only that number.", "tip": "Try a number in your head: if it leads to a contradiction, it is wrong."}, {"code": 10, "id": "whatIfSingles", "family": "whatif", "rung": 9, "train": true, "tries": 1, "methods": [11], "band": 9, "name": "What-if with singles", "info": "Assume, and find a contradiction with singles and locked candidates.", "tip": "Try a number in your head: if it leads to a contradiction, it is wrong."}, {"code": 11, "id": "bothWays", "family": "whatif", "rung": 10, "train": true, "tries": 2, "rare": true, "methods": [12], "band": 9, "name": "Both ways", "info": "Try both options: what they share is true.", "tip": "Try both options in a cell: whatever happens in both cases is certain."}, {"code": 12, "id": "whatIfTech", "family": "whatif", "rung": 11, "train": true, "tries": 1, "rare": true, "methods": [13], "band": 9, "name": "What-if with techniques", "info": "Long assumptions with the hard techniques.", "tip": "Try a number in your head and follow it further: if it leads to a contradiction, it is wrong."}], "methods": [{"id": "nakedSingle", "weight": 1, "label": "Naked single", "desc": "The cell has only one possible number left."}, {"id": "hiddenSingle", "weight": 1, "label": "Hidden single", "desc": "A number can only go in one place in a row, column or box."}, {"id": "neighbour", "weight": 4, "pattern": true, "inner": true, "label": "Locked candidates", "desc": "All the places for a number in a box lie in the same row or column (or the other way round). Then the number cannot go anywhere else there."}, {"id": "nakedPair", "weight": 8, "pattern": true, "inner": true, "label": "Naked pair", "desc": "Two cells in the same house have only two possible numbers between them. The rest of the house cannot have them."}, {"id": "hiddenPair", "weight": 10, "pattern": true, "inner": true, "label": "Hidden pair", "desc": "Two numbers can only go in the same two cells of a house. Those cells cannot have other numbers."}, {"id": "nakedTriple", "weight": 15, "pattern": true, "inner": true, "label": "Naked triple", "desc": "Like a naked pair, but with three cells and three numbers."}, {"id": "hiddenTriple", "weight": 18, "pattern": true, "inner": true, "label": "Hidden triple", "desc": "Like a hidden pair, but with three numbers and three cells."}, {"id": "chain1", "weight": 20, "chain": true, "byLength": true, "inner": true, "label": "Single-number chain", "desc": "Follow one number through houses where it has only two places (X-wing, skyscraper and the like). Cells that see both ends cannot have the number."}, {"id": "chain2", "weight": 22, "chain": true, "byLength": true, "inner": true, "label": "Bivalue chain", "desc": "Cells with only two options in a chain (XY-wing and longer): cells that see both ends cannot have the ends' shared number."}, {"id": "chainMixed", "weight": 24, "chain": true, "byLength": true, "inner": true, "label": "Mixed chain", "desc": "A chain that mixes both kinds of links: cells with two options and numbers with two places in a house."}, {"id": "whatIf1", "weight": 26, "byLength": true, "inner": true, "label": "Single-number what-if", "desc": "Assume a number and follow only that number. If it ends in a contradiction, the assumption is wrong."}, {"id": "whatIfSingles", "weight": 30, "byLength": true, "within": 2, "label": "What-if with singles", "desc": "Assume a number and follow it with singles and locked candidates until a contradiction appears."}, {"id": "bothWays", "weight": 40, "byLength": true, "label": "Both ways", "desc": "Try both options: whatever happens in both cases is true."}, {"id": "whatIfTech", "weight": 60, "byLength": true, "within": 9, "label": "What-if with techniques", "desc": "Long assumptions where the hard techniques are used along the way too."}, {"id": "mixedPair", "weight": 12, "pattern": true, "inner": true}, {"id": "mixedTriple", "weight": 16, "pattern": true, "inner": true}, {"id": "shortChain", "weight": 19, "chain": true, "byLength": true, "inner": true}, {"id": "nook", "weight": 5, "pattern": true, "inner": true, "train": true}, {"id": "xyWing", "weight": 21, "chain": true, "byLength": true, "inner": true}, {"id": "wWing", "weight": 23, "chain": true, "byLength": true, "inner": true}]};
// The technique table's questions (27 Nov. 2026). tools/grade/gen.py writes this file, after the table itself (TECHS,
// from techniques.json), into each game's gradew.js: edit here, not there.
//
// A unit is named by its code, which never changes; the table's order is the only order. So no code may compare unit
// codes as numbers: ask TT instead (rank, harder, max, next, the flags). Code TT.GUESS means "cannot be done without
// guessing" and ranks after every unit.
const TT = (() => {
  const byCode = {},
    unitOf = [];
  TECHS.units.forEach((u, i) => {
    byCode[u.code] = Object.assign({ rank: i }, u);
    u.methods.forEach((m) => (unitOf[m] = u.code));
  });
  const game = () => (typeof APP !== "undefined" && APP.id) || "";
  // GUESS ranks right after the last unit (as the old level numbers did: 13 after 12), anything else before the first
  const rank = (c) => (byCode[c] ? byCode[c].rank : c === TECHS.guess ? TECHS.units.length : -1);
  const here = (c) => !!byCode[c] && (!byCode[c].games || byCode[c].games.includes(game()));
  const T = {
    GUESS: TECHS.guess,
    SINGLES: unitOf[0], // the unit of the naked single: the floor every other unit is "harder" than
    // the units in order: all of them (the solver; a game without a unit finds nothing for it), or this game's (with a flag)
    all: () => TECHS.units.map((u) => u.code),
    list: (flag) => TECHS.units.filter((u) => here(u.code) && (!flag || u[flag])).map((u) => u.code),
    rank,
    here, // the unit exists in this game
    known: (c) => !!byCode[c], // a unit code (not 0, not GUESS)
    is: (c, flag) => !!(byCode[c] && byCode[c][flag]),
    id: (c) => (byCode[c] ? byCode[c].id : c === TECHS.guess ? "guess" : ""),
    code: (id) => {
      const u = TECHS.units.find((x) => x.id === id);
      if (!u) throw new Error("no technique unit " + id);
      return u.code;
    },
    family: (c) => (byCode[c] ? byCode[c].family : c === TECHS.guess ? "guess" : ""),
    rung: (c) => (byCode[c] ? byCode[c].rung : 0),
    methods: (c) => (byCode[c] ? byCode[c].methods : []),
    unitOf: (m) => unitOf[m],
    method: (m) => TECHS.methods[m],
    harder: (a, b) => rank(a) > rank(b),
    // a unit beyond the singles (GUESS too); not a unit at all (0, a string) is not
    beyond: (c) => rank(c) > rank(unitOf[0]),
    max: (a, b) => (rank(b) > rank(a) ? b : a),
    // methods: a is harder than b if its unit is, or (in one unit) if it comes later in the unit's list
    harderMethod: (a, b) =>
      unitOf[a] !== unitOf[b] ? rank(unitOf[a]) > rank(unitOf[b]) : byCode[unitOf[a]].methods.indexOf(a) > byCode[unitOf[a]].methods.indexOf(b),
    min: (a, b) => (rank(b) < rank(a) ? b : a),
    // the units up to and including c, in order (all units: the solver)
    upTo: (c) => TECHS.units.filter((u, i) => i <= rank(c)).map((u) => u.code),
    // the next and the previous unit of this game (c itself at the ends)
    next: (c) => {
      const l = T.list(),
        i = l.indexOf(c);
      return i >= 0 && i < l.length - 1 ? l[i + 1] : c;
    },
    prev: (c) => {
      const l = T.list(),
        i = l.indexOf(c);
      return i > 0 ? l[i - 1] : c;
    },
    // the unit just before c among all units (the solver's ladder); for GUESS the last unit
    below: (c) => (c === TECHS.guess ? TECHS.units[TECHS.units.length - 1].code : rank(c) > 0 ? TECHS.units[rank(c) - 1].code : c),
    // the unit just after c among all units (the last unit stays)
    above: (c) => (rank(c) >= 0 && rank(c) < TECHS.units.length - 1 ? TECHS.units[rank(c) + 1].code : c),
    // the number shown to the player: the unit's place in this game's order, from 1 (GUESS after the last; 0: not a unit)
    num: (c) => (c === TECHS.guess ? T.list().length + 1 : T.list().indexOf(c) + 1),
    // a comparator for sorting unit codes in the table's order
    order: (a, b) => rank(a) - rank(b),
    first: (family) => TECHS.units.find((u) => u.family === family).code,
    last: () => TECHS.units[TECHS.units.length - 1].code,
    // ---- training (train.js, traingen.js): what has training of its own, in order: a unit (its code), or one method of a
    // unit (its id, "nook")
    targets: () =>
      T.list().flatMap((c) => byCode[c].methods.filter((m) => TECHS.methods[m].train && TECHS.methods[m].label).map((m) => TECHS.methods[m].id).concat(byCode[c].train ? [c] : [])),
    // the ways there are to try (1 a what-if, 2 a chain or both ways); 0: not something to try
    tries: (c) => (byCode[c] && byCode[c].tries) || 0,
    targetMethod: (t) => (typeof t === "string" ? TECHS.methods.findIndex((m) => m.id === t) : -1), // -1: a whole unit
    targetUnit: (t) => (typeof t === "string" ? unitOf[T.targetMethod(t)] : t),
    // ---- the table's facts and this game's texts (28 Nov. 2026): no list elsewhere is kept by code
    // a unit's name ("Pairs"; GUESS: "Guessing"), and the same inside a sentence ("pairs")
    name: (c) => (byCode[c] ? tr(byCode[c].name) : c === TECHS.guess ? tr(TECHS.guessText.name) : ""),
    lower: (c) => {
      const n = T.name(c);
      return n ? inText(n) : "";
    },
    // a training target's name, and the same inside a sentence ("Nook", "the nook")
    targetName: (t) => (typeof t === "string" ? T.label(T.targetMethod(t)) : T.name(t)),
    targetLower: (t) => (typeof t === "string" ? tr(TECHS.methods[T.targetMethod(t)].said) : T.lower(t)),
    info: (c) => (byCode[c] && byCode[c].info ? tr(byCode[c].info) : ""), // one line on what it is
    tip: (c) => (byCode[c] && byCode[c].tip ? tr(byCode[c].tip) : ""), // what to look for when you overlooked it
    // the grade band where puzzles that need it are typical (boards for it are made there); GUESS and the rest: 9
    band: (c) => (byCode[c] && byCode[c].band ? byCode[c].band : 9),
    // the unit a band's generation starts from: the first of this game's units (in order) whose band is that band or
    // above, variants left out
    start: (k) => {
      const l = T.list().filter((c) => !byCode[c].variant);
      return l.find((c) => byCode[c].band >= k) || l[l.length - 1];
    },
    // a method's texts: its label ("Naked pair") and description
    label: (m) => (TECHS.methods[m] && TECHS.methods[m].label ? tr(TECHS.methods[m].label) : ""),
    desc: (m) => (TECHS.methods[m] && TECHS.methods[m].desc ? tr(TECHS.methods[m].desc) : ""),
  };
  return T;
})();
// </gen:weights>
