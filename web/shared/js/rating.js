// One rating helper (Glicko-1, Glickman 1999) for what adapts by rating: the campaign's steps (campaign.js), the timed
// trial (trial.js) and practice (drill.js, games.js). Each had its own copy before 2 Dec. 2026.
//
// A rating r with an uncertainty rd, both in rating points. A result s from 0 to 1 against an opponent of rating o (a
// board), known to within ord, moves r by how much better or worse it went than expected (E), times how unsure the rating
// is; and the rating gets surer (rd falls, never under rdMin). With no result for a while it gets unsure again: rd grows by
// `day` per day (added as squares), up to rd0. So the first results move it a lot, later ones little, and after a break it
// can catch up quickly. Steady results keep it where it is; a consistent change moves it and it stays there.

const GLICKO_Q = Math.log(10) / 400;
// The opponent's weight: an opponent known only roughly (ord) says less
const glickoG = (ord = 0) => 1 / Math.sqrt(1 + (3 * GLICKO_Q * GLICKO_Q * ord * ord) / (Math.PI * Math.PI));
// The expected result against an opponent of rating o
const glickoE = (r, o, ord = 0) => 1 / (1 + Math.pow(10, (-glickoG(ord) * (r - o)) / 400));
// One result. rt: { r, rd, n, t }; opt: { ord, rdMin }. Returns a new rating (n counted; t is the caller's to set).
function glickoAdd(rt, o, s, opt = {}) {
  const g = glickoG(opt.ord || 0),
    E = glickoE(rt.r, o, opt.ord || 0),
    inv = 1 / (rt.rd * rt.rd) + GLICKO_Q * GLICKO_Q * g * g * E * (1 - E);
  return Object.assign({}, rt, { r: rt.r + (GLICKO_Q / inv) * g * (s - E), rd: Math.max(opt.rdMin || 0, Math.sqrt(1 / inv)), n: (rt.n || 0) + 1 });
}
// The uncertainty grown with the days since the last result (rt.t, an ISO date), up to rd0
function glickoAged(rt, now, day, rd0) {
  if (!rt.t) return rt;
  const days = Math.max(0, (now - Date.parse(rt.t)) / 864e5);
  return Object.assign({}, rt, { rd: Math.min(rd0, Math.sqrt(rt.rd * rt.rd + day * day * days)) });
}
// The opponent you beat with chance p: p = 0.5 is your rating, p = 0.75 an opponent about 190 points under it
const glickoAt = (r, p, ord = 0) => r - (400 * Math.log10(p / (1 - p))) / glickoG(ord);
