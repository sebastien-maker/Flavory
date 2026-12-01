// Product analytics (PostHog, EU cloud), loaded by ConsentBanner.astro only after analytics consent.
// Events fired before PostHog has loaded wait in a small queue, but only when consent was given;
// without consent they are dropped, never stored.

import { readCookie, VISITOR_COOKIE } from './commerce/shopify';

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

// Converge (marketing attribution, loaded by ConsentBanner.astro after marketing consent) runs on two domains:
// its pixel on this site and its pixel in the Shopify checkout. Without a link between the two the checkout looks
// like a new visitor who came from flavory.wine, and the order is booked as a referral instead of under the ad or
// mail that brought the visitor (Sébastien, 1 Dec 2026). Two links, both from Converge's docs:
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
  if (!token || linkedCarts.has(token) || !window.flavoryConsent?.marketing || !window.cvg) return;
  linkedCarts.add(token);
  // The same alias names as Converge's pixel in the checkout uses. Shopify's visitor token is a second chance:
  // it exists after analytics consent (commerce/shopify-analytics.ts) and travels to the checkout as well.
  const visitor = readCookie(VISITOR_COOKIE);
  // A name of our own: Converge's "Started Checkout" comes from the checkout itself and must not count twice.
  window.cvg({
    method: 'track',
    eventName: 'Prepared Checkout',
    properties: {},
    aliases: [`urn:shopify:cart_token:${token}`, ...(visitor ? [`urn:shopify:shopify_y:${visitor}`] : [])],
  });
}
