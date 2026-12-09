// Local demo data: every state of the game, once as organiser and once as a plain participant.
//   node seed-demo.mjs && npx wrangler d1 execute secret-santa --local --file=.demo.sql
// Wipes the LOCAL database first. Prints a link for each state.
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';

const day = (n) => new Date(Date.now() + 5.5 * 36e5 + n * 864e5).toISOString().slice(0, 10);
const PICKS = JSON.stringify({ interests: ['Pottery'], picks: { in: ['Films', 'Cooking', 'Puzzles'], out: ['Cafés', 'Bookshops'], drink: ['Chai', 'Chocolate'] } });
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const tok = (s) => createHash('md5').update(s).digest('hex');

// me: Mehul. ready/opened are per person; drawn rings everyone to the next person.
const STATES = [
  ['Host · just started', { host: 0, date: 20, drawn: 0, people: [['Mehul', 0]] }],
  ['Host · waiting for others', { host: 0, date: 20, drawn: 0, people: [['Mehul', 1], ['Asha', 1], ['Ravi', 0], ['Neha', 0]] }],
  ['Host · ready to draw', { host: 0, date: 20, drawn: 0, people: [['Mehul', 1], ['Asha', 1], ['Ravi', 1], ['Neha', 1]] }],
  ['Host · drawn, chit not opened', { host: 0, date: 20, drawn: 1, people: [['Mehul', 1], ['Asha', 1], ['Ravi', 1], ['Neha', 1]], opened: [] }],
  ['Host · drawn, chit opened', { host: 0, date: 20, drawn: 1, people: [['Mehul', 1], ['Asha', 1], ['Ravi', 1], ['Neha', 1]], opened: ['Mehul', 'Asha'] }],
  ['Host · reveal day (gift)', { host: 0, date: 0, drawn: 1, people: [['Mehul', 1], ['Asha', 1], ['Ravi', 1], ['Neha', 1]], opened: ['Mehul', 'Asha', 'Ravi', 'Neha'] }],
  ['Guest · page not filled, just me and the host', { host: 0, date: 20, drawn: 0, people: [['Asha', 1], ['Mehul', 0]] }],
  ['Guest · page done, waiting for the draw', { host: 0, date: 20, drawn: 0, people: [['Asha', 1], ['Mehul', 1], ['Ravi', 1]] }],
  ['Guest · drawn, chit not opened', { host: 0, date: 20, drawn: 1, people: [['Asha', 1], ['Mehul', 1], ['Ravi', 1], ['Neha', 1]], opened: ['Asha'] }],
  ['Guest · drawn, chit opened', { host: 0, date: 20, drawn: 1, people: [['Asha', 1], ['Mehul', 1], ['Ravi', 1], ['Neha', 1]], opened: ['Asha', 'Mehul'] }],
  ['Guest · reveal day (gift)', { host: 0, date: 0, drawn: 1, people: [['Asha', 1], ['Mehul', 1], ['Ravi', 1], ['Neha', 1]], opened: ['Asha', 'Mehul', 'Ravi', 'Neha'] }],
];

let sql = ['said', 'players', 'games', 'usage'].map((t) => `DELETE FROM ${t};`).join('\n') + '\n';
const links = [];
STATES.forEach(([label, g], gi) => {
  const id = gi + 1;
  sql += `INSERT INTO games (id, code, title, min_budget, exchange_date, drawn_at) VALUES (${id}, ${q(tok('g' + id).slice(0, 16))}, ${q(label)}, 500, ${q(day(g.date))}, ${g.drawn ? q(day(-1)) : 'NULL'});\n`;
  g.people.forEach(([name, ready], i) => {
    const pid = id * 10 + i + 1;
    const next = g.people[(i + 1) % g.people.length][0];
    const to = g.drawn ? id * 10 + ((i + 1) % g.people.length) + 1 : 'NULL';
    const opened = g.drawn && g.opened?.includes(name) ? q(day(-1)) : 'NULL';
    const isHost = i === g.host;
    sql += `INSERT INTO players (id, game_id, token, name, is_organiser, profile, ready, gives_to, opened_at) VALUES (${pid}, ${id}, ${q(tok(`${id}-${name}`))}, ${q(name)}, ${isHost ? 1 : 0}, ${q(ready ? PICKS : '{}')}, ${ready}, ${to}, ${opened});\n`;
    if (name === 'Mehul') links.push([label, `http://localhost:8787/#/p/${tok(`${id}-${name}`)}`]);
  });
  if (g.drawn) g.people.forEach(([, ], i) => { // the group's kind words about each person
    const by = id * 10 + ((i + 2) % g.people.length) + 1, about = id * 10 + i + 1;
    if (by !== about) sql += `INSERT INTO said (by_id, about_id, words) VALUES (${by}, ${about}, ${q(JSON.stringify(['Thoughtful', 'Funny']))});\n`;
  });
});
writeFileSync('.demo.sql', sql);
writeFileSync('.demo-links.json', JSON.stringify(links, null, 1));
console.log(links.map(([l, u]) => `${l}\n  ${u}`).join('\n'));
