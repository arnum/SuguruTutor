"use strict";
// Your character sheet (22 Dec. 2026): how you play, as seven lines, each between two ways to play, neither better than the
// other; drawn and named by curiosui.js. A place on a line is 0 to 1 and never a score. Each line has its own zero, so no
// other players and no chosen limits are needed: a share of your games or days, or yours against chance, or against your own
// pace. So a place says something on its own line only: the lines are never compared with each other, and there is no name
// for the whole. Pure, as curios.js, whose reading of a game it uses (cuPlaced).

const CHR = {
  LATELY: 50, // games: "lately". Not days, so that nothing changes while you do not play
  MIN_GAMES: 10, // games before a share of games says anything
  MIN_DAYS: 7, // days from the first of them to the last before the share of days does
  MIN_NUMBERS: 300, // numbers placed before where your eye goes does
  MIN_AFTER: CU.MIN_AFTER, // easy numbers straight after an error before your pace there does
  FAR: 3, // cells: a number this far from the last one is a jump
};
// An odds ratio as a place on a line: 1 is the middle, 0 and infinity its ends
const chrPlace = (r) => (r === Infinity ? 1 : r / (1 + r));

// What one game says of how you play. eye: the numbers placed after another one, and of those in the same region, with the
// same number and as a jump: [you, by chance], chance being one of the numbers you placed later in that game
function chrFacts(g) {
  const own = cuOrdinary(g) && g.solved !== false && !g.revealed,
    steps = own ? cuPlaced(g) : [],
    out = { end: Date.parse(g.end) / 1000, own, hard: steps.some((s) => smHard(s.N)), improvised: own && smImprovised(g), eye: null, easy: [], after: [] };
  let was = false; // the last number came after an error
  steps.forEach((s) => {
    if (s.wrong) was = true;
    if (s.i > 0 && !s.away && !s.marked && s.own > 0 && !smHard(s.U) && s.U !== TT.GUESS) (was ? out.after : out.easy).push(s.own);
    was = false;
  });
  const at = steps.filter((s) => s.c != null);
  if (at.length < 2) return out;
  let region;
  try {
    region = decodePuzzle(g.code).region;
  } catch (e) {
    return out;
  }
  const eye = (out.eye = { n: 0, region: [0, 0], number: [0, 0], far: [0, 0] }),
    is = (a, b) => [region[a.c] === region[b.c], a.v === b.v, Math.max(Math.abs(Math.floor(a.c / g.cols) - Math.floor(b.c / g.cols)), Math.abs((a.c % g.cols) - (b.c % g.cols))) >= CHR.FAR];
  for (let i = 1; i < at.length; i++) {
    const sum = [0, 0, 0];
    for (let j = i; j < at.length; j++) is(at[i - 1], at[j]).forEach((x, k) => (sum[k] += x));
    is(at[i - 1], at[i]).forEach((x, k) => {
      const e = [eye.region, eye.number, eye.far][k];
      e[0] += x;
      e[1] += sum[k] / (at.length - i);
    });
    eye.n++;
  }
  return out;
}
const CHR_KEPT = new WeakMap(); // what each game says, as long as its moves are the same ones
function chrOf(g) {
  const src = g.moves || g.stepLog || null,
    kept = CHR_KEPT.get(g);
  if (kept && kept.src === src) return kept.f;
  const f = chrFacts(g);
  CHR_KEPT.set(g, { src, f });
  return f;
}

// The places over some games, by line; null where they say too little. every: the 4×4 games too, for the days you played
function chrPlaces(list, every) {
  const F = list.map(chrOf),
    share = (l, is) => (l.length >= CHR.MIN_GAMES ? l.filter(is).length / l.length : null),
    own = list.filter((g, i) => F[i].own),
    hard = F.filter((f) => f.own && f.hard),
    chosen = own.filter((g) => !g.daily && g.seal && g.seal.level != null && gradeFor(g) != null),
    eye = F.map((f) => f.eye).filter(Boolean),
    n = eye.reduce((a, e) => a + e.n, 0),
    // yours against chance: the odds that you do it, over the odds that chance does (never is 0, always is infinity)
    odds = (k) => {
      const [you, chance] = [0, 1].map((j) => eye.reduce((a, e) => a + e[k][j], 0) / n);
      return you / (1 - you) / (chance / (1 - chance));
    },
    after = F.flatMap((f) => f.after),
    easy = F.flatMap((f) => f.easy),
    played = new Set(every.map((g) => dayKey(new Date(g.end)))).size,
    midnight = (g) => new Date(g.end).setHours(0, 0, 0, 0),
    days = every.length ? Math.round((midnight(every[every.length - 1]) - midnight(every[0])) / 864e5) + 1 : 0;
  return {
    // how many of the games with a hard step you solved by trying (in a game of easy numbers there is nothing to try)
    tries: share(hard, (f) => f.improvised),
    // your pace on the first easy number after an error, against your pace on the others
    goesOn: after.length >= CHR.MIN_AFTER && easy.length ? Math.min(1, smMedian(easy) / smMedian(after)) : null,
    // the same region against the same number, each against chance
    region: n >= CHR.MIN_NUMBERS ? chrPlace(odds("region") / odds("number")) : null,
    jumps: n >= CHR.MIN_NUMBERS ? chrPlace(odds("far")) : null,
    aids: share(own.filter((g) => penUsed(g) != null || g.sups), (g) => aidTools(g) !== AID.NONE),
    // the games you chose that lay over the grade you were comfortable up to then
    stretch: share(chosen, (g) => gradeFor(g) > g.seal.level),
    days: days >= CHR.MIN_DAYS ? played / days : null,
  };
}
// The sheet: per line { k, now, all }: your last games where they say enough, else all of them. list: by end, without the
// 4×4 games; every: with them
function characterOf(list, every = list) {
  const late = list.slice(-CHR.LATELY),
    all = chrPlaces(list, every),
    now = chrPlaces(late, late.length ? every.filter((g) => g.end >= late[0].end) : []);
  return Object.keys(all)
    .filter((k) => all[k] != null)
    .map((k) => ({ k, now: now[k] != null ? now[k] : all[k], all: all[k] }));
}
