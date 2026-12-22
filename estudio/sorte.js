// Sorteio com semente: a mesma semente sempre dá a mesma missão, a mesma arte e a mesma música.
export function hash(s) {
  let h = 2166136261;
  for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}
export function sorte(semente) {
  let a = hash(semente);
  const r = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.entre = (x, y) => x + r() * (y - x);
  r.int = (x, y) => Math.floor(r.entre(x, y + 1));
  r.um = (l) => l[Math.floor(r() * l.length)];
  r.varios = (l, n) => {
    const c = [...l];
    for (let i = c.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [c[i], c[j]] = [c[j], c[i]];
    }
    return c.slice(0, n);
  };
  r.chance = (p) => r() < p;
  return r;
}
export const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
