import assert from 'node:assert/strict';
const base = process.argv[2] || 'http://localhost:8787';
async function call(path, method = 'GET', body, token) {
  const res = await fetch(base + path, { method, headers: token ? { authorization: `Bearer ${token}` } : {}, body: body && JSON.stringify(body) });
  return [res.status, await res.json()];
}
const ist = (days) => new Date(Date.now() + 5.5 * 36e5 + days * 864e5).toISOString().slice(0, 10);
const [s, { token: org }] = await call('/api/games', 'POST', { title: 'E2E test', name: 'Asha', minBudget: 500, date: ist(10) });
assert.equal(s, 201);
const post = (date) => call('/api/games', 'POST', { title: 'E2E test', name: 'X', minBudget: 1, date }).then((r) => r[0]);
assert.equal(await post('2020-01-01'), 400, 'no past exchange day');
assert.equal(await post('2027-02-31'), 400, 'no made-up date');
assert.equal(await post(''), 400, 'reveal day is required');
const code = (await call('/api/me', 'GET', null, org))[1].game.code;
const tokens = [org];
for (const name of ['Bilal', 'Chitra']) tokens.push((await call(`/api/join/${code}`, 'POST', { name }))[1].token);
assert.equal((await call(`/api/join/${code}`, 'POST', { name: 'bilal' }))[0], 409, 'duplicate name');
assert.equal((await call('/api/draw', 'POST', {}, org))[0], 400, 'no draw before pages are written');
const picks = { music: ['Indie', 'Jazz', 'Not a real option'], out: ['Cafés', 'Beaches', 'Museums'], avoid: ['Mugs'] };
const put = (profile, t) => call('/api/me', 'PUT', { profile, photo: 'data:image/jpeg;base64,AAAA' }, t);
assert.equal((await put({ picks: { avoid: ['Mugs', 'Candles', 'Sweets', 'Perfume', 'Clothes'] } }, tokens[2]))[1].ready, false, 'only dislikes is not a page');
assert.equal((await put({ picks, interests: ['one two three four'] }, org))[0], 400, 'three words at most');
for (const t of tokens) assert.equal((await put({ picks, interests: ['<img onerror=x>'] }, t))[1].ready, true);
const mine = (await call('/api/me', 'GET', null, org))[1].me;
assert.deepEqual(mine.profile.picks.music, ['Indie', 'Jazz'], 'unknown options dropped');
assert.ok(!('photo' in mine), 'no photos');
assert.equal((await call('/api/me/opened', 'POST', {}, org))[0], 409, 'nothing to open before the draw');
assert.equal((await call('/api/draw', 'POST', {}, tokens[1]))[0], 403, 'only organiser draws');
const results = await Promise.all([call('/api/draw', 'POST', {}, org), call('/api/draw', 'POST', {}, org)]);
assert.deepEqual(results.map((r) => r[0]).sort(), [200, 409], 'draw happens once');
const ids = (await call('/api/me', 'GET', null, org))[1].players.map((p) => p.id);
const say = (t, id, words) => call(`/api/words/${id}`, 'PUT', { words }, t).then((r) => r[0]);
assert.equal(await say(org, ids[0], ['Funny']), 404, 'not about yourself');
assert.equal(await say(org, 999999, ['Funny']), 404, 'only your group');
assert.equal(await say(org, ids[1], ['Funny', 'Warm', 'Calm', 'Curious']), 400, 'three at most');
for (const [i, t] of tokens.entries()) for (const [j, id] of ids.entries()) if (i !== j) assert.equal(await say(t, id, ['Warm', 'Rude']), 200);
assert.deepEqual((await call('/api/me', 'GET', null, org))[1].said[ids[1]], ['Warm'], 'only listed words are kept');
const drawn = [];
for (const t of tokens) {
  const [, data] = await call('/api/me', 'GET', null, t);
  assert.notEqual(data.recipient.name, data.me.name);
  assert.ok(!JSON.stringify(data).includes('gives_to'));
  assert.ok(data.players.every((p) => !('token' in p)));
  assert.deepEqual(data.recipient.words, [{ word: 'Warm', count: 1 }], 'words arrive without names, minus my own');
  drawn.push(data.recipient.name);
}
assert.equal(new Set(drawn).size, 3);
assert.equal((await call('/api/me', 'GET', null, org))[1].me.opened, false, 'reading is not opening');
assert.equal((await call('/api/me/opened', 'POST', {}, org))[0], 200);
const [, summary] = await call('/api/mine', 'POST', { tokens: [org, tokens[1], '0'.repeat(32), 'junk'] });
assert.equal(summary.groups.length, 2, 'dead links left out');
assert.deepEqual(summary.groups.map((g) => g.opened).sort(), [false, true]);
assert.equal(summary.groups[0].names.length, 3);
assert.ok(!JSON.stringify(summary).includes('gives_to'));
assert.equal((await call(`/api/join/${code}`, 'POST', { name: 'Late' }))[0], 409, 'closed after draw');
assert.equal((await call('/api/me', 'GET', null, 'nope'))[0], 401);
const setDay = (date, t) => call('/api/game/date', 'PUT', { date }, t).then((r) => r[0]);
const view = async () => Promise.all(tokens.map(async (t) => (await call('/api/me', 'GET', null, t))[1]));
assert.ok((await view()).every((d) => d.santa === null && !d.game.revealed), 'no Santa before the day');
assert.equal(await setDay(ist(0), tokens[1]), 403, 'only the organiser');
assert.equal(await setDay(ist(-1), org), 400, 'not into the past');
assert.equal(await setDay(ist(5), org), 200);
assert.equal(await setDay(ist(0), org), 200);
const after = await view();
for (const d of after) {
  const giver = after.find((o) => o.recipient.name === d.me.name);
  assert.equal(d.santa, giver.me.name, 'each person sees exactly who drew them');
}
assert.equal(await setDay(ist(5), org), 409, 'no un-revealing');
// No draw on the reveal day itself, and nothing past the closing date.
const make = (date) => call('/api/games', 'POST', { title: 'E2E test', name: 'Asha', minBudget: 500, date });
assert.equal((await make(ist(0)))[0], 400, 'reveal day must leave time to draw');
assert.equal((await make('2027-01-10'))[0], 400, 'not past the closing date');
assert.equal((await call('/api/status'))[1].full, false);
const [, early] = await make(ist(3));
assert.equal((await call('/api/game/date', 'PUT', { date: ist(0) }, early.token))[0], 400, 'before the draw, today is too soon');
// Renaming, then deleting a drawn group.
assert.equal((await call('/api/me/name', 'PUT', { name: 'asha ' }, tokens[1]))[0], 409, 'no duplicate names');
assert.equal((await call('/api/me/name', 'PUT', { name: 'Renamed' }, tokens[1]))[0], 200);
assert.equal((await call('/api/game/title', 'PUT', { title: 'x' }, tokens[1]))[0], 403);
assert.equal((await call('/api/game/title', 'PUT', { title: 'E2E test' }, org))[0], 200);
assert.equal((await call('/api/game', 'DELETE', null, tokens[1]))[0], 403, 'only organiser deletes');
assert.equal((await call('/api/game', 'DELETE', null, org))[0], 200);
for (const t of tokens) assert.equal((await call('/api/me', 'GET', null, t))[0], 401, 'every link is dead');
console.log('e2e ok');
