#!/usr/bin/env node
// The parity test (15 Dec. 2026): Java (java/src, the booklets) against the app's JavaScript, Suguru only. Both get the
// same requests, and must give the same answers:
//   - generation: the same seed makes the same puzzle (the generators share their random numbers, mulberry32, and both
//     ask the tutor's ladder, rate);
//   - the ladder: the same level, and the same moves per method, up to a target and up to the last unit;
//   - the grade: the same value with and without pencil, and the same features and effort in every step.
//
//   node tools/grade/parity.js [seconds of JavaScript generation, default 60]
//
// Needs a JDK: javac and java on the PATH, or JAVA_HOME. Run it after any change to the tutors, the grade or the
// technique table (tools/grade/README.md, "How to calibrate"). Exits with 1 on any difference.
"use strict";
const fs = require("fs"),
  os = require("os"),
  path = require("path"),
  { spawnSync } = require("child_process"),
  { load } = require("../lib/load");
const ROOT = path.resolve(__dirname, "..", ".."),
  secs = +process.argv[2] || 60,
  bin = (x) => (process.env.JAVA_HOME ? path.join(process.env.JAVA_HOME, "bin", x) : x);

// Java: compiled with this side's class into a temporary folder
const out = fs.mkdtempSync(path.join(os.tmpdir(), "parity-"));
const src = fs.readdirSync(path.join(ROOT, "java", "src")).filter((f) => f.endsWith(".java")).map((f) => path.join(ROOT, "java", "src", f));
const jc = spawnSync(bin("javac"), ["-encoding", "UTF-8", "-d", out, ...src, path.join(__dirname, "Parity.java")], { encoding: "utf8" });
if (jc.error || jc.status) {
  console.error(jc.error ? `no javac (${jc.error.message}): install a JDK or set JAVA_HOME` : jc.stderr);
  process.exit(1);
}

const A = load("suguru", "return { E: engineFactory(), TT, createTutor, solveProfile, gradeFromSteps };", { lang: "en" }),
  { E, TT } = A;
const SIZES = [[5, 5], [6, 6], [7, 7], [8, 8]],
  TARGETS = TT.list(),
  JS_MS = 3000; // JavaScript's budget per puzzle; Java gets four times as long, so it never stops first
const d1 = (x) => x.toFixed(1);

// JavaScript first: the puzzles, and the answers Java must give
const asks = [],
  want = [],
  t0 = Date.now();
let n = 0,
  missed = 0;
for (let s = 0; Date.now() - t0 < secs * 1000; s++) {
  const [R, C] = SIZES[s % SIZES.length],
    target = TARGETS[s % TARGETS.length],
    seed = 9100 + s,
    t1 = Date.now(),
    p = E.generate(R, C, target, seed, JS_MS, null, 5);
  // a target not reached in time is left out: where the budget stops it depends on the machine
  if (!p || p.rating.level !== target || Date.now() - t1 >= JS_MS) {
    missed++;
    continue;
  }
  n++;
  const reg = p.region.join(","),
    giv = Array.from(p.givens).join(","),
    tu = A.createTutor(E.makeGeometry(R, C), p.region),
    st = A.solveProfile(tu, Array.from(p.givens)),
    g = st && A.gradeFromSteps(st);
  asks.push(`gen ${R} ${C} ${target} ${seed} 5 ${JS_MS * 4}`);
  want.push({ what: `puzzle ${R}x${C} ${TT.id(target)} seed ${seed}`, line: `${reg} ${giv} ${p.rating.level}` });
  for (const maxL of [target, TT.last()]) {
    const r = tu.rate(Array.from(p.givens), maxL);
    asks.push(`rate ${R} ${C} ${reg} ${giv} ${maxL}`);
    want.push({ what: `ladder up to ${TT.id(maxL)}, seed ${seed}`, line: `${r.solved} ${r.solved ? r.level : TT.GUESS} ${r.tech.join(",")}` });
  }
  asks.push(`grade ${R} ${C} ${reg} ${giv}`);
  want.push({
    what: `grade, seed ${seed}`,
    line: !g
      ? "null"
      : `${d1(g.value)} ${d1(g.np.value)} | ` +
        st.map((x, i) => [x.L, x.T, x.mem, x.len, x.opts, x.multi || 0, x.trial || 0, x.built || 0, x.partial || 0, x.repeat || 0, d1(g.series[i])].join(",")).join(";"),
  });
}

const run = spawnSync(bin("java"), ["-cp", out, "Parity"], { input: asks.join("\n") + "\n", encoding: "utf8", maxBuffer: 1 << 28 });
fs.rmSync(out, { recursive: true, force: true });
if (run.error || run.status) {
  console.error(run.error ? run.error.message : run.stderr);
  process.exit(1);
}
const got = run.stdout.trim().split("\n");
let bad = 0;
want.forEach((w, i) => {
  if (got[i] === w.line) return;
  if (++bad <= 8) console.log(`DIFFERS  ${w.what}\n  js   ${w.line.slice(0, 300)}\n  java ${(got[i] || "(nothing)").slice(0, 300)}`);
});
console.log(`${n} puzzles (${missed} targets not reached in time, left out), ${want.length} answers compared, ${bad} different`);
process.exit(bad ? 1 : 0);
