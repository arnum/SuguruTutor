# Changelog

Newest first. Each heading is the build: the date of the release and a letter per release that day. The settings show
the build you have. Before 22 November there were no builds, so those headings are dates, worked out from the
timestamps of work files and screenshots. A change may be a day older than shown, and those days list only the main
changes.

## 2026-12-23a

### Changed
- **The techniques show what they cost you, not how often you find them.** You find nearly every technique 98 to 100 %
  of the time, so that column said nothing. Each technique now has three numbers: your usual time for it, how often you
  get **stuck** in it, and the time that loses you in a typical game. The bar is all the time a game goes on it. The easy
  numbers have a group of their own above the hard steps: most of the time goes there (on your record 2:18 a game for
  singles, 1:44 for neighbour elimination, 0:46 for pairs). A technique you have met under 20 times is only named.
- **"Practise next" is the hard technique you get stuck in most often,** and it is the top one of the hard steps in the
  list, by the same number. Neither how common a technique is nor the time it loses you counts, or the easy ones would
  always win. On your record: pairs, 26 % of the steps that need one (single-number chains 18 %, triples 10 %). It
  works in Sudoku too.
- **Curiosities: connections instead of single facts.** Each chart now starts with what it found, and how to read it is
  below. New, each of several things at once:
  - *Two moves decide the game:* on your record half the time goes on 2 of 30 moves.
  - *The trail of your eye:* a single next door to your last number takes 1.3 s, one five or more cells away 5.4 s.
  - *When numbers go wrong,* in three lines, by what the board needed: with a single ready 0.5 % are wrong; when it
    needed more and you searched for over a minute, 9 %. *And then:* the first easy number after a wrong one takes 5.3 s (your
    usual is 2.0 s), and while a wrong number stands, 1 in 5 of the numbers you place is wrong too (otherwise 1 in 100).
- **Gone from Curiosities:** the charts that showed nothing, or what another screen shows: Two speeds, Getting faster (2.1 →
  2.0 s), The climb, Quick and slow cells, Your longest searches, Your clock, Your week, Your next number, Your
  favourite numbers and the totals. Of the fastest solves over time only the latest is left: you beat your own 43
  times, and chance alone gives 41.
- **No Skill before there is one.** With no struggle yet, the app showed Skill 3.0, a start value, as if it were measured.
  Now it shows "–" and says what it waits for, and there is no Performance either. On your record the first 14 games
  that had them lose theirs.
- **Skill, Relax and Challenge start calmly.** Until you had both a struggle and a game without one there was no curve,
  and then those few games decided it all: on your record Skill moved up to 0.95 after one game, and Relax went *up* at
  your first struggle, 3.3 → 4.8. Now the curve starts from a typical player (comfortable up to grade 3.5) who counts as
  three games, as Speed already does with ten finds. Skill moves 0.45 at most in the first 60 games, and Relax goes down at
  the first struggle, 4.3 → 3.8. Your Skill went from 6.5 to 6.4 by it. Your first 60 seals read 0.7 lower, those after game
  200 0.1. The price: a newcomer's Skill reads too low for longer, above all a strong one's, and its range holds where they
  settle less often than the 9 in 10 it says (simulated players after 10 games: 59 to 93 %, before 80 to 98 %).
- **Your level no longer jumps when nothing happened.** A game was a struggle or not at exactly 3 × your usual hard step.
  When your usual moved by three seconds, old games on that line changed sides: on your record one easy game took the
  level up 0.41 and the next took it down 0.37. Now a game near the line counts as part of a struggle (a quarter at
  2.5 ×, half at 3 ×, 0.85 at 4 ×), and your usual is the average of the middle half of your times instead of the middle
  one. The largest move is 0.15, and 5 of your last 200 games move it more than 0.1 (21 before). The price: your usual
  hard step on 6×6 reads 107 s (115 before), so 9 more old games are called a struggle, and Skill is 6.0 (6.4 before).
  Relax and Challenge come 0.3 easier.
- **Character sheet, first in Curiosities:** how you play, as a small board. Each of its seven rows runs between two names,
  neither better than the other: *Oracle* (prove first) or *Wild mage* (try your way forward), *Cleric* or *Berserker* (slow
  down after an error, charge on), *Ranger* or *Druid* (number by number, region by region), *Dwarf* or *Elf* (stay close, jump
  around), *Monk* or *Artificer* (without aids, with), *Bard* or *Dragon slayer* (choose what you master, choose what is hard),
  *Wanderer* or *Paladin* (when it suits you, every day). A dot shows your last 50 games, and a ring all of them when they lie
  elsewhere; the name on your side is bold. It is a place, never a score, and needs no other players: each row has its own
  zero (chance, your own pace, the grade you are comfortable up to, the calendar). Nothing changes while you do not play. On
  your record, looked at every tenth game over the last 200, four of the rows never leave their cell and two change it once or
  twice. The grades you choose move: 67 % of the games you chose lay over your level, 75 % of the last 50.
- **An improvised game is recognised,** and nothing has to be declared. Some solve by trying numbers until they fit instead of
  proving each one first. A lucky guess at a hard step looks like a very quick find: a simulated player who only guesses had
  Skill 9 to 10. It is told by the mending: an error is mended with the right number, however long its trail, but a guess is
  mended with a new guess. So a game is improvised when at least five cells had a wrong number and most of them got a wrong one
  again. A game with errors that were fixed is never one; none of your 479 games is, and your Skill is unchanged. The solved page
  and the game's mark say so, and the game does not count in Skill, Focus or the techniques; its time and Performance stand. With
  every third of your games played by the guesser (two draws), your speed reads 0.4 and 0.7 of a grade too high and your level
  0.4 too low without the rule; with it both are within 0.1. It is not airtight: of the guesser's games that could count in Skill, 6
  of 26 and 8 of 18 still do.
- **The struggle curve shows each game at how much of a struggle it was,** not only at the top or the bottom.
- **The solved page is quieter.** It speaks of a technique only when a number was waiting while you did something else, or at
  your first find of it: after 20 of your latest 96 games (58 before).
- **"Your normal" shows after three games.** Before that it was a typical player's, told as yours.
- **Overview is shorter:** without the Skill chart (it is on the Skill tab) and without an average time across all sizes. The
  Skill tab is without the row for Speed; it still counts in Skill. The words for finding a technique "steadily" are gone.
- **"Range" for how sure a number is.** It was called a band, which is the word for the grade's (Very hard, Expert).
- **Calmer for a new player.** New game opens on Relax, which picks the grade, and its first grade is a typical newcomer's (2.5)
  instead of following the last level tapped in Manual (7.5 after level 8). Your own choice of mode is kept. In your first games
  the line under the numbers says which rule a red number breaks, and the empty Statistics lead to New game, not to a Hard daily.
- **Hint names the broken rule:** "Fix b1 first. The region already has 4 in b2." It said only that the number does not match the
  solution.
- **"Why 3.1?" says it first:** the hardest step, and how many steps need more than a direct number. The sum is now shown with the
  debug tools only.
- **"Debug tools" is one switch in the settings:** the debug links, the sum behind a grade and the Debug tab. It is switched on for you,
  since you have debug notes.
- **Suppose has its buttons under the tools.** They came between the board and the numbers, 100 px high, and pushed the numbers down
  while your finger was still on one: on the simulated phone, a tap low on some of the numbers ended the Suppose at once. Now
  nothing moves when it starts, what you suppose stands in one line over the numbers, and Hint can be asked: it says to end the
  Suppose first. In training the task is two lines at most.
- **What is said during a game fits in one line,** in both languages, so no button moves for it. What is said when a puzzle opens is
  a short note at the bottom of the screen instead.
- **A broken rule names both cells:** "b1 and c1 both have 4 in the same region." It named one of them as if it were the wrong
  one, which the rule cannot know. A full board that is wrong says it too, without a check. Where no rule is visibly broken it
  points to Check for errors.
- **A new player's first games:** the rules stand under the board until the first puzzle is solved, and they are about the cell in
  hand: "This region has 5 cells: 1 to 5, once each." The guide begins with them beside a solved 4×4 board. A number
  tapped before a cell says "Tap a cell first". New game comes before the daily puzzle, and Learn starts with a Relax game, as
  Practice does.
- **The daily puzzle and your own game are under way side by side.** Each has its place, from its start until it is finished, so
  one never replaces the other, and midnight changes nothing. Both are on the home screen, each with its time. The Daily card says when
  one from another day is unfinished ("From Tuesday: in progress"), and asks before today's replaces it. "Continue the old one" is
  the first choice, and the old game is only left once the new puzzle is there: a search you give up costs nothing.
- **Undo takes back every step, and only that.** It had rules of its own around Suppose. Now a step is the board and the Suppose
  as they were: an end undone opens the Suppose again. The last 20 steps are there after the app was closed too.
- **"Tap again to change it" is gone,** with its setting. A number is changed with one tap, and Undo takes it back.
- **A finished board has "Result" and "New puzzle"** where the numbers and the tools were. Closed by a tap beside it, the result could only
  be found again in the statistics.
- **Learn and Practice give the same answer** to what to practise. "The next one" on the solved page is the game its button starts;
  after a daily puzzle or a change of mode they could be two.
- **Suppose says what to do in one place,** over the numbers, from the first tap. Short notes lie across the bottom of the screen.
- **Times are written one way:** 1:25, not 01:25 in some places. The home screen says "Played 5 days in a row", since any game
  counts and not only the daily.
- **The campaign judges no time before you have a normal.** The first boards were read against a typical player's, so a new player
  could be told "Much slower than your normal" with no normal there. Until three games are played, a board solved without help
  counts, and three of them pass a step.
- **"Why 3.1?" shows only the techniques the puzzle needs.** The others are folded away under "Not needed here".
- **Import takes the file** that "Save as file" makes. Pasting the text still works.
- **Practice's button says what it does:** "Practise pairs", not "Pairs".

### Fixed
- **A new build could open as a blank page.** The app took each file from the network when it answered in time and else from the
  phone, so an old page could meet new scripts; tested from build 2026-12-18b to this one, it happened, and lasted until the
  browser's own ten minutes were over. Now a build is served whole from the phone, and a new one is stored beside it, every
  file or none. It takes over on the home screen, so you normally see it at the same visit. A mix of two
  builds that came through anyway loads itself again. The step from
  2026-12-18b to this build takes one visit more. No games were lost by it, before or now.
- **Relax and Challenge no longer go by the board you had open.** With a 4×4 loaded, the app forgot your Skill when it chose for the
  other sizes: on your record Relax on 6×6 aimed at 6.0 instead of 5.4. What to practise, the seal's line on a struggle and
  your usual times had the same fault.
- **A number kept from a Suppose no longer counts as help.** It made the game a struggle "with help" and pulled Skill down (2 of
  your games have one). The search now counts as an interrupted one, as the one after a failed Suppose already does: it is left
  out of Skill, Focus and the techniques, and stays in the time. The statistics are worked out again once.
- **Only one copy of the app is live.** With the app open in two windows, the one that saved last wrote over what the other had
  finished. Now the one you use is live. The other is covered, "Suguru is open in another window", saves nothing, and starts again from what is
  saved when you tap it. A window of the published version left open during the update spoils nothing (tried in Chrome with one game
  and a board).
- **A board solved by hints no longer looks quick.** A hint on a hard step already added your usual time for it to Performance; one on
  an easy number added nothing. Now it adds your usual pace. On your record 19 of 205 games with a Performance had hints, and the most
  any of them loses is 0.03.
- **An analysis that fails no longer keeps the solved page waiting** at "Analysing", nor the statistics. The game counts without its route.
- **A message goes when the board changes.** "Fix a1 first" stayed in red after a1 was fixed.
- **Check for errors no longer throws a Suppose away.** It asks you to end it first, as Hint does.
- **The pencil and the colours move no button.** Their bar is now under the tools; it pushed the numbers and the tools 50 px down, so
  a second tap on Pencil could hit something else. The numbers keep their height too.
- **"Route analysis" has its place from the start** on the solved page. It came when the analysis was done and pushed "New puzzle" up,
  where you were about to tap.
- **The solved page no longer opens again** when you close it just as the analysis finishes.
- **A game closed right after its last number lost its analysis** for good. Its moves are now stored with it at once, and the
  analysis is made at the next start, also for the campaign and the trials. One that fails is tried again by the next build.
- **Damaged data no longer stops the app.** One empty entry among a game's moves kept the app from starting, or the statistics from
  showing; now it is left out and the rest goes on. Stored data that cannot be read was written over at the next save; now it is put
  aside, and the app says once what it is and what it means for you. Storage in the settings can copy it or, after asking, delete it.
  Neither has been seen in your data.
- **A full storage is said** when the campaign, the trials, the training or the game in progress cannot be saved. Only the
  statistics said it. What did not fit is saved as soon as there is room.
- **Erase with Autopencil on says nothing of the cell.** It counted as ruling out every number, so Hint's next words were that the
  right one was missing. One mark taken away still counts.
- **Undo is grey when there is nothing to undo.**
- **A pause stops the game, not only the clock.** Only the board was covered: the numbers, the tools, Hint and the keyboard
  still worked, so a whole board could be solved in no time at all, and it counted in the statistics. Now nothing under the
  board can be used until you tap to go on. Check for errors, Give up and Start over in the menu end the pause.
- **Undo after more than 300 steps with Suppose.** Only the last 300 steps were kept, and Suppose lost its place among them: one
  Undo threw the whole Suppose away. Every step is kept now while the game is open.
- **Start over on a solved board** emptied it for good: no number could be placed, and Undo was off. The menu no longer offers
  Start over, Check for errors or Give up once the board is solved. To play the puzzle again, open the game in the statistics.
- **The keyboard does only what the buttons can.** Ctrl+0 (the browser's zoom) erased a number, Ctrl+1 placed a 1, Backspace
  erased with Colours on, N switched the pencil on a solved board, and the keys still wrote on the old board while a new
  puzzle was being made. Shortcuts with Ctrl, Cmd or Alt are now left to the browser, except Undo (Ctrl+Z).
- **A debug note written from the menu after the game was solved was lost** when the game had none before. It is now kept with the
  game, counted and exported.
- **A debug note closed at once** gave an error behind the scenes. Nothing was seen of it.
- **The same puzzle again is no record.** It could give "New record", though your usual grade already left such games out.
  They now count neither as a record nor as the time to beat, on the solved page, in Curiosities' fastest solves and for which
  games keep their moves. One rule on the solved page and for the moves; there were two.
- **A pause no longer covers the next puzzle.** A new puzzle started during a pause had its clock running under the cover.
- **Undo takes Autopencil's switch back.** Undone past the switch, the cells you had marked yourself were filled with every
  number, and your own marks were lost; the same when it was switched on inside a Suppose you dropped. Switching it on or off is
  now a step of its own for Undo, and a Suppose dropped has the board as it was, the switch too.
- **A wrong number brought back by Undo counts as an error again.** Erased and undone, it stood on the board but was mended in the
  route analysis, so the numbers after it were judged as if nothing was wrong. Games from now on; one already analysed stays as it is.
- **The number after "Check for errors" is yours on the final board.** It was drawn faintly, as "revealed solution" (in 6 of your
  432 games with moves).
- **A number kept from a Suppose is yours too.** On the final board it was grey, "from hints", and a lesson in the route analysis
  could say "placed with a hint" about it (2 of your games have one). One rule now says which numbers a hint placed.
- **Leaving Go through your game while it looked for the hint** gave an error behind the scenes. Nothing was seen of it.
- **A game that cannot be rated again no longer holds up the statistics.** If that happened to one after new weights,
  the statistics waited for it for ever, at every start. Now it is left as it is. (Not seen in any of your games.)
- **An export from a newer version is not taken in,** and the app says to update first. Before, it was mixed in unread. Data on the
  device from a newer version keeps its mark too, so it is not upgraded twice.
- **As an artifact, a reload keeps the whole game in progress** where nothing can be stored: the Suppose, the colours and what you
  crossed out with Autopencil were lost, and a Suppose's numbers became real.
- **Start over with Autopencil on** left the board without marks until your next tap, and the marks you had crossed out
  stayed away. Now they are all back at once.
- **A single after 6 seconds counted as "held you up".** The technique list had its own rule, 3 × your usual with no least
  time. Now there is one rule for a long search, the route analysis's *stuck*: 2.5 × your usual and at least 30
  seconds, or help. Singles go from 17 to 3 % of their steps. "Your usual" is one number too: your middle time where the
  board needed the technique. A game is judged when you look at it, so nothing has to be worked out again at the first
  start after an update.
- **A guest could cost you your own games' moves.** With the storage full in Guest mode, the app lowered your setting for how
  many games keep their moves, and your own were cut at the next start: in a test 1 of 120 was left, now all 120. The app
  never changes that setting; Settings → Storage says when the storage is full.
- **The seal praised steps that did not need the technique.** It now counts a quick step only when the board asked for it.
- **Wrong numbers are counted in one way** for the rates shown: per 100 numbers placed, without slips and without those that only
  follow from an earlier one. Before, four screens could show four rates.
- **Hints start from the pencil marks you have taken away.** They read only the
  numbers, so a pair you had crossed out was shown again. With marks on the board (yours or Autopencil's) a hint now goes one step
  at a time: first where to look (blue cells, how many
  marks can go, no technique named), then the technique and the marks that go, and a button that removes them. When a
  mark can be used, it ends with the number, as before. A step in cells where you have no marks is only shown on the way.
  Each one counts as a hint. Without marks nothing has changed.
- **A mark that should not have gone** is said first, as a wrong number is, by Hint and by Check for errors: "the mark for
  its right number is missing". Only a mark you took away counts, for this and for what a hint builds on. One you never wrote says
  nothing: whoever writes a number in its only two places has not ruled out the others there. So a hint shows a step again
  when you have only written what is left of a cell (in 18 % of the hints in Suguru, 11 % in Sudoku, with every cell written that way).
- **Quick tries count as wrong numbers.** A wrong number gone within 6 seconds is a slip and does not count, but so were 1, 2, 3
  tried one after another in a cell: the game showed no wrong numbers, and it counted in Skill. A slip is now a single one, with neither the
  number before it nor the one after it wrong. It applies to games from now on; 2 of the 84 slips on your record would not be slips by it.
- **A game analysed again lost part of what happened in it:** when you erased a wrong number, and your checks for errors. It
  happened at every change of the weights. Between two of your exports 226 games were analysed again and 34 of them
  changed: all 8 marks from a check were gone, 11 slips had become errors, and the right numbers that are not judged,
  because an error stood on the board, went from 404 to 713. Now only the techniques are rated again, and the rest of a
  game stays as it was. What is already lost in the app does not come back by itself.
- **A hint could count without being used.** If you did something else in its first 3 seconds, the app guessed from the board
  whether you had followed it, and could take a number of your own for the hint's. Now anything you do in those seconds
  closes the hint, and it does not count.
- **A hint's number follows the pencil's help too:** with the help off it leaves the marks around it alone, as your own
  numbers do.
- **A guest starts as a new player:** Guest mode opened on the mode and size you had chosen last.
- **A game with only pencil marks was thrown away without a question** when a new one was started. It had no number yet, so it
  counted as not begun. Now marks, colours, Autopencil and a board you can still get back with Undo count too.
- **A game in progress that is stored damaged** is put aside, and the app opens. Some kinds of damage stopped every start.
- **The menu's "New puzzle in the same mode" asked twice** in the timed trial, and then made nothing.
- **An import that cannot be joined changes nothing.** It could stop halfway, with the games in and the rest not.
- **A mark for a number the board already rules out** counted as one you had taken away, when you crossed it out.
- **The campaign's "at least 2 more"** counted with boards inside your normal, also before you have one, when a board counts less.
- **Start over closes an open hint.**
- **Only 4×4 games:** Overview said 0 puzzles solved. It counts all your games now, and the Games tab opens on them.
- **Sudoku showed a Skill read with Suguru's times.** It has none until its own times are fitted; its tab is called
  Techniques.
- **When the storage is full,** what can be made again goes first, and then the moves of older games a few at a time. Before,
  60 KB too much left 30 of 230 games their moves; now 212.
- **Focus waits until three earlier games are there to compare with,** also when they are spread over sessions.
- **Small things:** times are always rounded down; the numbers in Curiosities count your 4×4 games too; the Danish name
  for singles is "singler" everywhere; the time of day is gone from "What moves your Focus" (it showed nothing in your games); empty tabs say
  how many games they take; "last 1 games"; Danish lines that read badly.

### Changed (behind the scenes)
- **The marks you take away are on the record,** each with its time (`autopen.js` `markEvent`, `{x, t}` in the moves; `xs` on
  the number after them), also those taken by a hint, by a Suppose that failed or in one you keep, and those put back,
  by Undo too. Nothing shows them yet. Marks the board had already ruled out are not kept, nor the ones you write. It costs about 0.5 KB in a game with a pencil
  (simulated on 300 games) and nothing without. The number of cells with marks, stored with each number and never read,
  is gone (0.25 KB).
- **What the two games shared by copy has one owner,** `shared/js/kit.js`: the geometry, the random numbers, the rater, and a code's
  characters, check and errors. Each game's `engine.js` and `code.js` keep only what is their own. So have the median (three copies
  gone), the date as text, the lines across a chart, the buttons under a campaign board and a trial, and what a chain's two ways rest on.
- **The largest functions are split:** Curiosities into one function per curiosity over the games read once, the drawing of a board
  into its layers and what a cell shows (a table, first that applies), the buttons under the board into digits, pencil
  stake, hint line and tools, and a game's seal from what the statistics learn of it. The largest function goes from
  148 branches to 44. Nothing on screen changes: 6,300 drawings, 8,100 states of the buttons, the steps and
  pictures of every technique in 63 positions, the codes, generated puzzles, seals and Curiosities of a real record are the same to the last character.
- **`web/` is not published under a build the site already has** with other files: phones would never fetch them. `tools/live.py`
  compares with the live site itself, so it holds also when a deploy is started by hand or the one before it failed.
- **The scope of the statistics no longer swaps the list of games** while a screen is drawn. `games` is always all of them, and
  what goes by board size asks `ownGames()`; the guards that kept half a list from being saved are gone.
- **`check.py` taps with a finger:** a Suppose begun low on a number, and every message measured, in both languages.
- **`check.py` opens the app twice, and updates it from the published version,** in Chrome: two windows on one storage, and the build on
  `origin/main` with a window left open and played on in.
- **Every new puzzle starts in one function,** `beginGame` (`newgame.js`): it asks, and `loadPuzzle` then makes the room. The two games are
  stored together, or not at all when the storage is full. Tried with 4,400 random steps in both games (new, daily, campaign, trial,
  code, midnight, restart, a full storage): no game with anything done on it went missing.
- **The checks hold on GitHub's machine too.** The first push of this build was stopped there. `check.py` started all 34 test runs at once, and
  on few processors their waits ran out; now as many run at a time as there are processors. And the update test's server compared files by
  their date, to the second, so on a fast disk the second build looked like the first; now it always answers with the file.
- **`check.py` finds a name used twice.** All scripts of an app share one namespace, so a second function of a name replaces the
  first without a word. It happened while splitting Curiosities.
- **Five new test files:** your data through every version, an import and a full storage (`data.js`), codes and generators (`kit.js`),
  the drawing (`draw.js`), Curiosities (`curios.js`), and training, trials, campaign and modes (`modes.js`).
- **The screens nothing tested have tests,** before any of them is split. `after.js` plays one made-up game with everything in it: a
  wrong number and one that followed from it, a slip, a hint, a Suppose that failed and one kept, a pause, long searches, a number
  thought ahead. It then taps through the game's page, the route analysis with its boards, and Go through your game move by
  move, in English and in Danish: every board must be the one from the game, every number pointed out right, and what is said must fit
  what was played (1,845 checks in Suguru, 2,341 in Sudoku). `screens.js` does New puzzle, the keyboard, why the difficulty (its
  rows must add up) and training's tries, done by nothing but what their hints say (731 and 504 checks). They found three faults,
  named under Fixed (the final board twice, Go through your game once). How much they see was measured with 320 small faults planted
  in those screens, one at a time: they notice 198. Most of the rest are rare sentences, games from older versions, and changes that
  cannot be seen.
- **The rest of the screens have tests too.** `campaign.js` plays the campaign: what a board that ends writes to its record, what it means
  for the step, and what the page after it says. `stats.js` reads the statistics, Debug and Curiosities off the tables and charts as they
  are drawn, from made-up games where every number is known. `tools.js` checks every claim in the guide to the pencil and the colours
  against the board's one solution, the taps with Colours on, and what becomes of a debug note. `home.js` goes through the
  daily puzzle's day, the game to go on with, and guest and test mode there and back; `settings.js` turns every switch, and exports,
  imports, cleans up and resets; `practice.js` plays a set of five; `trial.js` ends a trial in each of its four ways and reads its
  record. The tests now run 90 % of the shared code and Suguru's (70 % before). Of 56 faults planted, 51 were noticed at once, checks
  were added for three, and two change nothing a player can meet.
- **Speed has a test** (`speed.js`): 18 things the player waits for, with a record of 500 games, each against a limit of about four times
  what it takes, by the computer's own speed. Measured in Chrome slowed 4 times, with your 490 games: a tap on the board under 0.03 s,
  every screen under 0.06 s except Curiosities (0.5 s), the app open in 0.3 s.
- **Curiosities opens faster** (by about 30 %, 0.35 s to 0.24 s on a laptop with your 490 games): a Suguru board's neighbours come from the list the geometry already has, not from comparing
  every cell with every other. The same results, in fewer lines.
- **Fifteen functions had over 30 branches, now five.** Split by what they do: whether a step still holds (one function per kind
  of technique), what happened in a game, a cell's look, a number typed, the end of a Suppose, the home screen's cards, a campaign
  board's result and the search for a board. The keyboard and the Pencil button share one switch, and the buttons after a campaign
  board and a trial one rule. Nothing changes: hints, drawings, statistics, 13,500 random actions on nine boards and
  540 random game logs are the same to the last character. The five left are long rather than tangled, or one search.
- **The tests have a page they can tap** (`dom.js`): the HTML the app writes becomes elements that can be found, read and tapped, so a
  button that is off or hidden does nothing, and HTML that does not close is an error. The older tests hold on it unchanged.
- **The tests are in the project** (`tools/test`, Node only, run by `tools/check.py` and so before every publishing): both apps on
  a page of their own. Whole games are solved with the Hint button, with and without marks, and random taps must leave the
  marks, the numbers and the record in step (`games.js`); single behaviours are in `cases.js`. They say what the player
  sees and do not ask the app's own rules. On the code from before these fixes 25 (Sudoku) and 26 (Suguru) of the
  checks in `cases.js` failed; now all hold (136 and 137, with those for improvised games and for marks written by hand). `character.js` has made-up players who
  play one way on purpose, and checks that they stand there on the character sheet (22 checks in each game).
- **A change to the board has one owner:** `placeNumber` for a number, however it comes there, `boardSnap` and `boardSet` for Undo and
  Suppose, and `afterChange` as the one end, also for Start over and Autopencil's switch. A placed number clears its
  cell's marks (before, a mark under a number counted as one on the board, and the next hint left out the technique).
- **The route analysis is two steps** (`route.js`): `readMoves`, what happened, once, from the log; `rateMoves`, which techniques it
  took, again when the weights change. `routeRaw`, which made a log from an analysis, is gone. Rated again, none of
  your 13,571 moves loses anything of what happened. A kind of event the analysis does not know is skipped (before, it
  was read as a number).
- **Checked, the hints on marks:** 130 whole games solved with the hint button in both games and languages, 1,451
  positions with random marks taken away, in both languages (no right number removed, no empty text), and 2,517
  positions without marks against the tutor before the change: the same hints, but for "take" where it said "took". Seen as drawings of the
  board, not in a browser.
- **One owner each:** a long search (`route.js` `longSearch`), your usual time for a technique (`statmodel.js` `smUsual`), what a
  technique costs you (`skill.js` `smCosts`, from the games themselves, so the record keeps no copy). Focus is the same in
  every game.
- **The marks for stuck and quick are not stored** (`analysis.js` `judgedMoves` works them out, about 0.1 s for all your
  moves). A changed rule no longer has every game analysed again, and its version number is gone. The stored data goes to
  version 8, which removes the old marks.
- **`reqs.js` draws five times as many games** and takes its games at your level as your curve says. Which games were at
  the level hung on a hundredth of a grade, and one check could fail by that alone.
- **A game's struggle is one number, 0 to 1** (`skill.js` `sgHow`, sharpness `SK.EDGE` = 6), and it is called a struggle from half.
  The sharpness matters little: from 4 to 12 the level is 5.93 to 6.11. Judging each game once, when it was played, was
  tried too: calm, but the level then hangs on where the record begins (5.60 to 6.65), so it was dropped.
- **Improvised has one owner** (`statmodel.js` `smImprovised`). The step log a game keeps when its moves are cleared now also has
  how many wrong numbers each cell had; a game cleared before this is never called improvised. The record is rebuilt once. (First
  tried: the share of right numbers that came after a wrong one. It called five of your games improvised, all of them one
  or two errors with a long trail.)
- **The character sheet is worked out in the pure core** (`character.js`, seven places from 0 to 1) and drawn and named in
  `curiosui.js`. It is worked out from the games each time, and nothing is stored.
- **A peer review before publishing** (two architects, two UX designers) found what is now fixed: the hints had read a mark you never wrote as
  one you ruled out ("Your marks rule out 1 and 3", though you had not), quick tries passed as slips, and the
  character sheet had a title that said Oracle for nearly everyone and changed on days without play. The hints and the title
  were new since the last build, the slips were not. The tests now cover the first two.
- **Checked:** `sim.js` 35 of 35 (new: old games on the line do not move the level; 0.06, with the old rule 0.46; 40
  improvised games change nothing, and of 150 games with mended errors, in trails of 12 too, none is called improvised), the app's
  test runs in both games and languages. `reqs.js` 12 of 13: 30 games at your level, as much of a struggle as your
  curve says, should leave Skill within 0.15 and lower it 0.16. The old rule does nearly the same (0.15) on the same games:
  they push the easiest games out of your 100 hardest, and those had fewer struggles than the curve says. `realpath.js` 15 of 16:
  a new player's range after 10 games (2.74 to 5.75) does not hold where they settle (5.99), the price above. The
  headless run of both apps passes, now with a pause tried with real taps and keys; not yet seen on a phone.
- **Removed:** the parts nothing used: 143 lines of styles, ten functions, and in the techniques model the share of
  training boards not given up, which was never fed.
- **[TERMS.md](TERMS.md):** every term in the game with its Danish word, one line what it is and one line how it is worked
  out, the complex ones in full below, and a list of what is complex, for the next round of simplifying. CLAUDE.md
  keeps only the rules for using the words.

## 2026-12-18b

### Changed
- **Skill reads one fitted curve, not grade buckets.** The chance that a game is a struggle rises with the grade as a
  logistic (as in Elo and the Rasch model), fitted to your 100 hardest games (those your usual hard step comes from),
  each at its own grade, recent ones weighing more. You are comfortable up to where it reaches 1 game in 4. No buckets
  and no cap: above your games the curve is an estimate. On your record: Skill 6.53 (5.92–7.14), comfortable up to
  6.54 (6.55 with the buckets), 70 % of games a struggle at grade 9. Why: the buckets' edges and pooling, the cap at
  your 12 hardest games and Challenge's fallback all go; on games left out of the fit the curve predicts better (log
  loss 0.410 against 0.418). Its width (2.7 grades from 1 in 4 to 3 in 4) is your record's and fixed: 100 games do
  not hold one of their own.
- **The Skill tab draws the curve with its band:** solid where you have games, dashed above them, each game a tick (a
  struggle at the top, none at the bottom; pale if not among your 100 hardest), the level with its band, and where
  Relax and Challenge aim. A tap on a grade gives its share with the band ("at grade 8: 51 % (31–72 %)").
- **Relax and Challenge sit at fixed distances from your level:** Relax 1.35 under it (1 game in 10 a struggle),
  Challenge 0.50 over it (1 in 3). On your record 5.19 and 7.04 (5.36 and 6.77).
- **Skill's band comes from the curve:** the uncertainty of its middle, a game of 30 days ago giving half a game's
  certainty, joined with speed's; no random draws.

### Fixed
- **Autopencil's mark in the charts is a star.** It was a hexagon, which at the size of a chart's dots on a phone
  (about 9 px) could not be told from the disc of a game without an aid.

### Changed (behind the scenes)
- **Why your 100 hardest games** (`reqs.js`, 18 Dec.): Skill is what you can do, not what you play. Fitted to all
  your games, the one shape let far grades move the level: 300 easy games without a struggle lifted it 0.45, and in a
  Challenge run the few games above grade 7 flattened the top until the aim ran off (a move of 20.9). Weights by the
  density of games (+0.44 to +0.49), micro buckets (5 to 7 checks failed), a fixed width on all games (easy games
  +1.75) and weights halving by rank (+0.65, +0.22) did not stop it. From your 100 hardest: easy games ±0.00, Relax for
  120 days −0.07 (−0.32 with the buckets), all 12 checks pass. Why 100: 50 and 75 are too few (30 games at the level
  as played move it −0.32 and +0.34), 150 and 200 reach down to where Relax plays (Relax ends −0.11 and −0.29).
- **The Challenge run plays a player who does not change.** It replayed your own games near the aim: circular, and
  above your games unrealistic (with two games above grade 8 to replay, copies of one filled your hardest 100 and
  jumped your usual from 148 s to 247 s, a move of 6.1). Now a game at the aim is a struggle with the chance the curve
  gives it at the start, so the run tests the mode's loop: at most 0.08 a game, and the level ends inside its band.
- **The simulated players:** `sim.js` 34 of 34 (the same player on 5×5 and 7×7 now 0.06 apart, 0.46 with the
  buckets); `realpath.js` 16 of 16 on one saved pool of puzzles (its pool otherwise changes with the machine's load:
  TODO.md); the app's runs in both languages without errors. `SM.V` 2026-12-18a, so every seal is rebuilt.
- **Debug's struggle model numbers:** the curve's middle and width, the level with its band, the modes, and how well
  the curve fits (log loss against one share for every grade).

## 2026-12-18a

### Changed
- **Autopencil, a switch in the pencil's bar** (as the New York Times' auto-candidate mode). On, every empty cell shows
  the numbers it can still have by the numbers on the board, and the marks follow the board: a number you place leaves
  the marks of the cells it rules out, and one you erase gives them back. Nothing more is worked out for you: no pairs,
  no triples, no neighbour elimination. A mark you take away yourself stays away, also when you erase a cell's marks.
  Switched off, the marks stay as ordinary pencil marks. It is for the game you switch it on in: every game starts with
  it off. It is there wherever the pencil is, training boards included, but not in the timed trial. A game with it is recorded as its own aid, Autopencil (a hexagon in the charts, its own
  filter), between the pencil and Suppose, and counts as the pencil: the grade with pencil, and the statistics as for
  the pencil.
- **Time away is only a stop of the clock now, so your expected times hold.** An easy step that took over six times your
  normal and a minute was taken for time away from the game, and left out of your normal, Focus and the lessons. Its
  time alone cannot tell a break from a long search, and most were searches: 160 of them on your exports to 17 Dec. had
  ended in something harder than a single. Left out, your normal never held such searches while your times did, so
  your games sat too slow in their expected range. Now a step is away only when the clock stopped during it (a pause,
  the app in the background, the screen off, leaving the game): you say so by stopping it. A break with the app open
  counts as play. Of the 112 away steps that were not searches, 55 were cut by a stop of the clock; 57 were judged by
  time alone, 11 of them since stops are logged (8 Dec.). Measured on all your exports, from the last build's rule to
  now: games in the slowest tenth of their expected range 112 → 41 of 372 (37 would be even), slower than every draw
  55 → 11; Performance against Skill over all games −0.41 → −0.13, without an interruption −0.10 → −0.11; games with
  an interruption 181 → 36. Skill stays (6.99; the credit after many finds, below, brings it to 6.2); the median Focus stays 101, and an interruption you do not pause for
  now lowers that game's Focus (games under 50: 20 → 47). After the game, such a step shows as getting stuck. Your
  games that keep their moves are judged again when the app starts; in an older game whose moves are cleared, a step
  is away only if the game had a stop of the clock or a Suppose.
- **A new statistics tab, Curiosities:** fun facts and charts from all your games, to try out and then cut back to what
  is worth keeping. Totals (numbers placed, hard steps found yourself, the longest chain or what-if you found, wrong
  numbers per 100); **two speeds** (how long each number took, by technique family: on your export of 15 Dec. an easy
  number takes 2.0 s and a hard step 56 s, 28 times as long); **your clock** and **your week** (when you start games,
  and your Focus in each part of the week); **getting faster** (seconds per easy number, week by week, per board size);
  **the middle of the puzzle** (easy numbers, hard steps and the numbers you thought ahead, from your first number to
  your last: together they show the order of a puzzle, the hard steps first at 20–30 % of the way, thinking ahead
  after them at 40–50 %, then the run home); **after a stumble**
  (easy numbers just after a wrong number and after an interruption: the first after a wrong number takes 4.1 s, after
  an interruption 3.0 s, your usual 2.0 s, and you are back at once; a wrong number stays on the board for 1:30 as a
  rule, and 27 % of the numbers placed elsewhere just after one are wrong too, against 1.9 % otherwise); **your next
  number** (where it lies, seen from the one you just placed: next door straight in 27 % of your numbers, diagonally in
  10 %, with no side preferred); **what makes a number quick** (five things about an easy number, each with the rest
  as it was: cells from your last number, 1.6 s to 4.6 s; the last empty cell of its region 1.3 s against 2.2–2.4 s;
  how many easy numbers there were to find, 2.4 s for only one to 1.6 s for five or more; empty cells around it, 1.7 s
  to 2.4 s; the size of its region, 1.5 s to 2.1 s; numbers found in your head first, 1.9 s for none to 3.0 s for
  two: a number you thought ahead takes 5.6 s as it is, but much of that is its distance, as such numbers lie further
  away; Suguru only for the two on regions); **quick and slow cells** (each
  cell of your most played board); **your favourite numbers** (seconds per easy number by digit); **the climb** (your
  time against the grade: each grade up takes you about 1.5 times as long); **your fastest solves** per grade band and
  board size, and over time: each time you beat one, among your games and against your Skill (52 times, all on
  grades below your Skill, most in November, the latest on 13 Dec.); **records** (most numbers in one minute, quick
  easy numbers in a row, the quickest hard step, the longest
  search that ended in a find, games in a day and in a session, best Focus, best game against your Skill); and **your
  longest searches**. Tried and changed: your route through one game as a constellation (one game says little; the
  cards on your next number tell it across your games), and the cost of a leap on its own card (now one of the five
  in what makes a number quick, as it overlaps with the others). Left out: the calendar and the day streak (in Overview
  already), Focus by time of day and by game in the session (in the Focus tab), "the wall", your clean solves by grade,
  as there is none yet (92–100 % of your games on every grade you play are solved without help), the families of
  your hard steps week by week (chains went from 17 % to 42 %, but that follows the grades you choose), and, as your
  games show nothing there, a quicker pace after a hard step, where on the board you start and finish, the aids by grade
  (almost all your games use none), your time before a hint (4 hints with a time), your time before the first number
  (about 3.3 s on every size) and your pauses.
- **Training shows how far you have come.** The practice screen and the Technique tab showed how many of your last five
  boards you found yourself: the last round, not progress, and it fell just because the boards got harder. Now each
  technique has a bar with one piece per step, from the first boards to the positions from your own games (five
  pieces, seven for the what-ifs, the chains and both ways, with their two parts first), filled as far as you have come.
  The step you are on fills as you find boards there yourself, and four of five pass it, as before. The sheet after five
  boards shows the bar too. How the steps move is unchanged.
- **Region shapes have a page in the guide (Suguru),** after the hidden single: a cell that touches every cell of a
  region one smaller than its own is the largest number of its own region. It is shown on a 5×5 board with only two numbers
  given, since it holds whatever is on the board. Hints call it Region shape from the start now; a quick hint said
  "Naked single". It gets no campaign step or training: in your games, where a region shape was the only easy number,
  you were stuck on 4 of 81 (other easy numbers 1 %, the nook 23 %).
- **The solved page speaks less often:** a pattern you missed must have cost 45 s or more, not 30 s. In your 89 games
  since 7 Dec. it spoke after 44 (49 %); with 45 s it would have spoken after 19 (21 %), about the one game in five it
  aims at.
- **The Debug page's charts read better and show the interruptions.** The games were drawn as dark as the medians on top
  of them; now they stay in the background and the medians are the strongest mark. A game with an interruption is an
  orange ring, and Performance − Skill shows its medians without those games (and as played, as a short orange line),
  by grade and by board size. A new chart shows where your times fall in your normal, in tenths: without interruptions
  they are about even, so the expected range is right.
- **Older games count for Skill again.** When the app cleared a game's details to save space, it kept too little for
  Skill, so each time the statistics were rebuilt (after every model change) those games counted for Focus only, and
  their Skill and Performance read against a Skill at its start: your games to 28 Nov. showed Skill 4.6. Now a game
  keeps a compact step log when its details are cleared (about a fifth of their size), and the statistics read it as
  before. For games already cleared: import your older exports in Settings, newest first; where this app has lost a
  game's details and the export has them, they are filled in. With your nine older exports, 214 of your 272 games to
  28 Nov. get them back; the other 58, to 24 Nov., are in no export, so they count for Focus only and show no Skill
  or Performance. The Debug page's checks start at the 40th game that counted for Skill.
- **Three grades per puzzle, one for each way of playing:** no aid (or colours), pencil, Suppose. The fourth, "as you
  used to play", is gone: it was the mixed way of the first games, kept for games from before pencil use was recorded.
  Those games now count without pencil, like the default; against the last build they keep their grades, as the grade
  without pencil is now the effort itself (below). Every game counts by the grade of how it was played, everywhere: its
  Performance and Skill, Focus's normal, Curiosities and the lists (before, the statistics read the grade with pencil,
  while the modes picked puzzles by the grade without).
- **Without pencil the grade is the effort itself, so chains and what-ifs grade lower.** The grade added for every
  option you keep in mind without pencil, term by term and technique by technique. Your times follow the plain effort
  better (r 0.603 against 0.587 on 345 clean games without pencil, 0.739 against 0.687 on 99 from before pencil use was
  recorded), and a price per technique fitted on top did not hold on games it was not fitted on. On 76 hard games
  without pencil your times were ×1.02 of what the plain effort predicts; the additions predicted ×1.61. Against the
  last build 91 of your 490 games changed grade, 89 of them down (median −1.0), and 72 changed band; the games from
  before pencil use was recorded kept theirs. With pencil a puzzle keeps a fixed saving per technique (pairs 0.5,
  triples 0.6, the short chains 0.8, none from the longer chains up) until games with pencil show what it saves. Not
  tested: the three hardest what-ifs (one recorded game among them). At the same Skill, Relax and Challenge now bring
  longer chains and what-ifs more often.
- **Skill is the grade where your games turn into struggles.** Skill read how far up a table of puzzles the
  techniques you find would carry you: it counted techniques, not your games, and gave credit you had not shown (the
  three hardest what-ifs, which no board of yours had needed, held 0.7 of it). Now it reads your games. A game is a
  **struggle** when a hard step needed help or took more than three times your usual hard step (from your 100 hardest
  games). Per grade, the share of your games with a struggle, recent ones counting more, makes a curve that only rises;
  you are **comfortable up to** the grade where it reaches 1 game in 4, but no higher than the mean grade of your 12
  hardest games. Your speed on the hard steps is added as before. It is slow on purpose: every game moves it a little,
  and on your record no game after the 40th moved it more than 0.28. Playing many easy games does not lower it (300 over
  90 days: +0.06), struggling at your level does (30 games with every hard step twice as long: −0.43), and 30 games a
  grade above without a struggle raise it (+0.70). Your Skill: 7.40 at the last build, 6.4 now in the app (5.8–7.0):
  comfortable up to 6.3, speed +0.1; 6.5 on all your exports together, which still have the moves the app has cleared.
  Known: a long stretch of Relax lowers it (120 days of your own games at Relax's grade: −0.32; TODO.md).
- **The Skill screen draws the curve Skill reads** (Struggles by grade): each grade's share of struggles, the line
  through them, where you are comfortable up to, the grades beyond your hardest games, and where Relax and Challenge
  aim.
- **Relax and Challenge aim at your struggles, not at a distance from Skill.** Relax brings the grade where 1 game in 10
  is a struggle for you, Challenge where 1 in 3 is; where your games have not shown that yet, a grade under and half a
  grade over what you are comfortable up to. They follow the curve alone, not speed. On your record Relax 5.4 and
  Challenge 6.8 (at the last build Skill − 1 and + 0.5: 6.4 and 7.9). Without a Skill (Sudoku, 4×4, the first games)
  they stay a distance from your usual grade.
- **The seal says whether the game was a struggle:** "No struggle", or which hard step it was and how long it took
  against your usual hard step, or that you had help.
- **Practise next names the technique that holds you up most against its own usual:** per technique, how often a step
  needed help or took more than three times your usual for that technique, recent games counting more. Against the usual
  hard step of any kind it named the technique that is slow by nature (a chain takes 1.6 × a pair's time); at the last
  build it was where the table of puzzles gave Skill most to gain. One choice for the Skill tab, Learn, the home screen
  and the solved page. On your record: pairs (46 of 197 steps).

### Changed (behind the scenes)
- **One table of the aids** (`AIDS` in grade.js, the pure core): one row per aid, from no aid to hint, with its
  name, its words beside a grade ("with pencil"), its dot in the charts and the grade it counts by. The aid a game used
  is worked out once (`aidTools`, with `penAid` below Suppose), and the dots, the legend, the filter, the lines under a
  game, the game sheet, the grade it counts by and the tools (`tools/grade/features.js`) all read it. Before, four
  places each worked out the aid with their own rules, and adding Autopencil reached two of them.
- The move judgement's version is 3 (`MJ.V`; `MJ.AWAY` and `MJ.AWAY_S` are gone), so stored games with moves are
  analysed again at start. A step log kept from before marks away by time too: `smSteps` reads its marks as play in a
  game with no stop of the clock (`route.pauses`) and no Suppose. One input for
  the analysis again, `routeRaw` in route.js, for the app and the tools (the tools had left out the stops of the clock
  and Suppose's events), and one typical time per level, `routeTypical` (`typicalTimes` in the app, `exports.js` in the
  tools, which had none); each game is judged against its own scope's (4×4 or not; before, the one on screen). An import
  judges an export's older moves again before it makes their step log, so the log holds today's judgement.
- The Curiosities tab: `curios.js` (pure core) computes its numbers in one pass over the games, from the statistics'
  steps (`smSteps`, which now also gives each step's chain length); `curiosui.js` draws them. Cells, digits, the
  clock of each placement, where your next number lies, what makes it quick and the wrong numbers' lives come only
  from games that keep their moves (about 200 of yours). What makes a number quick is one fit of the log seconds on the
  five at once, with the part of the puzzle and the board size held too; `smSteps` now also gives each step's
  `places`, and each game says in `GAME.curioRegions` whether its regions count. The step log marks a number thought
  ahead (flag 32), so the middle of the puzzle counts them in games without their moves too (the steps read the same
  from the moves and from the log in all 425 of your games that keep them).
- **The tools read the step log too.** `exports.js` takes a game's moves, else its step log, else its per-move summary;
  `moves.py` reads every game through the app's own step log (`exports.js` `loadSteps`), so its own copy of the level
  rule is gone: it compared the codes as numbers, which misread 4 mixed-triple moves, and it read 32 times without the
  error marking. `fit_reference.py` leaves out only the guess; it left out every code from 13 up, so the mixed triple
  (14) never reached the fit. On your exports a refit would now see 14 mixed-triple moves, enough (12) for a reference
  of its own instead of the one from the triples; the reference is unchanged until it is refitted. `needs.js` counts
  the price per link from step logs too (unchanged: 119 and 102), and `conditions.js` counts an interruption as the
  seal does (a Suppose too).
- **No size term in the reference** (export of 15 Dec., 75 games on 7×7). Performance − Skill falls with the board size
  as played (5×5 −0.11, 6×6 −0.32, 7×7 −0.40), but with the away moves at your normal pace it is +0.06, +0.01 and −0.01:
  longer games hold more interruptions (3.3, 7.3 and 9.5 per hour of play). Focus on 7×7 reads high (118 over its
  latest 20 games) because your easy numbers there got faster (3.7 × the reference in late November, 2.3–2.7 in
  December) and its normal is older than on 6×6, not because of easy numbers on autopilot. Details in
  tools/stats/README.md.
- The training log keeps each technique's latest 60 boards and every board from your own games; it kept the latest
  400 of all. With 400, a technique you had not trained for a while could lose its step and start over, and a position
  from your own games could come again. `train.js` `trainProgress` gives the bar, `trainKept` the log.
- The region shape is a method of its own in the technique table (20, `regionShape`, in the singles' unit), priced
  as the naked single it was counted as, and marked `naked` for the grade's share of naked steps (`grade.js` read it as
  technique 0). Grades did not move: 177 generated Suguru and 35 Sudoku, 0 different. The ladder (`rate`) counts it as 20 too, in JS and Java (it counted it as a hidden single, 1).
- **Java follows the app's architecture.** It generated with its own rater, which the app dropped on 28 Nov., and put
  techniques in order by their code numbers. Now:
  - The Java tutor has the ladder (`SuguruTutor.rate`, as `rate` in tutor.js) and the generator asks it; the old rater
    (about 420 lines) is gone.
  - The booklet asks the technique table: the short tag names a puzzle's technique as the app does (the hardest on its
    cheapest route; before, it was capped at code 13, so the mixed triple, 14, would have read "guessing"), the list of
    methods is in the table's order with the hardest in bold (it was the highest code: a nook, 17, over a what-if), and
    a puzzle without a grade gets its technique's band, not its code as a band.
  - The names, texts and bands come from the table through `gen.py`, with the Danish from the app's `da.js`; the
    hand-written `LEVEL_TECH`, `TECH_LABEL`, `TECH_DESC`, `LEVELS` and `START` lists are gone. `--technique` with an
    unknown code lists the codes from the table.
  - `tools/check.py`'s check that no code puts a technique code in order as a number covers `java/src`. It found
    four more lines: a chain told by a range of codes (now the table's chain flag), a range of codes for the methods
    that hold a set of numbers (now named one by one) and two tests for "no technique given" (now `!= 0`).
  - A parity test, `node tools/grade/parity.js 60`: in 113 puzzles made by the app (5×5 to 8×8, every technique as
    target), Java made the same puzzle from the same seed, and the ladder and the grade, step by step, gave the same
    answers: 452 answers, 0 different. Before the change, 53 of 154 differed (the region shape, and puzzles from the
    old rater). Three booklets made before and after hold the same 9 puzzles, in English and Danish.
- **The pencil weights as two numbers per term and technique** (`tools/grade/weights.json`, `sudoku.json`): `none`, the
  number without pencil, and `diff`, what the pencil takes off (before: `base`, `diff` and `anchor`, from which three
  rows were derived). `gen.py` writes two rows; `fit` 18, so stored games are graded and analysed again. JS and Java
  agree (the parity test: 86 puzzles, 344 answers, 0 different).
- **The aids behind one seam** (`grade.js`), so a new way of pricing the aids can sit beside today's and be compared
  before anything switches. What an aid does to the grade belongs to one aid model: `AID_MODELS` holds them,
  `aidModel` in `weights.json` names the active one, and today there is one, `terms` (the pencil terms, and Suppose's
  cut as its last adjustment). `stepEffort(s, aid)` and `gradeFromSteps(steps, aid)` take the aid by name (`none`,
  `pencil`, `suppose`; true and false still work) and run one loop for every aid, in the same fixed order as Java; a
  price of the aid's own per method is added last (0 today). `features.js` prints every model's fit side by side. The
  tutor's route is priced on the effort no aid changes (`mem`, 0.3 per thing kept in mind, and no pencil length), in
  JS and Java, so no model can move a route, a hint or a judged move. That is the route's price before 17 Dec.: the
  3 puzzles that had moved that day (by 0.2 to 0.7) are back, and all 490 puzzles in the exports grade as in build
  2026-12-14a, with and without pencil. `fit` 19. Parity: 86 puzzles, 344 answers, 0 different.
- **A second aid model, now the active one: a price per technique** (`price` in `grade.js`, `aidPrice` in the
  weights, fitted by the new `tools/grade/fitprice.js`; Sudoku stays on `terms`). The effort no aid changes, plus one price per technique and
  aid. Fitted on the export of 17 Dec., the prices without pencil did not hold on games they were not fitted on (worse
  than every price at 0 in all four checks: across the two sets of games, and across alternate halves of the recent
  ones), so they are 0: without pencil the grade is the effort itself. What the pencil saves cannot be fitted yet (one
  clean game with pencil since 20 Nov.); it keeps the grade with pencil where it is: pairs 0.5, triples 0.6, the short
  chains 0.8, nothing from the longer chains up (not measured: the active model already grades those with pencil at
  the plain effort, as its first weights came from early games played with pencil on them; kept so, rather than today's
  difference of 1.3 to 3.2, until games with pencil show what it saves). Side by side it follows your times better than the active model:
  r 0.603 / 0.739 against 0.587 / 0.687 (345 clean games without pencil / 99 from before pencil use was recorded).
  Switched on 17 Dec. (`aidModel` "price", `fit` 20): of 489 puzzles 121 change without pencil, all down (a tenth by
  1.4 or more, at most 3.5; 100 change band), and 159 with pencil (median 0, a tenth up by 0.4 or more, at most 1.7; 54
  change band). Java has both models (`aidWeights`), and `gen.py` writes the active one's prices there; parity: 77
  puzzles, 308 answers, 0 different. The grade's explanation has a row for the price (`aidT`, the same words as
  memory's: the technique requires remembering the cells' options), and the line "The puzzle does not require keeping
  track of options." went from the same-grade note: under `price` the same grade means the pencil saves nothing on
  that technique, not that nothing has to be kept in mind.
- **One regrade for the app and the tools** (`grade.js` `regradeGame`, `gameGradeStale`). The app's regrade of old games
  (main.js) and the tools' reading of exports (`tools/stats/exports.js`) grade a game the same way; before, the tools
  read the grades the export was made with, which after the switch were the old grades without pencil. How a game's
  aid is decided (`PEN_MIN`, `penUsed`, `gradeAid`, `gradeFor`) moved from core.js into the pure core, so the
  statistics model reads it. `moves.py` reads a game's grade as played (`fit_reference.py` is not refitted: no numpy here).
- **Skill's table holds three grades** (`tools/grade/profiles.js`: per puzzle without pencil, with pencil and with
  Suppose, each with its top; `statmodel.js` `smProfile(aid)`). Regenerated for both games (Suguru 330 puzzles, top
  9.25 without and with pencil, 9 with Suppose).
- **Skill, Focus and Performance each in a file of their own, behind one interface** (`skill.js`, `focus.js`,
  `perf.js`, in the pure core; what they share stays in `statmodel.js`: a game's steps, the reference time, the record,
  `statAddGame`). The screens and the tools reach them only through `smSkill`, `smSkillNow`, `smPractise`,
  `smModeAim`, `smGameStruggle`, `smFocus`, `smPerf`, `smExpected` and `smPlace`; the Skill screen's techniques table
  reads the record, not Skill, and "practise next" is one function for every model. Skill models sit side by side
  (`SKILL_MODELS`, like the grade's aid models): `struggle` in use, `techniques` kept (to be deleted, TODO.md), and
  Debug sets them side by side with your usual hard step per board size and the struggle model's numbers. The model
  owns the record's fingerprint (`smFingerprint`: its version and every number in `SK`), so a retuned number re-seals
  the games too (before, only the model's name was in it). `SM.V` 2026-12-17d, so the statistics are rebuilt. The
  seal's `rep` is `level`; `MISS_STRUGGLE` is `MISS_SEARCH`, as "struggle" now means one thing. On why the struggle
  model is built as it is (the yardstick from your hardest games, whole grades pooled into a line, the cap) and what
  was tried before it, `tools/stats/README.md`; its numbers are conventions (TUNING.md). Every game is kept (until now
  240 days).
- **Skill's requirements as a check** (`tools/stats/reqs.js`): your own record with games added as a player would add
  them (easy games, games at the level as played, slower, quicker, a grade above, a stretch of Relax and of Challenge),
  each with its limit. 11 of 12 pass; the Relax stretch fails (TODO.md).
- **Errors in the model are counted and shown on Debug** (`R.err`): a game the model could not seal kept its old seal
  without a word, and a failed "practise next" fell back to the campaign without one.
- **Danish names the indices with a capital letter everywhere** ("din Færdighed", 3 of 12 had it, like "dit Fokus"),
  and `check_lang.py` catches one in lower case. A struggle is "modstand" (the puzzle puts up resistance): "besvær"
  read as made up, and "udfordring", the closest word, is Challenge's.
- **The simulated players' games have a grade** (`sim.js`). The struggle model reads each game's grade, and every
  simulated game had none (so 0). They now carry the puzzle's grade and play it as the fitted typical player does
  (longer searches before the easy moves, the reference time by grade), as `realpath.js` already did. `sim.js` and
  `realpath.js` check the Skill model in use; `SKILL_MODEL=techniques` runs them on the other. On the struggle model as
  built `sim.js` passes 33 of 34 (fails: the same player on 5×5 and on 7×7 0.46 apart, limit 0.2: a game is one yes or
  no, so its level is noisier), `realpath.js` 16 of 16; on the techniques model 34 of 34 and 16 of 16.
- **The techniques model's mastery = spotting × confidence × completion** (`skill.js`; until the struggle model, the
  Skill in use; `SM.V` 2026-12-17b). Spotting is the consistency over the last 40 needs, from `START_SPOT` weighing `K_SPOT` 1 (was 3, on a
  start layered from the family's rate; `K_FAM` is gone); the confidence is finds ÷ (finds + `K_CONF` 5) over all
  needs found (`nFound`, kept in the record). The expected time reads the spotting alone. `smMet` (a board needed it)
  only names the techniques "Not met yet". `sim.js`: the anchor for a player who spots everything plays the whole
  table for 600 games, within 1.25 of the top (8.24 of 9.25); on puzzles to 7.5 the hardest what-ifs never came, which
  under the old start still gave credit. 34 of 34 pass.
- **One reader and one writer of stored grades** (`grade.js` `gradeOf(x, aid)` and `gradeFields`). A game keeps its
  grades as fields (`value`, `np`, `npk`, `npl`, `sg`, `peak`, `load`) and a puzzle as an object; now only these two know
  how. The app's direct reads (core, statistics, Curiosities, the analysis, the explanation, the lists, debug) and the
  tools' go through `gradeOf`. Nothing stored changed.
  Everything the app shows from a grade was compared on the export of 17 Dec. before and after (each statistics tab,
  each game's sheet, plan, peak and load, and generated puzzles under both settings): identical; after the route
  change, only the 3 puzzles differ, and through Skill the seals of later games.

### Fixed
- **A game played with Autopencil said "Counted with pencil (your setting)"** on its sheet when you had written fewer
  than three marks yourself. It now says "Played with Autopencil". The cause: the sheet worked out the aid by its own
  rule; it now reads the one table of the aids (above).
- **The daily puzzle's grade said one thing on its card and another on the board.** The card on the home screen named
  the band the puzzle was looked for on, graded with pencil, before you played it and after (a game solved without
  pencil still showed the band with pencil), while the board and the solved page show the grade as your setting and
  your play have it. The cause: the card bypassed the grade everything else uses. Now it shows, once solved, the
  grade of how you played it; once the puzzle is made, its grade as your setting shows it; before that, the band it
  is looked for on. The daily is now looked for on the grade without pencil, the app's default, still the same
  puzzle for everyone (today's may differ once from one made before the update). The "wanted" note over the board
  compared the grade shown with a band set on the other grade, so a daily could say "wanted 4" on a puzzle that hit
  4 with pencil; it now compares the grade the puzzle was looked for on. The other grades shown were checked: the
  solved page, the analysis and the statistics already use the grade of how you played; the board, the game in
  progress and new puzzles use your setting.

## 2026-12-14a

### Changed
- **The guide is rewritten, for both games.** It explained each technique with its own drawing and named the cells by
  coordinates ("e4 gives d2": about 290 of them), so you had to look up every sentence on a small board. Now:
  - **The same order for every technique, with the answer first,** as after a game: the number in its ring, why it
    holds, and what that leaves. Then one line on what to look for, and a button to practise it.
  - **The board does the talking.** The same drawing and colours as the hints (blue the reason, yellow what changes, red
    impossible), no cell names, and at most a few short sentences under a picture. 33 techniques in 122 pictures.
  - **The chains say what ties two far cells together,** and what to look for names the pattern: "Two cells far apart with
    the same two options, say 1 and 2. They are tied together if a region has only two places for 1, one beside each of
    them. Then one of the two cells loses its 1 and is 2." Before, the W-Wing said "two cells that don't see each other".
  - **A list you can scan:** four groups (easy numbers, patterns, chains, what-if), each technique with one line on what
    it gives you. Links from a hint or the route analysis open the technique they are about.
  - It follows the app's language and theme. Every board is a position from a real puzzle where that technique alone
    gives the next number. Suguru's hidden triple has no page: it is never needed. In a region of at
    most six cells, the other empty cells are then a single, a pair or a triple that removes the same numbers and is
    easier (none in the 416 exported games). So it is gone from Suguru's list of techniques too, under "Why 5.4?".
- **The help for the pencil, the colours and Suppose** has the same order: what it is for comes first, then how. Suppose
  is shown on a board; it was four paragraphs.
- **Test mode** (Settings, below the data): everything works as normal, but on a copy of your data, so hints, pencil and
  Suppose can be tried without a mark on your statistics. The statistics, the campaign, training, the daily puzzle and
  the settings can be tested too, since they run on the copy; a game in progress can be played on and is back where it
  was afterwards. A band at the bottom of every screen says it is on; a tap ends it and deletes the copy. It never ends
  by itself. An export made in test mode is marked, and can only be imported in test mode.
- **The Skill chart runs on dates, over a longer time.** It had one step per game, so 30 or 60 games were only a few
  days of busy play. Now the axis is the date: the overview shows the last 30 days, the Skill tab everything since your
  first game. Each dot is the middle Performance of a day (a week from 45 days of play, a month from 11 months), and a
  tap says how many games it holds. How Skill is worked out is unchanged.
- **The pencil's button shows its effect on the grade again:** a badge with the puzzle's grade with pencil, filled once
  you have written enough notes (3) for the game to count so. No badge where the pencil changes nothing, or in
  training, which counts in nothing. The heading still does not switch during play.
- **The next puzzle is the same button on the solved page and in the route analysis.** The route analysis named the
  grade and made a Manual puzzle whatever mode you were in; now both stay in your mode and say so. After a campaign or
  trial board it has no such button: their own next board is one step back.
- **The time on the solved page shows where zero is.** The shape of your normal seemed to start the scale at your fastest
  game. It never did, but the empty part before it (typically 12 % of the width on your last 120 games) was not drawn. Now
  the time axis is a thin line from a 0, through the shape to the end. Nothing else moved.
- **The daily puzzle's card on the home screen shows the game's seal** (Performance, Skill and Focus) once it is solved.
- **The nook is trained like pairs (Suguru).** It has its own entry in Practice, before pairs: five boards where the
  nook is the next step (neighbour elimination gives no number without it), nothing marked, the same steps and the same
  judging, and then the positions from your own games where you were stuck on one (6 in the exports so far). In the 268
  exported games with moves you were stuck on 23 % of the 83 steps that needed a nook, as on pairs (21 % of 115) and
  about twice as often as on the rest of neighbour elimination (12 % of 312), yet you found it nearly as fast (a median
  of 15 s against 11 s; pairs 47 s). So it is seeing it that needs practice, and the exercise planned for its shape
  alone was dropped. In the campaign a nook found on your own counts a fifth towards neighbour elimination.
- **Practice is training: one technique, one board after another, judged by whether you find it on your own.** Before,
  drills and five practice games were rated by time against a par per rung, the lower rungs showed every pencil mark,
  and boards without the technique were mixed in, so they trained speed more than seeing the pattern. Now a set is
  five boards of one technique, each starting where it is the next step, on the ordinary game screen: your pencil,
  nothing marked, no pencil marks filled in. A board is done when you place a number that needed the technique, and the
  next one is made while you play. It counts as found (on your own), with help (a hint or the solution) or lost (a wrong
  number on the way, or the step passed another way); the time is kept but never judged. Practice and the statistics
  show your consistency: how many of your last five you found yourself.
- **Show the solution** is under every training board until it is judged. It explains the step the board is about, on the
  board, as a hint does, and the next board is there at once. Before, the menu's Give up filled in the whole board and
  explained nothing. The board counts as with help.
- **A training set you leave waits under Practice,** with the board you came to, not on the home screen's Continue, where
  it looked like a puzzle. Continue now also says what kind of game it is (Relax, the campaign and so on).
- **Guest mode starts from the home screen** (Let someone else play); it was at the bottom of Settings.
- **The haystack grows.** After 4 of 5 found at a step the boards move up a step: small boards late in the puzzle,
  small boards, larger boards, full boards early in the puzzle (Sudoku: from late to early in the puzzle), then the
  positions from your own games where you were stuck with the technique next. Two misses in a row move a step back.
  Your 405 games hold 48 such positions, 22 of them pairs and 15 single-number chains. Both ways and the what-if with
  techniques only turn up on 8×8, so their steps all use 8×8.
- **Every technique from pairs up is trained the same way,** the chains and what-ifs too (before, they had training
  boards and the others drills). The easy numbers and neighbour elimination are practised by playing: the suggestion
  for them is a Relax game. The five practice games (Cascade, What changed?, Sweep, Count them, Quick call) are gone.
- **The what-ifs, the chains and both ways are trained in three parts.** Finding one on a whole board asks for two things
  at once: where to start, and how to follow it. They are something you do, so they are trained in Suppose, and each
  starts with the first part:
  - **Follow it.** The start is given. Place what it forces. A what-if is one way that fails: go on until there is a
    contradiction, then tap It fails. A chain and both ways are two ways, of which one is right: follow the first, then
    the other, and choose the cell where a number is ruled out both ways (a new button there, Rule out).
  - **Choose.** A part of the start is yours: which of the numbers in the marked cell fails, or what the other way is.
  - **Find it.** The ordinary boards as before, with nothing marked, growing from small to full and then your own games.
    A try is judged there too: one that holds and leads to a number counts as found. Before, only the number did.

  **Short ones only,** at most six numbers to follow, in all three parts; most boards "with singles" needed more (17 of
  24 in Suguru, 21 of 24 in Sudoku). Where no short one is the next step, the board has one you can do that gives a
  number, with perhaps an easier step beside it. **The judging:** a try counts as found if every number in it follows,
  and what you end it with is on the board; otherwise it is lost. As before, that is told at the end, never on the way.
  Time does not count. The hint there is the task's own: the next number that follows, or the one that does not. Parts 1
  and 2 move on after 4 of 5, like every step. Who only had boards of the first step before starts with part 1.
- **A campaign board within your normal fills the bar.** Only a board at the middle of your normal or faster counted in
  full, and slower than 95 % of it meant practising first. On a 6×6 of easy numbers a new player's normal is about 73
  seconds, so one number that stuck for 20 seconds cost 57 % of the score, and 57 seconds failed the board. Now
  everything within your normal's range (8 games in 10) counts in full; beyond it the score falls to 0 at twice the slow
  end, and only there do you practise first. Boards from before keep the score they got.
- **The campaign** counts a training board found on your own (in the first two parts: done on your own) as a fifth of a new
  try for every technique from pairs up; the drills' fifteenth went with them.
- **Simpler hints: the board does the talking.** Test players found the hints confusing: they explained the rules of
  the game ("the blue cells touch, so they cannot be the same number"), led with the conclusion, and used six marks to
  learn (blue, yellow, outlined, ringed, red, a number in a corner) with a legend row to read them. Now:
  - **Two colours and red.** Blue is the reason: the pattern, the numbers that do the work (before, a teal ring) and
    the outline of the region it is about. Yellow is what changes: the cells that lose options, and in
    the last picture the cell that gets the number. Red is only a contradiction. An assumption has Suppose's colour, as
    when you use Suppose. The legend row and the step numbers in the corners are gone.
  - **Few words, reason first, no rules of the game.** "The two blue cells can only be 3 and 4. So the yellow cells
    cannot be 3." The last picture: "The blue numbers take the other options. So only 4 fits in the yellow cell."
    Every fact the sentence uses is marked on the board.
  - **The easy steps in one picture.** Before a pair, a chain or a what-if, a run of easy steps (neighbour elimination,
    the nook, singles on the way) is one picture: "First the easy steps". A chain hint that was 7 pictures (4 of them
    neighbour elimination) is now 5.
  - **The technique's name is a tag** ("Hint · Naked pair"); the first picture just says "Look at the blue cells",
    pointing at the technique that matters, not at the easy steps.
  - Hints with several hard steps one after another are still long, up to 8 pictures in the played puzzles.
- **A chain is told from its middle: it is this or that, and each leads somewhere.** The arrows read as "this follows from
  this", so a chain looked like a what-if, and what ties two far cells together was nowhere to be seen. Now:
  - **The tie is blue:** the two cells where a number can go in the region, or the one cell with two numbers. Each of the two
    has its own colour and shape (a disc and a square). What it rules out on the way is crossed out, and only the two ends
    are filled, because only they count. No line joins them: it was tried, and made the board harder to read.
  - **Two pictures in a hint:** "In the outlined region, 4 only fits in the two blue cells. Each of the two leads to a filled
    4." Then: "So one of the two filled 4s is right. The yellow cell sees both, so it cannot be 4." In the guide the two ways
    have a picture each. Elsewhere (the route analysis, Go through your game, the campaign's example), and in a hint with
    several chains, it is one picture with both sentences.
  - Your own colours step aside while a hint is open. Checked on the 206 chains on the easiest routes of 415 played
    puzzles and 365 on generated ones: one end was always right, and in 145 of the 571 both were, so it never says
    "only one of them".
- **Two options in a cell stand side by side, and larger,** in the hints and the guide. In the corners they were hard to
  read as "this or that".
- **Colours on a large board go through the numbers.** The marks on an 8×10 board are 12 px apart on a phone, too close for a
  finger, so a tap coloured the cell instead. Where they are closer than 20 px, you choose the number and then tap
  anywhere in the cells; the line under the numbers says so. With no number chosen, the cell gets the colour. On
  small boards and with a mouse the marks can still be tapped.
- **A what-if is at most three pictures** (before, up to 12 in the played puzzles). One colour is one way it could be, as
  in Suppose: the number tried is filled, and what follows is paler, the later the paler. The easy steps in between are
  not explained.
  - **Up to three numbers that follow:** one picture, with the conclusion. **Up to six:** first what follows, then the
    wall, where only what shuts the red cells stands out. A pair or another harder technique on the way has a picture
    of its own in between.
  - **Longer ones are told, not shown:** "The easiest way here is a long what-if: 5 in the yellow cell fails in the end."
    A button, Try it with Suppose, closes the hint and starts the try for you.
  - **Both ways** is the same with Suppose's two colours: one way, the other way, and what holds in both.
  - On the routes of the 415 played puzzles there are 21 what-ifs: 11 are one picture, 4 two or three, and 6 are told.
    The longest hint is now 8 pictures there (a row of neighbour eliminations); in the same test of generated Suguru
    the longest went from 28 pictures to 11, in Sudoku from 16 to 14.
- **Long what-ifs count for clearly more in the grade.** A what-if of 30 steps cost hardly more than one of 10, so a
  puzzle with a very long one was graded about as a chain puzzle. Each step of a what-if now adds 0.1. Short ones hardly
  move. On generated hard Suguru (medians; Sudoku moves alike):

  | Steps in the longest what-if | With pencil | Without pencil | With Suppose |
  |---|---|---|---|
  | none (chains at most) | 6.7 | 9.1 | 6.5 |
  | 2–5 | 6.5 → 6.8 | 8.1 → 8.5 | 6.4 → 6.6 |
  | 6–10 | 7.3 → 7.8 | 10.1 → 10.7 | 7.2 → 7.4 |
  | 11–16 | 7.7 → 8.6 | 10.7 → 11.7 | 7.5 → 7.9 |
  | 17 and more | 8.4 → 10.0 | 11.8 → 13.1 | 8.4 → 8.9 |

  It is a judgement: only six of the 415 played puzzles have a what-if of six steps or more. **Suppose now helps on
  them:** half of the new price goes when you use it, since the numbers stand on the board; before, it took 0.1 off the
  longest. The scale goes up to 19.9 (it stopped at 14.9, which the hardest would now reach without pencil). All games
  are graded again once, at the first start. **Level 9 Suguru can be made now:** on 6×6 the generator hit it in 0 of 6
  tries (20 seconds each), now in 6 of 6 (7 seconds); level 8 went from 3 of 6 to 6 of 6.
- **Neighbour elimination is no longer a technique inside a what-if** (in Sudoku: locked candidates). A what-if that only
  used it on the way was called "What-if with techniques", as if it needed a pair or a chain, and cost a little extra.
  It is a "What-if with singles" now; "with techniques" means a pair, a triple or a chain on the way. On 90 generated hard
  Suguru the puzzles whose hardest step is one "with techniques" went from 45 to 17, on 79 Sudoku from 17 to 2. The
  solver also finds shorter what-ifs this way: 13 of the 90 fell by half a grade or more, while 3 rose (one by 3.6: a
  cheap step early can lead to a dear one later). In the played puzzles one of 30 steps became 15, and one of 14 became
  3, with a triple. **The price:** training boards "with techniques" are rarer. On 8 tries each, Suguru found 7 (13
  seconds on average, before 5), Sudoku 4 (22 seconds; before, 7 in 11 seconds). A whole new game that needs one turns
  up in 2 of 6 tries on 8×8 Suguru and 0 of 6 in Sudoku (before, 6 of 6 in both); the app then says so and gives the
  closest, as it already did for Both ways.
- **After the game the number comes first.** On the solved page, in the route analysis and in Go through your game,
  the number is circled from the first step and the steps say why; the opening "Look at the blue cells" is left out
  there, since the number is known. A what-if's conclusion is said with its picture. The campaign's example has the
  words that go with its picture.

### Changed (behind the scenes)
- The grade: `link` is 0.1 for the what-ifs in both games' weights (`fit` 17 and 6), `cap` 19.9, and `supCut` prices the
  technique a rung lower without it. The simulated route avoids a long what-if a little more often, so two of Suguru's
  guide boards and two of Sudoku's got new positions, and Skill's grade profiles (`statprof.js`) were made again. They now say how far
  the techniques alone take the scale (`top`: Suguru 9.25, Sudoku 9.5), and the repertoire is read up to there: the curve
  knows nothing of length, so it lay flat above and would have lifted a Skill of 7.0 to 8.3 for no better play. The Java weights are
  generated too, but the parity test was not run (no Java here).
- The simple moves inside a what-if have one owner, the technique table (`within` of the what-if with singles, now 2).
  `tutor.js` `innerTechs` leaves them out, and `tryTech` names a what-if by what carries it, not by the search that found
  it; the Java solver does the same (not compiled or run here). Both ways still follows singles only.
- Chains and what-ifs: `tutor.js` `chainWays` splits a chain at the link nearest its middle; `draw.js` draws its two `ways`
  with what they rule out (`out`). `tone` is how strong a tried number stands. All with one mark, `wayMark`, in Suppose's two
  colours; look.json now calls them "one way it could be" and "the other way". They are easier to tell apart for the
  colour-blind than the highlighters' two (a difference of 16 against 10 in the light theme, 17 against 14 in the dark).
  In `tutor.js` `stepView` draws every step, `trialViews` and `bothViews` the what-ifs; the long what-if in stages
  (`trialStages`) and `withAfter` in analysis.js are gone. In the wall's picture every option of the red cells has its
  reason marked, in this or an earlier picture of the hint (73 of 74 checked). The campaign's example is chosen by its
  steps, no longer by its number of pictures.
- A training task's solution is the hint's own explanation (`trytask.js` `tryShown`), or, where the hint would leave a long
  one to Suppose, the task's own short way (`tutor.js` `pathViews`). A contradiction where two numbers can only go in one
  cell is now called that, not "nothing left". The guide got new boards for W-Wing and the three chains in Suguru and the
  three chains in Sudoku: the number found no longer covers an end.
- The guide is a screen in the app (`guide.js`, drawn by `boardSvg`) in place of four generated pages in a frame. Its boards
  are in `tools/guide/positions.json`; `tools/guide/build.js` solves each with the tutor, checks it and writes
  `guidedata.js` (12 KB per game), and `tools/guide/find.js` finds new ones. Gone: the two old builders with their
  templates and texts, `GAME.guide` and the technique table's `guide` anchors. `tools/check.py` checks the boards where
  Node is installed. Danish: 121 new texts, 19 unused dropped.
- `traingen.js` (was `drillgen.js`) has one finder for all techniques, `findTrain`: it walks a generated puzzle's
  easiest route and picks a position where the technique is next in the step's range of empty cells. Tested for every
  technique and step in both games (Node, 11 Dec.): the technique was next on every board found; most take under a
  second, the rare what-ifs 2 to 14 s, made in the background. `drill.js` and `games.js` are gone, with their screen,
  `GAME.drillLevels`, `drillSingles`, `drillFind`, `games`, `parScale` and 300 lines of styles; `GAME.trainSteps` holds
  the steps. The technique table's `drill` and `par` became `train`.
- Hints: `tutor.js` builds every picture as blue (`pattern`, `work`), yellow (`target`) and red (`bad`); its views no
  longer carry `legend` or `badges`, and step titles are the technique's name without a number. `draw.js` draws `work`
  as a blue cell instead of a ring, links and the reach in `--outline` (now blue), and an assumption in `--supA`;
  `legendHtml` and its styles are gone. `stepsHtml` (analysis.js) circles the number on every step and drops the nudge.
  Danish: 54 new texts, 94 unused dropped.
- The statistics model's version is 2026-12-14a only for Skill's bands in the seals (the last game of each day, of each
  week before 60 days ago), so the statistics are read again once.
- Test mode copies every key of the data registry to `<game>.test.*` and reads and writes only those until it ends. If
  there is no room for a full copy (your data is about 1.4 MB, and some browsers stop at 2.5), it leaves out the moves
  of all but the newest 20 games. The headless check plays a game in it and compares your own data before and after.
- The tries to train on are in `trytask.js` (pure core): what a position has to offer, and the four questions the judge
  asks of the board as it stands (does this number follow, is there a contradiction, what do both ways take, what is the
  other way). The technique table's `tries` says which techniques they are. Checked against code of its own that uses
  nothing from the tutor: on 672 boards for parts 1 and 2 (both games, all seven techniques) every start, path and end
  holds; on about 3,500 numbers placed at random in tries the judge agrees on every contradiction, every other way and
  everything both ways take, and never passed a try that the solution refutes. In Suguru it refused 12 of 1,952 numbers
  that did follow, all several steps ahead in a try that was failing; none in Sudoku.
- The waiting time for the first board of a set (the next ones are made while you play): parts 1 and 2 a few seconds. Part
  3 about 3 to 8 seconds for most, and 10 to 25 for both ways and the what-if with techniques. Parts 1 and 2 use puzzles
  that need a chain, which are made five times as fast as those that need a what-if.
- tutor.js no longer offers what the Quick call game used (`houseName`, `houseKey`, `king`, `chainsAt`, `bothAt`).
- The technique table's method flag `train` (training of its own: the nook) replaces `noDrill`, and the old pattern search
  for drills (`drillApps` in tutor.js) is gone, with the finders' option for patterns that give nothing. The grades of 584
  puzzles are the same without it.
- A hard step found in 0 ms no longer reaches the speed in Skill: its logarithm made Skill "not a number" from then on.
  Only a test that plays at once did it; the shortest of the 5,826 moves in the exports took 0.39 s.
- The update was tried from build 2026-12-09a on the latest export: 416 games before and after, the same times and moves,
  and a second start changes nothing.
- Data version 7: the drills' ratings, their boards made ahead and the practice log are removed from the device at the
  next start (exports made before keep them; an import ignores them). Training boards from before get a result from
  what was logged then (found, with help, lost or left).

### Fixed
- **A shared link with a broken code now says so.** A link whose code had a broken `%` sequence (`#SU1-%E0`)
  stopped the app from reading it, and nothing happened; now the code is read as it is and fails with the same
  message as a pasted code.
- **A link to the guide opened it behind the sheet** (the route analysis, Go through your game): nothing seemed to
  happen until you closed the sheet. Now the sheet closes, and Back from the guide opens it again. Back from the guide
  and from the tools' help goes to the screen you came from; it went home from everywhere but the game.
- **A training board that is judged is no longer "in progress".** Home offered the last one of a set as Continue, and a
  new game asked whether to drop it.

## 2026-12-09a

### Changed
- **The solved page fills in sooner.** The route analysis's helper (a background worker) is started once, a few seconds
  after the app opens, and kept; before, every game started a new one, which loads the app's 18 scripts before it can
  begin, in the published app perhaps over the network. The analysis itself takes a few ms (your 158 games with
  moves: 4 ms typically, 0.25 s at most, on a laptop). On a simulated slow phone with 80 ms per file, the page filled
  in 2.2 s after the last number; now it opens complete after 0.75 s (0.65 s of that is the pause to see the finished
  board). The game history (820 KB) is saved once after the analysis, after the page is drawn, instead of twice.
- **The time on the solved page shows your normal's real shape,** from the forecast's own draws for that game, with
  the expected time under its mark. The shape of 7 Dec. was drawn through three numbers: it put the thick part in the
  middle, while the real one is thickest on the fast side, and it cut the long slow tail (the games where you would
  miss a technique) at 1.7 × the 90 % point, where it reaches 2.2 × typically and up to 10 ×. Everywhere else (the
  campaign, training, a game opened later) the time is in words: "Expected 3:40. Your normal: 8 in 10 between 1:30 and
  8:30." Nothing new is stored: the draws stay in memory for the game just played.

- **An interruption no longer reaches Skill on a hard step.** A hard step whose search was cut by a stop of the clock
  still counted in Skill; it is now left out, as the easy steps were (interruptions may cost Performance and Focus,
  never Skill). On your 405 games it moves Skill by 0.02. The statistics are rebuilt once (model version 2026-12-09a).

- **Timed trial: a wrong number in hardcore is a loss.** It moves your level down like a time out; before, it left the
  level as it was.
- **Timed trial: higher levels have larger boards.** Suguru: 6×6 below level 5, 7×7 from 5, 8×8 from 7 (before,
  always 6×6). Sudoku stays on 9×9. The rules on New game say which board each level is played on.
- **Campaign: practice adds up to a new try.** After a board that did not go well, practice is one amount towards a new
  try, shown as a percentage: a puzzle that needs the technique, solved without hints, counts up to a third, by how well
  you played it (its Performance against your Skill: all of it at your Skill or above, nothing a grade or more below);
  a training board where you find it without a hint counts a fifth, a practice board a fifteenth. Before, it was one
  count of a single kind (3 puzzles, 15 practice boards or 5 training boards). Practice still never moves the step's
  rating or passes it.
- **Campaign boards are at least 6×6:** the size chosen in New game, or 6×6 when that is smaller (before, anything but
  4×4).
- **"Needs attention" is an orange now, not an ochre** (#c17924 light, #f7ab5d dark; slower than your normal, below
  the band, a harder move, a warning). As small text it takes a darker shade (#8d5d2b in the light theme), because an
  orange light enough to look orange is too faint to read as text on white. Suppose's first way was the orange; it is
  brown now (#573d0f / #ae8c59), so the two stay apart where both appear (the route's strip, the race chart).
- **Danish: "træn" is always practise and "øvelse" always training.** Six texts said "øv" for practise and the drill
  ladder's text said "øvelse" for a drill, so Practice ("Træning") and training ("Øvelse") could not be told apart
  there. The look check now holds both words, and "øvelse" may appear only where the English says training.

### Removed
- **Go through your game from the solved page.** It opens from the route analysis, by a tap on a move.

## 2026-12-07a

### Added
- **Suppose:** "what if this cell is 4?" as a tool beside the pencil. Tap Suppose, then a cell and its number: the
  board gets a frame in the assumption's colour and you play on in that layer (the pencil and its help work as usual).
  You end it yourself: **It fails** (the cell loses the number), **Keep** (its numbers become real) or **Drop**; **Other
  way** tries a second number from the board as it was, with the first way's numbers as small marks, and **Keep
  shared** keeps what both ways give. Undo past the assumption drops it. A guess is not forbidden, but it is on the
  record: each use is logged at its place, and the route analysis and Go through your game mark it like a hint. Not in
  the timed trial.
- **The pencil's help is a setting** (Settings → Help while playing): placing a number takes it from the pencil marks
  of the cells around it. Off, the pencil is just a pencil. On by default, as before.
- **Each stop of the clock is logged** (a pause, the app in the background or the phone locked, leaving the game), at
  its place and with its length. The move whose search it cut is not judged as an ordinary search, and the route
  analysis and Go through your game show where it was: a break in the chain of thought.

### Changed
- **The solved page is quiet:** "Good job!", your time against your normal, in a mode the next game's target, and the
  next puzzle. Beyond that it speaks only when there is something to say: a pattern you missed that cost 30 s or more
  (on its board), or your first find of a technique on your own. Errors alone are not worth a second look. The route
  analysis, Go through your game, the board and the seal's details are one tap away. Before, the same report came
  after every game and turned into noise.
- **The time's line reads one way:** always "Faster than 70 % of your normal" (before, "slower than" on the other side,
  which read as a second scale), and your normal is drawn as its shape, thick where most of your times fall and thin
  at the tails, with your time as a mark on it. Before, a band with two end points said nothing of how the times
  spread.
- **The route analysis is the map:** its chart is now a race, your time so far against the expected time along the
  plan (the puzzle's easiest route as it stood at the start), with two strips under it, your moves and the plan's
  steps, coloured by technique family from the singles (light) to the what-ifs (dark). An error on the board is shaded
  and the plan faded there; stops of the clock and uses of Suppose are marked. A tap on a move opens it in Go through
  your game. Before, each move's technique level over time, which said little when most moves were at the bottom.
  "Time per technique" went (the statistics have it); the lapses stay.
- **Go through your game is the GPS:** its verdict on your move comes from the hint at that board ("You used pairs;
  the hint's way was a hidden single"), no longer from the route analysis. The two answer different questions.
- **Chains became Colours:** two highlighters and one gesture. Tap a pencil mark once for A, twice for B, a third time
  to clear it; tap a cell away from its marks to colour the cell. Choosing a number is optional. The colours mean what
  you say they mean: the app adds no logic to them (it no longer shows a coloured cell's number in the others of its
  colour). The guide is rewritten for the colours and Suppose.
- **The aids have a scale:** no aid, colours, pencil, Suppose, hint. A game is marked by the most it used ("with
  pencil", "with Suppose" beside its grade), and the charts draw each game's dot by its aid (a disc, a diamond, a
  square, a triangle; hollow with a hint), with a filter on "Difficulty over time" to compare games with the same aid.
  Only a hint makes a game "with help".
- **A grade per aid:** colours keep the grade without pencil (they no longer count as pencil), the pencil has the grade
  with pencil, and Suppose its own: each chain or what-if step moves halfway towards the same step priced as the
  technique a rung lower. Halfway is a guess until there are games played with Suppose.
- **Skill's band is back along the line** in the Skill chart, as a ribbon: how sure Skill was at each game, not only
  now. "Below the band" judges each game against the band as it was then, not today's. To keep it fast, a rebuild
  works out the band for every fifth of the latest 80 games (the chart joins them) and each new game gets its own: a
  rebuild of your 337 games takes about 0.25 s instead of 0.1 s (a band on every game would be 3.2 s), and a game
  11 ms more.
- **The statistics' reference time is refitted on your export of 3 Dec.** (337 games, 9151 moves, from 243): your Skill
  6.28 → 6.32, Focus over your last 50 games 104 → 103, their Performance 6.11 → 6.18. Longer what-ifs now count as
  taking longer (the length term 0.05 → 0.16). The record is rebuilt once (model version 2026-12-06a, with the band above). Both test
  suites pass (`sim.js` 34/34, `realpath.js` 16/16). Skill reads speed as well in a busy room as in a quiet one: the
  0.70 of 28 Nov. was the noise of one run (now three seeds, 1.06). Sudoku's copy of the reference follows.
- **The modes are fixed distances from your Skill:** Relax a grade under it, Challenge half a grade over it, Learn the
  technique's band + 0.3. Skill does the adapting, so the modes rise and fall with it. Before, each mode moved its
  distance after every game, and no rule for that could settle: whether a game went at your normal pace does not
  depend on how hard the puzzle was (your normal is for that grade), so a pace rule only climbs and the stall rule only
  sank (your Relax had reached −1.9 of −2). The stored distances are emptied once (data step 6). A rule that does
  follow difficulty (a game's slowest searches against what the board expects) waits for more data.
- **The solved page says the next game's target** in Relax, Challenge and Learn: "The next one: Master 7.1" (Learn:
  with its technique, and how often you found it). The time's bar shows in Relax too.

### Removed
- **The links** of the chain tool (strong and weak lines between marks): they made the tool hard to use. Saved games
  with links drop them.
- **From the solved page:** Well done, the route line and the practice suggestion (home, Statistics and Learn have it).

## 2026-12-03a

### Added
- **Go through your game:** after a game, step through your own moves in your order, on the board as it was before
  each one, and see the hint the game would have given there (the nudge, the steps, the answer) beside what you did:
  "You used pairs; easier was a hidden single." A strip shows every move, with the ones worth a look coloured (wrong,
  slow or harder than needed, a technique, a hint), and « » jump between them. From the solved page, the route
  analysis (so also after the campaign, the timed trial and training), and a game in the statistics. Tapping a move in
  the route chart opens it there.
- **How steady you are with each technique,** in words under the techniques on the Skill tab ("You find pairs
  steadily; you are hit-or-miss with XY-Wing"), and in Practise next. Only from your own finds, once a technique has
  20 of them, and only when it is clearly steady or clearly not: the simulated players (`tools/stats/sim.js`) set the
  bars so an ordinary player is called either at most one time in ten. "You are getting steadier with …" when the
  newer half of your finds is steady and the older was not.

### Changed
- **The single-number what-if follows its number fully:** besides placing the number where a region has one place
  left, it now takes it from a cell outside a region when every place left for it there touches that cell (the step
  it could not take before). 8 of the 252 test puzzles grade lower (one by a whole grade, 7.8 to 6.4; the mean 5.45 to
  5.44), and 2 of your 243 games change (6.0 to 5.7, 6.3 to 6.4). The grading weights' `fit` is 15, so every game is
  graded again once. Java's grader and tutor do the same (no differences on the test puzzles).
- **A move's explanation is the shortest one,** not only one that works on the cell itself: a short what-if elsewhere
  followed by a few singles wins when it is cheaper. 6 of the 22 what-if moves in your games are explained differently,
  most of them shorter.
- **Long what-ifs step by step** (more than four numbers, or a technique inside): first only the assumption, then a few
  numbers at a time, each with the numbers that force it ringed (and a soft band to the cells they rule out), a
  technique inside drawn as its own hint, then the clash. Earlier numbers stay as plain teal numbers. Before, it was
  one picture with an arrow path through every number, in solving order, which read as cause and became a tangle.
  Both ways does the same per way, each way in its own colour. A hint with more than eight steps counts them ("5 / 17")
  instead of a row of dashes.
- **Show, don't tell:** a hint's answer shades the reach from each ringed number to the cells it rules out, and a cell
  ruled out by an earlier step carries that step's number in its corner. Texts without a board beside them name the
  number and its technique, not the cell ("A 4 · pairs"; the route analysis's lessons and errors, "Well done"),
  unless "Cell names in explanations" is on. The assumption is called ringed, not orange (it has been teal since the
  colour table).
- **The route analysis** leads with Go through your game; the share of easiest moves is a line, not a big number, and
  what was not counted (slips, errors shown, moves not judged) is a note at the bottom, not a key point.

- **One meaning per colour, icon and key word,** in one table (`tools/look/look.json`), which writes the colours and
  icons into the app and is checked like the technique table. Indigo is you: your numbers, your choices, buttons and
  links. The stamp (the logo, the seal) keeps the colour of each app's icon, Suguru's red and Sudoku's blue, and errors
  get a deeper red of their own (they shared the stamp's red, so a seal read as an error). Green is better than your
  normal (in the zone, faster, passed; it was indigo), orange needs attention. The heaviest step in the puzzle's bars is
  in the text's colour, not the stamp's red. On the board, yellow is only for cells
  that lose options: a hint's answer is a ring in your colour. The reasoning (the numbers that do the work, what is
  assumed, the arrows) is one teal; the orange arrows and assumptions were hard to tell from the red of a
  contradiction (ΔE 9). The chain tool's colours are sky blue and magenta, used nowhere else. Practice has its own icon
  (a dumbbell; the target was Focus's too). Danish says "skridt" for every step of a solution or the campaign, and a
  practice rating is a **rung** ("trin") on its board ladder.
- **Practice is a screen,** not a sheet. **The timed trial is a mode on New game** (Trial), with its level and rules
  there; its record is a screen of its own, and its row on the home screen goes.
- **The game screen:** the header shows the band and the grade, with the mode under it (and the technique only in Learn,
  training and the campaign, where it is the point; elsewhere it gave the puzzle away). No peak and load, grade dots or
  start line repeating the header. Help is **Hint** and **Give up**: the menu's "Show solution" is Give up, and in
  practice "Show me" is Hint and "Skip board" is Give up, which now counts as not found (before, it did not count).
- **Technique names without numbers** in the technique picker, the puzzle's info, the statistics and the guides: only
  grades have levels. **Nuance** (where within the band) has words of its own, Low, Middle and High (they were band
  words), and sits under **More** in Manual, with Type.
- **The chain tool opens with nothing chosen** and picks no number by itself; A and B show what the next tap does: a
  frame on the cell, or the chosen number in a disc (A) or a square (B). A number marked in pencil keeps its colour on
  the pad.
- **The solved page is one report:** while the analysis runs it shows what is known, then it is drawn again whole (no
  parts popping in). New puzzle is the main button, with Practise under it; the seal's sheet has Back as its main
  button. The grade shows once, with ✎ when you pencilled; no percentage in the route line, no "A clean game" heading,
  no second board when there is nothing to look at, the streak only on the daily card. **In a mode it leads with the
  mode's aim:** Relax with whether it went smoothly or where you got stuck (and no time bar: the clock is no aim
  there), Challenge with Performance against your Skill and the hardest step, Learn with the technique's moments.
- **Statistics:** only the open tab is drawn (0.1 to 0.2 s a tab on a slow phone, from about 1 s), the 4×4 filter is in
  Games (not over the tabs), Debug is a tab only with its switch in Settings, the Skill tab names each technique one way
  and has one speed (the ladder's, in grades; the ↑↓ % in Time per technique goes). Focus waits for three readings of
  your own: "100 = your usual" needs a usual (the first game got one from the reference player).
- **Charts:** a tap anywhere picks the nearest point (Focus's columns were 7 px wide on a phone). The Focus scale's
  median has its own line (it ran into the ends: "66your median 98").
- **One link style** (there were four).

### Fixed
- The guide spoke of "fifteen techniques" (there are 20 examples); it no longer counts. The pencil-and-chains guide
  opened from the chain bar's "?" with its heading under the top bar.

### Changed (behind the scenes)
- **Only the current Skill has a band** (cached per state of the record): a rebuild of 243 games takes 0.3 s instead of
  2.7 s (95 % of it was the band, worked out for every game). The seals keep Skill's value; the Skill chart draws the
  band where it is now. Statistics model version 2026-12-02b: the record is rebuilt once.
- `tools/check.py` checks the look and opens the practice screen; its guest step waits for the reloaded page (it failed
  now and then).

## 2026-12-02a

### Added
- **Pause:** tap the clock (or Pause in the menu). The time stops and the board is covered until you tap again.

### Changed
- **Practice is rated like a chess puzzle,** in the drills and the practice games (ordinary games keep Skill, Focus and
  Performance). Your rating is a **step** on each board ladder, 1 to 6, the boards themselves, instead of a speed level
  0 to 10 that most players started at 0 and stayed at. Each board is judged against the normal time for it: found in
  that time or faster counts fully (so the speed your fingers allow never pulls you down), three times it or "Show me"
  not at all. The step moves a lot at first (about a step a board), little once it has settled (a botched board after
  20 moves it a seventh of a step), and more again after a break. It starts in the middle. The next board is one you
  make about three times in four; at first, harder ones until the trend levels. After a round: each board, why, and how
  far it moved your step; the chart shows each round's end with how sure it is. A board you were away for does not
  count. Your levels become steps (level − 2), not very sure yet.
- **One expected time, told by its place in your normal range.** The time's bar shows a tick at the expected time, your
  normal range as a band, and underneath "Faster than 70 % of your normal" instead of a share of the expected time,
  which was unfair on short boards, where the hand speed is much of the time. The seal, the bar, the praise, the game
  list, the campaign and training all use it; Sudoku, 4×4 and new players get the old curve through the same function.
- **The modes follow your Skill, each with its own aim.** Relax is for flow: below your Skill, down a little when you get
  stuck, take a hint or give up, up when it goes smoothly; the clock does not count. Challenge is a stretch: above your
  Skill (never under it), up after a solve without help at your normal pace or faster. Learn picks the technique and
  plays it at its band, moved by that technique's moments in the game. Each says what it picked and from what. The old
  per-size grades go; each mode starts again from its default.
- **One recommendation:** the home row, the solved page, the statistics, the practice chooser and Learn suggest the same
  thing: the basics while they are not fluent, otherwise where your Skill has most to gain, otherwise (until the
  statistics know you) the campaign's next step.
- **Each move is judged once,** after the game: away (an easy number that took over six times your normal and a
  minute) no longer counts against Skill, Focus or the lessons; stuck is the same for the lessons, the lapses and
  Relax; the after-game note on a quick hard step uses the same mark. Your games are analysed again once.
- **The campaign's bar** moves by the place: at your normal pace or faster on the first board passes the step.
- **The timed trial's level is on the grade scale** ("level 4.2"); its limit is unchanged, the same for everybody.
- **Pencil marks no longer switch the grade during play** (no badge or toast); the grade with pencil is settled when the
  game ends.

### Removed
- **The feel question after a game,** with its table and export (the grade check now copies the puzzles with their grade
  and time), **the personal grade** ("for you ≈") and the time estimate before a game, and **the old concentration
  line** on the solved page (Focus replaces it).

- **A puzzle's technique is the one its easiest route needs,** everywhere: the line under the board, "About this puzzle",
  the stored game, and "require a technique" in New game, training and the campaign. Before, Suguru labelled a puzzle
  by a second, older solver, which disagreed on about 1 puzzle in 25 and changed the game's technique at the next
  regrade.
- **"About this puzzle" lists the techniques from easy to hard,** numbered by their place, with how many numbers on
  the route need each. The one marked hardest is the label's.
- **Your earlier games are analysed again when the grading changes,** not only regraded: a move counts the technique
  today's solver finds for it (after the nook, XY-Wing and W-Wing, about 1 move in 12). Your Skill, Performance and
  Focus move once. The reference times are fitted again on the analysed games, so Focus and Performance stay level
  across the grades (what-ifs now count as slower to find).
- **Export, import and reset cover everything.** Export and import now carry the campaign, the timed trials, training,
  the practice log and the modes' grades; reset clears the games, their statistics and the modes' grades, and keeps
  practice, campaign and training. An export from an older build is still read.
- **The guides use the app's technique names** ("Level 7 · Single-number chain"). The Sudoku guide is rebuilt from
  today's hints, so some examples are new boards.
- **A statistics tab with nothing to show yet says so,** instead of jumping back to the overview.
- **Hints and grading are a little faster** (the solver no longer compares the board as text after each step).

### Fixed
- **A guest's games went into your statistics record.** Guest mode now keeps every one of its keys apart, and ending
  guest mode no longer leaves the guest's game in storage.
- **The campaign and training looked for the mixed triple (Suguru) in band 9,** so its boards took up to 20 s and came
  out around 7.3. It is in band 6, where its boards are found in a second.
- **New game counted the solved puzzles per grade over all sizes;** it now counts them on the chosen size.
- **Smaller slips of the same kind:** techniques were compared by their numbers, which no longer follow the order since
  the mixed triple came in. The after-game note on your fastest hard step ranked the mixed triple above the what-ifs;
  the route analysis's checks whether the easiest technique was at hand, and how much harder your steps were than
  needed, read it as harder than a chain; and training the mixed triple did not count a chain as a harder step.

### Changed (behind the scenes)
- **One file list** (`web/files.json`) in layers: identity and texts, game data, the pure core, data, services,
  screens, start-up. `tools/files.py` writes each `index.html`'s scripts, each `sw.js` and each `worker.js` from it,
  and the tools load the same layers through one loader (`tools/lib/load.js`).
- **One data registry** (`web/shared/js/data.js`): every stored key says whether it is yours, how it is exported and
  merged, and whether reset clears it; one data version (4) with its steps, used at start, on import and by the tools.
  The dead fields `pv`, `oldValue`, `thirds` and `pace` are dropped. Version 5 drops `felt`, `feltOld`, `conc` and
  `est`, the modes' old grades, and turns the practice levels into ratings.
- **One rating helper** (`rating.js`, Glicko-1) for the campaign, the timed trial and practice, which each had a copy.
- **Technique facts only in the technique table** (`tools/grade/techniques.json`): each unit's band, par and texts in
  both games. Eight lists in the code are gone (`LEVELS`, `LEVEL_TECH`, `LEVEL_INFO`, `TECH_TIP`, `TECH_LABELS`,
  `TECH_NAMES_UI`, `GUIDE_IDS`, `gradeStart`), and so is the engine's `TECH`.
- **One solver:** Suguru's rater (about 500 lines) is replaced by the tutor, as in Sudoku. The same puzzles come out
  for 96 of 102 test requests; a band-9 board takes about 15 % longer to find, the other bands about the same. The
  Java version grades as the app does (253 puzzles), but still generates with its own rater.
- **Skill's grade profiles are made again** (`tools/grade/profiles.js`, 330 Suguru and 220 Sudoku puzzles), each with
  the techniques its cheapest route uses, those inside a what-if too; before, they listed what the old rater applied.
  `fit_reference.py --sudoku` now writes Sudoku's copy of the reference as well.
- **`CLAUDE.md`** says how the work is done, for anyone (or any session) picking it up: the aim, the rules, the
  conventions, the release steps and the words used. The READMEs (both languages) describe the new structure, and
  `tools/lang_sync.py` adds Danish texts from a file and drops unused ones.
- **`tools/check.py`** checks that it stays so, and runs before every deploy: the translations, the generated files,
  no technique compared by its number, every stored key in the registry, the pure core free of the page and storage,
  and a headless run of both apps (a board per mode played to the end, every statistics tab, a guest game, export →
  import → export).

## 2026-11-28a

### Added
- **A seal after each game: Performance, Skill and Focus.** The 解 stamp on the solved page becomes a seal once the
  route analysis is done: Performance large (a bolt), Skill and Focus small (a brain and a target). Tap it for the
  names and how sure each is.
  - **Skill** is your level: which techniques you find when a puzzle needs them, and how fast you find the hard steps,
    on the grade scale. A lucky game moves it little; a habit of stumbling counts in full.
  - **Performance** is how this game went, on the same scale: your time against what your own record expected for the
    puzzle as you played it.
  - **Focus** is your attention on the easy numbers in this game against your previous games: 100 is your usual,
    above is in the zone. Below its usual range twice in a session, the page suggests a break.
  - **The time's bar** now compares with the same expected time, and so does the praise under it ("faster than
    expected"). The estimate before a game comes from the same model.
  - Skill and Performance need boards from 5×5 up; Sudoku shows Focus only until it has a reference of its own.
- **Statistics rebuilt around the three numbers,** in five tabs:
  - **Overview:** the three numbers with their trend, Skill over your latest 30 games, the key figures and activity.
  - **Skill:** Skill over time with each game's Performance as a dot, its two parts, "Practise next" (the technique
    that would add most to your Skill, with practice and the guide), and every technique with how often you find it
    when needed and how fast, each with its band. Practice, hints and time per technique are here too.
  - **Focus:** each of your latest 40 games with its band, sessions shaded; what moves your Focus (the game's number in
    the session, the time of day, the board size), mentioned only when the band rules out chance; and the latest dip
    on the board.
  - **Games:** your latest games with their seals, week by week (with the median Performance and Focus), difficulty
    over time, your times by grade and board size, and your solving route.
  - **Debug:** the frozen reference the times are measured against, and charts of how the three numbers fit your
    games: Performance against Skill by grade and board size, the expected against your actual time, Focus by grade,
    and Skill's two parts over time. "Does the rating fit?" moved here.
  - The first time, the statistics read all your games (a few seconds); after that each game is added as it ends.
  - Each panel says in a line what it shows, not how it is worked out.
- **A guide to the pencil and the chain tool: "Pencil and chains".** Open it from the game's menu, or with the "?" at
  the end of the chain bar (it opens at the colours). Four short examples on real boards, drawn as the game draws them
  and stepped through with ‹ ›, with the buttons tapped in each step shown above the board:
  - **Pencil:** writing marks, and how a placed number takes its marks away from the cells it rules out.
  - **Colours:** a number with two places, coloured A and B; a cell that sees both colours loses the number.
  - **Links:** strong (solid: one of the two is right) and weak (dashed: not both), along a chain whose two ends rule
    out a cell.
  - **Links in a cell:** a cell's two options linked, for a chain of cells with two options.
  - **Good to know:** Clear and Undo, hints, what counts as pencil, and the timed trial.
  - Each game has its own examples: Suguru on 5×5 boards, Sudoku on 9×9 boards with the cells that play no part
    dimmed. The links examples are the guide's own; the colour boards were found by a search. Every claim was checked
    against the solution.

- **A new technique in Suguru: the mixed triple.** A triple whose cells a cell sees in different ways: some through its
  region, the rest by touching. It has its own level after the triples, with hints, practice and a guide page. Before,
  the solver counted these as ordinary triples; they are much harder to spot.
- **A new technique in Suguru: the nook.** A cell that touches every cell of a region but one, while its own region is
  no bigger, has the same number as that one cell; the cell in the bend of an S-shaped region is the classic case. It
  belongs to neighbour elimination's level and is priced like it, with its own hint (an arrow from the cell to its
  twin) and a guide page. Neighbour elimination's practice stays as it was.
  - **Grades:** puzzles that needed a chain or a what-if only because of a nook are now graded lower. In 252 test
    puzzles 86 changed: 71 went down (35 by a whole grade or more), 15 up by at most 0.4; the average fell from 5.8 to
    5.5. Your stored games are regraded once, and the statistics are rebuilt.
  - New puzzles at a level now need that level even when you spot nooks.
- **XY-Wing and W-Wing have names of their own (Suguru).** XY-Wing is the three-cell chain of cells with two options;
  W-Wing is two cells with the same pair, joined by a number with two places in a region. Each is a method of its
  chain's level, with its own guide page, and the hint looks for them before longer chains. Grades hardly change: 4 of
  252 test puzzles, by 0.2–0.3.
- **Relax and Learn adapt, like Challenge.** Each moves its grade after every game in it, per board size. Relax aims
  well under the expected time (0.8 of it) without hints, so it stays relaxing as you get better; Learn aims at the
  expected time without hints, so the technique stays the hard part and not the rest of the board. All three now
  measure against the expected time shown before the game (the statistics model's) instead of the old estimate.
- **Timed trial chart:** the index line has no markers. Each board is a strip you tap for its details, and only the
  latest board is marked (filled when solved in time).
- **Colour a cell itself in the chain tool.** With no number chosen, colour A or B goes on the cell: cells with one
  colour hold the same number, whichever it is (a nook and its twin, the two equal ends of a chain). A frame round the
  cell, solid for A and dashed for B. Once one of them has its number, the empty others show it, small and faint. The
  pencil and chains guide has an example.
- **The short single-number chain has a name of its own.** The three-link chain (a number with two places in each of
  two regions that touch) is now a method of its own inside the single-number chain, with its own hint text and guide
  page. The hint looks for it before longer chains. It is the same level, so grades hardly change (one test puzzle in
  253 moved from 7.3 to 7.2).

### Changed
- **Removed from the statistics, replaced by the three numbers:** the progress index and the week table's speed,
  technique speed, the focus area, concentration, form and fatigue, and "Solved by difficulty" (a grade on 5×5 and on
  7×7 are different puzzles: now a table by grade and board size). Learn mode practises the statistics' "Practise
  next" instead of the focus area.
- **Short lines instead of explanations.** About 25 explanations are now a short line, and tapping it (›) opens the
  whole text. Nothing is hidden for good. One look for all of them, replacing the mix of intro paragraphs, "More" and
  "How it's measured".
  - **Timed trial:** "In time: harder. Out of time: easier." (before, the rules disappeared after the first board).
  - **Campaign:** "One step per technique. No hints." at the top, "Quick, clean boards fill the bar." on the step, and
    "Quick boards count most." after a board.
  - **New game:** "Moves after each game." for Challenge, "Rare. Can take 20 seconds." for the highest grades, "A
    narrow band." for grade 2, "Starts where … is next." for training, "Needs …, close to …" for a technique.
  - **Hints:** the first step says "Easiest next: …. Start at the marked cells, try it, then tap Next."
  - **About the puzzle:** "The hardest step, plus a little for each other heavy step." and "Tallest bar: the hardest
    step." The note that the weights were fitted to the first 17 puzzles is gone (it was out of date).
  - **The route analysis:** "Long lines: where you searched." instead of the section "About the analysis".
  - **Statistics:** Practice ("Beat par to go up."), Technique ("Compared with your own curve.", "Focus: speed,
    spotting and hints.", "Your median time per move.", "↓ faster."), Form ("Pace: + is slower than usual.",
    "Patterns, not proof."), Progress ("Games: solved / played.", "Against your usual time."), Puzzles ("Points rising
    to the right: the grade fits you.", "1 is a perfect fit.", "Time per cell, without hints."), and the estimate
    line ("Usually 0.6 × the estimate.").
  - **Settings:** the pencil choice ("Grade with or without pencil.") and the three Storage notes ("Old games are
    packed; nothing is lost.", "Some games keep it longer.", "The numbers stay; the boards go.").
  - **The campaign's example** opens with the same small › instead of the browser's triangle.

- **Hints are kept in the game's moves** (which number each counted hint was for, placed just before that number), so
  the coming statistics can tell a step you found from one you got past with help. Nothing changes on screen yet.

### Fixed
- After a build that changes the grading, the statistics wait for your games to be regraded before reading them, so
  they never mix old and new grades (the first start after this build takes about 11 s on a laptop).
- Names with capitals inside, like XY-Wing, keep them in sentences ("Easiest next: XY-Wing").
- **Campaign: a full bar on a step that was not passed.** Boards played before the rating (build 2026-11-25a) were
  replayed into the bar only for showing it, so a step could stand at 100 % with "Try again". The replay now applies
  the rule as well, once: a step whose bar those boards fill is passed on the board that filled it, and the campaign
  moves on to the next step.

## 2026-11-27a

### Added
- **Chains: colour and link options yourself.** A new button in the game, Chains, opens a bar with colour A, colour
  B, a strong link, a weak link, and Clear.
  - **Colours (simple colouring):** choose a number on the pad, then tap cells: that number's option gets colour A (a
    blue disc) or B (an orange square). Tap again to remove it. A cell that sees both colours of a number loses it;
    two cells of one colour that see each other mean that colour is false. The colours are blue and orange, which
    colour-blind players can tell apart, and the shapes differ too.
  - **Links:** tap two cells for a line between them: solid for a strong link (only two places, or only two
    options), dashed for a weak one (they see each other). With a number chosen, the line goes between that number's
    options; choosing another number between the two taps links a cell's two options. The same two ends again remove
    it. Lines are slightly bent, so a link along a row does not run through the numbers between.
  - **While it is on:** the pad chooses the number instead of placing one, the other pencil marks fade, and the cells
    where that number is placed are picked out. Tapping cells does not move the selection.
  - **They are notes:** they count towards the grade with pencil, are hidden while a hint is shown, are kept with the
    game, and are undone with Undo. A placed number removes that number's colours from the cells it sees, as it does
    with pencil marks. A timed trial has no chain tool, as it has no pencil.
- **A new technique: the mixed pair (Suguru, level 4).** Two touching cells with the same two options are those two
  numbers between them. When a cell sees one of them through its region and the other only by touching, that is
  harder to spot than a pair it sees the same way, so it is now a technique of its own between pairs and triples.
  - **Why:** in your 222 puzzles only 5 of the 177 pair steps were the simple pair inside one region, and 93 had a
    target that saw the pair two ways. In your recorded moves those took a median 69 s against 16 s when the target
    touched both (only 9 and 5 moves, so a hint, not proof).
  - **The hint explains it:** "The blue cells touch, so they cannot be the same number: between them they are 2 and 3.
    The yellow cell touches one of them and is in the outlined region with the other", with that region outlined. An
    ordinary pair over two regions now also says why: the two cells touch.
  - **"Easiest then" changes:** a mixed pair costs more than a pair, so the after-game analysis no longer calls it the
    easiest move when a pair or a hidden pair would do. The cheapest way seldom needs a mixed pair: 5 of 7,421 steps in
    249 puzzles.
  - **Its own place everywhere:** the guide (a real 5×5 example), New game's technique list, the campaign (a new step
    4), and a practice drill ("Find a mixed pair"). The "Next time" tip for pairs no longer describes only a pair
    inside one region.
  - **Levels from triples up moved one up:** triples 5, chains 6–8, what-ifs 9–12. Your statistics, practice levels,
    campaign, trials and training are moved along once when the app starts, and older exports when imported. The grades
    are recomputed (the triples drill keeps your level). The time curve places the mixed pair between pairs and
    triples, so the other techniques' expected times are unchanged.
  - **Grades:** most puzzles keep their grade; the fit to your times is the same (r 0.744). Java gives the same grades
    (the parity test on 249 puzzles). Sudoku cannot have a mixed pair (a cell that sees both cells of a pair always
    shares a house with both), so it has no step 4 inside, and it still shows its techniques as 1–11 (triples 4).
  - **Not redone:** the route analysis of games you have already played keeps its verdicts from the old solver; new
    games use the new one.
- **Training: start where the technique is next.** Choose a technique in New game (from neighbour elimination or locked
  candidates up) and switch on "Start where it is next". The board then starts part-solved, at the point where that
  technique is the next step.
  - **Once you have placed a number that needed the technique,** a bar under the board says so ("Single-number chain
    found in 01:12", or "placed with a hint") and offers "Next board". You can also play on to the end.
  - **A number that needs more than the technique** (a harder step, or a guess) does not count, and the board says so.
  - **Not part of the statistics.** Training boards are kept in their own log (in the export), and the time curve,
    grades and play modes never see them.
  - **Practice** has the chains and what-ifs (levels 6–12) as training boards, below the drills. Each row shows how
    many times you found it without a hint.
  - **The campaign** counts them: for the chains and what-ifs, 5 training boards where you find the technique without a hint
    unlock a new try, as do 3 puzzles that need it. Before, those levels had only puzzles as practice.
  - **The generator** now looks for a board whose easiest way really uses the technique when it has to start there.
    The campaign's part-solved boards use the same search. Before, in a sample of 6×6 boards, a third of those for the
    single-number what-if and half of those for the what-if with singles could not start there, because the easiest way
    (by price) used another technique.
- **Campaign: a bar per step, filled by a rating.** Instead of three good boards in a row, each board moves a rating
  for the step (Glicko-style, as chess and Lichess rate players), and a bar shows how far the step has come. A full bar
  passes it.
  - **How a board counts:** within your usual time counts fully, less the slower it was, nothing from 2.5 times it or
    when it was not solved without help. Early boards move the bar a lot; it moves less as it settles. After a long
    break it drops a little, until a board shows you still know the technique.
  - **How many boards:** with nothing known, two quick clean boards pass a step; if you have already solved 3 games
    that need the technique, one can. Slower boards need more. Over twice your usual time, or not solved without help,
    still means practising outside the campaign first.
  - **After a board** the sheet shows the bar with what that board added (lighter) or took away (red), and "one more
    quick board can pass" or "at least 3 more". Boards played before keep counting: they are replayed into the rating.
- **Campaign: an example board at the start of each step.** A real board where the technique is the next step, drawn as
  the hints draw it (the pattern, what it rules out, the legend), with "Step by step" for the whole explanation. It is
  on the campaign page, and on the sheet after the board that passes the step before. Open when the technique is new
  to you; folded away to one line when you already know it (3 solved games that need it, or a board of the step
  played). Found in the background the first time and kept on the device. The rarest Sudoku techniques (both ways,
  what-if with techniques) may not be found in the time; they are then left out until the next time the app starts.
- **Campaign: the first two boards of a step start part-solved, counted over the whole step.** A new try after
  practice starts from the beginning: seeing when the technique is needed is part of the lesson. Before, each try
  started with two part-solved boards.
- **Sudoku: small boards, 4×4 and 6×6.** New game offers 4×4 (2×2 boxes, numbers 1–4) and 6×6 (2×3 boxes, numbers
  1–6) next to 9×9.
  - **4×4 is for speed:** every 4×4 Sudoku is solved with singles alone (checked on all 3.5 million with 4–7 givens),
    so its grade stays under 2. New game says so, asks for no higher grade (no long search for what is not there),
    and Learn requires no technique on it. Pencil marks sit two by two, like the boxes. 4×4 games are a statistics scope
    of their own, as in Suguru; the other one is now called "6×6 and up".
  - **6×6** reaches the chains and sometimes a what-if; grades up to about 6.
  - **Codes:** SD1-6X6-… and SD1-4X4-…, and plain puzzles of 36 or 16 characters, load like the 9×9 ones.
  - **Unchanged:** the daily puzzle, the drills, the guide and the timed trial stay 9×9. A size chosen before is kept:
    the choice is now stored by its size, not its place in the list (in both games).

### Changed
- **Statistics, Concentration: a board instead of a chart.** The bar chart of lapses per 100 moves, with its colours,
  dashed line and notes on how it is measured, is gone. Instead:
  - **One sentence** on your last 20 games ("Fine…", or "In 2 of your last 20 games, easy numbers dragged on while
    others were waiting, or errors crept in") and **what to do** in bold: stop after two games when most lapses came
    in the 3rd game of a session or later, a short pause halfway when most came in the second half of a game,
    otherwise a break when easy numbers start to drag.
  - **The latest lapse on the board:** the number that took long ringed in orange, and the easy numbers that were
    there to take ringed in blue, with the numbers already placed in grey ("00:58 for the orange number, while the blue
    ones were just as easy").
  - The game's own line after a game no longer compares "lapses per 100 moves" with your usual.
- **The timed trial is rated with Glicko too,** instead of a fixed staircase (+0.25 in time, −0.25 otherwise, ±0.5
  for the first 5 boards). Each board is a game against the board: a win when it is solved in time, against the
  board's actual grade. The next board is at your rating, where you solve about half in time.
  - **It moves as much as it is unsure:** the first board in time moves you about 0.6 grade, and after about 20 boards
    a board moves you less than 0.1. After a break it moves more again. A wrong number in hardcore still leaves it.
  - **The trial screen is short:** the index, the number of boards, the chart with the index's likely range as a band,
    and the latest boards. The rules (one line) show only before a flavour's first board; the explanations of how the
    index is found and what 100 means are gone. The sheet after a board only says whether the next is harder or easier.
  - **Boards played before** are replayed into the rating once, so your index starts from your results so far, and
    their history is redrawn with it (one measure on the chart, not the old staircase).
- **Suguru 4×4 with regions of at most 4 cells:** asking for a grade above 4 now gives a 4 at once, instead of searching
  for 20 seconds and saying it could not find one. New game already said 4 is the highest there.
- **The route analysis is kept for your latest 200 games** instead of 40, to collect data for the grading
  experiments (about 2.3 KB per game). A setting of 40 is raised once; a smaller choice is kept, and Storage offers
  200, 40, 20, 10 or the latest only. When storage runs full, the old games' analysis is still removed first.
- **"Practise the technique" in the statistics' focus area** starts a training board for the chains and what-ifs (it
  used to open New game with the technique chosen). Singles to triples still open their drill.
- **A drill's "Show me" outlines the region** its explanation talks about ("the outlined region"), as the hints do.
- **Quick call's claims are a few big words under the board:** "Easy 4", "A pair", "Only places for 2". The board
  shows the rest: the blue cells, and for "only places" the row, column, box or region outlined. Screen readers and
  the list of misses afterwards keep the full sentence. With the setting "Cell names in explanations" the sentence
  with names is shown small under the big words.
- **Your time after a game, at a glance.** Under the heading: your time, a thin bar with a tick at the expected time,
  and the percentage ("04:32 ▬▬▬▬▬|▬ 120 %", with "expected 03:50" under the tick). Before, the estimate was a sentence
  ("Your estimate was 03:50. You took 1.2 times as long.") and the time sat among the facts. The campaign uses the same
  line, and the timed trial shows it against the limit.
- **The home screen is about playing.** At the top: Continue, the daily puzzle and New game. Below them, the other ways
  to play share one list, one line each with a short status: Campaign ("Step 2 of 11"), Timed trial ("Soft · index
  116") and Practice (the drill your last game suggests). Then one row with Statistics, Guide and Settings, without the
  small print. Everything fits on one phone screen.
  - **The daily puzzle** shows only the grade, the size and your days in a row (or "Solved").
  - **Practice** opens a sheet with the suggested drill first and all the others below it (before: a card plus a "More
    practice" link).
  - **Moved off the home screen:**
    - the puzzle code: to the bottom of New game ("Or load a puzzle code"), together with the rules;
    - guest mode: to Settings ("Let someone else play"). The band at the bottom still ends it.

### Changed (behind the scenes)
- **One table of techniques.** The order of the techniques, their families (basic, chains, what-ifs), which have a drill,
  which are rare and where they sit on the time curve now live in one table (`tools/grade/techniques.json`). The code
  asks the table ("is it a what-if?", "has it a drill?", "is it harder?") instead of comparing level numbers (about
  160 lines in 17 files), and the Java booklet generator reads the same table. A level's number is now a name that
  never changes, and the order is looked up.
  - **What it gives:** a new technique is an entry in the table, a finder and its texts, without renumbering or moving
    your stored data. Tried on a copy: making the hidden pair a step of its own after the pairs needed no code change,
    and JavaScript and Java still gave the same grades.
  - **Nothing else changes:** grades, hints, the route analysis and generated puzzles are the same as before (compared
    on 1,415 recorded results, the generator on fixed seeds, and Java on 249 puzzles), apart from the two fixes below.
  - **The numbers shown are the place in the game's order:** Suguru 1–12, Sudoku 1–11, in New game, the statistics and
    the guide.
  - **A typical time for a technique you have no moves for** follows the time curve's rungs again (it had used the new
    level numbers since the mixed pair came in).

### Fixed
- **Two slips from the mixed pair's renumbering (not in any build):**
  - **A what-if with techniques** could use only up to pairs inside its assumption, not triples. With triples back, 3
    of 249 test puzzles grade lower again, as in the last build (7.5 → 7.0, 7.6 → 7.2, 8.2 → 7.9).
  - **The hardest technique in a hint** was the highest technique number, so a hint with a mixed pair and a triple or a
    chain called the mixed pair the hardest. It now follows the table's order. No test puzzle's grade changed.

## 2026-11-25a

### New
- **Play modes in New game:** Manual (as before), Relax, Challenge and Learn. In a mode the app picks the grade from your
  own games, and one line says what and why ("Challenge: Very hard 5.2 · 6×6, a little above your usual 4.7 on this
  size"). The size stays your choice. "New puzzle" after a game and in the menu follows the mode.
  - Relax: a grade under your usual (the median of your latest 20 solved puzzles without hints on that size).
  - Challenge: a little above your usual to start with, then it moves after each game in the mode: +0.3 after a solve
    without hints at or under your estimate, +0.1 when somewhat slower, −0.2 when slow, −0.4 after hints or giving up.
    Kept per board size.
  - Learn: puzzles that need your focus technique (or the one you have met least), around your usual grade.
- **Campaign (first version):** a path through the techniques, one step each, in order, on the home screen.
  - **During a board:** there is no hint button and no check for errors, without any notice about it. "Give up" in the
    menu ends the board.
  - **After a board:** the sheet has the conclusion as its heading ("Singles passed", "Good board: 2 more to pass
    pairs", "Too slow to pass: practise pairs first"). Then come the time against your usual time, and the same
    analysis as after any game: the moments worth a second look, the route analysis and the final board.
  - **Statistics:** campaign boards are kept by the campaign (the latest 20, with their analysis), not in the
    statistics.
  - **Passing a step:** a step you already master is passed on its first board when you solve it within your usual time
    (your estimate for that board). Otherwise it takes 3 boards in a row without help, each within 1.5 times your usual
    time.
  - **Starting where the technique is needed:** the first 2 boards of a step start part-solved, at the point where the
    technique is the next step, and you finish the game.
  - **Practice in between:** when a board does not go well, the step waits until you have practised outside the
    campaign. That means 3 normal puzzles that need the technique, solved without hints, or 15 practice boards of it
    (singles to triples). The campaign offers both, and the practice games count in your statistics as usual.
  - **Step names:** the steps are the 11 technique levels. The numbers are a first guess, to be tuned.
- **Timed trial:** boards against the clock, on the home screen, in two flavours with a level and an index each.
  - **Flavours:** soft lets you erase and correct; in hardcore the first wrong number ends the board.
  - **The board:** always 6×6 (Sudoku 9×9). There is no pencil, no hints and no check, and the time left counts down.
  - **The difficulty follows you:** solved in time, the next board is 0.25 grade harder; time out or give up, it is
    0.25 easier (0.5 during the first 5 boards). A wrong number does not change it.
  - **A fixed point:** the time limit comes from the time model's starting point, which is the same for everybody, not
    from your curve. On your boards it is about 1.2 to 1.3 times your usual time. The index is 100 at grade 3.0 and
    rises about 35 % per grade.
  - **Its own statistics:** a screen with the index, the grade now, a chart of the index after each board and the
    latest boards. Trial boards are not in the normal statistics.
  - **After a board:** the result as the heading ("Solved in time: index 100 → 116"), then the same analysis as after
    any game.
- **Guest mode:** "Let someone else play" on the home screen. A guest's games, curve, practice levels and game in
  progress are kept apart and deleted when guest mode ends, so nothing they do counts in your statistics, curve,
  progress, practice, daily puzzle or days in a row. Your game in progress waits and comes back. A band at the bottom
  of every screen shows guest mode; tapping it ends guest mode, and it also ends by itself when the app is opened after
  30 minutes away. Export, import and reset are not available while it is on.

### Changed
- **One drawing code for every board** (`draw.js`): the game board and the small boards in practice, after the game
  and in the route analysis are drawn by the same code from what is on them (numbers, notes, the selection, rule breaks,
  highlights, options, assumptions, circled numbers). The game board looks exactly as before (checked pixel for pixel
  in both apps); the small boards now look like it (the same numbers, lines and frame). It is the base for showing,
  not telling, in the explanations.
- **Explanations show instead of tell.** Hints, the boards after the game and in the route analysis, and the
  practice texts point at the board instead of naming cells. Each step says its conclusion first ("The yellow cell
  cannot be 3."), then why in a sentence or two, about what the board shows:
  - blue cells for the pattern, with its own options picked out in small blue circles;
  - yellow for the cells that lose options (the lost ones struck out);
  - an outline round the region, row, column or box it is about;
  - a green ring on the placed numbers that do the work;
  - arrows for chains and what-ifs, from a solid orange ring where the assumption starts to dashed rings for what
    follows, and red for the contradiction;
  - cells that play no part dimmed, on bigger boards.

  A legend under the board names the colours shown, once, so the sentences never name colours you have not been shown.
  The colours are checked for colour blindness in both themes, and each role also has its own shape.
- **Setting: "Cell names in explanations"** (Help while playing, off by default). On, the explanations are worded with
  cell names as before (b3, the region with c3 and d3), and the whole chain in words comes back under a chain hint.
  Screen readers always get the version with cell names.
- **After the game, a number is shown as it is marked on the board**: a small ring in the board's colour instead of
  "c1 = 1" ("You searched 08:46 for ①"). The same holds for the boards' captions, the advice for next time ("The region
  had only one empty cell"), and errors ("It touched another 3").
- **Quick call's claims are shorter and name no cells:** "The blue cell is an easy 3.", "The blue cells are a pair.",
  "In their row, 5 can only go in the blue cells." When a claim missed a place, that place is yellow on the board
  afterwards.

### Changed (grading)
- **Region shapes count as singles.** A cell that touches every cell of a region one smaller than its own region cannot
  hold any of that region's numbers, so it is its own region's largest number whatever else is on the board (a cell in
  the bend of a 4-cell L, in a region of 5: 5; a 3-cell block next to a cell in a region of 4: 4). It is now found as a
  single, with its own explanation (the region outlined, "Region shape"). It came up in 111 of your 222 puzzles (148
  cells, never a given); the grader had priced 94 of them as neighbour eliminations. 77 of 249 test puzzles grade lower
  (on average 0.24), and the grade follows your times slightly better (0.736 to 0.742 within board size).
- **The next number is chosen by price, not by the order of the techniques.** Hints, the grade and the solver take the
  cheapest way to a number, priced as in the grade: how hard the method is, the length of the reasoning, techniques
  inside and memory. A short chain can now beat a triple, and a what-if can beat a long chain, while a pair stays cheaper
  than even a simple what-if. Where the steps first only remove options, where they lead is compared with the harder
  techniques. With the fitted prices this changes 7 of 249 test puzzles (mostly a triple replaced by a shorter chain,
  0.4 lower on average). Solving takes 1.2 to 1.4 times as long.
- **The price per link is prepared, but at 0.** The weights now have a price per link for each method, so a link in a
  what-if with techniques can cost more than one in a single-number chain. Your times do not support a price yet: even
  0.1 per link in chains lowered the fit (0.742 to 0.733), and making the one-step what-if in your 4×4 of 24 Nov.
  cheaper than the 6-link chain the grader used took what-ifs 0.9 cheaper and lowered it to 0.712. Your moves agree:
  a what-if took you a median 258 s, a pair 62 s and a single-number chain 84 s. The route analysis now stores the
  length of each move's reasoning, so the price per link can be calibrated from the next exports.
- **The route analysis counts the cheapest way as easy**, also when it uses a harder technique than the easiest one
  available (a short chain where a triple was possible).
- All stored games are regraded once.
- **The setting "with pencil" counts from the start.** A game played with that setting counts as played with pencil
  whether or not notes are written, so the heading and the solved sheet show the same grade. The notice of what the
  pencil will cost is only shown with the setting "without pencil".

### Changed (principles; the numbers are provisional and will be calibrated)
- **Practice is measured against par, not your game curve.** Each practice game has a fixed par per board: a first
  look plus a time per find, scaled by board size. Your curve no longer moves practice expectations, so getting faster
  in games no longer makes practice stricter, and the first look at a new board and knowing what to look for are both
  in par.
- **The practice level is a rating.** Each board shows a level: the level the board is set for, plus one for each
  25 % faster than par (minus one for each 25 % slower). Mistakes add time, and "Show me" counts as 1.5 levels below the
  board. Your level moves part of the way towards it: half at first, a sixth after 20 boards. The boards follow your
  level. The easiest boards are level 3, so levels 0–3 are room to get faster on them: a slow start still rises as soon
  as you get faster. Levels now run from 0 to 10, and your levels moved up by 3 to keep the same boards. The summary
  shows par at your level instead of what your curve expects.
- **4×4 is a game of its own in the statistics** (not in the menus). The statistics have a "5×5 and up / 4×4" switch,
  and 4×4 has its own statistics, progress, rating check and time curve, learnt from its own games. Its times no
  longer mix into the main ones, where a grade on 4×4 says little about the time.
- **"Does the rating fit?" measures properly:** puzzles without hints, time per cell on a log scale, and within each
  board size, with a table per size and one dashed line per size. Your main games: 0.75 (5×5 0.72, 6×6 0.71, 7×7
  0.91). Before, it mixed sizes and games with hints on raw seconds, and fell from 0.70 to 0.55 as you moved to smaller
  boards.

### Changed (storage and debug notes)
- **The games that matter keep their route analysis.** Clearing older route details (the moves behind the boards,
  moments and replays) now keeps, besides the latest 40 games:
  - **Games with debug notes not yet copied:** they keep their moves until the notes are copied, also when they move
    into the archive.
  - **Games worth a second look:** up to half as many as the latest (20 by default). A moment comes first, then a
    record, then help used or not solved, then an unusual time (under 0.4 or over twice your estimate). Newest first
    within each.

  Ordinary games are cleared first. If storage fills up, those worth a second look go next, and the noted ones last.
  Storage shows what is kept ("the latest 40, 2 with new debug notes and 20 worth a second look"). Before, an export
  could have lost the moves of exactly the games you wanted analysed: both screenshot games and three of five noted
  games on 25 November.
- **Debug notes once copied:** Settings → Debug notes shows how many are new.
  - **Copying:** "Copy new notes" copies only the new ones and marks them as copied, and "Copy all notes" is there
    too. Exporting the statistics and copying a game's debug packet also count as copying.
  - **Deleting:** "Delete copied notes" removes the copied ones and keeps new ones.
  - **Moves:** a game whose notes are all copied no longer keeps its moves for the notes' sake.

### Fixed
- **A moment after the game could show no board** (a long search for a triples number with nothing else easy on the
  board: the side shown first said "That was the only one" and had no board). The side now shows the numbers that
  were just as easy at the moment's own level ("Just as easy then"), and a side is never left without a board.
- **A what-if moment could not be followed.** The moment showed only the hardest step, so for b3 = 2 it proved b3 is
  not 3 but never why it is 2, and the board showed the answer in b3 where the text said "Assume b3 = 3 (orange)".
  The boards after the game now step through the whole explanation (‹ Step 1 of 3 ›), each step on its own board,
  with the assumption drawn in its cell and the answer circled on the last step only. The conclusion is no longer
  repeated after a what-if.
- **An equally easy number was called overlooked.** After a long search that ended in one of the easiest moves, the
  lesson named another number just as easy (e2 instead of your c2) and counted it as overlooked. The lesson is now
  the search for your own number, with the others that were just as easy beside it.
- **"Harder than needed" when the technique was needed anyway.** If solving on the easiest way would need a technique
  at least as hard before that cell is filled, the move was only done early. It now counts as one of the easiest
  ("needed anyway, done early"), with its time for its own technique, and is not a concentration lapse. In your
  latest 40 games, 34 of 37 "harder than needed" moves were of this kind.
- **The analysis credited a route in your head that you did not take.** A move that could be reached by easier
  numbers in your head, but took far longer than that usually takes you and is closer to your time for its direct
  technique, now counts as seen directly (a pair is counted as a pair, not as a 35-second single). The easier route
  is still named.
- **What changed?** explains every new easy number afterwards, not only the first.
- **Count them:** a count off by one is a near miss and counts like a wrong tap (slower), not as a miss. In the
  practice log, all 4 misses in 10 boards were off by one.
- **Sudoku triples drill:** a board for the next round is found while you play the last board of a round, so a round
  no longer starts with a wait, and boards where a pair would also do are only used when no exact one turns up.
- **A new build reaches the phone at once:** the offline copy now checks every file with the server instead of
  trusting the browser's own cache, so a new `build.js` is not missed for minutes.

### Changed
- **Board size is in the time model.** A bigger board takes longer to scan for every move (in your 3,900 moves, from
  0.6 of the 6×6 time on 4×4 to 1.3 times on 10×8). Your time curve now has a size term fitted to your moves, and the
  estimate uses the board's size. Before, small boards were overpriced and big ones underpriced.
- **The estimate is your typical puzzle, not the average.** A few long searches pull the average up, so most puzzles
  came in under it (in your latest 60, 0.82 of it). The estimate is now scaled to how your latest 60 puzzles have come
  out against it, so faster than the estimate is as common as slower.
- **The curve keeps your latest moves of each technique** (1,000 easy numbers, 60 of every other technique) instead
  of your latest 60 games, so a spell of easy games no longer makes it forget your pairs and chains.
- **Progress includes board size.** The index is now measured against your usual time for the grade and the board
  size. The rise to 112–127 in the last blocks came from moving to 4×4 and 5×5; with size in, those blocks are 75
  and 81, with wide bands.
- **Short times show tenths under 10 seconds** (3.4 s instead of 0:03), where 2 and 3 seconds are 50 % apart.

## 2026-11-24c

### Changed
- One version for both apps, the build, set in one place (`shared/js/build.js`). Each app's offline storage is named
  after it: a new build installs a fresh copy of every file and deletes the old one. Before, each app had its own
  storage version that had to be raised by hand, and a forgotten raise could leave old files on a phone.
- The settings show the build in both apps (before: "Suguru 2.0" and "Sudoku 1.0", which never changed). Exports
  include it too.
- The changelog headings show only the build.

## 2026-11-24b

### Changed
- Progress is shown, not concluded. The chart has one point per block of 20 puzzles without hints, counted back from
  the newest, so the last point is always your latest 20. A faded band around each point shows how sure it is, from
  the spread inside the block: where two bands do not overlap, the difference is more than chance. The verdict
  sentence, the first-against-latest comparison and its hidden test are gone. Overview shows the same chart.
- The grade slope behind the index is measured within blocks of puzzles played at the same time, so getting faster
  while moving to harder grades cannot hide in it. Index 100 is your usual speed for the grade over all your puzzles.
- Technique speed: one small chart per technique with the same blocks and bands (150 moves per point for singles,
  10–20 for the others), and a line listing the techniques with too few moves so far. Moves are now measured against
  your time curve fitted to all your moves. Before, it was the curve from your latest 60 games, including your own
  deviation per technique, so a technique you got faster at drifted back to 100.

## 2026-11-24a

### Added
- Suguru: 4×4 as a board size ("Micro"). With regions of at most 4 cells the highest grade is 4, and New game says so;
  with bigger regions higher grades are possible but rare.
- Region colours (Settings → Appearance, off by default): each region, or each box in Sudoku, gets a faint colour,
  and neighbouring regions never share one. On the game board and the practice and after-game boards, in light and
  dark mode, under every highlight.

### Fixed
- The page can no longer be zoomed by pinching or double-tapping.
- Sheets, such as the solved page, always open at the top. Before, a sheet could open where the previous one had
  been scrolled to, and the solved page stays at the top while its boards are drawn.

## 2026-11-23c

### Added
- A temporary practice log: every practice board with the time of each tap since the board appeared (and in Cascade
  how many easy numbers there were to choose from, in Quick call whether a claim was the first on a new board). The
  last 600 boards are kept on the device and included in the export. It is there to measure how long the first look
  at a new board takes (see TODO.md) and will be removed afterwards.

## 2026-11-23b

### Changed
- The practice screens now use the game's own input code instead of a copy: the same fast taps, the same way of
  finding the cell under the finger, and the game's number pad (same look and size on phone and tablet).
- Number keys work in the practice games with a pad (Cascade, Count them), like in the game.

### Fixed
- Sudoku: the number keys 7, 8 and 9 did nothing on a keyboard in the main game.

## 2026-11-23a

### Changed
- Practice boards, number pads and the true/false buttons react when the finger lands, like the main game, instead
  of when it lifts. Fast taps are no longer lost when the screen redraws between them.
- Cascade's number pad stays in place (greyed out until you tap a cell), and the heading no longer changes, so nothing
  moves under your finger.
- The tap that places the last number can no longer also press "Next board", which appears in the same spot.

## 2026-11-22m

### Changed
- Cascade measures seeing, not finger speed: the time from tapping a cell to choosing its number (up to a second per
  number) no longer counts. A 14-second board with 8 numbers now counts as about 8 seconds.

## 2026-11-22l

### Changed
- Practice levels are shown from 0 to 6 instead of 1 to 6.9: the start is an empty bar, and each whole number is one
  board level passed. Your levels are kept; they just read one lower.
- After every round: your typical time per board and what your curve expects, so you can see what it takes to move up.

## 2026-11-22k

### Changed
- Quick call expected one right answer per easy-number time on your curve (about 20 in a minute at 3 seconds), so
  even a good run hardly moved the level. It now expects 1.5 times that per claim (about 13), and the summary shows
  the number your curve expects.

## 2026-11-22j

### Added
- **Quick call**, a fifth practice game: claims about a board ("e4 = 3 is an easy number", "b2 and c3 are a pair",
  "in this region 3 can only go in d5 and d6"), true or false, as many as you can in 60 seconds. A wrong answer costs
  5 seconds. The false claims are near misses. Afterwards you can see the ones you got wrong, with the board and why.
  The one place with a clock: the pressure is the game.

### Fixed
- Technique drills: a real pattern that removes nothing on the board counted as a wrong tap, even on its first cell.
  An audit of generated boards found that most real pairs and triples were such patterns. Every real pattern is now
  recognised; one that gives no number says so and costs nothing.
- Sweep: when the pattern was a hidden pair or triple, its own cells are the ones that lose options, but the game
  ignored taps on them, so about a third of the boards could not be finished. Fixed.
- Count them: a number that follows from a circled one (one step later) is now shown dashed and explained, and the
  pencil marks after the answer take the circled numbers into account. The rule says to count only what the numbers
  already on the board show.
- A number one step later (it needs another of the right numbers first) is explained instead of counted as a wrong
  tap, in the singles drill, after finding a pattern, and in What changed?. A cell that was already easy is explained
  there too.
- Sweep explains a tap on a cell that sees the pattern but has nothing left to lose.

## 2026-11-22i

### Added
- Four practice games, each training one part of seeing, with their own level (1.0 to 6.9) like the drills:
  - **Cascade:** place a run of 8 to 12 easy numbers (tap a cell, then its number); each one can open the next.
    Three boards per round. "Show one" places a number for you and costs a little.
  - **What changed?:** one number drops onto the board; find the new easy numbers it made.
  - **Sweep:** a pattern is given (neighbour elimination or locked candidates, a pair or a triple); tap every cell that
    loses an option. The cells strike out what they lose.
  - **Count them:** how many easy numbers are on the board? One answer; a wrong count shows them all.
- Higher levels mean bigger boards, no pencil marks and positions earlier in the puzzle, and per game: longer runs,
  more new numbers, harder patterns or more numbers to count.
- Time is measured against your own curve for easy numbers, so the levels mean the same as in the drills.
- The practice chooser ("More practice" on the home screen) lists techniques and games; the games also appear in
  Statistics → Technique once played.

## 2026-11-22h

### Fixed
- Practice: the text after a find could describe a different elimination than the board showed. When two numbers are
  locked to the same cells (2 and 3 only in d5 and d6, say), the board struck out only one of them while the text
  explained the other. Now everything those cells eliminate is shown, the text explains exactly that, and every number
  it gives counts.

## 2026-11-22g

### Changed
- Statistics: long explanations are folded. Notes on how something is measured sit behind "How it's measured", and a
  long introduction shows its first sentence with "More". Findings, numbers and short texts stay as they are.
- Focus area: the curve's times per technique moved into "How it's measured", next to the explanation of the curve.

## 2026-11-22f

### Changed
- The practice level chart no longer zooms: it always shows the whole range, 1 to 6.9, with every whole level marked.

## 2026-11-22e

### Changed
- Practice levels are decimal numbers (1.0 to 6.9) that move a little after every board: faster than your curve gives
  up to +0.3, slower down to -0.3, "Show me" -0.4. A board a bit faster than the curve still counts a little.
- Within a whole level, the decimals move the boards slightly earlier in the puzzle (more empty cells), so a higher
  level also means slightly harder boards.
- The level chart zooms to the levels it passes through, so a rise of a few tenths shows. The level bars fill partly.

## 2026-11-22d

### Added
- Practice: short rounds of five boards where one technique is the next step (singles, neighbour elimination or
  locked candidates, pairs, triples). Find the pattern, then tap the cell it gives a number. "Show me" reveals it.
- The level adapts quietly per technique (six levels): quick finds move it up, slow ones or "Show me" move it down.
  No clock or level during play; after the round: the result, the level over the last two weeks, and all techniques.
- A practice card on the home screen (the technique from your last game) and practice levels in Statistics → Technique.
  "Practise the technique" in the focus area starts a drill for singles to triples.
- Practice levels are included in export and import.

### Changed
- After the game: up to three moments shown straight away on the board, one per number. On a phone, tap the board or
  the switch to see your own move; on a tablet both boards side by side. A clean game shows the final board.
- The solved sheet is shorter: a small stamp, the facts on one line, then the board. "New puzzle" and
  "Practise {technique}" come right after it. The concentration line appears only when something was off.

### Fixed
- "had only 1 empty cells" now reads "had only one empty cell".

## 2026-11-22c

### Changed
- iPhone and iPad: the board is as large as the screen allows, and the number pad never ends up below the screen.
- iPad: a wider layout with larger buttons; the route analysis shows its two boards side by side.
- Landscape: the board on the left at full height, the controls on the right. The apps are no longer locked to portrait.
- The activity map keeps its phone size on a tablet.

### Fixed
- On a phone in landscape the board ran off the screen and the number pad was out of reach.

## 2026-11-22b

### Changed
- English is the base language in the code, comments, guides and docs; Danish is a translation (`lang/da.js`).
  Danish phones still get Danish.
- The guides are `guide.html` (English) and `guide-da.html` (Danish).
- The English back button and menu item say "Back to home" instead of "Home".
- Java booklet: English by default, Danish with `--lang da`; English option names, the Danish ones still work.
- The Sudoku guide search may take up to 10 minutes (was 4).

### Added
- The Sudoku guide covers all 14 techniques, including the first example of "both ways"; hints link to it.
- `CHANGELOG.md`, and Danish copies of the READMEs.

## 2026-11-22

### Changed
- What-ifs are chosen by total effort (the whole reasoning's length), not by kind, in hints, route analysis and grade.
- Without pencil, long what-ifs cost more (new term `len`); a technique inside a what-if costs less (`inner` 0.6 → 0.25).
  8 of the 135 saved puzzles changed grade.
- Route analysis: one lesson per overlooked easy number, the three most important first, the rest under "More".
- Advice for an overlooked number says where it could be seen, instead of "look for easy numbers".
- Explanations meant for new players are shown only for the first 3 solved games.
- The game heading shows the hardest technique, peak and load instead of the board size.
- The grade in the heading switches to the grade with pencil once the game counts as played with pencil.

### Added
- What-ifs with techniques find a contradiction straight away when a pair, triple or neighbour elimination gives one.
- Debug notes include the game's moves.

### Fixed
- The same overlooked easy number was listed several times when several harder moves were made while it waited.

## 2026-11-21

### Added
- Sudoku: a new app on the shared code, with its own grade, puzzle codes (`SD1-…` or 81 characters) and guide.
- A front page with both games; Suguru moves to `suguru/`. Old home-screen icons and shared links still work.
- A hint opened by mistake can be closed within 3 seconds without counting.
- "Share the game": copy or share the link to the app.

### Changed
- A hint does not count if you had already chosen the cell and type the hinted number yourself.
- Sudoku's time estimate starts at 8 s per easy move (Suguru's start value gave unrealistically short times).
- The size choice is hidden when a game has only one size.

### Fixed
- Pencil numbers 7–9 were not drawn in notes and hints.
- An old home-screen install could keep showing the version from before the move.

## 2026-11-20

### Added
- Three grades per puzzle: with pencil, without pencil, and "as you used to play" for games from before pencil use was recorded.
- A pencil setting: which grade you see and which one new puzzles are chosen by.
- The pencil's price in the game: what the grade drops to if you start using the pencil.
- "Why is the grade without pencil higher?" in the explanation of the grade.
- Final board: the board as the game ended, with where the numbers came from and where errors stood.

### Changed
- The scale goes above 10 (was capped at 9.9).

## 2026-11-19

### Added
- Debug notes on a game, and a debug package to copy.
- Storage: what takes up space, and clearing old route details while keeping the statistics.
- A compressed archive for older games.

### Changed
- Techniques used inside a what-if count in the grade.

## 2026-11-18

### Added
- "Key takeaway from the game" right after solving.
- A setting for when errors are shown.
- Errors in the route analysis as episodes: main error, follow-on errors and slips.
- Statistics split into tabs; tap a day in the activity map to see its games.
- A Progress section, including technique speed measured against your own time curve.

### Changed
- Grade recalibrated on 93 puzzles: pairs and triples weigh more.

## 2026-11-14

### Added
- A personal grade in the game heading: how the puzzle will probably feel for you.
- "Thought ahead" in the route analysis: numbers you found by placing others in your head first.

## 2026-11-13

### Added
- Boards in the route analysis: your move next to the easiest move at that moment.

### Changed
- The grade's weights fitted to 17 puzzles with measured solving times.

## 2026-11-12

### Added
- English translation.
- Dark theme.
- "Why this grade?" sheet in the game.

## 2026-11-07 to 2026-11-11 · first versions

- 7 Nov: Java generator and difficulty rater, later printable booklets.
- 9 Nov: Suguru strategy guide; web version with hints (the easiest next number) and a decimal grade.
- 10–11 Nov: installable offline app with route analysis, statistics, focus area and the daily puzzle.
