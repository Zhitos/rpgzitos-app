// Missões prontas, sem tela: o formato do pacote (.rpgmissao), o roteiro do Mestre e o arsenal. Tudo o que vem de um
// arquivo passa por aqui campo a campo, com limites.
//
// O pacote é um arquivo só: 8 letras de marca, o tamanho do índice (4 bytes), o índice em JSON e os arquivos em seguida.
//   { app, type: 'mission', v, id, ver, sys, name, desc, info, cover, campaign, files: { chave: { type, name, off, len } } }
//     campaign  um backup de campanha (backup.js) cujas imagens e sons são chaves de "files"
//     cover     chave da capa     info  linha curta (jogadores, duração)
// O conteúdo das missões não vem com o app: cada grupo traz os pacotes que tem.
//
// No diário da campanha (rpgd):
//   t 'rot'  um passo do roteiro: { ord, ep, title, bl: [blocos] }   (só a tela do Mestre mostra)
//   t 'ars'  uma parte do arsenal: { ord, title, x, rev, items: [...] }
import { piZero } from './op/pontos-dados.js';

export const MAGIC = 'RPGZMIS1';
export const MISSAO_V = 1;
const MB = 1024 * 1024;
const LIMITS = [[/^image\/(png|jpeg|webp|gif)$/, 8 * MB], [/^audio\/(mpeg|ogg|wav|mp4|webm)$/, 25 * MB], [/^video\/(mp4|webm)$/, 60 * MB]];
const MAX_HEAD = 6 * MB;
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
const int = (v, a, b, d = 0) => (Number.isFinite(+v) && v !== null && v !== '' ? Math.min(b, Math.max(a, Math.trunc(+v))) : d);
const list = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);

// ------------------------------------------------------------ roteiro
// blocos: ler (narração), gm (nota do Mestre), img, vid e aud (mostrar na tela), tri (trilha), inv (investigação),
// des (desafio), npc (vida de uma criatura por fase), sc (abrir uma cena do mapa), fichas, ars (arsenal), aba, cnt (contador)
const KEY = /^[\w:.-]{1,60}$/;
const DES = ['furt', 'tranca', 'arromb', 'escalar', 'equil', 'alcan', 'sust', 'pers', 'esc', 'ext', 'hack', 'lab', 'soc', 'radio', 'conf'];
const plain = (o) => Object.fromEntries(Object.entries(o && typeof o === 'object' && !Array.isArray(o) ? o : {}).slice(0, 20).filter(([k, v]) => /^[a-z]{1,8}$/.test(k) && (typeof v === 'boolean' || Number.isFinite(v) || typeof v === 'string')).map(([k, v]) => [k, typeof v === 'string' ? v.slice(0, 300) : v]));
export function cleanBlock(b, { file = (x) => x, scene = (x) => x } = {}) {
  if (!b || typeof b !== 'object') return null;
  const h = str(b.h, 80), x = str(b.x, 4000);
  const f = typeof b.f === 'string' && KEY.test(b.f) ? file(b.f) || '' : '';
  switch (b.t) {
    case 'ler': case 'gm': return x ? { t: b.t, h, x } : null;
    case 'img': case 'vid': case 'aud': return { t: b.t, h, x: x.slice(0, 600), f, ...(b.hd ? { hd: 1 } : {}), ...(b.lp ? { lp: 1 } : {}) };
    case 'tri': return { t: 'tri', h, f };
    case 'inv': return str(b.gp, 60) ? { t: 'inv', h, x, gp: str(b.gp, 60), amb: /^[a-z]{1,10}$/.test(b.amb || '') ? b.amb : '', ...(b.md === 'pts' ? { md: 'pts' } : {}) } : null;
    case 'des': return DES.includes(b.ty) ? { t: 'des', h, x, ty: b.ty, p: plain(b.p) } : null;
    case 'npc': return str(b.n, 60) ? { t: 'npc', h, x, n: str(b.n, 60), pv: list(b.pv, 3).map((v) => int(v, 1, 9999, 1)), ...(int(b.fa, 1, 6) ? { fa: int(b.fa, 1, 6) } : {}) } : null;
    case 'sc': { const sc = b.sc === 'main' ? 'main' : typeof b.sc === 'string' && KEY.test(b.sc) ? scene(b.sc) : ''; return sc ? { t: 'sc', h, x, sc } : null; }
    case 'fichas': case 'ars': return { t: b.t, h, x };
    case 'aba': return /^(invest|compendio|desafio|diario|mestre|mesa|ficha|livro|grimorio|homebrew)$/.test(b.tab) ? { t: 'aba', h, x, tab: b.tab } : null;
    case 'cnt': return { t: 'cnt', h, x, n: int(b.n, 1, 12, 3) };
    default: return null;
  }
}
export function cleanStep(e, maps) {
  const title = str(e?.title, 80).trim();
  if (!title) return null;
  return { t: 'rot', text: '', ord: int(e.ord, 0, 999), ep: str(e.ep, 60), title, bl: list(e.bl, 40).map((b) => cleanBlock(b, maps)).filter(Boolean) };
}
export const stepFiles = (e) => [...new Set(list(e?.bl, 40).map((b) => b?.f).filter((f) => typeof f === 'string' && f))];

// ------------------------------------------------------------ arsenal
const pic = (img, file) => { const f = typeof img === 'string' && KEY.test(img) ? file(img) || '' : ''; return f ? { img: f } : {}; };
// o que é só do Ordem Paranormal (Ordem 1), com os nomes da ficha dele: tipo, categoria, dano, crítico, defesa…
const CAT = ['0', 'I', 'II', 'III', 'IV'];
const cleanO1 = (o) => { const k = ['a', 'p'].includes(o.k) ? o.k : 'i'; return { k, cat: CAT.includes(String(o.cat)) ? String(o.cat) : '0', ...(k === 'a' ? { g: ['cc', 'disp', 'fogo'].includes(o.g) ? o.g : 'cc', d: str(o.d, 30), c: str(o.c, 10), al: str(o.al, 12), t: str(o.t, 14), pf: ['s', 't', 'p'].includes(o.pf) ? o.pf : 's' } : k === 'p' ? { df: int(o.df, 0, 30), pesada: o.pesada ? 1 : 0, esc: o.esc ? 1 : 0 } : {}) }; };
// item: os mesmos campos de um item da ficha do Ordem 2 (ou, no Ordem 1, o1 com os da ficha dele), mais: q (quantos existem; 0 = à vontade) e off (não disponível)
export function cleanArs(e, { file = (x) => x } = {}) {
  const title = str(e?.title, 60).trim();
  if (!title) return null;
  const items = list(e.items, 60).map((i) => (str(i?.n, 60).trim() ? {
    n: str(i.n, 60).trim(), x: str(i.x, 300), esp: Number.isFinite(+i.esp) ? Math.min(20, Math.max(0, Math.round(+i.esp * 2) / 2)) : 1, pr: int(i.pr, 0, 6),
    ...(i.w ? { w: true, m: int(i.m, -5, 30), rg: i.rg === 'dist' ? 'dist' : 'cac', tp: /^[a-z]{1,16}$/.test(i.tp || '') ? i.tp : '', ab: list(i.ab, 12).filter((a) => /^[a-z]{1,16}$/.test(a)) } : {}),
    ...(i.o1 && typeof i.o1 === 'object' ? { o1: cleanO1(i.o1) } : {}), ...(i.fg ? { fg: true } : {}), ...(i.mu != null ? { mu: int(i.mu, 0, 999) } : {}), ...(int(i.q, 0, 99) ? { q: int(i.q, 0, 99) } : {}), ...(i.off ? { off: true } : {}), ...pic(i.img, file),
  } : null)).filter(Boolean);
  return { t: 'ars', text: '', ord: int(e.ord, 0, 999), title, x: str(e.x, 400), rev: e.rev !== false, items };
}

// ------------------------------------------------------------ pacote
export const limitOf = (type) => LIMITS.find(([re]) => re.test(type))?.[1] || 0;
// confere o índice; size = tamanho da parte dos arquivos
export function cleanMission(m, size = Infinity) {
  if (!m || typeof m !== 'object' || m.app !== 'rpgzitos' || m.type !== 'mission') return { err: 'Isso não é um pacote de missão do RPGzitos.' };
  if (!Number.isFinite(m.v) || m.v > MISSAO_V) return { err: 'Esta missão é de uma versão mais nova do app. Atualize o RPGzitos e tente de novo.' };
  if (!/^[a-z0-9-]{3,60}$/.test(m.id || '') || !str(m.name, 60).trim() || !m.campaign || typeof m.campaign !== 'object') return { err: 'Este pacote de missão está incompleto.' };
  const files = {};
  for (const [k, f] of Object.entries(m.files && typeof m.files === 'object' ? m.files : {}).slice(0, 200)) {
    if (!KEY.test(k) || !Number.isSafeInteger(f?.off) || !Number.isSafeInteger(f?.len) || f.off < 0 || f.len <= 0 || f.off + f.len > size || f.len > limitOf(f.type)) return { err: 'Este pacote de missão está estragado. Baixe o arquivo de novo.' };
    files[k] = { type: f.type, name: str(f.name, 80), off: f.off, len: f.len };
  }
  return { man: { app: 'rpgzitos', type: 'mission', v: MISSAO_V, id: m.id, ver: int(m.ver, 1, 9999, 1), sys: str(m.sys, 30), name: str(m.name, 60).trim(), desc: str(m.desc, 600), info: str(m.info, 120), cover: Object.hasOwn(files, m.cover) ? m.cover : '', campaign: m.campaign, files } };
}
// monta o arquivo. blobs: chave -> { type, name, data } (data: Blob, ArrayBuffer ou Uint8Array)
export function packMission(man, blobs) {
  const files = {}, parts = [];
  let off = 0;
  for (const [k, b] of Object.entries(blobs)) {
    const len = b.data.size ?? b.data.byteLength;
    files[k] = { type: b.type, name: b.name || k, off, len };
    parts.push(b.data);
    off += len;
  }
  const head = new TextEncoder().encode(JSON.stringify({ ...man, app: 'rpgzitos', type: 'mission', v: MISSAO_V, files }));
  const n = new DataView(new ArrayBuffer(4));
  n.setUint32(0, head.length, true);
  return new Blob([MAGIC, n.buffer, head, ...parts], { type: 'application/octet-stream' });
}
// lê o índice sem carregar os arquivos; base = onde começa a parte dos arquivos
export async function readMission(blob) {
  const bad = { err: 'Isso não é um pacote de missão do RPGzitos (arquivo .rpgmissao).' };
  if (!blob || blob.size < 14) return bad;
  const top = await blob.slice(0, 12).arrayBuffer();
  if (new TextDecoder().decode(top.slice(0, 8)) !== MAGIC) return bad;
  const len = new DataView(top).getUint32(8, true), base = 12 + len;
  if (len > MAX_HEAD || base > blob.size) return { err: 'Este pacote de missão está estragado. Baixe o arquivo de novo.' };
  let raw;
  try { raw = JSON.parse(await blob.slice(12, base).text()); } catch { return { err: 'Este pacote de missão está estragado. Baixe o arquivo de novo.' }; }
  const res = cleanMission(raw, blob.size - base);
  return res.err ? res : { ...res, base };
}
export const missionFile = (blob, base, f) => blob.slice(base + f.off, base + f.off + f.len, f.type);

// vida da criatura conforme o número de jogadores: [até 3, 4, 5 ou mais]
export const pvFor = (pv, players) => pv?.[Math.min(pv.length - 1, players <= 3 ? 0 : players === 4 ? 1 : 2)] || 1;

// roteiro simples a partir do que a campanha já tem: preparação e um passo por cena e por local de investigação
export function autoSteps({ state, scenes = [], chars = [], diary = [], o2inv }) {
  const step = (ord, ep, title, bl) => ({ id: 'roteiro' + ord, t: 'rot', ord, ep, title, bl });
  const l = [step(1, 'Preparação', 'Antes de começar', [{ t: 'gm', h: 'Como usar', x: 'Escolha quem joga com cada personagem e abra a mesa. Depois siga pelas cenas da lista.' }, ...(chars.length ? [{ t: 'fichas', h: 'Quem joga com quem' }] : [])])];
  for (const s of [{ id: 'main', name: state?.sceneName || 'Cena inicial' }, ...scenes.slice().sort((a, b) => (a.ord || 0) - (b.ord || 0))]) l.push(step(l.length + 1, 'Cenas', str(s.name, 80) || 'Cena', [{ t: 'sc', h: str(s.name, 80) || 'Cena', sc: s.id }]));
  for (const g of [...new Set(diary.filter((e) => e.t === 'o2poi').map((e) => e.gp || ''))].sort()) l.push(step(l.length + 1, 'Investigação', g || o2inv?.title || 'Investigação', [g ? { t: 'inv', h: g, gp: g, amb: o2inv?.amb || '' } : { t: 'aba', h: 'Abrir a investigação', x: 'Mostre os pontos de interesse conforme o grupo encontrar cada um.', tab: 'invest' }]));
  // Ordem 1: um passo por quadro de investigação que tem algum cartão
  const pistas = diary.filter((e) => e.t === 'pista');
  for (const b of [{ id: 'main', name: 'Principal' }, ...(state?.inv?.boards || [])]) {
    const daqui = pistas.filter((e) => (e.cl?.bd || 'main') === b.id);
    if (daqui.length) l.push(step(l.length + 1, 'Investigação', b.id === 'main' ? str(state?.inv?.title, 80) || 'Investigação' : b.name, [{ t: 'inv', h: '', gp: b.name, amb: '', ...(daqui.every((e) => e.cl?.pi) ? { md: 'pts' } : {}) }]));
  }
  return l.slice(0, 60);
}
// pista do Ordem 1 de volta ao começo: o que foi descoberto num ponto some; a pista revelada volta a trancada (se pedia
// teste) ou oculta. rev: o Mestre quer as reveladas já à vista quando o quadro abrir
const pistaZero = (cl, rev) => (cl?.pi ? { ...cl, pi: piZero(cl.pi) } : cl?.st === 'rev' && !rev ? { ...cl, st: cl.sk ? 'lock' : 'hid' } : cl);

// Uma campanha exportada (backup.js) vira missão pronta: volta ao começo. Sai quem jogava com quem, o que já foi mostrado e
// a rodada; pistas e imagens voltam a ficar escondidas. Sem roteiro, monta um simples: preparação e um passo por cena e
// por grupo de investigação.
export function toMission(pack, { sheets = true, players = [], rev = false } = {}) {
  const c = JSON.parse(JSON.stringify(pack));
  const gone = new Set(sheets ? [] : (c.chars || []).filter((x) => players.includes(x.uid)).map((x) => x.id));
  c.chars = (c.chars || []).filter((x) => !gone.has(x.id)).map(({ uid, owner, ...x }) => ({ ...x, d: { ...x.d, player: '', on: false } }));
  c.tokens = (c.tokens || []).filter((t) => !gone.has(t.cid)).map((t) => ({ ...t, uid: '' }));
  c.diary = (c.diary || []).map((e) => {
    if (e.t === 'o2poi') return { ...e, hid: true, rows: (e.rows || []).map(({ un, ...r }) => r) };
    if (e.t === 'o2ent') return { ...e, hid: true };
    if (e.t === 'rot' || e.t === 'ars') return e;
    return { ...e, rev: false, to: [], ...(e.t === 'pista' ? { cl: pistaZero(e.cl, rev) } : {}) };
  });
  // o handout que o roteiro mostra é guardado de novo quando o Mestre mostrar
  const shown = new Set(c.diary.filter((e) => e.t === 'rot').flatMap((e) => (e.bl || []).filter((b) => b.hd).map((b) => b.f)));
  c.diary = c.diary.filter((e) => e.t !== 'handout' || !e.img || !shown.has(e.img));
  // Ordem 1: os quadros começam fechados e o roteiro abre cada um
  if (['op', 'assim'].includes(c.sys) && c.state?.inv && c.diary.some((e) => e.t === 'pista')) c.state.inv = { ...c.state.inv, mainHid: true, boards: (c.state.inv.boards || []).map((b) => ({ ...b, hid: true })) };
  const inv0 = c.o2inv; // o roteiro automático ainda usa o título e o ambiente
  if (inv0) c.o2inv = { ...inv0, off: 0, k: '', rd: 1, rel: 0, ...(inv0.gp ? { gp: '', title: '' } : {}) };
  if (!c.diary.some((e) => e.t === 'rot')) {
    c.diary.push(...autoSteps({ ...c, o2inv: inv0 }));
  }
  return c;
}

// Atualiza uma campanha começada com a versão nova do pacote. news: registros montados por buildImport; now: os que a
// campanha tem. Passo com o mesmo título recebe o conteúdo novo (o id fica, para não perder o andamento); criatura com a
// mesma origem recebe a ficha nova, com o PV e o lugar de agora. O que falta entra escondido. Nada mais é tocado.
export function planUpdate(news, now, { cena0 = false } = {}) {
  const recs = [], sc = new Map([['main', 'main']]);
  const key = (s) => str(s, 80).trim().toLowerCase();
  for (const n of news.filter((r) => r.k === 'rpgn')) {
    const old = now.scenes.find((s) => key(s.name) === key(n.name));
    sc.set(n.id, old ? old.id : n.id);
    if (!old) recs.push({ ...n, cp: now.cp, open: false });
  }
  let steps = 0, beasts = 0;
  const used = new Set();
  for (const n of news.filter((r) => r.k === 'rpgd' && r.t === 'rot')) {
    const old = now.diary.find((e) => e.t === 'rot' && !used.has(e.id) && key(e.title) === key(n.title));
    if (old) used.add(old.id);
    recs.push({ ...n, id: old ? old.id : n.id, cp: now.cp, bl: n.bl.map((b) => (b.t === 'sc' ? { ...b, sc: sc.get(b.sc) || 'main' } : b)) });
    steps++;
  }
  for (const n of news.filter((r) => r.k === 'rpgk' && r.npc)) {
    const src = n.npc.src || n.npc.n;
    const olds = now.tokens.filter((t) => t.npc && (t.npc.src || t.npc.n) === src);
    const { n: _n, src: _s, pv: _p, pvMax: _m, pd: _d, pdMax: _x, fi, ...ficha } = n.npc;
    if (olds.length) for (const t of olds) recs.push({ ...t, npc: { ...t.npc, ...ficha, ...(n.npc.fs ? { fi: t.npc.fi || 0 } : {}) } });
    else recs.push({ ...n, cp: now.cp, sc: sc.get(n.sc) || 'main', hid: true });
    beasts++;
  }
  if (cena0) for (const t of now.tokens) if (t.cid && (t.sc || 'main') === 'main') recs.push({ k: 'rpgk', id: t.id, cp: t.cp, sc: t.sc, uid: t.uid, del: true });
  return { recs, steps, beasts };
}
