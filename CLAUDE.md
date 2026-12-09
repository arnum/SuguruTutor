# Working on Suguru and Sudoku

Read this first. [README.md](README.md) describes the apps and their structure, [TODO.md](TODO.md) the open work,
[TUNING.md](TUNING.md) the numbers still to be set from data, [CHANGELOG.md](CHANGELOG.md) what has been done and why. The tools have their own
READMEs: `tools/grade/README.md` (the grade, the technique table) and `tools/stats/README.md` (the statistics model).

## The aim
Everything clear, and still detailed. Fun to just play, with options to learn. Easy to expand and change, which is why
the architecture matters.

## The rules
They decide every change and every new feature.
- **One concept, one name, one scale, one owner,** on screen and in code. Three scales on screen: the grade (band words
  only for grade bands), the time, and Focus (100 = your usual). A new number says which of the three it uses.
- **The record is what happened,** and the player declares the exceptions (the pause, the pencil style). Nothing is
  judged during play; judgements come after the game.
- **Each screen answers one question.** On-screen text says what a thing is, never how it is calculated; how lives in
  Debug and in the tools' READMEs.
- **Teach with boards, summarise with the seal.** Show, don't tell; one thing at a time.
- **Words, colours and icons mean one thing** across the app.
- **Find the cause, not the symptom.** A fix that patches one case of a deeper problem (a share of a time where the
  time has a fixed part, say) is the wrong fix; name the cause and fix that.
- **In code:** only the technique table (`tools/grade/techniques.json`, read through `TT`) knows techniques, and
  techniques are ordered by it, never by their code numbers; only the statistics model answers "how long should this
  take" and "how did it go"; only the move judgement judges a move; only the data registry (`web/shared/js/data.js`)
  knows the stored keys; screens render and compute nothing; the pure core (the layers the worker loads, in
  `web/files.json`) never touches the page or storage. Plain scripts, no build step: deploy is a folder copy, and the
  apps also run as artifacts.
- `python3 tools/check.py` checks what can be checked of this (and a short headless run of both apps); the deploy
  runs it too. `--static` skips the browser.

## Working with the user
- Short answers. Honesty over positivity: constructive, not negative. Say plainly what did not work or does not
  hold, with the numbers.
- The user likes analogies and connections to other fields, and simple, elegant, holistic solutions.
- When a review or a proposal is asked for, the user comments before anything goes into TODO.md or TUNING.md, unless
  they say to add it.
- After each finished task, send TODO.md (and TUNING.md when it changed). Open work goes in TODO.md; anything about
  setting a number from data (weights, thresholds, shares, what an export shows) goes in TUNING.md. When something is
  built, it leaves both; what is left of it becomes an item of its own, not a note under a finished package.
- **A new export from the user** goes with all the earlier ones in `exports/`, named by game and export date
  (`suguru-2026-12-09.json`; keep every Suguru export, they are merged as in the app; the folder is not committed).
  Run `node tools/stats/needs.js exports/*.json` and bring "What tuning still needs" at the top of TUNING.md up
  to date: the export date and game count in its heading, the "Has" column, and any item that now
  has enough moves on to being done. Then do the checks the items name for each new export (`conditions.js`,
  `sizes.js` for board size). The tools read exports from files ending in `.json`.
- **The user's email address is private:** never put it in files, commits, artifacts or anything sent to a service.

## Conventions
- **Git:** commit only when the user asks; a push to `main` publishes (see Releasing). The folder is a Windows folder
  that Claude Code's Linux side sees as root's, so git there needs `-c safe.directory=*` (the user's own git on
  Windows does not).
- **Languages:** English in the code, the changelog, the TODO and the READMEs; `README.da.md` and
  `tools/grade/README.da.md` are Danish versions to keep in step. The apps' texts are English in `tr("…")`, with the
  Danish in `web/shared/js/lang/da.js` (the technique table's texts too). `python3 tools/lang_sync.py NEW.json` adds
  Danish lines and drops unused ones; `python3 tools/check_lang.py` reports what is missing.
- **The changelog:** changes go under `## Next build` at the top until a build is made, in the sections Changed, Fixed
  and Changed (behind the scenes). Write what changed for the player and why, with the numbers measured.
- **The TODO:** open work only; built work leaves it (the changelog has it). Each item says what is wrong today and
  what it should become; how to build it is left open unless that matters. Numbers that still need setting from data
  go under Tuning.
- **Generated files:** the weights and the technique table (`python3 tools/grade/gen.py`), the apps' script lists
  (`python3 tools/files.py`, from `web/files.json`), the guides (`tools/guide/`), the statistics reference and profiles
  (`tools/stats/fit_reference.py`, `tools/grade/profiles.js`), the colours and icons (`python3 tools/look/gen.py`, from
  `tools/look/look.json`, where each colour, icon and key word has one meaning). Change the source, then regenerate.
  A word goes in the words table only when its Danish words would differ in meaning (two Danish words for the same
  meaning are fine; one Danish word for two things is not). Mark it "only" when its Danish word must not be used for
  anything else (training's "øvelse").

## Releasing (only when the user says so)
Building is on hold until the user asks for a build; collect changes under `## Next build` meanwhile.
1. Set `APP_BUILD` in `web/shared/js/build.js` (the date and a letter per release that day: `2026-11-28a`), and rename
   `## Next build` to it.
2. Run `python3 tools/check.py`.
3. Zip the repository (without `__pycache__` and `java/out/*`) as `suguru-repo.zip` for the user.
4. Publish both apps as artifacts (the user's: Suguru `d6aa0525-b9ee-4c98-99ee-a66792a53c49`, Sudoku
   `f5ae61d0-9e3c-45db-9945-cd8a6ba08248`): `web/shared/**` and `web/<game>/**` without `sw.js`, as a patch, removing
   files that were deleted. The artifact's root `index.html` is a small page of its own that opens the game; it does
   not change. This needs the claude.ai artifact tools (get_artifact, list_files, publish_files); a session without
   them stops after step 3 and says so; the user can then upload `suguru-repo.zip` to a claude.ai chat that has them
   and publish from there. A push to `main` on GitHub also publishes `web/` as GitHub Pages
   (`.github/workflows/pages.yml`), once the checks pass.

## Words used
- **Grade:** a puzzle's difficulty as effort (1 to 9 and up; `5.1`). **Band:** its whole part, with a band word
  ("Very hard"). With and without pencil, and with Suppose.
- **The aids,** from least to most: no aid, **colours** (two highlighters, no logic), **pencil**, **Suppose** (try a
  number in a layer you end yourself), **hint**. A game is marked by the most it used and counts by that aid's grade;
  only a hint makes it "with help" (a hint gives away a number, the others are your own tools on the board).
- **Technique (unit)** and **method:** a unit is what a player learns and what a level means (pairs, chains); a method
  is one way of doing it (a naked or a hidden pair). Both live in the technique table.
- **The tutor:** the one solver; its hints, its ladder (`rate`, which the generator uses) and the cheapest route
  (`solveProfile`), on which the grade is priced. A puzzle's technique is the hardest on that route.
- **Skill, Performance, Focus:** the statistics model. Skill is what you can do (on the grade scale), Performance how
  one game went (on the grade scale), Focus your concentration on the easy moves (100 = your usual).
- **Your normal** and **the place:** a game's expected time is the median of your normal (the model's draws), with its
  range; a time is told by its place in that range ("faster than 70 % of your normal"), never as a share of it.
- **The modes:** Manual, Relax, Challenge, Learn, each a distance from your Skill with its own aim (flow, a stretch, a
  technique), and the timed trial (Trial; its own record, a level on the grade scale); also the daily puzzle and the
  campaign (one step per technique). Only grades have levels and difficulty words; techniques are named, not numbered.
- **Practice** (Danish "Træning"): the drills (short rounds where one technique is next) and the practice games
  (Cascade, What changed?, Sweep, Count them, Quick call), each rated as a **rung** on its board ladder (1 to 6, a
  rating with an uncertainty, like a chess puzzle rating). Help is **Hint** and **Give up**, in games and practice. **Training boards** (Danish "Øvelse"): a whole board that
  starts where a chosen technique is the next step.
- **The route analysis:** your moves replayed against the tutor after the game; **moments** are the boards it shows,
  the **seal** the game's summary mark. Each move is judged once there (route.js `judgeMoves`: away, stuck, quick).
  It is **the map**: your route against **the plan** (the puzzle's easiest route from the start). **Go through your
  game** is **the GPS**: at each move the easiest way from where you were (the hint). They may differ.
