// Debug notes: a short comment on a game, e.g. "the route analysis shows a board that never existed" or
// "felt much harder than the grade". The note is stored in the game (field dbg) and comes along in the ordinary export.
// A single game can also be copied as a "debug package" (game, moves, analysis, notes, build) that can be pasted into a
// bug report. The buttons are small and grey, and there only with the debug tools on (Settings).
const NOTE_AREAS = () => [
  ["route", tr("Route analysis")],
  ["grade", tr("Grading")],
  ["play", tr("Game")],
  ["other", tr("Other")],
];
const noteLink = (area) =>
  !settings.debug
    ? ""
    : `<div class="notelinks"><button class="notelink" type="button" data-area="${area}">${tr("Debug note")}</button>` +
  `<button class="notelink" type="button" data-copy="1">${tr("Copy debug packet")}</button></div>`;

// Bind the small links in a sheet. g = the game (null = the one on the board), back = open the sheet again afterwards
function bindNoteLinks(root, g, back) {
  g = g || games.find((x) => x.id === meta.id) || null; // solved, but still on the board: its record has the notes now
  root.querySelectorAll(".notelink").forEach(
    (b) =>
      (b.onclick = () => {
        if (b.dataset.copy)
          // the game's notes come along, so they count as copied
          return copyText(JSON.stringify(debugPacket(g)), tr("Debug packet copied")).then(() => {
            if (g && g.dbg && g.dbg.some((n) => !n.sent)) {
              const t = new Date().toISOString();
              g.dbg.forEach((n) => n.sent || (n.sent = t));
              saveGames();
            }
          });
        closeSheet();
        setTimeout(() => noteSheet(g, b.dataset.area, back), 280);
      }),
  );
}

function noteSheet(g, area = "other", back) {
  const list = g ? g.dbg || [] : meta.dbg || [];
  const df = (s) => new Date(s).toLocaleString(LOCALE, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const areaName = Object.fromEntries(NOTE_AREAS());
  openSheet(
    `<h2>${tr("Debug note")}</h2><p class="sub">${tr("Write what seems wrong. The note is saved with the game and included when you export or copy the debug packet.")}</p>` +
      (list.length
        ? `<ul class="notes">${list.map((n) => `<li><small>${df(n.t)} · ${esc(areaName[n.area] || n.area)}${n.move ? " · " + tr("move {k}", { k: n.move }) : ""}</small>${esc(n.text)}</li>`).join("")}</ul>`
        : "") +
      `<div class="seg" id="noteArea">${NOTE_AREAS()
        .map(([k, nm]) => `<button type="button" data-a="${k}" aria-pressed="${k === area}">${nm}</button>`)
        .join("")}</div>` +
      `<textarea class="io note" id="noteText" rows="4" placeholder="${esc(tr("E.g.: Move 12 shows 4 in c3, but the cell was empty."))}"></textarea>` +
      `<label class="noteMove">${tr("Move no. (optional)")} <input id="noteMove" type="number" inputmode="numeric" min="1" max="200"></label>` +
      `<div class="actions row2"><button class="secondary" type="button" id="noteCancel">${tr("Cancel")}</button><button class="primary" type="button" id="noteSave">${tr("Save note")}</button></div>`,
    (b) => {
      let a = area;
      b.querySelectorAll("#noteArea button").forEach(
        (x) =>
          (x.onclick = () => {
            a = x.dataset.a;
            b.querySelectorAll("#noteArea button").forEach((y) => y.setAttribute("aria-pressed", y === x));
          }),
      );
      const done = () => {
        closeSheet();
        if (back) setTimeout(back, 280);
      };
      b.querySelector("#noteCancel").onclick = done;
      b.querySelector("#noteSave").onclick = () => {
        const text = b.querySelector("#noteText").value.trim();
        if (!text) return toast(tr("Write the note first"));
        const mv = parseInt(b.querySelector("#noteMove").value, 10);
        const note = { t: new Date().toISOString(), area: a, text, build: APP_BUILD, view };
        if (mv > 0) note.move = mv;
        if (g) {
          (g.dbg = g.dbg || []).push(note);
          saveGames();
        } else {
          (meta.dbg = meta.dbg || []).push(note);
          saveCurrent();
        }
        toast(tr("Note saved"));
        done();
      };
      setTimeout(() => {
        const box = b.querySelector("#noteText");
        if (box) box.focus(); // not if the sheet has been closed meanwhile
      }, 320);
    },
  );
}

// Everything about one game that is useful for debugging. g = null: the game in progress.
function debugPacket(g) {
  const base = {
    app: APP.id,
    kind: "debug",
    build: APP_BUILD,
    exported: new Date().toISOString(),
    lang: LANG,
    ua: navigator.userAgent,
    settings: { liveErrors: settings.liveErrors, anyDigit: settings.anyDigit, timer: settings.timer },
  };
  if (g) return Object.assign(base, { game: g });
  return Object.assign(base, {
    current: { code: P.code, grade: P.grade, rating: P.rating, entries, pencil: notes, elapsed: elapsed(), solved, meta },
  });
}
async function copyText(text, ok) {
  try {
    await navigator.clipboard.writeText(text);
    toast(ok || tr("Copied"));
  } catch (e) {
    // Fallback: show the text so it can be selected and copied by hand
    openSheet(
      `<h2>${tr("Copy")}</h2><textarea class="io" id="cpText" readonly></textarea><div class="actions"><button class="primary" type="button" id="cpClose">${tr("Close")}</button></div>`,
      (b) => {
        b.querySelector("#cpText").value = text;
        b.querySelector("#cpText").select();
        b.querySelector("#cpClose").onclick = closeSheet;
      },
    );
  }
}
// All notes together (for the settings): game context + the notes. fresh: only notes not copied yet.
function allNotes(fresh) {
  return games
    .filter((g) => g.dbg && g.dbg.length && (!fresh || hasNewNote(g)))
    // the moves ([cell, number, time in ms]) come along, so a note about a move can be recreated exactly without a full export
    .map((g) => ({
      id: g.id,
      end: g.end,
      code: g.code,
      value: gradeFor(g),
      size: g.cols + "x" + g.rows,
      solved: g.solved,
      notes: fresh ? g.dbg.filter((n) => !n.sent) : g.dbg,
      moves: g.moves ? g.moves.map((m) => [m.c, m.v, m.t]) : null,
    }));
}

// ---------- Debug notes once copied (25 Nov. 2026): a copied note is marked as sent, so the next copy has only new ones and
// its game no longer keeps its route details for the note's sake; sent notes can be deleted.
function noteCount() {
  let all = 0,
    fresh = 0,
    gamesNew = 0;
  games.forEach((g) => {
    if (!g.dbg) return;
    all += g.dbg.length;
    const f = g.dbg.filter((n) => !n.sent).length;
    fresh += f;
    if (f) gamesNew++;
  });
  return { all, fresh, sent: all - fresh, gamesNew };
}
function markNotesSent() {
  const t = new Date().toISOString();
  let n = 0;
  games.forEach((g) =>
    (g.dbg || []).forEach((x) => {
      if (!x.sent) (x.sent = t), n++;
    }),
  );
  if (n) saveGames();
  return n;
}
function deleteSentNotes() {
  let n = 0;
  games.forEach((g) => {
    if (!g.dbg) return;
    const keep = g.dbg.filter((x) => !x.sent);
    n += g.dbg.length - keep.length;
    if (keep.length) g.dbg = keep;
    else delete g.dbg;
  });
  if (n) saveGames();
  return n;
}
function notesSheet() {
  const c = noteCount();
  const packet = (fresh) => JSON.stringify({ app: APP.id, kind: "debug-notes", test: !!TEST || undefined, build: APP_BUILD, exported: new Date().toISOString(), games: allNotes(fresh) });
  const copy = async (fresh) => {
    const text = packet(fresh);
    try {
      await navigator.clipboard.writeText(text);
      markNotesSent();
      closeSheet();
      toast(tr("Notes copied. They are marked as copied."));
      renderSettings();
    } catch (e) {
      copyText(text); // shows the text to copy by hand; the notes stay new
    }
  };
  openSheet(
    `<h2>${tr("Debug notes")}</h2>` +
      `<p class="sub">${
        c.fresh
          ? tr("{n} new on {g} games, {s} copied before.", { n: c.fresh, g: c.gamesNew, s: c.sent })
          : tr("All {n} notes have been copied.", { n: c.all })
      }</p>` +
      `<p class="caveat">${tr("Copying marks the notes as copied, so the next copy has only new ones, and their games no longer keep their route analysis for the notes' sake. Exporting the statistics counts as copying too.")}</p>` +
      `<div class="actions">` +
      (c.fresh ? `<button class="primary big" type="button" id="nNew">${tr("Copy new notes")}</button>` : "") +
      `<button class="secondary" type="button" id="nAll">${tr("Copy all notes")}</button>` +
      (c.sent ? `<button class="secondary danger" type="button" id="nDel">${c.sent === 1 ? tr("Delete 1 copied note") : tr("Delete {n} copied notes", { n: c.sent })}</button>` : "") +
      `<button class="secondary" type="button" id="nClose">${tr("Close")}</button></div>`,
    (b) => {
      const on = tapsIn(b);
      on("nNew", () => copy(true));
      on("nAll", () => copy(false));
      on("nDel", () => {
        closeSheet();
        setTimeout(
          () =>
            confirmSheet({
              title: tr("Delete the copied notes?"),
              text: tr("The notes that have been copied are deleted from their games. New notes are kept."),
              ok: tr("Delete"),
              onOk: () => {
                const n = deleteSentNotes();
                toast(n === 1 ? tr("1 note deleted") : tr("{n} notes deleted", { n }));
                renderSettings();
              },
            }),
          280,
        );
      });
      on("nClose", closeSheet);
    },
  );
}
