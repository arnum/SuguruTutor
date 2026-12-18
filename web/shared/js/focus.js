// Focus (statmodel.js has what the indices share): your concentration on the easy moves, 100 = your usual. A game's
// easy moves (the basics: singles and neighbour elimination, where the board needed one and you used one) against your
// normal on that board size (smNormalPool, statmodel.js). Its interface: smFocus(R, f) → {focus, lo, hi} or null.

const smSpread = () => STAT_REF.spread || 0.75;
const smRobustSd = (a) => {
  const m = smMedian(a);
  return 1.4826 * smMedian(a.map((x) => Math.abs(x - m)));
};
// Focus for a game, from the record before it: {focus, lo, hi} or null. The 90 % band is luck: the ordinary spread of
// your easy moves (your own, from the games your normal is made of) over this game's effective number of them, and how
// well your normal is known (its readings' spread over their number).
function smFocus(R, f) {
  if (f.reading == null) return null;
  const pool = smNormalPool(R, f.size, f.grade);
  if (!pool) return null; // no usual yet
  const norm = smMedian(pool);
  const sp = (R.read[f.size] || []).filter((x) => x[0] < R.sessStart && x[4] != null).slice(-SM.N_NORMAL).map((x) => x[4]);
  const sig = sp.length >= 5 ? smMedian(sp) : smSpread(),
    cv = Math.sqrt(Math.exp(sig * sig) - 1),
    sGame = cv / Math.sqrt(Math.max(1, f.nEff));
  const sRead = pool.length >= 5 ? smRobustSd(pool) : (STAT_REF.readStart || {}).sd || 0.45,
    sNorm = (1.2533 * sRead) / Math.sqrt(pool.length);
  const se = Math.sqrt(sGame * sGame + sNorm * sNorm),
    v = norm - f.reading;
  return { focus: 100 * Math.exp(v), lo: 100 * Math.exp(v - SM.Z90 * se), hi: 100 * Math.exp(v + SM.Z90 * se) };
}

