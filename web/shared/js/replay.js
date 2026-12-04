"use strict";
// ---------- Step through a finished game (3 Dec. 2026): your own moves in your order, the board just before each one, and
// the hint the game would have given there (the cheapest way to the next number), shown as in the game: the nudge, the
// steps, the answer. The moves worth a look are marked in a strip, and ‹‹ ›› jump between them.
// Opened from the solved page, the route analysis (so also after campaign, trial and training boards) and a game in the
// statistics, for any game that kept its moves and its puzzle.

// What a move is worth a look for: a wrong number, a hint you took, a slow or harder move than needed, or a place where the
// easiest way was a technique beyond the singles (the places to learn the techniques from)
function replayMark(m) {
  if (m.cls === "wrong" && !m.slip) return "bad";
  if (m.cls === "hint") return "hint";
  if (judged(m) && (m.stuck || m.cls === "harder" || m.cls === "guess")) return "warn";
  if (m.avail && TT.beyond(m.avail)) return "tech";
  return "";
}
const REPLAY_COL = { bad: "var(--bad)", warn: "var(--warn)", tech: "var(--why)", hint: "var(--mute)" };

// One line on your move, beside the hint: what you did, and what was easier when it was
function replaySay(m) {
  const tech = (L) => TT.lower(L);
  if (m.slip) return tr("A slip, put right at once. It does not count.");
  if (m.cls === "wrong") return m.follow ? tr("A wrong number that followed from an earlier one.") : tr("A wrong number.");
  if (m.cls === "hint") return tr("You took a hint here.");
  if (m.amid || m.unsure) return tr("Not judged: an error was on the board.");
  const mine = moveLevel(m);
  let s =
    m.cls === "harder"
      ? tr("You used {mine}; easier was {easy}.", { mine: tech(mine), easy: tech(m.avail) })
      : m.cls === "guess"
        ? tr("A guess that worked out; easier was {easy}.", { easy: tech(m.avail) })
        : m.cls === "ahead"
          ? tr("You thought ahead: you placed it after finding others in your head.")
          : tr("One of the easiest moves here: {tech}.", { tech: tech(mine || m.avail) });
  if (m.stuck) s += " " + tr("You searched for {time}.", { time: fmt(m.dt) });
  return s;
}

function showReplay(g, back, start) {
  const P2 = g.code ? routePuzzle(g) : null,
    list = g.moves || [];
  if (!P2 || !list.length) return;
  const n = list.length,
    nm = (c) => "abcdefghij"[c % P2.d.cols] + (Math.floor(c / P2.d.cols) + 1),
    marks = list.map(replayMark),
    hints = {}; // the hint at a move, found when first asked for (a what-if can take a moment)
  let k = Math.max(0, Math.min(n, start == null ? 0 : start)),
    tab = 0; // 0: your move, 1: the hint
  const strip =
    `<div class="rpstrip" role="group" aria-label="${esc(tr("Your moves"))}">` +
    list.map((m, i) => `<button type="button" data-k="${i}" style="--c:${REPLAY_COL[marks[i]] || "var(--grid)"}" aria-label="${esc(tr("Move {k}", { k: i + 1 }))}"></button>`).join("") +
    `</div>` +
    `<div class="legendrow rplegend">` +
    [
      ["bad", tr("wrong")],
      ["warn", tr("slow or harder")],
      ["tech", tr("a technique")],
      ["hint", tr("hint")],
    ]
      .filter(([c]) => marks.includes(c))
      .map(([c, w]) => `<span><i style="background:${REPLAY_COL[c]}"></i> ${w}</span>`)
      .join("") +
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
      const body = b.querySelector("#rpBody");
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
        const col = m.cls === "wrong" ? "var(--bad)" : m.cls === "hint" ? "var(--mute)" : "var(--you)";
        const sw =
          `<div class="mhead"><span class="rpsay">${replaySay(m)}</span>` +
          `<div class="mswitch" role="group" aria-label="${esc(tr("Which board to show"))}">` +
          `<button type="button" data-s="0" aria-pressed="${tab === 0}">${tr("Your move")}</button>` +
          `<button type="button" data-s="1" aria-pressed="${tab === 1}">${tr("The hint")}</button></div></div>`;
        if (tab === 0) {
          body.innerHTML =
            sw +
            `<div class="rpboard">${miniBoard(P2, known, null, { c: m.c, v: m.v, col })}</div>` +
            `<p class="mtext">${settings.coords ? tr("You placed {cell} = {v}.", { cell: nm(m.c), v: m.v }) : tr("You placed {num}.", { num: cvTag(nm, m.c, m.v, col) })}</p>`;
        } else {
          if (!(k in hints)) {
            body.innerHTML = sw + `<p class="sub mwait">${tr("Finding the hint …")}</p>`;
            setTimeout(() => {
              try {
                hints[k] = P2.tu.easiest(known);
              } catch (e) {
                hints[k] = null;
              }
              draw();
            }, 30);
            return;
          }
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
            `<div class="rpboard">${stepsHtml(P2, known, h, { c: h.cell, v: h.v, col: "var(--you)" }, {}, { nudge: true })}</div>` +
            (GAME.guide && TT.guide(h.hardest) ? `<button class="link" type="button" data-guide="${h.hardest}">${tr("Read about {tech} in the guide", { tech: inText(TT.label(h.hardest)) })}</button>` : "");
        }
        body.querySelectorAll("[data-guide]").forEach((x) => (x.onclick = () => openGuide(+x.dataset.guide)));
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
