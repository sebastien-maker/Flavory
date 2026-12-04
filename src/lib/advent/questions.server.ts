// The 21 doors of the advent calendar. ONLY for netlify/functions/advent.mts: never import this file in a page or a
// client script, or the answers end up in the page source.
// Source: the game manuals of Box 1, 2, 3, 5 and 6, collected in Agents/flavory-bot/2026-12-03 Adventskalender
// vragen.md (OneDrive, 02 FLAVORY). Some questions are shortened for a phone screen. Changes to the source text:
// door 15 says Lodewijk XV (Madame de Pompadour was his mistress, not of Lodewijk XVI); door 24 describes the song
// line instead of quoting the lyrics.

export type Question = {
  door: number;
  question: string;
  options: string[];
  /** Index of the right option in `options`. The page gets the options in a random order per player. */
  answer: number;
  explanation: string;
};

export const QUESTIONS: Question[] = [
  {
    door: 4,
    question:
      'De Spanjaarden houden graag een siësta na het middageten, zeker na een glaasje wijn bij de lunch. Hoe lang duurt een officiële siësta in Spanje?',
    options: ['Eén uur', 'Twee uur', 'Drie uur'],
    answer: 2,
    explanation:
      'De siësta in Spanje begint doorgaans om 14 uur en eindigt om 17 uur. Veel winkels sluiten dan de deuren.',
  },
  {
    door: 5,
    question: 'In welk land werd de wereldberoemde Aperol Spritz uitgevonden?',
    options: ['Italië', 'Spanje', 'Duitsland'],
    answer: 0,
    explanation:
      'De Aperol Spritz hebben we te danken aan de Italiaanse broers Barbieri. Na heel wat plezier in hun vaders likeurfabriek creëerden ze de ‘Aperol Aperitivo’: een witte wijn met lokale bittere smaken. Later voegden ze nog prosecco toe, en de rest is bruisende geschiedenis.',
  },
  {
    door: 6,
    question: 'Wat is ‘oenofobie’?',
    options: [
      'Angst voor wijn',
      'Angst voor het geluid van een kurk die uit een fles komt',
      'Angst voor de plof die de kurk van een fles schuimwijn kan maken',
    ],
    answer: 0,
    explanation:
      'Mensen met oenofobie breekt het angstzweet vaak al uit wanneer een fles wijn op tafel komt. Ze zijn (vaak onbewust) bang dat ze moeten overgeven en associëren wijn met het verlies van controle over zichzelf. Oenofobie komt meestal voor bij mensen die in het verleden een nare ervaring met alcohol hebben gehad.',
  },
  {
    door: 7,
    question: 'Juist of fout? Donkere rosé is zoeter dan een rosé die licht van kleur is.',
    options: ['Juist', 'Fout'],
    answer: 1,
    explanation:
      'De kleur van de wijn zegt enkel iets over hoe lang de schilletjes van de druiven in het sap zijn blijven liggen. Scheid je de schillen en het sap meteen, dan krijg je witte wijn. Laat je ze lang genoeg in het sap drijven, dan krijg je rode wijn. En alles daartussen is… je raadt het al: rosé. Over de zoetheid zegt die kleur niets.',
  },
  {
    door: 8,
    question: 'Welke van deze voornamen komt het vaakst voor in België en Nederland?',
    options: ['Wijntje', 'Merlot', 'Rosé'],
    answer: 0,
    explanation: 'In Nederland zeggen meer dan 700 mensen spontaan ‘ja’ wanneer de ober vraagt: ‘Wijntje?’',
  },
  {
    door: 9,
    question: 'Hoeveel druiven zitten er gemiddeld in een fles wijn van 75 cl?',
    options: ['70 druiven', '700 druiven', '7.000 druiven'],
    answer: 1,
    explanation: 'In 1 fles wijn van 75 cl zitten ongeveer 10 druiventrossen of 700 druiven.',
  },
  {
    door: 10,
    question: 'Een eenvoudig vraagje, of een strikvraag? Wat is prosciutto?',
    options: ['Italiaanse ham', 'Italiaanse schuimwijn', 'Italiaanse ham en Italiaanse schuimwijn'],
    answer: 0,
    explanation:
      'Prosciutto is een op traditionele manier gedroogde rauwe ham uit de provincie Parma, beter bekend als Parmaham. Vooral de pizza prosciutto doet waarschijnlijk een verrukkelijk belletje rinkelen.',
  },
  {
    door: 11,
    question:
      'Italië herken je op de kaart aan de vorm van een laars. Welke regio, bekend om haar wijnen, vormt de hak?',
    options: ['Lazio', 'Sicilië', 'Apulië'],
    answer: 2,
    explanation:
      'Puglia, Apulië in het Nederlands, staat bekend om haar olijven, maar het is ook een echte wijnstreek. Een van de grootste van Italië zelfs!',
  },
  {
    door: 12,
    question:
      'Hoeveel belletjes zitten er gemiddeld in een fles champagne? Tip: het zijn er iets minder dan Spanje inwoners heeft.',
    options: ['47 duizend', '47 miljoen', '47 miljard'],
    answer: 1,
    explanation:
      'In een fles champagne zitten ongeveer 47 miljoen minuscule bubbeltjes, voor bijna elke Spanjaard eentje. Salud!',
  },
  {
    door: 13,
    question:
      'Je wil een fles prosecco met zoveel mogelijk bubbels. In de winkel staan ‘frizzante’ en ‘spumante’. Welke koop je?',
    options: ['Frizzante', 'Spumante'],
    answer: 1,
    explanation:
      'Wie veel bubbels wil, kiest een prosecco spumante. Een prosecco frizzante bubbelt maar een beetje, waardoor een gewone kurk goed blijft zitten en er geen ijzeren korfje nodig is. Een prosecco spumante bruist zoals champagne en cava. Hier heb je wel een muselet (dat ijzeren korfje) nodig om te voorkomen dat de kurk uit de fles knalt.',
  },
  {
    door: 14,
    question: 'Wat betekent ‘Vegan’ op het etiket van een wijnfles?',
    options: [
      'Dat de wijnbouwers geen pesticiden gebruikten om hun druiven te verbouwen.',
      'Dat er geen dierlijke producten gebruikt zijn om de wijn te maken.',
      'Dat alles aan de fles, van het etiket tot de lijm en de inkt, volledig plantaardig is.',
    ],
    answer: 1,
    explanation:
      'Je zou het misschien niet verwachten, maar heel wat wijnmakers gebruiken dierlijke producten als eiwitten, gelatine en vislijm om ervoor te zorgen dat de wijn niet troebel maar helder is.',
  },
  {
    door: 15,
    question: 'Hoe komt de champagnecoupe, volgens de legende althans, aan haar vorm?',
    options: [
      'Ze is geïnspireerd op de komvormige handen van Jezus die drinkt uit de Jordaan.',
      'Ze werd ontwikkeld voor Napoleon: door het grote oppervlak verdwenen de bubbels sneller en moest hij minder boertjes laten.',
      'Ze werd gemodelleerd naar de borsten van de Franse koningin Marie-Antoinette.',
    ],
    answer: 2,
    explanation:
      'Marie-Antoinette (1755-1793) was de echtgenote van de Franse koning Lodewijk XVI. Het is echter niet 100% zeker dat het haar borsten waren die model stonden voor miljoenen champagneglazen. Ook de naam van Madame de Pompadour, de maîtresse van Lodewijk XV, doet de ronde. Al had die naar verluidt een D-cup…',
  },
  {
    door: 16,
    question:
      'Vroeger hadden onze maanden Germaanse namen. Februari was de ‘sprokkelmaand’, november de ‘slachtmaand’. Welke maand was de ‘wijnmaand’?',
    options: ['Augustus', 'September', 'Oktober'],
    answer: 2,
    explanation:
      'Augustus is oogstmaand: de maand waarin van oudsher geoogst wordt. September is herfstmaand: de maand waarin de herfst begint. Oktober is dan de wijnmaand: de maand waarin de wijn gemaakt wordt.',
  },
  {
    door: 17,
    question:
      'Soms ruikt een wijn niet lekker. We zeggen dan dat de wijn ‘kurk heeft’. Hoe omschrijft de Larousse Wijnencyclopedie die geur?',
    options: ['Zieke hond', 'Bedorven melk', 'Muffe kelder'],
    answer: 2,
    explanation:
      'Ruikt de wijn sterk naar nat karton, natte hond of een muffe kelder, dan zit er kurk in. Kurk ontstaat door een besmetting van een schimmel of bacterie die TCA (trichlooranisol) veroorzaakt. Circa 1 tot 3% van alle flessen hebben kurk, en ja, ook flessen met een schroefdop kunnen naar kurk smaken.',
  },
  {
    door: 18,
    question:
      'Clos de Vougeot in Bourgondië is een legendarische wijngaard met peperdure wijn. Welke legende over deze wijngaard is waar?',
    options: [
      'Medewerkers moeten geregeld op de ranken plassen, tegen schimmel op de druiven.',
      'Medewerkers krijgen op het einde van het jaar hun loon in de wijn die ze zelf maakten.',
      'Medewerkers moeten voor ze naar huis gaan de aarde van hun voetzolen schrapen.',
    ],
    answer: 2,
    explanation:
      'Medewerkers moeten de aarde effectief van hun voetzolen schrapen. Voor de wijnbouwers is die aarde zeer waardevol en onvervangbaar.',
  },
  {
    door: 19,
    question: 'Welk van deze gerechten bestaat echt en staat op de kaart van menig Aziatisch restaurant?',
    options: ['Dronken kip', 'Beschonken schaap', 'Ladderzat lam'],
    answer: 0,
    explanation:
      'Het zou zomaar het koosnaampje kunnen zijn voor een van je vriendinnen, maar het is in feite een heerlijk Chinees gerecht met kip die in rijstwijn is gemarineerd.',
  },
  {
    door: 20,
    question:
      'Hoeveel flessen wijn mag je volgens de Europese regels belastingvrij meebrengen van je vakantie in Italië naar België of Nederland?',
    options: ['6 flessen', '48 flessen', '120 flessen'],
    answer: 2,
    explanation:
      'Alle straffe verhalen van volgeladen autokoffers ten spijt: binnen de Europese Unie ligt de maximumhoeveelheid op 120 flessen. De boetes zijn ook niet van de poes. En de katers waarschijnlijk ook niet.',
  },
  {
    door: 21,
    question:
      'In de late middeleeuwen ontstond de rieten mandfles voor wijn, als bescherming tegen breuk. Hoe heet die fles, een woord dat je vrij kan vertalen als ‘mislukking’?',
    options: ['Falla', 'Echec', 'Fiasco'],
    answer: 2,
    explanation:
      'Wanneer je bij de Italiaan een goedkope fles chianti bestelt, is de kans op een fiasco redelijk groot.',
  },
  {
    door: 22,
    question:
      'Franse wijnboeren krijgen subsidies om overtollige wijn te recycleren. Met wat er dan nog overblijft, maken ze een ander product. Welk?',
    options: ['Druivensap', 'Hoestsiroop', 'Parfum'],
    answer: 2,
    explanation:
      'Bij de vernietiging van de wijn komt alcohol vrij. Die kan je gebruiken om schoonmaakmiddelen en parfum te produceren. Ook de wijnconsumptie zelf daalt in Frankrijk, trouwens. In 1975 dronk de gemiddelde Fransman jaarlijks nog 100 liter wijn, nu nog maar 40 liter.',
  },
  {
    door: 23,
    question: 'Welk dorp in Nederland bestaat echt?',
    options: ['Wijngaarden', 'Slakken', 'Wijngaardslakken'],
    answer: 0,
    explanation: 'Wijngaarden is een Nederlands dorp in de provincie Zuid-Holland.',
  },
  {
    door: 24,
    question:
      'In ‘Hotel California’ van The Eagles vraagt de zanger de kapitein om wijn. Sinds welk jaar is ‘that spirit’ er volgens de kapitein niet meer?',
    options: ['1959', '1969', '1989'],
    answer: 1,
    explanation:
      'Het was 1976 en de Eagles zongen Hotel California, een lied dat de soundtrack van een hele generatie werd. Wat het legendarische zinnetje juist betekent, hebben zelfs de schrijvers nooit kunnen uitleggen.',
  },
];
