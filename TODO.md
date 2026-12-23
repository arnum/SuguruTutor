# TODO

Open work only. When something is built it leaves this file (the changelog has it). Numbers that still need setting
from data are in [TUNING.md](TUNING.md). Each item says what is wrong today and what it should become; how to build it
is left open unless that matters. The aim, the rules and the words used are in [CLAUDE.md](CLAUDE.md).

## Simplify the terms
- **Think through the complex terms, one by one.** [TERMS.md](TERMS.md) has every term in one line what and one line
  how; nine do not fit in their line, and "usual", "a long search" and "level" each mean several things (its last
  section lists them with the question to ask of each). For each part of a complex term: what does it buy, measured, and
  can it go? A term that is simplified gets its line rewritten there.

## Check on a real phone
The first two were checked on a simulated phone (Chrome, 390 px, 4× slower CPU) only. The rest have been played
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
- **The hints on pencil marks (22 Dec.):** whether the first picture (blue cells, how many marks can go) is enough to find
  the step yourself, whether the blue is seen among Autopencil's marks on a phone, and whether one step per hint feels
  right when several easy ones come in a row.
- **The new guide (14 Dec.), and the help for the pencil, the colours and Suppose:** whether a new player can follow a
  technique from its pictures, whether a chain's second and third picture (the one way and the other) are clear, and how
  the list and the boards look on a phone, in both themes.
- **The training of the what-ifs, the chains and both ways (14 Dec.):** whether the line over the numbers is enough to
  know what to do, whether the blue cell is seen when the other way is yours to find, and whether the line with Show the solution is seen under the tools.
- **Suppose (23 Dec.):** whether it goes on when a number is tapped at its lower edge, and whether its buttons under the tools are
  found.
- **The statistics (22 Dec.):** whether the technique list, the Curiosities and the character sheet read well at phone width in
  Danish, in both themes, and how long Statistics take to open the first time after the update.
- **The update and two windows (23 Dec.):** tried in Chrome only. On the phone, and in Safari: the step from 2026-12-18b, the app
  put away and taken up again, and a copy open in the browser beside the one on the home screen.
- **The training bar (15 Dec.):** whether its pieces read as how far you have come, at 112 px wide in the practice
  list, in both themes.

## Play
- **The same error costs one hint.** With a wrong number on the board, every tap on Hint says the same sentence and
  counts as a hint, and so does every Check for errors (four taps and two checks: six hints). Nothing new is told, so it
  should count once, until the board changes. The same for a right number's mark that is missing. To decide first: should
  all help before your next number count as one hint? Then each step of a hint on pencil marks no longer counts by itself,
  and this is solved with it.
- **To decide: what Autopencil does with a cell you have marked yourself.** Switched on, it keeps the marks you have there and
  hides the rest (decided 17 Dec.), so a number can be missing that you never ruled out. It could fill in everything but
  what you took away: one rule for what a missing mark means, the same as the hints', and `autoX` is no longer needed.
- **One Danish word for one thing.** Pencil marks are "noter" in the pencil's help and "mærker" in the hints, and "note" is
  also the debug note: "mærke" everywhere. "Celle" is left in about eight lines beside "felt": "felt" everywhere.

## Techniques and grading
- **Named patterns in Sudoku.** The check against HoDoKu (27 Nov., see tools/grade/README.md) found the app's Sudoku
  ladder coarser than HoDoKu's: the short single-number chains (Skyscraper, 2-String Kite, X-Wing), the wings
  (XY-Wing, W-Wing), the fish (Swordfish) and uniqueness patterns fall inside the app's chains and what-ifs. One
  puzzle the app grades 8.2 (a single-number what-if) HoDoKu solves with a Swordfish. Add the common ones as named
  variants (their own name, guide entry, practice and price); fish need their own search, the others are short chains
  the app already finds. Suguru has them since 28 Nov. (a Suguru fish was counted and dropped).

## Statistics
- **"Your normal" is too narrow in the first games.** It says 8 in 10 of your times lie in it, and it holds 63 to 73 % in games 4 to
  16, as it is drawn from three or four paces. Start from a typical player's spread, which yours outweighs as you play, as
  Skill's curve does; for the time only, as Focus's 100 is your own usual. How wide: TUNING.md.
- **An improvised game can still set two records** in Curiosities (the longest chain, the longest search that ended in a find),
  though it does not count in the techniques. "A find you proved yourself" is filtered in four places (`statLearnTechs`, `sgAdd`,
  `cuFind`, `firstFind`), and one was forgotten: it should have one owner that all four read.
- **Records say "0 numbers placed" right after a game,** while its moves are still being read (seen with one game; with
  many, the last one is missing from the count). It should wait for the analysis, or count the numbers without it.
- **A changed number in the statistics model does not rebuild the record.** `smFingerprint` holds every number of the Skill models
  (`SK`), but only the version of the rest (`SM.V`): change `SM.WIN`, forget the version, and the old record stays. It should
  hold all of `SM`, so there is nothing to remember.
- **Show the marks you take away.** Since 22 Dec. they are stored with their time, and nothing shows them. The route analysis
  should say when you found a pair, not only when you placed the number it led to, and with Autopencil which marks you
  missed. Then a find with the pencil can be timed to the mark instead of the number. Needs some games played with a
  pencil first (the exports to 17 Dec. have one).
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
  every game is graded again and its route analysed); a new statistics model (`SM.V`) or a new constant in Skill only
  rebuilds the record, and a new move judgement costs nothing. With 243 games on a 4× slow device: both about 11.5 s, grades only 6 s, routes
  only 8.5 s, the record only 3 s. Worth a look if the history grows a lot. On a real phone (11 Dec.,
  405 games) the record-only rebuild was fine; check the regrade and the new route analysis there at the next build
  that changes `GW.fit`.
