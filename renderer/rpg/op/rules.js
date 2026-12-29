// Regras de Ordem Paranormal RPG (livro v1.3 + Sobrevivendo ao Horror v1.2), sem nada de tela:
// ficha, valores derivados, testes com d20 (rola tantos d20 quanto o atributo e fica com o melhor), ataques, dano e rituais.
// O compêndio (origens, classes, rituais, ameaças…) vem de rpg-op.json; aqui só entram as contas.
// As regras do livro aparecem aqui como números e fórmulas; os textos do compêndio são resumos próprios.
import { norm, clamp, int, rid, die, rollDice, cellDist, metersBetween, flankers, CELL_M } from '../rules.js';

export { norm, clamp, int, rid, die, cellDist, metersBetween, flankers, CELL_M };

// ---------------------------------------------------------------- constantes
export const AT = [
  { id: 'a', n: 'Agilidade', s: 'AGI', c: '#4fd18b' },
  { id: 'f', n: 'Força', s: 'FOR', c: '#f05454' },
  { id: 'i', n: 'Intelecto', s: 'INT', c: '#3aa8f0' },
  { id: 'p', n: 'Presença', s: 'PRE', c: '#e6b84a' },
  { id: 'v', n: 'Vigor', s: 'VIG', c: '#b07cff' },
];
export const AT_BY = Object.fromEntries(AT.map((a) => [a.id, a]));
// elementos: n = nome, c = cor da etiqueta (a do livro), tx = cor do texto sobre ela, img = símbolo.
// Os elementos novos aprovados pelo Mestre entram aqui na hora (registerElements), sem sumir os do livro.
export const ELEM = {
  sangue: { n: 'Sangue', c: '#b5121b', tx: '#fff', img: 'rpg-op/elementos/sangue.webp', base: 1 },
  morte: { n: 'Morte', c: '#1d1d1d', tx: '#fff', img: 'rpg-op/elementos/morte.webp', base: 1 },
  conhecimento: { n: 'Conhecimento', c: '#c99a12', tx: '#1a1414', img: 'rpg-op/elementos/conhecimento.webp', base: 1 },
  energia: { n: 'Energia', c: '#9b2fc4', tx: '#fff', img: 'rpg-op/elementos/energia.webp', base: 1 },
  medo: { n: 'Medo', c: '#f1f1f1', tx: '#000', img: 'rpg-op/elementos/medo.webp', base: 1 },
};
// uniões de dois elementos: vêm de fábrica em toda campanha. Se a mesa criou um elemento com o mesmo nome, vale o da mesa.
export const UNIOES = Object.fromEntries([
  ['transmissao', 'Transmissão', '#12680b', ['conhecimento', 'energia']],
  ['intencao', 'Intenção', '#b03408', ['sangue', 'conhecimento']],
  ['assombracao', 'Assombração', '#08648c', ['morte', 'energia']],
  ['contemplacao', 'Contemplação', '#7a3024', ['sangue', 'morte']],
].map(([id, n, c, de]) => [id, { n, c, tx: '#fff', img: `rpg-op/elementos/${id}.webp`, ban: `rpg-op/ameacas/banner/${id}.webp`, de }]));
Object.assign(ELEM, UNIOES);
// banner do cartão de ameaça: o do elemento (Medo usa o da Degolificada) ou um especial (relíquias e Degolificada)
export const BANNERS = { sangue: '#B12122', morte: '#000000', conhecimento: '#BE7D00', energia: '#A347FF', degolificada: '#0D00A6', medo: '#0D00A6', realidade: '#696969', diabo: '#B12122', deus: '#000000', magistrada: '#BE7D00', anfitriao: '#A347FF' };
export function threatBanner(m) {
  const key = BANNERS[m?.bn] ? m.bn : m?.el === 'medo' ? 'degolificada' : BANNERS[m?.el] ? m.el : 'realidade';
  // união ou elemento criado na mesa: usa o banner enviado por quem criou (e a cor do elemento); sem banner, o neutro com a cor dele
  const ex = !BANNERS[m?.bn] && !ELEM[m?.el]?.base ? ELEM[m?.el] : null;
  if (ex) return { key: m.el, img: ex.ban || `rpg-op/ameacas/banner/realidade.webp`, c: ex.c, custom: !!ex.ban };
  return { key, img: `rpg-op/ameacas/banner/${key}.webp`, c: BANNERS[key] };
}
// imagem guardada no pacote (só caminhos do próprio app)
export const assetImg = (p) => (typeof p === 'string' && /^rpg-op\/(ameacas|homebrew)\/[a-z0-9-]+\.webp$/.test(p) ? p : '');
// símbolos de um ritual: os do livro guardam só o nome do arquivo; os do homebrew, o caminho inteiro
// (symf é a imagem que o grupo enviou: quando existe, vale no lugar da do pacote)
export const ritualImgs = (r) => (Array.isArray(r?.img) && !r.symf ? r.img : []).map((f) => (r.hbw ? assetImg(f) : 'rpg-op/rituais/' + f)).filter(Boolean);
export const elemId = (n) => norm(String(n || '')).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24);
// cor legível sobre a etiqueta (preto ou branco)
export const textOn = (hex) => {
  const m = /^#([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return '#fff';
  const n = parseInt(m[1], 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) > 150 ? '#1a1414' : '#fff';
};
// troca os elementos da mesa pelos do livro + as uniões + os aprovados: [{id, n, c, img?}] (img: endereço da imagem enviada pela mesa)
export function registerElements(extra = []) {
  for (const k of Object.keys(ELEM)) if (!ELEM[k].base) delete ELEM[k];
  Object.assign(ELEM, UNIOES);
  for (const e of extra) {
    const id = e.id || elemId(e.n);
    if (!id || (ELEM[id] && ELEM[id] !== UNIOES[id])) continue;
    const de = UNIOES[id];
    ELEM[id] = { n: String(e.n).slice(0, 24), c: /^#[0-9a-f]{6}$/i.test(e.c) ? e.c : '#777777', tx: textOn(e.c), img: /^(blob:|rpg-op\/)/.test(e.img || '') ? e.img : de?.img || '', ban: /^(blob:|rpg-op\/)/.test(e.ban || '') ? e.ban : de?.ban || '', extra: 1 };
  }
}
// o elemento que oprime cada um (Sangue > Conhecimento > Energia > Morte > Sangue); Medo não tem relação
export const OPRIME = { sangue: 'conhecimento', conhecimento: 'energia', energia: 'morte', morte: 'sangue' };

// perícias: [id, nome, atributo, só treinados (1), sofre penalidade de carga (1)]
export const SK = [
  ['acrobacia', 'Acrobacia', 'a', 0, 1],
  ['adestramento', 'Adestramento', 'p', 1, 0],
  ['artes', 'Artes', 'p', 1, 0],
  ['atletismo', 'Atletismo', 'f', 0, 0],
  ['atualidades', 'Atualidades', 'i', 0, 0],
  ['ciencias', 'Ciências', 'i', 1, 0],
  ['crime', 'Crime', 'a', 1, 1],
  ['diplomacia', 'Diplomacia', 'p', 0, 0],
  ['enganacao', 'Enganação', 'p', 0, 0],
  ['fortitude', 'Fortitude', 'v', 0, 0],
  ['furtividade', 'Furtividade', 'a', 0, 1],
  ['iniciativa', 'Iniciativa', 'a', 0, 0],
  ['intimidacao', 'Intimidação', 'p', 0, 0],
  ['intuicao', 'Intuição', 'p', 0, 0],
  ['investigacao', 'Investigação', 'i', 0, 0],
  ['luta', 'Luta', 'f', 0, 0],
  ['medicina', 'Medicina', 'i', 0, 0],
  ['ocultismo', 'Ocultismo', 'i', 1, 0],
  ['percepcao', 'Percepção', 'p', 0, 0],
  ['pilotagem', 'Pilotagem', 'a', 1, 0],
  ['pontaria', 'Pontaria', 'a', 0, 0],
  ['profissao', 'Profissão', 'i', 1, 0],
  ['reflexos', 'Reflexos', 'a', 0, 0],
  ['religiao', 'Religião', 'p', 1, 0],
  ['sobrevivencia', 'Sobrevivência', 'i', 0, 0],
  ['tatica', 'Tática', 'i', 1, 0],
  ['tecnologia', 'Tecnologia', 'i', 1, 0],
  ['vontade', 'Vontade', 'p', 0, 0],
];
export const SK_BY = Object.fromEntries(SK.map(([id, n, at, tr, ca]) => [id, { id, n, at, tr, ca }]));
export const GRAUS = ['Destreinado', 'Treinado', 'Veterano', 'Expert']; // bônus +0, +5, +10, +15
export const grauBonus = (g) => 5 * clamp(int(g), 0, 3);

// pontos de vida, de esforço e de sanidade por classe: [inicial, por avanço de NEX (ou de estágio)]
export const CLS = {
  combatente: { n: 'Combatente', pv: [20, 4], pe: [2, 2], san: [12, 3], vigPv: 1, prePe: 1, prof: ['s', 't'], pl: ['l'] },
  especialista: { n: 'Especialista', pv: [16, 3], pe: [3, 3], san: [16, 4], vigPv: 1, prePe: 1, prof: ['s'], pl: ['l'] },
  ocultista: { n: 'Ocultista', pv: [12, 2], pe: [4, 4], san: [20, 5], vigPv: 1, prePe: 1, prof: ['s'], pl: ['l'] },
  sobrevivente: { n: 'Sobrevivente', pv: [8, 2], pe: [2, 1], san: [8, 2], vigPv: 0, prePe: 0, prof: ['s'], pl: [], surv: true },
};
export const clsId = (d) => {
  const k = norm(d?.cls).replace(/\s+/g, '');
  return CLS[k] ? k : 'combatente';
};
export const NEX_STEPS = Array.from({ length: 20 }, (_, i) => (i === 19 ? 99 : 5 * (i + 1)));
export const nexOk = (n) => NEX_STEPS.includes(int(n));
export const nexIndex = (nex) => Math.max(0, NEX_STEPS.indexOf(clamp(int(nex, 5), 5, 99)));
export const PATENTES = [
  { n: 'Recruta', pp: 0, cred: 'Baixo', it: [2, 0, 0, 0] },
  { n: 'Operador', pp: 20, cred: 'Médio', it: [3, 1, 0, 0] },
  { n: 'Agente especial', pp: 50, cred: 'Médio', it: [3, 2, 1, 0] },
  { n: 'Oficial de operações', pp: 100, cred: 'Alto', it: [3, 3, 2, 1] },
  { n: 'Agente de elite', pp: 200, cred: 'Ilimitado', it: [3, 3, 3, 2] },
];
export const patenteOf = (pp) => [...PATENTES].reverse().find((p) => int(pp) >= p.pp) || PATENTES[0];
export const CAT_ROMAN = ['0', 'I', 'II', 'III', 'IV'];
export const CIRCLE_PE = [0, 1, 3, 6, 10]; // custo base por círculo
export const MAX_ATTR = 5;
export const PHYS = ['Balístico', 'Corte', 'Impacto', 'Perfuração'];

// ---------------------------------------------------------------- dados
// Teste: rola tantos d20 quanto o atributo e fica com o maior. Atributo 0 (ou dados a menos): rola 2 e fica com o menor;
// cada dado a menos a partir daí soma mais um d20 à rolagem.
export function pool(n) {
  n = int(n);
  const dice = rollDice(n >= 1 ? Math.min(n, 12) : Math.min(2 - n, 12), 20);
  let idx = 0;
  for (let i = 1; i < dice.length; i++) if (n >= 1 ? dice[i] > dice[idx] : dice[i] < dice[idx]) idx = i;
  return { dice, idx, keep: dice[idx], worst: n < 1 };
}
// "2d6+3" -> { n, s, flat }
export function parseDice(text) {
  const src = String(text || '').replace(/\s+/g, '').toLowerCase();
  const m = /^(\d*)d(\d+)([+-]\d+)?$/.exec(src);
  if (m) return { n: clamp(int(m[1] || 1), 1, 40), s: clamp(int(m[2]), 2, 1000), flat: int(m[3]) };
  const f = /^[+-]?\d+$/.exec(src);
  return f ? { n: 0, s: 0, flat: int(src) } : null;
}
export const diceText = (p) => (p ? `${p.n ? p.n + 'd' + p.s : ''}${p.flat ? (p.n && p.flat > 0 ? '+' : '') + p.flat : ''}` || '0' : '0');
// rola o dano: dados multiplicados pelo crítico (bônus fixos e dados extras não multiplicam)
export function rollDamage(text, { mult = 1, flat = 0, extra = '', plusDice = 0 } = {}) {
  const p = parseDice(text) || { n: 0, s: 0, flat: 0 };
  const sides = p.s || 6;
  const n = (p.n ? p.n + plusDice : 0) * Math.max(1, mult);
  const rolls = rollDice(n, sides);
  const ex = parseDice(extra);
  const exRolls = ex?.n ? rollDice(ex.n, ex.s) : [];
  const fix = p.flat + int(flat) + (ex?.flat || 0);
  const total = Math.max(0, rolls.reduce((a, b) => a + b, 0) + exRolls.reduce((a, b) => a + b, 0) + fix);
  return { rolls, extra: exRolls, flat: fix, total, mult, text: `${n ? n + 'd' + sides : ''}${ex?.n ? ' + ' + ex.n + 'd' + ex.s : ''}${fix ? (fix > 0 ? ' + ' : ' − ') + Math.abs(fix) : ''}`.trim() };
}
// "19/x3" -> { mg: 19, mult: 3 }; "x2" -> { mg: 20, mult: 2 }; "19" -> { mg: 19, mult: 2 }
export function parseCrit(c) {
  const s = String(c || '');
  const mg = /(\d{2})/.exec(s);
  const ml = /x(\d)/i.exec(s);
  return { mg: clamp(int(mg?.[1], 20), 2, 20), mult: clamp(int(ml?.[1], 2), 2, 6) };
}

// ---------------------------------------------------------------- efeitos de modificações de armas, munição e proteções
const MOD_FX = {
  certeira: { atk: 2 },
  alongada: { atk: 2 },
  cruel: { dmg: 2 },
  perigosa: { mg: 2 },
  'mira laser': { mg: 2 },
  'calibre grosso': { dd: 1 },
  'dum dum': { mult: 1 },
  explosiva: { xd: '2d6' },
  reforcada: { df: 2 },
  blindada: { rd: 5 },
};
export const modFx = (name) => MOD_FX[norm(name)] || null;
export const MOD_WEAPON = ['Certeira', 'Cruel', 'Perigosa', 'Tática', 'Alongada', 'Calibre grosso', 'Compensador', 'Ferrolho automático', 'Mira laser', 'Mira telescópica', 'Silenciador', 'Visão de calor', 'Discreta', 'Dum dum', 'Explosiva'];
export const MOD_PROT = ['Reforçada', 'Blindada', 'Antibombas', 'Discreta'];

// ---------------------------------------------------------------- ficha
const LIM = { name: 60, short: 80, text: 4000 };
const cut = (v, n) => String(v ?? '').slice(0, n);
const num = (v, a, b, def = 0) => clamp(int(v, def), a, b);

export function newChar(name = '') {
  return {
    name, player: '', race: '', cls: 'Combatente', trilha: '', nex: 5, est: 1,
    at: { a: 1, f: 1, i: 1, p: 1, v: 1 }, sk: {}, skb: {}, bon: { def: 0, pv: 0, pe: 0, san: 0, desl: 0 }, prof: [],
    pv: 1, pvMax: 1, pm: 1, pmMax: 1, san: 1, sanMax: 1, lv: 1,
    afin: '', elem: '', rit: [], pod: [], inv: [], auto: 1, fxOff: [], pp: 0, cred: '', up: { at: 0, gr: 0, pod: 0, rit: 0 },
    apar: '', pers: '', hist: '', obj: '', notes: '', conds: [], on: false, wiz: 0,
  };
}

const cleanItem = (it) => {
  const o = { n: cut(it?.n, 60), q: num(it?.q, 1, 999, 1), e: Math.max(0, Math.min(20, Number.isFinite(+it?.e) ? +it.e : 1)), eq: it?.eq ? 1 : 0, k: ['a', 'p', 'i'].includes(it?.k) ? it.k : 'i' };
  if (!o.n) return null;
  if (it?.cat) o.cat = cut(it.cat, 4);
  if (o.k === 'a') {
    o.g = ['cc', 'disp', 'fogo'].includes(it.g) ? it.g : 'cc';
    o.d = cut(it.d, 30);
    o.dv = num(it.dv, 0, 3);
    o.c = cut(it.c, 10);
    o.al = cut(it.al, 12);
    o.t = cut(it.t, 14);
    o.pf = ['s', 't', 'p'].includes(it.pf) ? it.pf : 's';
  }
  if (o.k === 'p') {
    o.df = num(it.df, 0, 30);
    o.pesada = it.pesada ? 1 : 0;
    o.esc = it.esc ? 1 : 0;
  }
  if (Array.isArray(it.mods)) o.mods = it.mods.slice(0, 6).map((m) => cut(m, 30)).filter(Boolean);
  if (it?.x) o.x = cut(it.x, 160);
  if (typeof it?.img === 'string' && /^[\w:.-]{6,60}$/.test(it.img)) o.img = it.img; // imagem entregue pelo Mestre
  return o;
};
const cleanPod = (p) => (p && p.n ? { n: cut(p.n, 60), k: cut(p.k, 14), x: cut(p.x, 400) } : null);

export function cleanChar(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const d = newChar();
  d.name = cut(r.name, LIM.name);
  d.player = cut(r.player, LIM.name);
  d.race = cut(r.race, LIM.short);
  d.cls = CLS[norm(r.cls).replace(/\s+/g, '')]?.n || 'Combatente';
  d.trilha = /^[a-z0-9-]{0,30}$/.test(r.trilha || '') ? r.trilha || '' : '';
  d.nex = nexOk(r.nex) ? int(r.nex) : 5;
  d.est = num(r.est, 1, 5, 1);
  for (const a of AT) d.at[a.id] = num(r.at?.[a.id], 0, MAX_ATTR, 1);
  for (const [id] of SK) if (r.sk?.[id]) d.sk[id] = num(r.sk[id], 0, 3);
  d.skb = {}; // "Outros": bônus manual de cada perícia (itens, poderes que a ficha não calcula)
  for (const [id] of SK) if (r.skb?.[id]) d.skb[id] = num(r.skb[id], -30, 60);
  for (const k of ['def', 'pv', 'pe', 'san', 'desl']) d.bon[k] = num(r.bon?.[k], -30, 60);
  d.prof = [...new Set((Array.isArray(r.prof) ? r.prof : []).filter((x) => ['s', 't', 'p', 'l', 'pe'].includes(x)))];
  d.afin = /^[a-z0-9-]{1,24}$/.test(r.afin || '') ? r.afin : ''; // inclui elementos novos aprovados pelo Mestre
  d.elem = /^[a-z0-9-]{1,24}$/.test(r.elem || '') ? r.elem : '';
  d.rit = (Array.isArray(r.rit) ? r.rit : []).map((x) => cut(x, 50)).filter(Boolean).slice(0, 60);
  d.pod = (Array.isArray(r.pod) ? r.pod : []).map(cleanPod).filter(Boolean).slice(0, 60);
  d.inv = (Array.isArray(r.inv) ? r.inv : []).map(cleanItem).filter(Boolean).slice(0, 90);
  d.auto = r.auto === 0 || r.auto === false ? 0 : 1; // efeitos automáticos dos poderes (ligado por padrão)
  d.fxOff = [...new Set((Array.isArray(r.fxOff) ? r.fxOff : []).map((x) => cut(x, 50)).filter(Boolean))].slice(0, 60);
  d.pp = num(r.pp, 0, 9999);
  d.cred = cut(r.cred, 20);
  d.up = { at: num(r.up?.at, 0, 30), gr: num(r.up?.gr, 0, 30), pod: num(r.up?.pod, 0, 30), rit: num(r.up?.rit, 0, 60) };
  for (const k of ['apar', 'pers', 'hist', 'obj', 'notes']) d[k] = cut(r[k], LIM.text);
  d.conds = [...new Set((Array.isArray(r.conds) ? r.conds : []).map((x) => cut(x, 24)))].slice(0, 20);
  d.on = !!r.on;
  d.wiz = r.wiz ? 1 : 0;
  d.lv = Math.max(1, Math.round(d.nex / 5));
  if (typeof r.img === 'string' && /^f:[a-z0-9]{6,40}$/i.test(r.img)) d.img = r.img;
  if (d.img) Object.assign(d, { iz: num(r.iz, 100, 300, 100), ix: num(r.ix, 0, 100, 50), iy: num(r.iy, 0, 100, 50) });
  // máximos vêm da conta; o valor atual fica entre 0 e o máximo (SAN e PE podem passar o máximo? não: ficam no máximo)
  const m = maxima(d);
  d.pvMax = m.pv;
  d.pmMax = m.pe;
  d.sanMax = m.san;
  d.pv = num(r.pv ?? m.pv, 0, m.pv, m.pv);
  d.pm = num(r.pm ?? m.pe, 0, m.pe, m.pe);
  d.san = num(r.san ?? m.san, 0, m.san, m.san);
  return d;
}

// ---------------------------------------------------------------- contas da ficha
export const stepsOf = (d) => (CLS[clsId(d)].surv ? Math.max(0, d.est - 1) : nexIndex(d.nex));
// NEX 5% -> 1 … 95% -> 19, 99% -> 20 (tabela do livro)
export const peLimitByNex = (nex) => (nex >= 99 ? 20 : Math.max(1, Math.floor(nex / 5)));
export function maxima(d) {
  const k = CLS[clsId(d)];
  const s = stepsOf(d);
  let pv = k.pv[0] + k.pv[1] * s + (k.vigPv ? d.at.v * (s + 1) : d.at.v);
  let pe = k.pe[0] + k.pe[1] * s + (k.prePe ? d.at.p * (s + 1) : d.at.p);
  const san = k.san[0] + k.san[1] * s;
  const fx = fxSum(d);
  pv += d.bon.pv + fx.pv;
  pe += d.bon.pe + fx.pe;
  return { pv: Math.max(1, pv), pe: Math.max(0, pe), san: Math.max(1, san + d.bon.san + fx.san) };
}


// ---------------------------------------------------------------- efeitos automáticos de origens, poderes e trilhas
// Cada entrada diz de onde vem o bônus (origem, poder, trilha) e o que ele muda na ficha. A chave é o nome normalizado do
// poder. Quando a ficha tem `auto: 0`, ou o poder está em `fxOff`, nada disso entra na conta.
const L5 = (d) => Math.max(1, Math.round((d.nex || 5) / 5)); // "por 5% de NEX"
const RES = ['fortitude', 'reflexos', 'vontade'];
const mod = (k, v, why) => ({ k, v, why });
const resMods = (v) => RES.map((id) => mod('sk:' + id, v, `+${v} em ${SK_BY[id].n}`));
const heavy = (d) => (d.inv || []).some((i) => i.k === 'p' && i.eq && !i.esc && i.pesada);
export const FX_DEFS = {
  calejado: { src: 'Origem', n: 'Calejado', m: (d) => [mod('pv', L5(d), `+1 PV por 5% de NEX (NEX ${d.nex}%)`)] },
  maopesada: { src: 'Origem', n: 'Mão Pesada', m: () => [mod('dmgCc', 2, '+2 no dano corpo a corpo')] },
  parabellum: { src: 'Origem', n: 'Para Bellum', m: () => [mod('dmgFogo', 2, '+2 no dano com armas de fogo')] },
  patrulha: { src: 'Origem', n: 'Patrulha', m: () => [mod('def', 2, '+2 na Defesa')] },
  dedicacao: { src: 'Origem', n: 'Dedicação', m: (d) => [mod('pe', 1 + Math.max(0, Math.floor(((d.nex || 5) - 5) / 10)), `+1 PE e +1 a cada NEX ímpar (NEX ${d.nex}%)`), mod('lim', 1, '+1 no limite de PE por turno')] },
  cicatrizespsicologicas: { src: 'Origem', n: 'Cicatrizes Psicológicas', m: (d) => [mod('san', L5(d), `+1 SAN por 5% de NEX (NEX ${d.nex}%)`)] },
  folegodenadador: { src: 'Origem', n: 'Fôlego de Nadador', m: () => [mod('pv', 5, '+5 PV')] },
  lutaoufuga: { src: 'Origem', n: 'Luta ou Fuga', m: () => [mod('sk:vontade', 2, '+2 em Vontade')] },
  mutacao: { src: 'Origem', n: 'Mutação', m: () => [mod('rd', 2, 'RD 2')] },
  atletico: { src: 'Poder geral', n: 'Atlético', m: () => [mod('desl', 3, '+3 m de deslocamento')] },
  personalidadeesoterica: { src: 'Poder geral', n: 'Personalidade Esotérica', m: () => [mod('pe', 3, '+3 PE')] },
  vitalidadereforcada: { src: 'Poder geral', n: 'Vitalidade Reforçada', m: (d) => [mod('pv', L5(d), `+1 PV por 5% de NEX (NEX ${d.nex}%)`), mod('sk:fortitude', 2, '+2 em Fortitude')] },
  vontadeinabalavel: { src: 'Poder geral', n: 'Vontade Inabalável', m: (d) => [mod('pe', Math.floor((d.nex || 5) / 10), `+1 PE por 10% de NEX (NEX ${d.nex}%)`), mod('sk:vontade', 2, '+2 em Vontade')] },
  reflexosdefensivos: { src: 'Poder de combatente', n: 'Reflexos Defensivos', m: () => [mod('def', 2, '+2 na Defesa'), ...resMods(2)] },
  tanquedeguerra: { src: 'Poder de combatente', n: 'Tanque de Guerra', m: (d) => (heavy(d) ? [mod('def', 2, '+2 na Defesa (proteção pesada)'), mod('rd', 2, '+2 na RD (proteção pesada)')] : []), cond: (d) => (heavy(d) ? '' : 'só vale com proteção pesada equipada') },
  precognicao: { src: 'Poder paranormal', n: 'Precognição', m: () => [mod('def', 2, '+2 na Defesa'), ...resMods(2)] },
  sensitivo: { src: 'Poder paranormal', n: 'Sensitivo', m: () => ['diplomacia', 'intimidacao', 'intuicao'].map((id) => mod('sk:' + id, 5, `+5 em ${SK_BY[id].n}`)) },
  visaodooculto: { src: 'Poder paranormal', n: 'Visão do Oculto', m: () => [mod('sk:percepcao', 5, '+5 em Percepção')] },
  espreitardabesta: { src: 'Poder paranormal', n: 'Espreitar da Besta', m: () => [mod('sk:furtividade', 5, '+5 em Furtividade')] },
  golpedesorte: { src: 'Poder paranormal', n: 'Golpe de Sorte', m: () => [mod('mg', 1, '+1 na margem de ameaça dos ataques')] },
  potencialaprimorado: { src: 'Poder paranormal', n: 'Potencial Aprimorado', multi: 1, m: (d) => [mod('pe', L5(d), `+1 PE por NEX, retroativo (NEX ${d.nex}%)`)] },
  sangue_de_ferro: { src: 'Poder paranormal', n: 'Sangue de Ferro', multi: 1, m: (d) => [mod('pv', 2 * L5(d), `+2 PV por NEX, retroativo (NEX ${d.nex}%)`)] },
};
FX_DEFS.sanguedeferro = FX_DEFS.sangue_de_ferro;
delete FX_DEFS.sangue_de_ferro;
// efeitos que vêm da trilha escolhida (a trilha não é um poder da lista)
const TRILHA_FX = [
  { id: 'tropa-de-choque', key: 'trilha:cascagrossa', src: 'Trilha Tropa de Choque', n: 'Casca Grossa', ok: (d) => d.nex >= 10, m: (d) => [mod('pv', L5(d), `+1 PV por 5% de NEX (NEX ${d.nex}%)`)] },
  { id: 'durao', key: 'trilha:durao', src: 'Trilha Durão', n: 'Durão', ok: (d) => d.est >= 2, m: (d) => [mod('pv', d.est >= 3 ? 6 : 4, d.est >= 3 ? '+4 PV e +2 PV no 3º estágio' : '+4 PV')] },
];
export const fxKey = (name) => norm(name).replace(/[^a-z0-9]/g, '');
// lista completa dos efeitos que a ficha tem (ligados ou não); cada um com `off` e `cond` (motivo de estar sem efeito agora)
export function effectsOf(d) {
  const out = [];
  const seen = {};
  for (const p of d.pod || []) {
    const key = fxKey(p.n);
    const def = FX_DEFS[key];
    if (!def) continue;
    if (seen[key] && !def.multi) continue;
    seen[key] = (seen[key] || 0) + 1;
    if (seen[key] > 1) {
      const e = out.find((x) => x.key === key);
      e.count++;
      continue;
    }
    out.push({ key, src: p.k === 'origem' ? 'Origem' : def.src, n: def.n, count: 1, m: def.m, cond: def.cond });
  }
  for (const t of TRILHA_FX) if (d.trilha === t.id && t.ok(d)) out.push({ key: t.key, src: t.src, n: t.n, count: 1, m: t.m });
  const off = new Set(d.fxOff || []);
  return out.map((e) => {
    let mods = e.m(d);
    if (e.count > 1) mods = mods.map((m) => ({ ...m, v: m.v * e.count, why: `${m.why} (x${e.count})` }));
    const cond = e.cond ? e.cond(d) : '';
    return { key: e.key, src: e.src, n: e.n, count: e.count, mods, cond, off: off.has(e.key) };
  });
}
const ZERO = () => ({ pv: 0, pe: 0, san: 0, def: 0, desl: 0, rd: 0, lim: 0, dmgCc: 0, dmgFogo: 0, mg: 0, sk: {}, list: [], on: false });
// soma dos efeitos que valem agora (cálculo automático ligado e efeito não desligado)
export function fxSum(d) {
  const t = ZERO();
  if (d.auto === 0) return t;
  t.on = true;
  for (const e of effectsOf(d)) {
    if (e.off || !e.mods.length) continue;
    t.list.push(e);
    for (const m of e.mods) {
      if (m.k.startsWith('sk:')) t.sk[m.k.slice(3)] = (t.sk[m.k.slice(3)] || 0) + m.v;
      else t[m.k] += m.v;
    }
  }
  return t;
}
export const FX_LABEL = { pv: 'PV máx.', pe: 'PE máx.', san: 'SAN máx.', def: 'Defesa', desl: 'm de deslocamento', rd: 'RD', lim: 'limite de PE', dmgCc: 'dano corpo a corpo', dmgFogo: 'dano de arma de fogo', mg: 'margem de ameaça' };
// o que um efeito muda, em frases curtas ("+7 PV máx.")
export const modText = (m) => (m.k.startsWith('sk:') ? `${m.v > 0 ? '+' : ''}${m.v} ${SK_BY[m.k.slice(3)]?.n || m.k}` : `${m.v > 0 ? '+' : ''}${m.v} ${FX_LABEL[m.k] || m.k}`);

export const CARGA_LIMIT = (f) => (f <= 0 ? 2 : 5 * f);
export function derive(d) {
  const k = CLS[clsId(d)];
  const m = maxima(d);
  const fx = fxSum(d);
  const lim = (k.surv ? 1 : peLimitByNex(d.nex)) + fx.lim;
  const items = d.inv || [];
  const used = items.reduce((s, it) => s + (it.e || 0) * (it.q || 1), 0);
  const max = CARGA_LIMIT(d.at.f);
  const over = used > max;
  const prot = items.filter((i) => i.k === 'p' && i.eq);
  const armor = prot.filter((p) => !p.esc);
  let df = 0, rd = 0;
  for (const p of prot) {
    let v = p.df || 0;
    for (const mod of p.mods || []) {
      const fx = modFx(mod);
      if (fx?.df) v += fx.df;
      if (fx?.rd) rd = Math.max(rd, fx.rd);
    }
    df += v;
  }
  if (armor.some((p) => p.pesada)) rd = Math.max(rd, 2);
  rd += fx.rd;
  const def = 10 + d.at.a + df + d.bon.def + fx.def - (over ? 5 : 0);
  const desl = 9 + d.bon.desl + fx.desl - (over ? 3 : 0);
  const heavyPen = armor.some((p) => p.pesada) ? 5 : 0; // proteção pesada: −5 em testes com penalidade de carga
  const sk = {};
  for (const [id, n, at, tr, ca] of SK) {
    const g = d.sk[id] || 0;
    const pen = ca ? (over ? 5 : 0) + heavyPen : 0;
    const f = fx.sk[id] || 0;
    const ot = d.skb?.[id] || 0;
    sk[id] = { id, n, at, dice: d.at[at], grau: g, bonus: grauBonus(g) - pen + f + ot, tr: !!tr, can: !tr || g > 0, ca: !!ca, pen, fx: f, ot };
  }
  const profs = [...new Set([...k.prof, ...(d.prof || [])])];
  const dt = 10 + lim + d.at.p;
  const patente = patenteOf(d.pp);
  return { ...m, fx, lim, def, desl, carga: { used, max, over }, sk, dt, rd, dfProt: df, patente, profs, steps: stepsOf(d), cells: Math.max(1, Math.round(desl / CELL_M)) };
}
export const dtOf = (der, attr) => 10 + der.lim + attr;
// círculo máximo que a ficha lança
export function maxCircle(d) {
  const k = clsId(d);
  if (k === 'ocultista') return d.nex >= 85 ? 4 : d.nex >= 55 ? 3 : d.nex >= 25 ? 2 : 1;
  return d.nex >= 75 ? 3 : d.nex >= 45 ? 2 : 1;
}
export const ritualCost = (r, form = '') => (CIRCLE_PE[r?.ci] || 0) + (form === 'dis' ? r?.dis || 0 : form === 'ver' ? r?.ver || 0 : 0);
export const ritualElems = (r) => (r?.el || []).map((e) => ELEM[e]?.n || e).join(' / ');
// bônus de uma ficha quando o ritual é do elemento de afinidade (Especialista em Elemento, +2 DT)
export const ritualDt = (d, der, r) => der.dt + ((d.elem && (r?.el || []).includes(d.elem) && d.nex >= 55 && clsId(d) === 'ocultista') ? 2 : 0);

// ---------------------------------------------------------------- armas e ataques
export const UNARMED = { n: 'Desarmado', k: 'a', g: 'cc', d: '1d3', c: 'x2', t: 'I', pf: 's', e: 0, eq: 1, q: 1 };
const dmgVariant = (it) => String(it.d || '1d4').split('/')[Math.min(it.dv || 0, String(it.d || '').split('/').length - 1)];
// tudo o que o ataque de uma arma da ficha precisa: perícia, dados, bônus, margem, multiplicador
export function weaponInfo(d, der, it) {
  const g = it.g || 'cc';
  const skill = g === 'cc' ? 'luta' : 'pontaria';
  const s = der.sk[skill];
  const base = parseCrit(it.c);
  let atk = s.bonus, dmg = 0, mg = base.mg, mult = base.mult, dd = 0, xd = '';
  const notes = [];
  for (const mod of it.mods || []) {
    const fx = modFx(mod);
    if (!fx) continue;
    atk += fx.atk || 0;
    dmg += fx.dmg || 0;
    mg -= fx.mg || 0;
    mult += fx.mult || 0;
    dd += fx.dd || 0;
    if (fx.xd) xd = fx.xd;
  }
  let dice = s.dice;
  const prof = der.profs.includes(it.pf || 's');
  if (!prof && it !== UNARMED) {
    dice -= 2;
    notes.push('Sem proficiência: −2 dados no ataque');
  }
  if (g === 'cc' || /soma for/i.test(it.x || '')) dmg += d.at.f; // corpo a corpo (e arco composto) somam a Força
  // poderes e origens: dano por tipo de arma e margem de ameaça (com o nome de quem deu cada bônus nas notas da rolagem)
  const wfx = fxSum(d);
  for (const e of wfx.list) {
    for (const m of e.mods) {
      if ((m.k === 'dmgCc' && g === 'cc') || (m.k === 'dmgFogo' && g === 'fogo')) { dmg += m.v; notes.push(`${e.n}: ${m.v > 0 ? '+' : '−'}${Math.abs(m.v)} no dano`); }
      if (m.k === 'mg') { mg -= m.v; notes.push(`${e.n}: +${m.v} na margem de ameaça`); }
    }
  }
  return { n: it.n, item: it, g, skill, dice, atk, dmgFlat: dmg, dd, xd, mg: Math.max(2, mg), mult, dmgText: dmgVariant(it), type: it.t || '', notes, prof };
}
export function weaponsOf(d, der) {
  const out = [UNARMED, ...(d.inv || []).filter((i) => i.k === 'a' && i.eq)].map((it) => weaponInfo(d, der, it));
  return out;
}
// resolve um teste de ataque contra uma Defesa; crítico só se acertar e o dado escolhido bater na margem
export function resolveAttack(roll, total, def, mg, { autoHitMiss = 0 } = {}) {
  const hit = total >= def;
  const crit = hit && roll.keep >= mg;
  return { hit: hit && !autoHitMiss, crit: crit && !autoHitMiss };
}
// camuflagem: chance de errar (0, 20, 50)
export const missChance = (conds = []) => (conds.includes('cego') ? 50 : 0);

// ---------------------------------------------------------------- condições e estados
export const PHYS_RE = /balíst|corte|impacto|perfura/i;
// as condições que a mesa liga e desliga sozinha conforme PV e SAN
export function autoConds(conds, { pv, pvMax, san, sanMax }) {
  const set = new Set(conds);
  const flip = (id, on) => (on ? set.add(id) : set.delete(id));
  flip('morrendo', pv <= 0);
  flip('machucado', pv > 0 && pv <= Math.floor(pvMax / 2));
  flip('enlouquecendo', san <= 0);
  flip('perturbado', san > 0 && san <= Math.floor(sanMax / 2));
  return [...set];
}
export const dtMassivo = (dano) => 15 + 2 * Math.floor(dano / 10);

// ---------------------------------------------------------------- progressão (NEX)
// o que a classe dá a cada NEX; devolve quantas escolhas já valem e quantas já foram usadas
export function entitled(cls, nex) {
  const out = { at: 0, gr: 0, pod: 0, trilha: 0 };
  for (const [k, list] of Object.entries(cls?.nex || {})) {
    if (int(k) > nex) continue;
    for (const g of list) {
      if (/^Aumento de atributo/i.test(g)) out.at++;
      else if (/^Grau de treinamento/i.test(g)) out.gr++;
      else if (/^Poder de /i.test(g)) out.pod++;
      else if (/^Habilidade de trilha/i.test(g)) out.trilha++;
    }
  }
  return out;
}
export const pending = (d, cls) => {
  const e = entitled(cls, d.nex);
  return { at: e.at - d.up.at, gr: e.gr - d.up.gr, pod: e.pod - d.up.pod };
};
export const ritualEntitle = (d) => (clsId(d) === 'ocultista' ? 3 + stepsOf(d) : 0);

// ---------------------------------------------------------------- criação de ficha
export const POINTS_BASE = 4;
export const attrBudget = (d) => {
  const surv = CLS[clsId(d)].surv;
  const start = surv ? 3 : POINTS_BASE;
  const zeros = Object.values(d.at).filter((v) => v === 0).length;
  const total = Object.values(d.at).reduce((s, v) => s + v, 0);
  // todos começam em 1; zerar um atributo devolve 1 ponto (só um atributo pode ir a 0)
  return { start, extra: Math.min(1, zeros), spent: total - 5 + zeros, left: start + Math.min(1, zeros) - (total - 5 + zeros), zeros };
};

// ---------------------------------------------------------------- ameaças (monstros)
const parseMeters = (s) => int(/(\d+)/.exec(String(s || ''))?.[1], 9);
const TAM_SZ = { minusculo: 1, pequeno: 1, medio: 1, grande: 2, enorme: 3, colossal: 4 };
export const tokenSize = (m) => TAM_SZ[norm(m?.tam)] || 1;
// ficha de ameaça do livro -> "npc" do token (guarda só o que a mesa usa)
export function threatToNpc(m, name) {
  const at = { a: m.at?.agi ?? 1, f: m.at?.for ?? 1, i: m.at?.int ?? 1, p: m.at?.pre ?? 1, v: m.at?.vig ?? 1 };
  return {
    n: name || m.n, src: m.n, op: 1, vd: m.vd, el: m.el || '', pg: m.pg || 0, at,
    pv: m.pv, pvMax: m.pv, pm: 0, pmMax: 0, df: m.def, rd: 0, ds: parseMeters(m.desl),
    mach: m.mach || 0, ini: m.ini || [at.a, 0], perc: m.perc || [at.p, 0], fort: m.fort || [at.v, 0], ref: m.ref || [at.a, 0], von: m.von || [at.p, 0],
    res: String(m.res || '').slice(0, 80), vul: String(m.vul || '').slice(0, 60), imu: String(m.imu || '').slice(0, 60), pp: m.pp || [0, ''],
    atk: (m.atk || []).slice(0, 6).map((a) => ({ n: String(a.n).slice(0, 40), t: a.t === 'dist' ? 'dist' : 'cc', m: a.m || 2, cm: a.cm || 20, a: a.a || [1, 0], d: String(a.d || '1d6').slice(0, 24), tp: String(a.tp || '').slice(0, 20) })),
    ab: (m.hab || []).slice(0, 14).map((h) => String(h.n).slice(0, 40)),
  };
}
const avgDmg = (text) => {
  const p = parseDice(String(text || '').split('/')[0]);
  return p ? p.n * ((p.s + 1) / 2) + p.flat : 0;
};
const toDmgExpr = (avg) => {
  if (avg <= 0) return '1d4';
  const n = Math.max(1, Math.floor(avg / 5));
  const flat = Math.round(avg - n * 3.5);
  return `${n}d6${flat > 0 ? '+' + flat : flat < 0 ? flat : ''}`;
};
// estatísticas sugeridas para um VD, interpolando as ameaças do livro mais próximas
export function suggestThreat(list, vd) {
  const pool = list.filter((m) => m.vd > 0 && m.pv > 0 && m.def > 0 && m.atk?.length);
  const near = [...pool].sort((x, y) => Math.abs(x.vd - vd) - Math.abs(y.vd - vd)).slice(0, 6);
  if (!near.length) return null;
  let w = 0;
  const acc = { def: 0, pv: 0, ab: 0, ad: 0, dmg: 0, fort: 0, ref: 0, von: 0 };
  for (const m of near) {
    const k = 1 / (1 + Math.abs(m.vd - vd) / 10);
    w += k;
    const a = m.atk[0];
    // a escala do VD: o que sobra acima/abaixo do VD do exemplo é proporcional
    const sc = vd / m.vd;
    const f = Math.pow(sc, 0.6);
    acc.def += k * (m.def + (vd - m.vd) * 0.1);
    acc.pv += k * m.pv * Math.pow(sc, 0.9);
    acc.ab += k * (a.a[1] + (vd - m.vd) * 0.2);
    acc.ad += k * a.a[0];
    acc.dmg += k * avgDmg(a.d) * f;
    acc.fort += k * (m.fort?.[1] || 0);
    acc.ref += k * (m.ref?.[1] || 0);
    acc.von += k * (m.von?.[1] || 0);
  }
  const r = (x) => Math.round(x / w);
  return { def: Math.max(5, r(acc.def)), pv: Math.max(1, r(acc.pv)), atkDice: Math.max(1, r(acc.ad)), atkBonus: Math.max(0, r(acc.ab)), dmg: toDmgExpr(acc.dmg / w), fort: r(acc.fort), ref: r(acc.ref), von: r(acc.von), refs: near.map((m) => m.n) };
}
// equilíbrio de um encontro: soma de VD das ameaças contra a soma de NEX do grupo
export function balance(nexSum, vdSum, veterans = false) {
  if (!nexSum || !vdSum) return { ratio: 0, label: '—', cls: '' };
  const ratio = vdSum / nexSum;
  const hard = veterans ? 2 : 1.5;
  const label = ratio < 0.35 ? 'Trivial' : ratio < 0.75 ? 'Fácil' : ratio <= 1.25 ? 'Equilibrado' : ratio <= hard * 1.1 ? 'Difícil' : 'Mortal';
  return { ratio, label, cls: label === 'Mortal' ? 'bad' : label === 'Difícil' ? 'mid' : 'ok' };
}
// ataque de uma ameaça: d20 x vezes, melhor resultado, mais o bônus
export const npcAttack = (a) => ({ dice: Math.max(1, a.a?.[0] || 1), bonus: a.a?.[1] || 0, mg: a.cm || 20, mult: a.m || 2 });

// Requisitos de poderes (campo "pr" do pacote): devolve o que a ficha ainda não cumpre. É só um aviso: o Mestre decide.
const AT_KEY = { AGI: 'a', FOR: 'f', INT: 'i', PRE: 'p', VIG: 'v' };
export function reqUnmet(d, p, D) {
  const pr = p?.pr;
  if (!pr || !d) return [];
  const out = [];
  for (const [k, v] of Object.entries(pr.atr || {})) if ((d.at?.[AT_KEY[k]] ?? 0) < v) out.push(`${k.slice(0, 1) + k.slice(1).toLowerCase()} ${v}`);
  const trained = (n) => (d.sk?.[n] || 0) >= 1;
  const miss = (pr.tr || []).filter((n) => !trained(n));
  if (miss.length) out.push(`treinado em ${miss.join(' e ')}`);
  if (pr.trOu?.length && !pr.trOu.some(trained)) out.push(`treinado em ${pr.trOu.join(' ou ')}`);
  if (pr.nex && (d.nex || 0) < pr.nex) out.push(`NEX ${pr.nex}%`);
  if (pr.pod && !(d.pod || []).some((x) => norm(x.n) === norm(pr.pod))) out.push(`poder ${pr.pod}`);
  if (pr.el && D) {
    for (const [en, cnt] of Object.entries(pr.el)) {
      const have = (d.pod || []).filter((x) => x.k === 'paranormal' && norm(D.poderesParanormais.find((q) => q.n === x.n)?.el || '') === norm(en)).length;
      if (have < cnt) out.push(`${cnt} poder(es) de ${en}`);
    }
  }
  return out;
}
