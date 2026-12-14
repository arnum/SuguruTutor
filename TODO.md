# TODO

Open work only. When something is built it leaves this file (the changelog has it). Numbers that still need setting
from data are in [TUNING.md](TUNING.md). Each item says what is wrong today and what it should become; how to build it
is left open unless that matters. The aim, the rules and the words used are in [CLAUDE.md](CLAUDE.md).

## Training
- **Real progress in training (the next build, asked for 14 Dec.).** Today the practice screen and the Technique tab
  show how many of your last five boards you found yourself. That is the last round, not progress: it can drop just
  because the boards got harder, and it does not say how far you have come. It should show, per technique and at a
  glance, how far you have come (the step reached, on the way from the first boards to the positions from your own
  games) and whether you are getting better over time. The training log has the date, step and result of the latest
  400 boards.
- **Longer chains.** Today the first two parts of a chain's training mostly use the shortest chain there is: one number
  to follow in each way (95 % of the single-number chains, about half of the bivalue ones). The solver stops at the
  shortest it finds. It should become a ladder by length: two links first (skyscraper and kite are short chains), then
  longer ones.

## Check on a real phone
The first three were checked on a simulated phone (Chrome, 390 px, 4× slower CPU) only. The last three have been played
through in code, but not seen in any browser yet.
- **The board's tools:** colouring through the numbers on a large board, and by tapping the marks on a small one (the
  limit is 20 px between the marks, `CHAIN_FINGER`: about a 6×6 Suguru on a phone), the tools row with six buttons, Suppose's frame and bar (the first way's numbers sit
  in a chip over the top-left pencil mark).
- **Long games:** the race chart and the strip of moves in Go through your game (80 moves is 4 px a move).
- **The look:** the reach's soft band (faint by design; too faint?), the seal with a three-digit Focus, the charts'
  nearest-point taps, the colours in both themes: the errors' deeper red next to the stamp's red, and the hint's blue
  outline (since 11 Dec.) next to your own blue (the selection, the answer's ring).
- **The new hints (11 and 14 Dec.):** whether new players can now follow a pair, a chain and a short what-if from the
  board alone, without the words; whether the W-Wing now shows what ties its two cells together, and a longer chain
  the order of its numbers, without a line between them; whether brown and olive are clear enough on the coloured
  regions, above all the paler steps of a what-if.
- **The new guide (14 Dec.), and the help for the pencil, the colours and Suppose:** whether a new player can follow a
  technique from its pictures, whether a chain's second and third picture (the one way and the other) are clear, and how
  the list and the boards look on a phone, in both themes.
- **The training of the what-ifs, the chains and both ways (14 Dec.):** whether the line over the numbers is enough to
  know what to do, whether the blue cell is seen when the other way is yours to find, whether the three buttons fit in
  Suppose's bar, and whether the line with Show the solution takes too much room under the board.

## Techniques and grading
- **Named patterns in Sudoku.** The check against HoDoKu (27 Nov., see tools/grade/README.md) found the app's Sudoku
  ladder coarser than HoDoKu's: the short single-number chains (Skyscraper, 2-String Kite, X-Wing), the wings
  (XY-Wing, W-Wing), the fish (Swordfish) and uniqueness patterns fall inside the app's chains and what-ifs. One
  puzzle the app grades 8.2 (a single-number what-if) HoDoKu solves with a Swordfish. Add the common ones as named
  variants (their own name, guide entry, practice and price); fish need their own search, the others are short chains
  the app already finds. Suguru has them since 28 Nov. (a Suguru fish was counted and dropped).
- **Shapes you recognise at a glance:** other shapes that give a number whatever the numbers on the board, if any turn
  up; region shapes as a campaign step.
- **Java generates with its own rater.** Its grades match the app's (253 puzzles), but its generator still uses the
  rater that the app dropped; give the Java tutor the ladder (`rate` in tutor.js) and drop the rater, as in JS.
- **Java puts techniques in order by their codes.** The booklet's short tag caps the level at 13
  (`SuguruBook.java:215`), so a puzzle whose hardest technique is the mixed triple (code 14) would be tagged
  "guessing", while the long tag (`SuguruGrade.java:325`) names it. The list of methods marks the highest code as the
  hardest (`SuguruBook.java:206`), so a mixed pair outranks a chain. A puzzle without a grade gets its technique level
  as its band (`SuguruBook.java:217`): two scales in one. The names are written by hand in Java too (`LEVEL_TECH`,
  `TECH_LABEL`; `LEVEL_TECH`'s comment still says 1–11, 12 = guessing). Java should ask the technique table as JS
  does (its order through `rank`, its names generated by `gen.py`), and `tools/check.py`'s check for codes compared as
  numbers should cover `java/src` too. Found by reading only (review of 9 Dec.): not compiled or run, and whether
  the old rater ever gives level 14 is not known.

## Statistics
- **Feed campaign and training boards into Skill.** Today only games count. Needs the cue factors first (how
  much faster a find is when you know which technique to look for; TUNING.md).

## Campaign
- **Earlier techniques come back** now and then: today a passed step is never seen again in the campaign.
- The purpose stays learning and practising, not playing for numbers: progress shown plainly, no badges, stars or
  streaks.

## Speed
- **The tutor's ladder at band 9:** a band-9 board takes about 15 % longer to find than with the old rater (the chain
  search runs once per length, each with its own budget). Search all lengths in one pass if the wait matters.
- **A new puzzle starts its own helper** each time (generation can only be cancelled by stopping it), so a helper's
  start comes before every generation. Reuse it, with another way to cancel, if starting a puzzle feels slow.
- **The first start after some builds takes a while:** once, after a build that changes the grading weights (`GW.fit`:
  every game is graded again) or the move judgement (`MJ.V`: the routes are analysed again); a new statistics model
  (`SM.V`) only rebuilds the record. With 243 games on a 4× slow device: both about 11.5 s, grades only 6 s, routes
  only 8.5 s, the record only 3 s. Worth a look if the history grows a lot. On a real phone (11 Dec.,
  405 games) the record-only rebuild was fine; check the regrade and the new route analysis there at the next build
  that changes `GW.fit` or `MJ.V`.
