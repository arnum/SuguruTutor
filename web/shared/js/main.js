// Startup: clocks, automatic saving, links with a puzzle code and the service worker.

// Another build has taken over (sw.js): the page is loaded again, whole. First here, before anything can fail: up to 2026-12-18b the
// app could come as a mix of two builds that does not start. Another copy that is open waits until you come to it
if (navigator.serviceWorker && navigator.serviceWorker.controller)
  navigator.serviceWorker.oncontrollerchange = () => {
    let here = true;
    try {
      here = isLive();
    } catch (e) {}
    if (here) location.reload();
  };
setInterval(() => {
  if (view !== "game" || !P || solved) return;
  if (meta && meta.trial) return trialTick();
  const t = $("timer");
  if (t) t.textContent = fmt(elapsed());
}, 1000);
setInterval(() => {
  if (view === "game" && P && !solved) saveCurrent();
}, 10000);
// ---------- One live copy (data.js). Back in this one when another has been live since: it starts again from what is saved, at
// the game if that is where you were. On the screen beside the live one it is covered, and a tap takes it back
const GAME_OPEN = "game"; // the page's own note (history.state) for its next start
function startAgain() {
  try {
    if (view === "game") history.replaceState(GAME_OPEN, "");
  } catch (e) {}
  location.reload();
}
function awake() {
  if (!isLive()) return startAgain();
  syncClock();
  if (SW_REG) SW_REG.update().catch(() => {}); // an app that was only put away finds a new build too
}
if (document.visibilityState !== "hidden" && !isLive()) startAgain(); // (came into sight while the scripts loaded, after data.js looked)
LIVE_LOST = () => {
  syncClock();
  if (document.visibilityState === "hidden") return; // (nobody sees it; awake)
  for (const el of document.body.children) el.inert = true;
  document.body.insertAdjacentHTML(
    "beforeend",
    `<button type="button" class="pausecover other" id="otherCover"><b>${tr("{name} is open in another window", { name: APP.name })}</b><span>${tr("Tap to go on here.")}</span></button>`,
  );
  $("otherCover").onclick = startAgain;
};
window.addEventListener("storage", isLive);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "hidden") return awake();
  syncClock();
  saveCurrent();
});
window.addEventListener("pagehide", saveCurrent);
window.addEventListener("pageshow", (e) => e.persisted && awake()); // (Back, to a page the browser had kept)
if (GUEST_ENDED) setTimeout(() => toast(tr("Guest mode ended after 30 minutes away. Welcome back.")), 600);
// Something of yours could not be read (data.js putAside): said when it turns up, until you have closed it
let unreadT = null;
UNREAD_SAYS = () => {
  clearTimeout(unreadT);
  unreadT = setTimeout(() => {
    const all = UNREAD.filter((x) => DATA_KEYS[x.k].bad);
    if (!all.length) return;
    openSheet(
      all.map(({ k }) => `<h2>${DATA_KEYS[k].bad[0]}</h2><p>${DATA_KEYS[k].bad[1]}</p>`).join("") +
        (all.some((x) => x.kept) ? `<p class="sub">${tr("The data that could not be read is kept: see Storage in the settings.")}</p>` : "") +
        `<div class="actions"><button class="primary big" type="button" id="unClose">${tr("Close")}</button></div>`,
      (b) =>
        (b.querySelector("#unClose").onclick = () => {
          UNREAD.length = 0;
          closeSheet();
        }),
    );
  }, 600);
};
UNREAD_SAYS();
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
  beginGame(() => importCode(code));
}
window.claude?.hot?.snapshot?.(() => (P ? { current: currentGame(), waits: waiting(), view } : {}));

// Old games are recomputed to the newest scale from the puzzle code, a little at a time, so the statistics do not mix scales.
// Games that still keep their moves also get their route analysis again (28 Nov. 2026), so each move's technique is the
// one the newest solver finds (g.rfit: the weights the analysis was made with, GW.fit). The statistics wait for both
// (REGRADING, statui.js): they read each game's grade, steps and moves. Returns whether there was anything to do.
let REGRADING = false;
const needsRoute = (g) => g.moves && g.moves.length && g.code && g.rfit !== GW.fit && !g.noRegrade && !g.camp && !g.trial && !g.train;
function regradeOld() {
  // All at once in the background (40 ms at a time); newest first, saving along the way every 500 games
  const todo = games.filter(gameGradeStale).reverse();
  if (!todo.length && !games.some(needsRoute)) return false;
  REGRADING = true;
  let i = 0,
    lastSave = 0;
  const step = () => {
    const t0 = Date.now();
    while (i < todo.length && Date.now() - t0 < 40) {
      const g = todo[i++];
      try {
        if (!regradeGame(E, g)) g.noRegrade = 1;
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
// The stored moves rated again (route.js rateMoves: only the techniques; what happened in the game stays): a few workers side by side (a phone has 4 to 8
// cores), each kept for many games, since starting one costs more than a game's analysis.
function reanalyseOld(done) {
  const todo = games.filter(needsRoute).reverse();
  if (!todo.length) return done();
  const K = Math.max(1, Math.min(4, ((typeof navigator !== "undefined" && navigator.hardwareConcurrency) || 2) - 1)),
    typ = { micro: typicalTimes(true), board: typicalTimes(false) }; // your usual times in its own scope (a move thought ahead, route.js slowAhead)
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
    g.rfit = GW.fit;
    n++;
  };
  const job = (g) => {
    try {
      return { type: "rate", puzzle: puzzleFromCode(g.code), moves: g.moves, typ: typ[isMicro(g) ? "micro" : "board"] };
    } catch (e) {
      g.rfit = GW.fit; // a code that cannot be read: left as it is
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
      let list = null; // a game that cannot be rated (damaged moves) is left as it is: the others and the statistics wait for this
      try {
        list = rateMoves(E, msg.puzzle, msg.moves, msg.typ);
      } catch (e) {}
      store1(g, list);
      setTimeout(send, 10);
    };
    try {
      w = newWorker();
      w.onmessage = (e) => {
        if (e.data.type !== "rate") return;
        store1(g, e.data.list);
        send();
      };
      w.onerror = () => {
        w.terminate();
        w = null;
        if (g && g.rfit !== GW.fit) todo.unshift(g);
        send();
      };
    } catch (e) {
      w = null;
    }
    send();
  };
  for (let k = 0; k < Math.min(K, todo.length); k++) lane();
}
// The app on the phone (sw.js), and a new build when there is one (home.js takeBuild). On localhost there is none, so a change
// to a file shows at once; to try it on your own computer, open http://127.0.0.1:8000
function offlineCopy() {
  const sw = navigator.serviceWorker;
  if (location.hostname === "localhost") return void sw.getRegistration().then((r) => r && r.unregister(), () => {});
  if (location.protocol !== "https:" && location.hostname !== "127.0.0.1") return;
  sw.register("sw.js")
    .then((r) => {
      const watch = () => r.installing && (r.installing.onstatechange = takeBuild);
      SW_REG = r;
      r.onupdatefound = watch;
      watch();
      takeBuild();
      r.update().catch(() => {}); // asked for at once: left to itself the browser looks when it sees fit
    })
    .catch(() => {});
}
function start(hot) {
  translateDom(document.body);
  applyTheme();
  dataStart(); // the stored data moved to this version, once (data.js)
  regradeOld();
  if (hot && hot.waits && !waiting()) waitNext = { game: hot.waits };
  const cur = store.get("current", null) || (hot && hot.current) || null;
  if (cur && cur.puzzle) {
    try {
      loadPuzzle(cur.puzzle, cur);
    } catch (e) {
      P = null;
      store.putAside("current");
    }
  }
  routesLeft(); // closed before the analysis was done
  let was = null; // where this page was before it started again (startAgain)
  try {
    was = history.state;
    if (was) history.replaceState(null, "");
  } catch (e) {}
  if (CODE_HASH.test(location.hash)) {
    go("home");
    openFromHash();
  } else go((was === GAME_OPEN || (hot && hot.view === "game")) && P && !solved ? "game" : "home");
  if ("serviceWorker" in navigator && !FRAMED) offlineCopy();
  // the route analysis's helper, ready before the first game ends (analysis.js routeWorker)
  setTimeout(routeWorker, 4000);
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
