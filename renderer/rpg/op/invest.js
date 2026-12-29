// Cena de investigação: quadros de pistas. O Mestre cria cartões de pista e escolhe o que cada um faz:
// "oculta" (só ele vê), "trancada" (os jogadores veem um cartão fechado e precisam passar num teste) ou "revelada".
// Cada cartão pode ter campos extras do tipo, uma camada extra que só abre com um teste, fios com rótulo e cor,
// um grupo (faixa com nome que se move junto) e fica num dos quadros da cena.
// Cada pista é uma entrada do Diário (tipo "pista"), então o que foi revelado fica guardado lá. Quando um jogador
// passa no teste de uma pista trancada, o app do Mestre revela a pista sozinho (e conta no registro da mesa).
import * as O from './rules.js';
import { cleanClue } from '../backup.js';
import { semMarcas } from '../marcas.js';
import { installPontos, PONTO } from './pontos.js';

const CATS = ['Pessoa', 'Local', 'Objeto', 'Documento', 'Testemunho', 'Símbolo'];
// campos extras de cada tipo: [chave guardada, rótulo mostrado]
const FIELDS = {
  Pessoa: [['rel', 'Relação com o caso'], ['onde', 'Onde achar']],
  Local: [['onde', 'Como chegar'], ['ha', 'O que há lá']],
  Objeto: [['quem', 'Quem tinha'], ['onde', 'Onde foi achado'], ['uso', 'Para que serve']],
  Documento: [['trecho', 'Trecho que chama atenção']],
  Testemunho: [['quem', 'Quem falou'], ['conf', 'Quão confiável é']],
  Símbolo: [['liga', 'Ligado a'], ['sig', 'O que significa']],
};
const LINE_COLORS = [['#b5121b', 'Vermelho'], ['#c99a12', 'Dourado'], ['#2f6f8f', 'Azul'], ['#2f8f4f', 'Verde']];
const SK_PICK = ['investigacao', 'percepcao', 'ocultismo', 'tecnologia', 'ciencias', 'atualidades', 'medicina', 'intuicao', 'diplomacia', 'religiao', 'tatica', 'profissao', 'sobrevivencia'];
const clean = (cl) => ({ ...cleanClue(cl), once: !!cl?.once, lt: Number.isFinite(+cl?.lt) ? +cl.lt : 0 });
const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
// notas soltas do Mestre (post-it): são pistas com o tipo "Nota", sem teste, e a cor fica em cl.f.cor
const NOTE = 'Nota';
const NOTE_COLORS = [['amarelo', '#f6e27a'], ['rosa', '#f3a6b8'], ['azul', '#9fd0ec'], ['verde', '#b5e08f']];
const noteColor = (cl) => (NOTE_COLORS.find(([k]) => k === cl.f?.cor) || NOTE_COLORS[0])[1];

export function installInvest(T, hooks, V, U) {
  const { h, api, S, ic, btn, me, fill } = T;
  const gm = () => T.isGm();
  const fld = (label, node, cls = '') => h('label', 'op-fld ' + cls, h('span', null, label), node);
  const seg = (items, cur, on) => h('div', 'op-seg', items.map(([id, l]) => h('button', { type: 'button', class: 'op-segb' + (cur === id ? ' on' : ''), onclick: () => on(id) }, l)));

  const sceneOf = () => T.state().inv || { title: '', intro: '' };
  const boardsOf = () => [{ id: 'main', name: 'Principal', hid: !!sceneOf().mainHid, bg: sceneOf().mainBg || '' }, ...(sceneOf().boards || []).filter((b) => b.id !== 'main' && b.id && b.name)];
  const bdHidden = (id) => !!boardsOf().find((b) => b.id === id)?.hid;
  const bgOf = (id) => {
    const v = boardsOf().find((b) => b.id === id)?.bg;
    return typeof v === 'string' && /^[\w:.-]{1,100}$/.test(v) ? v : '';
  };
  const all = () => T.recs('rpgd').filter((e) => !e.del && e.t === 'pista' && T.cpOf(e) === S.cp).sort((a, b) => (a.ts || 0) - (b.ts || 0));
  const st = (e) => clean(e.cl).st;
  const bdOf = (e) => clean(e.cl).bd || 'main';
  // o que cada pessoa vê: o Mestre tudo; os jogadores só o que está trancado ou revelado para eles
  // (um quadro escondido pelo Mestre some inteiro da tela dos jogadores)
  const seen = (e) => gm() || (!bdHidden(bdOf(e)) && (st(e) === 'lock' || (st(e) === 'rev' && e.rev && (!e.to?.length || e.to.includes(me.id)))));
  const visible = () => all().filter(seen);
  // a aba aparece para todos assim que o Mestre monta uma investigação num quadro aberto (mesmo que as pistas ainda estejam escondidas)
  hooks.investVisible = () => gm() || (!!(sceneOf().title || sceneOf().intro) && boardsOf().some((b) => !b.hid)) || all().some((e) => !bdHidden(bdOf(e)));
  // "novo": o que o jogador ainda não abriu. Guardado neste aparelho, por campanha. Na primeira vez que a pessoa abre o quadro,
  // tudo o que já estava nele conta como visto (senão um jogador que chega no meio da campanha veria tudo como novo)
  const seenKey = () => `rpgz.invseen.${S.cp}.${me.id}`;
  let seenCache = null, seenFor = '';
  function seenSet(init = false) {
    const k = seenKey();
    if (seenCache && seenFor === k) return seenCache;
    let arr = null;
    try { arr = JSON.parse(localStorage.getItem(k) || 'null'); } catch { arr = null; }
    if (!Array.isArray(arr)) {
      if (!init) return null;
      arr = visible().map((e) => e.id);
      try { localStorage.setItem(k, JSON.stringify(arr.slice(-400))); } catch { /* sem armazenamento */ }
    }
    seenFor = k;
    return (seenCache = new Set(arr.filter((x) => typeof x === 'string')));
  }
  const isNew = (e) => !gm() && !!seenSet() && !seenSet().has(e.id);
  function markSeen(e) {
    const set = seenSet(true);
    if (!set || set.has(e.id)) return;
    set.add(e.id);
    try { localStorage.setItem(seenKey(), JSON.stringify([...set].slice(-400))); } catch { /* sem armazenamento */ }
  }
  hooks.investBadge = () => (gm() ? P.total() : visible().filter((e) => (st(e) === 'lock' && !mine(e).length) || isNew(e)).length);
  // testes da pista (a camada extra tem as tentativas dela, marcadas à parte)
  const attempts = (e) => T.recs('rpgr').filter((r) => r.d?.clue === e.id && !r.d.layer && (r.ts || 0) > (clean(e.cl).lt || 0));
  const mine = (e) => attempts(e).filter((r) => r.uid === me.id);
  const layerAtt = (e) => T.recs('rpgr').filter((r) => r.d?.clue === e.id && r.d.layer);
  const layerOpen = (e) => layerAtt(e).some((r) => r.d.ok);

  // ---------------------------------------------------------- anotações e ligações de cada jogador
  // Um registro por jogador e campanha (rpgd tipo "pn"): notas por pista e fios próprios. Só o dono escreve.
  // Na tela dos outros jogadores não aparece; o Mestre vê se quiser (botão "Anotações dos jogadores").
  const pnId = (uid) => `rpgd:pn-${S.cp.replace(/[^a-z0-9]/gi, '').slice(-16)}-${String(uid).replace(/[^a-z0-9]/gi, '').slice(0, 24)}`;
  const pnRecs = () => T.recs('rpgd').filter((r) => !r.del && r.t === 'pn' && r.uid && r.id === pnId(r.uid));
  const pnData = (r) => {
    const d = r?.d || {};
    const n = d.n && typeof d.n === 'object' ? Object.fromEntries(Object.entries(d.n).filter(([k, v]) => /^rpgd:/.test(k) && typeof v === 'string' && v.trim()).slice(0, 80).map(([k, v]) => [k, v.slice(0, 500)])) : {};
    const lk = (Array.isArray(d.lk) ? d.lk : []).filter((x) => Array.isArray(x) && /^rpgd:/.test(x[0]) && /^rpgd:/.test(x[1]) && x[0] !== x[1]).slice(0, 60).map(([a, b, l, c]) => [a, b, String(l || '').slice(0, 20), LINE_COLORS.some(([k]) => k === c) ? c : '']);
    return { n, lk };
  };
  const myPn = () => pnData(pnRecs().find((r) => r.uid === me.id));
  function savePn(d) {
    const rec = { k: 'rpgd', id: pnId(me.id), cp: S.cp, t: 'pn', uid: me.id, d: pnData({ d }), ts: Date.now() };
    if (JSON.stringify(rec).length > 11000) return api.toast('Suas anotações deste caso estão grandes demais: encurte ou apague algumas'), false;
    api.put(rec);
    return true;
  }
  // de quem são as anotações que aparecem: o jogador vê as próprias; o Mestre as de quem escolher (ou de ninguém)
  const peekUids = () => {
    if (!gm()) return [me.id];
    const p = S.invPeek || '';
    return p === '*' ? pnRecs().map((r) => r.uid) : p ? [p] : [];
  };
  const shownPn = () => {
    const want = new Set(peekUids());
    return pnRecs().filter((r) => want.has(r.uid)).map((r) => ({ uid: r.uid, ...pnData(r) }));
  };
  const userColor = (uid) => api.user?.(uid)?.color || '#2f6f8f';
  function noteBox(e) {
    const d = myPn();
    const v = { text: d.n[e.id] || '' };
    const box = h('div', 'op-hbform');
    const m = T.modal('Sua anotação', box);
    fill(box, h('div', 'op-hbscroll',
      h('p', 'muted', `Sobre "${st(e) === 'lock' && !gm() ? 'Pista trancada' : e.title}". Só você vê (e o Mestre, se ele quiser olhar).`),
      T.comMarcas(h('textarea', { class: 'rt-in', rows: 5, maxLength: 500, placeholder: 'O que você acha, suspeitas, perguntas…', oninput: (ev) => (v.text = ev.target.value) }, v.text)),
      h('div', 'op-hbfoot',
        d.n[e.id] && btn('rt-btn ghost danger', 'trash-2', 'Apagar', () => { delete d.n[e.id]; if (savePn(d)) m.close(); }),
        h('span', 'grow'), btn('rt-btn ghost', 'x', 'Cancelar', () => m.close()),
        btn('rt-btn primary', 'check', 'Salvar', () => { const t = v.text.trim(); if (t) d.n[e.id] = t; else delete d.n[e.id]; if (savePn(d)) m.close(); }))));
    box.querySelector('textarea')?.focus();
  }
  const titleFor = (e) => (st(e) === 'lock' && !gm() ? 'Pista trancada' : e?.title || 'Pista');
  function linkBox(a, b) {
    S.invLink = '';
    const d = myPn();
    const i = d.lk.findIndex(([x, y]) => (x === a.id && y === b.id) || (x === b.id && y === a.id));
    const cur = i >= 0 ? d.lk[i] : null;
    const v = { l: cur?.[2] || '', c: cur?.[3] || '' };
    const box = h('div', 'op-hbform');
    const m = T.modal(cur ? 'Sua ligação' : 'Ligar pistas', box);
    const draw = () => fill(box, h('div', 'op-hbscroll',
      h('p', null, h('b', null, titleFor(a)), ' ↔ ', h('b', null, titleFor(b))),
      h('label', 'op-fld', h('span', null, 'Rótulo (opcional)'), h('input', { class: 'rt-in', maxLength: 20, value: v.l, placeholder: 'ex.: mesmo símbolo', oninput: (ev) => (v.l = ev.target.value) })),
      h('div', 'op-chips', LINE_COLORS.map(([c, n]) => h('button', { type: 'button', class: 'op-chip' + (v.c === c ? ' on' : ''), title: n, onclick: () => { v.c = v.c === c ? '' : c; draw(); } }, h('i', { class: 'op-swatch', style: { background: c } })))),
      h('small', 'muted', 'Seu fio aparece tracejado e só para você (e para o Mestre, se ele quiser olhar).'),
      h('div', 'op-hbfoot',
        cur && btn('rt-btn ghost danger', 'trash-2', 'Desfazer ligação', () => { d.lk.splice(i, 1); if (savePn(d)) { m.close(); T.renderTab(); } }),
        h('span', 'grow'), btn('rt-btn ghost', 'x', 'Cancelar', () => { m.close(); T.renderTab(); }),
        btn('rt-btn primary', 'check', cur ? 'Salvar' : 'Ligar', () => {
          const row = [a.id, b.id, v.l.trim(), v.c];
          if (cur) d.lk[i] = row; else d.lk.push(row);
          if (d.lk.length > 60) return api.toast('Você já tem 60 ligações neste caso');
          if (savePn(d)) { m.close(); T.renderTab(); }
        }))));
    draw();
  }

  // ---------------------------------------------------------- quadros da cena
  const curBd = () => (boardsOf().some((b) => b.id === S.invBd) ? S.invBd : 'main');
  const saveBoards = (boards) => { T.putState({ inv: { ...sceneOf(), boards } }); T.renderTab(); };
  const setBg = (bd, id) => {
    if (bd === 'main') { T.putState({ inv: { ...sceneOf(), mainBg: id } }); T.renderTab(); } else saveBoards((sceneOf().boards || []).map((b) => (b.id === bd ? { ...b, bg: id } : b)));
  };

  // ---------------------------------------------------------- o roteiro da missão abre os quadros pelo nome
  const gpOf = (id) => boardsOf().find((b) => b.id === id)?.name || '';
  const byGp = (gp) => boardsOf().find((b) => b.name === gp);
  const setHid = (id, hid, more = {}) => {
    const s = { ...sceneOf(), ...more };
    T.putState({ inv: id === 'main' ? { ...s, mainHid: hid } : { ...s, boards: (s.boards || []).map((b) => (b.id === id ? { ...b, hid } : b)) } });
  };
  hooks.investGrupos = () => boardsOf().map((b) => b.name);
  hooks.investModos = [['', 'Quadro de pistas'], ['pts', PONTO + ' (perícias e dificuldades)']];
  hooks.investAberta = (gp) => { const b = byGp(gp); return !!b && !b.hid; };
  hooks.abrirInvest = ({ gp, title = '', md = '' }) => {
    if (!gm()) return;
    const b = byGp(gp);
    if (!b) return api.toast(`O quadro "${gp}" não existe mais. Escolha outro em Editar a missão`);
    S.invBd = b.id;
    S.invModo = md === 'pts' ? 'pts' : '';
    // o nome da cena acompanha o quadro aberto, menos quando o Mestre escreveu um nome próprio
    const now = sceneOf().title || '', auto = new Set([...boardsOf().map((x) => x.name), ...T.recs('rpgd').filter((r) => !r.del && r.t === 'rot').flatMap((r) => (r.bl || []).filter((x) => x.t === 'inv' && x.h).map((x) => x.h.slice(0, 60)))]);
    const nome = String(title || gp).slice(0, 60), troca = nome !== now && (!now || auto.has(now));
    if (b.hid || troca) setHid(b.id, false, troca ? { title: nome } : {});
    api.send({ t: 'goto', tab: 'invest', bd: b.id, ...(md === 'pts' ? { pt: 1 } : {}) });
    T.go('invest');
  };
  hooks.fecharInvest = (gp) => {
    const b = byGp(gp);
    if (!b) return;
    setHid(b.id, true);
    api.send({ t: 'goto', fim: 'invest' });
    api.toast('O quadro fechou para os jogadores');
  };
  // só para o Mestre: um quadro novo nasce escondido
  hooks.prepararInvest = (gp, md = '') => {
    let b = byGp(gp);
    if (!b) {
      if ((sceneOf().boards || []).length >= 12) return api.toast('Já existem 12 quadros. Apague um ou use outro');
      b = { id: Math.random().toString(36).slice(2, 8), name: gp.slice(0, 40), hid: true };
      T.putState({ inv: { ...sceneOf(), boards: [...(sceneOf().boards || []), b] } });
    }
    S.invBd = b.id;
    S.invModo = md === 'pts' ? 'pts' : '';
    T.go('invest');
  };

  // ---------------------------------------------------------- salvar, revelar, trancar
  const put = (e, patch, clPatch = {}) => {
    const cl = clean({ ...e.cl, ...clPatch });
    api.put({ ...e, ...patch, cl, rev: cl.st === 'rev', to: cl.st === 'rev' ? [] : e.to || [] });
  };
  function reveal(e, who = '') {
    if (st(e) === 'rev') return;
    put(e, {}, { st: 'rev' });
    T.note(who ? `${who} encontrou uma pista: ${e.title}` : `O Mestre revelou uma pista: ${e.title}`, 'sys');
    api.send({ t: 'handout', id: e.id }); // os jogadores recebem a pista na tela
  }
  // o app do Mestre abre as pistas trancadas cujo teste alguém passou depois que ela foi trancada
  function autoReveal() {
    if (!gm()) return;
    for (const e of all()) {
      if (st(e) !== 'lock') continue;
      const win = attempts(e).filter((r) => r.d.ok).sort((a, b) => a.ts - b.ts)[0];
      if (win) reveal(e, win.d.who || T.userName(win.uid));
    }
  }
  hooks.onRecs = (kinds) => {
    if (gm() && (kinds.has('rpgr') || kinds.has('rpgd'))) autoReveal();
  };

  // ---------------------------------------------------------- investigar (jogador)
  // layer: true = a camada extra da pista (teste próprio; abre para todos quando alguém passa)
  function investigate(e, layer = false) {
    const cl = clean(e.cl);
    const spec = layer ? cl.layer : null;
    if (layer && !spec) return;
    const c = T.myChar();
    if (!c) return api.toast('Crie ou escolha o seu agente na aba Ficha');
    if (!layer && cl.once && mine(e).length) return api.toast('Cada agente só tem uma tentativa nesta pista');
    const inf = T.infos().find((i) => i.char?.id === c.id) || null;
    const sk = O.derive(c.d).sk[layer ? spec.sk : cl.sk];
    if (!sk) return api.toast('O Mestre não escolheu a perícia desta pista');
    if (!sk.can) return api.toast(`${sk.n} só pode ser usada por quem é treinado`);
    const parts = [];
    if (sk.grau) parts.push({ l: O.GRAUS[sk.grau], v: O.grauBonus(sk.grau) });
    if (sk.pen) parts.push({ l: 'Carga', v: -sk.pen });
    const df = layer ? spec.df : cl.df;
    const d = hooks.roll20({ label: `${layer ? 'Aprofundar' : 'Investigar'} · ${sk.n}`, sub: (p) => `${O.AT_BY[sk.at].s} ${p.dice.length}d20${p.worst ? ' (pior)' : ''}`, n: sk.dice, parts, df: df || undefined, tok: inf });
    d.clue = e.id;
    if (layer) d.layer = 1;
    else if (cl.hide) d.hdt = 1;
    T.log(d, false);
    T.renderDock?.();
    if (d.ok === false) api.toast('Não deu desta vez');
  }

  // pontos de investigação: cartões do quadro com perícias, dificuldades e o que se descobre (pontos.js)
  const P = installPontos(T, hooks, { clean, st, bdOf, visible, curBd: () => curBd(), boardsOf, bdHidden, put });

  // ---------------------------------------------------------- editor da pista (Mestre)
  function edit(e) {
    const cl0 = clean(e?.cl);
    if (cl0.pi) return P.edit(e);
    const v = {
      title: e?.title || '', text: e?.text || '', img: e?.img || '', cat: cl0.cat, st: cl0.st, sk: cl0.sk || 'investigacao', df: cl0.df || 12,
      hide: cl0.hide, once: cl0.once, lk: new Set(cl0.lk), lkx: { ...cl0.lkx }, bd: cl0.bd || curBd(), gp: cl0.gp, f: { ...cl0.f },
      lay: { on: !!cl0.layer, text: cl0.layer?.text || '', sk: cl0.layer?.sk || 'investigacao', df: cl0.layer?.df || 12 },
    };
    const others = all().filter((x) => x.id !== e?.id);
    const box = h('div', 'op-hbform op-clform');
    const m = T.modal(e ? 'Editar pista' : 'Nova pista', box, { wide: true });
    m.el.classList.add('op-hbov');
    const draw = () => fill(box,
      h('div', 'op-hbscroll',
        h('div', 'op-row2', fld('Título', h('input', { class: 'rt-in', value: v.title, maxLength: 80, placeholder: 'Ex.: Chave encontrada no cofre', oninput: (ev) => (v.title = ev.target.value) }), 'grow'),
          h('div', 'op-fld', h('span', null, 'Tipo'), h('div', 'op-chips', CATS.map((c) => h('button', { type: 'button', class: 'op-chip' + (v.cat === c ? ' on' : ''), onclick: () => { v.cat = v.cat === c ? '' : c; draw(); } }, c))))),
        (FIELDS[v.cat] || []).length ? h('div', 'op-grid2', FIELDS[v.cat].map(([k, l]) => fld(l, h('input', { class: 'rt-in', maxLength: 300, value: v.f[k] || '', oninput: (ev) => (v.f[k] = ev.target.value) })))) : null,
        fld('O que os agentes descobrem', T.comMarcas(h('textarea', { class: 'rt-in', rows: 5, maxLength: 3000, placeholder: 'O texto que aparece quando a pista é revelada', oninput: (ev) => (v.text = ev.target.value) }, v.text))),
        h('div', 'op-symrow',
          h('div', 'op-symprev wide', v.img ? V.fileImg(v.img, e?.uid || me.id, 'op-clue-img', '') : h('span', 'op-symnone', 'sem imagem')),
          h('div', 'op-symact', btn('rt-btn ghost sm', 'image', v.img ? 'Trocar imagem' : 'Anexar imagem', () => T.pickImage((id) => { v.img = id; draw(); }, 4), 'Foto, mapa ou documento da pista'), v.img && btn('rt-chip', 'x', 'Tirar', () => { v.img = ''; draw(); }))),
        h('div', 'op-grid2',
          fld('Quadro', h('select', { class: 'rt-sel', onchange: (ev) => (v.bd = ev.target.value) }, boardsOf().map((b) => h('option', { value: b.id, selected: v.bd === b.id }, b.name)))),
          fld('Grupo (opcional)', h('input', { class: 'rt-in', maxLength: 30, value: v.gp, placeholder: 'Ex.: Suspeitos', oninput: (ev) => (v.gp = ev.target.value) }))),
        h('div', 'op-fld', h('span', null, 'Estado da pista'),
          seg([['hid', 'Oculta'], ['lock', 'Trancada (pede um teste)'], ['rev', 'Revelada']], v.st, (id) => { v.st = id; draw(); }),
          h('small', 'muted', v.st === 'hid' ? 'Só você vê. Jogadores não sabem que ela existe.' : v.st === 'lock' ? 'Os jogadores veem um cartão fechado e rolam o teste. Quem passar abre a pista para todos.' : 'Todos veem o cartão e o texto, e ele fica no Diário.')),
        v.st === 'lock' && h('div', 'op-grid3',
          fld('Perícia do teste', h('select', { class: 'rt-sel', onchange: (ev) => (v.sk = ev.target.value) }, SK_PICK.map((id) => h('option', { value: id, selected: v.sk === id }, O.SK_BY[id].n)))),
          fld('DT', h('input', { class: 'rt-in', type: 'number', min: 1, max: 99, value: v.df, oninput: (ev) => (v.df = O.clamp(+ev.target.value || 12, 1, 99)) })),
          h('div', 'op-fld',
            h('label', 'rt-check', h('input', { type: 'checkbox', checked: v.hide, onchange: (ev) => (v.hide = ev.target.checked) }), 'Esconder a DT'),
            h('label', 'rt-check', h('input', { type: 'checkbox', checked: v.once, onchange: (ev) => (v.once = ev.target.checked) }), 'Uma tentativa por agente'))),
        v.st === 'rev' && h('div', 'op-fld',
          h('label', 'rt-check', h('input', { type: 'checkbox', checked: v.lay.on, onchange: (ev) => { v.lay.on = ev.target.checked; draw(); } }), 'Tem uma camada extra (um teste abre a parte de baixo)'),
          v.lay.on && fld('O que o teste revela', T.comMarcas(h('textarea', { class: 'rt-in', rows: 4, maxLength: 2000, placeholder: 'A parte que só abre quando alguém passa no teste', oninput: (ev) => (v.lay.text = ev.target.value) }, v.lay.text))),
          v.lay.on && h('div', 'op-grid3',
            fld('Perícia do teste', h('select', { class: 'rt-sel', onchange: (ev) => (v.lay.sk = ev.target.value) }, SK_PICK.map((id) => h('option', { value: id, selected: v.lay.sk === id }, O.SK_BY[id].n)))),
            fld('DT', h('input', { class: 'rt-in', type: 'number', min: 1, max: 99, value: v.lay.df, oninput: (ev) => (v.lay.df = O.clamp(+ev.target.value || 12, 1, 99)) })))),
        others.length ? h('div', 'op-fld', h('span', null, 'Ligada a (fio vermelho no quadro)'),
          h('div', 'op-chips', others.map((x) => h('button', { type: 'button', class: 'op-chip' + (v.lk.has(x.id) ? ' on' : ''), onclick: () => { if (v.lk.has(x.id)) { v.lk.delete(x.id); delete v.lkx[x.id]; } else if (v.lk.size < 8) v.lk.add(x.id); draw(); } }, x.title)))) : null,
        v.lk.size ? h('div', 'op-fld', h('span', null, 'Fios: rótulo, cor, espessura e seta (opcional)'),
          [...v.lk].map((id) => {
            const o = all().find((x) => x.id === id);
            const lx = v.lkx[id] || {};
            return h('div', 'op-linkrow',
              h('b', null, o?.title || 'Pista'),
              h('input', { class: 'rt-in', maxLength: 20, placeholder: 'rótulo, ex.: suspeita', value: lx.l || '', oninput: (ev) => (v.lkx[id] = { ...(v.lkx[id] || {}), l: ev.target.value }) }),
              h('div', 'op-chips', LINE_COLORS.map(([c, n]) => h('button', { type: 'button', class: 'op-chip' + (lx.c === c ? ' on' : ''), title: n, onclick: () => { v.lkx[id] = { ...(v.lkx[id] || {}), c: lx.c === c ? '' : c }; draw(); } }, h('i', { class: 'op-swatch', style: { background: c } })))),
              h('div', 'op-chips', [[1, 'Fino'], [0, 'Normal'], [3, 'Grosso']].map(([w, n]) => h('button', { type: 'button', class: 'op-chip' + ((lx.w || 0) === w ? ' on' : ''), title: 'Espessura do fio', onclick: () => { v.lkx[id] = { ...(v.lkx[id] || {}), w }; draw(); } }, n)),
                h('button', { type: 'button', class: 'op-chip' + (lx.a ? ' on' : ''), title: 'Põe uma seta no fio, apontando para a pista ligada', onclick: () => { v.lkx[id] = { ...(v.lkx[id] || {}), a: lx.a ? 0 : 1 }; draw(); } }, ic('arrow-right'), 'Seta')));
          })) : null,
        h('small', 'op-note', 'Escondido é só na tela dos jogadores: o RPGzitos não tem servidor, então os dados passam entre os apps.')),
      h('div', 'op-hbfoot',
        e && btn('rt-btn ghost danger', 'trash-2', 'Apagar', async () => { if (await window.askConfirm(`Apagar a pista "${e.title}"?`, { ok: 'Apagar', danger: true })) { m.close(); api.put({ k: 'rpgd', id: e.id, del: true }); T.renderTab(); } }),
        h('span', 'grow'),
        btn('rt-btn ghost', 'x', 'Cancelar', () => m.close()),
        btn('rt-btn primary', 'check', 'Salvar', () => {
          const title = v.title.trim().slice(0, 80);
          if (!title) return api.toast('Dê um título à pista');
          if (v.st === 'lock' && !v.sk) return api.toast('Escolha a perícia do teste');
          if (v.st === 'rev' && v.lay.on && !v.lay.text.trim()) return api.toast('Escreva o que a camada extra revela');
          const was = e ? clean(e.cl) : null;
          const cl = clean({
            st: v.st, sk: v.st === 'lock' ? v.sk : '', df: v.df, hide: v.hide, once: v.once, lk: [...v.lk], lkx: v.lkx, cat: v.cat,
            f: v.f, bd: v.bd, gp: v.gp, layer: v.st === 'rev' && v.lay.on && v.lay.text.trim() ? { text: v.lay.text, sk: v.lay.sk, df: v.lay.df } : null,
            x: was?.x, y: was?.y, lt: v.st === 'lock' && (!was || was.st !== 'lock') ? Date.now() : was?.lt || 0,
          });
          const rec = { k: 'rpgd', id: e?.id || 'rpgd:' + O.rid(10), cp: S.cp, t: 'pista', n: 0, title, text: v.text.slice(0, 3000), rev: cl.st === 'rev', to: [], ts: e?.ts || Date.now(), cl };
          if (v.img) rec.img = v.img;
          api.put(rec);
          if (cl.st === 'rev' && (!was || was.st !== 'rev')) { T.note(`O Mestre revelou uma pista: ${title}`, 'sys'); api.send({ t: 'handout', id: rec.id }); }
          m.close();
          T.renderTab();
        })));
    draw();
  }
  hooks.editClue = edit;
  // o que a janela da pista (Diário e "Abrir") mostra além do texto: campos do tipo e a camada extra
  hooks.clueExtra = (e) => {
    const cl = clean(e.cl);
    if (cl.pi) return P.extra(e);
    const fs = (FIELDS[cl.cat] || []).filter(([k]) => cl.f[k]).map(([k, l]) => h('div', 'op-clue-f', h('b', null, l + ': '), T.rico(cl.f[k])));
    const lay = cl.layer;
    const open = lay && layerOpen(e);
    return [
      fs.length ? h('div', 'op-clue-fs op-hand-fs', fs) : null,
      lay && (open || gm()) ? h('div', 'op-clue-layer op-hand-layer', h('small', null, open ? 'Mais a descobrir' : `Camada extra (ainda fechada · ${O.SK_BY[lay.sk]?.n || '—'} DT ${lay.df})`), T.prose(lay.text)) : null,
      lay && !open && !gm() ? h('small', 'muted', `Há mais nesta pista: teste de ${O.SK_BY[lay.sk]?.n || '—'} no quadro (botão "Aprofundar").`) : null,
    ].filter(Boolean);
  };

  // nome de quadro (criar ou renomear)
  function askName(title, value, onOk) {
    const v = { name: value || '' };
    const box = h('div', 'op-hbform');
    const m = T.modal(title, box);
    fill(box, h('div', 'op-hbscroll',
      fld('Nome do quadro', h('input', { class: 'rt-in', value: v.name, maxLength: 40, placeholder: 'Ex.: Mansão, Cidade, Suspeitos', oninput: (ev) => (v.name = ev.target.value) })),
      h('div', 'op-hbfoot', h('span', 'grow'), btn('rt-btn ghost', 'x', 'Cancelar', () => m.close()), btn('rt-btn primary', 'check', 'Salvar', () => {
        const n = v.name.trim().slice(0, 40);
        if (!n) return api.toast('Dê um nome ao quadro');
        m.close();
        onOk(n);
      }))));
  }

  // ---------------------------------------------------------- o cartão
  const notesOf = (e) => shownPn().filter((p) => p.n[e.id]).map((p) => [p.uid, p.n[e.id]]);
  const pinColor = (e) => ({ hid: '#555', lock: '#c99a12', rev: '#b5121b' }[st(e)]);
  // nota solta (post-it) do Mestre: só texto e cor, sem teste; os jogadores a veem quando ela está visível
  function noteEdit(e) {
    const cl0 = clean(e?.cl);
    const v = { text: e?.text || '', cor: cl0.f?.cor || NOTE_COLORS[0][0], show: e ? cl0.st === 'rev' : true };
    const box = h('div', 'op-hbform');
    const m = T.modal(e ? 'Editar nota' : 'Nova nota', box);
    const draw = () => fill(box, h('div', 'op-hbscroll',
      h('label', 'op-fld', h('span', null, 'Texto da nota'), T.comMarcas(h('textarea', { class: 'rt-in', rows: 4, maxLength: 240, placeholder: 'Ex.: Ninguém entrou pela porta da frente.', oninput: (ev) => (v.text = ev.target.value) }, v.text))),
      h('div', 'op-fld', h('span', null, 'Cor'), h('div', 'op-chips', NOTE_COLORS.map(([k, c]) => h('button', { type: 'button', class: 'op-chip' + (v.cor === k ? ' on' : ''), title: k, onclick: () => { v.cor = k; draw(); } }, h('i', { class: 'op-swatch', style: { background: c } }))))),
      h('div', 'op-fld', h('span', null, 'Quem vê'), seg([['rev', 'Os jogadores veem'], ['hid', 'Só eu (rascunho)']], v.show ? 'rev' : 'hid', (id) => { v.show = id === 'rev'; draw(); })),
      h('div', 'op-hbfoot',
        e && btn('rt-btn ghost danger', 'trash-2', 'Apagar', async () => { if (await window.askConfirm('Apagar esta nota?', { ok: 'Apagar', danger: true })) { m.close(); api.put({ k: 'rpgd', id: e.id, del: true }); T.renderTab(); } }),
        h('span', 'grow'), btn('rt-btn ghost', 'x', 'Cancelar', () => m.close()),
        btn('rt-btn primary', 'check', 'Salvar', () => {
          const text = v.text.trim().slice(0, 240);
          if (!text) return api.toast('Escreva o texto da nota');
          const cl = clean({ st: v.show ? 'rev' : 'hid', cat: NOTE, f: { cor: v.cor }, bd: e ? cl0.bd || curBd() : curBd(), x: cl0.x, y: cl0.y });
          api.put({ k: 'rpgd', id: e?.id || 'rpgd:' + O.rid(10), cp: S.cp, t: 'pista', n: 0, title: semMarcas(text).trim().slice(0, 40) || 'Nota', text, rev: cl.st === 'rev', to: [], ts: e?.ts || Date.now(), cl });
          m.close();
          T.renderTab();
        }))));
    draw();
    box.querySelector('textarea')?.focus();
  }
  function noteCard(e, cl) {
    const rot = ((hash(e.id) % 70) - 35) / 10;
    const el = h('article', { class: `op-clue op-note ${cl.st}${gm() ? ' gm' : ''}${isNew(e) ? ' isnew' : ''}`, 'data-id': e.id, style: { '--rot': rot + 'deg', '--nc': noteColor(cl) } },
      h('i', 'op-tape'),
      isNew(e) && h('span', 'op-clue-new', 'Novo'),
      h('p', 'op-note-x', T.rico(e.text || e.title)),
      gm() && h('div', 'op-clue-act',
        cl.st === 'hid' ? h('span', 'op-clue-stamp', ic('eye-off'), 'Só você vê') : null,
        btn('rt-chip', cl.st === 'rev' ? 'eye-off' : 'eye', cl.st === 'rev' ? 'Esconder' : 'Mostrar', () => put(e, {}, { st: cl.st === 'rev' ? 'hid' : 'rev' }), 'Mostra ou esconde esta nota dos jogadores'),
        btn('rt-chip', 'pencil', null, () => noteEdit(e), 'Editar a nota')));
    el.addEventListener('click', () => { if (!gm() && isNew(e)) { markSeen(e); el.classList.remove('isnew'); el.querySelector('.op-clue-new')?.remove(); } });
    return el;
  }
  function card(e) {
    const cl = clean(e.cl);
    if (cl.cat === NOTE) return noteCard(e, cl);
    const rot = ((hash(e.id) % 70) - 35) / 10; // -3.5 a 3.5 graus
    const sk = O.SK_BY[cl.sk];
    const locked = cl.st === 'lock';
    const tries = mine(e);
    const lay = cl.st === 'rev' ? cl.layer : null;
    const laySk = lay && O.SK_BY[lay.sk];
    const open = !!lay && layerOpen(e);
    const metas = [];
    if (gm() && locked) metas.push(`${sk?.n || 'Sem perícia'} · DT ${cl.df}${cl.hide ? ' (escondida dos jogadores)' : ''}${attempts(e).length ? ` · ${attempts(e).length} tentativa(s)` : ''}`);
    if (gm() && lay) metas.push(`Camada: ${laySk?.n || '—'} DT ${lay.df}${layerAtt(e).length ? ` · ${layerAtt(e).length} tentativa(s)` : ''}${open ? ' · aberta' : ''}`);
    const tags = [cl.cat && h('span', 'op-clue-cat', cl.cat), isNew(e) && h('span', 'op-clue-new', 'Novo'), gm() && cl.st === 'hid' && h('span', 'op-clue-stamp', ic('eye-off'), 'Só você vê'), gm() && locked && h('span', 'op-clue-stamp lock', ic('lock'), 'Trancada')].filter(Boolean);
    const fields = (FIELDS[cl.cat] || []).filter(([k]) => cl.f[k]).map(([k, l]) => h('div', 'op-clue-f', h('b', null, l + ': '), T.rico(cl.f[k])));
    const el = h('article', { class: `op-clue ${cl.st}${gm() ? ' gm' : ''}${isNew(e) ? ' isnew' : ''}${cl.pi ? ' op-pt' : ''}`, 'data-id': e.id, style: { '--rot': rot + 'deg', '--pin': pinColor(e) } },
      h('i', 'op-pin'),
      tags.length ? h('div', 'op-clue-tags', tags) : null,
      locked && !gm()
        ? h('div', 'op-clue-lock', ic('lock'), h('b', null, 'Pista trancada'), h('small', null, sk ? `Teste de ${sk.n}${cl.df && !cl.hide ? ` · DT ${cl.df}` : ''}` : 'Pede um teste'))
        : h('div', 'op-clue-body',
          e.img && V.fileImg(e.img, api.gm(), 'op-clue-img', ''),
          h('b', 'op-clue-t', e.title),
          fields.length ? h('div', 'op-clue-fs', fields) : null,
          e.text && h('p', 'op-clue-x', T.ricoCurto(e.text, 150)),
          cl.pi && P.resumo(e),
          open && h('div', 'op-clue-layer', h('small', null, 'Mais a descobrir'), h('p', 'op-clue-x', T.rico(lay.text)))),
      metas.length ? h('small', 'op-clue-meta', ic('search'), metas.join(' · ')) : null,
      ...notesOf(e).map(([uid, t]) => h('div', { class: 'op-pnote', style: { '--pc': userColor(uid) } }, gm() && h('b', null, T.userName(uid)), h('span', null, T.rico(t)))),
      h('div', 'op-clue-act',
        locked && !gm() && btn('rt-btn primary sm', 'search', tries.length ? 'Tentar de novo' : 'Investigar', () => investigate(e), cl.once ? 'Só uma tentativa por agente' : ''),
        locked && !gm() && tries.length ? h('span', { class: 'rt-tag ' + (tries[tries.length - 1].d.ok ? 'good' : 'bad') }, tries[tries.length - 1].d.ok ? 'Passou' : 'Falhou') : null,
        lay && !gm() && !open && btn('rt-btn sm', 'search', 'Aprofundar', () => investigate(e, true), `Teste de ${laySk?.n || '—'} · DT ${lay.df}`),
        cl.pi && btn(gm() ? 'rt-chip' : 'rt-btn primary sm', 'search', gm() ? 'Abrir' : 'Investigar', () => P.abrir(e), 'Ver as perícias e o que já foi descoberto'),
        gm() && cl.pi && btn('rt-chip', cl.st === 'rev' ? 'eye-off' : 'eye', cl.st === 'rev' ? 'Esconder' : 'Mostrar', () => P.visivel(e, cl.st !== 'rev'), 'Mostra ou esconde este ponto dos jogadores'),
        !cl.pi && cl.st === 'rev' && btn('rt-chip', 'book', 'Abrir', () => T.showHandout?.(e.id)),
        !cl.pi && gm() && cl.st !== 'rev' && btn('rt-chip', 'eye', 'Revelar', () => reveal(e), 'Abre a pista para todos agora'),
        !cl.pi && gm() && cl.st === 'rev' && btn('rt-chip', 'eye-off', 'Esconder', () => put(e, {}, { st: 'hid' }), 'Volta a ficar só com você'),
        !cl.pi && gm() && cl.st === 'hid' && btn('rt-chip', 'lock', 'Trancar', () => put(e, {}, { st: 'lock', sk: cl.sk || 'investigacao', df: cl.df || 12, lt: Date.now() }), 'Os jogadores passam a ver o cartão fechado'),
        !gm() && btn('rt-chip', 'pencil', myPn().n[e.id] ? 'Nota' : 'Anotar', () => noteBox(e), 'Sua anotação sobre esta pista (só você vê)'),
        !gm() && btn('rt-chip' + (S.invLink === e.id ? ' on' : ''), 'link', S.invLink === e.id ? 'Escolha a outra' : 'Ligar', () => { S.invLink = S.invLink === e.id ? '' : e.id; T.renderTab(); }, 'Ligar esta pista a outra com um fio seu'),
        gm() && btn('rt-chip', 'pencil', null, () => edit(e), 'Editar')));
    const panned = () => !!el.closest('.op-board')?.dataset.moved;
    if (!gm() && S.invLink && S.invLink !== e.id) el.addEventListener('click', (ev) => {
      if (ev.target.closest('button') || panned()) return;
      ev.stopPropagation();
      const a = all().find((x) => x.id === S.invLink);
      if (a) linkBox(a, e);
    }, true);
    if (S.invLink === e.id) el.classList.add('linksrc');
    // abrir ou investigar um cartão tira o selo "novo" (o quadro não se redesenha: só some o selo)
    el.addEventListener('click', () => { if (isNew(e) && !el.closest('.op-board')?.dataset.moved) { markSeen(e); el.classList.remove('isnew'); el.querySelector('.op-clue-new')?.remove(); } });
    if (cl.st === 'rev' || gm()) el.querySelector('.op-clue-body')?.addEventListener('click', (ev) => { if (!ev.target.closest('button') && !el.dataset.moved && !panned()) cl.pi ? P.abrir(e) : T.showHandout?.(e.id); });
    return el;
  }

  // ---------------------------------------------------------- fios (com rótulo e cor)
  function strings(world, list) {
    world.querySelector('.op-strings')?.remove();
    if (!world.offsetWidth) return;
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'op-strings');
    svg.setAttribute('width', world.offsetWidth);
    svg.setAttribute('height', world.offsetHeight);
    const pos = new Map();
    world.querySelectorAll('.op-clue').forEach((c) => pos.set(c.dataset.id, [c.offsetLeft + c.offsetWidth / 2, c.offsetTop + 12]));
    const byId = new Map(list.map((e) => [e.id, clean(e.cl)]));
    const done = new Set();
    for (const e of list) {
      for (const to of clean(e.cl).lk) {
        const a = pos.get(e.id), b = pos.get(to);
        const key = [e.id, to].sort().join('|');
        if (!a || !b || done.has(key)) continue;
        done.add(key);
        // o rótulo e a cor vêm de quem desenhou o fio (ou do outro lado, se só ele tiver)
        const own = byId.get(e.id)?.lkx?.[to];
        const lx = own || byId.get(to)?.lkx?.[e.id] || {};
        const col = lx.c || '#c01822';
        const sw = lx.w === 1 ? 1.4 : lx.w === 3 ? 4.4 : 2.4;
        const sag = 18 + Math.min(40, Math.hypot(a[0] - b[0], a[1] - b[1]) / 8);
        const cy = Math.max(a[1], b[1]) + sag;
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', `M${a[0]},${a[1]} Q${(a[0] + b[0]) / 2},${cy} ${b[0]},${b[1]}`);
        p.style.stroke = col;
        p.style.strokeWidth = sw + 'px';
        svg.append(p);
        if (lx.a) {
          // seta no meio do fio (o fim fica escondido sob o alfinete do cartão), apontando de quem desenhou o fio para a outra pista
          const cx = (a[0] + b[0]) / 2, t = 0.6;
          const px = (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * cx + t * t * b[0], py = (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * cy + t * t * b[1];
          let tx = 2 * (1 - t) * (cx - a[0]) + 2 * t * (b[0] - cx), ty = 2 * (1 - t) * (cy - a[1]) + 2 * t * (b[1] - cy);
          if (!own) { tx = -tx; ty = -ty; }
          const L = Math.hypot(tx, ty) || 1;
          const ux = tx / L, uy = ty / L, nx = -uy, ny = ux, z = 10 + sw * 2.2;
          const ah = document.createElementNS(NS, 'polygon');
          ah.setAttribute('points', `${px + ux * z},${py + uy * z} ${px - ux * z * 0.6 + nx * z * 0.7},${py - uy * z * 0.6 + ny * z * 0.7} ${px - ux * z * 0.6 - nx * z * 0.7},${py - uy * z * 0.6 - ny * z * 0.7}`);
          ah.setAttribute('class', 'op-arrow');
          ah.style.fill = col;
          svg.append(ah);
        }
        if (lx.l) {
          const t = document.createElementNS(NS, 'text');
          t.setAttribute('x', (a[0] + b[0]) / 2);
          t.setAttribute('y', 0.25 * a[1] + 0.5 * cy + 0.25 * b[1] + 4);
          t.setAttribute('text-anchor', 'middle');
          t.setAttribute('class', 'op-thr-l');
          t.style.fill = col;
          t.textContent = lx.l;
          svg.append(t);
        }
      }
    }
    // fios dos jogadores (tracejados): o jogador vê os seus; o Mestre os de quem escolher olhar
    for (const p of shownPn()) {
      for (const [x, y, l, c] of p.lk) {
        const a = pos.get(x), b = pos.get(y);
        if (!a || !b) continue;
        const col = c || userColor(p.uid);
        const sag = 26 + Math.min(40, Math.hypot(a[0] - b[0], a[1] - b[1]) / 8);
        const cy = Math.max(a[1], b[1]) + sag;
        const path = document.createElementNS(NS, 'path');
        path.setAttribute('d', `M${a[0]},${a[1]} Q${(a[0] + b[0]) / 2},${cy} ${b[0]},${b[1]}`);
        path.setAttribute('class', 'pl');
        path.style.stroke = col;
        if (gm()) { const tt = document.createElementNS(NS, 'title'); tt.textContent = T.userName(p.uid); path.append(tt); }
        svg.append(path);
        const lab = gm() ? [T.userName(p.uid), l].filter(Boolean).join(': ') : l;
        if (lab) {
          const t = document.createElementNS(NS, 'text');
          t.setAttribute('x', (a[0] + b[0]) / 2);
          t.setAttribute('y', 0.25 * a[1] + 0.5 * cy + 0.25 * b[1] + 4);
          t.setAttribute('text-anchor', 'middle');
          t.setAttribute('class', 'op-thr-l pl');
          t.style.fill = col;
          t.textContent = lab;
          svg.append(t);
        }
      }
    }
    world.prepend(svg);
  }

  // ---------------------------------------------------------- posição, arrastar e grupos
  // O quadro é um "mundo" de tamanho fixo (WORLD_W de largura) dentro de uma janela com pan e zoom, como o mapa da mesa.
  // Cada cartão guarda x (0 a 1 da largura livre do mundo) e y (pixels do mundo): em qualquer tela fica no mesmo lugar.
  // Cartão sem lugar entra na primeira vaga livre.
  const WORLD_W = 1700, ZMIN = 0.2, ZMAX = 2.5;
  function layout(world, list) {
    world.querySelectorAll('.op-grp').forEach((n) => n.remove());
    const cards = [...world.querySelectorAll('.op-clue')];
    const bgh = world.querySelector('.op-bgwrap')?.offsetHeight || 0;
    if (!cards.length) { world.style.height = bgh + 'px'; return; }
    const pad = 24, gap = 24, W = WORLD_W;
    const cl = new Map(list.map((e) => [e.id, clean(e.cl)]));
    const cw = cards[0].offsetWidth;
    const free = Math.max(0, W - cw);
    let bottom = 0;
    const loose = [];
    for (const c of cards) {
      if (c.classList.contains('dragging')) { bottom = Math.max(bottom, c.offsetTop + c.offsetHeight); continue; }
      const p = cl.get(c.dataset.id);
      if (p && p.x >= 0 && p.y >= 0) {
        c.style.left = Math.round(p.x * free) + 'px';
        c.style.top = p.y + 'px';
        c.dataset.auto = '';
        bottom = Math.max(bottom, p.y + c.offsetHeight);
      } else loose.push(c);
    }
    const cols = Math.max(1, Math.floor((W - 2 * pad + gap) / (cw + gap)));
    const step = cols > 1 ? (W - 2 * pad - cw) / (cols - 1) : 0;
    const y0 = bottom ? bottom + gap : pad + 8;
    const colY = Array(cols).fill(y0);
    let end = bottom;
    for (const c of loose) {
      const k = colY.indexOf(Math.min(...colY));
      c.style.left = Math.round(cols > 1 ? pad + k * step : free / 2) + 'px';
      c.style.top = Math.round(colY[k]) + 'px';
      c.dataset.auto = '1';
      end = Math.max(end, colY[k] + c.offsetHeight);
      colY[k] += c.offsetHeight + gap + 6;
    }
    // sobra de espaço embaixo para o Mestre ter onde soltar cartões novos
    world.style.height = Math.max(900, end + 320, bgh) + 'px';
    frames(world, list);
  }
  // grupo: faixa tracejada com o nome, em volta dos cartões do mesmo grupo
  function frames(world, list) {
    const groups = new Map();
    for (const e of list) {
      const g = clean(e.cl).gp;
      const c = g && world.querySelector(`.op-clue[data-id="${e.id}"]`);
      if (!c) continue;
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(c);
    }
    for (const [name, els] of groups) {
      const L = Math.min(...els.map((c) => c.offsetLeft)), T0 = Math.min(...els.map((c) => c.offsetTop));
      const R = Math.max(...els.map((c) => c.offsetLeft + c.offsetWidth)), B = Math.max(...els.map((c) => c.offsetTop + c.offsetHeight));
      const label = h('span', { class: 'op-grp-t', title: gm() ? 'Arraste pelo nome para mover o grupo inteiro' : '' }, name);
      const fr = h('div', { class: 'op-grp', 'data-grp': name, style: { left: L - 14 + 'px', top: T0 - 40 + 'px', width: R - L + 28 + 'px', height: B - T0 + 54 + 'px' } }, label);
      world.prepend(fr);
      if (gm()) enableGroupDrag(label, fr, els, world, list);
    }
  }
  // desfazer (Ctrl+Z): guarda os lugares de antes de cada mudança de posição, por quadro (só até fechar o app)
  const undoList = () => (S.invUndo ||= []);
  const undoCount = (bd) => undoList().filter((u) => u.cp === S.cp && u.bd === bd).length;
  function pushUndo(bd, items) {
    if (!items.length) return;
    undoList().push({ cp: S.cp, bd, items });
    if (undoList().length > 40) undoList().shift();
  }
  function undo(bd) {
    const L = undoList();
    const idx = L.map((u, k) => (u.cp === S.cp && u.bd === bd ? k : -1)).filter((k) => k >= 0).pop();
    if (idx == null) return api.toast('Nada para desfazer neste quadro');
    const [u] = L.splice(idx, 1);
    for (const [id, x, y] of u.items) {
      const e = all().find((q) => q.id === id);
      if (e) put(e, {}, { x, y });
    }
    api.toast('Movimento desfeito');
  }
  // guarda o lugar dos cartões: os que ainda estavam sem lugar (auto) e os indicados em "els"
  function savePlaces(world, list, els = []) {
    const free = Math.max(1, WORLD_W - (world.querySelector('.op-clue')?.offsetWidth || 0));
    const extra = new Set(els);
    const ups = [];
    world.querySelectorAll('.op-clue').forEach((c) => {
      const e = list.find((x) => x.id === c.dataset.id);
      if (!e) return;
      if (c.dataset.auto !== '1' && !extra.has(c)) return;
      ups.push([e, { x: clamp(c.offsetLeft / free, 0, 1), y: clamp(c.offsetTop, 0, 6000) }]);
    });
    pushUndo(world.dataset.bd, ups.map(([e]) => { const c = clean(e.cl); return [e.id, c.x, c.y]; }));
    ups.forEach(([e, p]) => put(e, {}, p));
  }
  // a vista atual do quadro (por quadro): onde está e quanto de zoom. "auto" = ainda enquadra sozinho
  const viewOf = (bd) => ((S.invView ||= {})[`${S.cp}|${bd}`] ||= { z: 1, x: 0, y: 0, auto: true });
  // Enquanto alguém arrasta algo, o quadro não é redesenhado (uma mudança de outra pessoa soltaria o cartão no meio do
  // caminho e guardaria o lugar errado). O que chegou nesse meio-tempo aparece ao soltar.
  const holdRender = () => { S.invHold = true; };
  const freeRender = () => {
    S.invHold = false;
    if (!S.invPend) return;
    S.invPend = false;
    if (S.tab === 'invest') T.renderTab();
  };
  function enableGroupDrag(label, fr, els, world, list) {
    label.addEventListener('pointerdown', (ev) => {
      if (ev.button > 0) return;
      ev.preventDefault();
      ev.stopPropagation(); // não deixa o quadro começar a arrastar junto
      const z = viewOf(world.dataset.bd).z || 1;
      const sx = ev.clientX, sy = ev.clientY;
      const starts = els.map((c) => [c, c.offsetLeft, c.offsetTop]);
      const fl = fr.offsetLeft, ft = fr.offsetTop;
      const minL = Math.min(...starts.map((s) => s[1])), maxR = Math.max(...starts.map((s) => s[1] + els[0].offsetWidth));
      const minT = Math.min(...starts.map((s) => s[2]));
      let on = false;
      holdRender();
      const move = (m) => {
        let dx = (m.clientX - sx) / z, dy = (m.clientY - sy) / z;
        if (!on && Math.hypot(dx * z, dy * z) < 5) return;
        if (!on) { on = true; viewOf(world.dataset.bd).auto = false; world.classList.add('moving'); }
        // o grupo não sai do quadro (nem pela esquerda, nem pela direita, nem por cima)
        dx = clamp(dx, 14 - minL, WORLD_W - 14 - maxR);
        dy = Math.max(dy, 40 - minT);
        starts.forEach(([c, l, t]) => { c.style.left = l + dx + 'px'; c.style.top = t + dy + 'px'; c.dataset.moved = '1'; });
        fr.style.left = fl + dx + 'px';
        fr.style.top = ft + dy + 'px';
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        world.classList.remove('moving');
        if (on) {
          setTimeout(() => starts.forEach(([c]) => delete c.dataset.moved), 120);
          savePlaces(world, list, els);
        }
        freeRender();
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    });
  }

  // ---------------------------------------------------------- mover e dar zoom (igual ao mapa da mesa)
  // Fundo arrastado move o quadro; roda do mouse ou pinça dá zoom; o Mestre arrasta os cartões
  // (no celular, segura um instante). Devolve { apply, fit, zoomAt } para os botões e para o redesenho.
  function bindView(vp, world, view, list, redraw, onApply) {
    const label = vp.querySelector('.op-zoombar em');
    const apply = () => {
      const r = vp.getBoundingClientRect();
      // um quadro já trocado por outro (ou fora da tela) mede 0: ajustar por ele puxaria a visão para o canto
      if (!vp.isConnected || !r.width || !r.height) return;
      // sempre sobra um pedaço do quadro na tela, para não perder o caminho de volta
      view.x = clamp(view.x, 100 - WORLD_W * view.z, Math.max(100 - WORLD_W * view.z, r.width - 100));
      view.y = clamp(view.y, 100 - world.offsetHeight * view.z, Math.max(100 - world.offsetHeight * view.z, r.height - 100));
      world.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.z})`;
      view.vw = r.width;
      view.vh = r.height;
      // a cortiça do fundo anda e cresce junto com os cartões (de longe, os pontos não encolhem, para não virar uma trama)
      const k = Math.max(view.z, 1), at = `${view.x}px ${view.y}px`;
      vp.style.backgroundPosition = `${at}, ${at}, 0 0`;
      vp.style.backgroundSize = `${17 * k}px ${17 * k}px, ${23 * k}px ${23 * k}px, 100% 100%`;
      if (label) label.textContent = Math.round(view.z * 100) + '%';
      onApply?.();
    };
    const fit = () => {
      const r = vp.getBoundingClientRect();
      const cs = [...world.querySelectorAll('.op-clue')];
      const bgw = world.querySelector('.op-bgwrap');
      if (!vp.isConnected || !r.width || !r.height) return;
      if (!cs.length && !bgw?.offsetHeight) { Object.assign(view, { z: 1, x: 0, y: 0 }); return apply(); }
      // inclui as faixas de grupo (o nome fica acima do primeiro cartão) e a imagem de fundo, se houver
      const bx = [...cs, ...world.querySelectorAll('.op-grp'), ...(bgw?.offsetHeight ? [bgw] : [])];
      const L = Math.min(...bx.map((c) => c.offsetLeft)), T0 = Math.min(...bx.map((c) => c.offsetTop - (c.classList.contains('op-grp') ? 14 : 0)));
      const R = Math.max(...bx.map((c) => c.offsetLeft + c.offsetWidth)), B = Math.max(...bx.map((c) => c.offsetTop + c.offsetHeight));
      const m = 30;
      const z = clamp(Math.min(r.width / (R - L + 2 * m), r.height / (B - T0 + 2 * m)), 0.4, 1);
      view.z = z;
      view.x = (R - L + 2 * m) * z > r.width ? m - L * z : (r.width - (R - L) * z) / 2 - L * z;
      view.y = m - T0 * z;
      apply();
    };
    const zoomAt = (f, cx, cy) => {
      const r = vp.getBoundingClientRect();
      cx = cx == null ? r.width / 2 : cx - r.left;
      cy = cy == null ? r.height / 2 : cy - r.top;
      const z = clamp(view.z * f, ZMIN, ZMAX);
      view.x = cx - ((cx - view.x) * z) / view.z;
      view.y = cy - ((cy - view.y) * z) / view.z;
      view.z = z;
      view.auto = false;
      apply();
    };
    vp.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX, e.clientY); }, { passive: false });

    const ptrs = new Map();
    let st = null, pinch = null, timer = 0;
    const startCard = () => {
      if (!st?.card || st.on) return;
      st.on = true;
      view.auto = false;
      world.classList.add('moving');
      st.card.classList.add('dragging');
      try { st.card.setPointerCapture(st.id); } catch { /* o ponteiro já saiu */ }
    };
    const endState = (save) => {
      clearTimeout(timer);
      if (!st) return;
      const { card, on, pan } = st;
      st = null;
      if (card && on) {
        card.classList.remove('dragging');
        if (save) {
          card.dataset.moved = '1';
          setTimeout(() => delete card.dataset.moved, 120);
          savePlaces(world, list, [card]);
        } else redraw();
      }
      if (on || pan) { vp.dataset.moved = '1'; setTimeout(() => delete vp.dataset.moved, 150); }
      vp.classList.remove('panning');
      world.classList.remove('moving');
    };
    function move(ev) {
      const p = ptrs.get(ev.pointerId);
      if (!p) return;
      p.x = ev.clientX;
      p.y = ev.clientY;
      if (pinch) {
        if (ptrs.size < 2) return;
        const [a, b] = [...ptrs.values()];
        const r = vp.getBoundingClientRect();
        const z = clamp((pinch.z * (Math.hypot(a.x - b.x, a.y - b.y) || 1)) / pinch.d, ZMIN, ZMAX);
        const wx = (pinch.mx - r.left - pinch.vx) / pinch.z, wy = (pinch.my - r.top - pinch.vy) / pinch.z;
        view.z = z;
        view.x = (a.x + b.x) / 2 - r.left - wx * z;
        view.y = (a.y + b.y) / 2 - r.top - wy * z;
        view.auto = false;
        apply();
        return;
      }
      if (!st || ev.pointerId !== st.id) return;
      const dx = ev.clientX - st.sx, dy = ev.clientY - st.sy;
      if (!st.on && !st.pan) {
        if (Math.hypot(dx, dy) < (st.touch ? 9 : 5)) return;
        if (st.card && !st.touch) startCard();
        else { clearTimeout(timer); st.pan = true; view.auto = false; vp.classList.add('panning'); }
      }
      if (st.on) {
        ev.preventDefault();
        const c = st.card;
        const ny = clamp(st.top0 + dy / view.z, 0, 6000);
        c.style.left = clamp(st.left0 + dx / view.z, 0, Math.max(0, WORLD_W - c.offsetWidth)) + 'px';
        c.style.top = ny + 'px';
        world.style.height = Math.max(parseFloat(world.style.height) || 0, ny + c.offsetHeight + 320) + 'px';
        strings(world, list);
      } else if (st.pan) {
        view.x = st.vx + dx;
        view.y = st.vy + dy;
        apply();
      }
    }
    function up(ev) {
      ptrs.delete(ev.pointerId);
      if (pinch && ptrs.size < 2) pinch = null;
      if (st && ev.pointerId === st.id) endState(ev.type === 'pointerup');
      if (!ptrs.size) {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        freeRender();
      }
    }
    vp.addEventListener('pointerdown', (ev) => {
      if (ev.button > 0 || ev.target.closest('button, input, textarea, select, a, .op-zoombar, .op-grp-t, .op-mini')) return;
      ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (ptrs.size === 1) {
        holdRender();
        window.addEventListener('pointermove', move, { passive: false });
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', up);
      }
      if (ptrs.size === 2) {
        endState(false); // o segundo dedo cancela o arraste e vira pinça
        const [a, b] = [...ptrs.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: view.z, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, vx: view.x, vy: view.y };
        return;
      }
      if (ptrs.size > 2 || pinch) return;
      const card = gm() ? ev.target.closest('.op-clue') : null;
      const touch = ev.pointerType !== 'mouse';
      st = { id: ev.pointerId, sx: ev.clientX, sy: ev.clientY, vx: view.x, vy: view.y, card, touch, left0: card?.offsetLeft, top0: card?.offsetTop, on: false, pan: false };
      if (card && touch) timer = setTimeout(startCard, 280); // segurar um instante e então arrastar
    });
    return { apply, fit, zoomAt };
  }

  // ---------------------------------------------------------- mais espaço para o quadro
  // Minimizar: o painel de cima vira uma faixa fina (a escolha fica guardada neste aparelho).
  // Tela cheia: o quadro cobre o app inteiro (body.inv-cheia no CSS) e, no PC, a janela também vai para tela cheia.
  const MIN_KEY = 'rpgz.invmin';
  const isMin = () => { try { return localStorage.getItem(MIN_KEY) === '1'; } catch { return !!S.invMin; } };
  const setMin = (on) => {
    S.invMin = on;
    try { localStorage.setItem(MIN_KEY, on ? '1' : '0'); } catch { /* sem armazenamento */ }
    T.renderTab();
  };
  const isFull = () => document.body.classList.contains('inv-cheia');
  const onFsChange = () => { if (!document.fullscreenElement) T.invFull(false); };
  // sem a tela cheia do sistema (celular, ou se ela for recusada) o Esc não sai sozinho; com uma janela aberta ele não faz nada aqui
  const onFsKey = (ev) => { if (ev.key === 'Escape' && !document.fullscreenElement && !document.querySelector('dialog[open]') && !T.root.querySelector('.rt-ov')) T.invFull(false); };
  // devolve true se mudou (table.js chama com false ao sair da aba ou da mesa)
  T.invFull = (on) => {
    if (on === isFull()) return false;
    document.body.classList.toggle('inv-cheia', on);
    if (on) {
      document.addEventListener('fullscreenchange', onFsChange);
      document.addEventListener('keydown', onFsKey);
      // no Android o WebView desfaz a tela cheia na hora: lá basta cobrir o app
      if (!document.documentElement.classList.contains('mobile')) document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('keydown', onFsKey);
      if (document.fullscreenElement === document.documentElement) document.exitFullscreen().catch(() => {});
    }
    if (S.tab === 'invest') T.renderTab();
    return true;
  };

  // ---------------------------------------------------------- a tela
  hooks.renderInvest = (body) => {
    autoReveal();
    if (S.invHold && body.querySelector('.op-board')) { S.invPend = true; return; }
    S.invHold = S.invPend = false;
    const sc = sceneOf();
    const allList = visible();
    const bds = boardsOf();
    // o jogador vê todos os quadros que o Mestre não escondeu, mesmo vazios (senão não teria como voltar a eles)
    const open = bds.filter((b) => gm() || !b.hid);
    let bd = curBd();
    if (!gm() && bdHidden(bd)) bd = (open.find((b) => allList.some((e) => bdOf(e) === b.id)) || open[0] || bds[0]).id;
    const count = (b) => allList.filter((e) => bdOf(e) === b.id).length;
    const list = allList.filter((e) => bdOf(e) === bd);
    const view = viewOf(bd);
    if (!gm()) seenSet(true); // primeira vez neste aparelho: o que já está no quadro não é novidade
    const bg = bgOf(bd);
    const world = h('div', { class: 'op-world' + (bg ? ' bgd' : ''), 'data-bd': bd }, bg ? h('div', 'op-bgwrap', V.fileImg(bg, api.gm(), 'op-bg', '')) : null, list.map(card));
    const emptyMsg = gm()
      ? ['Nenhuma pista neste quadro', 'Crie cartões de pista: oculta, trancada (pede um teste) ou já revelada. Os revelados vão para o Diário.']
      : !open.length ? ['O Mestre ainda não abriu nenhum quadro', 'Quando ele abrir, os cartões aparecem aqui.']
      : ['Nenhuma pista à vista neste quadro por enquanto', 'Quando o Mestre mostrar ou trancar uma pista aqui, o cartão aparece. Os outros quadros continuam nas abas acima.'];
    // a imagem de fundo carrega depois: guardar a altura dela evita que o quadro encolha (e a visão suba) a cada redesenho
    const bgw = world.querySelector('.op-bgwrap');
    const bgH = (S.invBgH ||= {});
    if (bgw && bgH[bg]) bgw.style.minHeight = bgH[bg] + 'px';
    bgw?.querySelector('img')?.addEventListener('load', (ev) => { bgw.style.minHeight = ''; if (ev.target.offsetHeight) bgH[bg] = ev.target.offsetHeight; });
    // enquadrar sozinho só na primeira vez que o quadro abre (ou quando a janela muda de tamanho); depois a visão fica onde está
    const first = !view.ok;
    let miniBtn;
    const mini = h('div', { class: 'op-mini', hidden: S.invMini === false }, h('div', 'op-mini-v'));
    const board = h('div', { class: 'op-board', tabindex: 0 },
      world,
      list.length || bg ? null : h('div', 'op-board-empty', ic('search'), h('b', null, emptyMsg[0]), h('span', null, emptyMsg[1])),
      mini,
      h('div', 'op-zoombar',
        (miniBtn = btn('rt-ib' + (S.invMini === false ? '' : ' on'), 'map', null, () => { S.invMini = S.invMini === false; miniBtn.classList.toggle('on', S.invMini !== false); drawMini(); }, 'Mostrar ou esconder o minimapa')),
        btn('rt-ib', 'plus', null, () => ctl.zoomAt(1.2), 'Aproximar'),
        btn('rt-ib', 'minus', null, () => ctl.zoomAt(1 / 1.2), 'Afastar'),
        h('em', null, '100%'),
        btn('rt-ib', 'maximize', null, () => { view.auto = true; ctl.fit(); }, 'Ver o quadro inteiro')));
    // chamado pelo Mestre ("Chamar todos ao quadro"): leva a mesma região e zoom
    const applyFocus = () => {
      const f = S.invFocus;
      if (!f || f.bd !== bd) return false;
      const r = board.getBoundingClientRect();
      if (!r.width || !r.height) return false;
      S.invFocus = null;
      view.z = clamp(Math.min(r.width / f.w, r.height / f.h), ZMIN, ZMAX);
      view.x = r.width / 2 - f.cx * view.z;
      view.y = r.height / 2 - f.cy * view.z;
      view.auto = false;
      ctl.apply();
      return true;
    };
    const redraw = () => { layout(world, list); strings(world, list); applyFilter(); if (applyFocus()) return drawMini(); if (first && view.auto) ctl.fit(); else ctl.apply(); drawMini(); };
    const boardRow = (gm() || open.length > 1) && h('div', 'op-boards',
      open.map((b) => h('button', { type: 'button', class: 'op-bd' + (b.id === bd ? ' on' : '') + (gm() && b.hid ? ' hid' : ''), title: gm() && b.hid ? 'Os jogadores não veem este quadro' : '', onclick: () => { S.invBd = b.id; T.renderTab(); } }, gm() && b.hid ? ic('eye-off') : null, b.name, h('em', null, String(count(b))))),
      gm() && btn('rt-chip', 'image', bg ? 'Trocar fundo' : 'Fundo', () => T.pickImage((id) => setBg(bd, id), 6), 'Imagem de fundo deste quadro, no lugar da cortiça (mapa, planta, foto)'),
      gm() && bg && btn('rt-chip', 'x', null, () => setBg(bd, ''), 'Tirar a imagem de fundo'),
      gm() && btn('rt-chip', 'plus', 'Novo quadro', () => askName('Novo quadro', '', (name) => {
        const id = Math.random().toString(36).slice(2, 8);
        S.invBd = id;
        saveBoards([...(sceneOf().boards || []).filter((b) => b.id !== 'main'), { id, name }]);
      })),
      gm() && btn('rt-chip' + (bdHidden(bd) ? ' on' : ''), bdHidden(bd) ? 'eye-off' : 'eye', bdHidden(bd) ? 'Escondido dos jogadores' : 'Jogadores veem', () => {
        const hid = !bdHidden(bd);
        if (bd === 'main') { T.putState({ inv: { ...sceneOf(), mainHid: hid } }); T.renderTab(); } else saveBoards((sceneOf().boards || []).map((b) => (b.id === bd ? { ...b, hid } : b)));
      }, 'Escolhe se os jogadores veem este quadro (as pistas trancadas e reveladas dele)'),
      gm() && bd !== 'main' && btn('rt-chip', 'pencil', null, () => askName('Renomear quadro', boardsOf().find((b) => b.id === bd)?.name, (name) => {
        const was = gpOf(bd);
        saveBoards((sceneOf().boards || []).map((b) => (b.id === bd ? { ...b, name } : b)));
        // o roteiro da missão aponta para o quadro pelo nome
        for (const r of T.recs('rpgd')) if (!r.del && r.t === 'rot' && r.bl?.some((x) => x.t === 'inv' && x.gp === was)) api.put({ ...r, bl: r.bl.map((x) => (x.t === 'inv' && x.gp === was ? { ...x, gp: name } : x)) });
      }), 'Renomear este quadro'),
      gm() && bd !== 'main' && btn('rt-chip', 'trash-2', null, async () => {
        if (all().some((e) => bdOf(e) === bd)) return api.toast('Mova ou apague as pistas deste quadro antes');
        if (!(await window.askConfirm('Apagar este quadro?', { ok: 'Apagar', danger: true }))) return;
        S.invBd = 'main';
        saveBoards((sceneOf().boards || []).filter((b) => b.id !== bd));
      }, 'Apagar este quadro (precisa estar vazio)'));
    if (S.invModo === 'pts') return P.render(body, { bar: boardRow, title: sc.title });
    const full = isFull(), slim = full || isMin();
    // na faixa fina, os botões menos usados ficam só com o ícone (o nome aparece ao passar o mouse)
    const tool = (icn, label, fn, tip, short = null) => btn('rt-btn ghost', icn, slim ? short : label, fn, slim ? `${label}: ${tip}` : tip);
    const winBtns = h('div', 'op-inv-win',
      !full && btn('rt-btn ghost', 'chevron-down', slim ? 'Mostrar painel' : 'Minimizar', () => setMin(!slim), slim ? 'Mostra de novo o nome, a abertura e todos os botões' : 'Encolhe este painel para sobrar mais espaço para o quadro'),
      btn('rt-btn ghost', full ? 'minimize-2' : 'maximize-2', full ? 'Sair da tela cheia' : 'Tela cheia', () => T.invFull(!full), full ? 'Volta para a mesa (Esc)' : 'O quadro ocupa a tela inteira'));
    const head = h('div', 'op-inv-h' + (slim ? ' slim' : ''),
      h('div', 'op-inv-t',
        slim ? h('b', 'op-inv-title ro', sc.title || 'Investigação') : gm()
          ? [h('input', { class: 'op-inv-title', value: sc.title || '', maxLength: 60, placeholder: 'Nome da cena de investigação', onchange: (ev) => T.putState({ inv: { ...sceneOf(), title: ev.target.value.slice(0, 60) } }) }),
            h('textarea', { class: 'op-inv-intro', rows: 2, maxLength: 400, placeholder: 'Abertura para os jogadores: onde estão, o que veem, o que procuram…', onchange: (ev) => T.putState({ inv: { ...sceneOf(), intro: ev.target.value.slice(0, 400) } }) }, sc.intro || '')]
          : [h('b', 'op-inv-title ro', sc.title || 'Investigação'), sc.intro ? h('p', 'op-inv-intro ro', T.rico(sc.intro)) : null]),
      h('div', 'op-inv-btns',
        gm() && btn('rt-btn primary', 'plus', 'Nova pista', () => edit(null)),
        gm() && btn('rt-btn primary', 'search', 'Ponto de investigação', () => P.edit(), 'Um lugar, objeto ou pessoa com perícias, dificuldades e o que se descobre'),
        gm() && tool('sticky-note', 'Nova nota', () => noteEdit(null), 'Post-it solto no quadro (texto curto e cor), para os jogadores ou só para você'),
        gm() && (() => { const n = undoCount(bd); const b = tool('corner-up-left', n ? `Desfazer (${n})` : 'Desfazer', () => undo(bd), 'Desfaz o último movimento de cartões neste quadro (Ctrl+Z)', n ? String(n) : null); b.disabled = !n; return b; })(),
        !gm() && allList.some(isNew) && tool('check', 'Marcar tudo como visto', () => { allList.forEach(markSeen); T.renderTab(); }, 'Tira o selo "Novo" de todos os cartões'),
        gm() && tool('refresh', 'Arrumar quadro', async () => {
          if (!list.length || !(await window.askConfirm('Arrumar todos os cartões deste quadro em colunas? Os lugares que você escolheu serão refeitos.', { ok: 'Arrumar' }))) return;
          pushUndo(bd, list.map((e) => { const c = clean(e.cl); return [e.id, c.x, c.y]; }));
          list.forEach((e) => put(e, {}, { x: -1, y: -1 }));
          view.auto = true;
          view.ok = false;
          T.renderTab();
        }, 'Põe os cartões deste quadro em ordem, em colunas'),
        gm() && tool('screen-share', 'Chamar todos ao quadro', () => { if (bdHidden(bd)) return api.toast('Este quadro está escondido dos jogadores. Mostre o quadro antes'); const r = board.getBoundingClientRect(); api.send({ t: 'goto', tab: 'invest', bd, v: r.width ? { cx: Math.round((r.width / 2 - view.x) / view.z), cy: Math.round((r.height / 2 - view.y) / view.z), w: Math.round(r.width / view.z), h: Math.round(r.height / view.z) } : undefined }); api.toast('Todos foram levados a este quadro, na mesma região e zoom'); }, 'Abre este quadro na tela dos jogadores, mostrando a mesma região que você está vendo'),
        gm() && pnRecs().length ? h('select', { class: 'rt-sel op-peek', title: 'Ver as anotações e os fios que os jogadores fizeram', onchange: (ev) => { S.invPeek = ev.target.value; T.renderTab(); } },
          h('option', { value: '' }, 'Anotações dos jogadores: não mostrar'), h('option', { value: '*', selected: S.invPeek === '*' }, 'Anotações de todos'),
          pnRecs().map((r) => h('option', { value: r.uid, selected: S.invPeek === r.uid }, `Anotações de ${T.userName(r.uid)}`))) : null,
        P.troca(),
        h('span', 'op-inv-count', `${allList.filter((x) => st(x) === 'rev' && !clean(x.cl).pi).length} revelada(s)${allList.some((x) => st(x) === 'lock') ? ` · ${allList.filter((x) => st(x) === 'lock').length} trancada(s)` : ''}`)),
      winBtns,
      list.length && !slim ? h('small', 'op-inv-hint', gm()
        ? 'Arraste o fundo para mover e use a roda (ou a pinça) para dar zoom. Arraste os cartões para organizar (no celular, segure e arraste) e o nome de um grupo para mover o grupo. Todos veem os cartões onde você deixar.'
        : 'Arraste o fundo para mover o quadro e use a roda do mouse (ou a pinça) para dar zoom.') : null);
    if (S.invLink && !list.some((e) => e.id === S.invLink)) S.invLink = '';
    const linking = !gm() && S.invLink ? h('div', 'op-linkbar', ic('link'), h('span', null, `Escolha outra pista para ligar a "${titleFor(all().find((x) => x.id === S.invLink))}"`), btn('rt-chip', 'x', 'Cancelar', () => { S.invLink = ''; T.renderTab(); })) : null;
    if (linking) board.classList.add('linking');
    // busca e filtro: o que não combina fica apagado (os cartões não mudam de lugar)
    const F = () => (S.invF ||= { q: '', cat: '', st: '' });
    const searchText = (e) => {
      const cl = clean(e.cl);
      if (!gm() && cl.st === 'lock') return `pista trancada ${cl.cat}`;
      return [e.title, semMarcas(e.text), cl.cat, cl.gp, ...Object.values(cl.f || {})].join(' ');
    };
    const norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const matches = (e) => {
      const f = F(), cl = clean(e.cl);
      if (f.cat && cl.cat !== f.cat) return false;
      if (f.st && cl.st !== f.st) return false;
      const q = norm(f.q).trim();
      return !q || norm(searchText(e)).includes(q);
    };
    const countEl = h('span', 'op-filter-n');
    function applyFilter() {
      const f = F();
      const on = !!(f.q.trim() || f.cat || f.st);
      world.classList.toggle('filtering', on);
      const by = new Map(list.map((e) => [e.id, e]));
      let n = 0;
      world.querySelectorAll('.op-clue').forEach((c) => {
        const e = by.get(c.dataset.id);
        const ok = !e || matches(e);
        c.classList.toggle('dim', on && !ok);
        if (on && ok) n++;
      });
      countEl.textContent = on ? `${n} de ${list.length}` : '';
    }
    const filterRow = allList.length ? h('div', 'op-filter',
      ic('search'),
      h('input', { class: 'rt-in', type: 'search', placeholder: 'Buscar pista, pessoa, lugar…', value: F().q, maxLength: 60, oninput: (ev) => { F().q = ev.target.value; applyFilter(); drawMini(); } }),
      h('select', { class: 'rt-sel', title: 'Filtrar pelo tipo', onchange: (ev) => { F().cat = ev.target.value; applyFilter(); drawMini(); } },
        h('option', { value: '' }, 'Todos os tipos'), [...CATS, PONTO, NOTE].map((c) => h('option', { value: c, selected: F().cat === c }, c))),
      gm() && h('select', { class: 'rt-sel', title: 'Filtrar pelo estado', onchange: (ev) => { F().st = ev.target.value; applyFilter(); drawMini(); } },
        [['', 'Todos os estados'], ['hid', 'Ocultas'], ['lock', 'Trancadas'], ['rev', 'Reveladas']].map(([k, n]) => h('option', { value: k, selected: F().st === k }, n))),
      countEl,
      (F().q || F().cat || F().st) && btn('rt-chip', 'x', 'Limpar', () => { S.invF = { q: '', cat: '', st: '' }; T.renderTab(); }, 'Tirar a busca e os filtros')) : null;

    // minimapa: o quadro todo em miniatura, com o retângulo do que está na tela; clicar ou arrastar leva a vista até lá
    const mm = { sc: 150 / WORLD_W };
    function miniRect() {
      const v = mini.querySelector('.op-mini-v');
      const r = board.getBoundingClientRect();
      if (!v || !r.width) return;
      Object.assign(v.style, { left: (-view.x / view.z) * mm.sc + 'px', top: (-view.y / view.z) * mm.sc + 'px', width: (r.width / view.z) * mm.sc + 'px', height: (r.height / view.z) * mm.sc + 'px' });
    }
    function drawMini() {
      mini.hidden = S.invMini === false || (!list.length && !bg);
      if (mini.hidden) return;
      const wh = Math.max(world.offsetHeight, 200);
      mm.sc = Math.min(150 / WORLD_W, 100 / wh);
      Object.assign(mini.style, { width: WORLD_W * mm.sc + 'px', height: wh * mm.sc + 'px' });
      mini.querySelectorAll('.op-mini-c').forEach((n) => n.remove());
      const v = mini.querySelector('.op-mini-v');
      world.querySelectorAll('.op-clue').forEach((c) => {
        const d = h('i', { class: 'op-mini-c ' + (c.classList.contains('lock') ? 'lock' : c.classList.contains('hid') ? 'hid' : 'rev') + (c.classList.contains('dim') ? ' dim' : '') });
        Object.assign(d.style, { left: c.offsetLeft * mm.sc + 'px', top: c.offsetTop * mm.sc + 'px', width: Math.max(3, c.offsetWidth * mm.sc) + 'px', height: Math.max(3, c.offsetHeight * mm.sc) + 'px' });
        mini.insertBefore(d, v);
      });
      miniRect();
    }
    mini.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      mini.setPointerCapture(ev.pointerId);
      const go = (e2) => {
        const rr = mini.getBoundingClientRect(), br = board.getBoundingClientRect();
        view.x = br.width / 2 - ((e2.clientX - rr.left) / mm.sc) * view.z;
        view.y = br.height / 2 - ((e2.clientY - rr.top) / mm.sc) * view.z;
        view.auto = false;
        ctl.apply();
      };
      go(ev);
      const up = () => { mini.removeEventListener('pointermove', go); mini.removeEventListener('pointerup', up); mini.removeEventListener('pointercancel', up); };
      mini.addEventListener('pointermove', go);
      mini.addEventListener('pointerup', up);
      mini.addEventListener('pointercancel', up);
    });
    // Ctrl+Z desfaz o último movimento de cartões (o Mestre, com o foco no quadro)
    board.addEventListener('pointerdown', () => board.focus({ preventScroll: true }));
    board.addEventListener('keydown', (ev) => {
      if (gm() && (ev.ctrlKey || ev.metaKey) && !ev.shiftKey && ev.key.toLowerCase() === 'z') { ev.preventDefault(); undo(bd); }
    });

    const scroll = body.querySelector('.op-invest')?.scrollTop || 0;
    fill(body, h('div', 'op-invest' + (slim ? ' slim' : ''), head, slim ? h('div', 'op-inv-row', boardRow, filterRow) : [boardRow, filterRow], linking, board));
    const ctl = bindView(board, world, view, list, () => { layout(world, list); strings(world, list); applyFilter(); drawMini(); }, miniRect);
    redraw();
    if (scroll) body.querySelector('.op-invest').scrollTop = scroll;
    const ro = new ResizeObserver(() => {
      if (!board.isConnected) return ro.disconnect();
      const r = board.getBoundingClientRect();
      const same = Math.abs(r.width - view.vw) < 1 && Math.abs(r.height - view.vh) < 1;
      if (applyFocus()) return drawMini();
      if (view.auto && !same) ctl.fit(); else ctl.apply();
      drawMini();
    });
    ro.observe(board);
    world.querySelectorAll('img').forEach((i) => i.addEventListener('load', redraw));
    setTimeout(() => { if (board.isConnected) { redraw(); view.ok = true; } }, 400);
  };
  return hooks;
}
