// Mesa de RPG do rpgzitos (d2Trinities V1.2): mapa com tokens, iniciativa, rolagens, ficha, livro e painel do Mestre.
// Vira o rpg.bundle.js, que só carrega quando alguém abre a mesa. O app entrega a "api" (registros, rede, ícones).
//
// Registros replicados (assinados, como o resto do grupo):
//   rpgm  campanha    { name, sys, desc, pl }            só o Mestre (sys = sistema; pl = quem joga, vazio = todos)
//   rpgc  personagem  { cp, uid: dono, d: ficha }        dono ou Mestre alteram
//   rpgk  token       { cp, sc, uid, cid | npc, x, y, sz, side, hid, cond, som, al }   Mestre; o dono só o seu (som: ver voz.js; al: ver aluc.js)
//   rpgs  mesa        { cp, map, fog, sc, combat, req, tela, voz, aluc, rel, trilha, mis }  só o Mestre (uma por campanha; sc = cena ativa; ver tela.js, voz.js, aluc.js, relogio.js e missoes.js)
//   rpgn  cena        { cp, name, ord, map, fog }        só o Mestre
//   rpgd  diário      { cp, t: sessao|handout, title, text, img, rev, to }   só o Mestre
//   rpgr  rolagem     { cp, uid, ts, d }                 cada um as suas
//   rpgt  Tenebra     { cp, uid, p, d }                  ver tenebra/dados.js
// Registros sem "cp" são da mesa antiga (antes das campanhas) e pertencem à campanha 'rpgm:main'.
import * as R from './rules.js';
import { installPanels } from './panels.js';
import { spriteUrl } from './sprites.js';
import { systemOf } from './systems.js';
import { fogLoad, fogPack, fogMpLoad, fogSeen, fogRemember, fogVisible, fogPaint, fogHidesToken, fogClear, mistPack, mistLoad, mistClean, mistCovers, MEMB, blkLoad, blkPack, blkHid, portas, blkCovers, blkPathBlocked, darkClean, darkPack, darkIs } from './fog.js';
import { installExtras } from './extras.js';
import { installTela } from './tela.js';
import { installSom } from './som.js';
import { installAluc, alOf } from './aluc.js';
import { installRelogio } from './relogio.js';
import { installMissoes } from './missoes.js';
import { installOp } from './op/index.js';
import { temaDoSistema } from './op/temas.js';
import { installOp2 } from './op2/index.js';
import { installAssim } from './assim/index.js';
import { installTenebra } from './tenebra/index.js';

const CELL = 56; // px de um quadrado com zoom 1
const MAIN = 'rpgm:main'; // campanha da mesa antiga

export function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  if (typeof props === 'string') e.className = props;
  else if (props)
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'style' && typeof v === 'object') { for (const [sk, sv] of Object.entries(v)) sk.startsWith('--') ? e.style.setProperty(sk, sv) : (e.style[sk] = sv); }
      else if (k === 'dataset') Object.assign(e.dataset, v);
      else if (k.startsWith('on') && typeof v === 'function') {
        // handler que devolve false cancelaria o clique/tecla (campo sem foco, letra que não digita): o retorno é ignorado
        e[k] = function (ev) { v.call(this, ev); };
      } else if (k.startsWith('on') || k in e) e[k] = v;
      else e.setAttribute(k, v === true ? '' : v);
    }
  for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) e.append(kid);
  if (tag === 'button' && !e.getAttribute('type')) e.type = 'button';
  return e;
}
// troca/acrescenta filhos ignorando null e false (o DOM escreveria "null" na tela)
const kidsOf = (kids) => kids.flat(Infinity).filter((k) => k != null && k !== false);
export const fill = (node, ...kids) => node.replaceChildren(...kidsOf(kids));
export const add = (node, ...kids) => node.append(...kidsOf(kids));

function mount(root, api) {
  const me = api.me();
  const T = {
    api, root, h, R, me, fill, add,
    D: null,
    S: {
      cp: '', lobby: true, tab: 'mesa', fogMode: 'reveal', fogBrush: 3, actor: '', target: '', cid: '', mod: { dice: 0, flat: 0, df: '' }, called: '', man: '', charge: 3, tool: '', secret: false,
      view: { x: 20, y: 20, z: 1 }, turnUsed: { tok: '', std: false, mov: false, moved: 0 }, local: [], livro: { cat: 'regras', q: '', src: '', sel: null }, gmQ: '', selfPut: false, dirty: false,
    },
  };
  const S = T.S;
  const ic = (n, cls = 'sm') => api.icon(n, cls);
  T.ic = ic;
  const btn = (cls, iconName, text, onclick, title) => h('button', { class: cls, onclick, title }, iconName && ic(iconName), text);
  T.btn = btn;

  // ------------------------------------------------------------ dados (registros)
  const cache = new Map();
  T.MAIN = MAIN;
  const cpOf = (r) => r.cp || MAIN;
  T.cpOf = cpOf;
  T.recs = (k) => api.recs(k).filter((r) => cpOf(r) === S.cp); // só os registros da campanha aberta
  T.chars = () =>
    T.recs('rpgc').map((r) => {
      let c = cache.get(r.id);
      if (!c || c.v !== r.v) cache.set(r.id, (c = { v: r.v, d: (T.sys?.cleanChar || R.cleanChar)(r.d) }));
      return { id: r.id, uid: r.uid, d: c.d, rec: r };
    });
  T.charById = (id) => T.chars().find((c) => c.id === id);
  T.myChars = () => T.chars().filter((c) => c.uid === me.id);
  T.myChar = () => T.myChars().find((c) => c.d.on) || T.myChars()[0] || null;
  // Quem mestra: o dono do servidor (sempre, em todas as campanhas) e os co-mestres que ele declarou, só nas campanhas
  // que criaram ou em que o Mestre os pôs. T.isGm() vale para a campanha aberta; T.isGm(c) para a campanha c.
  T.isOwner = () => api.isGm();
  T.isCo = (uid) => api.isCo(uid);
  T.canCreate = () => api.isGm() || api.isCo(me.id);
  // o que quem criou a campanha liberou para os co-mestres convidados dela (o Mestre e quem criou podem tudo)
  T.CO_PERMS = [
    ['ed', 'Editar a campanha', 'Nome, descrição e quem joga'],
    ['co', 'Escolher os co-mestres', 'Pôr e tirar outros co-mestres desta campanha'],
    ['del', 'Apagar a campanha', 'Apaga tudo dela: fichas, cenas, tokens, diário e rolagens'],
    ['hb', 'Mudar o homebrew do grupo', 'Criar, editar, esconder e importar homebrew (vale para o grupo todo)'],
  ];
  T.coCan = (c, key) => {
    if (api.isGm()) return true;
    if (!c || c.synthetic) return false;
    if (c.gm === me.id) return key !== 'hb';
    if (!api.isCo(me.id) || !(c.co || []).includes(me.id)) return false;
    return key === 'ed' ? c.perm?.ed !== false : c.perm?.[key] === true;
  };
  T.canHomebrew = () => api.isGm() || (api.isCo(me.id) && T.campaigns().some((c) => !c.gm && !c.synthetic && (c.co || []).includes(me.id) && c.perm?.hb === true));
  T.gmUids = (c) => [...new Set([api.gm(), c?.gm, ...(c?.co || [])].filter((u) => u && (u === api.gm() || api.isCo(u))))];
  T.gmOf = (c) => !!c && !c.synthetic && T.gmUids(c).includes(me.id);
  let gmMemo = null;
  T.gmDirty = () => (gmMemo = null);
  T.isGm = (c) => {
    if (api.isGm()) return true;
    if (c) return T.gmOf(c);
    return (gmMemo ??= T.gmOf(S.cp ? T.cp() : null));
  };
  T.isGmUid = (uid) => !!uid && (uid === api.gm() || T.gmUids(T.cp()).includes(uid));
  T.canEditChar = (c) => !!c && (T.isGm() || (c.uid === me.id && T.cp()?.lk !== true));
  // O Mestre pode impedir os jogadores de criar fichas (nf: criar, sortear e importar) e de escolher as fichas prontas do
  // sistema (np). Quem mestra sempre pode; as fichas que já existem e as que o Mestre entrega continuam valendo.
  T.canNewChar = (ready = false) => T.isGm() || T.cp()?.[ready ? 'np' : 'nf'] !== true;
  T.anyNewChar = () => T.canNewChar() || (!!T.sys?.ready && T.canNewChar(true));
  // confere de novo na hora de gravar: a trava pode ter chegado com a janela de criação aberta
  T.mayNewChar = (ready = false) => {
    if (T.canNewChar(ready)) return true;
    api.toast(ready ? 'O Mestre não liberou as fichas prontas nesta campanha' : 'O Mestre não liberou a criação de fichas nesta campanha');
    return false;
  };
  T.noCharMsg = (txt) => (T.anyNewChar() ? txt : 'O Mestre escolhe os personagens desta campanha. Peça a ele o seu.');
  // no lugar dos botões de criar, para quem ainda não tem ficha
  T.noCharBox = () => h('span', { class: 'rt-nochar', role: 'status' }, T.anyNewChar() ? 'Nesta campanha o Mestre só liberou as fichas prontas. Escolha uma abaixo.' : 'Nesta campanha é o Mestre quem escolhe os personagens. Quando ele entregar uma ficha a você, ela aparece aqui.');
  T.putChar = (c, d) => {
    S.selfPut = true;
    try {
      api.put({ k: 'rpgc', id: c.id, cp: S.cp, uid: c.uid, d: (T.sys?.cleanChar || R.cleanChar)(d) });
    } finally {
      S.selfPut = false;
    }
  };
  // a mesa (mapa, cena ativa, combate) de cada campanha; a da campanha antiga continua com o id 'rpgs'
  T.stateId = () => (S.cp === MAIN ? 'rpgs' : 'rpgs:' + S.cp);
  T.state = () => api.get(T.stateId()) || { k: 'rpgs', id: T.stateId(), cp: S.cp, map: { cols: 30, rows: 20 }, combat: { on: false, round: 1, turn: 0, order: [] } };
  T.putState = (patch) => api.put({ ...T.state(), k: 'rpgs', id: T.stateId(), cp: S.cp, ...patch });
  // cenas: 'main' é o mapa da própria mesa (state.map); as outras são registros rpgn
  T.scenes = () => T.recs('rpgn').sort((a, b) => (a.ord || 0) - (b.ord || 0) || String(a.id).localeCompare(b.id));
  // Cenas abertas e quem vê cada uma. Cada cena tem "aberta" (rpgn.open; a cena inicial: state.mopen) e "quem vê" (rpgn.to;
  // state.mto; vazio = todos os jogadores). Mesas antigas, sem a marca, têm só a cena ativa (state.sc) aberta.
  // O Mestre olha e edita a cena que escolheu (S.gmSc); o jogador escolhe entre as cenas abertas que podem ser vistas por ele.
  const scOk = (id) => {
    if (id === 'main') return true;
    const r = id ? api.get(id) : null;
    return !!r && r.k === 'rpgn' && !r.del && cpOf(r) === S.cp;
  };
  T.activeId = () => {
    const id = T.state().sc;
    return id && id !== 'main' && scOk(id) ? id : 'main';
  };
  T.sceneRaw = (id) => (id === 'main' ? T.state() : api.get(id)) || {};
  T.isOpen = (id) => {
    const r = T.sceneRaw(id);
    const v = id === 'main' ? r.mopen : r.open;
    return v == null ? id === T.activeId() : !!v;
  };
  T.sceneTo = (id) => {
    const r = T.sceneRaw(id);
    const l = id === 'main' ? r.mto : r.to;
    return Array.isArray(l) ? l.filter((u) => typeof u === 'string') : [];
  };
  // "sem token": o Mestre deixa os jogadores verem a cena sem o personagem deles nela (rpgn.free; a cena inicial: state.mfree)
  T.sceneFree = (id) => !!(id === 'main' ? T.sceneRaw(id).mfree : T.sceneRaw(id).free);
  T.canSeeScene = (id, uid) => T.isOpen(id) && (!T.sceneTo(id).length || T.sceneTo(id).includes(uid));
  T.visibleScenes = (uid) => ['main', ...T.scenes().map((x) => x.id)].filter((id) => T.canSeeScene(id, uid));
  T.scId = () => {
    if (S.ov) return S.ov; // desenhando um painel que não é o ativo: tudo (mapa, névoa, tokens) lê a cena dele
    if (!S.cp) return 'main';
    if (T.isGm()) return S.gmSc && scOk(S.gmSc) ? S.gmSc : T.activeId();
    const vis = T.visibleScenes(me.id);
    // o jogador está na cena do personagem dele; o seletor da mesa deixa olhar outra cena aberta (até o personagem mudar de cena)
    const tok = T.recs('rpgk').find((x) => x.uid === me.id && x.cid);
    const home = tok ? tok.sc || 'main' : '';
    if (S.pSc && S.pScHome === home && vis.includes(S.pSc)) return S.pSc;
    if (home && vis.includes(home)) return home;
    const a = T.activeId();
    return vis.includes(a) ? a : vis[0] || a;
  };
  T.pickMyScene = (id) => {
    const tok = T.recs('rpgk').find((x) => x.uid === me.id && x.cid);
    S.pSc = id;
    S.pScHome = tok ? tok.sc || 'main' : '';
    T.refreshScene?.();
  };
  // o Mestre mostrou uma cena: a tela do jogador vai para ela (o aviso pode chegar antes da cena abrir, por isso tenta de novo)
  T.lookScene = (id, n = 0) => {
    if (!S.cp || S.lobby) return;
    if (!T.visibleScenes(me.id).includes(id)) return void (n < 8 && setTimeout(() => T.lookScene(id, n + 1), 400));
    if (S.tab !== 'mesa') T.go('mesa');
    T.pickMyScene(id);
    api.toast('O Mestre mostrou a cena: ' + T.sceneNameOf(id));
  };
  // jogador sem nenhuma cena aberta para ele
  T.noScene = () => !!S.cp && !T.isGm() && !T.visibleScenes(me.id).length;
  T.scene = () => {
    const id = T.scId();
    return id !== 'main' ? api.get(id) : null;
  };
  T.sceneName = () => T.scene()?.name || T.state().sceneName || 'Cena inicial';
  T.map = () => (T.scene() ? T.scene().map : T.state().map) || {};
  T.fogRaw = () => (T.scene() ? T.scene().fog : T.state().fog) || {};
  T.putMap = (patch) => {
    const sc = T.scene();
    if (sc) api.put({ ...sc, map: { ...(sc.map || {}), ...patch } });
    else T.putState({ map: { ...(T.state().map || {}), ...patch } });
  };
  // neblina paranormal da cena ativa (fica ao lado da névoa de guerra; as duas podem estar ligadas juntas)
  T.mistRaw = () => (T.scene() ? T.scene().mist : T.state().mist) || {};
  T.putMist = (mist) => {
    const sc = T.scene();
    if (sc) api.put({ ...sc, mist });
    else T.putState({ mist });
  };
  const putFogOf = (id, fog) => {
    if (id === 'main') return T.putState({ fog });
    const sc = api.get(id);
    if (sc) api.put({ ...sc, fog });
  };
  T.putFog = (fog) => putFogOf(T.scId(), fog);
  // paredes e objetos da cena (máscaras): parede bloqueia passagem e visão, objeto só a passagem
  const bkCache = new Map();
  T.blkRawOf = (sc) => (sc === 'main' ? T.state().blk : api.get(sc)?.blk) || {};
  T.blkCtx = (sc = T.scId()) => {
    const m = T.mapOf(sc);
    const cols = m.cols || 30, rows = m.rows || 20;
    const raw = T.blkRawOf(sc);
    const key = `${cols}x${rows}|${raw.c}|${raw.w || ''}|${raw.o || ''}|${JSON.stringify(raw.d || 0)}|${raw.h || ''}`;
    const hit = bkCache.get(sc);
    if (hit && hit.key === key) return hit.ctx;
    const ctx = { ...blkLoad(raw, cols, rows), any: !!(raw.w || raw.o), d: portas(raw).filter((p) => p[0] < cols && p[1] < rows), h: blkHid(raw) };
    bkCache.set(sc, { key, ctx });
    return ctx;
  };
  // mostra ou esconde dos jogadores o desenho das paredes ('w'), dos objetos ('o') ou das portas ('d') desta cena
  T.setBlkHid = (t, hid, id = T.scId()) => {
    const { h: was, ...rest } = T.blkRawOf(id);
    const hs = blkHid({ h: (was || '').replace(t, '') + (hid ? t : '') });
    const blk = hs ? { ...rest, h: hs } : rest;
    if (id === 'main') T.putState({ blk });
    else api.put({ ...api.get(id), blk });
  };
  T.putBlk = (w, o, d, id = T.scId()) => {
    const bc = T.blkCtx(id);
    const { d: was, ...rest } = blkPack(T.blkRawOf(id), bc.cols, w, o);
    const doors = d || bc.d;
    const blk = doors.length ? { ...rest, d: doors } : rest;
    if (id === 'main') T.putState({ blk });
    else api.put({ ...api.get(id), blk });
  };
  // portas: st 0 fecha, 1 abre, 2 tranca. Não fecha em cima de quem está no vão
  T.portaEm = (x, y, id = T.scId()) => T.blkCtx(id).d.find((p) => p[0] === x && p[1] === y) || null;
  T.setPorta = (x, y, st, id = T.scId()) => {
    const bc = T.blkCtx(id), p = T.portaEm(x, y, id);
    if (!p || p[2] === st) return false;
    if (st !== 1 && T.tokensIn(id).some((t) => !alOf(t) && x >= t.x && x < t.x + (t.sz || 1) && y >= t.y && y < t.y + (t.sz || 1))) return false;
    const w = Uint8Array.from(bc.w);
    w[y * bc.cols + x] = st === 1 ? 0 : 1;
    T.putBlk(w, bc.o, bc.d.map((q) => (q === p ? [x, y, st] : q)), id);
    return true;
  };
  // o personagem deste jogador está encostado na porta?
  const pertoDaPorta = (uid, x, y, id) => T.tokensIn(id).some((t) => t.cid && T.tokOwner(t) === uid && x >= t.x - 1 && x <= t.x + (t.sz || 1) && y >= t.y - 1 && y <= t.y + (t.sz || 1));
  // porta escondida nesta cena: o jogador não vê nem mexe, só o Mestre
  const portaOculta = (id) => T.blkCtx(id).h.includes('d');
  function clickPorta(p, right) {
    const [x, y, st] = p;
    if (T.isGm()) {
      if (!T.setPorta(x, y, right ? (st === 2 ? 0 : 2) : st === 1 ? 0 : 1)) api.toast('Tem alguém no vão da porta');
      return;
    }
    if (right) return;
    if (!pertoDaPorta(me.id, x, y, T.scId())) return api.toast('Chegue perto da porta para mexer nela');
    if (st === 2) return api.toast('A porta está trancada');
    if (!api.gmOnline()) return api.toast('A porta só abre com o Mestre na mesa');
    api.send({ t: 'porta', cp: S.cp, sc: T.scId(), x, y, st: st === 1 ? 0 : 1 }); // quem grava a cena é o Mestre
  }
  // escuridão e luz da cena (mesmo molde da névoa de guerra)
  T.darkRaw = () => (T.scene() ? T.scene().dark : T.state().dark) || {};
  T.putDark = (dark) => {
    const sc = T.scene();
    if (sc) api.put({ ...sc, dark });
    else T.putState({ dark });
  };
  T.tokRaw = () => T.recs('rpgk').filter((t) => (t.sc || 'main') === T.scId()); // tokens da cena ativa, sem filtro de visão
  // névoa de guerra da cena ativa: máscaras já em arrays, e o que cada personagem enxerga agora
  // Visão individual: cada jogador só recebe na tela o que os personagens DELE enxergam. T.viewer() diz de quem é a tela:
  // o uid do jogador, ou vazio para o Mestre (que soma todos). Vale para a névoa e para a luz, a não ser com "sh" ligado.
  T.tokOwner = (t) => T.charById(t.cid)?.uid || t.uid || '';
  T.viewer = () => {
    if (!T.isGm()) return me.id;
    if (!S.asPlayer) return '';
    const pl = T.playerList();
    if (pl.some((p) => p.uid === S.asUid)) return S.asUid;
    const here = new Set(T.tokRaw().filter((t) => t.cid).map(T.tokOwner));
    return (pl.find((p) => here.has(p.uid)) || pl[0])?.uid || '';
  };
  // de onde se enxerga (ou se ilumina) na tela de quem está olhando
  const eyesFor = (sh) => {
    const v = sh ? '' : T.viewer();
    return T.tokRaw().filter((t) => t.cid && (!v || T.tokOwner(t) === v));
  };
  // quem olha uma cena "sem token" e não tem personagem nela: vê o que os personagens de lá enxergam
  const guest = () => { const v = T.viewer(); return !!v && T.sceneFree(T.scId()) && !eyesFor(false).length; };
  T.isGuest = () => !T.isGm() && guest() && T.recs('rpgk').some((t) => t.cid && T.tokOwner(t) === me.id); // só olhando: o personagem está em outra cena
  const fogBase = (f, m) => {
    const cols = m.cols || 30, rows = m.rows || 20;
    return { on: !!f.on, area: f.area === 'paint' ? 'paint' : 'all', k: f.area === 'paint' ? fogLoad(f, cols, rows, 'k') : null, cols, rows, radius: R.clamp(R.int(f.vis), 0, 12), mem: !!f.mem, sh: f.sh === true, b: fogLoad(f, cols, rows, 'b'), m: fogLoad(f, cols, rows, 'm'), mp: fogMpLoad(f, cols, rows), vis: null };
  };
  let fcCache = null;
  let mcCache = null;
  let dcCache = null;
  T.fogDirty = () => ((fcCache = null), (mcCache = null), (dcCache = null));
  T.fogCtx = () => {
    if (fcCache) return fcCache;
    const fc = fogBase(T.fogRaw(), T.map());
    const gu = guest();
    fc.viewer = fc.sh || gu ? '' : T.viewer();
    fc.solo = !!fc.viewer;
    // cena vazia e nada revelado à mão: a névoa cobriria tudo, então o visitante vê a cena inteira
    if (gu && fc.area === 'all' && !eyesFor(true).length && !fc.b.some((v) => v)) fc.on = false;
    if (fc.solo) fc.mine = new Set(eyesFor(false).map((t) => t.id));
    if (fc.on && fc.radius > 0) fc.vis = fogVisible(eyesFor(fc.sh || gu), fc.cols, fc.rows, fc.radius, T.blkCtx().w); // a parede aparece mas esconde o que tem atrás
    return (fcCache = fc);
  };
  T.darkCtx = () => {
    if (dcCache) return dcCache;
    const m = T.map();
    const raw = T.darkRaw();
    const cols = m.cols || 30, rows = m.rows || 20;
    const d = darkClean(raw);
    const dc = { ...d, cols, rows, b: fogLoad(raw, cols, rows, 'b'), k: d.area === 'paint' ? fogLoad(raw, cols, rows, 'k') : null, lit: null };
    if (dc.on && dc.light > 0) dc.lit = fogVisible(eyesFor(dc.sh || guest()), cols, rows, dc.light, T.blkCtx().w);
    return (dcCache = dc);
  };
  T.mistCtx = () => {
    if (mcCache) return mcCache;
    const m = T.map();
    const cols = m.cols || 30, rows = m.rows || 20;
    const f = mistClean(T.mistRaw());
    if (!T.mistOk()) f.on = false; // a membrana é do Ordem Paranormal; no Assimilação a mesma camada é neblina comum
    return (mcCache = { ...f, cols, rows, n: mistLoad(f, cols, rows) });
  };
  T.mistOk = () => ['op', 'op2', 'assim'].includes(T.sys?.id);
  T.mistClima = () => T.sys?.id === 'assim'; // só clima: neblina comum, sem membrana nem regra
  T.putMistMask = (n) => T.putMist(mistPack(T.mistRaw(), T.mistCtx().cols, n));
  // regras do estado da membrana para quem está dentro dela (só campanhas com sistema, e só se o Mestre deixou as regras ligadas)
  // kind: 'rit' (rituais) ou 'cri' (outros efeitos, como o reforço das criaturas); sem kind vale se algum estiver ligado
  T.mistFx = (inf, kind) => {
    const mc = T.mistCtx();
    if (!T.mistOk() || T.mistClima() || !mc.on || mc.aff === 'none') return null;
    if (kind && mc.aff !== 'both' && mc.aff !== kind) return null;
    if (!mistCovers(mc, inf?.tok || inf)) return null;
    return { lvl: mc.lvl, ...MEMB[mc.lvl] };
  };
  T.mistIn = (tok) => T.mistCtx().on && T.mistCtx().lvl > 0 && mistCovers(T.mistCtx(), tok);
  T.putMasks = (b, m, k, mp) => { const fc = T.fogCtx(); T.putFog(fogPack(T.fogRaw(), fc.cols, b, m, k || (fc.area === 'paint' ? fc.k : null), mp)); };
  // troca entre visão individual e visão somada; ao somar, a memória do grupo ganha o que cada um já tinha visto
  T.setFogShared = (sh) => {
    const fc = T.fogCtx();
    const m = Uint8Array.from(fc.m);
    if (sh) for (const a of Object.values(fc.mp)) a.forEach((v, i) => v && (m[i] = 1));
    T.putFog({ ...fogPack(T.fogRaw(), fc.cols, fc.b, m, fc.k), sh: !!sh });
  };
  // o Mestre pode ver a mesa do jeito que os jogadores veem (névoa inteira, sem tokens escondidos)
  T.viewAsPlayer = () => T.isGm() && !!S.asPlayer;
  // alucinação: só quem o Mestre escolheu vê (e a névoa continua valendo)
  T.tokVisible = (t) => {
    if (T.isGm() && !T.viewAsPlayer()) return true;
    const al = alOf(t);
    return (al ? al.includes(T.viewer()) : !t.hid) && !fogHidesToken(T.fogCtx(), t);
  };
  // personagem sem ficha (a ficha foi apagada) não aparece nem ocupa quadrado
  const orphan = (t) => !!t.cid && !T.charById(t.cid);
  T.tokens = () => T.tokRaw().filter((t) => !orphan(t) && T.tokVisible(t));
  // ---- ocupação do mapa: duas criaturas não dividem o mesmo quadrado (o token pode ocupar vários: sz x sz)
  T.tokensIn = (sc = T.scId()) => T.recs('rpgk').filter((t) => (t.sc || 'main') === sc && !orphan(t));
  T.mapOf = (sc = T.scId()) => (sc === 'main' ? T.state().map : api.get(sc)?.map) || {};
  T.isFree = (x, y, sz = 1, ignoreId = '', sc = T.scId()) => {
    const m = T.mapOf(sc);
    if (x < 0 || y < 0 || x + sz > (m.cols || 30) || y + sz > (m.rows || 20)) return false;
    if (blkCovers(T.blkCtx(sc), x, y, sz)) return false; // parede e objeto ocupam o quadrado como uma criatura
    return !T.tokensIn(sc).some((t) => t.id !== ignoreId && !alOf(t) && x < t.x + (t.sz || 1) && t.x < x + sz && y < t.y + (t.sz || 1) && t.y < y + sz);
  };
  // o quadrado livre mais perto de (x, y); null se o mapa estiver cheio
  T.findFree = (x, y, sz = 1, ignoreId = '', sc = T.scId()) => {
    const m = T.mapOf(sc);
    const cols = m.cols || 30, rows = m.rows || 20;
    x = R.clamp(Math.round(x), 0, Math.max(0, cols - sz));
    y = R.clamp(Math.round(y), 0, Math.max(0, rows - sz));
    for (let r = 0; r <= Math.max(cols, rows); r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && T.isFree(x + dx, y + dy, sz, ignoreId, sc)) return { x: x + dx, y: y + dy };
    return null;
  };
  T.canCtl = (t) => !!t && (T.isGm() || (t.uid && t.uid === me.id));
  // mover: o Mestre sempre; o jogador só no próprio token e, em combate, só na vez dele na iniciativa
  T.canMove = (t) => !!t && (T.isGm() || (T.canCtl(t) && (!combat().on || T.curTok() === t.id)));
  T.putTok = (t, patch) => api.put({ ...t, ...patch });
  // tira o token do mapa (o personagem continua existindo e dá para pôr de novo); vale para o Mestre e para o dono da ficha
  T.unplaceTok = (tok) => {
    if (!tok || !T.canCtl(tok)) return;
    if (S.actor === tok.id) S.actor = '';
    if (S.target === tok.id) S.target = '';
    api.put({ k: 'rpgk', id: tok.id, cp: tok.cp, sc: tok.sc, uid: tok.uid, del: true });
    T.renderTab?.();
  };
  // escolher uma imagem do PC (sprite de token); guarda no grupo e devolve o id
  T.pickImage = (cb, maxMb = 2) => {
    const f = h('input', { type: 'file', accept: 'image/*' });
    f.onchange = async () => {
      const file = f.files[0];
      if (!file) return;
      if (file.size > maxMb * 1024 * 1024) return api.toast(`A imagem passa de ${maxMb} MB`);
      cb(await api.addFile(file));
    };
    f.click();
  };
  T.userName = (uid) => api.user(uid)?.name || 'Alguém';

  // tudo o que a mesa precisa saber de um token (personagem ou criatura do Mestre)
  T.info = (t) => {
    if (!t) return null;
    const base = { id: t.id, x: t.x, y: t.y, sz: t.sz || 1, side: t.side || 'e', hid: !!t.hid && !alOf(t), tok: t };
    if (T.sysx) return T.sysx.info(t, base);
    if (t.cid) {
      const c = T.charById(t.cid);
      if (!c) return { ...base, name: '(sem ficha)', color: '#666', conds: [], pv: 0, pvMax: 1, pm: 0, pmMax: 0, npc: true, def: 8, at: {}, down: false, desl: 6 };
      const d = R.derive(c.d, T.D);
      return { ...base, side: t.side || 'a', name: c.d.name || T.userName(c.uid), color: api.user(c.uid)?.color || '#5b7bf0', conds: c.d.conds, pv: c.d.pv, pvMax: c.d.pvMax, pm: c.d.pm, pmMax: c.d.pmMax, npc: false, char: c, der: d, esq: d.esq, blq: d.blq, rd: d.rd, det: d.det, canBlock: d.canBlock, at: c.d.at, down: c.d.pv <= 0, desl: d.desl };
    }
    const n = t.npc || {};
    return { ...base, name: n.n || 'Criatura', color: base.side === 'a' ? '#3c9d6b' : base.side === 'n' ? '#6b7280' : '#b8423f', conds: t.cond || [], pv: n.pv ?? 0, pvMax: n.pvMax || 1, pm: n.pm || 0, pmMax: n.pmMax || 0, npc: true, def: n.df ?? 8, rd: n.rd || 0, det: n.df ?? 8, at: n.at || {}, down: (n.pv ?? 0) <= 0, desl: n.ds || 6, mon: n };
  };
  T.infos = () => T.tokens().map(T.info);
  T.infosAll = () => T.tokensIn().map(T.info); // sem filtro de visão: regras de rodada valem também para quem está na névoa
  T.setConds = (inf, conds) => {
    if (inf.char) T.putChar(inf.char, { ...inf.char.d, conds });
    else T.putTok(inf.tok, { cond: conds });
  };
  T.setVital = (inf, key, val) => {
    if (T.sysx) return T.sysx.setVital(inf, key, val);
    if (inf.char) {
      const d = { ...inf.char.d, [key]: R.clamp(val, 0, inf.char.d[key + 'Max']) };
      if (key === 'pv') d.conds = d.pv <= 0 ? [...new Set([...d.conds, 'por-um-fio'])] : d.conds.filter((x) => x !== 'por-um-fio');
      T.putChar(inf.char, d);
    } else T.putTok(inf.tok, { npc: { ...inf.tok.npc, [key]: R.clamp(val, 0, inf.tok.npc[key + 'Max'] ?? 9999) } });
  };

  // ------------------------------------------------------------ registro de rolagens
  T.log = (d, secret) => {
    const rec = { k: 'rpgr', id: 'rpgr:' + R.rid(12), cp: S.cp, uid: me.id, ts: Date.now(), d };
    const al = d.tok && alOf(api.get(d.tok)); // rolagem de uma alucinação: só quem a vê fica sabendo
    if (al) rec.to = al;
    if (secret) {
      S.local.push({ ...rec, secret: true });
      renderLog();
    } else api.put(rec);
    api.sfx?.(d.crit || '');
    if (!secret && d.total != null) api.onRoll?.(d);
    return rec;
  };
  T.note = (text, kind = 'note', tok = '') => T.log({ t: kind, who: T.isGm() ? 'Mestre' : me.name, text, ...(tok ? { tok } : {}) });
  const whoOf = (inf) => (inf ? inf.name : T.myChar()?.d.name || me.name);

  // Teste: n dados + partes fixas (atributo, bônus…). Usa e zera os modificadores do painel.
  T.rollTest = ({ label, n, parts = [], df, threat, tok, kind = 'test', extra = {}, sub }) => {
    const mods = [];
    if (S.mod.dice) mods.push({ l: S.mod.dice > 0 ? 'Vantagem' : 'Desvantagem', d: S.mod.dice });
    if (S.mod.flat) parts = [...parts, { l: 'Bônus', v: S.mod.flat }];
    n = Math.max(0, n + S.mod.dice + (extra.dice || 0));
    const dice = R.rollDice(n);
    const total = dice.reduce((a, b) => a + b, 0) + parts.reduce((a, p) => a + p.v, 0);
    const crit = R.evalCrit(dice, threat);
    const dif = df ?? (R.int(S.mod.df) || 0);
    const d = { t: kind, who: whoOf(tok), tok: tok?.id, label, sub, dice, parts, total, crit, mods };
    if (dif) {
      d.df = dif;
      d.ok = crit === 'crit' ? true : crit === 'fumble' ? false : total >= dif;
    }
    S.mod = { dice: 0, flat: 0, df: '' };
    return d;
  };
  T.testAttr = (inf, attr, label) => {
    const a = R.AT_BY[attr];
    const d = T.rollTest({ label: label || 'Teste de ' + a.n, n: 2, parts: [{ l: a.s, v: inf?.at?.[attr] || 0 }], tok: inf });
    T.log(d, S.secret);
    renderDock();
  };
  T.testSkill = (c, skillId, inf, df) => {
    const sk = T.D.skills.find((s) => s.id === skillId);
    if (!sk || !c) return;
    const pts = c.d.sk[skillId] || 0;
    const attr = sk.at.reduce((best, a) => (c.d.at[a] > c.d.at[best] ? a : best), sk.at[0]);
    const exhausted = c.d.pm <= 0 && c.d.pmMax > 0;
    const d = T.rollTest({ label: sk.n, sub: R.ptsText(pts), n: R.skillDice(pts), parts: [{ l: R.AT_BY[attr].s, v: c.d.at[attr] }], df, tok: inf, kind: skillId === 'iniciativa' ? 'init' : 'test', extra: { dice: exhausted ? -1 : 0 } });
    if (exhausted) d.mods.push({ l: 'Exausto (sem Mana)', d: -1 });
    T.log(d, S.secret && skillId !== 'iniciativa');
    renderDock();
    return d;
  };

  // Ataque de um token em outro: junta arma, proficiência, condições e posição no mapa, rola e compara com a defesa
  T.attack = (att, weapon, tgt) => {
    const all = T.infos();
    const isNpc = !!att.npc && !att.char;
    const ranged = isNpc ? weapon.k === 'd' : !!weapon.rg;
    const attr = isNpc ? (ranged ? 'a' : 'f') : R.weaponAttr(weapon);
    const parts = [{ l: R.AT_BY[attr].s, v: att.at?.[attr] || 0 }];
    const notes = [];
    let extraDice = 0, profPts = 0;
    if (att.char) {
      const c = att.char.d;
      profPts = c.prof[R.profGroup(T.D, weapon.n)] || 0;
      if (profPts) parts.push({ l: 'Proficiência', v: profPts });
      if ((weapon.fn || 0) > c.at.f) {
        extraDice -= 1;
        notes.push(`FN ${weapon.fn} maior que a Força: −1d6`);
      }
      if (att.der?.fnOver) notes.push('Armadura com FN acima da Força: −1 em Força e Agilidade') && parts.push({ l: 'Armadura', v: -1 });
      if (c.pm <= 0 && c.pmMax > 0) {
        extraDice -= 1;
        notes.push('Exausto (sem Mana): −1d6');
      }
    }
    const man = S.man;
    if (man === 'agarrar') parts.push({ l: 'Duas mãos', v: 2 });
    const sit = R.situation(att, tgt, all, { melee: !ranged });
    extraDice += sit.dice;
    if (sit.flat) parts.push({ l: 'Situação', v: sit.flat });
    notes.push(...sit.notes);
    let esqPlus = sit.esq;
    if (S.called) {
      esqPlus += 4;
      notes.push('Ataque localizado: Esquiva do alvo +4');
    }
    if (ranged && att.char?.d.conds.includes('montado')) parts.push({ l: 'Montado', v: -2 });
    const d = T.rollTest({ label: weapon.n, n: 2, parts, threat: att.char?.d.threat, tok: att, kind: 'atk', extra: { dice: extraDice } });
    d.notes = notes;
    if (tgt) {
      const defs = tgt.npc ? { npc: true, def: tgt.def + esqPlus, rd: tgt.rd } : { esq: tgt.esq + esqPlus, blq: tgt.blq + esqPlus, rd: tgt.rd, canBlock: man === 'agarrar' || man === 'desarmar' ? false : tgt.canBlock };
      if ((man === 'agarrar' || man === 'desarmar') && !tgt.npc) defs.blq = defs.esq; // ignora o Bloqueio
      let res = R.resolveHit(d.total, d.crit, defs, 0);
      if (res.out !== 'miss' && res.out !== 'fumble' && sit.autoCrit) d.crit = 'crit';
      d.tgt = tgt.id;
      d.tgtName = tgt.name;
      d.out = res.out;
      if (res.out === 'hit' || res.out === 'block') {
        if (man === 'agarrar') d.eff = `${tgt.name} fica Agarrado`;
        else {
          const dmg = isNpc ? R.parseDamage(weapon.d + ' ' + (weapon.t || '')) : R.parseDamage(weapon.dm, weapon.tp);
          const mult = 1 + (d.crit === 'crit' ? 1 : 0) + (S.called === 'vital' ? 1 : 0);
          let bonus = 0;
          if (man === 'encontrao') bonus = (weapon.fn || 0) + Math.max(3, R.int(S.charge, 3));
          const rolled = R.rollDamage(dmg, att.at, { extraDice: profPts, bonus });
          let raw = rolled.total * mult;
          if (man === 'fintar') raw = Math.floor(raw / 2);
          res = R.resolveHit(d.total, d.crit, defs, raw);
          d.dmg = { rolls: rolled.rolls, raw, mult, type: rolled.type || weapon.t || '' };
          d.final = res.final;
          if (res.out === 'block') d.rd = tgt.rd;
          if (S.called && S.called !== 'vital') d.eff = R.CALLED.find((x) => x.id === S.called)?.x;
        }
      }
    }
    if (man) d.sub = R.MANEUVERS.find((m) => m.id === man)?.n;
    if (S.called) d.sub = [d.sub, R.CALLED.find((x) => x.id === S.called)?.n].filter(Boolean).join(' · ');
    S.man = '';
    S.called = '';
    markUsed(att.id, 'std');
    T.log(d, S.secret);
    renderDock();
  };
  // usar uma habilidade da ficha: magia com Dificuldade rola o teste (só gasta Mana se passar); o resto gasta direto
  T.useAbility = (c, ab, inf) => {
    const cost = R.int(/\d+/.exec(ab.pm || '')?.[0]);
    const dif = R.int(/\d+/.exec(ab.df || '')?.[0]);
    const d0 = c.d;
    if (cost && d0.pm < cost) return api.toast(`Mana insuficiente: ${ab.n} custa ${cost} e você tem ${d0.pm}`);
    let d;
    if (dif && /magia/i.test(ab.c)) {
      const attr = d0.cast;
      d = T.rollTest({ label: ab.n, sub: 'Magia', n: 2, parts: [{ l: R.AT_BY[attr].s, v: d0.at[attr] }], df: Math.max(8, dif), threat: '6,6', tok: inf, kind: 'abil' });
      d.cost = d.ok ? cost : 0;
    } else d = { t: 'abil', who: whoOf(inf) || d0.name, tok: inf?.id, label: ab.n, sub: `${ab.c} · ${ab.t}`, cost };
    d.text = [ab.al && 'Alcance: ' + ab.al, ab.du && 'Duração: ' + ab.du, ab.x].filter(Boolean).join('\n').slice(0, 900);
    if (d.cost) T.putChar(c, { ...T.charById(c.id).d, pm: d0.pm - d.cost });
    if (ab.t === 'Ação' && inf) markUsed(inf.id, 'std');
    T.log(d, S.secret);
  };
  T.applyDamage = (entry) => {
    if (T.sysx) return T.sysx.applyDamage(entry);
    const inf = T.info(api.get(entry.d.tgt));
    if (!inf) return api.toast('Esse alvo não está mais no mapa');
    T.setVital(inf, 'pv', inf.pv - entry.d.final);
    if (!entry.secret) api.put({ ...entry, d: { ...entry.d, ap: 1 } });
    else entry.d.ap = 1;
    if (inf.pv - entry.d.final <= 0) T.note(inf.npc && !inf.char ? `${inf.name} caiu!` : `${inf.name} está Por um Fio!`, 'sys', inf.id);
  };

  // ------------------------------------------------------------ combate (iniciativa e turnos)
  const combat = () => T.state().combat || { on: false, round: 1, turn: 0, order: [] };
  const order = () => combat().order.filter((o) => api.get(o.t));
  T.curTok = () => (combat().on ? order()[combat().turn]?.t : '');
  T.combat = combat;
  function markUsed(tokId, what, meters) {
    if (!combat().on || T.curTok() !== tokId) return;
    if (S.turnUsed.tok !== tokId) S.turnUsed = { tok: tokId, std: false, mov: false, moved: 0 };
    if (what === 'std') S.turnUsed.std = true;
    if (what === 'mov') {
      S.turnUsed.mov = true;
      S.turnUsed.moved += meters || 0;
    }
  }
  T.markUsed = (id, what, meters) => markUsed(id, what, meters);
  T.startCombat = () => {
    if (T.sysx?.startCombat) return T.sysx.startCombat();
    const list = [];
    for (const inf of T.infosAll()) {
      if (inf.char || inf.down || alOf(inf.tok)) continue; // criaturas do Mestre: 2d6 + Agilidade
      if (T.sysx) {
        list.push({ t: inf.id, i: T.sysx.npcInit(inf) });
        continue;
      }
      const dice = R.rollDice(2);
      list.push({ t: inf.id, i: dice[0] + dice[1] + (inf.at.a || 0) });
    }
    list.sort((a, b) => b.i - a.i);
    T.putState({ combat: { on: true, round: 1, turn: 0, order: list, ts: Date.now() } });
    T.note('Combate iniciado! Rolem a Iniciativa.', 'sys');
  };
  T.endCombat = () => {
    T.putState({ combat: { on: false, round: 1, turn: 0, order: [] } });
    T.note('Fim do combate.', 'sys');
  };
  T.nextTurn = () => {
    if (T.sysx?.nextTurn) return T.sysx.nextTurn();
    const c = combat();
    const ord = order();
    if (!ord.length) return;
    let turn = c.turn + 1, round = c.round;
    if (turn >= ord.length) {
      turn = 0;
      round++;
      // surpresa só vale na primeira rodada
      const surp = T.sysx?.surprise || 'surpreso-desprevenido';
      for (const inf of T.infosAll()) if (inf.conds.includes(surp)) T.setConds(inf, inf.conds.filter((x) => x !== surp));
    }
    T.putState({ combat: { ...c, order: ord, turn, round } });
    const inf = T.info(api.get(ord[turn].t));
    if (!inf) return;
    const warn = T.sysx ? T.sysx.turnWarn(inf) : [];
    if (!T.sysx && inf.conds.includes('flamejante')) warn.push('Flamejante: 1d6 de dano de fogo agora');
    if (!T.sysx && inf.conds.includes('sangrando')) warn.push('Sangrando: 1d6 de dano agora');
    if (inf.conds.includes('defesa-total')) T.setConds(inf, inf.conds.filter((x) => x !== 'defesa-total'));
    if (warn.length) T.note(`${inf.name}: ${warn.join('; ')}.`, 'sys', inf.id);
  };
  // o Mestre recolhe as iniciativas roladas pelos jogadores e põe na ordem
  function collectInits() {
    const c = combat();
    if (!T.isGm() || !c.on) return;
    const ord = order();
    let changed = false;
    for (const r of T.recs('rpgr')) {
      if (r.d?.t !== 'init' || r.ts < (c.ts || 0) || !r.d.tok || ord.some((o) => o.t === r.d.tok)) continue;
      const tok = api.get(r.d.tok);
      if (!tok || (tok.uid !== r.uid && !T.isGmUid(r.uid))) continue;
      const cur = ord[c.turn]?.t;
      const ini = R.int(r.d.total);
      const at = ord.findIndex((o) => o.i < ini); // entra no lugar da iniciativa dele, sem mexer na ordem que o Mestre arrumou
      ord.splice(at < 0 ? ord.length : at, 0, { t: r.d.tok, i: ini });
      c.turn = Math.max(0, ord.findIndex((o) => o.t === cur));
      changed = true;
    }
    if (changed) T.putState({ combat: { ...c, order: ord } });
  }
  T.rollInit = (inf) => {
    if (T.sysx) return T.sysx.rollInit(inf);
    if (inf.char) return T.testSkill(inf.char, 'iniciativa', inf);
    const d = T.rollTest({ label: 'Iniciativa', n: 2, parts: [{ l: 'AGI', v: inf.at.a || 0 }], tok: inf, kind: 'init' });
    T.log(d);
  };

  // ------------------------------------------------------------ campanhas
  // todas as campanhas que este servidor conhece; a mesa antiga (sem campanha) aparece como "Campanha principal"
  T.campaigns = () => {
    const real = api.recs('rpgm');
    const legacy = !real.some((c) => c.id === MAIN) && (api.get('rpgs') || ['rpgc', 'rpgk', 'rpgr'].some((k) => api.recs(k).some((r) => !r.cp)));
    return [...real, ...(legacy ? [{ k: 'rpgm', id: MAIN, name: 'Campanha principal', sys: 'd2t', desc: 'A mesa que já existia neste servidor.', pl: [], synthetic: true }] : [])];
  };
  T.canSeeCp = (c) => T.isGm(c) || !(c.pl && c.pl.length) || c.pl.includes(me.id);
  // Acesso dos jogadores a cada campanha (o Mestre muda quando quiser):
  //   0 fechada: só quem mestra entra (para organizar cenas e sessões sozinho)
  //   1 só fichas: o jogador entra apenas para criar a ficha do personagem, sem ver mapa, livro nem diário
  //   2 mesa aberta: o jogador joga normalmente
  // E, à parte, "lk": os jogadores não podem alterar a ficha que já existe; "nf" e "np": não podem criar fichas nem
  // escolher as prontas (T.canNewChar). Campanhas antigas usam "op".
  T.access = (c) => {
    const a = c?.ac ?? (c?.op === true ? 2 : 0);
    return a === 1 || a === 2 ? a : 0;
  };
  T.cpOpen = (c) => T.access(c) > 0;
  T.sheetsOnly = (c) => !!c && !T.isGm(c) && T.access(c) === 1;
  T.gmOnline = (c) => T.gmUids(c).some((u) => u === me.id || api.online(u));
  T.cpWhyNot = (c) => (T.isGm(c) ? '' : !T.gmOnline(c) ? 'O Mestre não está online' : !T.cpOpen(c) ? 'Fechada pelo Mestre' : '');
  T.canEnter = (c) => !!c && T.canSeeCp(c) && !T.cpWhyNot(c);
  // o registro da campanha com o que mudar (sempre completo, para não perder nenhum campo)
  T.cpRec = (c, patch = {}) => {
    const o = { ...c, ...patch };
    const r = { k: 'rpgm', id: o.id, name: o.name, sys: o.sys, desc: o.desc || '', pl: o.pl || [], ts: o.ts || Date.now(), ac: T.access(o) };
    for (const k of ['lk', 'nf', 'np']) if (o[k] === true) r[k] = true;
    if (o.gm) r.gm = o.gm;
    if (temaDoSistema(o.sys, o.el)) r.el = o.el; // tema de elemento (temas.css)
    if (o.co?.length) r.co = o.co;
    if (o.perm && typeof o.perm === 'object') {
      const p = {};
      for (const [k] of T.CO_PERMS) if (typeof o.perm[k] === 'boolean') p[k] = o.perm[k];
      if (Object.keys(p).length) r.perm = p;
    }
    return r;
  };
  const ACCESS_CHIP = { 0: 'Fechada', 1: 'Só fichas', 2: 'Aberta aos jogadores' };
  const ACCESS_TXT = { 0: 'fechada: só quem mestra entra', 1: 'liberada só para os jogadores criarem a ficha', 2: 'aberta: os jogadores podem jogar' };
  T.setAccess = (c, ac, patch = {}) => {
    if (!c || !T.isGm(c) || (c.synthetic && !api.isGm())) return;
    api.put(T.cpRec(c, { ac, ...patch }));
    api.toast(`"${c.name}" ${ACCESS_TXT[ac]}`);
    renderTop();
    if (S.lobby) T.renderLobby(body);
  };
  T.setOpen = (c, op) => T.setAccess(c, op ? 2 : 0);
  T.cp = () => T.campaigns().find((c) => c.id === S.cp) || null;
  // o que muda a tela de quem está na mesa quando a campanha é editada
  const cpSig = (c) => (c ? [T.access(c), c.lk === true, c.nf === true, c.np === true, T.isGm(c), c.gm || '', (c.co || []).join(), c.el || ''].join('|') : '');
  T.cpName = () => T.cp()?.name || 'Campanha';

  function resetSession() {
    Object.assign(S, { actor: '', target: '', cid: '', local: [], fitted: false, view: { x: 20, y: 20, z: 1 }, turnUsed: { tok: '', std: false, mov: false, moved: 0 }, livro: { cat: 'regras', q: '', src: '', sel: null }, gmQ: '', tool: '', secret: false, asPlayer: false, asUid: '', man: '', called: '', dirty: false });
    cache.clear();
    M = null;
    T.fogDirty();
  }
  T.enter = (id, tab = '') => {
    const cp = T.campaigns().find((c) => c.id === id);
    if (!cp || !T.canSeeCp(cp)) return api.toast('Você não está nesta campanha');
    if (!T.canEnter(cp)) return api.toast(T.cpWhyNot(cp) || 'Você não está nesta campanha');
    if (cp.synthetic && api.isGm()) api.put({ k: 'rpgm', id: MAIN, name: cp.name, sys: cp.sys, desc: cp.desc, pl: [], ts: Date.now() }); // vira uma campanha de verdade
    resetSession();
    S.cp = id;
    S.lobby = false;
    S.tab = systemOf(cp.sys).app ? cp.sys : T.sheetsOnly(cp) ? 'ficha' : tab || 'mesa';
    S.cpSig = cpSig(cp);
    T.gmDirty();
    T.sys = systemOf(cp.sys);
    T.sysx = T.sys.id === 'op' ? opHooks : T.sys.id === 'op2' ? op2Hooks : T.sys.id === 'assim' ? assimHooks : null;
    T.fogDirty();
    root.dataset.sys = T.sys.id;
    T.D = null;
    api.setCp(id);
    api.voz?.sentar(id); // está nesta mesa (voz por proximidade)
    renderTop();
    renderTab();
    Promise.all([T.sys.data ? api.loadData(T.sys.data) : {}, T.sys.homebrew ? api.loadData(T.sys.homebrew).catch(() => null) : null]).then(([D, HB]) => {
      if (S.cp !== id) return;
      // homebrew (comunidade): o arquivo é a base; o que o Mestre mudou (registros rpgx:hb) entra por cima em T.sysx.sync
      if (!D._hbw) {
        D._hbw = true;
        D._hbBase = HB || null;
        D._book = D.ameacas; // só as dos livros
      }
      D.gearBy = new Map((D.gear || []).map((g) => [R.norm(g.n), g]));
      T.D = D;
      migrateLegacy();
      renderTab();
      trackMemory();
    }, () => S.cp === id && body.replaceChildren(h('div', 'rt-empty', 'Não consegui abrir o livro de regras.')));
  };
  T.openLobby = () => {
    clearTimeout(memTimer);
    resetSession();
    api.voz?.sentar('');
    S.cp = '';
    T.gmDirty();
    S.lobby = true;
    S.picked = true; // quem abriu o lobo de propósito não volta sozinho para a última campanha
    T.sys = null;
    T.sysx = null;
    T.fogDirty();
    delete root.dataset.sys;
    T.D = null;
    renderTop();
    renderTab();
  };
  // Ao abrir a mesa o Mestre sempre vê a lista de campanhas para escolher. O jogador só entra sozinho
  // quando existe uma única campanha para ele (não há o que escolher).
  const autoEnter = () => {
    if (!S.lobby || S.picked || T.canCreate()) return;
    const mine = T.campaigns().filter((c) => T.canSeeCp(c));
    if (mine.length === 1 && T.canEnter(mine[0])) T.enter(mine[0].id);
  };

  // ------------------------------------------------------------ tela
  const TABS = [
    ['missao', 'bookmark', 'Missão'], // roteiro de uma missão pronta: só do Mestre, só nas campanhas que têm um
    ['mesa', 'swords', 'Mesa'],
    ['ficha', 'scroll', 'Ficha'],
    ['grimorio', 'sparkles', 'Grimório'],
    ['livro', 'book', 'Livro'],
    ['homebrew', 'puzzle', 'Homebrew'],
    ['diario', 'pencil', 'Diário'],
    ['invest', 'search', 'Investigação'],
    ['compendio', 'book', 'Compêndio'],
    ['desafio', 'dices', 'Desafios'],
    ['mestre', 'crown', 'Mestre'],
  ];
  const top = h('div', 'rt-top');
  const body = h('div', 'rt-body');
  root.replaceChildren(top, body);
  root.classList.add('rt');

  // o tema de elemento da campanha (Ordem Paranormal e Ordem 2) pinta a mesa inteira
  const syncTema = () => {
    const cp = S.lobby || !S.cp ? null : T.cp();
    const el = temaDoSistema(cp?.sys, cp?.el);
    if (el) root.dataset.el = el; else delete root.dataset.el;
  };
  function renderTop() {
    syncTema();
    // o Mestre só mostra aqui o agente que marcou como "jogando"; os NPCs dele ficam fora da faixa
    const c = T.isGm() ? T.myChars().find((x) => x.d.on) || null : T.myChar();
    const cp = S.cp ? T.cp() : null;
    const ok = new Set(T.sys?.tabs || []);
    top.replaceChildren(
      cp
        ? T.sys?.app ? h('div', 'rt-lobbytitle', ic('dices'), T.sys.name) : h('div', 'rt-tabs', TABS.filter(([id]) => (id === 'missao' ? T.missaoOn() : ok.has(id)) && (id !== 'mestre' || T.isGm()) && (id !== 'invest' || T.sysx?.investVisible?.()) && (id !== 'desafio' || T.sysx?.desafioVisible?.()) && (!T.sheetsOnly(cp) || id === 'ficha')).map(([id, icn, label]) => [id, ...(T.sys?.tabNames?.[id] || [icn, label])]).map(([id, icn, label]) => h('button', { class: 'rt-tab' + (S.tab === id ? ' on' : ''), onclick: () => T.go(id) }, ic(icn), label, id === 'mestre' && T.isGm() && T.sysx?.pendingCount?.() ? h('em', 'rt-tabbadge', T.sysx.pendingCount()) : null, id === 'invest' && T.sysx?.investBadge?.() ? h('em', 'rt-tabbadge', T.sysx.investBadge()) : null, id === 'desafio' && T.sysx?.desafioBadge?.() ? h('em', 'rt-tabbadge', T.sysx.desafioBadge()) : null)))
        : h('div', 'rt-lobbytitle', ic('dices'), 'Mesas de RPG'),
      h('div', 'rt-me',
        T.trilhaBar?.(),
        T.isGm() && h('span', 'rt-badge gm', ic('crown'), api.isGm() ? 'Mestre' : 'Co-mestre'),
        cp && T.isGm() && h('button', { class: 'rt-opchip' + (T.cpOpen(cp) ? ' open' : ''), title: 'Mudar quem pode entrar: fechada, só fichas ou mesa aberta', onclick: () => T.accessDialog(cp) }, ic(T.cpOpen(cp) ? 'eye' : 'eye-off'), ACCESS_CHIP[T.access(cp)]),
        cp && !T.isGm() && T.sheetsOnly(cp) && h('span', 'rt-badge', ic('scroll'), 'Só fichas'),
        cp && h('button', { class: 'rt-cpchip', title: 'Trocar de campanha', onclick: T.openLobby }, ic('users'), h('b', null, cp.name), h('small', null, T.sys ? `${T.sys.name}` : '')),
        cp && T.sys?.app && T.isGm() && [btn('rt-ib tnb-tela', 'tv', null, () => T.telaDialog(), 'Mostrar na tela: imagem, vídeo, item ou áudio, para todos ou só para alguns jogadores'), btn('rt-ib', 'audio-lines', null, () => T.alucDialog(), 'Som, frase ou susto só para quem você escolher'), btn('rt-ib', 'list-music', null, () => T.trilhaDialog(), 'Trilha da mesa: músicas do seu computador, para todos')],
        cp && T.canTema(cp) && btn('rt-temabtn', 'palette', 'Tema', T.temaDialog, 'Trocar o tema da campanha para todos'),
        cp && c && h('button', { class: 'rt-mechip', title: 'Abrir a minha ficha', onclick: () => ((S.cid = c.id), T.go('ficha')) },
          h('b', null, c.d.name || 'Sem nome'),
          ...(T.sysx ? T.sysx.topBars(c) : [['pv', 'PV', c.d.pv, c.d.pvMax], ['pm', 'PM', c.d.pm, c.d.pmMax]]).map(([k, l, cur, max]) => h('span', 'rt-bar ' + k, h('i', { style: { width: (100 * cur) / Math.max(1, max) + '%' } }), h('em', null, `${l} ${cur}/${max}`))),
        ),
        api.isGm() && btn('rt-btn ghost danger rt-endbtn', 'power', 'Encerrar mesa', () => api.endSession(), 'Fechar a mesa para todos os jogadores. Tudo fica guardado'),
        btn('rt-btn ghost', 'x', 'Sair da mesa', () => api.close(), 'Voltar para o chat e a call'),
      ),
    );
  }
  T.renderTop = renderTop;
  T.go = (tab) => {
    S.tab = tab;
    renderTop();
    renderTab();
  };
  function renderTab() {
    S.dirty = false;
    if (S.lobby || !S.cp || S.tab !== 'invest') T.invFull?.(false); // a tela cheia é só do quadro de investigação
    if (S.lobby || !S.cp) delete root.dataset.sys; // a lista de mesas usa o fundo do próprio app, nunca o de um sistema
    syncTema();
    root.dataset.tab = S.lobby || !S.cp ? 'lobby' : S.tab; // o fundo muda por aba (Ficha e Diário: preto)
    if (S.scrollTab !== root.dataset.tab) { S.scrollTab = root.dataset.tab; body.scrollTop = 0; } // aba nova começa do alto; ao redesenhar a mesma, a rolagem fica
    T.syncAluc();
    T.syncAnuncio();
    T.syncTrilha();
    T.syncTela(); // imagem, vídeo ou item que o Mestre pôs na tela: aparece por cima de qualquer aba
    if (S.lobby || !S.cp || !T.sys?.app) T.dropTenebra();
    if (S.lobby || !S.cp) return T.renderLobby(body);
    if (T.sys?.app) { root.dataset.tab = S.tab = T.sys.id; return T.renderTenebra(body); }
    if (!T.D) return body.replaceChildren(h('div', 'rt-empty', 'Abrindo o livro…'));
    T.sysx?.sync?.(); // junta o que os jogadores criaram e o Mestre aprovou aos dados do sistema
    const ok = [...(T.sys?.tabs || ['mesa']), ...(T.missaoOn() ? ['missao'] : [])];
    if (T.sheetsOnly(T.cp()) && S.tab !== 'ficha') return T.go('ficha'); // "só fichas": o jogador não vê mapa, livro nem diário
    if (S.tab !== 'mesa' && (!ok.includes(S.tab) || (S.tab === 'mestre' && !T.isGm()))) return T.go('mesa');
    if (S.tab === 'mesa') renderMesa();
    else if (S.tab === 'missao') T.renderMissao(body);
    else if (S.tab === 'ficha') (T.sysx || T).renderFicha(body);
    else if (S.tab === 'grimorio') T.sysx?.renderGrimorio?.(body);
    else if (S.tab === 'livro') (T.sysx || T).renderLivro(body);
    else if (S.tab === 'homebrew') T.sysx?.renderHomebrew?.(body);
    else if (S.tab === 'diario') T.renderDiario(body);
    else if (S.tab === 'invest') T.sysx?.renderInvest?.(body);
    else if (S.tab === 'desafio') T.sysx?.renderDesafio?.(body);
    else if (S.tab === 'compendio') T.sysx?.renderCompendio?.(body);
    else if (S.tab === 'mestre') (T.sysx || T).renderMestre(body);
  }
  T.renderTab = renderTab;

  // ------------------------------------------------------------ aba Mesa
  let M = null; // nós da mesa (mapa, tokens, log, painel)
  // ---- painéis: a mesa mostra mais de uma cena ao mesmo tempo (até 4), cada painel com seu zoom e seu arraste.
  // Um painel é o ATIVO: mostra a cena do T.scId() e recebe as ferramentas e os menus. Os outros são desenhados com a cena trocada
  // à força (S.ov), pelo mesmo código do mapa; clicar neles ativa o painel. Só vale no aparelho de quem montou a tela.
  const PK = ['box', 'wrap', 'map', 'grid', 'bg', 'layer', 'ruler', 'fog', 'mist', 'blk', 'blkEls', 'dark', 'toks', 'dims', 'imgId', 'scene', 'slot'];
  const MAXP = 4;
  function mkPaneNodes() {
    const n = { toks: new Map(), blkEls: new Map(), dims: '', imgId: '', scene: '' };
    n.map = h('div', 'rt-map');
    n.grid = h('div', 'rt-grid');
    n.bg = h('img', { class: 'rt-mapimg', draggable: false, hidden: true });
    n.layer = h('div', 'rt-layer');
    n.ruler = h('div', { class: 'rt-ruler', hidden: true });
    n.fog = h('canvas', { class: 'rt-fog', hidden: true });
    n.mist = h('div', { class: 'rt-mist', hidden: true }, h('i', 'rt-mist-a'), h('i', 'rt-mist-b'));
    n.blk = h('div', { class: 'rt-blk' }); // paredes e objetos: ficam sob a névoa (somem onde ela cobre) e sob os tokens
    n.dark = h('canvas', { class: 'rt-dark', hidden: true }); // escuridão: por cima de tudo, para escurecer também os tokens
    n.map.append(n.bg, n.grid, n.mist, n.blk, n.fog, n.layer, n.dark, n.ruler);
    n.wrap = h('div', { class: 'rt-mapwrap', oncontextmenu: (e) => e.preventDefault() }, n.map);
    n.box = h('div', 'rt-mapbox', n.wrap);
    return n;
  }
  const activeSlot = () => S.slots[S.slotAct];
  // o painel ativo vive em M e em S.view; os outros guardam os nós e o zoom neles mesmos (sl.n, sl.view)
  function loadPane(sl) {
    for (const k of PK) M[k] = sl.n[k];
    M.slot = sl;
    S.view = sl.view;
  }
  function savePane(sl) {
    for (const k of PK) if (k !== 'slot') sl.n[k] = M[k];
    sl.view = S.view;
  }
  // roda fn com M, o zoom e a cena trocados para os do painel (sem mexer no painel ativo)
  function withPane(sl, fn) {
    const keep = {};
    for (const k of PK) keep[k] = M[k];
    const kv = S.view, ko = S.ov;
    loadPane(sl);
    S.ov = sl.sc;
    T.fogDirty();
    try {
      return fn();
    } finally {
      savePane(sl);
      for (const k of PK) M[k] = keep[k];
      S.view = kv;
      S.ov = ko;
      T.fogDirty();
    }
  }
  const runIn = (sl, fn) => (!sl || sl === activeSlot() ? fn() : withPane(sl, fn));
  function fitSoon() {
    const sl = M.slot;
    requestAnimationFrame(() => M && runIn(sl, fitMap));
  }
  // cenas que este painel pode mostrar: o Mestre vê todas (as fechadas também), o jogador só as abertas para ele
  const paneScenes = () => (T.isGm() ? ['main', ...T.scenes().map((x) => x.id)] : T.visibleScenes(me.id));
  const paneOk = (id) => (T.isGm() ? scOk(id) : T.canSeeScene(id, me.id));
  const paneName = (id) => (T.isGm() ? T.sceneLabel(id) : T.sceneNameOf(id));
  function paneHead(sl) {
    const used = new Set(S.slots.filter((x) => x !== sl).map((x) => x.sc)); // cada cena aparece em um painel só
    const sig = paneScenes().map((id) => id + paneName(id)).join('|') + '#' + sl.sc + '#' + [...used].join(',');
    if (sl.hsig === sig) return;
    sl.hsig = sig;
    const sel = h('select', { class: 'rt-sel', title: 'Cena mostrada neste painel', onchange: (e) => { sl.sc = e.target.value; sl.hsig = ''; renderPane(sl); requestAnimationFrame(() => runIn(sl, fitMap)); savePanes(); } },
      paneScenes().map((id) => h('option', { value: id, selected: id === sl.sc, disabled: used.has(id) }, paneName(id) + (used.has(id) ? ' (já na tela)' : ''))));
    sl.head.replaceChildren(ic('image'), sel, btn('rt-ib sm', 'maximize-2', null, () => activatePane(sl), 'Ativar este painel: as ferramentas e os menus passam a valer para ele'), btn('rt-ib sm', 'x', null, () => closePane(sl), 'Fechar este painel'));
  }
  function layoutPanes() {
    if (!M?.stage) return;
    const act = activeSlot();
    for (const sl of S.slots) {
      sl.n.box.classList.toggle('act', sl === act);
      paneHead(sl);
    }
    M.stage.className = 'rt-panes n' + S.slots.length;
    M.stage.replaceChildren(...S.slots.map((sl) => sl.n.box));
    M.panesBtn?.classList.toggle('on', S.slots.length > 1);
  }
  function renderPane(sl) {
    if (!M || sl === activeSlot()) return;
    paneHead(sl);
    withPane(sl, () => {
      syncMap();
      if (M.scene !== S.ov) {
        M.scene = S.ov;
        fitSoon();
      }
      drawFog();
      drawMist();
      drawBlk();
      drawDark();
      syncTokens();
    });
  }
  function renderPanes() {
    if (!M || !S.slots) return;
    const act = activeSlot();
    if (act.sc !== T.scId()) act.sc = T.scId(); // a cena do painel ativo é sempre a da mesa
    let dropped = false;
    for (const sl of [...S.slots]) if (sl !== act && !paneOk(sl.sc)) { S.slots.splice(S.slots.indexOf(sl), 1); dropped = true; }
    // a mesma cena em dois painéis não pode: o painel ativo trocou para a cena de outro painel, esse outro sai
    const seen = new Set([act.sc]);
    for (const sl of [...S.slots]) {
      if (sl === act) continue;
      if (seen.has(sl.sc)) { S.slots.splice(S.slots.indexOf(sl), 1); dropped = true; } else seen.add(sl.sc);
    }
    if (dropped || S.slots.some((x) => x.hsig && !x.hsig.endsWith('#' + S.slots.filter((y) => y !== x).map((y) => y.sc).join(',')))) layoutPanes();
    if (dropped) {
      S.slotAct = S.slots.indexOf(act);
      layoutPanes();
      savePanes();
    }
    for (const sl of S.slots) renderPane(sl);
  }
  function addPane(sc) {
    if (!M) return;
    if (S.slots.length >= MAXP) return api.toast(`No máximo ${MAXP} painéis`);
    const shown = new Set(S.slots.map((x) => x.sc));
    if (sc && shown.has(sc)) return; // a cena já está em outro painel
    sc = sc || paneScenes().find((id) => !shown.has(id));
    if (!sc) return api.toast('Todas as cenas que você pode ver já estão na tela');
    const nd = mkPaneNodes();
    const sl = { sc, n: nd, view: { x: 20, y: 20, z: 1 }, head: h('div', 'rt-panetag') };
    nd.slot = sl;
    nd.box.append(sl.head);
    bindMap(nd.wrap);
    bindPane(sl);
    S.slots.push(sl);
    layoutPanes();
    renderPane(sl);
    requestAnimationFrame(() => runIn(sl, fitMap));
    savePanes();
  }
  function closePane(sl) {
    if (S.slots.length < 2) return;
    const i = S.slots.indexOf(sl);
    if (i < 0) return;
    if (sl === activeSlot()) {
      // fechar o painel ativo passa a mesa para o vizinho
      activatePane(S.slots[i === 0 ? 1 : i - 1]);
    }
    const j = S.slots.indexOf(sl);
    S.slots.splice(j, 1);
    S.slotAct = S.slots.indexOf(M.slot);
    layoutPanes();
    savePanes();
  }
  function activatePane(sl) {
    const cur = activeSlot();
    if (!sl || sl === cur || !M) return;
    hideQuick();
    savePane(cur);
    S.slotAct = S.slots.indexOf(sl);
    loadPane(sl);
    // as ferramentas e os menus passam para o painel que ficou ativo
    sl.n.box.append(M.tools, M.fogPanel, M.sceneTag, M.pv, M.tela, M.fala, M.rel, M.hint, M.req);
    layoutPanes();
    if (T.isGm()) T.viewScene(sl.sc);
    else T.pickMyScene(sl.sc);
    renderPanes();
    savePanes();
  }
  // os painéis que não são o ativo: roda e arraste do mouse mexem só neles; um clique sem arrastar ativa o painel
  function bindPane(sl) {
    const w = sl.n.wrap;
    const isAct = () => activeSlot() === sl;
    w.addEventListener('wheel', (e) => {
      if (isAct()) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      withPane(sl, () => {
        const r = M.wrap.getBoundingClientRect();
        zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top);
      });
    }, { passive: false, capture: true });
    w.addEventListener('dblclick', (e) => { if (!isAct()) e.stopImmediatePropagation(); }, { capture: true });
    w.addEventListener('pointerdown', (e) => {
      if (isAct()) return;
      e.stopImmediatePropagation();
      if (e.button !== 0) return;
      const start = { x: e.clientX, y: e.clientY, vx: sl.view.x, vy: sl.view.y };
      let moved = false;
      w.setPointerCapture(e.pointerId);
      const move = (ev) => {
        if (!moved && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 4) moved = true;
        if (moved) withPane(sl, () => { S.view.x = start.vx + ev.clientX - start.x; S.view.y = start.vy + ev.clientY - start.y; applyView(); });
      };
      const up = () => {
        w.removeEventListener('pointermove', move);
        w.removeEventListener('pointerup', up);
        w.removeEventListener('pointercancel', up);
        if (!moved) activatePane(sl);
      };
      w.addEventListener('pointermove', move);
      w.addEventListener('pointerup', up);
      w.addEventListener('pointercancel', up);
    }, { capture: true });
  }
  // a tela montada fica guardada neste aparelho, por campanha
  const paneKey = () => 'rpgz.panes.' + S.cp;
  function savePanes() {
    try {
      if (S.slots.length < 2) localStorage.removeItem(paneKey());
      else localStorage.setItem(paneKey(), JSON.stringify({ l: S.slots.map((x) => x.sc), a: S.slotAct }));
    } catch { /* sem armazenamento: a tela só dura até fechar a mesa */ }
  }
  function restorePanes() {
    let sv = null;
    try { sv = JSON.parse(localStorage.getItem(paneKey()) || 'null'); } catch { sv = null; }
    if (!sv || !Array.isArray(sv.l) || sv.l.length < 2) return;
    const act = Number.isInteger(sv.a) && sv.a >= 0 && sv.a < sv.l.length ? sv.a : 0;
    // o painel ativo fica na posição que tinha; os outros voltam se a cena ainda existe e este usuário pode vê-la
    const ids = [...new Set(sv.l.slice(0, MAXP).filter((id) => typeof id === 'string'))];
    // o painel ativo mostra a cena da mesa agora; se ela estava em outro painel, ocupa o lugar dele
    const cur = T.scId();
    const at = ids.includes(cur) ? ids.indexOf(cur) : Math.min(act, ids.length - 1);
    const first = ids.slice(0, at).filter((id) => id !== cur && paneOk(id)).length;
    const rest = ids.filter((id, i) => id !== cur && (ids.includes(cur) || i !== at) && paneOk(id));
    if (!rest.length) return;
    for (const id of rest) addPane(id);
    // o painel que era o ativo volta para a posição que tinha entre os outros
    const a = S.slots[0];
    S.slots.splice(0, 1);
    S.slots.splice(Math.min(first, S.slots.length), 0, a);
    S.slotAct = S.slots.indexOf(a);
    layoutPanes();
    savePanes();
  }
  function renderMesa() {
    M = { toks: new Map() };
    S.quick = '';
    M.init = h('div', 'rt-init');
    const nd0 = mkPaneNodes();
    Object.assign(M, nd0);
    S.slots = [{ sc: T.scId(), n: nd0, view: S.view }];
    S.slotAct = 0;
    M.slot = S.slots[0];
    nd0.slot = M.slot;
    M.slot.head = h('div', 'rt-panetag');
    nd0.box.append(M.slot.head);
    M.tools = h('div', 'rt-maptools',
      btn('rt-ib', 'plus', null, () => zoomBy(1.2), 'Aproximar'),
      btn('rt-ib', 'minus', null, () => zoomBy(1 / 1.2), 'Afastar'),
      btn('rt-ib', 'maximize', null, fitMap, 'Ver o mapa inteiro'),
      (M.panesBtn = btn('rt-ib', 'columns-2', null, () => addPane(), 'Dividir a tela: mostra outra cena ao lado, até 4 painéis (só no seu aparelho). Clique num painel para ativá-lo')),
      (M.rulerBtn = btn('rt-ib', 'ruler', null, () => { S.tool = S.tool === 'ruler' ? '' : 'ruler'; M.rulerBtn.classList.toggle('on', S.tool === 'ruler'); M.fogBtn?.classList.remove('on'); renderFogPanel(); }, 'Régua: arraste no mapa para medir em metros')),
      T.isGm() && (M.gridBtn = btn('rt-ib' + (T.map().nogrid ? '' : ' on'), 'square', null, () => T.putMap({ nogrid: !T.map().nogrid }), 'Mestre: mostrar ou esconder a grade desta cena (vale para todos que veem a cena)')),
      T.isGm() && btn('rt-ib', 'image', null, () => T.pickMapImage(), 'Mestre: escolher a imagem de fundo (você vê uma prévia antes de mostrar aos jogadores)'),
      T.isGm() && (M.telaBtn = btn('rt-ib', 'tv', null, () => T.telaDialog(), 'Mostrar na tela: uma imagem, um vídeo ou um item, para todos ou só para alguns jogadores')),
      T.isGm() && btn('rt-ib', 'brain', null, () => T.alucDialog(), 'Alucinação: só os jogadores que você escolher veem ou ouvem'),
      T.isGm() && (M.relBtn = btn('rt-ib' + (S.gmPanel === 'rel' ? ' on' : ''), 'timer', null, () => toggleGmPanel('rel'), 'Relógio de tensão: você avança, e mostra aos jogadores se e quando quiser')),
      T.isGm() && (M.pvBtn = btn('rt-ib' + (S.asPlayer ? ' on' : ''), 'users', null, togglePlayerView, 'Ver o mapa como os jogadores veem (com a névoa de guerra)')),
      T.isGm() && (M.fogBtn = btn('rt-ib' + (S.env ? ' on' : ''), 'cloud-fog', null, toggleEnv, T.mistClima() ? 'Névoa de guerra, escuridão e neblina: abre o menu do ambiente do mapa' : 'Névoa de guerra e neblina paranormal: abre o menu do ambiente do mapa')),
      T.isGm() && (M.placeBtn = btn('rt-ib' + (S.gmPanel === 'place' ? ' on' : ''), 'user-plus', null, () => toggleGmPanel('place'), 'Mestre: pôr um jogador na cena, onde você clicar (se ele estava em outra cena, sai de lá)')),
      T.isGm() && (M.buildBtn = btn('rt-ib' + (S.gmPanel === 'build' ? ' on' : ''), 'brick-wall', null, () => toggleGmPanel('build'), 'Mestre: pôr parede e objeto na cena (bloqueiam a passagem; a parede também bloqueia a visão e a luz)')),
      T.isGm() && (M.vozBtn = btn('rt-ib' + (S.gmPanel === 'voz' ? ' on' : ''), 'audio-lines', null, () => toggleGmPanel('voz'), 'Som na mesa: voz por proximidade e som de criatura')),
      T.isGm() && (M.reqBtn = btn('rt-ib' + (S.gmPanel === 'req' ? ' on' : ''), 'crown', null, () => toggleGmPanel('req'), 'Pedir um teste: a todos, a um jogador ou a vários')),
      T.isGm() && T.sysx?.restControls && (M.sanBtn = btn('rt-ib' + (S.gmPanel === 'san' ? ' on' : ''), 'moon', null, () => toggleGmPanel('san'), T.sysx.restName?.[1] || 'Sanidade e interlúdio: efeito de insanidade, dormir e relaxar')),
    );
    M.fogPanel = h('div', { class: 'rt-fogpanel', hidden: true });
    M.sceneTag = h('div', 'rt-scenetag');
    M.pv = h('div', { class: 'rt-viewtag', hidden: true });
    M.tela = h('div', { class: 'rt-telatag', hidden: true });
    M.fala = h('div', { class: 'rt-viewtag rt-falatag', hidden: true });
    M.rel = h('div', { class: 'rt-rels', hidden: true });
    M.hint = h('div', 'rt-maphint');
    M.req = h('div', { class: 'rt-req', hidden: true });
    M.box.append(M.tools, M.fogPanel, M.sceneTag, M.pv, M.tela, M.fala, M.rel, M.hint, M.req);
    M.log = h('div', 'rt-log');
    M.dice = h('form', { class: 'rt-dice', onsubmit: onDiceSubmit },
      (M.diceIn = h('input', { placeholder: T.isGm() ? '2d6+3, ou escreva uma narração' : '2d6+3, ou escreva uma mensagem', maxLength: 300 })),
      T.isGm() && (M.secretBtn = btn('rt-ib' + (S.secret ? ' on' : ''), S.secret ? 'eye-off' : 'eye', null, () => { S.secret = !S.secret; renderMesa(); }, 'Rolagem secreta: só você vê')),
      h('button', { class: 'rt-btn primary', type: 'submit' }, ic('dices'), 'Rolar'),
    );
    M.dock = h('div', 'rt-dock');
    body.replaceChildren(
      h('div', 'rt-mesa',
        M.init,
        h('div', 'rt-main',
          h('div', 'rt-mapcol', (M.stage = h('div', 'rt-panes', M.box)), M.dock),
          h('div', 'rt-side', h('div', 'rt-side-h', ic('dices'), 'Rolagens da mesa', T.isGm() && btn('rt-link', null, 'Limpar', clearLog)), M.log, M.dice),
        ),
      ),
    );
    bindMap(M.wrap);
    bindPane(M.slot);
    syncMap();
    renderScene();
    syncPlayerView();
    T.syncTela();
    T.syncAluc();
    renderFogPanel();
    drawFog();
    drawMist();
    drawBlk();
    drawDark();
    trackMemory();
    syncTokens();
    renderInit();
    renderLog(true);
    renderDock();
    renderReq();
    requestAnimationFrame(() => {
      // primeira vez, ou a cena mudou enquanto a pessoa estava em outra aba: enquadra o mapa inteiro
      const m = T.map(), fit = `${S.cp}|${T.scId()}|${m.cols}x${m.rows}`;
      if (S.fitted === fit || !M?.wrap.clientWidth) return;
      fitMap();
      S.fitted = fit;
    });
    layoutPanes();
    restorePanes();
  }
  // ---- cena ativa e névoa de guerra
  function renderScene() {
    if (!M) return;
    const gm = T.isGm();
    const list = T.scenes();
    const cur = T.scId();
    if (cur !== M.scene) {
      M.scene = cur;
      fitSoon();
    }
    const noScene = T.noScene();
    if (M.wrap) M.wrap.style.visibility = noScene ? 'hidden' : '';
    if (gm && list.length) {
      const sel = h('select', { class: 'rt-sel', title: 'Escolher a cena que você está vendo e editando (não muda o que os jogadores veem)', onchange: (e) => T.viewScene(e.target.value) },
        ['main', ...list.map((x) => x.id)].map((id) => h('option', { value: id, selected: id === cur }, T.sceneLabel(id))));
      fill(M.sceneTag, ic('image'), sel,
        T.isOpen(cur) ? btn('rt-link', null, 'Fechar para os jogadores', () => T.openScene(cur, false), 'Fechar esta cena: os jogadores deixam de vê-la (você continua vendo e editando)')
          : btn('rt-link', null, 'Abrir para os jogadores', () => T.openScene(cur, true), 'A cena está fechada: os jogadores não a veem'),
        T.isOpen(cur) && T.sceneFree(cur) ? null : btn('rt-link', null, 'Só mostrar', () => T.showScene(cur), 'Os jogadores veem esta cena sem os tokens deles saírem de onde estão'));
    } else if (!gm) {
      const vis = T.visibleScenes(me.id);
      if (noScene) fill(M.sceneTag, ic('image'), h('span', null, 'Nenhuma cena aberta para você agora. Espere o Mestre.'));
      else if (vis.length > 1) {
        const sel = h('select', { class: 'rt-sel', title: 'Cenas abertas para você', onchange: (e) => T.pickMyScene(e.target.value) },
          vis.map((id) => h('option', { value: id, selected: id === cur }, T.sceneNameOf(id))));
        fill(M.sceneTag, ic('image'), sel);
      } else fill(M.sceneTag, ic('image'), h('span', null, T.sceneNameOf(cur)));
    } else fill(M.sceneTag, ic('image'), h('span', null, T.sceneName()));
    M.sceneTag.hidden = !gm && !noScene && !list.length && cur === 'main' && !T.state().sceneName;
  }
  // o Mestre escolhe a cena que está vendo e editando (névoa, escuridão, paredes, neblina, mapa). Não muda o que os jogadores veem.
  T.viewScene = (id) => {
    if (!T.isGm()) return;
    S.gmSc = id && id !== T.activeId() ? id : '';
    hideQuick();
    S.actor = S.target = '';
    T.refreshScene();
  };
  T.refreshScene = () => {
    T.fogDirty();
    if (!M) return;
    syncMap();
    renderScene();
    syncPlayerView();
    renderFogPanel();
    drawFog();
    drawMist();
    drawBlk();
    drawDark();
    syncTokens();
    renderInit();
    renderDock();
    renderPanes();
    api.voz?.sync(); // o Mestre ouve o som das criaturas da cena que está vendo
  };
  T.sceneNameOf = (id) => (id === 'main' ? T.state().sceneName || 'Cena inicial' : api.get(id)?.name || 'Cena');
  // jogadores escolhidos para ver a cena (vazio: todos)
    T.viewersText = (id) => {
    const to = T.sceneTo(id);
    return !to.length ? 'todos os jogadores' : to[0] === '-' ? 'ninguém' : to.map(T.userName).join(', ');
  };
  T.sceneLabel = (id) => {
    const to = T.sceneTo(id);
    return T.sceneNameOf(id) + (T.isOpen(id) ? ' · aberta' : ' · fechada') + (T.sceneFree(id) ? ' · sem token' : '') + (to.length && T.isOpen(id) ? (to[0] === '-' ? ' · ninguém' : ` · ${to.length} jogador${to.length > 1 ? 'es' : ''}`) : '');
  };
  // seletor da cena que recebe as mudanças do menu (vale para tudo o que se aplica à cena inteira)
  T.sceneSelect = () => {
    const list = T.scenes();
    const cur = T.scId();
    const ids = ['main', ...list.map((x) => x.id)];
    return h('div', 'rt-scsel',
      h('label', null, 'Cena que recebe as mudanças'),
      h('div', 'rt-row',
        h('select', { class: 'rt-sel', title: 'Escolha em qual cena as mudanças valem', onchange: (e) => T.viewScene(e.target.value) },
          ids.map((id) => h('option', { value: id, selected: id === cur }, T.sceneLabel(id)))),
        T.isOpen(cur) ? btn('rt-chip', 'eye-off', 'Fechar', () => T.openScene(cur, false), 'Fechar esta cena: os jogadores deixam de vê-la') : btn('rt-chip', 'play', 'Abrir', () => T.openScene(cur, true), 'Abrir esta cena para os jogadores')),
      !T.isOpen(cur) && h('small', 'muted', 'Esta cena está fechada: os jogadores não a veem.'));
  };
  function syncPlayerView() {
    if (!M) return;
    const on = T.viewAsPlayer();
    M.pvBtn?.classList.toggle('on', on);
    M.pv.hidden = !on;
    T.syncFala(M.fala);
    T.syncRelogio(M.rel);
    if (on) {
      const pl = T.playerList(), v = T.viewer();
      const solo = pl.length && ((T.fogCtx().on && !T.fogCtx().sh) || (T.darkCtx().on && !T.darkCtx().sh) || T.tokRaw().some(alOf));
      fill(M.pv, ic('users'), solo ? h('span', null, 'Tela de') : h('span', null, T.fogCtx().on ? 'Visão dos jogadores: é assim que eles veem o mapa agora' : 'Visão dos jogadores: a névoa está desligada nesta cena, eles veem tudo'),
        solo && h('select', { class: 'rt-sel', title: 'Cada jogador vê só o que o personagem dele enxerga: escolha de quem é a tela', onchange: (e) => { S.asUid = e.target.value; T.refreshScene(); } }, pl.map((p) => h('option', { value: p.uid, selected: p.uid === v }, p.label))),
        btn('rt-link', null, 'Voltar', togglePlayerView));
    }
  }
  function togglePlayerView() {
    if (!T.isGm() || !M) return;
    S.asPlayer = !S.asPlayer;
    if (S.asPlayer) {
      S.tool = '';
      S.env = false;
      M.rulerBtn?.classList.remove('on');
      M.fogBtn?.classList.remove('on');
    }
    T.fogDirty();
    syncPlayerView();
    renderFogPanel();
    drawFog();
    drawMist();
    drawBlk();
    drawDark();
    syncTokens();
    renderPanes();
  }
  // neblina paranormal: uma camada animada, recortada pela máscara pintada (ou inteira, se vale a cena toda)
  function drawMist(draft) {
    if (!M?.mist) return;
    const mc = draft ? { ...T.mistCtx(), n: draft.n } : T.mistCtx();
    // Intacta não tem neblina; enquanto o Mestre pinta, ele vê uma prévia fraca de onde fica
    const preview = !S.ov && mc.lvl === 0 && S.tool === 'mist' && T.isGm() && !T.viewAsPlayer();
    M.mist.hidden = !mc.on || (mc.lvl === 0 && !preview);
    if (M.mist.hidden) return;
    const { cols, rows } = mc;
    Object.assign(M.mist.style, { width: cols * CELL + 'px', height: rows * CELL + 'px' });
    M.mist.className = `rt-mist l${preview ? 1 : mc.lvl}${preview ? ' preview' : ''}`;
    if (mc.area !== 'paint') {
      M.mist.style.webkitMaskImage = M.mist.style.maskImage = 'none';
      return;
    }
    // máscara: cada quadrado pintado vira uma mancha macia (sem depender de filtros do canvas), então a borda da neblina fica solta
    const K = 10;
    const cv = document.createElement('canvas');
    cv.width = cols * K;
    cv.height = rows * K;
    const g = cv.getContext('2d');
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        if (!mc.n[y * cols + x]) continue;
        const cx = (x + 0.5) * K, cy = (y + 0.5) * K, r = K * 1.7;
        const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
        gr.addColorStop(0, 'rgba(0,0,0,1)');
        gr.addColorStop(0.5, 'rgba(0,0,0,1)');
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
    const url = `url(${cv.toDataURL('image/png')})`;
    M.mist.style.webkitMaskImage = M.mist.style.maskImage = url;
  }
  T.drawMist = drawMist;
  function mistDown(e) {
    const mc = T.mistCtx();
    if (!mc.on || mc.area !== 'paint') return api.toast('Ligue o estado da membrana e escolha "Só onde eu pintar" no menu do mapa');
    const draft = { cols: mc.cols, rows: mc.rows, n: Uint8Array.from(mc.n) };
    const add = S.mistMode !== 'erase';
    const brush = (ev) => {
      const p = toMap(ev);
      const half = S.fogBrush >> 1;
      for (let dy = -half; dy < S.fogBrush - half; dy++)
        for (let dx = -half; dx < S.fogBrush - half; dx++) {
          const x = Math.floor(p.x) + dx, y = Math.floor(p.y) + dy;
          if (x >= 0 && y >= 0 && x < draft.cols && y < draft.rows) draft.n[y * draft.cols + x] = add ? 1 : 0;
        }
      drawMist(draft);
    };
    M.wrap.setPointerCapture(e.pointerId);
    brush(e);
    const up = () => {
      M.wrap.removeEventListener('pointermove', brush);
      M.wrap.removeEventListener('pointerup', up);
      T.putMistMask(draft.n);
    };
    M.wrap.addEventListener('pointermove', brush);
    M.wrap.addEventListener('pointerup', up);
  }
  function drawFog(draft) {
    if (!M) return;
    const fc = draft ? { ...T.fogCtx(), b: draft.b, m: draft.m, k: draft.k, mp: draft.mp } : T.fogCtx();
    M.fog.hidden = !fc.on;
    if (!fc.on) return;
    const { cols, rows } = fc;
    // um pixel por quadrado, esticado pelo navegador: a borda da névoa fica suave
    if (M.fog.width !== cols || M.fog.height !== rows) {
      M.fog.width = cols;
      M.fog.height = rows;
    }
    M.fog.style.width = cols * CELL + 'px';
    M.fog.style.height = rows * CELL + 'px';
    const gm = T.isGm() && !T.viewAsPlayer();
    const old = fc.mem ? fogSeen(fc) : null;
    const ctx = M.fog.getContext('2d');
    const img = ctx.createImageData(cols, rows);
    for (let i = 0; i < cols * rows; i++) {
      const clear = fogClear(fc, i);
      const seen = !clear && old && old[i];
      img.data.set([8, 10, 14, clear ? 0 : seen ? (gm ? 90 : 150) : gm ? 125 : 255], i * 4);
    }
    ctx.putImageData(img, 0, 0);
  }
  T.drawFog = drawFog;
  // escuridão: um pixel por quadrado, esticado (a borda fica suave). Escuro = preto mais claro que a névoa: o mapa e os tokens
  // ainda aparecem, com dificuldade. A luz dos personagens clareia onde passa e, quando sai, o lugar volta a escurecer.
  function drawDark(draft) {
    if (!M?.dark) return;
    const dc0 = T.darkCtx();
    const dc = draft ? { ...dc0, b: draft.b, k: draft.k } : dc0;
    M.dark.hidden = !dc.on;
    if (!dc.on) return;
    const { cols, rows } = dc;
    if (M.dark.width !== cols || M.dark.height !== rows) {
      M.dark.width = cols;
      M.dark.height = rows;
    }
    M.dark.style.width = cols * CELL + 'px';
    M.dark.style.height = rows * CELL + 'px';
    const gm = T.isGm() && !T.viewAsPlayer();
    const ctx = M.dark.getContext('2d');
    const img = ctx.createImageData(cols, rows);
    const a = gm ? 95 : 170;
    for (let i = 0; i < cols * rows; i++) img.data.set([2, 3, 8, darkIs(dc, i) ? a : 0], i * 4);
    ctx.putImageData(img, 0, 0);
  }
  T.drawDark = drawDark;
  // paredes e objetos: um quadrado de cada
  function drawBlk(draft) {
    if (!M?.blk) return;
    const bc = draft ? { ...T.blkCtx(), w: draft.w, o: draft.o, d: draft.d } : T.blkCtx();
    Object.assign(M.blk.style, { width: bc.cols * CELL + 'px', height: bc.rows * CELL + 'px' });
    const want = new Map();
    for (let i = 0; i < bc.cols * bc.rows; i++) if (bc.w[i] || bc.o[i]) want.set(i, bc.w[i] ? 'w' : 'o');
    for (const [x, y, st] of bc.d) want.set(y * bc.cols + x, 'd' + st);
    // o que a cena esconde dos jogadores: some para eles; para o Mestre fica transparente
    if (bc.h) {
      const gm = T.isGm() && !T.viewAsPlayer();
      for (const [i, t] of want) if (bc.h.includes(t[0])) gm ? want.set(i, t + ' hid') : want.delete(i);
    }
    for (const [i, el] of M.blkEls) if (want.get(i) !== el.dataset.t) { el.remove(); M.blkEls.delete(i); }
    for (const [i, key] of want) {
      if (M.blkEls.has(i)) continue;
      const [t, hid] = key.split(' ');
      const el = h('i', { class: 'rt-bc ' + (t[0] === 'd' ? 'd ' + t : t) + (hid ? ' hid' : ''), dataset: { t: key }, title: { d0: 'Porta fechada', d1: 'Porta aberta', d2: 'Porta trancada' }[t] }, t === 'd2' && ic('lock'));
      Object.assign(el.style, { left: (i % bc.cols) * CELL + 'px', top: Math.floor(i / bc.cols) * CELL + 'px', width: CELL + 'px', height: CELL + 'px' });
      M.blk.append(el);
      M.blkEls.set(i, el);
    }
  }
  T.drawBlk = drawBlk;
  // pincel de parede, objeto ou borracha: grava ao soltar
  function blkDown(e) {
    const bc = T.blkCtx();
    const draft = { w: Uint8Array.from(bc.w), o: Uint8Array.from(bc.o), d: bc.d.slice() };
    const mode = S.blkMode || 'w';
    const taken = (x, y) => T.tokensIn().some((t) => !alOf(t) && x >= t.x && x < t.x + (t.sz || 1) && y >= t.y && y < t.y + (t.sz || 1));
    const brush = (ev) => {
      const p = toMap(ev);
      const size = mode === 'd' ? 1 : S.fogBrush; // porta: uma de cada vez
      const half = size >> 1;
      for (let dy = -half; dy < size - half; dy++)
        for (let dx = -half; dx < size - half; dx++) {
          const x = Math.floor(p.x) + dx, y = Math.floor(p.y) + dy;
          if (x < 0 || y < 0 || x >= bc.cols || y >= bc.rows) continue;
          const i = y * bc.cols + x;
          if (mode !== 'd' || !draft.d.some((q) => q[0] === x && q[1] === y)) draft.d = draft.d.filter((q) => q[0] !== x || q[1] !== y);
          if (mode === 'erase') { draft.w[i] = 0; draft.o[i] = 0; continue; }
          if (taken(x, y)) continue; // não põe parede em cima de quem está no quadrado
          if (mode === 'd') {
            if (draft.d.some((q) => q[0] === x && q[1] === y)) continue;
            if (draft.d.length >= 80) { api.toast('Esta cena já tem 80 portas'); continue; }
            draft.d = [...draft.d, [x, y, 0]];
          }
          draft.w[i] = mode === 'o' ? 0 : 1;
          draft.o[i] = mode === 'o' ? 1 : 0;
        }
      drawBlk(draft);
    };
    M.wrap.setPointerCapture(e.pointerId);
    brush(e);
    const up = () => {
      M.wrap.removeEventListener('pointermove', brush);
      M.wrap.removeEventListener('pointerup', up);
      T.putBlk(draft.w, draft.o, draft.d);
    };
    M.wrap.addEventListener('pointermove', brush);
    M.wrap.addEventListener('pointerup', up);
  }
  // pincel da escuridão: Iluminar tira, Escurecer põe (mesma ideia do pincel da névoa)
  function darkDown(e) {
    const dc = T.darkCtx();
    if (!dc.on) return api.toast('Ligue a escuridão no menu do mapa primeiro');
    const draft = { cols: dc.cols, rows: dc.rows, area: dc.area, b: Uint8Array.from(dc.b), m: new Uint8Array(dc.cols * dc.rows), k: dc.k ? Uint8Array.from(dc.k) : null };
    const reveal = S.darkMode !== 'cover';
    const brush = (ev) => {
      const p = toMap(ev);
      fogPaint(draft, Math.floor(p.x), Math.floor(p.y), S.fogBrush, reveal);
      drawDark(draft);
    };
    M.wrap.setPointerCapture(e.pointerId);
    brush(e);
    const up = () => {
      M.wrap.removeEventListener('pointermove', brush);
      M.wrap.removeEventListener('pointerup', up);
      T.putDark(darkPack(T.darkRaw(), dc.cols, draft.b, draft.k || (dc.area === 'paint' ? dc.k : null)));
    };
    M.wrap.addEventListener('pointermove', brush);
    M.wrap.addEventListener('pointerup', up);
  }
  T.putDarkMasks = (b, k) => { const dc = T.darkCtx(); T.putDark(darkPack(T.darkRaw(), dc.cols, b, k || (dc.area === 'paint' ? dc.k : null))); };
  // menu do ambiente: névoa de guerra e neblina paranormal, juntas ou separadas; "S.tool" diz qual delas está sendo pintada
  // painéis do Mestre no mesmo lugar do menu do ambiente: 'req' (pedir teste) e 'san' (sanidade e interlúdio)
  const PAINT = ['fog', 'mist', 'dark', 'wall'];
  function toggleGmPanel(k) {
    S.gmPanel = S.gmPanel === k ? '' : k;
    if (S.gmPanel) {
      S.env = false;
      if (PAINT.includes(S.tool)) S.tool = '';
      M.fogBtn?.classList.remove('on');
    }
    if (S.gmPanel === 'build') S.tool = 'wall';
    else if (S.tool === 'wall') S.tool = ''; // fechou o painel: o pincel de paredes desliga junto
    if (S.gmPanel === 'place') S.tool = 'place';
    else if (S.tool === 'place') { S.tool = ''; S.placeCid = ''; }
    syncGmBtns();
    renderFogPanel();
    syncTokens(); // o painel do som mostra o alcance em volta dos personagens
  }
  T.openSom = () => S.gmPanel === 'voz' || toggleGmPanel('voz');
  function syncGmBtns() {
    M?.vozBtn?.classList.toggle('on', S.gmPanel === 'voz');
    M?.buildBtn?.classList.toggle('on', S.gmPanel === 'build');
    M?.placeBtn?.classList.toggle('on', S.gmPanel === 'place');
    M?.relBtn?.classList.toggle('on', S.gmPanel === 'rel');
    M?.reqBtn?.classList.toggle('on', S.gmPanel === 'req');
    M?.sanBtn?.classList.toggle('on', S.gmPanel === 'san');
  }
  function toggleEnv() {
    if (S.asPlayer) return api.toast('Saia da visão dos jogadores para mexer no ambiente do mapa');
    S.env = !S.env;
    if (S.env) { S.gmPanel = ''; syncGmBtns(); }
    if (S.env) {
      if (S.tool !== 'fog' && S.tool !== 'mist' && S.tool !== 'dark') S.tool = T.fogCtx().on ? 'fog' : T.darkCtx().on ? 'dark' : T.mistCtx().on ? 'mist' : '';
      if (S.tool === 'mist' && !T.mistOk()) S.tool = '';
      M.rulerBtn.classList.remove('on');
    } else if (PAINT.includes(S.tool)) S.tool = '';
    M.fogBtn.classList.toggle('on', !!S.env);
    renderFogPanel();
  }
  // escolhe o pincel do ambiente: 'fog' (névoa de guerra), 'dark' (escuridão), 'mist' (membrana) ou '' (só mover o mapa)
  T.setEnvTool = (tool) => {
    S.tool = tool;
    if (tool) { S.env = true; S.gmPanel = ''; syncGmBtns(); M?.fogBtn?.classList.add('on'); M?.rulerBtn?.classList.remove('on'); }
    renderFogPanel();
    T.drawMist?.();
  };
  T.openEnv = (tool) => {
    S.env = true;
    S.gmPanel = '';
    syncGmBtns();
    S.tool = tool || S.tool;
    M?.fogBtn?.classList.add('on');
  };
  // cartão do menu: o título abre e fecha o conteúdo (o menu cabe melhor em telas baixas)
  function envCard(key, icon, title, on, body) {
    const shut = !!(S.envShut ||= {})[key];
    return h('section', { class: 'rt-envcard' + (key === 'mist' ? ' mist' : key === 'dark' ? ' dark' : '') + (on ? ' on' : '') + (shut ? ' shut' : '') },
      h('h4', { onclick: () => { S.envShut[key] = !shut; renderFogPanel(); }, title: shut ? 'Abrir' : 'Recolher' }, ic(icon), title, h('span', 'rt-env-ch', shut ? '▸' : '▾')),
      shut ? null : body());
  }
  function renderFogPanel() {
    if (!M || !M.fogPanel) return;
    M.fogPanel.hidden = !(S.env || S.gmPanel) || !T.isGm();
    if (M.fogPanel.hidden) return;
    const keep = M.fogPanel.scrollTop;
    if (!S.env && S.gmPanel) {
      const title = S.gmPanel === 'req' ? [ic('crown'), 'Pedir teste'] : S.gmPanel === 'place' ? [ic('user-plus'), 'Pôr jogador na cena'] : S.gmPanel === 'build' ? [ic('brick-wall'), 'Paredes e objetos'] : S.gmPanel === 'voz' ? [ic('audio-lines'), 'Som na mesa'] : S.gmPanel === 'rel' ? [ic('timer'), 'Relógio de tensão'] : [ic('moon'), T.sysx?.restName?.[0] || 'Sanidade e interlúdio'];
      M.fogPanel.classList.remove('min');
      M.fogPanel.replaceChildren(
        h('div', 'rt-env-h', h('b', null, ...title), h('span', 'grow'), btn('rt-link', null, 'Fechar', () => toggleGmPanel(S.gmPanel))),
        h('section', 'rt-envcard on rt-gmpanel', S.gmPanel === 'build' ? [T.sceneSelect(), T.buildControls(true)] : S.gmPanel === 'place' ? placeControls() : S.gmPanel === 'voz' ? T.somControls() : S.gmPanel === 'rel' ? T.relControls() : S.gmPanel === 'req' ? T.reqControls(true) : T.sysx?.restControls?.(true)));
      M.fogPanel.scrollTop = keep;
      return;
    }
    const painting = S.tool === 'fog' ? 'pintando a névoa' : S.tool === 'mist' ? 'pintando a neblina' : S.tool === 'dark' ? 'pintando a escuridão' : '';
    M.fogPanel.classList.toggle('min', !!S.envMin);
    M.fogPanel.replaceChildren(
      h('div', 'rt-env-h', h('b', null, ic('cloud-fog'), 'Ambiente do mapa'), h('span', 'grow'), btn('rt-link', null, S.envMin ? 'Abrir' : 'Recolher', () => { S.envMin = !S.envMin; renderFogPanel(); }), btn('rt-link', null, 'Fechar', toggleEnv)),
      ...(S.envMin
        ? [h('div', 'rt-env-sum', h('span', { class: 'rt-tag' + (T.fogCtx().on ? ' ok' : '') }, T.fogCtx().on ? 'Névoa ligada' : 'Névoa desligada'), h('span', { class: 'rt-tag' + (T.darkCtx().on ? ' ok' : '') }, T.darkCtx().on ? 'Escuridão ligada' : 'Escuridão desligada'), T.mistOk() && h('span', { class: 'rt-tag' + (T.mistCtx().on ? ' ok' : '') }, T.mistCtx().on ? 'Neblina ligada' : 'Neblina desligada'), painting && h('span', 'muted', painting))]
        : [
          T.sceneSelect(),
          envCard('fog', 'eye-off', 'Névoa de guerra', T.fogCtx().on, () => T.fogControls(true)),
          envCard('dark', 'moon', 'Escuridão e luz', T.darkCtx().on, () => T.darkControls(true)),
          T.mistOk() && envCard('mist', 'cloud-fog', T.mistClima() ? 'Neblina' : 'Neblina paranormal', T.mistCtx().on, () => T.mistControls(true))]));
    M.fogPanel.scrollTop = keep;
  }
  T.renderFogPanel = renderFogPanel;
  // ---- pôr jogador na cena: o Mestre escolhe o personagem e clica no mapa. Personagem de jogador fica em UMA cena
  // só: se estava em outra, sai de lá. Criaturas e NPCs do Mestre não passam por aqui e podem estar em várias cenas.
  const playerChars = () => T.chars().filter((c) => c.uid && !T.isGmUid(c.uid)).sort((a, b) => String(a.d.name || '').localeCompare(String(b.d.name || '')));
  const tokOfChar = (cid) => T.recs('rpgk').filter((t) => t.cid === cid);
  function placeControls() {
    M?.box?.classList.toggle('placing', !!S.placeCid);
    const list = playerChars();
    const sc = T.scId();
    if (S.placeCid && !list.some((c) => c.id === S.placeCid)) S.placeCid = '';
    const sel = list.find((c) => c.id === S.placeCid);
    return [
      h('p', 'rt-env-note', sel ? h('span', null, 'Clique no mapa para pôr ', h('b', null, sel.d.name || 'o personagem'), ` em ${T.sceneNameOf(sc)}.`) : `Escolha um jogador e clique no mapa de ${T.sceneNameOf(sc)}. Se ele estava em outra cena, sai de lá.`),
      list.length
        ? h('div', 'rt-placelist', list.map((c) => {
          const at = tokOfChar(c.id).map((t) => t.sc || 'main');
          const where = !at.length ? 'fora do mapa' : at.includes(sc) ? 'nesta cena' : 'em ' + T.sceneNameOf(at[0]);
          return h('button', { class: 'rt-placeit' + (S.placeCid === c.id ? ' on' : ''), type: 'button', onclick: () => { S.placeCid = S.placeCid === c.id ? '' : c.id; S.tool = 'place'; renderFogPanel(); } },
            h('b', null, c.d.name || 'Sem nome'), h('span', 'muted', `${T.userName(c.uid)} · ${where}`));
        }))
        : h('p', 'muted', 'Nenhum jogador tem ficha nesta campanha ainda.'),
      S.placeCid && btn('rt-link', null, 'Cancelar', () => { S.placeCid = ''; renderFogPanel(); }),
    ];
  }
  function placeAt(e) {
    e.preventDefault();
    const c = T.charById(S.placeCid);
    if (!c) { S.placeCid = ''; return renderFogPanel(); }
    const sc = T.scId();
    const p = toMap(e);
    const olds = tokOfChar(c.id);
    const keep = olds.find((t) => (t.sc || 'main') === sc) || olds[0];
    const sz = keep?.sz || 1;
    const x = Math.floor(p.x - (sz - 1) / 2), y = Math.floor(p.y - (sz - 1) / 2);
    const spot = T.isFree(x, y, sz, keep?.id || '', sc) ? { x, y } : T.findFree(x, y, sz, keep?.id || '', sc);
    if (!spot) return api.toast('Não há quadrado livre nesta cena');
    if (keep) api.put({ ...keep, sc, ...spot });
    else api.put({ k: 'rpgk', id: 'rpgk:' + R.rid(12), cp: S.cp, sc, uid: c.uid, cid: c.id, ...spot, sz: 1, side: 'a' });
    // o mesmo personagem em outra cena (ou repetido) sai: jogador fica numa cena só
    for (const t of olds) if (t !== keep) api.put({ k: 'rpgk', id: t.id, cp: t.cp, sc: t.sc, uid: t.uid, del: true });
    if (!T.canSeeScene(sc, c.uid)) api.toast(`${c.d.name || 'O personagem'} foi posto aqui, mas esta cena está fechada para ${T.userName(c.uid)}: abra a cena para ele ver`);
    S.placeCid = '';
    M?.box?.classList.remove('placing');
    setTimeout(() => { renderFogPanel(); T.refreshScene?.(); }, 60);
  }
  // pinta com o dedo/mouse: revela ou cobre quadrados e grava ao soltar
  function fogDown(e) {
    const fc = T.fogCtx();
    if (!fc.on) return api.toast('Ligue a névoa no painel do mapa primeiro');
    const draft = { cols: fc.cols, rows: fc.rows, area: fc.area, b: Uint8Array.from(fc.b), m: Uint8Array.from(fc.m), k: fc.k ? Uint8Array.from(fc.k) : null, mp: Object.fromEntries(Object.entries(fc.mp).map(([u, a]) => [u, Uint8Array.from(a)])), vis: fc.vis };
    const reveal = S.fogMode !== 'cover';
    const brush = (ev) => {
      const p = toMap(ev);
      fogPaint(draft, Math.floor(p.x), Math.floor(p.y), S.fogBrush, reveal);
      drawFog(draft);
    };
    M.wrap.setPointerCapture(e.pointerId);
    brush(e);
    const up = () => {
      M.wrap.removeEventListener('pointermove', brush);
      M.wrap.removeEventListener('pointerup', up);
      T.putMasks(draft.b, draft.m, draft.k, draft.mp);
    };
    M.wrap.addEventListener('pointermove', brush);
    M.wrap.addEventListener('pointerup', up);
  }
  // o Mestre guarda o que já foi visto (quando a opção "lembrar" está ligada), por jogador ou do grupo todo. Vale para
  // todas as cenas abertas, não só para a que ele está olhando: o grupo pode estar dividido
  let memTimer = 0;
  let memWarned = false;
  function rememberScene(id) {
    const f = T.sceneRaw(id).fog;
    if (!f?.on || !f.mem || !(R.int(f.vis) > 0)) return null;
    const fc = fogBase(f, T.mapOf(id));
    const eyes = T.recs('rpgk').filter((t) => t.cid && (t.sc || 'main') === id).map((t) => {
      const uid = T.tokOwner(t);
      return { uid: T.isGmUid(uid) ? '' : uid, x: t.x, y: t.y, sz: t.sz };
    });
    const r = fogRemember(fc, eyes, T.blkCtx(id).w);
    return r && fogPack(f, fc.cols, fc.b, r.m, fc.k, r.mp);
  }
  function trackMemory() {
    if (!T.isGm() || !S.cp) return;
    const ids = () => ['main', ...T.scenes().map((x) => x.id)].filter((id) => T.isOpen(id) || id === T.scId());
    if (!ids().some(rememberScene)) return;
    clearTimeout(memTimer);
    memTimer = setTimeout(() => {
      if (!T.isGm() || !S.cp) return;
      for (const id of ids()) {
        const fog = rememberScene(id);
        if (!fog) continue;
        // o registro da cena tem limite de tamanho: num mapa enorme com muita gente, é melhor parar de lembrar do que perder a cena
        if (JSON.stringify({ ...T.sceneRaw(id), fog }).length > 21000) {
          if (!memWarned) api.toast('Este mapa é grande demais para lembrar o que cada jogador já viu');
          memWarned = true;
          continue;
        }
        putFogOf(id, fog);
      }
    }, 1200);
  }
  T.trackMemory = trackMemory;
  function applyView() {
    if (M) M.map.style.transform = `translate(${S.view.x}px, ${S.view.y}px) scale(${S.view.z})`;
  }
  function zoomBy(f, cx, cy) {
    const r = M.wrap.getBoundingClientRect();
    cx ??= r.width / 2;
    cy ??= r.height / 2;
    const z = R.clamp(S.view.z * f, 0.25, 3);
    S.view.x = cx - ((cx - S.view.x) * z) / S.view.z;
    S.view.y = cy - ((cy - S.view.y) * z) / S.view.z;
    S.view.z = z;
    applyView();
  }
  function fitMap() {
    const m = T.map();
    const r = M.wrap.getBoundingClientRect();
    if (!r.width) return;
    const w = (m.cols || 30) * CELL, hh = (m.rows || 20) * CELL;
    const z = R.clamp(Math.min(r.width / w, r.height / hh) * 0.96, 0.25, 2);
    S.view = { z, x: (r.width - w * z) / 2, y: (r.height - hh * z) / 2 };
    applyView();
  }
  function syncMap() {
    const m = T.map();
    M.map.style.width = (m.cols || 30) * CELL + 'px';
    M.map.style.height = (m.rows || 20) * CELL + 'px';
    M.grid.style.backgroundSize = `${CELL}px ${CELL}px`;
    M.grid.classList.toggle('off', !!m.nogrid);
    if (!S.ov) M.gridBtn?.classList.toggle('on', !m.nogrid);
    // mudou o tamanho da grade: enquadra o mapa de novo
    const dims = (m.cols || 30) + 'x' + (m.rows || 20);
    if (M.dims && M.dims !== dims) fitSoon();
    M.dims = dims;
    if (m.img && M.imgId !== m.img) {
      M.imgId = m.img;
      // guarda o <img> deste painel: quando a imagem chega, M já pode ser de outro painel (vários painéis)
      const bg = M.bg;
      bg.dataset.want = m.img;
      api.fileUrl(m.img, api.gm()).then((url) => {
        if (!url || bg.dataset.want !== m.img) return;
        bg.src = url;
        bg.hidden = false;
      });
    } else if (!m.img) {
      M.imgId = '';
      M.bg.dataset.want = '';
      M.bg.hidden = true;
    }
    applyView();
  }
  const toMap = (e) => {
    const r = M.wrap.getBoundingClientRect();
    return { x: (e.clientX - r.left - S.view.x) / S.view.z / CELL, y: (e.clientY - r.top - S.view.y) / S.view.z / CELL };
  };
  function bindMap(wrap) {
    wrap.addEventListener('wheel', (e) => {
      e.preventDefault();
      hideQuick();
      const r = M.wrap.getBoundingClientRect();
      zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    wrap.addEventListener('pointerdown', (e) => {
      const tokEl = e.target.closest('.rt-tok');
      if (!tokEl || tokEl.dataset.id !== S.quick) hideQuick();
      if (tokEl) return tokDown(e, tokEl);
      const painting = T.isGm() && [...PAINT, 'place'].includes(S.tool);
      if (!painting && S.tool !== 'ruler' && !e.shiftKey && (e.button === 0 || e.button === 2)) {
        const p = toMap(e), door = T.portaEm(Math.floor(p.x), Math.floor(p.y));
        if (door && (T.isGm() || (!portaOculta() && (!T.fogCtx().on || fogClear(T.fogCtx(), door[1] * T.fogCtx().cols + door[0]))))) return clickPorta(door, e.button === 2);
      }
      if (e.button === 2) {
        S.target = '';
        return refreshSel();
      }
      if (S.tool === 'fog' && T.isGm() && e.button === 0) return fogDown(e);
      if (S.tool === 'mist' && T.isGm() && e.button === 0) return mistDown(e);
      if (S.tool === 'dark' && T.isGm() && e.button === 0) return darkDown(e);
      if (S.tool === 'wall' && T.isGm() && e.button === 0) return blkDown(e);
      if (S.tool === 'place' && S.placeCid && T.isGm() && e.button === 0) return placeAt(e);
      M.wrap.setPointerCapture(e.pointerId);
      const start = { x: e.clientX, y: e.clientY, vx: S.view.x, vy: S.view.y, p: toMap(e) };
      const ruler = S.tool === 'ruler' || e.shiftKey;
      const move = (ev) => {
        if (ruler) drawRuler(start.p, toMap(ev));
        else {
          S.view.x = start.vx + ev.clientX - start.x;
          S.view.y = start.vy + ev.clientY - start.y;
          applyView();
        }
      };
      const up = () => {
        M.wrap.removeEventListener('pointermove', move);
        M.wrap.removeEventListener('pointerup', up);
        if (ruler) setTimeout(() => (M.ruler.hidden = true), 1500);
      };
      M.wrap.addEventListener('pointermove', move);
      M.wrap.addEventListener('pointerup', up);
    });
    wrap.addEventListener('dblclick', (e) => {
      if (e.target.closest('.rt-tok')) return;
      const p = toMap(e);
      if (T.portaEm(Math.floor(p.x), Math.floor(p.y)) && (T.isGm() || !portaOculta())) return; // abriu e fechou a porta, não quis sinalizar
      api.send({ t: 'ping', x: p.x, y: p.y, c: me.color });
      showPing(p.x, p.y, me.color);
    });
  }
  function drawRuler(a, b, label) {
    const dx = (b.x - a.x) * CELL, dy = (b.y - a.y) * CELL;
    const len = Math.hypot(dx, dy);
    const cells = Math.max(Math.abs(Math.round(b.x - a.x)), Math.abs(Math.round(b.y - a.y)));
    M.ruler.hidden = false;
    Object.assign(M.ruler.style, { left: a.x * CELL + 'px', top: a.y * CELL + 'px', width: len + 'px', transform: `rotate(${Math.atan2(dy, dx)}rad)` });
    M.ruler.dataset.m = label || `${(cells * R.CELL_M).toLocaleString('pt-BR')} m`;
    M.ruler.style.setProperty('--rot', `${-Math.atan2(dy, dx)}rad`);
  }
  function showPing(x, y, color) {
    if (!M) return;
    const p = h('div', { class: 'rt-ping', style: { left: x * CELL + 'px', top: y * CELL + 'px', borderColor: color || '#fff' } });
    M.layer.append(p);
    setTimeout(() => p.remove(), 1600);
  }
  function tokDown(e, tokEl) {
    const tok = api.get(tokEl.dataset.id);
    if (!tok) return;
    if (e.button === 2) {
      S.target = S.target === tok.id ? '' : tok.id;
      return refreshSel();
    }
    e.preventDefault();
    const own = T.canCtl(tok);
    const can = T.canMove(tok);
    let warned = false;
    const start = toMap(e);
    const off = { x: start.x - tok.x, y: start.y - tok.y };
    let dragging = false;
    tokEl.setPointerCapture(e.pointerId);
    const cellOf = (ev) => {
      const p = toMap(ev);
      const m = T.map();
      const sz = tok.sz || 1;
      return { x: R.clamp(Math.round(p.x - off.x), 0, (m.cols || 30) - sz), y: R.clamp(Math.round(p.y - off.y), 0, (m.rows || 20) - sz) };
    };
    const move = (ev) => {
      const p = toMap(ev);
      if (!can) {
        if (own && !warned && Math.hypot(p.x - start.x, p.y - start.y) >= 0.2) {
          warned = true;
          api.toast(combat().on ? 'Em combate cada um se move na sua vez da iniciativa' : 'Você não pode mover este token');
        }
        return;
      }
      if (!dragging && Math.hypot(p.x - start.x, p.y - start.y) < 0.2) return;
      dragging = true;
      tokEl.classList.add('drag');
      const c = cellOf(ev);
      tokEl.style.left = c.x * CELL + 'px';
      tokEl.style.top = c.y * CELL + 'px';
      tokEl.classList.toggle('blocked', !T.isFree(c.x, c.y, tok.sz || 1, tok.id) || (!T.isGm() && blkPathBlocked(T.blkCtx(), tok.x, tok.y, c.x, c.y, tok.sz || 1)));
      const cells = Math.max(Math.abs(c.x - tok.x), Math.abs(c.y - tok.y));
      const sz = (tok.sz || 1) / 2;
      const inf = T.info(tok);
      const over = combat().on && cells * R.CELL_M > inf.desl;
      drawRuler({ x: tok.x + sz, y: tok.y + sz }, { x: c.x + sz, y: c.y + sz }, `${(cells * R.CELL_M).toLocaleString('pt-BR')} m${over ? ' (passa do deslocamento ' + inf.desl + ' m)' : ''}`);
      M.ruler.classList.toggle('over', over);
    };
    const up = (ev) => {
      tokEl.removeEventListener('pointermove', move);
      tokEl.removeEventListener('pointerup', up);
      tokEl.classList.remove('drag', 'blocked');
      M.ruler.hidden = true;
      if (dragging) {
        const c = cellOf(ev);
        if ((c.x !== tok.x || c.y !== tok.y) && !T.isFree(c.x, c.y, tok.sz || 1, tok.id)) {
          api.toast('Esse quadrado já está ocupado');
          syncTokens();
        } else if ((c.x !== tok.x || c.y !== tok.y) && !T.isGm() && blkPathBlocked(T.blkCtx(), tok.x, tok.y, c.x, c.y, tok.sz || 1)) {
          api.toast(T.blkCtx().h ? 'Não dá para passar por aí' : 'Tem uma parede ou um objeto no caminho');
          syncTokens();
        } else if (c.x !== tok.x || c.y !== tok.y) {
          markUsed(tok.id, 'mov', Math.max(Math.abs(c.x - tok.x), Math.abs(c.y - tok.y)) * R.CELL_M);
          T.putTok(tok, c);
        } else syncTokens();
        return;
      }
      const again = S.actor === tok.id && !ev.shiftKey && own;
      if (ev.shiftKey || !own) S.target = S.target === tok.id ? '' : tok.id;
      else S.actor = tok.id;
      if (S.target === S.actor) S.target = '';
      refreshSel();
      // Mestre clicou numa ameaça: ações rápidas ao lado do token (clicar de novo fecha)
      if (T.isGm() && own && !ev.shiftKey && tok.npc) {
        if (again && S.quick === tok.id) hideQuick();
        else showQuick(tok.id);
      }
    };
    tokEl.addEventListener('pointermove', move);
    tokEl.addEventListener('pointerup', up);
  }
  function refreshSel() {
    syncTokens();
    renderDock();
    if (S.gmPanel === 'voz' && !S.env) renderFogPanel(); // o painel do som segue a criatura escolhida
    if (S.quick) showQuick(S.quick, true);
  }
  // criaturas que acabaram de ouvir alguém: uma etiqueta que some sozinha, só na tela do Mestre
  function markHeard(list) {
    for (const { id, who, lp } of list) {
      const n = M?.toks?.get(id);
      if (!n) continue;
      if (!n.ear) n.el.append((n.ear = h('div', 'rt-tok-ear')));
      n.heard = { ...(n.heard || {}), [who]: lp };
      n.ear.textContent = 'ouviu ' + Object.entries(n.heard).map(([w, l]) => w + (l ? ' (abafado)' : '')).join(', ');
      clearTimeout(n.earT);
      n.earT = setTimeout(() => { n.ear?.remove(); n.ear = n.heard = null; }, 4000);
    }
  }
  T.refreshSel = refreshSel;
  // ---- ações rápidas de uma ameaça (Mestre): atacar, dano/cura, condições e testes, sem abrir a ficha
  function hideQuick() {
    S.quick = '';
    M?.quick?.remove();
    if (M) M.quick = null;
  }
  function showQuick(id, keepPos = false, fromNet = false) {
    if (!M) return;
    const tok = api.get(id);
    const n = M.toks?.get(id);
    if (!tok || !tok.npc || !n || !T.isGm() || !T.sysx?.tokQuick) return hideQuick();
    // alguém está digitando no menu: não refaz agora (o número digitado não se perde)
    if (fromNet && M.quick?.contains(document.activeElement) && /^(INPUT|SELECT)$/.test(document.activeElement.tagName)) return;
    const old = M.quick;
    const box = h('div', { class: 'rt-quick', role: 'dialog', 'aria-label': 'Ações rápidas' }, T.sysx.tokQuick(T.info(tok), hideQuick));
    const som = T.somQuick(tok);
    if (som) (box.children[1] || box.lastChild).after(som); // logo depois da vida: fica à mão sem rolar o menu
    box.addEventListener('pointerdown', (e) => e.stopPropagation());
    box.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
    if (keepPos && old) { box.style.left = old.style.left; box.style.top = old.style.top; }
    old?.remove();
    M.box.append(box);
    M.quick = box;
    S.quick = id;
    if (keepPos && old) return;
    const br = M.box.getBoundingClientRect(), tr = n.el.getBoundingClientRect();
    const w = box.offsetWidth, hgt = box.offsetHeight;
    let x = tr.right - br.left + 10, y = tr.top - br.top - 8;
    if (x + w > br.width - 8) x = tr.left - br.left - w - 10;
    x = Math.max(8, Math.min(x, br.width - w - 8));
    y = Math.max(8, Math.min(y, br.height - hgt - 8));
    box.style.left = x + 'px';
    box.style.top = y + 'px';
  }
  T.hideQuick = hideQuick;
  function syncTokens() {
    if (!M) return;
    const infos = T.infos();
    const cur = T.curTok();
    const seen = new Set();
    // o alvo que sumiu do mapa deixa de ser alvo (um painel que não é o ativo não mexe nisso)
    if (!S.ov) {
      if (S.target && !infos.some((i) => i.id === S.target)) S.target = '';
      if (S.actor && !infos.some((i) => i.id === S.actor)) S.actor = '';
      if (!S.actor) S.actor = infos.find((i) => i.char && i.char.uid === me.id)?.id || '';
    }
    const actor = infos.find((i) => i.id === S.actor);
    const target = infos.find((i) => i.id === S.target);
    const fl = actor && target ? R.flankers(actor, target, infos).map((f) => f.id) : [];
    for (const inf of infos) {
      seen.add(inf.id);
      let n = M.toks.get(inf.id);
      if (!n) {
        n = { el: h('div', { class: 'rt-tok', dataset: { id: inf.id } }) };
        n.body = h('div', 'rt-tok-body');
        n.hp = h('i');
        n.name = h('div', 'rt-tok-name');
        n.conds = h('div', 'rt-tok-conds');
        n.el.append(n.body, h('div', 'rt-tok-hp', n.hp), n.name, n.conds);
        M.layer.append(n.el);
        M.toks.set(inf.id, n);
      }
      const alQuem = T.isGm() && !T.viewAsPlayer() ? T.alQuem(inf.tok) : ''; // o jogador nunca fica sabendo
      if (alQuem) (n.al ||= n.el.appendChild(h('div', 'rt-tok-al'))).textContent = 'só ' + alQuem;
      else if (n.al) n.al = void n.al.remove();
      const raio = T.somRaio(inf);
      if (raio) {
        if (!n.ring) n.el.prepend((n.ring = h('div', 'rt-tok-ring')));
        Object.assign(n.ring.style, { width: raio * 2 * CELL + 'px', height: raio * 2 * CELL + 'px' });
      } else if (n.ring) n.ring = void n.ring.remove();
      if (!n.el.classList.contains('drag')) Object.assign(n.el.style, { left: inf.x * CELL + 'px', top: inf.y * CELL + 'px', width: inf.sz * CELL + 'px', height: inf.sz * CELL + 'px' });
      n.el.className = ['rt-tok', 'side-' + inf.side, inf.id === S.actor && 'sel', inf.id === S.target && 'tgt', inf.id === cur && 'turn', inf.down && 'down', inf.hid && 'hid', alQuem && 'aluc', T.mistIn(inf) && 'inmist', fl.includes(inf.id) && 'flank', n.el.classList.contains('drag') && 'drag', T.canMove(inf.tok) && 'mine', (inf.char ? inf.char.d.img && inf.char.d.tkf : inf.tok.img && inf.tok.tkf) && 'framed'].filter(Boolean).join(' ');
      // sprite: a imagem enviada (ficha ou token) ou o desenho do tipo da criatura
      // imagem do pacote (ameaças do livro): caminho do próprio app, vira foto como as enviadas
      const asset = !inf.char && !inf.tok.img && typeof inf.tok.simg === 'string' && /^rpg-op\/(ameacas|homebrew)\/[a-z0-9-]+\.webp$/.test(inf.tok.simg) ? inf.tok.simg : '';
      const custom = (inf.char ? inf.char.d.img : inf.tok.img) || asset;
      const want = custom || spriteUrl(inf.mon?.src || inf.name, { hero: !!inf.char, color: inf.color });
      const adj = inf.char && custom ? T.adjOf(inf.char.d) : null;
      const adjKey = adj ? `${adj.iz}|${adj.ix}|${adj.iy}` : '';
      if (n.img !== want || n.adj !== adjKey) {
        const fresh = n.img !== want;
        n.img = want;
        n.adj = adjKey;
        n.body.classList.toggle('photo', !!custom);
        if (!custom) {
          n.clip?.remove();
          n.clip = n.photo = null;
          n.body.style.backgroundImage = `url(${want})`;
        } else {
          n.body.style.backgroundImage = '';
          if (!n.photo) n.body.prepend((n.clip = h('div', 'rt-tok-clip', (n.photo = h('img', { class: 'rt-tok-photo', alt: '', draggable: false })))));
          if (adj) T.applyAdj(n.photo, adj);
          else { n.photo.style.objectPosition = ''; n.photo.style.transform = ''; }
          if (fresh) {
            n.photo.removeAttribute('src');
            if (asset && custom === asset) n.photo.src = asset;
            else api.fileUrl(custom, inf.char ? inf.char.uid : api.gm()).then((u) => u && n.img === custom && n.photo && (n.photo.src = u));
          }
        }
      }
      n.body.dataset.n = /\s(\d+)$/.exec(inf.name)?.[1] || '';
      n.hp.style.width = R.clamp((100 * inf.pv) / inf.pvMax, 0, 100) + '%';
      n.hp.className = inf.pv / inf.pvMax < 0.34 ? 'low' : inf.pv / inf.pvMax < 0.67 ? 'mid' : '';
      n.name.textContent = inf.name;
      n.conds.textContent = inf.conds.length ? '●'.repeat(Math.min(4, inf.conds.length)) : '';
      n.el.title = inf.conds.map((id) => T.condList().find((c) => c.id === id)?.n || id).join(', ');
    }
    for (const [id, n] of M.toks) if (!seen.has(id)) {
      n.el.remove();
      M.toks.delete(id);
    }
    if (!S.ov) M.hint.textContent = infos.length ? (T.isGm() ? 'Clique: quem age · Botão direito: alvo · Arraste para mover · Duplo clique: sinalizar' : 'Clique num inimigo para mirar · Arraste o seu token para mover · Duplo clique: sinalizar') : T.sceneFree(T.scId()) ? (T.isGm() ? 'Cena só para olhar: os jogadores veem sem nenhum token nela.' : '') : T.isGm() ? 'Mapa vazio. Na aba Mestre você escolhe a imagem e coloca os monstros.' : 'O Mestre ainda não colocou nada no mapa.';
  }
  T.syncTokens = syncTokens;

  // faixa da iniciativa
  function renderInit() {
    if (!M) return;
    const c = combat();
    const ord = order();
    const gm = T.isGm();
    const mine = T.infos().filter((i) => i.char && i.char.uid === me.id);
    if (T.sysx?.renderInit) return M.init.replaceChildren(...T.sysx.renderInit());
    const kids = [];
    if (!c.on) {
      kids.push(h('span', 'rt-init-t', ic('swords'), 'Fora de combate'));
      if (gm) kids.push(btn('rt-btn primary', 'swords', 'Iniciar combate', T.startCombat, 'Rola a iniciativa dos monstros e pede a dos jogadores'));
    } else {
      kids.push(h('span', 'rt-init-t on', ic('swords'), `Rodada ${c.round}`));
      kids.push(h('div', 'rt-order', ord.map((o, idx) => {
        const inf = T.info(api.get(o.t));
        if (!inf || !(T.tokVisible(inf.tok) || (inf.char && !inf.hid))) return null; // a ordem mostra o grupo todo, mesmo quem está fora da vista na névoa
        return h('button', { class: 'rt-oi' + (idx === c.turn ? ' cur' : '') + (inf.down ? ' down' : ''), title: `${inf.name}: iniciativa ${o.i}`, onclick: () => { S[T.canCtl(inf.tok) ? 'actor' : 'target'] = inf.id; refreshSel(); } },
          h('span', { class: 'rt-oi-av', style: { background: inf.color } }, inf.name[0]), h('span', 'rt-oi-n', inf.name), h('em', null, o.i));
      })));
      for (const inf of mine) if (!ord.some((o) => o.t === inf.id)) kids.push(btn('rt-btn primary pulse', 'dices', 'Rolar iniciativa', () => T.rollInit(inf)));
      const curInf = T.info(api.get(T.curTok()));
      if (curInf && !gm && T.canCtl(curInf.tok)) kids.push(btn('rt-btn primary', 'check', 'Encerrar meu turno', () => api.send({ t: 'endturn', tok: curInf.id })));
      if (gm) kids.push(h('div', 'rt-init-act', btn('rt-btn ghost', 'pencil', 'Ordem', T.orderDialog, 'Mudar a ordem da iniciativa, incluir ou tirar alguém'), btn('rt-btn primary', 'skip-forward', 'Próximo turno', T.nextTurn), btn('rt-btn ghost danger', 'x', 'Encerrar combate', T.endCombat, 'Encerrar o combate')));
    }
    M.init.replaceChildren(...kids);
  }

  // pedido de teste do Mestre
  function renderReq() {
    if (!M) return;
    const q = T.state().req;
    const c = T.myChar();
    const fresh = q && Date.now() - q.ts < 15 * 60e3;
    const done = fresh && T.recs('rpgr').some((r) => r.uid === me.id && r.d?.req === q.id);
    const forMe = fresh && (!q.to?.length || q.to.includes(me.id)); // o Mestre pode pedir só a alguns jogadores
    M.req.hidden = !forMe || T.isGm() || done;
    if (M.req.hidden) return;
    if (T.sysx) return T.sysx.renderReq(M.req, q, c);
    const sk = T.D.skills.find((s) => s.id === q.sk);
    const name = sk ? sk.n : R.AT_BY[q.sk]?.n || 'Teste';
    M.req.replaceChildren(
      h('span', null, ic('crown'), h('b', null, 'O Mestre pediu: '), `teste de ${name}${q.df && !q.hide ? ` (Dificuldade ${q.df})` : ''}`),
      btn('rt-btn primary', 'dices', 'Rolar', () => {
        const inf = T.infos().find((i) => i.char?.id === c?.id);
        let d;
        if (sk && c) d = T.rollTest({ label: sk.n, sub: R.ptsText(c.d.sk[sk.id] || 0), n: R.skillDice(c.d.sk[sk.id] || 0), parts: [{ l: R.AT_BY[sk.at[0]].s, v: Math.max(...sk.at.map((a) => c.d.at[a])) }], df: q.df || undefined, tok: inf });
        else d = T.rollTest({ label: 'Teste de ' + name, n: 2, parts: [{ l: R.AT_BY[q.sk]?.s || '', v: c?.d.at[q.sk] ?? 3 }], df: q.df || undefined, tok: inf });
        d.req = q.id;
        if (q.hide) {
          delete d.df;
          delete d.ok;
        }
        T.log(d);
      }),
    );
  }

  // ---- registro
  async function clearLog() {
    if (!(await window.askConfirm('Apagar todas as rolagens da mesa para todo mundo?', { ok: 'Apagar', danger: true }))) return;
    for (const r of T.recs('rpgr')) api.put({ k: 'rpgr', id: r.id, cp: S.cp, uid: r.uid, ts: r.ts, del: true });
    S.local = [];
  }
  function onDiceSubmit(e) {
    e.preventDefault();
    const text = M.diceIn.value.trim();
    if (!text) return;
    const f = R.rollFormula(text);
    if (f) {
      const dice = f.dice.flatMap((g) => g.r);
      const six = f.dice.every((g) => g.s === 6 && g.sign > 0);
      T.log({ t: 'free', who: whoOf(T.info(api.get(S.actor))), label: text.replace(/\s+/g, ''), dice, sides: six ? 6 : f.dice[0]?.s, parts: f.flat ? [{ l: '', v: f.flat }] : [], total: f.total, crit: six ? R.evalCrit(dice) : '' }, S.secret);
    } else T.note(text.slice(0, 300), T.isGm() ? 'narr' : 'note');
    M.diceIn.value = '';
  }
  const OUT = { miss: ['Errou', 'bad'], fumble: ['Falha crítica', 'bad'], block: ['Pegou na proteção', 'mid'], hit: ['Acertou', 'ok'] };
  function logCard(r) {
    const d = r.d;
    if (d.t === 'sys' || d.t === 'note' || d.t === 'narr') return h('div', 'rt-note ' + d.t, d.t !== 'sys' && h('b', null, d.who + ': '), d.text);
    const own = T.sysx?.logCard?.(r); // o sistema pode desenhar a rolagem à maneira dele (Ordem Paranormal: dados de tinta e carimbos)
    if (own) return own;
    const card = h('div', 'rt-card' + (d.crit ? ' ' + d.crit : '') + (r.secret ? ' secret' : ''));
    card.append(h('div', 'rt-card-h', h('b', null, d.who), h('span', null, d.label), d.sub && h('em', null, d.sub), r.secret && h('em', 'sec', 'secreta')));
    if (d.dice || d.total != null) {
      const row = h('div', 'rt-roll');
      (d.dice || []).forEach((v, i) => row.append(h('span', 'rt-die' + (v === (d.sides || 6) ? ' six' : v === 1 ? ' one' : '') + (d.sides === 20 ? ' d20' + (d.ki == null || d.ki === i ? '' : ' drop') : ''), v)));
      for (const p of d.parts || []) row.append(h('span', 'rt-part', (p.v >= 0 ? '+' : '−') + Math.abs(p.v), p.l && h('small', null, p.l)));
      row.append(h('span', 'rt-eq', '='), h('span', 'rt-total', d.total));
      if (d.crit === 'crit') row.append(h('span', 'rt-tag crit', 'Crítico!'));
      if (d.crit === 'fumble') row.append(h('span', 'rt-tag bad', 'Falha crítica'));
      if (d.df && !d.out) row.append(h('span', 'rt-tag ' + (d.ok ? 'ok' : 'bad'), `${d.ok ? 'Passou' : 'Falhou'} (Dif. ${d.df})`));
      card.append(row);
    }
    if (d.out) {
      const [txt, cls] = OUT[d.out] || OUT.miss;
      const line = h('div', 'rt-atk', h('span', 'rt-tag ' + cls, txt), h('span', null, ' em ', h('b', null, d.tgtName)));
      if (d.dmg) {
        const dice = d.dmg.rolls.flatMap((x) => x.r).join(' + ');
        line.append(h('span', { class: 'rt-dmg', title: `Dano: ${dice || 'fixo'}${d.dmg.mult > 1 ? ' (x' + d.dmg.mult + ')' : ''} = ${d.dmg.raw}${d.rd ? ` − RD ${d.rd}` : ''}` }, `${d.final} de dano`, d.dmg.type && h('small', null, ' ' + d.dmg.type), d.rd ? h('small', null, ` (${d.dmg.raw} − RD ${d.rd})`) : null));
      }
      card.append(line);
      if (d.eff) card.append(h('div', 'rt-eff', d.eff));
      const tgt = api.get(d.tgt);
      if (d.final > 0 && !d.ap && tgt && T.canCtl(tgt)) card.append(btn('rt-btn primary sm', 'heart', `Aplicar ${d.final} de dano em ${d.tgtName}`, () => T.applyDamage(r)));
      if (d.ap) card.append(h('div', 'rt-applied', ic('check'), 'Dano aplicado'));
    }
    if (d.cost) card.append(h('div', 'rt-eff', `Gastou ${d.cost} de ${d.costL || (T.sysx ? 'PE' : 'Mana')}`));
    if (!T.sysx && d.cost === 0 && d.df && !d.ok) card.append(h('div', 'rt-eff', 'A magia falhou: não gasta Mana'));
    if (d.text) card.append(h('div', 'rt-card-x', d.text));
    for (const m of d.mods || []) card.append(h('div', 'rt-mod', `${m.l}: ${m.d > 0 ? '+' : '−'}${Math.abs(m.d)}d${d.sides === 20 ? 20 : 6}`));
    for (const n of d.notes || []) card.append(h('div', 'rt-mod', n));
    return card;
  }
  function renderLog(force) {
    if (!M) return;
    const stick = force || M.log.scrollHeight - M.log.scrollTop - M.log.clientHeight < 80;
    const list = [...T.recs('rpgr'), ...S.local].filter((r) => r.d && (!r.to?.length || T.isGm() || r.to.includes(me.id))).sort((a, b) => a.ts - b.ts).slice(-150);
    M.log.replaceChildren(...(list.length ? list.map(logCard) : [h('div', 'rt-empty', 'Nenhuma rolagem ainda. Clique num atributo, perícia ou arma, ou digite 2d6+3 aqui embaixo.')]));
    if (stick) M.log.scrollTop = M.log.scrollHeight;
  }

  // ---- painel de ações (quem age, alvo, ataques, testes, modificadores)
  const stepper = (val, set, title) =>
    h('span', { class: 'rt-step', title }, btn('rt-ib', 'minus', null, () => set(val - 1)), h('input', { type: 'number', value: val, onchange: (e) => set(R.int(e.target.value, val)) }), btn('rt-ib', 'plus', null, () => set(val + 1)));
  T.stepper = stepper;
  T.vital = (label, cls, cur, max, set) => h('div', 'rt-vital ' + cls, h('label', null, label), stepper(cur, set), h('span', 'rt-vmax', '/ ' + max));
  T.condList = () => (T.sysx ? T.sysx.condList() : R.condList(T.D));
  function condPicker(inf) {
    const all = T.condList();
    const box = h('div', 'rt-pop');
    for (const c of all) {
      const on = inf.conds.includes(c.id);
      box.append(h('button', { class: 'rt-chip' + (on ? ' on' : ''), title: c.x.slice(0, 400), onclick: () => { T.setConds(inf, on ? inf.conds.filter((x) => x !== c.id) : [...inf.conds, c.id]); } }, c.n));
    }
    return box;
  }
  T.condPicker = condPicker;
  function renderDock() {
    if (!M) return;
    if (T.sysx) return T.sysx.renderDock(M.dock);
    const infos = T.infos();
    const actor = infos.find((i) => i.id === S.actor);
    const target = infos.find((i) => i.id === S.target);
    const gm = T.isGm();
    const c = actor?.char || (!actor && T.myChar()) || null;
    const col1 = h('div', 'rt-dk actor');
    const col2 = h('div', 'rt-dk acts');
    const col3 = h('div', 'rt-dk mods');
    // quem age
    if (!actor && !c) add(col1, h('div', 'rt-empty', gm ? 'Clique num token para agir com ele.' : T.noCharMsg('Crie o seu personagem na aba Ficha e peça para o Mestre colocar você no mapa.')), !gm && btn('rt-btn primary', 'scroll', 'Abrir a ficha', () => T.go('ficha')));
    else {
      const name = actor?.name || c.d.name || 'Sem nome';
      const can = actor ? T.canCtl(actor.tok) : true;
      const st = actor || { pv: c.d.pv, pvMax: c.d.pvMax, pm: c.d.pm, pmMax: c.d.pmMax, conds: c.d.conds, char: c };
      col1.append(h('div', 'rt-dk-h', h('b', null, name), actor && h('span', 'muted', actor.npc ? `Def ${actor.def}` : `Esq ${actor.esq} · Blq ${actor.blq} · Det ${actor.det} · RD ${actor.rd}`)));
      if (can) {
        col1.append(T.vital('PV', 'pv', st.pv, st.pvMax, (v) => T.setVital(actor || { char: c }, 'pv', v)));
        if (st.pmMax) col1.append(T.vital('PM', 'pm', st.pm, st.pmMax, (v) => T.setVital(actor || { char: c }, 'pm', v)));
        if (!actor && !T.isGuest() && c) col1.append(btn('rt-btn primary sm', 'plus', 'Pôr meu personagem no mapa', () => T.placeChar(c)));
      } else col1.append(h('div', 'muted', 'Você não controla este token.'));
      const condNames = st.conds.map((id) => R.condList(T.D).find((x) => x.id === id)?.n || id);
      const cbtn = h('button', { class: 'rt-chip', onclick: () => { const open = col1.querySelector('.rt-pop'); open ? open.remove() : col1.append(condPicker(actor || { char: c, conds: c.d.conds })); } }, ic('flame'), condNames.length ? condNames.join(', ') : 'Condições');
      if (can) col1.append(cbtn);
      if (combat().on && actor && T.curTok() === actor.id) {
        const u = S.turnUsed.tok === actor.id ? S.turnUsed : { std: false, mov: false, moved: 0 };
        col1.append(h('div', 'rt-turn', h('span', 'rt-tag ok', 'Seu turno'), h('span', 'rt-ae' + (u.std ? ' used' : ''), 'Padrão'), h('span', 'rt-ae' + (u.mov ? ' used' : ''), `Movimento${u.moved ? ' ' + u.moved + ' m' : ''} / ${actor.desl} m`)));
      }
      if (gm && actor && !actor.char) {
        col1.append(h('div', 'rt-row',
          T.visBtn(actor),
          h('select', { class: 'rt-sel', title: 'De que lado luta (conta para o flanco)', onchange: (e) => T.putTok(actor.tok, { side: e.target.value }) }, [['e', 'Inimigo'], ['a', 'Aliado'], ['n', 'Neutro']].map(([v, l]) => h('option', { value: v, selected: actor.side === v }, l))),
          h('select', { class: 'rt-sel', title: 'Tamanho no mapa', onchange: (e) => T.putTok(actor.tok, { sz: R.int(e.target.value, 1) }) }, [1, 2, 3, 4].map((v) => h('option', { value: v, selected: actor.sz === v }, v + 'x' + v))),
          btn('rt-chip', 'image', 'Sprite', () => T.pickImage((id) => T.putTok(api.get(actor.id), { img: id })), 'Trocar o desenho deste token por uma imagem sua'),
          btn('rt-chip danger', 'x', 'Tirar', () => api.put({ k: 'rpgk', id: actor.id, del: true })),
        ));
      } else if (actor && actor.char && can) col1.append(h('div', 'rt-row', btn('rt-chip danger', 'x', 'Tirar do mapa', () => T.unplaceTok(actor.tok), 'Tira o personagem do mapa; dá para pôr de novo')));
    }
    // ações
    const src = actor || (c && { char: c, at: c.d.at, der: R.derive(c.d, T.D), id: '', name: c.d.name, conds: c.d.conds, x: 0, y: 0, npc: false });
    if (src) {
      const can = actor ? T.canCtl(actor.tok) : true;
      if (can) {
        const atkRow = h('div', 'rt-acts-row');
        const weapons = src.char ? src.der.weapons : (src.mon?.atk || []).map((a) => ({ ...a, npcAtk: true }));
        for (const w of weapons) {
          const dmg = src.char ? w.dm : `${w.d}${w.t ? '/' + w.t : ''}`;
          atkRow.append(h('button', { class: 'rt-act atk', title: target ? `Atacar ${target.name}` : 'Sem alvo: só rola o ataque', onclick: () => T.attack(src, w, target) }, ic('swords'), h('span', null, h('b', null, w.n), h('small', null, dmg))));
        }
        if (!weapons.length) atkRow.append(h('span', 'muted', 'Sem ataques.'));
        col2.append(h('div', 'rt-dk-h', h('b', null, 'Atacar'), target ? h('span', 'rt-tgt', ic('target'), target.name, target.npc ? ` · Def ${gm ? target.def : '?'}` : ` · Esq ${target.esq} · Blq ${target.blq}`) : h('span', 'muted', gm ? 'botão direito num token para mirar' : 'clique num inimigo para mirar')), atkRow);
        // atributos e perícias
        const tests = h('div', 'rt-acts-row');
        for (const a of R.AT) tests.append(h('button', { class: 'rt-act attr', style: { '--c': a.c }, title: `Teste de ${a.n}: 2d6 + ${src.at?.[a.id] ?? 0}`, onclick: () => T.testAttr(src, a.id) }, h('b', null, a.s), h('small', null, src.at?.[a.id] ?? '—')));
        if (src.char) {
          const sel = h('select', { class: 'rt-sel grow' }, h('option', { value: '' }, 'Perícia…'), T.D.skills.map((s) => h('option', { value: s.id }, `${s.n} ${R.ptsText(src.char.d.sk[s.id] || 0)}`)));
          sel.onchange = () => {
            if (sel.value) T.testSkill(src.char, sel.value, actor);
            sel.value = '';
          };
          tests.append(sel);
          const abs = src.char.d.ab.map((n) => T.findAbility(n, src.char.d)).filter((a) => a && a.t !== 'Suporte');
          if (abs.length) {
            const asel = h('select', { class: 'rt-sel grow' }, h('option', { value: '' }, 'Usar habilidade…'), abs.map((a, i) => h('option', { value: i }, `${a.n}${a.pm ? ' (' + a.pm + ' PM)' : ''}`)));
            asel.onchange = () => {
              if (asel.value !== '') T.useAbility(src.char, abs[+asel.value], actor);
              asel.value = '';
            };
            tests.append(asel);
          }
        }
        col2.append(h('div', 'rt-dk-h', h('b', null, 'Testes')), tests);
        if (src.mon?.ab?.length) col2.append(h('div', 'rt-mabs', src.mon.ab.map((n) => h('button', { class: 'rt-chip', onclick: () => T.openEntry('mabil', n) }, n))));
      } else col2.append(h('div', 'muted', 'Token de outra pessoa.'));
    }
    // modificadores
    const m = S.mod;
    const seg = h('div', 'rt-seg', [[-1, 'Desvantagem'], [0, 'Normal'], [1, 'Vantagem']].map(([v, l]) => h('button', { class: m.dice === v ? 'on' : '', title: v ? `${v > 0 ? '+' : '−'}1d6 na próxima rolagem` : '', onclick: () => { m.dice = v; renderDock(); } }, l)));
    col3.append(h('div', 'rt-dk-h', h('b', null, 'Próxima rolagem')), seg,
      h('div', 'rt-row', h('label', null, 'Bônus'), stepper(m.flat, (v) => { m.flat = R.clamp(v, -30, 30); renderDock(); }), h('label', null, 'Dif.'), h('input', { class: 'rt-in sm', type: 'number', min: 0, value: m.df, placeholder: '—', onchange: (e) => (m.df = e.target.value) })),
      h('div', 'rt-row',
        h('select', { class: 'rt-sel grow', title: 'Manobras de combate (cap. 1.9)', onchange: (e) => { S.man = e.target.value; if (S.man === 'defesa-total' && actor) { T.setConds(actor, [...new Set([...actor.conds, 'defesa-total'])]); T.note(`${actor.name} assume Defesa Total: +4 de Esquiva até o próximo turno.`, 'sys'); S.man = ''; } renderDock(); } }, h('option', { value: '' }, 'Manobra…'), R.MANEUVERS.map((x) => h('option', { value: x.id, selected: S.man === x.id }, `${x.n} (${x.act})`))),
        h('select', { class: 'rt-sel grow', title: 'Ataque localizado: Esquiva do alvo +4', onchange: (e) => { S.called = e.target.value; renderDock(); } }, R.CALLED.map((x) => h('option', { value: x.id, selected: S.called === x.id }, x.n))),
      ),
    );
    if (S.man) {
      const mv = R.MANEUVERS.find((x) => x.id === S.man);
      add(col3, h('div', 'rt-mod', mv.x), S.man === 'encontrao' && h('div', 'rt-row', h('label', null, 'Metros percorridos'), stepper(S.charge, (v) => { S.charge = R.clamp(v, 3, 60); renderDock(); })));
      if (['apertar', 'derrubar', 'desarmar'].includes(S.man) && src) col3.append(btn('rt-btn primary sm', 'dices', 'Rolar o confronto', () => { const a = (src.at.f || 0) >= (src.at.a || 0) ? 'f' : 'a'; S.man = ''; T.testAttr(src, a, 'Confronto: ' + mv.n); }));
    }
    if (actor && target) {
      const sit = R.situation(actor, target, infos, { melee: R.cellDist(actor, target) <= 1 });
      col3.append(h('div', 'rt-sit', h('b', null, `${R.metersBetween(actor, target).toLocaleString('pt-BR')} m até ${target.name}`), sit.notes.map((n) => h('div', 'rt-mod', n))));
    }
    M.dock.replaceChildren(col1, col2, col3);
  }
  T.renderDock = renderDock;
  T.renderLog = renderLog;
  T.telaTag = () => M; // a aba Mesa montada: o aviso "na tela agora" do Mestre mora nela

  // ficha da mesa antiga (2.9.1/2.9.2): vira um personagem, se a pessoa tinha mexido nela
  function migrateLegacy() {
    if (S.cp !== MAIN || T.sysx || T.myChars().length || !T.canNewChar()) return;
    const o = api.legacy?.();
    if (!o || typeof o !== 'object') return;
    const sk = {};
    for (const [k, v] of Object.entries(o.skills || {})) {
      const id = String(k).replace(/_/g, '-');
      const hit = T.D.skills.find((s) => s.id === id || s.id.endsWith(id) || s.id.includes(id));
      if (hit && v > 0) sk[hit.id] = v;
    }
    const a = o.attrs || {};
    const touched = o.level > 1 || o.xp > 0 || o.notes || [a.forca, a.agilidade, a.inteligencia, a.vontade].some((x) => x !== 3) || Object.values(sk).reduce((s, v) => s + v, 0) !== 7;
    if (!touched) return;
    const d = R.newChar(o.charName || me.name);
    Object.assign(d, { player: me.name, race: o.race || '', cls: o.cls || '', paths: o.path ? [o.path] : [], lv: o.level || 1, xp: o.xp || 0, pv: o.pv, pvMax: o.pvMax, pm: o.pm, pmMax: o.pmMax, at: { f: a.forca, a: a.agilidade, i: a.inteligencia, v: a.vontade }, sk, money: o.money, threat: o.threat, notes: o.notes || '', on: true,
      bon: { esq: o.defBonus?.esquiva || 0, blq: (o.defBonus?.bloqueio || 0) + (o.defBonus?.armadura || 0), det: o.defBonus?.determinacao || 0, rd: o.rd?.fisico || 0 }, inv: (o.weapons || []).map((w) => ({ n: w.name, q: 1, eq: 1 })) });
    api.put({ k: 'rpgc', id: 'rpgc:' + R.rid(12), cp: S.cp, uid: me.id, d: R.cleanChar(d) });
    api.toast('Sua ficha da mesa antiga virou o personagem ' + d.name);
  }

  // ------------------------------------------------------------ ligações com o app
  installPanels(T);
  installExtras(T);
  installTela(T);
  installSom(T);
  installAluc(T);
  installRelogio(T);
  installMissoes(T);
  const opHooks = installOp(T);
  const op2Hooks = installOp2(T);
  const assimHooks = installAssim(T);
  installTenebra(T);
  const ctl = {
    T,
    // mudou quem está na call ou na mesa: o painel do som mostra na hora
    onVoz() {
      if (S.gmPanel === 'voz' && !S.env && M && S.tab === 'mesa' && !S.lobby && !/^(INPUT|SELECT)$/.test((M.fogPanel.contains(document.activeElement) && document.activeElement.tagName) || '')) renderFogPanel();
    },
    onOuviu: (list) => T.isGm() && !T.viewAsPlayer() && markHeard(list),
    onRecs(kinds) {
      T.fogDirty();
      T.sysx?.onRecs?.(kinds); // o sistema reage ao que chegou (o Mestre abre pistas que alguém desvendou)
      if (kinds.has('rpgm') || kinds.has('rpgx')) T.gmDirty();
      T.tenebraRecs(kinds);
      if (kinds.has('rpgs')) (T.syncTela(), T.syncAluc(), T.syncAnuncio(), T.syncTrilha());
      if (kinds.has('rpgk') || kinds.has('rpgs') || kinds.has('rpgn')) trackMemory(); // vale em qualquer aba: o Mestre guarda o que os personagens já viram
      if (kinds.has('rpgm') || kinds.has('rpgx')) {
        if (S.cp && !S.lobby) {
          const cp = T.cp();
          if (!cp || !T.canSeeCp(cp)) {
            api.toast(cp ? 'O Mestre tirou você desta campanha' : 'Esta campanha foi apagada');
            return T.openLobby();
          }
          if (!T.isGm() && !T.cpOpen(cp)) {
            api.toast('O Mestre fechou a campanha para organizar a mesa');
            return T.openLobby();
          }
          const sig = cpSig(cp);
          if (sig !== S.cpSig) {
            // o Mestre mudou o acesso, a trava das fichas ou quem mestra: a tela se ajusta na hora
            if (!T.isGm() && T.access(cp) === 1 && T.access(cp) !== +S.cpSig.split('|')[0]) api.toast('O Mestre liberou só as fichas por enquanto');
            S.cpSig = sig;
            renderTop();
            return T.sheetsOnly(cp) && S.tab !== 'ficha' && !T.sys?.app ? T.go('ficha') : renderTab();
          }
          renderTop();
        } else autoEnter();
      }
      if (S.lobby) return ['rpgt', 'rpgm', 'rpgx', 'rpgc', 'rpgn', 'rpgd', 'rpgk', 'rpgs'].some((k) => kinds.has(k)) && T.renderLobby(body);
      if (kinds.has('rpgr')) collectInits();
      // homebrew do grupo mudou (Mestre editou, criou ou importou): as abas que mostram listas se refazem
      if (kinds.has('rpgx') && ['homebrew', 'mestre', 'livro', 'grimorio'].includes(S.tab) && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) renderTab();
      if (kinds.has('rpgc') || kinds.has('grp') || kinds.has('rpgh') || kinds.has('rpgd')) renderTop(); // rpgh: selo de pendências na aba Mestre; rpgd: aba Investigação
      if (S.tab === 'mesa' && M) {
        if (kinds.has('rpgs') || kinds.has('rpgn')) {
          syncMap();
          renderScene();
          T.syncFala(M.fala);
          T.syncRelogio(M.rel);
          // quem está escrevendo no painel do relógio não perde o campo
          if (!(S.gmPanel === 'rel' && M.fogPanel.contains(document.activeElement) && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName))) renderFogPanel();
          renderInit();
          renderReq();
        }
        if (kinds.has('rpgs') || kinds.has('rpgn') || kinds.has('rpgk')) (drawFog(), drawMist(), drawBlk(), drawDark());
        if (kinds.has('rpgk') || kinds.has('rpgc') || kinds.has('rpgs') || kinds.has('rpgn')) {
          syncTokens();
          renderInit();
          renderDock();
          if (S.quick) showQuick(S.quick, true, true);
          renderPanes();
        }
        if (kinds.has('rpgr')) {
          renderLog();
          renderReq();
          renderInit();
          // a fila do "Pedir teste" (quem já rolou e quem falta) acompanha as rolagens
          if (S.gmPanel === 'req' && !S.env && !M.fogPanel.contains(document.activeElement)) renderFogPanel();
        }
        return;
      }
      if (['invest', 'desafio', 'compendio'].includes(S.tab) && kinds.has('rpgr') && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) return renderTab();
      if (S.selfPut) return T.refreshComputed?.();
      const a = document.activeElement;
      if (root.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) S.dirty = true;
      else if (['rpgc', 'rpgk', 'rpgs', 'rpgn', 'rpgd', 'rpgh'].some((k) => kinds.has(k))) renderTab();
    },
    onNet(d, uid) {
      if (d?.t === 'trilha') T.onTrilha(d, uid);
      else if (d?.t === 'tnbcam') T.tenebraCam(d, uid);
      else if (d?.t === 'ping' && Number.isFinite(d.x) && Number.isFinite(d.y)) showPing(d.x, d.y, String(d.c || '#fff').slice(0, 9));
      else if (d?.t === 'aluc') {
        if (d.cp === S.cp && !S.lobby && typeof d.id === 'string') T.onAluc(d.id, uid);
      } else if (d?.t === 'porta') {
        // o jogador mexeu numa porta: confere se o personagem dele está ao lado e se não está trancada
        const id = String(d.sc || 'main');
        if (T.isGm() && d.cp === S.cp && !S.lobby && scOk(id) && (d.st === 0 || d.st === 1) && !portaOculta(id) && T.portaEm(d.x, d.y, id) && T.portaEm(d.x, d.y, id)[2] !== 2 && pertoDaPorta(uid, d.x, d.y, id)) T.setPorta(d.x, d.y, d.st, id);
      } else if (d?.t === 'endturn' && T.isGm() && d.tok === T.curTok() && api.get(d.tok)?.uid === uid) T.nextTurn();
      else if (d?.t === 'handout' && T.isGmUid(uid) && typeof d.id === 'string') T.showHandout?.(d.id, true); // o Mestre mostrou um handout para a mesa
      else if (d?.t === 'goto' && d.tab === 'mesa' && typeof d.sc === 'string' && T.isGmUid(uid) && !T.isGm() && S.cp && !S.lobby) T.lookScene(d.sc);
      else if (d?.t === 'goto' && d.fim === 'invest' && T.isGmUid(uid) && !T.isGm() && S.cp && !S.lobby) { if (S.tab === 'invest') { api.toast('O Mestre encerrou a investigação'); T.go('mesa'); } }
      else if (d?.t === 'goto' && d.tab === 'invest' && T.isGmUid(uid) && !T.isGm() && S.cp && !S.lobby && T.sys?.tabs?.includes('invest')) { api.toast('O Mestre abriu a cena de investigação'); if (typeof d.bd === 'string' && /^[a-z0-9]{1,12}$/.test(d.bd)) S.invBd = d.bd;
        S.invModo = d.pt === 1 ? 'pts' : '';
        // o Mestre também manda a região e o zoom que ele está vendo (cx, cy, w, h no "mundo" do quadro)
        const v = d.v, ok = (n, lo, hi) => Number.isFinite(n) && n >= lo && n <= hi;
        S.invFocus = v && ok(v.cx, -500, 4000) && ok(v.cy, -500, 9000) && ok(v.w, 60, 30000) && ok(v.h, 60, 30000) ? { bd: S.invBd || 'main', cx: v.cx, cy: v.cy, w: v.w, h: v.h } : null;
        T.go('invest'); }
      else if (d?.t === 'goto' && d.tab === 'desafio' && T.isGmUid(uid) && !T.isGm() && S.cp && !S.lobby && T.sys?.tabs?.includes('desafio')) { api.toast(T.sys.id === 'assim' ? 'O Mestre abriu um conflito' : 'O Mestre abriu um desafio'); T.go('desafio'); }
      else if (d?.t === 'goto' && d.tab === 'compendio' && T.isGmUid(uid) && !T.isGm() && S.cp && !S.lobby && T.sys?.tabs?.includes('compendio')) { api.toast('O Mestre abriu o Compêndio'); T.go('compendio'); }
    },
    // botão voltar do Android: true se havia algo para fechar
    back: () => T.closeTela() || !!T.invFull?.(false),
    destroy() {
      T.dropTenebra();
      T.invFull?.(false);
      T.dropTela();
      T.dropTrilha();
      T.dropAluc();
      clearTimeout(memTimer);
      clearInterval(presTimer);
      // o Mestre saiu da mesa: a campanha em que estava volta a ficar fechada
      if (T.isGm() && S.cp) {
        const c = T.cp();
        const others = c ? T.gmUids(c).filter((u) => u !== me.id && api.online(u)) : []; // se outro Mestre continua lá, a campanha segue aberta
        if (!others.length) (T.clearTela(), T.clearAluc(), T.clearTrilha()); // nada fica preso na tela dos jogadores até a próxima sessão
        if (c && T.cpOpen(c) && !c.synthetic && !others.length) T.setOpen(c, false);
      }
      root.classList.remove('rt');
      root.replaceChildren();
      M = null;
    },
  };
  const presSig = () => T.campaigns().map((c) => (T.gmOnline(c) ? 1 : 0)).join('');
  let gmSeen = presSig();
  const presTimer = setInterval(() => {
    const now = presSig();
    if (now === gmSeen) return;
    gmSeen = now;
    if (S.lobby) T.renderLobby(body);
  }, 2500);
  root.addEventListener('focusout', () => setTimeout(() => S.dirty && !root.contains(document.activeElement) && renderTab(), 50));
  renderTop();
  renderTab();
  autoEnter();
  return ctl;
}

window.RpgzitosRpg = { mount, rules: R };
