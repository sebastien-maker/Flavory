// Product analytics (PostHog, EU cloud), loaded by ConsentBanner.astro only after analytics consent.
// Events fired before PostHog has loaded wait in a small queue, but only when consent was given;
// without consent they are dropped, never stored.

import { readCookie, shopifyReady, VISITOR_COOKIE } from './commerce/shopify';
import { numericId, shopifyProduct, type ShopifyProduct } from './commerce/shopify-analytics';
import { COMMERCE } from './commerce/stock';

type Properties = Record<string, unknown>;

export function track(event: string, properties: Properties = {}): void {
  const posthog = window.posthog;
  if (posthog?.__loaded) {
    posthog.capture(event, properties);
  } else if (window.flavoryConsent?.analytics) {
    (window.flavoryAnalyticsQueue ??= []).push([event, properties]);
  }
}

// Anonymous PostHog IDs, handed to the WooCommerce checkout so the purchase joins the same journey.
export function analyticsIds(): { distinctId: string; sessionId: string | undefined } | null {
  const posthog = window.posthog;
  if (!posthog?.__loaded) return null;
  return { distinctId: posthog.get_distinct_id(), sessionId: posthog.get_session_id?.() };
}

// Converge (marketing attribution), loaded by ConsentBanner.astro after marketing consent. A call made before the
// pixel is set up waits here; ConsentBanner says when it is ("flavory:converge"), so the choice of the visitor
// always reaches Converge before the first event. Without consent the pixel never comes and nothing is sent.
type ConvergeCall = Record<string, unknown>;
const waiting: ConvergeCall[] = [];

function converge(call: ConvergeCall): void {
  if (!window.cvg) waiting.push(call);
  else if (window.flavoryConsent?.marketing) window.cvg(call);
}
if (typeof document !== 'undefined') {
  document.addEventListener('flavory:converge', () => {
    for (const call of waiting.splice(0)) window.cvg?.(call);
  });
}

// The shop events Converge asks from a headless Shopify store, next to the page view it tracks itself
// (docs.runconverge.com/sources/website-integrations/shopify, "Track the remaining Converge Spec"). Converge passes
// them on to Meta, Klaviyo and the other destinations. Products carry Shopify's own IDs and names, so they match
// the order that Shopify's server reports and the product catalogue.
const shopEvents = COMMERCE === 'shopify' && shopifyReady;

const convergeItem = (p: ShopifyProduct, price = p.price) => ({
  product_id: String(numericId(p.productGid)),
  variant_id: String(numericId(p.variantGid)),
  sku: p.sku,
  name: p.name,
  variant_name: p.variantName,
  price,
  currency: 'EUR',
  vendor: p.brand,
});

/** A product page was opened, with this option selected. */
export function convergeViewedProduct(variantId: number | undefined): void {
  if (!shopEvents || !variantId) return;
  void shopifyProduct(variantId).then((p) => {
    if (!p) return;
    const image = document.querySelector<HTMLMetaElement>('meta[property="og:image"]')?.content;
    converge({
      method: 'track',
      eventName: 'Viewed Product',
      properties: { ...convergeItem(p), url: location.origin + location.pathname, ...(image && { image_url: image }) },
    });
  });
}

/** A page that lists boxes was opened: the shop or a category. */
export function convergeViewedCollection(id: string, name: string, variantIds: number[]): void {
  if (!shopEvents || variantIds.length === 0) return;
  void Promise.all([...new Set(variantIds)].map(shopifyProduct)).then((found) => {
    const items = found.filter((p) => p !== null).map((p) => convergeItem(p));
    if (items.length > 0)
      converge({ method: 'track', eventName: 'Viewed Collection', properties: { id, name, items } });
  });
}

/** A box went into the cart. The price is the line total, as Converge's own Shopify integration sends it. */
export function convergeAddedToCart(variantId: number | undefined, quantity: number): void {
  if (!shopEvents || !variantId) return;
  void shopifyProduct(variantId).then((p) => {
    if (!p) return;
    converge({
      method: 'track',
      eventName: 'Added To Cart',
      properties: { ...convergeItem(p, Math.round(p.price * quantity * 100) / 100), quantity },
    });
  });
}

// Converge runs on two domains: its pixel on this site and its pixel in the Shopify checkout. Without a link
// between the two the checkout looks like a new visitor who came from flavory.wine, and the order is booked as a
// referral instead of under the ad or mail that brought the visitor (Sébastien, 1 Dec 2026). Two links, both from
// Converge's docs:
// 1. Cross-domain tracking: the visitor and session IDs travel in the address of the checkout.
// 2. Alias: the Shopify cart token is tied to this visitor, so the order that Shopify's server reports finds the
//    visit even when the checkout pixel is blocked.

/** Converge's visitor and session IDs as address parameters for the checkout; empty without marketing consent. */
export function convergeIds(): Record<string, string> {
  if (!window.flavoryConsent?.marketing) return {};
  const uid = readCookie('__cvg_uid');
  const sid = readCookie('__cvg_sid');
  return { ...(uid && { __cvg_uid: uid }), ...(sid && { __cvg_sid: sid }) };
}

const linkedCarts = new Set<string>();

/** Ties the Shopify cart behind this checkout address to the visitor in Converge, once per cart. */
export function convergeLinkCart(checkoutUrl: string): void {
  const token = /\/cart\/c\/([^/?]+)/.exec(checkoutUrl)?.[1];
  if (!token || linkedCarts.has(token)) return;
  linkedCarts.add(token);
  // The same alias names as Converge's pixel in the checkout uses. Shopify's visitor token is a second chance:
  // it exists after analytics consent (commerce/shopify-analytics.ts) and travels to the checkout as well.
  const visitor = readCookie(VISITOR_COOKIE);
  // A name of our own: Converge's "Started Checkout" comes from the checkout itself and must not count twice.
  converge({
    method: 'track',
    eventName: 'Prepared Checkout',
    properties: {},
    aliases: [`urn:shopify:cart_token:${token}`, ...(visitor ? [`urn:shopify:shopify_y:${visitor}`] : [])],
  });
}
