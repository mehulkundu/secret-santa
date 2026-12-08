import { draw } from './draw.js';
import { CATEGORIES, WORDS, WORDS_MAX, OWN_MAX, OWN_WORDS, MIN_PICKS, CLOSES, LAST_DAY, REPO } from '../shared/prompts.js';

const MAX_PLAYERS = 60;
const MIN_PLAYERS = 3;
// D1 free plan, per UTC day. New groups and joins stop at 85%; the rest is for people already in.
const FREE = { reads: 5_000_000, writes: 100_000 };
const FULL_AT = 0.85;

const json = (data, status = 200) =>
  Response.json(data, { status, headers: { 'cache-control': 'no-store' } });
class Fail extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const hex = (bytes) =>
  [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');

const wordCount = (s) => s.split(/\s+/).length;

function cleanProfile(input) {
  const interests = Array.isArray(input?.interests)
    ? [...new Set(input.interests.map((i) => text(i, 32)).filter((i) => i && wordCount(i) <= OWN_WORDS))].slice(0, OWN_MAX)
    : [];
  const picks = {};
  for (const { key, options } of CATEGORIES) {
    const chosen = options.filter((o) => Array.isArray(input?.picks?.[key]) && input.picks[key].includes(o));
    if (chosen.length) picks[key] = chosen;
  }
  return { interests, picks };
}

// "Please don't get me" says nothing about who someone is, so it doesn't count.
const enough = ({ interests, picks }) =>
  Object.entries(picks).reduce((n, [key, list]) => n + (key === 'avoid' ? 0 : list.length), interests.length) >= MIN_PICKS;

// The reveal day is judged on India's clock (the Worker itself runs in UTC).
const dayFromNow = (days) => new Date(Date.now() + 5.5 * 36e5 + days * 864e5).toISOString().slice(0, 10);

// Required: a real date, no earlier than `min`, and before the site closes.
function revealDay(value, min) {
  if (!value) throw new Fail('Pick a reveal day.');
  const t = /^\d{4}-\d{2}-\d{2}$/.test(value) ? Date.parse(value) : NaN;
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== value) throw new Fail('That reveal day is not a real date.');
  if (value < min) throw new Fail(min > dayFromNow(0) ? 'Pick tomorrow or later, so there is time to draw first.' : 'That day has already passed.');
  if (value > LAST_DAY) throw new Fail('This site closes on 10 January. Pick 9 January or earlier.');
  return value;
}

// D1 reports the rows each query touched; add them up so we know how close the free limit is.
function meter(db) {
  const used = { reads: 0, writes: 0 };
  const add = (r) => { used.reads += r.meta?.rows_read || 0; used.writes += r.meta?.rows_written || 0; return r; };
  const wrap = (s) => ({
    s,
    bind: (...args) => wrap(s.bind(...args)),
    run: async () => add(await s.run()),
    all: async () => add(await s.all()),
    first: async () => add(await s.all()).results[0] ?? null,
  });
  return { used, prepare: (q) => wrap(db.prepare(q)), batch: async (list) => (await db.batch(list.map((x) => x.s))).map(add) };
}
// +1 write: this row itself.
// ponytail: one write per API request, reads included. Batch or sample it if writes ever get tight.
const record = (db, { reads, writes }) => db.prepare(
  `INSERT INTO usage (day, reads, writes) VALUES (date('now'), ?, ?)
   ON CONFLICT (day) DO UPDATE SET reads = reads + excluded.reads, writes = writes + excluded.writes`
).bind(reads, writes + 1).run();

async function isFull(db, env) {
  const row = await db.prepare("SELECT reads, writes FROM usage WHERE day = date('now')").first();
  return !!row && (row.reads >= FREE.reads * FULL_AT || row.writes >= Number(env.WRITE_LIMIT || FREE.writes) * FULL_AT);
}
const FULL = 'Secret Santa has hit today’s free limit, so no new groups or joins. Try again tomorrow.';

// Once the names are drawn and the day has come, each person learns who their Santa was.
const isRevealed = (g) => !!g.drawn_at && !!g.exchange_date && g.exchange_date <= dayFromNow(0);

const publicGame = (g) => ({
  code: g.code, title: g.title, minBudget: g.min_budget,
  date: g.exchange_date, note: g.note, drawn: !!g.drawn_at, revealed: isRevealed(g),
});

async function addPlayer(db, code, name, organiser) {
  const token = hex(16);
  let res;
  try {
    // Guarded insert: nobody slips in after the draw or past the cap.
    res = await db.prepare(
      `INSERT INTO players (game_id, token, name, is_organiser)
       SELECT id, ?, ?, ? FROM games g WHERE code = ? AND drawn_at IS NULL
       AND (SELECT COUNT(*) FROM players WHERE game_id = g.id) < ?`
    ).bind(token, name, organiser, code, MAX_PLAYERS).run();
  } catch (e) {
    if (String(e).includes('UNIQUE')) throw new Fail('Someone in this group already uses that name. Add a surname or nickname.', 409);
    throw e;
  }
  if (!res.meta.changes) throw new Fail('This group is closed: the names are already drawn, or it is full.', 409);
  return token;
}

async function api(request, db, path, env) {
  const method = request.method;
  let body = {};
  if (method === 'POST' || method === 'PUT') {
    const raw = await request.text();
    if (raw.length > 20_000) throw new Fail('That is too large.', 413);
    try { body = JSON.parse(raw || '{}') ?? {}; } catch { throw new Fail('Bad request'); }
  }

  if (path === '/api/games' && method === 'POST') {
    if (await isFull(db, env)) throw new Fail(FULL, 503);
    const title = text(body.title, 60);
    const name = text(body.name, 40);
    const budget = Math.floor(Number(body.minBudget));
    const date = revealDay(body.date, dayFromNow(1));
    if (!title || !name) throw new Fail('Give the group a name and tell us yours.');
    if (!(budget >= 1 && budget <= 10_000_000)) throw new Fail('Set a minimum budget of at least ₹1.');
    const code = hex(8);
    await db.prepare('INSERT INTO games (code, title, min_budget, exchange_date, note) VALUES (?, ?, ?, ?, ?)')
      .bind(code, title, budget, date, text(body.note, 280)).run();
    return json({ token: await addPlayer(db, code, name, 1) }, 201);
  }

  // The group cards on a device's home screen. Links that no longer work are left out.
  if (path === '/api/mine' && method === 'POST') {
    const tokens = (Array.isArray(body.tokens) ? body.tokens : []).filter((t) => /^[0-9a-f]{32}$/.test(t)).slice(0, 50);
    if (!tokens.length) return json({ groups: [] });
    const { results } = await db.prepare(
      `SELECT p.token, p.name, p.is_organiser, p.ready, p.opened_at, g.*,
        (SELECT group_concat(name, char(10)) FROM players WHERE game_id = g.id) AS names
       FROM players p JOIN games g ON g.id = p.game_id WHERE p.token IN (${tokens.map(() => '?').join(',')})`
    ).bind(...tokens).all();
    return json({
      groups: results.map((r) => ({
        ...publicGame(r), token: r.token, name: r.name, organiser: !!r.is_organiser,
        ready: !!r.ready, opened: !!r.opened_at, names: r.names.split('\n'),
      })),
    });
  }

  const join = path.match(/^\/api\/join\/([0-9a-f]{16})$/);
  if (join) {
    const game = await db.prepare('SELECT * FROM games WHERE code = ?').bind(join[1]).first();
    if (!game) throw new Fail('That invite link does not match any group.', 404);
    if (method === 'GET') {
      const { results } = await db.prepare('SELECT name FROM players WHERE game_id = ? ORDER BY id').bind(game.id).all();
      return json({ game: publicGame(game), names: results.map((p) => p.name) });
    }
    if (method === 'POST') {
      if (await isFull(db, env)) throw new Fail(FULL, 503);
      const name = text(body.name, 40);
      if (!name) throw new Fail('Tell us your name.');
      return json({ token: await addPlayer(db, join[1], name, 0) }, 201);
    }
  }

  // Everything below needs a personal link.
  const token = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
  const me = token && await db.prepare('SELECT * FROM players WHERE token = ?').bind(token).first();
  if (!me) throw new Fail('This personal link no longer works. The organiser may have deleted the group.', 401);
  const game = await db.prepare('SELECT * FROM games WHERE id = ?').bind(me.game_id).first();

  if (path === '/api/me' && method === 'GET') {
    const { results } = await db.prepare('SELECT id, name, is_organiser, ready, opened_at FROM players WHERE game_id = ? ORDER BY id')
      .bind(game.id).all();
    // The only place an assignment ever leaves the database: the giver's own.
    const to = game.drawn_at && await db.prepare('SELECT name, profile FROM players WHERE id = ? AND game_id = ?')
      .bind(me.gives_to, game.id).first();
    // What I said about others, and (without names) what the group said about my match.
    const mine = await db.prepare('SELECT about_id, word FROM words WHERE by_id = ?').bind(me.id).all();
    const said = {};
    for (const { about_id, word } of mine.results) (said[about_id] ??= []).push(word);
    const heard = to && await db.prepare(
      'SELECT word, COUNT(*) AS count FROM words WHERE about_id = ? AND by_id != ? GROUP BY word ORDER BY count DESC, word'
    ).bind(me.gives_to, me.id).all();
    // The one time a pairing is read from the other side: your own Santa, on or after reveal day.
    const santa = isRevealed(game) && await db.prepare('SELECT name FROM players WHERE gives_to = ? AND game_id = ?')
      .bind(me.id, game.id).first();
    return json({
      santa: santa ? santa.name : null,
      said,
      game: publicGame(game),
      me: {
        id: me.id, name: me.name, organiser: !!me.is_organiser, ready: !!me.ready,
        profile: cleanProfile(JSON.parse(me.profile)), ideas: me.ideas, opened: !!me.opened_at,
      },
      players: results.map((p) => ({ id: p.id, name: p.name, organiser: !!p.is_organiser, ready: !!p.ready, opened: !!p.opened_at })),
      recipient: to ? { name: to.name, profile: cleanProfile(JSON.parse(to.profile)), words: heard.results } : null,
    });
  }

  if (path === '/api/me' && method === 'PUT') {
    const own = Array.isArray(body.profile?.interests) ? body.profile.interests : [];
    if (own.some((i) => wordCount(text(i, 200)) > OWN_WORDS)) {
      throw new Fail(`Keep each one to ${OWN_WORDS} words. A hint is enough.`);
    }
    const profile = cleanProfile(body.profile);
    const ready = enough(profile) ? 1 : 0;
    if (game.drawn_at && !ready) throw new Fail(`Keep at least ${MIN_PICKS} choices: your Santa is reading them.`);
    await db.prepare('UPDATE players SET profile = ?, ready = ? WHERE id = ?')
      .bind(JSON.stringify(profile), ready, me.id).run();
    return json({ ready: !!ready });
  }

  if (path === '/api/game/date' && method === 'PUT') {
    if (!me.is_organiser) throw new Fail('Only the organiser can change the reveal day.', 403);
    if (isRevealed(game)) throw new Fail('The Santas are already revealed, so the day is fixed.', 409);
    await db.prepare('UPDATE games SET exchange_date = ? WHERE id = ?').bind(revealDay(body.date, dayFromNow(game.drawn_at ? 0 : 1)), game.id).run();
    return json({ ok: true });
  }

  if (path === '/api/me/name' && method === 'PUT') {
    const name = text(body.name, 40);
    if (!name) throw new Fail('Tell us your name.');
    try {
      await db.prepare('UPDATE players SET name = ? WHERE id = ?').bind(name, me.id).run();
    } catch (e) {
      if (String(e).includes('UNIQUE')) throw new Fail('Someone in this group already uses that name.', 409);
      throw e;
    }
    return json({ ok: true });
  }

  if (path === '/api/game/title' && method === 'PUT') {
    if (!me.is_organiser) throw new Fail('Only the organiser can rename the group.', 403);
    const title = text(body.title, 60);
    if (!title) throw new Fail('Give the group a name.');
    await db.prepare('UPDATE games SET title = ? WHERE id = ?').bind(title, game.id).run();
    return json({ ok: true });
  }

  // Everything goes: people, pages, pairings. Words go with their people (cascade).
  if (path === '/api/game' && method === 'DELETE') {
    if (!me.is_organiser) throw new Fail('Only the organiser can delete the group.', 403);
    await db.batch([
      db.prepare('DELETE FROM players WHERE game_id = ?').bind(game.id),
      db.prepare('DELETE FROM games WHERE id = ?').bind(game.id),
    ]);
    return json({ ok: true });
  }

  if (path === '/api/me/opened' && method === 'POST') {
    if (!game.drawn_at) throw new Fail('The names are not drawn yet.', 409);
    await db.prepare('UPDATE players SET opened_at = COALESCE(opened_at, CURRENT_TIMESTAMP) WHERE id = ?').bind(me.id).run();
    return json({ ok: true });
  }

  if (path === '/api/me/ideas' && method === 'PUT') {
    await db.prepare('UPDATE players SET ideas = ? WHERE id = ?').bind(text(body.ideas, 2000), me.id).run();
    return json({ ok: true });
  }

  const about = path.match(/^\/api\/words\/(\d+)$/);
  if (about && method === 'PUT') {
    const id = Number(about[1]);
    const them = id !== me.id && await db.prepare('SELECT id FROM players WHERE id = ? AND game_id = ?').bind(id, game.id).first();
    if (!them) throw new Fail('You can only describe other people in your group.', 404);
    const words = WORDS.filter((w) => Array.isArray(body.words) && body.words.includes(w));
    if (words.length > WORDS_MAX) throw new Fail(`Pick up to ${WORDS_MAX} words.`);
    await db.batch([
      db.prepare('DELETE FROM words WHERE by_id = ? AND about_id = ?').bind(me.id, id),
      ...words.map((w) => db.prepare('INSERT INTO words (by_id, about_id, word) VALUES (?, ?, ?)').bind(me.id, id, w)),
    ]);
    return json({ ok: true });
  }

  const removal = path.match(/^\/api\/players\/(\d+)$/);
  if (removal && method === 'DELETE') {
    if (!me.is_organiser) throw new Fail('Only the organiser can do that.', 403);
    const res = await db.prepare(
      `DELETE FROM players WHERE id = ? AND game_id = ? AND is_organiser = 0
       AND (SELECT drawn_at FROM games WHERE id = ?) IS NULL`
    ).bind(Number(removal[1]), game.id, game.id).run();
    if (!res.meta.changes) throw new Fail('That person cannot be removed now.', 409);
    return json({ ok: true });
  }

  if (path === '/api/draw' && method === 'POST') {
    if (!me.is_organiser) throw new Fail('Only the organiser can draw the names.', 403);
    if (game.drawn_at) throw new Fail('The names are already drawn.', 409);
    if (!game.exchange_date || game.exchange_date <= dayFromNow(0)) throw new Fail('Move the reveal day to tomorrow or later, then draw.');
    const { results } = await db.prepare('SELECT id, ready FROM players WHERE game_id = ? ORDER BY id').bind(game.id).all();
    if (results.length < MIN_PLAYERS) throw new Fail(`You need at least ${MIN_PLAYERS} people.`);
    if (results.some((p) => !p.ready)) throw new Fail('Some people have not finished their page yet.');
    const ids = results.map((p) => p.id);
    // One transaction. Every statement only applies if the group is still undrawn
    // and holds exactly the people we shuffled.
    const guard = `(SELECT drawn_at FROM games WHERE id = ?) IS NULL
      AND (SELECT group_concat(id) FROM (SELECT id FROM players WHERE game_id = ? ORDER BY id)) = ?`;
    const g = [game.id, game.id, ids.join(',')];
    const out = await db.batch([
      ...draw(ids).map(([from, to]) =>
        db.prepare(`UPDATE players SET gives_to = ? WHERE id = ? AND ${guard}`).bind(to, from, ...g)),
      db.prepare(`UPDATE games SET drawn_at = CURRENT_TIMESTAMP WHERE id = ? AND ${guard}`).bind(game.id, ...g),
    ]);
    if (!out.at(-1).meta.changes) throw new Fail('The group changed while drawing. Try again.', 409);
    return json({ ok: true });
  }

  throw new Fail('Not found', 404);
}

const GOODBYE = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Secret Santa has closed</title>
<body style="margin:0;min-height:100vh;display:grid;place-content:center;text-align:center;padding:24px;background:#11392f;color:#fbfcf8;font:18px/1.6 Georgia,serif">
<h1>🎁 Secret Santa has closed</h1>
<p>Thank you for giving something thoughtful.<br>All groups and names have been deleted.</p>
<p><a style="color:#f4b23e" href="${REPO}">The code is on GitHub</a></p>`;

const isClosed = (env) => dayFromNow(0) >= (env.END_DATE || CLOSES);

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    const isApi = pathname.startsWith('/api/');
    if (isClosed(env)) {
      if (isApi) return json({ error: 'Secret Santa has closed for the season.' }, 410);
      return new Response(GOODBYE, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
    }
    if (!isApi) return env.ASSETS.fetch(request);
    const db = meter(env.DB);
    try {
      if (pathname === '/api/status') return json({ full: await isFull(env.DB, env) });
      return await api(request, db, pathname, env);
    } catch (e) {
      if (e instanceof Fail) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: 'Something broke on our side. Try again.' }, 500);
    } finally {
      if (db.used.reads || db.used.writes) ctx.waitUntil(record(env.DB, db.used).catch(console.error));
    }
  },

  // Cron, just after the site closes: delete everything people typed.
  async scheduled(_event, env) {
    if (!isClosed(env)) return;
    await env.DB.batch(['words', 'players', 'games', 'usage'].map((t) => env.DB.prepare(`DELETE FROM ${t}`)));
  },
};
