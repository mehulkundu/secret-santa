// Sattolo's shuffle: one single loop through everyone, so nobody can draw
// themselves and no two-three people end up in a closed circle of their own.
export function draw(ids, random = cryptoRandom) {
  const to = [...ids];
  for (let i = to.length - 1; i > 0; i--) {
    const j = random(i); // 0 <= j < i
    [to[i], to[j]] = [to[j], to[i]];
  }
  return ids.map((from, i) => [from, to[i]]);
}

function cryptoRandom(n) {
  const limit = 2 ** 32 - (2 ** 32 % n);
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return buf[0] % n;
}
