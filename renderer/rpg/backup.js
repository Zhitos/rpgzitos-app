// Backup de fichas e campanhas: monta o arquivo de exportação e transforma um arquivo importado em registros
// novos. Contas puras (sem tela nem rede). Tudo o que vem de fora é tratado como não confiável: campo a campo,
// com limites, e a importação sempre cria registros NOVOS (nunca sobrescreve nada que já existe).

import { temaDoSistema } from './op/temas.js';
import { cleanEnt } from './op2/compendio.js';
import { cleanPoi } from './op2/quadro.js';
import { cleanConflict, cleanRefuge } from './assim/rules.js';
import { cleanFicha } from './op2/criatura-dados.js';
import { cleanPi } from './op/pontos-dados.js';
import { blkHid, portas } from './fog.js';
import { relogios } from './relogio.js';
import { alOf } from './aluc.js';
import { cleanStep, cleanArs, stepFiles } from './missao-dados.js';
import { empacotar, desempacotar } from './tenebra/dados.js';

export const APP = 'rpgzitos';
export const BACKUP_V = 1;
export const MAX_BACKUP_CHARS = 60 * 1024 * 1024;

const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
const num = (v, a, b, d = 0) => (Number.isFinite(+v) && v !== null && v !== '' ? clamp(Math.trunc(+v), a, b) : d);
const clone = (o) => JSON.parse(JSON.stringify(o ?? null));
const b64 = (s) => str(s, 12000).replace(/[^A-Za-z0-9+/=]/g, '');

export function parseBackup(text) {
  if (typeof text !== 'string' || !text.trim()) return { err: 'O arquivo está vazio.' };
  if (text.length > MAX_BACKUP_CHARS) return { err: 'O arquivo é grande demais (passa de 60 MB).' };
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return { err: 'Isso não é um backup do RPGzitos (o arquivo não é um JSON válido).' };
  }
  if (!data || typeof data !== 'object' || data.app !== APP || !['character', 'campaign'].includes(data.type)) return { err: 'Isso não é um backup do RPGzitos.' };
  if (!Number.isFinite(data.v) || data.v > BACKUP_V) return { err: 'Esse backup é de uma versão mais nova do app. Atualize o RPGzitos e tente de novo.' };
  return { data };
}

// imagens dos itens da ficha (Ordem 2): trocadas pela chave ou pelo id novo
// Assimilação: conflito aberto, conflitos guardados, refúgio e dificuldade do jogo
const cleanAssim = (a) => ({ ...(a?.cf ? { ascf: cleanConflict(a.cf) } : {}), ...(Array.isArray(a?.cs) ? { ascs: a.cs.slice(0, 12).map(cleanConflict) } : {}), ...(a?.rf ? { asrf: cleanRefuge(a.rf) } : {}), ...(num(a?.dj, 0, 3) ? { asdj: num(a.dj, 0, 3) } : {}) });
const cleanNpcAs = (n) => ({ n: str(n.n, 40) || 'Criatura', src: str(n.src, 40), pv: num(n.pv, 0, 999, 10), pvMax: num(n.pvMax, 1, 999, 10) });
const invPics = (d, map) => (Array.isArray(d?.inv) && d.inv.some((x) => typeof x?.img === 'string') ? { inv: d.inv.map((x) => (typeof x?.img === 'string' ? { ...clone(x), img: (x.img && map(x.img)) || undefined } : clone(x))) } : {});

// ------------------------------------------------------------ exportar
export function packCharacter({ sys, d, imgKey = '', bodyKey = '', key = () => '' }) {
  return { app: APP, type: 'character', v: BACKUP_V, exported: new Date().toISOString(), sys, name: str(d?.name, 60), d: { ...clone(d), img: imgKey || undefined, body: bodyKey || undefined, ...invPics(d, key) } };
}

// key(idDoArquivo) devolve a chave da imagem dentro do backup ("img:3"), ou '' se a imagem não vai junto
export function packCampaign({ cp, sys, state, scenes, chars, tokens, diary, hb = [], tnb = [], tnbOp = {} }, key = () => '') {
  const st = state || {};
  const mapOut = (m) => {
    const o = clone(m || {});
    if (o.img) o.img = key(o.img);
    return o;
  };
  return {
    app: APP,
    type: 'campaign',
    v: BACKUP_V,
    exported: new Date().toISOString(),
    sys,
    campaign: { name: str(cp?.name, 60), desc: str(cp?.desc, 400), el: temaDoSistema(sys, cp?.el) || undefined, nf: cp?.nf === true || undefined, np: cp?.np === true || undefined },
    state: { map: mapOut(st.map), fog: clone(st.fog || {}), mist: clone(st.mist || {}), dark: clone(st.dark || {}), blk: clone(st.blk || {}), ...(st.mopen != null ? { mopen: !!st.mopen } : {}), ...(st.mfree ? { mfree: true } : {}), sceneName: str(st.sceneName, 60), sc: st.sc || 'main', inv: cleanInv(st.inv, key), ...(relogios(st.rel).length ? { rel: { l: relogios(st.rel).map((r) => ({ ...r, s: '' })) } } : {}) },
    scenes: scenes.map((s) => ({ id: s.id, name: s.name, ord: s.ord || 0, map: mapOut(s.map), fog: clone(s.fog || {}), mist: clone(s.mist || {}), dark: clone(s.dark || {}), blk: clone(s.blk || {}), ...(s.open != null ? { open: !!s.open } : {}), ...(s.free ? { free: true } : {}) })),
    chars: chars.map((c) => ({ id: c.id, uid: c.uid, owner: c.ownerName || '', d: { ...clone(c.d), img: c.d?.img ? key(c.d.img) : undefined, body: c.d?.body ? key(c.d.body) : undefined, ...invPics(c.d, key) } })),
    tokens: tokens.map((t) => ({
      id: t.id, uid: t.uid || '', cid: t.cid || '', npc: t.npc ? clone(t.npc) : undefined, x: t.x, y: t.y, sz: t.sz || 1, side: t.side || '', hid: !!t.hid || !!alOf(t), cond: clone(t.cond || []), img: t.img ? key(t.img) : '', simg: t.simg || undefined, tkf: t.tkf || undefined, sc: t.sc || 'main',
    })),
    hb: hb.map((e) => ({ t: e.t, st: e.st, d: e.t === 'amimg' ? { id: e.d?.id, img: e.d?.img ? key(e.d.img) : '' } : { ...clone(e.d), sym: e.d?.sym ? key(e.d.sym) : undefined, ban: e.d?.ban ? key(e.d.ban) : undefined, ...(e.d?.imf ? { imf: key(e.d.imf), imu: undefined } : {}), ...(e.d?.nel && (e.d.nel.sym || e.d.nel.ban) ? { nel: { ...e.d.nel, sym: e.d.nel.sym ? key(e.d.nel.sym) : undefined, symu: undefined, ban: e.d.nel.ban ? key(e.d.nel.ban) : undefined, banu: undefined } } : {}) } })),
    ...(st.o2inv && typeof st.o2inv === 'object' ? { o2inv: cleanO2inv(st.o2inv) } : {}),
    ...(sys === 'assim' ? { assim: clone({ cf: st.ascf, cs: st.ascs, rf: st.asrf, dj: st.asdj }) } : {}),
    ...(tnb.length ? { tnb: empacotar(tnb, key, tnbOp) } : {}), // documentos do Tenebra
    diary: diary.map((e) => (EXTRA.includes(e.t) ? extraOut(e, key) : { id: e.id, t: e.t, n: e.n || 0, title: e.title, text: e.text, img: e.img ? key(e.img) : '', rev: !!e.rev, to: clone(e.to || []), ts: e.ts || 0, ...(e.t === 'pista' ? { cl: { ...clone(e.cl || {}), ...(e.cl?.pi ? { pi: cleanPi(e.cl.pi, key) } : {}) } } : {}) })),
  };
}

// ------------------------------------------------------------ importar
const cleanMap = (m, imgId) => {
  const o = { cols: num(m?.cols, 5, 80, 30), rows: num(m?.rows, 5, 80, 20), nogrid: !!m?.nogrid };
  if (typeof m?.img === 'string' && m.img) o.img = imgId(m.img);
  return o;
};
const cleanMist = (m) => ({
  on: !!m?.on,
  lvl: num(m?.lvl, 0, 4, 1),
  area: m?.area === 'paint' ? 'paint' : 'all',
  aff: ['both', 'rit', 'cri', 'none'].includes(m?.aff) ? m.aff : m?.rules == null ? 'both' : m.rules ? 'both' : 'none',
  rules: ['both', 'rit', 'cri', 'none'].includes(m?.aff) ? m.aff !== 'none' : m?.rules == null ? true : !!m.rules,
  c: num(m?.c, 1, 200, 30),
  n: b64(m?.n),
});
const cleanFog = (f, uidOk = () => false) => ({ on: !!f?.on, ...(f?.sh === true ? { sh: true } : {}), mp: Object.fromEntries(Object.entries(f?.mp && typeof f.mp === 'object' ? f.mp : {}).filter(([u]) => uidOk(u)).slice(0, 12).map(([u, v]) => [u, b64(v)]).filter(([, v]) => v)), area: f?.area === 'paint' ? 'paint' : 'all', vis: num(f?.vis, 0, 12, 0), mem: !!f?.mem, c: num(f?.c, 1, 200, 30), b: b64(f?.b), m: b64(f?.m), k: b64(f?.k) });
const cleanDark = (d) => ({ on: !!d?.on, ...(d?.sh === true ? { sh: true } : {}), area: d?.area === 'paint' ? 'paint' : 'all', light: num(d?.light, 0, 20, 0), c: num(d?.c, 1, 200, 30), b: b64(d?.b), k: b64(d?.k) });
const cleanBlk = (b) => ({ c: num(b?.c, 1, 200, 30), w: b64(b?.w), o: b64(b?.o), ...(portas(b).length ? { d: portas(b) } : {}), ...(blkHid(b) ? { h: blkHid(b) } : {}) });
// a cena de investigação do Ordem 2: título, ambiente, grupo de pontos de interesse e rodada
const cleanO2inv = (v) => ({ k: str(v?.k, 12), title: str(v?.title, 80), amb: /^[a-z]{0,10}$/.test(v?.amb || '') ? v.amb || '' : '', gp: str(v?.gp, 60), rd: num(v?.rd, 1, 99, 1), rel: num(v?.rel, 0, 99), ...(v?.off ? { off: 1 } : {}) });
// registros do diário que não são texto do diário: vão inteiros, com os arquivos trocados pelas chaves do backup
const EXTRA = ['o2poi', 'o2ent', 'rot', 'ars'];
function extraOut(e, key) {
  const { k: _, cp, v, by, del, ...o } = clone(e);
  if (e.t === 'o2poi') return { ...o, ...cleanPoi(e, key) };
  if (e.t === 'ars') return { ...o, items: (o.items || []).map((i) => (i.img ? { ...i, img: key(i.img) || undefined } : i)) };
  if (e.t !== 'rot') return o;
  const m = new Map(stepFiles(e).map((f) => [f, key(f)]));
  return { ...o, bl: (o.bl || []).map((b) => (b.f ? { ...b, f: m.get(b.f) || '' } : b)) };
}
const grupo = (e) => ({ ...(e.gp ? { gp: str(e.gp, 60) } : {}), ...(e.so ? { so: 1 } : {}) }); // local a que pertence; so: só o Mestre mostra
const cleanO2 = (e, file) => (e.t === 'o2ent' ? { ...cleanEnt(e), title: str(e.title, 60) || 'Sem título', ...grupo(e) } : {
  title: str(e.title, 60) || 'Sem título', num: str(e.num, 6), ...grupo(e), x: str(e.x, 600), gx: str(e.gx, 3000), hid: e.hid !== false,
  ...cleanPoi(e, file),
});
const cleanNpc = (n) => ({
  n: str(n?.n, 60) || 'Criatura',
  src: str(n?.src, 60),
  at: Object.fromEntries(['f', 'a', 'i', 'v'].filter((k) => Number.isFinite(+n?.at?.[k])).map((k) => [k, num(n.at[k], 0, 30)])),
  pv: num(n?.pv, 0, 9999),
  pvMax: num(n?.pvMax, 1, 9999, 1),
  pm: num(n?.pm, 0, 9999),
  pmMax: num(n?.pmMax, 0, 9999),
  df: num(n?.df, 0, 99, 8),
  ds: num(n?.ds, 0, 60, 6),
  rd: num(n?.rd, 0, 99),
  atk: (Array.isArray(n?.atk) ? n.atk : []).slice(0, 8).map((a) => ({ n: str(a?.n, 40), k: a?.k === 'd' ? 'd' : 'c', d: str(a?.d, 30), t: str(a?.t, 30) })),
  ab: (Array.isArray(n?.ab) ? n.ab : []).slice(0, 12).map((x) => str(x, 60)).filter(Boolean),
});

// ameaça do Ordem Paranormal (ver threatToNpc): testes e ataques são pares [dados, bônus]
const par = (v, d = 1) => [num(v?.[0], -10, 30, d), num(v?.[1], -30, 99)];
const cleanNpcOp = (n) => ({
  n: str(n?.n, 60) || 'Ameaça', src: str(n?.src, 60), op: 1, vd: num(n?.vd, 0, 999), el: /^[a-z0-9-]{1,24}$/.test(n?.el || '') ? n.el : '', pg: num(n?.pg, 0, 9999),
  at: Object.fromEntries(['a', 'f', 'i', 'p', 'v'].map((k) => [k, num(n?.at?.[k], 0, 30, 1)])),
  pv: num(n?.pv, 0, 9999), pvMax: num(n?.pvMax, 1, 9999, 1), pm: num(n?.pm, 0, 9999), pmMax: num(n?.pmMax, 0, 9999), df: num(n?.df, 0, 99, 10), rd: num(n?.rd, 0, 99), ds: num(n?.ds, 0, 60, 9), mach: num(n?.mach, 0, 9999),
  ...Object.fromEntries(['ini', 'perc', 'fort', 'ref', 'von'].map((k) => [k, par(n?.[k])])),
  res: str(n?.res, 80), vul: str(n?.vul, 60), imu: str(n?.imu, 60), pp: [num(n?.pp?.[0], 0, 999), str(n?.pp?.[1], 40)],
  atk: (Array.isArray(n?.atk) ? n.atk : []).slice(0, 6).map((a) => ({ n: str(a?.n, 40), t: a?.t === 'dist' ? 'dist' : 'cc', m: num(a?.m, 1, 10, 2), cm: num(a?.cm, 1, 20, 20), a: par(a?.a), d: str(a?.d, 24) || '1d6', tp: str(a?.tp, 20) })),
  ab: (Array.isArray(n?.ab) ? n.ab : []).slice(0, 14).map((x) => str(x, 40)).filter(Boolean),
});

// NPC do Ordem 2: dados no lugar dos números (atributo e perícia de d4 a d20)
const D2 = [4, 6, 8, 10, 12, 20];
const cleanNpc2 = (n) => ({
  n: str(n?.n, 60) || 'Criatura',
  src: str(n?.src, 60),
  at: Object.fromEntries(['fis', 'men', 'emo'].map((k) => [k, D2.includes(n?.at?.[k]) ? n.at[k] : 6])),
  sk: Object.fromEntries(Object.entries(n?.sk && typeof n.sk === 'object' ? n.sk : {}).filter(([k, v]) => /^[a-z]+(:[a-z]+)?$/.test(k) && D2.includes(v)).slice(0, 40)),
  pv: num(n?.pv, 0, 9999), pvMax: num(n?.pvMax, 1, 9999, 1), pd: num(n?.pd, 0, 9999), pdMax: num(n?.pdMax, 0, 9999), rd: num(n?.rd, 0, 99),
  atk: (Array.isArray(n?.atk) ? n.atk : []).slice(0, 8).map((a) => ({ n: str(a?.n, 40), a: D2.includes(a?.a) ? a.a : 6, s: D2.includes(a?.s) ? a.s : 6, m: num(a?.m, -5, 60), rg: a?.rg === 'dist' ? 'dist' : 'cac' })),
  ab: str(n?.ab, 3000), ...cleanFicha(n),
});

// o que uma pista de investigação guarda além do diário: estado, teste para destrancar, ligações com outras pistas
// idMap (opcional): id antigo -> id novo, para a importação refazer as ligações
export function cleanClue(cl, idMap = null) {
  const st = ['hid', 'lock', 'rev'].includes(cl?.st) ? cl.st : 'hid';
  const mapId = (x) => (idMap ? idMap.get(String(x)) : typeof x === 'string' ? x : '');
  const lk = (Array.isArray(cl?.lk) ? cl.lk : []).map(mapId).filter((x) => typeof x === 'string' && x && x.length < 80).slice(0, 8);
  // fios: rótulo e cor de cada ligação (guardado na pista de onde o fio sai)
  const lkx = {};
  if (cl?.lkx && typeof cl.lkx === 'object') {
    for (const k of Object.keys(cl.lkx).slice(0, 20)) {
      const to = mapId(k);
      const v = cl.lkx[k] || {};
      const l = str(v.l, 20), c = LINE_COLORS.includes(v.c) ? v.c : '';
      const a = v.a ? 1 : 0, w = +v.w === 1 || +v.w === 3 ? +v.w : 0; // seta no fim do fio; espessura: 1 fino, 3 grosso (0 = normal)
      if (to && lk.includes(to) && (l || c || a || w)) lkx[to] = { l, c, ...(a ? { a } : {}), ...(w ? { w } : {}) };
    }
  }
  // campos extras por tipo de pista (descrição curta, uma linha cada)
  const f = {};
  if (cl?.f && typeof cl.f === 'object') for (const k of Object.keys(cl.f).slice(0, 8)) if (/^[a-z]{1,12}$/.test(k)) { const v = str(cl.f[k], 300); if (v) f[k] = v; }
  // camada extra: uma segunda parte da pista, que só abre com um teste
  const L = cl?.layer;
  const layer = L && typeof L === 'object' && str(L.text, 2000).trim() ? { text: str(L.text, 2000), sk: /^[a-z]{3,20}$/.test(L.sk || '') ? L.sk : 'investigacao', df: num(L.df, 0, 99, 12) } : null;
  // lugar no quadro: x de 0 a 1 da largura livre, y em pixels; -1 = ainda sem lugar (o quadro arruma sozinho)
  const pos = (v, lo, hi) => (v === null || v === '' || !Number.isFinite(+v) || +v < 0 ? -1 : Math.round(Math.min(hi, Math.max(lo, +v)) * 1000) / 1000);
  return {
    st, once: !!cl?.once, sk: /^[a-z]{3,20}$/.test(cl?.sk || '') ? cl.sk : '', df: num(cl?.df, 0, 99, 0), hide: !!cl?.hide,
    lk, lkx, cat: str(cl?.cat, 24), f, layer, ...(cl?.pi && typeof cl.pi === 'object' ? { pi: cleanPi(cl.pi) } : {}), // pi: ponto de investigação
    bd: /^[a-z0-9]{1,12}$/.test(cl?.bd || '') ? cl.bd : '', gp: str(cl?.gp, 30).trim(),
    x: pos(cl?.x, 0, 1), y: pos(cl?.y, 0, 6000),
  };
}
const LINE_COLORS = ['#b5121b', '#c99a12', '#2f6f8f', '#2f8f4f'];

// quadros de uma cena de investigação (nome e lista de quadros; o quadro "main" é sempre o principal)
export function cleanInv(inv, file = () => '') {
  const bg = (v) => { const f = typeof v === 'string' && /^[\w:.-]{1,100}$/.test(v) ? file(v) || '' : ''; return f ? { bg: f } : {}; }; // imagem no lugar da cortiça
  const boards = (Array.isArray(inv?.boards) ? inv.boards : []).slice(0, 12)
    .map((b) => ({ id: /^[a-z0-9]{1,12}$/.test(b?.id || '') && b.id !== 'main' ? b.id : '', name: str(b?.name, 40).trim(), hid: !!b?.hid, ...bg(b?.bg) }))
    .filter((b) => b.id && b.name);
  return { title: str(inv?.title, 60), intro: str(inv?.intro, 400), boards, mainHid: !!inv?.mainHid, ...(bg(inv?.mainBg).bg ? { mainBg: bg(inv.mainBg).bg } : {}) };
}

// ctx: { rid, cleanChar, sysOk(id), uidOk(uid), me, imgId(chave)->idDoArquivoNovoOu'' }
export function buildImport(data, ctx) {
  const { rid, cleanChar, sysOk, uidOk, me } = ctx;
  const imgId = ctx.imgId || (() => '');
  if (!sysOk(data.sys)) return { err: `Esta campanha usa o sistema "${str(data.sys, 30)}", que esta versão do app não tem.` };
  const cpId = 'rpgm:' + rid(10);
  const recs = [];
  const sceneIds = new Map([['main', 'main']]);
  const charIds = new Map();
  const now = Date.now();
  const okUids = (list) => (Array.isArray(list) ? list.filter((u) => typeof u === 'string' && uidOk(u)).slice(0, 60) : []);

  const scenes = (Array.isArray(data.scenes) ? data.scenes : []).slice(0, 40);
  for (const s of scenes) sceneIds.set(String(s?.id), 'rpgn:' + rid(10));
  scenes.forEach((s, i) => recs.push({ k: 'rpgn', id: sceneIds.get(String(s?.id)), cp: cpId, name: str(s?.name, 60) || 'Cena ' + (i + 2), ord: num(s?.ord, 0, 9999, i), map: cleanMap(s?.map, imgId), fog: cleanFog(s?.fog, uidOk), mist: cleanMist(s?.mist), dark: cleanDark(s?.dark), blk: cleanBlk(s?.blk), ...(s?.open != null ? { open: !!s.open } : {}), ...(s?.free ? { free: true } : {}) }));

  const st = data.state || {};
  recs.push({ k: 'rpgs', id: 'rpgs:' + cpId, cp: cpId, map: cleanMap(st.map, imgId), fog: cleanFog(st.fog, uidOk), mist: cleanMist(st.mist), dark: cleanDark(st.dark), blk: cleanBlk(st.blk), ...(st.mopen != null ? { mopen: !!st.mopen } : {}), ...(st.mfree ? { mfree: true } : {}), sceneName: str(st.sceneName, 60), sc: sceneIds.get(String(st.sc)) || 'main', inv: cleanInv(st.inv, imgId), ...(relogios(st.rel).length ? { rel: { l: relogios(st.rel).map((r) => ({ ...r, s: '' })) } } : {}), ...(data.o2inv ? { o2inv: cleanO2inv(data.o2inv) } : {}), ...(data.sys === 'assim' ? cleanAssim(data.assim) : {}), combat: { on: false, round: 1, turn: 0, order: [] }, req: null });

  for (const c of (Array.isArray(data.chars) ? data.chars : []).slice(0, 80)) {
    const id = 'rpgc:' + rid(12);
    charIds.set(String(c?.id), id);
    const raw = { ...(c?.d && typeof c.d === 'object' ? c.d : {}) };
    raw.img = typeof raw.img === 'string' && raw.img ? imgId(raw.img) : '';
    if (raw.body !== undefined) raw.body = typeof raw.body === 'string' && raw.body ? imgId(raw.body) : '';
    Object.assign(raw, invPics(raw, imgId));
    const d = cleanChar(raw);
    if (!d.img) delete d.img;
    recs.push({ k: 'rpgc', id, cp: cpId, uid: typeof c?.uid === 'string' && uidOk(c.uid) ? c.uid : me, d });
  }
  const charUid = new Map(recs.filter((r) => r.k === 'rpgc').map((r) => [r.id, r.uid]));

  for (const t of (Array.isArray(data.tokens) ? data.tokens : []).slice(0, 400)) {
    const base = { k: 'rpgk', id: 'rpgk:' + rid(12), cp: cpId, sc: sceneIds.get(String(t?.sc)) || 'main', x: num(t?.x, 0, 200), y: num(t?.y, 0, 200), sz: num(t?.sz, 1, 6, 1), hid: !!t?.hid };
    if (['a', 'e', 'n'].includes(t?.side)) base.side = t.side;
    if (typeof t?.img === 'string' && t.img) {
      const im = imgId(t.img);
      if (im) Object.assign(base, { img: im, ...(t.tkf ? { tkf: true } : {}) }); // tkf: a imagem já tem moldura própria
    }
    if (typeof t?.simg === 'string' && /^rpg-op\/(ameacas|homebrew)\/[a-z0-9-]+\.webp$/.test(t.simg)) base.simg = t.simg; // imagem do pacote (ameaça do livro)
    if (t?.cid) {
      const cid = charIds.get(String(t.cid));
      if (!cid) continue;
      recs.push({ ...base, uid: charUid.get(cid) || me, cid });
    } else if (t?.npc && typeof t.npc === 'object') {
      recs.push({ ...base, uid: '', cond: (Array.isArray(t.cond) ? t.cond : []).slice(0, 20).map((x) => str(x, 40)).filter(Boolean), npc: data.sys === 'assim' ? cleanNpcAs(t.npc) : data.sys === 'op2' ? cleanNpc2(t.npc) : data.sys === 'op' ? cleanNpcOp(t.npc) : cleanNpc(t.npc) });
    }
  }

  const diaryIn = (Array.isArray(data.diary) ? data.diary : []).slice(0, 300);
  const dIds = new Map(diaryIn.map((e) => [String(e?.id), 'rpgd:' + rid(10)]));
  diaryIn.forEach((e, i) => {
    if (e?.t === 'o2poi' || e?.t === 'o2ent') { // Ordem 2: pontos de interesse e manifestações continuam o que são (e escondidos)
      recs.push({ k: 'rpgd', id: dIds.get(String(e.id)), cp: cpId, t: e.t, text: '', ...cleanO2(e, imgId), ts: num(e.ts, 0, 8.64e15, now + i) });
      return;
    }
    if (e?.t === 'rot' || e?.t === 'ars') { // roteiro e arsenal de uma missão pronta
      const c = e.t === 'rot' ? cleanStep(e, { file: imgId, scene: (id) => sceneIds.get(String(id)) || '' }) : cleanArs(e, { file: imgId });
      if (c) recs.push({ k: 'rpgd', id: dIds.get(String(e.id)) || 'rpgd:' + rid(10), cp: cpId, ...c, ts: num(e.ts, 0, 8.64e15, now + i) });
      return;
    }
    const t = ['handout', 'pista'].includes(e?.t) ? e.t : 'sessao';
    const rec = { k: 'rpgd', id: dIds.get(String(e?.id)) || 'rpgd:' + rid(10), cp: cpId, t, n: num(e?.n, 0, 9999), title: str(e?.title, 80) || 'Sem título', text: str(e?.text, 6000), rev: !!e?.rev, to: okUids(e?.to), ts: num(e?.ts, 0, 8.64e15, now + i) };
    if (t === 'pista') {
      rec.cl = cleanClue(e?.cl, dIds);
      if (rec.cl.pi) rec.cl.pi = cleanPi(rec.cl.pi, imgId, uidOk);
      rec.rev = rec.cl.st === 'rev';
    }
    if (typeof e?.img === 'string' && e.img) {
      const im = imgId(e.img);
      if (im) rec.img = im;
    }
    recs.push(rec);
  });

  // rituais, habilidades e poderes criados pela mesa (Ordem Paranormal): voltam com o mesmo estado (aprovado ou pendente); o autor original não é guardado
  (Array.isArray(data.hb) ? data.hb : []).slice(0, 300).forEach((e) => {
    const d = e?.d;
    if (e?.t === 'ameaca' && d && typeof d === 'object' && str(d.n, 40)) {
      const ad = clone(d);
      delete ad.imf; delete ad.imu;
      const imf = typeof d.imf === 'string' && d.imf ? imgId(d.imf) : '';
      if (imf) { ad.imf = imf; ad.imu = me; }
      recs.push({ k: 'rpgh', id: 'rpgh:' + rid(12), cp: cpId, uid: me, t: 'ameaca', st: 'ok', d: ad, ts: now });
      return;
    }
    if (e?.t === 'elem' && d && typeof d === 'object' && str(d.n, 20)) {
      const sym = typeof d.sym === 'string' && d.sym ? imgId(d.sym) || undefined : undefined;
      const ban = typeof d.ban === 'string' && d.ban ? imgId(d.ban) || undefined : undefined;
      recs.push({ k: 'rpgh', id: 'rpgh:' + rid(12), cp: cpId, uid: sym || ban ? me : '', t: 'elem', st: 'ok', d: { n: str(d.n, 20), c: /^#[0-9a-f]{6}$/i.test(d.c) ? d.c : '#777777', sym, ban }, ts: now });
      return;
    }
    // imagem escolhida para uma ameaça (vira o token dela)
    if (e.t === 'amimg') {
      const im = typeof d?.img === 'string' && d.img ? imgId(d.img) : '';
      if (im && /^[a-z0-9-]{1,40}$/i.test(d.id || '')) recs.push({ k: 'rpgh', id: 'rpgh:' + rid(12), cp: cpId, uid: me, t: 'amimg', st: 'ok', d: { id: d.id, img: im }, ts: now });
      return;
    }
    // item criado na mesa (equipamento, arma ou proteção)
    if (e?.t === 'item' && d && typeof d === 'object' && str(d.n, 60)) {
      const k = ['i', 'a', 'p'].includes(d.k) ? d.k : 'i';
      const it = { n: str(d.n, 60), k, cat: ['0', 'I', 'II', 'III', 'IV'].includes(String(d.cat)) ? String(d.cat) : '0', e: num(d.e, 0, 10, 1), x: str(d.x, 3500) };
      if (k === 'a') Object.assign(it, { d: str(d.d, 20) || '1d6', c: str(d.c, 10) || 'x2', a: str(d.a, 10) || '—', t: str(d.t, 10) || 'C', g: ['cc', 'disp', 'fogo'].includes(d.g) ? d.g : 'cc', p: ['s', 't', 'p'].includes(d.p) ? d.p : 's', h: ['L', '1', '2'].includes(d.h) ? d.h : '1' });
      if (k === 'p') it.df = num(d.df, 0, 20, 0);
      recs.push({ k: 'rpgh', id: 'rpgh:' + rid(12), cp: cpId, uid: '', t: 'item', st: e.st === 'ok' ? 'ok' : 'pend', d: it, ts: now });
      return;
    }
    if (!d || typeof d !== 'object' || !['ritual', 'poder', 'hab'].includes(e.t) || !str(d.n, 60) || !str(d.x, 3500)) return;
    const el = (Array.isArray(d.el) ? d.el : []).map((x) => str(x, 24)).filter((x) => /^[a-z0-9-]{1,24}$/.test(x)).slice(0, 6);
    const nel = d.nel && typeof d.nel === 'object' && str(d.nel.n, 20) ? { n: str(d.nel.n, 20), c: /^#[0-9a-f]{6}$/i.test(d.nel.c) ? d.nel.c : '#777777' } : undefined;
    if (nel) { // imagem e banner do elemento novo: arquivos de quem importou
      const ns = typeof d.nel.sym === 'string' && d.nel.sym ? imgId(d.nel.sym) : '';
      const nb = typeof d.nel.ban === 'string' && d.nel.ban ? imgId(d.nel.ban) : '';
      if (ns) { nel.sym = ns; nel.symu = me; }
      if (nb) { nel.ban = nb; nel.banu = me; }
    }
    const clean = e.t === 'hab'
      ? { n: str(d.n, 60), cls: ['combatente', 'especialista', 'ocultista', 'sobrevivente'].includes(d.cls) ? d.cls : 'combatente', nex: num(d.nex, 0, 99, 0), u: str(d.u, 60), x: str(d.x, 3500) }
      : e.t === 'ritual'
      ? { n: str(d.n, 60), ci: num(d.ci, 1, 4, 1), el, ex: str(d.ex, 40), al: str(d.al, 40), tg: str(d.tg, 140), du: str(d.du, 40), re: str(d.re, 60), x: str(d.x, 3500), dis: num(d.dis, 0, 20, 0), ver: num(d.ver, 0, 20, 0), nel, sym: typeof d.sym === 'string' && d.sym ? imgId(d.sym) || undefined : undefined }
      : { n: str(d.n, 60), cat: ['geral', 'paranormal', 'combatente', 'especialista', 'ocultista'].includes(d.cat) ? d.cat : 'geral', req: str(d.req, 60), x: str(d.x, 3500), el: el.slice(0, 1), nel };
    recs.push({ k: 'rpgh', id: 'rpgh:' + rid(12), cp: cpId, uid: clean.sym || clean.nel?.sym || clean.nel?.ban ? me : '', t: e.t, st: e.st === 'ok' ? 'ok' : 'pend', d: clean, ts: now }); // o símbolo é um arquivo de quem importou
  });

  const tnb = data.sys === 'tenebra' ? desempacotar(data.tnb, { cp: cpId, me, uidOk, imgId }) : [];
  recs.push(...tnb);

  const cp = { k: 'rpgm', id: cpId, name: str(data.campaign?.name, 60) || 'Campanha importada', sys: data.sys, desc: str(data.campaign?.desc, 400), pl: [], ts: now };
  if (temaDoSistema(data.sys, data.campaign?.el)) cp.el = data.campaign.el;
  for (const k of ['nf', 'np']) if (data.campaign?.[k] === true) cp[k] = true; // jogadores não criam fichas; não escolhem as prontas
  return { cp, recs: [cp, ...recs], counts: { scenes: scenes.length, chars: charIds.size + tnb.filter((r) => r.d.disp).length, tokens: recs.filter((r) => r.k === 'rpgk').length, diary: recs.filter((r) => r.k === 'rpgd').length } };
}

// uma ficha avulsa: devolve a ficha limpa (com o sprite já trocado pelo id novo, se veio um)
export function buildCharacterImport(data, { cleanChar, imgId = () => '' }) {
  const raw = { ...(data.d && typeof data.d === 'object' ? data.d : {}) };
  raw.img = typeof raw.img === 'string' && raw.img ? imgId(raw.img) : '';
  if (raw.body !== undefined) raw.body = typeof raw.body === 'string' && raw.body ? imgId(raw.body) : '';
  Object.assign(raw, invPics(raw, imgId));
  const d = cleanChar(raw);
  if (!d.img) delete d.img;
  d.on = false;
  return d;
}
