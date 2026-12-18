"use strict";
// The Curiosities tab (16 Dec. 2026): fun facts and charts from all your games, to try out what is worth keeping. The
// numbers come from curios.js (pure); this file draws them. Each card says what it shows and one fact from it.
function curioPanel() {
  const list = games.filter((g) => g.end).sort(byEnd);
  if (list.length < 5) return "";
  const C = curios(list, { fam: famOf, band: gBand });
  return [cuTiles(C), cuSpeeds(C), cuClock(C), cuWeek(C), cuPace(C), cuMiddle(C), cuStumble(C), cuNext(C), cuQuick(C), cuHeat(C), cuDigits(C), cuClimb(C), cuFastest(C), cuRecords(C), cuPatience(C)].join("");
}
const cuCard = (title, fact, body) => `<div class="panelcard"><h3>${title}</h3>${fact ? `<p>${fact}</p>` : ""}${body}</div>`;
const cuNum = (n) => Number(n).toLocaleString(LOCALE);
const cuSvg = (H, label) => `<svg class="trend" viewBox="0 0 ${CW} ${H}" role="img" aria-label="${esc(label)}">`;
// a step for a count axis: about four lines
const cuStep = (top) => {
  const raw = top / 4,
    p = Math.pow(10, Math.floor(Math.log10(Math.max(1, raw))));
  return [1, 2, 5, 10].map((k) => k * p).find((s) => s >= raw) || p * 10;
};
function cuCountAxis(s, top, Y, X0, R) {
  const step = cuStep(top);
  for (let v = 0; v <= top; v += step)
    s += `<line x1="${X0}" x2="${CW - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--grid)"/><text x="${X0 - 6}" y="${Y(v) + 4}" font-size="11" text-anchor="end" fill="var(--mute)">${cuNum(v)}</text>`;
  return s;
}
const cuFamLegend = (seen) =>
  `<div class="legendrow lg2">` +
  [1, 2, 3, 4, 5]
    .filter((f) => seen.has(f))
    .map((f) => lgi(`<i style="background:var(--fam${f})"></i>`, esc(FAM_NAME()[f])))
    .join("") +
  `</div>`;
const cuWhen = (end) => dShort(end);

// ---------- The totals
function cuTiles(C) {
  const T = C.totals,
    k = (v, label, sub) => `<div class="kpi"><b>${v}</b><span>${label}</span><small>${sub}</small></div>`;
  return (
    `<div class="kpis">` +
    k(cuNum(T.placed), tr("Numbers placed"), tr("in {n} games", { n: cuNum(T.games) })) +
    k(cuNum(T.hardFound), tr("Hard steps found yourself"), tr("pairs and up, without help")) +
    (T.chain ? k(T.chain.len, tr("Links in your longest chain or what-if"), esc(TT.name(T.chain.L)) + " · " + cuWhen(T.chain.end)) : "") +
    (T.wrongPer100 != null ? k(dec(T.wrongPer100, 1), tr("Wrong numbers per 100"), tr("{n} in all", { n: cuNum(T.wrong) })) : "") +
    `</div>`
  );
}

// ---------- Two speeds: how long each number took, by technique family
function cuSpeeds(C) {
  const S = C.speeds;
  if (S.nEasy + S.nHard < 50) return "";
  const H = 170,
    X0 = 40,
    R = 8,
    T = 8,
    B = 24,
    n = S.bins.length,
    bw = (CW - X0 - R) / n;
  const tot = S.bins.map((b) => b.reduce((a, x) => a + x, 0)),
    top = Math.max(...tot) * 1.08,
    Y = (v) => T + (H - T - B) * (1 - v / top);
  let s = cuCountAxis(cuSvg(H, tr("Two speeds")), top, Y, X0, R);
  const seen = new Set();
  S.bins.forEach((b, i) => {
    let acc = 0;
    const tip = esc(tr("{n} numbers", { n: cuNum(tot[i]) }));
    for (let f = 1; f <= 5; f++) {
      if (!b[f]) continue;
      seen.add(f);
      s += `<rect x="${X0 + i * bw + 1.5}" y="${Y(acc + b[f])}" width="${bw - 3}" height="${Math.max(0.5, Y(acc) - Y(acc + b[f]))}" fill="var(--fam${f})" data-tip="${tip}"/>`;
      acc += b[f];
    }
  });
  const lab = { 2: tr("1 s"), 4: tr("4 s"), 6: tr("15 s"), 8: tr("1 min"), 10: tr("4 min") };
  for (const [i, t] of Object.entries(lab)) s += `<text x="${X0 + i * bw}" y="${H - 8}" font-size="11" text-anchor="middle" fill="var(--mute)">${t}</text>`;
  s += `</svg>`;
  const fact =
    S.easy && S.hard ? tr("An easy number takes you {a}, a hard step {b}: {k} times as long.", { a: fmtS(S.easy), b: fmtS(S.hard), k: Math.round(S.hard / S.easy) }) : "";
  return cuCard(tr("Two speeds"), fact, s + cuFamLegend(seen));
}

// ---------- When you play: your clock and your week
function cuClock(C) {
  const c = C.clock,
    top = Math.max(...c) * 1.08;
  if (top < 5) return "";
  const H = 150,
    X0 = 34,
    R = 8,
    T = 8,
    B = 22,
    bw = (CW - X0 - R) / 24,
    Y = (v) => T + (H - T - B) * (1 - v / top);
  let s = cuCountAxis(cuSvg(H, tr("Your clock")), top, Y, X0, R);
  c.forEach((n, h) => {
    if (n) s += `<rect x="${X0 + h * bw + 1}" y="${Y(n)}" width="${bw - 2}" height="${Y(0) - Y(n)}" fill="var(--you)" data-tip="${esc(tr("{a}–{b}: {n} games", { a: h, b: h + 1, n }))}"/>`;
  });
  [0, 6, 12, 18, 24].forEach((h) => (s += `<text x="${X0 + h * bw}" y="${H - 6}" font-size="11" text-anchor="middle" fill="var(--mute)">${h}</text>`));
  s += `</svg>`;
  const h = c.indexOf(Math.max(...c));
  return cuCard(tr("Your clock"), tr("When your games start. Your busiest hour: {a}–{b} ({n} games).", { a: h, b: h + 1, n: c[h] }), s);
}
function cuWeek(C) {
  const W = C.week,
    max = Math.max(...W.flat().map((x) => x.n));
  if (max < 3) return "";
  const parts = [tr("Morning"), tr("Afternoon"), tr("Evening"), tr("Night")],
    day = (i) => new Date(2026, 11, 14 + i).toLocaleDateString(LOCALE, { weekday: "short" }); // 14 Dec. 2026 was a Monday
  const X0 = 44,
    T = 22,
    cw = (CW - X0 - 4) / 4,
    ch = 26,
    H = T + 7 * ch + 4;
  let s = cuSvg(H, tr("Your week"));
  parts.forEach((p, j) => (s += `<text x="${X0 + j * cw + cw / 2}" y="14" font-size="11" text-anchor="middle" fill="var(--mute)">${p}</text>`));
  let best = null;
  W.forEach((row, i) => {
    s += `<text x="${X0 - 8}" y="${T + i * ch + ch / 2 + 4}" font-size="11" text-anchor="end" fill="var(--mute)">${esc(day(i))}</text>`;
    row.forEach((cell, j) => {
      const x = X0 + j * cw,
        y = T + i * ch,
        tip = esc(cell.focus != null ? tr("{when}: {n} games, Focus {f}", { when: day(i) + " " + parts[j], n: cell.n, f: pc0(cell.focus) }) : tr("{when}: {n} games", { when: day(i) + " " + parts[j], n: cell.n }));
      s += `<rect x="${x + 1.5}" y="${y + 1.5}" width="${cw - 3}" height="${ch - 3}" rx="4" fill="${cell.n ? "var(--you)" : "var(--grid)"}" opacity="${cell.n ? (0.1 + (0.55 * cell.n) / max).toFixed(2) : 0.5}" data-tip="${tip}"/>`;
      if (cell.focus != null) {
        const col = cell.focus >= 105 ? "var(--good)" : cell.focus <= 95 ? "var(--warnText)" : "var(--ink)";
        s += `<text x="${x + cw / 2}" y="${y + ch / 2 + 4}" font-size="12" font-weight="700" text-anchor="middle" fill="${col}" pointer-events="none">${pc0(cell.focus)}</text>`;
        if (!best || cell.focus > best.f) best = { f: cell.focus, when: day(i) + " " + parts[j].toLowerCase() };
      }
    });
  });
  s += `</svg>`;
  const fact = tr("How many games you start in each part of the week (the darker, the more), and your Focus there with five games or more.") + (best ? " " + tr("Sharpest: {when}, Focus {f}.", { when: best.when, f: pc0(best.f) }) : "");
  return cuCard(tr("Your week"), fact, s);
}

// ---------- Getting faster: seconds per easy number, week by week, a line per board size
function cuPace(C) {
  const sizes = Object.entries(C.pace).sort((a, b) => b[1].reduce((x, p) => x + p.n, 0) - a[1].reduce((x, p) => x + p.n, 0));
  if (!sizes.length) return "";
  const pts = sizes.flatMap(([, l]) => l),
    t0 = Math.min(...pts.map((p) => p.t)),
    t1 = Math.max(...pts.map((p) => p.t)),
    y1 = Math.max(...pts.map((p) => p.sec)) * 1.1;
  const H = 170,
    X0 = 34,
    R = 34,
    T = 8,
    B = 22,
    X = (t) => X0 + ((CW - X0 - R) * (t - t0)) / Math.max(1, t1 - t0),
    Y = (v) => T + (H - T - B) * (1 - v / y1);
  let s = cuSvg(H, tr("Getting faster"));
  yTicks(0, y1, 5).forEach((v) => (s += `<line x1="${X0}" x2="${CW - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--grid)"/><text x="${X0 - 6}" y="${Y(v) + 4}" font-size="11" text-anchor="end" fill="var(--mute)">${dec(v, v < 10 && v % 1 ? 1 : 0)}</text>`));
  sizes.forEach(([size, l], k) => {
    const op = [1, 0.6, 0.35][Math.min(2, k)];
    s += `<polyline points="${l.map((p) => X(p.t) + "," + Y(p.sec)).join(" ")}" fill="none" stroke="var(--you)" stroke-width="2.5" opacity="${op}" stroke-linejoin="round"/>`;
    l.forEach((p) => (s += `<circle cx="${X(p.t)}" cy="${Y(p.sec)}" r="3.5" fill="var(--you)" opacity="${op}" data-tip="${esc(tr("{size}, week of {d}: {s} per easy number ({n} numbers)", { size, d: dShort(p.t), s: fmtS(p.sec), n: p.n }))}"/>`));
    const e = l[l.length - 1];
    s += `<text x="${X(e.t) + 6}" y="${Y(e.sec) + 4}" font-size="11" fill="var(--ink)" opacity="${Math.max(0.6, op)}">${size}</text>`;
  });
  s += `<text x="${X0}" y="${H - 6}" font-size="11" fill="var(--mute)">${esc(dShort(t0))}</text><text x="${CW - R}" y="${H - 6}" font-size="11" text-anchor="end" fill="var(--mute)">${esc(dShort(t1))}</text></svg>`;
  const [size, l] = sizes[0];
  return cuCard(
    tr("Getting faster"),
    tr("Seconds per easy number, week by week. On {size}: {a} in your first week, {b} in your latest.", { size, a: fmtS(l[0].sec), b: fmtS(l[l.length - 1].sec) }),
    s,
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
  yTicks(0, y1, 4).forEach((v) => (s += `<line x1="${X0}" x2="${CW - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--grid)"/><text x="${X0 - 6}" y="${Y(v) + 4}" font-size="11" text-anchor="end" fill="var(--mute)">${dec(v, v % 1 ? 1 : 0)}</text>`));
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
    slow = ok.reduce((a, b) => (b[0] > a[0] ? b : a)),
    top = (f) => M.reduce((a, m, i) => (f(m) > f(M[a]) ? i : a), 0),
    hardTop = top(hsum),
    aheadTop = top((m) => m.ahead);
  let fact = tr("Seconds per easy number (the line), and the hard steps and the numbers you thought ahead (the bars), from your first number to your last. Slowest easy numbers: {a}–{b} % of the way ({s}); most hard steps: {c}–{d} %.", {
    a: slow[1] * 10,
    b: slow[1] * 10 + 10,
    s: fmtS(slow[0]),
    c: hardTop * 10,
    d: hardTop * 10 + 10,
  });
  if (M[aheadTop].ahead) fact += " " + tr("Most thought ahead: {a}–{b} %.", { a: aheadTop * 10, b: aheadTop * 10 + 10 });
  const legend =
    `<div class="legendrow lg2">${lgi(`<i style="background:var(--you)"></i>`, tr("easy numbers"))}` +
    (M.some((m) => m.ahead) ? lgi(`<i style="background:var(--why)"></i>`, tr("thought ahead")) : "") +
    `</div>`;
  return cuCard(tr("The middle of the puzzle"), fact, s + legend + cuFamLegend(seen));
}

// ---------- Your next number: where it lies, seen from the one you just placed (a compass, across your games)
function cuNext(C) {
  const N = C.next;
  if (!N || N.n < 200) return "";
  const cs = 40,
    x0 = (CW - 7 * cs) / 2,
    max = Math.max(...N.share.flat());
  let s = cuSvg(7 * cs + 4, tr("Your next number"));
  N.share.forEach((row, r) =>
    row.forEach((p, c) => {
      const x = x0 + c * cs,
        y = 2 + r * cs;
      if (r === 3 && c === 3) {
        s += `<rect x="${x + 1}" y="${y + 1}" width="${cs - 2}" height="${cs - 2}" rx="5" fill="var(--cell)" stroke="var(--ink)" stroke-width="2"/>`;
        s += `<circle cx="${x + cs / 2}" cy="${y + cs / 2}" r="6" fill="var(--ink)" data-tip="${esc(tr("the number you just placed"))}"/>`;
        return;
      }
      s += `<rect x="${x + 1}" y="${y + 1}" width="${cs - 2}" height="${cs - 2}" rx="5" fill="var(--you)" opacity="${(0.06 + (0.8 * p) / max).toFixed(2)}" data-tip="${esc(tr("{p} % of your next numbers", { p: dec(100 * p, 1) }))}"/>`;
      if (p >= 0.01) s += `<text x="${x + cs / 2}" y="${y + cs / 2 + 4}" font-size="11" text-anchor="middle" fill="${p > max / 2 ? "var(--onaccent)" : "var(--ink)"}" pointer-events="none">${Math.round(100 * p)}</text>`;
    }),
  );
  s += `</svg>`;
  return cuCard(
    tr("Your next number"),
    tr("Where your next number is, seen from the one you just placed (in the middle), across your games, in % of your numbers. Next door: {a} % straight, {b} % diagonally.", {
      a: Math.round(100 * N.straight),
      b: Math.round(100 * N.diagonal),
    }),
    s,
  );
}
// ---------- What makes a number quick: each factor's line from its quickest level to its slowest, the others as they were
const CU_FACTOR = () => ({
  dist: [tr("Cells from your last number"), (l) => (l === 1 ? tr("next door") : l === 5 ? tr("5 or more") : String(l))],
  crowd: [tr("Empty cells around it"), (l) => (l === 0 ? tr("none") : l === 5 ? tr("5 or more") : String(l))],
  left: [tr("Cells still empty in its region"), (l) => (l === 1 ? tr("only this one") : l === 5 ? tr("5 or more") : String(l))],
  region: [tr("The size of its region"), (l) => (l === 6 ? tr("6 or more") : String(l))],
  choice: [tr("Easy numbers there were to find"), (l) => (l === 1 ? tr("only one") : l === 3 ? "3–4" : l === 5 ? tr("5 or more") : String(l))],
  head: [tr("Numbers found in your head first"), (l) => (l === 0 ? tr("none") : l === 3 ? tr("3 or more") : String(l))],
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
    tr("Seconds per easy number: each line runs from the quickest to the slowest, the rest as it was. The longer the line, the more it matters; the most: {f} ({a} to {b}).", {
      f: tt.charAt(0).toLowerCase() + tt.slice(1),
      a: fmtS(Math.min(...lv)),
      b: fmtS(Math.max(...lv)),
    }),
    s,
  );
}
// ---------- After a stumble: easy numbers just after a wrong number and after an interruption, against your usual
function cuStumble(C) {
  const S = C.stumble;
  if (S.wrong.length < 4 && S.away.length < 4) return "";
  const H = 170,
    X0 = 34,
    R = 12,
    T = 10,
    B = 34,
    pts = S.wrong.concat(S.away),
    y1 = Math.max(S.usual, ...pts.map((p) => p.sec)) * 1.15,
    X = (k) => X0 + ((CW - X0 - R) * (k - 0.5)) / CU.AFTER,
    Y = (v) => T + (H - T - B) * (1 - v / y1);
  let s = cuSvg(H, tr("After a stumble"));
  yTicks(0, y1, 4).forEach((v) => (s += `<line x1="${X0}" x2="${CW - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--grid)"/><text x="${X0 - 6}" y="${Y(v) + 4}" font-size="11" text-anchor="end" fill="var(--mute)">${dec(v, v % 1 ? 1 : 0)}</text>`));
  s += `<line x1="${X0}" x2="${CW - R}" y1="${Y(S.usual)}" y2="${Y(S.usual)}" stroke="var(--mute)" stroke-width="1.5" stroke-dasharray="5 4"/>`;
  s += `<text x="${CW - R}" y="${Y(S.usual) - 5}" font-size="11" text-anchor="end" fill="var(--mute)">${tr("your usual")}</text>`;
  const draw = (l, op, what) => {
    if (l.length < 2) return;
    s += `<polyline points="${l.map((p) => X(p.k) + "," + Y(p.sec)).join(" ")}" fill="none" stroke="var(--you)" stroke-width="2.5" stroke-linejoin="round" opacity="${op}"/>`;
    l.forEach((p) => (s += `<circle cx="${X(p.k)}" cy="${Y(p.sec)}" r="4" fill="var(--you)" opacity="${op}" data-tip="${esc(what + ": " + tr("number {k}: {s} ({n} numbers)", { k: p.k, s: fmtS(p.sec), n: cuNum(p.n) }))}"/>`));
  };
  draw(S.away, 0.45, tr("after an interruption"));
  draw(S.wrong, 1, tr("after a wrong number"));
  for (let k = 1; k <= CU.AFTER; k++) s += `<text x="${X(k)}" y="${H - 20}" font-size="11" text-anchor="middle" fill="var(--mute)">${k}</text>`;
  s += `<text x="${(X0 + CW - R) / 2}" y="${H - 5}" font-size="11" text-anchor="middle" fill="var(--mute)">${tr("the numbers after it")}</text></svg>`;
  const w1 = S.wrong.find((p) => p.k === 1),
    a1 = S.away.find((p) => p.k === 1);
  let fact = tr("Seconds per easy number in the numbers just after a stumble.");
  if (w1 && a1) fact += " " + tr("The first after a wrong number takes {w}, after an interruption {a}; your usual is {u}.", { w: fmtS(w1.sec), a: fmtS(a1.sec), u: fmtS(S.usual) });
  if (S.life != null && S.knock != null)
    fact +=
      " " +
      tr("A wrong number stays on the board for {t} as a rule, and {p} % of the numbers you place elsewhere just after it are wrong too (otherwise {q} %).", {
        t: fmt(S.life * 1000),
        p: Math.round(100 * S.knock),
        q: dec(100 * S.base, 1),
      });
  const legend = `<div class="legendrow lg2">${lgi(`<i style="background:var(--you)"></i>`, tr("after a wrong number"))}${lgi(`<i style="background:var(--you);opacity:.45"></i>`, tr("after an interruption"))}</div>`;
  return cuCard(tr("After a stumble"), fact, s + legend);
}

// ---------- The board's heat: which cells you fill quickly
function cuHeat(C) {
  const b = C.board;
  if (!b || b.cells.filter((c) => c.r != null).length < b.cells.length / 2) return "";
  const cs = Math.min(40, Math.floor((CW - 8) / b.cols)),
    W = cs * b.cols,
    x0 = (CW - W) / 2;
  let s = cuSvg(cs * b.rows + 4, tr("Quick and slow cells"));
  b.cells.forEach((c, i) => {
    const x = x0 + (i % b.cols) * cs,
      y = 2 + Math.floor(i / b.cols) * cs;
    const op = c.r == null ? 0.5 : Math.min(0.85, 0.12 + Math.abs(Math.log(c.r)) * 2.2).toFixed(2),
      fill = c.r == null ? "var(--grid)" : c.r < 1 ? "var(--good)" : "var(--warn)";
    const tip = esc(c.r == null ? tr("{n} easy numbers", { n: c.n }) : tr("{n} easy numbers, {s} each", { n: c.n, s: fmtS(c.r * b.median) }));
    s += `<rect x="${x + 1}" y="${y + 1}" width="${cs - 2}" height="${cs - 2}" rx="4" fill="${fill}" opacity="${op}" data-tip="${tip}"/>`;
    if (c.r != null) s += `<text x="${x + cs / 2}" y="${y + cs / 2 + 4}" font-size="11" text-anchor="middle" fill="var(--ink)" pointer-events="none">${dec(c.r * b.median, 1)}</text>`;
  });
  s += `</svg>`;
  const ok = b.cells.filter((c) => c.r != null),
    lo = Math.min(...ok.map((c) => c.r)) * b.median,
    hi = Math.max(...ok.map((c) => c.r)) * b.median;
  return cuCard(
    tr("Quick and slow cells"),
    tr("Seconds per easy number on each cell of a {size} board: quicker than your typical {m} in green, slower in orange. From {a} to {b}.", { size: b.size, m: fmtS(b.median), a: fmtS(lo), b: fmtS(hi) }),
    s,
  );
}

// ---------- Your favourite numbers: how quickly you place each digit
function cuDigits(C) {
  const D = C.digits;
  if (D.length < 3) return "";
  const H = 140,
    X0 = 34,
    R = 8,
    T = 18,
    B = 22,
    bw = (CW - X0 - R) / D.length,
    top = Math.max(...D.map((d) => d.sec)) * 1.1,
    Y = (v) => T + (H - T - B) * (1 - v / top);
  let s = cuSvg(H, tr("Your favourite numbers"));
  D.forEach((d, i) => {
    const x = X0 + i * bw;
    s += `<rect x="${x + 4}" y="${Y(d.sec)}" width="${bw - 8}" height="${Y(0) - Y(d.sec)}" rx="3" fill="var(--you)" data-tip="${esc(tr("{v}: {s} per easy number ({n} numbers)", { v: d.v, s: fmtS(d.sec), n: cuNum(d.n) }))}"/>`;
    s += `<text x="${x + bw / 2}" y="${Y(d.sec) - 5}" font-size="11" text-anchor="middle" fill="var(--mute)">${dec(d.sec, 1)}</text>`;
    s += `<text x="${x + bw / 2}" y="${H - 6}" font-size="13" font-weight="700" text-anchor="middle" fill="var(--ink)">${d.v}</text>`;
  });
  s += `</svg>`;
  const q = D.reduce((a, d) => (d.sec < a.sec ? d : a)),
    w = D.reduce((a, d) => (d.sec > a.sec ? d : a));
  return cuCard(tr("Your favourite numbers"), tr("Seconds per easy number, by the number you place. Quickest: {a} ({s}); slowest: {b} ({t}).", { a: q.v, s: fmtS(q.sec), b: w.v, t: fmtS(w.sec) }), s);
}

// ---------- The climb: your time against the puzzle's grade
function cuClimb(C) {
  const P = C.climb.points;
  if (P.length < 10) return "";
  const x0 = Math.floor(Math.min(...P.map((p) => p.x))),
    x1 = Math.ceil(Math.max(...P.map((p) => p.x))),
    y0 = Math.max(5, Math.min(...P.map((p) => p.y)) * 0.9),
    y1 = Math.max(...P.map((p) => p.y)) * 1.1;
  const H = 190,
    X0 = 40,
    R = 34,
    T = 8,
    B = 24,
    X = (v) => X0 + ((CW - X0 - R) * (v - x0)) / Math.max(1e-9, x1 - x0),
    Y = (v) => T + (H - T - B) * (1 - (Math.log(v) - Math.log(y0)) / (Math.log(y1) - Math.log(y0)));
  let s = cuSvg(H, tr("The climb"));
  [60, 120, 300, 600, 1200, 1800, 3600, 7200].filter((v) => v >= y0 && v <= y1).forEach((v) => (s += `<line x1="${X0}" x2="${CW - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--grid)"/><text x="${X0 - 6}" y="${Y(v) + 4}" font-size="11" text-anchor="end" fill="var(--mute)">${fmtLong(v * 1000)}</text>`));
  for (let v = x0; v <= x1; v++) s += `<text x="${X(v)}" y="${H - 8}" font-size="11" text-anchor="middle" fill="var(--mute)">${v}</text>`;
  P.forEach((p) => (s += p.clean ? `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="2.5" fill="var(--you)" opacity="0.35"/>` : `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="3" fill="none" stroke="var(--mute)" stroke-width="1.2"/>`));
  const meds = Object.entries(C.climb.medians).filter(([, l]) => l.length >= 2);
  meds.forEach(([size, l]) => {
    s += `<polyline points="${l.map((m) => X(m.x) + "," + Y(m.y)).join(" ")}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>`;
    l.forEach((m) => (s += `<circle cx="${X(m.x)}" cy="${Y(m.y)}" r="4" fill="var(--ink)" stroke="var(--cell)" stroke-width="1.5" data-tip="${esc(tr("{size}, grade {g}: {t} ({n} games)", { size, g: m.x, t: fmt(m.y * 1000), n: m.n }))}"/>`));
    const e = l[l.length - 1];
    s += `<text x="${X(e.x) + 7}" y="${Y(e.y) + 4}" font-size="11" fill="var(--ink)">${size}</text>`;
  });
  s += `</svg>`;
  const k = C.climb.perGrade;
  return cuCard(
    tr("The climb"),
    tr("Your time against the puzzle's grade.") + (k ? " " + tr("Each grade up takes you about {k} times as long.", { k: dec(k, 1) }) : ""),
    s +
      `<div class="legendrow lg2">${lgi(`<i style="background:var(--you);opacity:0.6;border-radius:50%;width:8px;height:8px"></i>`, tr("without help"))}${lgi(`<i style="border:1.2px solid var(--mute);border-radius:50%;width:8px;height:8px;box-sizing:border-box"></i>`, tr("with help"))}${lgi(`<i style="background:var(--ink);border-radius:50%"></i>`, tr("median per board size"))}</div>`,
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
            .map((z) => (F[z][b] ? `<td class="num" data-tip="${esc(z + " · " + (BAND[b] || "") + " · " + cuWhen(F[z][b].end))}">${fmt(F[z][b].ms)}</td>` : `<td class="num">–</td>`))
            .join("")}</tr>`,
      )
      .join("");
  const table = `<p>${tr("Without help, per board size and grade band.")}</p><div class="scrollx"><table class="data">${head}${rows}</table></div>`,
    Bt = C.beaten;
  if (Bt.list.length < 3) return cuCard(tr("Your fastest solves"), "", table);
  // over time: each time you beat one (the large dots), your other games (the small ones) and your Skill (the line)
  const pts = C.climb.points.filter((p) => p.clean),
    t = (e) => Date.parse(e),
    t0 = Math.min(...pts.map((p) => t(p.end))),
    t1 = Math.max(...pts.map((p) => t(p.end))),
    gs = pts.map((p) => p.x).concat(Bt.skill.map((k) => k.v)),
    g0 = Math.max(0, Math.floor(Math.min(...gs))),
    g1 = Math.ceil(Math.max(...gs)),
    H = 190,
    X0 = 26,
    R = 10,
    T = 8,
    B = 22,
    X = (e) => X0 + ((CW - X0 - R) * (t(e) - t0)) / Math.max(1, t1 - t0),
    Y = (v) => T + ((H - T - B) * (g1 - v)) / Math.max(1, g1 - g0);
  let s = cuSvg(H, tr("Your fastest solves"));
  for (let v = g0; v <= g1; v++) s += `<line x1="${X0}" x2="${CW - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--grid)"/><text x="${X0 - 6}" y="${Y(v) + 4}" font-size="11" text-anchor="end" fill="var(--mute)">${v}</text>`;
  pts.forEach((p) => (s += `<circle cx="${X(p.end)}" cy="${Y(p.x)}" r="2.5" fill="var(--you)" opacity="0.22"/>`));
  if (Bt.skill.length > 1) s += `<polyline points="${Bt.skill.map((k) => X(k.end) + "," + Y(k.v)).join(" ")}" fill="none" stroke="var(--you)" stroke-width="2" stroke-linejoin="round"/>`;
  Bt.list.forEach(
    (x) =>
      (s += `<circle cx="${X(x.end)}" cy="${Y(x.grade)}" r="5" fill="var(--you)" stroke="var(--cell)" stroke-width="1.5" data-tip="${esc(
        cuWhen(x.end) + ": " + x.size + " · " + tr("grade {g}", { g: dec(x.grade) }) + " · " + tr("{t}, was {w}", { t: fmt(x.ms), w: fmt(x.was) }),
      )}"/>`),
  );
  s += `<text x="${X0}" y="${H - 5}" font-size="11" fill="var(--mute)">${esc(cuWhen(new Date(t0).toISOString()))}</text><text x="${CW - R}" y="${H - 5}" font-size="11" text-anchor="end" fill="var(--mute)">${esc(cuWhen(new Date(t1).toISOString()))}</text></svg>`;
  let fact = tr("The large dots: each time you beat your fastest solve on a board size and grade band, among your other games (the small dots), against your Skill (the line).");
  if (Bt.below != null) fact += " " + tr("{p} % of them came on grades below your Skill; the latest on {d}.", { p: Math.round(100 * Bt.below), d: cuWhen(Bt.list[Bt.list.length - 1].end) });
  return cuCard(tr("Your fastest solves"), fact, s + table);
}
function cuRecords(C) {
  const R = C.records,
    k = (v, label, sub) => `<div class="kpi"><b>${v}</b><span>${label}</span><small>${sub}</small></div>`,
    tiles = [];
  if (R.minute) tiles.push(k(R.minute.v, tr("Numbers in one minute"), R.minute.size + " · " + cuWhen(R.minute.end)));
  if (R.quickRun) tiles.push(k(R.quickRun.v, tr("Quick easy numbers in a row"), tr("each under {s} s", { s: CU.QUICK }) + " · " + cuWhen(R.quickRun.end)));
  if (R.quickest) tiles.push(k(fmtS(R.quickest.sec), tr("Quickest hard step"), esc(TT.name(R.quickest.L)) + " · " + cuWhen(R.quickest.end)));
  if (R.longest) tiles.push(k(fmtS(R.longest.sec), tr("Longest search that ended in a find"), esc(TT.name(R.longest.L)) + " · " + cuWhen(R.longest.end)));
  if (R.day) tiles.push(k(R.day.v, tr("Games in one day"), esc(dShort(R.day.end + "T12:00:00"))));
  if (R.session) tiles.push(k(R.session.v, tr("Games in one session"), cuWhen(R.session.end)));
  if (R.focus) tiles.push(k(pc0(R.focus.v), tr("Best Focus"), R.focus.size + " · " + cuWhen(R.focus.end)));
  if (R.perf) tiles.push(k(sgn1(R.perf.v), tr("Best game against your Skill"), R.perf.size + " · " + cuWhen(R.perf.end)));
  return tiles.length ? cuCard(tr("Records"), tr("Your bests across all your games."), `<div class="kpis">${tiles.join("")}</div>`) : "";
}
function cuPatience(C) {
  const L = C.patience;
  if (L.length < 3) return "";
  const top = L[0].sec;
  const rows = L.map(
    (f) =>
      `<div class="barrow" data-tip="${esc(cuWhen(f.end) + " · " + f.size)}"><span class="name">${esc(TT.name(f.L))}</span><span class="cnt">${fmtS(f.sec)}</span><span class="best">${esc(cuWhen(f.end))}</span>` +
      `<span class="track"><span class="fill" style="display:block;width:${((100 * f.sec) / top).toFixed(1)}%"></span></span></div>`,
  ).join("");
  return cuCard(tr("Your longest searches"), tr("Hard steps you found yourself after the longest search."), rows);
}
