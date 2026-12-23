# Suguru and Sudoku

*Dansk: [README.da.md](README.da.md)*

Two logic puzzles with difficulty measured as effort, guided hints, route analysis and statistics.
They share most of the code but are two separate apps: each has its own name, icon, data and offline storage,
and each is added to the home screen on its own. What has been added over time is in [CHANGELOG.md](CHANGELOG.md); what is planned is in [TODO.md](TODO.md), and the numbers still to be set from data in [TUNING.md](TUNING.md);
how the work is done (the aim, the rules, the words used) is in [CLAUDE.md](CLAUDE.md).

- **`web/suguru/`** is Suguru, **`web/sudoku/`** is Sudoku, and **`web/shared/`** is the code they share.
  **`web/index.html`** is the front page with the two games.
- **`java/`** makes Suguru booklets for print (HTML or PDF) with the same puzzles and the same difficulty.
- **`exports/`** (the player's game exports, read by the statistics tools) and **`scratch/`** (one-off scripts) are
  local and not committed.

A puzzle code (`SU1-…` for Suguru, `SD1-…` for Sudoku) contains the puzzle itself. Sudoku also accepts an ordinary
puzzle of 81 characters (digits and `.` or `0` for empty cells).

## Structure

```
web/
  index.html, sw.js   the front page with the two games, and the small service worker that cleans up after the move (see below)
  suguru/
    index.html, sw.js, manifest.webmanifest, icons/
    js/app.js        the app's name, version and where the shared code is
    js/game.js       the game's rules for the shared code: houses, neighbours, texts (GAME, boardModel)
    js/engine.js     regions, solver and generator (on shared/js/kit.js)
    js/code.js       puzzle codes
    js/gradew.js     the weights for the difficulty and the technique table (generated, see below)
    js/guidedata.js  the technique guide's boards (generated, see below)
    js/worker.js     background work: generation and analysis
  sudoku/            the same files for Sudoku
  files.json         the apps' scripts in layers, and what the worker and the offline copy need (see below)
  shared/
    css/app.css    the look; its colours come from tools/look/look.json (one meaning each), as do
    js/icons.js    the icons (tools/look/gen.py writes both)
    js/data.js     the data registry: every stored key, its export, merge and reset, and the data version
    js/lang/da.js  Danish texts (both games)
    js/kit.js      what both games' engines and codes are built from: geometry, random numbers, the rater, a code's check
    js/tutor.js    the one solver: hints, the cheapest route and the generator's ladder; both games via boardModel
    js/grade.js    difficulty: effort per step, peak and load
    js/route.js    route analysis of the player's moves
    js/replay.js   going through a finished game move by move, with the hint the game would have given at each
    js/chains.js   the colours: two highlighters for pencil marks and cells
    js/suppose.js  Suppose: try a number in a layer you end yourself (it fails, keep, both ways, drop)
    js/autopen.js  the pencil's marks: Autopencil (they follow the numbers on the board, a switch in the pencil's bar),
                   what they rule out (hints start there) and the ones you take away (on the record)
    js/trytask.js  the what-ifs, chains and both ways as tries to train on: what follows, what clashes, what both lose
    js/traingen.js finding training positions (runs in the worker); js/train.js training: the sets, the
                   steps, the tasks, the practice screen
    js/campaign.js the campaign: one step per technique, boards without hints, kept out of the statistics
    js/…           language, storage, screens, statistics, settings, startup
```

The shared code asks the game only through `APP`, `GAME` and `boardModel(G, region)`. A third game needs a new folder
with the six files in `js/`, an `index.html`, a service worker and a manifest.

**Separate apps.** The two apps store data under their own prefix (`suguru.*` and `sudoku.*`), each has its own service
worker (storage `suguru-<build>` and `sudoku-<build>`, each cleaning up only its own) and its own manifest with its own `id`. They
sit in separate folders side by side, so neither contains the other: on Android a link to one game does not open in the
other game's app.

**The move (November 2026).** Until then Suguru lived in the root. A Suguru app added to the home screen back then
still opens the root; the front page sees that it runs as an app and forwards to `suguru/`. Games and statistics come
along, because they are stored at the same address. The root `sw.js` replaces the old Suguru service worker: it deletes
the old offline storage (`suguru-v1` … `suguru-v34`; the new Suguru's storage was `suguru-v35` and up, and is now named after the build) and stores the front page,
so the old app can open without a network too. Shared links to the old address (`…/#SU1-…`) are forwarded as well.
On an iPhone each app on the home screen has its own storage, so if you install Suguru again from `suguru/`, it starts
empty: move the games with *Settings → Export/Import*, or keep the old icon, which works as before.

There is no build step. Scripts are plain files that share one global namespace, loaded in the order of their layers
in `web/files.json`: identity and texts, game data, the pure core (engine, tutor, grade, route, statistics model, rating), data,
services, screens, start-up. The worker loads only the first three. `python3 tools/files.py` writes each `index.html`'s
script list, each `sw.js` and each `worker.js` from it (`--check` reports a difference), and the tools load the same
layers (`tools/lib/load.js`). `python3 tools/check.py` checks the rest: translations, generated files, the data
registry, the pure core, the tests, and a short headless run of both apps; the deploy runs it before publishing.

**The tests** (`tools/test`) play both apps in Node on a page of their own (`page.js`; `dom.js` makes the app's HTML into
elements that can be read and tapped): whole games solved with the Hint button and random taps (`games.js`), single
behaviours (`cases.js`), the screens after a game (its page, the route analysis, Go through your game: `after.js`) and the
ones around it (New puzzle, the keyboard, why the difficulty, training's tries: `screens.js`), training, trials, campaign
and modes (`modes.js`), your data through every version, an import and a full storage (`data.js`), what a board shows
(`draw.js`), codes and generators (`kit.js`), the campaign played board by board (`campaign.js`), the
statistics read off their tables and charts (`stats.js`), the pencil and colour guide, Colours and debug notes (`tools.js`), the home screen with guest and test mode (`home.js`),
the settings with export, import and storage (`settings.js`), practice and the timed trial played (`practice.js`, `trial.js`), and Curiosities and the character sheet with made-up games (`curios.js`,
`character.js`). `node tools/test/cases.js suguru` runs one of them. They state what the player sees, worked out from the
board and never with the app's own helpers (`look.js`). `speed.js` runs last: what the player waits for, each against a limit that
goes by the computer's own speed (`-v` shows every time).

**Try it locally:** `python3 -m http.server 8000 --directory web` and open `http://localhost:8000` (the front page),
`http://localhost:8000/suguru/` or `http://localhost:8000/sudoku/`. There is no offline copy on `localhost`, so a changed file
shows at once; `http://127.0.0.1:8000` has one, as the published app.

**What the tools need:** `python3` and `node`. For the headless run in `tools/check.py`, Playwright for Python
(`pip install playwright`) and a Chrome or Chromium: set `CHROME=/path/to/chrome`, have `/usr/bin/google-chrome`, or
run `playwright install chromium` (`--static` skips the browser). A JDK for `java/` and for the HoDoKu check
(`tools/grade/hodoku/`; HoDoKu's own `hodoku.jar` is a third-party program, local and not in git).

**Publishing:** `.github/workflows/pages.yml` publishes `web/` to GitHub Pages on every push to `main`, unless the site has other files under the same build (`tools/live.py`).
It needs one setting: *Settings → Pages → Source: GitHub Actions*. The apps keep their games in the browser, per
address, so the Pages copy starts with no games: import an export there (*Settings → Data → Import statistics*) to
bring them along.

**Version:** both apps have one version, the build: the date and a letter per release that day (`2026-11-24c`). It is
set in one place, `web/shared/js/build.js`; change it once for every release, then run `python3 tools/files.py`, which writes
it into each app's `sw.js`. That is how a phone sees a new build: it stores every file of it beside the old one, or none, and
the new one takes over on the home screen (`takeBuild` in `home.js`). A page never mixes two builds. The settings show the build, and the changelog headings use it. The front page has no version:
its service worker always fetches the newest front page.

## Language

Both apps exist in English and Danish. They pick the phone's language (Danish if the phone is set to Danish, otherwise
English), and you can switch under *Settings → Language*.

The texts are written in English in the code, wrapped in `tr()`:

```js
tr("Solved in {time}.", { time: fmt(ms) })
```

`web/shared/js/lang/da.js` translates each English text into Danish; `{name}` are placeholders that must appear again in
the translation. If a translation is missing, the English text is shown. The fixed text in `index.html` is translated
automatically at startup. When the same English text needs different Danish, the key gets a context after `|`
(`"More"` and `"More|count"`); English shows only the part before `|`.

- **New or changed text:** wrap it in `tr("…")`, add the Danish line in `da.js`, and run `python3 tools/check_lang.py`.
  It reports texts without a translation, translations that are not used, and placeholders that do not match.
  `python3 tools/lang_sync.py NEW.json` adds Danish lines from a file and drops the unused ones. The techniques' names
  and texts are in the technique table (below) and translated the same way.
- **New language:** copy `da.js` to e.g. `de.js` (with `const LANG_DE`), translate the values, and add the language to
  `LANGS` and `DICTS` in `shared/js/i18n.js` and the file to the base layer in `web/files.json` (then
  `python3 tools/files.py`). The front page (`web/index.html`) has its few texts in itself.

**English as the base language (November 2026).** Until then the texts in the code were Danish and `lang/en.js`
translated them into English. The Danish texts are unchanged in `da.js`. Some internal values are still Danish words:
stored settings (e.g. `pencil: "med"`), and tab and band ids. They are part of stored data, so they were left as they are.

## The guide

One page inside the app, in the app's language and drawn as every board is. Each technique has the same parts in the same
order: one line on what it gives you, the pictures (the answer first, then why, then what that leaves), what to look for,
and its training.

- **The words** are in `web/shared/js/guide.js` (and their Danish in `da.js`). They name no cells; they point at what is
  marked. `web/shared/js/toolguide.js` is the same for the pencil, the colours and Suppose.
- **The boards** are in `tools/guide/positions.json`: one position from a real puzzle per technique, where it is the only
  hard step before the next number. `node tools/guide/build.js` solves each with the app's tutor, checks it, and writes the
  pictures to `web/<game>/js/guidedata.js`. The deepest technique in Sudoku uses the well-known puzzle AI Escargot (Arto
  Inkala, 2006).
- **A new technique or a better board:** `node tools/guide/find.js suguru 120 nakedPair` looks for positions. A technique
  without one has no page, and nothing links to it. Suguru has no hidden triple: in a region of at most six cells, the
  other empty cells are then a single, a pair or a triple that removes the same and is easier.

## Java

Needs Java 8 or newer. The booklets are in English by default and in Danish with `--lang da`. Only Suguru so far.

```
cd java
./build.sh            (Windows: build.bat)
java -cp out SuguruBook --count 12 --size 6x6 --grade 3-6 --out booklet.html
java -cp out SuguruBook --count 6 --size 7x7 --grade 5 --technique 4 --type long --per-page 1 --pdf
java -cp out SuguruBook --codes "SU1-6X6-…,SU1-6X6-…" --lang da
```

The Danish option names from before (`--antal`, `--str`, `--grad`, `--ud` …) still work.

| File | Contents |
|---|---|
| `SuguruEngine.java` | regions, solver and generator (it asks the tutor's ladder, as the app) |
| `SuguruTutor.java` | the easiest next number, and the ladder (the same logic as `shared/js/tutor.js`) |
| `SuguruGrade.java` | difficulty (the same calculation as `shared/js/grade.js`), and the technique table with its names (generated) |
| `SuguruCode.java` | puzzle codes |
| `SuguruText.java` | the booklet's and the console's texts: English in the code, Danish in a table |
| `SuguruBook.java` | booklet for print; all options are at the top of the file |

The sources are UTF-8. The build script compiles with `-encoding UTF-8`, so æ, ø and å work on every system.
`node tools/grade/parity.js 60` (needs Java) makes puzzles with the app's code for 60 seconds and checks that Java
makes the same ones, solves them the same way and gives each step the same grade.

## The difficulty

The number measures effort, not which technique is used. A human solution is simulated, and each step gets an effort
from recognition, memory, length and overview. The puzzle's number is **peak** (the heaviest step) plus an addition for
**load** (how many heavy steps there are). There are three numbers per puzzle: without pencil, with pencil and with Suppose
(the chains and what-ifs move halfway towards the technique a rung lower). Old games, where pencil use is not known,
count without pencil. A game counts by the grade for the most it used of the board's tools: none or colours, the pencil
(or Autopencil, recorded as its own aid but counted as the pencil), Suppose. Only a hint makes a game "with help". The grade can go above 10; level 9 covers everything from 9 up.

The weights are in `tools/grade/weights.json` (Suguru) and `tools/grade/sudoku.json` (Sudoku).
`python3 tools/grade/gen.py` writes them into `web/suguru/js/gradew.js`, `web/sudoku/js/gradew.js` and
`java/src/SuguruGrade.java`, so JavaScript and Java are always the same. See `tools/grade/README.md`.
Everything about the techniques is in one table, `tools/grade/techniques.json`: their order, families, flags, the grade
band where each is typical, which are trained, and their names and texts in both games. `gen.py` writes it into the same
files. Code asks the table (`TT` in JavaScript) instead of comparing level numbers; a puzzle's technique is the hardest
on its cheapest route.

The Suguru weights are fitted to measured solving times. The Sudoku weights are an estimate based on the established
Sudoku raters (Sudoku Explainer, HoDoKu) and research into what makes Sudoku hard for people, until there are measured times.

## Data

Games and statistics are stored only in the browser on the device where you play. *Settings → Export/Import* moves them
(everything: games, practice, campaign, timed trials, training, the modes' settings), and an export from an older build
is upgraded on import. The two apps each have their own data. Every stored key is in the data registry
(`web/shared/js/data.js`): whether it is yours or the device's (a guest's are kept apart), how it is exported and merged,
and whether a reset clears it. *Settings → Test mode* runs the whole app on a copy of your data, for trying things out
as in normal play; ending it deletes the copy, and your own data is as it was.
