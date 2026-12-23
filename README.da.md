# Suguru og Sudoku

*English: [README.md](README.md)*

To logikspil med sværhedsgrad målt som indsats, guidede hints, ruteanalyse og statistik.
De deler det meste af koden, men er to selvstændige apps: hver sit navn, ikon, data og offline-lager,
og de lægges på hjemmeskærmen hver for sig. Hvad der er kommet til, står i [CHANGELOG.md](CHANGELOG.md), hvad der er planlagt, i [TODO.md](TODO.md), tallene, der endnu skal sættes ud fra data, i [TUNING.md](TUNING.md),
og hvordan arbejdet gøres (målet, reglerne, ordene), i [CLAUDE.md](CLAUDE.md) (alle på engelsk).

- **`web/suguru/`** er Suguru, **`web/sudoku/`** er Sudoku, og **`web/shared/`** er koden, de deler.
  **`web/index.html`** er forsiden med de to spil.
- **`java/`** laver Suguru-hæfter til print (HTML eller PDF) med de samme opgaver og den samme sværhedsgrad.
- **`exports/`** (spillerens eksporterede spil, som statistikværktøjerne læser) og **`scratch/`** (engangsscripts) er
  lokale og kommer ikke med i git.

En opgavekode (`SU1-…` for Suguru, `SD1-…` for Sudoku) indeholder selve opgaven. Sudoku tager også en almindelig
opgave på 81 tegn (tal og `.` eller `0` for tomme felter).

## Opbygning

```
web/
  index.html, sw.js   forsiden med de to spil, og den lille service worker, der rydder op efter flytningen (se nedenfor)
  suguru/
    index.html, sw.js, manifest.webmanifest, icons/
    js/app.js        appens navn, version og hvor den fælles kode ligger
    js/game.js       spillets regler for den fælles kode: huse, naboer, tekster (GAME, boardModel)
    js/engine.js     regioner, løser og generator (oven på shared/js/kit.js)
    js/code.js       opgavekoder
    js/gradew.js     vægtene til sværhedsgraden (genereret, se nedenfor)
    js/guidedata.js  teknikguidens plader (genereret, se nedenfor)
    js/worker.js     baggrundsarbejde: generering og analyse
  sudoku/            samme filer for Sudoku
  files.json         appenes scripts i lag, og hvad workeren og offline-kopien skal bruge (se nedenfor)
  shared/
    css/app.css    udseende; farverne kommer fra tools/look/look.json (én betydning hver), ligesom
    js/icons.js    ikonerne (tools/look/gen.py skriver begge)
    js/data.js     dataregistret: hver gemt nøgle, dens eksport, fletning og nulstilling, og dataversionen
    js/lang/da.js  danske tekster (begge spil)
    js/kit.js      det begge spils motorer og koder er bygget af: geometri, tilfældige tal, vurdering, en kodes kontrol
    js/tutor.js    den ene løser: hints, den billigste vej og generatorens stige; begge spil via boardModel
    js/grade.js    sværhedsgrad: indsats pr. skridt, top og mængde
    js/route.js    ruteanalyse af spillerens træk
    js/replay.js   gennemgang af et færdigt spil træk for træk, med det hint spillet ville have givet ved hvert
    js/chains.js   farverne: to overstregningstuscher til blyantsmærker og felter
    js/suppose.js  Antag: prøv et tal i et lag, du selv afslutter (holder ikke, behold, begge veje, forkast)
    js/autopen.js  blyantens mærker: Autoblyant (de følger tallene på pladen, en kontakt i blyantens bjælke), hvad de
                   udelukker (hints går ud fra det), og dem du selv fjerner (gemmes med trækkene)
    js/trytask.js  hvis-så, kæder og begge veje som forsøg at øve på: hvad der følger, hvad der strider, hvad begge tager
    js/traingen.js finder øvelsespositioner (kører i workeren); js/train.js træningen: sættene, trinene,
                   opgaverne, træningsskærmen
    js/campaign.js kampagnen: ét trin per teknik, plader uden hints, holdt uden for statistikken
    js/…           sprog, lagring, skærme, statistik, indstillinger, opstart
```

Den fælles kode spørger kun spillet gennem `APP`, `GAME` og `boardModel(G, region)`. Et tredje spil kræver en ny mappe
med de seks filer i `js/`, en `index.html`, en service worker og et manifest.

**Hver sin app.** De to apps gemmer under hver sit præfiks (`suguru.*` og `sudoku.*`), har hver sin service worker
(lager `suguru-<build>` og `sudoku-<build>`, som hver kun rydder sit eget op) og hvert sit manifest med eget `id`. De ligger i hver
sin mappe ved siden af hinanden, så ingen af dem omfatter den anden: på Android åbner et link til det ene spil ikke i
det andet spils app.

**Flytningen (november 2026).** Indtil da lå Suguru i roden. En Suguru-app, der blev lagt på hjemmeskærmen dengang,
åbner stadig roden; forsiden ser, at den kører som app, og sender videre til `suguru/`. Spil og statistik følger med,
fordi de er gemt på samme adresse. Rodens `sw.js` erstatter den gamle Suguru-service-worker: den sletter det gamle
offline-lager (`suguru-v1` … `suguru-v34`; den nye Suguru brugte `suguru-v35` og op og er nu opkaldt efter buildet) og gemmer forsiden, så den gamle
app også kan åbne uden net. Delte links til den gamle adresse (`…/#SU1-…`) sendes også videre.
På en iPhone har hver app på hjemmeskærmen sit eget lager, så installerer man Suguru igen fra `suguru/`, starter den
tom: flyt spillene med *Indstillinger → Eksportér/Importér*, eller behold det gamle ikon, som virker som før.

Der er intet byggetrin. Scripts er almindelige filer, der deler ét globalt navnerum, og indlæses i rækkefølgen af deres
lag i `web/files.json`: identitet og tekster, spildata, den rene kerne (motor, tutor, grad, rute, statistikmodel, rating), data,
tjenester, skærme, opstart. Workeren indlæser kun de tre første. `python3 tools/files.py` skriver hver `index.html`s
scriptliste, hver `sw.js` og hver `worker.js` ud fra den (`--check` melder en forskel), og værktøjerne indlæser de samme
lag (`tools/lib/load.js`). `python3 tools/check.py` tjekker resten: oversættelser, genererede filer, dataregistret, den
rene kerne, testene og en kort kørsel af begge apps i en browser uden skærm; udgivelsen kører det, før den publicerer.

**Testene** (`tools/test`) spiller begge apps i Node på deres egen side (`page.js`; `dom.js` gør appens HTML til elementer,
der kan læses og trykkes på): hele spil løst med hintknappen og tilfældige tryk (`games.js`), enkelte situationer
(`cases.js`), skærmene efter et spil (spillets side, ruteanalysen, Gå dit spil igennem: `after.js`) og dem omkring det (Ny
opgave, tastaturet, hvorfor sværhedsgraden, træningens forsøg: `screens.js`), træning, tidsprøver, kampagne og spilletyper
(`modes.js`), dine data gennem hver version, en import og et fuldt lager (`data.js`), hvad et bræt viser (`draw.js`), koder
og generatorer (`kit.js`), kampagnen spillet bræt for bræt (`campaign.js`), statistikken læst af dens tabeller og
diagrammer (`stats.js`), guiden til blyant og farver, Farver og Debug-noter (`tools.js`), forsiden med gæste- og testtilstand
(`home.js`), indstillingerne med eksport, import og lager (`settings.js`), træning og tidsprøven spillet (`practice.js`, `trial.js`), og Kuriosa og karakterarket med opdigtede spil (`curios.js`, `character.js`).
`node tools/test/cases.js suguru` kører en af dem. De siger, hvad spilleren ser, regnet ud fra brættet og aldrig med appens
egne hjælpere (`look.js`). `speed.js` kører til sidst: det, spilleren venter på, hver ting mod en grænse, der følger
computerens egen fart (`-v` viser alle tider).

**Prøv lokalt:** `python3 -m http.server 8000 --directory web` og åbn `http://localhost:8000` (forsiden),
`http://localhost:8000/suguru/` eller `http://localhost:8000/sudoku/`. Der er ingen offlinekopi på `localhost`, så en rettet fil
ses med det samme; `http://127.0.0.1:8000` har en, som den udgivne app.

**Hvad værktøjerne kræver:** `python3` og `node`. Til kørslen i en browser uden skærm i `tools/check.py` Playwright til
Python (`pip install playwright`) og en Chrome eller Chromium: sæt `CHROME=/sti/til/chrome`, hav
`/usr/bin/google-chrome`, eller kør `playwright install chromium` (`--static` springer browseren over). En JDK til
`java/` og til HoDoKu-tjekket (`tools/grade/hodoku/`; HoDoKus egen `hodoku.jar` er et program fra tredjepart, lokalt
og ikke med i git).

**Udgivelse:** `.github/workflows/pages.yml` udgiver `web/` til GitHub Pages ved hvert push til `main`, medmindre siden har andre filer under samme build (`tools/live.py`).
Det kræver én indstilling: *Settings → Pages → Source: GitHub Actions*. De to apps gemmer spillene i browseren, pr.
adresse, så kopien på Pages starter uden spil: importér en eksport dér (*Indstillinger → Data → Importér statistik*)
for at få dem med.

**Version:** begge apps har én version, buildet: datoen og et bogstav pr. udgivelse den dag (`2026-11-24c`). Det sættes
ét sted, `web/shared/js/build.js`; ret det én gang ved hver udgivelse, og kør så `python3 tools/files.py`, som skriver det ind
i hver apps `sw.js`. Det er sådan, en telefon ser et nyt build: den gemmer alle dets filer ved siden af det gamle, eller ingen,
og det nye tager over på forsiden (`takeBuild` i `home.js`). En side blander aldrig to builds. Indstillingerne viser buildet, og changeloggens overskrifter bruger det. Forsiden har ingen version:
dens service worker henter altid den nyeste forside.

## Sprog

Begge apps findes på engelsk og dansk. De vælger telefonens sprog (dansk, hvis telefonen er på dansk, ellers engelsk),
og man kan skifte under *Indstillinger → Sprog*.

Teksterne står på engelsk i koden, pakket ind i `tr()`:

```js
tr("Solved in {time}.", { time: fmt(ms) })
```

`web/shared/js/lang/da.js` oversætter hver engelsk tekst til dansk; `{navn}` er pladsholdere, der skal gå igen i
oversættelsen. Mangler en oversættelse, vises den engelske tekst. Den faste tekst i `index.html` oversættes automatisk
ved opstart. Skal samme engelske tekst have forskellig dansk, får nøglen en kontekst efter `|` (`"More"` og
`"More|count"`); på engelsk vises kun det før `|`.

- **Ny eller ændret tekst:** pak den ind i `tr("…")`, tilføj den danske linje i `da.js`, og kør `python3 tools/check_lang.py`.
  Den melder tekster uden oversættelse, oversættelser der ikke bruges, og pladsholdere der ikke passer.
  `python3 tools/lang_sync.py NY.json` tilføjer danske linjer fra en fil og fjerner de ubrugte. Teknikkernes navne og
  tekster står i teknik-tabellen (nedenfor) og oversættes på samme måde.
- **Nyt sprog:** kopiér `da.js` til fx `de.js` (med `const LANG_DE`), oversæt værdierne, og tilføj sproget i `LANGS` og `DICTS`
  i `shared/js/i18n.js` og filen til basislaget i `web/files.json` (derefter `python3 tools/files.py`). Forsiden
  (`web/index.html`) har sine få tekster i sig selv.

**Engelsk som grundsprog (november 2026).** Indtil da stod teksterne på dansk i koden, og `lang/en.js` oversatte dem til
engelsk. De danske tekster er uændrede i `da.js`. Nogle interne værdier er stadig danske ord: gemte indstillinger (fx
`pencil: "med"`), og id'er for faner og bånd. De indgår i gemte data og er derfor ladt, som de er.

## Guiden

Én side inde i appen, på appens sprog og tegnet som alle andre plader. Hver teknik har de samme dele i samme rækkefølge: én
linje om, hvad den giver dig, billederne (først svaret, så hvorfor, så hvad der er tilbage), hvad du skal kigge efter, og
dens træning.

- **Ordene** står i `web/shared/js/guide.js` (og det danske i `da.js`). De nævner ingen felter ved navn; de peger på det,
  der er markeret. `web/shared/js/toolguide.js` er det samme for blyanten, farverne og Antag.
- **Pladerne** står i `tools/guide/positions.json`: én stilling fra en rigtig opgave per teknik, hvor den er det eneste
  svære skridt før næste tal. `node tools/guide/build.js` løser hver med appens tutor, tjekker den og skriver billederne til
  `web/<spil>/js/guidedata.js`. Den dybeste teknik i Sudoku bruger den kendte opgave AI Escargot (Arto Inkala, 2006).
- **En ny teknik eller en bedre plade:** `node tools/guide/find.js suguru 120 nakedPair` leder efter stillinger. En teknik
  uden en har ingen side, og intet linker til den. Suguru har ingen skjult trippel: i en region på højst seks felter er
  de andre tomme felter så et enkelt felt, et par eller en trippel, der fjerner det samme og er lettere.

## Java

Kræver Java 8 eller nyere. Hæfterne er på engelsk som standard og på dansk med `--lang da`. Indtil videre kun Suguru.

```
cd java
./build.sh            (Windows: build.bat)
java -cp out SuguruBook --antal 12 --str 6x6 --grad 3-6 --ud haefte.html --lang da
java -cp out SuguruBook --count 6 --size 7x7 --grade 5 --technique 4 --type long --per-page 1 --pdf
java -cp out SuguruBook --koder "SU1-6X6-…,SU1-6X6-…" --sprog da
```

De danske navne på valgene (`--antal`, `--str`, `--grad`, `--ud` …) virker stadig, ligesom de engelske.

| Fil | Indhold |
|---|---|
| `SuguruEngine.java` | regioner, løser og generator (den spørger tutorens stige, som appen) |
| `SuguruTutor.java` | det letteste næste tal og stigen (samme logik som `shared/js/tutor.js`) |
| `SuguruGrade.java` | sværhedsgrad (samme beregning som `shared/js/grade.js`) og teknik-tabellen med dens navne (genereret) |
| `SuguruCode.java` | opgavekoder |
| `SuguruText.java` | hæftets og konsollens tekster: engelsk i koden, dansk i en tabel |
| `SuguruBook.java` | hæfte til print; alle valg står øverst i filen |

Kilderne er UTF-8. Byggescriptet oversætter med `-encoding UTF-8`, så æ, ø og å virker på alle systemer.
`node tools/grade/parity.js 60` (kræver Java) laver opgaver med appens kode i 60 sekunder og tjekker, at Java laver de
samme, løser dem på samme måde og giver hvert skridt samme grad.

## Sværhedsgraden

Tallet måler indsats, ikke hvilken teknik der bruges. En menneskelig løsning simuleres, og hvert skridt får en indsats
ud fra genkendelse, hukommelse, længde og overblik. Opgavens tal er **top** (det tungeste skridt) plus et tillæg for
**mængde** (hvor mange tunge skridt der er). Der er tre tal pr. opgave: uden blyant, med blyant og med Antag (kæderne og
hvis-så rykker halvvejs mod teknikken et trin lavere). Gamle spil, hvor blyantbrug ikke vides, tæller uden blyant. Et spil
tæller med graden for det mest, det brugte af pladens redskaber: intet eller farver, blyanten (eller Autoblyant, der
gemmes som sin egen hjælp, men tæller som blyanten), Antag. Kun et hint gør et spil til "med hjælp". Graden kan gå over 10; niveau 9 dækker alt fra 9 og op.

Vægtene står i `tools/grade/weights.json` (Suguru) og `tools/grade/sudoku.json` (Sudoku).
`python3 tools/grade/gen.py` skriver dem ind i `web/suguru/js/gradew.js`, `web/sudoku/js/gradew.js` og
`java/src/SuguruGrade.java`, så JavaScript og Java altid er ens. Se `tools/grade/README.da.md`.
Alt om teknikkerne står i én tabel, `tools/grade/techniques.json`: deres rækkefølge, familier, flag, det gradbånd hvor
hver er typisk, hvilke der trænes, og deres navne og tekster i begge spil. `gen.py` skriver den ind i de samme filer. Koden
spørger tabellen (`TT` i JavaScript) i stedet for at sammenligne niveaunumre; en opgaves teknik er den sværeste på dens
billigste vej.

Suguru-vægtene er tilpasset målte løsningstider. Sudoku-vægtene er et skøn ud fra de etablerede Sudoku-raters
(Sudoku Explainer, HoDoKu) og forskning i, hvad der gør Sudoku svært for mennesker, indtil der er målte tider.

## Data

Spil og statistik gemmes kun i browseren på den enhed, hvor der spilles. *Indstillinger → Eksportér/Importér* flytter dem
(det hele: spil, træning, kampagne, tidsprøver, øvelser, tilstandenes indstillinger), og en eksport fra en ældre udgave
opgraderes ved import. De to apps har hver sine data. Hver gemt nøgle står i dataregistret (`web/shared/js/data.js`):
om den er din eller enhedens (en gæsts holdes adskilt), hvordan den eksporteres og flettes, og om en nulstilling
rydder den. *Indstillinger → Testtilstand* kører hele appen på en kopi af dine data, så du kan prøve ting af som i
normalt spil; når du afslutter den, slettes kopien, og dine egne data er, som de var.
