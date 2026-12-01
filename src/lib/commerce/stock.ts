// Live price and stock in the browser, from whichever shop backs this build (PUBLIC_COMMERCE).
// WooCommerce goes through the same-origin proxy /woo-api; Shopify's Storefront API allows browsers itself.
// A failed request gives an empty map, so the page keeps its build-time values.
import { fetchShopifyStock, SHOPIFY_DOMAIN } from './shopify';
import { parseStoreProducts, storeProductsPath, WOO_API_PROXY, WOO_URL, type WooStock } from './woo';

export const COMMERCE: 'woocommerce' | 'shopify' =
  import.meta.env.PUBLIC_COMMERCE === 'shopify' ? 'shopify' : 'woocommerce';

/** The host the checkout lives on, for an early preconnect. */
export const CHECKOUT_ORIGIN = COMMERCE === 'shopify' ? (SHOPIFY_DOMAIN && `https://${SHOPIFY_DOMAIN}`) : WOO_URL;

export async function fetchLiveStock(ids: number[]): Promise<Map<number, WooStock>> {
  if (ids.length === 0) return new Map();
  try {
    if (COMMERCE === 'shopify') return await fetchShopifyStock(ids);
    const res = await fetch(`${WOO_API_PROXY}${storeProductsPath(ids)}`);
    return parseStoreProducts(res.ok ? await res.json() : []);
  } catch {
    return new Map();
  }
}
