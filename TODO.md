# TODO

Open work only. When something is built it leaves this file (the changelog has it). Numbers that still need setting
from data are in [TUNING.md](TUNING.md). Each item says what is wrong today and what it should become; how to build it
is left open unless that matters. The aim, the rules and the words used are in [CLAUDE.md](CLAUDE.md).

## Next: training (talk of 3 Dec.)
Decided in conversation; not built yet.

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
  - **Judged by consistency, not speed:** whether you find it every time, without help and without getting lost (as the
    steadiness per technique in the statistics). No par times, no rating by time.
  - **Hard techniques in parts, where it makes sense, in reverse order** (backward chaining: each part leads to one you
    already master): first conclude (the chain or what-if is shown: what does it prove?), then follow (the start is
    given: follow the links to the end), then spot (find where one could start, then do the rest). Pairs and triples
    are trained whole.
  - **No pencil marks filled in:** if you need them, you add them (so training needs the pencil), or you practise a
    smaller board.
  - **Material:** generated boards, and the positions from your own games where you missed the technique (the solved
    page's note on a missed pattern).
- **What goes:** the five practice games (Cascade, What changed?, Sweep, Count them, Quick call) and the drills for
  singles and neighbour elimination. Speed comes from playing games slightly below your level (Relax), not from drills.
- The campaign counts training boards towards a new try (a fifth each, since 9 Dec.); keep that when training changes.

### Material: the nook (Suguru)
- **Why:** the nook is a step on the easiest route in 88 of the 252 test puzzles (35 %): 141 numbers, about one in
  eight of the steps beyond singles. Neighbour elimination's drill leaves it out (`noDrill` on method 17), so it has no
  practice of its own; the guide has its page.
- **Two forms, as levels of one exercise:**
  - **See the shape:** a board with its regions and no numbers (or a few). Tap the pairs of cells that must be the same
    number; each pair is one find. It is a shape you can learn to see at a glance, before any number is placed, as in
    a game where e4 = 5 gives d2 at once.
  - **Use it:** a board from a game where the nook gives the next number. Place it (one find).
- **Where:** its own entry in Practice under neighbour elimination's unit, its finds counting for that unit in the
  statistics. Its boards from the drill generator (`drillApps` with only method 17; the shape form needs regions only).
- **Judged by consistency,** as all training. Its logged finds can also give the nook its price (TUNING.md).

### Material: the chains and what-ifs
- Levels 6–12 (the three chains and the four what-ifs) can be practised on training boards, but have no drills. They
  are trained in parts, in reverse order (conclude, follow, spot; see above).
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

## Check on a real phone
Everything below was checked on a simulated phone (Chrome, 390 px, 4× slower CPU) only.
- **The solved page opens complete** (9 Dec.: the route analysis's helper is kept for the session). Before, it filled
  in late after every game; the network part of starting a helper could not be measured here. If it is still late,
  time it on the phone.
- **The board's tools:** tapping a pencil mark to colour it (a mark counts within a quarter of a cell of its middle; on
  9×9 Sudoku the marks are close), the tools row with six buttons, Suppose's frame and bar (the first way's numbers sit
  in a chip over the top-left pencil mark).
- **Long games:** the race chart and the strip of moves in Go through your game (80 moves is 4 px a move), and the long
  what-ifs in stages (a 26-step one is 14 pictures).
- **The look:** the reach's soft band (faint by design; too faint?), the seal with a three-digit Focus, the charts'
  nearest-point taps, the colours in both themes: the errors' deeper red next to the stamp's red, and the board's
  reasoning (teal) next to the screens' "better" (green), ΔE 9 apart.
- **The first reading of the games** after an import or a new build.

## The guides and the help: rewrite them
- **The guides are hard to read** (the technique guide, and the help for the pencil, the colours and Suppose). They
  should read as a player's explanation, short and in order, with the drawing doing most of the work.
- **The guide names cells by coordinates** ("e4 gives d2": 97 frames, about 290 cell names, in both languages).
  Following coordinates on a small drawing is work; the text should point at what the drawing shows (the marked cells,
  the colours) instead.
- **The chain hints are too hard to understand:** they should make clear what a link says and how a chain ends in a
  number.
- **The arrows say the wrong thing.** An arrow reads as "this follows from this", while most links in a chain hint mean
  "these two exclude each other" (both cannot be the number) or "one of these two is it". The drawing should show
  what each link means, so a chain can be read off the board without the text.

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
- **Feed drills, campaign and training boards into Skill.** Today only games count. Needs the cue factors first (how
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
  only 8.5 s, the record only 3 s. Worth a look if the history grows a lot.

## Small fixes
- **A shared link with a broken code does nothing.** `openFromHash` (main.js) decodes the address before its `try`,
  so a link with a bad `%` sequence (`#SU1-%E0`) throws and nothing is shown. It should say the code could not be
  read, as a pasted code does.
