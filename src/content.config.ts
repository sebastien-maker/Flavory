import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// SEO constraints from CLAUDE.md, enforced at build time.
const seoTitle = z
  .string()
  .max(60 - ' | Flavory'.length, 'SEO title (without "| Flavory") must be at most 50 characters');
const seoDescription = z
  .string()
  .min(120, 'description must be at least 120 characters')
  .max(155, 'description must be at most 155 characters');

const faqItem = z.object({
  question: z.string(),
  answer: z.string(),
});

// A purchasable option of a product (duel + formula). Out-of-stock options are hidden entirely.
// GTIN-13 (EAN) with a valid check digit.
const isGtin13 = (code: string) => {
  const digits = [...code].map(Number);
  const sum = digits.slice(0, 12).reduce((s, d, i) => s + d * (i % 2 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === digits[12];
};

const variant = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  duel: z.string(),
  formula: z.enum(['Standaard', 'Premium']),
  price: z.number().positive(),
  sku: z.string(),
  // Barcode of this exact box (with wine). The CMS saves an empty field as "".
  gtin13: z.preprocess(
    (v) => (v === '' ? undefined : v),
    z
      .string()
      .regex(/^\d{13}$/)
      .refine(isGtin13, 'invalid GTIN-13 check digit')
      .optional(),
  ),
  // WooCommerce product ID: checkout, live price and stock. The CMS saves an empty field as null.
  wooId: z.preprocess((v) => (v === null ? undefined : v), z.number().int().positive().optional()),
  // Shopify variant ID: checkout, live price and stock when PUBLIC_COMMERCE = "shopify". Empty field = null in the CMS.
  shopifyVariantId: z.preprocess((v) => (v === null ? undefined : v), z.number().int().positive().optional()),
  // Links the option to one of the product's `descriptions`.
  group: z.string(),
  available: z.boolean().default(true),
  // Not on sale yet: shown as a visible "Binnenkort verkrijgbaar" tile instead of the collapsed sold-out line.
  comingSoon: z.boolean().default(false),
  // Promotion in WooCommerce: filled in at build time (src/lib/content.ts), never in the CMS.
  regularPrice: z.number().positive().optional(),
  saleEnd: z.string().optional(),
});

const products = defineCollection({
  // Frontmatter = product data and copy; the markdown body is not used (texts live in `descriptions`).
  loader: glob({ pattern: '*.md', base: './src/content/products' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      h1: z.string(),
      // One or two sentences right under the H1 that introduce the duel.
      intro: z.string().optional(),
      seoTitle,
      seoDescription,
      duel: z.string().describe('Short summary of the duels on product cards'),
      // One line under the option list: what is for sale right now.
      stockNote: z.string().optional(),
      // Small label on the card and the product page, e.g. "Zolang de voorraad strekt".
      badge: z.string().optional(),
      // Leftover stock: shown apart from the two main boxes, never on the home page as a card.
      clearance: z.boolean().default(false),
      cardTagline: z.string(),
      // Italic line on the colour card (wit of rood), e.g. "Italiaanse of Spaanse wijn: proef jij het verschil?".
      choiceLine: z.string().optional(),
      definition: z.string().describe('Two-sentence definition block for AI citability'),
      variants: z.array(variant).min(1),
      descriptions: z
        .array(
          z.object({
            group: z.string(),
            heading: z.string(),
            // One or two sentences under the duel heading in the option list.
            lead: z.string().optional(),
            text: z.string(),
          }),
        )
        .min(1)
        .describe('First entry is shown until the visitor picks an option'),
      category: reference('categories'),
      playersMin: z.number().int(),
      playersMax: z.number().int(),
      images: z
        .array(
          z.object({
            src: image(),
            alt: z.string().min(5, 'alt text is required'),
            // The option group (variant `group`) whose box is in the photo; empty for a general photo.
            // See productImages() in src/lib/content.ts. The CMS saves an empty field as "".
            group: z.preprocess((v) => (v === '' || v === null ? undefined : v), z.string().optional()),
          }),
        )
        .min(1),
      usps: z.array(z.string()),
      highlights: z.array(z.object({ title: z.string(), text: z.string() })).default([]),
      boxContents: z.array(z.string()),
      faq: z.array(faqItem),
      /** Blog article that compares the two wines in this box, if one exists. */
      comparisonPost: reference('blog').optional(),
      relatedPosts: z.array(reference('blog')).max(4).default([]),
      order: z.number().int().default(0),
      draft: z.boolean().default(false),
    }),
});

const categories = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/categories' }),
  schema: z.object({
    name: z.string(),
    h1: z.string(),
    seoTitle,
    seoDescription,
    order: z.number().int().default(0),
  }),
});

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      seoTitle,
      description: seoDescription,
      excerpt: z.string(),
      pubDate: z.coerce.date(),
      updatedDate: z.coerce.date().optional(),
      author: reference('authors'),
      heroImage: image(),
      heroAlt: z.string().min(5, 'alt text is required'),
      pillar: z
        .enum([
          'wijnproeverij-thuis',
          'wijn-leren-proeven',
          'druiven-en-stijlen',
          'wijn-en-eten',
          'wijn-cadeau',
          'zakelijk',
        ])
        .optional(),
      relatedProduct: reference('products').optional(),
      listicle: z.boolean().default(false),
      related: z.array(reference('blog')).max(4).default([]),
      proefkaart: z
        .object({
          titel: z.string().default(''),
          links: z.string().default(''),
          rechts: z.string().default(''),
          rijen: z
            .array(
              z.object({
                kenmerk: z.string(),
                icoon: z.enum(['druif', 'oog', 'neus', 'mond', 'blad', 'bord']),
                links: z.string(),
                rechts: z.string(),
              }),
            )
            .default([]),
        })
        .optional(),
      draft: z.boolean().default(false),
    }),
});

const pages = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    seoTitle,
    description: seoDescription,
    updatedDate: z.coerce.date().optional(),
    noindex: z.boolean().default(false),
  }),
});

const authors = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/authors' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      role: z.string(),
      bio: z.string(),
      image: image().optional(),
      sameAs: z.array(z.url()).default([]),
    }),
});

const reviews = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/reviews' }),
  schema: z.object({
    author: z.string(),
    rating: z.number().int().min(1).max(5),
    title: z.string().optional(),
    body: z.string(),
    product: reference('products').optional(),
    date: z.coerce.date().optional(),
    // Heading on /reviews/ under which the review is shown.
    theme: z.enum(['spel', 'avond', 'service']).default('spel'),
    order: z.number().int().default(0),
  }),
});

const stores = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/stores' }),
  schema: z.object({
    name: z.string(),
    street: z.string(),
    postalCode: z.string(),
    city: z.string(),
    country: z.enum(['BE', 'NL']).default('BE'),
    url: z.url().optional(),
  }),
});

const faq = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/faq' }),
  schema: z.object({
    question: z.string(),
    answer: z.string(),
    group: z.enum(['kiezen', 'spel', 'bestellen', 'zakelijk']),
    order: z.number().int().default(0),
  }),
});

export const collections = { products, categories, blog, pages, authors, reviews, stores, faq };
