import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { WOO_URL, parseStoreProducts, storeProductsPath, type WooStock } from './commerce/woo';
import { fetchShopifyStock, shopifyReady } from './commerce/shopify';
import { COMMERCE } from './commerce/stock';

export type Product = CollectionEntry<'products'>;
export type Post = CollectionEntry<'blog'>;
export type Category = CollectionEntry<'categories'>;

export const productPath = (id: string) => `/shop/${id}/`;
export const categoryPath = (id: string) => `/shop/${id}/`;
export const postPath = (id: string) => `/blog/${id}/`;

export type Variant = Product['data']['variants'][number];

// Options that can be bought; sold-out options are not shown at all.
export const availableVariants = (product: Product): Variant[] => product.data.variants.filter((v) => v.available);
export const isAvailable = (product: Product) => availableVariants(product).length > 0;
// The duel you can buy now: the main duel while it has stock, otherwise the other one (leftover stock).
export const saleDuel = (product: Product) =>
  (product.data.variants.find((v) => v.available && v.duel === product.data.duel) ??
    product.data.variants.find((v) => v.available))?.duel ?? product.data.duel;
// The italic line on a card: the CMS line for the main duel, a plain question for the duel that took its place.
export const duelLine = (product: Product, line: string | undefined) =>
  saleDuel(product) === product.data.duel ? line : `${saleDuel(product)}: proef jij het verschil?`;

/**
 * Product photos in the CMS order, except the first one: when it shows the box of an option group that cannot
 * be bought (`group` on the photo), the first photo of a group that can be bought becomes the main photo and
 * the rest keeps its order. Availability comes from the build (CMS and WooCommerce), so the CMS order returns
 * by itself once that box is back. Example: the red box page while Merlot of Cabernet Sauvignon is sold out.
 */
export function productImages(product: Product) {
  const { images } = product.data;
  const buyable = new Set(availableVariants(product).map((v) => v.group));
  const first = images[0];
  if (!first?.group || buyable.has(first.group)) return images;
  const cover = images.findIndex((img) => img.group && buyable.has(img.group));
  return cover < 1 ? images : [images[cover]!, ...images.filter((_, i) => i !== cover)];
}

// Name of one option for the cart, the schema and the feed: with the duel when the box has more than one.
export const variantName = (product: Product, v: Variant) =>
  new Set(product.data.variants.map((x) => x.duel)).size > 1
    ? `${product.data.name}: ${v.duel} (${v.formula})`
    : `${product.data.name} (${v.formula})`;
// Placeholder SKUs ("TMP-…") stay out of structured data and the Merchant Center feed until Shopify has the real one.
export const realSku = (sku: string) => (/^TMP-/i.test(sku) ? undefined : sku);

// The two main boxes versus leftover stock (Italië of Spanje), which is listed apart.
export const mainProducts = (products: Product[]) => products.filter((p) => !p.data.clearance);
export const clearanceProducts = (products: Product[]) => products.filter((p) => p.data.clearance && isAvailable(p));

// The first choice on the home page, /shop/ and the gift pages is the colour. Per colour the card leads
// to the main box (the first non-clearance box in the manual order from the CMS), also when it is sold
// out: that page then points to the leftover stock (Italië of Spanje).
const COLOURS = [
  { label: 'Wit', category: 'witte-wijn' },
  { label: 'Rood', category: 'rode-wijn' },
] as const;
export function colourChoices(products: Product[]) {
  return COLOURS.flatMap(({ label, category }) => {
    const boxes = products.filter((p) => p.data.category.id === category).sort((a, b) => a.data.order - b.data.order);
    const product = boxes.find((p) => !p.data.clearance) ?? boxes[0];
    return product ? [{ label, product }] : [];
  });
}

export const fromPrice = (product: Product) =>
  Math.min(...(isAvailable(product) ? availableVariants(product) : product.data.variants).map((v) => v.price));

// Price and stock from WooCommerce, fetched once per build. Without a shop URL, or when the shop
// cannot be reached, the prices in the CMS stay (the page then refreshes them in the browser).
let wooStock: Promise<Map<number, WooStock>> | undefined;
// On the Shopify test (PUBLIC_COMMERCE = "shopify") the same happens with Shopify variant IDs.
function loadWooStock(ids: number[]): Promise<Map<number, WooStock>> {
  const shopify = COMMERCE === 'shopify';
  // Shopify without its domain or token would publish a site where nobody can check out: stop the build
  // instead, so Netlify keeps the last good deploy online.
  if (shopify && !shopifyReady) {
    throw new Error('PUBLIC_COMMERCE is "shopify" but PUBLIC_SHOPIFY_STORE_DOMAIN or PUBLIC_SHOPIFY_STOREFRONT_TOKEN is missing');
  }
  if ((shopify ? !shopifyReady : !WOO_URL) || ids.length === 0) return Promise.resolve(new Map());
  const source = shopify ? 'shopify' : 'woocommerce';
  wooStock ??= (async () => {
    const url = `${WOO_URL}/wp-json/wc/store/v1${storeProductsPath(ids)}`;
    // Three tries: a single slow response would otherwise publish the CMS prices site-wide.
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const signal = AbortSignal.timeout(15_000);
        let stock: Map<number, WooStock>;
        if (shopify) stock = await fetchShopifyStock(ids, signal);
        else {
          const res = await fetch(url, { signal });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          stock = parseStoreProducts(await res.json());
        }
        if (stock.size > 0) return stock;
        throw new Error('no products in response');
      } catch (error: unknown) {
        console.warn(`[${source}] try ${attempt}/3 failed: ${String(error)}`);
        if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
      }
    }
    console.warn(`[${source}] prices not loaded, using the prices from the CMS`);
    return new Map<number, WooStock>();
  })();
  return wooStock;
}

const swapped = new WeakSet<object>();

// In-stock products first, then by manual order.
export async function getProducts(): Promise<Product[]> {
  const all = await getCollection('products', ({ data }) => !data.draft);
  // Shopify test: the Shopify variant ID takes the place of the WooCommerce ID everywhere (cart, checkout,
  // live refresh). A variant without one cannot be bought there. Once per variant object.
  if (COMMERCE === 'shopify') {
    for (const v of all.flatMap((p) => p.data.variants)) {
      if (swapped.has(v)) continue;
      swapped.add(v);
      v.wooId = v.shopifyVariantId;
    }
  }
  const ids = all.flatMap((p) => p.data.variants.flatMap((v) => (v.wooId ? [v.wooId] : [])));
  const stock = await loadWooStock(ids);
  for (const product of all) {
    for (const v of product.data.variants) {
      const live = v.wooId ? stock.get(v.wooId) : undefined;
      // WooCommerce answered but does not list this product (not published yet): nobody can check it out.
      if (!live && v.wooId && stock.size > 0) v.available = false;
      if (!live) continue;
      v.price = live.price;
      v.regularPrice = live.regularPrice;
      v.saleEnd = live.saleEnd;
      v.available = v.available && live.buyable;
    }
  }
  return all.sort((a, b) => Number(!isAvailable(a)) - Number(!isAvailable(b)) || a.data.order - b.data.order);
}

export async function getPosts(): Promise<Post[]> {
  const all = await getCollection('blog', ({ data }) => !data.draft);
  return all.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

// Only categories with at least one visible product get a page (no empty, thin pages).
export async function getCategories(): Promise<Category[]> {
  const products = await getProducts();
  const all = await getCollection('categories', (c) => products.some((p) => p.data.category.id === c.id));
  return all.sort((a, b) => a.data.order - b.data.order);
}

export async function getReviews() {
  const all = await getCollection('reviews');
  return all.sort((a, b) => a.data.order - b.data.order);
}

export async function getFaq(group?: CollectionEntry<'faq'>['data']['group']) {
  const all = await getCollection('faq', (e) => !group || e.data.group === group);
  return all.sort((a, b) => a.data.order - b.data.order);
}

/**
 * Related posts: explicit `related` first, then posts from the same pillar, newest first.
 */
export async function getRelatedPosts(post: Post, limit = 3): Promise<Post[]> {
  const posts = await getPosts();
  const explicit = post.data.related.map((r) => posts.find((p) => p.id === r.id)).filter((p): p is Post => !!p);
  const samePillar = posts.filter(
    (p) => p.id !== post.id && p.data.pillar && p.data.pillar === post.data.pillar && !explicit.includes(p),
  );
  return [...explicit, ...samePillar].slice(0, limit);
}

export async function resolvePosts(refs: { id: string }[]): Promise<Post[]> {
  const entries = await Promise.all(refs.map((r) => getEntry('blog', r.id)));
  return entries.filter((e): e is Post => !!e && !e.data.draft);
}

export const PILLAR_LABELS: Record<NonNullable<Post['data']['pillar']>, string> = {
  'wijnproeverij-thuis': 'Wijnproeverij thuis',
  'wijn-leren-proeven': 'Wijn leren proeven',
  'druiven-en-stijlen': 'Druiven en stijlen',
  'wijn-en-eten': 'Wijn en eten',
  'wijn-cadeau': 'Wijn als cadeau',
  zakelijk: 'Zakelijk',
};

/** Rough word count for reading time. */
export function readingMinutes(markdown: string | undefined): number {
  const words = (markdown ?? '')
    .replace(/<[^>]+>|[#*_>\-[\]()!]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}
