// Cena de investigação: quadros de pistas. O Mestre cria cartões de pista e escolhe o que cada um faz:
// "oculta" (só ele vê), "trancada" (os jogadores veem um cartão fechado e precisam passar num teste) ou "revelada".
// Cada cartão pode ter campos extras do tipo, uma camada extra que só abre com um teste, fios com rótulo e cor,
// um grupo (faixa com nome que se move junto) e fica num dos quadros da cena.
// Cada pista é uma entrada do Diário (tipo "pista"), então o que foi revelado fica guardado lá. Quando um jogador
// passa no teste de uma pista trancada, o app do Mestre revela a pista sozinho (e conta no registro da mesa).
import * as O from './rules.js';
import { cleanClue } from '../backup.js';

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

export function installInvest(T, hooks, V, U) {
  const { h, api, S, ic, btn, me, fill } = T;
  const gm = () => T.isGm();
  const fld = (label, node, cls = '') => h('label', 'op-fld ' + cls, h('span', null, label), node);
  const seg = (items, cur, on) => h('div', 'op-seg', items.map(([id, l]) => h('button', { type: 'button', class: 'op-segb' + (cur === id ? ' on' : ''), onclick: () => on(id) }, l)));

  const sceneOf = () => T.state().inv || { title: '', intro: '' };
  const boardsOf = () => [{ id: 'main', name: 'Principal', hid: !!sceneOf().mainHid }, ...(sceneOf().boards || []).filter((b) => b.id !== 'main' && b.id && b.name)];
  const bdHidden = (id) => !!boardsOf().find((b) => b.id === id)?.hid;
  const all = () => T.recs('rpgd').filter((e) => !e.del && e.t === 'pista' && T.cpOf(e) === S.cp).sort((a, b) => (a.ts || 0) - (b.ts || 0));
  const st = (e) => clean(e.cl).st;
  const bdOf = (e) => clean(e.cl).bd || 'main';
  // o que cada pessoa vê: o Mestre tudo; os jogadores só o que está trancado ou revelado para eles
  // (um quadro escondido pelo Mestre some inteiro da tela dos jogadores)
  const seen = (e) => gm() || (!bdHidden(bdOf(e)) && (st(e) === 'lock' || (st(e) === 'rev' && e.rev && (!e.to?.length || e.to.includes(me.id)))));
  const visible = () => all().filter(seen);
  hooks.investVisible = () => gm() || visible().length > 0;
  hooks.investBadge = () => (gm() ? 0 : visible().filter((e) => st(e) === 'lock' && !mine(e).length).length);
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
      h('textarea', { class: 'rt-in', rows: 5, maxLength: 500, placeholder: 'O que você acha, suspeitas, perguntas…', oninput: (ev) => (v.text = ev.target.value) }, v.text),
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

  // ---------------------------------------------------------- editor da pista (Mestre)
  function edit(e) {
    const cl0 = clean(e?.cl);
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
        fld('O que os agentes descobrem', h('textarea', { class: 'rt-in', rows: 5, maxLength: 3000, placeholder: 'O texto que aparece quando a pista é revelada', oninput: (ev) => (v.text = ev.target.value) }, v.text)),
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
          v.lay.on && fld('O que o teste revela', h('textarea', { class: 'rt-in', rows: 4, maxLength: 2000, placeholder: 'A parte que só abre quando alguém passa no teste', oninput: (ev) => (v.lay.text = ev.target.value) }, v.lay.text)),
          v.lay.on && h('div', 'op-grid3',
            fld('Perícia do teste', h('select', { class: 'rt-sel', onchange: (ev) => (v.lay.sk = ev.target.value) }, SK_PICK.map((id) => h('option', { value: id, selected: v.lay.sk === id }, O.SK_BY[id].n)))),
            fld('DT', h('input', { class: 'rt-in', type: 'number', min: 1, max: 99, value: v.lay.df, oninput: (ev) => (v.lay.df = O.clamp(+ev.target.value || 12, 1, 99)) })))),
        others.length ? h('div', 'op-fld', h('span', null, 'Ligada a (fio vermelho no quadro)'),
          h('div', 'op-chips', others.map((x) => h('button', { type: 'button', class: 'op-chip' + (v.lk.has(x.id) ? ' on' : ''), onclick: () => { if (v.lk.has(x.id)) { v.lk.delete(x.id); delete v.lkx[x.id]; } else if (v.lk.size < 8) v.lk.add(x.id); draw(); } }, x.title)))) : null,
        v.lk.size ? h('div', 'op-fld', h('span', null, 'Fios: rótulo e cor (opcional)'),
          [...v.lk].map((id) => {
            const o = all().find((x) => x.id === id);
            const lx = v.lkx[id] || {};
            return h('div', 'op-linkrow',
              h('b', null, o?.title || 'Pista'),
              h('input', { class: 'rt-in', maxLength: 20, placeholder: 'rótulo, ex.: suspeita', value: lx.l || '', oninput: (ev) => (v.lkx[id] = { ...(v.lkx[id] || {}), l: ev.target.value }) }),
              h('div', 'op-chips', LINE_COLORS.map(([c, n]) => h('button', { type: 'button', class: 'op-chip' + (lx.c === c ? ' on' : ''), title: n, onclick: () => { v.lkx[id] = { ...(v.lkx[id] || {}), c: lx.c === c ? '' : c }; draw(); } }, h('i', { class: 'op-swatch', style: { background: c } })))));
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
    const fs = (FIELDS[cl.cat] || []).filter(([k]) => cl.f[k]).map(([k, l]) => h('div', 'op-clue-f', h('b', null, l + ': '), cl.f[k]));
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
  function card(e) {
    const cl = clean(e.cl);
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
    const tags = [cl.cat && h('span', 'op-clue-cat', cl.cat), gm() && cl.st === 'hid' && h('span', 'op-clue-stamp', ic('eye-off'), 'Só você vê'), gm() && locked && h('span', 'op-clue-stamp lock', ic('lock'), 'Trancada')].filter(Boolean);
    const fields = (FIELDS[cl.cat] || []).filter(([k]) => cl.f[k]).map(([k, l]) => h('div', 'op-clue-f', h('b', null, l + ': '), cl.f[k]));
    const el = h('article', { class: `op-clue ${cl.st}${gm() ? ' gm' : ''}`, 'data-id': e.id, style: { '--rot': rot + 'deg', '--pin': pinColor(e) } },
      h('i', 'op-pin'),
      tags.length ? h('div', 'op-clue-tags', tags) : null,
      locked && !gm()
        ? h('div', 'op-clue-lock', ic('lock'), h('b', null, 'Pista trancada'), h('small', null, sk ? `Teste de ${sk.n}${cl.df && !cl.hide ? ` · DT ${cl.df}` : ''}` : 'Pede um teste'))
        : h('div', 'op-clue-body',
          e.img && V.fileImg(e.img, api.gm(), 'op-clue-img', ''),
          h('b', 'op-clue-t', e.title),
          fields.length ? h('div', 'op-clue-fs', fields) : null,
          e.text && h('p', 'op-clue-x', e.text.length > 150 ? e.text.slice(0, 150) + '…' : e.text),
          open && h('div', 'op-clue-layer', h('small', null, 'Mais a descobrir'), h('p', 'op-clue-x', lay.text))),
      metas.length ? h('small', 'op-clue-meta', ic('search'), metas.join(' · ')) : null,
      ...notesOf(e).map(([uid, t]) => h('div', { class: 'op-pnote', style: { '--pc': userColor(uid) } }, gm() && h('b', null, T.userName(uid)), h('span', null, t))),
      h('div', 'op-clue-act',
        locked && !gm() && btn('rt-btn primary sm', 'search', tries.length ? 'Tentar de novo' : 'Investigar', () => investigate(e), cl.once ? 'Só uma tentativa por agente' : ''),
        locked && !gm() && tries.length ? h('span', { class: 'rt-tag ' + (tries[tries.length - 1].d.ok ? 'good' : 'bad') }, tries[tries.length - 1].d.ok ? 'Passou' : 'Falhou') : null,
        lay && !gm() && !open && btn('rt-btn sm', 'search', 'Aprofundar', () => investigate(e, true), `Teste de ${laySk?.n || '—'} · DT ${lay.df}`),
        cl.st === 'rev' && btn('rt-chip', 'book', 'Abrir', () => T.showHandout?.(e.id)),
        gm() && cl.st !== 'rev' && btn('rt-chip', 'eye', 'Revelar', () => reveal(e), 'Abre a pista para todos agora'),
        gm() && cl.st === 'rev' && btn('rt-chip', 'eye-off', 'Esconder', () => put(e, {}, { st: 'hid' }), 'Volta a ficar só com você'),
        gm() && cl.st === 'hid' && btn('rt-chip', 'lock', 'Trancar', () => put(e, {}, { st: 'lock', sk: cl.sk || 'investigacao', df: cl.df || 12, lt: Date.now() }), 'Os jogadores passam a ver o cartão fechado'),
        !gm() && btn('rt-chip', 'pencil', myPn().n[e.id] ? 'Nota' : 'Anotar', () => noteBox(e), 'Sua anotação sobre esta pista (só você vê)'),
        !gm() && btn('rt-chip' + (S.invLink === e.id ? ' on' : ''), 'link', S.invLink === e.id ? 'Escolha a outra' : 'Ligar', () => { S.invLink = S.invLink === e.id ? '' : e.id; T.renderTab(); }, 'Ligar esta pista a outra com um fio seu'),
        gm() && btn('rt-chip', 'pencil', null, () => edit(e), 'Editar')));
    if (!gm() && S.invLink && S.invLink !== e.id) el.addEventListener('click', (ev) => {
      if (ev.target.closest('button')) return;
      ev.stopPropagation();
      const a = all().find((x) => x.id === S.invLink);
      if (a) linkBox(a, e);
    }, true);
    if (S.invLink === e.id) el.classList.add('linksrc');
    if (cl.st === 'rev' || gm()) el.querySelector('.op-clue-body')?.addEventListener('click', (ev) => { if (!ev.target.closest('button') && !el.dataset.moved) T.showHandout?.(e.id); });
    return el;
  }

  // ---------------------------------------------------------- fios (com rótulo e cor)
  function strings(board, list) {
    board.querySelector('.op-strings')?.remove();
    const br = board.getBoundingClientRect();
    if (!br.width) return;
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'op-strings');
    svg.setAttribute('width', board.scrollWidth);
    svg.setAttribute('height', board.scrollHeight);
    const pos = new Map();
    board.querySelectorAll('.op-clue').forEach((c) => {
      const r = c.getBoundingClientRect();
      pos.set(c.dataset.id, [r.left - br.left + board.scrollLeft + r.width / 2, r.top - br.top + board.scrollTop + 12]);
    });
    const byId = new Map(list.map((e) => [e.id, clean(e.cl)]));
    const done = new Set();
    for (const e of list) {
      for (const to of clean(e.cl).lk) {
        const a = pos.get(e.id), b = pos.get(to);
        const key = [e.id, to].sort().join('|');
        if (!a || !b || done.has(key)) continue;
        done.add(key);
        // o rótulo e a cor vêm de quem desenhou o fio (ou do outro lado, se só ele tiver)
        const lx = byId.get(e.id)?.lkx?.[to] || byId.get(to)?.lkx?.[e.id] || {};
        const col = lx.c || '#c01822';
        const sag = 18 + Math.min(40, Math.hypot(a[0] - b[0], a[1] - b[1]) / 8);
        const cy = Math.max(a[1], b[1]) + sag;
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', `M${a[0]},${a[1]} Q${(a[0] + b[0]) / 2},${cy} ${b[0]},${b[1]}`);
        p.style.stroke = col;
        svg.append(p);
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
    board.prepend(svg);
  }

  // ---------------------------------------------------------- posição, arrastar e grupos
  // Cada cartão guarda x (0 a 1 da largura livre do quadro) e y (pixels). Cartão sem lugar entra na primeira vaga livre.
  function layout(board, list) {
    const W = board.clientWidth;
    board.querySelectorAll('.op-grp').forEach((n) => n.remove());
    const cards = [...board.querySelectorAll('.op-clue')];
    if (!W || !cards.length) return;
    const small = W < 500;
    const pad = small ? 10 : 24, gap = small ? 12 : 24;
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
    board.style.minHeight = Math.max(360, end + pad + 14) + 'px';
    frames(board, list);
  }
  // grupo: faixa tracejada com o nome, em volta dos cartões do mesmo grupo
  function frames(board, list) {
    const groups = new Map();
    for (const e of list) {
      const g = clean(e.cl).gp;
      const c = g && board.querySelector(`.op-clue[data-id="${e.id}"]`);
      if (!c) continue;
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(c);
    }
    for (const [name, els] of groups) {
      const L = Math.min(...els.map((c) => c.offsetLeft)), T0 = Math.min(...els.map((c) => c.offsetTop));
      const R = Math.max(...els.map((c) => c.offsetLeft + c.offsetWidth)), B = Math.max(...els.map((c) => c.offsetTop + c.offsetHeight));
      const label = h('span', { class: 'op-grp-t', title: gm() ? 'Arraste pelo nome para mover o grupo inteiro' : '' }, name);
      const fr = h('div', { class: 'op-grp', 'data-grp': name, style: { left: L - 14 + 'px', top: T0 - 40 + 'px', width: R - L + 28 + 'px', height: B - T0 + 54 + 'px' } }, label);
      board.prepend(fr);
      if (gm()) enableGroupDrag(label, fr, els, board, list);
    }
  }
  // guarda o lugar dos cartões: os que ainda estavam sem lugar (auto) e os indicados em "els"
  function savePlaces(board, list, els = []) {
    const free = Math.max(1, board.clientWidth - (board.querySelector('.op-clue')?.offsetWidth || 0));
    const extra = new Set(els);
    const ups = [];
    board.querySelectorAll('.op-clue').forEach((c) => {
      const e = list.find((x) => x.id === c.dataset.id);
      if (!e) return;
      if (c.dataset.auto !== '1' && !extra.has(c)) return;
      ups.push([e, { x: clamp(c.offsetLeft / free, 0, 1), y: clamp(c.offsetTop, 0, 6000) }]);
    });
    ups.forEach(([e, p]) => put(e, {}, p));
  }
  function enableGroupDrag(label, fr, els, board, list) {
    label.addEventListener('pointerdown', (ev) => {
      if (ev.button > 0) return;
      ev.preventDefault();
      const sx = ev.clientX, sy = ev.clientY;
      const starts = els.map((c) => [c, c.offsetLeft, c.offsetTop]);
      const fl = fr.offsetLeft, ft = fr.offsetTop;
      const minL = Math.min(...starts.map((s) => s[1])), maxR = Math.max(...starts.map((s) => s[1] + els[0].offsetWidth));
      const minT = Math.min(...starts.map((s) => s[2]));
      let on = false;
      const move = (m) => {
        let dx = m.clientX - sx, dy = m.clientY - sy;
        if (!on && Math.hypot(dx, dy) < 5) return;
        on = true;
        // o grupo não sai do quadro (nem pela esquerda, nem pela direita, nem por cima)
        dx = clamp(dx, 14 - minL, board.clientWidth - 14 - maxR);
        dy = Math.max(dy, 40 - minT);
        starts.forEach(([c, l, t]) => { c.style.left = l + dx + 'px'; c.style.top = t + dy + 'px'; c.dataset.moved = '1'; });
        fr.style.left = fl + dx + 'px';
        fr.style.top = ft + dy + 'px';
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        if (!on) return;
        setTimeout(() => starts.forEach(([c]) => delete c.dataset.moved), 120);
        savePlaces(board, list, els);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    });
  }
  function enableDrag(board, list, redraw) {
    board.querySelectorAll('.op-clue').forEach((c) => {
      c.addEventListener('pointerdown', (ev) => {
        if (ev.button > 0 || ev.target.closest('button, input, textarea, select, a')) return;
        const touch = ev.pointerType !== 'mouse';
        const sx = ev.clientX, sy = ev.clientY, left0 = c.offsetLeft, top0 = c.offsetTop;
        let on = false, timer = 0;
        const start = () => {
          on = true;
          c.classList.add('dragging');
          try { c.setPointerCapture(ev.pointerId); } catch { /* o ponteiro já saiu */ }
        };
        const stop = () => {
          clearTimeout(timer);
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          window.removeEventListener('pointercancel', up);
          window.removeEventListener('touchmove', noScroll);
        };
        const noScroll = (t) => { if (on && t.cancelable) t.preventDefault(); };
        const move = (m) => {
          const dx = m.clientX - sx, dy = m.clientY - sy;
          if (!on) {
            if (Math.hypot(dx, dy) < (touch ? 9 : 5)) return;
            if (touch) return stop(); // no celular, mexer antes de segurar é rolar a tela
            start();
          }
          m.preventDefault();
          const free = Math.max(0, board.clientWidth - c.offsetWidth);
          const ny = clamp(top0 + dy, 0, 6000);
          c.style.left = clamp(left0 + dx, 0, free) + 'px';
          c.style.top = ny + 'px';
          board.style.minHeight = Math.max(parseFloat(board.style.minHeight) || 0, ny + c.offsetHeight + 24) + 'px';
          strings(board, list);
        };
        const up = () => {
          stop();
          if (!on) return;
          c.classList.remove('dragging');
          c.dataset.moved = '1';
          setTimeout(() => { delete c.dataset.moved; }, 120);
          savePlaces(board, list, [c]);
          redraw();
        };
        window.addEventListener('pointermove', move, { passive: false });
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', up);
        window.addEventListener('touchmove', noScroll, { passive: false });
        if (touch) timer = setTimeout(start, 280); // segurar um instante e então arrastar
      });
    });
  }

  // ---------------------------------------------------------- a tela
  hooks.renderInvest = (body) => {
    autoReveal();
    const sc = sceneOf();
    const allList = visible();
    let bd = curBd();
    if (!gm() && bdHidden(bd)) bd = boardsOf().find((b) => !b.hid && allList.some((e) => bdOf(e) === b.id))?.id || 'main';
    const count = (b) => allList.filter((e) => bdOf(e) === b.id).length;
    const list = allList.filter((e) => bdOf(e) === bd);
    const board = h('div', 'op-board', list.length ? list.map(card) : h('div', 'op-board-empty', ic('search'), h('b', null, gm() ? 'Nenhuma pista neste quadro' : 'Nada para investigar por enquanto'), h('span', null, gm() ? 'Crie cartões de pista: oculta, trancada (pede um teste) ou já revelada. Os revelados vão para o Diário.' : 'Quando o Mestre abrir uma investigação, os cartões aparecem aqui.')));
    const redraw = () => { layout(board, list); strings(board, list); };
    const shownBoards = boardsOf().filter((b) => gm() || (!b.hid && (count(b) > 0 || b.id === bd)));
    const boardRow = (gm() || shownBoards.length > 1) && h('div', 'op-boards',
      shownBoards.map((b) => h('button', { type: 'button', class: 'op-bd' + (b.id === bd ? ' on' : '') + (gm() && b.hid ? ' hid' : ''), title: gm() && b.hid ? 'Os jogadores não veem este quadro' : '', onclick: () => { S.invBd = b.id; T.renderTab(); } }, gm() && b.hid ? ic('eye-off') : null, b.name, h('em', null, String(count(b))))),
      gm() && btn('rt-chip', 'plus', 'Novo quadro', () => askName('Novo quadro', '', (name) => {
        const id = Math.random().toString(36).slice(2, 8);
        S.invBd = id;
        saveBoards([...(sceneOf().boards || []).filter((b) => b.id !== 'main'), { id, name }]);
      })),
      gm() && btn('rt-chip' + (bdHidden(bd) ? ' on' : ''), bdHidden(bd) ? 'eye-off' : 'eye', bdHidden(bd) ? 'Escondido dos jogadores' : 'Jogadores veem', () => {
        const hid = !bdHidden(bd);
        if (bd === 'main') { T.putState({ inv: { ...sceneOf(), mainHid: hid } }); T.renderTab(); } else saveBoards((sceneOf().boards || []).map((b) => (b.id === bd ? { ...b, hid } : b)));
      }, 'Escolhe se os jogadores veem este quadro (as pistas trancadas e reveladas dele)'),
      gm() && bd !== 'main' && btn('rt-chip', 'pencil', null, () => askName('Renomear quadro', boardsOf().find((b) => b.id === bd)?.name, (name) => saveBoards((sceneOf().boards || []).map((b) => (b.id === bd ? { ...b, name } : b)))), 'Renomear este quadro'),
      gm() && bd !== 'main' && btn('rt-chip', 'trash-2', null, async () => {
        if (all().some((e) => bdOf(e) === bd)) return api.toast('Mova ou apague as pistas deste quadro antes');
        if (!(await window.askConfirm('Apagar este quadro?', { ok: 'Apagar', danger: true }))) return;
        S.invBd = 'main';
        saveBoards((sceneOf().boards || []).filter((b) => b.id !== bd));
      }, 'Apagar este quadro (precisa estar vazio)'));
    const head = h('div', 'op-inv-h',
      h('div', 'op-inv-t',
        gm()
          ? [h('input', { class: 'op-inv-title', value: sc.title || '', maxLength: 60, placeholder: 'Nome da cena de investigação', onchange: (ev) => T.putState({ inv: { ...sceneOf(), title: ev.target.value.slice(0, 60) } }) }),
            h('textarea', { class: 'op-inv-intro', rows: 2, maxLength: 400, placeholder: 'Abertura para os jogadores: onde estão, o que veem, o que procuram…', onchange: (ev) => T.putState({ inv: { ...sceneOf(), intro: ev.target.value.slice(0, 400) } }) }, sc.intro || '')]
          : [h('b', 'op-inv-title ro', sc.title || 'Investigação'), sc.intro ? h('p', 'op-inv-intro ro', sc.intro) : null]),
      h('div', 'op-inv-btns',
        gm() && btn('rt-btn primary', 'plus', 'Nova pista', () => edit(null)),
        gm() && btn('rt-btn ghost', 'refresh', 'Arrumar quadro', async () => {
          if (!list.length || !(await window.askConfirm('Arrumar todos os cartões deste quadro em colunas? Os lugares que você escolheu serão refeitos.', { ok: 'Arrumar' }))) return;
          list.forEach((e) => put(e, {}, { x: -1, y: -1 }));
          T.renderTab();
        }, 'Põe os cartões deste quadro em ordem, em colunas'),
        gm() && btn('rt-btn ghost', 'screen-share', 'Chamar todos ao quadro', () => { if (bdHidden(bd)) return api.toast('Este quadro está escondido dos jogadores. Mostre o quadro antes'); api.send({ t: 'goto', tab: 'invest', bd }); api.toast('Todos foram levados a este quadro'); }, 'Abre este quadro na tela dos jogadores'),
        gm() && pnRecs().length ? h('select', { class: 'rt-sel op-peek', title: 'Ver as anotações e os fios que os jogadores fizeram', onchange: (ev) => { S.invPeek = ev.target.value; T.renderTab(); } },
          h('option', { value: '' }, 'Anotações dos jogadores: não mostrar'), h('option', { value: '*', selected: S.invPeek === '*' }, 'Anotações de todos'),
          pnRecs().map((r) => h('option', { value: r.uid, selected: S.invPeek === r.uid }, `Anotações de ${T.userName(r.uid)}`))) : null,
        h('span', 'op-inv-count', `${allList.filter((x) => st(x) === 'rev').length} revelada(s)${allList.some((x) => st(x) === 'lock') ? ` · ${allList.filter((x) => st(x) === 'lock').length} trancada(s)` : ''}`)),
      gm() && list.length ? h('small', 'op-inv-hint', 'Arraste os cartões para organizar (no celular, segure um instante e arraste). Arraste pelo nome de um grupo para mover o grupo inteiro. Todos veem os cartões onde você deixar.') : null);
    if (S.invLink && !list.some((e) => e.id === S.invLink)) S.invLink = '';
    const linking = !gm() && S.invLink ? h('div', 'op-linkbar', ic('link'), h('span', null, `Escolha outra pista para ligar a "${titleFor(all().find((x) => x.id === S.invLink))}"`), btn('rt-chip', 'x', 'Cancelar', () => { S.invLink = ''; T.renderTab(); })) : null;
    if (linking) board.classList.add('linking');
    fill(body, h('div', 'op-invest', head, boardRow, linking, board));
    redraw();
    if (gm()) enableDrag(board, list, redraw);
    new ResizeObserver(redraw).observe(board);
    board.querySelectorAll('img').forEach((i) => i.addEventListener('load', redraw));
    setTimeout(redraw, 400);
  };
  return hooks;
}
