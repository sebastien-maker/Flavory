// The advent calendar (settings: src/lib/advent/calendar.ts, rules: src/lib/advent/reglement.md, how to:
// docs/adventskalender.md). One function for the page /advent/ and the admin page /advent/beheer/.
// Stored in Netlify Blobs, store "advent":
//   <env>/players/<player>          nickname, result per door, e-mail hash, team member or hidden
//   <env>/starts/<door>/<player>    when the question was sent: the clock runs here, not on the phone
//   <env>/answers/<door>/<player>   the one answer to that door, written only once
//   <env>/emails/<hash>             the e-mail address, the newsletter choice and the players who used it
//   <env>/weekdraws/<week>          the winner of the box of a week, drawn once, the day after its last door
//   <env>/codes                     the prize codes of the shop, one per week, set on the admin page
// <env> is "production" on flavory.wine and "test" everywhere else (deploy previews, netlify dev). Outside production
// a test day can be chosen (?dag=10), so every door can be tried before December.
// Privacy: no IP address, no cookies, nothing logged. E-mail addresses only in emails/, never in a public reply.
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import {
  ADVENT,
  DOORS,
  PLAYER_ID,
  WEEKS,
  type Week,
  brusselsDate,
  doorDate,
  drawDate,
  doorOfDate,
  isDoor,
  prizeDate,
} from '../../src/lib/advent/calendar.ts';
import { QUESTIONS } from '../../src/lib/advent/questions.server.ts';
import { checkName } from '../../src/lib/advent/names.ts';

/** `at`: when the answer arrived (epoch ms), so the page knows whether a ranking already counts it. */
type DoorResult = { ok: boolean; ms: number; late: boolean; at?: number };
type Player = {
  name: string | null;
  doors: Record<string, DoorResult>;
  createdAt: string;
  email?: string;
  joinedAt?: string;
  team?: boolean;
  hidden?: boolean;
};
type Start = { t0: number; order: number[]; date: string; late: boolean };
type Answer = { choice: number; ok: boolean; ms: number; late: boolean; at: string };
/** `candidates`: e-mail addresses with at least one lot; `tickets`: all lots, one per right answer on its prize day. */
type Draw = { winner: string | null; email: string | null; candidates: number; tickets?: number; at: string };
type Signup = { email: string; newsletter: boolean; at: string; players: string[] };
type Store = ReturnType<typeof getStore>;

const EMAIL = /^[^\s@"<>]{1,64}@[a-z0-9.-]{1,185}\.[a-z]{2,24}$/;
const MAX_BODY = 2000;
const LIST_SIZE = ADVENT.listSize;

const json = (status: number, body: unknown, cache = 'no-store') =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': cache },
  });

const sha = (value: string) => createHash('sha256').update(value).digest('hex');
/** The public ID of a player: a piece of the hash of the secret device ID. The page uses it to find itself. */
const publicId = (player: string) => sha(`advent:${player}`).slice(0, 12);
const masked = (email: string) => email.replace(/^(.)[^@]*/, '$1***');

/** Brussels date and door of "today": the real day, or outside production the test day of ?dag= or "sim". */
function today(production: boolean, sim: unknown): { date: string; door: number } {
  // Test day 25 is the day after the calendar: the last weekly draw and the final winner.
  const simDay = Number(sim);
  if (!production && (isDoor(simDay) || simDay === ADVENT.lastDoor + 1)) {
    return { date: doorDate(simDay), door: simDay };
  }
  const date = brusselsDate();
  return { date, door: doorOfDate(date) };
}

/** Can doors be played now? Production: from the launch day until the end. Elsewhere: during the 21 days. */
function isOpen(production: boolean, day: { date: string; door: number }): boolean {
  if (day.door < ADVENT.firstDoor || day.door > ADVENT.lastDoor) return false;
  if (!production) return true;
  return day.date >= ADVENT.launch && Date.now() < Date.parse(ADVENT.end);
}

function shuffledOrder(length: number): number[] {
  const order = Array.from({ length }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [order[i], order[j]] = [order[j] as number, order[i] as number];
  }
  return order;
}

const questionOf = (door: number) => QUESTIONS.find((q) => q.door === door);

// A short memory of all players, so a busy ranking does not read every player on every call.
let cache: { env: string; at: number; players: Map<string, Player> } | null = null;

async function allPlayers(store: Store, env: string, fresh = false): Promise<Map<string, Player>> {
  if (!fresh && cache && cache.env === env && Date.now() - cache.at < 5000) return cache.players;
  const startedAt = Date.now();
  const prefix = `${env}/players/`;
  const { blobs } = await store.list({ prefix });
  const players = new Map<string, Player>();
  for (let i = 0; i < blobs.length; i += 50) {
    const chunk = blobs.slice(i, i + 50);
    const docs = await Promise.all(
      chunk.map((blob) => store.get(blob.key, { type: 'json' }) as Promise<Player | null>),
    );
    chunk.forEach((blob, j) => {
      const doc = docs[j];
      if (doc) players.set(blob.key.slice(prefix.length), doc);
    });
  }
  cache = { env, at: startedAt, players };
  return players;
}

/** The moment the players in the cache were read: a ranking made from them counts every answer before it. */
const snapshotAt = (env: string) => (cache?.env === env ? cache.at : Date.now());

const newPlayer = (): Player => ({ name: null, doors: {}, createdAt: new Date().toISOString() });

async function readPlayer(store: Store, env: string, player: string): Promise<Player> {
  return ((await store.get(`${env}/players/${player}`, { type: 'json' })) as Player | null) ?? newPlayer();
}

async function writePlayer(store: Store, env: string, player: string, doc: Player) {
  await store.setJSON(`${env}/players/${player}`, doc);
  // Read the players again next time, so the moment of the cache stays true (see snapshotAt).
  if (cache?.env === env) cache = null;
}

/**
 * The lots of a week: one per e-mail address and door, for every door of the week answered right on its prize day
 * by a player who left the address by the end of that day. Team members and the addresses in `skip` (earlier
 * winners) are left out.
 */
function weekLots(players: Map<string, Player>, week: Week, skip: Set<string>) {
  const seen = new Set<string>();
  const lots: { email: string; player: string }[] = [];
  for (const [id, p] of players) {
    if (!p.email || p.team || skip.has(p.email) || !p.joinedAt) continue;
    const joined = brusselsDate(new Date(p.joinedAt));
    for (let door = week.first; door <= week.last; door++) {
      const result = p.doors[door];
      if (!result?.ok || result.late || joined > prizeDate(door)) continue;
      const key = `${p.email}:${door}`;
      if (seen.has(key)) continue;
      seen.add(key);
      lots.push({ email: p.email, player: id });
    }
  }
  return { lots, candidates: new Set(lots.map((l) => l.email)).size };
}

/**
 * Draw the weekly prizes that are due: every week whose last door is over and that has no draw yet. Every lot has
 * the same chance, so a player with more right days has more chance. Speed does not count. Earlier weekly winners
 * are left out. Each draw is written once and never redone.
 */
async function drawDue(store: Store, env: string, day: { date: string }) {
  const due = WEEKS.filter((week) => drawDate(week) <= day.date);
  if (!due.length) return;
  const existing = await Promise.all(
    due.map((week) => store.get(`${env}/weekdraws/${week.week}`, { type: 'json' }) as Promise<Draw | null>),
  );
  if (existing.every(Boolean)) return;
  const players = await allPlayers(store, env, true);
  const won = new Set(existing.filter((d): d is Draw => Boolean(d?.email)).map((d) => d.email as string));
  for (const [i, week] of due.entries()) {
    if (existing[i]) continue;
    const { lots, candidates } = weekLots(players, week, won);
    const pick = lots.length ? lots[randomInt(lots.length)] : undefined;
    const draw: Draw = {
      winner: pick?.player ?? null,
      email: pick?.email ?? null,
      candidates,
      tickets: lots.length,
      at: new Date().toISOString(),
    };
    const { modified } = await store.setJSON(`${env}/weekdraws/${week.week}`, draw, { onlyIfNew: true });
    if (modified && draw.email) won.add(draw.email);
  }
}

/** The weekly draws so far, by week number. */
async function allDraws(store: Store, env: string): Promise<Map<number, Draw>> {
  const draws = await Promise.all(
    WEEKS.map((week) => store.get(`${env}/weekdraws/${week.week}`, { type: 'json' }) as Promise<Draw | null>),
  );
  const map = new Map<number, Draw>();
  draws.forEach((draw, i) => {
    const week = WEEKS[i];
    if (draw && week) map.set(week.week, draw);
  });
  return map;
}

async function codes(store: Store, env: string): Promise<string[]> {
  return (((await store.get(`${env}/codes`, { type: 'json' })) as { codes?: string[] } | null)?.codes ?? []).slice();
}
/** The prize code of a week: the first line on the admin page is week 1. */
const codeFor = (list: string[], week: number) => list[week - 1] || null;

type Ranked = { id: string; name: string; ms: number; team: boolean; right?: number };

/** The ranking of one door: right answers on the prize day, fastest first. */
function dayList(players: Map<string, Player>, door: number) {
  let played = 0;
  let right = 0;
  const list: Ranked[] = [];
  for (const [id, p] of players) {
    const result = p.doors[door];
    if (!result || result.late) continue;
    played += 1;
    if (!result.ok) continue;
    right += 1;
    if (!p.name || p.hidden) continue;
    list.push({ id: publicId(id), name: p.name, ms: result.ms, team: Boolean(p.team) });
  }
  list.sort((a, b) => a.ms - b.ms);
  return { played, right, list: list.slice(0, LIST_SIZE) };
}

/**
 * The overall ranking: most right answers (also doors played later), then the lowest total time of those.
 * With `prizeOnly`, only players who can win the final prize: an e-mail address, and not of the team.
 */
function totalList(players: Map<string, Player>, prizeOnly = false) {
  const list: Ranked[] = [];
  for (const [id, p] of players) {
    if (!p.name || p.hidden) continue;
    if (prizeOnly && (!p.email || p.team)) continue;
    const results = Object.values(p.doors).filter((r) => r.ok);
    if (!results.length) continue;
    const ms = results.reduce((sum, r) => sum + r.ms, 0);
    list.push({ id: publicId(id), name: p.name, ms, right: results.length, team: Boolean(p.team) });
  }
  list.sort((a, b) => (b.right ?? 0) - (a.right ?? 0) || a.ms - b.ms);
  return list;
}

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  const body = await request.text();
  if (body.length > MAX_BODY) return null;
  try {
    const value = JSON.parse(body) as unknown;
    return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function sameKey(given: string, expected: string): boolean {
  return timingSafeEqual(createHash('sha256').update(given).digest(), createHash('sha256').update(expected).digest());
}

export default async (request: Request, context: { deploy?: { context?: string } }): Promise<Response> => {
  // The moment the request came in: the end of the clock for an answer.
  const arrived = Date.now();
  const production = context.deploy?.context === 'production';
  const env = production ? 'production' : 'test';
  const store = getStore({ name: 'advent', consistency: 'strong' });
  const url = new URL(request.url);

  if (request.method === 'GET') {
    const action = url.searchParams.get('a');
    const day = today(production, url.searchParams.get('dag'));

    // The public ranking of a door and the overall ranking. Cached a few seconds by Netlify's CDN.
    if (action === 'board') {
      const asked = Number(url.searchParams.get('door'));
      const door = isDoor(asked) ? asked : Math.min(Math.max(day.door, ADVENT.firstDoor), ADVENT.lastDoor);
      await drawDue(store, env, day);
      const [players, draws] = await Promise.all([allPlayers(store, env), allDraws(store, env)]);
      const at = snapshotAt(env);
      const total = totalList(players);
      const winners = [...draws.entries()]
        .filter(([, d]) => d.winner)
        .map(([week, draw]) => {
          const p = draw.winner ? players.get(draw.winner) : undefined;
          return { week, name: p && !p.hidden ? p.name : null };
        });
      const ended = production ? Date.now() >= Date.parse(ADVENT.end) : day.door > ADVENT.lastDoor;
      const champion = ended ? totalList(players, true)[0] : undefined;
      const body = {
        today: day.door,
        open: isOpen(production, day),
        door,
        at,
        day: dayList(players, door),
        total: { players: total.length, list: total.slice(0, LIST_SIZE) },
        winners,
        champion: champion ? champion.name : null,
      };
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: {
          'content-type': 'application/json',
          'cache-control': 'public, max-age=0, must-revalidate',
          // Netlify's CDN keeps the ranking ten seconds; the page adds the player's own fresh result itself.
          'netlify-cdn-cache-control': 'public, s-maxage=10, stale-while-revalidate=20',
        },
      });
    }

    // What this device played, its name, whether it joined, and its prizes with their code.
    if (action === 'me') {
      const player = url.searchParams.get('p') ?? '';
      if (!PLAYER_ID.test(player)) return json(400, { status: 'invalid' });
      await drawDue(store, env, day);
      const [doc, draws, list] = await Promise.all([
        readPlayer(store, env, player),
        allDraws(store, env),
        codes(store, env),
      ]);
      const wins = [...draws.entries()]
        .filter(([, d]) => d.winner === player)
        .map(([week]) => ({ week, code: codeFor(list, week) }));
      return json(200, {
        today: day.door,
        open: isOpen(production, day),
        id: publicId(player),
        name: doc.name,
        joined: Boolean(doc.email),
        doors: doc.doors,
        wins,
      });
    }

    if (action === 'admin') return admin(request, url, production, env, store, day);
    return json(400, { status: 'invalid' });
  }

  if (request.method !== 'POST') return json(405, { status: 'method' });
  const input = await readBody(request);
  if (!input) return json(400, { status: 'invalid' });
  const action = input['action'];
  const day = today(production, input['sim']);

  // Wakes the function during the countdown, so the question does not wait for a cold start.
  if (action === 'warm') return json(200, { status: 'ok' });

  if (action === 'admin') return admin(request, url, production, env, store, day, input);

  const player = input['player'];
  if (typeof player !== 'string' || !PLAYER_ID.test(player)) return json(400, { status: 'invalid' });

  if (action === 'question' || action === 'answer') {
    const door = Number(input['door']);
    const q = questionOf(door);
    if (!isDoor(door) || !q) return json(400, { status: 'invalid' });
    const answerKey = `${env}/answers/${door}/${player}`;
    const startKey = `${env}/starts/${door}/${player}`;
    const done = (await store.get(answerKey, { type: 'json' })) as Answer | null;
    const start = (await store.get(startKey, { type: 'json' })) as Start | null;
    const result = (a: Answer, s: Start) => ({
      status: 'done',
      door,
      ok: a.ok,
      ms: a.ms,
      late: a.late,
      at: Date.parse(a.at),
      choice: a.choice,
      right: s.order.indexOf(q.answer),
      question: q.question,
      options: s.order.map((i) => q.options[i]),
      explanation: q.explanation,
    });
    if (done && start) return json(200, result(done, start));

    if (action === 'question') {
      if (start) {
        // Opened before (a reload, a closed app): the same question, and the clock kept running.
        return json(200, {
          status: 'ok',
          door,
          question: q.question,
          options: start.order.map((i) => q.options[i]),
          elapsedMs: Date.now() - start.t0,
          late: start.late,
        });
      }
      if (!isOpen(production, day)) return json(403, { status: 'closed' });
      if (door > day.door) return json(403, { status: 'locked' });
      const fresh: Start = {
        t0: Date.now(),
        order: shuffledOrder(q.options.length),
        date: day.date,
        late: day.date > prizeDate(door),
      };
      const { modified } = await store.setJSON(startKey, fresh, { onlyIfNew: true });
      const used = modified ? fresh : (((await store.get(startKey, { type: 'json' })) as Start | null) ?? fresh);
      return json(200, {
        status: 'ok',
        door,
        question: q.question,
        options: used.order.map((i) => q.options[i]),
        elapsedMs: Date.now() - used.t0,
        late: used.late,
      });
    }

    // action === 'answer'
    if (!start) return json(409, { status: 'not-started' });
    const choice = input['choice'];
    if (!Number.isInteger(choice) || (choice as number) < 0 || (choice as number) >= q.options.length) {
      return json(400, { status: 'invalid' });
    }
    const answer: Answer = {
      choice: choice as number,
      ok: start.order[choice as number] === q.answer,
      ms: Math.max(0, arrived - start.t0),
      late: start.late,
      at: new Date(arrived).toISOString(),
    };
    const { modified } = await store.setJSON(answerKey, answer, { onlyIfNew: true });
    if (!modified) {
      const first = (await store.get(answerKey, { type: 'json' })) as Answer | null;
      return json(200, result(first ?? answer, start));
    }
    const doc = await readPlayer(store, env, player);
    doc.doors[door] = { ok: answer.ok, ms: answer.ms, late: answer.late, at: arrived };
    // A first answer brings the playful name the page proposed: the player is on the ranking at once, and can
    // change the name afterwards. A name that does not pass the filter is simply not set.
    if (!doc.name) {
      const proposed = checkName(input['name']);
      if (proposed.ok) doc.name = proposed.name;
    }
    await writePlayer(store, env, player, doc);
    return json(200, { ...result(answer, start), name: doc.name });
  }

  // The nickname on the ranking.
  if (action === 'name') {
    const check = checkName(input['name']);
    if (!check.ok) return json(400, { status: 'name', reason: check.reason });
    const doc = await readPlayer(store, env, player);
    doc.name = check.name;
    await writePlayer(store, env, player, doc);
    return json(200, { status: 'ok', name: check.name });
  }

  // Joining the weekly draw and the final prize: e-mail address, 18+ and the rules, newsletter apart and not ticked.
  if (action === 'join') {
    if (input['website']) return json(200, { status: 'ok' }); // A field people never see: a bot filled it in.
    const email = typeof input['email'] === 'string' ? input['email'].trim().toLowerCase() : '';
    if (email.length > 254 || !EMAIL.test(email)) return json(400, { status: 'email' });
    if (input['rules'] !== true || typeof input['newsletter'] !== 'boolean') return json(400, { status: 'invalid' });
    const hash = sha(email);
    const key = `${env}/emails/${hash}`;
    const now = new Date().toISOString();
    const signup = ((await store.get(key, { type: 'json' })) as Signup | null) ?? {
      email,
      newsletter: false,
      at: now,
      players: [],
    };
    signup.newsletter = signup.newsletter || (input['newsletter'] as boolean);
    if (!signup.players.includes(player)) signup.players.push(player);
    await store.setJSON(key, signup);
    const doc = await readPlayer(store, env, player);
    doc.email = hash;
    doc.joinedAt ??= now;
    await writePlayer(store, env, player, doc);
    return json(200, { status: 'ok' });
  }

  return json(400, { status: 'invalid' });
};

/**
 * The admin page. Production: only with "Authorization: Bearer <key>", the Netlify environment variable
 * ADVENT_ADMIN_KEY (or the key of the quiz contest, CONTEST_RESULTS_KEY). Elsewhere: open, test data only, e-mail
 * addresses masked.
 */
async function admin(
  request: Request,
  url: URL,
  production: boolean,
  env: string,
  store: Store,
  day: { date: string; door: number },
  input?: Record<string, unknown>,
): Promise<Response> {
  if (production) {
    const key = process.env.ADVENT_ADMIN_KEY || process.env.CONTEST_RESULTS_KEY;
    if (!key) return json(503, { status: 'off', reason: 'ADVENT_ADMIN_KEY ontbreekt in Netlify.' });
    const given = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
    if (!given || !sameKey(given, key)) return json(401, { status: 'denied' });
  }
  const show = (email: string) => (production ? email : masked(email));
  const players = await allPlayers(store, env, true);
  const byPublic = new Map([...players.keys()].map((id) => [publicId(id), id]));

  if (input) {
    const op = input['op'];
    if (op === 'codes') {
      const list = Array.isArray(input['codes'])
        ? (input['codes'] as unknown[]).map((c) => (typeof c === 'string' ? c.trim() : '')).slice(0, WEEKS.length)
        : [];
      if (list.some((c) => c.length > 40)) return json(400, { status: 'invalid' });
      await store.setJSON(`${env}/codes`, { codes: list });
      return json(200, { status: 'ok', codes: list.filter(Boolean).length });
    }
    if (op === 'hide' || op === 'team') {
      const id = byPublic.get(String(input['id'] ?? ''));
      if (!id) return json(404, { status: 'unknown' });
      const doc = players.get(id) ?? newPlayer();
      if (op === 'hide') doc.hidden = input['value'] === true;
      else doc.team = input['value'] === true;
      await writePlayer(store, env, id, doc);
      return json(200, { status: 'ok' });
    }
    if (op === 'wipe') {
      // Every e-mail address goes, as the rules promise (article 9): the addresses themselves and their hashes on
      // the players and the weekly draws. On flavory.wine only once the calendar is over; export the newsletter list first.
      if (production && Date.now() < Date.parse(ADVENT.end)) return json(409, { status: 'too-early' });
      if (input['confirm'] !== 'WISSEN') return json(400, { status: 'invalid' });
      const keys = (await store.list({ prefix: `${env}/emails/` })).blobs.map((b) => b.key);
      await Promise.all(keys.map((k) => store.delete(k)));
      const joined = [...players.entries()].filter(([, p]) => p.email);
      for (let i = 0; i < joined.length; i += 25) {
        await Promise.all(
          joined.slice(i, i + 25).map(([id, p]) => {
            delete p.email;
            return writePlayer(store, env, id, p);
          }),
        );
      }
      const draws = await allDraws(store, env);
      await Promise.all(
        [...draws.entries()]
          .filter(([, d]) => d.email)
          .map(([week, d]) => store.setJSON(`${env}/weekdraws/${week}`, { ...d, email: null })),
      );
      return json(200, { status: 'ok', deleted: keys.length });
    }
    return json(400, { status: 'invalid' });
  }

  await drawDue(store, env, day);
  const [draws, list] = await Promise.all([allDraws(store, env), codes(store, env)]);
  const emailKeys = (await store.list({ prefix: `${env}/emails/` })).blobs.map((b) => b.key);
  const signups = (
    await Promise.all(emailKeys.map((k) => store.get(k, { type: 'json' }) as Promise<Signup | null>))
  ).filter((s): s is Signup => Boolean(s));
  const emailOf = new Map(signups.map((s) => [sha(s.email), s.email]));

  if (url.searchParams.get('export') === 'nieuwsbrief') {
    const rows = ['e-mail;ingeschreven op'];
    for (const s of signups.filter((s) => s.newsletter).sort((a, b) => a.at.localeCompare(b.at))) {
      rows.push(`${show(s.email)};${brusselsDate(new Date(s.at))}`);
    }
    return new Response(`﻿${rows.join('\r\n')}\r\n`, {
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': 'attachment; filename="advent-nieuwsbrief.csv"',
        'cache-control': 'no-store',
      },
    });
  }

  const doors = DOORS.map((door) => {
    const ranking = dayList(players, door);
    return { door, prizeDate: prizeDate(door), played: ranking.played, right: ranking.right };
  });
  const won = new Set([...draws.values()].map((d) => d.email).filter((e): e is string => Boolean(e)));
  const weeks = WEEKS.map((week) => {
    const draw = draws.get(week.week);
    const winner = draw?.winner ? players.get(draw.winner) : undefined;
    // Before the draw: the lots so far, without the winners of earlier weeks.
    const sofar = draw ? null : weekLots(players, week, won);
    return {
      week: week.week,
      first: week.first,
      last: week.last,
      drawDate: drawDate(week),
      drawn: Boolean(draw),
      candidates: draw ? draw.candidates : (sofar?.candidates ?? 0),
      tickets: draw ? (draw.tickets ?? null) : (sofar?.lots.length ?? 0),
      winner:
        draw?.winner && winner
          ? {
              id: publicId(draw.winner),
              name: winner.name,
              email: draw.email ? show(emailOf.get(draw.email) ?? '') : null,
            }
          : null,
      code: codeFor(list, week.week),
    };
  });
  const total = totalList(players)
    .slice(0, 20)
    .map((r) => {
      const id = byPublic.get(r.id);
      const hash = id ? players.get(id)?.email : undefined;
      return { ...r, email: hash ? show(emailOf.get(hash) ?? '') : null };
    });
  const people = [...players.entries()]
    .map(([id, p]) => ({
      id: publicId(id),
      name: p.name,
      hidden: Boolean(p.hidden),
      team: Boolean(p.team),
      played: Object.keys(p.doors).length,
      right: Object.values(p.doors).filter((r) => r.ok).length,
      joined: Boolean(p.email),
      createdAt: p.createdAt,
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return json(200, {
    env,
    today: day.door,
    open: isOpen(production, day),
    doors,
    weeks,
    total,
    players: people,
    signups: signups.length,
    newsletter: signups.filter((s) => s.newsletter).length,
    codes: list,
  });
}
