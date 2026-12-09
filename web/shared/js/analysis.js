// Analysis: solution route, time per technique, the after-game lapses and a check of the rating. Skill, Focus and
// Performance are in statmodel.js and statui.js.

// Each placed number is compared with the position just before: could it be seen with the easiest level available at that moment?
const ROUTE_CLS = {
  easy: { label: tr("Easiest"), long: tr("One of the easiest moves") },
  ahead: { label: tr("Thought ahead"), long: tr("Thought ahead") },
  harder: { label: tr("Harder"), long: tr("Harder than needed") },
  wrong: { label: tr("Errors"), long: tr("Wrong number") },
  guess: { label: tr("Guess"), long: tr("Could not be deduced") },
  hint: { label: tr("Hint"), long: tr("Placed with a hint") },
};
// One helper (worker) for the route analysis, kept for the session (9 Dec. 2026: before, a new one for every game. A new
// one loads the app's 18 scripts before it can start, in the published app perhaps over the network, while the analysis
// itself takes a few ms: the solved page waited for the start). Started once the app has settled (main.js) or at the
// first game; answers come in the order asked. If it fails, the waiting games are analysed in the page, and the next
// game starts a new one.
let routeW = null;
const routeQ = [];
function routeWorker() {
  if (routeW) return routeW;
  try {
    routeW = newWorker();
    routeW.onmessage = (e) => {
      if (e.data.type !== "route") return;
      const j = routeQ.shift();
      if (j) j.done(e.data.list);
    };
    routeW.onerror = () => {
      const w = routeW;
      routeW = null;
      try {
        w.terminate();
      } catch (e) {}
      routeQ.splice(0).forEach((j) => setTimeout(() => j.done(analyzeRoute(E, j.p, j.moves, null, j.typ)), 30));
    };
  } catch (e) {
    routeW = null;
  }
  return routeW;
}
function runRoute(p, moves, done, typ) {
  const w = routeWorker();
  if (!w) return void setTimeout(() => done(analyzeRoute(E, p, moves, null, typ)), 30);
  routeQ.push({ done, p, moves, typ });
  w.postMessage({ type: "route", puzzle: p, moves, typ });
}
function startRoute(rec) {
  const p = P,
    moves = meta.moves.slice();
  if (!moves.some((m) => m.v && !m.u && !m.h)) return;
  rec.routePending = true;
  const typ = typicalTimes();
  runRoute(p, moves, (list) => {
    const g = rec.camp || rec.trial || rec.train ? rec : games.find((x) => x.id === rec.id);
    if (!g) return;
    delete g.routePending;
    delete rec.routePending;
    g.moves = list.map((m) => {
      const o = Object.assign({}, m);
      for (const k in o) if (o[k] === undefined) delete o[k];
      return o;
    });
    g.route = routeSummary(list);
    g.rfit = routeVer(); // the weights' version the analysis was made with (main.js reanalyseOld)
    rec.route = g.route;
    rec.moves = g.moves;
    if (rec.camp) campKeep(rec);
    else if (rec.trial) trialKeep(rec);
    else if (rec.train) {
      // the training log keeps only the summary (train.js)
    } else {
      delete g.keepWhy;
      keepWhy(g);
      // the game into the statistics' record; its seal onto the solved page (statui.js)
      statOnGame(g, () => {
        // the solved page, drawn again in one go now that the report is complete
        const sh = document.querySelector(`#sheet:not([hidden]) .solved[data-id="${g.id}"]`);
        if (sh && view === "game") showSolved(g);
      });
      // Keep the details for the latest games (default 200); older ones keep only the summary. Saved once, after the
      // solved page is drawn (core.js saveGamesSoon)
      trimMoves(Math.max(1, settings.keepMoves ?? KEEP_MOVES));
      saveGamesSoon();
    }
    // the campaign's, the trial's and training's result pages fill in their analysis here (the solved page is drawn
    // again whole, above)
    if (rec.camp || rec.trial || rec.train) {
      const el2 = document.getElementById("routeLine");
      if (el2) el2.innerHTML = routeLineHtml(g);
      const tk = document.getElementById("takeaway");
      if (tk) {
        tk.innerHTML = afterGameHtml(g);
        bindAfterGame(tk, g);
      }
    }
  }, typ);
}
function routeLineHtml(rec) {
  if (rec.routePending || (!rec.route && rec.solved)) return tr("Analysing your solving route …");
  const r = rec.route;
  if (!r || !r.n) return tr("No moves to analyse.");
  const rest = [
    r.ahead ? tr("{n} thought ahead", { n: r.ahead }) : "",
    r.harder ? tr("{n} harder than needed", { n: r.harder }) : "",
    r.wrong
      ? r.wrong === 1
        ? r.follow ? tr("1 error (+{f} follow-up)", { f: r.follow }) : tr("1 error")
        : r.follow ? tr("{n} errors (+{f} follow-up)", { n: r.wrong, f: r.follow }) : tr("{n} errors", { n: r.wrong })
      : "",
    r.guess ? tr("{n} guesses", { n: r.guess }) : "",
  ].filter(Boolean);
  return (
    tr("<b>Route:</b> {a} of your {n} moves were one of the easiest available.", { a: r.easy, n: r.n }) +
    (rest.length ? " " + rest.join(", ") + "." : "") +
    (r.longest >= 20000 ? " " + tr("Longest search: {time}.", { time: fmt(r.longest) }) : "") +
    `<span class="more">${tr("See the route analysis ›")}</span>`
  );
}
function median(arr) {
  if (!arr.length) return 0;
  const a = arr.slice().sort((x, y) => x - y),
    k = a.length >> 1;
  return a.length % 2 ? a[k] : (a[k - 1] + a[k]) / 2;
}
// Remove the moves (the full route analysis) for all but the `keep` newest games with moves. Before that, make sure the game
// has every summary the statistics use: the route summary with times and context, concentration, pace and
// errors/hints per third. Afterwards the route analysis cannot be opened for those games, but every number in the statistics is the same.
// Returns the number of games cleared.
// Which games keep their moves (the full route analysis: the boards, the moments, the replay) when older ones are cleared
// (decided 25 Nov. 2026), so an export still has the games that matter:
//  - the latest `keep` games (the setting, 40 by default);
//  - games with debug notes that have not been copied yet, until they are (also through the archive);
//  - games worth a second look (keepWhy): keep/2 of them, a moment first, then a record, help used / not solved, and an
//    unusual time, the latest first within each;
//  - the ordinary ones go first.
// The storage-full fallback can let go of the games worth a look (notable: false) and, last, of the noted ones (notes: false).
// Why a game is worth keeping, as letters: m a moment worth a second look, r a record, t an unusual time (faster or slower
// than 98 % of your normal), h help used or not solved; "-" an ordinary game. Worked out once, while the moves are there.
function keepWhy(g) {
  if (g.keepWhy) return g.keepWhy;
  if (!g.moves) return "";
  let w = "";
  try {
    const t = takeaway(g);
    if (t && t.moments && t.moments.length) w += "m";
  } catch (e) {}
  if (g.solved && !g.hints && games.some((x) => x !== g) && isRecordGame(g)) w += "r";
  const p = g.solved ? (expectedAfter(g) || {}).place : null;
  if (p != null && (p <= 0.02 || p >= 0.98)) w += "t";
  if (g.hints || g.revealed || !g.solved) w += "h";
  return (g.keepWhy = w || "-");
}
// The fastest solve without hints so far on that size and grade (at the time it was played)
function isRecordGame(g) {
  const prev = games.filter((x) => x.end < g.end && x.solved && !x.hints && x.rows === g.rows && x.cols === g.cols && gBand(x) === gBand(g));
  return prev.length > 0 && g.ms < Math.min(...prev.map((x) => x.ms));
}
function movesToClear(keep, { notable = true, notes = true } = {}) {
  const withMoves = games.filter((g) => g.moves),
    latest = new Set(withMoves.slice(-Math.max(1, keep))),
    rest = withMoves.filter((g) => !latest.has(g) && !(notes && hasNewNote(g)));
  // the games worth a second look that are kept: by what makes them worth it, then the latest first
  const rank = (g) => {
    const w = keepWhy(g);
    return w.includes("m") ? 0 : w.includes("r") ? 1 : w.includes("h") ? 2 : w.includes("t") ? 3 : 9;
  };
  const kept = new Set(
    notable
      ? rest
          .map((g, i) => ({ g, i, k: rank(g) }))
          .filter((x) => x.k < 9)
          .sort((a, b) => a.k - b.k || b.i - a.i)
          .slice(0, Math.floor(keep / 2))
          .map((x) => x.g)
      : [],
  );
  return rest.filter((g) => !kept.has(g));
}
function trimMoves(keep, opts) {
  const list = movesToClear(keep, opts);
  for (const g of list) {
    markErrors(g.moves);
    keepWhy(g); // stays with the summary
    if (!g.route || g.route.ctx === undefined) g.route = routeSummary(g.moves);
    delete g.moves;
  }
  return list.length;
}
// Storage: how much do the stored data take up, and how much of it is route details (moves)?
function storageInfo() {
  const keys = dataSizes(),
    total = Object.values(keys).reduce((s, x) => s + x, 0);
  const withMoves = games.filter((g) => g.moves);
  const movesLen = withMoves.reduce((s, g) => s + JSON.stringify(g.moves).length, 0);
  // What do the newest k games' moves cost? (for "frees about")
  const perGame = withMoves.map((g) => JSON.stringify(g.moves).length).reverse(); // newest first
  const keepCost = (k) => perGame.slice(0, k).reduce((s, x) => s + x, 0);
  return { total, keys, history: keys.history || 0, moves: movesLen, nMoves: withMoves.length, keepCost };
}
// Short times: tenths under 10 seconds, where 2 and 3 seconds are 50 % apart; otherwise m:ss
function fmtS(sec) {
  if (sec < 9.95) return tr("{s} s", { s: dec(Math.max(0, sec), 1) });
  sec = Math.round(sec);
  return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
}
// Times per technique level (seconds) for a game; older games without a summary are computed from the moves
function timesOf(g) {
  if (g.route && g.route.times) return g.route.times;
  if (!g.moves) return {};
  const o = {};
  g.moves.forEach((m) => {
    const L = moveLevel(m);
    if (L && judged(m) && m.cls !== "wrong") (o[L] = o[L] || []).push(Math.round(m.dt / 1000));
  });
  return o;
}
// Your normal search time per level from earlier games (at least 3 moves)
// Your typical seconds per level, so the route analysis can tell which way a long move most likely went
function typicalTimes() {
  const b = baseline(null),
    o = {};
  for (const L in b) o[L] = b[L].med;
  return o;
}
// Only games of the same scope (4×4 or not, core.js): the one left out (excludeId) decides it, else micro, else the board's
function baseline(excludeId, micro) {
  const ex = excludeId && micro == null ? games.find((g) => g.id === excludeId) : null,
    m = micro != null ? micro : ex ? isMicro(ex) : microNow();
  const all = {};
  games.forEach((g) => {
    if (g.id === excludeId || isMicro(g) !== m) return;
    const t = timesOf(g);
    for (const L in t) (all[L] = all[L] || []).push(...t[L]);
  });
  const out = {};
  for (const L in all) if (all[L].length >= 3) out[L] = { med: median(all[L]), n: all[L].length };
  return out;
}
// ---------- The route analysis's chart (7 Dec. 2026, chosen from mock-ups of 3 Dec.; before, each move's technique level
// over time, which said little when most moves were at the bottom, and one long search squeezed the rest). The route
// analysis is the map: your route against the plan, the puzzle's easiest route as it stood at the start (the grader's
// route, g.lv). Go through your game is the GPS (replay.js).
//   The race: your time so far against the expected time so far along the plan (the expected total spread over the plan's
//   steps by their reference times), by count: your 15th number against the plan's 15th step. The scale stays; no
//   labels inside (the times are elsewhere on the page).
//   Two strips, one slot per move: yours and the plan's, coloured by technique family (singles light to what-ifs dark;
//   wrong red; a hint and a number kept from a Suppose hollow).
//   An error on the board (a wrong number until its fix) is shaded, and the plan is faded there: your board was not
//   the plan's. A stop of the clock is a dashed line before the move whose search it cut; a Suppose a ring on your line.
//   A tap on a move opens it in Go through your game. Games without a plan (older ones) get no plan strip and no
//   expected line.
// Technique families on the strips: 1 singles, 2 neighbour elimination, 3 pairs and triples, 4 chains, 5 what-ifs
function famOf(L) {
  if (!L) return 0;
  if (L === TT.GUESS) return 5;
  const f = TT.family(L);
  return f === "whatif" ? 5 : f === "chain" ? 4 : L === TT.SINGLES ? 1 : L === TT.code("neighbour") ? 2 : 3;
}
const FAM_NAME = () => ["", tr("singles"), TT.lower(TT.code("neighbour")), tr("pairs and triples"), tr("chains"), tr("what-ifs")];
// The expected time so far after each step of the plan (seconds), or null
function planCum(g) {
  const lv = g.lv,
    ex = g.solved ? expectedAfter(g) : null;
  if (!lv || !lv.length || !ex || !(ex.median > 0)) return null;
  const n = lv.length,
    cells = g.rows * g.cols,
    w = lv.map((x, k) => {
      const L = Math.floor(x / 100);
      try {
        if (smFitted()) return smRef(L, x % 100, k / n, cells, 2, g.value);
      } catch (e) {}
      return (TT.rung(L) || 1) ** 2;
    }),
    sum = w.reduce((a, b) => a + b, 0);
  let acc = 0;
  return w.map((x) => (acc += (ex.median * x) / sum));
}
// One move's tooltip: which move, how long, and how it was judged
function moveTip(m, i, p) {
  const nm = "abcdefghij"[m.c % p.cols] + (Math.floor(m.c / p.cols) + 1),
    lv = m.cls === "wrong" || m.cls === "guess" ? 0 : moveLevel(m);
  const what = m.sup
    ? tr("kept from a Suppose")
    : m.amid
      ? tr("placed while an error was on the board, not judged")
      : m.unsure
        ? tr("placed after an error, not judged")
        : m.slip
          ? tr("mistap, fixed right away")
          : m.cls === "wrong" && m.follow
            ? tr("follow-up error")
            : m.early
              ? tr("needed anyway, done early")
              : ROUTE_CLS[m.cls].long;
  let tip = tr("Move {k} · {cell} = {v} · found after {time}: {what}", { k: i + 1, cell: nm, v: m.v, time: fmtS(m.dt / 1000), what });
  if (lv && m.cls !== "hint") tip += ` · ${TT.lower(lv)}`;
  if (m.avail && (m.cls !== "easy" || m.early) && m.cls !== "hint" && m.cls !== "wrong") tip += " · " + tr("easiest: {tech}", { tech: TT.lower(m.avail) });
  if (m.pzs) tip += " · " + tr("the clock stopped for {time}", { time: fmt(m.pzs.reduce((a, x) => a + x[1], 0)) });
  return tip;
}
function routeChart(g, p) {
  const list = g.moves,
    lv = g.lv && g.lv.length ? g.lv : null,
    cum = lv ? planCum(g) : null,
    N = Math.max(list.length, lv ? lv.length : 0),
    W = 330,
    X0 = 40,
    R = 6,
    T = 8,
    RH = 128, // the race
    SH = 11, // a strip
    yYou = T + RH + 12,
    yPlan = yYou + SH + 5,
    H = (lv ? yPlan + SH : yYou + SH) + 18;
  markErrors(list);
  const sw = (W - X0 - R) / Math.max(1, N),
    x = (i) => X0 + i * sw,
    tmax = Math.max(1, list.length ? list[list.length - 1].t / 1000 : 1, cum ? cum[cum.length - 1] : 0) * 1.04,
    y = (sec) => T + RH * (1 - sec / tmax);
  let s = `<svg class="trend race" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(tr("Your time so far against the expected time along the plan, with your moves and the plan's steps below"))}">`;
  // the scale: time on the left, moves under the strips
  const step = [10, 15, 30, 60, 120, 300, 600, 900, 1800].find((st) => tmax / st <= 4.5) || 3600;
  for (let v = 0; v <= tmax; v += step)
    s += `<line x1="${X0}" x2="${W - R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="var(--grid)" stroke-width="1"/><text x="${X0 - 6}" y="${(y(v) + 3.5).toFixed(1)}" font-size="10" text-anchor="end" fill="var(--mute)">${fmt(v * 1000)}</text>`;
  [0, Math.round(N / 2), N].forEach(
    (k, j) => (s += `<text x="${x(k).toFixed(1)}" y="${H - 4}" font-size="10" text-anchor="${j === 0 ? "start" : j === 2 ? "end" : "middle"}" fill="var(--mute)">${k}</text>`),
  );
  s += `<text x="${X0 - 6}" y="${yYou + SH - 2}" font-size="10" text-anchor="end" fill="var(--mute)">${esc(tr("You"))}</text>`;
  if (lv) s += `<text x="${X0 - 6}" y="${yPlan + SH - 2}" font-size="10" text-anchor="end" fill="var(--mute)">${esc(tr("Plan"))}</text>`;
  // errors on the board: from the wrong number to its fix (and its follow-on errors'), by move
  const faded = new Set();
  list.forEach((m, i) => {
    if (m.cls !== "wrong" || m.follow || m.slip || m.legacy) return;
    const ends = list.filter((z, j) => j === i || (z.cls === "wrong" && z.cause === i)).map((z) => (z.fixT === undefined ? Infinity : z.fixT)),
      fix = Math.max(...ends);
    let j = list.findIndex((z, k) => k > i && z.t >= fix);
    if (j < 0) j = fix === Infinity ? N : list.length;
    for (let k = i; k < j; k++) faded.add(k);
    s += `<rect x="${x(i).toFixed(1)}" y="${T}" width="${Math.max(1.5, x(j) - x(i)).toFixed(1)}" height="${(yYou + SH - T).toFixed(1)}" fill="var(--bad)" opacity="0.09"/>`;
  });
  // the expected time along the plan, and yours
  if (cum) s += `<polyline points="${X0},${y(0).toFixed(1)} ${cum.map((c, k) => x(k + 1).toFixed(1) + "," + y(c).toFixed(1)).join(" ")}" fill="none" stroke="var(--mute)" stroke-width="1.5" stroke-dasharray="4 3"/>`;
  s += `<polyline points="${X0},${y(0).toFixed(1)} ${list.map((m, i) => x(i + 1).toFixed(1) + "," + y(m.t / 1000).toFixed(1)).join(" ")}" fill="none" stroke="var(--you)" stroke-width="2" stroke-linejoin="round"/>`;
  // the stops of the clock, before the move whose search they cut, and the uses of Suppose, on your line
  list.forEach((m, i) => {
    if (m.pzs) s += `<line x1="${x(i).toFixed(1)}" x2="${x(i).toFixed(1)}" y1="${T}" y2="${yYou + SH}" stroke="var(--ink)" stroke-width="1" stroke-dasharray="2 2.5" opacity="0.55"/>`;
    if (m.sps) s += `<circle cx="${x(i + 1).toFixed(1)}" cy="${y(m.t / 1000).toFixed(1)}" r="4" fill="var(--cell)" stroke="var(--supA)" stroke-width="2"/>`;
  });
  // the strips
  const gap = sw > 4 ? 0.8 : 0.3,
    slot = (i, yy, fam, o = {}) =>
      o.hollow
        ? `<rect x="${(x(i) + gap / 2 + 0.6).toFixed(2)}" y="${yy + 0.6}" width="${Math.max(0.6, sw - gap - 1.2).toFixed(2)}" height="${SH - 1.2}" rx="1.5" fill="var(--cell)" stroke="${o.hollow}" stroke-width="1.2"/>`
        : `<rect x="${(x(i) + gap / 2).toFixed(2)}" y="${yy}" width="${Math.max(0.6, sw - gap).toFixed(2)}" height="${SH}" rx="1.5" fill="${o.fill || `var(--fam${fam})`}"${o.op ? ` opacity="${o.op}"` : ""}/>`;
  const seen = new Set();
  list.forEach((m, i) => {
    if (m.cls === "wrong") return (s += slot(i, yYou, 0, { fill: "var(--bad)", op: m.slip ? 0.5 : 0 }), seen.add("wrong"));
    if (m.sup) return (s += slot(i, yYou, 0, { hollow: "var(--supA)" }), seen.add("sup"));
    if (m.cls === "hint") return (s += slot(i, yYou, 0, { hollow: "var(--mute)" }), seen.add("hint"));
    const f = famOf(moveLevel(m) || m.avail) || 1;
    seen.add(f);
    s += slot(i, yYou, f);
  });
  if (lv)
    lv.forEach((code, k) => {
      const f = famOf(Math.floor(code / 100)) || 1;
      seen.add(f);
      s += slot(k, yPlan, f, faded.has(k) ? { op: 0.3 } : {});
    });
  // what a tap finds: each move's column (the race and your strip)
  list.forEach((m, i) => {
    s += `<rect x="${x(i).toFixed(1)}" y="${T}" width="${Math.max(6, sw).toFixed(1)}" height="${(yYou + SH - T).toFixed(1)}" fill="transparent" data-tip="${esc(moveTip(m, i, p))}" data-mi="${i}"/>`;
  });
  list.forEach((m, i) => {
    if (m.pzs)
      s += `<rect x="${(x(i) - 4).toFixed(1)}" y="${T}" width="8" height="10" fill="transparent" data-tip="${esc(tr("The clock stopped here for {time}: a break in the chain of thought.", { time: fmt(m.pzs.reduce((a, z) => a + z[1], 0)) }))}"/>`;
  });
  const fams = FAM_NAME(),
    lg = (sw2, t) => `<span>${sw2} ${esc(t)}</span>`;
  s +=
    `</svg><div class="legendrow racelg">` +
    lg(`<i class="lline"></i>`, tr("your time")) +
    (cum ? lg(`<i class="lline dash"></i>`, tr("expected")) : "") +
    [1, 2, 3, 4, 5]
      .filter((f) => seen.has(f))
      .map((f) => lg(`<i style="background:var(--fam${f})"></i>`, fams[f]))
      .join("") +
    (seen.has("wrong") ? lg(`<i style="background:var(--bad)"></i>`, tr("wrong")) : "") +
    (seen.has("hint") ? lg(`<i style="box-shadow:inset 0 0 0 1.5px var(--mute)"></i>`, tr("hint")) : "") +
    (seen.has("sup") || list.some((m) => m.sps) ? lg(`<i style="box-shadow:inset 0 0 0 1.5px var(--supA)"></i>`, tr("Suppose")) : "") +
    (faded.size ? lg(`<i style="background:color-mix(in srgb, var(--bad) 16%, transparent)"></i>`, tr("error on the board")) : "") +
    (list.some((m) => m.pzs) ? lg(`<i class="lline pz"></i>`, tr("the clock stopped")) : "") +
    `</div>` +
    (lv ? "" : `<p class="caveat">${tr("This game is from before the app kept the plan, so there is no plan to compare with.")}</p>`);
  return s;
}
// "Thought ahead": the number could not be seen directly at the easiest level, but follows once other numbers are placed first.
// The player has typically found those numbers in their head and gone on without writing them down. It is not a mistake.
const list2 = (arr) => (arr.length <= 1 ? arr.join("") : arr.slice(0, -1).join(", ") + " " + tr("and") + " " + arr[arr.length - 1]);
// back: opened from the solved sheet. Then Close leads back there, and there is a direct button to a new puzzle.
// ---------- What you can learn: lessons from the route
// A lesson is one easy number that was ready while you spent time on something else: harder moves, guesses, thinking ahead or a long
// search. All moves while the same number was ready are gathered into one lesson, so the same number is not shown several times.
// A long search for the easiest number itself (which was hard to spot) is also a lesson.
// Thinking ahead alone is not a lesson (it is not a mistake), a long search while many easy numbers were ready is a lapse
// (takeaway.js), and a move you were away for (route.js judgeMoves) is nothing. A lesson must have cost at least 8 seconds
// more than normal. Sorted by what it cost.
function routeLessons(g) {
  const list = g.moves;
  if (!list || !list.length) return [];
  markErrors(list);
  const base = baseline(g.id);
  const usual = (L) => (base[L] ? base[L].med : L === TT.SINGLES ? 4 : 8 * TT.rung(L) ** 2);

  const P2 = g.code ? routePuzzle(g) : null;
  const before = (i) => {
    if (!P2) return null;
    try {
      const k = boardBefore(P2, list, i);
      return k.unsure.length ? null : k;
    } catch (e) {
      return null;
    }
  };
  const easiestAt = (m, known) => {
    if (m.best) return { c: m.best.c, v: m.best.v, L: m.best.L, tech: m.best.tech };
    if (!known) return null;
    const h = P2.tu.easiest(known);
    return h ? { c: h.cell, v: h.v, L: h.hardestLevel, tech: h.hardest } : null;
  };
  const ownNumber = (m, known) => {
    const h = known ? P2.tu.explainMove(known, m.c, m.v) : null,
      L = moveLevel(m);
    // named after the explanation that is shown, when it is the same family (the what-ifs)
    return { c: m.c, v: m.v, L: h && tierOf(h.hardestLevel) === tierOf(L) ? h.hardestLevel : L, tech: h ? h.hardest : undefined };
  };
  // Was a number that already has a lesson still ready as one of the easiest? Then the move belongs to that lesson, even
  // when the hint engine would at that moment have pointed to another, equally easy number.
  const stillWaiting = (known, avail) =>
    out.find((L) => {
      if (!L.e || known[L.e.c]) return false;
      const r = P2.tu.routeMove(known, L.e.c, L.e.v);
      return r && !TT.harder(r.direct, avail);
    });
  const byKey = new Map(),
    out = [];
  list.forEach((m, i) => {
    if (!judged(m) || m.cls === "wrong" || !(m.dt > 0)) return;
    const kind = m.cls === "harder" || m.cls === "guess" || m.cls === "ahead" ? m.cls : null;
    const stuck = !!m.stuck && !isLapse(m); // a lapse on an easy number is shown as such (takeaway.js)
    if (!kind && !stuck) return;
    const known = before(i);
    // Your own move was one of the easiest: the long search was for it, not for another number that was just as easy
    const own = m.cls === "easy";
    let L = known && !own ? stillWaiting(known, m.avail) : null;
    const e = L ? L.e : own ? ownNumber(m, known) : easiestAt(m, known);
    if (!e && !kind) return;
    const self = !!e && m.c === e.c && m.v === e.v;
    if (self && !stuck) return; // found the easy number (by a detour in the head) without searching long: nothing to learn
    const key = e ? e.c * 16 + e.v : "m" + i;
    L = L || byKey.get(key);
    if (!L) {
      L = { e, avail: m.avail, nAvail: m.nAvail, parts: [], cost: 0, spent: 0, self: 0, selfDt: 0, real: false };
      byKey.set(key, L);
      out.push(L);
    }
    // a long search that ended in thinking ahead is still a long search while the number was ready
    const sec = m.dt / 1000,
      type = self ? "self" : kind === "ahead" && stuck ? "search" : kind || "search";
    L.parts.push({ i, type, sec });
    if (type === "self") (L.self = i + 1), (L.selfDt = sec);
    else L.spent += sec;
    if (type !== "ahead") {
      L.real = true;
      L.cost += Math.max(0, sec - usual(m.avail));
    }
  });
  out.forEach((L) => {
    const others = L.parts.filter((x) => x.type !== "self");
    L.board = others.length ? others[0].i : L.parts[0].i;
    // your move against the easy number; or (a long search for the easy number itself) the number and the others just as easy,
    // or only the number if it was the only one
    L.mode = others.length ? "cmp" : L.nAvail > 1 ? "easy" : "one";
    if (L.e && !L.self) {
      const last = L.parts[L.parts.length - 1].i,
        j = list.findIndex((x, k) => k > last && x.c === L.e.c && x.v === L.e.v);
      if (j >= 0) L.found = { k: j + 1, hint: list[j].cls === "hint" };
    }
  });
  return out.filter((L) => L.real && L.cost >= 8).sort((a, b) => b.cost - a.cost);
}
// ---------- Advice for an overlooked easy number (naked/hidden single), from what made exactly that number easy to see
// In order of priority: your own move just before opened it up; the number was almost finished on the board (Sudoku); the house was
// almost full; the cell saw all other numbers; the number could only go in one place in the house. Gives null if the number was not direct.
function spotTip(g, e, i) {
  const P2 = g.code ? routePuzzle(g) : null;
  if (!P2 || !e) return null;
  const list = g.moves;
  const M = P2.M || (P2.M = boardModel(P2.G, P2.d.region));
  const nm = (c) => "abcdefghij"[c % P2.d.cols] + (Math.floor(c / P2.d.cols) + 1);
  const at = (j) => {
    try {
      const k = boardBefore(P2, list, j);
      return k.unsure.length ? null : k;
    } catch (er) {
      return null;
    }
  };
  // direct: naked single, or hidden single in a house (hidden: the houses where that is the case)
  const direct = (known, c, v) => {
    if (known[c] || v > M.size[c]) return null;
    const seen = new Set(M.peers[c].map((x) => known[x]).filter(Boolean));
    const naked = !seen.has(v) && [...Array(M.size[c]).keys()].every((k) => k + 1 === v || seen.has(k + 1));
    const hidden = M.unitsOf[c].filter((u) =>
      M.RC[u].every((x) => x === c || known[x] || v > M.size[x] || M.peers[x].some((y) => known[y] === v)),
    );
    return seen.has(v) ? null : naked || hidden.length ? { naked, hidden } : null;
  };
  const known = at(i);
  if (!known) return null;
  const d = direct(known, e.c, e.v);
  if (!d) return null;
  // 1. opened by one of your three latest numbers
  for (let j = i - 1; j >= Math.max(0, i - 3); j--) {
    const kb = at(j);
    if (!kb) break;
    if (direct(kb, e.c, e.v)) continue; // was already ready before move j
    const m = list[j]; // move j made it possible; only your own correct number gives the advice
    if (m.cls !== "wrong" && m.cls !== "hint" && m.v === P2.sol[m.c])
      return (
        (settings.coords
          ? tr("It became possible when you placed {cell} = {v}.", { cell: nm(m.c), v: m.v })
          : tr("Your {v} just before made it possible.", { v: m.v })) +
        " " +
        GAME.followTip
      );
    break;
  }
  // 2. the number was almost finished on the board
  const n = M.size[e.c];
  const placed = known.filter((x) => x === e.v).length;
  if (GAME.digitTip && placed >= n - 2) return tr("{v} was already placed {k} of {n} times.", { v: e.v, k: placed, n }) + " " + GAME.digitTip;
  // 3. an almost full house
  const houses = d.hidden.length ? d.hidden : M.unitsOf[e.c];
  const free = (u) => M.RC[u].filter((x) => !known[x]).length;
  const u = houses.reduce((a, b) => (free(b) < free(a) ? b : a));
  const houseTxt = settings.coords ? M.unitName(u, nm, list2) : theHouse(M, u);
  if (free(u) <= 3)
    return (
      (free(u) === 1
        ? tr("{house} had only one empty cell.", { house: cap(houseTxt) })
        : tr("{house} had only {k} empty cells.", { house: cap(houseTxt), k: free(u) })) +
      " " +
      GAME.fullTip
    );
  // 4. how it could be seen
  if (!settings.coords)
    return d.naked
      ? tr("It could only be {v}: all other numbers were already around it.", { v: e.v }) + " " + GAME.nakedTip
      : tr("In {house}, {v} could only go there.", { house: houseTxt, v: e.v }) + " " + GAME.hiddenTip;
  if (d.naked) return tr("{cell} could only be {v}: all other numbers were already around it.", { cell: nm(e.c), v: e.v }) + " " + GAME.nakedTip;
  return tr("In {house}, {v} could only go in {cell}.", { house: houseTxt, v: e.v, cell: nm(e.c) }) + " " + GAME.hiddenTip;
}
// What you spent the time on while the number was ready: "2 harder moves and a long search"
function lessonParts(L) {
  const n = (t) => L.parts.filter((x) => x.type === t).length;
  const a = [];
  const h = n("harder"),
    gs = n("guess"),
    se = n("search"),
    ah = n("ahead");
  if (h) a.push(h === 1 ? tr("a harder move") : tr("{n} harder moves", { n: h }));
  if (gs) a.push(gs === 1 ? tr("a guess") : tr("{n} guesses", { n: gs }));
  if (se) a.push(se === 1 ? tr("a long search") : tr("{n} long searches", { n: se }));
  if (ah) a.push(ah === 1 ? tr("a move thought ahead") : tr("{n} moves thought ahead", { n: ah }));
  return list2(a);
}
// One lesson, short: the number and the technique, what happened (one line), the advice (only the first time for the technique) and the board folded
function lessonHtml(g, L, nm, tipShown) {
  const base = baseline(g.id);
  const m0 = g.moves[L.parts[0].i];
  const lvl = L.e ? L.e.L : m0.avail;
  // the board is folded away: the number and its technique, the cell's name only when you asked for names
  const hc = L.e ? L.e.c : m0.c,
    hv = L.e ? L.e.v : m0.v,
    head = (settings.coords ? `${nm(hc)} = ${hv}` : tr("A {v}", { v: hv })) + ` · ${esc(TT.lower(L.e ? lvl : m0.avail))}`;
  const facts = [];
  if (L.parts.some((x) => x.type !== "self")) facts.push(tr("Waiting during {parts}", { parts: lessonParts(L) }));
  if (L.self) facts.push(base[lvl] ? tr("Searched for it (usually {usual})", { usual: fmtS(base[lvl].med) }) : tr("Searched for it"));
  if (L.nAvail === 1) facts.push(tr("the only number at that level"));
  else if (L.nAvail > 1 && !L.self) facts.push(tr("{n} numbers were waiting", { n: L.nAvail }));
  if (L.found) facts.push(L.found.hint ? tr("placed with a hint") : tr("found later"));
  let tip = "";
  const spot = lvl === 1 && L.e ? spotTip(g, L.e, L.parts[0].i) : null;
  if (spot) tip = `<p class="lstip"><b>${tr("Next time")}</b> ${spot}</p>`;
  else if (TT.tip(lvl) && !tipShown.has(lvl)) {
    tipShown.add(lvl);
    tip = `<p class="lstip"><b>${tr("Next time")}</b> ${TT.tip(lvl)}</p>`;
  }
  const guide = L.e && GAME.guide && TT.guide(L.e.tech) ? `<button class="link" type="button" data-guide="${L.e.tech}">${tr("Read about {tech} in the guide", { tech: inText(TT.label(L.e.tech)) })}</button>` : "";
  return (
    `<div class="lshead"><b class="k">${head}</b><span class="lstime">${fmt((L.spent + L.selfDt) * 1000)}</span></div>` +
    `<p class="lsfacts">${facts.join(" · ")}</p>` +
    tip +
    (g.code ? `<details class="lsfold"><summary>${tr("See it on the board")}</summary>${mboardSlot(g, { i: L.board }, L.mode)}${guide}</details>` : "")
  );
}
// Short version for "Next time" after solving
function lessonShort(L, nm, g) {
  const e = L.e;
  if (!e) return null;
  const tech = TT.lower(e.L);
  const tip = (e.L === TT.SINGLES && g && spotTip(g, e, L.parts[0].i)) || TT.tip(e.L);
  // the board is folded away here: the number and its technique, not the cell's name (unless you asked for names)
  return (
    (L.parts.some((x) => x.type !== "self")
      ? settings.coords
        ? tr("{cell} = {v} ({tech}) was waiting during {parts}.", { cell: nm(e.c), v: e.v, tech, parts: lessonParts(L) })
        : tr("A {v} ({tech}) was waiting during {parts}.", { v: e.v, tech, parts: lessonParts(L) })
      : settings.coords
        ? tr("You searched {time} for {cell} = {v} ({tech}).", { cell: nm(e.c), v: e.v, tech, time: fmt(L.selfDt * 1000) })
        : tr("You searched {time} for a {v} ({tech}).", { v: e.v, tech, time: fmt(L.selfDt * 1000) })) +
    (tip ? " " + tip : "")
  );
}
function showRoute(g, back) {
  const list = g.moves,
    r = g.route || routeSummary(list),
    p = { cols: g.cols };
  const nm = (c) => "abcdefghij"[c % g.cols] + (Math.floor(c / g.cols) + 1);
  // Error episodes: a main error with follow-on errors and the numbers placed meanwhile
  const episodes = list
    .map((m, i) => Object.assign({ i }, m))
    .filter((m) => m.cls === "wrong" && !m.follow && !m.slip)
    .map((m) => {
      const follow = list.map((x, j) => Object.assign({ i: j }, x)).filter((x) => x.cls === "wrong" && x.follow && x.cause === m.i);
      const amid = list.filter((x) => x.amid && x.cause === m.i).length;
      const ends = [m, ...follow].map((x) => x.fixT);
      const fixed = ends.every((t) => t !== undefined) ? Math.max(...ends) : null;
      return { m, follow, amid, fixed };
    });
  // "Time per technique" (a table of median times) went on 7 Dec. 2026: the race shows the time against the plan, and
  // the times per technique are in the statistics. The lapses stay: they are moments the chart does not name.
  // What you can learn: one lesson per overlooked easy number (see routeLessons). The three most important are shown, the rest under "More".
  const lessons = routeLessons(g),
    tipShown = new Set();

  // The main points, short and in the order they matter
  const key = [];
  if (episodes.length) {
    const nf = episodes.reduce((t, e) => t + e.follow.length, 0),
      na = episodes.reduce((t, e) => t + e.amid, 0);
    key.push(
      (episodes.length === 1 ? tr("<b>1 error</b>") : tr("<b>{n} errors</b>", { n: episodes.length })) +
        (nf ? (nf === 1 ? tr(", 1 follow-on error") : tr(", {n} follow-on errors", { n: nf })) : "") +
        ".",
    );
  }
  // the bookkeeping (what was not counted) is a note at the bottom, not a key point (3 Dec. 2026)
  const books = [];
  const nc = list.reduce((a, m) => a + (m.chk || 0), 0);
  if (nc) books.push(nc === 1 ? tr("Errors shown once (counts as a hint).") : tr("Errors shown {n} times (counts as hints).", { n: nc }));
  const ns = list.filter((m) => m.slip).length;
  if (ns) books.push(ns === 1 ? tr("1 slip (does not count).") : tr("{n} slips (do not count).", { n: ns }));
  const nu = list.filter((m) => m.unsure).length;
  if (nu)
    books.push(
      (nu === 1 ? tr("1 move after an error is not judged.") : tr("{n} moves after an error are not judged.", { n: nu })) +
        " " +
        tr("The game is from an older version that did not save erasures, so it is not known what the board looked like."),
    );
  if (lessons.length)
    key.push(lessons.length === 1 ? tr("<b>1 overlooked number.</b>") : tr("<b>{n} overlooked numbers.</b>", { n: lessons.length }));
  if (r.ahead) key.push(r.ahead === 1 ? tr("You thought ahead once and got it right.") : tr("You thought ahead {n} times and got it right.", { n: r.ahead }));
  if (r.guess) key.push(r.guess === 1 ? tr("1 guess that worked out.") : tr("{n} guesses that worked out.", { n: r.guess }));
  if (r.hints) key.push(r.hints === 1 ? tr("1 number placed with a hint.") : tr("{n} numbers placed with a hint.", { n: r.hints }));
  const nSup = list.reduce((a, m) => a + (m.sps ? m.sps.length : 0), 0),
    nKept = list.filter((m) => m.sup).length;
  if (nSup)
    key.push(
      (nSup === 1 ? tr("You used Suppose once.") : tr("You used Suppose {n} times.", { n: nSup })) +
        (nKept ? " " + (nKept === 1 ? tr("1 number kept from it.") : tr("{n} numbers kept from it.", { n: nKept })) : ""),
    );

  // What was wrong with an error, short (without advice): e.g. "It touched g2 = 1."
  const P2e = g.code ? routePuzzle(g) : null;
  const errWhat = (m) => {
    if (!P2e) return "";
    try {
      const known = boardBefore(P2e, list, m.i);
      if (known.unsure.length) return "";
      const vis = known.slice();
      known.wrong.forEach(([c, v]) => (vis[c] = v));
      return GAME.ruleBreak(P2e, vis, m.c, m.v, settings.coords ? nm : null, true) || tr("Nothing on the board ruled it out directly.");
    } catch (er) {
      return "";
    }
  };
  const epText = (e) =>
    `<div class="lshead"><b class="k">${settings.coords ? nm(e.m.c) + " = " + e.m.v : tr("A wrong {v}", { v: e.m.v })}</b><span class="lstime">${tr("move {k}", { k: e.m.i + 1 })}</span></div>` +
    `<p class="lsfacts">${[
      errWhat(e.m),
      e.m.legacy ? "" : e.fixed !== null ? tr("Fixed after {time}.", { time: fmt(e.fixed - e.m.t) }) : tr("Not fixed."),
      e.m.shown ? tr("Found with “Check for errors”.") : "",
      e.follow.length ? (e.follow.length === 1 ? tr("1 follow-on error.") : tr("{n} follow-on errors.", { n: e.follow.length })) : "",
      e.amid ? (e.amid === 1 ? tr("1 correct number placed meanwhile is not judged.") : tr("{n} correct numbers placed meanwhile are not judged.", { n: e.amid })) : "",
    ]
      .filter(Boolean)
      .join(" ")}</p>` +
    (g.code ? `<details class="lsfold"><summary>${tr("See it on the board")}</summary>${mboardSlot(g, e.m, "err")}</details>` : "");
  const section = (title, count, body, open) =>
    `<details class="rdet"${open ? " open" : ""}><summary><span>${title}</span>${count !== "" ? `<small>${count}</small>` : ""}</summary>${body}</details>`;
  const lapses = concRouteHtml(g, nm);
  const nLapse = list.filter((m) => judged(m) && isLapse(m)).length;

  openSheet(
    `<h2>${tr("Your solving route")}</h2><p class="sub" style="color:var(--mute)">${esc(BAND[gBand(g)])} ${dec(gradeFor(g))} · ${g.cols}×${g.rows} · ${new Date(g.end).toLocaleDateString(LOCALE, { day: "numeric", month: "short" })} · ${fmt(g.ms)}</p>` +
      // what you can do here first: step through your own game with the hint at each move; the share of easiest moves is a
      // line, not a big number (3 Dec. 2026)
      (g.code ? `<button class="primary rpbtn" type="button" id="rtReplay"><svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC.replay}</svg>${tr("Go through your game")}</button>` : "") +
      `<ul class="keypts"><li>${r.n ? tr("{a} of {n} moves were one of the easiest available.", { a: r.easy, n: r.n }) : tr("No moves to judge.")}</li>${key.map((t) => `<li>${t}</li>`).join("")}</ul>` +
      routeChart(g, p) +
      (g.code ? `<p class="caveat rptap">${tr("Tap a move to open it in Go through your game.")}</p>` : "") +
      `<div class="rsecs">` +
      (episodes.length ? section(tr("Errors"), episodes.length, `<ul class="notable lessons">${episodes.map((e) => `<li>${epText(e)}</li>`).join("")}</ul>`, true) : "") +
      (lessons.length
        ? section(
            tr("What you can learn"),
            lessons.length,
            `<ul class="notable lessons">${lessons
              .slice(0, 3)
              .map((L) => `<li>${lessonHtml(g, L, nm, tipShown)}</li>`)
              .join("")}</ul>` +
              (lessons.length > 3
                ? `<details class="rdet more"><summary><span>${tr("More")}</span><small>${lessons.length - 3}</small></summary><ul class="notable lessons">${lessons
                    .slice(3)
                    .map((L) => `<li>${lessonHtml(g, L, nm, tipShown)}</li>`)
                    .join("")}</ul></details>`
                : ""),
            true,
          )
        : "") +
      (nLapse ? section(tr("Lapses in concentration"), nLapse, lapses) : "") +
      tldr(
        esc(tr("Your time against the plan's.")),
        [
          tr("The solid line is your time so far, the dashed one the expected time along the plan: the puzzle's easiest route as it stood at the start. Where the solid line runs above the dashed one, you were slower than expected. Below them, your moves and the plan's steps, one slot each, coloured by technique."),
          tr("Go through your game answers another question: at each of your moves, the easiest way from where you were (the hint)."),
          tr("The analysis only knows the numbers you wrote and when. Time is measured from the previous number, so if you found two numbers at once, the second looks quick, and time spent on pencil notes is included. A “harder” move may also have been found another way."),
          tr("An error counts once, even if it leads to more wrong numbers. Numbers placed while a wrong number is on the board are not judged, because they were found from a wrong position."),
        ]
          .map(esc)
          .join(" "),
        "rnote",
      ) +
      `</div>` +
      (books.length ? `<p class="caveat">${books.join(" ")}</p>` : "") +
      (back
        ? `<div class="actions"><button class="primary big" type="button" id="rtNew">${tr("New puzzle")} · ${esc(BAND[ui.level])}</button>` +
          `<div class="actions row2" style="margin:0"><button class="secondary" type="button" id="rtAgain">${tr("Play again")}</button><button class="secondary" type="button" id="rtClose">${tr("Back")}</button></div></div>`
        : `<div class="actions row2"><button class="secondary" type="button" id="rtAgain">${tr("Play again")}</button><button class="primary" type="button" id="rtClose">${tr("Close")}</button></div>`) +
      noteLink("route"),
    (b2) => {
      bindMboards(b2, g);
      b2.querySelectorAll("[data-guide]").forEach((b) => (b.onclick = () => openGuide(+b.dataset.guide)));
      bindNoteLinks(b2, g, () => showRoute(g, back));
      b2.querySelector("#rtClose").onclick = closeSheet;
      const leave = (f) => {
        sheetOnClose = null; // not back to the solved sheet when you move on
        closeSheet();
        setTimeout(f, 280);
      };
      b2.querySelector("#rtAgain").onclick = () => leave(() => replaceGame(() => importCode(g.code, { replay: true })));
      // your own game, move by move: from the button at the move you choose in the chart
      const replay = (i) => {
        sheetOnClose = null;
        closeSheet();
        setTimeout(() => showReplay(g, () => showRoute(g, back), i), 280);
      };
      const rb = b2.querySelector("#rtReplay");
      if (rb) rb.onclick = () => replay(list.findIndex((m) => replayMark(m)));
      const chart = g.code && b2.querySelector("svg.trend");
      if (chart)
        chart.addEventListener("click", (e) => {
          const t = (e.target.closest && e.target.closest("[data-mi]")) || nearestTip(e);
          if (!t || t.dataset.mi == null) return;
          hideTip();
          replay(+t.dataset.mi);
        });
      if (back) b2.querySelector("#rtNew").onclick = () => leave(generateFromUi);
    },
    back ? () => setTimeout(back, 280) : null,
  );
}
// ---------- The board at a harder move: what you did, and what was easier at that moment
// The board is rebuilt from the puzzle code and your correct numbers before the move. Both explanations are made by the hint engine.
// mode "cmp": your move against the easiest move at that moment. mode "easy": your move and all the easy numbers that could be taken.
const mboardSlot = (g, m, mode = "cmp") => (g.code ? `<div class="mboard" data-mi="${m.i}" data-mode="${mode}"><span class="mbwait">${tr("Drawing the board …")}</span></div>` : "");
const ROUTE_PUZ = {};
function routePuzzle(g) {
  if (ROUTE_PUZ[g.id]) return ROUTE_PUZ[g.id];
  const d = decodePuzzle(g.code),
    G2 = E.makeGeometry(d.rows, d.cols),
    u = E.createSolver(G2, d.region).uniqueSolution(d.givens);
  if (!u.solution) return null;
  const size = {};
  d.region.forEach((r) => (size[r] = (size[r] || 0) + 1));
  return (ROUTE_PUZ[g.id] = { d, G: G2, sol: Array.from(u.solution), tu: createTutor(G2, d.region), maxR: Math.max(...Object.values(size)) });
}
// The board just before move i. Newer games store it exactly (b). Older games are rebuilt from the placed numbers; the eraser,
// undo and "start over" are not stored there, so a number that is placed again later in the same cell may have been gone
// in between. Those cells are uncertain (unsure), and then the board is not drawn.
// Result: correct numbers (for the hint engine) with .wrong = [[cell, number]] for wrong numbers on the board and .unsure = [cells].
function boardBefore(P2, list, i) {
  const k = P2.d.givens.slice(),
    wrong = [],
    unsure = [];
  const b = list[i].b;
  if (b && b.length === k.length) {
    for (let c = 0; c < k.length; c++) {
      const v = +b[c];
      if (!v || k[c]) continue;
      if (v === P2.sol[c]) k[c] = v;
      else wrong.push([c, v]);
    }
  } else {
    for (let j = 0; j < i; j++) {
      const x = list[j];
      if (x.v === P2.sol[x.c] && !k[x.c]) k[x.c] = x.v;
    }
    (list[i].er || []).forEach((c) => (k[c] = P2.d.givens[c] || 0)); // erased again
    if (!P2.d.givens[list[i].c]) k[list[i].c] = 0; // the cell being filled now was empty (or had a wrong number)
    for (let j = i; j < list.length; j++) {
      const x = list[j];
      if (x.v === P2.sol[x.c] && k[x.c] && !P2.d.givens[x.c] && !(list[i].er || []).includes(x.c) && unsure.indexOf(x.c) < 0 && j !== i) unsure.push(x.c);
    }
  }
  k.wrong = wrong;
  k.unsure = unsure;
  return k;
}
// The part of the explanation that shows what decides it: the step with the hardest technique, or the number itself for simple moves
function keyView(h) {
  const steps = h.views.filter((v) => !v.nudge && !v.final);
  if (!steps.length) return h.views[h.views.length - 1];
  const hard = steps.filter((v) => v.tech === h.hardest);
  const kv = (hard.length ? hard[hard.length - 1] : steps[steps.length - 1]) || steps[0];
  // For a what-if, the assumption (with the assumed numbers on the board) says more than the conclusion alone. Its text
  // already ends with the contradiction, so the conclusion is not repeated.
  const prev = h.views[h.views.indexOf(kv) - 1];
  if (prev && prev.hypo && prev.tech === kv.tech && !kv.hypo) return prev;
  return kv;
}
// All the steps of an explanation, for stepping through them on a board: without the opening nudge, and without the
// conclusion after a what-if (the what-if's own text ends with it)
function stepViews(h, nudge) {
  const out = [];
  h.views.forEach((v, i) => {
    const prev = h.views[i - 1];
    if ((v.nudge && !nudge) || (prev && prev.hypo && !v.hypo && !v.final && v.tech === prev.tech)) return;
    out.push(v);
  });
  return out.length ? out : [h.views[h.views.length - 1]];
}
// An explanation on the board, one step at a time (‹ 1 / 3 ›) when it has more than one. The number it ends in (mark) is
// circled on the last step only, so an assumption in the same cell can be seen on the steps before. The arrows are
// handled for the whole page (below), so the boards work wherever they are drawn.
// opts.nudge: start with the hint's nudge, as in the game (the replay after the game)
function stepsHtml(P2, known, h, mark, head = {}, opts = {}) {
  if (!h) return miniBoard(P2, known, null, mark, head);
  const vs = stepViews(h, opts.nudge),
    n = vs.length;
  const text = (v) => (viewText(v) ? viewLegend(v) + `<p class="mbtext">${v.title && n > 1 ? `<b>${esc(v.title)}</b> ` : ""}${esc(viewText(v))}</p>` : "");
  if (n === 1) return miniBoard(P2, known, vs[0], mark, head) + text(vs[0]);
  const nav = (k) =>
    `<div class="mbstepnav"><button type="button" data-mbstep="-1" aria-label="${esc(tr("Previous step"))}"${k ? "" : " disabled"}>‹</button>` +
    `<span>${tr("Step {k} of {n}", { k: k + 1, n })}</span>` +
    `<button type="button" data-mbstep="1" aria-label="${esc(tr("Next step"))}"${k === n - 1 ? " disabled" : ""}>›</button></div>`;
  return (
    `<div class="mbsteps" data-k="0">` +
    vs.map((v, k) => `<div class="mbstep"${k ? " hidden" : ""}>${miniBoard(P2, known, v, k === n - 1 ? mark : null, head)}${nav(k)}${text(v)}</div>`).join("") +
    `</div>`
  );
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-mbstep]");
  if (!b) return;
  const box = b.closest(".mbsteps"),
    st = [...box.querySelectorAll(":scope > .mbstep")],
    k = Math.max(0, Math.min(st.length - 1, +box.dataset.k + +b.dataset.mbstep));
  st.forEach((x, j) => (x.hidden = j !== k));
  box.dataset.k = k;
});
// A small board (practice, after the game, the route analysis), drawn by the shared drawing code (draw.js).
// known: the numbers (with .wrong = [[cell, number]] for wrong numbers on the board, shown in red); hv: a hint view (pattern,
// target, bad, options with strikes, an assumption); mark: circled number(s) {c, v, col}; head: numbers placed in your head.
// opts: color = {cell: colour} for your numbers, corner = {cell: colour} for a small corner, label = description.
function miniBoard(P2, known, hv, mark, head = {}, opts = {}) {
  const marks = Array.isArray(mark) ? mark : mark ? [mark] : [],
    values = known.slice(),
    color = Object.assign({}, opts.color);
  (known.wrong || []).forEach(([c, v]) => {
    if (values[c] || marks.some((k) => k.c === c)) return;
    values[c] = v;
    color[c] = "var(--bad)";
  });
  return boardSvg(
    { rows: P2.d.rows, cols: P2.d.cols, region: P2.d.region, givens: P2.d.givens, values, color, maxR: P2.maxR },
    Object.assign(viewLayers(hv), {
      head,
      marks,
      corner: opts.corner,
      label: opts.label || (hv && hv.text) || undefined, // screen readers get the explanation with cell names
    }),
  );
}
function mboardHtml(g, i, mode) {
  const P2 = routePuzzle(g);
  if (!P2) return "";
  const list = g.moves,
    m = list[i],
    known = boardBefore(P2, list, i);
  const nm = (c) => "abcdefghij"[c % P2.d.cols] + (Math.floor(c / P2.d.cols) + 1);
  if (known.unsure.length)
    return `<p class="mbnote">${tr("The board cannot be drawn reliably here. The game is from before the app saved the whole board, and some numbers were erased or undone along the way ({cells}), so it is not known whether they were there.", { cells: list2(known.unsure.slice(0, 4).map(nm)) + (known.unsure.length > 4 ? " " + tr("and more") : "") })}</p>`;
  if (mode === "err") {
    // An error: what you placed, and what should have been there (with an explanation, if it could be seen without guessing)
    const right = P2.sol[m.c],
      h = P2.tu.explainMove(known, m.c, right),
      alt = h ? null : P2.tu.easiest(known);
    const hh = h || alt;
    const left =
      `<figure class="mbcol"><figcaption><b style="color:var(--bad)">${tr("What you placed")}</b><br>${cvTag(nm, m.c, m.v, "var(--bad)")}</figcaption>` +
      miniBoard(P2, known, null, { c: m.c, v: m.v, col: "var(--bad)" }) +
      `</figure>`;
    const rightCol = hh
      ? `<figure class="mbcol"><figcaption><b style="color:var(--you)">${h ? tr("The right number") : tr("The easiest move then")}</b><br>${cvTag(nm, hh.cell, hh.v, "var(--you)")} · ${esc(TT.lower(hh.hardestLevel))}</figcaption>` +
        stepsHtml(P2, known, hh, { c: hh.cell, v: hh.v, col: "var(--you)" }) +
        `</figure>`
      : "";
    return `<div class="mbpair">${left}${rightCol}</div>`;
  }
  // The only number that could be found: only that and the explanation
  const onlyOne = () => {
    const mine = P2.tu.explainMove(known, m.c, m.v);
    return (
      `<div class="mbpair one"><figure class="mbcol"><figcaption><b style="color:var(--you)">${tr("How it could be found")}</b><br>${cvTag(nm, m.c, m.v, "var(--you)")}${mine ? " · " + esc(TT.lower(mine.hardestLevel)) : ""}</figcaption>` +
      stepsHtml(P2, known, mine, { c: m.c, v: m.v, col: "var(--you)" }) +
      `</figure></div>`
    );
  };
  if (mode === "one") return onlyOne();
  if (mode === "easy") {
    // A number that took long while others were just as easy: what you found, and the others ready at the same level
    // (easy numbers, or the numbers the easiest technique gave). With none to show, only your number and how to see it.
    const ready = P2.tu.readyList(known),
      others = ready.list.filter(([c]) => c !== m.c);
    if (!others.length) return onlyOne();
    const mine = P2.tu.explainMove(known, m.c, m.v);
    const left =
      `<figure class="mbcol"><figcaption><b style="color:var(--warnText)">${tr("What you found")}</b><br>${cvTag(nm, m.c, m.v, "var(--warnText)")}${mine ? " · " + esc(TT.lower(mine.hardestLevel)) : ""}</figcaption>` +
      stepsHtml(P2, known, mine, { c: m.c, v: m.v, col: "var(--warn)" }) +
      `</figure>`;
    const right =
      `<figure class="mbcol"><figcaption><b style="color:var(--you)">${TT.beyond(ready.level) ? tr("Just as easy then") : tr("Easy numbers then")}</b><br>${others.length === 1 ? tr("One other to choose") : tr("{n} others to choose from", { n: others.length })}</figcaption>` +
      miniBoard(
        P2,
        known,
        null,
        others.map(([c, v]) => ({ c, v, col: "var(--you)" })).concat([{ c: m.c, v: m.v, col: "var(--warn)" }]),
      ) +
      `<p class="mbtext">${TT.beyond(ready.level) ? tr("All the numbers that could be found with {tech} at that moment.", { tech: TT.lower(ready.level) }) : GAME.directAll}</p></figure>`;
    return `<div class="mbpair">${left}${right}</div>`;
  }
  // Could the move be found more easily by placing other numbers in your head first (thought ahead)? Then that route is shown,
  // and the hardest step on the route is the one that is drawn.
  const r = P2.tu.routeMove(known, m.c, m.v),
    head = {};
  let mine,
    extra = "",
    lvl = null;
  if (r && r.ahead && TT.harder(r.direct, r.ahead.level) && !m.aheadSlow) {
    const kk = known.slice();
    let best = null;
    for (const [c, v] of r.ahead.via) {
      const h = P2.tu.explainMove(kk, c, v);
      if (h && (!best || TT.harder(h.hardestLevel, best.h.hardestLevel))) best = { h, c, v };
      kk[c] = v;
      head[c] = v;
    }
    const fin = P2.tu.explainMove(kk, m.c, m.v);
    const vs = r.ahead.via.map(([c, v]) => nm(c) + " = " + v),
      viaTxt = list2(vs.slice(0, 4)) + (vs.length > 4 ? " " + tr("and more") : "");
    lvl = r.ahead.level;
    if (best && fin && TT.harder(best.h.hardestLevel, fin.hardestLevel)) {
      mine = best.h;
      extra =
        "<br>" +
        (settings.coords
          ? tr("first {via} in your head ({tech}), then {cell} ({tech2})", {
              via: viaTxt,
              tech: TT.lower(best.h.hardestLevel),
              cell: nm(m.c),
              tech2: TT.lower(fin.hardestLevel),
            })
          : tr("first the dashed numbers in your head ({tech}), then this one ({tech2})", {
              tech: TT.lower(best.h.hardestLevel),
              tech2: TT.lower(fin.hardestLevel),
            }));
    } else {
      mine = fin;
      extra = "<br>" + (settings.coords ? tr("after {via} in your head", { via: viaTxt }) : tr("after the dashed numbers in your head"));
    }
  } else {
    mine = P2.tu.explainMove(known, m.c, m.v);
    // it took too long for the route in your head, so it is counted as seen directly; the easier route is still named
    if (m.aheadSlow && r && r.ahead) {
      const vs = r.ahead.via.map(([c, v]) => nm(c) + " = " + v);
      extra = "<br>" + tr("Easier: first {via} in your head", { via: list2(vs.slice(0, 4)) + (vs.length > 4 ? " " + tr("and more") : "") });
    }
  }
  const easy = P2.tu.easiest(known);
  // least: your own number. The app cannot see how you found it, only the easiest route to it: "at least {technique}"
  const panel = (h, col, title, c, v, hd, extra, L, least) => {
    const tcol = col === "var(--warn)" ? "var(--warnText)" : col; // the orange as text needs its darker shade
    L = L || (h ? h.hardestLevel : 0);
    const tech = L ? (least ? tr("at least {tech}", { tech: TT.lower(L) }) : TT.lower(L)) : "";
    return (
      `<figure class="mbcol"><figcaption><b style="color:${tcol}">${title}</b><br>${cvTag(nm, c, v, tcol)}${tech ? " · " + esc(tech) : ""}${extra || ""}</figcaption>` +
      stepsHtml(P2, known, h, { c, v, col }, hd) +
      `</figure>`
    );
  };
  return (
    `<div class="mbpair">` +
    panel(mine, "var(--warn)", tr("Your number"), m.c, m.v, head, extra, lvl, true) +
    (easy ? panel(easy, "var(--you)", tr("The easiest move then"), easy.cell, easy.v, {}) : "") +
    `</div>` +
    (m.nAvail > 1 ? `<p class="mbnote">${tr("There were {n} numbers to find at the easiest level. One of them is shown here.", { n: m.nAvail })}</p>` : "")
  );
}
// The boards are drawn only when the section is unfolded, and one at a time, so the sheet opens quickly
function bindMboards(root, g) {
  const fill = (det) => {
    // only the boards in exactly this section; a folded "More" inside it is drawn when it is unfolded itself
    const slots = [...det.querySelectorAll(".mboard:not([data-done])")].filter((el) => el.closest("details") === det);
    const next = () => {
      const el = slots.shift();
      if (!el) return;
      el.dataset.done = 1;
      try {
        el.innerHTML = mboardHtml(g, +el.dataset.mi, el.dataset.mode) || "";
      } catch (e) {
        el.innerHTML = "";
      }
      setTimeout(next, 0);
    };
    setTimeout(next, 30);
  };
  root.querySelectorAll("details.rdet, details.lsfold").forEach((det) => {
    if (!det.querySelector(".mboard")) return;
    det.addEventListener("toggle", () => det.open && fill(det));
    if (det.open) fill(det);
  });
}
// The lapses on the route: long searches for an easy number while several were ready (route.js isLapse); the errors
// are in their own section
function concRouteHtml(g, nm) {
  const idx = g.moves.map((m, i) => (judged(m) && isLapse(m) ? i : -1)).filter((i) => i >= 0);
  if (!idx.length) return "";
  return (
    `<ul class="notable">` +
    idx
      .slice(0, 6)
      .map((i) => {
        const m = g.moves[i];
        return (
          `<li><b class="k">${tr("Move {k}", { k: i + 1 })}${settings.coords ? " · " + nm(m.c) + " = " + m.v : ""} · ${tr("{time} in", { time: fmt(m.t) })}</b><br>` +
          (m.cls === "wrong"
            ? tr("Wrong number.")
            : tr("Searched for {time}, even though {n} easy numbers were available. An easy number usually takes you {s} sec.", { time: fmt(m.dt), n: m.nAvail, s: m.nrm }) +
              mboardSlot(g, { i }, "easy")) +
          `</li>`
        );
      })
      .join("") +
    `</ul>`
  );
}
// One lapse on the board just before it: the number you placed after a long search (orange) and the easy numbers that
// were there to take (blue)
function concBoardHtml(g, i) {
  const P2 = routePuzzle(g);
  if (!P2) return "";
  const m = g.moves[i],
    known = boardBefore(P2, g.moves, i);
  if (known.unsure.length) return "";
  const others = P2.tu.readyList(known).list.filter(([c]) => c !== m.c);
  if (!others.length) return "";
  const marks = [{ c: m.c, v: m.v, col: "var(--warn)" }].concat(others.map(([c, v]) => ({ c, v, col: "var(--you)" }))),
    color = {}; // the numbers already placed in grey, so only the rings stand out
  known.forEach((v, c) => v && !P2.d.givens[c] && (color[c] = "var(--mute)"));
  const d = new Date(g.end).toLocaleDateString(LOCALE, { day: "numeric", month: "short" });
  return (
    `<figure class="mbcol concb"><figcaption><b>${esc(tr("The latest: {d}, move {k}", { d, k: i + 1 }))}</b><br>` +
    tr("{time} for the orange number, while the blue ones were just as easy.", { time: fmt(m.dt) }) +
    `</figcaption>${miniBoard(P2, known, null, marks, {}, { color })}</figure>`
  );
}

// ---------- Rating against reality: does the difficulty match your time?
function gradeExport() {
  return (
    tr("{name}: grade and time", { name: APP.name }) + "\n" +
    games
      .filter((g) => g.solved)
      .slice(-60)
      .map((g) =>
        [
          g.code,
          tr("rated {v}", { v: dec(gradeFor(g)) }) + (g.scale === 2 ? "" : " " + tr("(old scale)")),
          g.tech ? TT.lower(g.tech) : "",
          plText(g),
          fmt(g.ms),
          tr("{n} hints", { n: g.hints || 0 }),
          g.route ? Math.round((100 * g.route.easy) / Math.max(1, g.route.n)) + "% " + tr("easiest") : "",
        ].join(" · "),
      )
      .join("\n")
  );
}
function ratingPanel() {
  // The latest 400 solved puzzles: enough for a reliable picture, and the chart does not get heavy with thousands of games.
  // The check uses the puzzles without hints, on a log scale of time per cell (a few very long games do not decide it), and
  // per board size: a bigger board costs more per cell at the same grade, so sizes mixed together look like a poorer fit.
  const pts = games
    .filter((g) => g.solved && g.empty)
    .slice(-400)
    .map((g) => ({ g, x: gradeFor(g), y: g.ms / 1000 / g.empty }));
  let out = `<div class="panelcard"><h3>${tr("Does the rating fit?")}</h3>`;
  if (pts.length < 5) return "";
  const clean = pts.filter((p) => !p.g.hints && !p.g.replay);
  const corr = (xs) => {
    const m = xs.length;
    if (m < 3) return 0;
    const ax = xs.reduce((a, q) => a + q[0], 0) / m,
      ay = xs.reduce((a, q) => a + q[1], 0) / m;
    const xy = xs.reduce((a, q) => a + (q[0] - ax) * (q[1] - ay), 0),
      xx = xs.reduce((a, q) => a + (q[0] - ax) ** 2, 0),
      yy = xs.reduce((a, q) => a + (q[1] - ay) ** 2, 0);
    return xx && yy ? xy / Math.sqrt(xx * yy) : 0;
  };
  const ly = (p) => Math.log(p.y),
    sizeOf = (g) => g.cols + "×" + g.rows;
  const bySize = {};
  clean.forEach((p) => (bySize[sizeOf(p.g)] = bySize[sizeOf(p.g)] || []).push(p));
  const sizes = Object.keys(bySize).sort((a, b) => bySize[a][0].g.rows * bySize[a][0].g.cols - bySize[b][0].g.rows * bySize[b][0].g.cols);
  // the grade within each size, pooled: each size measured against its own average, so the sizes' levels do not count
  const within = [];
  sizes.forEach((k) => {
    const l = bySize[k],
      mx = l.reduce((a, p) => a + p.x, 0) / l.length,
      my = l.reduce((a, p) => a + ly(p), 0) / l.length;
    l.forEach((p) => within.push([p.x - mx, ly(p) - my]));
  });
  const n = clean.length,
    r = corr(within);
  // the chart: time per cell on a log scale against the grade, one dashed line per size
  const W = 320,
    H = 170,
    X0 = 30,
    R = 8,
    T = 8,
    B = 24;
  const x0 = Math.floor(Math.min(...pts.map((p) => p.x))),
    x1 = Math.ceil(Math.max(...pts.map((p) => p.x)) + 0.01),
    yl = Math.log(Math.max(0.5, Math.min(...pts.map((p) => p.y)) * 0.85)),
    yh = Math.log(Math.max(...pts.map((p) => p.y)) * 1.15);
  const X = (v) => X0 + ((W - X0 - R) * (v - x0)) / Math.max(1, x1 - x0),
    Y = (v) => T + (H - T - B) * (1 - (Math.log(v) - yl) / Math.max(0.01, yh - yl));
  let s = `<svg class="trend" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Computed difficulty against your time per cell")}">`;
  [1, 2, 5, 10, 20, 50, 100, 200].filter((v) => Math.log(v) >= yl && Math.log(v) <= yh).forEach((v) => {
    s += `<line x1="${X0}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--grid)"/><text x="${X0 - 6}" y="${Y(v) + 4}" font-size="10" text-anchor="end" fill="var(--mute)">${v}</text>`;
  });
  for (let v = x0; v <= x1; v++) s += `<text x="${X(v)}" y="${H - 8}" font-size="10" text-anchor="middle" fill="var(--mute)">${v}</text>`;
  sizes.forEach((k) => {
    const l = bySize[k];
    if (l.length < 5) return;
    const mx = l.reduce((a, p) => a + p.x, 0) / l.length,
      my = l.reduce((a, p) => a + ly(p), 0) / l.length,
      sxx = l.reduce((a, p) => a + (p.x - mx) ** 2, 0),
      b = sxx ? l.reduce((a, p) => a + (p.x - mx) * (ly(p) - my), 0) / sxx : 0;
    const lo = Math.min(...l.map((p) => p.x)),
      hi = Math.max(...l.map((p) => p.x));
    s += `<line x1="${X(lo)}" y1="${Y(Math.exp(my + b * (lo - mx)))}" x2="${X(hi)}" y2="${Y(Math.exp(my + b * (hi - mx)))}" stroke="var(--mute)" stroke-width="1.5" stroke-dasharray="4 3"/>`;
  });
  pts.forEach((p) => {
    const g = p.g,
      d = new Date(g.end).toLocaleDateString(LOCALE, { day: "numeric", month: "short" });
    const tip = `${d}: ${BAND[gBand(g)]} ${dec(p.x)} · ${g.cols}×${g.rows} · ${tr("{s} sec. per cell", { s: dec(p.y, 1) })}${g.hints ? " · " + (g.hints === 1 ? tr("1 hint") : tr("{n} hints", { n: g.hints })) : ""}`;
    s +=
      `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="4.5" fill="${g.hints ? "var(--cell)" : "var(--you)"}" stroke="${g.hints ? "var(--you)" : "var(--cell)"}" stroke-width="2"/>` +
      `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="12" fill="transparent" data-tip="${esc(tip)}"/>`;
  });
  s += `</svg><div class="legendrow" style="justify-content:space-between"><span>${tr("seconds per cell ↑ · computed difficulty →")}</span><span><i style="background:var(--you);border-radius:50%"></i> ${tr("without hints")}</span></div>`;
  const perSize = sizes.length
    ? `<table class="data"><tr><th>${tr("Board")}</th><th class="num">${tr("Puzzles")}</th><th class="num">${tr("Correlation")}</th></tr>` +
      sizes.map((k) => `<tr><td>${k}</td><td class="num">${bySize[k].length}</td><td class="num">${bySize[k].length >= 8 ? dec(corr(bySize[k].map((p) => [p.x, ly(p)])), 2) : "–"}</td></tr>`).join("") +
      `</table>`
    : "";
  const two = clean.filter((q) => q.g.peak != null);
  // also within each board size, like the check above
  const inSize = (fx) => {
    const by = {};
    two.forEach((q) => (by[sizeOf(q.g)] = by[sizeOf(q.g)] || []).push([fx(q), ly(q)]));
    return Object.values(by).flatMap((l) => {
      const mx = l.reduce((a, d) => a + d[0], 0) / l.length,
        my = l.reduce((a, d) => a + d[1], 0) / l.length;
      return l.map((d) => [d[0] - mx, d[1] - my]);
    });
  };
  const split =
    two.length >= 8
      ? `<table class="data"><tr><th>${tr("What tracks your time?")}</th><th class="num">${tr("Correlation")}</th></tr>` +
        [
          [tr("The overall number"), inSize((q) => q.x)],
          [tr("Peak (heaviest step)"), inSize((q) => q.g.peak)],
          [tr("Load (number of heavy steps)"), inSize((q) => q.g.load)],
        ]
          .map(([t, d]) => `<tr><td>${t}</td><td class="num">${dec(corr(d), 2)}</td></tr>`)
          .join("") +
        `</table>`
      : "";
  const verdict = n < 8 ? "" : tr("Correlation {r}, {n} puzzles", { r: dec(r, 2), n });
  out +=
    (verdict ? `<p class="insight ${r < 0.3 ? "warn" : ""}">${verdict}</p>` : "") +
    s +
    perSize +
    split;
  return (
    out + `<button class="link" type="button" id="gradeCopy">${tr("Copy the puzzles with their grade and time")}</button></div>`
  );
}

// The guide's section per technique (the Skill tab's "Practise next", statui.js)
const guideTechOf = (L) => TT.methods(L)[0]; // a unit's guide entry: its first method's (guide pages are by method)
function bindFocus(root) {
  root.querySelectorAll("[data-train]").forEach(
    (b) =>
      (b.onclick = () => {
        const L = +b.dataset.train;
        // singles to triples have drills; the chains and what-ifs are practised on training boards that start where the
        // technique is next (train.js, 26 Nov. 2026; before: New game with the technique chosen)
        if (DRILL_TECHS.includes(L)) return startDrill(L);
        trainStart(L, "practice");
      }),
  );
  root.querySelectorAll("[data-guide]").forEach((b) => (b.onclick = () => openGuide(+b.dataset.guide)));
}
// Dashboard: how long does each technique take you, and are you getting faster?
// Your time per move by technique: a time, not a speed (the Skill ladder above has the one speed, in grades; 2 Dec.
// 2026: no more ↑↓ % here)
function timePanel() {
  const withT = games.filter((g) => Object.keys(timesOf(g)).length);
  if (!withT.length) return "";
  const all = {};
  withT.forEach((g) => {
    const t = timesOf(g);
    for (const L in t) (all[L] = all[L] || []).push(...t[L]);
  });
  const levels = Object.keys(all)
    .map(Number)
    .sort(TT.order);
  const meds = levels.map((L) => median(all[L])),
    maxM = Math.max(1, ...meds);
  return (
    `<div class="panelcard"><h3>${tr("Time per technique")}</h3><p>${tr("Your median time per move.")}</p>` +
    levels
      .map((L, k) => {
        const n = all[L].length,
          med = meds[k];
        return (
          `<div class="barrow" data-tip="${esc(TT.name(L))}: ${tr("median {median} over {n} moves", { median: fmtS(med), n })}">` +
          `<span class="name">${esc(TT.name(L))} <small style="color:var(--mute)">· ${n}</small></span><span class="cnt" style="font-size:13px">${fmtS(med)}</span><span class="best"></span>` +
          `<span class="track"><span class="fill" style="display:block;width:${((100 * med) / maxM).toFixed(1)}%"></span></span></div>`
        );
      })
      .join("") +
    `</div>`
  );
}
// ---------- The final picture: the board as it ended, with where the numbers came from and where errors stood along the way
// The game always ended with the solution on the board (solved or shown). The moves say which numbers you placed yourself, which came
// from a hint, and where a wrong number stood along the way (slips do not count). If the moves have been cleaned up, only the solution is shown.
function finalBoardHtml(g) {
  const P2 = g.code ? routePuzzle(g) : null;
  if (!P2) return null;
  const giv = P2.d.givens,
    sol = P2.sol,
    src = {},
    err = {};
  for (const m of g.moves || []) {
    if (m.chk || !m.v || m.u) continue;
    if (m.v === sol[m.c]) src[m.c] = m.h || m.cls === "hint" ? "hint" : "you";
    else if (!m.slip && !giv[m.c]) err[m.c] = (err[m.c] || 0) + 1;
  }
  const has = !!(g.moves && g.moves.length),
    color = {},
    corner = {},
    cnt = { you: 0, hint: 0, shown: 0 };
  sol.forEach((v, i) => {
    if (giv[i]) return;
    const k = has ? src[i] || "shown" : "you";
    cnt[k]++;
    if (k === "hint") color[i] = "var(--mute)";
    else if (k === "shown") color[i] = "color-mix(in srgb, var(--mute) 55%, var(--cell))";
    if (err[i]) corner[i] = "var(--bad)";
  });
  const nErr = Object.keys(err).length;
  const sw = (c, t) => `<span class="lg"><i style="background:${c}"></i>${t}</span>`;
  const legend = has
    ? sw("var(--ink)", tr("given")) +
      (cnt.you ? sw("var(--you)", tr("your numbers")) : "") +
      (cnt.hint ? sw("var(--mute)", tr("from hints")) : "") +
      (cnt.shown ? sw("color-mix(in srgb, var(--mute) 55%, var(--cell))", tr("revealed solution")) : "") +
      (nErr ? `<span class="lg"><i class="corner"></i>${nErr === 1 ? tr("a wrong number stood here during play") : tr("wrong numbers stood here during play")}</span>` : "")
    : "";
  return {
    svg: miniBoard(P2, sol.slice(), null, null, {}, { color, corner, label: tr("The board as it ended") }),
    legend,
    note: has ? "" : tr("The details of your moves have been trimmed for this older game, so only the solution is shown."),
  };
}
function showFinal(g, back) {
  const fb = finalBoardHtml(g);
  if (!fb) return;
  // errors as in the route analysis (without follow-on errors and slips)
  const errs = g.route && g.route.wrong != null ? g.route.wrong : g.moves ? g.moves.filter((m) => m.cls === "wrong" && !m.follow && !m.slip).length : null;
  openSheet(
    `<h2>${tr("Final board")}</h2>` +
      `<p class="sub">${esc(BAND[gBand(g)])} ${dec(gradeFor(g))} · ${g.cols}×${g.rows} · ${new Date(g.end).toLocaleString(LOCALE, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</p>` +
      `<div class="kpis three"><div class="kpi"><b>${g.solved ? fmt(g.ms) : "–"}</b><span>${g.solved ? tr("Time") : tr("not solved")}</span></div>` +
      `<div class="kpi"><b>${g.hints || 0}</b><span>${g.hints === 1 ? tr("Hint") : tr("Hints")}</span></div>` +
      `<div class="kpi"><b>${errs == null ? "–" : errs}</b><span>${errs === 1 ? tr("Error") : tr("Errors")}</span></div></div>` +
      `<div class="finalboard">${fb.svg}</div>` +
      (fb.legend ? `<p class="fblegend">${fb.legend}</p>` : "") +
      (fb.note ? `<p class="sub">${fb.note}</p>` : "") +
      `<div class="actions"><button class="secondary" type="button" id="fBack">${tr("Back")}</button></div>`,
    (b) => {
      b.querySelector("#fBack").onclick = () => {
        if (back) back();
        else closeSheet();
      };
    },
  );
}
function gameSheet(g) {
  openSheet(
    `<h2>${esc(BAND[gBand(g)])} ${dec(gradeFor(g))} · ${g.cols}×${g.rows}</h2>` +
      (g.sups && g.sg != null
        ? `<p class="sub">${tr("Played with Suppose: its own grade. With pencil: {a}. Without pencil: {b}.", { a: dec(g.value), b: dec(g.np != null ? g.np : g.value) })}</p>`
        : g.col && penUsed(g) !== true
          ? `<p class="sub">${tr("Played with colours, which keep the grade without pencil.")}</p>`
          : "") +
      (!g.sups && g.np != null && Math.abs(g.np - g.value) >= 0.1
        ? `<p class="sub">${penUsed(g) === true ? (g.pen < PEN_MIN ? tr("Counted with pencil (your setting). Without pencil: {v}.", { v: dec(g.np) }) : tr("Played with pencil. Without pencil: {v}.", { v: dec(g.np) })) : penUsed(g) === false ? tr("Played without pencil. With pencil: {v}.", { v: dec(g.value) }) : tr("With pencil: {a}. Without pencil: {b}.", { a: dec(g.value), b: dec(g.np) })}</p>`
        : "") +
      `<p style="color:var(--mute)">${new Date(g.end).toLocaleString(LOCALE, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · ${g.solved ? tr("solved in {time}", { time: fmt(g.ms) }) : tr("not solved")}${g.solved && g.lv && expectedAfter(g) ? " · " + tr("expected {t}", { t: estFmt(expectedAfter(g).median) }) : ""}</p>` +
      `<div class="menu">` +
      menuItem(
        "gRoute",
        IC.route,
        tr("See route analysis"),
        g.route && g.route.n ? Math.round((100 * g.route.easy) / g.route.n) + " % " + tr("easiest") : "",
      ) +
      (g.code ? menuItem("gFinal", IC.board, tr("See the final board")) : "") +
      (g.code && g.moves && g.moves.length ? menuItem("gReplay", IC.replay, tr("Go through your game"), tr("with the hint at each move")) : "") +
      menuItem("gAgain", IC.restart, tr("Play the same puzzle again")) +
      `</div>` +
      (g.dbg && g.dbg.length ? `<p class="sub">${g.dbg.length === 1 ? tr("1 debug note") : tr("{n} debug notes", { n: g.dbg.length })}</p>` : "") +
      noteLink("other"),
    (b) => {
      bindNoteLinks(b, g, () => gameSheet(g));
      b.querySelector("#gRoute").onclick = () => {
        closeSheet();
        setTimeout(() => showRoute(g), 280);
      };
      const fin = b.querySelector("#gFinal");
      if (fin) fin.onclick = () => showFinal(g, () => gameSheet(g));
      const rp = b.querySelector("#gReplay");
      if (rp)
        rp.onclick = () => {
          closeSheet();
          setTimeout(() => showReplay(g, () => gameSheet(g), Math.max(0, g.moves.findIndex((m) => replayMark(m)))), 280);
        };
      b.querySelector("#gAgain").onclick = () => {
        closeSheet();
        setTimeout(() => replaceGame(() => importCode(g.code, { replay: true })), 280);
      };
    },
  );
}
function routePanel() {
  const rs = games.filter((g) => g.route && g.route.n);
  if (!rs.length)
    return "";
  const last = rs.slice(-20);
  const sum = (k) => last.reduce((a, g) => a + (g.route[k] || 0), 0);
  const N = sum("n"),
    pct = Math.round((100 * sum("easy")) / N);
  const W = 320,
    H = 110,
    X0 = 26,
    B = 14,
    bw = Math.min(22, (W - X0) / last.length - 3);
  let bars = `<svg class="trend" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Share of easiest moves in your recent games")}">`;
  [0, 50, 100].forEach((v) => {
    const yy = 6 + (H - B - 6) * (1 - v / 100);
    bars += `<line x1="${X0}" x2="${W}" y1="${yy}" y2="${yy}" stroke="var(--grid)"/><text x="${X0 - 6}" y="${yy + 4}" font-size="10" text-anchor="end" fill="var(--mute)">${v}</text>`;
  });
  last.forEach((g, i) => {
    const v = (100 * g.route.easy) / g.route.n,
      h = Math.max(2, ((H - B - 6) * v) / 100),
      xx = X0 + 4 + i * ((W - X0 - 4) / last.length);
    const d = new Date(g.end).toLocaleDateString(LOCALE, { day: "numeric", month: "short" });
    bars += `<path d="M${xx} ${H - B}v${-(h - 4)}a4 4 0 0 1 4 -4h${bw - 8}a4 4 0 0 1 4 4v${h - 4}z" fill="var(--you)" data-tip="${esc(d + " · " + BAND[gBand(g)] + " " + dec(gradeFor(g)) + ": " + tr("{pct} % easiest moves", { pct: Math.round(v) }))}"/>`;
  });
  bars += `</svg>`;
  const rows = [
    ["easy", tr("Easiest moves")],
    ["ahead", tr("Thought ahead")],
    ["harder", tr("Harder than needed")],
    ["wrong", tr("Errors")],
    ["guess", tr("Guess")],
  ];
  const maxC = Math.max(1, ...rows.map(([k]) => sum(k)));
  return (
    `<div class="panelcard"><h3>${tr("Your solving route")}</h3><p>${tr("How often you made one of the easiest moves.")} ${last.length === 1 ? tr("Latest game, {n} moves.", { n: N }) : tr("Last {k} games, {n} moves.", { k: last.length, n: N })}</p>` +
    `<div class="rkpi"><b>${pct} %</b><span>${tr("easiest moves")}${sum("harder") ? "<br>" + tr("{n} times harder than needed", { n: sum("harder") }) : ""}</span></div>` +
    bars +
    rows
      .map(([k, t]) => {
        const c = sum(k);
        return (
          `<div class="barrow ${c ? "" : "zero"}" data-tip="${t}: ${tr("{c} of {n} moves ({pct} %)", { c, n: N, pct: Math.round((100 * c) / N) })}"><span class="name">${t}</span>` +
          `<span class="cnt">${c}</span><span class="best">${Math.round((100 * c) / N)} %</span><span class="track"><span class="fill" style="display:block;width:${((100 * c) / maxC).toFixed(1)}%"></span></span></div>`
        );
      })
      .join("") +
    `</div>`
  );
}
