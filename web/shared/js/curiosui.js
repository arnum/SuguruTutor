"use strict";
// The Curiosities tab (16 Dec. 2026; 22 Dec.: cut to the charts that connect things): what your games say about how you
// play. The numbers come from curios.js (pure); this file draws them. A card says what it found first, then draws it, and
// how to read it last (folded when it is long, stats.js foldLong); a chart with nothing to find does not belong here.
const CU_GAMES = 5; // games before the tab shows
function curioPanel() {
  const list = ownGames().filter((g) => g.end).sort(byEnd);
  if (list.length < CU_GAMES) return "";
  const C = curios(list, E, games);
  return [cuCharacter(characterOf(list, games.filter((g) => g.end).sort(byEnd))), cuQuick(C), cuTrail(C), cuSlowest(C), cuWrong(C), cuMiddle(C), cuFastest(C), cuRecords(C)].join("");
}
const cuCard = (title, found, body, how) => `<div class="panelcard"><h3>${title}</h3>${found ? `<p class="found">${found}</p>` : ""}${body}${how ? `<p class="caveat">${how}</p>` : ""}</div>`;
const cuNum = (n) => Number(n).toLocaleString(LOCALE);
const cuSvg = (H, label) => `<svg class="trend" viewBox="0 0 ${CW} ${H}" role="img" aria-label="${esc(label)}">`;
// a step for a count axis: about four lines
const cuStep = (top) => {
  const raw = top / 4,
    p = Math.pow(10, Math.floor(Math.log10(Math.max(1, raw))));
  return [1, 2, 5, 10].map((k) => k * p).find((s) => s >= raw) || p * 10;
};
const cuFamLegend = (seen) =>
  `<div class="legendrow lg2">` +
  [1, 2, 3, 4, 5]
    .filter((f) => seen.has(f))
    .map((f) => lgi(`<i style="background:var(--fam${f})"></i>`, esc(FAM_NAME()[f])))
    .join("") +
  `</div>`;
const cuWhen = (end) => dShort(end);

// ---------- The character sheet: how you play, as a small board. Each row is a line between two names (character.js), your
// mark in one of its five cells: a disc for your last games, a ring for all of them when they lie elsewhere. The name on
// your side is bold; in the middle cell neither is
const CU_LINES = () => ({
  tries: [tr("Oracle"), tr("prove first"), tr("Wild mage"), tr("try your way forward")],
  goesOn: [tr("Cleric"), tr("slow down after an error"), tr("Berserker"), tr("charge on after an error")],
  region: [tr("Ranger"), tr("go number by number"), tr("Druid"), GAME.curioRegions ? tr("go region by region") : tr("go box by box")],
  jumps: [tr("Dwarf"), tr("stay close"), tr("Elf"), tr("jump around")],
  aids: [tr("Monk"), tr("play without aids"), tr("Artificer"), tr("play with aids")],
  stretch: [tr("Bard"), tr("choose what you master"), tr("Dragon slayer"), tr("choose what is hard")],
  days: [tr("Wanderer"), tr("play when it suits you"), tr("Paladin"), tr("play every day")],
});
const CU_REGIONS = [["tries", "goesOn"], ["region", "jumps"], ["aids", "stretch", "days"]]; // how you think, look and choose
const CU_PLACES = 5;
function cuCharacter(S) {
  const L = CU_LINES(),
    by = {};
  S.forEach((x) => (by[x.k] = x));
  const regions = CU_REGIONS.map((ks) => ks.filter((k) => by[k])).filter((ks) => ks.length);
  if (regions.length < CU_REGIONS.length) return ""; // too few games for a sheet
  const cell = (p) => Math.min(CU_PLACES - 1, Math.floor(p * CU_PLACES)),
    mid = (CU_PLACES - 1) / 2,
    side = (k) => (cell(by[k].now) < mid ? 0 : cell(by[k].now) > mid ? 1 : null);
  let ring = false;
  const row = (k, r) => {
    const at = cell(by[k].now),
      was = cell(by[k].all),
      moved = was !== at && Math.abs(by[k].all - by[k].now) >= 0.5 / CU_PLACES, // not for a hair across a cell's edge
      s = side(k),
      end = (i) => `<span class="chend${i ? " r" : ""}${s === i ? " on" : ""}"><b>${esc(L[k][2 * i])}</b><small>${esc(L[k][2 * i + 1])}</small></span>`;
    ring = ring || moved;
    const cells = Array.from({ length: CU_PLACES }, (_, i) => `<i>${i === at ? '<u class="now"></u>' : moved && i === was ? '<u class="all"></u>' : ""}</i>`).join("");
    return `<div class="chrow rt${r}">${end(0)}<span class="chcells" role="img" aria-label="${esc(tr("{a} to {b}: place {n} of {m}", { a: L[k][0], b: L[k][2], n: at + 1, m: CU_PLACES }))}">${cells}</span>${end(1)}</div>`;
  };
  return cuCard(
    tr("Character sheet"),
    "",
    `<div class="character">${regions.map((ks, r) => `<div class="chregion">${ks.map((k) => row(k, r)).join("")}</div>`).join("")}</div>`,
    tr("Each row runs between two ways to play, and neither is better. The dot is your last {n} games.", { n: CHR.LATELY }) + (ring ? " " + tr("The ring is all your games.") : ""),
  );
}

// ---------- Two moves decide the game: the share of a game's time that goes on its two slowest moves, per grade
// band, by what the board needed there; against what two moves would take if all took alike
function cuSlowest(C) {
  const W = C.slowest,
    L = W.bands;
  if (L.length < 2) return "";
  const H = 190,
    X0 = 38,
    R = 8,
    T = 18,
    B = 34,
    bw = Math.min(56, (CW - X0 - R) / L.length),
    sum = (b) => b.fam.reduce((a, x) => a + x, 0),
    top = Math.min(1, Math.max(...L.map(sum)) * 1.1),
    Y = (v) => T + (H - T - B) * (1 - v / top),
    seen = new Set();
  let s = cuSvg(H, tr("Two moves decide the game"));
  for (let v = 0, d = cuStep(100 * top); v <= 100 * top; v += d)
    s += `<line x1="${X0}" x2="${CW - R}" y1="${Y(v / 100)}" y2="${Y(v / 100)}" stroke="var(--grid)"/><text x="${X0 - 6}" y="${Y(v / 100) + 4}" font-size="11" text-anchor="end" fill="var(--mute)">${v} %</text>`;
  L.forEach((b, i) => {
    const x = X0 + i * bw + 4,
      w = bw - 8;
    let y = Y(0);
    b.fam.forEach((v, f) => {
      if (!f || !v) return;
      seen.add(f);
      const h = Y(0) - Y(v);
      y -= h;
      s += `<rect x="${x}" y="${y}" width="${w}" height="${Math.max(0.5, h - 1)}" fill="var(--fam${f})"${f === 1 ? ' stroke="var(--mute)" stroke-width="0.6"' : ""} data-tip="${esc(tr("Grade {g}, {tech}: {p} % of the time ({n} games)", { g: b.band, tech: FAM_NAME()[f], p: Math.round(100 * v), n: b.n }))}"/>`;
    });
    s += `<line x1="${x - 3}" x2="${x + w + 3}" y1="${Y(b.even)}" y2="${Y(b.even)}" stroke="var(--mute)" stroke-width="2.5"/>`;
    s += `<text x="${x + w / 2}" y="${y - 5}" font-size="11" text-anchor="middle" fill="var(--ink)">${Math.round(100 * sum(b))} %</text>`;
    s += `<text x="${x + w / 2}" y="${H - 20}" font-size="11" text-anchor="middle" fill="var(--mute)">${b.band}</text>`;
  });
  s += `<text x="${X0 + (bw * L.length) / 2}" y="${H - 5}" font-size="11" text-anchor="middle" fill="var(--mute)">${tr("Grade")}</text></svg>`;
  return cuCard(
    tr("Two moves decide the game"),
    tr("They take {p} % of the time at grade {a} and {q} % at grade {b}.", { a: L[0].band, p: Math.round(100 * sum(L[0])), b: L[L.length - 1].band, q: Math.round(100 * sum(L[L.length - 1])) }),
    s + cuFamLegend(seen) + `<div class="legendrow lg2">${lgi(`<i style="background:var(--mute);height:3px;border-radius:2px"></i>`, tr("two moves' share, if all took the same time"))}</div>`,
    tr("The bars: how much of a game's time its two slowest moves took, by what the board needed there."),
  );
}
// Lines over a few named places on x: lines [{ pts: [{ x: 0.., y, tip }], op, dash, name }], o { H, title, ticks: [labels],
// axis, unit: (v) → text, level: a dashed level across with its name [y, name] }
function cuLines(lines, o) {
  const H = o.H || 190,
    X0 = 38,
    R = 14,
    T = 20,
    B = 34,
    n = o.ticks.length,
    top = Math.max(o.level ? o.level[0] : 0, ...lines.flatMap((l) => l.pts.map((p) => p.y))) * 1.12 || 1,
    X = (k) => X0 + ((CW - X0 - R) * (k + 0.5)) / n,
    Y = (v) => T + (H - T - B) * (1 - v / top);
  let s = cuSvg(H, o.title);
  s += yLines(yTicks(0, top, 4), Y, X0, R, 11, o.unit);
  if (o.level)
    s += `<line x1="${X0}" x2="${CW - R}" y1="${Y(o.level[0])}" y2="${Y(o.level[0])}" stroke="var(--mute)" stroke-width="1.5" stroke-dasharray="2 3"/><text x="${CW - R}" y="${Y(o.level[0]) - 5}" font-size="11" text-anchor="end" fill="var(--mute)">${o.level[1]}</text>`;
  lines.forEach((l) => {
    s += `<polyline points="${l.pts.map((p) => X(p.x) + "," + Y(p.y)).join(" ")}" fill="none" stroke="var(--you)" stroke-width="2.5" stroke-linejoin="round" opacity="${l.op}"${l.dash ? ` stroke-dasharray="${l.dash}"` : ""}/>`;
    l.pts.forEach((p) => (s += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="4.5" fill="var(--you)" stroke="var(--cell)" stroke-width="1.5" opacity="${l.op}" data-tip="${esc(p.tip)}"/>`));
  });
  o.ticks.forEach((t, k) => {
    s += `<text x="${X(k)}" y="${H - B + 14}" font-size="11" text-anchor="middle" fill="var(--ink)">${esc(t)}</text>`;
  });
  s += `<text x="${(X0 + CW - R) / 2}" y="${H - 5}" font-size="11" text-anchor="middle" fill="var(--mute)">${o.axis}</text></svg>`;
  const [on, off] = ["0 5px", "5px 9px"],
    swatch = (l) => `<i style="background:${l.dash ? `repeating-linear-gradient(90deg,var(--you) ${on},transparent ${off})` : "var(--you)"};height:3px;opacity:${l.op}"></i>`;
  return s + `<div class="legendrow lg2">${lines.map((l) => lgi(swatch(l), l.name)).join("")}</div>`;
}
// ---------- The trail of your eye: singles that were already there against those your last number opened, by distance
function cuTrail(C) {
  const T = C.trail;
  if (T.wait.length < 3 || T.wait[0].k !== 1) return "";
  const pts = (l, what) =>
      l.map((p) => ({ x: p.k - 1, y: p.sec, tip: what + ": " + tr("{s} per single ({n} numbers)", { s: fmtS(p.sec), n: cuNum(p.n) }) + " · " + tr("{p} % of your numbers lie this far away", { p: Math.round(100 * T.share[p.k - 1]) }) })),
    wait = tr("already there"),
    fresh = tr("opened by your last number"),
    a = T.wait[0],
    b = T.wait[T.wait.length - 1];
  const lines = [{ pts: pts(T.wait, wait), op: 1, name: wait }];
  if (T.fresh.length) lines.push({ pts: pts(T.fresh, fresh), op: 0.6, dash: "5 4", name: fresh });
  return cuCard(
    tr("The trail of your eye"),
    b.k === 5
      ? tr("A single next door to your last number takes you {a}, one five cells away or more {b}.", { a: fmtS(a.sec), b: fmtS(b.sec) })
      : tr("A single next door to your last number takes you {a}, one {k} cells away {b}.", { a: fmtS(a.sec), k: b.k, b: fmtS(b.sec) }),
    cuLines(lines, {
      title: tr("The trail of your eye"),
      ticks: ["1", "2", "3", "4", "5+"],
      axis: tr("Cells from your last number"),
      unit: (v) => dec(v, v % 1 ? 1 : 0),
    }),
    tr("Seconds per single: those you could already have placed, and those your last number opened."),
  );
}
// ---------- When numbers go wrong: the share of wrong numbers by the search before them and by what the board needed,
// then what a wrong number (or an interruption) does to the easy numbers after it
function cuWrong(C) {
  const names = [tr("a single was ready"), tr("{tech} was needed", { tech: TT.lower(TT.code("neighbour")) }), tr("a hard step was needed")],
    look = [{ op: 0.6, dash: "5 4" }, { op: 1 }, { op: 0.35 }],
    shown = C.tries.map((l, k) => Object.assign({ name: names[k], k }, look[k], l)).filter((l) => l.bins.length >= 2),
    single = shown.find((l) => l.k === 0);
  let html = "",
    found = "";
  if (single && shown.length > 1 && shown.reduce((a, l) => a + l.wrong, 0) >= 20) {
    // the longest searches where the board needed more, together: the worst of the dots alone would be partly luck
    const long = shown.filter((l) => l !== single).flatMap((l) => l.bins.filter((b) => b.k === CU.SEARCH.length - 1)),
      sum = (f) => long.reduce((a, b) => a + b[f], 0);
    if (long.length)
      found = tr("With a single ready, {a} % of your numbers are wrong. When the board needed more and you searched for over {s} seconds: {b} %.", {
        a: dec((100 * single.wrong) / single.n, 1),
        s: CU.SEARCH[CU.SEARCH.length - 1],
        b: dec((100 * sum("wrong")) / sum("n"), 0),
      });
    html = cuLines(
      shown.map((l) => ({ name: l.name, op: l.op, dash: l.dash, pts: l.bins.map((p) => ({ x: p.k, y: 100 * p.share, tip: l.name + ": " + tr("{p} % wrong ({a} of {b})", { p: dec(100 * p.share, 1), a: cuNum(p.wrong), b: cuNum(p.n) }) })) })),
      {
        title: tr("When numbers go wrong"),
        ticks: CU.SEARCH.map((v, k) => (k + 1 < CU.SEARCH.length ? v + "–" + CU.SEARCH[k + 1] : v + "+")),
        axis: tr("Seconds searched before the number"),
        unit: (v) => dec(v, v % 1 ? 1 : 0) + " %",
      },
    );
  }
  const after = cuAfter(C, !!html);
  return html || after ? cuCard(tr("When numbers go wrong"), found, html + after) : "";
}
// After a stumble: easy numbers just after a wrong number and after an interruption, against your usual
function cuAfter(C, second) {
  const S = C.stumble,
    w1 = S.wrong.find((p) => p.k === 1);
  if (S.wrong.length < 4 || !w1) return "";
  const pts = (l) => l.map((p) => ({ x: p.k - 1, y: p.sec, tip: tr("number {k}: {s} ({n} numbers)", { k: p.k, s: fmtS(p.sec), n: cuNum(p.n) }) })),
    lines = [{ name: tr("after a wrong number"), op: 1, pts: pts(S.wrong) }];
  if (S.away.length >= 4) lines.push({ name: tr("after an interruption"), op: 0.6, dash: "5 4", pts: pts(S.away) });
  return (
    (second ? `<h4 class="dh">${tr("And then")}</h4>` : "") +
    `<p class="found">${tr("The first easy number after a wrong one takes you {w} (your usual is {u}).", { w: fmtS(w1.sec), u: fmtS(S.usual) })}` +
    (S.stood != null && C.totals.wrongPer100 != null ? " " + tr("While a wrong number stands, {p} % of the numbers you place are wrong too (otherwise {q} %).", { p: Math.round(100 * S.stood), q: dec(C.totals.wrongPer100, 1) }) : "") +
    `</p>` +
    cuLines(lines, {
      title: tr("After a wrong number"),
      ticks: Array.from({ length: CU.AFTER }, (_, k) => String(k + 1)),
      axis: tr("the easy numbers after it, in seconds"),
      unit: (v) => dec(v, v % 1 ? 1 : 0),
      level: [S.usual, tr("your usual")],
    })
  );
}

// ---------- The middle of the puzzle: easy numbers and hard steps from the first number to the last
function cuMiddle(C) {
  const M = C.middle;
  if (M.filter((m) => m.easy != null).length < 5) return "";
  const H = 220,
    X0 = 34,
    R = 8,
    T = 8,
    HB = 30, // a strip at the bottom: the hard steps, and under them the numbers thought ahead
    B = 22,
    bw = (CW - X0 - R) / 10,
    ys = M.filter((m) => m.easy != null).map((m) => m.easy),
    y1 = Math.max(...ys) * 1.15,
    Y = (v) => T + (H - T - B - 2 * HB - 14) * (1 - v / y1),
    hsum = (m) => m.hard.reduce((a, b) => a + b, 0),
    cmax = Math.max(1, ...M.map((m) => Math.max(hsum(m), m.ahead))),
    hBase = H - B - HB - 6,
    aBase = H - B - 2,
    seen = new Set();
  let s = cuSvg(H, tr("The middle of the puzzle"));
  s += yLines(yTicks(0, y1, 4), Y, X0, R, 11);
  const line = M.map((m, i) => (m.easy != null ? `${X0 + (i + 0.5) * bw},${Y(m.easy)}` : null)).filter(Boolean);
  s += `<polyline points="${line.join(" ")}" fill="none" stroke="var(--you)" stroke-width="2.5" stroke-linejoin="round"/>`;
  s += `<line x1="${X0}" x2="${CW - R}" y1="${hBase}" y2="${hBase}" stroke="var(--grid)"/><line x1="${X0}" x2="${CW - R}" y1="${aBase}" y2="${aBase}" stroke="var(--grid)"/>`;
  M.forEach((m, i) => {
    const a = i * 10,
      b = a + 10;
    if (m.easy != null) s += `<circle cx="${X0 + (i + 0.5) * bw}" cy="${Y(m.easy)}" r="4" fill="var(--you)" data-tip="${esc(tr("{a}–{b} %: {s} per easy number", { a, b, s: fmtS(m.easy) }))}"/>`;
    // the hard steps, stacked by family as on the move strips
    let acc = hBase;
    const tip = esc(tr("{a}–{b} %: {n} hard steps", { a, b, n: hsum(m) }));
    for (let f = 1; f <= 5; f++) {
      if (!m.hard[f]) continue;
      seen.add(f);
      const hb = ((HB - 2) * m.hard[f]) / cmax;
      s += `<rect x="${X0 + i * bw + 3}" y="${acc - hb}" width="${bw - 6}" height="${hb}" fill="var(--fam${f})" data-tip="${tip}"/>`;
      acc -= hb;
    }
    if (m.ahead) {
      const hb = ((HB - 2) * m.ahead) / cmax;
      s += `<rect x="${X0 + i * bw + 3}" y="${aBase - hb}" width="${bw - 6}" height="${hb}" fill="var(--why)" data-tip="${esc(tr("{a}–{b} %: {n} numbers thought ahead", { a, b, n: m.ahead }))}"/>`;
    }
  });
  s += `<text x="${X0}" y="${H - 6}" font-size="11" fill="var(--mute)">${tr("first number")}</text><text x="${CW - R}" y="${H - 6}" font-size="11" text-anchor="end" fill="var(--mute)">${tr("last number")}</text></svg>`;
  const ok = M.map((m, i) => [m.easy, i]).filter(([v]) => v != null),
    top = (f) => M.reduce((a, m, i) => (f(m) > f(M[a]) ? i : a), 0),
    hardTop = top(hsum),
    aheadTop = top((m) => m.ahead);
  const at = (i) => ({ a: i * 10, b: i * 10 + 10 });
  let found = tr("An easy number takes you {a} at the start and {b} at the end.", { a: fmtS(ok[0][0]), b: fmtS(ok[ok.length - 1][0]) });
  if (hsum(M[hardTop])) found += " " + tr("Most hard steps come at {a}–{b} %.", at(hardTop));
  if (M[aheadTop].ahead) found += " " + tr("You think ahead most at {a}–{b} %.", at(aheadTop));
  const legend =
    `<div class="legendrow lg2">${lgi(`<i style="background:var(--you)"></i>`, tr("easy numbers"))}` +
    (M.some((m) => m.ahead) ? lgi(`<i style="background:var(--why)"></i>`, tr("thought ahead")) : "") +
    `</div>`;
  return cuCard(tr("The middle of the puzzle"), found, s + legend + cuFamLegend(seen), tr("The line: seconds per easy number, from your first number to your last. The bars: how many hard steps, and how many numbers you thought ahead."));
}

// ---------- What makes a number quick: each factor's line from its quickest level to its slowest, the others as they were
const CU_FACTOR = () => ({
  crowd: [tr("Empty cells around it"), (l) => (l === 0 ? tr("none") : l === 5 ? tr("5 or more") : String(l))],
  left: [tr("Cells still empty in its region"), (l) => (l === 1 ? tr("only this one") : l === 5 ? tr("5 or more") : String(l))],
  region: [tr("The size of its region"), (l) => (l === 6 ? tr("6 or more") : String(l))],
  choice: [tr("Easy numbers there were to find"), (l) => (l === 1 ? tr("only one") : l === 3 ? "3–4" : l === 5 ? tr("5 or more") : String(l))],
  inner: [tr("Its place on the board"), (l) => (l ? tr("in the middle") : tr("at the edge"))],
});
function cuQuick(C) {
  const Q = C.quick;
  if (!Q || !Q.length) return "";
  const F = CU_FACTOR(),
    RH = 40,
    T = 4,
    B = 20,
    H = T + RH * Q.length + B,
    X0 = 78,
    X1 = CW - 78,
    secs = Q.flatMap((q) => q.levels.map((x) => x.sec)),
    lo = Math.log(Math.min(...secs) * 0.9),
    hi = Math.log(Math.max(...secs) * 1.1),
    X = (v) => X0 + ((X1 - X0) * (Math.log(v) - lo)) / (hi - lo);
  let s = cuSvg(H, tr("What makes a number quick"));
  [0.5, 1, 2, 4, 8, 16, 32]
    .filter((v) => Math.log(v) >= lo && Math.log(v) <= hi)
    .forEach((v) => (s += `<line x1="${X(v)}" x2="${X(v)}" y1="${T}" y2="${H - B}" stroke="var(--grid)"/><text x="${X(v)}" y="${H - 5}" font-size="11" text-anchor="middle" fill="var(--mute)">${fmtS(v)}</text>`));
  Q.forEach((q, k) => {
    const y = T + k * RH,
      [title, name] = F[q.f],
      ly = y + 28,
      sorted = q.levels.slice().sort((a, b) => a.sec - b.sec),
      quick = sorted[0],
      slow = sorted[sorted.length - 1];
    s += `<text x="${X0}" y="${y + 12}" font-size="12" font-weight="700" fill="var(--ink)">${esc(title)}</text>`;
    s += `<line x1="${X(quick.sec)}" x2="${X(slow.sec)}" y1="${ly}" y2="${ly}" stroke="var(--you)" stroke-width="2" opacity="0.5"/>`;
    q.levels.forEach((x) => {
      const end = x === quick || x === slow;
      s += `<circle cx="${X(x.sec)}" cy="${ly}" r="${end ? 5.5 : 3.5}" fill="var(--you)"${end ? "" : ' opacity="0.6"'} data-tip="${esc(title + ": " + name(x.l) + " · " + tr("{s} per easy number ({n} numbers)", { s: fmtS(x.sec), n: cuNum(x.n) }))}"/>`;
    });
    s += `<text x="${X(quick.sec) - 9}" y="${ly + 4}" font-size="11" text-anchor="end" fill="var(--mute)">${esc(name(quick.l))}</text>`;
    s += `<text x="${X(slow.sec) + 9}" y="${ly + 4}" font-size="11" fill="var(--mute)">${esc(name(slow.l))}</text>`;
  });
  s += `</svg>`;
  const top = Q[0],
    tt = F[top.f][0],
    lv = top.levels.map((x) => x.sec);
  return cuCard(
    tr("What makes a number quick"),
    tr("What matters most: {f}, from {a} to {b}.", { f: tt.charAt(0).toLowerCase() + tt.slice(1), a: fmtS(Math.min(...lv)), b: fmtS(Math.max(...lv)) }),
    s,
    tr("Seconds per easy number. Each line runs from the quickest to the slowest, with everything else as it was: the longer the line, the more it matters."),
  );
}
// ---------- Records
function cuFastest(C) {
  const F = C.fastest,
    cells = (z) => z.split("×").reduce((a, n) => a * n, 1),
    sizes = Object.keys(F).sort((a, b) => cells(a) - cells(b) || a.localeCompare(b));
  if (!sizes.length) return "";
  // the grade bands down (there may be nine), the board sizes across (up to six), so it fits a phone: with more than
  // four sizes the band's word only in the tip, and on a very narrow screen the table scrolls rather than spill over
  const bands = [...new Set(sizes.flatMap((z) => Object.keys(F[z]).map(Number)))].sort((a, b) => a - b),
    words = sizes.length <= 4;
  const head = `<tr><th>${tr("Grade")}</th>${sizes.map((z) => `<th class="num">${z}</th>`).join("")}</tr>`,
    rows = bands
      .map(
        (b) =>
          `<tr><td data-tip="${esc(BAND[b] || "")}">${b}${words ? " " + esc(BAND[b] || "") : ""}</td>${sizes
            .map((z) => (F[z][b] ? `<td class="num" data-tip="${esc(z + " · " + (BAND[b] || "") + " · " + cuWhen(F[z][b].end))}">${fmtS(F[z][b].ms / 1000)}</td>` : `<td class="num">–</td>`))
            .join("")}</tr>`,
      )
      .join("");
  const B = C.beaten;
  return cuCard(
    tr("Your fastest solves"),
    B
      ? tr("Your latest: {size}, {band}, in {t} on {d} (before: {w}).", { size: B.size, band: BAND[B.band], t: fmtS(B.ms / 1000), d: cuWhen(B.end).replace(/\.$/, ""), w: fmtS(B.was / 1000) })
      : tr("Without help, per board size and grade band."),
    `<div class="scrollx"><table class="data">${head}${rows}</table></div>`,
  );
}
function cuRecords(C) {
  const R = C.records,
    T = C.totals,
    k = (v, label, sub) => `<div class="kpi"><b>${v}</b><span>${label}</span><small>${sub}</small></div>`,
    rec = (x, v, label, sub) => (x ? k(v(x), label, [sub ? sub(x) : x.size, cuWhen(x.day || x.end)].filter(Boolean).join(" · ")) : "");
  return cuCard(
    tr("Records"),
    tr("{n} numbers placed in {g} games.", { n: cuNum(T.placed), g: cuNum(T.games) }) + (T.wrongPer100 != null ? " " + tr("{w} in 100 were wrong.", { w: dec(T.wrongPer100, 1) }) : ""),
    `<div class="kpis">` +
      rec(R.minute, (x) => x.v, tr("Numbers in one minute")) +
      rec(R.quickRun, (x) => x.v, tr("Quick easy numbers in a row"), () => tr("each under {s} s", { s: CU.QUICK })) +
      rec(T.chain, (x) => x.len, tr("Links in your longest chain or what-if"), (x) => esc(TT.name(x.L))) +
      rec(R.longest, (x) => fmtS(x.sec), tr("Longest search that ended in a find"), (x) => esc(TT.name(x.L))) +
      rec(R.day, (x) => x.v, tr("Games in one day"), () => "") +
      rec(R.session, (x) => x.v, tr("Games in one session"), () => "") +
      rec(R.focus, (x) => pc0(x.v), tr("Best Focus")) +
      rec(R.perf, (x) => sgn1(x.v), tr("Best game against your Skill")) +
      `</div>`,
  );
}
