# TODO

Open work only. When something is built it leaves this file (the changelog has it). Numbers that still need setting
from data are in [TUNING.md](TUNING.md). Each item says what is wrong today and what it should become; how to build it
is left open unless that matters. The aim, the rules and the words used are in [CLAUDE.md](CLAUDE.md).

## Every term in two lines
- **Every term in the game, in one line what and one line how.** Today the terms are explained in many places and at
  many lengths (CLAUDE.md's "Words used", the READMEs, the screens' texts, Debug), and nothing tests whether a term is
  simple. It should become one list with, for every term, one line saying what it is (as the screens say it) and one
  line saying how it is worked out: the grade and its band, each aid, technique and method, Skill, comfortable up to,
  speed, a struggle, stuck, Performance, Focus, your normal and the place, the modes (Manual, Relax, Challenge, Learn,
  Trial), the daily puzzle, the campaign, Practice (training boards, found, with help, lost, steps, progress), the route
  analysis (moments, the seal, the map, the plan, the GPS), Suppose, a what-if, a chain, both ways, a hint, test mode
  and guest mode. A term whose "how" will not fit in one line is too complex: it is flagged to the user, to simplify the
  term, not to lengthen the line.

## Check on a real phone
The first two were checked on a simulated phone (Chrome, 390 px, 4× slower CPU) only. The last four have been played
through in code, but not seen in any browser yet.
- **The board's tools:** colouring through the numbers on a large board, and by tapping the marks on a small one (the
  limit is 20 px between the marks, `CHAIN_FINGER`: about a 6×6 Suguru on a phone), the tools row with six buttons, Suppose's frame and bar (the first way's numbers sit
  in a chip over the top-left pencil mark).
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
- **The training bar (15 Dec.):** whether its pieces read as how far you have come, at 112 px wide in the practice
  list, in both themes.

## Techniques and grading
- **Named patterns in Sudoku.** The check against HoDoKu (27 Nov., see tools/grade/README.md) found the app's Sudoku
  ladder coarser than HoDoKu's: the short single-number chains (Skyscraper, 2-String Kite, X-Wing), the wings
  (XY-Wing, W-Wing), the fish (Swordfish) and uniqueness patterns fall inside the app's chains and what-ifs. One
  puzzle the app grades 8.2 (a single-number what-if) HoDoKu solves with a Swordfish. Add the common ones as named
  variants (their own name, guide entry, practice and price); fish need their own search, the others are short chains
  the app already finds. Suguru has them since 28 Nov. (a Suguru fish was counted and dropped).

## Statistics
- **`realpath.js` gives other results on a busy machine.** Its pool of puzzles is generated with a budget in
  milliseconds (`generateGraded`'s `budget`), so a loaded machine makes other puzzles, and the checks move with it: on
  18 Dec., with the same model, one TV evening moved Skill 0.124, 0.016 and 0.058 on three runs, and a new player's band
  after 10 games held the settled Skill on two of them. It should give the same puzzles on every run (a
  budget in tries, or a pool kept with the tools), so a change in a check is a change in the model.
- **Delete the techniques model** (`skill.js` `skTechniques` and what only it uses: `smRepertoire`, `smWeights`,
  `smSpeedShift`, the grade profile `STAT_PROFILE` if nothing else reads it), once the struggle model has run a few weeks
  without a reason to switch back. Kept until then so Debug sets the two side by side.
- **Feed campaign and training finds into Skill's speed.** Today only games count. Comfortable up to reads whole games
  (their grade and struggles), so a board can add only to speed. Needs the cue factors first (how much faster a find
  is when you know which technique to look for; TUNING.md).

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
