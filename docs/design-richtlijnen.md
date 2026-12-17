# Design-richtlijnen

Deze regels gelden voor elke wijziging aan layout of vormgeving van flavory.wine. Wijkt een voorstel ervan af, leg dan in de pull request uit waarom.

Visuele referentie: https://claude.ai/artifact/NwaGf54mcZsooDZp5s9cTM

## Kleur

- Rood (`--color-brand`) alleen voor de primaire knop, links en kleine accenten.
- Achtergronden zijn crème en wit, afwisselend per sectie.
- Geen volle rode vlakken, ook niet in de footer.
- `--color-sticker` (oranje) wordt niet meer gebruikt.
- Geen zwarte vlakken (Bart, 30 november 2026: "echt heel agressief"). Het menu blijft licht.
- De hero van de homepage is in december dennengroen, niet crème (Sébastien, 1 december 2026: het crème oogde niet premium). De foto loopt over in het groen, de tekst is wit.

### December: dennengroen met één warme tint

Vanaf 30 november 2026 tot na de feestdagen staat er één decemberkleur naast het rood: dennengroen `#1f4a3a` (`--color-pine`), met champagne `#ecd9ae` (`--color-champagne`) voor één regel tekst of één label op dat groen. Een vleugje kerst in de kleuren, geen kerstballen of kerstbomen (Bart). Het groen staat op vier plekken:

- de hero van de homepage (`.hero-home`), met de tweede regel van de titel, het actielabel en de kerstregel in champagne. Het groen is één vlakke tint, zodat de foto zonder naad uitvloeit;
- de waas onder de tekst op de fotokaarten (`.photo-card`, `.audience-card`);
- het aanbod "Rood én wit samen" (`.duo`), zodat gratis verzending vanaf twee boxen opvalt;
- nergens anders.

De kerstregel in de hero ("Kerstcadeau? Bestel voor ...") verschijnt alleen als `SITE.giftSeason` op `kerst` staat en `SITE.giftDeadline` is ingevuld. Na de feestdagen: zet `giftSeason` leeg en vervang `--color-pine`.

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
- De actieregel (`PromoBanner.astro`) is één smalle pil met een dunne lijn: de korting in rode cijfers, wat de actie is en tot wanneer ze geldt. Geen gevuld blok. In de hero van de homepage is het dezelfde vorm in champagne (`.hero-promo`). Ze staat boven de kaarten van de boxen. Op de productpagina staat ze niet: daar staat de korting al bij de prijs.
- Op de homepage staat de korting als klein label in de hero, en "Kies je duel" is een crème sectie met witte kaarten.
- `/black-friday/` opent op crème, zoals elke pagina, met de twee boxen op het eerste scherm van een telefoon, met prijs en koopknop (`BoxPick.astro`). De knop legt de Standaard-box meteen in het winkelmandje, een tekstlink eronder gaat naar de productpagina. De kaart opent met de eerste foto van de productpagina, van rand tot rand, en de tekst staat links.
- De aftelklok in blokken (`CountdownClock.astro`) staat alleen op `/black-friday/`.
- Op de kaarten van de boxen staat een rood label met de korting (`.bf-badge`).

## Rust op de schermen waar je kiest

- De hero van de homepage draagt weinig tekst: de score, de titel met één korte tweede regel, de twee knoppen, de prijs en in het cadeauseizoen één kerstregel. Geen alinea en geen lijst (Sébastien, 1 december 2026).
- De shop opent als een winkel, met weinig tekst: de titel, één regel, dan de boxen met foto, prijs en koopknop. Geen gecentreerde tekst. Vanaf tablet staat "Rood én wit samen" als derde kaart in dezelfde rij, even hoog, met beide dozen waar de andere kaarten hun foto hebben. Een sfeerfoto volgt. De lange teksten staan helemaal onderaan de pagina, klein en in twee kolommen.
- De productpagina zegt eerst wat het is, dan pas wat het kost (Sébastien, 1 december 2026: "als je erop landt ken je niets"). De eerste foto blijft de doos op de kist (rood) of op groenblauw (wit), opgemaakt als affiche (`.poster`): de foto staat iets kleiner onderaan en loopt uit in zijn eigen achtergrondkleur, erboven staan het label "Het wijnspel" en de merkregel "Twee wijnen. Geen etiket. Eén winnaar.", onderaan een witte pil "Met 2 flessen wijn (75 cl)". Het is echte tekst boven de foto. De merkregel staat hier in TheSans, de enige plek buiten H1 en H2, omdat het dezelfde regel is als de H1 van de homepage. Er komen geen andere foto's bij. In de titelzone staan de titel, één zin, drie feiten met een icoon (flessen, spelers, duur) en de score, iets groter. Geen prijs: die staat in de keuzetegels, met de gewone prijs rood doorstreept boven de actieprijs, en in de koopknop. De garantie, de intro en de prijs per persoon staan onder de koopknop.
- Onder de koopzone staat "Zo werkt het" in drie foto's, zichtbaar en niet dichtgeklapt.
- Geen voorraadwaarschuwingen en geen aftelklok op de productpagina. Uitzondering in het cadeauseizoen (Sébastien, 17 december 2026):
  - één dennengroene regel onder de koopknop en boven "Afrekenen" met de laatste besteldag voor kerst en de tijd die rest (`GiftDeadline.astro`), ook vooraan in de balk bovenaan. Na de laatste besteldag verdwijnt ze;
  - het echte aantal boxen dat rest, uit Shopify, alleen vanaf `SITE.lowStockAt` en lager (`LowStock.astro`): naast de naam in de keuzetegel en als wit label op de foto van de kaart. Nooit een verzonnen aantal, nooit in rood;
  - "In december al meer dan 200 keer besteld" onder de score, alleen met een echt getal (`SITE.monthOrders`).
- Fotokaarten hebben geen wit kader: de foto vult de kaart.
