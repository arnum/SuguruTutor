"use strict";
// ---------- Step through a finished game (3 Dec. 2026): your own moves in your order, the board just before each one, and
// the hint the game would have given there (the cheapest way to the next number), with its number first and then the
// steps that lead to it (in the game a hint leads up to the number; here it is known). The moves worth a look are marked in a strip, and ‹‹ ›› jump between them.
// Opened from the solved page, the route analysis (so also after campaign, trial and training boards) and a game in the
// statistics, for any game that kept its moves and its puzzle.

// The route analysis is the map (the plan from the start, analysis.js); this is the GPS (7 Dec. 2026): at each of your
// moves, the easiest way from where you were, which is the hint. Its verdict on your move comes from the hint, not from
// the route analysis: the two answer different questions and may differ.
// What a move is worth a look for: a wrong number, a hint you took, a Suppose, a slow or harder move than needed, or a
// place where the easiest way was a technique beyond the singles (the places to learn the techniques from)
function replayMark(m) {
  if (m.cls === "wrong" && !m.slip) return "bad";
  if (m.sup || m.sps) return "sup";
  if (m.cls === "hint") return "hint";
  if (judged(m) && (m.stuck || m.cls === "harder" || m.cls === "guess")) return "warn";
  if (m.avail && TT.beyond(m.avail)) return "tech";
  return "";
}
const REPLAY_COL = { bad: "var(--bad)", sup: "var(--supA)", warn: "var(--warn)", tech: "var(--why)", hint: "var(--mute)" };

// What happened around the move: the stops of the clock and the uses of Suppose during its search
function replayAround(m) {
  const out = [];
  if (m.pzs) {
    const ms = m.pzs.reduce((a, x) => a + x[1], 0);
    out.push(tr("The clock stopped for {time} during this search.", { time: fmt(ms) }));
  }
  (m.sps || []).forEach((e) => {
    const how = { fail: tr("it failed"), keep: tr("you kept it"), shared: tr("you kept what both ways gave"), drop: tr("you dropped it") }[e.end] || "";
    out.push(e.c2 != null ? tr("You supposed both ways: {v} and {v2}; {how}.", { v: e.v, v2: e.v2, how }) : tr("You supposed a {v}; {how}.", { v: e.v, how }));
  });
  return out.join(" ");
}
// One line on your move, beside the hint: what you did, against the hint's way from that board (h, the GPS)
function replaySay(m, h) {
  const tech = (L) => TT.lower(L);
  if (m.slip) return tr("A slip, put right at once. It does not count.");
  if (m.cls === "wrong") return m.follow ? tr("A wrong number that followed from an earlier one.") : tr("A wrong number.");
  if (m.sup) return tr("Kept from a Suppose.");
  if (m.cls === "hint") return tr("You took a hint here.");
  if (m.amid || m.unsure) return tr("Not judged: an error was on the board.");
  const mine = moveLevel(m),
    hint = h ? h.hardestLevel : m.avail;
  let s =
    h && h.cell === m.c && h.v === m.v
      ? tr("The hint's move: {tech}.", { tech: tech(hint) })
      : m.cls === "guess"
        ? tr("A guess that worked out; the hint's way was {easy}.", { easy: tech(hint) })
        : m.cls === "ahead"
          ? tr("You thought ahead: you placed it after finding others in your head.")
          : mine && hint && tierOf(mine) > tierOf(hint)
            ? tr("You used {mine}; the hint's way was {easy}.", { mine: tech(mine), easy: tech(hint) })
            : tr("As easy as the hint's way: {tech}.", { tech: tech(mine || hint) });
  if (m.stuck) s += " " + tr("You searched for {time}.", { time: fmt(m.dt) });
  return s;
}

function showReplay(g, back, start) {
  const P2 = g.code ? routePuzzle(g) : null,
    list = judgedMoves(g);
  if (!P2 || !list.length) return;
  const n = list.length,
    nm = (c) => "abcdefghij"[c % P2.d.cols] + (Math.floor(c / P2.d.cols) + 1),
    marks = list.map(replayMark),
    hints = {}; // the hint at a move, found when first asked for (a what-if can take a moment)
  let k = Math.max(0, Math.min(n, start == null ? 0 : start)),
    tab = 0; // 0: your move, 1: the hint
  const strip =
    `<div class="rpstrip" role="group" aria-label="${esc(tr("Your moves"))}">` +
    // a stop of the clock is a gap before the move whose search it cut
    list
      .map(
        (m, i) =>
          (m.pzs ? `<i class="rppz" aria-hidden="true"></i>` : "") +
          `<button type="button" data-k="${i}" style="--c:${REPLAY_COL[marks[i]] || "var(--grid)"}" aria-label="${esc(tr("Move {k}", { k: i + 1 }))}"></button>`,
      )
      .join("") +
    `</div>` +
    `<div class="legendrow rplegend">` +
    [
      ["bad", tr("wrong")],
      ["sup", tr("Suppose")],
      ["warn", tr("slow or harder")],
      ["tech", tr("a technique")],
      ["hint", tr("hint")],
    ]
      .filter(([c]) => marks.includes(c))
      .map(([c, w]) => `<span><i style="background:${REPLAY_COL[c]}"></i> ${w}</span>`)
      .join("") +
    (list.some((m) => m.pzs) ? `<span><i class="rppz" aria-hidden="true"></i> ${tr("the clock stopped")}</span>` : "") +
    `</div>`;
  const nav =
    `<div class="mpager rpnav">` +
    `<button type="button" data-go="-2" aria-label="${esc(tr("Previous marked move"))}">«</button>` +
    `<button type="button" data-go="-1" aria-label="${esc(tr("Previous move"))}">‹</button>` +
    `<span class="mcount" id="rpCount"></span>` +
    `<button type="button" data-go="1" aria-label="${esc(tr("Next move"))}">›</button>` +
    `<button type="button" data-go="2" aria-label="${esc(tr("Next marked move"))}">»</button>` +
    `</div>`;
  openSheet(
    `<h2>${tr("Go through your game")}</h2>` +
      `<p class="sub">${esc(BAND[gBand(g)])} ${dec(gradeFor(g))} · ${g.cols}×${g.rows} · ${new Date(g.end).toLocaleDateString(LOCALE, { day: "numeric", month: "short" })}</p>` +
      strip +
      nav +
      `<div id="rpBody"></div>` +
      `<div class="actions"><button class="secondary" type="button" id="rpBack">${back ? tr("Back") : tr("Close")}</button></div>`,
    (b) => {
      const body = b.querySelector("#rpBody"),
        tok = sheetToken;
      const draw = () => {
        b.querySelector("#rpCount").textContent = k < n ? tr("Move {k} of {n}", { k: k + 1, n }) + (list[k].dt > 0 ? " · " + fmtS(list[k].dt / 1000) : "") : tr("The end");
        b.querySelectorAll(".rpstrip button").forEach((x) => x.classList.toggle("on", +x.dataset.k === k));
        b.querySelector('[data-go="-1"]').disabled = k === 0;
        b.querySelector('[data-go="1"]').disabled = k === n;
        b.querySelector('[data-go="-2"]').disabled = !marks.some((x, i) => x && i < k);
        b.querySelector('[data-go="2"]').disabled = !marks.some((x, i) => x && i > k);
        if (k === n) {
          const fb = finalBoardHtml(g);
          body.innerHTML = fb ? `<div class="finalboard">${fb.svg}</div>` + (fb.legend ? `<p class="fblegend">${fb.legend}</p>` : "") : "";
          return;
        }
        const m = list[k];
        let known;
        try {
          known = boardBefore(P2, list, k);
        } catch (e) {
          known = null;
        }
        if (!known || known.unsure.length) {
          body.innerHTML = `<p class="mbnote">${tr("This board cannot be drawn: the game is from before the app saved the whole board.")}</p>`;
          return;
        }
        // the hint at this move first: the verdict on your move is the hint's (a what-if can take a moment)
        if (!(k in hints)) {
          body.innerHTML = `<p class="sub mwait">${tr("Finding the hint …")}</p>`;
          const k0 = k;
          setTimeout(() => {
            try {
              hints[k0] = P2.tu.easiest(known);
            } catch (e) {
              hints[k0] = null;
            }
            if (k === k0 && tok === sheetToken) draw(); // still at this move, and not gone from here meanwhile
          }, 30);
          return;
        }
        const col = m.cls === "wrong" ? "var(--bad)" : m.sup ? "var(--supA)" : m.cls === "hint" ? "var(--mute)" : "var(--you)",
          around = replayAround(m);
        const sw =
          `<div class="mhead"><span class="rpsay">${replaySay(m, hints[k])}${around ? " " + esc(around) : ""}</span>` +
          `<div class="mswitch" role="group" aria-label="${esc(tr("Which board to show"))}">` +
          `<button type="button" data-s="0" aria-pressed="${tab === 0}">${tr("Your move")}</button>` +
          `<button type="button" data-s="1" aria-pressed="${tab === 1}">${tr("The hint")}</button></div></div>`;
        if (tab === 0) {
          body.innerHTML =
            sw +
            `<div class="rpboard">${miniBoard(P2, known, null, { c: m.c, v: m.v, col })}</div>` +
            `<p class="mtext">${settings.coords ? tr("You placed {cell} = {v}.", { cell: nm(m.c), v: m.v }) : tr("You placed {num}.", { num: cvTag(nm, m.c, m.v, col) })}</p>`;
        } else {
          const h = hints[k];
          if (!h) {
            body.innerHTML = sw + `<p class="mtext">${tr("No hint could be found here.")}</p>`;
            return;
          }
          const same = h.cell === m.c && h.v === m.v;
          body.innerHTML =
            sw +
            `<p class="mtext rphint">${
              same
                ? tr("The hint leads to your move: {tech}.", { tech: TT.lower(h.hardestLevel) })
                : settings.coords
                  ? tr("The hint leads to {cell} = {v} instead: {tech}.", { cell: nm(h.cell), v: h.v, tech: TT.lower(h.hardestLevel) })
                  : tr("The hint leads to {num} instead: {tech}.", { num: cvTag(nm, h.cell, h.v, "var(--you)"), tech: TT.lower(h.hardestLevel) })
            }</p>` +
            `<div class="rpboard">${stepsHtml(P2, known, h, { c: h.cell, v: h.v, col: "var(--you)" })}</div>` +
            (guideHas(h.hardest) ? `<button class="link" type="button" data-guide="${h.hardest}">${tr("Read about {tech} in the guide", { tech: inText(TT.label(h.hardest)) })}</button>` : "");
        }
        body.querySelectorAll("[data-guide]").forEach((x) => (x.onclick = () => openGuide(+x.dataset.guide, () => showReplay(g, back, k))));
        body.querySelectorAll(".mswitch button").forEach(
          (x) =>
            (x.onclick = () => {
              tab = +x.dataset.s;
              draw();
            }),
        );
      };
      const goTo = (j) => {
        k = Math.max(0, Math.min(n, j));
        draw();
      };
      b.querySelectorAll(".rpstrip button").forEach((x) => (x.onclick = () => goTo(+x.dataset.k)));
      b.querySelectorAll(".rpnav button").forEach(
        (x) =>
          (x.onclick = () => {
            const d = +x.dataset.go;
            if (Math.abs(d) === 1) return goTo(k + d);
            const idx = marks.map((c, i) => (c ? i : -1)).filter((i) => (d > 0 ? i > k : i >= 0 && i < k));
            if (idx.length) goTo(d > 0 ? idx[0] : idx[idx.length - 1]);
          }),
      );
      b.querySelector("#rpBack").onclick = () => {
        if (back) back();
        else closeSheet();
      };
      draw();
    },
  );
}
