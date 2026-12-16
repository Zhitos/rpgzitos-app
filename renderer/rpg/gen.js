// Gerador de encontros e tesouro: contas puras (sem tela) sobre o compêndio do sistema.
// O "poder" de uma criatura é uma ESTIMATIVA do app (vida, defesa, dano e habilidades), não uma regra do livro:
// serve para o Mestre partir de um encontro razoável e ajustar à vontade.

const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const norm = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

// "10", "1d6+2", "2d6 + 3" -> dano médio
export function avgDamage(text) {
  const src = String(text || '').toLowerCase().replace(/\s+/g, '');
  let total = 0;
  for (const m of src.matchAll(/([+-]?)(?:(\d*)d(\d+)|(\d+))/g)) {
    const sign = m[1] === '-' ? -1 : 1;
    total += m[3] ? sign * (+(m[2] || 1)) * ((+m[3] + 1) / 2) : sign * +m[4];
  }
  return total;
}

export function monsterPower(m) {
  const dmg = Math.max(0, ...(m.atk || []).map((a) => avgDamage(a.d)));
  return +((m.pv || 0) / 12 + (m.df || 0) * 0.6 + dmg * 0.55 + (m.ab?.length || 0) * 0.8).toFixed(1);
}

export const DIFFS = [
  ['facil', 'Fácil', 0.5],
  ['medio', 'Médio', 0.8],
  ['dificil', 'Difícil', 1.1],
  ['mortal', 'Mortal', 1.5],
];
export const perHero = (lv) => 6 + 2.2 * clamp(lv, 1, 20);
export const budgetFor = ({ n, lv, diff }) => Math.round(Math.max(1, n) * perHero(lv) * (DIFFS.find((d) => d[0] === diff)?.[2] ?? 0.8));

// vários inimigos juntos pesam mais do que a soma deles
export function encounterCost(list) {
  const count = list.reduce((s, x) => s + x.q, 0);
  const sum = list.reduce((s, x) => s + x.q * monsterPower(x.m), 0);
  return +(sum * (1 + 0.1 * Math.max(0, count - 1))).toFixed(1);
}

const addTo = (list, m) => {
  const out = list.map((x) => ({ ...x }));
  const slot = out.find((x) => x.m === m);
  if (slot) slot.q++;
  else out.push({ m, q: 1 });
  return out;
};

// sorteia uma criatura principal e enche o resto do orçamento com mais dela ou de companheiras do mesmo tipo
export function buildEncounter(monsters, { budget, group = '', q = '', rng = Math.random, maxCount = 12 }) {
  const nq = norm(q);
  const pool = monsters.filter((m) => (!group || m.g === group) && (!nq || norm(m.n).includes(nq) || norm(m.g).includes(nq) || norm(m.kd).includes(nq)));
  const cands = pool.filter((m) => monsterPower(m) <= budget);
  if (!cands.length) return [];
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const main = pick(cands);
  let list = [{ m: main, q: 1 }];
  let count = 1;
  let remaining = [...cands];
  let guard = 0;
  while (remaining.length && count < maxCount && guard++ < 200) {
    const prefer = rng() < 0.6 ? remaining.filter((m) => m === main) : remaining.filter((m) => m.g === main.g);
    const m = pick(prefer.length ? prefer : remaining);
    const trial = addTo(list, m);
    if (encounterCost(trial) <= budget) {
      list = trial;
      count++;
    } else remaining = remaining.filter((x) => x !== m);
  }
  return list;
}

export const RICHNESS = [
  ['pobre', 'Pobre', 0.12],
  ['normal', 'Normal', 0.3],
  ['rico', 'Rico', 0.65],
];

export function priceOf(g) {
  const m = /\d[\d.]*/.exec(String(g?.$ || ''));
  return m ? parseInt(m[0].replace(/\./g, ''), 10) || 0 : 0;
}

// moedas e itens, proporcionais ao dinheiro que um personagem do nível tem ao começar
export function buildTreasure(D, { lv, rich = 'normal', rng = Math.random }) {
  const base = D.money?.[clamp(lv, 1, 20)] || 400;
  const f = RICHNESS.find((r) => r[0] === rich)?.[2] ?? 0.3;
  const coins = Math.max(5, Math.round((base * f * (0.6 + rng() * 0.8)) / 5) * 5);
  const cap = Math.round(base * f * 1.5);
  const pool = (D.gear || []).filter((g) => {
    const p = priceOf(g);
    return p > 0 && p <= cap && !/Armas Naturais|Transportes/i.test(g.g);
  });
  const n = rich === 'pobre' ? Math.floor(rng() * 2) : rich === 'normal' ? 1 + Math.floor(rng() * 2) : 2 + Math.floor(rng() * 3);
  const items = [];
  for (let i = 0; i < n && pool.length; i++) {
    const g = pool[Math.floor(rng() * pool.length)];
    const qty = /Muni/i.test(g.g) ? 5 + Math.floor(rng() * 16) : 1;
    const have = items.find((x) => x.n === g.n);
    if (have) have.q += qty;
    else items.push({ n: g.n, q: qty, g: g.g, price: priceOf(g) });
  }
  return { coins, items };
}

export const encounterText = (list) => list.map((x) => `${x.q}x ${x.m.n}`).join(', ');
export const treasureText = (t) => [`${t.coins} moedas`, ...t.items.map((i) => (i.q > 1 ? `${i.q}x ${i.n}` : i.n))].join(', ');
