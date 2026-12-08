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

Package 3 (one face: one table of colours, icons and words; one pattern per kind of thing; the game screen; one
after-game report; the statistics; polish) is done; see the changelog. Left from it:
- **Check it on the phone.** It was checked on a simulated slow phone (Chrome, 390 px, 4× CPU), not on a real one: the
  first reading of the games, the seal with a three-digit Focus (249 fits), the charts' nearest-point taps, the new
  colours in both themes (among them the errors' deeper red next to the stamp's red).
- **The words table holds 15 key words** (Skill, Focus, Performance, grade, band, step, rung, level, hint, pencil,
  technique, campaign, what-if, guess, your normal). Others with more than one Danish word today (practise: "øv" and
  "træn"; board) are not in it yet.
- **Two colours sit close across the layers:** the board's reasoning (teal) and the screens' "better" (green), ΔE 9; and
  the screens' orange is now a dark ochre (#8f5c00) to stay apart from red, while texts still call it "the orange
  number". Look at both on the phone.
- **The first start after some builds takes a while:** once, and only after a build that changes the grading weights
  (`GW.fit`: every game is graded again) or the move judgement (`MJ.V`: the routes are analysed again); a new statistics
  model (`SM.V`) only rebuilds the record. With 243 games on a 4× slow device: both about 11.5 s, grades only 6 s,
  routes only 8.5 s, the record only 3 s (with the page's own start). Worth a look only if the history grows a lot.

Package 4 (learn from your own game: the shortest explanation, the single-number what-if that follows its number,
long what-ifs in steps, reach and step numbers on the board, texts without cell names where there is no board, going
through your game with the hint at each move, and steadiness per technique) is done; see the changelog. Left from it:
- **The guide still names cells** in its examples (97 frames, about 290 cell names, in both languages). It is a
  rewrite of the texts, not a switch, so it stays with "The guides and the help for pencil and chains" below.
- **Check it on the phone:** the long what-ifs in stages (a 26-step one is 14 pictures), the reach's soft band (faint
  by design; too faint?), and the strip of moves on a long game (80 moves is 4 px a move).

The solved page, the route analysis and the board's tools (built 7 Dec.: the quiet solved page, the race chart, the
stops of the clock, colours as highlighters, Suppose, the pencil's help as a setting, the aid scale) are done; see the
changelog. Left from them:
- **Check it on the phone:** tapping a pencil mark to colour it (a mark counts within a quarter of a cell of its
  middle; on 9×9 Sudoku the marks are close), the tools row with six buttons, Suppose's frame and bar (the first way's
  numbers sit in a chip over the top-left pencil mark), and the race chart on a long game (80 moves).
- **A stop of the clock the app cannot see is still guessed:** a stop is logged from this build on (a pause, the app in
  the background, leaving the game), but a break with the app open and the board showing is still "away" (6 × your
  normal and 60 s). The thresholds are guesses: a stop is logged from 2 s and cuts a search from 5 s (`PAUSE_MIN`,
  `MJ.PZ_CUT`).
- **Comparing games with the same aid** is a filter on "Difficulty over time" and a shape per aid on the charts' dots.
  Skill itself mixes the aids (each game counted by its aid's grade); whether it should not waits for games with
  colours and Suppose.

## Next: training (talk of 3 Dec.)
Decided in conversation; not built yet. The solved page, the route analysis and the chain tool, decided in the same
talk, were built on 7 Dec. (see the changelog).

### Training: find the technique, instance after instance, judged by consistency
- **Today** Practice trains speed: drills and the five practice games are rated by time against a normal time per rung
  (drill.js `PAR`, the table's `par`), and the lower rungs of the hard techniques show every pencil mark. Speed on easy
  moves trains nothing that matters, and a drill that is about speed trains speed more than seeing the pattern. Playing
  is more fun.
- **What it should become:**
  - **One technique, one instance after another:** find it, then another instance of the same technique, and another,
    until the pattern is there (like a chess trainer's themed sets: fork after fork).
  - **Every board has it.** It is "it is here, find it", never "is there one?": boards without the technique, or with
    another one next, are not mixed in (they work against spotting it consistently). Judging what applies is what real
    games are for.
  - **Nothing marks where it is:** no dimming or highlighting, or you learn to find the bright spot, not the triple.
    Instead the haystack grows: a small board or a window of a real position first, full real positions (a game's board
    just before the step, played on from there) once you are steady.
  - **Judged by consistency, not speed:** whether you find it every time, without help and without getting lost (the
    steadiness of package 4 is the same idea). No par times, no rating by time.
  - **Hard techniques in parts, where it makes sense, in reverse order** (backward chaining: each part leads to one you
    already master): first conclude (the chain or what-if is shown: what does it prove?), then follow (the start is
    given: follow the links to the end), then spot (find where one could start, then do the rest). Pairs and triples
    are trained whole.
  - **No pencil marks filled in:** if you need them, you add them (so training needs the pencil), or you practise a
    smaller board.
  - **Material:** generated boards, and the positions from your own games where you missed the technique (the solved
    page's note on a missed pattern, built 7 Dec.).
- **What goes:** the five practice games (Cascade, What changed?, Sweep, Count them, Quick call) and the drills for
  singles and neighbour elimination. Speed comes from playing games slightly below your level (Relax), not from drills.
- Replaces the earlier "Practice: the hard techniques, not speed on the easy ones" (2 Dec.); the chain drill ideas
  below are kept as material for the parts.

## Tuning
Built, but the numbers are guesses or rest on little data.

### What tuning still needs (exports to 3 Dec.: 8 files, 337 games)
Counted by `node tools/stats/needs.js` on every Suguru export; brought up to date with each new export (CLAUDE.md).

| Item | Needs | Has | How it comes |
|---|---|---|---|
| Price per link | about 150 single-number what-ifs and 150 single-number chains found directly | 50 and 63 (the other chains and what-ifs under 10 each) | hard puzzles (Expert and up) |
| Mixed pair and mixed triple price | about 30 finds of each | 5 and 5 | their training boards, once training is rebuilt; the campaign |
| Campaign rating numbers | about 20 campaign boards | 10 | the campaign |
| Timed trial limit per size | about 10 trials on each size | 20 boards, all 6×6 | waits for larger boards at higher levels (decided, not built) |
| Steadiness bars | about 437 games, and other players' exports | 337; no technique called either way | play; other players |
| Board size | about 60 games on 7×7 | 38 (Performance − Skill: 5×5 −0.05, 6×6 −0.09, 7×7 −0.15) | 7×7 games on several days |
| Hint constants (statistics) | about 30 games with a hint since 27 Nov. | 6 | comes by itself |
| Modes: a step rule that follows difficulty | games from other levels | your games only (Skill 6.3) | other players' exports |
| Suppose's price in the grade | about 30 games played with Suppose | 0 (Suppose is new on 7 Dec.) | play with Suppose on hard puzzles |
| The solved page's bar | about 50 games since 7 Dec. | 0 | comes by itself |

Not data, a decision: whether Sudoku 9×9 trials need a shorter format; the campaign's share per training board waits for
the new training.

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

### Suppose's price in the grade
- A game played with Suppose counts by its own grade (grade.js `SUP_SHARE`): each chain or what-if step moves halfway
  from its effort towards the same step's effort priced as the technique a rung lower (never up). Halfway is a guess.
- The ladder is not in price order everywhere: a single-number chain is cheaper than the mixed triple (Sudoku: the
  triple) below it, and the what-if with techniques cheaper than both ways, so Suppose takes nothing off those. Of
  your last 60 puzzles whose hardest step is a chain or a what-if, 57 have a single-number chain, so Suppose leaves
  their grade as it is (the one bivalue chain puzzle drops 0.6, the one mixed chain 0.1). Decide with the first 30
  games played with Suppose whether "a rung lower" should mean the next cheaper technique by price, and set the share
  from their times.

### The solved page's bar
- The solved page speaks when a pattern you missed cost 30 s or more (takeaway.js `QUIET_COST`: a lesson or a long
  search while easy numbers were ready), or on your first find of a technique beyond the singles without help. The aim
  is about one game in five or fewer. Count how often it spoke over the first 50 games and move the bar.

### The mixed pair and mixed triple: price
- The mixed pair's recognition in the grade (2.6, between the pair 2.2 and the triple 3.0) is a guess. The fit could
  not tell 2.2 from 3.4, because the cheapest way seldom needs it. Set it from its training and campaign finds once
  they have times (the drill's par goes with the training decision).
- The same for the mixed triple (28 Nov.): recognition 3.4, rung 4.5, and its reference time extrapolated from the
  triples. Six uses in 253 test puzzles, so only its training boards will give it times.
- Your games to 3 Dec.: 5 finds of each. About 30 of each are needed.

### Campaign: the rating, the bar and practice
- The rating's numbers (campaign.js): the start (1500 ± 350, or 1600 ± 250 after 3 solved games that need the
  technique), the pass mark (rating − uncertainty 1450), the score by the place in your normal (1 at faster than half
  of it, 0 at slower than 95 %), the limit for practising first (slower than 95 %), and the uncertainty growing 30 a
  day without a board. Today: nothing known, two
  quick boards pass; known, one; a slow board and a give-up need about four quick boards after. Your campaign log has
  10 boards (to 3 Dec.); about 20 are needed.
- The share per training board towards unlocking a new try (see "Campaign: decided 3 Dec., not built"): 20 % (five
  boards) to start with.

### Timed trial: limit and rating
- The limit: the fixed curve's time for the board (`TRIAL_SLACK` 1.0), the same for everybody (see "Left from package
  2"). Whether 1.0 is fair on each size and in Sudoku.
- The rating's numbers (trial.js): 200 points per grade, the start (grade 3.0 ± 250 points; it could start from your
  Skill), the floor for the uncertainty (70, so the level keeps moving), the board's own uncertainty
  (100), and 30 a day after a break. Today the first board in time moves you about 0.6 grade; after about 20 boards a
  board moves you less than 0.1.
- Whether Sudoku 9×9 trials need a shorter format (6×6 now exists).
- Your 24 timed trials (to 3 Dec.) were all on 6×6 (13 in time, 6 out of time, 5 wrong): fairness per size can only
  be judged once higher levels bring larger boards.

### Steadiness per technique
- The bars (`SM.STEADY`: 20 finds, steady up to 0.78, hit-or-miss from 1.65) come from the simulated players, which
  keep an ordinary player from being called either more than one time in ten. On your 337 games (export of 3 Dec.)
  nothing is said: pairs 1.13 (80 finds), single-number chain 1.05 (76), triples 0.95 (28) are all in between; the
  bivalue chain (1.77) has 9 finds. Check on more games, and on other players' exports,
  that the words come often enough to be of use; the simulated finds' shape is the exports', the players' spreads
  (0.6 steady, 1.7 erratic) are guesses.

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
- **At each new export:** check Performance − Skill and Focus by size. Add a size term to the reference if 7×7 stays
  more than 0.15 below the others with about 60 games or more on it; look at Focus by size against the place in the
  session and the time of day.

### Statistics from later exports
- **Tuning** (the README's "To be set from data"), especially from exports made after hints became events in the moves.
  The export of 3 Dec. (282 games past the first 40) keeps the conditions: Performance − Skill −0.09, no trend with
  the grade (−0.02 ± 0.05 a grade) or in Focus; by size 5×5 −0.02, 6×6 −0.07, 7×7 −0.08 without the evening of
  14 Nov. (so the 7×7 question is closed). Only 6 games since 27 Nov. took a hint, too few for the hint constants
  (`MISS_STRUGGLE`, `W_WRONG` and the like).

### Price per link by method
- The weights have a price per link for each method (`link` in weights.json), at 0 because the times so far do not
  support one. The export of 3 Dec.: 46 single-number what-ifs found directly take longer as they get longer (0.73 ±
  0.38 per log(1 + length), two standard errors: suggestive); 62 single-number chains show nothing (−0.13 ± 0.54);
  the other chains and what-ifs have under 20 each. Look again at about 150 of each. Calibrate it from exports that carry each move's length (the route summary stores it), especially short
  what-ifs against long chains.

## Open items and ideas for the future

### The guides and the help for pencil and chains: rewrite them
- **The guides are hard to read** (the technique guide, and the help for the pencil and the chain tool). They should
  read as a player's explanation, short and in order, with the drawing doing most of the work.
- **The guide still names cells by coordinates** ("e4 gives d2"). Following coordinates on a small drawing is work; the
  text should point at what the drawing shows (the marked cells, the colours) instead.
- **The chain hints are too hard to understand.** The tool's help shrank with the tool (7 Dec.: the colours and
  Suppose, no links); the chain hints should make clear what a link says and how a chain ends in a number.
- **The arrows say the wrong thing.** An arrow reads as "this follows from this", while most links in a chain hint mean
  "these two exclude each other" (both cannot be the number) or "one of these two is it". The drawing should show
  what each link means, so a chain can be read off the board without the text.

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

### Drills (material for the training above)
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
- **Judged by consistency,** as all training (see "Training" above).
- **Price:** the nook's price in the grade (0.6 today, as neighbour elimination: your game times could not tell 0.6 from
  2.2) still needs times; the drill's logged finds can give them even though it is not judged by them.

#### The chains and what-ifs
- Levels 6–12 (the three chains and the four what-ifs) can be practised on training boards, but have no drills. They
  are trained in parts, in reverse order (conclude, follow, spot; see "Training" above).
- **Ideas to test, none decided** (the what-if mode with colours became Suppose in the game; the two-option overlay
  was dropped, since a cue becomes the answer):
  - **Follow the chain:** a chain is started for you. Tap where each link leads, until it ends.
  - **Both ways:** a cell with two options. Follow each option, then tap what holds in both.
  - **To the clash:** a what-if is given. Place what it forces until two numbers collide.
  - **Where to start:** a board where a chain is the next step. Find a good starting cell.
  - **A ladder by chain length:** two links first (skyscraper and kite are short chains), then longer.
  - **Repetition:** your own missed moments from games come back as training boards later.
  - **Mastery per technique:** for each technique, whether you spotted it yourself or had it shown (new, building,
    solid). That fits the hints after the game.
- **Keep from the earlier games:**
  - Use the technique, don't name it.
  - Make it short enough to be fun. A chain can take long to find.
  - Judge them by consistency, as all training (no normal time per rung).
  - Check every answer against a checker that is separate from the game's code.

### Timed trial: decided 3 Dec., not built
- **A wrong number in hardcore is a loss.** Today it leaves the level as it was.
- **Higher levels have larger boards:** today the board is the size you chose. The size should follow the level, so
  the higher levels are played on larger boards (where on the scale each size starts is open).

### Campaign: decided 3 Dec., not built
- **Practice unlocks, it never completes.** Today practice games, drills and training boards only unlock a new try,
  but that is by count (3 puzzles, 15 drill boards, or 5 training boards found without a hint). Keep it that practice
  never moves the rating or passes the step.
- **Puzzles count by performance, not by number:** a puzzle that needs the technique counts towards a new try by how
  well you played it (its Performance), not just for being solved.
- **Training counts as a share per board:** each training board found gives a percentage towards a new try. The
  amount (about five boards) is fine.
- **Shown as an amount, not as improvement.**
- **Board size:** the size chosen in New game, but at least 6×6 (today never 4×4).

### Campaign: not built yet
- **Earlier techniques coming back** now and then.
- **Grading errors in the ratings:** with one player, results never correct the grades, so a grading error goes
  straight into the campaign's and the timed trial's ratings. The trial allows half a grade for it.
- **Purpose (unchanged):** learning and practising, not playing for numbers. Progress is shown plainly: no badges,
  stars or streaks.
