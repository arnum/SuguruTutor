# Tuning

Built, but the numbers are guesses or rest on little data. Each item says what number is uncertain, what it rests on
today and what would settle it. Brought up to date with every new export (CLAUDE.md); open work that is not about
numbers is in [TODO.md](TODO.md).

## What tuning still needs (exports to 8 Dec.: 9 files, 405 games)
Counted by `node tools/stats/needs.js` on every Suguru export. No Sudoku export has been sent yet; Sudoku's numbers
wait for one (in the Sudoku app: Settings → Data → Export statistics).

| Item | Needs | Has | How it comes |
|---|---|---|---|
| Price per link | about 150 single-number what-ifs and 150 single-number chains found directly | 99 and 82 (bivalue chain 7, mixed chain 4, what-if with singles 10, both ways and what-if with techniques 0) | hard puzzles (Expert and up) |
| Mixed pair and mixed triple price | about 30 finds of each | 13 and 6 | their training boards (since 11 Dec.); the campaign |
| Campaign rating numbers | about 20 campaign boards | 10 | the campaign |
| Timed trial limit per size | about 10 trials on each size | 20 boards, all 6×6 | since 9 Dec. larger boards come with the level: 7×7 from level 5, 8×8 from 7 (your hardcore level is 4.5) |
| Steadiness bars | about 437 games, and other players' exports | 405; no technique called either way (pairs 0.94, triples 0.85, single-number chain 0.84) | play; other players |
| Board size | about 60 games on 7×7 | 55 (with away moves counted as ordinary: 7×7 0.10 below 5×5 and 6×6) | 7×7 games on several days |
| Hint constants (statistics) | about 30 games with a hint since 27 Nov. | 13 | comes by itself |
| Modes: a step rule that follows difficulty | games from other levels | your games only (Skill 6.6) | other players' exports |
| Suppose's price in the grade | about 30 games played with Suppose | 1 | play with Suppose on hard puzzles |
| The solved page's bar | about 50 games since 7 Dec. | 12; it spoke in 5 (aim: 1 in 5 or fewer) | comes by itself |

Not data, a decision: whether Sudoku 9×9 trials need a shorter format.

## With every export
- **Analyse it for improvements,** with the screenshots: the games, the moves, the practice and training logs. Where
  the app misjudges, explains poorly or wastes time.
- **The grading data is one player's.** Use it to check the grade against your times, and keep in mind that it may not
  hold for others.
- **The conditions** (`node tools/stats/conditions.js`; the latest numbers are in tools/stats/README.md, "Where it
  stands"): Performance centres on Skill in games without an interruption (C1), no trend with the grade or the board
  size (C5). The export of 3 Dec.: C1 −0.09, no trend with the grade (−0.02 ± 0.05 a grade) or in Focus. The export of
  8 Dec.: C1 −0.01 on the 244 games without an interruption (−0.23 over all, see "Interruptions" below).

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

### Statistics: board size
- **One Skill for 5×5 to 7×7, with the board size in each move's reference** (4×4 is apart because it cannot show Skill:
  too few moves, hardly any hard techniques). Asked 6 Dec.: would statistics per size be fairer? Not on the data so
  far (export of 3 Dec., after the first 40 games):
  - Performance − Skill: 5×5 −0.05 (mean −0.04 ± 0.09, 91 games), 6×6 −0.09 (−0.17 ± 0.07, 152), 7×7 −0.15 (−0.38 ±
    0.13, 38; −0.08 without the evening of 14 Nov., when 22 of them were played). 7×7 also had easier puzzles
    (median 3.9 against 4.5 on 5×5).
  - Easy moves against the reference: 1.81, 1.83, 1.84 (the size term works there). Hard finds: 2.38, 2.91, 1.90 (no
    order by size; few finds on 7×7).
  - Focus: 106, 101, 96. The one steady pattern: a larger board taking more attention, or a habit (7×7 late in a
    session); not yet told apart.
- **Splitting would cost more than it gains:** each size gets a third of the games, so wider bands and a slower Skill
  (7×7 had 38 games). A size difference belongs in the reference (one term for how hard steps grow with the board;
  `sim.js` shows +0.3 in that exponent puts 5×5 0.06–0.33 above 7×7), so every game still counts towards one Skill.
- **At each new export:** check Performance − Skill and Focus by size (`node tools/stats/sizes.js` on all exports). Add
  a size term to the reference if 7×7 stays more than 0.15 below the others with about 60 games or more on it; look at
  Focus by size against the place in the session and the time of day.
- **The export of 8 Dec.** (after the first 40 games; Performance − Skill as the app has it, then with the away moves
  counted as ordinary ones, see "Interruptions"): 5×5 −0.05 / +0.04 (104 games), 6×6 −0.26 / −0.03 (184), 7×7 −0.40 /
  −0.12 (55). So 7×7 is 0.10 below the others, inside the 0.15, with 55 games. Focus 105, 104, 104. 7×7 games had an
  away move more often (30 of 55, against 52 of 184 on 6×6 and 18 of 104 on 5×5): longer games, more interruptions.

### Interruptions: they may cost Performance and Focus, never Skill (decided 9 Dec.)
- **What the export of 8 Dec. shows:** after the first 40 games, Performance − Skill is −0.23 (the app's own rebuild:
  −0.21), against −0.09 on 3 Dec. All of it comes from the moves judged "away" (an easy step over 60 s and 6 × your
  normal, or since 7 Dec. a search cut by a stop of the clock of 5 s or more): their time is in Performance but not in
  Skill. With them counted as ordinary moves the median is −0.06. Since 3 Dec. 36 of your 62 games had one (before: 64
  of 236), and those 62 games sit 0.58 below Skill (0.17 below with the away moves counted as ordinary).
- **Since the clock logs its stops** (12 games, 7–8 Dec.): 18 away moves, 11 of them cut by a logged stop (stops of
  6 s to 2 h 16 min), 7 without one (83 s to 460 s on an easy step: a break with the app open, or a long search).
- **Checked on the 405 games:** Skill is 6.60 whether the away moves are left out or counted as ordinary ones (the easy
  steps reach Skill through a median). A hard step cut by a logged stop is left out of Skill since 9 Dec. (7 so far,
  +0.02). `conditions.js` tells C1 on the games without an away move: −0.01 (244 games; −0.75 in the 100 with one).
- **A break on a hard step with the app open is not seen** (the away rule is for easy steps only, as hard steps take
  long anyway). 13 hard steps took over 10 minutes without a stop; if they were all breaks, Skill would be 0.09 higher
  (6.69). Later exports can show how many long hard steps follow a logged stop.
- **The thresholds are guesses:** a stop is logged from 2 s and cuts a search from 5 s (`PAUSE_MIN`, `MJ.PZ_CUT`); an
  easy step is away from 6 × your normal and 60 s.
- **Focus** leaves the away moves out today, as Skill does; it may count them, but nothing asks for that yet.

### Steadiness per technique
- The bars (`SM.STEADY`: 20 finds, steady up to 0.78, hit-or-miss from 1.65) come from the simulated players, which
  keep an ordinary player from being called either more than one time in ten. On your 405 games (export of 8 Dec.)
  nothing is said: pairs 0.94, triples 0.85, single-number chain 0.84 are all in between. Check on more games, and on
  other players' exports, that the words come often enough to be of use; the simulated finds' shape is the exports',
  the players' spreads (0.6 steady, 1.7 erratic) are guesses.

### Hint constants
- `MISS_STRUGGLE`, `W_WRONG` and the like (the README's "To be set from data"), from exports made after hints became
  events in the moves (27 Nov.): about 30 games with a hint are needed (see the table).

### Comparing games with the same aid
- Skill mixes the aids today (each game counted by its aid's grade: colours and none, pencil, Suppose). Whether it
  should not waits for games played with colours and Suppose; the charts already draw each game's aid and can filter
  by it.

### The cue factors
- How much faster a find is when you know which technique to look for (`CUE`), from the training log: the time to the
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

### The solved page's bar
- The solved page speaks when a pattern you missed cost 30 s or more (takeaway.js `QUIET_COST`: a lesson or a long
  search while easy numbers were ready), or on your first find of a technique beyond the singles without help. The aim
  is about one game in five or fewer. In the 12 games of 7–8 Dec. it spoke in 5, three of them for 32 s to 50 s.
  Count again over 50 games and move the bar.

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
