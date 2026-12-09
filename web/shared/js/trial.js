// Timed trial (25 Nov. 2026): boards against the clock, without pencil, kept apart from the statistics in a store of their own.
// Two flavours, each with its own level:
//  - soft: erase and correct as you like;
//  - hardcore: the first wrong number ends the board, and counts as a loss (3 Dec. 2026; before, it left the level as it
//    was).
// The board's size follows the level (3 Dec. 2026; before, always 6×6): GAME.trialSizes, in Suguru 6×6 below level 5,
// 7×7 from 5, 8×8 from 7; Sudoku stays on 9×9. The difficulty follows your results: solved in time, the next is harder;
// time out, give up or (hardcore) a wrong number, it is easier. The time limit is measured against a fixed
// point, the same for everybody (the old time curve's starting values), not your own normal: a limit from your own
// normal would be equally reachable on any board, and the level would mean nothing. Your level is on the grade scale
// (since 2 Dec. 2026; before, an index where 100 = grade 3): the grade you solve in time about half the time, under the
// trial's rules. It stays out of Skill and Performance: no pencil, and in hardcore no fixing, is another mindset (as
// blitz and classical chess have ratings of their own).
//
// Your level per flavour is a rating (Glicko-1, Glickman 1999; since 27 Nov. 2026, before a fixed ±0.25 staircase): T, in
// grades, with an uncertainty rd (in rating points, TRIAL_PTS per grade). Each board is a game against the board: you win
// when you solve it in time, and the board's rating is its grade, known to within TRIAL_OPP (grades are not exact). The
// next board is at your rating, where you solve about half in time. The first boards move it a lot, later ones less, and
// the uncertainty grows again after a break (TRIAL_DAY a day); it never gets below TRIAL_RDMIN, so the level keeps moving.

const TRIAL_START = 3.0, // the grade a flavour starts at
  TRIAL_PTS = 200, // rating points per grade: a board one grade above your rating is solved in time about 1 in 4
  TRIAL_RD0 = 250, // the uncertainty at the start (1.25 grades): the first board in time moves you about 0.6 grade
  TRIAL_RDMIN = 70,
  TRIAL_OPP = 100, // the board's grade is known to within half a grade
  TRIAL_DAY = 30,
  TRIAL_SLACK = 1.0; // the time limit as a share of the fixed time
const TRIAL_FLAVOURS = ["soft", "hard"];
const trialName = (f) => (f === "hard" ? tr("Hardcore") : tr("Soft"));
// The fixed time for a board: the time model's starting point (the same for everybody, not fitted to you), for its moves
let TRIAL_CAL = null;
function trialLimit(p) {
  if (!TRIAL_CAL) TRIAL_CAL = fitCalib([]);
  const lv = p.grade && p.grade.lv;
  return lv && lv.length ? Math.round(sumOfMeans(TRIAL_CAL, lv, p.rows * p.cols) * TRIAL_SLACK) : 300;
}
const trialLv = (T) => dec(T, 1); // the level as shown: a grade
// One board against a board of grade g: s 1 in time, 0 not. f: { T, rd }; the rating helper counts in points
// (rating.js), TRIAL_PTS per grade
function trialGlicko(f, g, s) {
  const x = glickoAdd({ r: f.T * TRIAL_PTS, rd: f.rd }, g * TRIAL_PTS, s, { ord: TRIAL_OPP, rdMin: TRIAL_RDMIN });
  return { T: Math.round(Math.max(1, Math.min(9.5, x.r / TRIAL_PTS)) * 100) / 100, rd: x.rd };
}
// The uncertainty grows with the days since the last board
const trialAged = (f, now = Date.now()) => glickoAged(f, now, TRIAL_DAY, TRIAL_RD0);
// Your level now, with its likely range (one rd either side), in grades
function trialLevel(f) {
  const a = trialAged(f),
    w = a.rd / TRIAL_PTS;
  return { T: a.T, rd: a.rd, lo: a.T - w, hi: a.T + w };
}
// An import keeps the trials played last (data.js)
DATA_HOOKS.trials = {
  stamp: (t) => [t && t.soft, t && t.hard].reduce((m, f) => ((f && f.hist) || []).reduce((m2, h) => (h.d > m2 ? h.d : m2), m), ""),
};
function trialState() {
  const s = store.get("trials", null) || {};
  const one = (x) => {
    const f = Object.assign({ T: TRIAL_START, n: 0, hist: [] }, x || {});
    if (f.rd == null) {
      // before the rating (27 Nov. 2026): the boards so far replayed into it, from the start, and their history rewritten
      // with it, so the chart is one measure
      let r = { T: TRIAL_START, rd: TRIAL_RD0, t: null };
      f.hist = f.hist.map((h) => {
        const T0 = r.T;
        if (h.out !== "wrong" && h.g) r = Object.assign(trialGlicko(trialAged(r, +new Date(h.d)), h.g, h.out === "solved" ? 1 : 0), { t: h.d });
        return Object.assign({}, h, { T0, T1: r.T, rd: Math.round(r.rd) });
      });
      Object.assign(f, r);
    }
    return f;
  };
  return { fl: s.fl === "hard" ? "hard" : "soft", soft: one(s.soft), hard: one(s.hard), boards: s.boards || [] };
}
function trialSave(t) {
  // the latest boards keep their route analysis (the latest 5 with their moves), as the campaign
  const boards = t.boards.slice(-20).map((b, i, a) => {
    if (i >= a.length - 5 || !b.moves) return b;
    const o = Object.assign({}, b);
    delete o.moves;
    return o;
  });
  store.set("trials", { fl: t.fl, soft: Object.assign({}, t.soft, { hist: t.soft.hist.slice(-300) }), hard: Object.assign({}, t.hard, { hist: t.hard.hist.slice(-300) }), boards });
}
function trialKeep(rec) {
  const t = trialState();
  t.boards = t.boards.filter((b) => b.id !== rec.id).concat([rec]);
  trialSave(t);
}
// The board for a level: the largest step of GAME.trialSizes at or below it (a size the game has)
function trialSize(T) {
  const steps = (GAME.trialSizes || [[0, 6, 6]]).filter(([, r, c]) => SIZES.some((s) => s.r === r && s.c === c)),
    st = steps.filter(([from]) => T == null || T >= from).pop() || steps[0];
  return (st && SIZES.find((s) => s.r === st[1] && s.c === st[2])) || SIZES.find((s) => s.r * s.c > 16) || SIZES[0];
}
const trialSizeText = (T) => trialSize(T).c + "×" + trialSize(T).r;

// ---------- A board
function trialStart(fl) {
  const t = trialState();
  fl = fl || t.fl;
  const T = t[fl].T, // your rating: a board there is solved in time about half the time
    band = Math.max(1, Math.min(9, Math.floor(T))),
    d = Math.round((T - band) * 10),
    s = trialSize(T);
  replaceGame(() =>
    generate(
      {
        rows: s.r,
        cols: s.c,
        level: band,
        must: 0,
        seed: (Math.random() * 1e9) >>> 0,
        budget: 20000,
        lo: Math.max(0, d - 2),
        hi: Math.min(9, d + 2),
        nuance: "alle",
        kind: "alle",
        maxRegion: 5,
        np: true, // no pencil: the grade without pencil is the one that counts
      },
      tr("Timed trial: looking for grade {g} …", { g: dec(T) }),
      (p) => {
        const lim = trialLimit(p);
        loadPuzzle(p, null, { trial: { fl, T, lim } });
        noteMode = false;
        go("game");
        setMsg(
          fl === "hard"
            ? tr("{flavour}: {time} for the board. The first wrong number ends it.", { flavour: trialName(fl), time: fmt(lim * 1000) })
            : tr("{flavour}: {time} for the board.", { flavour: trialName(fl), time: fmt(lim * 1000) }),
          "",
        );
      },
    ),
  );
}
// The clock, every second: the time left, and the end when it is up
function trialTick() {
  if (!P || !meta || !meta.trial || solved) return;
  const left = meta.trial.lim * 1000 - elapsed(),
    el = $("timer");
  if (el) {
    el.hidden = false;
    el.textContent = fmt(Math.max(0, left));
    el.classList.toggle("short", left < 30000);
  }
  if (left <= 0) trialEnd("timeout");
}
// Hardcore: a wrong number ends the board at once (called after the number is placed)
function trialWrong(cell, d) {
  if (!meta || !meta.trial || meta.trial.fl !== "hard" || d === P.solution[cell]) return false;
  checked = true; // show it
  trialEnd("wrong");
  return true;
}
// The board ends: solved, timeout, giveup or wrong
function trialEnd(out) {
  if (!meta || !meta.trial || meta.trialOut) return;
  syncClock();
  clockAcc = elapsed();
  clockSince = null;
  meta.trialOut = out;
  solved = true; // the board is locked
  selected = -1;
  const rec = recordGame(out === "solved");
  saveCurrent();
  renderAll();
  if (!rec) return;
  startRoute(rec);
  setTimeout(() => trialResult(rec), out === "solved" ? 650 : 300);
}
// Called from recordGame instead of storing the game in the statistics
function trialRecord(rec) {
  const t = trialState(),
    tr0 = meta.trial,
    f = t[tr0.fl];
  let out = meta.trialOut || (rec.solved ? "solved" : "giveup");
  if (out === "solved" && rec.ms > tr0.lim * 1000) out = "timeout";
  const g = gradeFor(rec),
    aged = trialAged(f, +new Date(rec.end)),
    T0 = aged.T;
  // only in time is a win: a time out, a give-up and (hardcore) a wrong number are losses (3 Dec. 2026; before, a wrong
  // number left the level as it was)
  Object.assign(f, trialGlicko(aged, g, out === "solved" ? 1 : 0), { t: rec.end });
  f.n++;
  f.hist.push({ d: rec.end, g, T0, T1: f.T, rd: Math.round(f.rd), out, ms: rec.ms, lim: tr0.lim });
  t.fl = tr0.fl;
  rec.trial = tr0;
  rec.trialOut = out;
  rec.trialT = [T0, f.T];
  t.boards = t.boards.filter((b) => b.id !== rec.id).concat([rec]);
  trialSave(t);
}
function trialGiveUp() {
  confirmSheet({
    title: tr("Give up this board?"),
    text: tr("It counts as a time out: the next board is easier."),
    ok: tr("Give up"),
    cancel: tr("Keep trying"),
    onOk: () => trialEnd("giveup"),
  });
}
function trialHead(rec) {
  const [a, b] = rec.trialT.map(trialLv);
  return rec.trialOut === "solved"
    ? tr("Solved in time: level {a} → {b}", { a, b })
    : rec.trialOut === "timeout"
      ? tr("Time is up: level {a} → {b}", { a, b })
      : rec.trialOut === "giveup"
        ? tr("Given up: level {a} → {b}", { a, b })
        : tr("Wrong number: level {a} → {b}", { a, b });
}
function trialResult(rec) {
  const fl = rec.trial.fl,
    analysed = rec.moves && !rec.routePending;
  const facts = [
    trialName(fl),
    esc(BAND[gBand(rec)]) + " " + dec(gradeFor(rec)),
    rec.cols + "×" + rec.rows,
  ];
  const why = rec.trialOut === "solved" ? tr("The next board is harder.") : tr("The next board is easier.");
  openSheet(
    `<div class="solved v2 trialres"><div class="shead"><div class="smallstamp" aria-hidden="true">${rec.trialOut === "solved" ? "解" : "時"}</div>` +
      `<div><h2>${esc(trialHead(rec))}</h2><p class="sub">${facts.join(" · ")}</p></div></div>` +
      timeMeterHtml(Math.min(rec.ms, rec.trial.lim * 1000), { median: rec.trial.lim }, { label: tr("limit") }) +
      `<p class="sub campwhy">${esc(why)}</p>` +
      `<div id="takeaway">${analysed ? afterGameHtml(rec) : rec.routePending ? `<p class="sub mwait">${tr("Finding the moments worth a second look …")}</p>` : ""}</div>` +
      `<div class="actions sbtns"><button class="primary big" type="button" id="tNext">${tr("Next board")}</button></div>` +
      `<button class="routeline" type="button" id="routeLine">${routeLineHtml(rec)}</button>` +
      `<div class="actions row2"><button class="secondary" type="button" id="sFinal">${tr("See board")}</button><button class="secondary" type="button" id="tView">${tr("Timed trial")}</button><button class="secondary" type="button" id="sHome">${tr("Home")}</button></div></div>`,
    (b) => {
      if (analysed) bindAfterGame(b, rec);
      const on = (id, f) => {
        const x = b.querySelector("#" + id);
        if (x) x.onclick = f;
      };
      on("tNext", () => {
        closeSheet();
        trialStart(fl);
      });
      on("routeLine", () => {
        if (!rec.moves) return;
        closeSheet();
        setTimeout(() => showRoute(rec, () => trialResult(rec)), 280);
      });
      on("sFinal", () => showFinal(rec, () => trialResult(rec)));
      on("tView", () => {
        closeSheet();
        go("trial");
      });
      on("sHome", () => {
        closeSheet();
        go("home", { back: true });
      });
    },
  );
}

// ---------- On New game: the timed trial is a mode there (newgame.js); this is its panel: the flavour, your level and
// the rules, and the way to its record
function trialPanelHtml() {
  const t = trialState(),
    fl = t.fl,
    f = t[fl],
    lv = trialLevel(f);
  return (
    `<div class="seg" id="trialSeg">${TRIAL_FLAVOURS.map((k) => `<button type="button" data-f="${k}" aria-pressed="${k === fl}">${trialName(k)}</button>`).join("")}</div>` +
    trialRules(fl) +
    `<p class="trialnow">${f.n ? tr("Your level: {lv} after {n} boards.", { lv: trialLv(lv.T), n: f.n }) : tr("Your level starts at {lv}.", { lv: trialLv(lv.T) })}` +
    (f.n ? ` <button type="button" class="link" id="trialRec">${tr("Your boards")}</button>` : "") +
    `</p>`
  );
}
function bindTrialPanel(root) {
  root.querySelectorAll("#trialSeg button").forEach(
    (b) =>
      (b.onclick = () => {
        const s = trialState();
        s.fl = b.dataset.f;
        trialSave(s);
        renderNew();
      }),
  );
  const r = root.querySelector("#trialRec");
  if (r) r.onclick = () => go("trial");
}
// which board each level is played on, in words (nothing when there is only one)
function trialSizesText() {
  const steps = (GAME.trialSizes || []).filter(([, r, c]) => SIZES.some((s) => s.r === r && s.c === c));
  if (steps.length < 2) return "";
  return tr("Higher levels have larger boards: {list}.", {
    list: steps.map(([from, r, c], i) => (i === 0 ? tr("{size} below level {to}", { size: c + "×" + r, to: steps[1][0] }) : tr("{size} from level {from}", { size: c + "×" + r, from }))).join(", "),
  });
}
// the rules: a short line, the whole of them a tap away (tldr)
const trialRules = (fl) =>
  tldr(
    esc(tr("In time: harder. Out of time: easier.")),
    esc(
      (fl === "hard"
        ? tr("In time: the next board is harder. Out of time, given up or a wrong number: easier. The first wrong number ends the board. No pencil, no hints.")
        : tr("In time: the next board is harder. Out of time or given up: easier. No pencil, no hints.")) +
        " " +
        trialSizesText(),
    ),
    "about",
  );

// ---------- The trial's record: a screen of its own, opened from its panel on New game and from its result
function trialChart(hist) {
  const pts = hist.slice(-40);
  if (pts.length < 2) return "";
  const W = 340,
    H = 150,
    X0 = 34,
    R = 8,
    Tp = 10,
    B = 12;
  const w = (h) => (h.rd || 0) / TRIAL_PTS,
    mid = pts.map((h) => h.T1),
    up = pts.map((h) => h.T1 + w(h)),
    dn = pts.map((h) => h.T1 - w(h));
  const lo = Math.min(...dn),
    hi = Math.max(...up),
    pad = Math.max(0.1, (hi - lo) * 0.05),
    y0 = lo - pad,
    y1 = hi + pad;
  const x = (i) => X0 + (i * (W - X0 - R)) / Math.max(1, pts.length - 1),
    y = (v) => Tp + ((y1 - v) * (H - Tp - B)) / (y1 - y0);
  const ticks = [Math.min(...mid), Math.max(...mid)].filter((v, i, a) => a.indexOf(v) === i);
  let s = `<svg class="trialchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(tr("Level after each board"))}">`;
  s += `<polygon points="${up.map((v, i) => x(i) + "," + y(v)).concat(dn.map((v, i) => x(i) + "," + y(v)).reverse()).join(" ")}" fill="var(--you)" opacity="0.12"/>`;
  ticks.forEach((v) => (s += `<text x="${X0 - 6}" y="${y(v) + 4}" text-anchor="end" class="ax">${trialLv(v)}</text>`));
  s += `<polyline points="${mid.map((v, i) => x(i) + "," + y(v)).join(" ")}" fill="none" stroke="var(--you)" stroke-width="2" stroke-linejoin="round"/>`;
  const outName = { solved: tr("in time"), timeout: tr("time out"), giveup: tr("given up"), wrong: tr("wrong number") };
  // no markers on the line (28 Nov. 2026): each board is a strip of its own to tap for its details, and only the latest
  // board is marked, filled when solved in time and hollow when not
  const step = (W - X0 - R) / Math.max(1, pts.length - 1);
  pts.forEach((h, i) => {
    const tip = new Date(h.d).toLocaleDateString(LOCALE, { day: "numeric", month: "short" }) + " · " + dec(h.g) + " · " + outName[h.out] + " · " + fmt(Math.min(h.ms, h.lim * 1000)) + " / " + fmt(h.lim * 1000) + " · " + tr("level {i}", { i: trialLv(mid[i]) }) + (h.rd ? " (" + trialLv(dn[i]) + "–" + trialLv(up[i]) + ")" : "");
    s += `<rect x="${(x(i) - step / 2).toFixed(1)}" y="${Tp}" width="${step.toFixed(1)}" height="${H - Tp - B}" fill="transparent" data-tip="${esc(tip)}"/>`;
  });
  const k = pts.length - 1;
  s += `<circle cx="${x(k)}" cy="${y(mid[k])}" r="4.5" fill="${pts[k].out === "solved" ? "var(--you)" : "var(--paper)"}" stroke="var(--you)" stroke-width="2" pointer-events="none"/>`;
  return s + "</svg>";
}
function renderTrial() {
  const t = trialState(),
    fl = t.fl,
    f = t[fl],
    lv = trialLevel(f);
  const outName = { solved: tr("in time"), timeout: tr("time out"), giveup: tr("given up"), wrong: tr("wrong number") };
  const recent = f.hist
    .slice(-8)
    .reverse()
    .map(
      (h) =>
        `<tr><td>${new Date(h.d).toLocaleDateString(LOCALE, { day: "numeric", month: "short" })}</td><td>${dec(h.g)}</td><td>${esc(outName[h.out])}</td>` +
        `<td style="text-align:right">${fmt(Math.min(h.ms, h.lim * 1000))} / ${fmt(h.lim * 1000)}</td><td style="text-align:right">${trialLv(h.T1)}</td></tr>`,
    )
    .join("");
  $("trialBody").innerHTML =
    `<div class="seg" id="trialSeg">${TRIAL_FLAVOURS.map((k) => `<button type="button" data-f="${k}" aria-pressed="${k === fl}">${trialName(k)}</button>`).join("")}</div>` +
    trialRules(fl) +
    `<div class="kpis"><div class="kpi"><b>${trialLv(lv.T)}</b><span>${tr("Level")}</span></div><div class="kpi"><b>${f.n}</b><span>${tr("Boards")}</span></div></div>` +
    trialChart(f.hist) +
    (recent ? `<table class="data trialtab"><tr><th>${tr("Date")}</th><th>${tr("Grade")}</th><th>${tr("Result")}</th><th style="text-align:right">${tr("Time")}</th><th style="text-align:right">${tr("Level")}</th></tr>${recent}</table>` : "");
  $("trialBody")
    .querySelectorAll("#trialSeg button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          const s = trialState();
          s.fl = b.dataset.f;
          trialSave(s);
          renderTrial();
        }),
    );
}
