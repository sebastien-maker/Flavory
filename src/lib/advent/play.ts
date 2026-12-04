// The advent calendar in the browser (page src/pages/advent/index.astro). The function netlify/functions/advent.mts
// keeps the clock, the answers, the ranking and the draw; this script only shows them. On the device it keeps one
// random player ID in localStorage (no cookie): that is how the calendar knows you tomorrow. Nothing else.
import { track } from '@/lib/analytics';
import { ADVENT, PLAYER_ID, doorDate, formatTime, prizeDate, weekOf } from '@/lib/advent/calendar';
import { checkName, suggestName } from '@/lib/advent/names';

const API = '/.netlify/functions/advent';
const STORAGE = 'flavory-advent';
const LIVE = ['flavory.wine', 'www.flavory.wine'].includes(location.hostname);

/** `at`: when the answer arrived at the server (epoch ms). */
type DoorResult = { ok: boolean; ms: number; late: boolean; at?: number };
type Me = {
  today: number;
  open: boolean;
  id: string;
  name: string | null;
  joined: boolean;
  doors: Record<string, DoorResult>;
  wins: { week: number; code: string | null }[];
};
type Row = { id: string; name: string; ms: number; team: boolean; right?: number };
type Board = {
  today: number;
  open: boolean;
  door: number;
  /** The moment the server read the results this ranking is made of (epoch ms). */
  at?: number;
  day: { played: number; right: number; list: Row[] };
  total: { players: number; list: Row[] };
  winners: { week: number; name: string | null }[];
  champion: string | null;
};
type QuestionReply = {
  status: 'ok';
  door: number;
  question: string;
  options: string[];
  elapsedMs: number;
  late: boolean;
};
type DoneReply = {
  status: 'done';
  door: number;
  ok: boolean;
  ms: number;
  late: boolean;
  at: number;
  /** On a first answer: the name the player now has on the ranking (the proposed one, if they had none). */
  name?: string | null;
  choice: number;
  right: number;
  question: string;
  options: string[];
  explanation: string;
};

/** A random ID of 26 characters (a to z, 2 to 7), made once on this device. */
function newPlayerId(): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz234567';
  return Array.from(crypto.getRandomValues(new Uint8Array(26)), (b) => alphabet[b & 31]).join('');
}

function loadPlayer(): string {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE) ?? 'null') as { player?: unknown } | null;
    if (typeof saved?.player === 'string' && PLAYER_ID.test(saved.player)) return saved.player;
  } catch {
    // No storage (private window, blocked): a player for this visit only.
  }
  const player = newPlayerId();
  try {
    localStorage.setItem(STORAGE, JSON.stringify({ player }));
  } catch {
    // Idem.
  }
  return player;
}

/** 1ste, 2de, 3de, 8ste, 20ste, 21ste: the Dutch way. */
const ordinal = (n: number) => `${n}${n === 1 || n === 8 || (n >= 20 && [0, 1, 8].includes(n % 10)) ? 'ste' : 'de'}`;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initAdvent(root: HTMLElement) {
  const $ = <T extends Element = HTMLElement>(selector: string) => root.querySelector<T>(selector);
  const first = Number(root.dataset.first) || ADVENT.firstDoor;
  const last = Number(root.dataset.last) || ADVENT.lastDoor;
  const countdown = Number(root.dataset.countdown) || ADVENT.countdownMs;

  // Outside flavory.wine (deploy previews, local) a test day can be chosen: ?dag=10.
  const params = new URLSearchParams(location.search);
  const simParam = Number(params.get('dag'));
  const sim = !LIVE && simParam >= first && simParam <= last ? simParam : undefined;

  const player = loadPlayer();
  let me: Me | null = null;
  let board: Board | null = null;
  let busy = false;
  let suggestion = suggestName();
  /** The player tapped "Andere naam?": the name field shows. */
  let editName = false;
  let lastGame: DoneReply | null = null;
  let story: Promise<Blob | null> | null = null;
  let rankText = '';

  // ---- Talking to the function ----------------------------------------------------------------------------

  async function get<T>(query: Record<string, string>): Promise<T | null> {
    const q = new URLSearchParams(query);
    if (sim) q.set('dag', String(sim));
    try {
      const res = await fetch(`${API}?${q}`, { headers: { accept: 'application/json' } });
      return res.ok ? ((await res.json()) as T) : null;
    } catch {
      return null;
    }
  }

  async function post<T>(body: Record<string, unknown>, tries = 1): Promise<{ status: number; data: T | null }> {
    for (let i = 0; i < tries; i++) {
      try {
        const res = await fetch(API, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ...body, player, ...(sim ? { sim } : {}) }),
        });
        const data = (await res.json().catch(() => null)) as T | null;
        return { status: res.status, data };
      } catch {
        if (i < tries - 1) await sleep(600);
      }
    }
    return { status: 0, data: null };
  }

  // ---- Small helpers for the page -------------------------------------------------------------------------

  function setText(selector: string, text: string) {
    const el = $(selector);
    if (el) el.textContent = text;
  }

  function showStep(name: string) {
    for (const step of root.querySelectorAll<HTMLElement>('[data-step]')) step.hidden = step.dataset.step !== name;
    const stage = $('[data-stage]');
    if (stage) stage.dataset.current = name;
  }

  function scrollToStage() {
    const stage = $('[data-stage]');
    if (stage && stage.getBoundingClientRect().top < 0) {
      stage.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }
  }

  function waitMessage(text: string) {
    setText('[data-wait-text]', text);
    showStep('wait');
  }

  const launchLabel = () =>
    new Intl.DateTimeFormat('nl-BE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(
      new Date(`${ADVENT.launch}T12:00:00Z`),
    );

  // ---- The calendar board ---------------------------------------------------------------------------------

  const closedNote = () =>
    me && me.today > last
      ? 'De kalender is gesloten. Bedankt om mee te spelen!'
      : `Het eerste deurtje gaat open op ${launchLabel()}. Tot dan!`;

  function renderLead() {
    if (!me) return;
    const today = me.today;
    const played = me.doors[today];
    let missed = false;
    for (let d = first; me.open && d < Math.min(today, last + 1); d++) if (!me.doors[d]) missed = true;
    const catchUp = missed ? ' Een dag gemist? Open dat deurtje alsnog: het telt voor de totale ranglijst.' : '';
    if (!me.open) {
      setText('[data-lead]', 'Elke dag één deurtje, met een wijnvraag uit het Flavory-spel.');
      setText('[data-door-note]', closedNote());
    } else if (played) {
      setText(
        '[data-lead]',
        today < last ? `Kom morgen terug voor deurtje ${today + 1}.` : 'Proficiat, je haalde het einde!',
      );
      setText(
        '[data-door-note]',
        `Deurtje ${today}: ${played.ok ? `juist, in ${formatTime(played.ms)}` : 'fout'}.${catchUp}`,
      );
    } else {
      setText('[data-lead]', `Tik op deurtje ${today} en antwoord zo snel mogelijk juist.`);
      setText('[data-door-note]', `Eén kans per deurtje. De klok start zodra de vraag verschijnt.${catchUp}`);
    }
  }

  /** Behind a door: a question mark, or your result once you played it. */
  function fillHole(el: HTMLElement, result: DoorResult | undefined) {
    const part = (className: string, text: string) => {
      const span = document.createElement('span');
      span.className = className;
      span.textContent = text;
      return span;
    };
    if (!result) el.replaceChildren(part('advent-hole-q', '?'));
    else if (result.ok)
      el.replaceChildren(part('advent-hole-mark', '✓'), part('advent-hole-time', formatTime(result.ms)));
    else el.replaceChildren(part('advent-hole-mark', '✗'));
  }

  function renderGrid() {
    if (!me) return;
    for (const cell of root.querySelectorAll<HTMLButtonElement>('[data-cell]')) {
      const door = Number(cell.dataset.cell);
      const result = me.doors[door];
      const shut = !result && (!me.open || door > me.today);
      cell.classList.remove('is-tearing', 'is-shake');
      cell.classList.toggle('is-open', Boolean(result));
      cell.classList.toggle('is-today', me.open && door === me.today);
      cell.dataset.ok = result ? String(result.ok) : '';
      cell.setAttribute('aria-disabled', String(shut));
      const state = cell.querySelector<HTMLElement>('[data-cell-state]');
      if (state) fillHole(state, result);
      let label = door === me.today ? 'vandaag' : 'inhalen';
      if (result) label = result.ok ? `juist in ${formatTime(result.ms)}` : 'fout';
      else if (shut) label = 'nog dicht';
      cell.setAttribute('aria-label', `Deurtje ${door}: ${label}`);
    }
  }

  /** A door that is still shut rattles, and the note says when it opens. */
  function rattle(cell: HTMLElement, door: number) {
    cell.classList.remove('is-shake');
    void cell.offsetWidth;
    cell.classList.add('is-shake');
    setTimeout(() => cell.classList.remove('is-shake'), 500);
    if (me) setText('[data-door-note]', me.open ? `Deurtje ${door} gaat pas open op ${door} december.` : closedNote());
  }

  /** On a small screen today's door can sit below the fold: bring it into view. */
  function revealToday() {
    if (!me?.open || me.doors[me.today]) return;
    const cell = $(`[data-cell="${me.today}"]`);
    if (cell && cell.getBoundingClientRect().bottom > innerHeight - 8) {
      cell.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
    }
  }

  function renderWins() {
    const box = $('[data-win]');
    const list = $('[data-win-list]');
    if (!box || !list || !me) return;
    box.hidden = !me.wins.length;
    list.replaceChildren(
      ...me.wins.map((win) => {
        const p = document.createElement('div');
        p.className = 'mt-2';
        if (win.code) {
          p.innerHTML =
            `<p>Je won de box van week ${win.week}. Kies een box in de shop en vul bij het afrekenen deze code in:</p>` +
            '<p><span class="advent-code"></span></p>';
          const code = p.querySelector('.advent-code');
          if (code) code.textContent = win.code;
        } else {
          p.textContent = `Je won de box van week ${win.week}. We mailen je binnen drie werkdagen je persoonlijke code.`;
        }
        return p;
      }),
    );
  }

  // ---- The ranking ----------------------------------------------------------------------------------------

  function row(r: Row, pos: number | null, total: boolean) {
    const li = document.createElement('li');
    const you = Boolean(me && r.id === me.id);
    if (you) li.classList.add('is-you');
    const p = document.createElement('span');
    p.className = 'advent-pos';
    p.textContent = pos ? String(pos) : '·';
    const who = document.createElement('span');
    who.className = 'advent-who';
    who.textContent = r.name;
    if (r.team) who.insertAdjacentHTML('beforeend', '<span class="advent-badge">Team Flavory</span>');
    if (you) who.insertAdjacentHTML('beforeend', '<span class="advent-badge is-you">jij</span>');
    const time = document.createElement('span');
    time.className = 'advent-time';
    time.textContent = total ? `${r.right} juist · ${formatTime(r.ms)}` : formatTime(r.ms);
    li.append(p, who, time);
    return li;
  }

  function fill(list: HTMLElement | null, rows: Row[], total: boolean, empty: string) {
    if (!list) return;
    if (!rows.length) {
      const li = document.createElement('li');
      li.className = 'advent-empty';
      li.textContent = empty;
      list.replaceChildren(li);
      return;
    }
    let pos = 0;
    list.replaceChildren(...rows.map((r) => row(r, r.team ? null : ++pos, total)));
  }

  /**
   * The board as fetched, plus this player's own fresh result when the board was made before that result arrived
   * (Netlify keeps a ranking a few seconds). A ranking holds the first ADVENT.listSize names; `dayOut` and
   * `totalOut` say this player falls beyond them, so the page does not show a made-up place.
   */
  function withOwn(): { day: Row[]; played: number; dayOut: boolean; total: Row[]; totalOut: boolean } {
    if (!board || !me) return { day: [], played: 0, dayOut: false, total: [], totalOut: false };
    const size = ADVENT.listSize;
    const day = [...board.day.list];
    let played = board.day.played;
    let dayOut = false;
    const own = me.doors[board.door];
    if (own && !own.late && !day.some((r) => r.id === me?.id)) {
      const counted = own.at !== undefined && board.at !== undefined && own.at <= board.at;
      if (!counted) played += 1;
      const lastRow = board.day.list[size - 1];
      dayOut = Boolean(lastRow && own.ms > lastRow.ms);
      if (own.ok && me.name && !dayOut) {
        day.push({ id: me.id, name: me.name, ms: own.ms, team: false });
        day.sort((a, b) => a.ms - b.ms);
      }
    }
    const total = [...board.total.list];
    let totalOut = false;
    const results = Object.values(me.doors).filter((r) => r.ok);
    if (me.name && results.length) {
      const mine: Row = {
        id: me.id,
        name: me.name,
        right: results.length,
        ms: results.reduce((sum, r) => sum + r.ms, 0),
        team: false,
      };
      const order = (a: Row, b: Row) => (b.right ?? 0) - (a.right ?? 0) || a.ms - b.ms;
      const at = total.findIndex((r) => r.id === me?.id);
      if (at >= 0) total.splice(at, 1);
      const lastRow = board.total.list[size - 1];
      totalOut = at < 0 && Boolean(lastRow && order(mine, lastRow) > 0);
      if (!totalOut) {
        total.push(mine);
        total.sort(order);
      }
    }
    return { day, played, dayOut, total, totalOut };
  }

  function renderBoard() {
    if (!board) {
      setText('[data-day-count]', 'De ranglijst is even niet beschikbaar.');
      return;
    }
    const { day, played, dayOut, total, totalOut } = withOwn();
    const right = day.filter((r) => !r.team).length;
    setText(
      '[data-day-count]',
      board.today >= first && board.today <= last
        ? `Deurtje ${board.door}: ${played} ${played === 1 ? 'speler' : 'spelers'}, ${right} op de lijst.`
        : '',
    );
    fill($('[data-list-day]'), day, false, 'Nog niemand vandaag. Wees de eerste!');
    fill($('[data-list-total]'), total, true, 'Nog niemand op de totale ranglijst.');

    const winners = $('[data-winners]');
    const list = $('[data-winner-list]');
    if (winners && list) {
      winners.hidden = !board.winners.length;
      list.replaceChildren(
        ...board.winners.map((w) => {
          const li = document.createElement('li');
          li.textContent = `Week ${w.week}: ${w.name ?? 'een speler'}`;
          return li;
        }),
      );
    }
    const champion = $('[data-champion]');
    if (champion) {
      champion.hidden = !board.champion;
      champion.textContent = board.champion ? `De eindwinnaar: ${board.champion}. Proficiat!` : '';
    }

    // Where this player stands after the game just played.
    if (lastGame && me) {
      const g = lastGame;
      const spelers = `${played} ${played === 1 ? 'speler' : 'spelers'}`;
      if (g.late) {
        const at = total.findIndex((r) => r.id === me?.id);
        if (totalOut) rankText = `Je staat buiten de top ${ADVENT.listSize} van de totale ranglijst.`;
        else rankText = at >= 0 && me.name ? `Je staat ${ordinal(at + 1)} op de totale ranglijst.` : '';
      } else if (!g.ok) {
        rankText = 'Fout antwoord: vandaag geen plaats op de ranglijst. Morgen een nieuwe kans!';
      } else if (dayOut) {
        rankText = `Je staat buiten de top ${ADVENT.listSize}, van ${spelers} vandaag.`;
      } else {
        const faster = day.filter((r) => !r.team && r.id !== me?.id && r.ms < g.ms).length;
        rankText = `Je staat ${ordinal(faster + 1)} van ${spelers} vandaag.`;
      }
      setText('[data-rank]', rankText);
      // The story picture again, now with the rank on it.
      if (g.ok) story = storyImage(g);
    }
  }

  async function loadBoard() {
    if (!me) return;
    const door = Math.min(Math.max(me.today, first), last);
    board = await get<Board>({ a: 'board', door: String(door) });
    renderBoard();
  }

  // ---- Playing a door -------------------------------------------------------------------------------------

  let clockFrame = 0;
  function startClock(elapsedMs: number) {
    const clock = $('[data-clock]');
    const startedAt = performance.now() - elapsedMs;
    let shown = '';
    const tick = () => {
      const text = formatTime(performance.now() - startedAt);
      if (clock && text !== shown) clock.textContent = shown = text;
      clockFrame = requestAnimationFrame(tick);
    };
    tick();
  }
  const stopClock = () => cancelAnimationFrame(clockFrame);

  function optionButton(text: string, i: number) {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'advent-option';
    button.dataset.index = String(i);
    const letter = document.createElement('span');
    letter.className = 'advent-option-letter';
    letter.setAttribute('aria-hidden', 'true');
    letter.textContent = 'ABC'[i] ?? '';
    const label = document.createElement('span');
    label.textContent = text;
    button.append(letter, label);
    li.append(button);
    return { li, button };
  }

  async function play(door: number) {
    if (busy || !me) return;
    busy = true;
    hideAfter();
    const played = Boolean(me.doors[door]);
    try {
      if (played) {
        // Already played: show the answer again, without a countdown.
        scrollToStage();
        const { data } = await post<DoneReply | QuestionReply>({ action: 'question', door });
        if (data?.status === 'done') showResult(data, false);
        return;
      }
      // Wake the function now, so the question is not slowed down by a cold start after the countdown.
      void post({ action: 'warm' });
      // Tear the door open where it is, then the countdown.
      showStep('door');
      const cell = $(`[data-cell="${door}"]`);
      if (cell) {
        cell.classList.remove('is-shake');
        cell.classList.add('is-tearing');
        if ('vibrate' in navigator) navigator.vibrate(15);
      }
      if (!reducedMotion()) await sleep(900);
      cell?.classList.replace('is-tearing', 'is-open');

      scrollToStage();
      showStep('count');
      const count = $('[data-count]');
      const step = countdown / 3;
      for (const n of [3, 2, 1]) {
        if (count) {
          count.textContent = String(n);
          count.classList.remove('is-tick');
          void count.offsetWidth;
          count.classList.add('is-tick');
        }
        await sleep(step);
      }

      const { status, data } = await post<DoneReply | QuestionReply>({ action: 'question', door }, 3);
      if (data?.status === 'done') return showResult(data, false);
      if (data?.status !== 'ok') {
        waitMessage(
          status === 403
            ? 'Dit deurtje is nog dicht.'
            : 'Er liep iets mis met de verbinding. Laad de pagina opnieuw: je kans blijft bewaard.',
        );
        return;
      }
      showQuestion(data);
    } finally {
      busy = false;
    }
  }

  function showQuestion(q: QuestionReply) {
    setText('[data-q-label]', q.late ? `Deurtje ${q.door} · inhaaldeurtje` : `Deurtje ${q.door}`);
    setText('[data-q-text]', q.question);
    const list = $('[data-options]');
    const buttons: HTMLButtonElement[] = [];
    list?.replaceChildren(
      ...q.options.map((text, i) => {
        const { li, button } = optionButton(text, i);
        buttons.push(button);
        button.addEventListener('click', () => void answer(q, i, buttons), { once: true });
        return li;
      }),
    );
    showStep('question');
    startClock(q.elapsedMs);
    $('[data-q-text]')?.focus({ preventScroll: true });
  }

  async function answer(q: QuestionReply, choice: number, buttons: HTMLButtonElement[]) {
    stopClock();
    for (const b of buttons) b.disabled = true;
    const picked = buttons[choice];
    if (picked) picked.dataset.state = 'picked';
    // The proposed name goes along: whoever has no name yet is on the ranking at once, and can change it after.
    const { data } = await post<DoneReply>({ action: 'answer', door: q.door, choice, name: suggestion }, 3);
    if (data?.status !== 'done') {
      waitMessage('Je antwoord kwam niet aan. Laad de pagina opnieuw: we tonen je dan wat we ontvingen.');
      return;
    }
    showResult(data, true);
  }

  function showResult(r: DoneReply, fresh: boolean) {
    if (!me) return;
    lastGame = r;
    me.doors[r.door] = { ok: r.ok, ms: r.ms, late: r.late, at: r.at };
    if (r.name && !me.name) me.name = r.name;
    const mark = $('[data-mark]');
    if (mark) {
      mark.className = `advent-mark ${r.ok ? 'is-right' : 'is-wrong'}`;
      mark.textContent = r.ok ? '✓' : '✗';
    }
    setText('[data-verdict-title]', r.ok ? 'Juist!' : 'Helaas, fout');
    setText('[data-verdict-time]', r.ok ? formatTime(r.ms) : `Juist was: ${r.options[r.right] ?? ''}`);
    const late = $('[data-late]');
    if (late) late.hidden = !r.late;
    setText('[data-recap-q]', r.question);
    $('[data-recap-options]')?.replaceChildren(
      ...r.options.map((text, i) => {
        const { li, button } = optionButton(text, i);
        button.disabled = true;
        button.dataset.state = i === r.right ? 'correct' : i === r.choice ? 'wrong' : 'dim';
        return li;
      }),
    );
    setText('[data-explain]', r.explanation);
    showStep('result');
    $('[data-verdict]')?.focus({ preventScroll: true });
    if (fresh) track('advent_played', { door: r.door, ok: r.ok, late: r.late });

    story = r.ok ? storyImage(r) : null;
    renderGrid();
    renderLead();
    renderPanel();
    rankText = '';
    setText('[data-rank]', '');
    const after = $('[data-after]');
    if (after) after.hidden = false;
    const storyButton = $('[data-story]');
    if (storyButton) storyButton.hidden = !r.ok;
    setText('[data-story-status]', '');
    renderInvite(r);
    void loadBoard();
  }

  // ---- Bringing friends, and a daily reminder ---------------------------------------------------------------

  /** The calendar's address with a label, so the analytics show which way a player came in. */
  const tagged = (source: string, medium: string) =>
    `https://flavory.wine/advent/?utm_source=${source}&utm_medium=${medium}&utm_campaign=advent`;

  /** The WhatsApp challenge with the player's own result, and the reminder from tomorrow on, gone after the last door. */
  function renderInvite(r: DoneReply) {
    const challenge = $<HTMLAnchorElement>('[data-challenge]');
    if (challenge) {
      const text = r.ok
        ? `Ik had deurtje ${r.door} van de Flavory-adventskalender juist in ${formatTime(r.ms)}. Kan jij sneller? ${tagged('whatsapp', 'share')}`
        : `Elke dag een wijnvraag in de Flavory-adventskalender. Weet jij het wel? ${tagged('whatsapp', 'share')}`;
      challenge.href = `https://wa.me/?text=${encodeURIComponent(text)}`;
    }
    const next = (me?.today ?? 0) + 1;
    const remind = $('[data-remind]');
    if (remind) remind.hidden = next > ADVENT.lastDoor;
    const google = $<HTMLAnchorElement>('[data-remind-kind="google"]');
    if (google && next <= ADVENT.lastDoor) {
      const day = doorDate(Math.max(next, ADVENT.firstDoor)).replace(/-/g, '');
      const url = new URL('https://calendar.google.com/calendar/render');
      url.searchParams.set('action', 'TEMPLATE');
      url.searchParams.set('text', 'Flavory-adventskalender: een nieuw deurtje');
      url.searchParams.set('details', `Elke dag een wijnvraag. Hoe snel ben jij? ${tagged('agenda', 'herinnering')}`);
      url.searchParams.set('dates', `${day}T080000/${day}T080500`);
      url.searchParams.set('ctz', 'Europe/Brussels');
      url.searchParams.set('recur', 'RRULE:FREQ=DAILY;UNTIL=20261224T230000Z');
      google.href = url.href;
    }
  }

  function hideAfter() {
    for (const selector of ['[data-panel]', '[data-after]']) {
      const el = $(selector);
      if (el) el.hidden = true;
    }
  }

  // ---- On the ranking, and joining the draw ---------------------------------------------------------------

  function renderPanel() {
    const panel = $('[data-panel]');
    const form = $<HTMLFormElement>('[data-list-form]');
    if (!panel || !form || !me || !lastGame) return;
    const g = lastGame;
    // A player normally has a name from the first answer on; the field shows only to change it, or as a fallback.
    const showName = editName || !me.name;
    // This door still counts for the box of its week: today is its prize day (the launch day for doors before it).
    const drawAhead = prizeDate(g.door) === doorDate(me.today);
    // The weekly draw is always on a Friday: the 11th, 18th and 25th.
    const drawDay = `vrijdag ${weekOf(g.door).last + 1} december`;
    // Joining is for all prizes: the box of the week (when this door still counts) and the final prize.
    const canJoin = g.ok && !me.joined;
    panel.hidden = false;

    const nameBlock = $('[data-name-block]');
    const joinBlock = $('[data-join-block]');
    const listed = $('[data-listed]');
    const nameInput = $<HTMLInputElement>('#advent-name');
    if (nameInput && (!showName || !nameInput.value)) nameInput.value = me.name ?? suggestion;
    if (nameBlock) nameBlock.hidden = !showName;
    if (joinBlock) joinBlock.hidden = !canJoin;
    form.hidden = !showName && !canJoin;
    setText('[data-list-submit]', showName ? 'Bewaar' : 'Ik ding mee');
    setText('[data-form-message]', '');

    if (listed) listed.hidden = !me.name;
    const edit = $('[data-edit-name]');
    if (edit) edit.hidden = showName;
    if (me.name) {
      setText('[data-listed-text]', `Je speelt als ${me.name}.`);
      let join = '';
      if (!g.ok) join = 'Morgen een nieuw deurtje, en een nieuwe kans.';
      else if (g.late) join = me.joined ? 'Je dingt mee naar de eindprijs.' : '';
      else if (!drawAhead) join = 'Dit deurtje telt niet meer mee voor de box van de week.';
      else if (me.joined)
        join = `Je hebt een lot voor de box van deze week. Elke dag juist is een extra lot. Op ${drawDay} loten we de winnaar.`;
      setText('[data-join-text]', join);
    }
  }

  async function submitList(event: SubmitEvent) {
    event.preventDefault();
    if (!me) return;
    const form = event.currentTarget as HTMLFormElement;
    const message = (text: string) => setText('[data-form-message]', text);
    const data = new FormData(form);
    const submit = $<HTMLButtonElement>('[data-list-submit]');
    const nameBlock = $('[data-name-block]');
    const joinBlock = $('[data-join-block]');
    const email = String(data.get('email') ?? '').trim();
    const wantsJoin = Boolean(joinBlock && !joinBlock.hidden && email);

    const nameChanged = Boolean(nameBlock && !nameBlock.hidden && String(data.get('name') ?? '').trim() !== me.name);
    if (joinBlock && !joinBlock.hidden && !nameChanged && !email) {
      return message('Vul je e-mailadres in om mee te dingen.');
    }
    if (wantsJoin) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return message('Dat e-mailadres klopt niet.');
      if (!data.get('rules')) return message('Vink aan dat je 18 jaar of ouder bent en het reglement aanvaardt.');
    }
    if (submit) submit.disabled = true;
    try {
      if (nameChanged || (nameBlock && !nameBlock.hidden && !me.name)) {
        const check = checkName(data.get('name'));
        if (!check.ok) return message(check.reason);
        const { status, data: reply } = await post<{ status: string; name?: string; reason?: string }>(
          { action: 'name', name: check.name },
          2,
        );
        if (status !== 200 || !reply?.name) return message(reply?.reason ?? 'Dat lukte niet. Probeer het opnieuw.');
        me.name = reply.name;
        editName = false;
      }
      if (wantsJoin) {
        const { status } = await post(
          {
            action: 'join',
            email,
            rules: true,
            newsletter: Boolean(data.get('newsletter')),
            website: data.get('website') ?? '',
          },
          2,
        );
        if (status !== 200)
          return message(status === 400 ? 'Dat e-mailadres klopt niet.' : 'Dat lukte niet. Probeer het opnieuw.');
        me.joined = true;
        track('advent_joined', { door: lastGame?.door ?? 0 });
      }
      editName = false;
      renderPanel();
      renderBoard();
      void loadBoard();
    } finally {
      if (submit) submit.disabled = false;
    }
  }

  // ---- The picture for a story ----------------------------------------------------------------------------

  /** The player's time as a story picture, 1080 by 1920: red, white, Montserrat, like the quiz. */
  async function storyImage(r: DoneReply): Promise<Blob | null> {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    await Promise.all([document.fonts.load('700 100px Montserrat'), document.fonts.load('500 60px Montserrat')]).catch(
      () => undefined,
    );
    const red = getComputedStyle(document.documentElement).getPropertyValue('--color-brand').trim() || '#d60021';
    const font = (weight: number, size: number) => `${weight} ${size}px Montserrat, Arial, sans-serif`;
    const line = (words: string, weight: number, size: number, y: number, color = '#fff') => {
      let px = size;
      ctx.font = font(weight, px);
      while (ctx.measureText(words).width > 940 && px > 30) ctx.font = font(weight, (px -= 4));
      ctx.fillStyle = color;
      ctx.fillText(words, 540, y);
    };
    ctx.fillStyle = red;
    ctx.fillRect(0, 0, 1080, 1920);
    ctx.textAlign = 'center';

    // A cardboard door, open, with the number on it.
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.roundRect(330, 420, 420, 520, 28);
    ctx.fill();
    ctx.fillStyle = '#2a0709';
    ctx.beginPath();
    ctx.roundRect(350, 440, 380, 480, 18);
    ctx.fill();
    ctx.fillStyle = '#e4c49a';
    ctx.beginPath();
    ctx.moveTo(330, 420);
    ctx.lineTo(250, 380);
    ctx.lineTo(250, 980);
    ctx.lineTo(330, 940);
    ctx.closePath();
    ctx.fill();
    line(r.ok ? '✓' : '✗', 700, 260, 770, '#fff');

    line('De Flavory-adventskalender', 700, 64, 250);
    line(`Deurtje ${r.door}`, 700, 96, 350);
    line(formatTime(r.ms), 700, 190, 1170);
    if (rankText.startsWith('Je staat')) line(rankText.replace('Je staat', 'Ik sta').replace(/\.$/, ''), 500, 58, 1270);
    ctx.font = font(700, 76);
    const ask = 'Klop jij mij?';
    const width = ctx.measureText(ask).width + 112;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.roundRect(540 - width / 2, 1380, width, 136, 68);
    ctx.fill();
    line(ask, 700, 76, 1474, red);
    line('Speel mee op flavory.wine/advent', 700, 54, 1640);
    line('@flavory.wine', 500, 52, 1714);
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  }

  async function shareStory() {
    if (!lastGame) return;
    // Made in advance: on an iPhone, sharing must follow the tap quickly.
    const blob = await (story ?? storyImage(lastGame));
    if (!blob) return;
    const file = new File([blob], `flavory-deurtje-${lastGame.door}.png`, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        track('advent_shared', { door: lastGame.door });
      } catch {
        // Closed without sharing.
      }
      return;
    }
    // No sharing of files (most computers, some in-app browsers): save the picture instead.
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    setText(
      '[data-story-status]',
      'Het beeld staat bij je downloads. Lukt dat niet in Instagram? Open deze pagina in je gewone browser.',
    );
  }

  // ---- Test bar (deploy previews and local only) ----------------------------------------------------------

  function initTestBar(today: number) {
    const bar = $('[data-test]');
    if (!bar || LIVE) return;
    bar.hidden = false;
    const select = $<HTMLSelectElement>('[data-test-day]');
    if (select) {
      select.value = String(sim ?? Math.min(Math.max(today, first), last));
      select.addEventListener('change', () => {
        const url = new URL(location.href);
        url.searchParams.set('dag', select.value);
        location.href = url.href;
      });
    }
    $('[data-test-reset]')?.addEventListener('click', () => {
      try {
        localStorage.removeItem(STORAGE);
      } catch {
        // Nothing to clear.
      }
      location.reload();
    });
  }

  // ---- Start ----------------------------------------------------------------------------------------------

  function wire() {
    for (const cell of root.querySelectorAll<HTMLButtonElement>('[data-cell]')) {
      cell.addEventListener('click', () => {
        const door = Number(cell.dataset.cell);
        if (!me) return;
        if (!me.doors[door] && (!me.open || door > me.today)) rattle(cell, door);
        else void play(door);
      });
    }
    $('[data-back]')?.addEventListener('click', () => {
      renderLead();
      renderGrid();
      showStep('door');
      scrollToStage();
    });
    $<HTMLFormElement>('[data-list-form]')?.addEventListener('submit', (e) => void submitList(e as SubmitEvent));
    $('[data-story]')?.addEventListener('click', () => void shareStory());
    $('[data-challenge]')?.addEventListener('click', () => track('advent_challenge', { door: lastGame?.door ?? 0 }));
    for (const link of root.querySelectorAll<HTMLAnchorElement>('[data-remind-kind]')) {
      link.addEventListener('click', () => track('advent_reminder', { kind: link.dataset.remindKind ?? '' }));
    }
    $('[data-edit-name]')?.addEventListener('click', () => {
      editName = true;
      renderPanel();
      $<HTMLInputElement>('#advent-name')?.select();
    });
    for (const tab of root.querySelectorAll<HTMLButtonElement>('[data-tab]')) {
      tab.addEventListener('click', () => {
        for (const t of root.querySelectorAll<HTMLButtonElement>('[data-tab]')) {
          const on = t === tab;
          t.setAttribute('aria-selected', String(on));
          t.tabIndex = on ? 0 : -1;
        }
        const day = $('[data-panel-day]');
        const total = $('[data-panel-total]');
        if (day) day.hidden = tab.dataset.tab !== 'day';
        if (total) total.hidden = tab.dataset.tab !== 'total';
      });
    }
    // A fresh funny name each time the page opens, until the player has one.
    suggestion = suggestName();
  }

  async function start() {
    wire();
    const fetched = await get<Me>({ a: 'me', p: player });
    if (!fetched) {
      waitMessage('Even geen verbinding met de kalender. Laad de pagina zo opnieuw.');
      return;
    }
    me = fetched;
    initTestBar(me.today);
    renderLead();
    renderGrid();
    renderWins();
    showStep('door');
    if (me.wins.length) $('[data-win]')?.focus({ preventScroll: true });
    else revealToday();
    await loadBoard();
  }

  void start();
}
