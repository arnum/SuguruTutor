# TODO

Open work only. When something is built it leaves this file (the changelog has it). If its numbers still need setting
from data, a tuning task is added under "Tuning". Each item says what is wrong today and what it should become; how to
build it is left open unless that matters. The aim, the rules and the words used are in [CLAUDE.md](CLAUDE.md).

## The refactor: four packages (review of 28 Nov)
The UX and architecture reviews of 28 Nov found one cause behind most problems: one concept has several names, scales
and owners, on screen and in code (about 40 concepts on about 12 scales for the player; most of the 11 concepts in the
code owned by two to six modules). The four packages fix that in order: each builds on the one before, ends in a build
that works on its own, and leaves less code than before.

The aim and the rules that decide each item are in [CLAUDE.md](CLAUDE.md).

Package 1 (foundations: one file list, one data registry, technique facts only in the table, one solver, and
`tools/check.py`) is done; see the changelog. Left from it:
- **Java generates with its own rater.** Its grades match the app's (253 puzzles), but its generator still uses the
  rater that the app dropped; give the Java tutor the ladder (`rate` in tutor.js) and drop the rater, as in JS.
- **The tutor's ladder at band 9:** a band-9 board takes about 15 % longer to find than with the old rater (the chain
  search runs once per length, each with its own budget). Search all lengths in one pass if the wait matters.

Package 2 (one model: moves judged once, one expected time read by its place in your normal, one recommendation and
one rating helper, each mode its own aim, practice rated with uncertainty) is done; see the changelog. Left from it:
- **The timed trial's limit stays the fixed curve,** the same for everybody (decided 2 Dec.; measured on 14 6×6
  boards): the model's typical player is 0.4 to 0.8 of the fixed curve, falling with the grade, and an empty record
  reads 1.0× at grade 3 but 1.5 to 2.7× at grades 4 to 6; Sudoku's reference is not fitted. A limit from your own
  normal would make the trial level mean nothing (the same place is reachable on any board). Only the level moved to
  the grade scale. Revisit if the trial should become personal, and then say what its level means.
- **"Easy" in the route analysis is still by the technique's place,** with the hint's own move as the one exception
  (`r.cheapest`): a move elsewhere that is as cheap by price as the hint's counts as harder. The hints pick by price;
  the route analysis should agree with them everywhere.

### Package 3: One face (screens show one report, with one vocabulary)
What the player sees becomes as coherent as the code under it.
1. **Words, colours and icons in one table,** checked like the technique table. Today indigo means actions, your
   numbers, chain colour A, the selection and "in the zone"; orange means warnings, below the band, slower, Practise
   next, chain colour B, assumptions and arrows; the seal's red is the error red; yellow is "the answer" in a single's
   hint but "affected" elsewhere; the same target icon means Practice and Focus.
2. **One pattern per kind of thing.** Places open as full screens (Practice is a bottom sheet today; the timed trial
   starts from New game, like a mode). Segmented controls are for choices, not navigation (today the 5×5/4×4 scope sits
   stacked over the statistics tabs; it becomes a filter in Games). The solved page's main button is New puzzle (today
   "Practise X" sits above it, and the seal sheet's main button is Statistics). One link style instead of four.
3. **The game screen.** The header shows the band word and the grade only: no "for you ≈", peak and load, grade dots or
   repeated start line. The technique the puzzle needs is named only in Learn (elsewhere it gives the puzzle away).
   Help is Hint and Give up ("Show me" is a hint; "Show solution" and "Skip board" are giving up). Difficulty words
   only for grade bands: the technique picker, the guide and the lists show technique names without level numbers or
   level words; the position within a band (Nuance) gets words of its own and goes under "More" in Manual, with Type.
   - **Local:** the pencil pad's marked digits keep their colour (`.pad.notes button.cur`); the chain tool opens with
     nothing selected and picks no number by itself, and A and B show what the next tap does (a frame on the cell, or
     the number's disc or square).
4. **After the game: one report, shown once.** The after-game pipeline makes one game report (seal, expected time,
   moments, practice). The solved page: no "%", the puzzle as its band word ("Medium · 6×6"), the grade it was played
   at once with a pencil mark when you pencilled ("Hard 4.2 ✎"), no "A clean game" heading, no repeated board when
   there is no moment, the streak only on the Daily card.
   - **Each mode's result page leads with its own aim:** Relax says it went smoothly, or where you stalled (the clock
     is no aim there); Challenge leads with Performance against Skill and the hardest step; Learn with the technique's
     moments in the game. Today all three show the same page.
5. **Statistics.** A band only for the current Skill (cached per record version), plain values in a rebuild; only the
   open tab renders (today about 35 s after a grading change on a slow phone, 4× CPU, and about 1 s per tab). The Skill
   tab names each technique one way and shows one speed (today "Naked pair", "Pairs" and "pairs" on one page, and
   speed both as grades and as ↑↓ % with ↑ meaning slower). Debug behind a switch in Settings.
6. **Polish from the review:** the guide's "fifteen techniques" (there are 20); the Focus chart's axis labels overlap
   ("66your median 98"); the chain bar's "?" lands with its heading under the sticky top bar; Sudoku shows Focus on the
   very first game, when there is no usual yet.
7. **Check it on the phone:** the first reading of the games, the seal with a three-digit Focus, the charts' tap targets.

### Package 4: Learn from your own game
The options to learn, built on one report and one judge.
1. **Rework the route analysis.** These are the hardest places to give learning value consistently; too often they
   show numbers or long explanations rather than something you can act on next game. Go through them screen by screen
   (the sheet and the moments); for each, decide what you can learn from it, and cut or fold what doesn't help, in the
   spirit of the after-game board (show, don't tell; one thing at a time).
   - **The shortest explanation, not the one on the cell itself.** Example (Suguru 6×6, 30 Nov, move 11, c4 = 5): the
     analysis showed a what-if with techniques on c4 = 2 with 13 assumed numbers, where following only the 3s takes
     four steps: suppose b5 = 3; column a's 3 is then in a2 or a3, which both touch b2 and b3; so the orange region's 3
     is c3, the green region's 3 is f3, and the top-right region has no place for its 3. So b5 = 2, and c4 (2 or 5,
     touching b5) is 5. Today a move's explanation only takes a what-if that gives the cell's number on its own; a
     short what-if elsewhere followed by singles should win when it is cheaper. Explanations only; grades unchanged.
   - **The single-number what-if follows its number fully.** Today it only places the number where a region has one
     place left, so it cannot take the step above (a region's places for the number all touch a cell outside, which
     loses it), though that is still following one number. With it, the app explains b5 = 2 by the 3s. This changes
     grades (more boards solved by the cheaper what-if): measure it as for the nook (test puzzles and your games),
     raise `fit`, and give Java's tutor the same.
2. **Show, don't tell: what is left.**
   - **Reach:** shading from a number to the cells it rules out. Today the ruled-out cells are only tinted.
   - **Step numbers in the corners** where the order matters: `draw.js` can draw them (badges), but no explanation
     uses them yet.
   - **The guide** still names cells in its examples.
   - **Texts without a board** still use cell names: the route analysis's lists, "Well done" after the game, and the
     lesson heads in the route analysis, where the board is folded away.
   - **Long what-ifs in steps.** Today a what-if is one picture: the orange cell, one arrow path through every number
     the assumption places (in solving order, not by cause), and the red clash. Techniques used inside the assumption
     (a pair along the way) are not drawn. Long ones become a tangle, and the arrows can mislead (an arrow from e4 to
     e5 only means e5 came next). Instead, step through it with the hint's Next button:
     1. **Assume:** only the orange cell ("Suppose this cell is 9").
     2. **A few stages,** each showing only what is new:
        - **singles:** at most about three new numbers, with the numbers that force them ringed (as in the hint's
          answer step); no arrows;
        - **a technique inside the assumption:** drawn as its normal hint (blue pair, yellow cells losing options), with
          the assumed orange numbers around it;
        - the numbers from earlier stages stay as orange digits without their markings. Stepping gives the order, so
          no numbering.
     3. **The clash:** the red cell with no options left, or the region with no room.
     4. **Back to the real board:** the orange cell loses the number.
     - **When:** only for what-ifs with more than about 4 numbers or a technique inside; short ones stay one picture.
     - **Both ways:** the same for each branch, one colour per branch.
     - **Scope:** explanations only (`stepShow` and the step-through in `tutor.js`, texts in both languages); grades,
       Java and stored data are untouched. The branch's steps are already recorded in order, including the techniques
       inside.
3. **Hints after the game, at any step.**
   - **What:** after a game (solved, given up or timed out), step through your own solution move by move. At any move,
     get the hint you would have got there if you had asked: "at move 17 the hint would have shown this pair".
   - **Why:** at a tricky spot you may have used a what-if where a pair was there. To get better at spotting pairs you
     want to see that hint, even if you were too stubborn to ask for it during the game.
   - **How it could work:**
     - **Follow your route:** your moves in your order, the board as it was before each one, not the tutor's route.
     - **The hint:** at each move, the hint is the one the game would have given on that board, the cheapest way to the
       next number. It is shown as in the game: first the nudge, then the steps, then the answer.
     - **Where your move differs:** beside the hint, what you did, for example "you placed c3 = 4 with a what-if; the
       hint was a pair that gives b2".
     - **The tricky moves are marked** so you can jump between them: where the hint used a technique, where you were
       slow, where you used a harder technique than the hint, and wrong numbers.
   - **Where:** from the solved page and the route analysis (also for campaign, timed trial and training boards), and
     from the statistics for older games that still have their moves.
   - **Builds on:** the route analysis already replays your moves and knows, for each one, the easiest technique
     available. The moments after the game already show some of these boards, but only a few chosen ones.
4. **How steady you are, per technique.** Two players with the same Skill can differ in steadiness: one lands near
   their normal every time, the other swings between fast and stuck (as two golfers with the same handicap, one of
   whom sprays the ball, are trained differently). The spread says what to practise.
   - **Steady or hit-or-miss, in words:** "You find pairs steadily; XY-Wing is hit-or-miss." From the spread of your
     own finds of each technique and the long struggles the model already counts against spotting it.
   - **Only from your own finds.** Until a technique has enough of them, the model takes the hard steps' spread from
     everyone's (`spreadHard`), so a number shown then would be the average player's under your name. Set the threshold
     from how fast a technique's own spread settles in `sim.js` (where the two are known), and say nothing before it.
   - **Getting steadier over time:** a narrowing spread is a technique becoming automatic, often before you get faster.
     Shown with the technique, at most one such line at a time.
   - **Where:** Statistics, with the technique (Skill's tab and "Practise next"), not as a number of its own.

## Tuning
Built, but the numbers are guesses or rest on little data.

### The modes' aims and steps
- The distances and steps (newgame.js `MODE`) are a first setting: Relax starts 1 under your Skill (limits −2 to 0;
  +0.1 after a smooth game, −0.2 after a stall, −0.3 after help), Challenge 0.5 over (0 to +1.5; +0.2 after a solve
  without help at your normal pace or faster, −0.3 after help), Learn at the technique's band +0.3 (0 to +0.9). Check
  from the games in each mode that it settles where the mode feels right, and that one bad game does not undo a week.

### Practice: the normal time per step and the rating's numbers
- **The normal time for each board step** (drill.js `PAR`, the technique table's `par`): today one time per drill or
  game for every step, from 77 boards at the lowest levels (Triples none, Quick call one board, Cascade six), scaled
  only by board size ((cells/36)^0.45) and Sudoku's `parScale` 1.8, so a later position on the ladder (more empty cells)
  is judged against the same time. Set it per step from the practice log and each drill's log, about 30 boards a step.
  Check: over time your results match what the rating predicted, without drift.
- The rating's numbers (drill.js `PRAC_`): 200 points a step, the start (the middle, ± 350), the floor for the
  uncertainty (60), 20 a day after a break, the board's own uncertainty (100), the switch from "half the time" to "three
  times in four" (uncertainty 120), the result falling to 0 at 3 times the normal, and away at 6 times and a minute.
  Simulated: the first board at your step moves it about 0.9 step; after 20 boards a botched one moves it 0.14.

### The mixed pair and mixed triple: price and drill par
- The mixed pair's recognition in the grade (2.6, between the pair 2.2 and the triple 3.0) and its drill's par (7.5 s
  per find) are guesses. The fit could not tell 2.2 from 3.4, because the cheapest way seldom needs it. Set both from
  its drill and campaign step once they have times.
- The same for the mixed triple (28 Nov.): recognition 3.4, rung 4.5, drill par 10.5 s per find, and its reference time
  extrapolated from the triples. Six uses in 253 test puzzles, so only its drill will give it times.

### Campaign: the rating, the bar and practice
- The rating's numbers (campaign.js): the start (1500 ± 350, or 1600 ± 250 after 3 solved games that need the
  technique), the pass mark (rating − uncertainty 1450), the score by the place in your normal (1 at faster than half
  of it, 0 at slower than 95 %), the limit for practising first (slower than 95 %), and the uncertainty growing 30 a
  day without a board. Today: nothing known, two
  quick boards pass; known, one; a slow board and a give-up need about four quick boards after.
- Whether practice games and drills should move the rating, instead of only unlocking a new try.
- How much practice unlocks a new try: 3 puzzles, 15 drill boards, or 5 training boards found without a hint.
- Whether practice should show improvement (your time for the technique falling) rather than only an amount.
- The board size (today the size chosen in New game, never 4×4).

### Timed trial: limit and rating
- The limit: the fixed curve's time for the board (`TRIAL_SLACK` 1.0), the same for everybody (see "Left from package
  2"). Whether 1.0 is fair on each size and in Sudoku.
- The rating's numbers (trial.js): 200 points per grade, the start (grade 3.0 ± 250 points; it could start from your
  Skill), the floor for the uncertainty (70, so the level keeps moving), the board's own uncertainty
  (100), and 30 a day after a break. Today the first board in time moves you about 0.6 grade; after about 20 boards a
  board moves you less than 0.1.
- Whether a wrong number in hardcore should count as a loss instead of leaving the level.
- Whether the boards should vary in size, and whether Sudoku 9×9 trials need a shorter format (6×6 now exists).

### Statistics: Skill's speed in a busy room
Since the reference was refitted on the games analysed again (28 Nov), `realpath.js` shows 10 % faster hard steps in a
busy room (interruptions in 40 % of the games) as 0.70 of the quiet room's gain, below the 0.8 wanted (0.81 on the same
puzzles with the old reference). Likely the smaller `hardMid` (0.23 against 0.29): check how Skill's speed reads
interrupted finds, and set the limit or the estimate from that. The exports' own conditions improved with the refit
(C5 Performance − Skill per grade −0.01, Focus −3 %).

### Statistics from later exports
- **Tuning** (the README's "To be set from data"), especially from exports made after hints became events in the moves.
- **7×7 reads 0.3 grade below Skill** on your exports, but 22 of its 32 games are one evening (14 Nov) read against a
  borrowed normal. Check on the next export.

### Price per link by method
- The weights have a price per link for each method (`link` in weights.json), at 0 because the times so far do not
  support one. Calibrate it from exports that carry each move's length (the route summary stores it), especially short
  what-ifs against long chains.

## Open items and ideas for the future

### Analyse the export and screenshots for improvements
- Go through the latest export (games, moves, practice log, training log) and the screenshots for things that can be
  improved: where the app misjudges, explains poorly or wastes time.
- The grading data is still from one player only. Use it to check the grade against your times, and keep in mind that
  it may not hold for others.

### Statistics: later
- **Feed drills, campaign and training boards into Skill.** First measure the cue factors (`CUE`: how much faster a find
  is when you know which technique to look for) from the practice log, drill finds against game finds of the same
  technique.
- **Sudoku's own reference:** fit it on Sudoku exports; until then Sudoku shows Focus only.

### Grading on 4×4
- The grade does not rank your 4×4 times (correlation 0.01 over 11 games, grades 4.2–5.7, about a minute each). Find
  out what it gets wrong there, or whether 4×4 needs its own weights.

### Named patterns
- The check against HoDoKu (27 Nov., see tools/grade/README.md) found the app's Sudoku ladder coarser than HoDoKu's: the
  short single-number chains (Skyscraper, 2-String Kite, X-Wing), the wings (XY-Wing, W-Wing), the fish (Swordfish) and
  uniqueness patterns fall inside the app's chains and what-ifs. One puzzle the app grades 8.2 (a single-number what-if)
  HoDoKu solves with a Swordfish.
- Add the common ones as named variants (their own name, guide entry, practice and price). Fish need their own search;
  the others are short chains the app already finds.
- **Suguru is done (28 Nov.):** the short single-number chain, XY-Wing and W-Wing are methods of their chains' units,
  each with a guide page. A Suguru fish (a number whose places in two regions lie in two 2×2 squares) was counted and
  dropped: with the basic techniques it gave a number where the short chain did not at 2 hard steps in each set.
  **Left: Sudoku**, where the same pattern names are better known (and fish need a search of their own).
- Compare the order within a band against times, not against HoDoKu: the two disagree there, and only times can say
  which is better.

### Shapes you recognise at a glance
- Other shapes that give a number whatever the numbers on the board, if any turn up.
- Training the shapes as shapes in practice (the nook: see Drills), and region shapes as a campaign step.

### Grading experiments
Ideas from how others grade, none decided; run them on the exports.
- **First use dearer:** the second pair in a puzzle is cheaper than the first (sudokuoftheday charges X-Wing 2800 the
  first time, 1600 after).
- **Candidate density:** a step on a board crowded with candidates is harder to find (SudokuWiki's 2025 system).
- **The fit per method:** `features.js` should report how well each method's price fits the times, so a variant can be
  priced on its own and the grade tried at a finer or coarser granularity.
- **Time per technique instead of rungs:** the time curve puts each technique on a rung (the table's `rung`) and fits
  time against it. A measured time per technique would drop the made-up rungs, once there are enough moves of each.
- **Teaching order apart from price:** one order serves the campaign, New game and the solver. If the order you learn
  in should differ from the order of cost, the table needs a second order.

### Drills
#### The nook (Suguru)
- **Why:** the nook is a step on the easiest route in 88 of the 252 test puzzles (35 %): 141 numbers, about one in
  eight of the steps beyond singles. Neighbour elimination's drill leaves it out (`noDrill` on method 17), so it has no
  practice of its own; the guide has its page.
- **Two forms, as levels of one drill:**
  - **See the shape:** a board with its regions and no numbers (or a few). Tap the pairs of cells that must be the same
    number; each pair is one find. It is a shape you can learn to see at a glance, before any number is placed, as in
    a game where e4 = 5 gives d2 at once.
  - **Use it:** a board from a game where the nook gives the next number. Place it (one find, as the other drills).
- **Where:** its own entry in Practice under neighbour elimination's unit, its finds counting for that unit in the
  statistics. Its boards from the drill generator (`drillApps` with only method 17; the shape form needs regions only).
- **What is normal per board** (see Tuning, "Practice: the normal time per step"): start from neighbour elimination's (2.5 s to look, 5 s per find),
  then set it from the logged boards.
- **Price:** its drill times also settle the nook's price in the grade (0.6 today, as neighbour elimination: your game
  times could not tell 0.6 from 2.2).

#### The chains and what-ifs
- Levels 6–12 (the three chains and the four what-ifs) can be practised on training boards, but have no drills. Look at
  how other trainers teach chains and forcing, then design.
- **Ideas to test, none decided:**
  - **Follow the chain:** a chain is started for you. Tap where each link leads, until it ends.
  - **Both ways:** a cell with two options. Follow each option, then tap what holds in both.
  - **To the clash:** a what-if is given. Place what it forces until two numbers collide.
  - **Where to start:** a board where a chain is the next step. Find a good starting cell.
  - **A ladder by chain length:** two links first (skyscraper and kite are short chains), then longer.
  - **What-if mode with colours** (the frame for "both ways" and "to the clash"):
    - You pick a cell and one of its options. Everything you place or cross out after that is drawn in that
      branch's colour. In "both ways" the second option gets a second colour.
    - The drill gives a step budget, for example "find the clash in at most 5 steps".
    - When the branch clashes, one button removes the branch and crosses out the option it started from.
    - In "both ways", one button keeps what both branches agree on.
    - Caution: a branch that runs on without a clash proves nothing unless it fills the whole board, so there is no
      plain "keep this branch" button.
    - It could later be an optional tool in the main game too.
  - **Two-option overlay as training wheels:**
    - A layer that dims the cells with three or more options and draws faint lines between cells with exactly two
      options that see each other: touching or in the same region in Suguru, in the same house in Sudoku.
    - That makes the skeleton of the two-option chains (the bivalue chain) visible.
    - It is on at the low levels of the chain drills, fades at the middle levels and is gone at the top. The level
      then measures whether you see the chains without it.
    - It could also be part of a hint in the main game.
  - **Repetition:** your own missed moments from games come back as drills later, or a fixed set of chain boards is
    repeated in faster cycles (the chess "Woodpecker" method).
  - **Mastery per technique:** for each technique, whether you spotted it yourself or had it shown (new, building,
    solid). That fits the hints after the game.
- **Keep from the earlier games:**
  - Use the technique, don't name it.
  - Make it short enough to be fun. A chain can take long to find.
  - Rate them as the other drills (a step on the board ladder, each board against the normal time for its step), which
    needs a normal time per step before there are logged boards.
  - Check every answer against a checker that is separate from the game's code.

### Campaign: not built yet
- **Earlier techniques coming back** now and then.
- **Grading errors in the ratings:** with one player, results never correct the grades, so a grading error goes
  straight into the campaign's and the timed trial's ratings. The trial allows half a grade for it.
- **Purpose (unchanged):** learning and practising, not playing for numbers. Progress is shown plainly: no badges,
  stars or streaks.

### Speed training on small boards
- Small boards solved one after another for pure speed (for example five 4×4 Sudoku in a row), with an expected time
  from your curve. Sudoku has 4×4 and 6×6 since 27 Nov.; a 4×4 Sudoku only ever needs singles.
