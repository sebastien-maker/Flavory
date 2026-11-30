# Design-richtlijnen

Deze regels gelden voor elke wijziging aan layout of vormgeving van flavory.wine. Wijkt een voorstel ervan af, leg dan in de pull request uit waarom.

Visuele referentie: https://claude.ai/artifact/NwaGf54mcZsooDZp5s9cTM

## Kleur

- Rood (`--color-brand`) alleen voor de primaire knop, links en kleine accenten.
- Achtergronden zijn crème en wit, afwisselend per sectie.
- Geen volle rode vlakken, ook niet in de footer.
- `--color-sticker` (oranje) wordt niet meer gebruikt.
- Geen zwarte vlakken (Bart, 30 november 2026: "echt heel agressief"). De homepage opent op crème met het gewone lichte menu; de foto loopt over in het crème.

### December: één dennengroen

Vanaf 30 november 2026 tot na de feestdagen staat er één decemberkleur naast het rood: dennengroen `#1f4a3a` (`--color-pine`). Een vleugje kerst in de kleuren, geen kerstballen of kerstbomen (Bart). Het staat alleen op drie plekken: het actielabel in de hero (`.hero-promo`), de tweede regel van de titel op de homepage (`.hero-sub`) en de waas onder de tekst op de fotokaarten (`.step-card`, `.audience-card`). Na de feestdagen kan het groen weg door `--color-pine` te vervangen.

### Uitzondering: de keuze tussen wit en rood

In de kaarten "Witte wijn" en "Rode wijn" volgt de kleur de wijn:

- Wit: knop lichtblauw `#8fd5e4` (`--color-wine-white`) met zwarte tekst, accenttekst `#1f6f86`.
- Rood: knop `#d60021` (`--color-brand`) met witte tekst, accenttekst `#b8001c`.
- De kaarten gebruiken de maten van artboard 5A: titel 24 px, knop 15 px, de cursieve regel en "vanaf" 13 px.
- Op de productpagina loopt de kleur door: de titelzone in een lichte tint, de gekozen box en de knop "In winkelmandje" in de kleur van de wijn (artboard 2B).

Buiten die keuze blijft rood de enige accentkleur.

## Lettertypes

- TheSans alleen voor H1 en H2.
- Montserrat voor al de rest: tekst, H3 en lager, knoppen, labels.

## Tekstgroottes

- Toegestaan: 14, 16, 18, 22, 28 en 36 px.
- Niets onder 14 px, behalve wettelijke tekst.

## Knoppen

- Eén primaire knop per scherm.
- Gewone schrijfwijze, geen uppercase.
- Al de rest is een tekstlink of een omlijnde knop.

## Ruimte

- Afstanden in stappen van 8 px.
- 64 px tussen secties op mobiel.

## Secties

- Maximaal 6 secties per pagina.
- Elke sectie heeft één H2 en hoogstens één knop.

## Beelden

- Foto's van echte mensen en van de dozen dragen het verhaal.
- Illustraties alleen als klein accent.
- Geen tekst in afbeeldingen.
- In de productgalerij dragen de drie foto's na de doos elk één spelstap (`.gallery-step`): witte tekst op een donkere verloop onderaan de foto. Dat is echte tekst boven de foto, geen tekst in het beeldbestand, dus de regel hierboven blijft gelden.

## Iconen

- Eén set lijniconen, zwart, met één lijndikte.

## Lijsten

- Hoogstens drie vinkjes op een rij.

## Bewegende elementen

- Geen horizontale carrousels op mobiel. Enige uitzondering: de productgalerij.

## Tijdelijke actie (Black Friday)

Geldt alleen zolang `SITE.campaign` in `src/lib/site.ts` op `blackfriday` staat, ook in de week na Black Friday. Zonder actie ziet de site eruit zoals hierboven. Sinds 30 november 2026 is de actie licht, zonder zwart (Bart, 28 november 2026).

- De balk bovenaan is crème met vette tekst, met "Gratis verzending vanaf 2 boxen" eerst. Tijdens een actie staat de actie ernaast als link, vanaf tablet met de tijd die nog rest.
- De actieband (`PromoBanner.astro`, wit met een dunne lijn) staat boven de twee kaarten bij de keuze van de box en vlak boven de koopknop op de productpagina. Hij toont de korting in een klein rood blok met "NU", wat de actie is en tot wanneer ze geldt. Niets beweegt.
- Op de homepage staat de korting als klein label in de hero, en "Kies je duel" is een crème sectie met witte kaarten.
- `/black-friday/` opent op crème, zoals elke pagina, met de twee boxen op het eerste scherm van een telefoon, met prijs en koopknop (`BoxPick.astro`). De knop legt de Standaard-box meteen in het winkelmandje, een tekstlink eronder gaat naar de productpagina. Het product staat vrij op een witte kaart (`packshot-rood-vrij.webp` en `packshot-wit-vrij.webp`).
- De aftelklok in blokken (`CountdownClock.astro`) staat alleen op `/black-friday/`.
- Op de kaarten van de boxen staat een rood label met de korting (`.bf-badge`).
