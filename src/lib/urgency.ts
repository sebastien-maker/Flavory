// The urgency lines of the gift season (Sébastien, 17 Dec 2026), in one small script for every page
// (AnnouncementBar.astro loads it). Everything here is true or it does not show:
// - the time left until the real last order day for Christmas (SITE.giftDeadlineAt), never a timer that restarts;
// - the real number of boxes left from Shopify, only from SITE.lowStockAt down.
import { fetchShopifyQuantities } from './commerce/shopify';
import { COMMERCE } from './commerce/stock';
import { SITE } from './site';

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function timeLeft(ms: number): string {
  const minutes = Math.floor(ms / 60_000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days > 0) return `nog ${count(days, 'dag', 'dagen')} en ${hours} uur`;
  if (hours > 0) return `nog ${hours} uur en ${minutes % 60} min`;
  return `nog ${count(Math.max(minutes, 1), 'minuut', 'minuten')}`;
}

function giftDeadline() {
  const at = Date.parse(SITE.giftDeadlineAt);
  if (SITE.giftSeason !== 'kerst' || !SITE.giftDeadline || Number.isNaN(at)) return;

  // The cart carries the line too, made here so no page carries its HTML (like the trust block in the cart).
  const checkout = document.querySelector('[data-cart-checkout]');
  if (checkout && at > Date.now()) {
    const line = document.createElement('p');
    line.className = 'gift-deadline mt-3';
    line.dataset.giftDeadline = SITE.giftDeadlineAt;
    line.dataset.strong = '';
    line.textContent = `Op tijd voor kerst: bestel voor ${SITE.giftDeadline}`;
    checkout.before(line);
  }

  const elements = [...document.querySelectorAll<HTMLElement>('[data-gift-deadline]')];
  if (elements.length === 0) return;
  const update = () => {
    const left = at - Date.now();
    for (const el of elements) {
      if (!(left > 0)) {
        // Past the deadline: no promise left on the page. In the announcement bar the whole line goes.
        (el.closest('li') ?? el).hidden = true;
        continue;
      }
      // In the announcement bar the time follows the date on the same line; under a button it is a bold line of
      // its own whose space the CSS keeps free (.gift-deadline), so nothing moves when it appears.
      const strong = el.dataset.strong !== undefined;
      let slot = el.querySelector<HTMLElement>('[data-gift-left]');
      if (!slot) {
        slot = document.createElement(strong ? 'strong' : 'span');
        slot.dataset.giftLeft = '';
        el.append(' ', slot);
      }
      const text = strong ? `${timeLeft(left)} om te bestellen` : `· ${timeLeft(left)}`;
      if (slot.textContent !== text) slot.textContent = text;
    }
  };
  update();
  setInterval(update, 30_000);
}

function lowStockText(left: number): string {
  if (left === 1) return 'Laatste box';
  if (left <= 5) return `Bijna uitverkocht: nog ${left} boxen`;
  return `Nog ${left} op voorraad`;
}

function lowStock() {
  const spans = [...document.querySelectorAll<HTMLElement>('[data-low-stock]')];
  const ids = [...new Set(spans.map((el) => Number(el.dataset.lowStock)).filter(Boolean))];
  if (COMMERCE !== 'shopify' || ids.length === 0) return;
  void fetchShopifyQuantities(ids).then((left) => {
    for (const el of spans) {
      const n = left.get(Number(el.dataset.lowStock));
      if (n === undefined || n < 1 || n > SITE.lowStockAt) continue;
      el.textContent = lowStockText(n);
      el.hidden = false;
    }
  });
}

giftDeadline();
lowStock();
