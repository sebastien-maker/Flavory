/// <reference types="astro/client" />

interface ImportMetaEnv {
  /** "true" on deploy previews and branch deploys: every page gets noindex. */
  readonly PUBLIC_NOINDEX?: string;
  /** "none" (default), "woocommerce" or "shopify" (Shopify test, branch preview/shopify). */
  readonly PUBLIC_CHECKOUT_PROVIDER?: string;
  /** Source of price and stock: "woocommerce" (default) or "shopify". */
  readonly PUBLIC_COMMERCE?: string;
  /** Shopify store domain, e.g. flavory-wine.myshopify.com (Netlify environment variable). */
  readonly PUBLIC_SHOPIFY_STORE_DOMAIN?: string;
  /** Public Storefront API access token of the Headless channel (Netlify environment variable). */
  readonly PUBLIC_SHOPIFY_STOREFRONT_TOKEN?: string;
  /** Numeric ID of the Shopify shop (netlify.toml); with it, visits are reported to Shopify analytics. */
  readonly PUBLIC_SHOPIFY_SHOP_ID?: string;
  /** WooCommerce shop URL (checkout, price and stock). */
  readonly PUBLIC_WOO_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface Window {
  dataLayer?: Record<string, unknown>[];
  /** Consent choice, set by ConsentBanner.astro. */
  flavoryConsent?: { analytics: boolean; marketing: boolean };
  /** Events waiting for PostHog to load (only after consent). */
  flavoryAnalyticsQueue?: [string, Record<string, unknown>][];
  /** Converge pixel, loaded by ConsentBanner.astro after marketing consent. Calls wait in a queue until it is there. */
  cvg?: (call: Record<string, unknown>) => void;
  /** Microsoft Clarity, loaded by ConsentBanner.astro after marketing consent. */
  clarity?: ((...args: unknown[]) => void) & { q?: unknown[][] };
  posthog?: {
    __loaded?: boolean;
    capture(event: string, properties?: Record<string, unknown>): void;
    get_distinct_id(): string;
    get_session_id?(): string;
  };
}
