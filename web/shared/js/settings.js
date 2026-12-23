// Settings and export/import of statistics.

// The page's own address (without index.html, a puzzle code or anything else after it), so others can open the game. null in Claude's
// preview, where the address cannot be shared.
function appUrl() {
  if (FRAMED || !/^https?:$/.test(location.protocol)) return null;
  return location.origin + location.pathname.replace(/index\.html$/, "");
}
function shareSection() {
  const url = appUrl(),
    name = document.title || APP.name;
  return (
    `<h3 class="sec">${tr("Share the game")}</h3>` +
    (url
      ? `<div class="menu">` +
        menuItem("dLink", IC.link, tr("Copy link to {name}", { name: esc(name) }), `<span class="url">${esc(url.replace(/^https?:\/\//, "").replace(/\/$/, ""))}</span>`) +
        (navigator.share ? menuItem("dShare", IC.share, tr("Share {name} with others", { name: esc(name) })) : "") +
        `</div>`
      : `<p class="about">${tr("The link can only be shared from the page itself, not from the preview in Claude.")}</p>`)
  );
}
function bindShare() {
  const url = appUrl(),
    name = document.title || APP.name;
  const c = $("dLink");
  if (c) c.onclick = () => copyText(url, tr("Link copied"));
  const s = $("dShare");
  if (s)
    s.onclick = async () => {
      try {
        await navigator.share({ title: name, url });
      } catch (e) {
        if (e.name !== "AbortError") copyText(url, tr("Link copied"));
      }
    };
}

function renderSettings() {
  const sw = (key, label, sub) =>
    `<div class="set"><span>${label}</span>${sub ? `<small>${sub}</small>` : ""}` +
    `<button class="switch" type="button" role="switch" aria-checked="${!!settings[key]}" data-key="${key}" aria-label="${esc(label)}"></button></div>`;
  $("setBody").innerHTML =
    `<h3 class="sec">${tr("Language")}</h3><div class="group"><div class="set"><span>${tr("App language")}</span><div class="seg" id="langSeg">` +
    [["system", tr("Automatic")], ...Object.entries(LANGS)]
      .map(([k, name]) => `<button type="button" data-l="${k}" aria-pressed="${(settings.lang || "system") === k}">${name}</button>`)
      .join("") +
    `</div></div></div>` +
    `<h3 class="sec">${tr("Appearance")}</h3><div class="group"><div class="set"><span>${tr("Theme")}</span><div class="seg" id="themeSeg">` +
    [
      ["system", tr("System")],
      ["light", tr("Light")],
      ["dark", tr("Dark")],
    ]
      .map(([k, name]) => `<button type="button" data-t="${k}" aria-pressed="${settings.theme === k}">${name}</button>`)
      .join("") +
    `</div></div>${sw("timer", tr("Show timer"), tr("Time is still measured for the statistics."))}` +
    `${sw("regionTint", GAME.tintLabel, tr("A faint colour for each, so they are easier to tell apart."))}</div>` +
    `<h3 class="sec">${tr("Help while playing")}</h3><div class="group">${sw("same", tr("Highlight matching numbers"), tr("All cells with the selected number are coloured."))}` +
    `${sw("peers", GAME.peersLabel, tr("Cells that cannot hold the same number."))}` +
    `${sw("coords", tr("Cell names in explanations"), tr("Explanations name the cells (b3, the region with c3 and d3) instead of pointing at the colours on the board."))}` +
    (GAME.anyDigit ? `${sw("anyDigit", tr("Allow all numbers in all cells"), GAME.anyDigit)}` : "") +
    `<div class="set stack"><span>${tr("Pencil")}</span>` +
    tldr(
      esc(tr("Grade with or without pencil.")),
      esc(tr("Which grade you see, and which new puzzles are chosen by. Without pencil, triples, chains and what-ifs are harder because the options must be remembered. The statistics always use the grade that fits whether you actually used the pencil in the game.")),
      "setnote",
    ) +
    `<div class="seg" id="penSeg">` +
    [
      ["med", tr("With pencil")],
      ["uden", tr("Without pencil")],
    ]
      .map(([k, name]) => `<button type="button" data-p="${k}" aria-pressed="${(settings.pencil === "med" ? "med" : "uden") === k}">${name}</button>`)
      .join("") +
    `</div></div>` +
    // the pencil's help
    `${sw("penHelp", tr("The pencil's help"), tr("Placing a number takes it from the pencil marks of the cells around it. Off, the pencil is just a pencil."))}` +
    `<div class="set stack"><span>${tr("Errors during play")}</span><small>${GAME.ruleText}</small><div class="seg" id="errSeg">` +
    [
      ["live", tr("Show rule breaks right away")],
      ["end", tr("Hide until the board is full")],
    ]
      .map(([k, name]) => `<button type="button" data-e="${k}" aria-pressed="${(settings.liveErrors === false ? "end" : "live") === k}">${name}</button>`)
      .join("") +
    `</div></div></div>` +
    `<h3 class="sec">${tr("Data")}</h3>` +
    (GUEST ? `<p class="about">${tr("Guest mode: export, import and reset are not available, and the guest's games are deleted when guest mode ends.")}</p>` : "") +
    `<div class="menu"${GUEST ? " hidden" : ""}>` +
    menuItem("dExport", IC.export, tr("Export statistics"), tr("{n} games", { n: games.length })) +
    menuItem("dImport", IC.import, tr("Import statistics")) +
    menuItem(
      "dStorage",
      IC.storage,
      tr("Storage"),
      kb(storageInfo().total) + " · " + (games.filter((g) => g.moves).length === 1 ? tr("route analysis for 1 game") : tr("route analysis for {n} games", { n: games.filter((g) => g.moves).length })),
    ) +
    (noteCount().all
      ? menuItem(
          "dNotes",
          IC.notes,
          tr("Debug notes"),
          noteCount().fresh ? (noteCount().fresh === 1 ? tr("1 new note") : tr("{n} new notes", { n: noteCount().fresh })) : tr("all copied"),
        )
      : "") +
    menuItem("dReset", IC.delete, tr("Reset statistics"), "", "danger") +
    `</div>` +
    (GUEST ? "" : `<div class="menu">` + menuItem("dTest", IC.test, TEST ? tr("End test mode") : tr("Test mode"), TEST ? "" : tr("play as normal, keep nothing")) + `</div>`) +
    `<div class="group">${sw("debug", tr("Debug tools"), tr("Debug notes on a game, how a grade is added up, and a Debug tab in the statistics. For checking the app."))}</div>` +
    shareSection() +
    `<p class="about">${tr("Data is only stored on this device and in this browser. Use export and import to move it.")}</p>` +
    `<p class="about">${APP.name} · ${tr("version {v}", { v: APP_BUILD })} · ${STANDALONE ? tr("running as an app") : FRAMED ? tr("running in Claude") : tr("running in the browser")}${GAME.aboutNote ? " · " + GAME.aboutNote : ""}</p>`;
  bindShare();
  // The language is switched by reloading the page, so all texts (also those already made) come in the new language
  $("langSeg")
    .querySelectorAll("button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          if ((settings.lang || "system") === b.dataset.l) return;
          settings.lang = b.dataset.l;
          saveSettings();
          saveCurrent();
          location.reload();
        }),
    );
  $("setBody")
    .querySelectorAll(".switch")
    .forEach(
      (b) =>
        (b.onclick = () => {
          settings[b.dataset.key] = !settings[b.dataset.key];
          saveSettings();
          if (b.dataset.key === "anyDigit" && P) renderPad();
          if (b.dataset.key === "regionTint" && P) renderGrid();
          if (b.dataset.key === "coords" && P) renderHint();
          b.setAttribute("aria-checked", settings[b.dataset.key]);
        }),
    );
  $("penSeg")
    .querySelectorAll("button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          settings.pencil = b.dataset.p;
          saveSettings();
          $("penSeg")
            .querySelectorAll("button")
            .forEach((x) => x.setAttribute("aria-pressed", x === b));
          if (P) {
            renderStatus();
            renderPad();
          }
        }),
    );
  $("errSeg")
    .querySelectorAll("button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          settings.liveErrors = b.dataset.e === "live";
          saveSettings();
          $("errSeg")
            .querySelectorAll("button")
            .forEach((x) => x.setAttribute("aria-pressed", x === b));
          if (P) renderGrid();
        }),
    );
  $("themeSeg")
    .querySelectorAll("button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          settings.theme = b.dataset.t;
          saveSettings();
          applyTheme();
          renderSettings();
        }),
    );
  $("dExport").onclick = exportData;
  $("dImport").onclick = importData;
  $("dStorage").onclick = storageSheet;
  if ($("dTest")) $("dTest").onclick = () => (TEST ? endTest() : startTest());
  if ($("dNotes")) $("dNotes").onclick = notesSheet;
  $("dReset").onclick = () =>
    confirmSheet({
      title: tr("Reset statistics?"),
      text: TEST
        ? tr("Test mode: only the copy is reset. Your own games stay.")
        : tr("All {n} saved games will be deleted from this device. This cannot be undone.", { n: games.length }),
      ok: tr("Delete statistics"),
      onOk: () => {
        dataReset(); // your games and what is computed from them (data.js)
        statReset();
        renderSettings();
        toast(tr("Statistics have been reset"));
      },
    });
}
const kb = (chars) => (chars >= 1024 * 1024 ? dec(chars / 1024 / 1024, 1) + " MB" : Math.max(1, Math.round(chars / 1024)) + " KB");
// Storage: show what takes up space, and clear the full route analysis for older games. The statistics are kept.
// Browsers give 2.5-5 MB (characters) to this kind of data. We cautiously count on the lowest value (e.g. Safari on iPhone).
const STORAGE_LIMIT = 2.5 * 1024 * 1024;
// A cautious estimate of how many more games there is room for: the uncompressed part is at most about 300 games + 40 with the full
// route analysis; the rest is in the archive with the size per game the archive has now (otherwise about 0.2 KB).
function roomForGames(si) {
  const perArch = ARCH_N >= 20 ? ARCH_LEN / ARCH_N : 200;
  const recentMax = ARCH_MAX * 1300 + (settings.keepMoves ?? KEEP_MOVES) * 5300; // a cautious 5.3 KB per game with its moves
  return Math.max(0, Math.floor((STORAGE_LIMIT - (si.total - si.history) - ARCH_LEN - recentMax) / perArch));
}
function storageSheet() {
  const si = storageInfo(),
    bad = damagedKeys().reduce((a, k) => a + (si.keys[k] || 0), 0); // (data.js putAside)
  const cur = settings.keepMoves ?? KEEP_MOVES;
  const opts = [200, 40, 20, 10, 1]; // the latest game is always kept, so the analysis after solving works
  const pct = Math.min(100, Math.round((100 * si.total) / STORAGE_LIMIT));
  const row = (label, v, sub) => `<tr><td>${label}${sub ? `<br><small style="color:var(--mute)">${sub}</small>` : ""}</td><td style="text-align:right">${kb(v)}</td></tr>`;
  openSheet(
    `<h2>${tr("Storage")}</h2>` +
      `<p class="sub">${tr("The app uses {size}. Browsers allow at least about 2.5 MB (some 5 MB), so that is at most {pct}% of the space.", { size: kb(si.total), pct })}</p>` +
      `<div class="stbar"><i style="width:${Math.max(1, pct)}%"></i></div>` +
      `<p class="sub">${
        STORAGE_FULL
          ? `<b>${tr("The storage is full.")}</b> ${tr("The moves are kept for {n} games. The statistics are complete.", { n: si.nMoves })}`
          : `<b>${tr("Room for about {n} more games.", { n: roomForGames(si).toLocaleString(LOCALE) })}</b> ${tr("A cautious estimate.")}`
      }</p>` +
      `<table class="data">` +
      row(tr("Newest games"), si.history, tr("{n} games", { n: games.length - ARCH_N })) +
      row(tr("of which full route analysis"), si.moves, tr("all moves for {n} games", { n: si.nMoves })) +
      row(tr("Compressed archive"), ARCH_LEN, ARCH_N ? tr("{n} older games, about {s} per game", { n: ARCH_N, s: Math.round(ARCH_LEN / Math.max(1, ARCH_N)) + " B" }) : tr("empty until you have over {n} games", { n: ARCH_MAX })) +
      row(tr("Current game and settings"), si.total - si.history - (si.keys.archive || 0) - bad) +
      (bad ? row(tr("Data that could not be read"), bad) : "") +
      `</table>` +
      (bad ? `<div class="actions row2"><button class="secondary" type="button" id="stDamagedCopy">${tr("Copy what could not be read")}</button><button class="secondary" type="button" id="stDamagedDel">${tr("Delete it")}</button></div>` : "") +
      tldr(esc(tr("Old games are packed; nothing is lost.")), esc(tr("Older games move to the archive automatically once you have over {a} games. They are compressed without losing anything the statistics use.", { a: ARCH_MAX }))) +
      `<h3>${tr("Keep full route analysis for")}</h3>` +
      `<div class="seg" id="keepSeg">${opts.map((k) => `<button type="button" data-k="${k}" aria-pressed="${k === cur}">${k === 1 ? tr("latest only") : tr("{n} games", { n: k })}</button>`).join("")}</div>` +
      `<p class="sub" id="keepInfo"></p>` +
      tldr(esc(tr("Some games keep it longer.")), esc(tr("Besides the latest games, games with debug notes keep their route analysis until the notes are copied, and so do the latest games worth a second look (a moment, a record, an unusual time, or help used), up to half as many. Ordinary games are cleared first."))) +
      tldr(esc(tr("The numbers stay; the boards go.")), esc(tr("What is cleared is the moves behind the full route analysis: the chart, the boards and the “key takeaway”. All numbers in the statistics are kept, including the focus area, progress, your time curve and concentration. New games are still saved with full analysis, and the oldest are cleared as you go."))) +
      `<div class="actions row2"><button class="secondary" type="button" id="stClose">${tr("Close")}</button><button class="primary" type="button" id="stTrim">${tr("Save and clean up")}</button></div>`,
    (b) => {
      let k = cur;
      const info = () => {
        const clear = movesToClear(k),
          gone = new Set(clear),
          kept = games.filter((g) => g.moves && !gone.has(g)),
          latest = new Set(games.filter((g) => g.moves).slice(-Math.max(1, k))),
          noted = kept.filter((g) => !latest.has(g) && hasNewNote(g)).length,
          notable = kept.length - Math.min(latest.size, kept.length) - noted;
        const freed = clear.reduce((s, g) => s + JSON.stringify(g.moves).length, 0);
        b.querySelector("#keepInfo").textContent =
          tr("Kept: the latest {a}, {b} with new debug notes and {c} worth a second look.", { a: Math.min(latest.size, kept.length), b: noted, c: Math.max(0, notable) }) +
          " " +
          (clear.length ? tr("Clears the route analysis for {n} older games and frees about {size}.", { n: clear.length, size: kb(freed) }) : tr("Nothing to clear right now."));
      };
      info();
      b.querySelectorAll("#keepSeg button").forEach(
        (x) =>
          (x.onclick = () => {
            k = +x.dataset.k;
            b.querySelectorAll("#keepSeg button").forEach((y) => y.setAttribute("aria-pressed", y === x));
            info();
          }),
      );
      b.querySelector("#stClose").onclick = closeSheet;
      const on = tapsIn(b);
      on("stDamagedCopy", async () => {
        try {
          await navigator.clipboard.writeText(damagedKeys().map((k) => k + "\n" + store.getText(k)).join("\n\n"));
          toast(tr("Copied"));
        } catch (e) {
          toast(tr("Could not copy"));
        }
      });
      on("stDamagedDel", () => {
        confirmSheet({
          title: tr("Delete what could not be read?"),
          text: tr("It cannot be brought back. Copy it first if someone may be able to repair it."),
          ok: tr("Delete it"),
          onOk: () => {
            damagedKeys().forEach((k) => store.del(k));
            store.retry(); // there is room again
            setTimeout(storageSheet, 280);
          },
          onCancel: () => setTimeout(storageSheet, 280),
        });
      });
      b.querySelector("#stTrim").onclick = () => {
        settings.keepMoves = k;
        saveSettings();
        const n = trimMoves(k);
        saveGames();
        closeSheet();
        toast(n ? tr("Route analysis cleared for {n} games. The statistics are kept.", { n }) : tr("Saved"));
        renderSettings();
      };
    },
  );
}
function exportData() {
  const data = JSON.stringify(dataExport()); // everything DATA_KEYS exports (data.js)
  openSheet(
    `<h2>${tr("Export statistics")}</h2><p>${tr("Save the file, or copy the text, and take it in under “Import” on the other device.")}</p>` +
      (noteCount().fresh ? `<p class="sub">${tr("The new debug notes come along and count as copied.")}</p>` : "") +
      `<textarea class="io" id="ioText" readonly></textarea><div class="actions row2"><button class="primary" type="button" id="ioCopy">${tr("Copy")}</button>` +
      (FRAMED ? "" : `<button class="secondary" type="button" id="ioFile">${tr("Save as file")}</button>`) +
      `</div><div class="actions"><button class="secondary" type="button" id="ioClose">${tr("Close")}</button></div>`,
    (b) => {
      b.querySelector("#ioText").value = data;
      b.querySelector("#ioCopy").onclick = async () => {
        try {
          await navigator.clipboard.writeText(data);
          markNotesSent();
          toast(tr("Copied"));
        } catch (e) {
          b.querySelector("#ioText").select();
          toast(tr("Select and copy the text"));
        }
      };
      if (b.querySelector("#ioFile"))
        b.querySelector("#ioFile").onclick = () => {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
          a.download = APP.id + (TEST ? "-test-" : "-statistik-") + dayKey(new Date()) + ".json";
          document.body.appendChild(a);
          a.click();
          a.remove();
          markNotesSent();
        };
      b.querySelector("#ioClose").onclick = closeSheet;
    },
  );
}
function importData() {
  openSheet(
    `<h2>${tr("Import statistics")}</h2><p>${tr("Choose the file from an export, or paste its text. Games you already have are not counted twice.")}</p>` +
      `<div class="actions"><button class="primary big" type="button" id="ioChoose">${tr("Choose file")}</button><input type="file" id="ioPick" accept=".json,application/json,text/plain" hidden></div>` +
      `<textarea class="io" id="ioText" placeholder='{"app":"suguru", …}'></textarea>` +
      `<div class="actions row2"><button class="secondary" type="button" id="ioGo">${tr("Import the text")}</button><button class="secondary" type="button" id="ioClose">${tr("Cancel")}</button></div>`,
    (b) => {
      const take = (text) => {
        let d;
        try {
          d = JSON.parse(text);
        } catch (e) {
          toast(tr("The text could not be read"));
          return;
        }
        if (!d || d.app !== APP.id || !Array.isArray(d.history)) {
          toast(tr("That is not a {name} export", { name: APP.name }));
          return;
        }
        if (d.test && !TEST) return toast(tr("That export is from test mode, so it is not added to your statistics."));
        if (dataNewer(d.dataV)) return toast(tr("That export is from a newer version of the app. Update the app here first."));
        // every exported key joined with what is here (data.js); the new games are regraded before the statistics read
        // them again (main.js, statui.js)
        let added, filled;
        try {
          ({ added, filled } = dataImport(d));
        } catch (e) {
          return toast(tr("The file could not be read"));
        }
        if (!regradeOld()) statReset();
        routesLeft();
        closeSheet();
        renderSettings();
        toast(
          added
            ? tr("{n} games imported", { n: added })
            : filled
              ? tr("The details of {n} older games were filled in", { n: filled })
              : tr("No new games to import"),
        );
      };
      const pick = b.querySelector("#ioPick");
      b.querySelector("#ioGo").onclick = () => take(b.querySelector("#ioText").value);
      b.querySelector("#ioChoose").onclick = () => pick.click();
      pick.onchange = async () => {
        const f = pick.files[0];
        if (!f) return;
        const text = await f.text().catch(() => "");
        pick.value = ""; // so the same file can be chosen again
        take(text);
      };
      b.querySelector("#ioClose").onclick = closeSheet;
    },
  );
}
