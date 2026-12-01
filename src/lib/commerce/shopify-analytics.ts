// Shopify analytics for the headless storefront: page views, product views and add-to-cart go to Shopify, so its
// reports and Live View count the visitors and sessions of flavory.wine and not only the checkout
// (Sébastien, 1 Dec 2026). Active when PUBLIC_COMMERCE = "shopify" and PUBLIC_SHOPIFY_SHOP_ID is set (netlify.toml).
//
// Shopify's own client for this is sendShopifyAnalytics in @shopify/hydrogen-react. That package brings React
// components, GraphQL tooling and a 3D viewer along for some 150 lines, so the same events are built here, after
// version 2026.4.6 of the package (analytics.ts and the two analytics-schema files). When Shopify changes the
// format, compare with that source.
//
// Nothing is asked, stored or sent before analytics consent (ConsentBanner.astro). After consent:
// 1. Shopify issues a visitor token and a visit token (Storefront API, consentManagement). They live in the
//    first-party cookies _shopify_y (a year) and _shopify_s (30 minutes after the last page), the names Shopify
//    reads itself. When Shopify does not answer, the site makes tokens of the same form, so the visit still counts.
// 2. Each page sends a page view; a product page also a product view; each added box an add-to-cart.
// 3. Every Storefront API request carries the tokens (./shopify.ts), so the cart and checkout join the same visit.
// Withdrawn consent removes both cookies.
import { readCookie, shopifyReady, storefront, VISIT_COOKIE, VISITOR_COOKIE } from './shopify';
import { COMMERCE } from './stock';

type Consent = NonNullable<Window['flavoryConsent']>;
interface Tokens {
  visitor: string;
  visit: string;
}
export interface ShopifyProduct {
  productGid: string;
  variantGid: string;
  name: string;
  variantName: string;
  brand: string;
  category: string;
  sku: string;
  price: number;
}

const SHOP_ID = Number(import.meta.env.PUBLIC_SHOPIFY_SHOP_ID);
const ENDPOINT = 'https://monorail-edge.shopifysvc.com/unstable/produce_batch';
const PAGE_VIEW_SCHEMA = 'trekkie_storefront_page_view/1.4';
const TRACKING_SCHEMA = 'custom_storefront_customer_tracking/1.2';
// Shopify's app ID of the Headless sales channel, and the package version the format was taken from.
const HEADLESS_APP_ID = '12875497473';
const FORMAT_VERSION = '2026.4.6';
const YEAR = 365 * 24 * 60 * 60;
const VISIT = 30 * 60;

const enabled = COMMERCE === 'shopify' && shopifyReady && SHOP_ID > 0;
// Lighthouse and other audits are not visitors (Shopify's client skips them too).
const isAudit = () => /Chrome-Lighthouse/.test(navigator.userAgent);
export const numericId = (gid: string) => Number(gid.split('/').pop());
const variantGid = (id: number) => `gid://shopify/ProductVariant/${id}`;

function setCookie(name: string, value: string, maxAge: number) {
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${name}=${value}; Max-Age=${maxAge}; Path=/; SameSite=Lax${secure}`;
}

// Shopify's event ID: the time in hex, then random hex in a fixed pattern.
const eventId = () =>
  `${(Date.now() >>> 0).toString(16).padStart(8, '0')}-${crypto.randomUUID().slice(9).toUpperCase()}`;

const TOKEN_QUERY = `query Tokens($consent: VisitorConsent!) {
  consentManagement { cookies(visitorConsent: $consent) { shopifyUnique shopifyVisit } }
}`;
// Without consent Shopify answers with this empty token; it never happens here, but it must not be stored.
const EMPTY_TOKEN = /^0{8}-/;

let tokenRequest: Promise<Tokens> | undefined;

// The tokens of this visit. A returning visitor keeps the visitor token; a new visit starts after 30 quiet minutes.
function tokens(consent: Consent): Promise<Tokens> {
  return (tokenRequest ??= (async () => {
    let visitor = readCookie(VISITOR_COOKIE);
    let visit = readCookie(VISIT_COOKIE);
    if (!visitor || !visit) {
      try {
        // "unstable" is the only API version with consentManagement; Shopify's own client uses it as well.
        const data = await storefront<{
          consentManagement: { cookies: { shopifyUnique: string | null; shopifyVisit: string | null } };
        }>(
          TOKEN_QUERY,
          {
            consent: {
              analytics: true,
              marketing: consent.marketing,
              preferences: false,
              saleOfData: consent.marketing,
            },
          },
          undefined,
          'unstable',
        );
        const issued = data.consentManagement.cookies;
        if (issued.shopifyUnique && !EMPTY_TOKEN.test(issued.shopifyUnique)) visitor = issued.shopifyUnique;
        if (issued.shopifyVisit && !EMPTY_TOKEN.test(issued.shopifyVisit)) visit = issued.shopifyVisit;
      } catch {
        // Shopify did not answer: tokens of our own below.
      }
      visitor ||= crypto.randomUUID();
      visit ||= crypto.randomUUID();
    }
    setCookie(VISITOR_COOKIE, visitor, YEAR);
    setCookie(VISIT_COOKIE, visit, VISIT);
    return { visitor, visit };
  })());
}

function forget() {
  tokenRequest = undefined;
  if (readCookie(VISITOR_COOKIE)) setCookie(VISITOR_COOKIE, '', 0);
  if (readCookie(VISIT_COOKIE)) setCookie(VISIT_COOKIE, '', 0);
}

const VARIANT_QUERY = `query Variant($id: ID!) {
  node(id: $id) { ... on ProductVariant { sku title price { amount } product { id title vendor productType } } }
}`;

const products = new Map<number, Promise<ShopifyProduct | null>>();

// Name, SKU and IDs of a variant as Shopify knows them, so its reports show the same product as its orders.
// Converge gets the same data (../analytics.ts); the answer is kept, so both share one request.
export function shopifyProduct(variantId: number): Promise<ShopifyProduct | null> {
  let found = products.get(variantId);
  if (!found) {
    found = storefront<{
      node: {
        sku: string | null;
        title: string;
        price: { amount: string };
        product: { id: string; title: string; vendor: string; productType: string };
      } | null;
    }>(VARIANT_QUERY, { id: variantGid(variantId) })
      .then(({ node }) =>
        node?.product
          ? {
              productGid: node.product.id,
              variantGid: variantGid(variantId),
              name: node.product.title,
              variantName: node.title,
              brand: node.product.vendor,
              category: node.product.productType,
              sku: node.sku ?? '',
              price: Number(node.price.amount),
            }
          : null,
      )
      .catch(() => null);
    products.set(variantId, found);
  }
  return found;
}

// Empty values are left out, as Shopify's client does.
function filled(fields: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => Boolean(value)));
}

const productLine = (p: ShopifyProduct, quantity: number) =>
  JSON.stringify({
    product_gid: p.productGid,
    name: p.name,
    variant: p.variantName,
    brand: p.brand,
    price: p.price,
    quantity,
    ...filled({
      variant_gid: p.variantGid,
      category: p.category,
      sku: p.sku,
      product_id: numericId(p.productGid),
      variant_id: numericId(p.variantGid),
    }),
  });

function trackingEvent(name: string, t: Tokens, consent: Consent, extra: Record<string, unknown> = {}) {
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  return {
    schema_id: TRACKING_SCHEMA,
    payload: {
      source: 'headless',
      asset_version_id: FORMAT_VERSION,
      hydrogenSubchannelId: '0',
      is_persistent_cookie: true,
      deprecated_visit_token: t.visit,
      unique_token: t.visitor,
      event_time: Date.now(),
      event_id: eventId(),
      event_source_url: location.href,
      referrer: document.referrer,
      user_agent: navigator.userAgent,
      navigation_type: navigation?.type ?? 'unknown',
      navigation_api: navigation ? 'PerformanceNavigationTiming' : 'unknown',
      shop_id: SHOP_ID,
      currency: 'EUR',
      ccpa_enforced: !consent.marketing,
      gdpr_enforced: !consent.marketing,
      gdpr_enforced_as_string: String(!consent.marketing),
      analytics_allowed: true,
      marketing_allowed: consent.marketing,
      sale_of_data_allowed: consent.marketing,
      event_name: name,
      ...filled(extra),
    },
    metadata: { event_created_at_ms: Date.now() },
  };
}

function pageViewEvent(t: Tokens, pageType: string, viewed: ShopifyProduct | null) {
  return {
    schema_id: PAGE_VIEW_SCHEMA,
    payload: {
      appClientId: HEADLESS_APP_ID,
      // A page on a developer's machine is not a visit.
      isMerchantRequest: location.hostname === 'localhost',
      hydrogenSubchannelId: '0',
      isPersistentCookie: true,
      uniqToken: t.visitor,
      visitToken: t.visit,
      microSessionId: eventId(),
      microSessionCount: 1,
      url: location.href,
      path: location.pathname,
      search: location.search,
      referrer: document.referrer,
      title: document.title,
      shopId: SHOP_ID,
      currency: 'EUR',
      contentLanguage: 'nl',
      pageType,
      ...(viewed && { resourceType: 'product', resourceId: numericId(viewed.productGid) }),
    },
    metadata: { event_created_at_ms: Date.now() },
  };
}

function send(events: unknown[]) {
  // text/plain keeps it a simple request (no preflight); keepalive lets it finish while the page is left.
  void fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'text/plain' },
    body: JSON.stringify({ events, metadata: { event_sent_at_ms: Date.now() } }),
    keepalive: true,
  }).catch(() => undefined);
}

const canonical = () => document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href ?? location.href;

async function pageView(consent: Consent) {
  // On a product page: the option that is selected on load (the hidden field of the order form).
  const variantId = Number(document.querySelector<HTMLInputElement>('form[data-variant-form] [name="woo_id"]')?.value);
  const [t, viewed] = await Promise.all([tokens(consent), variantId ? shopifyProduct(variantId) : null]);
  const pageType = viewed ? 'product' : location.pathname === '/' ? 'index' : 'page';
  const events = [
    pageViewEvent(t, pageType, viewed),
    trackingEvent('page_rendered', t, consent, { canonical_url: canonical() }),
  ];
  if (viewed) {
    events.push(
      trackingEvent('product_page_rendered', t, consent, {
        canonical_url: canonical(),
        products: [productLine(viewed, 1)],
        total_value: viewed.price,
      }),
    );
  }
  send(events);
}

/** Reports the page view once analytics consent is there: now, or as soon as the visitor gives it. */
export function initShopifyAnalytics(): void {
  if (!enabled || isAudit()) return;
  let sent = false;
  const update = (consent: Window['flavoryConsent']) => {
    if (!consent?.analytics) {
      forget();
      return;
    }
    if (sent) return;
    sent = true;
    const run = () => void pageView(consent);
    // After the first paint work, but soon enough to count a short visit.
    if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 2000 });
    else setTimeout(run, 1);
  };
  update(window.flavoryConsent);
  document.addEventListener('flavory:consent', (e) => update((e as CustomEvent<Window['flavoryConsent']>).detail));
}

/** A box went into the cart. `variantId` is the Shopify variant ID (the wooId slot of a cart line). */
export function shopifyAddToCart(variantId: number | undefined, quantity: number): void {
  const consent = window.flavoryConsent;
  if (!enabled || !variantId || !consent?.analytics || isAudit()) return;
  void Promise.all([tokens(consent), shopifyProduct(variantId)]).then(([t, added]) => {
    if (!added) return;
    send([
      trackingEvent('product_added_to_cart', t, consent, {
        products: [productLine(added, quantity)],
        total_value: added.price * quantity,
      }),
    ]);
  });
}
