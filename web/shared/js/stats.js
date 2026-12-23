// Statistics: tabs, key figures, activity and latest games. The indices, Skill, Focus and Debug are in statui.js.

function streaks(list = games) {
  const days = new Set(list.filter((g) => g.solved).map((g) => g.day));
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let current = 0;
  while (days.has(dayKey(d))) {
    current++;
    d.setDate(d.getDate() - 1);
  }
  const sorted = [...days].sort();
  let best = 0,
    run = 0,
    prev = null;
  for (const k of sorted) {
    const t = new Date(k + "T12:00:00");
    run = prev && Math.round((t - prev) / 86400000) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = t;
  }
  return { current, best, days };
}
// 4×4 is a game of its own in the statistics (core.js): a switch at the top picks which games everything is drawn from The
// statistics, one tab at a time (2 Dec. 2026: only the open tab is drawn). The 4×4 games are a game of their own (core.js):
// the Games tab has a filter for them; the other tabs are about the games from 5×5 up, which the statistics model learns
// from. What you have played is counted with them all (Overview; 22 Dec. 2026). Debug is a tab only with the setting on.
function statTabs() {
  return [
    ["overblik", tr("Overview"), statOverview],
    ["skill", smFitted() ? tr("Skill") : tr("Techniques"), statSkillTab],
    ["fokus", tr("Focus"), focusPanelNew],
    ["opgaver", tr("Games"), statGamesTab],
    ["kuriosa", tr("Curiosities"), curioPanel],
  ].concat(settings.debug ? [["debug", tr("Debug"), () => debugPanel() + ratingPanel()]] : []);
}
// A tab with nothing to show yet: how many games it takes (Focus: the first ones are its usual)
function emptyTab(k) {
  const n = { fokus: SM.FOCUS_MIN + FOCUS_GAMES, kuriosa: CU_GAMES }[k],
    z = SIZES.find((x) => x.r * x.c > 16);
  return n ? tr("Shows after {n} games on {size} or larger.", { n, size: z.c + "×" + z.r }) : tr("This fills in as you play more games.");
}
function renderStats() {
  const body = $("statsBody");
  if (!games.length) {
    body.innerHTML =
      `<div class="empty"><div class="stamp" aria-hidden="true">数</div><p><b>${tr("No games yet.")}</b><br>${tr("Solve your first puzzle and your statistics will show up here.")}</p>` +
      `<button class="primary" type="button" id="stFirst">${tr("New game")}</button></div>`;
    $("stFirst").onclick = () => go("new");
    return;
  }
  const tabs = statTabs();
  if (!tabs.some(([k]) => k === ui.statsTab)) ui.statsTab = "overblik";
  const tab = tabs.find(([k]) => k === ui.statsTab);
  const html = ui.statsTab === "opgaver" ? statGamesScoped() : withScope("main", tab[2]);
  body.innerHTML =
    `<div class="seg" id="statTabs" role="tablist">` +
    tabs.map(([k, t]) => `<button type="button" role="tab" data-k="${k}" aria-pressed="${k === ui.statsTab}">${t}</button>`).join("") +
    `</div>` +
    (html || `<div class="panelcard"><p class="sub">${emptyTab(ui.statsTab)}</p></div>`);
  foldLong(body);
  const open = (k) => {
    ui.statsTab = k;
    saveUi();
    renderStats();
    window.scrollTo(0, 0);
  };
  body.querySelectorAll("#statTabs button").forEach((b) => (b.onclick = () => open(b.dataset.k)));
  // the indices and links that open a tab
  body.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => open(b.dataset.tab)));
  body.querySelectorAll("#aidSeg button").forEach(
    (b) =>
      (b.onclick = () => {
        ui.aidF = +b.dataset.a;
        saveUi();
        renderStats();
      }),
  );
  body.querySelectorAll("#statScope button").forEach(
    (b) =>
      (b.onclick = () => {
        ui.statScope = b.dataset.s;
        saveUi();
        renderStats();
      }),
  );
  const cp = $("gradeCopy");
  if (cp)
    cp.onclick = async () => {
      try {
        await navigator.clipboard.writeText(gradeExport());
        toast(tr("Copied. Paste it into the chat with Claude."));
      } catch (e) {
        toast(tr("Could not copy"));
      }
    };
  bindFocus(body);
  bindGameRows(body);
  // Tap a day in the activity map: show the day's games
  body.querySelectorAll(".heat rect[data-day]").forEach((r) => (r.onclick = () => daySheet(r.dataset.day)));
}
// Overview: the counts, the three indices and the activity
function statOverview() {
  const all = games,
    won = all.filter((g) => g.solved);
  const st = streaks(all);
  const clean = won.filter((g) => !g.hints).length;
  const totalMs = all.reduce((a, g) => a + g.ms, 0);
  const finished = all.length;
  // Total time in small units: "3 h 12 min"
  const totMin = Math.round(totalMs / 60000),
    unit = (u) => `<small style="display:inline;font-size:15px"> ${u} </small>`;
  const totalTxt = totMin < 60 ? totMin + unit(tr("min")) : Math.floor(totMin / 60) + unit(tr("h")) + (totMin % 60) + unit(tr("min"));
  return (
    `<div class="kpis">
    <div class="kpi"><b>${won.length}</b><span>${tr("Puzzles solved")}</span><small>${finished > won.length ? tr("{n} given up", { n: finished - won.length }) : tr("none given up")}</small></div>
    <div class="kpi"><b>${st.current}</b><span>${st.current === 1 ? tr("Day in a row") : tr("Days in a row")}</span><small>${st.best === 1 ? tr("Record: 1 day") : tr("Record: {n} days", { n: st.best })}</small></div>
    <div class="kpi"><b>${won.length ? Math.round((100 * clean) / won.length) : 0} %</b><span>${tr("Without hints")}</span><small>${tr("{a} of {b} solved", { a: clean, b: won.length })}</small></div>
    <div class="kpi"><b>${totalTxt}</b><span>${tr("Total time")}</span><small>${tr("all sizes")}</small></div>
  </div>` +
    statIndicesHtml() +
    `<div class="panelcard"><h3>${tr("Activity")}</h3><p>${tr("Puzzles solved per day.")}</p>${heatmap(won)}</div>`
  );
}
// Skill: the level, the techniques, practice and the hints
function statSkillTab() {
  let html = skillPanel() + trainPanel();
  const tc = new Array(TECHS.methods.length).fill(0);
  ownGames().forEach((g) => (g.hintTechs || []).forEach((t) => tc[t]++));
  const totalHints = tc.reduce((a, b) => a + b, 0);
  if (totalHints) {
    // per technique (a unit), named as everywhere: the technique's name, not the method's
    const byUnit = new Map();
    tc.forEach((n, t) => n && byUnit.set(TT.unitOf(t), (byUnit.get(TT.unitOf(t)) || 0) + n));
    const rows = [...byUnit].sort((a, b) => TT.order(a[0], b[0])),
      maxT = Math.max(...rows.map((r) => r[1]));
    html +=
      `<div class="panelcard"><h3>${tr("What hints have taught you")}</h3><p>${tr("The hardest technique in each hint.")}</p>` +
      rows
        .map(
          ([u, n]) =>
            `<div class="barrow" data-tip="${esc(TT.name(u))}: ${n === 1 ? tr("1 hint") : tr("{n} hints", { n })}">` +
            `<span class="name">${esc(TT.name(u))}</span><span class="cnt">${n}</span><span class="best"></span>` +
            `<span class="track"><span class="fill" style="display:block;width:${((100 * n) / maxT).toFixed(1)}%"></span></span></div>`,
        )
        .join("") +
      `</div>`;
  }
  return html;
}
// Games: the filter for 4×4 (when there are any), then the weeks, the grades and the route, and the games themselves
function statGamesScoped() {
  const hasMicro = SIZES.some((x) => x.r * x.c <= 16) && games.some(isMicro);
  if (!hasMicro || ui.statScope !== "micro") ui.statScope = "main";
  if (hasMicro && games.every(isMicro)) ui.statScope = "micro"; // nothing under the other
  const filter = hasMicro
    ? `<div class="seg scopeseg" id="statScope" role="group" aria-label="${esc(tr("Which games"))}">` +
      [
        ["main", tr("{size} and up", { size: SIZES.filter((x) => x.r * x.c > 16).map((x) => x.c + "×" + x.r)[0] })],
        ["micro", tr("4×4")],
      ]
        .map(([k, t]) => `<button type="button" data-s="${k}" aria-pressed="${k === ui.statScope}">${t}</button>`)
        .join("") +
      `</div>`
    : "";
  return filter + withScope(ui.statScope, statGamesTab);
}
function statGamesTab() {
  const own = ownGames(),
    won = own.filter((g) => g.solved),
    last = won.slice(-30),
    recent = own.slice(-15).reverse();
  return (
    weeksHtml() +
    (last.length >= 2 ? `<div class="panelcard"><h3>${tr("Difficulty over time")}</h3>${aidFilterHtml(won)}${aidFiltered(won).length ? trendChart(aidFiltered(won).slice(-30)) : `<p class="sub">${tr("No solved games with this aid yet.")}</p>`}</div>` : "") +
    gradeSizeHtml() +
    routePanel() +
    (recent.length
      ? `<div class="panelcard"><h3>${tr("Recent games")}</h3><p>${tr("Tap a game for its route, or to play it again.")}</p><div class="games">` + recent.map(gameRow).join("") + `</div></div>`
      : "")
  );
}
// Compare games with the same aid (7 Dec. 2026): a filter over "Difficulty over time" when more than one aid was used
const aidFiltered = (list) => (ui.aidF == null || ui.aidF < 0 ? list : list.filter((g) => aidTools(g) === ui.aidF));
function aidFilterHtml(list) {
  const has = AIDS.map((x, a) => a).filter((a) => a !== AID.HINT && list.some((g) => aidTools(g) === a));
  if (has.length < 2) {
    ui.aidF = -1;
    return "";
  }
  if (!has.includes(ui.aidF)) ui.aidF = -1;
  return (
    `<div class="seg aidseg" id="aidSeg" role="group" aria-label="${esc(tr("Which aid"))}">` +
    [[-1, tr("All")], ...has.map((a) => [a, aidName(a)])].map(([a, t]) => `<button type="button" data-a="${a}" aria-pressed="${a === (ui.aidF ?? -1)}">${esc(t)}</button>`).join("") +
    `</div>`
  );
}
// One line in a game list (latest games and the day's games)
function gameRow(g) {
  const d = new Date(g.end);
  const when =
    d.toLocaleDateString(LOCALE, { day: "numeric", month: "short" }) + " " + tr("at {time}", { time: d.toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" }) });
  const tags = [
    g.daily ? tr("Daily") : "",
    g.hints ? (g.hints === 1 ? tr("1 hint") : tr("{n} hints", { n: g.hints })) : "",
    !g.solved ? (g.revealed ? tr("Solution shown") : tr("Given up")) : "",
    g.dbg && g.dbg.length ? tr("note") : "",
    aidText(g), // the aid it was played with (core.js)
  ].filter(Boolean);
  return (
    `<button class="game ${g.solved ? "" : "lost"}" type="button" data-code="${esc(g.code)}" data-id="${esc(g.id)}"><span class="v">${dec(gradeFor(g))}</span>` +
    `<span><span class="t">${esc(BAND[gBand(g)])} · ${g.cols}×${g.rows}</span><br><span class="s">${when}${tags.length ? " · " + tags.join(" · ") : ""}${plText(g) ? "<br>" + plText(g) : ""}${sealLine(g) ? "<br>" + sealLine(g) : ""}</span></span>` +
    `<span class="b">${g.solved ? fmt(g.ms) : Math.round((100 * (g.filled || 0)) / Math.max(1, g.empty || 1)) + " %"}</span></button>`
  );
}
function bindGameRows(root, before) {
  root.querySelectorAll(".game").forEach(
    (b) =>
      (b.onclick = () => {
        const g = games.find((x) => x.id === b.dataset.id);
        const open = () => {
          if (g && g.moves) gameSheet(g);
          else
            confirmSheet({
              title: tr("Play again?"),
              text: tr("The same puzzle from the start. It counts as a new game."),
              ok: tr("Play again"),
              onOk: () => beginGame(() => importCode(b.dataset.code, { replay: true })),
            });
        };
        if (before) before(open);
        else open();
      }),
  );
}
function daySheet(day) {
  hideTip();
  const list = games.filter((g) => g.day === day).reverse();
  const d = new Date(day + "T12:00:00");
  const title = d.toLocaleDateString(LOCALE, { weekday: "long", day: "numeric", month: "long" });
  const won = list.filter((g) => g.solved);
  const sub = list.length
    ? (won.length === 1 ? tr("1 solved") : tr("{n} solved", { n: won.length })) +
      (list.length > won.length ? " · " + tr("{n} not solved", { n: list.length - won.length }) : "") +
      (won.length ? " · " + tr("{time} in total", { time: fmt(won.reduce((a, g) => a + g.ms, 0)) }) : "")
    : tr("No games this day.");
  openSheet(
    `<h2>${esc(title[0].toUpperCase() + title.slice(1))}</h2><p class="sub">${sub}</p>` +
      (list.length ? `<div class="games">${list.map(gameRow).join("")}</div>` : "") +
      `<div class="actions"><button class="primary" type="button" id="dayClose">${tr("Close")}</button></div>`,
    (b) => {
      b.querySelector("#dayClose").onclick = closeSheet;
      bindGameRows(b, (open) => {
        closeSheet();
        setTimeout(open, 280);
      });
    },
  );
}
function heatmap(won) {
  const count = {};
  won.forEach((g) => (count[g.day] = (count[g.day] || 0) + 1));
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const dow = (today.getDay() + 6) % 7;
  const start = new Date(today);
  start.setDate(start.getDate() - dow - 7 * 11);
  const C = 17,
    Gp = 3,
    L = 22,
    T = 16,
    W = 12;
  // one hue from light to dark in six steps, scaled to your busiest day in the 12 weeks (a fixed 1, 2, 3+ put every day
  // of a 15-game habit in the darkest step)
  const fills = ["var(--chip)", 24, 38, 52, 66, 82, 100].map((p) => (typeof p === "string" ? p : `color-mix(in srgb, var(--you) ${p}%, var(--cell))`));
  const d0 = new Date(start),
    seen = [];
  for (let k = 0; k < W * 7; k++) {
    const d = new Date(d0);
    d.setDate(d0.getDate() + k);
    if (d <= today) seen.push(count[dayKey(d)] || 0);
  }
  const top = Math.max(1, ...seen),
    step = (n) => (n ? Math.min(6, Math.max(1, Math.ceil((6 * n) / top))) : 0);
  let s = `<svg class="heat" viewBox="0 0 ${L + W * (C + Gp)} ${T + 7 * (C + Gp)}" role="img" aria-label="${tr("Activity over the last 12 weeks")}">`;
  [tr("M"), "", tr("W"), "", tr("F"), "", tr("S")].forEach((t, r) => {
    if (t) s += `<text x="0" y="${T + r * (C + Gp) + 12.5}" font-size="10" fill="var(--mute)">${t}</text>`;
  });
  let lastMonth = -1;
  for (let w = 0; w < W; w++) {
    const first = new Date(start);
    first.setDate(start.getDate() + w * 7);
    if (first.getMonth() !== lastMonth) {
      lastMonth = first.getMonth();
      if (w < W - 1)
        s += `<text x="${L + w * (C + Gp)}" y="10" font-size="10" fill="var(--mute)">${first.toLocaleDateString(LOCALE, { month: "short" }).replace(".", "")}</text>`;
    }
    for (let r = 0; r < 7; r++) {
      const d = new Date(start);
      d.setDate(start.getDate() + w * 7 + r);
      if (d > today) continue;
      const k = dayKey(d),
        n = count[k] || 0;
      const label =
        d.toLocaleDateString(LOCALE, { weekday: "short", day: "numeric", month: "short" }) + ": " + (n ? tr("{n} solved", { n }) : tr("none"));
      s +=
        `<rect x="${L + w * (C + Gp)}" y="${T + r * (C + Gp)}" width="${C}" height="${C}" rx="4" fill="${fills[step(n)]}" data-tip="${esc(label)}" data-day="${k}" style="cursor:pointer"` +
        (k === dayKey(today) ? ` stroke="var(--ink)" stroke-width="1.5"` : "") +
        `/>`;
    }
  }
  s += `</svg><div class="legendrow">${tr("Fewer")} ${fills.map((f) => `<i style="background:${f}"></i>`).join("")} ${tr("More|count")} <span class="heatmax">${tr("(up to {n} a day)", { n: top })}</span></div>`;
  return s;
}
function trendChart(list) {
  const W = 320,
    H = 150,
    X0 = 26,
    R = 10,
    T = 10,
    B = 20;
  const maxV = Math.min(Math.ceil(GW.cap), Math.max(3, Math.ceil(Math.max(...list.map(gradeFor)) + 0.5)));
  const minV = Math.max(1, Math.floor(Math.min(...list.map(gradeFor))));
  const x = (i) => X0 + (list.length === 1 ? (W - X0 - R) / 2 : (i * (W - X0 - R)) / (list.length - 1));
  const y = (v) => T + (H - T - B) * (1 - (v - minV) / Math.max(1, maxV - minV));
  let s = `<svg class="trend" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Difficulty of your latest solved puzzles")}">`;
  const step = maxV - minV > 6 ? 2 : 1;
  for (let v = minV; v <= maxV; v += step)
    s +=
      `<line x1="${X0}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--grid)" stroke-width="1"/>` +
      `<text x="${X0 - 8}" y="${y(v) + 4}" font-size="10" text-anchor="end" fill="var(--mute)">${v}</text>`;
  s += `<text x="${X0}" y="${H - 4}" font-size="10" fill="var(--mute)">${tr("oldest")}</text><text x="${W - R}" y="${H - 4}" font-size="10" text-anchor="end" fill="var(--mute)">${tr("newest")}</text>`;
  s += `<polyline points="${list.map((g, i) => x(i) + "," + y(gradeFor(g))).join(" ")}" fill="none" stroke="var(--you)" stroke-width="2" stroke-linejoin="round" opacity="0.55"/>`;
  list.forEach((g, i) => {
    const d = new Date(g.end).toLocaleDateString(LOCALE, { day: "numeric", month: "short" });
    const tip = `${d}: ${BAND[gBand(g)]} ${dec(gradeFor(g))} · ${g.cols}×${g.rows} · ${fmt(g.ms)}${g.hints ? " · " + (g.hints === 1 ? tr("1 hint") : tr("{n} hints", { n: g.hints })) : ""}${plText(g) ? " · " + plText(g) : ""}`;
    s += aidDot(x(i), y(gradeFor(g)), g, "var(--you)", 4.5) + `<circle cx="${x(i)}" cy="${y(gradeFor(g))}" r="13" fill="transparent" data-tip="${esc(tip + (aidText(g) ? " · " + aidText(g) : ""))}"/>`;
  });
  const lg = aidLegend(list, "var(--you)");
  s += lg
    ? `</svg><div class="legendrow lg2">${lg}</div>`
    : `</svg><div class="legendrow"><i style="background:var(--you);border-radius:50%"></i> ${tr("without hints")} &nbsp; <i style="box-shadow:inset 0 0 0 2px var(--you);border-radius:50%"></i> ${tr("with hints")}</div>`;
  return s;
}
// Long explanations fold away, so the numbers and findings come first:
// - notes on how to read something (.caveat; neighbouring notes together) go behind "How to read it"
// - what a card found (.found) is never folded
// - a long introduction keeps its first sentence; the rest is behind "More"
// Short texts, findings and empty-state notes stay as they are. Works on the finished DOM, so it covers every panel and
// both languages; the elements are moved, not copied, so ids and handlers keep working.
const FOLD_AT = 110;
function foldLong(root) {
  const len = (el) => el.textContent.trim().length;
  // the notes on method
  const done = new Set();
  root.querySelectorAll("p.caveat").forEach((p) => {
    if (done.has(p) || p.closest("details.tldr")) return; // already behind a short line (tldr)
    const group = [p];
    let n = p.nextElementSibling;
    while (n && n.matches("p.caveat")) group.push(n), (n = n.nextElementSibling);
    group.forEach((x) => done.add(x));
    if (group.reduce((a, x) => a + len(x), 0) <= FOLD_AT) return;
    const d = document.createElement("details");
    d.className = "fold how";
    d.innerHTML = `<summary>${tr("How to read it")}</summary>`;
    p.parentNode.insertBefore(d, p);
    group.forEach((x) => d.appendChild(x));
  });
  // long introductions: the first sentence stays
  root.querySelectorAll(".panelcard > p:not([class])").forEach((p) => {
    if (len(p) <= FOLD_AT) return;
    const re = /[.!?](\s+)(?=[A-ZÆØÅ“"+–])/; // not before a digit: "pr. 100" is no sentence end
    let at = null;
    for (const node of p.childNodes) {
      if (node.nodeType !== 3) continue;
      const m = re.exec(node.textContent);
      if (m) {
        at = { node, i: m.index + 1 };
        break;
      }
    }
    if (!at) return;
    const rest = at.node.splitText(at.i);
    rest.textContent = rest.textContent.replace(/^\s+/, "");
    const lead = [];
    for (const node of [...p.childNodes]) {
      if (node === rest) break;
      lead.push(node);
    }
    if (lead.reduce((a, x) => a + x.textContent.length, 0) > 140) {
      p.normalize();
      return;
    }
    const d = document.createElement("details"),
      sum = document.createElement("summary"),
      body = document.createElement("p");
    d.className = "fold lead";
    lead.forEach((x) => sum.appendChild(x));
    sum.insertAdjacentHTML("beforeend", ` <span class="more">${tr("More")}</span>`);
    while (p.firstChild) body.appendChild(p.firstChild);
    d.append(sum, body);
    p.replaceWith(d);
  });
}
