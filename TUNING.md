# Tuning

Built, but the numbers are guesses or rest on little data. Each item says what number is uncertain, what it rests on
today and what would settle it. Brought up to date with every new export (CLAUDE.md); open work that is not about
numbers is in [TODO.md](TODO.md).

## What tuning still needs (exports to 17 Dec.: 11 files, 479 games)
Counted by `node tools/stats/needs.js` on every Suguru export. No Sudoku export has been sent yet; Sudoku's numbers
wait for one (in the Sudoku app: Settings → Data → Export statistics).

| Item | Needs | Has | How it comes |
|---|---|---|---|
| Price per link | about 150 single-number what-ifs and 150 single-number chains found directly | 139 and 104 (bivalue chain 21, mixed chain 5, what-if with singles 37, both ways and what-if with techniques 0) | hard puzzles (Expert and up) |
| Mixed pair and mixed triple price | about 30 finds of each | 13 and 11 | their training boards (since 11 Dec.); the campaign |
| Campaign rating numbers | about 20 campaign boards | 10 | the campaign |
| Timed trial limit per size | about 10 trials on each size | 20 boards, all 6×6 | since 9 Dec. larger boards come with the level: 7×7 from level 5, 8×8 from 7 (your hardcore level is 4.5) |
| Hint constants (statistics) | about 30 games with a hint since 27 Nov. | 20 | comes by itself |
| Modes: a step rule that follows difficulty | games from other levels | your games only (Skill 6.0) | other players' exports |
| Skill's struggle threshold: a sanity check | the level at or up to a grade above the grades you choose (14 days) | level 6.0, you choose 5.7 (36 games): holds | comes by itself |
| When a game is improvised | games from somebody who guesses | none (simulated ones only) | another player's export |
| The character sheet's two waiting rows | a few other players' games | yours only | other players' exports |
| Your normal in the first games: the spread | the first 16 games of several players | your record, started at many places | other players' exports |
| Suppose's price in the grade | about 30 games played with Suppose | 5 | play with Suppose on hard puzzles |
| What the pencil saves in the grade | about 30 clean games played with pencil, a third of them chains or what-ifs | 1 since 20 Nov. | play with pencil on hard puzzles |

Not data, a decision: whether Sudoku 9×9 trials need a shorter format.

## With every export
- **Analyse it for improvements,** with the screenshots: the games, the moves, the practice and training logs. Where
  the app misjudges, explains poorly or wastes time.
- **The grading data is one player's.** Use it to check the grade against your times, and keep in mind that it may not
  hold for others.
- **The conditions** (`node tools/stats/conditions.js`; the latest numbers are in tools/stats/README.md, "Where it
  stands"): Performance centres on Skill in games without an interruption (C1), no trend with the grade or the board
  size (C5). The export of 3 Dec.: C1 −0.09, no trend with the grade (−0.02 ± 0.05 a grade) or in Focus. The export of
  8 Dec.: C1 −0.01 on the 244 games without an interruption (−0.23 over all, see "Interruptions" below). The export
  of 15 Dec.: C1 −0.05 on the 215 games without one (−0.27 over all); per grade −0.08 ± 0.04 in Performance, +3 % ± 2 %
  in Focus. Since 16 Dec. only games whose steps are known get a Performance (the 47 with only the per-move summary no
  longer do), and "without one" counts a Suppose too, as the Debug page does; before that it read 0.00 on 261. The
  export of 17 Dec., with a long search no longer taken for time away (see "Interruptions" below): C1 −0.06 on the 295
  games without one (−0.13 over all; before the change −0.05 on 217 and −0.29); per grade −0.03 ± 0.04 in Performance
  (before −0.09 ± 0.04), +2 % ± 2 % in Focus. Board size as played 5×5 −0.10, 6×6 −0.11, 7×7 −0.16 (76 games), without
  interruptions −0.06, +0.02, −0.02, so still no size term. The first 4 games on 8×8 read −1.04 as played and −0.70
  without interruptions: each had one search of 7 to 16 minutes; too few to tell the size from your first games on it.

## The grade

### Price per link by method
- The weights have a price per link for each method (`link` in weights.json): 0.1 for the what-ifs since 14 Dec., by your
  judgement (long what-ifs should be clearly harder), and 0 for the chains, because the times do not support one. Of the
  six games with a what-if of six steps or more, two had hints and none has its moves stored, so nothing is known yet
  about the long ones. The export of 3 Dec.: 46 single-number what-ifs found directly take longer as they get longer (0.73 ±
  0.38 per log(1 + length), two standard errors: suggestive); 62 single-number chains show nothing (−0.13 ± 0.54); the
  other chains and what-ifs have under 20 each. Look again at about 150 of each, especially short what-ifs against
  long chains (the route summary stores each move's length).

### The mixed pair and mixed triple: price
- The mixed pair's recognition in the grade (2.6, between the pair 2.2 and the triple 3.0) is a guess. The fit could
  not tell 2.2 from 3.4, because the cheapest way seldom needs it. Set it from its training and campaign finds once
  they have times.
- The same for the mixed triple (28 Nov.): recognition 3.4, rung 4.5, and its reference time extrapolated from the
  triples. Six uses in 253 test puzzles, so only its training boards will give it times.
- About 30 finds of each are needed (see the table).

### The nook's price
- The nook's price in the grade is 0.6 today, as neighbour elimination's: your game times could not tell 0.6 from 2.2.
  The nook's training (Practice, since 14 Dec. 2026; `nook` in the training log) logs finds that can give it times, even though training is not
  judged by them.

### What the pencil saves in the grade
- The grade is the aid model `price` (grade.js; 17 Dec.): without pencil the effort itself, with pencil a saving per
  technique (`aidPrice.diff` in weights.json): pairs 0.5, triples 0.6, the short chains 0.8, nothing from the longer
  chains up. Those numbers are a guess, set so the grade with pencil stayed where the pencil terms had it; on the longer
  chains and what-ifs that leaves no saving, because those were fitted on early games played with pencil (decided
  17 Dec.: keep that level, not today's difference of 1.3 to 3.2, until games show it; 0 is the floor, as the pencil
  cannot make a step harder).
- Fit them with `node tools/grade/fitprice.js` once there are about 30 clean games with pencil (it fits the prices
  without pencil today; the pencil's saving needs the same fit on the games with pencil, against the same puzzles'
  grade without).
- Games with Autopencil (since 17 Dec.) count among them, as it is the pencil in use. With enough of them, the same fit
  on them alone shows whether Autopencil saves more than the pencil by hand (it keeps the marks itself).

### Suppose's price in the grade
- A game played with Suppose counts by its own grade (grade.js `SUP_SHARE`): each chain or what-if step moves halfway
  from its effort towards the same step's effort priced as the technique a rung lower (never up), and since 14 Dec.
  without the what-ifs' price per step. Halfway is a guess. On a what-if of 17 steps or more that is now about 1.1 off
  (10.0 to 8.9); before, Suppose took only 0.1 off the longest.
- The ladder is not in price order everywhere: a single-number chain is cheaper than the mixed triple (Sudoku: the
  triple) below it, and the what-if with techniques cheaper than both ways, so Suppose takes nothing off those (for the what-if
  only half of its price per step). Of
  your last 60 puzzles whose hardest step is a chain or a what-if, 57 have a single-number chain, so Suppose leaves
  their grade as it is (the one bivalue chain puzzle drops 0.6, the one mixed chain 0.1). Decide with the first 30
  games played with Suppose whether "a rung lower" should mean the next cheaper technique by price, and set the share
  from their times.

### Grading on 4×4
- The grade does not rank your 4×4 times (correlation 0.01 over 11 games, grades 4.2–5.7, about a minute each). Find
  out what it gets wrong there, or whether 4×4 needs its own weights.

### The order within a band
- The check against HoDoKu (27 Nov.) and the app disagree on the order of techniques within a band. Compare that order
  against times, not against HoDoKu: only times can say which is better.

### Grading experiments
Ideas from how others grade, run on the exports.
- **First use dearer** (sudokuoftheday: X-Wing 2800 the first time, 1600 after) **and candidate density** (SudokuWiki's
  2025 system): **run on 9 Dec., nothing changed.** On the 405 games (8,052 clean moves: found as the board needed or
  harder, no hint, interruption or error on the board), against the statistics' reference for each step:
  - **Density** (log mean candidates per empty cell, with how full the board is held fixed): singles take longer on a
    crowded board (one standard deviation more candidates: time × 1.17; 7,298 moves, 8 standard errors); neighbour
    elimination shows nothing clear (531); hard steps × 1.21 but only 2 standard errors (223).
  - **First use:** a later find of the same hard technique in a game takes about 0.6 × the time of the first (223
    finds, 3 standard errors; pairs alone 0.67, paired in 27 games 0.45); neighbour elimination shows none. Part of it
    may be the same pattern used again, which the moves cannot tell from a new one.
  - **But neither makes the expectations fit your times better:** on held-out games the step times are predicted 1 %
    (density) and 3 % (first use, hard steps) better, the expected time of a whole game 0.6 % better with density and
    worse with first use added. Regraded with them, the grade follows your clean times no better: r(grade, log time)
    0.479 today, 0.495 with density, 0.473 with first use (6×6 alone: 0.715, 0.711, 0.702), while random changes of
    ±0.2 beat today's r in 83 of 200 tries. Density would move 279 of 405 grades and 80 bands for that.
  - **Look again** with other players' exports, or once hard steps are many more (the hard-step slope is the one that
    would move the grade).
- **The fit per method:** `features.js` should report how well each method's price fits the times, so a variant can be
  priced on its own and the grade tried at a finer or coarser granularity. The moves store the technique, not the
  variant, so each find's method must be worked out again first.
- **Time per technique instead of rungs:** the time curve puts each technique on a rung (the table's `rung`) and fits
  time against it. A measured time per technique would drop the made-up rungs, once there are enough moves of each
  (9 Dec.: about 30 clean finds or more for neighbour elimination, pairs, triples, the single-number chain and the
  single-number what-if; 0 to 7 for the other seven).

## The statistics

### Interruptions: a break you stop the clock for costs nothing; one you do not counts as play (decided 17 Dec.)
- **Since Skill counts struggles** (17 Dec.), a break without stopping the clock during a hard step makes that step
  long: if it passes 3 × your usual, the game is a struggle and weighs against Skill. Before (9 Dec.), such a step was
  left out of Skill and could cost only Performance and Focus. Stopping the clock (pause, app switch, screen off) still
  costs nothing. Whether unpaused breaks are common enough to matter shows in the seal sheet's struggle line ("pairs
  took 14:20") and in `reqs.js`; nothing to tune until they do.
- **What the export of 8 Dec. shows:** after the first 40 games, Performance − Skill is −0.23 (the app's own rebuild:
  −0.21), against −0.09 on 3 Dec. All of it comes from the moves judged "away" (an easy step over 60 s and 6 × your
  normal, or since 7 Dec. a search cut by a stop of the clock of 5 s or more): their time is in Performance but not in
  Skill. With them counted as ordinary moves the median is −0.06. Since 3 Dec. 36 of your 62 games had one (before: 64
  of 236), and those 62 games sit 0.58 below Skill (0.17 below with the away moves counted as ordinary).
- **Since the clock logs its stops** (12 games, 7–8 Dec.): 18 away moves, 11 of them cut by a logged stop (stops of
  6 s to 2 h 16 min), 7 without one (83 s to 460 s on an easy step: a break with the app open, or a long search).
- **Checked on the 405 games:** Skill is 6.60 whether the away moves are left out or counted as ordinary ones (the easy
  steps reach Skill through a median). A hard step cut by a logged stop is left out of Skill since 9 Dec. (12 by the
  export of 15 Dec., 11 of 93 hard steps since 9 Dec., all found without help; counted, Skill would read 0.02
  higher). `conditions.js` tells C1 on the games without an away move: −0.01 (244 games; −0.75 in the 100 with one).
- **Since 9 Dec. most games have one** (export of 15 Dec.): 54 of your 67 new games had an away move (before, about 4 in
  10), 103 in all, a median 101 s each, 39 of them cut by a logged stop. They are the whole of the board-size trend in
  Performance − Skill (5×5 −0.11, 6×6 −0.32, 7×7 −0.40 as played; +0.06, +0.01, −0.01 with the away moves at your
  normal pace, 75 games on 7×7): longer games hold more of them (per hour of play 3.3, 7.3 and 9.5). So the reference
  needs no size term (settled 16 Dec.; the rule was 7×7 more than 0.15 below the others with about 60 games).
- **Time away is only a stop of the clock** (decided 17 Dec.): a break with the app open counts as play, on an easy
  step as on a hard one; you mark a break by stopping the clock. Before, an easy step over 6 × your normal and 60 s was
  away by its time alone, which cannot tell a break from a long search: 160 of those had ended beyond a single, and of
  the other 57, 11 came since stops are logged (8 Dec.), all singles of 65 s to 4.5 min. On today's code, from the last
  build's rule to now: Performance − Skill over all games −0.41 → −0.13 (−0.10 → −0.11 without an interruption);
  games in the slowest tenth of their expected range 112 → 41 of 372 (place by tenth, slowest first, now 41 48 28 47
  41 32 31 40 29 35), slower than every draw 55 → 11; games with an interruption 181 → 36; Skill 6.99 throughout (6.2 since Skill's credit takes many finds, 17 Dec.);
  games under 50 Focus 20 → 47. Left: 55 away steps, all cut by a logged stop.
- **The thresholds are guesses:** a stop is logged from 2 s and cuts a search from 5 s (`PAUSE_MIN`, `MJ.PZ_CUT`).
- **Focus** leaves the away moves out today, as Skill does; it may count them, but nothing asks for that yet.

### Skill's struggle model: its conventions (since 17 Dec.)
- **Set by judgement, not from data** (tools/stats/README.md): a struggle is help or a hard step over `LONG` = 3 × your
  usual; your usual and the curve from your `TOP` = 100 hardest games; the level where 1 game in 4 has one (`Q`); a
  game counts half after 30 days (`HALF`, for speed too); Relax where 1 game in 10 has a struggle, Challenge where 1 in
  3 has (`SK.MODES`). `LONG` sets the level most: on the exports of 17 Dec. 4.4 at 2 ×, 6.3 at 3 ×, 7.1 at 4 ×.
- **How sharp that line is** (`EDGE` = 6, 22 Dec.) is set by judgement and matters little: on your record the level is 5.93
  at 4, 6.03 at 6 and 6.11 at 12, and its largest move 0.15 or 0.16 at all of them. Nothing to settle unless the level
  starts to jump again.
- **The curve's width** (`WIDTH` = 2.7 grades from 1 in 4 to 3 in 4, 18 Dec.) is fitted on your record (all 240
  games, the middle and the width together: 2.71) and then fixed: 100 games do not hold a width of their own (it
  wandered from 1.5 to 2.7 between your 160th and 240th game). It sets the modes' distances (Relax 1.35 under the
  level, Challenge 0.50 over it) and the estimate above your games. Refit it when the record has doubled, and from
  other players' exports to see whether it is a player's or the grade scale's.
- **The typical player the curve starts from** (`START`: comfortable up to grade 3.5, counting as 3 games, 22 Dec.) is a
  guess: 3.5 is the grade the app starts new players at, and 3 keeps one game from moving a new Skill by more than half
  a grade (0.45 at most in your first 60 games; 0.95 without). It costs a strong newcomer time: with a true level of 9,
  Skill is 2.6 under after 40 games, 1.9 without. First games from other players' exports would set both.
  Simulated newcomers (about 45 of each kind, 22 Dec.), how often Skill's range holds where they settle (it says 9 in 10),
  and how far Skill is off (root mean square), after 10 games:

  | Hard steps take, settles at | No typical player | 3 games at 3.5 (now) | 1 game at 3.5 | 3 games at 4.5 |
  |---|---|---|---|---|
  | ×1, 6.9 | 80 %, 1.4 | 59 %, 1.7 | 72 %, 1.6 | 62 %, 1.5 |
  | ×2, 5.9 | 93 %, 1.1 | 76 %, 1.3 | 93 %, 1.2 | 86 %, 1.1 |
  | ×4, 4.8 | 98 %, 0.9 | 93 %, 0.9 | 98 %, 0.9 | 95 %, 0.8 |
  | Largest move of your Skill in 60 games | 0.95 | 0.45 | 0.68 | 0.45 |

  The simulated players take their times from your record, so they say how the start works, not where newcomers are.
  Kept at 3.5 (the user's choice, 22 Dec.), with 4.5 the better one on these players; other players' first games would
  say whether to move it.
- **Your hardest `TOP` = 100** (the games your usual and the curve read; what you can do, not what you play), measured
  on your record (18 Dec., `reqs.js`): 50 and 75 are too few (30 games at the level as played move the level −0.32 and
  +0.34, one game up to 0.46 and 0.33); 150 and 200 reach down to where Relax plays (your 150th hardest is at grade 5.4,
  your 200th at 5.0, Relax at 5.19: 120 days of Relax end −0.11 and −0.29, and 300 easy games lift the level +0.36 at
  200). The level is the same from 100 to 200 (6.53 to 6.54). The rule behind it: your `TOP`-th hardest game must stay
  above Relax's games, and the set must hold enough struggles (25 of 100). As the record grows the edge rises (more
  games near the level), so check again when it has doubled.
- **A sanity check, not a fit:** the level should sit at or a little above the grades you choose yourself (games
  without a mode, not the daily, over the last 14 days; `needs.js`). On the exports of 17 Dec.: the level 6.6, your
  choice 5.7 over 36 games. A level below your choice says `LONG` is too short; one far above, too long. (Checking
  `LONG` against the struggles in Relax and Challenge games was circular: the curve is made from the same definition,
  so it fits itself for any `LONG`.)
- **From grade 7 up** you have 6 games (the level's band 5.96 to 7.12): games there narrow it.
- **The modes' shares** (1 in 10 for flow, 1 in 3 for a stretch) are the user's choice of 17 Dec.: on your record
  Relax 5.19 and Challenge 7.04. Whether Relax feels like flow and Challenge like a stretch is for you to say after a
  few weeks of each.

### When a game is improvised (`SM.IMPROVISED`, since 22 Dec.)
- At least 5 cells had a wrong number, and most of them (over half) got a wrong one again. "Most" is what the rule means, not a
  number set from data; the 5 matters little (from 1 to 6 nearly the same games are caught). Of your 432 games with moves, 33 have
  5 such cells, and at most half got a wrong one again. Three kinds of simulated guessers over the same puzzles: 72, 74 and 55 %
  of their games with a wrong number are caught.
- No real player who improvises has been seen. An export from one would say whether "most" is right for people. Guest mode keeps
  no games, so it takes a phone of their own.

### The character sheet: two rows that wait for other players
- **Tide or stream** (long thoughts and then a run, or a steady flow): the puzzle explains 41 % of it, so it takes what is usual
  for a puzzle. On your record two thirds of the time goes on the slowest tenth of the numbers.
- **Step by step or ahead** (numbers found after others in your head): 5 in 100 on your record; nothing says yet what is much.
- Both need a few other players' exports.

### Your normal in the first games: how wide a typical player's spread is
- Measured on your record as if a new player started at many places in it (games without hints; the starts overlap). The
  share of games inside a span that says 80 %, with three typical games added to your own:

  | Games | Now | Spread ±0.35 | Spread ±0.7 |
  |---|---|---|---|
  | 4–6 | 63 % | 65 % | 78 % |
  | 7–10 | 71 % | 69 % | 81 % |
  | 11–16 | 73 % | 72 % | 78 % |

- ±0.7 (in log time: half to double) fits, on one experienced player. A real beginner's first games would settle it.

### Easy games read quicker against the reference
- Your hard finds in games of grade 4 read about 0.25 grade quicker against the reference than those in grades 5 and
  6 (exports of 17 Dec.: 1.21 grades over the reference's typical find, against 1.48 and 1.45), so easy games lift speed
  a little (`reqs.js`: 100 easy games +0.05). Refitting the reference's grade terms on all 479 games (17 Dec.,
  `fit_reference.py`; `gradeHard` −0.0008 → −0.0342, `gradeBasic` 0.0236 → −0.0065) widened the gap to 0.40 (1.27
  against 1.65 and 1.72) and moved speed from −0.01 to −0.21, so it was not applied: the cause is not the grade term.
  What would settle it: the same comparison on other players' exports, or a term that explains it (where in the game
  the hard step comes, the board's fill).

### Hint constants
- `MISS_SEARCH`, `W_WRONG` and the like (the README's "To be set from data"), from exports made after hints became
  events in the moves (27 Nov.): about 30 games with a hint are needed (see the table).

### Comparing games with the same aid
- Skill mixes the aids today (each game counted by its aid's grade: colours and none, pencil, Suppose). Whether it
  should not waits for games played with colours and Suppose; the charts already draw each game's aid and can filter
  by it.

### The cue factors
- How much faster a find is when you know which technique to look for (not in the code until it is measured), from the training log: the time to the
  find on a training board (`used`; since 11 Dec. 2026, for every technique from pairs up) against game finds of the same
  technique. Only the boards where you find it all count: `st` is a number there, `follow` or `choose` in the first two
  parts of the what-ifs, the chains and both ways (14 Dec. 2026). Needed before campaign and training boards can feed Skill (TODO.md).

### Sudoku's own reference
- Fit it on Sudoku exports; until then Sudoku shows Focus only.

## The modes, the campaign and the timed trial

### The modes: a step rule that follows difficulty
- **Today** (3 Dec.) the modes are fixed distances from Skill (Relax −1, Challenge +0.5, Learn the band + 0.3), after the
  export of 3 Dec. showed that step rules cannot settle: your pace against your normal does not depend on the grade (a
  pace rule only climbs: your 44 Relax games would have taken it from −1 to 0), and a stall at 2.5 × your normal and
  30 s happens in 40 % of your games even 2+ grades below Skill (the old rule sank to −1.9).
- **What does follow difficulty** (your games, by grade − Skill): a game's three slowest searches against what the
  board expects for those steps (the reference time): 10× at 2+ below, 11× at 2 to 1.25 below, 13× at 1.25 to 0.5
  below, 18× near Skill, 27× above (×1.15 a grade, correlation 0.31; the middle half 10–19× in one bin, so a step rule
  would need small steps and follow about ten games). Against your normal per technique it does not (always about 6×);
  in seconds it does strongly (17 s to 87 s) but only fits one range of grades. A softer stall (4 × your normal and
  60 s) also rises (11 % to 43 % of games), mostly through the 60 s.
- **To do when there is more data** (games from other levels, other players): check that the board-relative signal
  holds away from your level, then decide whether the modes get their progression back.

### Campaign: the rating, the bar and practice
- The rating's numbers (campaign.js): the start (1500 ± 350, or 1600 ± 250 after 3 solved games that need the
  technique), the pass mark (rating − uncertainty 1450), the score (since 14 Dec.: 1 anywhere within your
  normal's range, falling to 0 at twice its slow end, `CAMP_SLOW`, where you also practise first), and the uncertainty
  growing 30 a day without a board. Today: nothing known, two boards within your normal pass; known, one; a slow board
  and a give-up need about four good boards after. About 9 boards in 10 should now count in full when you play as
  usual: see whether a step still says something, or passes too easily. Your campaign log has 10 boards (to 3 Dec.); about 20 are needed.
- The practice towards a new try (since 9 Dec.): a puzzle that needs the technique counts up to a third, by its
  Performance against your Skill (all of it at your Skill or above, nothing a grade or more below: `CAMP_PERF_SPAN`);
  a training board found on your own a fifth (the drills' practice board, a fifteenth, went on 11 Dec.). Both are first guesses; see how many puzzles and
  boards a new try takes once a few have been opened.

### Training: the steps
- Training (11 Dec.) moves you a step up after 4 found on your own of the last 5 at a step, and back after 2 in a row
  not found (`TRAIN_UP`, `TRAIN_DOWN` in train.js). The steps' boards (`trainSteps` in each game.js: the size and the
  share of cells still empty) are guesses too. Measured so far only how they are found: the technique tends to turn up
  mid-puzzle whatever range is asked for (at step 1 in Suguru, 0.28 to 0.47 empty for a range of 0.2 to 0.45; in Sudoku
  0.31 to 0.58), and both ways only on 8×8. See after a few weeks of sets whether the steps feel like a ladder: how
  many sets a step takes, and whether a step down is common.

### Timed trial: limit and rating
- **The limit stays the fixed curve,** the same for everybody (decided 2 Dec.; measured on 14 6×6 boards): the model's
  typical player is 0.4 to 0.8 of the fixed curve, falling with the grade, and an empty record reads 1.0× at grade 3
  but 1.5 to 2.7× at grades 4 to 6; Sudoku's reference is not fitted. A limit from your own normal would make the trial
  level mean nothing (the same place is reachable on any board). Revisit if the trial should become personal, and then
  say what its level means.
- `TRIAL_SLACK` 1.0: whether it is fair on each size and in Sudoku. Your 24 trials (to 3 Dec.) were all on 6×6 (13 in
  time, 6 out of time, 5 wrong); since 9 Dec. levels 5 and 7 bring 7×7 and 8×8, so fairness per size can be judged as
  those boards come.
- **Where each size starts** (9 Dec.: 6×6 below level 5, 7×7 from 5, 8×8 from 7; `GAME.trialSizes`) is a first
  choice.
- The rating's numbers (trial.js): 200 points per grade, the start (grade 3.0 ± 250 points; it could start from your
  Skill), the floor for the uncertainty (70, so the level keeps moving), the board's own uncertainty (100), and 30 a
  day after a break. Today the first board in time moves you about 0.6 grade; after about 20 boards a board moves you
  less than 0.1. Since 9 Dec. a wrong number in hardcore counts as a loss.
- **Grading errors go straight into the ratings:** with one player, results never correct the grades, so a grading
  error goes into the campaign's and the timed trial's ratings. The trial allows half a grade for it (`TRIAL_OPP`).
