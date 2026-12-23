# The terms

Every term in the game: **what** it is and **how** it is worked out. A term marked **▸** does not fit in its line: the
line is true but leaves something out, and all of it is under [In detail](#in-detail). What makes those complex is in
[What is complex](#what-is-complex). The Danish word is the one on the Danish screens.

## In ten lines
1. A puzzle is solved one number at a time. Each number takes a **technique**: the easy ones (**singles**, **neighbour
   elimination**) or a **hard step** (pairs and up).
2. How hard a step is, is its **effort**. The heaviest step, and a little for the rest, is the puzzle's **grade**.
3. The aids change the grade: with the **pencil** some steps are easier, with **Suppose** more of them.
4. While you play, the game only records your moves and their times. It judges nothing until you are done.
5. A game with a long search at a hard step, or help with one, is a **struggle**; a search nearly that long counts as part of one.
6. Struggles come more often as the grade rises. Where they reach 1 game in 4 is the grade you are **comfortable up to**.
7. **Skill** is that grade, plus your **speed** on the hard steps. It is what you can do, and it moves slowly.
8. **Performance** is how one game went: its time against what your own earlier games predict.
9. **Focus** is your concentration in one game: your pace on the easy numbers. 100 is your usual.
10. **Relax** and **Challenge** pick puzzles a little under and a little over what you are comfortable up to.

**Three scales, and no more:** the grade scale (grade, Skill, Performance, the trial's level), time, and Focus.

```
 THE PUZZLE                                 YOUR GAME
 techniques → effort of a step → GRADE      your moves, each with its time
                                   │                 │
                                   │        ┌────────┴─────────┐
                                   │     easy numbers      hard steps
                                   │        │                  │
                                   │        │       how much of a struggle  time per hard step
                                   │        │                  │                    │
                                   ├────────│──────→ comfortable up to    +       speed
                                   │        │                  └────── SKILL ───────┘
                                   │      FOCUS                          │
                                   │                     ┌───────────────┤
                                   │              Relax, Challenge       │
                                   └→ expected time ← your earlier times │
                                            └── against this game's time ┴→ PERFORMANCE
```

The numbers below are Suguru's, as the code has them on 22 Dec. 2026. **Sudoku** has grades, Focus and the technique
list, but no Skill and no Performance until its reference times are fitted on Sudoku games.

## At a glance

### The puzzle
| Term | Danish | What it is | How it is worked out |
|---|---|---|---|
| **Grade** ▸ | Grad | How hard a puzzle is, from 1 up; most are under 10 | The effort of its heaviest step, plus up to 1.3 for more heavy steps and for meeting it early |
| **Effort** ▸ | – | How hard one step is | 1 + how hard the pattern is to spot + what you must remember + how long the reasoning is + how few easy numbers there are |
| **Band** | Bånd | The grade as a word, Beginner to Diabolical | The grade's whole number; everything from 9 up is Diabolical |
| **Technique** | Teknik | A way of finding a number that you can learn: pairs, chains | One row in the technique table, which gives the order they are taught in. A **method** is one way of doing it (a naked or a hidden pair): the grade prices methods, you learn techniques |
| **Easy number** | Let tal | A number found by a single or by neighbour elimination | The first two techniques in the table |
| **Hard step** | Svært skridt | A number that needs a pair or more | Every technique from pairs up |
| **The plan** | Planen | The puzzle's easiest route from start to end | The solver takes the easiest next number, again and again |

### The aids
A game counts by the most it used. With no aid it has the grade without pencil.

| Term | Danish | What it is | How it counts |
|---|---|---|---|
| **Colours** | Farver | Two highlighters; they do no thinking for you | The grade without pencil |
| **Pencil** | Blyant | Small marks for what a cell can be. **Autopencil** (Autoblyant) fills them in and keeps them in step with the numbers on the board, nothing more | The grade with pencil, from 3 marks or when you set it: 0.5 to 0.8 less effort on pairs, triples and short chains, otherwise the same. Autopencil has its own name in the statistics |
| **Suppose** ▸ | Antag | Try a number in a layer you end yourself | Its own grade: chains and what-ifs cost half-way down to the technique below them |
| **Hint** | Hint | The game shows the next number and why. With pencil marks on the board it builds on the marks you took away and shows the next step: where to look, then the marks that can go, or the number | The game counts as "with help", once the hint has been open 3 seconds or you use it. Each step is a hint |

### The techniques
| Term | Danish | What it is | How it gives a number |
|---|---|---|---|
| **Singles** | Singler | Only one number, or only one place | The cell has one number left, or the number has one cell left in its region |
| **Neighbour elimination** | Nabo-eliminering | A number blocks cells outside its region | All its places in the region touch the same cell, so that cell cannot be it. A **nook** (Krog) is a cell that touches all of a region but one cell: the two cells are the same number |
| **Pairs, triples** | Par, tripler | Two cells for two numbers, three for three | Those cells use up the numbers, so cells that see them all lose them. In a **mixed** pair or triple (blandet) the cells are tied partly by the region and partly by touching |
| **Chain** | Kæde | Links where each end decides the next | One of its two ends is right, so a cell that sees both ends loses the number |
| **What-if** | Hvis-så | Assume a number and follow it | It ends in a contradiction, so the number was wrong |
| **Both ways** | Begge veje | Try both of two possibilities | What both of them give is true |

### Your moves
| Term | Danish | What it is | How it is worked out |
|---|---|---|---|
| **Easiest move** | Letteste træk | You took the easiest way there was | The solver looks at the same board and finds nothing easier |
| **Thought ahead** | Tænkt frem | You found a number after others in your head | It is easy once those numbers are placed |
| **Harder than needed** | Sværere end nødvendigt | You used a harder technique than the board asked for | An easier number was ready, and your technique was not needed soon after |
| **Wrong number** | Forkert tal | A number that is not the solution's | Counted per 100 numbers you place. Not counted: a slip (a single wrong number, gone within 6 seconds, before the next number), and one that only follows from an earlier wrong number |
| **Stuck** | I stå | A long search for that technique | Over 2.5 × your usual time for the technique the board needed, and at least 30 seconds. Before you have a usual for it: 3 × the game's middle time, and 45 seconds |
| **Away** | – | You were not there | The clock stopped for 5 seconds or more: pause, another app, screen off |

### You
| Term | Danish | What it is | How it is worked out |
|---|---|---|---|
| **Struggle** | Modstand | A game with a long search in it | A hard step needed help, or took over 3 × your **usual hard step**: the average of the middle half of the hard steps you found yourself in your 100 hardest games, adjusted for board size |
| **Improvised** | Improviseret | A game where you tried numbers until they fitted, instead of proving each one first | At least five cells had a wrong number, and most of them got a wrong one again. An error that was fixed is not one, however long its trail. It counts in its time and Performance, not in Skill, Focus or the techniques |
| **Comfortable up to** ▸ | Komfortabelt op til | The grade where 1 game in 4 is a struggle | Read off a curve through your 100 hardest games, how much of a struggle each was at its grade, and three games of a typical player |
| **Speed** ▸ | Fart | How fast you find hard steps, in grades | Your time against a typical player's; one grade is 1.94 × as fast |
| **Skill** | Færdighed | What you can do, as a grade | Comfortable up to + speed. It shows "–" until your first struggle |
| **Expected time** ▸ | Forventet tid | What this game should take you | The middle of 301 games played out from your own earlier times. **Your normal** (dit normale) is the span 8 in 10 of them lie in; a game's **place** in it is the share that are slower: "faster than 70 %". It is told once you have three games to build on |
| **Performance** | Præstation | How well one game went, as a grade | Skill, plus a grade for each 1.94 × faster than expected (minus when slower); none without a Skill |
| **Focus** ▸ | Fokus | Your concentration in one game; 100 is your usual | Your usual pace on easy numbers ÷ this game's, on this board size. Above its range is **in the zone** (i zonen) |
| **Range** | Spænd | How sure a number is ("5.9–7.1") | Skill and Focus: where it would lie 9 times in 10, given how much it rests on; Performance: your normal's 8 in 10 |
| **The seal** | – | The game's mark: Performance, Skill, Focus | Performance and Focus of this game, beside your Skill as it was before it |
| **The technique list** | Teknikker | What each technique costs you | **Usually:** your usual time for it, the middle of the steps where the board needed it and you found it yourself. **Stuck:** of all the steps that needed it, the share where you got stuck or needed help, recent games weighing more. **Lost:** the time over your usual on those, per game. **The bar:** all the time a game goes on it |
| **Practise next** | Næste at træne | The hard technique you get stuck in most often | The largest share in the Stuck column, among techniques you have met 20 times. First the easy numbers, if your pace on them is what holds you back; before any has 20, the campaign's next step, and pairs before the campaign is begun |

### Ways to play
In **Manual** you choose size, band and technique yourself, and under More the **nuance** (where in the band) and the
**type** (one hard step or many).

| Term | Danish | What it is | How it is chosen |
|---|---|---|---|
| **Relax** | Afslappet | Flow | The grade where 1 game in 10 is a struggle: 1.35 under comfortable up to |
| **Challenge** | Udfordring | A stretch | The grade where 1 game in 3 is a struggle: 0.5 over comfortable up to |
| **Learn** | Lær | One technique, as the hardest step | "Practise next", at the grade where that technique is typical; a Relax game while the easy numbers come first |
| **Timed trial** ▸ | På tid | Boards against the clock, with a level of its own | The level is the grade you solve in time half the time; Soft lets you correct, Hardcore does not |
| **Daily puzzle** | Dagens opgave | The same puzzle for everybody, each day | Size and band follow the weekday: Monday easiest (6×6 Easy), Sunday hardest (7×7 Expert). It has a place of its own beside your own game, also after midnight |
| **Campaign** ▸ | Kampagne | A path through the techniques, one step each | A bar fills with each board you solve on your own within your normal (before you have one: on your own); a full bar passes the step |
| **Guest mode** | Gæstetilstand | Somebody else plays | Starts from nothing; your data is untouched |
| **Test mode** | Testtilstand | Try the app without leaving a mark | A copy of your data, deleted when you end it |

### Practice
| Term | Danish | What it is | How it is worked out |
|---|---|---|---|
| **Training board** | Øvelse | A board where the technique is the next step; they come five at a time | Done when you place a number that needed it, never judged by time. **Found:** on your own. **With help:** a hint or the solution. **Lost:** a wrong number, or past the step another way |
| **Progress** | – | How far you have come with a technique, a bar with a piece per **step** | A step is how well hidden the technique is: small boards late in the puzzle, up to full boards early in it, then your own games. 4 found of your last 5 pass a step, 2 in a row not found go one back. The what-ifs, the chains and both ways start with two parts more: follow a given start, then choose a part of it yourself |

### After the game
| Term | Danish | What it is | How it is worked out |
|---|---|---|---|
| **Route analysis** ("the map") | Ruteanalyse | Your route against the plan | Every move compared with the easiest there was on that board |
| **Go through your game** ("the GPS") | Gå dit spil igennem | The easiest way on from where you were | The hint you would have had, at each move |
| **Character sheet** ▸ | Karakterark | How you play, as seven places between two names, neither better | Your last 50 games (the dot) and all of them (the ring), each row against its own zero |
| **Moment** | Øjeblik | A place in the game worth a second look | At most three: an easy number overlooked, a long search while easy ones were ready, a wrong number |

## In detail

### Grade and effort
**The idea:** a puzzle is as hard as its hardest place. The rest only colours it.

1. **The plan.** The solver solves the puzzle by always taking the easiest next number. Each number is one step.
2. **Each step gets an effort,** a sum that starts at 1:

| Part | In words | Size |
|---|---|---|
| Spotting | The method's fixed price | 0 for singles, 0.6 neighbour elimination, 2.2 naked pair, 2.9 hidden pair, 3 to 3.7 triples, 1.9 to 2.5 chains, 2.8 to 3.5 what-ifs |
| Hiding | How well this one hides: its shape, how empty the area is, how many cells you must look at | −0.2 to +0.6 |
| Memory | Things to keep in mind at once, *n* | 0.3 × log2(1 + *n*) |
| Length | Links in the reasoning, *k* | 0.35 × log2(*k*); a what-if also 0.1 per link after the first |
| Overview | Easy numbers ready at the same time | 0.5 with none or one, 0.3 with two, 0.15 with three, 0 from four |
| Inside | A what-if that needs a technique on the way | a quarter of that technique's spotting price |
| The aid | What the pencil saves | pairs 0.5, triples 0.6, single-number chain 0.8, else 0 |

3. **The grade** = the heaviest step (its **peak**) + how early it comes (up to 0.3) + the other hard steps (the
   **load**, up to 1; more steps add less and less, and repeats of one method less again).
4. **Only singles in the puzzle:** there is no heavy step, so the grade is 1 to 1.9 by how few places there are to go on.

*Example.* A 6×6 of grade 4.9: the heaviest step is a naked pair, 1 + 2.2 spotting + 0.1 hiding + 0.3 memory + 0.5
overview = 4.1. It comes a third of the way in (+0.2), and seven other steps are hard (+0.6). With pencil it is 4.3:
pairs cost 0.5 less.

**What is measured and what is judged:** the first prices were fitted to 17 puzzles with a measured time, and pairs and
triples again after 93. The mixed pair and triple, the price per link of a what-if and the pencil's savings are
judgement. Sudoku has an older way of pricing the pencil, with eight parts of its own.

### Suppose's grade
Suppose keeps the reasoning on the board, so it helps with what is reasoning: chains and what-ifs. Such a step costs the
middle between its own effort with pencil and the effort of the same step as the technique just below it, without the
price per link. Never more than with pencil. The half is a guess.

### Comfortable up to
**The idea:** as in Elo, a game is won or lost, and your level is the opponent you do well enough against. The opponent is
the grade, and a loss is a struggle.

1. **Which games:** your 100 hardest with a hard step in them, on boards from 5×5. What you can do, not what you play:
   easy games never move it. A game counts half for every 30 days before your last game.
2. **Each counts as how much of a struggle it was,** 0 to 1: 1 with help, else by its longest hard step. 2 × your usual
   hard step counts 0.08, 2.5 × a quarter, 3 × half, 4 × 0.85. So a game near the line does not turn over when your usual
   moves a little. It is called a struggle from half.
3. **The curve** is the chance of a struggle at each grade. Its shape is fixed, so the fit has one thing to decide: how far
   up the grades it lies. It lies where it predicts as many struggles as you had.

| Grade, against comfortable up to | −3 | −2 | −1 | **0** | +0.5 | +1 | +2 | +3 |
|---|---|---|---|---|---|---|---|---|
| Games that are a struggle | 3 % | 6 % | 13 % | **25 %** | 33 % | 43 % | 63 % | 79 % |

4. **Relax and Challenge** are two other points on the same curve, 10 % and 33 %, so their distances are fixed.
5. **Above your games** the curve is an estimate.
6. **It starts from a typical player,** comfortable up to grade 3.5, who counts as three games among yours, half of them
   struggles. So your first games move the curve without deciding it, and after 100 games the three hardly count.
7. **Before your first struggle** the curve is mostly the typical player's, so it is not shown as your Skill, and there is
   no Performance: nothing has yet shown where your limit is. Relax and Challenge read it from your fifth game. Before
   that, on 4×4 and in Sudoku, they keep a distance (−1 and +0.5) from your usual grade, the middle of your latest 20
   solved games.

### Speed
Your times on the hard steps you found yourself, in all your games, each against the reference time for such a step.
The slowest and fastest quarter are left out, and recent games weigh more, as above. A typical player has speed 0. The
typical player also counts as 10 finds of yours, so a new player starts near 0 and moves away as finds come in.

**The reference time** is what one move of that kind takes: a fixed table from played games, by technique, board size, how
full the board is, how many places there are to go on, and the length of the reasoning. It never changes with you.
It lets a quick single and a long chain be put on one scale.

### Expected time and your normal
The game is played out 301 times from your own past:
- **the easy numbers** at the pace of one of your last 15 games on that board size;
- **each hard step** at one of your own last 40 times for that technique. A time where you needed help gets the time it
  would have taken to find added. A technique you have seldom met is filled in with your general speed.

The middle one is the expected time. The span from the 10 % fastest to the 10 % slowest is your normal.
**Performance** reads your time against the middle: twice as fast is about one grade over Skill, twice as slow about one
under. A step you got past with help has your usual time for finding it added, so a hint does not make a game look
quick.

### Focus
Easy numbers need no skill, only attention, so their pace tells how concentrated you were.

- **This game:** the time on its easy numbers ÷ their reference time, plus 5 seconds for every wrong number on the
  way to them (not slips, but also those that follow from another). The first move,
  hinted moves and moves where you were away are left out. An improvised game has no Focus.
- **Your usual:** the middle of your last 15 such readings on the board size, from before this session (a break of 30
  minutes ends a **session**), adjusted because easy numbers take longer in harder puzzles. A size with under 5 readings
  borrows from the others.
- **Focus** = 100 × usual ÷ this game. 110 is a tenth faster than usual. Your first three games are the usual, so it
  shows from the fourth. While fewer than three are from before this session, this session's own games count too.

### Character sheet
Seven rows of five cells. A place is a share from 0 (the left name) to 1 (the right), so no limit is chosen anywhere.

| Row | Danish | What the place is |
|---|---|---|
| **Oracle – Wild mage** | Orakel – Vildmagiker | The share of your games with a hard step that were improvised |
| **Cleric – Berserker** | Kleriker – Bersærk | Your pace on the first easy number after an error ÷ your pace on the others; as quick is all the way to the right |
| **Ranger – Druid** | Sporfinder – Druide | How often your next number is in the same region against how often it is the same number, each against chance |
| **Dwarf – Elf** | Dværg – Elver | How often your next number is three cells away or more, against chance |
| **Monk – Artificer** | Munk – Opfinder | The share of your games with an aid |
| **Bard – Dragon slayer** | Skjald – Dragedræber | The share of the games you chose (not the daily) that lay over the grade you were comfortable up to then |
| **Wanderer – Paladin** | Vandrer – Paladin | The share of days you played |

*Against chance:* chance is what you would do if your next number were any of those you placed later in that game. As often as
chance is the middle, never is the left end and always the right one. A row waits until it has 10 games, 300 numbers, 20 errors or
7 days to build on; with too little in the last 50 games, the dot is all of them. The rows have different zeros, so they are
never compared with each other, and there is no name for the whole.

### The two levels that are ratings: the timed trial and the campaign
Both use Glicko, the chess rating with an uncertainty: a result better than expected moves you up, a worse one down, a lot
while the level is uncertain and little once it has settled. A break makes it uncertain again.
- **Timed trial:** each board is an opponent with its grade as rating; solving it in time is a win. The next board is at
  your level. The time limit is the same for everybody. It stays out of Skill: the clock makes it another game. Boards are
  6×6 below level 5, 7×7 from 5, 8×8 from 7.
- **Campaign:** each board is a game against a standard board. Within your normal is a full win, twice its slow end is
  nothing. The step is passed when even the low end of the rating is over the bar: with a new technique, two good boards
  are enough. After a board that went badly you practise before the next try: three puzzles with the technique, played
  at your Skill, or five training boards found.

## What is complex
The terms marked ▸, most parts first, with what each part buys and what to ask in the next round.

| Term | Moving parts | Why they are there | The question |
|---|---|---|---|
| **Grade, effort** | 7 parts in a step, then 2 more in the puzzle | Two pairs are not equally hard | Which parts can go before the grades fit your times worse? |
| **Expected time** | Reference table, easy numbers and hard steps, 301 played-out games, help, techniques seldom met | A span that is really yours, with its slow tail | Would the usual pace per grade tell nearly the same? |
| **Focus** | Reference, 15 games, sessions, board size, grade, wrong numbers | It should not move with the puzzle, only with you | Are the session and the 5 seconds needed? |
| **Comfortable up to** | How much of a struggle, usual hard step, 100 games, 30 days, one curve, a typical player's three games | What you can do, slowly moving | The usual and the curve are both needed; is anything else? |
| **Speed** | Reference, quarters left out, 30 days, typical player as 10 finds | Hard finds vary 3 to 5 times by luck | Does Skill need it, now that a struggle already is about time? |
| **Timed trial, campaign** | A rating with uncertainty, twice, on two scales | Settles fast, then stays calm | Does passing a campaign step need a rating, when training manages with 4 of 5? |
| **Suppose's grade** | Half-way to the technique below, less the links | It must be cheaper than with pencil | A price per technique, like the pencil's? |

**Words that share a meaning, or a meaning with several words:**
- **"Usual" and "normal" are five different things:** your usual hard step (struggle), your usual time for a technique
  (stuck, the technique list), your usual pace on easy numbers (Focus), your usual grade (the modes in your first games, on 4×4 and in
  Sudoku),
  and your normal (the expected span).
- **A long search has two definitions:** *struggle* (3 × your usual hard step, whatever the technique: it is about the
  game) and *stuck* (2.5 × your usual for the technique, and 30 seconds: it is about the technique). They answer two
  questions: a technique that always takes you long makes a hard game each time, but you are only stuck in it when it
  takes longer than it does for you.
- **"Level" is said of three things:** comfortable up to, the timed trial and, in the code, the technique.
- **Spans are not alike:** your normal and Performance's range hold 8 in 10, the ranges of Skill and Focus 9 in 10.
- **Recent games weigh more in four ways:** half per 30 days (Skill, the technique list), the last 15 games (Focus, the
  easy numbers of the expected time), the last 40 times per technique (its hard steps), the last 5 boards (training).
