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
- **The route analysis, the rest of the screen:** "Time per technique" is still a table of times (folded), and the
  lapses still say how long you searched and how many easy numbers were ready. With Go through your game in place,
  decide on the phone whether they still earn their place, or should become boards to go to.
- **Go through your game shows the disagreement above:** a move can be called "one of the easiest here: what-if with
  singles" while the hint beside it is a what-if with techniques elsewhere (cheaper by price). It is the package 2
  left-over on "easy"; fixing that fixes this.
- **Check it on the phone:** the long what-ifs in stages (a 26-step one is 14 pictures), the reach's soft band (faint
  by design; too faint?), and the strip of moves on a long game (80 moves is 4 px a move).

## Tuning
Built, but the numbers are guesses or rest on little data.

### The modes' aims and steps
- The distances and steps (newgame.js `MODE`) are a first setting: Relax starts 1 under your Skill (limits −2 to 0;
  +0.1 after a smooth game, −0.2 after a stall, −0.3 after help; see "Relax: judged by the whole game"), Challenge 0.5 over (0 to +1.5; +0.2 after a solve
  without help at your normal pace or faster, −0.3 after help), Learn at the technique's band +0.3 (0 to +0.9). Check
  from the games in each mode that it settles where the mode feels right, and that one bad game does not undo a week.

### Practice: the normal time per rung and the rating's numbers
- **The normal time for each rung** (drill.js `PAR`, the technique table's `par`): today one time per drill or
  game for every rung, from 77 boards at the lowest levels (Triples none, Quick call one board, Cascade six), scaled
  only by board size ((cells/36)^0.45) and Sudoku's `parScale` 1.8, so a later position on the ladder (more empty cells)
  is judged against the same time. Set it per rung from the practice log and each drill's log, about 30 boards a rung.
  Check: over time your results match what the rating predicted, without drift.
- The rating's numbers (drill.js `PRAC_`): 200 points a rung, the start (the middle, ± 350), the floor for the
  uncertainty (60), 20 a day after a break, the board's own uncertainty (100), the switch from "half the time" to "three
  times in four" (uncertainty 120), the result falling to 0 at 3 times the normal, and away at 6 times and a minute.
  Simulated: the first board at your rung moves it about 0.9 rung; after 20 boards a botched one moves it 0.14.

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

### Steadiness per technique
- The bars (`SM.STEADY`: 20 finds, steady up to 0.78, hit-or-miss from 1.65) come from the simulated players, which
  keep an ordinary player from being called either more than one time in ten. On your 243 games nothing is said: pairs
  1.39, single-number chain 1.31, triples 0.97 are all in between. Check on more games, and on other players' exports,
  that the words come often enough to be of use; the simulated finds' shape is the exports', the players' spreads
  (0.6 steady, 1.7 erratic) are guesses.

### Statistics from later exports
- **Tuning** (the README's "To be set from data"), especially from exports made after hints became events in the moves.
- **7×7 reads 0.3 grade below Skill** on your exports, but 22 of its 32 games are one evening (14 Nov) read against a
  borrowed normal. Check on the next export.

### Price per link by method
- The weights have a price per link for each method (`link` in weights.json), at 0 because the times so far do not
  support one. Calibrate it from exports that carry each move's length (the route summary stores it), especially short
  what-ifs against long chains.

## Open items and ideas for the future

### The guides and the help for pencil and chains: rewrite them
- **The guides are hard to read** (the technique guide, and the help for the pencil and the chain tool). They should
  read as a player's explanation, short and in order, with the drawing doing most of the work.
- **The guide still names cells by coordinates** ("e4 gives d2"). Following coordinates on a small drawing is work; the
  text should point at what the drawing shows (the marked cells, the colours) instead.
- **The chain tool's help is badly written,** and the chain tool and the chain hints are too hard to understand. What
  the two colours mean, what a link says, and how a chain ends in a number should be clear from the help alone.
- **The arrows say the wrong thing.** An arrow reads as "this follows from this", while most links in a chain hint mean
  "these two exclude each other" (both cannot be the number) or "one of these two is it". The drawing should show
  what each link means, so a chain can be read off the board without the text.

### Relax: judged by the whole game, not by its slowest move
- **Relax moves down after any game with a stall** (one move at least 2.5 times your normal for it and 30 s), and up only
  0.1 after a game without one. There is nearly always a stall in a relaxed game, so Relax keeps getting easier even
  when the game went well: five games at Performance 5.9 to 7.3 (well above the puzzles' 4.7 to 5.3) took it from
  Skill − 1.5 to − 1.6. Flow is the right aim, but one slow move does not make a game that did not flow.
- It should be judged by the game as a whole, its place in your normal: up after a solve without help at your normal
  pace or faster, down after help or a game that was clearly slow overall, the same in between. A stall (and a low
  Focus) is information on the solved page, not a step.

### The modes: the next game's target
- **After a game in Relax, Challenge or Learn, the solved page says only "the next one is a little harder"** (or easier,
  or as hard), not what the next game will be. It should say the next game's target: the grade it will look for (and in
  Learn the technique), so you can see when the mode has risen or dropped too far.
- **There is no way back to a mode's start.** Each mode's distance from your Skill (Learn: per technique) is kept
  between games and sessions, so leaving the mode and coming back does not reset it. It should be possible to reset a
  mode to its start when it has drifted, for instance by choosing it again (the user's idea: jump out and in).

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

### Practice: the hard techniques, not speed on the easy ones
- **The decision (2 Dec.):** practice trains locating and using the advanced techniques. The easy moves are best
  trained in easy puzzles: a puzzle has many of them, but few hard moves, and spotting *when* a hard technique is needed
  is the hard part. The five practice games (Cascade, What changed?, Sweep, Count them, Quick call) and the drills for
  singles and neighbour elimination train speed on easy moves: frustrating, less fun than playing, and they move
  neither part of Skill (what you can solve, and how fast you find the hard techniques).
- **What goes:** the five games, and the singles and neighbour-elimination drills, from Practice. While your basics are
  not fluent, the recommendation points to easier puzzles (Relax, or a lower grade) instead of a drill.
- **What it should become:**
  - **See the pattern, one technique at a time:** the drills for the hard techniques stay, aimed at seeing the
    pattern (practising its shape is what makes the right one stand out in a game), like a chess trainer's themed sets.
  - **Spot when and which:** then the same positions mixed, without saying which technique is next, so the
    recognition is trained too.
  - **Locate, then use:** credit for finding where it is (the pattern's cells) and for using it (what it removes or
    places), as two things.
  - **From your own games:** the positions where you got stuck (overlaps package 4).
  - **Close to playing:** a real puzzle that you play on from just before the hard step, rather than a stripped
    exercise.
  - **No pencil marks filled in.** Today the lower rungs of the hard techniques' drills show every pencil mark (the
    board ladder's `pencil` levels), so the drill shows what the game makes you work out. Boards come as in a game: if
    you need pencil marks, you add them yourself (so practice needs a pencil), or you practise an easier rung.
- The practice rating (the rung on the board ladder, uncertainty and all) can stay; the boards change.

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
- **What is normal per board** (see Tuning, "Practice: the normal time per rung"): start from neighbour elimination's (2.5 s to look, 5 s per find),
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
  - Rate them as the other drills (a rung on the board ladder, each board against the normal time for its rung), which
    needs a normal time per rung before there are logged boards.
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
