// Seeded PRNG (mulberry32) so screenshot scenes and test runs are reproducible.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + next() * (hi - lo);
  next.int = (lo, hi) => Math.floor(next.range(lo, hi + 1));
  next.pick = (arr) => arr[Math.floor(next() * arr.length)];
  // Weighted pick: items with a numeric weight from weightOf(item).
  next.weighted = (items, weightOf) => {
    let total = 0;
    for (const it of items) total += Math.max(0, weightOf(it));
    if (total <= 0) return items[0];
    let roll = next() * total;
    for (const it of items) { roll -= Math.max(0, weightOf(it)); if (roll <= 0) return it; }
    return items[items.length - 1];
  };
  return next;
}

export function seedFromQuery(search) {
  const m = /[?&]seed=(\d+)/.exec(search || '');
  return m ? parseInt(m[1], 10) : (Date.now() % 2147483647);
}
