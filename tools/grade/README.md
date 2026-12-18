# The difficulty

*Dansk: [README.da.md](README.da.md)*

The grade is built in three layers, so the numbers can be calibrated without touching the code.

1. **Features** (`web/shared/js/tutor.js`, `java/src/SuguruTutor.java`). The simulated solver finds the easiest next number
   and describes the hardest pattern on the way there: technique, visibility (shape, how full the area is), memory,
   length, the number of places to make progress, techniques inside a what-if, and the features below.
   `solveProfile` (`grade.js`) adds what needs several placements: whether the pattern has been used before, and how far
   into the puzzle the step is.
2. **Weights** (`tools/grade/weights.json`). All the numbers, and nothing else. `gen.py` writes them in between the markers
   `<gen:weights>` in `web/suguru/js/gradew.js` and `java/src/SuguruGrade.java`.
3. **Effort** (`stepEffort` in both files). Each step costs `1 + recognition + memory + length + overview +
   along the way + pencil terms`. The puzzle's grade is the heaviest step plus an addition for the amount of heavy steps
   and for the heavy part coming early.

## The scale

The grade goes from 1 up to `cap` (19.9, a safety ceiling; 14.9 until 14 Dec. 2026). Until 20 Nov. 2026 it stopped at 9.9, but then the hardest
puzzles without pencil bunched up at the ceiling. Uncapped, the 142 test puzzles go up to at most 10.1 with pencil and
12.6 without. There are still 9 named levels: level 9 (Diabolical) covers everything from 9 up, and a puzzle above 10
counts as the top of level 9 when new puzzles are chosen.

## The aids: one seam (17 Dec. 2026)

What an aid does to the grade belongs to one aid model (`AID_MODELS` in `grade.js`); `aidModel` in `weights.json` names
the active one. There are two:

- `price` (active since 17 Dec. 2026): the effort no aid changes, plus one price per technique and aid (`aidPrice`:
  `none` without pencil, `diff` what the pencil saves; with pencil = none − diff; techniques by their id in the
  technique table, the same for all their methods). Sudoku stays on `terms`.
- `terms` (beside it; active until 17 Dec. 2026): the pencil terms below, term by term and technique by technique.

Both treat Suppose the same way: the pencil's numbers, then Suppose's cut. The rest of the grade knows nothing of the
aids:

- The aids are `none` (no aid or colours, the default), `pencil` and `suppose`; `true` and `false` still mean with and
  without pencil.
- `stepEffort(s, aid)` adds the terms in a fixed order (the same in Java). The ones an aid changes (memory and the pencil
  terms) come from the model's `weights(T, aid)`, and the model's own price per method and aid, `aidT`, is added last
  (0 in `terms`), so a model that prices each technique per aid fits without changing the order.
- `gradeFromSteps(steps, aid)` is one loop for every aid; the model may adjust a step's effort at the end (`adjust`:
  Suppose's cut). The grade with pencil carries the one without as a whole object (`np`) and the one with Suppose as
  a number (`sg`).
- A stored game keeps its grades as fields (`value`, `np`, `npk`, `npl`, `sg`, `peak`, `load`). Only `gradeOf(x, aid)`
  reads a grade, of a puzzle or a game, and only `gradeFields` writes a game's, so how grades are kept is known in
  those two places. A played game counts by the grade of how it was played (`gradeFor`: with pencil from `PEN_MIN`
  notes, the setting or Autopencil; Suppose by its own grade; otherwise without pencil), and the statistics read it so.
- The route never depends on the model: the tutor compares what-ifs with the memory weight that no aid changes
  (`mem`, 0.3), so a model can move grades, never a route, a hint or a judged move.
- `features.js` prints every model's fit side by side, whichever is active, so a new model is tried by adding it to
  `AID_MODELS`. Java has both (`aidWeights`); `gen.py` refuses an active model Java does not have.

**The prices, fitted (`fitprice.js`, export of 17 Dec.).** The route does not depend on the aid model, so each puzzle
is solved once and graded again for every try. The prices without pencil were fitted for the techniques that are the
heaviest step in 20 or more clean games played without pencil (neighbour elimination, pairs, triples, the first two
chains); the rarer ones share the price below them. In sample they help a little (r 0.614 / 0.722 against 0.603 / 0.739
with every price at 0, on 345 games recorded without pencil / 99 from before). On games they were not fitted on, they lose
in all four checks: fitted on one set and tried on the other (0.691 against 0.739; 0.556 against 0.603), and on alternate
halves of the recorded games (0.579 against 0.604; 0.591 against 0.603). The fitted prices also disagree from set to set
(neighbour elimination +0.7 on the recorded games, −0.6 on the older ones), which looks like your learning, not the
puzzles. So `none` is 0: **without pencil, the grade is the effort itself.** `diff` has no games to be fitted on (one
clean game with pencil since 20 Nov.); it keeps the grade with pencil where `terms` has it, as the median over the
puzzles whose heaviest step with pencil is of the technique: pairs 0.5, triples 0.6, the short chains 0.8, nothing from
the longer chains up. That nothing is not measured: `terms` grades those techniques with pencil at the plain effort
(its first weights were fitted on early games played with pencil on chains and what-ifs, and the cost without pencil
was added on top), so keeping that level leaves no saving. Decided 17 Dec.: keep today's level, not today's difference
(1.3 to 3.2), until games with pencil show what it saves; the pencil cannot make a step harder, so 0 is the floor. Switched on 17 Dec. (`fit` 20; side by side `price` follows your times better, r 0.603 / 0.739 against 0.587 / 0.687). Of
489 puzzles: without pencil 368 keep their grade and the rest go down (a tenth by 1.4 or more, at most 3.5: the chains
and what-ifs, where `terms` adds the most); 100 change band. With pencil 330 keep it, the median moves 0, but a tenth go
up by 0.4 or more (at most 1.7: pairs and short chains where many cells keep several options or the pattern rests on
earlier eliminations, which `terms` gives a larger saving); 54 change band. Of your 490 games against build
2026-12-14a: 91 changed grade (89 down, median −1.0), 72 band; the games from before pencil use was recorded kept
theirs. Not tested: the three hardest what-ifs (what-if with singles, both ways, what-if with techniques), with one
recorded game among them.

## Pencil

This section describes the `terms` model (Sudoku's, and Suguru's beside the active `price`). The pencil terms are in `weights.json` as two things per term and technique, and `gen.py` writes the two grades:

- `none`: the numbers without pencil (terms not listed are 0)
- `diff`: how much the pencil takes off (an educated guess from 20 Nov. 2026)

```
without pencil = none
with pencil    = none - diff
```

A game is stored with the grade with pencil at 3 or more notes, otherwise without; games from before pencil use was
recorded take the grade without pencil. By default the app shows the grade without pencil. The grade with Suppose
starts from the one with pencil (below).

History: until 17 Dec. 2026 there was a third grade, *as you used to play*: the mixed way of the first games (what-ifs
and chains over two-option cells with pencil, triples sometimes, the rest without), which the first weights were fitted
to. It was the `base` both grades were derived from, with an `anchor` per technique (the share played with pencil), and
old games took it. It went because only three ways of playing remain (no aid, pencil, Suppose): `none` is the old
`base + anchor × diff`, so the two grades kept their numbers. Old games moved to the grade without pencil (114 games in
the exports to 17 Dec.: median change 0, mean +0.43, 28 changed band; it followed their times less well, r 0.687
against 0.739). The solver's price for comparing what-ifs (`whatIfCost`) had used it too; it now uses the memory weight that
no aid changes (`mem`), the same numbers, so no puzzle changed grade (for a day it used the grade without pencil, and 3
of 490 puzzles moved by 0.2 to 0.7). Before that, at first the grade with pencil was the anchor (an
addition without pencil); 96 clean games fitted worse with the additions (R² 0.58 against 0.60), so the anchor was moved
to without pencil, which squeezed the scale with pencil, because the hardest games were in fact solved with pencil.

| Term      | Feature                                                                    | `diff` (without minus with pencil) |
|-----------|----------------------------------------------------------------------------|------------------------------------|
| `mem`     | things kept in mind at once, `w * log2(1 + n)`                             | 0.2 from pairs up (base 0.3)       |
| `tech`    | the cells' options must be remembered                                      | 0.3 to 1.5 per technique           |
| `multi`   | cells with several options left after the elimination, at most 1 in total | 0.25 per cell                      |
| `trial`   | what-if from a cell with 3+ options: the eliminated number must be remembered | 0.3                             |
| `built`   | the pattern builds on earlier eliminations, `w * log2(1 + n)`             | 0.4                                |
| `repeat`  | the same pattern as at an earlier placement: saves `w * recognition`      | 0 (prepared)                       |
| `partial` | partial triple ({1,2},{2,3},{1,3}) instead of three equal cells           | 0 (prepared)                       |
| `len`     | what-if: the length of the whole reasoning, `w * log2(length)`; the assumed numbers must be remembered | 0.2 for what-ifs (a guess, Nov. 2026) |

`trial`, `built`, `repeat` and `partial` are computed for every step in both JS and Java, also when the weight is 0, and
the parity test compares them step by step.

## What-ifs: the length decides, not the kind

The four kinds of what-if (single-number, with singles, both ways, with techniques) are compared on effort, not on kind.
Hints, the route analysis and the grade choose the what-if with the least effort (`whatIfCost` in `tutor.js`, the
grade's terms that no aid changes): recognition + the length of the whole reasoning (the steps it builds on, the
assumption and the chain's relevant steps) + the price per link + the techniques inside the chain + memory (`mem`). So a short what-if with a
pair beats a long one with singles. Competing what-ifs with techniques are searched only with techniques up to triples
inside and only so far that they can become shorter than the best other one. A step in a what-if with techniques that
gives a contradiction straight away is taken first in the first three steps, so the short reasoning is found.

**A price per step (14 Dec. 2026):** `link` is 0.1 for the four kinds, on top of the length's `log2`. The log alone flattens
out: a what-if of 30 steps cost hardly more than one of 10, so puzzles with the longest ones were graded about as chains
are (medians with pencil on 90 hard Suguru puzzles: chains at most 6.7, a tenth of them above 7.8; 11 to 16 steps 7.7).
With it, and the simple moves below, the same puzzles are at 6.8 (2 to 5 steps), 7.8 (6 to 10), 8.6 (11 to 16) and 10.0
(17 and more). It is a judgement, not a fit: only six
played games had a what-if of six steps or more, two of them with hints and none with its moves stored. The grade with
Suppose takes half of it off (`supCut` in grade.js).

**The simple moves (14 Dec. 2026):** inside a what-if, neighbour elimination (Sudoku: locked candidates) is a simple move like
the singles, not a technique. The what-if with singles uses it (`within` 2 in the technique table), it adds no `inner`,
and a what-if is "with techniques" only when a pair, a triple or a chain carries it, whichever search found it (`tryTech`
in `tutor.js`). Both ways follows singles only.

`inner` was lowered in Nov. 2026 from 0.6 to 0.25: a pair inside a short what-if must not cost more than many steps.
In the route analysis the four kinds are one tier when a move is compared with the easiest at that moment.

## The next number by price (25 Nov. 2026)

The simulated solver no longer takes the easiest technique first. It takes the cheapest way to a number, priced with
`whatIfCost` (the same terms as `stepEffort` without pencil: recognition, length, techniques inside, memory). It
still tries the techniques from the easiest, but once a way is found, harder techniques are searched as long as their
floor (the method at its shortest) is below its price. Steps that only remove options are applied in full and searched on
from there (as before), and where they lead is compared with harder techniques that give a number directly. A way's price
is its dearest step. `link` (per technique) adds a price per link beyond the first: 0.1 for the what-ifs, 0 for the chains until the times support it.
The what-if searches get the price found as a cap, so kinds that cannot get under it are skipped and runs are cut at
about twice the links they can afford. JS and Java do the same, and the parity test covers it.

**Region shapes:** a cell that touches every cell of a region one smaller than its own region is a single of its own kind
(`shape`, score 0.5). It builds on nothing on the board, so it has no dependencies inside what-if chains. Since 15 Dec.
2026 it is a method of the singles' unit of its own (technique 20, `regionShape`), with the naked single's price and
`naked` (the grade's share of naked steps counts it), so grades did not move; it has its own name in hints and a guide
page. Before, it was counted as a naked single (technique 0).

**The mixed pair (26 Nov. 2026):** a naked pair's targets are split by how they see the two cells. A target that touches
both, or shares a region with both, belongs to the ordinary pair (technique 3, level 3). A target that sees one cell
through its region and the other only by touching belongs to the mixed pair (technique 14, level 4), which is harder to
spot. In one player's moves a mixed pair took a median 69 s against 16 s for a pair the target touches (9 and 5 moves).
Its recognition is set between the pair and the triple (2.6); the fit (r 0.744) hardly changes between 2.2 and 3.4,
because the cheapest way seldom needs it (5 of 7,421 steps in 249 puzzles). Sudoku cannot have it: there a cell that
sees both cells of a pair always shares one house with both. The levels from triples up moved one up (triples 5, chains
6-8, what-ifs 9-12, 13 = cannot be done); the time curve uses a rung per level (`calL` in `calib.js`: the mixed pair 3.5,
the rest as before), so the expected times of the other techniques did not change.

**The mixed triple (28 Nov. 2026):** the triple split the same way. A target that sees the three cells in different ways
(some through its region, the rest by touching) belongs to the mixed triple (technique 15, unit 14, rung 4.5 between the
triples and the chains). Recognition 3.4, between the triple (3.0) and the chain's longer forms. The solver uses it 6
times in 253 test puzzles; before, those steps counted as ordinary triples. Suguru only, for the same reason as the
mixed pair. Its reference time is the nearest fitted level below plus the slope times the log of the rung ratio
(`fit_reference.py`), until enough games have it.

**The short single-number chain (28 Nov. 2026):** the three-link chain (two regions where a number has two places, one
touch between them) is its own method (16) inside the single-number chain's unit (code 6), not a unit of its own. It
was 75 of the 92 single-number chain steps in one player's games, so the chain's numbers were mostly its numbers. The
solver tries it before longer chains (technique 7 starts at four links in Suguru), weight 19 against 20, priced by
length like the chain. Grades: one of 253 test puzzles moved from 7.3 to 7.2, because finding the shortest chain first
gave an easier route. Sudoku keeps one chain (there the three-link forms are skyscrapers and kites).

**The nook (28 Nov. 2026):** a cell x that touches every cell of a region but one, y, while x's own region is no
bigger, has the same number as y: x's number is one that region holds, and every other place there touches x. Each
keeps only the options the other has. Method 17 in neighbour elimination's unit (code 2), Suguru only; the pairs
follow from the shapes, so both tutors list them once per board. Counted before it was added: with only
the singles it gives a number at 286 of 930 basic steps in one player's 243 puzzles, and it made a chain or a what-if
unnecessary at 45 of 226 hard steps in the test puzzles (9 of 113 in the player's). Its recognition is neighbour
elimination's (0.6): the fit on the 128 games without pencil was 0.469 at 0.6 and 0.475 at 2.2, so the times cannot
tell, and it is as quick to spot. Grades: 86 of 252 test puzzles changed, 71 down (35 by a whole grade or more), 15 up
by at most 0.4; the mean fell from 5.83 to 5.46. `fit` went to 14. It has training of its own (14 Dec. 2026, the
method flag `train`): boards where neighbour elimination gives no number without it. The Java grader now takes the pattern flag from the
table (`METHOD_PATTERN`) instead of a list of technique numbers.

**XY-Wing and W-Wing (28 Nov. 2026):** named the way the short chain was, as methods of their chains' units (Suguru
only; Sudoku keeps them inside its chains for now). XY-Wing (18, unit 7) is the two-option chain with three strong links,
three cells; the two-option chain (8) then starts at four in Suguru (with two it is a pair, found earlier). W-Wing (19,
unit 8) is the mixed chain of one shape: x=y in a cell with options x and y, y between its two places in a region, y=x
in a second cell with the same options (`isWing` in both tutors, from the chain's path).
The mixed chain (9) leaves that shape out in the tutor, so a step is not listed twice. Weights 21 and 23, between the
chains' (20, 22, 24); recognition as their chains. In 253 test puzzles the solver uses XY-Wing 14 times and W-Wing once;
4 grades moved down by 0.2–0.3. Before they were added the counts were: XY-Wing gave a number where the short chain did
not at 4 of 113 hard steps in one player's games (14 of 226 in the test puzzles), W-Wing at 5 (11).

## The technique table (27 Nov. 2026; everything about a technique since 28 Nov.)

`tools/grade/techniques.json` is the only place that knows the techniques: their order, their facts and their texts.
It has three parts:

- **Units**, what a player learns and what the app shows as a level: a `code` that never changes (the level numbers of
  26 Nov. 2026, frozen), an `id`, a `family` (basic, chain, whatif), a `rung` on the time curve, the flags `train`
  (trained on boards that start where it is next: pairs and up), `learn` and `rare`, `tries` (something to try in
  Suppose, so its training begins with the try itself: 1 a what-if, 2 a chain or both ways), `games` if only some games have it, and its `methods`. Their order in the list is the order from
  easy to hard. Code 13 (`guess`) means "cannot be done without guessing" and ranks after every unit. Per game, `band`:
  the grade band where the unit is typical (the generator starts a band's search from the first unit that reaches it,
  `TT.start`; the campaign and training look for its boards there, `TT.band`). `variant`: a form of the unit before it
  (the mixed pair and triple), which a band's search does not start from. (Until 11 Dec. 2026 also `drill` and a
  drill board's `par`.)
- **Methods**, what the solver finds (the technique numbers 0-19, only ever appended to): the engine's `weight` and the
  flags `pattern` (a shape in the board: visibility counts), `inner` (allowed inside a what-if with techniques), `chain`,
  `byLength` (priced by length), `within` (for a what-if: the unit it may use inside) and `train` (training of its
  own, though its unit has none: the nook; `TT.targets` lists all that is trained). A method's text `said` is its name
  inside a sentence ("the nook").
- **Texts** per game (`texts.suguru`, `texts.sudoku`): each unit's `name`, `info` (one line) and `tip`, each method's
  `label` and `desc`, and the name of guessing. English; the Danish is in
  `web/shared/js/lang/da.js` with every other text, and `tools/check_lang.py` reads the table's texts as used. The app
  asks `TT.name`, `TT.lower` (the name inside a sentence), `TT.info`, `TT.tip`, `TT.label` and `TT.desc`.

`gen.py` writes the table and `techs.js` (the questions, `TT`) into both `gradew.js` files, and the same data as
constants into `SuguruGrade.java` (with `rank`, `harder`, `max` and the rest written by hand next to them), the Suguru
names and texts included, with their Danish from `da.js`, so the booklet names a technique as the app does. The rule:
**a code is a name, not a position.** No code compares codes as numbers; it asks the table: `TT.rank`, `TT.harder`,
`TT.beyond` (harder than the singles), `TT.max`, `TT.list("train")`, `TT.family`, `TT.rung`, and `TT.num` for the
number shown to the player (the unit's place in that game's order, so Sudoku, which has no mixed pair, shows triples as 4).
Stored data (games, campaign, training) keeps the codes, so a new unit needs no migration.

**Adding a technique:**
- *A variant of one the player already knows:* a new method (the next number) in that unit's `methods` with its texts,
  a finder in the tutor (`FIND` in tutor.js, `find` in SuguruTutor.java), and its row in `weights.json`.
- *A new unit:* the next free code (15 and up), placed in the list where it belongs, with its band and texts per game
  (and `train` if it is trained); `gen.py` refuses a unit without them. Then the Danish (`check_lang.py` lists what is
  missing) and the guide (its words in `web/shared/js/guide.js`, its board in `tools/guide/positions.json`). Tested on a copy (27 Nov.): splitting the hidden pair into its own unit after the pairs
  needed no code change; JS and Java gave the same grades on all 249 test puzzles, one 4×4 puzzle got another grade,
  and the generator made puzzles for the new unit.
- **One solver in JS:** the tutor finds the steps for the hints, the route and the grade, and its ladder (`rate`)
  tells the generator whether a board can be solved up to a target. A puzzle's technique is the hardest on its
  cheapest route (`grade.tech`, `techOf` in grade.js), so the label, the stored game and "require a technique" agree
  with the hints. Suguru's own rater (about 500 lines) went on 28 Nov.: the same puzzles for 96 of 102 test requests
  (it and the tutor disagreed on a few boards, e.g. whether singles alone solve one), at about the same speed up to
  band 8 and about 15 % slower at band 9. Java's went on 15 Dec.: it generates with the same ladder
  (`SuguruTutor.rate`), so the same seed gives the same puzzle in both (the parity test, below).
- `python3 tools/check.py` keeps it so: no code, in the apps or in `java/src`, puts a technique code in order as a
  number (a line that must, an old numbering, says why with `numeric:`), the table complete, and the rest of the foundations (see the script).

## How to calibrate

1. Export the statistics from the app (Settings, "Export statistics") and put the file somewhere outside the repo.
2. `node tools/grade/features.js export.json > games.csv`
   One line per game with time, help, pencil use, both grades and each term in the heaviest step with and without pencil.
   The summary (stderr) shows how well the grade follows log(time) for clean games, split by pencil use, and the same
   for every aid model side by side. `node tools/grade/fitprice.js export.json` fits the `price` model's prices and
   checks them on games they were not fitted on; it proposes `aidPrice` and changes no file.
3. Try a proposal without touching the app: copy `weights.json`, change the numbers, and run
   `node tools/grade/features.js export.json --weights proposal.json > /dev/null`. Compare the summaries.
4. Once games with recorded pencil use have come in, `diff` can be fitted directly (the difference between games with and
   without pencil on the same kind of puzzles).
5. When a proposal is better: edit `weights.json`, raise `fit` (so stored games and puzzles are regraded), and run
   `python3 tools/grade/gen.py`.
6. Run the parity test, so JS and Java still give the same grade and the same features for each step:
   `node tools/grade/parity.js 60` (needs Java; JAVA_HOME or `java` on the PATH). For 60 seconds it makes puzzles with
   the app's code, sizes 5×5 to 8×8 and every technique as target, and compares Java's answers line by line: the
   puzzle made from the same seed, the ladder up to the target and up to the top (level and moves per method), and
   the grade with every step's features. It exits with 1 on any difference.
   `python3 tools/grade/gen.py --check` fails if one of the files does not match `weights.json`.

A new feature needs code: compute it in `build` in both tutors (or in `solveProfile` if it spans placements), add a term
to `stepEffort` in both files, a row in `weights.json` and `gen.py` (`PEN` or `SCALARS`), and an explanation in
`penReason` (`web/shared/js/play.js`). Set the weight to 0 first and check that no grade changes; then the feature is
cleanly added.

## Checked against HoDoKu (Sudoku, 27 Nov. 2026)

108 Sudoku puzzles from the app's generator, 12 per grade band, were graded by HoDoKu 2.2.0 (`/bs`, its level and
score). The scripts are in `hodoku/` (`gen.js` makes the puzzles, `compare.py` runs HoDoKu and compares; the jar is not
in the repo). Neither grader is the truth: this shows where they agree, not which is right.

- **The order agrees overall:** Spearman 0.92 between the app's grade and HoDoKu's score. Band 1 is HoDoKu's Easy,
  bands 2–4 its Medium, band 5 mostly Hard, bands 6–7 Hard to Extreme, bands 8–9 Extreme.
- **Within a band they do not agree:** Spearman between −0.54 and 0.55 per band (about 12 puzzles each, so mostly
  noise). The agreement comes from the technique ladder; the fine order inside a band is where the app's weights
  (fitted to one player's times) and HoDoKu's fixed step scores differ, and only times can say which is better.
- **The techniques line up:** the app's levels 1–5 use the same techniques as HoDoKu (singles, locked candidates,
  naked pairs, naked triples). Where the app needs a single-number chain, HoDoKu mostly uses Skyscraper, X-Wing or
  2-String Kite; a bivalue chain is mostly W-Wing or XY-Wing; where the app needs a what-if, HoDoKu uses long chains
  (AIC, nice loops, XY-chains), and sometimes a fish: one puzzle the app grades 8.2 (single-number what-if) HoDoKu
  solves with a Swordfish and calls Hard (600).
- **So the app's ladder is coarser:** HoDoKu's named patterns (fish, wings, the short single-number chains, uniqueness)
  fall inside the app's chains and what-ifs. That matters for teaching (players know the names) and for the grade of
  puzzles a fish solves.
