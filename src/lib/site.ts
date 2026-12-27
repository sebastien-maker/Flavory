// Sitewide facts. Used by the layout, footer and Organization schema.
export const SITE = {
  name: 'Flavory',
  legalName: 'Flavory BV',
  url: 'https://flavory.wine',
  tagline: 'Taste the fun',
  // Neutral Dutch: the site serves Belgium and the Netherlands equally.
  locale: 'nl',
  email: 'info@flavory.wine',
  vatId: 'BE0757810421',
  foundingDate: '2021',
  // Number of customers for 'Flavory in het kort' and the hero line on the home page ("al meer dan 2.000 klanten"),
  // for example 'meer dan 2.000'. Only a real number. Empty: both are left out.
  customers: '' as string,
  address: {
    street: 'Broedersstraat 15',
    postalCode: '9150',
    city: 'Bazel',
    country: 'BE',
  },
  social: {
    instagram: 'https://www.instagram.com/flavory.wine/',
    facebook: 'https://www.facebook.com/flavorywinetastingathome',
    youtube: 'https://www.youtube.com/@flavory-wine',
    trustpilot: 'https://nl.trustpilot.com/review/flavory.wine',
  },
  // The review score shown on the site: Trustpilot, as nl.trustpilot.com shows it (read on 10 Dec 2026). Google
  // switched the Business Profile off on 9 Dec 2026 and its reviews are gone (Bart, 10 Dec 2026: Trustpilot only).
  // Not in the schema: Google does not allow ratings taken from another site in review snippets.
  rating: { value: 4.5, count: 31, source: 'Trustpilot', url: 'https://nl.trustpilot.com/review/flavory.wine' },
  // Short quote from a real review (src/content/reviews/charlotte.yaml), shown next to the rating.
  featuredReview: { quote: 'Tweede box is al besteld en de derde staat op mijn lijstje!', author: 'Charlotte' },
  // Orders placed before this hour (Brussels time) on working days ship the same day.
  shippingCutoffHour: 12,
  announcement: 'Gratis verzending vanaf 2 boxen',
  // Temporary notice when the WooCommerce checkout is down. It replaces the announcement and shows in the cart.
  // Empty string = no notice.
  checkoutNotice: '' as string,
  // Restock message in the announcement bar on the homepage and the shop pages, linking to /shop/.
  // A checkout notice or a running campaign goes first. Empty string = the normal announcement.
  restock: '' as string,
  shipping: {
    countries: ['BE', 'NL'] as const,
    minDays: 1,
    maxDays: 3,
    freeFromBoxes: 2,
    // Rate for one box, the same for Belgium and the Netherlands. Free from `freeFromBoxes` boxes.
    rate: 7.5,
  },
  returnDays: 14,
  // The only guarantee we make. Use this wording wherever we claim it; the details below belong on
  // the shipping/returns and terms pages.
  guarantee: 'Niet tevreden? Je krijgt je geld terug.',
  guaranteeDetails:
    'Neem binnen 14 dagen na levering contact op via info@flavory.wine en we betalen je terug. Geopende flessen hoeven niet terug.',
  // Seasonal block on /cadeau/. Empty means no block at all. Set a season and the last order day
  // together, for example 'kerst' and 'maandag 22 december'.
  // During the Black Friday campaign `giftDeadline` is also the last order day for Christmas on /black-friday/.
  // Kerst 2026 (Sébastien, 1 Dec 2026): "bestel voor 20/12". The text reads "bestel voor {giftDeadline}".
  // Empty since 27 Dec 2026 (Bart): Christmas is over.
  giftSeason: '' as '' | 'kerst' | 'moederdag' | 'vaderdag',
  giftDeadline: '' as string,
  // The same last order day as a moment, Brussels time (Sébastien, 17 Dec 2026). The Christmas line in the
  // announcement bar, on the product page and in the cart counts down to it and disappears after it
  // (GiftDeadline.astro). Empty: no countdown and no Christmas line there.
  giftDeadlineAt: '' as string,
  // A real count for "In december al meer dan 200 keer besteld" (Converge, 17 Dec 2026: 203 orders since 1 December).
  // Round down and update by hand; empty the month after it. Null: the line is left out.
  monthOrders: { month: 'december', count: 200 } as { month: string; count: number } | null,
  // From this many boxes down, the product page and the box cards say how many are left. The count comes live
  // from Shopify (LowStock.astro); a box with more, or an unknown count, shows nothing.
  lowStockAt: 15,
  // Campaign. Empty means none: /black-friday/ then says the promotion is over.
  // 'blackfriday-soon': /black-friday/ announces the promotion, without price or percentage, with the sign-up
  // form of the Black Friday list (Netlify Forms, "black-friday-lijst"). The announcement bar does not change.
  // 'blackfriday' switches /black-friday/ to the running promotion and links the announcement bar to it,
  // also for the week after Black Friday. The sale prices themselves are set in WooCommerce.
  // Empty since 27 Dec 2026 (Bart): the code XMAS expired in Shopify on Christmas Eve. The values below are the last campaign.
  campaign: '' as '' | 'blackfriday-soon' | 'blackfriday',
  // Fill in together with campaign = 'blackfriday'. When the discount changes (a new step of the promotion),
  // change these values together with the sale prices in WooCommerce.
  // Week after Black Friday (Bart, 28 Nov 2026): 10% from Monday 30 November to Sunday 6 December.
  // Then 10% with the code XMAS until Christmas Eve (Sébastien, 4 Dec 2026): buyers type the code themselves at checkout.
  // Framed as an early-order discount ("vroegbestelkorting", not "early bird": no English in the copy).
  // The full prices stand in Shopify (no compare-at price) and the code is a Shopify discount code.
  blackFriday: {
    // The promotion in one sentence, for example 'Black Friday: 20% korting op het wijnspel'.
    // This is the only place where the discount is named in words.
    offer: '10% korting met de code XMAS' as string,
    // Heading next to the discount in the promotion band and in the pill on the home page, for example
    // 'Black Friday-korting'. It names no figure: the badge stands next to it.
    title: 'Nu tijdelijk: vroegbestelkorting met de code XMAS' as string,
    // Shorter title for the pill on a phone, so it stays on one line. Empty: the title is used there too.
    titleShort: 'Nu tijdelijk met de code XMAS' as string,
    // A discount code the buyer types at checkout. Empty: the discount is in the prices themselves.
    // With a code the cart and the product page show it with a copy button. It must exist in Shopify.
    code: 'XMAS' as string,
    // Last day of this discount in words, for example 'maandag 30 november'. Empty: no date anywhere, and
    // `hurry` stands where the date would be (Sébastien, 25 Nov 2026: no dates on the site or in the ads).
    endDate: '' as string,
    // The same moment for the countdown: the end of that day, Brussels time. Empty: no countdown.
    endsAt: '' as string,
    // Without an end date: one urgent sentence that names no date. It must stay true, so no stock claims.
    hurry: 'Tijdelijk: bestel nu.' as string,
    // Short label on the box cards, for example '-20%'. Empty: no label.
    badge: '-10%' as string,
    // What happens after endDate, in one sentence. Empty: nothing is said about it.
    after: '' as string,
    // The Black Friday drawing on the home page (the friends with their signs, from the 2025 campaign).
    // '20' is the drawing whose sign says "-20%": only while the discount is 20%. Empty: no drawing.
    drawing: '' as '' | '20',
  },
  ageNotice: 'Wijn: enkel voor 16+ (België) en 18+ (Nederland)',
  gtmId: 'GTM-MPJ8DPDM',
  // PostHog project API key (public by design: it can only send events). EU cloud.
  posthogKey: 'phc_wyE7EYQB42WLwnUmp7u7b8WLJScYNe74mzLTLe452BM7',
  // Converge pixel (marketing attribution), public by design. Loads only after marketing consent.
  convergePixelId: '8hwM1G',
  // Microsoft Clarity project (session recordings and heatmaps), public by design. Loads only after
  // marketing consent, like Converge (ConsentBanner.astro). Empty: Clarity never loads.
  // The ID comes from the "Microsoft Clarity" tag in GTM container GTM-MPJ8DPDM (the old WordPress site).
  clarityProjectId: 'tq3hpdi6eb' as string,
} as const;

export const NAV = [
  { href: '/shop/', label: 'Shop' },
  { href: '/cadeau/', label: 'Cadeau' },
  { href: '/hoe-werkt-het/', label: 'Hoe werkt het?' },
  { href: '/blog/', label: 'Blog' },
] as const;

export const FOOTER_NAV = [
  {
    title: 'Shop',
    links: [
      { href: '/shop/', label: 'Alle boxen' },
      { href: '/shop/rode-wijn/', label: 'Rode wijn' },
      { href: '/shop/witte-wijn/', label: 'Witte wijn' },
    ],
  },
  {
    title: 'Meer ontdekken',
    links: [
      { href: '/hoe-werkt-het/', label: 'Hoe werkt het?' },
      { href: '/cadeau/', label: 'Cadeau' },
      { href: '/black-friday/', label: 'Black Friday' },
      { href: '/over-flavory/', label: 'Over Flavory' },
      { href: '/reviews/', label: 'Reviews' },
      { href: '/blog/', label: 'Blog' },
    ],
  },
  {
    title: 'Zakelijk',
    links: [{ href: '/zakelijk/', label: 'Relatiegeschenken' }],
  },
  {
    title: 'Klantenservice',
    links: [
      { href: '/faq/', label: 'Veelgestelde vragen' },
      { href: '/verzending-en-retour/', label: 'Verzending en retour' },
      { href: '/contact/', label: 'Contact' },
      { href: '/algemene-voorwaarden/', label: 'Algemene voorwaarden' },
      { href: '/privacybeleid/', label: 'Privacybeleid' },
    ],
  },
] as const;

// Authors with their own page; the others are introduced on /over-flavory/.
export const authorPath = (id: string) => (id === 'bart' ? '/over-flavory/bart/' : '/over-flavory/');

// Press about Flavory: the block "Over ons geschreven" on /over-flavory/, one line on /zakelijk/ and
// subjectOf in the Organization schema. Never on the home page.
export const PRESS = [
  {
    title: 'Flavory: lessen in flessen',
    source: 'Acerta',
    date: '2025-11-05',
    dateLabel: 'november 2025',
    url: 'https://www.acerta.be/nl/inspiratie/flavory-lessen-flessen',
    // A short quote from the article. Empty: the block shows no quote.
    quote: '' as string,
  },
] as const;

// Prices per box for companies on /zakelijk/, excluding VAT (Bart, 6 Nov 2026). The table shows both duels
// with these three options; the quote form stays for numbers and personalisation.
export const BUSINESS_PRICES = {
  duels: ['Merlot of Cabernet Sauvignon', 'Chardonnay of Sauvignon Blanc'],
  options: [
    { name: 'Zonder wijn', detail: 'het wijnspel, de ontvanger kiest zelf twee flessen', price: 9.99 },
    { name: 'Met wijn', detail: 'het wijnspel met twee flessen wijn (75 cl)', price: 29.99 },
    { name: 'Premium', detail: 'het wijnspel met twee duurdere wijnen met meer diepgang', price: 44.99 },
  ],
  note: 'Prijzen per stuk, exclusief btw en verzending.',
} as const;

// Explanation shown under the option list on product pages.
export const FORMULAS = {
  Standaard: 'Twee heerlijke wijnen met een duidelijk verschil',
  Premium: 'Twee duurdere wijnen met meer diepgang',
} as const;
// Small star next to "Premium" on tiles and cards: a touch more shine, nothing louder.
export const PREMIUM_MARK = '✦';

/** One line about shipping with the rate, for answers to questions about cost and delivery. */
export const shippingLine = () =>
  `Verzending ${formatPrice(SITE.shipping.rate)} in België en Nederland, gratis vanaf ${SITE.shipping.freeFromBoxes} boxen.`;

/** The short line under a button: free shipping first. The rate for one box stands on the product page and in the cart. */
export const freeShippingLine = () => `Gratis verzending vanaf ${SITE.shipping.freeFromBoxes} boxen in België en Nederland.`;

export const formatPrice = (value: number) =>
  new Intl.NumberFormat('nl-BE', { style: 'currency', currency: 'EUR' }).format(value);

// Price per player at a full table, e.g. "€ 9,98" for € 59,90 and 6 players.
export const pricePerPerson = (price: number, players: number) =>
  formatPrice(Math.floor((price / players) * 100) / 100);

export const formatDate = (date: Date) =>
  new Intl.DateTimeFormat('nl-BE', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);

export const absoluteUrl = (path: string) => new URL(path, SITE.url).href;
