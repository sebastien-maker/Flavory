// The two colours a visitor chooses between (home page, /shop/, gift pages) and how each one looks:
// white = light blue, red = brand red (docs/design-richtlijnen.md). The packshot belongs to the colour,
// not to the box the card leads to.
import whitePackshot from '@/assets/images/products/packshot-wit-zakjes.jpg';
import redPackshot from '@/assets/images/products/packshot-rood-zakjes.jpg';
// The same packshots without their background, for the box cards in a hero (BoxPick.astro): the product stands
// free on the card. Cut out of the packshots above; make new ones when those change.
import whiteCutout from '@/assets/images/products/packshot-wit-vrij.webp';
import redCutout from '@/assets/images/products/packshot-rood-vrij.webp';
// The first photo of each product page: the box by night on a wooden crate (red), the box on teal (white).
// The box cards on the home page and in the shop open with the same photo as the page they lead to.
import whiteLead from '@/assets/images/products/wijnproeverij-thuis-wit/00-doos.jpg';
import redLead from '@/assets/images/products/wijnproeverij-thuis-rood/00-doos-op-kist.jpg';

export const COLOUR_STYLES = {
  Wit: {
    title: 'Witte wijn',
    cta: 'Kies wit',
    image: whitePackshot,
    cutout: whiteCutout,
    lead: whiteLead,
    leadAlt: 'De doos van het witte wijnspel Chardonnay of Sauvignon Blanc',
    alt: 'Wit wijnspel: de doos met twee flessen wijn in zakjes A en B',
    line: 'text-wine-white-text',
    button: 'bg-wine-white text-ink hover:bg-wine-white-dark',
    /** Tinted zone behind the title on the product page. */
    zone: 'bg-wine-white-tint',
    /** The same tint behind the buy button, on a phone only (there it stands inside the title zone). */
    zoneCta: 'max-md:bg-wine-white-tint',
    /** Accent colour of the chosen option on the product page (CSS custom properties). */
    tiles: 'theme-white',
  },
  Rood: {
    title: 'Rode wijn',
    cta: 'Kies rood',
    image: redPackshot,
    cutout: redCutout,
    lead: redLead,
    leadAlt: 'De doos van het rode wijnspel op een houten kist in de tuin, bij avond',
    alt: 'Rood wijnspel: de doos met twee flessen wijn in zakjes A en B',
    line: 'text-wine-red-text',
    button: 'bg-brand text-white hover:bg-brand-dark',
    zone: 'bg-blush',
    zoneCta: 'max-md:bg-blush',
    tiles: 'theme-red',
  },
} as const;

export type Colour = keyof typeof COLOUR_STYLES;

export const colourOf = (categoryId: string): Colour => (categoryId === 'witte-wijn' ? 'Wit' : 'Rood');
