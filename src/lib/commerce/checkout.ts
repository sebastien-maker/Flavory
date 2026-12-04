// Checkout provider, set with PUBLIC_CHECKOUT_PROVIDER (netlify.toml).
// Without a provider the cart shows a "coming soon" notice instead of sending the visitor on.
import { cart, type CartLine } from './cart';
import { createShopifyCheckout, shopifyCartExists, shopifyCartIdFor } from './shopify';
import { WOO_URL } from './woo';

export type CheckoutProvider = 'none' | 'woocommerce' | 'shopify';

export const checkoutProvider: CheckoutProvider =
  (import.meta.env.PUBLIC_CHECKOUT_PROVIDER as CheckoutProvider | undefined) ?? 'none';

// The WooCommerce checkout page. The link goes straight there: from version 1.5.0 the "Flavory cart bridge"
// plugin (integrations/wordpress/flavory-cart-bridge.php) fills the WooCommerce cart from
// ?flavory_cart=<id>:<qty>,… and shows the checkout in the same request. Older versions of the plugin fill the
// cart and redirect to the checkout, so this link works with both; the direct way saves one full WordPress load.
const WOO_CHECKOUT_PATH = '/shop/afrekenen/';

// Returns null when a line cannot be bought online (no WooCommerce ID).
export function createCheckoutUrl(lines: CartLine[]): string | null {
  if (lines.length === 0 || checkoutProvider !== 'woocommerce' || !WOO_URL) return null;
  if (lines.some((l) => !l.wooId)) return null;
  const items = lines.map((l) => `${l.wooId}:${l.quantity}`).join(',');
  return `${WOO_URL}${WOO_CHECKOUT_PATH}?flavory_cart=${encodeURIComponent(items)}`;
}

// The checkout page for these lines, or null when they cannot be bought online. Shopify needs a cart first
// (one Storefront API call), so this is async for every provider.
export async function startCheckout(lines: CartLine[]): Promise<string | null> {
  if (checkoutProvider === 'shopify') return createShopifyCheckout(lines).catch(() => null);
  return createCheckoutUrl(lines);
}

// The Shopify checkout ends on Shopify's own thank-you page, so this site never learns that the cart was paid.
// Without this, a buyer who comes back still sees the bought box in the cart and checks out again
// (seen in PostHog and in Shopify's abandoned checkouts, 1-4 Dec 2026). The cart the visitor leaves with is
// noted here; on a later page view, a cart that Shopify has deleted means it was paid, and its boxes go.
const PENDING_KEY = 'flavory-checkout-v1';
// Shopify also deletes carts that sit unused for about 10 days. A buyer who returns after that still gets an
// empty cart, which beats a paid box waiting to be bought twice; after a month the note is simply dropped.
const PENDING_MAX_AGE = 30 * 24 * 60 * 60 * 1000;

interface PendingCheckout {
  cartId: string;
  at: number;
  lines: { wooId: number; quantity: number }[];
}

export function rememberCheckout(url: string, lines: CartLine[]) {
  if (checkoutProvider !== 'shopify') return;
  const cartId = shopifyCartIdFor(url);
  if (!cartId) return;
  const pending: PendingCheckout = {
    cartId,
    at: Date.now(),
    lines: lines.flatMap((l) => (l.wooId ? [{ wooId: l.wooId, quantity: l.quantity }] : [])),
  };
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify(pending));
  } catch {
    // Storage blocked: the cart simply stays as it is.
  }
}

/** Removes the boxes of a paid Shopify checkout from the cart. Resolves true when it did. */
export async function clearCartIfOrdered(): Promise<boolean> {
  if (checkoutProvider !== 'shopify') return false;
  let pending: PendingCheckout | null = null;
  try {
    pending = JSON.parse(localStorage.getItem(PENDING_KEY) ?? 'null') as PendingCheckout | null;
  } catch {
    return false;
  }
  if (!pending?.cartId) return false;
  const forget = () => localStorage.removeItem(PENDING_KEY);
  if (Date.now() - pending.at > PENDING_MAX_AGE) {
    forget();
    return false;
  }
  const exists = await shopifyCartExists(pending.cartId);
  // Still open (not paid yet, Shopify may send a reminder) or unknown (offline): ask again on the next page.
  if (exists !== false) return false;
  forget();
  cart.removeBought(pending.lines);
  return true;
}
