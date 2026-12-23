"use strict";
// Skill's requirements as checks (tools/stats/README.md, "What Skill must do"), on your own record: the exports, merged
// as the app merges them, with games added the way a player would add them, and Skill before and after.
//   node tools/stats/reqs.js exports/suguru-*.json
// The games added are your own games with a hard step (R.sg), at the grades asked, their steps as played or changed
// (twice the time, ...), dated after your last game, 4 a day. Each check prints its limit and PASS or FAIL. The easy
// games are your own without a struggle: a player at your level would rarely have one there, so this is the case the
// requirement is about, not a sample of your easy games. The modes' runs pick their grades as the app does (skill.js
// smModeAim). Relax plays your own games at its grade. Challenge aims above most of your games, where you have few or
// none to replay (copies of one game filled your hardest and jumped your usual, 18 Dec.), so there the player is one
// who does not change: a game at the aim is a struggle with the chance your curve gives it now, its hard steps at your
// usual and a struggle's with help. That run tests the mode's loop (the aim follows the curve, the curve the games at
// the aim), not what you would do above your games, which no record shows.
const M = require("../lib/load").load("suguru", "return { SK, smSkill, sgStruggle, sgHow, statRebuild, smModeAim };");
const list = require("./exports").loadExports(process.argv.slice(2));
const { R } = M.statRebuild(list);
const SG = R.sg || [],
  last = SG.length ? SG[SG.length - 1][0] : 0,
  DRAWS = 40, // runs of random picks (until 22 Dec. 2026: 8, where the mean still moved by 0.1)
  RUNS = 5, // runs of a mode, for its mean at the end: one run's Skill ends 0.05 either way by its picks alone
  DAY = 86400;
const skill = (sg) => M.smSkill({ sg }, false, "none", "struggle");
const B = skill(SG),
  lv = B.level,
  u6 = B.usual("6x6");
let seed = 5;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const fmt = (x) => (x >= 0 ? "+" : "") + x.toFixed(2);
// a game of yours, as a new one: its steps' seconds through ft, its finds through ff
const as = (e, ft = (s) => s[1], ff = (x) => x) => [0, e[1], e[2], e[3], e[4].map((s) => [s[0], ft(s), s[2]]), e[5].map(ff)];
// n games from f(i) after your last, perDay a day: the change in Skill and in the level
function run(n, f, perDay = 4) {
  const C = SG.slice();
  for (let i = 0; i < n; i++) {
    const e = f(i);
    e[0] = last + ((i + 1) * DAY) / perDay;
    C.push(e);
  }
  const k = skill(C);
  return [k.grade - B.grade, k.level - lv];
}
// DRAWS runs of random picks: the mean change, and the range of Skill's
function many(n, f) {
  const r = [];
  for (let d = 0; d < DRAWS; d++) r.push(run(n, f));
  const mean = (j) => r.reduce((s, x) => s + x[j], 0) / r.length;
  return { d: mean(0), lv: mean(1), lo: Math.min(...r.map((x) => x[0])), hi: Math.max(...r.map((x) => x[0])) };
}
let fails = 0;
function check(name, v, ok, limit, more = "") {
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}: ${v}  (limit ${limit})${more ? "  " + more : ""}`);
}

console.log(`Your record: ${SG.length} games with a hard step. Skill ${B.grade.toFixed(2)}, comfortable up to ${lv.toFixed(2)}, speed ${fmt(B.speed)}, usual hard step on 6×6 ${Math.round(u6)} s`);
const par = SG.filter((e) => Math.abs(e[1] - lv) <= 0.5),
  easy = SG.filter((e) => e[1] < lv - 1.5 && e[1] > lv - 2.5 && !M.sgStruggle(e, B.usual)),
  // one of them, a struggle as often as the curve says: which games lie within half a grade changes with the level by a
  // hundredth (at 6.49 it takes in 16 games of grade 6.0, 7 of them struggles, at 6.51 none), and drawn as they came the
  // check told that edge, not the model: -0.25 against +0.03 with the same model (22 Dec. 2026)
  kind = [par.filter((e) => !M.sgStruggle(e, B.usual)), par.filter((e) => M.sgStruggle(e, B.usual))],
  // as much of a struggle, taken together, as the curve says of these very games (off: how far each kind is from it)
  avg = (l, f) => l.reduce((t, e) => t + f(e), 0) / l.length,
  off = kind.map((l) => avg(l, (e) => M.sgHow(e, B.usual)) - avg(l, (e) => B.share(e[1]))),
  pick = () => {
    const k = kind[rnd() < -off[0] / (off[1] - off[0]) ? 1 : 0];
    return k[Math.floor(rnd() * k.length)];
  };
console.log(`Games within half a grade of the level: ${par.length}; easy games (1.5 to 2.5 under it, no struggle): ${easy.length}`);

// 1. Easy games do not lower Skill
if (easy.length) {
  const a = run(100, (i) => as(easy[i % easy.length]));
  check("100 easy games over 25 days", `${fmt(a[0])} (level ${fmt(a[1])})`, a[0] >= -0.1, "≥ −0.10");
  const a2 = run(300, (i) => as(easy[i % easy.length]), 300 / 90);
  check("300 easy games over 90 days", `${fmt(a2[0])} (level ${fmt(a2[1])})`, a2[0] >= -0.1, "≥ −0.10");
}
if (kind[0].length && kind[1].length) {
  const show = (x) => `${fmt(x.d)} (${fmt(x.lo)} to ${fmt(x.hi)}; level ${fmt(x.lv)})`;
  // 2. Games at the level, a struggle as often as your curve says, keep it where it is
  const b0 = many(30, () => as(pick()));
  check("30 games at the level, played as your curve says", show(b0), Math.abs(b0.d) <= 0.15, "within ±0.15");
  // 3. Struggling at the level lowers it
  const b1 = many(30, () => as(pick(), (s) => 2 * s[1], (x) => 2 * x));
  check("30 games at the level, every hard step twice the time", show(b1), b1.d <= -0.2, "≤ −0.20");
  const b4 = many(30, () => as(pick(), (s) => (rnd() < 0.25 ? 5 * u6 : s[1])));
  check("30 games at the level, 1 hard step in 4 at 5 × your usual", show(b4), b4.d <= -0.2, "≤ −0.20");
  // 4. Being quicker at the level does not lower it
  const b3 = many(30, () => as(pick(), (s) => s[1] / 2, (x) => x / 2));
  check("30 games at the level, every hard step half the time", show(b3), b3.d >= -0.1, "≥ −0.10");
  // 5. Games a grade above without a struggle raise it
  const c = many(30, () => {
    const x = as(pick(), (s) => Math.min(s[1], u6));
    x[1] += 1;
    x[3] = 0;
    x[4].forEach((s) => (s[2] = 0));
    return x;
  });
  check("30 games a grade above, no struggle", show(c), c.d >= 0.3, "≥ +0.30");
}

// 6. Slow, never a flip: one game moves the level by little, whatever you play
{
  let prev = null,
    mx = 0,
    at = 0;
  for (let i = 1; i <= SG.length; i++) {
    const l = skill(SG.slice(0, i)).level;
    if (prev != null && i > 40 && Math.abs(l - prev) > mx) (mx = Math.abs(l - prev)), (at = i);
    prev = l;
  }
  // your first struggle is no reason for harder games (22 Dec. 2026: Relax went from 3.3 to 4.8 at it)
  const f = SG.findIndex((_, i) => skill(SG.slice(0, i + 1)).grade != null),
    aim = (n) => M.smModeAim(skill(SG.slice(0, n)), "relax").grade;
  if (f > 0) check("Your first struggle: Relax's grade", `${aim(f).toFixed(1)} → ${aim(f + 1).toFixed(1)} (game ${f + 1} with a hard step)`, aim(f + 1) <= aim(f), "not up");
  check("Your record game by game: the largest move of the level after game 40", `${mx.toFixed(2)} (game ${at})`, mx <= 0.3, "≤ 0.30");
}
for (const [mode, days] of [
  ["relax", 120],
  ["challenge", 60],
]) {
  if (mode === "challenge" && !B.share) continue;
  let jumps = 0,
    mx = 0;
  const end = [];
  for (let run = 0; run < RUNS; run++) {
    const C = SG.slice();
    let prev = skill(C).level;
    for (let d = 0; d < days; d++)
      for (let j = 0; j < 4; j++) {
        const aim = M.smModeAim(skill(C), mode).grade;
        let e;
        if (mode === "challenge") {
          const e0 = pick();
          e = as(e0, () => B.usual(e0[2]));
          e[1] = aim;
          e[3] = 0;
          e[4].forEach((s) => (s[2] = 0));
          if (rnd() < B.share(aim)) e[4][0][2] = 1;
        } else {
          let pool = SG.filter((x) => Math.abs(x[1] - aim) <= 0.5);
          if (!pool.length) pool = SG.slice().sort((a, c) => Math.abs(a[1] - aim) - Math.abs(c[1] - aim)).slice(0, 10);
          e = pool[Math.floor(rnd() * pool.length)].slice();
        }
        e[0] = last + (d + 1) * DAY + j * 3600;
        C.push(e);
        const l = skill(C).level,
          dd = Math.abs(l - prev);
        if (dd > 0.3) jumps++;
        mx = Math.max(mx, dd);
        prev = l;
      }
    end.push(skill(C));
  }
  const mean = (f) => end.reduce((a, k) => a + f(k), 0) / RUNS,
    k = { grade: mean((x) => x.grade), level: mean((x) => x.level) },
    name = mode === "relax" ? `Relax for ${days} days, 4 of your games a day at its grade` : `Challenge for ${days} days, 4 games a day at its grade, a struggle as your curve says`;
  check(`${name}: the largest move of the level`, `${mx.toFixed(2)} (${jumps} over 0.3)`, mx <= 0.3, "≤ 0.30");
  // a stretch of Relax is not a sign of getting worse (the games are your own at that grade, struggles and all)
  if (mode === "relax") check(`${name}: Skill at the end, the mean of ${RUNS} runs`, `${fmt(k.grade - B.grade)} (level ${fmt(k.level - lv)})`, k.grade - B.grade >= -0.1, "≥ −0.10");
  // a player who does not change stays inside the band their level had (where they are, 9 in 10)
  else {
    const [a, b] = B.levelBand;
    check(`${name}: the level at the end, the mean of ${RUNS} runs`, `${k.level.toFixed(2)} (${fmt(k.level - lv)})`, a <= k.level && k.level <= b, `inside ${a.toFixed(2)} to ${b.toFixed(2)}`);
  }
}
console.log(fails ? `${fails} failed` : "all pass");
