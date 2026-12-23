// The statistics model in the app (statmodel.js; every number is explained in tools/stats/README.md): the record kept on
// this device, the seal after a game, and the statistics built on them: the three indices, Skill, Focus, the games and
// the Debug view of how the model fits your games.

// ---------- The record
// Built from your games, oldest first, and updated after each game's route analysis. Kept between visits and rebuilt
// from the games when the model, its numbers, its reference or the grade's weights change (statmodel.js smFingerprint), after an import or a
// reset, and after the games are regraded (main.js: it waits for the regrade, which gives them their new grades and steps).
// A game's seal is stored in the game (g.seal), so it survives the archive, which drops the moves.
const statFP = () => smFingerprint();
const ST = { R: undefined, busy: false, wait: [], redraw: false, again: false, draws: null };
const byEnd = (a, b) => (a.end < b.end ? -1 : a.end > b.end ? 1 : 0);
function statRec() {
  if (ST.R === undefined) {
    const s = store.get("statrec", null);
    ST.R = s && s.fp === statFP() && s.R ? s.R : null;
  }
  if (!ST.R) statBuild();
  return ST.R;
}
const statKeep = () => store.set("statrec", { fp: statFP(), R: ST.R });
function statReset() {
  store.del("statrec");
  ST.R = null;
  statBuild();
}
// fn runs when the record is ready: now, or once the rebuild has finished
function statWhen(fn) {
  if (statRec()) fn();
  else ST.wait.push(fn);
}
// One game into the record; its seal into the game. A game whose data is missing (neither moves nor a step log) gets
// the new seal too, Focus only: its older one, from another model or a Skill at its start, is not kept (16 Dec. 2026).
// band: Skill's band in the seal too (statmodel.js smBandAt: each new game, and in a rebuild the last of each day or week)
function statFeed(R, g, band = true) {
  let s = null;
  try {
    s = statAddGame(R, g, band);
  } catch (e) {
    statFail(R, e);
    return g.seal || null;
  }
  if (s && s.focus == null && s.perf == null && s.expected == null) s = null;
  if (s) g.seal = s;
  else delete g.seal;
  return s;
}
// A game or a question the model could not answer (an error in it): counted in the record and shown on Debug (before
// 17 Dec. 2026 the game kept its old seal without a word)
function statFail(R, e) {
  if (!R) return;
  R.err = R.err || { n: 0, last: "" };
  R.err.n++;
  R.err.last = String((e && e.message) || e).slice(0, 120);
}
// The rebuild runs in short slices, so the app stays responsive (about 13 ms a game on a laptop, more on a phone)
function statBuild() {
  if (ST.busy || REGRADING) return; // after the regrade, statAfterRegrade builds it
  ST.busy = true;
  const R = statRecNew();
  const ready = (g) => g.end && !g.routePending; // one being analysed comes when it is done (statOnGame)
  let list = games.filter(ready).sort(byEnd),
    i = 0,
    late = false; // games that ended while the build ran: each gets its band
  const step = () => {
    const t0 = Date.now();
    while (i < list.length && Date.now() - t0 < 30) {
      statFeed(R, list[i], late || smBandAt(list, i));
      i++;
    }
    if (i < list.length) return setTimeout(step, 0);
    const more = games.filter((g) => ready(g) && Date.parse(g.end) / 1000 > R.lastEnd).sort(byEnd); // ended meanwhile
    if (more.length) {
      list = more;
      i = 0;
      late = true;
      return setTimeout(step, 0);
    }
    ST.busy = false;
    if (ST.again) {
      // the games were regraded while this build read them: read them again
      ST.again = false;
      return statBuild();
    }
    ST.R = R;
    statKeep();
    saveGames();
    if (view === "home") renderHome(); // what to practise is read from it
    ST.wait.splice(0).forEach((f) => {
      try {
        f();
      } catch (e) {}
    });
  };
  setTimeout(step, 0);
}
// The games have new grades (main.js regradeOld): a record read before has the old ones
function statAfterRegrade() {
  if (ST.busy) return void (ST.again = true);
  if (ST.R === undefined && !ST.wait.length) return; // nothing read yet: the first look reads them as they are now
  store.del("statrec");
  ST.R = null;
  statBuild();
}
// After a game's route analysis (analysis.js): the game into the record, then done(seal) The forecast's draws stay in memory
// for this game (ST.draws), so its solved page can draw your normal's real shape. The games are saved once, after the solved
// page is drawn (saveGamesSoon; 9 Dec. 2026).
function statOnGame(g, done, late) {
  statWhen(() => {
    if (Date.parse(g.end) / 1000 > ST.R.lastEnd) {
      statFeed(ST.R, g);
      if (SM_DRAWS) ST.draws = { id: g.id, d: SM_DRAWS };
      statKeep();
      saveGamesSoon();
    } else if (late) {
      // an earlier game, analysed only now: the record is read again with it
      statAfterRegrade();
      return void (done && statWhen(() => done(g.seal || null)));
    }
    if (done) done(g.seal || null);
  });
}
// The statistics redraw once a rebuild has finished
function statRedrawLater() {
  if (ST.redraw) return;
  ST.redraw = true;
  ST.wait.push(() => {
    ST.redraw = false;
    if (view === "stats") renderStats();
  });
}

// ---------- Small helpers
const gr1 = (x) => (x == null || !isFinite(x) ? "–" : dec(x, 1)); // a grade, one decimal
const pc0 = (x) => (x == null || !isFinite(x) ? "–" : x > 999 ? "999+" : String(Math.round(x))); // Focus, whole %
const d1 = (x, d = 1) => dec(Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : x, d); // no "−0.0"
const sgn1 = (x) => (Math.abs(x) < 0.05 ? dec(0, 1) : (x > 0 ? "+" : "−") + dec(Math.abs(x), 1)); // ± grades
// a legend's item: never broken across lines
const lgi = (sw, t) => `<span class="lgi">${sw} ${t}</span>`;
const sic = (k) => `<svg class="i sic" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const SIC = { perf: "bolt", skill: "brain", focus: "target" };
const dShort = (s) => new Date(s).toLocaleDateString(LOCALE, { day: "numeric", month: "short" });
const hasPerf = (g) => !!(g.seal && g.seal.perf != null);
const hasFocus = (g) => !!(g.seal && g.seal.focus != null);
// the games of the scope in view (withScope) that have a seal, oldest first
const sealedGames = () => ownGames().filter((g) => g.seal && (g.seal.focus != null || g.seal.perf != null));
const showsSkill = () => smFitted() && !microNow();
// The median of a group and its 90 % band, on the log scale (Focus) or plain (grades)
function medBand(a, log) {
  const v = log ? a.map(Math.log) : a,
    m = smMedian(v),
    n = v.length;
  if (n < 2) return { m: log ? Math.exp(m) : m, lo: null, hi: null, n };
  const mu = v.reduce((x, y) => x + y, 0) / n,
    sd = Math.sqrt(v.reduce((x, y) => x + (y - mu) ** 2, 0) / (n - 1)),
    se = (1.2533 * sd) / Math.sqrt(n);
  const f = (x) => (log ? Math.exp(x) : x);
  return { m: f(m), lo: f(m - 1.645 * se), hi: f(m + 1.645 * se), n };
}
// The session number of each game (the 1st, 2nd … game of its session), from the seals' session starts
function sessionIndex(list) {
  const out = {};
  let prev = null,
    k = 0;
  list.forEach((g) => {
    const s = g.seal ? g.seal.sess : null;
    k = s != null && s === prev ? k + 1 : 1;
    prev = s;
    out[g.id] = k;
  });
  return out;
}

// ---------- The seal (the solved page; the square hanko of the 解 stamp)
// o.plain: a picture, not a button (on the home screen's daily card, which is a button itself)
function sealHtml(s, o = {}) {
  if (!s || (s.focus == null && s.perf == null)) return `<div class="smallstamp" aria-hidden="true">解</div>`;
  const label = [
    s.perf != null ? tr("Performance {v}", { v: gr1(s.perf) }) : "",
    s.skill != null ? tr("Skill {v}", { v: gr1(s.skill) }) : "",
    s.focus != null ? tr("Focus {v} %", { v: pc0(s.focus) }) : "",
  ]
    .filter(Boolean)
    .join(", ");
  const inner =
    s.perf != null
      ? `<span class="sp">${sic(SIC.perf)}<b>${gr1(s.perf)}</b></span><span class="sl"></span>` +
        `<span class="sr"><span>${sic(SIC.skill)}${gr1(s.skill)}</span><i></i><span>${sic(SIC.focus)}${pc0(s.focus)}</span></span>`
      : `<span class="sp">${sic(SIC.focus)}<b>${pc0(s.focus)}</b></span>`;
  if (o.plain) return `<span class="seal plain${s.perf != null ? "" : " one"}" role="img" aria-label="${esc(label)}">${inner}</span>`;
  return `<button type="button" class="seal${s.perf != null ? "" : " one"}"${o.id ? ` id="${o.id}"` : ""} aria-label="${esc(label)}">${inner}</button>`;
}
const bandTxt = (lo, hi, f) => (lo == null || hi == null ? "" : f(lo) + "–" + f(hi));
// A tap on the seal: the names and the bands
function sealSheet(g, back) {
  const s = g.seal;
  if (!s) return;
  const row = (k, name, v, band, what) =>
    `<div class="sealrow">${sic(SIC[k])}<div><b>${name} ${v}</b>${band ? ` <small>${band}</small>` : ""}<br><span class="sub">${what}</span></div></div>`;
  let html = "";
  if (s.perf != null) html += row("perf", tr("Performance"), gr1(s.perf), bandTxt(s.perfLo, s.perfHi, gr1), tr("This game, on the grade scale."));
  if (s.skill != null) html += row("skill", tr("Skill"), gr1(s.skill), bandTxt(s.skillLo, s.skillHi, gr1), tr("The grades you are comfortable up to, and how fast you find the hard steps."));
  const sg = improvisedHtml(g) || (s.skill != null ? esc(sealStruggle(g)) : "");
  if (sg) html += `<p class="sub">${sg}</p>`;
  if (s.focus != null) html += row("focus", tr("Focus"), pc0(s.focus), bandTxt(s.focusLo, s.focusHi, pc0), tr("Your attention on the easy numbers. 100 is your usual."));
  // the way back is the main button: the seal is a closer look from the solved page (or the game's sheet)
  html += `<div class="actions row2"><button class="secondary" type="button" id="sealStats">${tr("Statistics")}</button><button class="primary" type="button" id="sealBack">${tr("Back")}</button></div>`;
  openSheet(html, (b) => {
    b.querySelector("#sealBack").onclick = () => (back ? back() : closeSheet());
    b.querySelector("#sealStats").onclick = () => {
      closeSheet();
      ui.statsTab = s.perf != null ? "skill" : "fokus";
      saveUi();
      setTimeout(() => go("stats"), 280);
    };
  });
}
// An improvised game in one line (statmodel.js smImprovised), with what it is left out of, on the solved page and in the
// game's mark; "" for any other game
function improvisedHtml(g) {
  if (!smImprovised(g)) return "";
  const out = isMicro(g) ? "" : smFitted() ? tr("The game does not count in your Skill, Focus or techniques.") : tr("The game does not count in your Focus or techniques.");
  return `<b>${tr("Improvised")}</b> ${esc(tr("You tried your way forward."))} ${esc(out)}`;
}
// The game's struggle in one line (skill.js smGameStruggle, against your usual hard step as it is now), or "" for a game
// without a hard step
function sealStruggle(g) {
  try {
    const R = !isMicro(g) && smFitted() ? statRec() : null,
      v = R && g.end ? smGameStruggle(R, Date.parse(g.end) / 1000) : null;
    if (!v) return "";
    if (!v.struggle) return tr("No struggle: no search was long, even for a hard step.");
    if (v.help) return tr("A struggle: help in this game.");
    if (v.miss) return tr("A struggle: help with {tech}.", { tech: TT.lower(v.N) });
    return tr("A struggle: {tech} took {t} (your usual hard step {u}).", { tech: TT.lower(v.N), t: fmtS(v.t), u: fmtS(v.usual) });
  } catch (e) {
    return "";
  }
}
// ---------- The one expected time (package 2, 2 Dec. 2026): the statistics model's, read by place in your own spread,
// never as a share of it. After a game, the seal's (priced on your route as you played it); before a game, the same
// model's forecast from the puzzle's own route, for what needs one at once (the campaign's and training's bars, the mode
// that has no route analysis). Where the model has none (Sudoku until it has its own reference, 4×4, a new player), the
// old curve (calib.js) through the same functions. Each gives { median, lo, hi } in seconds (lo, hi: 8 in 10 of your
// games land between) and a time's place: the share of your normal that is slower.
// Your normal is yours: it is told once there are SM.FOCUS_MIN games of yours before this one (4×4 for itself), as Focus
// waits. Until then no time is judged, in the campaign neither
function normalKnown(g) {
  let n = 0;
  for (const x of games) if (x.end < g.end && x.id !== g.id && isMicro(x) === isMicro(g) && ++n >= SM.FOCUS_MIN) return true;
  return false;
}
function expectedAfter(g) {
  if (!normalKnown(g)) return null;
  const s = g.seal;
  if (s && s.expected) return { median: s.expected, lo: s.expLo, hi: s.expHi, place: s.place };
  const ex = curveExpected(g.lv, g.rows * g.cols);
  return ex ? Object.assign(ex, { place: g.solved ? curvePlace(ex, g.ms / 1000) : null }) : null;
}
// The forecast from the puzzle's route (its step codes: level × 100 + places). The solver's route sometimes takes a
// harder step than players need, so it is scaled by how your latest 30 games came out against it (median).
function statPre(R, lv, rows, cols, grade) {
  const cells = rows * cols,
    n = lv.length,
    steps = lv.map((x, k) => {
      const L = Math.floor(x / 100),
        ref = smRef(L, x % 100, k / n, cells, 2, grade);
      return { i: k, N: L, U: L, refN: ref, refU: ref };
    });
  return smExpected(R, { size: cols + "x" + rows, grade, steps });
}
let PRE_Q = null;
function expectedBefore(lv, rows, cols, grade) {
  if (!lv || !lv.length) return null;
  const R = ST.R || (ST.R === undefined ? statRec() : null);
  if (R && smFitted() && rows * cols >= SM.MIN_CELLS)
    try {
      if (!PRE_Q || PRE_Q.n !== R.n) {
        const r = games
          .filter((g) => hasPerf(g) && g.solved && !g.hints && g.lv && g.lv.length)
          .slice(-30)
          .map((g) => g.ms / 1000 / statPre(R, g.lv, g.rows, g.cols, gradeFor(g)).median)
          .filter((x) => isFinite(x) && x > 0);
        PRE_Q = { n: R.n, q: r.length >= 8 ? Math.max(0.6, Math.min(1.4, smMedian(r))) : 1 };
      }
      const ex = statPre(R, lv, rows, cols, grade),
        q = PRE_Q.q,
        draws = ex.draws.map((x) => x * q);
      return { median: ex.median * q, lo: ex.lo * q, hi: ex.hi * q, place: (sec) => smPlace(draws, sec) };
    } catch (e) {}
  const ex = curveExpected(lv, rows * cols);
  return ex ? Object.assign(ex, { place: (sec) => curvePlace(ex, sec) }) : null;
}
// A place in words, always the same way round: "Faster than 70 % of your normal", "Faster than 8 % of your normal"
function placeText(p) {
  if (p == null || !isFinite(p)) return "";
  return tr("Faster than {n} % of your normal.", { n: Math.round(100 * p) });
}
// Your normal as its real shape (9 Dec. 2026; on 7 Dec. a smooth shape through three numbers, which put the thick part
// in the middle and cut the slow tail short): the forecast's own draws for the game just played (ST.draws, statmodel.js
// smExpected), smoothed on the log scale and drawn on the bar's time axis. Thick where most of them fall, usually on
// the fast side of the middle; the long thin tail is the games where you would miss a technique. Only the solved page
// has the draws; everywhere else the time is told in words (timeMeterHtml).
function realShape(draws, at, H, to) {
  const lx = draws.map((x) => Math.log(Math.max(1, x))).sort((a, b) => a - b),
    n = lx.length,
    mu = lx.reduce((a, b) => a + b, 0) / n,
    sd = Math.sqrt(lx.reduce((a, b) => a + (b - mu) ** 2, 0) / Math.max(1, n - 1)),
    iqr = lx[Math.floor(0.75 * (n - 1))] - lx[Math.floor(0.25 * (n - 1))],
    h = Math.max(0.03, 0.9 * Math.min(sd, iqr > 0 ? iqr / 1.34 : sd) * Math.pow(n, -0.2)), // Silverman's rule
    from = Math.max(1, Math.exp(lx[0] - 2.5 * h)),
    pts = [];
  for (let k = 0; k <= 90; k++) {
    const x = from + ((to - from) * k) / 90,
      l = Math.log(x);
    let d = 0;
    for (const v of lx) {
      const z = (l - v) / h;
      if (z * z < 40) d += Math.exp(-0.5 * z * z);
    }
    pts.push([at(x), d / x]); // a density per second, so the axis is the time itself
  }
  const top = Math.max(...pts.map((p) => p[1])) || 1,
    up = pts.map(([px, d]) => `${px.toFixed(2)},${(H / 2 - ((H / 2 - 1) * d) / top).toFixed(2)}`),
    dn = pts.map(([px, d]) => `${px.toFixed(2)},${(H / 2 + ((H / 2 - 1) * d) / top).toFixed(2)}`).reverse();
  return `<polygon points="${up.concat(dn).join(" ")}" fill="var(--ink)" opacity="0.2"/>`;
}
// After a game: your time against your normal in one quiet line: the time, a thin bar with your normal's band and a tick
// at its middle, and the place in words under it. A timed trial passes its limit instead (no band, the tick is the limit).
function timeMeterHtml(ms, ex, o = {}) {
  const t = ms / 1000,
    ref = ex.median,
    max = Math.max(t, ex.hi || ref, ref) * 1.12,
    at = (x) => Math.min(100, (100 * x) / max);
  const tick = at(ref),
    label = o.label || tr("your normal"),
    // the label under the tick stays inside the bar: right-aligned to the tick when it sits far right
    align = tick > 62 ? "translateX(-100%)" : tick < 38 ? "none" : "translateX(-50%)";
  const place = o.label ? "" : placeText(ex.place != null && typeof ex.place !== "function" ? ex.place : ex.place ? ex.place(t) : null);
  const tip = fmt(ms) + " · " + label + " " + estFmt(ref) + (place ? " · " + place : "");
  // the solved page (o.shape): your normal as its real shape (the forecast's draws), your time as a mark on it, the
  // expected time named under its tick
  if (o.shape && ex.draws && ex.draws.length >= 20) {
    const d = ex.draws,
      far = d[Math.floor(0.98 * (d.length - 1))], // the axis ends at the slowest 1 in 50: the tail runs on past the edge
      max2 = Math.max(t, far) * 1.06,
      at2 = (x) => Math.min(100, (100 * x) / max2),
      tick2 = at2(ref),
      align2 = tick2 > 62 ? "translateX(-100%)" : tick2 < 38 ? "none" : "translateX(-50%)",
      H = 22;
    return (
      `<div class="tmeter shape" role="img" aria-label="${esc(tip)}" data-tip="${esc(tip)}">` +
      `<b class="tm-t">${fmt(ms)}</b>` +
      `<span class="tm-bar"><svg class="tm-svg" viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true">` +
      // the time axis, from zero: the shape alone looked as if the scale began at your fastest (14 Dec. 2026)
      `<line x1="0" x2="100" y1="${H / 2}" y2="${H / 2}" stroke="var(--mute)" stroke-width="1" vector-effect="non-scaling-stroke" opacity="0.6"/>` +
      `<line x1="0" x2="0" y1="${H / 2 - 4}" y2="${H / 2 + 4}" stroke="var(--mute)" stroke-width="1.5" vector-effect="non-scaling-stroke"/>` +
      realShape(d, at2, H, max2) +
      `<line x1="${tick2.toFixed(2)}" x2="${tick2.toFixed(2)}" y1="3" y2="${H - 3}" stroke="var(--ink)" stroke-width="1.2" vector-effect="non-scaling-stroke" opacity="0.65"/>` +
      `<line x1="${at2(t).toFixed(2)}" x2="${at2(t).toFixed(2)}" y1="0" y2="${H}" stroke="var(--you)" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>` +
      `<span class="tm-lab tm-zero">0</span>` +
      `<span class="tm-lab" style="left:${tick2.toFixed(1)}%;transform:${align2}">${esc(tr("expected"))} ${estFmt(ref)}</span></span></div>` +
      (place ? `<p class="tm-place">${esc(place)}</p>` : "")
    );
  }
  // elsewhere (the campaign, training, a game opened later): the time in words, with the expected time and the range
  // 8 in 10 of your normal fall in
  if (!o.label)
    return (
      `<div class="tmeter words" role="img" aria-label="${esc(tip)}">` +
      `<b class="tm-t">${fmt(ms)}</b>` +
      `<p class="tm-words">${esc(tr("Expected {t}.", { t: estFmt(ref) }))}` +
      (ex.lo && ex.hi ? " " + esc(tr("Your normal: 8 in 10 between {a} and {b}.", { a: estFmt(ex.lo), b: estFmt(ex.hi) })) : "") +
      (place ? "<br>" + esc(place) : "") +
      `</p></div>`
    );
  // the timed trial: the time against its limit (a bar; there is no spread to show)
  return (
    `<div class="tmeter" role="img" aria-label="${esc(tip)}" data-tip="${esc(tip)}">` +
    `<b class="tm-t">${fmt(ms)}</b>` +
    `<span class="tm-bar"><span class="tm-track"><span class="tm-fill" style="width:${at(t).toFixed(1)}%"></span>` +
    `<span class="tm-ref" style="left:${tick.toFixed(1)}%"></span></span>` +
    `<span class="tm-lab" style="left:${tick.toFixed(1)}%;transform:${align}">${esc(label)} ${estFmt(ref)}</span></span></div>` +
    (place ? `<p class="tm-place">${esc(place)}</p>` : "")
  );
}
// The time under the title: at once the time alone; once the seal has come, against your normal: its real shape while
// the forecast's draws are in memory (the game just played), otherwise in words
function sealMeterHtml(g) {
  let ex = g.seal && g.solved ? expectedAfter(g) : null;
  if (ex && ST.draws && ST.draws.id === g.id) ex = Object.assign({}, ex, { draws: ST.draws.d });
  const wait = g.solved && !normalKnown(g) ? `<p class="tm-place">${tr("Your normal shows after {n} games.", { n: SM.FOCUS_MIN })}</p>` : "";
  return ex ? timeMeterHtml(g.ms, ex, { shape: true }) : `<div class="tmeter"><b class="tm-t">${fmt(g.ms)}</b>${wait}</div>`;
}
// Below its band two games in a row in a session: time for a break
function focusNoteHtml(g) {
  const s = g.seal;
  if (!s || s.focus == null || s.focusHi == null || s.focusHi >= 100) return "";
  const all = games.filter(hasFocus),
    k = all.findIndex((x) => x.id === g.id),
    prev = k > 0 ? all[k - 1] : null;
  if (!(prev && prev.seal.sess === s.sess && prev.seal.focusHi != null && prev.seal.focusHi < 100)) return "";
  return `<p class="insight warn" style="text-align:left">${tr("Low Focus two games in a row. Time for a break.")}</p>`;
}
// The solved page fills in when the analysis is done (play.js showSolved, analysis.js startRoute)

// ---------- Charts
const CW = 320;
// A game's dot by its aid (7 Dec. 2026; its shape is in grade.js AIDS): no aid a disc, colours a diamond, pencil a
// square, Autopencil a star, Suppose a triangle; with a hint the same shape hollow. So games with the same aid can be
// compared in every chart. The shapes differ by outline, not by corners: at about 9 px on a phone a hexagon (Autopencil's
// until 18 Dec.) was a disc.
function aidDot(cx, cy, g, fill, r = 4, edge = "var(--cell)") {
  return aidShape(cx, cy, aidTools(g), !!(g.hints || g.revealed), fill, r, edge);
}
function aidShape(cx, cy, a, hint, fill, r = 4, edge = "var(--cell)") {
  const f = hint ? "var(--cell)" : fill,
    st = hint ? fill : edge,
    w = hint ? 1.8 : 1.5,
    p = (d) => `<path d="${d}" fill="${f}" stroke="${st}" stroke-width="${w}" stroke-linejoin="round"/>`,
    dot = AIDS[a].dot;
  cx = +cx;
  cy = +cy;
  if (dot === "diamond") {
    const k = r * 1.3;
    return p(`M${cx} ${(cy - k).toFixed(1)}L${(cx + k).toFixed(1)} ${cy}L${cx} ${(cy + k).toFixed(1)}L${(cx - k).toFixed(1)} ${cy}Z`);
  }
  if (dot === "square") {
    const k = r * 0.92;
    return `<rect x="${(cx - k).toFixed(1)}" y="${(cy - k).toFixed(1)}" width="${(2 * k).toFixed(1)}" height="${(2 * k).toFixed(1)}" rx="1" fill="${f}" stroke="${st}" stroke-width="${w}"/>`;
  }
  if (dot === "star") {
    const pt = (i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5,
        k = r * (i % 2 ? 0.68 : 1.5);
      return `${(cx + k * Math.cos(a)).toFixed(1)} ${(cy + k * Math.sin(a)).toFixed(1)}`;
    };
    return p(`M${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(pt).join("L")}Z`);
  }
  if (dot === "triangle") {
    const k = r * 1.25;
    return p(`M${cx} ${(cy - k).toFixed(1)}L${(cx + k * 0.95).toFixed(1)} ${(cy + k * 0.72).toFixed(1)}L${(cx - k * 0.95).toFixed(1)} ${(cy + k * 0.72).toFixed(1)}Z`);
  }
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}" stroke="${st}" stroke-width="${w}"/>`;
}
// The legend for the aids in a list of games (nothing when all were played without one)
function aidLegend(list, col = "var(--ink)") {
  const has = new Set(list.map(aidTools)),
    hint = list.some((g) => g.hints || g.revealed);
  if (!hint && (has.size === 0 || (has.size === 1 && has.has(AID.NONE)))) return "";
  const item = (a, label, h) => `<span><svg viewBox="-7 -7 14 14" width="13" height="13" aria-hidden="true">${aidShape(0, 0, a, h, col, 4.2)}</svg> ${esc(label)}</span>`;
  return (
    AIDS.map((x, a) => a)
      .filter((a) => has.has(a))
      .map((a) => item(a, aidName(a)))
      .join("") + (hint ? item(AID.NONE, tr("with hints (hollow)"), true) : "")
  );
}
function yTicks(lo, hi, max = 5) {
  const span = hi - lo,
    step = span > 6 ? 2 : span > 2.5 ? 1 : 0.5,
    out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Math.round(v * 10) / 10);
  return out.length > max ? out.filter((_, i) => i % 2 === 0) : out;
}
// The lines across a chart at its ticks, each with its number: from x0 to the right edge less r; y: a value's height
const yLines = (ticks, y, x0, r, size, say = (v) => dec(v, v % 1 ? 1 : 0)) =>
  ticks
    .map((v) => `<line x1="${x0}" x2="${CW - r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--grid)"/><text x="${x0 - 6}" y="${y(v) + 4}" font-size="${size}" text-anchor="end" fill="var(--mute)">${say(v)}</text>`)
    .join("");
// The games of the Skill chart, put together by date: a day each, a week each from 45 days, a month each from 11 months
// (with games on fewer than 3 days: each game on its own). t: the last game's end; skill and its band: as they were
// then; perf: the middle game's Performance
function skillSpans(list) {
  const at = (g) => Date.parse(g.end),
    days = (Date.now() - at(list[0])) / 864e5,
    month = (t) => new Date(t).getFullYear() * 12 + new Date(t).getMonth();
  let unit = days <= 45 ? "day" : days <= 335 ? "week" : "month";
  if (new Set(list.map((g) => smDay(at(g)))).size < 3) unit = "game";
  const key = { game: null, day: smDay, week: smWeek, month }[unit],
    out = [];
  list.forEach((g, i) => {
    const k = key ? key(at(g)) : i;
    if (!out.length || out[out.length - 1].k !== k) out.push({ k, games: [] });
    out[out.length - 1].games.push(g);
  });
  for (const b of out) {
    const last = b.games[b.games.length - 1],
      sure = b.games.filter((g) => g.seal.skillLo != null && g.seal.skillHi != null).pop();
    b.t = at(last);
    b.skill = last.seal.skill;
    b.band = sure ? [sure.seal.skillLo, sure.seal.skillHi] : null;
    b.perf = smMedian(b.games.map((g) => g.seal.perf));
  }
  return { unit, spans: out };
}
// Skill over time (14 Dec. 2026: the axis is the date): a line with its band as a ribbon (how sure Skill was), and a dot per
// day, week or month: the middle game's Performance (orange: below the band then, weaker than your level)
function skillChart(list, now) {
  const H = 170,
    X0 = 26,
    R = 30,
    T = 10,
    B = 20;
  const { unit, spans } = skillSpans(list),
    t0 = spans[0].t,
    t1 = Math.max(Date.now(), spans[spans.length - 1].t + 1);
  const vals = spans
    .flatMap((b) => [b.perf, b.skill].concat(b.band || []))
    .concat(now ? [now.grade, now.lo, now.hi] : [])
    .filter((v) => v != null && isFinite(v));
  const lo = Math.floor(Math.min(...vals) - 0.2),
    hi = Math.ceil(Math.max(...vals) + 0.2);
  const x = (t) => X0 + ((t - t0) / (t1 - t0)) * (CW - X0 - R),
    y = (v) => T + (H - T - B) * (1 - (v - lo) / Math.max(0.5, hi - lo));
  // the bands, joined straight between the dates that have one
  const known = spans.filter((b) => b.band).map((b) => [b.t, b.band[0], b.band[1]]);
  if (now && now.lo != null) known.push([t1, now.lo, now.hi]);
  const half0 = now && now.lo != null ? (now.hi - now.lo) / 2 : 0.5,
    floorAt = (b) => {
      if (b.band) return b.band[0];
      const k = known.findIndex((q) => q[0] > b.t);
      if (k < 1) return b.skill - half0; // before the first band: the current band's width around that Skill
      const p = known[k - 1],
        q = known[k];
      return p[1] + ((q[1] - p[1]) * (b.t - p[0])) / (q[0] - p[0]);
    };
  const line = spans.map((b) => [x(b.t), b.skill]).concat(now ? [[x(t1), now.grade]] : []);
  let s = `<svg class="trend" viewBox="0 0 ${CW} ${H}" role="img" aria-label="${esc(tr("Skill and Performance over time"))}">`;
  s += yLines(yTicks(lo, hi), y, X0, R, 10);
  if (known.length >= 2) {
    const top = known.map((q) => `${x(q[0])},${y(q[2])}`),
      bot = known.map((q) => `${x(q[0])},${y(q[1])}`).reverse();
    s += `<polygon points="${top.concat(bot).join(" ")}" fill="var(--you)" opacity="0.13"/>`;
  } else if (now && now.lo != null)
    s += `<line x1="${x(t1)}" x2="${x(t1)}" y1="${y(now.lo)}" y2="${y(now.hi)}" stroke="var(--you)" stroke-width="8" stroke-linecap="round" opacity="0.2"/>`;
  s += `<polyline points="${line.map((p) => p[0] + "," + y(p[1])).join(" ")}" fill="none" stroke="var(--you)" stroke-width="2" stroke-linejoin="round"/>`;
  for (const b of spans) {
    const n = b.games.length,
      from = dShort(b.games[0].end),
      to = dShort(b.t),
      tip =
        (from === to ? from : from + " – " + to) +
        ` · ${n === 1 ? tr("1 game") : tr("{n} games", { n })}: ` +
        tr("Performance {p}, Skill {s}", { p: gr1(b.perf), s: gr1(b.skill) });
    s +=
      `<circle cx="${x(b.t)}" cy="${y(b.perf)}" r="3.2" fill="${b.perf < floorAt(b) ? "var(--warn)" : "var(--ink)"}" stroke="var(--cell)" stroke-width="1.2"/>` +
      `<circle cx="${x(b.t)}" cy="${y(b.perf)}" r="9" fill="transparent" data-tip="${esc(tip)}"/>`;
  }
  const last = line[line.length - 1];
  s += `<text x="${last[0] + 6}" y="${y(last[1]) + 4}" font-size="11" font-weight="700" fill="var(--ink)">${gr1(last[1])}</text>`;
  const mid = (t0 + t1) / 2;
  s += `<text x="${X0}" y="${H - 4}" font-size="10" fill="var(--mute)">${dShort(t0)}</text>`;
  if (t1 - t0 > 6 * 864e5) s += `<text x="${x(mid)}" y="${H - 4}" font-size="10" text-anchor="middle" fill="var(--mute)">${dShort(mid)}</text>`;
  s += `<text x="${CW - R}" y="${H - 4}" font-size="10" text-anchor="end" fill="var(--mute)">${tr("now")}</text></svg>`;
  const dot = { game: tr("a game's Performance"), day: tr("a day's middle Performance"), week: tr("a week's middle Performance"), month: tr("a month's middle Performance") }[unit];
  s +=
    `<div class="legendrow lg2">` +
    lgi(`<i style="background:var(--you);height:3px;border-radius:2px"></i>`, tr("Skill")) +
    lgi(`<i style="background:var(--you);opacity:.2"></i>`, tr("how sure")) +
    lgi(`<i style="background:var(--ink);border-radius:50%"></i>`, dot) +
    lgi(`<i style="background:var(--warn);border-radius:50%"></i>`, tr("below its range")) +
    `</div>`;
  return s;
}
// Focus per game around 100 with its band; sessions on alternating shades
function focusChart(list) {
  const H = 160,
    X0 = 30,
    R = 8,
    T = 8,
    B = 20;
  const pts = list.map((g) => g.seal);
  const lo = Math.max(20, Math.min(70, ...pts.map((s) => s.focusLo || s.focus)) * 0.95),
    hi = Math.min(400, Math.max(140, ...pts.map((s) => s.focusHi || s.focus)) * 1.05);
  const n = pts.length,
    w = (CW - X0 - R) / Math.max(1, n),
    x = (i) => X0 + w * (i + 0.5),
    y = (v) => T + (H - T - B) * (1 - (Math.log(Math.max(lo, Math.min(hi, v))) - Math.log(lo)) / (Math.log(hi) - Math.log(lo)));
  let s = `<svg class="trend" viewBox="0 0 ${CW} ${H}" role="img" aria-label="${esc(tr("Focus per game"))}">`;
  // sessions
  let k = 0,
    from = 0;
  for (let i = 1; i <= n; i++)
    if (i === n || pts[i].sess !== pts[i - 1].sess) {
      if (k % 2) s += `<rect x="${X0 + w * from}" y="${T}" width="${w * (i - from)}" height="${H - T - B}" fill="var(--chip)" opacity="0.7"/>`;
      k++;
      from = i;
    }
  [50, 67, 100, 150, 200, 300].filter((v) => v > lo && v < hi).forEach((v) => {
    s +=
      `<line x1="${X0}" x2="${CW - R}" y1="${y(v)}" y2="${y(v)}" stroke="${v === 100 ? "var(--mute)" : "var(--grid)"}"${v === 100 ? ' stroke-dasharray="4 3"' : ""}/>` +
      `<text x="${X0 - 6}" y="${y(v) + 4}" font-size="10" text-anchor="end" fill="var(--mute)">${v}</text>`;
  });
  const si = sessionIndex(list);
  list.forEach((g, i) => {
    const q = g.seal,
      low = q.focusHi != null && q.focusHi < 100,
      high = q.focusLo != null && q.focusLo > 100;
    const d = new Date(g.end),
      tip =
        `${d.toLocaleDateString(LOCALE, { weekday: "short", day: "numeric", month: "short" })} ${d.toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" })} · ` +
        tr("game {k} of the session", { k: si[g.id] }) +
        ` · ${g.cols}×${g.rows}: ` +
        tr("Focus {v} %", { v: pc0(q.focus) }) +
        (q.focusLo != null ? " (" + bandTxt(q.focusLo, q.focusHi, pc0) + ")" : "");
    if (q.focusLo != null) s += `<line x1="${x(i)}" x2="${x(i)}" y1="${y(q.focusLo)}" y2="${y(q.focusHi)}" stroke="var(--mute)" stroke-width="1.2" opacity="0.6"/>`;
    s +=
      `<circle cx="${x(i)}" cy="${y(q.focus)}" r="3.6" fill="${low ? "var(--warn)" : high ? "var(--good)" : "var(--ink)"}" stroke="var(--cell)" stroke-width="1.5"/>` +
      `<rect x="${x(i) - w / 2}" y="${T}" width="${w}" height="${H - T - B}" fill="transparent" data-tip="${esc(tip)}"/>`;
  });
  s += `<text x="${X0}" y="${H - 4}" font-size="10" fill="var(--mute)">${dShort(list[0].end)}</text><text x="${CW - R}" y="${H - 4}" font-size="10" text-anchor="end" fill="var(--mute)">${dShort(list[n - 1].end)}</text></svg>`;
  s +=
    `<div class="legendrow lg2">` +
    lgi(`<i style="background:var(--ink);border-radius:50%"></i>`, tr("within its range")) +
    lgi(`<i style="background:var(--warn);border-radius:50%"></i>`, tr("below")) +
    lgi(`<i style="background:var(--good);border-radius:50%"></i>`, tr("above (in the zone)")) +
    lgi(`<i style="background:var(--chip);box-shadow:inset 0 0 0 1px var(--grid)"></i>`, tr("a session")) +
    `</div>`;
  return s;
}
// A scatter for the Debug view: x and y with a reference line (y = ref, or the diagonal), and binned medians
function fitScatter(pts, o) {
  const H = 170,
    X0 = 34,
    R = 8,
    T = 8,
    B = 24;
  const xs = pts.map((p) => p.x),
    ys = pts.map((p) => p.y);
  const x0 = o.x0 != null ? o.x0 : Math.floor(Math.min(...xs)),
    x1 = o.x1 != null ? o.x1 : Math.ceil(Math.max(...xs)),
    y0 = o.y0 != null ? o.y0 : Math.min(...ys, o.ref != null ? o.ref : Infinity),
    y1 = o.y1 != null ? o.y1 : Math.max(...ys, o.ref != null ? o.ref : -Infinity);
  const tx = o.log ? Math.log : (v) => v;
  const X = (v) => X0 + ((CW - X0 - R) * (tx(v) - tx(x0))) / Math.max(1e-9, tx(x1) - tx(x0)),
    Y = (v) => T + (H - T - B) * (1 - (tx(Math.max(y0, Math.min(y1, v))) - tx(y0)) / Math.max(1e-9, tx(y1) - tx(y0)));
  let s = `<svg class="trend" viewBox="0 0 ${CW} ${H}" role="img" aria-label="${esc(o.label)}">`;
  (o.yt || []).forEach((v) => {
    s += `<line x1="${X0}" x2="${CW - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--grid)"/><text x="${X0 - 6}" y="${Y(v) + 4}" font-size="11" text-anchor="end" fill="var(--mute)">${o.fy ? o.fy(v) : v}</text>`;
  });
  (o.xt || []).forEach((v) => (s += `<text x="${X(v)}" y="${H - 8}" font-size="11" text-anchor="middle" fill="var(--mute)">${o.fx ? o.fx(v) : v}</text>`));
  if (o.ref != null) s += `<line x1="${X0}" x2="${CW - R}" y1="${Y(o.ref)}" y2="${Y(o.ref)}" stroke="var(--mute)" stroke-width="1.5" stroke-dasharray="6 4"/>`;
  if (o.diag) s += `<line x1="${X(Math.max(x0, y0))}" y1="${Y(Math.max(x0, y0))}" x2="${X(Math.min(x1, y1))}" y2="${Y(Math.min(x1, y1))}" stroke="var(--mute)" stroke-width="1.5" stroke-dasharray="6 4"/>`;
  // the games stay in the background (16 Dec. 2026: they were as dark as the medians on top of them); a game with an
  // interruption (p.ring: a move judged away) is a ring in the warning colour, as it ran slower than your normal
  pts.forEach((p) => {
    s +=
      (p.ring ? `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="3" fill="none" stroke="var(--warn)" stroke-width="1.5"/>` : `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="2.5" fill="var(--you)" opacity="0.4"/>`) +
      (p.tip ? `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="9" fill="transparent" data-tip="${esc(p.tip)}"/>` : "");
  });
  // the binned medians with their 90 % band, the strongest mark: what the eye should follow. o.ticks: the same medians
  // with the interruptions in (a short line), where the bins leave them out
  (o.bins || []).forEach((b, k) => {
    if (b.n < 3) return;
    if (b.lo != null) s += `<line x1="${X(b.x)}" x2="${X(b.x)}" y1="${Y(b.lo)}" y2="${Y(b.hi)}" stroke="var(--ink)" stroke-width="6" opacity="0.25" stroke-linecap="round"/>`;
    const t = (o.ticks || []).find((x) => x.x === b.x);
    if (t) s += `<line x1="${X(t.x) - 8}" x2="${X(t.x) + 8}" y1="${Y(t.m)}" y2="${Y(t.m)}" stroke="var(--warn)" stroke-width="3" stroke-linecap="round" data-tip="${esc(t.tip || "")}"/>`;
    s += `<circle cx="${X(b.x)}" cy="${Y(b.m)}" r="5.5" fill="var(--ink)" stroke="var(--cell)" stroke-width="2" data-tip="${esc(b.tip || "")}"/>`;
  });
  const rings = pts.some((p) => p.ring);
  s += `</svg><div class="legendrow" style="justify-content:space-between"><span>${o.axes}</span></div>`;
  s +=
    `<div class="legendrow lg2">${lgi(`<i style="background:var(--you);opacity:0.6;border-radius:50%;width:8px;height:8px"></i>`, tr("a game"))}` +
    (rings ? lgi(`<i style="border:1.5px solid var(--warn);border-radius:50%;width:8px;height:8px;box-sizing:border-box"></i>`, tr("with an interruption")) : "") +
    (o.bins ? lgi(`<i style="background:var(--ink);border-radius:50%"></i>`, o.ticks ? tr("median without interruptions, with its 90 % range") : tr("median, with its 90 % range")) : "") +
    (o.ticks ? lgi(`<i style="background:var(--warn);height:3px;border-radius:2px"></i>`, tr("median as played")) : "") +
    `</div>`;
  return s;
}
// Medians in bins of x (for fitScatter)
function binMedians(pts, edges, log, label) {
  const out = [];
  for (let k = 0; k + 1 < edges.length; k++) {
    const a = pts.filter((p) => p.x >= edges[k] && p.x < edges[k + 1]);
    if (!a.length) continue;
    const mb = medBand(
      a.map((p) => p.y),
      log,
    );
    out.push(Object.assign(mb, { x: (edges[k] + edges[k + 1]) / 2, tip: label(edges[k], edges[k + 1], mb) }));
  }
  return out;
}

// ---------- Overview: the three indices
const lastGames = (n) => (n === 1 ? tr("last game") : tr("last {n} games", { n }));
function statIndicesHtml() {
  const R = statRec();
  if (!R) {
    statRedrawLater();
    return `<div class="panelcard"><p class="sub">${tr("Reading your games …")}</p></div>`;
  }
  const list = sealedGames();
  if (!list.length) return "";
  const tile = (k, tab, v, name, sub) =>
    `<button class="idx" type="button" data-tab="${tab}">${sic(SIC[k])}<b>${v}</b><span>${name}</span><small>${sub}</small></button>`;
  let html = `<div class="idxs">`;
  const skill = showsSkill();
  if (skill) {
    const sk = smSkillNow(R, shownAid()),
      pl = list.filter(hasPerf);
    const ago = Date.now() - 14 * 864e5,
      old = pl.filter((g) => Date.parse(g.end) <= ago).pop();
    const d = old && sk.grade != null ? sk.grade - old.seal.skill : null;
    html += tile(
      "skill",
      "skill",
      gr1(sk.grade),
      tr("Skill"),
      sk.grade == null ? tr("shows after your first struggle") : d == null ? bandTxt(sk.lo, sk.hi, gr1) : tr("{d} in 2 weeks", { d: sgn1(d) }),
    );
    const last10 = pl.slice(-10).map((g) => g.seal.perf);
    if (last10.length) html += tile("perf", "skill", gr1(smMedian(last10)), tr("Performance"), lastGames(last10.length));
  }
  const fl = list.filter(hasFocus).slice(-10);
  if (fl.length) {
    html += tile("focus", "fokus", pc0(smMedian(fl.map((g) => g.seal.focus))), tr("Focus"), lastGames(fl.length));
  }
  html += `</div>`;
  if (!smFitted()) html += `<p class="sub">${tr("Skill and Performance are not ready for {name} yet.", { name: APP.name })}</p>`;
  return html;
}
// ---------- Skill
// What each technique costs you (skill.js smCosts), over all your games: worked out once per state of the record
let COSTS = { R: null, n: 0, cost: null };
const techCosts = (R) => (COSTS.R === R && COSTS.n === R.n ? COSTS : (COSTS = { R, n: R.n, cost: smCosts(games) })).cost;
// The techniques: your usual time for each, how often you get stuck in it, and what that costs a game; the bar is all the
// time a game goes on it. Two groups, the easy numbers and the hard steps, the one you get stuck in most first: the top
// hard one is what to practise (smPractise). A technique met too few times to say (smOften) is only named. Until 22 Dec.
// 2026 the bar was how often you find each, which is near 100 % for all of them and said nothing
const pct = (x) => Math.round(100 * x) + " %";
function ladderHtml(R) {
  const cost = techCosts(R),
    met = TT.list().filter((c) => cost[c]),
    often = met.filter((c) => smOften(cost[c])).sort((a, b) => cost[b].share - cost[a].share),
    seldom = met.filter((c) => !smOften(cost[c])),
    notMet = TT.list().filter((c) => smHard(c) && !cost[c]),
    top = Math.max(1e-9, ...often.map((c) => cost[c].time)),
    w = (t) => ((100 * t) / top).toFixed(1),
    names = (l) => l.map((c) => TT.lower(c)).join(", ");
  if (!met.length) return "";
  const row = (c) => {
    const x = cost[c],
      tip = [tr("{t} per game", { t: fmtS(x.time) }), tr("{n} steps", { n: x.steps }), x.helped ? tr("with help {n}", { n: x.helped }) : ""].filter(Boolean).join(" · ");
    return (
      `<div class="lad" data-tip="${esc(TT.name(c) + ": " + tip)}"><span class="lname">${esc(TT.name(c))}</span>` +
      `<span>${x.usual != null ? fmtS(x.usual) : "–"}</span><span>${pct(x.share)}</span><b>${fmtS(x.lost)}</b>` +
      `<span class="lcost"><i style="width:${w(x.time - x.lost)}%"></i><b style="width:${w(x.lost)}%"></b></span></div>`
    );
  };
  const group = (name, l) => (l.length ? `<div class="ladh"><b>${name}</b><span>${tr("Usually")}</span><span>${tr("Stuck")}</span><span>${tr("Lost")}</span></div>` + l.map(row).join("") : "");
  return (
    group(tr("Easy numbers"), often.filter(smIsBasic)) +
    group(tr("Hard steps"), often.filter(smHard)) +
    (often.length
      ? `<div class="legendrow lg2">${lgi(`<i style="background:color-mix(in srgb, var(--you) 45%, var(--cell))"></i>`, tr("your usual time"))}${lgi(`<i style="background:var(--warn)"></i>`, tr("lost when you were stuck"))}</div>` +
        `<p class="caveat">${tr("Usually: what a step takes you. Stuck: how often it became a long search or needed help. Lost: what that costs you in a typical game. The bar is all the time a game goes on it.")}</p>`
      : "") +
    (seldom.length ? `<p class="techfew">${tr("Seldom met: {list}.", { list: names(seldom) })}</p>` : "") +
    (notMet.length ? `<p class="techfew">${tr("Not met yet: {list}.", { list: names(notMet) })}</p>` : "")
  );
}
// ---------- What to practise next: one answer for the home row, the solved page, Statistics and Learn (2 Dec. 2026;
// before, each had its own, and Learn's changed once Statistics had been opened)
//   - the easy numbers, when they are the gap: your pace on them is under the ordinary player's (smFluent < 0.9; needs a
//     reference of the game's own);
//   - otherwise the hard technique you get stuck in most (skill.js smPractise), from the games as the record has them
//     (statRec), so it does not wait for Statistics to be opened;
//   - before there is one (4×4, the first games): the campaign's next step.
//   - and pairs before the campaign is begun, the easy numbers before you have solved three puzzles.
// { L, why: "basics" | "stuck" | "campaign" | "start", p: smPractise's facts }.
function whatToPractise() {
  if (beginner()) return { L: TT.SINGLES, why: "basics" };
  let R = null;
  try {
    R = microNow() ? null : statRec();
    if (R) {
      if (smFitted() && R.basic.length >= 5 && smFluent(R) < 0.9) return { L: TT.SINGLES, why: "basics" };
      const p = smPractise(techCosts(R));
      if (p) return { L: p.L, why: "stuck", p };
    }
  } catch (e) {
    statFail(R, e);
  }
  // (the campaign's easy numbers are played, not practised)
  const c = campState(),
    L = campLevels().find((x) => TT.beyond(x) && !c.passed[x]);
  return L && c.log.length ? { L, why: "campaign" } : { L: TT.code("pairs"), why: "start" };
}
function practiseHtml() {
  const w = whatToPractise(),
    p = w && w.why === "stuck" ? w.p : null;
  if (!p) return "";
  return (
    `<div class="fcard weak"><span class="eyebrow">${tr("Practise next")}</span><strong>${esc(cap(TT.lower(p.L)))}</strong>` +
    `<p class="pfacts">${tr("You get stuck in {p} of the steps that need it, more than in any other hard step.", { p: pct(p.share) })}</p>` +
    `<div class="actions row2" style="margin-top:6px">` +
    `<button class="secondary" type="button" data-guide="${guideTechOf(p.L)}">${tr("Read the guide")}</button>` +
    `<button class="primary" type="button" data-train="${p.L}">${tr("Practise the technique")}</button></div></div>`
  );
}
// The Skill tab: Skill (where there is one for these games), what it is made of, and the techniques
function skillPanel() {
  const R = statRec();
  if (!R) return statIndicesHtml();
  const tech = practiseHtml() + ladderHtml(R),
    techs = tech ? `<div class="panelcard"><h3>${tr("Techniques")}</h3>${tech}</div>` : "";
  if (!showsSkill()) return techs;
  const sk = smSkillNow(R, shownAid()),
    pl = sealedGames().filter(hasPerf);
  if (sk.grade == null)
    return `<div class="panelcard"><h3>${sic(SIC.skill)} ${tr("Skill")} <span class="hval">–</span></h3><p>${tr("Your Skill shows after your first struggle on {size} or larger: a hard game with a step that needed help or a very long search.", { size: "5×5" })}</p></div>` + techs;
  let html =
    `<div class="panelcard"><h3>${sic(SIC.skill)} ${tr("Skill")} <span class="hval">${gr1(sk.grade)}<small>${bandTxt(sk.lo, sk.hi, gr1)}</small></span></h3>` +
    `<p>${tr("Skill over time: the grades you are comfortable up to, and how fast you find the hard steps. The dots are your Performance.")}</p>`;
  if (pl.length >= 3) html += skillChart(pl, sk);
  html += `</div>`;
  if (sk.share) html += struggleHtml(sk);
  return html + techs;
}

// Skill's struggle curve (the struggle model, skill.js), as Skill reads it: the chance that a game at a grade is a
// struggle, fitted to your hardest games, with its band (9 in 10); solid where you have games, dashed beyond them (the
// estimate); each game a tick at how much of a struggle it was (the top: a struggle, the bottom: none), older ones
// fainter, pale if not among the games the curve reads); where it reaches 1 game in 4 (comfortable up to) with that level's band, and the modes' aims
function struggleHtml(sk) {
  const H = 170,
    X0 = 34,
    RM = 14,
    T = 14,
    B = 30,
    gs = sk.games.map((e) => e[0]),
    lo = Math.min(...gs),
    top = Math.max(...gs),
    relax = smModeAim(sk, "relax").grade,
    chal = smModeAim(sk, "challenge").grade;
  const g0 = Math.floor(Math.min(lo, relax)),
    g1 = Math.min(Math.ceil(Math.max(top + 1, chal, sk.mid)), Math.ceil(top) + 3);
  const x = (g) => X0 + ((Math.min(g1, Math.max(g0, g)) - g0) / Math.max(1, g1 - g0)) * (CW - X0 - RM),
    y = (p) => T + (H - T - B) * (1 - p),
    pts = (a, b, f) => {
      const r = [];
      for (let g = a; g <= b + 1e-9; g += 0.05) r.push(x(g).toFixed(1) + "," + y(f(g)).toFixed(1));
      return r.join(" ");
    };
  let s = `<svg class="trend" viewBox="0 0 ${CW} ${H}" role="img" aria-label="${esc(tr("Struggles by grade"))}">`;
  for (const v of [0, 0.25, 0.5, 0.75, 1])
    s += `<line x1="${X0}" x2="${CW - RM}" y1="${y(v)}" y2="${y(v)}" stroke="var(--grid)"/><text x="${X0 - 6}" y="${y(v) + 4}" font-size="10" text-anchor="end" fill="var(--mute)">${pc0(100 * v)} %</text>`;
  for (let k = g0; k <= g1; k++) s += `<text x="${x(k)}" y="${H - 16}" font-size="10" text-anchor="middle" fill="var(--mute)">${k}</text>`;
  // the curve's band, then the curve: solid where you have games, dashed beyond (the estimate)
  const up = [],
    dn = [];
  for (let g = g0; g <= g1 + 1e-9; g += 0.05) {
    const b = sk.shareBand(g);
    up.push(x(g).toFixed(1) + "," + y(b[1]).toFixed(1));
    dn.unshift(x(g).toFixed(1) + "," + y(b[0]).toFixed(1));
  }
  s += `<polygon points="${up.concat(dn).join(" ")}" fill="var(--you)" opacity="0.15"/>`;
  // the modes' aims, named at the top (Relax to the left of its line, Challenge to the right)
  const aim = (g, t, a) => `<line x1="${x(g)}" x2="${x(g)}" y1="${y(1)}" y2="${y(0)}" stroke="var(--mute)" stroke-dasharray="1 3"/><text x="${x(g) + (a === "end" ? -3 : 3)}" y="${T - 4}" font-size="9" text-anchor="${a}" fill="var(--mute)">${esc(t)}</text>`;
  s += aim(relax, tr("Relax"), "end") + aim(chal, tr("Challenge"), "start");
  s +=
    `<polyline points="${pts(g0, Math.min(top, g1), sk.share)}" fill="none" stroke="var(--you)" stroke-width="2.5" stroke-linejoin="round"/>` +
    (top < g1 ? `<polyline points="${pts(top, g1, sk.share)}" fill="none" stroke="var(--you)" stroke-width="2" stroke-dasharray="5 4"/>` : "");
  // each game: a tick at how much of a struggle it was, older ones fainter, pale if the curve does not read it
  for (const [g, st, w, read] of sk.games) {
    const yy = y(st) - 7 * (1 - st);
    s += `<line x1="${x(g).toFixed(1)}" x2="${x(g).toFixed(1)}" y1="${yy}" y2="${yy + 7}" stroke="${read ? "var(--ink)" : "var(--mute)"}" stroke-width="1.2" opacity="${((read ? 0.12 : 0.06) + (read ? 0.5 : 0.2) * w).toFixed(2)}"/>`;
  }
  // each whole grade's share on the curve, as a tip
  for (let k = g0; k <= g1; k++) {
    const b = sk.shareBand(k),
      v = { k, p: pc0(100 * sk.share(k)), a: pc0(100 * b[0]), b: pc0(100 * b[1]) },
      tip = k > top ? tr("at grade {k}: about {p} % of your games a struggle ({a}–{b} %), an estimate beyond your games", v) : tr("at grade {k}: {p} % of your games a struggle ({a}–{b} %)", v),
      xa = x(k - 0.5),
      xb = x(k + 0.5);
    s += `<rect x="${xa}" y="${T}" width="${Math.max(0, xb - xa)}" height="${H - T - B}" fill="transparent" data-tip="${esc(tip)}"/>`;
  }
  // comfortable up to, with its band
  const lb = sk.levelBand;
  if (lb[0] != null) s += `<line x1="${x(lb[0])}" x2="${x(lb[1])}" y1="${y(SK.Q)}" y2="${y(SK.Q)}" stroke="var(--ink)" stroke-width="6" stroke-linecap="round" opacity="0.2"/>`;
  s +=
    `<line x1="${x(sk.level)}" x2="${x(sk.level)}" y1="${y(0)}" y2="${y(SK.Q)}" stroke="var(--ink)" stroke-dasharray="3 3"/>` +
    `<circle cx="${x(sk.level)}" cy="${y(SK.Q)}" r="3.5" fill="var(--ink)"/>` +
    `<text x="${x(sk.level) + 6}" y="${y(SK.Q) - 6}" font-size="11" font-weight="700" fill="var(--ink)">${gr1(sk.level)}</text>`;
  s += `<text x="${X0}" y="${H - 2}" font-size="10" fill="var(--mute)">${tr("games with a struggle ↑ · grade →")}</text></svg>`;
  return (
    `<div class="panelcard"><h3>${tr("Struggles by grade")}</h3>` +
    `<p class="found">${tr("You are comfortable up to grade {g}: 1 game in 4 there has a struggle.", { g: gr1(sk.level) })}</p>` +
    s +
    `<div class="legendrow lg2">` +
    lgi(`<i style="background:var(--you);height:3px;border-radius:2px"></i>`, tr("the curve Skill reads")) +
    lgi(`<i style="background:var(--you);opacity:.2"></i>`, tr("its range, 9 in 10")) +
    lgi(`<i style="background:repeating-linear-gradient(90deg,var(--you) 0 5px,transparent 5px 9px);height:2px"></i>`, tr("an estimate beyond your games")) +
    lgi(`<i style="background:var(--ink);width:1.5px;height:9px;opacity:.6"></i>`, tr("a game: the higher, the more of a struggle")) +
    lgi(`<i style="background:var(--mute);width:1.5px;height:9px;opacity:.3"></i>`, tr("pale: not among your {n} hardest, which the curve reads", { n: SK.TOP })) +
    `</div><p class="caveat">${tr("A struggle: a hard step you needed help with, or one that took far longer than your usual.")}</p></div>`
  );
}

// ---------- Focus
const FOCUS_GAMES = 3; // games with a Focus before the tab shows
function focusPanelNew() {
  const R = statRec();
  if (!R) return statIndicesHtml();
  const all = sealedGames().filter(hasFocus);
  if (all.length < FOCUS_GAMES) return "";
  const list = all.slice(-40),
    si = sessionIndex(all);
  const lastSess = list[list.length - 1].seal.sess,
    sess = list.filter((g) => g.seal.sess === lastSess);
  let html =
    `<div class="panelcard"><h3>${sic(SIC.focus)} ${tr("Focus")}</h3>` +
    `<p>${tr("Your attention on the easy numbers in each game. 100 is your usual; the line is how sure.")}</p>` +
    focusChart(list) +
    `<p class="sub">${tr("Latest session: {list}", { list: sess.map((g) => pc0(g.seal.focus)).join(" · ") })}</p>` +
    `</div>`;
  html += focusFactorsHtml(all, si);
  html += lapseHtml(list);
  return html;
}
// What moves it for you: the game's number in its session and the board size, as sizes with bands (until 22 Dec. 2026 the
// time of day too, but its bands took games of one evening as independent: over whole sessions nothing was left)
function focusFactorsHtml(all, si) {
  const list = all.slice(-200);
  if (list.length < 12) return "";
  const groups = [
    [
      tr("Game number in the session"),
      [
        [tr("1st game"), (g) => si[g.id] === 1],
        [tr("2nd game"), (g) => si[g.id] === 2],
        [tr("3rd game or later"), (g) => si[g.id] >= 3],
      ],
    ],
    // the board size, not the game's length: a game is long partly because its easy numbers were slow (circular)
    [
      tr("Board size"),
      [...new Set(list.map((g) => g.rows * g.cols))]
        .sort((a, b) => a - b)
        .map((n) => {
          const g0 = list.find((g) => g.rows * g.cols === n);
          return [g0.cols + "×" + g0.rows, (g) => g.rows * g.cols === n];
        }),
    ],
  ];
  const all100 = smMedian(list.map((g) => g.seal.focus));
  // each group's median and band on one shared axis (log), like the technique ladder, so they compare at a glance
  const rows = groups.map(([name, items]) => [
    name,
    items
      .map(([label, f]) => {
        const a = list.filter(f).map((g) => g.seal.focus);
        return a.length ? Object.assign(medBand(a, true), { label }) : null;
      })
      .filter(Boolean),
  ]);
  const shown = rows.flatMap((r) => r[1]).filter((b) => b.n >= 3);
  const ends = shown.flatMap((b) => (b.n >= 5 && b.lo != null ? [b.lo, b.hi] : [b.m]));
  const lo = Math.max(40, Math.min(80, all100 * 0.85, ...ends) * 0.95),
    hi = Math.min(250, Math.max(125, all100 * 1.15, ...ends) * 1.05),
    pos = (v) => (100 * (Math.log(Math.max(lo, Math.min(hi, v))) - Math.log(lo))) / (Math.log(hi) - Math.log(lo));
  let table = `<div class="frows">`;
  rows.forEach(([name, items]) => {
    table += `<div class="fgrp">${name}</div>`;
    items.forEach((b) => {
      const band = b.n >= 5 && b.lo != null,
        low = band && b.hi < all100,
        high = band && b.lo > all100;
      const tip = `${b.label}: ${b.n === 1 ? tr("1 game") : tr("{n} games", { n: b.n })}` + (b.n >= 3 ? ` · ${tr("Focus {v} %", { v: pc0(b.m) })}` : "") + (band ? ` (${bandTxt(b.lo, b.hi, pc0)})` : "");
      table +=
        `<div class="frow" data-tip="${esc(tip)}"><span class="fl">${b.label}<small>${b.n}</small></span>` +
        `<span class="lbar fbar"><u style="left:${pos(all100).toFixed(1)}%"></u>` +
        (band ? `<i style="left:${pos(b.lo).toFixed(1)}%;width:${(pos(b.hi) - pos(b.lo)).toFixed(1)}%"></i>` : "") +
        (b.n >= 3 ? `<b class="${low ? "low" : high ? "high" : ""}" style="left:${pos(b.m).toFixed(1)}%"></b>` : "") +
        `</span><span class="fv ${low ? "low" : high ? "high" : ""}">${b.n >= 3 ? pc0(b.m) : "–"}</span></div>`;
    });
  });
  // the scale's ends on one line, your median on its own line under them (2 Dec. 2026: on one line they ran together
  // when the median sat near an end), kept inside the bar
  const mp = pos(all100),
    mAlign = mp < 20 ? "translateX(0)" : mp > 80 ? "translateX(-100%)" : "translateX(-50%)";
  table +=
    `<div class="frs"><span></span><span class="fscale"><small style="left:0">${pc0(lo)}</small><small style="left:100%">${pc0(hi)}</small></span><span></span></div>` +
    `<div class="frs"><span></span><span class="fscale"><small class="fmed" style="left:${mp.toFixed(1)}%;transform:${mAlign}">${tr("your median {m}", { m: pc0(all100) })}</small></span><span></span></div></div>`;
  return `<div class="panelcard"><h3>${tr("What moves your Focus")}</h3><p>${tr("Your typical Focus in each situation, with how sure it is.")}</p>${table}</div>`;
}
// The latest game below its band, on the board: the easy number that took longest, and the ones that were waiting
function lapseHtml(list) {
  for (let k = list.length - 1; k >= 0; k--) {
    const g = list[k];
    if (!(g.seal.focusHi != null && g.seal.focusHi < 100 && g.moves)) continue;
    const cand = g.moves
      .map((m, i) => ({ m, i }))
      .filter(({ m, i }) => i > 0 && judged(m) && m.cls === "easy" && smIsBasic(moveLevel(m)))
      .sort((a, b) => b.m.dt - a.m.dt)
      .slice(0, 3);
    for (const { i } of cand) {
      let b = "";
      try {
        b = concBoardHtml(g, i);
      } catch (e) {}
      if (b) return `<div class="panelcard"><h3>${tr("The latest dip")} <span class="hval">${sic(SIC.focus)} ${pc0(g.seal.focus)}</span></h3>${b}</div>`;
    }
  }
  return "";
}

// ---------- Games
// The seal's numbers on a game's line (stats.js gameRow)
function sealLine(g) {
  const s = g.seal;
  if (!s || (s.perf == null && s.focus == null)) return "";
  return `<span class="sealmini">${s.perf != null ? sic(SIC.perf) + gr1(s.perf) + " " : ""}${s.focus != null ? sic(SIC.focus) + pc0(s.focus) : ""}</span>`;
}
// Week by week: games, the median Performance and Focus, errors and the hardest solved
function weeksHtml() {
  const wk = {};
  ownGames().forEach((g) => {
    const d = new Date(g.end),
      mon = new Date(d);
    mon.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const k = dayKey(mon),
      w = (wk[k] = wk[k] || { k, n: 0, won: 0, perf: [], focus: [], moves: 0, err: 0, top: 0 });
    w.n++;
    if (g.solved) w.won++;
    if (hasPerf(g)) w.perf.push(g.seal.perf);
    if (hasFocus(g)) w.focus.push(g.seal.focus);
    if (g.route && g.route.n) {
      w.moves += g.route.n;
      w.err += g.route.wrong || 0;
    }
    if (g.solved && !g.hints) w.top = Math.max(w.top, gradeFor(g));
  });
  const weeks = Object.values(wk)
    .sort((p, q) => (p.k < q.k ? 1 : -1))
    .slice(0, 8);
  if (!weeks.length) return "";
  const df = (k) => new Date(k + "T12:00:00").toLocaleDateString(LOCALE, { day: "numeric", month: "short" });
  const skill = showsSkill();
  return (
    `<div class="panelcard"><h3>${tr("Week by week")}</h3>` +
    `<table class="data wk"><tr><th>${tr("Week of")}</th><th>${tr("Games")}</th>${skill ? `<th>${sic(SIC.perf)}</th>` : ""}<th>${sic(SIC.focus)}</th><th>${tr("Wrong/100")}</th><th>${tr("Hardest")}</th></tr>` +
    weeks
      .map(
        (w) =>
          `<tr><td>${df(w.k)}</td><td>${w.won}${w.n > w.won ? `<small> / ${w.n}</small>` : ""}</td>` +
          (skill ? `<td>${w.perf.length ? `<b>${gr1(smMedian(w.perf))}</b>` : "–"}</td>` : "") +
          `<td>${w.focus.length ? pc0(smMedian(w.focus)) : "–"}</td><td>${w.moves >= 20 ? dec((100 * w.err) / w.moves) : "–"}</td><td>${w.top ? dec(w.top) : "–"}</td></tr>`,
      )
      .join("") +
    `</table>` +
    `</div>`
  );
}
// Times by grade and board size: a grade 3 on 5×5 and on 7×7 are different puzzles, so each size has its own column
function gradeSizeHtml() {
  const won = ownGames().filter((g) => g.solved && !g.hints && !g.replay);
  if (won.length < 3) return "";
  const sizes = [...new Set(won.map((g) => g.cols + "×" + g.rows))].sort((a, b) => {
    const n = (s) => s.split("×").reduce((x, y) => x * y, 1);
    return n(a) - n(b);
  });
  const bands = [...new Set(won.map(gBand))].sort((a, b) => a - b);
  let t = `<table class="data"><tr><th>${tr("Grade")}</th>${sizes.map((s) => `<th class="num">${s}</th>`).join("")}</tr>`;
  bands.forEach((b) => {
    t += `<tr><td>${b} · ${esc(BAND[b])}</td>`;
    sizes.forEach((s) => {
      const a = won.filter((g) => gBand(g) === b && g.cols + "×" + g.rows === s).map((g) => g.ms);
      t += a.length ? `<td class="num${a.length < 3 ? " few" : ""}" data-tip="${esc(a.length === 1 ? tr("1 game") : tr("{n} games", { n: a.length }))}">${fmt(smMedian(a))}</td>` : `<td class="num">–</td>`;
    });
    t += `</tr>`;
  });
  t += `</table>`;
  return `<div class="panelcard"><h3>${tr("Your times by grade and board size")}</h3><p>${tr("Median time without hints.")}</p>${t}</div>`;
}

// ---------- Debug: the reference, and how the model fits your games
function debugPanel() {
  const R = statRec();
  if (!R) return statIndicesHtml();
  const F = STAT_REF.fitted || {},
    fit = smFitted();
  let html = `<div class="panelcard"><h3>${tr("The reference")}</h3>`;
  if (!fit) html += `<p class="insight warn">${tr("Not fitted yet: Suguru's reference")}</p>`;
  const kv = (k, v) => `<tr><td>${k}</td><td class="num">${v}</td></tr>`;
  html +=
    `<table class="data">` +
    (fit ? kv(tr("Fitted on"), tr("{g} games, {m} moves", { g: F.games, m: F.moves })) : "") +
    kv(tr("One grade = the hard steps take"), "×" + dec(SM.PER_GRADE, 2)) +
    kv(tr("Easy numbers per grade harder"), "+" + dec(100 * (Math.exp(STAT_REF.gradeGame || 0) - 1), 1) + " %") +
    kv(tr("A move's ordinary spread"), "×" + dec(Math.exp(STAT_REF.spread || 0), 1)) +
    kv(tr("A hard step's ordinary spread"), "×" + dec(Math.exp(STAT_REF.spreadHard || 0), 1)) +
    kv(tr("The typical player's easy numbers"), "×" + dec(Math.exp((STAT_REF.readStart || {}).focus || 0), 2)) +
    kv(tr("Grade profile"), tr("{n} puzzles on {size}, grades {a} to {b}", { n: STAT_PROFILE.units.length, size: STAT_PROFILE.cols + "×" + STAT_PROFILE.rows, a: dec(Math.min(...STAT_PROFILE.grades[shownAid()])), b: dec(Math.max(...STAT_PROFILE.grades[shownAid()])) })) +
    `</table>`;
  const cells = STAT_PROFILE.rows * STAT_PROFILE.cols;
  html +=
    `<h4 class="dh">${tr("Reference time per technique, at one place on {size}", { size: STAT_PROFILE.cols + "×" + STAT_PROFILE.rows })}</h4><table class="data">` +
    TT.list()
      .map((c) => `<tr><td>${esc(TT.name(c))}</td><td class="num">${fmtS(smRef(c, 1, 0.5, cells, 2, 4))}</td><td class="num">${F.n && F.n[c] != null ? tr("{n} moves", { n: F.n[c] }) : "–"}</td></tr>`)
      .join("") +
    `</table>` +
    `</div>`;
  // the fit on your games, from the 40th that fed Skill (the record is still young before)
  const sealed = sealedGames(),
    young = 40,
    pl = sealed.filter((g) => hasPerf(g) && g.seal.fed >= young);
  if (fit && !microNow() && pl.length >= 10) {
    // a game with an interruption (a move judged away) is a ring; the medians to follow leave those games out, since an
    // interruption costs Performance by design and long games hold more of them (16 Dec. 2026)
    const away = (g) => g.seal.nAway > 0;
    const d = pl.map((g) => ({ x: gradeFor(g), y: g.seal.perf - g.seal.skill, ring: away(g), tip: `${dShort(g.end)} · ${dec(gradeFor(g))} · ${g.cols}×${g.rows}: ${dec(g.seal.perf - g.seal.skill, 2)}` }));
    const c1 = medBand(
      d.map((p) => p.y),
      false,
    );
    const calm = d.filter((p) => !p.ring),
      c0 = medBand(
        calm.map((p) => p.y),
        false,
      );
    const ys = d.map((p) => p.y);
    const binLabel = (a, b, m) => tr("grades {a} to {b}: median {m} ({n} games)", { a, b, m: dec(m.m, 2), n: m.n });
    html +=
      `<div class="panelcard"><h3>${tr("Performance against Skill")}</h3>` +
      `<p>${tr("Median {m} ({a} to {b}), {n} games", { m: d1(c1.m, 2), a: d1(c1.lo, 2), b: d1(c1.hi, 2), n: pl.length })}` +
      (calm.length >= 3 && calm.length < d.length ? `<br>${tr("Without interruptions: median {m} ({n} games)", { m: d1(c0.m, 2), n: calm.length })}` : "") +
      `</p>` +
      fitScatter(d, {
        label: tr("Performance minus Skill against the puzzle's grade"),
        ref: 0,
        y0: Math.max(-3, Math.min(...ys)),
        y1: Math.min(3, Math.max(...ys)),
        yt: [-2, -1, 0, 1, 2],
        xt: [1, 2, 3, 4, 5, 6, 7, 8, 9],
        x0: 1,
        x1: 9.5,
        bins: binMedians(calm, [0, 2, 3, 4, 5, 6, 7, 8, 10], false, binLabel),
        ticks: calm.length < d.length ? binMedians(d, [0, 2, 3, 4, 5, 6, 7, 8, 10], false, binLabel) : null,
        axes: tr("Performance − Skill ↑ · puzzle grade →"),
      }) +
      sizeTable(pl) +
      `</div>`;
    // expected against actual time
    const e = pl.filter((g) => g.seal.expected > 0).map((g) => ({ x: g.seal.expected, y: g.ms / 1000, ring: g.seal.nAway > 0, tip: `${dShort(g.end)}: ${tr("expected {a}, took {b}", { a: fmt(g.seal.expected * 1000), b: fmt(g.ms) })}` }));
    if (e.length >= 10) {
      const faster = e.filter((p) => p.y < p.x).length;
      const lo = Math.min(...e.map((p) => Math.min(p.x, p.y))) * 0.9,
        hi = Math.max(...e.map((p) => Math.max(p.x, p.y))) * 1.1;
      const ticks = [30, 60, 120, 300, 600, 1200, 2400].filter((v) => v >= lo && v <= hi);
      html +=
        `<div class="panelcard"><h3>${tr("Expected against actual time")}</h3>` +
        `<p>${tr("Faster than expected: {a} of {b} ({pct} %)", { a: faster, b: e.length, pct: Math.round((100 * faster) / e.length) })}</p>` +
        fitScatter(e, {
          label: tr("The expected time against your time"),
          log: true,
          diag: true,
          x0: lo,
          x1: hi,
          y0: lo,
          y1: hi,
          yt: ticks,
          xt: ticks,
          fx: (v) => fmt(v * 1000),
          fy: (v) => fmt(v * 1000),
          axes: tr("your time ↑ · expected →"),
        }) +
        `</div>`;
    }
    html += placeHtml(pl);
  }
  // Focus: by grade, and how often its band holds 100
  const fl = sealed.filter(hasFocus).slice(young);
  if (fl.length >= 10) {
    const d = fl.map((g) => ({ x: gradeFor(g), y: g.seal.focus, tip: `${dShort(g.end)} · ${dec(gradeFor(g))} · ${g.cols}×${g.rows}: ${pc0(g.seal.focus)}` }));
    const inBand = fl.filter((g) => g.seal.focusLo != null && g.seal.focusLo <= 100 && 100 <= g.seal.focusHi).length;
    const ys = d.map((p) => p.y);
    html +=
      `<div class="panelcard"><h3>${tr("Focus against the grade")}</h3>` +
      `<p>${tr("Band holds 100: {pct} % of {n} games", { pct: Math.round((100 * inBand) / fl.length), n: fl.length })}</p>` +
      fitScatter(d, {
        label: tr("Focus against the puzzle's grade"),
        ref: 100,
        log: false,
        y0: Math.max(20, Math.min(...ys)),
        y1: Math.min(300, Math.max(...ys)),
        yt: [50, 100, 150, 200].filter((v) => v >= Math.min(...ys) - 20 && v <= Math.max(...ys) + 20),
        xt: [1, 2, 3, 4, 5, 6, 7, 8, 9],
        x0: 1,
        x1: 9.5,
        bins: binMedians(d, [0, 2, 3, 4, 5, 6, 7, 8, 10], true, (a, b, m) => tr("grades {a} to {b}: median {m} ({n} games)", { a, b, m: pc0(m.m), n: m.n })),
        axes: tr("Focus ↑ · puzzle grade →"),
      }) +
      `</div>`;
  }
  // Skill's two parts over time
  const sp = sealed.filter((g) => hasPerf(g) && g.seal.level != null);
  if (fit && !microNow() && sp.length >= 5) html += partsHtml(sp.slice(-120));
  html += `<div class="panelcard"><h3>${tr("The model's numbers")}</h3><table class="data">` +
    [
      [tr("Your normal: games on the size"), SM.N_NORMAL],
      [tr("A session ends after a break of"), tr("{n} min", { n: SM.SESSION_GAP / 60 })],
      [tr("Steps kept per technique"), tr("{a} needs, {b} finds", { a: SM.WIN, b: SM.WIN_FIND })],
      [tr("A wrong number on an easy move adds"), tr("{s} s", { s: SM.W_WRONG })],
      [tr("Skill and Performance from"), tr("{n} cells", { n: SM.MIN_CELLS })],
      [tr("Your record"), tr("{n} games", { n: R.n || 0 }) + " · " + SM.V],
      [tr("Errors in the model"), R.err ? `${R.err.n} · ${esc(R.err.last)}` : "0"],
    ]
      .map(([k, v]) => kv(k, v))
      .join("") +
    `</table></div>`;
  // Skill's models side by side (skill.js SKILL_MODELS), on the grade you are shown, and the struggle model's terms
  html += skillModelsHtml(R, kv);
  return html;
}
// The Skill models side by side, and the struggle model's terms: your usual hard step per board size and its conventions
function skillModelsHtml(R, kv) {
  if (!smFitted() || microNow()) return "";
  const names = { struggle: tr("Struggles by grade"), techniques: tr("Techniques found") };
  let html = `<div class="panelcard"><h3>${tr("Skill's models")}</h3><table class="data"><tr><th></th><th>${tr("Skill")}</th><th>${tr("Comfortable up to")}</th><th>${tr("Speed")}</th></tr>`;
  let st = null;
  for (const m of Object.keys(SKILL_MODELS)) {
    const k = smSkill(R, false, shownAid(), m);
    if (m === "struggle") st = k;
    html += `<tr><td>${esc(names[m] || m)}${m === SK.model ? " · " + tr("in use") : ""}</td><td class="num">${gr1(k.grade)}</td><td class="num">${gr1(k.level)}</td><td class="num">${sgn1(k.speed)}</td></tr>`;
  }
  html += `</table>`;
  const sg = R.sg || [];
  if (st && sg.length) {
    const cells = (z) => z.split("x").reduce((p, q) => p * q, 1),
      sizes = [...new Set(sg.map((e) => e[2]))].sort((a, b) => cells(a) - cells(b)),
      one = (q) => tr("1 in {n}", { n: Math.round(1 / q) }),
      at = (q) => (st.at ? gr1(st.at(q)) : "–"),
      lb = st.levelBand;
    html +=
      `<h4 class="dh">${tr("Your usual hard step")}</h4><table class="data">` +
      sizes.map((z) => kv(z.replace("x", "×"), fmtS(st.usual(z)) + " · " + tr("{n} games", { n: sg.filter((e) => e[2] === z).length }))).join("") +
      `</table><h4 class="dh">${tr("The struggle model's numbers")}</h4><table class="data">` +
      [
        [tr("A struggle: help, or a hard step longer than"), tr("{k} × your usual", { k: SK.LONG })],
        [tr("Your usual hard step and the curve: from your hardest"), tr("{n} games, {s} with a struggle", { n: Math.min(SK.TOP, sg.length), s: st.games.filter((e) => sgIs(e[1]) && e[3]).length })],
        [tr("Games with a hard step"), tr("{n} games, {s} with a struggle", { n: sg.length, s: st.games.filter((e) => sgIs(e[1])).length })],
        [tr("Half your games are a struggle at"), gr1(st.mid)],
        [tr("From 1 in 4 to 3 in 4 games with a struggle"), tr("{g} grades", { g: dec(SK.WIDTH, 1) })],
        [tr("Comfortable up to: games with a struggle"), one(SK.Q) + " · " + at(SK.Q) + (lb[0] != null ? " (" + gr1(lb[0]) + "–" + gr1(lb[1]) + ")" : "")],
        [tr("Relax: games with a struggle"), one(SK.MODES.relax.q) + " · " + at(SK.MODES.relax.q)],
        [tr("Challenge: games with a struggle"), one(SK.MODES.challenge.q) + " · " + at(SK.MODES.challenge.q)],
        [tr("A game counts half after"), tr("{n} days", { n: SK.HALF })],
        [tr("How well the curve fits (log loss)"), st.fit ? tr("{a}; one share for every grade {b}", { a: dec(st.fit.loss, 3), b: dec(st.fit.flat, 3) }) : "–"],
      ]
        .map(([k, v]) => kv(k, v))
        .join("") +
      `</table>`;
  }
  return html + `</div>`;
}
// Each game's place among the model's draws of your normal (the share of them slower than your time), in tenths, slowest
// first: even bars mean the expected time's range is right. Games with an interruption are stacked on top: they crowd
// the slow end, as their time is in Performance and not in the normal (16 Dec. 2026).
function placeHtml(pl) {
  const list = pl.filter((g) => g.seal.place != null);
  if (list.length < 20) return "";
  const calm = Array(10).fill(0),
    away = Array(10).fill(0);
  list.forEach((g) => (g.seal.nAway > 0 ? away : calm)[Math.min(9, Math.floor(10 * g.seal.place))]++); // place 0: slower than every draw
  const nCalm = calm.reduce((a, b) => a + b, 0),
    top = Math.max(...calm.map((v, i) => v + away[i]), nCalm / 10) * 1.1;
  const H = 150,
    X0 = 30,
    R = 8,
    T = 8,
    B = 22,
    bw = (CW - X0 - R) / 10,
    Y = (v) => T + (H - T - B) * (1 - v / top);
  let s = `<svg class="trend" viewBox="0 0 ${CW} ${H}" role="img" aria-label="${esc(tr("Where your times fall in your normal"))}">`;
  const step = top > 60 ? 20 : top > 24 ? 10 : 5;
  for (let v = 0; v <= top; v += step) s += `<line x1="${X0}" x2="${CW - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--grid)"/><text x="${X0 - 6}" y="${Y(v) + 4}" font-size="11" text-anchor="end" fill="var(--mute)">${v}</text>`;
  calm.forEach((v, i) => {
    const x = X0 + i * bw + 2,
      w = bw - 4,
      tip = esc(tr("{a} without an interruption, {b} with one", { a: v, b: away[i] }));
    s += `<rect x="${x}" y="${Y(v)}" width="${w}" height="${Y(0) - Y(v)}" fill="var(--you)" data-tip="${tip}"/>`;
    if (away[i]) s += `<rect x="${x}" y="${Y(v + away[i])}" width="${w}" height="${Math.max(0, Y(v) - Y(v + away[i]) - 2)}" fill="var(--warn)" data-tip="${tip}"/>`;
  });
  s += `<line x1="${X0}" x2="${CW - R}" y1="${Y(nCalm / 10)}" y2="${Y(nCalm / 10)}" stroke="var(--mute)" stroke-width="1.5" stroke-dasharray="6 4"/>`;
  s += `<text x="${X0}" y="${H - 6}" font-size="11" fill="var(--mute)">${tr("slower")}</text><text x="${CW - R}" y="${H - 6}" font-size="11" text-anchor="end" fill="var(--mute)">${tr("faster")}</text></svg>`;
  const mid = list.filter((g) => !(g.seal.nAway > 0) && g.seal.place >= 0.1 && g.seal.place <= 0.9).length;
  return (
    `<div class="panelcard"><h3>${tr("Where your times fall in your normal")}</h3>` +
    `<p>${tr("Without interruptions: {a} of {b} games inside your normal's middle 80 % ({pct} %)", { a: mid, b: nCalm, pct: Math.round((100 * mid) / Math.max(1, nCalm)) })}</p>${s}` +
    `<div class="legendrow lg2">${lgi(`<i style="background:var(--you)"></i>`, tr("without an interruption"))}${lgi(`<i style="background:var(--warn)"></i>`, tr("with an interruption"))}${lgi(`<i style="border-top:2px dashed var(--mute);height:0;border-radius:0"></i>`, tr("even"))}</div></div>`
  );
}
// Performance − Skill and Focus by board size (C5: no trend with size); also without interruptions (seal.perfNoAway),
// the comparison that tells whether the model has a size trend
function sizeTable(pl) {
  const by = {};
  pl.forEach((g) => (by[g.cols + "×" + g.rows] = by[g.cols + "×" + g.rows] || []).push(g));
  const rows = Object.entries(by).sort((a, b) => a[1][0].rows * a[1][0].cols - b[1][0].rows * b[1][0].cols);
  return (
    `<table class="data"><tr><th>${tr("Board")}</th><th class="num">${tr("Games")}</th><th class="num">${tr("Performance − Skill")}</th><th class="num">${tr("Without interruptions")}</th><th class="num">${sic(SIC.focus)}</th></tr>` +
    rows
      .map(([k, l]) => {
        const b = medBand(
          l.map((g) => g.seal.perf - g.seal.skill),
          false,
        );
        const q = l.filter((g) => g.seal.perfNoAway != null),
          c = q.length ? medBand(q.map((g) => g.seal.perfNoAway - g.seal.skill), false) : null;
        const cell = (x, n) => (x ? `${d1(x.m, 2)}${n >= 5 && x.lo != null ? `<small> (${d1(x.lo)} to ${d1(x.hi)})</small>` : ""}` : "–");
        return `<tr><td>${k}</td><td class="num">${l.length}</td><td class="num">${cell(b, l.length)}</td><td class="num">${cell(c, q.length)}</td><td class="num">${pc0(smMedian(l.filter(hasFocus).map((g) => g.seal.focus)))}</td></tr>`;
      })
      .join("") +
    `</table>`
  );
}
// Skill and comfortable up to, game by game: the gap is your speed
function partsHtml(list) {
  const H = 150,
    X0 = 26,
    R = 8,
    T = 8,
    B = 18;
  const vals = list.flatMap((g) => [g.seal.skill, g.seal.level]),
    lo = Math.floor(Math.min(...vals) - 0.2),
    hi = Math.ceil(Math.max(...vals) + 0.2);
  const x = (i) => X0 + (list.length <= 1 ? 0 : (i * (CW - X0 - R)) / (list.length - 1)),
    y = (v) => T + (H - T - B) * (1 - (v - lo) / Math.max(0.5, hi - lo));
  let s = `<svg class="trend" viewBox="0 0 ${CW} ${H}" role="img" aria-label="${esc(tr("Skill and comfortable up to, over time"))}">`;
  s += yLines(yTicks(lo, hi), y, X0, R, 10);
  s += `<polyline points="${list.map((g, i) => x(i) + "," + y(g.seal.level)).join(" ")}" fill="none" stroke="var(--mute)" stroke-width="2" stroke-dasharray="5 3"/>`;
  s += `<polyline points="${list.map((g, i) => x(i) + "," + y(g.seal.skill)).join(" ")}" fill="none" stroke="var(--you)" stroke-width="2"/>`;
  list.forEach((g, i) => (s += `<rect x="${x(i) - 3}" y="${T}" width="6" height="${H - T - B}" fill="transparent" data-tip="${esc(`${dShort(g.end)}: ${tr("Skill {s} = comfortable up to {r} + speed {v}", { s: gr1(g.seal.skill), r: gr1(g.seal.level), v: sgn1(g.seal.speed) })}`)}"/>`));
  s += `<text x="${X0}" y="${H - 4}" font-size="10" fill="var(--mute)">${dShort(list[0].end)}</text><text x="${CW - R}" y="${H - 4}" font-size="10" text-anchor="end" fill="var(--mute)">${dShort(list[list.length - 1].end)}</text></svg>`;
  return (
    `<div class="panelcard"><h3>${tr("Skill's two parts")}</h3>${s}` +
    `<div class="legendrow lg2">${lgi(`<i style="background:var(--you);height:3px;border-radius:2px"></i>`, tr("Skill"))}${lgi(`<i style="background:var(--mute);height:3px;border-radius:2px"></i>`, tr("comfortable up to"))}</div></div>`
  );
}
