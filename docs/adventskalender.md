# De adventskalender

Op `/advent/` opent elke dag van 4 tot en met 24 december 2026 één deurtje met een wijnvraag uit het Flavory-spel. Live vanaf zaterdag 5 december; het deurtje van 4 december speel je vanaf die dag. De pagina staat niet in het menu en niet in de zoekmachines (`astro.config.mjs`, `NOINDEX_PAGES`).

## Waar staat wat

| Bestand                              | Wat                                                                                                                                                                               |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/advent/calendar.ts`         | Data, startdag, einde, aftelling, lengte van de ranglijst. Gedeeld door pagina en functie.                                                                                        |
| `src/lib/advent/questions.server.ts` | De 21 vragen met antwoord en uitleg. Alleen de functie leest dit bestand, dus niemand vindt de antwoorden in de broncode van de pagina. Nooit importeren in code voor de browser. |
| `src/lib/advent/names.ts`            | Grappige namen voorstellen en ongepaste namen weigeren.                                                                                                                           |
| `src/lib/advent/board.ts`            | Het kartonnen bord: waar elk deurtje staat (verspreid, zoals op een chocoladekalender), zijn vorm (koekje, ster, bol, fles) en zijn schuine stand.                                |
| `src/lib/advent/play.ts`             | Alles wat in de browser gebeurt.                                                                                                                                                  |
| `src/lib/advent/reglement.md`        | Het reglement, ook op `/advent/reglement/`.                                                                                                                                       |
| `netlify/functions/advent.mts`       | De enige functie: vraag, antwoord, ranglijst, trekking, beheer.                                                                                                                   |
| `src/pages/advent/beheer.astro`      | De beheerpagina `/advent/beheer/`.                                                                                                                                                |

## Hoe een spel loopt

1. De speler tikt op het deurtje van vandaag op het bord (het gloeit en wiebelt). Het scheurt open langs de perforatie, daarna telt de klok 3-2-1 af. Intussen wordt de functie al gewekt, zodat de vraag niet trager komt door een koude start. Een deurtje dat nog dicht is, rammelt.
2. Na de aftelling vraagt de pagina de vraag op. Op dat moment start de klok op de server (`starts/<deurtje>/<speler>`, één keer geschreven). Laadt de speler de pagina opnieuw, dan loopt dezelfde klok verder.
3. Het antwoord wordt één keer bewaard (`answers/<deurtje>/<speler>`). De tijd is het moment waarop het antwoord aankomt min het moment waarop de vraag vertrok. De klok op het scherm toont tienden van een seconde, maar telt niet.
4. Bij het eerste antwoord krijgt de speler de voorgestelde grappige naam en staat hij meteen op de ranglijst. Hij kan die naam daarna veranderen.
5. Wie juist antwoordt, kan zijn e-mailadres achterlaten om kans te maken op de prijzen. Dat is nooit nodig om te spelen.
6. Na het antwoord: de tijd delen als story, een vriend uitdagen via WhatsApp (met de eigen tijd erin), en een herinnering om 8u in de agenda zetten. Voor iPhone en Mac is dat `public/advent/herinnering.ics` (de headers staan in `netlify.toml`), voor de rest een link naar Google Agenda. Elke link naar de kalender draagt een label (`utm_source`), zodat de cijfers tonen langs welke weg spelers binnenkomen.

Een speler is een willekeurige code van 26 tekens op zijn toestel (localStorage, sleutel `flavory-advent`). Geen cookie, geen IP-adres, geen account.

## Prijzen en trekking

Bart besliste op 4 december 2026, voor de start: één box per week en een speciale eindprijs, in plaats van een box per dag.

- **Weekprijs:** per week één box naar keuze. Week 1 is deurtje 4 tot 10, week 2 is 11 tot 17, week 3 is 18 tot 24 (`WEEKS` in `calendar.ts`). Elk deurtje dat iemand op zijn prijsdag juist beantwoordt, met het e-mailadres achtergelaten tegen het einde van die dag, is één lot (één per e-mailadres en deurtje). Meer juiste dagen is meer loten. Team Flavory en wie al een weekprijs won, doen niet mee. Snelheid telt niet.
- **Prijsdag:** de dag van het deurtje, of de startdag als die later valt (`prizeDate` in `calendar.ts`). Een inhaaldeurtje telt alleen voor de totale ranglijst.
- **De trekking** gebeurt vanzelf bij het eerste bezoek na middernacht op vrijdag 11, 18 en 25 december (pagina of beheer), met `crypto.randomInt`, en wordt één keer geschreven (`weekdraws/<week>`). Niemand moet iets doen.
- **Eindprijs:** wie over alle deurtjes de meeste juiste antwoorden heeft, bij gelijke stand de laagste totale tijd, met een e-mailadres. Een speciale prijs die Bart nog kiest; het reglement belooft dat we ze tijdens de wedstrijd bekendmaken. Zet ze dan in artikel 6 van `reglement.md` en in "Zo werkt het" op de pagina. Verschijnt na 24 december op de pagina en in het beheer.
- **De code:** de weekwinnaar ziet zijn persoonlijke code op de pagina zodra ze in het beheer staat. Het reglement belooft de code ook binnen drie werkdagen per mail.

## Testen

Op elke voorbeeldversie (Deploy Preview) en lokaal (`netlify dev --offline`):

- `?dag=10` speelt alsof het 10 december is. `?dag=25` (alleen in de functie, bijvoorbeeld `?a=admin&dag=25`) is de dag na de kalender: de laatste weektrekking en de eindwinnaar. De gele testbalk bovenaan wisselt de dag en heeft een knop "Begin opnieuw als nieuwe speler".
- De gegevens staan apart onder `test/`, nooit tussen de echte. De beheerpagina is open, de e-mailadressen zijn gemaskeerd.
- Op flavory.wine werkt `?dag` niet.

Let op bij `netlify dev` op Windows: de server stopt soms als je een bestand bewaart terwijl hij draait. Herstart hem dan.

## Eenmalig vóór de start (met Barts ja)

1. **De sleutel voor het beheer.** Bestaat `CONTEST_RESULTS_KEY` al in Netlify (van de quizwedstrijd), dan werkt het beheer daarmee. Anders: maak een sleutel met `node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"` en zet ze in Netlify bij `flavory2`, **Site configuration > Environment variables**, als `ADVENT_ADMIN_KEY`, scope **Functions**, aangevinkt als geheime waarde. Publiceer daarna één keer opnieuw. Zonder sleutel staat het beheer op flavory.wine uit.
2. **De 3 codes.** Maak in de shop 3 kortingscodes: 100% korting op één box, één keer te gebruiken, gratis verzending, geldig tot en met 31 januari 2027. Plak ze in `/advent/beheer/` onder "Codes voor de prijzen", één per regel, week 1 tot week 3, en bewaar.
3. **Team Flavory.** Speel zelf een deurtje, open het beheer en klik bij je naam op "Team Flavory". Je staat dan met een label op de lijst, zonder plaats, en dingt niet mee. Zo staat de ranglijst nooit leeg.

## Elke vrijdag 11, 18 en 25 december (5 minuten)

- Open `/advent/beheer/`: de winnaar van de week staat onder "Weekprijzen", met zijn e-mailadres en zijn code.
- Mail de winnaar zijn code (conceptmail via Kathleen, Bart verstuurt).

Tussendoor: verberg een naam die niet kan met "Verberg naam".

## Na de wedstrijd

1. Mail de eindwinnaar.
2. Exporteer de nieuwsbrieflijst ("Nieuwsbrief als CSV") en zet ze in de nieuwsbrief, met Barts ja.
3. Uiterlijk op 31 januari 2027: "Wis alle e-mailadressen" onderaan het beheer. Dat wist de adressen en hun sporen bij spelers en trekkingen. De namen en tijden op de ranglijst blijven. Kan pas na 24 december en is niet terug te draaien.

## Kost

Een spel is ongeveer zes korte functie-aanroepen (spelersgegevens, ranglijst, wekken, vraag, antwoord, ranglijst). De ranglijst houdt Netlify tien seconden bij, zodat ze niet bij elk bezoek opnieuw berekend wordt. Met de schatting uit `docs/quiz-wedstrijd.md` (0,001 à 0,002 credit per aanroep) kosten 1.000 spellen 6 à 12 credits. [CHECK] Kijk het verbruik na in Netlify na het eerste weekend.
