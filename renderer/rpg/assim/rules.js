// Assimilação: contas puras do sistema (dados com símbolos, testes, Cabo de Guerra, Saúde, experiência e ficha).
// Símbolos: A = Sucesso, B = Adaptação, C = Pressão. Sem tela nem rede: testado em tests/assim-unit.mjs.
// Os textos do livro ficam em rpg-assim.json, sempre em resumo com palavras nossas.
import { rid } from '../rules.js';

export { rid };
export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export const int = (v, d = 0) => (Number.isFinite(+v) && v !== '' && v != null ? Math.trunc(+v) : d);
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
const clone = (o) => JSON.parse(JSON.stringify(o));

export const INST = [
  ['inf', 'Influência', 'Convencer, liderar e cativar'], ['per', 'Percepção', 'Notar o que está em volta'], ['pot', 'Potência', 'Força, impulso e vigor'],
  ['rea', 'Reação', 'Reflexo e agilidade'], ['res', 'Resolução', 'Resistir no corpo e na mente'], ['sag', 'Sagacidade', 'Raciocinar e ligar os pontos'],
].map(([id, n, x]) => ({ id, n, x, g: 'inst' }));
export const CON = [
  ['bio', 'Biologia', 'Seres vivos e a Assimilação'], ['eru', 'Erudição', 'História, línguas e cultura'], ['eng', 'Engenharia', 'Máquinas e construções'],
  ['geo', 'Geografia', 'Terreno, clima e mapas'], ['med', 'Medicina', 'Tratar feridas e doenças'], ['seg', 'Segurança', 'Vigiar, proteger e prevenir'],
].map(([id, n, x]) => ({ id, n, x, g: 'con' }));
export const PRA = [
  ['arm', 'Armas', 'Lutar armado, de perto ou de longe'], ['atl', 'Atletismo', 'Correr, escalar, nadar e lutar'], ['exp', 'Expressão', 'Falar, atuar e fazer arte'],
  ['fur', 'Furtividade', 'Sumir de vista e agir sem ser notado'], ['man', 'Manufaturas', 'Criar e consertar'], ['sob', 'Sobrevivência', 'Rastrear, caçar e se virar no mato'],
].map(([id, n, x]) => ({ id, n, x, g: 'pra' }));
export const APT = [...CON, ...PRA];
export const APT_BY = Object.fromEntries([...INST, ...APT].map((a) => [a.id, a]));
export const nameOf = (id) => APT_BY[id]?.n || id;

// ------------------------------------------------------------ dados
const D10 = ['', '', 'C', 'C', 'BC', 'A', 'AA', 'AB', 'ABC', 'AAC'];
export const FACES = { 6: ['', '', 'C', 'C', 'BC', 'A'], 10: D10, 12: [...D10, 'ABBC', 'CC'] };
export const SYM = { A: ['Sucesso', 'Sucessos'], B: ['Adaptação', 'Adaptações'], C: ['Pressão', 'Pressões'] };
let rnd = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
export const setRandom = (fn) => { rnd = fn; }; // só para os testes
export const pick = (l) => l[rnd(l.length)];
export const rollDie = (s) => ({ s, f: pick(FACES[s]) });
export const rollPool = (list) => list.map(rollDie);
export const rollD = (d6 = 0, d10 = 0, d12 = 0) => rollPool([...Array(d6).fill(6), ...Array(d10).fill(10), ...Array(d12).fill(12)]);
export const count = (faces) => {
  const r = { A: 0, B: 0, C: 0 };
  for (const f of faces) for (const ch of typeof f === 'string' ? f : f.f) r[ch]++;
  return r;
};
export const symbols = (faces) => faces.reduce((s, x) => s + (typeof x === 'string' ? x : x.f).length, 0); // dano: cada símbolo vale 1
export const symText = (r) => ['A', 'B', 'C'].filter((k) => r[k]).map((k) => `${r[k]} ${SYM[k][r[k] > 1 ? 1 : 0]}`).join(', ') || 'nada';
export const poolText = (list) => [6, 10, 12].map((s) => [s, list.filter((x) => (x.s || x) === s).length]).filter((x) => x[1]).map(([s, n]) => `${n}d${s}`).join(' + ') || 'nenhum dado';

// ------------------------------------------------------------ ficha: valores que dependem de outros
export const PTS = { inst: 3, instMax: 3, apt: 7, aptMax: 2, xp: 7 }; // criação
export const isMut = (D, m) => D?.cartas?.find((c) => c.id === m.c)?.m[m.i] || null;
export const mutLive = (D, d) => d.mut.map((m) => ({ m, card: D?.cartas?.find((c) => c.id === m.c), mu: isMut(D, m) })).filter((x) => x.mu && !mutGone(x.mu, x.m));
export const pressOf = (cost) => count([cost]).C;
// inoportuna com todas as Pressões anuladas por Clareza: o efeito acabou
export const mutGone = (mu, m) => m.c.startsWith('ino-') && (m.k || 0) >= pressOf(mu.c);
// pressões que pesam no Teste de Assimilação: só as que ainda restam nas Inoportunas
export const inopC = (D, d) => d.mut.reduce((s, m) => { const mu = m.c.startsWith('ino-') ? isMut(D, m) : null; return s + (mu ? Math.max(0, pressOf(mu.c) - (m.k || 0)) : 0); }, 0);
// mudanças permanentes de nível vindas das mutações ("st rea+1")
export const statMods = (D, d) => {
  const r = {};
  for (const { mu } of mutLive(D, d)) for (const e of parseFx(mu.fx)) if (e.st) r[e.st] = (r[e.st] || 0) + e.n;
  return r;
};
export const levelOf = (D, d, id) => Math.max(0, (id in d.inst ? d.inst[id] : d.apt[id] || 0) + (statMods(D, d)[id] || 0));
export const detOf = (d) => 10 - d.ass; // nível de Determinação
export const perLevel = (D, d) => 1 + levelOf(D, d, 'pot') + levelOf(D, d, 'res') + (statMods(D, d).sau || 0);
export const hpMax = (D, d) => 6 * perLevel(D, d);
export const HP = [
  [0, 'Morte', 'Sem pontos de Saúde.'],
  [1, 'Incapacitação', 'Inconsciente. Falar custa 1 Determinação por rodada, e agir exige duas Adaptações. Só recupera com tratamento.'],
  [2, 'Debilitação', 'Testes perdem dois Sucessos e agir custa 1 Determinação. Só recupera com tratamento.'],
  [3, 'Ferimentos', 'Testes perdem um Sucesso. Recupera por semana.'],
  [4, 'Laceração', 'Testes perdem um Sucesso. Recupera por semana.'],
  [5, 'Escoriação', 'Sem penalidade. Recupera a cada repouso completo.'],
  [6, 'Saudável', 'Sem penalidade. Recupera a cada repouso completo.'],
];
export const hpLevel = (D, d) => (d.sp <= 0 ? 0 : clamp(Math.ceil(d.sp / perLevel(D, d)), 1, 6));
const hasMut = (D, d, c, i) => mutLive(D, d).some((x) => x.m.c === c && x.m.i === i);
const hasCar = (d, id) => d.car.some((c) => c.id === id);
export const hpPenalty = (D, d) => {
  const l = hpLevel(D, d);
  const n = l === 4 && hasMut(D, d, 'evo-8', 0) ? 0 : l === 3 || l === 4 ? 1 : l === 2 || l === 1 ? 2 : 0;
  return hasMut(D, d, 'ino-a', 5) ? n * 2 : n;
};
// quanto a Recuperação devolve (Potência + 1, mais o que as mutações e características dão)
export const healOf = (D, d) => {
  let n = levelOf(D, d, 'pot') + 1 + (hasCar(d, 'recuperacao-rapida') ? 2 : 0) + (hasMut(D, d, 'ada-k', 0) ? 1 : 0);
  if (hasMut(D, d, 'evo-8', 3)) n *= 2;
  if (hasMut(D, d, 'ino-9', 3)) n = Math.ceil(n / 2);
  return n;
};

// ------------------------------------------------------------ efeitos das mutações e características nos testes
// "quando efeito modo": quando = aptidões separadas por vírgula, "con" (Conhecimentos) ou "*" (qualquer teste).
// modo: vazio = sempre; "?" = depende da situação; "e2"/"d1" = custa Assimilação/Determinação (e o jogador liga).
export function parseFx(fx) {
  return String(fx || '').split(';').map((s) => s.trim()).filter(Boolean).map((s) => {
    const [w, ef, mode = ''] = s.split(' ');
    if (w === 'st') { const m = ef.match(/^([a-z]+)([+-]\d+)$/); return { st: m[1], n: +m[2] }; }
    const cost = mode.match(/([ed])(\d+)/);
    return { on: w.split(','), ef, situ: mode.includes('?'), ...(cost ? { cost: { k: cost[1], n: +cost[2] } } : {}) };
  });
}
export const fxHits = (e, ids) => !e.st && e.on.some((w) => w === '*' || ids.includes(w) || (w === 'con' && ids.some((i) => CON.some((c) => c.id === i))));
// tudo o que pode entrar neste teste; auto = já vem ligado
export function effectsFor(D, d, ids) {
  const out = [];
  const push = (src, key, x) => parseFx(x.fx).forEach((e, i) => { if (fxHits(e, ids)) out.push({ key: `${key}:${i}`, src, n: x.n, x: x.x, ef: e.ef, cost: e.cost || null, auto: !e.situ && !e.cost }); });
  for (const { m, mu } of mutLive(D, d)) push('mut', `${m.c}.${m.i}`, mu);
  for (const c of d.car) { const q = D?.carac?.find((x) => x.id === c.id); if (q?.fx) push('car', q.id, q); }
  return out;
}
export const fxLabel = (ef) => {
  let m;
  if ((m = ef.match(/^k\+(\d)$/))) return `mantém +${m[1]} dado${m[1] > 1 ? 's' : ''}`;
  if ((m = ef.match(/^k-(\d)$/))) return `mantém −${m[1]} dado`;
  if (ef === 'k=1') return 'mantém só 1 dado';
  if (ef === 'd6>d10') return 'd6 viram d10';
  if (ef === 'd10>d6') return 'd10 viram d6';
  if (ef === 'p>d12') return 'Furtividade em d12';
  if (ef === 'inst=E') return 'Assimilação no lugar do Instinto';
  if (ef === 'dados+per') return 'soma os dados de Percepção';
  if (ef === 'saude') return 'ignora a Saúde';
  if (ef === 'B>A') return '1 Adaptação vira Sucesso';
  if (ef === 'B>>A') return 'Adaptações viram Sucessos';
  if (ef === 'A>C') return '1 Sucesso vira Pressão';
  if (ef === '-CCCCCC') return 'anula as Pressões';
  return [...ef.matchAll(/([+-])([ABC]+)/g)].map(([, s, l]) => `${s === '+' ? '+' : '−'}${l.length} ${SYM[l[0]][l.length > 1 ? 1 : 0]}`).join(', ');
};

// ------------------------------------------------------------ teste
// o: { inst, inst2, apt, instinto, det, oc, ev, fx: [efeitos ligados], pers (perseverar: ignora a Saúde), kx (dados a mais) }
export function buildTest(D, d, o) {
  const lv = (id) => levelOf(D, d, id);
  const has = (ef) => o.fx?.some((e) => e.ef === ef);
  const six = (has('inst=E') ? d.ass : lv(o.inst)) + (o.instinto && o.inst2 ? lv(o.inst2) : 0) + (has('dados+per') ? lv('per') : 0);
  const ten = o.instinto ? 0 : o.apt ? lv(o.apt) : 0;
  let pool = [...Array(six).fill(o.instinto ? 12 : 6), ...Array(ten).fill(has('p>d12') && o.apt === 'fur' ? 12 : 10)];
  if (o.ev && d.car.some((c) => c.id === 'antecedente-marcante')) pool.push(10);
  if (has('d6>d10')) pool = pool.map((s) => (s === 6 ? 10 : s));
  if (has('d10>d6')) pool = pool.map((s) => (s === 10 ? 6 : s));
  let keep = 1 + (o.oc ? 1 : 0) + (o.ev ? 1 : 0) + (o.det ? 1 : 0) + (o.instinto ? 1 : 0) + int(o.kx);
  const mods = { A: 0, B: 0, C: 0 };
  let conv = 0, spasm = 0, noSaude = !!o.pers;
  for (const e of o.fx || []) {
    let m;
    if ((m = e.ef.match(/^k([+-]\d)$/))) keep += +m[1];
    else if (e.ef === 'B>A') conv += 1;
    else if (e.ef === 'B>>A') conv = 99;
    else if (e.ef === 'A>C') spasm = 1;
    else if (e.ef === 'saude') noSaude = true;
    else if (/^([+-][ABC]+)+$/.test(e.ef)) for (const [, s, l] of e.ef.matchAll(/([+-])([ABC]+)/g)) mods[l[0]] += (s === '+' ? 1 : -1) * l.length;
  }
  keep = has('k=1') ? 1 : clamp(keep, 1, 4);
  const pen = noSaude ? 0 : hpPenalty(D, d);
  mods.A -= pen;
  const cost = { d: (o.det ? 1 : 0) + (o.pers ? 1 : 0), e: 0 };
  if (o.instinto && !hasMut(D, d, 'ada-7', 3)) { if (d.ap > 0) cost.e += 1; else cost.d += 2; }
  for (const e of o.fx || []) if (e.cost) cost[e.cost.k] += e.cost.n;
  if (hasMut(D, d, 'evo-k', 5)) cost.e = 0;
  return { pool, keep: Math.min(keep, Math.max(1, pool.length)), mods, conv, spasm, pen, cost };
}
// o resultado: os dados mantidos + o que as mutações somam ou tiram + o que o jogador trocou
// use: { ba: Adaptações que viram Sucesso, bc: Adaptações que anulam Pressão, pen: Adaptação gasta para ignorar uma Penalidade }
export function finish(dice, kept, { mods = {}, conv = 0, spasm = 0, instinto = false } = {}, use = {}) {
  const r = count(kept.map((i) => dice[i]).filter(Boolean));
  for (const k of ['A', 'B', 'C']) r[k] = Math.max(0, r[k] + int(mods[k]));
  if (spasm && r.A >= 2) { r.A--; r.C++; }
  const ba = clamp(int(use.ba), 0, Math.min(conv, r.B));
  r.A += ba; r.B -= ba;
  const bc = instinto ? 0 : clamp(int(use.bc), 0, Math.min(r.B, r.C));
  r.B -= bc; r.C -= bc;
  return { ...r, ba, bc };
}
// dados que mais ajudam: primeiro os Sucessos, depois menos Pressão, depois mais Adaptação
export const bestKeep = (dice, n) => dice.map((x, i) => ({ i, ...count([x]) })).sort((a, b) => b.A * 10 - b.C * 4 + b.B * 3 - (a.A * 10 - a.C * 4 + a.B * 3)).slice(0, n).map((x) => x.i);
export const DIF = [[1, 'Simples'], [2, 'Difícil'], [3, 'Extrema']];
export const PRESS = ['', 'Incômodo leve', 'Consequência que pesa na cena', 'Consequência séria, muda a história', 'Consequência grave e permanente', 'Consequência gravíssima', 'Consequência devastadora'];

// ------------------------------------------------------------ Cabo de Guerra
export const assRoll = (d) => rollD(0, 1, d.ass);
// perde pontos de Determinação: sem pontos, desce um nível e a Assimilação sobe (e começa uma mutação)
export function loseDet(d, n) {
  const o = clone(d);
  let up = 0;
  for (let i = 0; i < n && !o.lost; i++) {
    if (o.dp > 0) o.dp--;
    else {
      o.ass++;
      up++;
      if (o.ass >= 10) { o.ass = 10; o.dp = 0; o.lost = true; break; }
      o.dp = detOf(o); // o nível de baixo começa cheio, mas preso até a mutação acabar
      o.ap = Math.min(o.ass, o.ap + 1);
      o.pend = { st: 'teste' };
    }
  }
  return { d: o, up };
}
export const canSpendDet = (d, n = 1) => d.dp >= n && !d.pend && !d.lost;
// o teste de Assimilação que veio de uma queda de nível: guarda o saldo e sorteia as cartas
export function assTest(D, d, dice, { clear = false } = {}) {
  const r = count(dice);
  if (clear) r.C = 0;
  const total = r.C + inopC(D, d);
  const lost = total >= 10;
  return { r, total, lost, pend: { st: 'cartas', A: r.A, B: r.B, C: r.C, hand: lost ? [] : drawCards(D, r) } };
}
export function drawCards(D, r) {
  const take = (t, n) => {
    const l = D.cartas.filter((c) => c.t === t).map((c) => c.id);
    const o = [];
    while (o.length < n && l.length) o.push(l.splice(rnd(l.length), 1)[0]);
    return o;
  };
  return [...take('evo', r.A), ...take('ada', r.B), ...take('ino', r.C)];
}
export const canBuyMut = (D, d, cid, i) => {
  const mu = isMut(D, { c: cid, i });
  if (!mu || !d.pend || d.pend.st !== 'cartas') return 'Sem mutação em andamento';
  if (d.mut.some((m) => m.c === cid && m.i === i)) return 'Você já tem';
  if (mu.e && d.ass < mu.e) return `Pede Assimilação ${mu.e}`;
  const c = count([mu.c]);
  return ['A', 'B', 'C'].some((k) => c[k] > d.pend[k]) ? 'Faltam símbolos' : '';
};
export function buyMut(D, d, cid, i) {
  if (canBuyMut(D, d, cid, i)) return d;
  const o = clone(d);
  const c = count([isMut(D, { c: cid, i }).c]);
  for (const k of ['A', 'B', 'C']) o.pend[k] -= c[k];
  o.mut.push({ c: cid, i });
  o.sp = Math.min(o.sp + Math.max(0, hpMax(D, o) - hpMax(D, d)), hpMax(D, o)); // níveis de Saúde maiores já vêm cheios
  return o;
}
export const rest = (D, d, kind = 'dia') => {
  const o = clone(d);
  const l = hpLevel(D, o);
  if (kind === 'dia') { if (!o.pend) o.dp = Math.min(detOf(o), o.dp + (1 + levelOf(D, o, 'res')) * (hasMut(D, o, 'ada-10', 1) && o.sp >= hpMax(D, o) ? 2 : 1)); o.ap = o.ass; }
  if (l >= 5 ? kind === 'dia' : l >= 3 || (l === 2 && hasMut(D, o, 'evo-8', 1)) ? kind === 'semana' : kind === 'trat' && l > 0) o.sp = Math.min(hpMax(D, o), o.sp + healOf(D, o));
  return o;
};
export const endScene = (D, d) => ({ ...d, ap: d.ass, sp: hasMut(D, d, 'evo-8', 4) && d.sp > 0 ? Math.min(hpMax(D, d), d.sp + levelOf(D, d, 'res') + levelOf(D, d, 'pot')) : d.sp });

// ------------------------------------------------------------ experiência e requisitos
export const costUp = (d, id) => (id in d.inst ? 3 * (d.inst[id] + 1) : 2 * ((d.apt[id] || 0) + 1));
export const reqOk = (D, d, r) => !r || r.split(' ').every((p) => p.split('/').some((q) => { const m = q.match(/^([a-zA-Z]+)(\d)$/); return !m || (m[1] === 'E' ? d.ass : levelOf(D, d, m[1])) >= +m[2]; }));
export const reqText = (r) => (r ? r.split(' ').map((p) => p.split('/').map((q) => { const m = q.match(/^([a-zA-Z]+)(\d)$/); return `${m[1] === 'E' ? 'Assimilação' : nameOf(m[1])} ${m[2]}`; }).join(' ou ')).join(', ') : '');
export const budget = (d) => ({
  inst: PTS.inst - Object.values(d.inst).reduce((s, v) => s + v - 1, 0),
  apt: PTS.apt - Object.values(d.apt).reduce((s, v) => s + v, 0) + (d.xa || 0),
});
export const valueOf = (d6, d10, d12) => d6 + 2 * d10 + 3 * d12;
export const NIVEL = [['Iniciante', 3, 1, 2, 1], ['Intermediário', 6, 2, 4, 2], ['Avançado', 9, 3, 6, 3], ['Épico', 12, 4, 8, 4]];
export const DIFJOGO = [['Exploração', 0], ['Sofrimento', 1], ['Desastre', 2], ['Colapso', 3]];

// ------------------------------------------------------------ equipamento
export const QUAL = ['Quebrado', 'Defeituoso', 'Comprometido', 'Padrão', 'Reforçado', 'Superior', 'Obra-prima'];
export const ESC = ['Abundante', 'Corriqueiro', 'Comum', 'Incomum', 'Atípico', 'Raro', 'Quase extinto'];
export const wearNeed = (i) => Math.max(1, i.ql + (i.tr?.includes('duravel') ? 1 : 0) - (i.tr?.includes('fragil') ? 1 : 0));
export function wear(i, n = 1) {
  const o = { ...i };
  for (let k = 0; k < n && o.ql > 0; k++) { o.pr = (o.pr || 0) + 1; if (o.pr >= wearNeed(o)) { o.ql--; o.pr = 0; } }
  return o;
}
export const slotsOf = (i) => (i.tr?.includes('discreto') ? 0 : i.tr?.includes('pesado') ? 2 : 1);
export const loadOf = (d) => ({ corpo: d.inv.filter((i) => i.on).reduce((s, i) => s + slotsOf(i), 0), mochila: d.inv.filter((i) => !i.on).reduce((s, i) => s + slotsOf(i), 0), corpoMax: 3, mochilaMax: 6 + 2 * d.inv.reduce((s, i) => s + (i.tr || []).filter((t) => t === 'espacoso').length, 0) });
export const toItem = (n, esc = 2, tr = [], x = '') => ({ n, ql: 3, pr: 0, es: esc, ...(tr.length ? { tr } : {}), ...(x ? { x } : {}) });

// ------------------------------------------------------------ ficha
export const GER = [['pre', 'Antes do Colapso', 'Lembra do mundo antigo'], ['col', 'Geração do Colapso', 'Cresceu enquanto tudo caía'], ['pos', 'Depois do Colapso', 'Só conhece o mundo assimilado']];
export const newChar = (name = '') => ({
  name, player: '', on: false, conds: [], oc: '', ev: '', ger: 'pos', idade: '', prop: ['', '', ''], inst: Object.fromEntries(INST.map((a) => [a.id, 1])), apt: Object.fromEntries(APT.map((a) => [a.id, 0])),
  ass: 1, dp: 9, ap: 1, sp: 18, xp: PTS.xp, xpt: 0, car: [], inv: [], mut: [], us: { oc: 0, ev: 0 }, notes: '', hist: '',
});
// limpa uma ficha vinda de fora (backup, arquivo, outro servidor): campo a campo, com limites
export function cleanChar(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const d = {
    name: str(r.name, 60), player: str(r.player, 60), on: !!r.on, conds: (Array.isArray(r.conds) ? r.conds : []).filter((x) => CONDS.some((c) => c.id === x)).slice(0, 12),
    oc: str(r.oc, 80), ev: str(r.ev, 300), ger: GER.some((g) => g[0] === r.ger) ? r.ger : 'pos', idade: str(String(r.idade ?? ''), 12), prop: [0, 1, 2].map((i) => str(r.prop?.[i], 200)),
    inst: Object.fromEntries(INST.map((a) => [a.id, clamp(int(r.inst?.[a.id], 1), 0, 6)])), apt: Object.fromEntries(APT.map((a) => [a.id, clamp(int(r.apt?.[a.id]), 0, 6)])),
    ass: clamp(int(r.ass, 1), 1, 10), xp: clamp(int(r.xp), 0, 999), xpt: clamp(int(r.xpt), 0, 9999), notes: str(r.notes, 6000), hist: str(r.hist, 6000),
    car: (Array.isArray(r.car) ? r.car : []).filter((c) => /^[a-z0-9-]{1,40}$/.test(c?.id || '')).slice(0, 40).map((c) => ({ id: c.id, ...(c.x ? { x: str(c.x, 60) } : {}) })),
    mut: (Array.isArray(r.mut) ? r.mut : []).filter((m) => /^(evo|ada|ino|sin)-(a|j|q|k|\d{1,2})$/.test(m?.c || '') && int(m.i, -1) >= 0 && int(m.i) < 6).slice(0, 60).map((m) => ({ c: m.c, i: int(m.i), ...(int(m.k) > 0 ? { k: clamp(int(m.k), 0, 6) } : {}) })),
    inv: (Array.isArray(r.inv) ? r.inv : []).filter((i) => str(i?.n, 60)).slice(0, 60).map(cleanItem),
    us: { oc: r.us?.oc ? 1 : 0, ev: r.us?.ev ? 1 : 0 },
  };
  d.dp = clamp(int(r.dp, detOf(d)), 0, detOf(d));
  d.ap = clamp(int(r.ap, d.ass), 0, d.ass);
  d.sp = clamp(int(r.sp, 6 * (1 + d.inst.pot + d.inst.res)), 0, 200);
  if (int(r.xa)) d.xa = clamp(int(r.xa), 0, 60);
  if (r.lost) d.lost = true;
  if (r.pend && typeof r.pend === 'object') {
    const n = (k) => clamp(int(r.pend[k]), 0, 40);
    d.pend = r.pend.st === 'cartas' ? { st: 'cartas', A: n('A'), B: n('B'), C: n('C'), hand: (Array.isArray(r.pend.hand) ? r.pend.hand : []).filter((x) => /^(evo|ada|ino|sin)-[a-z0-9]{1,2}$/.test(x)).slice(0, 40) } : { st: 'teste' };
  }
  for (const k of ['img', 'body', 'simg']) if (typeof r[k] === 'string' && /^[\w:./-]{1,120}$/.test(r[k])) d[k] = r[k];
  if (r.tkf) d.tkf = true;
  for (const k of ['iz', 'ix', 'iy']) if (Number.isFinite(r[k])) d[k] = clamp(r[k], -10, 10); // ajuste da imagem
  return d;
}
export function cleanItem(i) {
  return { n: str(i.n, 60), ql: clamp(int(i.ql, 3), 0, 6), pr: clamp(int(i.pr), 0, 8), es: clamp(int(i.es, 2), 0, 6), ...(i.on ? { on: 1 } : {}), ...(Array.isArray(i.tr) && i.tr.length ? { tr: i.tr.filter((t) => /^[a-z]{1,14}$/.test(t)).slice(0, 8) } : {}), ...(i.x ? { x: str(i.x, 300) } : {}), ...(typeof i.img === 'string' && /^[\w:./-]{1,120}$/.test(i.img) ? { img: i.img } : {}) };
}
export const CONDS = [
  { id: 'suscetivel', n: 'Suscetível', x: 'Sem Determinação: a próxima perda faz a Assimilação avançar.' }, { id: 'caido', n: 'Caído', x: 'No chão.' }, { id: 'preso', n: 'Preso', x: 'Agarrado ou amarrado.' },
  { id: 'escondido', n: 'Escondido', x: 'Fora da vista dos outros.' }, { id: 'penalidade', n: 'Penalidade', x: 'Um Sucesso a menos nos testes.' }, { id: 'doente', n: 'Doente', x: 'Mantém um dado a menos no Instinto afetado.' },
  { id: 'exposto', n: 'Exposto', x: 'Sofrendo com calor, frio ou veneno.' }, { id: 'neutralizado', n: 'Neutralizado', x: 'Fora da cena.' },
];

// ------------------------------------------------------------ conflito (partitura)
const cost3 = (c) => count([String(c || '')]);
export const obCost = (o, np) => Math.max(1, o.b + o.i * Math.max(0, np - 1) + int(o.aj)); // o custo cresce por pessoa além da primeira
export const atReady = (a) => { const c = cost3(a.c), g = a.g || {}; return ['A', 'B', 'C'].every((k) => (g[k] || 0) >= c[k]) && a.c !== ''; };
export const atPay = (a) => { const c = cost3(a.c), g = a.g || {}; return { ...a, us: (a.us || 0) + 1, g: Object.fromEntries(['A', 'B', 'C'].map((k) => [k, Math.max(0, (g[k] || 0) - c[k])])) }; };
export const newConflict = (m, np = 3) => ({ id: rid(6), n: m.n, x: m.x || '', np, rd: 1, d: [...m.d], dj: 0, cond: clone(m.cond || []), at: clone(m.at || []), ob: (m.ob || []).map((o) => ({ ...clone(o), id: rid(5), v: 0 })), am: (m.am || []).map((a) => ({ ...clone(a), id: rid(5), v: 0 })), ap: [] });
const cleanAt = (a) => ({ c: String(a?.c || '').replace(/[^ABC]/g, '').slice(0, 14), n: str(a?.n, 60), x: str(a?.x, 300), ...(a?.g ? { g: Object.fromEntries(['A', 'B', 'C'].map((k) => [k, clamp(int(a.g[k]), 0, 60)])) } : {}), ...(int(a?.us) ? { us: clamp(int(a.us), 0, 99) } : {}) });
const cleanDs = (d) => [0, 1, 2].map((i) => clamp(int(d?.[i]), 0, 20));
const arr = (v, n) => (Array.isArray(v) ? v : []).slice(0, n);
export const cleanConflict = (c) => ({
  id: rid(6),
  n: str(c?.n, 80) || 'Conflito', x: str(c?.x, 600), np: clamp(int(c?.np, 3), 1, 20), rd: clamp(int(c?.rd, 1), 1, 99), d: cleanDs(c?.d), dj: clamp(int(c?.dj), 0, 3), ap: [],
  cond: arr(c?.cond, 10).map((a) => ({ n: str(a?.n, 60), x: str(a?.x, 300) })), at: arr(c?.at, 14).map(cleanAt),
  ob: arr(c?.ob, 16).map((o) => ({ id: /^[\w-]{1,12}$/.test(o?.id || '') ? o.id : rid(5), p: o?.p ? 1 : 0, n: str(o?.n, 80), b: clamp(int(o?.b, 4), 1, 60), i: clamp(int(o?.i), 0, 20), x: str(o?.x, 300), v: clamp(int(o?.v), 0, 99), ...(int(o?.aj) ? { aj: clamp(int(o.aj), -30, 30) } : {}), ...(o?.hid ? { hid: 1 } : {}) })),
  am: arr(c?.am, 6).map((a) => ({ id: /^[\w-]{1,12}$/.test(a?.id || '') ? a.id : rid(5), n: str(a?.n, 60), x: str(a?.x, 300), d: cleanDs(a?.d), ob: [clamp(int(a?.ob?.[0], 4), 1, 60), clamp(int(a?.ob?.[1]), 0, 20)], v: clamp(int(a?.v), 0, 99), at: arr(a?.at, 10).map(cleanAt), ...(a?.off ? { off: 1 } : {}) })),
});
// aplica os investimentos de uma rolagem ao conflito. Só o Mestre chama, uma vez por rolagem (ap guarda as já somadas)
export function applyInvest(cf, recId, al) {
  if (cf.ap?.includes(recId)) return { cf, done: [] };
  const o = clone(cf);
  o.ap = [...(o.ap || []), recId].slice(-80);
  const done = [];
  const goal = (id) => o.ob.find((x) => x.id === id) || o.am.find((x) => x.id === id);
  const need = (g) => (Array.isArray(g.ob) ? obCost({ b: g.ob[0], i: g.ob[1], aj: g.aj }, o.np) : obCost(g, o.np));
  const put = (id, n) => { const g = goal(id); if (!g) return; const was = g.v >= need(g); g.v = clamp(g.v + n, 0, 99); if (!was && g.v >= need(g)) { done.push(g); if (Array.isArray(g.ob)) g.off = 1; } };
  for (const a of arr(al, 12)) {
    const n = clamp(int(a?.n), 0, 30);
    if (a?.k === 'ob' || a?.k === 'aj') put(a.o, n);
    else if (a?.k === 'mv' && goal(a.o)) { const m = Math.min(n, goal(a.o).v); goal(a.o).v -= m; put(a.o2, m); }
  }
  return { cf: o, done };
}
export const goalCost = (g, np) => (Array.isArray(g.ob) ? obCost({ b: g.ob[0], i: g.ob[1], aj: g.aj }, np) : obCost(g, np));

// ------------------------------------------------------------ refúgio e região
export const RES = ['agua', 'alim', 'plan', 'anim', 'made', 'mine', 'biom', 'comb', 'muni', 'medi', 'vest', 'mate'];
export const newRefuge = () => ({ n: 'Refúgio', niv: 3, pop: [2, 4], rmax: 20, res: Object.fromEntries(RES.map((k) => [k, 0])), mob: 0, def: 2, mor: 3, bel: 1, obras: [], sem: 0, x: '', rg: { n: '', bio: 'Floresta', tam: 2, per: 2, hab: 1, nat: 3, con: 2, des: 3, x: '' } });
export function cleanRefuge(r) {
  const b = newRefuge();
  const six = (v, d) => clamp(int(v, d), 0, 6);
  const rg = r?.rg || {};
  return {
    n: str(r?.n, 60) || b.n, niv: six(r?.niv, 3), pop: [clamp(int(r?.pop?.[0], 2), 0, 999), clamp(int(r?.pop?.[1], 4), 0, 999)], rmax: clamp(int(r?.rmax, 20), 0, 9999), res: Object.fromEntries(RES.map((k) => [k, clamp(int(r?.res?.[k]), 0, 9999)])),
    mob: clamp(int(r?.mob), 0, 99), def: six(r?.def, 2), mor: six(r?.mor, 3), bel: six(r?.bel, 1), sem: clamp(int(r?.sem), 0, 9999), x: str(r?.x, 2000), ...(r?.hid ? { hid: 1 } : {}),
    obras: arr(r?.obras, 40).map((o) => ({ n: str(o?.n, 60), po: clamp(int(o?.po), 0, 999), tot: clamp(int(o?.tot, 10), 1, 999) })).filter((o) => o.n),
    rg: { n: str(rg.n, 60), bio: str(rg.bio, 20), x: str(rg.x, 2000), ...Object.fromEntries(['tam', 'per', 'hab', 'nat', 'con', 'des'].map((k) => [k, six(rg[k], b.rg[k])])) },
  };
}
export const refugePts = (r) => r.pop[0] + RES.reduce((s, k) => s + r.res[k], 0) + r.mob + r.def + r.mor + r.bel + r.obras.filter((o) => o.po >= o.tot).length;
const built = (r, re) => r.obras.some((o) => o.po >= o.tot && re.test(o.n));
// uma semana: consome e diz o que faltou (cada falta é um gatilho de Crise)
export function week(r) {
  const o = clone(r);
  o.sem++;
  const falta = [];
  const eat = (k, n, name) => {
    if (n <= 0) return;
    if (k === 'made' && o.res.made < n) { // Combustível e Biomassa valem por 5 de Madeira
      for (const f of ['biom', 'comb']) while (o.res.made < n && o.res[f] > 0) { o.res[f]--; o.res.made += 5; }
    }
    if (o.res[k] < n) falta.push(name);
    o.res[k] = Math.max(0, o.res[k] - n);
  };
  const p = o.pop[0], fonte = built(o, /fonte de água/i);
  if (!fonte) eat('agua', p, 'Água');
  eat('alim', p, 'Alimento');
  eat('made', p, 'Madeira');
  if (o.sem % 52 === 0) eat('medi', p, 'Medicamentos');
  if (o.sem % 104 === 0) eat('vest', p, 'Vestuário');
  const crise = [...falta.map((x) => `faltou ${x}`)];
  if (o.pop[0] > o.pop[1]) crise.push('a População passou do limite');
  if (o.def < o.rg.per) crise.push('a Defesa é menor que o Perigo da região');
  return { r: o, falta, crise };
}
export const band = (n) => (n <= 1 ? 0 : Math.min(5, n - 1)); // 0-1, 2, 3, 4, 5, 6+
export const sickness = (dice) => { const r = count(dice); return { r, i: band(r.A + r.B + r.C), f: r.B > r.C ? 0 : r.B === r.C ? 1 : 2 }; };
export const SICK = [['Fraca', 1, 1], ['Mediana', 2, 1], ['Severa', 3, 2]];
export const drawEvents = (D, n = 3) => { const l = [...D.eventos]; const o = []; while (o.length < n && l.length) o.push(l.splice(rnd(l.length), 1)[0]); return o; };
