# Contentkalender — flavory.wine (oktober 2026 – september 2027)

Uitgangspunten uit Search Console (12 maanden): december levert 33% van de jaarklikken, november 13%; januari–februari valentijn/koude maanden; mei moederdag. Niet-merkverkeer is nu 428 klikken per jaar op 20.411 vertoningen. Drie thema's hebben veel vertoningen en bijna geen klikken: druivenvergelijkingen (5.863 vertoningen, 11 klikken), wijnproeverij thuis/pakket/box (6.241 vertoningen, 104 klikken), wijncadeau (1.925 vertoningen, 7 klikken). De kalender prioriteert daarom: (1) vergelijkingsartikelen, (2) herschreven productpagina's, (3) cadeaupagina's vóór de kerstpiek, (4) pijlers.

Cadans: 2 nieuwe of herschreven stukken per maand in fase 1–2, daarna 3 per maand. Elk stuk krijgt: doelzoekwoord, paginatype, interne links naar pijler + product, meta title/description, minstens één originele foto.

## Logboek: wat we gedaan hebben

Alles wat effectief gebeurt rond content, marketing en advertenties, nieuwste bovenaan. Zo ziet iedereen (ook Sébastien) wat er al gedaan is. Wie iets doet, vult hier één regel aan.

| Datum | Wat | Waar | Wie |
|---|---|---|---|
| 30/11/2026 | Na Black Friday: het zwart en het Black Friday-thema van de site af (balk, actieband, homepage, /black-friday/, winkelmandje weer licht) en de korting van 20% naar 10% op alle boxen, een week lang (tot en met zondag 6/12). Op de site: "Na Black Friday nog 10% korting op het wijnspel", "Alleen deze week nog", zonder datum. Daarna gaat de actie uit (`campaign: ''`) en vallen de prijzen in WooCommerce terug op de gewone prijs. | flavory.wine (hele site) en WooCommerce-actieprijzen | Bart (met Claude) |
| 21/11/2026 | Meta-advertenties: minimumleeftijd 25 voor het hele advertentieaccount (harde grens, geldt voor alle campagnes, ook nieuwe). In de lopende advertentieset staat de leeftijdssuggestie ook op 25 tot 65+. Reden: onder de 25 koopt bijna niemand, en zo bereiken de filmpjes met Bart zijn leerlingen niet. Weer uitzetten: Advertentie-instellingen, Doelgroepinstellingen, schakelaar "leeftijdsbeperking". | Meta Advertentiebeheer, account "flavory", Advertentie-instellingen > Doelgroepinstellingen | Bart (met Claude) |
| 21/11/2026 | Meta-advertenties: 25 km rond Beveren uitgesloten (plaats "Grote Markt Beveren" + 25 km), in plaats van alleen de postcodes 9120 en 9130. Reden: Bart geeft les in Beveren en de filmpjes met hem in beeld kwamen bij hem en zijn leerlingen terecht. Antwerpen, Sint-Niklaas, Temse, Lokeren en Kruibeke vallen daardoor ook weg. Bij een nieuwe of gekopieerde advertentieset moet deze uitsluiting mee. | Meta Advertentiebeheer, account "flavory", campagne "Black Friday 2026", advertentieset "Vlaanderen breed, zonder Beveren, aankoop" | Bart (met Claude) |
| 19/11/2026 | Black Friday live. Op de site: zwarte band "NU -20%" met aftelklok (tot en met zo 22/11) boven de kop op de homepage, bij "Kies je box", boven de koopknop en op /black-friday/; doorstreepte prijzen; label "Black Friday -20%" op de dozen; in het winkelmandje een voorstel voor de andere kleur (gratis verzending vanaf 2 boxen); balk bovenaan zwart. In WooCommerce 20% op de vijf dozen, zonder einddatum: Standaard € 59,90 naar € 47,92, Premium € 79,90 naar € 63,92. Volgende stap van de korting: ma 23/11, site (`src/lib/site.ts`) en WooCommerce samen. | [PR #96](https://github.com/sebastien-maker/Flavory/pull/96), hele site | Bart (met Claude) |
| 6/11/2026 | Premium wit en rood te koop (24 stuks elk, € 79,90), met een klein sterretje bij "Premium" op tegels en kaarten. Zakelijke pagina: geen productkaarten (en dus geen Italië of Spanje) meer, maar een prijstabel per stuk excl. btw: zonder wijn € 9,99, met wijn € 29,99, Premium € 44,99, voor beide duels. Kerstlisticle zegt niet langer "binnenkort". WooCommerce: product 2842 en 7361 publiceren met voorraad 24 (Bart). | /shop/wijnproeverij-thuis-wit/ en -rood/, /zakelijk/ | Bart (met Claude) |
| 5/11/2026 | Kerstlisticle "5 redenen" vernieuwd voor 2026: titel, tekst, de vijf originele foto's van de WooCommerce-listicle uit 2024 terug, Premium (binnenkort) vermeld, link vanaf de kerstpagina. URL ongewijzigd; de 7 oude WP-URL's (waar we vorig jaar mee adverteerden) sturen er via 301 naartoe. | [blogpost](https://flavory.wine/blog/op-zoek-naar-het-leukste-kerstcadeau-van-2025-ontdek-waarom-de-flavory-wijnproeverij-het-perfecte-geschenk-is/), /cadeau/kerstcadeau/ | Bart (met Claude) |
| 5/11/2026 | Premium wit en rood staan op de productpagina's als "Binnenkort verkrijgbaar" (zichtbare tegel naast Standaard), voor Barts post over de standaard- en premiumwijnen. | [PR #90](https://github.com/sebastien-maker/Flavory/pull/90), /shop/wijnproeverij-thuis-wit/ en -rood/ | Bart (met Claude) |

## Oktober 2026 (vóór de kerstpiek: cadeau en producten eerst)

| Week | Stuk | Type | Doelzoekwoord(en) | Bewijs uit GSC | Linkt naar |
|---|---|---|---|---|---|
| 1 | Productpagina rood herschrijven | Product | wijnproeverij thuis, rode wijnbox, merlot of cabernet sauvignon | merlot of cabernet sauvignon 116 vert. pos 7; wijnproeverij thuis pakket 240 vert. pos 29 | vergelijking merlot/cabernet, /cadeau/ |
| 1 | Productpagina wit herschrijven | Product | witte wijnbox, chardonnay of sauvignon blanc | chardonnay of sauvignon 283 vert. pos 9 | vergelijking chardonnay/sauvignon |
| 2 | /cadeau/wijncadeau/ | Landingspagina | origineel wijncadeau, cadeau voor wijnkenner, wijncadeau | 333 + 286 + 158 vert., pos 13–19 | 4 producten |
| 2 | /cadeau/kerstcadeau/ (samenvoeging van 10 varianten) | Landingspagina | kerstcadeau wijnliefhebber, wijnspel kerstcadeau | 7 varianten + 3 posts kannibaliseren; blog "5 redenen" 1.417 vert. pos 22 | producten, business pack |
| 3 | "Merlot of Cabernet Sauvignon: wat is het verschil?" | Vergelijkingsartikel | verschil merlot en cabernet sauvignon, merlot vs cabernet sauvignon | 190 + 167 + 239 + 136 + 88 + 62 vert., pos 10–27, 0 klikken | rode wijnbox |
| 3 | "Chardonnay of Sauvignon Blanc: proef het verschil" | Vergelijkingsartikel | sauvignon of chardonnay, sauvignon blanc of chardonnay | 164 + 138 + 283 vert., pos 9–10 | witte wijnbox |
| 4 | Business-pagina /zakelijk/relatiegeschenken/ met staffelprijzen | Landingspagina | relatiegeschenk wijn, eindejaarsgeschenk personeel | pagina had 151 interne links, 183 woorden, geen meta; business pack 1.088 vert. pos 4,6 | business pack, proeverij |

## November 2026

| Week | Stuk | Type | Doelzoekwoord(en) | Bewijs | Linkt naar |
|---|---|---|---|---|---|
| 1 | "Cava of Prosecco: wat is het verschil?" | Vergelijkingsartikel | cava of prosecco, cava prosecco, prosecco of cava | 102 + 239 + 129 + 74 vert., pos 9–12 | bubbelbox |
| 1 | Bubbelbox productpagina herschrijven | Product | bubbels cadeau, cava proeverij | cava proeverij 52 vert. pos 9; categorie bubbels 1.254 vert. (nu redirect) | /shop/bubbels/ |
| 2 | ✅ 5/11 gedaan. Kerstlisticle "5 redenen: het wijnspel is het leukste kerstcadeau" vernieuwen voor 2026. Bestaande post [/blog/op-zoek-naar-het-leukste-kerstcadeau-van-2025-…/](../src/content/blog/op-zoek-naar-het-leukste-kerstcadeau-van-2025-ontdek-waarom-de-flavory-wijnproeverij-het-perfecte-geschenk-is.md): de herwerkte versie van de WooCommerce-listicle uit 2024 waar we mee adverteerden. Titel, tussentitels en tekst naar 2026, foto's van de oude pagina terugzetten, Premium (binnenkort) vermelden, URL houden. Link vanaf /cadeau/kerstcadeau/. Klaar voor de advertenties starten. | Update | leukste kerstcadeau, wijnspel kerstcadeau | 7 oude WP-URL's (`/5-redenen-waarom-flavorys-wine-tasting-het-leukste-kerstcadeau-van-2024-is/` en varianten) sturen via 301 naar deze post; blog "5 redenen" 1.417 vert. pos 22; titel zegt nog "2025" | /cadeau/kerstcadeau/, rode en witte box |
| 2 | Cadeaugids "15 originele cadeaus voor wijnliefhebbers" | Listicle | origineel cadeau wijnliefhebber, leuk wijn cadeau | leuk wijn cadeau 93 vert. pos 50; SERP is 100% listicles | /cadeau/wijncadeau/ |
| 3 | "Wijnproeverij thuis organiseren: complete gids" | PIJLER 1 | wijnproeverij thuis, wijnproeven thuis, wijnproeverij thuis pakket | 73 + 158 + 240 + 508 vert., pos 29–57 | alle producten, hoe werkt het |
| 4 | Kerst-e-mail/SEO-refresh: kerstpagina bijwerken met levertermijnen, laatste besteldatum | Update | laatste besteldatum kerst wijncadeau | december = 1.747 klikken | — |

## December 2026 (piek: geen grote structuurwijzigingen, wel content)

| Week | Stuk | Type | Doelzoekwoord(en) | Linkt naar |
|---|---|---|---|---|
| 1 | "Wijnspel voor kerstavond: zo speel je het met 8 personen" | Blog (spoke pijler 1) | wijnspel groep, wijnspel kerst | rode/witte box |
| 2 | "Welke wijn bij welk gerecht" pijler bijwerken (bestaand spiekbriefje) | PIJLER 4 | welke wijn bij welk gerecht | producten |
| 3 | Reviews-pagina /reviews/ met Trustpilot-import en Review-schema | Pagina | flavory wine review (71 klikken, 150 vert.) | producten |

## Januari 2027

| Week | Stuk | Type | Doelzoekwoord(en) | Bewijs | Linkt naar |
|---|---|---|---|---|---|
| 1 | /cadeau/valentijn/ evergreen (samenvoeging horoscoop-varianten NL/DE) | Landingspagina | valentijn cadeau wijn, wijn horoscoop valentijn | 2 NL + 3 DE varianten kannibaliseren | producten |
| 2 | "Italiaanse of Spaanse rode wijn: wat is het verschil?" | Vergelijkingsartikel | italiaanse wijn vs spaanse wijn | legendarische-wijnlanden-rood had 7.268 vert. pos 4,3 | Italië-of-Spanje-box |
| 3 | "Wijn leren proeven in 5 stappen" | PIJLER 2 | wijn proeven, wijn leren proeven, blind wijn proeven | wijn proeven 411 vert. pos 38; blind wijn proeven rankt al | bestaande posts balans/blind/smaak |
| 4 | "Online wijnproeverij of thuisbox: wat past bij jou?" | Vergelijking/commercieel | online wijnproeverij, wijnproeverij online | 525 + 311 + 193 + 159 + 143 vert., pos 47–76 | producten |

## Februari 2027

| Stuk | Type | Doelzoekwoord(en) | Linkt naar |
|---|---|---|---|
| "Wijnbox of wijnpakket: welk cadeau kies je?" | Vergelijking/commercieel | wijnbox cadeau, luxe wijnpakket, wijnproeverij pakket (508 vert.) | producten |
| Pijler "Druiven en stijlen" (hub voor alle X-of-Y-artikelen) | PIJLER 3 | rode wijn merlot, merlot rode wijn (207 + 106 vert.) | vergelijkingen |
| Bestaande posts ontdubbelen: "welke wijn altijd in huis" en "waarom smaakt elke wijn anders" samenvoegen | Update | — | pijler 2 |

## Maart 2027

| Stuk | Type | Doelzoekwoord(en) | Linkt naar |
|---|---|---|---|
| /zakelijk/teambuilding-wijnproeverij/ herschrijven (eigen meta, groepsgrootte, prijs p.p.) | Service-pagina | teambuilding wijnproeverij, wijnproeverij bedrijf | contact |
| "Vrijgezellenfeest of verjaardag: wijnproeverij als activiteit" | Blog | wijnproeverij activiteit groep | proeverij op locatie, producten |
| "Rosé-box" of "Rosé of rood?" (alleen als het product terugkomt; rose-wijn-box werd gelinkt) | Product/vergelijking | rosé proeverij | — |

## April 2027

| Stuk | Type | Doelzoekwoord(en) | Linkt naar |
|---|---|---|---|
| /cadeau/moederdag/ evergreen (bestaande slow-wine-post als spoke) | Landingspagina | moederdag cadeau wijn | producten |
| "Wijn cadeau geven" pijler | PIJLER 5 | wijngeschenk (262 vert.), wijn geschenk | alle cadeaupagina's |
| Wijnkiezer-tool uitbreiden met resultaatpagina's (rood/wit/bubbels) | Tool | wijnkiezer (27 vert., pos 4) | producten |

## Mei 2027

| Stuk | Type | Doelzoekwoord(en) | Linkt naar |
|---|---|---|---|
| /cadeau/vaderdag/ | Landingspagina | vaderdag cadeau wijnliefhebber | producten |
| "Proefplank wijn: zo maak je een proefsessie thuis" | Blog | proefplank wijn (156 vert., pos 22) | pijler 1 |
| "Natuurwijn kopen" bijwerken en uitbreiden (rankt pos 10–12, 121 vert.) | Update | natuurwijn | pijler 2 |

## Juni – augustus 2027 (dal: bouwen aan autoriteit)

- 3 Duitse vergelijkingsartikelen indien optie B voor DE gekozen is ("Chardonnay oder Sauvignon Blanc: der Unterschied" alleen al 229 + 144 + 135 + 133 + 101 + 84 + 66 + 56 vertoningen).
- "Wijnavond met vrienden: 10 ideeën" (spoke pijler 1), "Wijn escape room thuis" (159 vert., exploratief), "Wijnquiz-vragen" (spelverwant, linkbaar).
- Persdossier en oprichtersverhaal op /over-flavory/ (E-E-A-T, linkbuilding).
- Zomeractie: "Bubbelbox voor het terras".

## September 2027

- Kerstpagina, cadeaugids en business-pagina bijwerken vóór 1 oktober; levertermijnen en staffelprijzen controleren.
- Evaluatie: welke vergelijkingsartikelen staan in de top 5? Uitbreiden met FAQ-blokken en tabellen.

## Redactionele regels

- Auteur: Bart (oprichter) met auteurspagina, foto en korte bio; Person-schema met echte URL.
- Elk artikel begint met een antwoord van 2 zinnen op de hoofdvraag (citatiegereed voor AI-overzichten), gevolgd door een tabel bij vergelijkingen.
- Titels: zoekwoord vooraan, merk achteraan, maximaal 60 tekens. Meta description 140–155 tekens met prijs of voordeel.
- Geen nieuwe pagina zonder minstens 3 inkomende interne links binnen een week na publicatie.
- Seizoenspagina's zijn evergreen: de URL blijft, de inhoud wordt jaarlijks bijgewerkt (nooit een "-2026"-slug).
