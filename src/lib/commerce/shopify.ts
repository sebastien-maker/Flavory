// Price, stock and checkout through the Shopify Storefront API (live from 1 Dec 2026).
// Active when PUBLIC_COMMERCE = "shopify" (netlify.toml). The store domain
// and the public Storefront access token (Headless channel) come from Netlify environment variables; the public
// token is meant for browsers, the private one never leaves Shopify.
// In this mode the build puts each variant's shopifyVariantId in the wooId slot (src/lib/content.ts), so the
// cart, the forms and the live refreshes carry Shopify variant IDs without a second code path.
import type { CartLine } from './cart';
import type { WooStock } from './woo';

export const SHOPIFY_DOMAIN = (import.meta.env.PUBLIC_SHOPIFY_STORE_DOMAIN ?? '')
  .replace(/^https?:\/\//, '')
  .replace(/\/$/, '');
const TOKEN = import.meta.env.PUBLIC_SHOPIFY_STOREFRONT_TOKEN ?? '';
const API_VERSION = '2026-10';

export const shopifyReady = Boolean(SHOPIFY_DOMAIN && TOKEN);

const gid = (id: number) => `gid://shopify/ProductVariant/${id}`;
const numericId = (id: string) => Number(id.split('/').pop());

// Visitor and visit tokens of Shopify analytics (./shopify-analytics.ts). The two cookies exist only after
// analytics consent. Sent along with every request, Shopify knows the cart and the checkout belong to that visit.
export const VISITOR_COOKIE = '_shopify_y';
export const VISIT_COOKIE = '_shopify_s';

export function readCookie(name: string): string {
  if (typeof document === 'undefined') return '';
  return document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]+)`))?.[1] ?? '';
}

function tokenHeaders(): Record<string, string> {
  const visitor = readCookie(VISITOR_COOKIE);
  const visit = readCookie(VISIT_COOKIE);
  return { ...(visitor && { 'X-Shopify-UniqueToken': visitor }), ...(visit && { 'X-Shopify-VisitToken': visit }) };
}

export async function storefront<T>(
  query: string,
  variables: Record<string, unknown>,
  signal?: AbortSignal,
  version = API_VERSION,
): Promise<T> {
  const res = await fetch(`https://${SHOPIFY_DOMAIN}/api/${version}/graphql.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Shopify-Storefront-Access-Token': TOKEN, ...tokenHeaders() },
    body: JSON.stringify({ query, variables }),
    signal: signal ?? null,
  });
  if (!res.ok) throw new Error(`Shopify HTTP ${res.status}`);
  const json = (await res.json()) as { data?: T; errors?: { message: string }[] };
  if (!json.data) throw new Error(json.errors?.map((e) => e.message).join('; ') ?? 'Shopify: no data');
  return json.data;
}

interface VariantNode {
  id: string;
  availableForSale: boolean;
  price: { amount: string };
  compareAtPrice: { amount: string } | null;
}

const STOCK_QUERY = `query Stock($ids: [ID!]!) @inContext(country: BE) {
  nodes(ids: $ids) { ... on ProductVariant { id availableForSale price { amount } compareAtPrice { amount } } }
}`;

// Price and stock per Shopify variant ID, in the same shape as WooCommerce. Unknown IDs are left out.
export async function fetchShopifyStock(ids: number[], signal?: AbortSignal): Promise<Map<number, WooStock>> {
  const result = new Map<number, WooStock>();
  if (!shopifyReady || ids.length === 0) return result;
  const data = await storefront<{ nodes: (VariantNode | null)[] }>(STOCK_QUERY, { ids: ids.map(gid) }, signal);
  for (const node of data.nodes) {
    if (!node?.price) continue;
    const price = Number(node.price.amount);
    const regular = Number(node.compareAtPrice?.amount);
    if (!Number.isFinite(price)) continue;
    result.set(numericId(node.id), {
      price,
      regularPrice: regular > price ? regular : undefined,
      buyable: node.availableForSale,
    });
  }
  return result;
}

const QUANTITY_QUERY = `query Quantity($ids: [ID!]!) @inContext(country: BE) {
  nodes(ids: $ids) { ... on ProductVariant { id quantityAvailable } }
}`;

// Boxes left per Shopify variant ID. A separate request from the prices, because it needs the Storefront
// permission "unauthenticated_read_product_inventory": without it Shopify answers null and the map stays empty,
// so the page shows no count and the prices are never affected.
export async function fetchShopifyQuantities(ids: number[]): Promise<Map<number, number>> {
  const result = new Map<number, number>();
  if (!shopifyReady || ids.length === 0) return result;
  try {
    const data = await storefront<{ nodes: ({ id: string; quantityAvailable: number | null } | null)[] }>(
      QUANTITY_QUERY,
      { ids: ids.map(gid) },
    );
    for (const node of data.nodes) {
      if (node && typeof node.quantityAvailable === 'number') result.set(numericId(node.id), node.quantityAvailable);
    }
  } catch {
    // Offline, blocked or no permission: no count.
  }
  return result;
}

const CART_MUTATION = `mutation Cart($input: CartInput!) {
  cartCreate(input: $input) { cart { id checkoutUrl } userErrors { message } }
}`;

// Cart ID per checkout link made on this page, so the link the visitor follows can be checked on a later visit.
const cartIds = new Map<string, string>();
export const shopifyCartIdFor = (checkoutUrl: string) => cartIds.get(checkoutUrl);

// A Shopify cart with these lines; returns its checkout page, or null when Shopify refuses it.
export async function createShopifyCheckout(lines: CartLine[]): Promise<string | null> {
  if (!shopifyReady || lines.length === 0 || lines.some((l) => !l.wooId)) return null;
  const input = {
    lines: lines.map((l) => ({ merchandiseId: gid(l.wooId as number), quantity: l.quantity })),
    buyerIdentity: { countryCode: 'BE' },
  };
  const data = await storefront<{
    cartCreate: { cart: { id: string; checkoutUrl: string } | null; userErrors: { message: string }[] };
  }>(CART_MUTATION, { input });
  const created = data.cartCreate.cart;
  if (!created) {
    console.warn('[shopify] cart refused:', data.cartCreate.userErrors.map((e) => e.message).join('; '));
    return null;
  }
  cartIds.set(created.checkoutUrl, created.id);
  return created.checkoutUrl;
}

const CART_QUERY = `query CartExists($id: ID!) { cart(id: $id) { id } }`;

// Shopify deletes a cart once its checkout is paid, so a cart that no longer exists was usually bought.
// Returns null when Shopify cannot be asked (offline, blocked), so the caller changes nothing.
export async function shopifyCartExists(id: string): Promise<boolean | null> {
  if (!shopifyReady) return null;
  try {
    const data = await storefront<{ cart: { id: string } | null }>(CART_QUERY, { id });
    return data.cart !== null;
  } catch {
    return null;
  }
}
