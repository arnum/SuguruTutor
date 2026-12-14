# Sværhedsgraden

*English: [README.md](README.md)*

Graden er bygget i tre lag, så tallene kan kalibreres uden at røre koden.

1. **Træk** (`web/shared/js/tutor.js`, `java/src/SuguruTutor.java`). Den simulerede løser finder det letteste næste tal og
   beskriver det sværeste mønster på vejen dertil: teknik, synlighed (form, hvor fyldt området er), hukommelse,
   længde, antal steder at komme videre, teknikker inde i et hvis-så, og trækkene nedenfor.
   `solveProfile` (`grade.js`) lægger det, der kræver flere placeringer, til: om mønstret er brugt før, og hvor langt
   inde i opgaven skridtet ligger.
2. **Vægte** (`tools/grade/weights.json`). Alle tal, og intet andet. `gen.py` skriver dem ind mellem markørerne
   `<gen:weights>` i `web/suguru/js/gradew.js` og `java/src/SuguruGrade.java`.
3. **Indsats** (`stepEffort` i begge filer). Hvert skridt koster `1 + genkendelse + hukommelse + længde + overblik +
   undervejs + blyant-led`. Opgavens grad er det tungeste skridt plus et tillæg for mængden af tunge skridt og for at
   det tunge kommer tidligt.

## Skalaen

Graden går fra 1 og op til `cap` (19,9, et sikkerhedsloft; 14,9 indtil 14. dec. 2026). Indtil 20. nov. 2026 stoppede den ved 9,9, men så klumpede
de sværeste opgaver uden blyant sig ved loftet. Ufjernet går de 142 testopgaver højst til 10,1 med blyant og 12,6 uden.
Der er stadig 9 navngivne niveauer: niveau 9 (Djævelsk) dækker alt fra 9 og op, og en opgave over 10 tæller som øverst i
niveau 9, når nye opgaver vælges.

## Blyant

Blyant-leddene står i `weights.json` som tre ting pr. led og teknik, og `gen.py` udleder graderne:

- `base`: de tilpassede tal (kun hukommelsen, 0,3, er ikke 0)
- `diff`: hvor meget sværere det er uden blyant (et kvalificeret skøn fra 20. nov. 2026)
- `anchor`: hvor stor en del af de spil, grundtallene er tilpasset, der blev spillet med blyant (0 = uden, 1 = med)

```
med blyant      = base - (1 - anchor) * diff
uden blyant     = base + anchor * diff
som du plejede  = base
```

`anchor` er sat ud fra spillerens egne ord: hvis-så og kæder over to-mulighedsfelter blev løst med blyant (1), tripler
nogle gange, når søgningen blev lang (0,5), og resten uden (0). Grundtallene gælder altså for den blandede måde at spille
på, og de to grader ligger på hver sin side af dem.

Historik: først var graden med blyant ankeret (tillæg uden blyant). 96 rene spil passede dårligere med tillæggene
(R² 0,58 mod 0,60), så ankeret blev flyttet til uden blyant (fradrag med blyant). Det pressede skalaen sammen med blyant
(alt fra par til hvis-så mellem 4 og 6), fordi de sværeste spil faktisk var løst med blyant. Derfor `anchor` pr. teknik.

Et spil gemmes med graden med blyant ved 3 eller flere noter, ellers uden. Spil fra før blyant blev registreret får
graden som du plejede (`g.tg`), så deres tal er de samme som før. Appen viser som standard graden uden blyant.

| Led       | Træk                                                                       | `diff` (uden minus med blyant)  |
|-----------|----------------------------------------------------------------------------|---------------------------------|
| `mem`     | ting holdt i hovedet samtidig, `w * log2(1 + n)`                           | 0,2 fra par og op (base 0,3)     |
| `tech`    | felternes muligheder skal huskes                                          | 0,3 til 1,5 pr. teknik           |
| `multi`   | felter med flere muligheder tilbage efter strygningen, højst 1 i alt      | 0,25 pr. felt                    |
| `trial`   | hvis-så fra et felt med 3+ muligheder: det strøgne tal skal huskes        | 0,3                              |
| `built`   | mønstret bygger på tidligere strygninger, `w * log2(1 + n)`               | 0,4                              |
| `repeat`  | samme mønster som ved en tidligere placering: sparer `w * genkendelsen`   | 0 (forberedt)                    |
| `partial` | delvis tripel ({1,2},{2,3},{1,3}) i stedet for tre ens felter             | 0 (forberedt)                    |
| `len`     | hvis-så: hele ræsonnementets længde, `w * log2(længde)`; de antagne tal skal huskes | 0,2 for hvis-så (skøn, nov. 2026) |

`trial`, `built`, `repeat` og `partial` beregnes for hvert skridt i både JS og Java, også når vægten er 0, og
paritetstesten sammenligner dem skridt for skridt.

## Hvis-så: længden afgør, ikke slagsen

De fire slags hvis-så (med ét tal, med enkle tal, begge veje, med teknikker) sammenlignes på indsats, ikke på slags.
Hints, ruteanalysen og graden vælger det hvis-så med mindst indsats (`whatIfCost` i `tutor.js`, samme regnestykke
som `stepEffort` "som du plejede"): genkendelse + længden af hele ræsonnementet (de skridt, det bygger på, antagelsen
og kædens relevante skridt) + teknikkerne inde i kæden + hukommelse. Et kort hvis-så med et par slår derfor et langt
med enkle tal. Hvis-så med teknikker, der konkurrerer, søges kun med teknikker op til tripler indeni og kun så langt,
at de kan blive kortere end det bedste andet. Et skridt i et hvis-så med teknikker, der giver en modstrid med det
samme, tages først i de første tre skridt, så det korte ræsonnement findes.

**En pris pr. skridt (14. dec. 2026):** `link` er 0,1 for de fire slags, oven i længdens `log2`. Logaritmen alene flader
ud: et hvis-så på 30 skridt kostede næsten ikke mere end et på 10, så opgaver med de længste fik omtrent samme grad som
kæder (medianer med blyant på 90 svære Suguru-opgaver: højst kæder 6,7, en tiendedel af dem over 7,8; 11 til 16 skridt
7,7). Med den, og de enkle træk nedenfor, ligger de samme opgaver på 6,8 (2 til 5 skridt), 7,8 (6 til 10),
8,6 (11 til 16) og 10,0 (17 og flere). Det er et skøn, ikke et fit: kun seks
spillede spil havde et hvis-så på seks skridt eller mere, to af dem med hints og ingen med deres træk gemt. Graden med
Antag trækker halvdelen fra (`supCut` i grade.js).

**De enkle træk (14. dec. 2026):** inde i et hvis-så er nabo-eliminering (Sudoku: låste kandidater) et enkelt træk ligesom
de enkle tal, ikke en teknik. Hvis-så med enkle tal bruger den (`within` 2 i teknik-tabellen), den giver intet `inner`,
og et hvis-så er kun "med teknikker", når et par, en tripel eller en kæde bærer det, uanset hvilken søgning der fandt det
(`tryTech` i `tutor.js`). Begge veje følger kun enkle tal.

`inner` blev i nov. 2026 sænket fra 0,6 til 0,25: et par inde i et kort hvis-så må ikke koste mere end mange skridt.
I ruteanalysen er de fire slags ét trin, når et træk sammenlignes med det letteste lige da.

## Det næste tal efter pris (25. nov. 2026)

Den simulerede løser tager ikke længere den letteste teknik først. Den tager den billigste vej til et tal, prissat med
`whatIfCost` (de samme led som `stepEffort` "som du plejede at spille": genkendelse, længde, teknikker indeni,
hukommelse). Den prøver stadig teknikkerne fra den letteste, men når en vej er fundet, søges der i sværere teknikker, så
længe deres bund (metoden ved sin korteste) er under vejens pris. Trin, der kun fjerner muligheder, bruges helt og søges
videre derfra (som før), og hvor de fører hen, sammenlignes med sværere teknikker, der giver et tal direkte. En vejs pris
er dens dyreste trin. `link` (per teknik) lægger en pris per led ud over det første: 0,1 for hvis-så, 0 for kæderne,
indtil tiderne støtter den. Hvis-så-søgningerne får den fundne pris som loft, så slags, der ikke kan komme under den, springes over, og
kørslerne stoppes ved cirka det dobbelte af de led, de har råd til. JS og Java gør det samme, og paritetstesten dækker det.

**Regionsformer:** et felt, der rører alle felter i en region én mindre end dets egen, er en single af sin egen slags
(`shape`, score 0,5, teknik 0). Den bygger ikke på noget på pladen, så den har ingen afhængigheder i hvis-så-kæder.

**Det blandede par (26. nov. 2026):** et nøgent pars mål deles efter, hvordan de ser de to felter. Et mål, der rører
begge eller ligger i region med begge, hører til det almindelige par (teknik 3, niveau 3). Et mål, der ser det ene felt
gennem regionen og det andet kun ved at røre det, hører til det blandede par (teknik 14, niveau 4), som er sværere at få
øje på. I én spillers træk tog et blandet par en median på 69 s mod 16 s for et par, målet rører (9 og 5 træk).
Genkendelsen er sat mellem parret og triplen (2,6); fittet (r 0,744) ændrer sig næsten ikke mellem 2,2 og 3,4, fordi den
billigste vej sjældent kræver det (5 af 7.421 trin i 249 opgaver). Sudoku kan ikke have det: dér deler et felt,
der ser begge felter i et par, altid ét hus med begge. Niveauerne fra tripler og op rykkede ét op (tripler 5, kæder 6-8,
hvis-så 9-12, 13 = kan ikke lade sig gøre); tidskurven bruger et trin per niveau (`calL` i `calib.js`: det blandede par
3,5, resten som før), så de forventede tider for de andre teknikker er uændrede.

**Den blandede triple (28. nov. 2026):** triplen delt på samme måde. Et mål, der ser de tre felter på forskellige måder
(nogle gennem sin region, resten ved at røre dem), hører til den blandede triple (teknik 15, enhed 14, trin 4,5 mellem
triplerne og kæderne). Genkendelse 3,4, mellem triplen (3,0) og kædernes længere former. Løseren bruger den 6 gange i
253 testopgaver; før talte de trin som almindelige tripler. Kun Suguru, af samme grund som det blandede par. Dens
referencetid er det nærmeste tilpassede niveau under plus hældningen gange log af trinforholdet (`fit_reference.py`),
indtil nok spil har den.

**Den korte kæde for ét tal (28. nov. 2026):** kæden med tre led (to regioner, hvor et tal har to pladser, med én
berøring imellem) er sin egen metode (16) i enheden for kæder med ét tal (kode 6), ikke en enhed for sig. Den var 75 af
de 92 trin med kæder for ét tal i én spillers spil, så kædens tal var mest dens tal. Løseren prøver den før længere
kæder (teknik 7 starter ved fire led i Suguru), vægt 19 mod 20, prissat efter længde som kæden. Grader: én af 253
testopgaver rykkede fra 7,3 til 7,2, fordi den korteste kæde fundet først gav en lettere vej. Sudoku beholder én kæde
(dér er formerne med tre led skyskrabere og drager).

**Krogen (28. nov. 2026):** et felt x, der rører alle felter i en region på nær ét, y, mens x's egen region ikke er
større, har samme tal som y: x's tal er et, regionen har, og alle andre pladser dér rører x. Hver beholder kun de
muligheder, den anden har. Metode 17 i nabo-eliminationens enhed (kode 2), kun Suguru; parrene følger af formerne, så
begge tutorer (og Javas bedømmer) lister dem én gang per plade. Talt før den kom med: med kun singler giver den et tal
ved 286 af 930 grundlæggende trin i én spillers 243 opgaver, og den gjorde en kæde eller et hvis-så unødvendigt ved 45
af 226 svære trin i testopgaverne (9 af 113 i spillerens). Dens genkendelse er nabo-eliminationens (0,6): fittet på de
128 spil uden blyant var 0,469 ved 0,6 og 0,475 ved 2,2, så tiderne kan ikke skelne, og den er lige så hurtig at få øje
på. Grader: 86 af 252 testopgaver ændrede sig, 71 ned (35 med en hel grad eller mere), 15 op med højst 0,4; middel faldt
fra 5,83 til 5,46. `fit` gik til 14. Den har sin egen træning (14. dec. 2026, metodeflaget `train`):
plader, hvor nabo-elimination ikke giver noget tal uden den. Javas sværhedsgrad tager nu mønsterflaget fra tabellen (`METHOD_PATTERN`) i stedet for en liste
af teknik-numre.

**XY-Wing og W-Wing (28. nov. 2026):** navngivet som den korte kæde, som metoder i deres kæders enheder (kun Suguru;
Sudoku beholder dem inde i sine kæder indtil videre). XY-Wing (18, enhed 7) er kæden med to muligheder med tre stærke
led, tre felter; kæden med to muligheder (8) starter så ved fire i Suguru (med to er det et par, fundet tidligere).
W-Wing (19, enhed 8) er den blandede kæde i én form: x=y i et felt med mulighederne x og y, y mellem sine to pladser i en
region, y=x i et andet felt med de samme muligheder (`isWing` i tutor.js, `isW` i Javas bedømmer, som beholder kædens
vej). Den blandede kæde (9) udelader den form i tutoren, så et trin ikke listes to gange. Vægt 21 og 23, mellem
kædernes (20, 22, 24); genkendelse som deres kæder. I 253 testopgaver bruger løseren XY-Wing 14 gange og W-Wing én gang;
4 grader rykkede 0,2–0,3 ned. Før de kom med var tallene: XY-Wing gav et tal, hvor den korte kæde ikke gjorde, ved 4 af
113 svære trin i én spillers spil (14 af 226 i testopgaverne), W-Wing ved 5 (11).

## Teknik-tabellen (27. nov. 2026; alt om en teknik siden 28. nov.)

`tools/grade/techniques.json` er det eneste sted, der kender teknikkerne: deres rækkefølge, deres fakta og deres tekster.
Den har tre dele:

- **Enheder**, det en spiller lærer, og det appen viser som et niveau: en `code`, der aldrig ændres (niveaunumrene fra
  26. nov. 2026, frosset), et `id`, en `family` (basic, chain, whatif), et `rung` på tidskurven, flagene `train`
  (trænes på plader, der starter, hvor den er næste skridt: par og op), `learn` og `rare`, `tries` (noget at prøve i
  Antag, så træningen begynder med selve forsøget: 1 et hvis-så, 2 en kæde eller begge veje), `games` hvis kun nogle spil har den, og dens `methods`. Rækkefølgen i listen er rækkefølgen fra let
  til svær. Kode 13 (`guess`) betyder "kan ikke lade sig gøre uden at gætte" og kommer efter alle enheder. Per spil
  `band`: det gradbånd, hvor enheden er typisk (generatoren starter et bånds søgning fra den første enhed, der når det,
  `TT.start`; kampagnen og øvelserne leder efter dens plader dér, `TT.band`). `variant`: en form af enheden før den
  (det blandede par og den blandede triple), som et bånds søgning ikke starter fra. (Indtil 11. dec. 2026 også
  `drill` og en træningsplades `par`.)
- **Metoder**, det løseren finder (teknik-numrene, der kun bliver tilføjet til): motorens `weight` og flagene `pattern`
  (et mønster på brættet: synligheden tæller), `inner` (må bruges inde i et hvis-så med teknikker), `chain`, `byLength`
  (prissat efter længde), `within` (for et hvis-så: den enhed, det må bruge indeni) og `train` (sin egen træning, selv om
  enheden ingen har: krogen; `TT.targets` giver alt, der trænes). En metodes tekst `said` er dens navn inde i en sætning
  ("krogen").
- **Tekster** per spil (`texts.suguru`, `texts.sudoku`): hver enheds `name`, `info` (én linje) og `tip`, hver metodes
  `label` og `desc`, og navnet på at gætte. På engelsk; det danske står i
  `web/shared/js/lang/da.js` med alle andre tekster, og `tools/check_lang.py` læser tabellens tekster som brugte. Appen
  spørger `TT.name`, `TT.lower` (navnet inde i en sætning), `TT.info`, `TT.tip`, `TT.label` og `TT.desc`.

`gen.py` skriver tabellen og `techs.js` (spørgsmålene, `TT`) ind i begge `gradew.js`, og de samme data som konstanter
ind i `SuguruGrade.java` (med `rank`, `harder`, `max` og resten skrevet i hånden ved siden af). Reglen: **en kode er et
navn, ikke en plads.** Ingen kode sammenligner koder som tal; den spørger tabellen: `TT.rank`, `TT.harder`, `TT.beyond`
(sværere end de enkle tal), `TT.max`, `TT.list("train")`, `TT.family`, `TT.rung`, og `TT.num` for det tal, spilleren
ser (enhedens plads i spillets rækkefølge). Gemte data (spil, øvelser, kampagne, træning) beholder koderne, så en ny
enhed kræver ingen flytning af data. `python3 tools/check.py` holder det sådan.

**Tilføj en teknik:**
- *En variant af en, spilleren allerede kender:* en ny metode (det næste nummer) i den enheds `methods` med dens
  tekster, en finder i tutoren (`FIND` i tutor.js; i Java `find` i tutoren og bedømmeren) og dens række i
  `weights.json`.
- *En ny enhed:* den næste ledige kode (15 og op), sat ind i listen, hvor den hører til, med sit bånd og sine tekster
  per spil (og `train`, hvis den trænes); `gen.py` afviser en enhed uden dem. Derefter det danske
  (`check_lang.py` viser, hvad der mangler) og guiden (ordene i `web/shared/js/guide.js`, pladen i `tools/guide/positions.json`).
- **Én løser i JS:** tutoren finder skridtene til hints, ruten og graden, og dens stige (`rate`) fortæller generatoren,
  om en plade kan løses op til et mål. En opgaves teknik er den sværeste på dens billigste vej (`grade.tech`, `techOf`
  i grade.js), så navnet, det gemte spil og "kræv en teknik" er enige med hints. Sugurus egen bedømmer (omkring 500
  linjer) forsvandt 28. nov. Java genererer stadig med sin bedømmer; dens grader passer med appens på 253 opgaver.

## Sådan kalibreres

1. Eksportér statistikken fra appen (Indstillinger, «Eksportér statistik») og læg filen et sted uden for repoet.
2. `node tools/grade/features.js eksport.json > spil.csv`
   Én linje pr. spil med tid, hjælp, blyantsbrug, begge grader og hvert led i det tungeste skridt med og uden blyant.
   Opsummeringen (stderr) viser, hvor godt graden følger log(tid) for rene spil, delt efter blyantsbrug.
3. Prøv et forslag uden at røre appen: kopiér `weights.json`, ret tallene, og kør
   `node tools/grade/features.js eksport.json --weights forslag.json > /dev/null`. Sammenlign opsummeringerne.
4. Når spil med registreret blyant er kommet til, kan `diff` tilpasses direkte (forskellen mellem spil med og uden
   blyant på samme slags opgaver), og `anchor` kan rettes, hvis den blandede måde at spille på ændrer sig.
5. Når et forslag er bedre: ret `weights.json`, hæv `fit` (så gemte spil og opgaver regrades), og kør
   `python3 tools/grade/gen.py`.
6. Kør paritetstesten, så JS og Java stadig giver samme grad og samme træk for hvert skridt.
   `python3 tools/grade/gen.py --check` fejler, hvis en af filerne ikke svarer til `weights.json`.

Et nyt træk kræver kode: beregn det i `build` i begge tutorer (eller i `solveProfile`, hvis det går på tværs af
placeringer), tilføj et led i `stepEffort` i begge filer, en række i `weights.json` og `gen.py` (`PEN` eller
`SCALARS`), og en forklaring i `penReason` (`web/shared/js/play.js`). Sæt vægten til 0 først og tjek, at ingen grad ændrer
sig; så er trækket rent tilføjet.

## Tjekket mod HoDoKu (Sudoku, 27. nov. 2026)

108 Sudoku-opgaver fra appens generator, 12 per gradbånd, blev bedømt af HoDoKu 2.2.0 (`/bs`, dens niveau og score).
Scripts ligger i `hodoku/` (`gen.js` laver opgaverne, `compare.py` kører HoDoKu og sammenligner; jar-filen er ikke i
repoet). Ingen af dem er sandheden: det viser, hvor de er enige, ikke hvem der har ret.

- **Rækkefølgen er enig i det store:** Spearman 0,92 mellem appens grad og HoDoKus score. Bånd 1 er HoDoKus Easy, bånd
  2–4 dens Medium, bånd 5 mest Hard, bånd 6–7 Hard til Extreme, bånd 8–9 Extreme.
- **Inden for et bånd er de ikke enige:** Spearman mellem −0,54 og 0,55 per bånd (omkring 12 opgaver hver, så mest
  støj). Enigheden kommer fra teknik-stigen; den fine rækkefølge inden for et bånd er, hvor appens vægte (tilpasset én
  spillers tider) og HoDoKus faste trinscorer er forskellige, og kun tider kan sige, hvad der er bedst.
- **Teknikkerne passer sammen:** appens niveau 1–5 bruger de samme teknikker som HoDoKu (singler, låste kandidater,
  nøgne par, nøgne tripler). Hvor appen kræver en kæde for ét tal, bruger HoDoKu mest Skyscraper, X-Wing eller 2-String
  Kite; en kæde med to muligheder er mest W-Wing eller XY-Wing; hvor appen kræver et hvis-så, bruger HoDoKu lange kæder
  (AIC, nice loops, XY-chains) og nogle gange en fisk: én opgave, appen grader til 8,2 (hvis-så for ét tal), løser
  HoDoKu med en Swordfish og kalder Hard (600).
- **Så appens stige er grovere:** HoDoKus navngivne mønstre (fisk, wings, de korte kæder for ét tal, entydighed) falder
  inden i appens kæder og hvis-så. Det betyder noget for undervisningen (spillere kender navnene) og for graden af
  opgaver, en fisk løser.
