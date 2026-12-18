// New game: choice of size, difficulty, type and technique, and generation in the background.

function sizeIcon(s) {
  const W = 30,
    cw = W / Math.max(s.r, s.c),
    w = s.c * cw,
    h = s.r * cw,
    ox = (34 - w) / 2,
    oy = (34 - h) / 2;
  let d = "";
  for (let c = 1; c < s.c; c++) d += `M${ox + c * cw} ${oy}v${h}`;
  for (let r = 1; r < s.r; r++) d += `M${ox} ${oy + r * cw}h${w}`;
  return `<svg viewBox="0 0 34 34" aria-hidden="true"><path d="${d}" stroke="var(--grid)" stroke-width="0.8"/><rect x="${ox}" y="${oy}" width="${w}" height="${h}" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`;
}
// ---------- Play modes (each its own aim since 2 Dec. 2026): choose everything yourself (Manual), or let the app pick.
//   Relax: flow, where you seldom struggle. Challenge: a stretch, where you struggle now and then. Learn: one technique, what to
//   practise next (statui.js whatToPractise), at the grade band where it is typical plus 0.3 (the technique table), as
//   the hardest step on the board, so the rest stays easy.
// Read off your struggle curve since 17 Dec. 2026 (MODE); before, fixed distances from Skill (3 Dec. 2026): Skill did the
// adapting, so the modes rose and fell with it. Before that, each mode stepped its distance after every game, and no
// step rule could settle: whether a game went at your normal pace is measured against your normal for that grade, so it
// does not depend on how hard the puzzle was (a thermostat measuring the room against the setting it turns). The pace
// rule climbed to its upper limit, the stall rule sank to its lower one (your export of 3 Dec.: Relax at −1.9). The
// struggle curve is a signal that does grow with difficulty: how often a game has a search far over your usual.
// Without a Skill (Sudoku until it has its own reference, 4×4, the first games): your usual grade on the board size, the
// median of your latest 20 solves without hints.
// The ways to start a game. The timed trial is one of them (2 Dec. 2026; before, it had its own row on the home screen):
// its board size and grade are its own, and its record has a screen of its own (trial.js).
const MODES = ["manual", "relax", "challenge", "learn", "trial"];
const modeName = (m) => ({ manual: tr("Manual"), relax: tr("Relax"), challenge: tr("Challenge"), learn: tr("Learn"), trial: tr("Timed trial") })[m];
const sizeKey = (s) => s.c + "x" + s.r;
// The highest grade a 4×4 can have: a Suguru 4×4 with regions of at most 4 cells goes no higher than 4, and a Sudoku 4×4
// needs only singles (GAME.microTop)
const microTop = (s) => (s.r * s.c > 16 ? 9.9 : GAME.microTop || (ui.maxRegion === 4 ? 4.9 : 9.9));
// What New game says about that (empty when nothing)
const microNote = (s) =>
  s.r * s.c > 16 ? "" : GAME.microNote || (ui.maxRegion === 4 ? tr("On 4×4 with regions of at most 4 cells, grade 4 is the highest. Allow bigger regions for more.") : "");
function usualGrade(s) {
  const micro = s.r * s.c <= 16, // 4×4 is a game of its own (core.js): its usual grade only from 4×4
    clean = games.filter((g) => g.solved && !g.hints && !g.replay && gradeFor(g) && isMicro(g) === micro);
  let pool = clean.filter((g) => g.rows === s.r && g.cols === s.c).slice(-20),
    same = true;
  if (pool.length < 5) (pool = clean.slice(-20)), (same = false);
  return pool.length >= 5 ? { g: median(pool.map(gradeFor)), same } : null;
}
// Your Skill (smSkillNow's), where the statistics have one for this board size (not on a 4×4, not without the model)
function skillNow(s) {
  if (s.r * s.c < SM.MIN_CELLS || microNow() || !smFitted()) return null;
  try {
    const R = statRec();
    return R && R.n >= 5 ? smSkillNow(R, shownAid()) : null;
  } catch (e) {
    return null;
  }
}
// The modes' aims (17 Dec. 2026): Relax and Challenge from your Skill (skill.js smModeAim: where your struggle curve
// reaches their share of games with a struggle); without a Skill (Sudoku, 4×4, the first games), their distance
// (SK.MODES) from your usual grade. Learn: half a grade from the technique's band.
const LEARN_D = 0.3,
  AIMED = ["relax", "challenge", "learn"]; // the modes that pick the grade for you
function modePlan(mode) {
  const s = SIZES[ui.sizeIdx],
    top = microTop(s),
    A = SK.MODES[mode];
  let t,
    must = 0,
    why,
    more = "";
  const K = skillNow(s),
    sk = K ? K.grade : null,
    u = sk == null ? usualGrade(s) : null,
    base = sk != null ? sk : u ? u.g : ui.level + 0.5,
    from = sk != null ? tr("your Skill {g}", { g: dec(sk) }) : u ? (u.same ? tr("your usual {g} on this size", { g: dec(u.g) }) : tr("your usual {g}", { g: dec(u.g) })) : "";
  const dist = (d) => (d >= 0 ? "+ " : "− ") + dec(Math.abs(d));
  const aim = A && K ? smModeAim(K, mode) : null;
  if (aim && aim.on !== "skill") {
    t = aim.grade;
    why =
      aim.on === "curve"
        ? tr("Where 1 game in {n} is a struggle for you.", { n: Math.round(1 / A.q) })
        : mode === "relax"
          ? tr("A grade under what you are comfortable up to: your games have not shown where 1 in {n} is a struggle yet.", { n: Math.round(1 / A.q) })
          : tr("Half a grade over what you are comfortable up to: your games have not shown where 1 in {n} is a struggle yet.", { n: Math.round(1 / A.q) });
    more =
      mode === "relax"
        ? tr("For flow: grades where you seldom struggle. It follows your games, so it rises as you get better.")
        : tr("For a stretch: grades where you struggle now and then. It follows your games, so it rises as you get better.");
  } else if (mode === "relax" || mode === "challenge") {
    const d = A.d;
    t = aim ? aim.grade : base + d;
    why = from ? tr("{from} {d}.", { from: cap(from), d: dist(d) }) : tr("A first guess, until you have played a few games.");
    more =
      mode === "relax"
        ? tr("For flow: a grade under your Skill. It follows your Skill, so it rises as you get better.")
        : tr("For a stretch: half a grade over your Skill. It follows your Skill, so it rises as you get better.");
  } else if (mode === "learn" && top < 2) {
    // nothing beyond singles fits on this board (a 4×4 Sudoku): no technique to require
    t = base;
    why = GAME.microNote || "";
  } else if (mode === "learn") {
    const w = withScope(s.r * s.c <= 16 ? "micro" : "main", whatToPractise),
      L = w && TT.beyond(w.L) ? w.L : TT.code("pairs");
    must = L;
    t = TT.band(L) + LEARN_D;
    why = tr("{tech}, at its band {b}, as the hardest step.", { tech: cap(TT.lower(L)), b: TT.band(L) }) + (w && w.why === "skill" ? " " + tr("Where you were held up most.") : "");
    more = tr("The technique comes from your statistics, so it changes as you get better at it.");
  }
  t = Math.round(Math.max(1, t) * 10) / 10;
  const near = t > top; // the board size cannot reach it: the nearest it can have
  if (near) t = top;
  return { mode, t, level: Math.floor(t), must, why, more, near };
}
function modeLine(pl) {
  const s = SIZES[ui.sizeIdx];
  return (
    `<b>${modeName(pl.mode)} ${dec(pl.t)}: ${esc(BAND[pl.level])} · ${s.c}×${s.r}${pl.must ? " · " + esc(TT.lower(pl.must)) : ""}</b> ${esc(pl.why)}` +
    (pl.near ? " " + esc(tr("The nearest this board size can have.")) : "") +
    (pl.more ? " " + tldr(esc(tr("Follows your Skill.")), esc(pl.more), "inline") : "")
  );
}
// Start a game in the chosen mode: the grade within ±0.2 of the plan
function startMode(mode = ui.mode) {
  const pl = modePlan(mode),
    s = SIZES[ui.sizeIdx],
    d = Math.round((pl.t - pl.level) * 10);
  generate(
    {
      rows: s.r,
      cols: s.c,
      level: pl.level,
      must: pl.must,
      seed: (Math.random() * 1e9) >>> 0,
      budget: 20000,
      lo: Math.max(0, d - 2),
      hi: Math.min(9, d + 2),
      nuance: "alle",
      kind: "alle",
      maxRegion: ui.maxRegion,
      np: noPen(),
    },
    tr("{mode}: looking for {band} {g}", { mode: modeName(mode), band: BAND[pl.level], g: dec(pl.t) }) + (pl.must ? " " + tr("with {tech}", { tech: TT.lower(pl.must) }) : "") + " …",
    (p) => {
      loadPuzzle(p, null, { mode, modeT: pl.t, modeL: pl.must || undefined });
      go("game");
      // the header says the band and the grade; a line only when the technique did not turn up
      if (pl.must && techOf(p) !== pl.must) setMsg(tr("No puzzle with {tech} turned up in time; this one needs {got}.", { tech: TT.lower(pl.must), got: TT.lower(techOf(p)) }), "warn");
    },
  );
}
// What a game in a mode came to by the mode's own aim (2 Dec. 2026): the line its solved page leads with. Relax: flow
// (the pace and any stall, as information); Challenge: Performance against Skill; Learn: the technique's moments in the
// game. null outside the modes, or without the route analysis.
function modeOutcome(g) {
  if (!AIMED.includes(g.mode) || !g.moves) return null;
  const list = g.moves,
    helped = !g.solved || g.hints > 0 || g.revealed;
  if (g.mode === "relax") {
    const ex = expectedAfter(g),
      place = ex && ex.place != null ? ex.place : null;
    const stuck = list.map((m, i) => [m, i]).filter(([m]) => judged(m) && m.stuck),
      longest = stuck.reduce((a, x) => (!a || x[0].dt > a[0].dt ? x : a), null);
    const pace = helped ? tr("With help this time.") : place == null ? "" : place >= 0.5 ? tr("At your normal pace or faster.") : tr("Slower than your normal.");
    const stall = helped
      ? ""
      : stuck.length
        ? stuck.length === 1
          ? tr("You got stuck once, at move {k} ({t}).", { k: longest[1] + 1, t: fmt(longest[0].dt) })
          : tr("You got stuck {n} times, longest at move {k} ({t}).", { n: stuck.length, k: longest[1] + 1, t: fmt(longest[0].dt) })
        : tr("You never got stuck.");
    return { lead: [pace, stall].filter(Boolean).join(" ") };
  }
  if (g.mode === "challenge") {
    const ex = expectedAfter(g),
      s = g.seal || {},
      atPace = ex && ex.place != null && ex.place >= 0.5;
    const vs = s.perf != null && s.skill != null ? tr("Performance {p} against your Skill {s}.", { p: dec(s.perf), s: dec(s.skill) }) + " " : "",
      hard = g.tech != null ? tr("The hardest step: {tech}.", { tech: TT.lower(g.tech) }) + " " : "";
    const why = helped ? tr("With help this time.") : atPace ? tr("At your normal pace or faster.") : tr("Slower than your normal.");
    return { lead: vs + hard + why };
  }
  if (g.mode === "learn" && g.modeL) {
    // the technique's moments: the moves the board needed it for
    const L = g.modeL,
      at = list.filter((m) => m.cls !== "wrong" && m.avail === L),
      found = at.filter((m) => judged(m) && !m.stuck && !m.hint && m.cls !== "hint").length;
    const lead = !at.length
      ? tr("{tech} was not needed this time.", { tech: cap(TT.lower(L)) })
      : tr("{tech}: you found it {f} of {n} times without help.", { tech: cap(TT.lower(L)), f: found, n: at.length });
    return { lead };
  }
  return null;
}
// The next game's target in a mode (the solved page, always shown): "The next one: Hard 5.4." (Learn: with its technique).
// It is drawn from Skill as it stands after this game, once the statistics have it (the page is drawn again then).
function modeNextText(g) {
  if (!AIMED.includes(g.mode)) return null;
  const pl = modePlan(g.mode),
    target = `${BAND[pl.level]} ${dec(pl.t)}` + (pl.must ? " " + tr("with {tech}", { tech: TT.lower(pl.must) }) : "");
  return tr("The next one: {target}.", { target });
}
// The New game screen: how to play first; in a mode the grade, nuance, type and technique are picked for you
function renderModes() {
  // the timed trial is "Trial" here, to fit five on a phone
  $("modes").innerHTML = MODES.map((m) => `<button type="button" data-m="${m}" aria-pressed="${m === ui.mode}">${m === "trial" ? tr("Trial") : modeName(m)}</button>`).join("");
  $("modes")
    .querySelectorAll("button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          ui.mode = b.dataset.m;
          saveUi();
          renderNew();
        }),
    );
  const manual = ui.mode === "manual",
    trial = ui.mode === "trial";
  $("manualOpts").hidden = !manual;
  $("modeWhy").hidden = manual;
  // the timed trial has its own size and grade: only its own panel (trial.js)
  for (const id of ["sizes", "maxsizes", "newNote", "codeForm"]) {
    const el = $(id);
    if (!el) continue;
    el.hidden = trial || (id === "sizes" && SIZES.length < 2);
    const head = el.previousElementSibling;
    if (head && head.matches("h3.sec")) head.hidden = el.hidden;
  }
  if (trial) {
    $("modeWhy").innerHTML = trialPanelHtml();
    bindTrialPanel($("modeWhy"));
  } else if (!manual) $("modeWhy").innerHTML = modeLine(modePlan(ui.mode));
}

function renderNew() {
  if (!MODES.includes(ui.mode)) ui.mode = "manual";
  renderModes();
  // solved per band on the chosen size
  const solvedBy = {},
    sz = SIZES[ui.sizeIdx];
  games.forEach((g) => {
    if (g.solved && g.rows === sz.r && g.cols === sz.c) solvedBy[gBand(g)] = (solvedBy[gBand(g)] || 0) + 1;
  });
  // with only one size there is nothing to choose (renderModes hides the choice and its heading)
  $("sizes").innerHTML = SIZES.map(
    (s, i) =>
      `<button class="size" type="button" data-i="${i}" aria-pressed="${i === ui.sizeIdx}">${sizeIcon(s)}<b>${s.c}×${s.r}</b></button>`,
  ).join("");
  $("sizes")
    .querySelectorAll("button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          ui.sizeIdx = +b.dataset.i;
          const s = SIZES[ui.sizeIdx];
          ui.size = s.r + "x" + s.c;
          if (ui.maxRegion === 4 && s.r * s.c > 49) ui.maxRegion = 5;
          saveUi();
          renderNew();
        }),
    );
  $("levels").innerHTML =
    `<div class="bands">` +
    BAND.slice(1)
      .map((n, i) => {
        const l = i + 1;
        return `<button class="band" type="button" data-l="${l}" aria-pressed="${l === ui.level}"><b>${l}</b><span>${n}</span><small>${solvedBy[l] ? tr("{n} solved", { n: solvedBy[l] }) : "&nbsp;"}</small></button>`;
      })
      .join("") +
    `</div>`;
  $("levels")
    .querySelectorAll(".band")
    .forEach(
      (b) =>
        (b.onclick = () => {
          ui.level = +b.dataset.l;
          saveUi();
          renderNew();
        }),
    );
  $("musts").innerHTML =
    `<div class="group"><button class="lvl" type="button" data-l="0" aria-pressed="${!ui.must}"><span class="t">${tr("All techniques")}</span>` +
    `<span class="d">${tr("Only the difficulty decides.")}</span><span class="c"></span><span class="r" aria-hidden="true"></span></button></div>` +
    `<details ${ui.must ? "open" : ""}><summary>${tr("Practise a specific technique")}</summary>` +
    LEVEL_GROUPS.map(
      (g) =>
        `<div class="group" style="margin-top:8px"><h4>${g.name}</h4>` +
        g.levels
          .map(
            (l) =>
              `<button class="lvl" type="button" data-l="${l}" aria-pressed="${l === ui.must}"><span class="t">${TT.name(l)}</span>` +
              `<span class="d">${TT.info(l)}</span><span class="c"></span><span class="r" aria-hidden="true"></span></button>`,
          )
          .join("") +
        `</div>`,
    ).join("") +
    `</details>` +
    // training: start the board where the technique is the next step (train.js); not for singles, which come first anyway
    (TT.beyond(ui.must)
      ? `<div class="group trainset"><div class="set"><span>${tr("Start where it is next")}</span><small>${tr("Training: not part of the statistics.")}</small>` +
        `<button class="switch" type="button" role="switch" id="startAtSw" aria-checked="${!!ui.startAt}" aria-label="${esc(tr("Start where it is next"))}"></button></div></div>`
      : "");
  if ($("startAtSw"))
    $("startAtSw").onclick = () => {
      ui.startAt = !ui.startAt;
      saveUi();
      renderNew();
    };
  $("musts")
    .querySelectorAll(".lvl")
    .forEach(
      (b) =>
        (b.onclick = () => {
          ui.must = +b.dataset.l;
          saveUi();
          renderNew();
        }),
    );
  $("nuances").innerHTML = NUANCES.map(
    (nu) =>
      `<button type="button" data-n="${nu.id}" aria-pressed="${nu.id === ui.nuance}">${nu.label}` +
      `<small>${nu.id === "alle" ? ".0–.9" : "." + nu.lo + "–." + nu.hi}</small></button>`,
  ).join("");
  $("nuances")
    .querySelectorAll("button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          ui.nuance = b.dataset.n;
          saveUi();
          renderNew();
        }),
    );
  const big = SIZES[ui.sizeIdx].r * SIZES[ui.sizeIdx].c > 49;
  // the regions' largest size only exists in games with regions (Suguru)
  if ($("maxsizes")) $("maxsizes").innerHTML = [4, 5, 6]
    .map(
      (m) =>
        `<button type="button" data-m="${m}" aria-pressed="${m === ui.maxRegion}" ${m === 4 && big ? "disabled" : ""}>${tr("{n} cells", { n: m })}` +
        `<small>${m === 4 ? (big ? tr("only up to 7×7") : tr("tighter")) : m === 5 ? tr("standard") : tr("more numbers")}</small></button>`,
    )
    .join("");
  if ($("maxsizes")) $("maxsizes")
    .querySelectorAll("button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          ui.maxRegion = +b.dataset.m;
          saveUi();
          renderNew();
        }),
    );
  const s = SIZES[ui.sizeIdx];
  // the note under the choices: a short line, the rest a tap away (tldr)
  const note = (short, full) => (full ? tldr(esc(short), esc(full)) : esc(short));
  $("newNote").innerHTML = ui.mode !== "manual"
    ? note(microNote(s))
    : TT.beyond(ui.must) && ui.startAt
    ? note(
        tr("Starts where {tech} is next.", { tech: TT.lower(ui.must) }),
        tr("The board starts part-solved, where {tech} is the next step. Once you have used it, you can skip to the next board.", { tech: TT.lower(ui.must) }) +
          (TT.is(ui.must, "rare") ? " " + GAME.rareNote : ""),
      )
    : ui.must
    ? note(
        tr("Needs {tech}, close to {g}.", { tech: TT.lower(ui.must), g: ui.level }),
        tr("The puzzle will require {tech}. The difficulty will be as close to {g} as possible.", { tech: TT.lower(ui.must), g: ui.level }) +
          (TT.is(ui.must, "rare") ? " " + GAME.rareNote : ""),
      )
    : microNote(s) && ui.level > Math.floor(microTop(s))
      ? note(microNote(s))
      : ui.level >= 8
      ? note(tr("Rare. Can take 20 seconds."), tr("The highest grades are rare, especially on small boards. It can take up to 20 seconds, and you get the closest one found."))
      : ui.level === 2
        ? note(tr("A narrow band."), tr("Grade 2 is a narrow band between the very simple puzzles and those with eliminations."))
        : "";
  $("kinds").innerHTML = KINDS.map(
    ([k, t, d]) => `<button type="button" data-k="${k}" aria-pressed="${k === ui.kind}">${t}<small>${d}</small></button>`,
  ).join("");
  $("kinds")
    .querySelectorAll("button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          ui.kind = b.dataset.k;
          saveUi();
          renderNew();
        }),
    );
  $("startBtn").textContent =
    ui.mode === "trial"
      ? tr("Start") + " · " + trialName(trialState().fl) + " · " + trialSizeText(trialLevel(trialState()[trialState().fl]).T)
      : ui.mode === "manual" && TT.beyond(ui.must) && ui.startAt
      ? tr("Start training") + " · " + s.c + "×" + s.r
      : tr("Start") + " · " + (ui.mode === "manual" ? BAND[Math.min(ui.level, Math.floor(microTop(s)))] : modeName(ui.mode)) + " · " + s.c + "×" + s.r;
}
$("startBtn").onclick = () => (ui.mode === "trial" ? trialStart() : replaceGame(() => (ui.mode === "manual" ? generateFromUi() : startMode())));
// "New puzzle" after a game and in the menu: the same settings, or the same mode
const newSameLabel = () => (ui.mode === "manual" ? BAND[ui.level] : modeName(ui.mode));
const newSame = () => (ui.mode === "manual" ? generateFromUi() : ui.mode === "trial" ? trialStart() : startMode());

// ---------- Generation in the background
// The work happens in js/worker.js. If it cannot be started, the same runs in the page (slower to watch, same result).
const newWorker = () => new Worker("js/worker.js");
let genToken = 0;
function generate(req, label, onDone) {
  const tok = ++genToken;
  $("busy").hidden = false;
  syncClock();
  $("busyText").textContent = label;
  $("busySub").textContent = "";
  const finish = (p) => {
    if (tok !== genToken) return;
    $("busy").hidden = true;
    onDone(p);
  };
  try {
    if (worker) worker.terminate();
    worker = newWorker();
    worker.onmessage = (e) => {
      if (e.data.type === "progress") $("busySub").textContent = tr("{n} tries · last {v}", { n: e.data.tries, v: dec(e.data.level + e.data.decimal / 10) });
      else {
        worker.terminate();
        worker = null;
        finish(e.data.puzzle);
      }
    };
    worker.onerror = () => {
      worker = null;
      setTimeout(() => finish(generateGraded(E, req)), 30);
    };
    worker.postMessage(req);
  } catch (err) {
    setTimeout(() => finish(generateGraded(E, req)), 30);
  }
}
$("busyCancel").onclick = () => {
  genToken++;
  if (worker) {
    worker.terminate();
    worker = null;
  }
  $("busy").hidden = true;
  syncClock();
};

// trainL: a training board for that technique (train.js); otherwise from the switch "Start where it is next"
function generateFromUi(trainL) {
  const s = SIZES[ui.sizeIdx],
    nu = NUANCES.find((x) => x.id === ui.nuance) || NUANCES[0],
    tL = trainL || (ui.mode === "manual" && ui.startAt && TT.beyond(ui.must) ? ui.must : 0);
  const req = {
    rows: s.r,
    cols: s.c,
    level: Math.min(ui.level, Math.floor(microTop(s))), // a 4×4 cannot go higher: no long search for what is not there
    must: tL || ui.must || 0,
    startAt: tL,
    seed: (Math.random() * 1e9) >>> 0,
    budget: 20000,
    lo: nu.lo,
    hi: nu.hi,
    nuance: nu.id,
    kind: ui.kind,
    maxRegion: ui.maxRegion,
    np: noPen(), // hit the band for the grade without pencil
  };
  if (tL) {
    generate(req, tr("Looking for a board where {tech} is next …", { tech: TT.lower(tL) }), (p) => trainLoad(p, tL, "new"));
    return;
  }
  generate(
    req,
    tr("Looking for grade {g}", { g: req.level }) +
      (ui.must ? " " + tr("with {tech}", { tech: TT.lower(ui.must) }) : "") +
      (nu.id !== "alle" ? " (" + nu.label.toLowerCase() + ")" : "") +
      " …",
    (p) => {
      loadPuzzle(p, null, {});
      go("game");
      const n2 = NUANCES.find((x) => x.id === p.nuance);
      if (ui.must && techOf(p) !== ui.must)
        setMsg(tr("Could not find a puzzle with {tech} in time. This one requires {got}.", { tech: TT.lower(ui.must), got: TT.lower(techOf(p)) }), "bad");
      else if (pTargetBand(p) !== p.target)
        setMsg(tr("Could not find grade {g} in time. Showing the closest: {v}.", { g: p.target, v: levelValue(p) }), "bad");
      else if (n2 && p.grade && (Math.round((shownGrade(p) % 1) * 10) < n2.lo || Math.round((shownGrade(p) % 1) * 10) > n2.hi))
        setMsg(tr("Could not find a {n} puzzle in time. Showing {v}.", { n: n2.label.toLowerCase(), v: levelValue(p) }), "bad");
    },
  );
}
function startDaily() {
  const ds = dailySpec();
  if (P && meta && meta.daily === ds.key) {
    go("game");
    return;
  }
  const done = games.find((g) => g.daily === ds.key && g.solved);
  const run = () => {
    const cached = store.get("daily", null);
    const open = (p) => {
      loadPuzzle(p, null, { daily: ds.key });
      go("game");
      if (done) setMsg(tr("You have already solved today's puzzle. This time it counts as a normal game."), "");
    };
    if (cached && cached.key === ds.key && cached.puzzle) {
      open(cached.puzzle);
      return;
    }
    generate(
      // the same for everyone, whatever their setting: graded as the app's default, without pencil (17 Dec. 2026;
      // before, with pencil, while the card and the board showed the grade as the player's setting)
      { rows: ds.rows, cols: ds.cols, level: ds.level, seed: ds.seed, budget: 20000, lo: 0, hi: 9, nuance: "alle", maxRegion: GAME.dailyMaxRegion || 5, np: true },
      tr("Getting today's puzzle …"),
      (p) => {
        store.set("daily", { key: ds.key, puzzle: p });
        open(p);
      },
    );
  };
  replaceGame(run);
}

// Ask before a game in progress is replaced. The old one is stored as abandoned. A training board that is judged is not
// in progress: it is logged, so there is nothing to lose.
function hasProgress() {
  return P && !solved && !trainJudged() && trainTouched();
}
function replaceGame(then) {
  if (!hasProgress()) {
    then();
    return;
  }
  const empty = P.givens.filter((g) => !g).length,
    filled = entries.filter(Boolean).length;
  if (meta && meta.train) {
    // a training board is not in the statistics: nothing to lose but the board
    confirmSheet({
      title: tr("You have a training board in progress"),
      text: tr("{time} spent, {pct} % filled in. Training boards are not part of the statistics.", { time: fmt(elapsed()), pct: Math.round((100 * filled) / empty) }),
      ok: tr("Start new"),
      cancel: tr("Continue the old one"),
      onOk: () => {
        recordGame(false);
        then();
      },
      onCancel: () => go("game"),
    });
    return;
  }
  confirmSheet({
    title: tr("You have a game in progress"),
    text: tr("{grade} {v}, {time} spent, {pct} % filled in. If you start a new one, the old one counts as abandoned in your statistics.", {
      grade: BAND[pBand(P)],
      v: levelValue(P),
      time: fmt(elapsed()),
      pct: Math.round((100 * filled) / empty),
    }),
    ok: tr("Start new"),
    cancel: tr("Continue the old one"),
    onOk: () => {
      recordGame(false);
      then();
    },
    onCancel: () => go("game"),
  });
}
