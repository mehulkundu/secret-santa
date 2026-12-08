import assert from 'node:assert/strict';
import { draw } from './src/draw.js';
import { CATEGORIES, WORDS, EMOJI } from './shared/prompts.js';

for (const label of [...CATEGORIES.flatMap((c) => [c.title, ...c.options]), ...WORDS]) assert.ok(EMOJI[label], `no emoji for ${label}`);

for (let n = 3; n <= 60; n++) {
  for (let run = 0; run < 50; run++) {
    const ids = Array.from({ length: n }, (_, i) => i + 1);
    const next = new Map(draw(ids));
    assert.equal(new Set(next.values()).size, n, 'everyone receives exactly once');
    let at = 1, steps = 0;
    do { assert.notEqual(next.get(at), at); at = next.get(at); steps++; } while (at !== 1 && steps <= n);
    assert.equal(steps, n, 'one single loop');
  }
}
console.log('draw ok');
