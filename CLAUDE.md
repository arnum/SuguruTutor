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
- **Git:** the user commits and pushes, from a Windows cmd prompt; Claude makes no commits and gives the commands
  instead, each in its own block, starting with `cd /d C:\Projects\codebase.ai\claude-context\Projects\SuguruTutor`:
  at the end of a build (see Releasing), and whenever the user asks for a commit. Changes between builds go under
  `## Next build`, with no new version. There may be several commits between builds, but no push: a push to `main`
  publishes. Claude Code's Linux side sees the folder as root's, so git there (status, diffs) needs
  `-c safe.directory=*`; the user's own git on Windows does not.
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
  (`python3 tools/files.py`, from `web/files.json`), the guide's boards (`node tools/guide/build.js`, from
  `tools/guide/positions.json`; its words are written by hand in `web/shared/js/guide.js`), the statistics reference
  and profiles (`tools/stats/fit_reference.py`, `tools/grade/profiles.js`), the colours and icons (`python3 tools/look/gen.py`, from
  `tools/look/look.json`, where each colour, icon and key word has one meaning). Change the source, then regenerate.
  A word goes in the words table only when its Danish words would differ in meaning (two Danish words for the same
  meaning are fine; one Danish word for two things is not). Mark it "only" when its Danish word must not be used for
  anything else (training's "øvelse").

## Releasing (only when the user says so)
Building is on hold until the user asks for a build; collect changes under `## Next build` meanwhile.
1. Set `APP_BUILD` in `web/shared/js/build.js` (the date and a letter per release that day: `2026-11-28a`), and rename
   `## Next build` to it.
2. Run `python3 tools/check.py`.
3. Give the user the git commands (see Conventions): the commit (`git commit -m "Build 2026-11-28a: …"`) and the
   push. The push publishes `web/` as GitHub Pages (`.github/workflows/pages.yml`), once the checks pass.

## Words used
- **Grade:** a puzzle's difficulty as effort (1 to 9 and up; `5.1`). **Band:** its whole part, with a band word
  ("Very hard"). With and without pencil, and with Suppose.
- **The aids,** from least to most: no aid, **colours** (two highlighters, no logic), **pencil**, **Autopencil** (Danish
  "Autoblyant": the marks follow the numbers on the board; recorded as its own aid, counted as the pencil), **Suppose**
  (try a number in a layer you end yourself), **hint**. A game is marked by the most it used and counts by that aid's grade;
  only a hint makes it "with help" (a hint gives away a number, the others are your own tools on the board).
- **One colour, one way it could be:** Suppose's two colours, wherever something might be so. A what-if is one way that
  fails, a chain and both ways are two, of which at least one is right. Filled is what counts; pale or hollow only
  follows. A chain is told from its middle: what ties it (blue) leaves two possibilities, and each leads to one end.
- **Technique (unit)** and **method:** a unit is what a player learns and what a level means (pairs, chains); a method
  is one way of doing it (a naked or a hidden pair). Both live in the technique table. Inside a what-if, singles and
  neighbour elimination are simple moves, not techniques: "with techniques" means a pair, a triple or a chain on the way.
- **The tutor:** the one solver; its hints, its ladder (`rate`, which the generator uses) and the cheapest route
  (`solveProfile`), on which the grade is priced. A puzzle's technique is the hardest on that route.
- **Skill, Performance, Focus:** the statistics model, one file each behind one interface (`skill.js`, `perf.js`,
  `focus.js`; what they share in `statmodel.js`). Skill is what you can do (on the grade scale): **comfortable up to**
  (Danish "Komfortabelt op til"), the grade where 1 game in 4 has a **struggle** (Danish "modstand"; "udfordring" is
  Challenge's), plus your speed on the hard steps. A struggle is a long search in seconds (a hard step that needed
  help or took over 3 × your usual hard step); being **stuck** is slow for that technique (the move judgement,
  teaching): two words, two things. Skill models live side by side (`SKILL_MODELS`), one in use. Performance how one
  game went (on the grade scale), Focus your concentration on the easy moves (100 = your usual). In Danish the three
  are names, capitalised everywhere ("din Færdighed").
- **Your normal** and **the place:** a game's expected time is the median of your normal (the model's draws), with its
  range; a time is told by its place in that range ("faster than 70 % of your normal"), never as a share of it.
- **The modes:** Manual, Relax, Challenge, Learn, each with its own aim: Relax flow, where 1 game in 10 is a struggle
  for you; Challenge a stretch, where 1 in 3 is (both read off Skill's struggle curve, `smModeAim`); Learn a
  technique, and the timed trial (Trial; its own record, a level on the grade scale); also the daily puzzle and the
  campaign (one step per technique). Only grades have levels and difficulty words; techniques are named, not numbered.
- **Practice** (Danish "Træning"): training sets, five **training boards** (Danish "Øvelse") of one technique, one
  after another, each starting where the technique is the next step, on the ordinary game screen. A board is **found**
  (on your own), **with help** (a hint or the solution) or **lost** (a wrong number, or the step passed another way);
  never judged by time. The what-ifs, the chains and both ways are trained in three **parts**, as tries in Suppose: follow a given
  start, choose a part of the start yourself, then the boards where you find it all; a try is judged by what is on the
  board when you end it, and only short ones (at most six numbers) come up. **Progress:** a technique's bar, one piece per
  step, filled as far as you have come; four of your last five at a step found on your own pass it. The boards grow by **step** (the haystack: `GAME.trainSteps`, then positions from your own games).
  From pairs up, and Suguru's nook (a method of neighbour elimination that has to be spotted like a pair); the easy
  numbers and the rest of neighbour elimination are practised by playing (Relax). Help is **Hint**, in games and
  training.
- **Test mode** (Danish "Testtilstand"): the whole app on a copy of your data, settings included, deleted when it ends;
  for live testing without a mark on the statistics. **Guest mode** is someone else playing, from nothing. A new stored
  key needs nothing for either, as long as it is in the data registry and reached through `store`.
- **The route analysis:** your moves replayed against the tutor after the game; **moments** are the boards it shows,
  the **seal** the game's summary mark. Each move is judged once there (route.js `judgeMoves`: away, stuck, quick).
  It is **the map**: your route against **the plan** (the puzzle's easiest route from the start). **Go through your
  game** is **the GPS**: at each move the easiest way from where you were (the hint). They may differ.
