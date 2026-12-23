// The home screen: the main game first (continue, the daily puzzle, a new game), then the other ways to play one line each
// (campaign, practice; the timed trial is a mode on New game), then statistics, guide and settings. Details live on their
// own screens (25 Nov. 2026): the puzzle code and the rules are on New game. Guest mode starts here too: it is for handing
// over the phone, not a setting; the band that ends it is on every screen.

function thumbSvg(p, ents, px = 64) {
  const S = 10,
    w = p.cols * S,
    h = p.rows * S;
  let thick = "",
    dots = "";
  for (let r = 0; r < p.rows; r++)
    for (let c = 0; c < p.cols; c++) {
      const i = r * p.cols + c;
      if (c + 1 < p.cols && p.region[i] !== p.region[i + 1]) thick += `M${(c + 1) * S} ${r * S}V${(r + 1) * S}`;
      if (r + 1 < p.rows && p.region[i] !== p.region[i + p.cols]) thick += `M${c * S} ${(r + 1) * S}H${(c + 1) * S}`;
      if (p.givens[i]) dots += `<rect x="${c * S + 3}" y="${r * S + 3}" width="4" height="4" rx="1" fill="var(--ink)"/>`;
      else if (ents && ents[i]) dots += `<circle cx="${c * S + 5}" cy="${r * S + 5}" r="2.3" fill="var(--you)"/>`;
    }
  return (
    `<svg viewBox="-2 -2 ${w + 4} ${h + 4}" width="${px}" height="${px}" preserveAspectRatio="xMidYMid meet">` +
    `<rect x="0" y="0" width="${w}" height="${h}" fill="var(--paper)"/>${dots}<path d="${thick}" stroke="var(--ink)" stroke-width="1.3" fill="none"/>` +
    `<rect x="0" y="0" width="${w}" height="${h}" fill="none" stroke="var(--ink)" stroke-width="2"/></svg>`
  );
}
function dailySpec(d = new Date()) {
  const [r, c, l] = DAILY[d.getDay()],
    key = dayKey(d);
  let h = 2166136261;
  for (const ch of APP.id + "-daily:" + key) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return { rows: r, cols: c, level: l, seed: h % 1000000000, key };
}
// The daily puzzle's card
function renderDaily(ds) {
  const done = games.find((g) => g.daily === ds.key && g.solved);
  const st = streaks();
  const g = gameIn(true),
    on = g && g.meta.daily === ds.key ? g : null,
    old = g && !on && wasTouched(g) ? g : null; // from another day, not finished
  // the daily's grade as everywhere else: once solved, the grade of how you played it; once made (in progress, or waiting in
  // the cache), the puzzle's as your setting shows it; before that, the band it is looked for on
  const cached = store.get("daily", null),
    made = on ? on.puzzle : cached && cached.key === ds.key && cached.puzzle ? cached.puzzle : null;
  $("dailyTitle").textContent = BAND[done ? gBand(done) : made ? pBand(made) : ds.level] + " · " + ds.cols + "×" + ds.rows;
  $("dailySub").innerHTML = done
    ? `<span class="badge ok">✓ ${tr("Solved in {time}", { time: fmt(done.ms) })}</span>` +
      (st.current > 1 ? " &nbsp;" + tr("Played {n} days in a row", { n: st.current }) : "")
    : on
      ? tr("In progress") + " · " + fmt(on.elapsed)
      : old
      ? esc(tr("From {day}: in progress", { day: dailyDay(old.meta.daily) })) + " · " + fmt(old.elapsed)
      : !st.current
        ? ""
        : st.current === 1
          ? tr("Played 1 day in a row")
          : tr("Played {n} days in a row", { n: st.current });
  $("dailySub").hidden = !$("dailySub").innerHTML;
  // solved: the game's seal, as on its solved page, where the arrow was
  $("dailySeal").innerHTML = done ? sealHtml(done.seal, { plain: true }) : "";
  $("dailySeal").hidden = !done;
  $("dailyChev").toggleAttribute("hidden", !!done);
}
// Your own game to go on with (a training board waits under Practice, train.js)
function renderContinue() {
  const g = gameIn(false);
  $("contCard").hidden = !g;
  if (g) {
    const p = g.puzzle;
    $("contThumb").innerHTML = thumbSvg(p, g.entries);
    $("contTitle").textContent = BAND[pBand(p)] + " " + levelValue(p) + " · " + p.cols + "×" + p.rows;
    // what kind of game it is, as over the board (board.js)
    $("contSub").textContent =
      (gameSubText(g.meta) ? gameSubText(g.meta) + " · " : "") +
      fmt(g.elapsed) +
      " · " +
      pctFilled(g) +
      " % " +
      tr("filled in") +
      (g.meta.hints ? " · " + (g.meta.hints === 1 ? tr("1 hint") : tr("{n} hints", { n: g.meta.hints })) : "");
  }
}
// A new build that is stored and ready (sw.js) takes over here, on the home screen, and the page loads again (main.js). Not
// under an open sheet, while a puzzle is being made, or before the last game's analysis is saved
let SW_REG = null; // the service worker's registration (main.js)
function takeBuild() {
  if (!SW_REG || !SW_REG.waiting || !SW_REG.active || view !== "home" || !isLive()) return;
  if (!$("sheet").hidden || !$("busy").hidden || saveSoonT || routeQ.length) return;
  SW_REG.waiting.postMessage("go");
}
function renderHome() {
  takeBuild();
  const now = new Date(),
    ds = dailySpec(now);
  $("dailyDow").textContent = DOW[now.getDay()];
  $("dailyDay").textContent = now.getDate();
  $("campStat").textContent = campStat();
  renderDaily(ds);
  renderContinue();
  $("installCard").hidden = !(IOS && !STANDALONE && !FRAMED && !settings.installHidden);
  // practice shows up once you have played a game: what to practise next (statui.js whatToPractise)
  const tw = trainWaits();
  $("practiceRow").hidden = !games.length && !tw;
  if (!$("practiceRow").hidden) $("practiceStat").textContent = tw || practiceName(whatToPractise().L);
  $("guestRow").hidden = GUEST || TEST;
}
$("installX").onclick = () => {
  settings.installHidden = true;
  saveSettings();
  $("installCard").hidden = true;
};
$("homeNew").onclick = () => go("new");
$("homeStats").onclick = () => go("stats");
$("homeSettings").onclick = () => go("settings");
if ($("homeGuide")) $("homeGuide").onclick = () => openGuide(null);
$("contCard").onclick = () => goOn(gameIn(false));
$("dailyCard").onclick = () => startDaily();
$("campCard").onclick = () => go("camp");
$("practiceRow").onclick = () => go("practice");
$("guestRow").onclick = startGuest;
$("codeForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const text = $("codeInput").value;
  if (!text.trim()) {
    $("codeInput").focus();
    return;
  }
  beginGame(() => {
    if (importCode(text)) $("codeInput").value = "";
  });
});

// ---------- Guest mode (the storage side is in core.js): the switch on the home screen and the band on every screen.
// Switching reloads the app, so every screen, curve and statistic is built again from the right person's data.
function startGuest() {
  confirmSheet({
    title: tr("Let someone else play?"),
    text: tr("In guest mode, games do not count in your statistics, curve, practice or days in a row, and they are not kept. Your game in progress waits until guest mode ends."),
    ok: tr("Start guest mode"),
    onOk: () => {
      saveCurrent();
      wipeKeys("guest.");
      store.set("guest", { on: true, last: Date.now() });
      location.reload();
    },
  });
}
function endGuest() {
  confirmSheet({
    title: tr("End guest mode?"),
    text: tr("The guest's games are not kept. Your own game in progress and your statistics come back."),
    ok: tr("End guest mode"),
    onOk: () => {
      GUEST = false; // so leaving the page does not note the guest's time again
      wipeKeys("guest.");
      store.del("guest");
      dataFreeze(); // and does not save the guest's game again
      location.reload();
    },
  });
}
// the band at the bottom of every screen, while guest mode or test mode is on: what is on, and the way out
function modeBand(text, end) {
  document.body.classList.add("banded");
  document.body.insertAdjacentHTML("beforeend", `<button type="button" class="modeband" id="modeBand">${text}</button>`);
  $("modeBand").onclick = end;
}
// ---------- Test mode (the storage side is in core.js and data.js)
function startTest() {
  confirmSheet({
    title: tr("Start test mode?"),
    text: tr("Everything works as normal, on a copy of your data: your games, statistics, settings and the game in progress. When you end test mode the copy is deleted, and all is as it is now."),
    ok: tr("Start test mode"),
    onOk: () => {
      saveCurrent();
      if (!copyForTest() || !store.set("test", { on: true, notes: noteCount().fresh })) {
        wipeKeys("test.");
        store.del("test");
        return toast(tr("There is not enough storage for a copy of your data."));
      }
      location.reload();
    },
  });
}
function endTest() {
  const notes = noteCount().fresh > TEST.notes;
  confirmSheet({
    title: tr("End test mode?"),
    text:
      tr("Everything done in test mode is deleted. Your own data comes back as it was when you started.") +
      (notes ? " " + tr("There are new debug notes: copy them first (Settings, Debug notes), or they are deleted too.") : ""),
    ok: tr("End test mode"),
    onOk: () => {
      dataFreeze(); // leaving the page does not save the test's game again
      wipeKeys("test.");
      store.del("test");
      location.reload();
    },
  });
}
if (TEST) modeBand(tr("Test mode · tap to end"), endTest);
if (GUEST) {
  modeBand(tr("Guest mode · tap to end"), endGuest);
  guestTouch();
  setInterval(() => document.visibilityState === "visible" && guestTouch(), 60000);
  // back after a long time away: start again, which ends guest mode (core.js)
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") return guestTouch();
    const st = store.get("guest", null);
    if (st && Date.now() - (st.last || 0) > GUEST_AWAY) {
      GUEST = false; // keep the old time, so the start sees the time away and ends guest mode
      location.reload();
    }
  });
}

