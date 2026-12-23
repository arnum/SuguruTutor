# The statistics model: Focus, Skill and Performance

The numbers on the solved page's seal and in the statistics come from one model in four files: `statmodel.js` holds
what the three share (a game's steps, the reference time of a move, the record and what it keeps per technique, and
`statAddGame`, which seals a game and updates the record); `focus.js`, `skill.js` and `perf.js` each hold one index
behind one interface (`smFocus`; `smSkill`, `smSkillNow`, `smCosts`, `smPractise`, `smModeAim`, `smGameStruggle`; `smPerf`,
`smExpected`, `smPlace`). The screens
and these tools reach them only through those (17 Dec 2026: before, one file, and the screens read Skill's insides).
This file documents every number in it, with the design and its reasons (the changelog has how it came about). The
numbers still to be set from data are in `TUNING.md`.

## In short
Every move is measured against a fixed reference time. The many easy moves (the basics) show how this game compares
with your usual: **Focus**, a %. Your games show what you can do: **Skill**, a grade (the grades you are comfortable up
to: where your games turn into struggles, plus how fast you find the hard steps). **Performance**, a grade, is the level one game showed: its time against what your own record predicts. Focus
and Skill come from different moves. Grades can be checked against the labels on the puzzles you play.

Attention can only be measured against your own usual, so Skill is your level at your usual attention: a habit (always
playing with the TV on, the kids around) moves it by its share; one evening barely does.

## The conditions the three numbers meet together
- **C1** Performance centres on Skill.
- **C2** x % faster at the hard steps raises Skill and Performance by log(1 + x) ÷ log `PER_GRADE` grades.
- **C3** Focus uses none of Skill's data and the other way round.
- **C4** One grade of the level equals one grade of speed (`PER_GRADE`, measured).
- **C5** No trend with the puzzle's grade or the board size, in Focus or in Performance − Skill.

`needs.js` counts, from every Suguru export, what each tuning item in TUNING.md still needs (finds per technique,
campaign boards, trials per size, games per size, hinted games); the summary at the top of TUNING.md is copied from
it. `sizes.js` is the board-size check (Performance − Skill and Focus by size, as the app has them and with
the away moves counted as ordinary ones). Exports are read from files ending in `.json`.

They are tested three ways: `sim.js` (simulated players, abstract moves), `realpath.js` (simulated players solving real
generated puzzles, their raw moves and hints going through the app's own route analysis), and `conditions.js` (every
export). `sim.js` and `realpath.js` check the Skill model in use; `SKILL_MODEL=techniques` runs them on the other.
`reqs.js` checks the struggle model's requirements on your own record (below).

## The record a game leaves (route analysis → `smSteps`)
- Each placement: the technique the board needed (N: the route analysis's `avail`), the one you used (U), its time
  (wrong numbers on the way included) and its own time.
- **A hint is an event in the moves** (`{hint: technique, hc: cell, t}`, written when the hint counts); the route
  analysis marks the placement of that cell `hint`. A hint that ended at pencil marks names no cell (22 Dec.), so the next
  right number is marked: a hint gives the easiest step, so no number was ready without it. A step is a miss if a hint, a guess or a check for errors got you
  past it.
- **A pencil mark you take away is an event too** (22 Dec.: `{x: cell * 16 + number, t}`, `h: 1` by a hint, `-x` put back;
  only numbers the board still allowed; those from a Suppose when you keep it). The route analysis hands them to the next number as `xs`, `[x, t]` each. The
  model does not read them yet: a find's time still runs to the number it led to.
- A need is filed under N; a find counts towards the speed of U. A move made with a harder technique than needed is a
  find of N (you got past it yourself) whose time is U's.
- Older games: hints only as techniques (`hintTechs`, methods → units): a miss each, with no time, and that game's finds
  of those techniques left out. The per-move summary (`route.ctx`) knows only U: speed and Focus, no needs.
- **An improvised game** (22 Dec., `smImprovised`, `SM.IMPROVISED` = 5): at least that many cells had a wrong number (slips
  aside: a single wrong number gone within 6 s, `markSlips`; two in a row are tries), and most of them got a wrong one again
  when mended (`tried` in the step log: the wrong numbers a cell had before its right one). An error is mended with the right number, however long its trail; a guess with a new guess. A lucky guess at a hard
  step reads as a very quick find, so the game feeds neither Skill (either model), your usual times and what a technique costs
  you (`smNeeds`), nor Focus and its usual; its time stays in the expected time's normal, and it has a Performance. Told from
  the moves or the step log, never stored. None of your 479 games is one. Measured on your record with every third game (138)
  played by a simulated guesser instead, two draws:

  | | Without the rule | With it | Without those games |
  |---|---|---|---|
  | Skill | 6.16, 5.79 | 5.86, 5.91 | 5.80 |
  | Level | 5.43, 5.40 | 5.76, 5.82 | 5.79 |
  | Speed | +0.73, +0.39 | +0.09, +0.09 | +0.01 |
  | Your usual pairs | 33 s, 38 s | 42 s, 41 s | 44 s |
  | The guesser alone, Skill | 10.28, 9.35 | 6.99, 7.86 | |

  88 and 76 of the 138 are told; 6 of 26 and 8 of 18 with a hard step still feed Skill. Counting separate errors does not work (a guesser's board is never right again, so it is one long
  error), nor does the share of right numbers after a wrong one (one error with a long trail reaches it).
- **Each move is judged by one rule** (2 Dec. 2026, `judgeMoves` in route.js, constants `MJ`), when a game is shown
  (`judgedMoves` in analysis.js, the one way to the marks; all your moves take about 0.1 s) and never stored, so a new
  rule or a new usual costs nothing. Until 22 Dec. the marks were stored with the route analysis, and a changed rule had
  every game analysed again (half a minute on a phone, lost if you closed the app). The marks: **away** (a step cut by a stop of the clock of `MJ.PZ_CUT` 5 s or more: you were
  not there; since 17 Dec. only the clock says so, as a step's time alone cannot tell a break from a long search; a step
  log kept from before counts its marks only in a game with a stop or a Suppose; a number kept from a Suppose, and the first one
  after a Suppose that was dropped or failed, count as cut too) leaves Skill's per-technique data, Focus and the lessons, but
  stays in the time and Performance; **stuck** (`longSearch`: at least 2.5 × your usual time for the technique the board
  needed, and 30 s; without a usual 3 × the game's median and 45 s) feeds the lessons, the lapses (`isLapse`: stuck on an
  easy number while 3 or more were there) and what a technique costs you (`smCosts`); **quick** (a hard step
  in under 0.6 × your usual, found by the technique it needed) feeds the after-game note. **Your usual time for a technique** is one number (`smUsual`, since
  22 Dec.): the median of the steps where the board needed it and you got past on your own, at least 3. Before, the
  judgement had its own, by the technique you used. On your record 619 moves of 13,571 are stuck and 117 quick.

## The reference time of a move (`STAT_REF`, `fit_reference.py`, Suguru, 337 games, refitted 4 Dec 2026 on the export of 3 Dec)
On the log of seconds: `lv[level]` + places (2; 3 or more; and `pMoreBasic` × log(places ÷ 3) for the basics: with many
moves available each is found sooner) + `fill`, `fill2` (basics: slowest about half way) + size × log(cells ÷ 36) +
`len` × log(1 + length) (chains, what-ifs) + `gradeBasic` / `gradeHard` × (grade − 4). The first move of each game is
left out; after a first fit, moves more than 8 times their prediction (interruptions) are left out and the fit repeated.
Levels with fewer than 12 moves: the nearest fitted level below plus a line in log(rung)'s slope (rungs from the
technique table). The reference is the fitted typical time × `expert` 0.5.
`spread` 0.73 is the robust spread of one move (log); `spreadHard` 1.22 that of a hard step alone (a find takes 3 to 5
times longer or shorter by itself), for the uncertainty of Skill's speed and the expected time's draws. `hardMid` 0.22:
the fitted player's hard steps against the fit, interruptions included, read as Skill reads finds (the middle-half
mean of the logs). `readStart` (`readstart.js`, run by the fit with the new reference): the fitted player's typical
game reading, read by `statmodel.js` itself (median over the exports' games at grade 4; `focus` with the wrong-number
seconds, `time` without, `sd` its robust spread between games), where a player's normal starts.
- **`gradeGame`** 0.13 (0.07 before the analyses were redone): at the game level, a game's basics take longer per grade beyond the moves (longer searches
  before an easy move in a harder puzzle). Focus's normal is moved to the game's grade by it (C5).
- **`perGrade`** 1.94 (114 games; 1.82 on 80 before): how much longer the hard steps take per grade at 6×6. One grade of
  speed (a convention, measured; whole games grow less, ×1.32, because the basics barely do).
Sudoku has no exports yet: its `statref.js` is a copy of Suguru's (`fit_reference.py --sudoku`, without the units Sudoku
lacks or that mean another technique there), so Sudoku shows Focus only.

## Focus
- **The reading**: log(time on this game's easy moves ÷ their reference). Easy moves: a basic the board needed and you
  used, not hinted; the first move left out; `W_WRONG` = 5 s per wrong number.
- **Your normal**: the median of your last `N_NORMAL` = 15 readings on this board size from before this session (a
  session ends after `SESSION_GAP` = 30 minutes), each moved to this game's grade by `gradeGame`. A size with fewer than 5
  readings borrows the pooled readings, shifted towards its own. Held still during a session.
- **Before any reading:** `readStart`, moved to the game's grade.
- **Focus** = 100 × exp(normal − reading). Its 90 % band is luck: ±1.645 × √(sGame² + sNorm²), where sGame =
  √(exp(σ²) − 1) ÷ √(the effective number of easy moves, (Σ ref)² ÷ Σ ref²: a sum weighs long moves more), σ = your own
  spread (the median of the robust spreads of the easy moves' log times in the games your normal is made of; `spread`
  until there are 5), and sNorm = 1.25 × the robust spread of the normal's readings ÷ √(their number) (`readStart.sd`
  until there are 5): how well your normal is known.

## Skill (a grade): the models (`skill.js`)
Skill models live side by side (`SKILL_MODELS`), like the grade's aid models: each keeps what it needs of a game
(`add`) and gives Skill from the record (`skill`: `{ model, grade, lo, hi, level, speed }`, the level being "comfortable
up to"). `SK.model` is the one in use; the record keeps every model's data, so Debug sets them side by side. The model
owns the record's fingerprint (`smFingerprint`: its version and every number in `SK`), so a switch or a retuned number
re-seals the games from the record (before 17 Dec. only the model's name was in it). Performance reads only Skill's
value; Focus none of it (C3). What to practise next is one function for every model (`smPractise`, below).

### The struggle model (in use since 17 Dec 2026)
Skill is the grade where your games turn into struggles, plus your speed. The user's requirements, which it was built
to, and which `reqs.js` checks on your record:
- Skill measures capability, not speed alone; it compares with the grade.
- Playing many easy games does not lower it, and a long stretch of Relax is not a sign of getting worse.
- Struggling with games at your level lowers it; games a grade above without a struggle raise it.
- Above your games it is an estimate, with its band (no cap, the user's ruling, 18 Dec.).
- It reads the games that show where you are: easy games do not move it, whatever their number.
- **It is slow and never flips:** every game contributes a little; no single game moves the level by much (the user,
  17 Dec.: "The skill is not a fast parameter, it is meant to be slow. And NEVER flip/flop").

The parts:
- **A struggle**: a game in which a hard step (pairs and up, `smHard`; not cut by a stop of the clock) needed help, or
  took more than `LONG` = 3 × your usual hard step; and a game whose solution was shown, or an older hinted game. A
  convention, set by judgement; it sets the level (on the exports of 17 Dec. 4.4 at 2 ×, 6.3 at 3 ×, 7.1 at 4 ×). A
  game without a hard step is left out: it cannot be a struggle (37 of the 161 games at grade 5 needed none, as singles
  alone reach it without pencil), and counted as one without, it lifted the level from 6.3 to 7.0. The seal sheet says
  which step it was ("A struggle: pairs took 6:10 (your usual hard step 1:57)") or "No struggle". A *struggle* is a long
  search in seconds, whatever the technique; being *stuck* (the move judgement, teaching) is slow for that technique:
  two names for two things.
- **How much of a struggle** (22 Dec., `sgHow`): the curve reads a game as 0 to 1, not as yes or no: 1 with help, else
  r^`EDGE` ÷ (1 + r^`EDGE`) for its longest hard step, r being that step ÷ (`LONG` × your usual), `EDGE` = 6 (0.08 at 2 × your
  usual, 0.25 at 2.5 ×, half at 3 ×, 0.85 at 4 ×). It is called a struggle from half, the line itself. **Why:** every game is
  judged against your usual as it is now, so with a hard line a usual that wobbled 148 → 151 → 148 s turned four old games
  over and back, and the level moved +0.41 and −0.37 at two easy games (75 and 76; 0.2 at 205 and 207 too). Without games turning over no
  game moved it more than 0.12. Now 0.15 at most, over 0.1 at 5 of 200 games (21 before). Tried on your record: the soft
  line alone 0.21; the steadier usual alone 0.23; a line as soft as your usual is uncertain 0.15 to 0.23, and no simpler;
  each game judged once, against your usual when it was played, 0.15, but the level then hangs on where the record begins (5.60 to
  6.65 without the first 0 to 160 games; 5.90 to 6.09 now), and it failed two other checks.
- **Your usual hard step**: the middle-half mean (`smMid`, as speed's; until 22 Dec. the median, which jumps from one step to
  the next: 115 s on 6×6 on your record, 107 now, and most of the 0.3 the level fell) of the hard steps you got past on your own in your `TOP` = 100 hardest games,
  each scaled to 6×6 by the reference's size factor (`sizeHard`), and back to each board size from there. From your
  hardest games, not the games at the level: that was a circle (the usual from the level, the level from the usual) with
  two answers a grade apart (6.94 found from the top, 3.51 from the bottom). Per size and in seconds, not against each
  step's reference: a long search is uncomfortable whatever the step, and against the reference the curve lay nearly
  flat (24 % of games at grades 4 and 5, 30 % at 6, 38 % at 7); in seconds it rises (14 %, 14 %, 28 %, 32 %).
- **The curve** (since 18 Dec.): the chance that a game at a grade is a struggle, a logistic (as in Elo and the Rasch
  model: the chance depends only on how far the grade is above you), fitted to your `TOP` = 100 hardest games (the
  games your usual comes from), each at its own grade (the grade it was played at, `gradeFor`), a struggle or not, a
  game weighing half for every `HALF` = 30 days before your last game. No buckets. One number is fitted: its
  **middle**, where half your games are a struggle. Its **width**, the grades from 1 in 4 to 3 in 4, is `WIDTH` = 2.7,
  your record's (fitted with the rest on all your games, 18 Dec.). On your record (exports of 17 Dec.): middle 7.80; 19 % at
  grade 6, 34 % at 7, 54 % at 8, 73 % at 9. Above your games
  the curve is the estimate: the Skill tab draws it dashed there, with its band, each game as a tick (a struggle at
  the top; pale if not among your hardest), the level with its band and the modes' aims.
- **It starts from a typical player** (`START`, 22 Dec.): comfortable up to grade 3.5, counting as 3 games among yours, half
  of them struggles, at the middle of that player's curve. Before, there was no curve until you had both a struggle and
  a game without one, and then those few games decided it all: on your record Skill moved up to 0.95 after one game, and
  Relax went *up* at your first struggle, 3.3 → 4.8. Now at most 0.45 in the first 60 games, and Relax goes down, 4.3 →
  3.8. The price: your first 60 seals read 0.7 lower (after game 200, 0.09), and a strong newcomer waits longer (true
  level 9: 2.6 under after 40 games, 1.9 before). Each of the 3 weighs what your games do on average. Two other weights
  failed: a fixed one gains on your games as they get older (300 easy games lowered Skill 0.44), and one that fades like
  your first game leaves a player who never struggles without a hold (Relax at grade 14 after a year of grade 3; now
  6.0). Firth's correction made the early jumps bigger (1.16).
- **Before your first struggle** Skill and Performance are not shown (null, "–"; until 22 Dec. a start value of 3.0 was), as
  the curve is mostly the typical player's; the modes read it all the same. Once shown, Skill stays.
- **The level** ("comfortable up to") is where the curve reaches `Q` = 1 game in 4: the middle less half the width.
  No cap. On your record 6.45.
- **Why your hardest games, and a fixed width** (measured with `reqs.js` on your record, 18 Dec.): a curve with one
  shape for every grade lets games far from the level move it. Fitted to all your games, 300 easy games without a
  struggle lifted the level 0.45 (fewer struggles at the bottom tilt the whole curve), and in a Challenge run the few
  games above grade 7 flattened its top until the 1-in-3 point ran off (a move of 20.9). Neither the number of games
  (weights by the density of your games near a grade, capped at 10, 30 or 100 games a grade: +0.44 to +0.49), micro
  buckets (5 to 7 checks failed) nor a stronger pull on the width (easy games +1.25 to +1.75) stopped the tilt: any
  weight on the easy games moves the level when they show fewer struggles than the curve expects (weights halving
  for every 100 or 50 games harder: +0.65, +0.22). Read from your 100 hardest, easy games never reach the curve
  (±0.00), and your 100th hardest (grade 5.8) is 0.8 under the level, so a game crossing that edge moved the level
  0.29 at most. With the width fitted too, 100 games do not hold it (30 games a grade above without a struggle: −3.6
  to +6.2 across draws), so it is fixed. Why 100 (TUNING.md): fewer is noisy, more reaches down to Relax's games.
- **Chosen over** (on your record, 18 Dec.): the whole-grade buckets of 17 Dec. (shares pooled so they only rise,
  straight lines between them, capped at the mean grade of your 12 hardest games). On games left out of the fit (10
  parts, 5 times, all games) the logistic predicts better: log loss 0.410 against 0.418, and 0.430 for one share at
  every grade; a quadratic fits the games fitted best (0.401) but those left out worse (0.411): its third number fits
  noise; an exponential does as well as the logistic within your games (0.409) but reaches 100 % at 8.95. Grade
  explains little of whether a game is a struggle, so the level is known only from many games: within your 100
  hardest the curve's log loss is 0.514 against 0.523 for one share. Before 17 Dec.: bands that start at half a
  struggle weighing 5 games, fading by replacement, a smooth line and a soft count (all flipped at hard edges), a
  top-5 set.
- **The band (90 %)**: the uncertainty of the middle (a game counting by its weight, so a game of 30 days ago gives
  half a game's certainty), ± 1.645 of it around the level; the curve's band at every grade is the curve moved by as
  much. Skill's band joins the level's and speed's (1.09 × `spreadHard` ÷ √(finds + K_OWN)) as the root of their
  squares. On your record: the level 5.89 to 7.01, Skill 5.84 to 7.03 (the buckets': 5.98 to 7.43). No draws.
- **Speed**: the middle-half mean of the logs of your hard finds (÷ reference) in all games (an easy game's finds are
  as much your speed, the user's ruling), recent ones weighing more by the same `HALF`, pulled towards the typical
  player by `K_OWN` = 10 finds' weight, in grades: log(typical ÷ yours) ÷ log `PER_GRADE`. On your record −0.03.
- **The modes** (`smModeAim`, `SK.MODES`): Relax where 1 game in 10 is a struggle, Challenge where 1 in 3 is, on the
  curve: with its width fixed, Relax is half a width under the level (1.35) and Challenge 0.50 over it. The curve
  alone, not speed. On your record 4.68 and 6.53 (5.10 and 6.95 before the soft line). Without a curve (Sudoku, 4×4, the first games):
  your usual grade − 1 and + 0.5; on the techniques model, Skill − 1 and + 0.5.
- **What a technique costs you** (`smCosts`, the same for every model): a step counts when it needed help or was a long
  search, the move judgement's *stuck* (above). Per technique, with recent games weighing more (`HALF`): the share of its
  steps that count, the seconds a game goes on it, and the part over your usual on those (the technique list's columns
  and bars). It is worked out from the games themselves (`smNeeds`: their moves or step log), so the record keeps no copy.
  Its own rule until 22 Dec., 3 × the median with no least time, called a single at 6 s stuck: 17 % of the singles, 3 %
  now. A step's time is its own: a search that went on past an easier number is not added (as it is for a struggle).
- **Practise next** (`smPractise`): the hard technique with the largest such share, among those the board has needed
  `SM.OFTEN` = 20 times. The share, not the time lost: time follows how common a technique is, so it would always name
  the easy ones (the user, 22 Dec.). Twenty steps instead of the five that were counted as gone fine: over 408 of
  your games it changed 6 times (11 before). On your record: pairs 26 %, the single-number chain 18 %,
  triples 10 % (recent games weighing more).
- **The record** (`R.sg`): one entry per game with a hard step, every game kept (until 17 Dec. 240 days): its end,
  grade as played, board size, help, its hard steps (technique, seconds, help) and its finds (÷ reference).
- **The requirements on your record** (`reqs.js`, exports of 17 Dec.; games are your own, added after your last, 4 a
  day; 22 Dec., the curve from a typical player): 100 easy games +0.06, 300 over 90 days +0.19 (the level +0.00 in
  both); 30 at the level, a struggle as often as the curve says, −0.07; with twice the time −0.68, with one hard step
  in four at 5 × −0.57; in half the time −0.02; 30 a grade above without a struggle +0.87; Relax at your first struggle
  4.3 → 3.8; your record game by game, the largest move of the level after game 40: 0.26; Relax for 120 days 0.00 at
  most, Skill at the end −0.03 (the level +0.00); Challenge for 60 days 0.08 at most, the level at the end −0.04. All
  pass. **Later on 22 Dec., on the same exports read with the erasures and checks they hold** (above): +0.14, +0.29, −0.12, −0.64, −0.49,
  −0.09, +0.83, 4.3 → 3.8, −0.03, and the level at the end of Challenge −0.10 pass; the largest move of the level is 0.41
  (game 75, grade 5.3) and does not: old games on the line turning over (above). **With the soft line** (22 Dec.; Skill 6.04, level 6.03, Relax 4.68,
  Challenge 6.53): +0.18, +0.34, −0.16, −0.47, −0.32, +0.05, +0.79, 4.2 → 4.0, 0.15, Relax 0.00 and +0.11, Challenge 0.10 and −0.19. One
  fails by 0.01, 30 games at the level as the curve says (limit 0.15). The old rule gives −0.15 on the same draw: 19 of the 30
  enter your 100 hardest and push out as many of its easiest, which had fewer struggles than the curve says. (The draw now takes
  games that together are exactly as much of a struggle as the curve says of them.) The curve tells the games it reads no better than
  one share for every grade does (log loss 0.594 both; 0.534 against 0.541 with the hard line): within your 100 hardest, 94 of
  them at grade 5 or 6, the grade says little. Since 22 Dec. the random picks are 40 runs instead of 8 and a mode's end the mean of 5 (one run ends 0.05 either
  way by its picks). The games at the level were drawn as they came until then: which games lie within half a grade
  changes with a hundredth of the level (at 6.49 it took in 16 of grade 6.0, 7 of them struggles, at 6.51 none), so the
  check failed at −0.27 with a model that passes at +0.03. The Challenge run plays a player who does not change (a game at the aim is a struggle with the
  chance the curve gives it at the start), so it tests the mode's loop, the aim following the curve. Until 18 Dec. it
  replayed your own games near the aim, which was circular and above your games unrealistic: with only two games
  above grade 8 to replay, copies of one filled your hardest 100 and jumped your usual from 148 s to 247 s (a move of
  6.1).
- **Known: the yardstick re-judges your old games.** Every game is judged against your usual as it is now (judged once
  when added, the level depended on where the record began: 4.5 on the export of 17 Dec., whose older games had lost
  their moves, against 6.4 on all exports). So whatever changes your usual re-judges old games. Quicker hard steps in
  your hardest games: 30 games at the level in half the time lower the level 0.10 (speed makes up for it, Skill
  +0.11). When one kind of game fills your 100 hardest, the usual jumps: in the Challenge run, copies of one game of
  grade 8.7 took the usual on 6×6 from 148 s to 247 s in one game (a test that replayed one game; real play brings new
  games, whose steps move the usual a little each). With the bucket curve, Relax games
  entering your 100 hardest shortened the usual and lowered Skill 0.32 after 120 days; Relax now stays below your
  100th hardest (Relax 5.10, your 100th hardest 5.8), and the curve reads only those 100.
- **The simulated players** (22 Dec.): `sim.js` 35 of 35 with the soft line and the improvised games left out, `realpath.js` 15 of 16 (one TV evening
  moves Skill 0.022; a new player's band after 10 games, 2.74 to 5.75, misses where they settle, 5.99, by a little more than before). Before it: `sim.js` 32 of 32 (the same player on 5×5 and on 7×7 0.18 apart, limit 0.20; 0.19
  in the build of 18 Dec., 0.46 with the bucket curve). The numbers below are of 18 Dec. `realpath.js` 16 of 16 on one saved pool
  (`POOL_CACHE`; the pool is made on a time budget, so without it the checks move with the machine's load: one TV
  evening 0.016 to 0.124 on three runs). One TV evening moves Skill 0.058; a new player's band after 10 games (1.99 to
  5.98) holds where they settle (5.81). On 22 Dec., with the typical player: 15 of 16, that last check fails (2.87 to 5.86,
  settled 5.97; TUNING.md has it on 45 newcomers), known and accepted: the start stays at 3.5. On the same
  pool `TOP` = 50 fails the TV evening (0.18), 200 the busy room (0.77); 75 and 150 pass. A habit (TV in a third of the
  games) costs 0.21; a player who never misses, with the measured spread of a find, is comfortable up to 7.76, since
  one hard step in six takes over 3 × the usual by chance. On the techniques model 34 of 34 and 16 of 16.

### The techniques model (until 17 Dec 2026; kept beside it, read on Debug)
Skill = the repertoire + your speed: how far up the grade profile the techniques you find carry you.
- **What feeds it:** games on 5×5 and up (`MIN_CELLS`: a 4×4 has too few moves, and its spotting and speed would carry
  over unadjusted), with their moves (older games' per-move summary doesn't know what the board needed). Errors are
  marked on a copy of the moves (`markErrors`), so a slip's time counts once and a rebuild gives the same seals. In an
  older hinted game (hints known only as techniques), that game's needs and finds of the hinted techniques are left out.
- **Spotting** per hard technique, how consistently you find it where the board needs it: a Beta posterior over its
  last `WIN` = 40 needs, from `START_SPOT` = 0.3 weighing `K_SPOT` = 1. The expected time of a game uses it.
- **Confidence** in a technique: your finds of it where the board needed it, all time (`nFound`), as finds ÷ (finds +
  `K_CONF`), `K_CONF` = 5: half the credit after 5 finds, 90 % after 45. Having used a technique once or twice does
  not show you can do it every time (the user's rule, 17 Dec 2026). Before, a technique's spotting started from its
  family's rate (`K_FAM`), which gave a mixed chain 91 % after one board, and a technique no board had needed counted
  at its start: on the export of 17 Dec. the three hardest what-ifs held 0.74 of a Skill of 7.57, above the hardest
  games played (6 to 7.4). A find where an easier step was there, or a cued board, shows the technique can be done,
  not that it is spotted when needed, so it adds no confidence.
- **Mastery** = spotting × confidence; the basics: their fluency, 1 while your normal pace (the median, over your last
  40 games, of each game's median basic ÷ reference) is at most `FLUENT` = 3, falling in a line to 0 at 10 × 3.
- **The repertoire** = 1 + the area under the clean-solve curve: for each puzzle in the frozen grade profile
  (`STAT_PROFILE`, `tools/grade/profiles.js`, which writes the app's `statprof.js`: generated puzzles at 6×6 for
  Suguru and 9×9 for Sudoku, each with its grade without pencil, with pencil and with Suppose) the product of the mastery of the techniques its cheapest route used, each once; averaged per 0.25 grade; made to only fall; from grade 1 to the profile's
  `top`, the highest grade without the what-ifs' price per step (`link`). Above it only the length differs, which the
  curve does not know: read to the end of the scale (18.4) it lay flat at 0.28 and lifted a Skill of 7.0 to 8.3.
- **Speed**: per hard technique, the middle-half mean of the logs of its last `WIN_FIND` = 80 finds (`smMid`: the
  quickest and slowest quarter left out; ÷ reference), pulled
  towards your speed on all hard techniques together (`K_TECH` = 5), which is pulled towards the typical player
  (`K_OWN` = 10). A find counts only where the board needed a hard technique. Finds are two-peaked (a quick spot or a
  long search, about one in ten quick), so a median flips between the peaks as finds come and go; the middle-half mean
  moves smoothly and still ignores a lucky or an interrupted find. 80, not 40: a find varies 3 to 5 times by itself.
  Speed 0 is the fitted player's hard steps read the same way (`hardMid`), so a steady room of interruptions is part of
  your normal and costs a small constant (see below). Speed in grades = log(typical player ÷ your time) ÷ log `perGrade`,
  averaged over the techniques weighted by how often the profile's puzzles up to one grade above your repertoire use
  them. A new player starts at speed 0. (A lower quantile was tried for the busy room: it gained nothing once the
  simulation's draws were independent, and it reads luck more.)
- **The band (90 %)**: 200 draws of every technique's spotting and speed (the middle-half mean's
  uncertainty, 1.09 × `spreadHard` ÷ √(finds + `K_TECH`)) from their posteriors; the confidence is a count, not
  drawn. What is shared is drawn once per
  draw, because a player who spots or finds well tends to do so everywhere: the start `START_SPOT` itself (a Beta
  weighing `K_START` = 3 needs) and your speed on all hard techniques (1.09 × `spreadHard` ÷ √(all finds + `K_OWN`),
  entering each technique by its share K_TECH ÷ (finds + K_TECH)). Drawn independently, the techniques' uncertainty
  cancelled in the sum, and a new player's band (after 10 games) did not hold where the same player settles.

## Performance (a grade)
- **The expected time**: the median of 301 draws. The steps the board needed a basic for (and the first move), at their
  basic's reference: at one of your normal's seconds-only readings, which cover every such step whatever you used for
  it (a harder way round is part of how you play; no wrong-number seconds, which only Focus adds). Each step the board
  needed a hard technique for: with weight n ÷ (n + `K_TECH`) one of its n needs (a find at its time; a miss at its time
  plus your median find time), otherwise your typical time (spread `spreadHard`) and spotting for it (a miss:
  `MISS_SEARCH` = 2 × the typical time plus the median find time).
- **Performance** = Skill + log(expected ÷ your time) ÷ log `perGrade`, where a step got past with help adds
  your usual time for it: a hard one your median find time, an easy one a hint placed your usual pace (23 Dec. 2026: before,
  the easy ones added nothing, so a board solved by hints looked quick). Band: the 10 % and 90 % draws.
- **Without interruptions** (`perfNoAway`, 16 Dec. 2026; the seal also keeps `nAway`, the moves judged away): the same
  with each away move at your normal pace (an easy one at your normal's median, a hard one at your median find for
  it). Not shown as a number of its own: the Debug page checks C5 on it, since an interruption costs Performance by
  design and a longer game holds more of them.
- **`fed`** (16 Dec. 2026): how many games had fed Skill before this one. The Debug page's checks count from `fed` 40,
  so a record that is still young is left out also where older games' data is missing (the step log, below).
- **The place** (2 Dec. 2026): the share of the 301 draws slower than your time, stored in the seal with the band
  (`expLo`, `expHi`, `place`). Screens say "Faster than 70 % of your normal", never a share of the expected time: a
  ratio is unfair on short boards, where the hand speed is a large part of the time, while the draws carry that. Not shown below 5×5 (`MIN_CELLS` = 25: a 4×4 has too few moves) or for Sudoku
  until it is fitted.
- The seal, Focus's normal and the expected time all use the record from before the game; the game is added after.
  The numbers come out unrounded; the screens round them.

## Reading exports (`exports.js`, `moves.py`)
As the app imports them: each export goes through the data version's steps (`dataUpgrade` in `web/shared/js/data.js`,
the same code the app runs: an export from before 26 Nov 2026 has its levels renumbered, the mixed pair having come in
as level 4); then per game the version that kept the most (its moves, else its per-move summary), the newest export on
a tie. Then, as the app does when the grading changes, each game that kept its moves is rated again with today's
solver (route.js `rateMoves`, with your usual times per scope): a move counts the technique the solver finds now, not the
one it found when the game was played. What happened in the game (its errors, checks, stops and hints) stays as the export has it. (Until 22 Dec. a log
was made from the analysis and analysed again, in the app too, and the erasures and checks were lost: `amid` 1,560 against 1,156 now,
Skill 6.43 against 6.36. An export made after such a run in the app holds the loss; the ones before it do not.) The analyses are cached in `tools/stats/.cache/` per weights' version, so only
the first run after a change takes long. Until 28 Nov the tools skipped the renumbering, so six of the seven exports
read triples as mixed pairs, chains as triples and so on up; and they kept the old analyses (after the nook, XY-Wing
and W-Wing, 471 of 5,891 moves count another technique now). Refitted since.

## In the app (`statui.js`)
- **The record:** built from the games, oldest first, and stored in the personal key `statrec` (a guest has their own)
  with a fingerprint of the model's version and its reference (`statFP`). It is rebuilt in short slices when that
  changes, after an import and after a reset (about 8 s for 250 games in desktop Chrome; the statistics say "Reading
  your games" meanwhile). Each game's seal is stored in the game (`g.seal`), so it survives the archive, which drops the
  moves; on a rebuild, a game whose moves are gone keeps its older seal if the new one would say less.
- **After a game:** the route analysis feeds the game to the record (`statOnGame`); the seal then takes the 解 stamp's
  place and the time gets its bar: a tick at the expected time, your normal range (the 10 % and 90 % draws) as a band,
  and the place underneath (the after-game praise uses the same numbers; `expectedAfter`). A tap
  on the seal shows the names and the bands. Focus below its band twice in a row in a session adds one line: time for
  a break (the old concentration line's advice).
- **No explanations on screen:** the numbers, bands and charts are meant to be read without text; what they mean and
  how they are made is here.
- **Before a game:** the expected time from the puzzle's own route (its step codes) with the same model, scaled by the
  median of your time ÷ that estimate over your latest 30 games, because the solver's route sometimes takes a harder
  step than players need (unscaled it ran about 12 % above the after-game expected time). `expectedBefore` gives the
  median, the band and the place; training reads it. Without the model (Sudoku, 4×4, a new player) both before and
  after use the old fixed curve (`curveExpected`: the sum of the techniques' mean times × 0.82, log spread 0.35), so
  every screen has one expected time with one meaning.
- **The statistics:** Overview (the three indices, the Skill chart of the latest 30 days, activity); Skill (the chart of
  all your games by date: a dot per day, per week from 45 days, per month from 11 months, Skill's two parts, the struggle
  curve, "Practise next", the technique list: your usual, how often you get stuck and the time lost, in two groups, the
  easy numbers and the hard steps, the techniques met under 20 times named under it); without a Skill the tab is called
  Techniques and has only these; Focus (the latest 40
  games with their ranges and sessions, what moves your Focus as group medians with ranges: the game's number in the
  session and the board size, but not the time of day (nothing in your games) nor the game's length, which is circular: a
  game is long partly because its easy numbers were slow; the latest dip on the board); Games (the latest games with their seals, week by
  week with the median Performance and Focus, difficulty over time, times by grade and board size, the route); Debug
  (the reference; from your 40th game that fed Skill: Performance − Skill by grade and by size, as played and without interruptions, with the games that
  had one as rings; expected against actual time; where your times fall in your normal, in tenths, which are even when
  the expected range is right; Focus by grade and how often its band holds 100, Skill's two parts over time, the
  model's numbers, and the rating check).
- **One recommendation** (`whatToPractise`): the basics while your fluency on them is under 0.9 (only with a reference of
  the game's own), otherwise "Practise next" (Sudoku too), otherwise the campaign's next step. The home row, the solved page, the statistics, the practice
  chooser and Learn mode all ask it.
- **The modes** read the struggle curve (`smModeAim`, above); Learn takes "Practise next" at the grade where that
  technique is typical. Without a Skill: a distance from your usual grade on the size.
- **Focus only** on 4×4 and in Sudoku: `smFitted` asks whether the reference says what it was fitted on, and Sudoku's is a
  copy of Suguru's until it has exports. A Sudoku therefore shows no Skill and no Performance, but its technique list.
- **Not fed yet:** campaign, training and trial boards (their cue factors are guesses until the training log
  measures them). The campaign judges its boards by the place against `expectedBefore`; the timed trial
  keeps the fixed curve as its limit (the same for everybody, or its level would mean nothing), with its level on the
  grade scale. Training judges each board by whether you found the technique on your own, never by time (train.js;
  until 11 Dec. 2026 the drills and practice games had a Glicko rating on a board ladder, judged against a par).

## Where it stands (17 Dec 2026, the export of 17 Dec)
- Exports (eleven files, 479 games after merging; `conditions.js`): C1 Performance − Skill median −0.12 after the first
  40 games, −0.10 on the 336 games without an interruption. C5: Performance − Skill per grade +0.02 (SE 0.03), Focus
  per grade +4 % (SE 2 %). Skill 6.23 (5.88–6.50) on the merged exports; 6.16 on the export of 17 Dec. (`replay.js`;
  the app shows 6.2, 5.9–6.5). `sim.js`: 34 of 34 pass. Its anchor for a player who spots everything now plays
  puzzles over the whole table for 600 games and asks within 1.25 of the top: 8.24 of 9.25, as the rarest techniques
  have about 15 finds by then. On puzzles to 7.5, as before, it reached 7.53: the hardest what-ifs never came.
- **Each game by the grade of how it was played; Skill on the same grade; credit only after many finds** (17 Dec.,
  after the grade without pencil became the effort itself; measured with the day's first rule for time away). Before, on the same
  code otherwise: C1 −0.13, −0.06 on 295, C5 0.00 a grade (SE 0.04), Skill 7.48; after: −0.16, −0.10 on 295, +0.02 (SE
  0.03). Skill's table on the grade without pencil alone gave 7.57; the credit for the three hardest what-ifs, never
  needed, was 0.74 of it (6.83 without it). Counting a find as meeting a technique too would have kept the what-if
  with singles (3 finds, no board that needed it): 7.27. Then credit by confidence (`K_CONF` 5; 3 gave 6.40, 10 gave
  6.00): 6.16, on the export of 17 Dec.
  The reference's grade terms were fitted on the grade with pencil and are not refitted (no numpy here); since the
  switch the two grades differ only on pairs, triples and the short chains, by at most 0.8.
- **Time away is only a stop of the clock** (route.js `judgeMoves`, 17 Dec.; the user's decision). An easy
  step over 6 × your normal and 60 s was judged away by its time alone, which cannot tell a break from a long search.
  First (the same day) a step that ended beyond a single became a search: 160 had. Then the rest went: 57,
  of which 11 since stops are logged (8 Dec.), all singles of 65 s to 4.5 min. On today's code, the three rules
  (the last build's, the first, now): C1 −0.41, −0.16, −0.13; without an interruption −0.10 on 191, −0.10 on 295,
  −0.11 on 336; the place by tenth, slowest first, 112 46 38 33 26 27 30 20 23 17, then 51 49 34 39 40 32 33 35 32 27,
  now 41 48 28 47 41 32 31 40 29 35 of 372; slower than every draw 55, 14, 11; Skill 6.99 in all three (6.23 since
  Skill's credit takes many finds, above); Focus
  median 101, games under 50 Focus 20, 40, 47 (a break you do not pause for now lowers Focus). A step log kept from
  before marks away by time too; `smSteps` counts its marks only in a game with a stop (`route.pauses`) or a Suppose.
- **Board size** (`sizes.js`, with Skill's credit after many finds): as played 5×5 −0.07 (89 games), 6×6 −0.12 (202),
  7×7 −0.12 (76); without interruptions −0.07, −0.01, −0.06, so 7×7 is 0.04 below the others and the reference needs
  no size term. The steeper trend as played before (−0.11, −0.32, −0.40) was mostly the searches above. 8×8: 4 games,
  −0.69 as played, −0.49 without interruptions, each with one search of 7 to 16 minutes; look again at about 20.
- **The tools analyse as the app does:** the moves went into the analysis with their stops of the clock and Suppose's
  events, judged against your typical times per scope (as the app's `typicalTimes`). Before, `exports.js` had neither, so a search cut by a stop was not judged away there, and a long
  step that needed neighbour elimination never was; it mattered little while the merge took the app's own analysis.

## Earlier (16 Dec 2026, the export of 15 Dec)
- Exports (ten files, 472 games after merging, 405 of them with their steps; `conditions.js`): C1 Performance − Skill
  median −0.27 after the first 40 games, −0.05 on the 215 games without an interruption. C5: Performance − Skill per
  grade −0.08 (SE 0.04), Focus per grade +3 % (SE 2 %). Skill 7.0. (Before the step log, below: −0.25 and 0.00 on 261,
  with the 47 games that have only the per-move summary, and without counting a Suppose as an interruption.)
- **Board size:** as played 5×5 −0.11 (89 games), 6×6 −0.32 (200), 7×7 −0.40 (75); with the away moves at your normal
  pace (the seal's `perfNoAway`) +0.06, +0.01, −0.01, so 7×7 is 0.02 below the others. The trend is the interruptions:
  per hour of play 3.3, 7.3 and 9.5 on the three sizes, and 54 of the 67 games since 9 Dec. had one. So the reference
  has no size term beyond the one it has (settled 16 Dec.). `sizes.js` and the Debug page show both columns; until
  16 Dec. the second counted the away moves as ordinary ones, which still left their time in Performance.
- **Focus by size:** 104, 102, 107 (7×7: 118 over its latest 20 games). Not the easy numbers on autopilot: with 5–8
  open at once a 7×7 easy move takes 1.66 × its reference, with one open 1.60. It is a gain on 7×7: your easy numbers
  there went from about 3.7 × the reference in late November to 2.3–2.7 in December (6×6: 3.0 to 2.9), and the 7×7
  normal is your last 15 games on 7×7, older than on 6×6 (Focus 118 where that normal was a week old or more, 107
  where younger). Tried: your recent form on all sizes plus each size's offset; it moved 7×7's latest 30 games only from
  113 to 110 and widened the spread between games on every size (0.38 to 0.42), so it was not kept.
- The place of each time among the model's draws, without an interruption, is about even across its tenths (25 22 26
  22 17 22 21 21 18 21 of 215 games, slowest first): the expected time's range is right. With one, 62 of 150 sit in the
  slowest tenth.
- **The step log** (16 Dec. 2026, `statmodel.js` `smStepLog`). When the app cleared a game's moves it kept only the
  per-move summary, which knows the technique you used but not what the board needed, so on every rebuild those games
  fed Focus but not Skill, and their seals compared with a Skill they had never fed: in the app your 272 games to
  28 Nov. read Skill 4.6, its start. Now a game keeps its step log when its moves are cleared (per placement what the
  board needed and what you used, help, away, the times, the places, the length, the numbers on the board, the
  technique found directly: about 860 characters a game against 4,250 for the moves), and the statistics read it as
  the moves: on the merged exports, every game's moves turned into its step log gave the same seals (8,324 numbers, no
  difference), and `moves.py` the same rows. A game with neither gets Focus only. An import fills a game's step log
  from the export's moves where the app has neither: your nine older exports give it back to 214 of the 272; 58, all to
  24 Nov., are in no export. The step log keeps the techniques as the route analysis found them when the moves were
  cleared (or in the export, on an import): on the merged exports, the exports' own analysis gives Skill 6.92 against
  6.96 analysed again with today's solver.

## Earlier (9 Dec 2026, the export of 8 Dec)
- Exports (nine files, 405 games after merging): C1 Performance − Skill median −0.23 after the first 40 games (the app's
  own rebuild in a browser: −0.21), −0.01 on the 244 games without an away move (`C1_no_interruption`), −0.06 with the
  "away" moves counted as ordinary ones. Skill is the same either way (6.60): interruptions cost Performance, not Skill
  (decided 9 Dec.; a hard step cut by a stop is left out of Skill since then). The shift from −0.09 comes
  from the away moves (their time is in Performance, not in Skill): 36 of the 62 games since 3 Dec. had one. C5:
  Performance − Skill per grade −0.04 (SE 0.05), Focus per grade 0 % (SE 2 %). By size (`sizes.js`, away moves counted
  as ordinary): 5×5 +0.04, 6×6 −0.03, 7×7 −0.12 (55 games). The merge takes the newest export's analysis for each
  game (the app's, with its typical times and its judgement of each move), so games before 3 Dec. read differently
  from the merge of 3 Dec. in 131 of them.

## Earlier (4 Dec 2026, the reference refitted on the export of 3 Dec)
- Exports (eight files, 337 games after merging; `conditions.js`): C1 Performance − Skill median −0.09 (after the first
  40 games; −0.11 in the first 40); C5 Performance − Skill per grade −0.02 (SE 0.05), Focus per grade 0 % (SE 3 %). By
  size Performance − Skill 5×5 −0.02, 6×6 −0.07, 7×7 −0.19 (−0.08 without the evening of 14 Nov). The refit moved your
  Skill from 6.28 to 6.32 (repertoire 6.48, speed −0.20 → −0.16), Focus over your last 50 games 104 → 103, their
  Performance 6.11 → 6.18. The length term grew (`len` 0.05 → 0.16): longer what-ifs take longer.
- Earlier (28 Nov, 243 games): C1 −0.06, C5 −0.01 and −3 %; 7×7 −0.26 (then mostly the one evening).
- Skill's band in the seals: each new game, and in a rebuild the last game of each day in the latest 60 days
  (`SM.BAND_DAYS`) and of each week before that (14 Dec.; from 6 Dec. every fifth of the latest 80 games), so the Skill
  chart can draw a ribbon along the dates. Measured 6 Dec.: Your 337 games rebuild in about 0.25 s with them, 0.1 s
  without, 3.2 s with a band on every game (node on a laptop; a phone is about 4 times slower).
- The review's checks on the exports (before the games were analysed again): seals identical whether or not the stored moves were marked (0 of 243 differ);
  a new player's first session (your games replayed as one) reads Focus median 97; your games in 12 shuffled orders
  end at Skill 6.28 ± 0.07 (your real order 6.26), change by a median 0.09 over 50 games (90 %: 0.28).
- `sim.js` (about 10 minutes): 34/34 (4 Dec., after the refit; again 14 Dec., on the profile with
  the what-ifs' price per step). Its players' hard techniques and their
  spotting by family come from the technique table: before, a list written before the mixed triple left it out, so a
  player who spots everything never found one (the repertoire check caught it). The board-size check is on the mean of
  three seeds, as one seed wanders ±0.2 grade. Measured, not limits: a TV habit in a third of the games costs Skill
  0.18 grade; a busy room 0.20, steady over time; a player who doesn't change wanders by 0.08 to 0.13 grade (sd of 100-game
  means); hard steps growing more steeply with the board than the reference (+0.3 in the exponent) put 5×5 between 0.06
  and 0.27 grade above 7×7 (one seed each run, so within that wander).
- `realpath.js` (about 25 minutes; `POOL_CACHE` keeps the 252 generated puzzles): 16/16 (4 Dec.). In a busy room
  (interruptions in 40 % of the games) 10 % faster hard steps show 1.06 of the quiet room's gain, summed over three
  seeds. One run's ratio of two gains of about 0.15 grade swings by ±0.2 (0.86, 1.05 and 1.22 on single seeds and
  pools), so the 0.70 of 28 Nov. was one such run, not a fault of the reading: the busy-room check now sums three seeds.
  (Its last check had also stopped running when the seals stopped keeping Skill's band; it now takes the band from the
  record after 10 games.)
- In the app (headless Chrome, your merged history): the first reading of 243 games takes 5 to 9 s (after a build that
  changes the grading, 11 s: 4 s to regrade them first, as the statistics wait for that); a solved game gets
  its seal and is kept in the stored record, which a reload reads back without rebuilding.
- What the checks can't test: the simulated players' times follow the reference's grade and size terms, so C5 is
  tested for real only on exports (`conditions.js`), and C4 is a convention (the arithmetic is checked, the number is
  measured). The finds' shape (one in ten a quick spot; spread 1.26) is taken from your exports.
- The random numbers: `mulberry32` with a scrambled seed, and separate streams for the puzzle, the player and the room.
  The first harness used a linear congruential generator with consecutive seeds, which made the games nearly alike;
  conclusions drawn with it (a lower quantile for the busy room, the triples' spotting failing) did not hold.

## Limits (accepted)
- **Attention is relative to your usual:** Skill is your level at your usual attention, and a change in how
  often you are tired or distracted shifts it by its share: the indices follow your habits. Tired, TV and an
  interruption all lower Focus and can't be told apart.
- **The normal's memory is the boundary:** a change in your basics pace about as fast as that memory (a beginner
  improving quickly, a new habit, a new phone or way of entering numbers) reads as Focus for a while, in either
  direction, and a new habit becomes your normal within about 15 games on that size.
- **Ordinary luck is in every game's Focus:** on your games the 90 % band is about ×2 wide (for example 70 to 140),
  because your own spread and the normal's uncertainty are both in it. A reading inside its band says little; one
  outside it is attention.
- **Hard steps count as they were played:** in a busy room about 40 % of them contain an interruption, so Skill reads
  a steady amount lower than your undisturbed level, and Performance carries
  the interruption. A miss caused by tiredness counts as a miss. (If that ever matters, the app could record where
  play resumes after the clock stopped, and treat that move as a fresh look at the board.)
- **Hard techniques are rare in games:** spotting for chains and what-ifs rests on the family for a long time, and
  until the campaign and training feed the record (not yet: their cue factors are unmeasured), so does their speed.
- A move where the route analysis misreads which technique was needed (you used a harder one, or guessed) is credited
  to the wrong technique.
- **Board size:** speed is measured against a frozen size factor. A player whose times grow with board size
  differently from it has a Skill that depends a little on which sizes they play (`sim.js` measures it: +0.3 in the
  size exponent puts 5×5 about 0.06 to 0.27 grade above 7×7).
- Skill doesn't fade over a long break: it shows your level before the break until new attempts replace the old.

## To be set from data (tuning)
`expert`, `FLUENT`, the starts and weights (`START_*`, `K_*`), `N_NORMAL`, `W_WRONG`, `WIN_FIND`,
`MISS_SEARCH`: from later exports, especially ones made after hints became events in the moves. Sudoku: its own
reference from Sudoku exports.
