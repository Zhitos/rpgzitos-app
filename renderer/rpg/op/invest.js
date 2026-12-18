// Cena de investigação: um quadro de pistas. O Mestre cria cartões de pista e escolhe o que cada um faz:
// "oculta" (só ele vê), "trancada" (os jogadores veem um cartão fechado e precisam passar num teste) ou "revelada".
// Cada pista é uma entrada do Diário (tipo "pista"), então o que foi revelado fica guardado lá. Quando um jogador
// passa no teste de uma pista trancada, o app do Mestre revela a pista sozinho (e conta no registro da mesa).
import * as O from './rules.js';
import { cleanClue } from '../backup.js';

const CATS = ['Pessoa', 'Local', 'Objeto', 'Documento', 'Testemunho', 'Símbolo'];
const SK_PICK = ['investigacao', 'percepcao', 'ocultismo', 'tecnologia', 'ciencias', 'atualidades', 'medicina', 'intuicao', 'diplomacia', 'religiao', 'tatica', 'profissao', 'sobrevivencia'];
const clean = (cl) => ({ ...cleanClue(cl), once: !!cl?.once, lt: Number.isFinite(+cl?.lt) ? +cl.lt : 0 });
const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export function installInvest(T, hooks, V, U) {
  const { h, api, S, ic, btn, me, fill } = T;
  const gm = () => T.isGm();

  const all = () => T.recs('rpgd').filter((e) => !e.del && e.t === 'pista' && T.cpOf(e) === S.cp).sort((a, b) => (a.ts || 0) - (b.ts || 0));
  const st = (e) => clean(e.cl).st;
  // o que cada pessoa vê: o Mestre tudo; os jogadores só o que está trancado ou revelado para eles
  const seen = (e) => gm() || st(e) === 'lock' || (st(e) === 'rev' && e.rev && (!e.to?.length || e.to.includes(me.id)));
  const visible = () => all().filter(seen);
  hooks.investVisible = () => gm() || visible().length > 0;
  hooks.investBadge = () => (gm() ? 0 : all().filter((e) => st(e) === 'lock' && !mine(e).length).length);
  const attempts = (e) => T.recs('rpgr').filter((r) => r.d?.clue === e.id && (r.ts || 0) > (clean(e.cl).lt || 0));
  const mine = (e) => attempts(e).filter((r) => r.uid === me.id);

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
  function investigate(e) {
    const cl = clean(e.cl);
    const c = T.myChar();
    if (!c) return api.toast('Crie ou escolha o seu agente na aba Ficha');
    if (cl.once && mine(e).length) return api.toast('Cada agente só tem uma tentativa nesta pista');
    const inf = T.infos().find((i) => i.char?.id === c.id) || null;
    const sk = O.derive(c.d).sk[cl.sk];
    if (!sk) return api.toast('O Mestre não escolheu a perícia desta pista');
    if (!sk.can) return api.toast(`${sk.n} só pode ser usada por quem é treinado`);
    const parts = [];
    if (sk.grau) parts.push({ l: O.GRAUS[sk.grau], v: O.grauBonus(sk.grau) });
    if (sk.pen) parts.push({ l: 'Carga', v: -sk.pen });
    const d = hooks.roll20({ label: `Investigar · ${sk.n}`, sub: (p) => `${O.AT_BY[sk.at].s} ${p.dice.length}d20${p.worst ? ' (pior)' : ''}`, n: sk.dice, parts, df: cl.df || undefined, tok: inf });
    d.clue = e.id;
    if (cl.hide) d.hdt = 1;
    T.log(d, false);
    T.renderDock?.();
    if (d.ok === false) api.toast('Não deu desta vez');
  }

  // ---------------------------------------------------------- editor da pista (Mestre)
  function edit(e) {
    const cl0 = clean(e?.cl);
    const v = { title: e?.title || '', text: e?.text || '', img: e?.img || '', cat: cl0.cat, st: cl0.st, sk: cl0.sk || 'investigacao', df: cl0.df || 12, hide: cl0.hide, once: cl0.once, lk: new Set(cl0.lk) };
    const others = all().filter((x) => x.id !== e?.id);
    const box = h('div', 'op-hbform op-clform');
    const m = T.modal(e ? 'Editar pista' : 'Nova pista', box, { wide: true });
    m.el.classList.add('op-hbov');
    const fld = (label, node, cls = '') => h('label', 'op-fld ' + cls, h('span', null, label), node);
    const seg = (items, cur, on) => h('div', 'op-seg', items.map(([id, l]) => h('button', { type: 'button', class: 'op-segb' + (cur === id ? ' on' : ''), onclick: () => on(id) }, l)));
    const draw = () => fill(box,
      h('div', 'op-hbscroll',
        h('div', 'op-row2', fld('Título', h('input', { class: 'rt-in', value: v.title, maxLength: 80, placeholder: 'Ex.: Chave encontrada no cofre', oninput: (ev) => (v.title = ev.target.value) }), 'grow'),
          h('div', 'op-fld', h('span', null, 'Tipo'), h('div', 'op-chips', CATS.map((c) => h('button', { type: 'button', class: 'op-chip' + (v.cat === c ? ' on' : ''), onclick: () => { v.cat = v.cat === c ? '' : c; draw(); } }, c))))),
        fld('O que os agentes descobrem', h('textarea', { class: 'rt-in', rows: 6, maxLength: 3000, placeholder: 'O texto que aparece quando a pista é revelada', oninput: (ev) => (v.text = ev.target.value) }, v.text)),
        h('div', 'op-symrow',
          h('div', 'op-symprev wide', v.img ? V.fileImg(v.img, e?.uid || me.id, 'op-clue-img', '') : h('span', 'op-symnone', 'sem imagem')),
          h('div', 'op-symact', btn('rt-btn ghost sm', 'image', v.img ? 'Trocar imagem' : 'Anexar imagem', () => T.pickImage((id) => { v.img = id; draw(); }, 4), 'Foto, mapa ou documento da pista'), v.img && btn('rt-chip', 'x', 'Tirar', () => { v.img = ''; draw(); }))),
        h('div', 'op-fld', h('span', null, 'Estado da pista'),
          seg([['hid', 'Oculta'], ['lock', 'Trancada (pede um teste)'], ['rev', 'Revelada']], v.st, (id) => { v.st = id; draw(); }),
          h('small', 'muted', v.st === 'hid' ? 'Só você vê. Jogadores não sabem que ela existe.' : v.st === 'lock' ? 'Os jogadores veem um cartão fechado e rolam o teste. Quem passar abre a pista para todos.' : 'Todos veem o cartão e o texto, e ele fica no Diário.')),
        v.st === 'lock' && h('div', 'op-grid3',
          fld('Perícia do teste', h('select', { class: 'rt-sel', onchange: (ev) => (v.sk = ev.target.value) }, SK_PICK.map((id) => h('option', { value: id, selected: v.sk === id }, O.SK_BY[id].n)))),
          fld('DT', h('input', { class: 'rt-in', type: 'number', min: 1, max: 99, value: v.df, oninput: (ev) => (v.df = O.clamp(+ev.target.value || 12, 1, 99)) })),
          h('div', 'op-fld',
            h('label', 'rt-check', h('input', { type: 'checkbox', checked: v.hide, onchange: (ev) => (v.hide = ev.target.checked) }), 'Esconder a DT'),
            h('label', 'rt-check', h('input', { type: 'checkbox', checked: v.once, onchange: (ev) => (v.once = ev.target.checked) }), 'Uma tentativa por agente'))),
        others.length ? h('div', 'op-fld', h('span', null, 'Ligada a (fio vermelho no quadro)'),
          h('div', 'op-chips', others.map((x) => h('button', { type: 'button', class: 'op-chip' + (v.lk.has(x.id) ? ' on' : ''), onclick: () => { v.lk.has(x.id) ? v.lk.delete(x.id) : v.lk.size < 8 && v.lk.add(x.id); draw(); } }, x.title)))) : null,
        h('small', 'op-note', 'Escondido é só na tela dos jogadores: o RPGzitos não tem servidor, então os dados passam entre os apps.')),
      h('div', 'op-hbfoot',
        e && btn('rt-btn ghost danger', 'trash-2', 'Apagar', async () => { if (await window.askConfirm(`Apagar a pista "${e.title}"?`, { ok: 'Apagar', danger: true })) { m.close(); api.put({ k: 'rpgd', id: e.id, del: true }); T.renderTab(); } }),
        h('span', 'grow'),
        btn('rt-btn ghost', 'x', 'Cancelar', () => m.close()),
        btn('rt-btn primary', 'check', 'Salvar', () => {
          const title = v.title.trim().slice(0, 80);
          if (!title) return api.toast('Dê um título à pista');
          if (v.st === 'lock' && !v.sk) return api.toast('Escolha a perícia do teste');
          const was = e ? clean(e.cl) : null;
          const cl = clean({ st: v.st, sk: v.st === 'lock' ? v.sk : '', df: v.df, hide: v.hide, once: v.once, lk: [...v.lk], cat: v.cat, x: was?.x, y: was?.y, lt: v.st === 'lock' && (!was || was.st !== 'lock') ? Date.now() : was?.lt || 0 });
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

  // ---------------------------------------------------------- o quadro
  const pinColor = (e) => ({ hid: '#555', lock: '#c99a12', rev: '#b5121b' }[st(e)]);
  function card(e) {
    const cl = clean(e.cl);
    const rot = ((hash(e.id) % 70) - 35) / 10; // -3.5 a 3.5 graus
    const sk = O.SK_BY[cl.sk];
    const locked = cl.st === 'lock';
    const tries = mine(e);
    const meta = gm() && locked ? `${sk?.n || 'Sem perícia'} · DT ${cl.df}${cl.hide ? ' (escondida dos jogadores)' : ''}${attempts(e).length ? ` · ${attempts(e).length} tentativa(s)` : ''}` : '';
    const tags = [cl.cat && h('span', 'op-clue-cat', cl.cat), gm() && cl.st === 'hid' && h('span', 'op-clue-stamp', ic('eye-off'), 'Só você vê'), gm() && locked && h('span', 'op-clue-stamp lock', ic('lock'), 'Trancada')].filter(Boolean);
    const el = h('article', { class: `op-clue ${cl.st}${gm() ? ' gm' : ''}`, 'data-id': e.id, style: { '--rot': rot + 'deg', '--pin': pinColor(e) } },
      h('i', 'op-pin'),
      tags.length ? h('div', 'op-clue-tags', tags) : null,
      locked && !gm()
        ? h('div', 'op-clue-lock', ic('lock'), h('b', null, 'Pista trancada'), h('small', null, sk ? `Teste de ${sk.n}${cl.df && !cl.hide ? ` · DT ${cl.df}` : ''}` : 'Pede um teste'))
        : h('div', 'op-clue-body',
          e.img && V.fileImg(e.img, api.gm(), 'op-clue-img', ''),
          h('b', 'op-clue-t', e.title),
          e.text && h('p', 'op-clue-x', e.text.length > 150 ? e.text.slice(0, 150) + '…' : e.text)),
      meta ? h('small', 'op-clue-meta', ic('search'), meta) : null,
      h('div', 'op-clue-act',
        locked && !gm() && btn('rt-btn primary sm', 'search', tries.length ? 'Tentar de novo' : 'Investigar', () => investigate(e), cl.once ? 'Só uma tentativa por agente' : ''),
        locked && !gm() && tries.length ? h('span', { class: 'rt-tag ' + (tries[tries.length - 1].d.ok ? 'good' : 'bad') }, tries[tries.length - 1].d.ok ? 'Passou' : 'Falhou') : null,
        cl.st === 'rev' && btn('rt-chip', 'book', 'Abrir', () => T.showHandout?.(e.id)),
        gm() && cl.st !== 'rev' && btn('rt-chip', 'eye', 'Revelar', () => reveal(e), 'Abre a pista para todos agora'),
        gm() && cl.st === 'rev' && btn('rt-chip', 'eye-off', 'Esconder', () => put(e, {}, { st: 'hid' }), 'Volta a ficar só com você'),
        gm() && cl.st === 'hid' && btn('rt-chip', 'lock', 'Trancar', () => put(e, {}, { st: 'lock', sk: cl.sk || 'investigacao', df: cl.df || 12, lt: Date.now() }), 'Os jogadores passam a ver o cartão fechado'),
        gm() && btn('rt-chip', 'pencil', null, () => edit(e), 'Editar')));
    if (cl.st === 'rev' || gm()) el.querySelector('.op-clue-body')?.addEventListener('click', (ev) => { if (!ev.target.closest('button') && !el.dataset.moved) T.showHandout?.(e.id); });
    return el;
  }

  // ---------------------------------------------------------- posição dos cartões e arrastar
  // Cada cartão guarda x (0 a 1 da largura livre do quadro) e y (pixels). Cartão sem lugar entra na primeira vaga livre, embaixo dos já colocados.
  let PAD = 24, GAP = 24;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  function layout(board, list) {
    const W = board.clientWidth;
    const cards = [...board.querySelectorAll('.op-clue')];
    if (!W || !cards.length) return;
    PAD = W < 500 ? 10 : 24; // celular: margens menores para caberem duas colunas
    GAP = W < 500 ? 12 : 24;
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
    const cols = Math.max(1, Math.floor((W - 2 * PAD + GAP) / (cw + GAP)));
    const step = cols > 1 ? (W - 2 * PAD - cw) / (cols - 1) : 0;
    const y0 = bottom ? bottom + GAP : PAD + 8;
    const colY = Array(cols).fill(y0);
    let end = bottom;
    for (const c of loose) {
      const k = colY.indexOf(Math.min(...colY));
      c.style.left = Math.round(cols > 1 ? PAD + k * step : free / 2) + 'px';
      c.style.top = Math.round(colY[k]) + 'px';
      c.dataset.auto = '1';
      end = Math.max(end, colY[k] + c.offsetHeight);
      colY[k] += c.offsetHeight + GAP + 6;
    }
    board.style.minHeight = Math.max(360, end + PAD + 14) + 'px';
  }
  // guarda o lugar de todos os cartões de uma vez (os que ainda estavam sem lugar fixam onde estão agora, para nada pular)
  function savePlaces(board, list, only) {
    const free = Math.max(1, board.clientWidth - (board.querySelector('.op-clue')?.offsetWidth || 0));
    const ups = [];
    board.querySelectorAll('.op-clue').forEach((c) => {
      const e = list.find((x) => x.id === c.dataset.id);
      if (!e) return;
      if (c.dataset.auto !== '1' && c !== only) return;
      ups.push([e, { x: clamp(c.offsetLeft / free, 0, 1), y: clamp(c.offsetTop, 0, 6000) }]);
    });
    ups.forEach(([e, p]) => put(e, {}, p));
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
          board.style.minHeight = Math.max(parseFloat(board.style.minHeight) || 0, ny + c.offsetHeight + PAD) + 'px';
          strings(board, list);
        };
        const up = () => {
          stop();
          if (!on) return;
          c.classList.remove('dragging');
          c.dataset.moved = '1';
          setTimeout(() => { delete c.dataset.moved; }, 120);
          savePlaces(board, list, c);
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

  // fios vermelhos entre cartões ligados (calculados depois que o quadro foi desenhado)
  function strings(board, list) {
    const old = board.querySelector('.op-strings');
    old?.remove();
    const br = board.getBoundingClientRect();
    if (!br.width) return;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'op-strings');
    svg.setAttribute('width', board.scrollWidth);
    svg.setAttribute('height', board.scrollHeight);
    const pos = new Map();
    board.querySelectorAll('.op-clue').forEach((c) => {
      const r = c.getBoundingClientRect();
      pos.set(c.dataset.id, [r.left - br.left + board.scrollLeft + r.width / 2, r.top - br.top + board.scrollTop + 12]);
    });
    const done = new Set();
    for (const e of list) {
      for (const to of clean(e.cl).lk) {
        const a = pos.get(e.id), b = pos.get(to);
        const key = [e.id, to].sort().join('|');
        if (!a || !b || done.has(key)) continue;
        done.add(key);
        const sag = 18 + Math.min(40, Math.hypot(a[0] - b[0], a[1] - b[1]) / 8);
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        p.setAttribute('d', `M${a[0]},${a[1]} Q${(a[0] + b[0]) / 2},${Math.max(a[1], b[1]) + sag} ${b[0]},${b[1]}`);
        svg.append(p);
      }
    }
    board.prepend(svg);
  }

  const sceneOf = () => T.state().inv || { title: '', intro: '' };
  hooks.renderInvest = (body) => {
    autoReveal();
    const list = visible();
    const sc = sceneOf();
    const board = h('div', 'op-board', list.length ? list.map(card) : h('div', 'op-board-empty', ic('search'), h('b', null, gm() ? 'Nenhuma pista ainda' : 'Nada para investigar por enquanto'), h('span', null, gm() ? 'Crie cartões de pista: oculta, trancada (pede um teste) ou já revelada. Os revelados vão para o Diário.' : 'Quando o Mestre abrir uma investigação, os cartões aparecem aqui.')));
    const redraw = () => { layout(board, list); strings(board, list); };
    const head = h('div', 'op-inv-h',
      h('div', 'op-inv-t',
        gm()
          ? [h('input', { class: 'op-inv-title', value: sc.title || '', maxLength: 60, placeholder: 'Nome da cena de investigação', onchange: (ev) => T.putState({ inv: { ...sceneOf(), title: ev.target.value.slice(0, 60) } }) }),
            h('textarea', { class: 'op-inv-intro', rows: 2, maxLength: 400, placeholder: 'Abertura para os jogadores: onde estão, o que veem, o que procuram…', onchange: (ev) => T.putState({ inv: { ...sceneOf(), intro: ev.target.value.slice(0, 400) } }) }, sc.intro || '')]
          : [h('b', 'op-inv-title ro', sc.title || 'Investigação'), sc.intro ? h('p', 'op-inv-intro ro', sc.intro) : null]),
      h('div', 'op-inv-btns',
        gm() && btn('rt-btn primary', 'plus', 'Nova pista', () => edit(null)),
        gm() && btn('rt-btn ghost', 'refresh', 'Arrumar quadro', async () => {
          if (!list.length || !(await window.askConfirm('Arrumar todos os cartões em colunas? Os lugares que você escolheu serão refeitos.', { ok: 'Arrumar' }))) return;
          list.forEach((e) => put(e, {}, { x: -1, y: -1 }));
          T.renderTab();
        }, 'Põe todos os cartões em ordem, em colunas'),
        gm() && btn('rt-btn ghost', 'screen-share', 'Chamar todos ao quadro', () => { api.send({ t: 'goto', tab: 'invest' }); api.toast('Todos foram levados ao quadro'); }, 'Abre esta aba na tela dos jogadores'),
        h('span', 'op-inv-count', `${list.filter((x) => st(x) === 'rev').length} revelada(s)${list.some((x) => st(x) === 'lock') ? ` · ${list.filter((x) => st(x) === 'lock').length} trancada(s)` : ''}`)),
      gm() && list.length ? h('small', 'op-inv-hint', 'Arraste os cartões para organizar o quadro (no celular, segure o cartão um instante e arraste). Todos veem os cartões onde você deixar.') : null);
    fill(body, h('div', 'op-invest', head, board));
    redraw();
    if (gm()) enableDrag(board, list, redraw);
    new ResizeObserver(redraw).observe(board);
    board.querySelectorAll('img').forEach((i) => i.addEventListener('load', redraw));
    setTimeout(redraw, 400);
  };
  return hooks;
}
