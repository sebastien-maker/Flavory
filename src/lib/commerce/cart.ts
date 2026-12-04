// Client-side cart state (localStorage). Framework-free to keep JS small (rule 8).
// Checkout is delegated to a provider (src/lib/commerce/checkout.ts).
import { COMMERCE } from './stock';
import type { WooStock } from './woo';

export interface CartLine {
  handle: string;
  name: string;
  price: number;
  /** Only during a promotion: the price before the discount, shown struck through. */
  regularPrice?: number | undefined;
  image: string;
  url: string;
  quantity: number;
  /** ID used at checkout: the WooCommerce product ID, or the Shopify variant ID when PUBLIC_COMMERCE = "shopify". */
  wooId?: number | undefined;
}

const KEY = 'flavory-cart-v1';
const EVENT = 'flavory:cart';
export const MAX_QTY = 20;

// Carts saved before the switch to Shopify (1 Dec 2026) hold WooCommerce IDs, which Shopify refuses at checkout.
// They get the Shopify variant ID of the same box (see shopifyVariantId in src/content/products). Can go in 2027.
const WOO_TO_SHOPIFY: Record<number, number> = {
  15718: 56144050651475,
  2842: 56144050684243,
  13647: 56144050717011,
  19757: 56144051241299,
  7361: 56144051274067,
};

function read(): CartLine[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    const lines = Array.isArray(parsed) ? (parsed as CartLine[]) : [];
    if (COMMERCE === 'shopify') {
      for (const line of lines) if (line.wooId && WOO_TO_SHOPIFY[line.wooId]) line.wooId = WOO_TO_SHOPIFY[line.wooId];
    }
    return lines;
  } catch {
    return [];
  }
}

function write(lines: CartLine[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    // Storage full or blocked: the cart still works for this page view.
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: lines }));
}

export const cart = {
  lines: read,
  count: () => read().reduce((n, l) => n + l.quantity, 0),
  subtotal: () => read().reduce((sum, l) => sum + l.price * l.quantity, 0),
  add(line: Omit<CartLine, 'quantity'>, quantity = 1) {
    const lines = read();
    const existing = lines.find((l) => l.handle === line.handle);
    if (existing) {
      existing.quantity = Math.min(MAX_QTY, existing.quantity + quantity);
      // The product page shows the live price; a line added earlier takes it over.
      existing.price = line.price;
      existing.regularPrice = line.regularPrice;
    } else lines.push({ ...line, quantity: Math.min(MAX_QTY, quantity) });
    write(lines);
  },
  /**
   * A line keeps the price of the moment it was added. After a price change in WooCommerce a returning
   * visitor would see the old price here and another one at checkout, so lines take over the live price.
   * Lines without a live price (no WooCommerce ID, or missing from the response) stay as they are.
   */
  reprice(stock: Map<number, WooStock>) {
    const lines = read();
    let changed = false;
    for (const line of lines) {
      const live = line.wooId ? stock.get(line.wooId) : undefined;
      if (!live || (line.price === live.price && line.regularPrice === live.regularPrice)) continue;
      line.price = live.price;
      line.regularPrice = live.regularPrice;
      changed = true;
    }
    if (changed) write(lines);
  },
  setQuantity(handle: string, quantity: number) {
    const lines = read()
      .map((l) => (l.handle === handle ? { ...l, quantity: Math.min(MAX_QTY, quantity) } : l))
      .filter((l) => l.quantity > 0);
    write(lines);
  },
  clear: () => write([]),
  /** Takes bought boxes out of the cart. Boxes added after the checkout stay. */
  removeBought(bought: { wooId: number; quantity: number }[]) {
    const lines = read()
      .map((l) => {
        const sold = bought.find((b) => b.wooId === l.wooId)?.quantity ?? 0;
        return { ...l, quantity: Math.max(0, l.quantity - sold) };
      })
      .filter((l) => l.quantity > 0);
    write(lines);
  },
  subscribe(fn: (lines: CartLine[]) => void) {
    const handler = () => fn(read());
    window.addEventListener(EVENT, handler);
    // Keep multiple tabs in sync.
    window.addEventListener('storage', (e) => e.key === KEY && handler());
    return () => window.removeEventListener(EVENT, handler);
  },
};
