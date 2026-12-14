// Startup: clocks, automatic saving, links with a puzzle code and the service worker.

setInterval(() => {
  if (view !== "game" || !P || solved) return;
  if (meta && meta.trial) return trialTick();
  const t = $("timer");
  if (t) t.textContent = fmt(elapsed());
}, 1000);
setInterval(() => {
  if (view === "game" && P && !solved) saveCurrent();
}, 10000);
document.addEventListener("visibilitychange", () => {
  syncClock();
  if (document.visibilityState === "hidden") saveCurrent();
});
window.addEventListener("pagehide", saveCurrent);
if (GUEST_ENDED) setTimeout(() => toast(tr("Guest mode ended after 30 minutes away. Welcome back.")), 600);
// a shared link is the app's address + "#" + the puzzle code (SU1-… in Suguru, SD1-… in Sudoku)
const CODE_HASH = new RegExp("^#" + GAME.codePrefix, "i");
window.addEventListener("hashchange", () => {
  if (CODE_HASH.test(location.hash)) openFromHash();
});
function openFromHash() {
  // a broken %-sequence is left as it is: the code then fails as a pasted one does, with its message
  let code = location.hash.slice(1);
  try {
    code = decodeURIComponent(code);
  } catch (e) {}
  try {
    history.replaceState(null, "", location.pathname + location.search);
  } catch (e) {}
  replaceGame(() => importCode(code));
}
window.claude?.hot?.snapshot?.(() => (P ? { current: { puzzle: P, entries, notes, elapsed: elapsed(), solved, meta }, view } : {}));

// Old games are recomputed to the newest scale from the puzzle code, a little at a time, so the statistics do not mix scales.
// Games that still keep their moves also get their route analysis again (28 Nov. 2026), so each move's technique is the
// one the newest solver finds (g.rfit: the weights' version the analysis was made with). The statistics wait for both
// (REGRADING, statui.js): they read each game's grade, steps and moves. Returns whether there was anything to do.
let REGRADING = false;
const needsRoute = (g) => g.moves && g.moves.length && g.code && g.rfit !== routeVer() && !g.noRegrade && !g.camp && !g.trial && !g.train;
function regradeOld() {
  // All at once in the background (40 ms at a time); newest first, saving along the way every 500 games
  const todo = games.filter((g) => (g.fit !== GW.fit || (!g.lv && !g.arc)) && g.code && !g.noRegrade).reverse();
  if (!todo.length && !games.some(needsRoute)) return false;
  REGRADING = true;
  let i = 0,
    lastSave = 0;
  const step = () => {
    const t0 = Date.now();
    while (i < todo.length && Date.now() - t0 < 40) {
      const g = todo[i++];
      try {
        const d = decodePuzzle(g.code),
          G2 = E.makeGeometry(d.rows, d.cols);
        const st = solveProfile(createTutor(G2, d.region), d.givens),
          gr = st && gradeFromSteps(st);
        if (gr) {
          g.value = gr.value;
          g.level = gr.band;
          g.tech = gr.tech;
          g.peak = gr.peak;
          g.load = gr.load;
          g.nHard = gr.nHard;
          g.scale = 2;
          g.fit = GW.fit;
          g.np = gr.np ? gr.np.value : g.value;
          if (g.sups) g.sg = gr.sg; // played with Suppose: its own grade (grade.js)
          g.npk = gr.np ? gr.np.peak : g.peak;
          g.npl = gr.np ? gr.np.load : g.load;
          if (g.pen == null) {
            // games from before pencil use was recorded: the grade as you used to play (the one the weights are fitted to)
            const tg = gradeFromSteps(st, null);
            g.tg = tg.value;
            g.tgk = tg.peak;
            g.tgl = tg.load;
          }
          g.lv = gr.lv;
        } else g.noRegrade = 1;
      } catch (e) {
        g.noRegrade = 1;
      }
    }
    if (i < todo.length) {
      if (i - lastSave >= 500) {
        lastSave = i;
        saveGames(todo.slice(0, i).some((g) => g.arc));
      }
      setTimeout(step, 30);
    } else {
      saveGames(todo.some((g) => g.arc)); // older games in the archive have changed
      reanalyseOld(() => {
        REGRADING = false;
        statAfterRegrade();
        if (view === "home") renderHome();
        if (view === "stats") renderStats();
      });
    }
  };
  setTimeout(step, 800);
  return true;
}
// The route analysis again from the stored moves (erased numbers are not stored, but wrong numbers do not count in the
// position anyway, so the result is the same as from the raw moves): a few workers side by side (a phone has 4 to 8
// cores), each kept for many games, since starting one costs more than a game's analysis.
function reanalyseOld(done) {
  const todo = games.filter(needsRoute).reverse();
  if (!todo.length) return done();
  const K = Math.max(1, Math.min(4, ((typeof navigator !== "undefined" && navigator.hardwareConcurrency) || 2) - 1)),
    typ = typicalTimes();
  let n = 0,
    lanes = 0;
  const store1 = (g, list) => {
    if (list && list.length) {
      g.moves = list.map((m) => {
        const o = Object.assign({}, m);
        for (const k in o) if (o[k] === undefined) delete o[k];
        return o;
      });
      g.route = routeSummary(list);
    }
    g.rfit = routeVer();
    n++;
  };
  const job = (g) => {
    try {
      const raw = [];
      g.moves.forEach((m) => {
        if (m.hint) raw.push({ hint: m.hint, hc: m.c, t: m.hintT != null ? m.hintT : m.t });
        (m.pzs || []).forEach(([t, p, k]) => raw.push({ p, t, k }));
        (m.sps || []).forEach((e) => raw.push(Object.assign({ sp: 1 }, e)));
        raw.push(m.sup ? { c: m.c, v: m.v, t: m.t, s: 1 } : { c: m.c, v: m.v, t: m.t, h: m.cls === "hint" ? 1 : 0 });
      });
      return { type: "route", puzzle: puzzleFromCode(g.code), moves: raw, typ };
    } catch (e) {
      g.rfit = routeVer(); // a code that cannot be read: left as it is
      return null;
    }
  };
  const finish = () => {
    if (--lanes > 0) return;
    if (n) saveGames();
    done();
  };
  const lane = () => {
    lanes++;
    let w = null,
      g = null;
    const send = () => {
      let msg = null;
      while (!msg && todo.length) msg = job((g = todo.shift()));
      if (!msg) {
        if (w) w.terminate();
        return finish();
      }
      if (w) return w.postMessage(msg);
      // no worker (or it failed): in the page, one game at a time
      store1(g, analyzeRoute(E, msg.puzzle, msg.moves, null, msg.typ));
      setTimeout(send, 10);
    };
    try {
      w = newWorker();
      w.onmessage = (e) => {
        if (e.data.type !== "route") return;
        store1(g, e.data.list);
        send();
      };
      w.onerror = () => {
        w.terminate();
        w = null;
        if (g && g.rfit !== routeVer()) todo.unshift(g);
        send();
      };
    } catch (e) {
      w = null;
    }
    send();
  };
  for (let k = 0; k < Math.min(K, todo.length); k++) lane();
}
function start(hot) {
  translateDom(document.body);
  applyTheme();
  dataStart(); // the stored data moved to this version, once (data.js)
  regradeOld();
  const cur = store.get("current", null) || (hot && hot.current) || null;
  if (cur && cur.puzzle) {
    try {
      loadPuzzle(cur.puzzle, cur);
    } catch (e) {
      P = null;
    }
  }
  if (CODE_HASH.test(location.hash)) {
    go("home");
    openFromHash();
  } else go(hot && hot.view === "game" && P ? "game" : "home");
  if ("serviceWorker" in navigator && !FRAMED && (location.protocol === "https:" || location.hostname === "localhost")) {
    navigator.serviceWorker.register("sw.js?b=" + encodeURIComponent(APP_BUILD)).catch(() => {}); // a new build = a new address = a fresh install (sw.js)
  }
  // the route analysis's helper, ready before the first game ends (analysis.js routeWorker)
  setTimeout(routeWorker, 4000);
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
