// Assimilação: perder Determinação, o Teste de Assimilação, a escolha das mutações e a aba com todas as cartas.
import * as A from './rules.js';
import { sym, syms } from './simbolos.js';

export const TIPO = { evo: ['Evolutivas', 'Evolutiva', 'Vantagens pagas com Sucessos'], ada: ['Adaptativas', 'Adaptativa', 'Trocas pagas com Adaptações'], ino: ['Inoportunas', 'Inoportuna', 'Problemas trazidos pelas Pressões'], sin: ['Singulares', 'Singular', 'Raras: o Assimilador entrega quando fizer sentido'] };
export const ST = { evo: 'A', ada: 'B', ino: 'C', sin: 'S' };

export function installCartas(T, hooks) {
  const { h, S, ic, btn, fill } = T;
  const note = hooks.note;
  const now = (c) => T.charById(c.id)?.d || c.d;
  const redo = () => setTimeout(() => ['ficha', 'grimorio'].includes(S.tab) && T.renderTab(), 30);
  const cardOf = (id) => T.D.cartas.find((c) => c.id === id);

  hooks.loseDet = (c, n = 1) => {
    const d = now(c);
    const r = A.loseDet(d, n);
    T.putChar(c, r.d);
    const who = d.name || 'O personagem';
    if (r.d.lost) T.note(`${who} chegou ao fim: a Assimilação tomou conta.`, 'narr');
    else if (r.up) T.note(`${who} perdeu um nível de Determinação. Assimilação ${r.d.ass}: é hora do Teste de Assimilação, na ficha.`, 'narr');
    else if (!r.d.dp) T.note(`${who} está Suscetível: a próxima perda faz a Assimilação avançar.`, 'sys');
    redo();
  };
  hooks.hurt = (inf, n) => {
    if (!inf.char) { hooks.setVital(inf, 'pv', inf.pv - n); return; }
    const d = now(inf.char);
    const was = A.hpLevel(T.D, d);
    const nd = { ...d, sp: Math.max(0, d.sp - n) };
    T.putChar(inf.char, nd);
    const l = A.hpLevel(T.D, nd);
    if (l < was) T.note(`${d.name || inf.name} sofreu ${n} de dano e agora está em ${A.HP.find((x) => x[0] === l)[1]}. ${A.HP.find((x) => x[0] === l)[2]}`, 'sys');
    redo();
  };

  // ---- passo a passo da mutação, no alto da ficha
  hooks.pendBox = (c) => {
    const d = now(c);
    const p = d.pend;
    if (d.lost) return h('section', 'as-card as-pend lost', h('h3', null, 'A Assimilação venceu'), h('p', null, 'As Pressões do teste somadas às das mutações Inoportunas chegaram a 10, ou a Determinação acabou de vez. A personagem passa ao Assimilador.'), T.isGm() ? btn('rt-btn ghost sm', 'rotate-ccw', 'Desfazer', () => { const n = { ...now(c) }; delete n.lost; T.putChar(c, n); redo(); }) : null);
    if (!p) return null;
    if (p.st === 'teste') {
      let clear = false;
      return h('section', 'as-card as-pend', h('h3', null, 'Teste de Assimilação'),
        h('p', null, `Role 1d10 e ${d.ass}d12 e fique com todos os dados. Cada Sucesso, Adaptação e Pressão vira saldo para escolher mutações. Até terminar, a Determinação fica bloqueada.`),
        A.inopC(T.D, d) ? note(`Suas mutações Inoportunas somam ${A.inopC(T.D, d)} Pressões. Se o total com o teste chegar a 10, a personagem se perde.`) : null,
        h('label', 'rt-check', h('input', { type: 'checkbox', onchange: (e) => (clear = e.target.checked) }), 'Tive Clareza de Propósito nesta cena: anular as Pressões'),
        btn('rt-btn primary', 'dices', 'Fazer o teste', () => {
          const cur = now(c);
          if (cur.pend?.st !== 'teste') return;
          const dice = A.assRoll(cur);
          const r = A.assTest(T.D, cur, dice, { clear });
          T.putChar(c, { ...cur, pend: r.pend, ...(r.lost ? { lost: true } : {}) });
          hooks.rollLoose('Teste de Assimilação', dice, { who: cur.name, cid: c.id, notes: [clear ? 'Clareza de Propósito: as Pressões foram anuladas.' : '', r.lost ? `${r.total} Pressões no total: a Assimilação tomou conta.` : `Pressões no total: ${r.total} de 10.`].filter(Boolean) }, false);
          redo();
        }));
    }
    const left = ['A', 'B', 'C'].filter((k) => p[k]);
    const any = p.hand.some((id) => cardOf(id)?.m.some((_, i) => !A.canBuyMut(T.D, d, id, i)));
    return h('section', 'as-card as-pend', h('h3', null, 'Escolha as mutações'),
      h('p', null, left.length ? 'Gaste todo o saldo que der nas cartas sorteadas. As Pressões também precisam ser gastas.' : 'Saldo gasto. Conclua para liberar a Determinação.'),
      hooks.resRow(p),
      h('div', 'as-hand', p.hand.map((id) => cardView(cardOf(id), d, { c, pend: true }))),
      h('div', 'rt-row', btn('rt-btn primary', 'check', 'Concluir', async () => {
        if (any && !(await window.askConfirm('Ainda dá para gastar símbolos nestas cartas.\n\nConcluir mesmo assim?', { ok: 'Concluir' }))) return;
        const n = { ...now(c) };
        delete n.pend;
        T.putChar(c, n);
        redo();
      }), T.isGm() && btn('rt-btn ghost', 'shuffle', 'Sortear outras cartas', () => { const n = now(c); T.putChar(c, { ...n, pend: { ...n.pend, hand: A.drawCards(T.D, n.pend) } }); redo(); })));
  };

  // ---- uma carta com as suas mutações
  const cardView = (k, d, { c = null, pend = false, give = false } = {}) => h('article', { class: 'as-mcard t' + ST[k.t] },
    h('header', null, h('span', 'as-v', k.v), h('div', null, h('b', null, k.n), h('small', null, TIPO[k.t][1])), k.t === 'sin' ? ic('sparkles') : sym(ST[k.t])),
    k.x && h('p', 'as-mx', k.x),
    h('ul', null, k.m.map((m, i) => {
      const has = d?.mut.some((x) => x.c === k.id && x.i === i);
      const why = pend ? A.canBuyMut(T.D, d, k.id, i) : '';
      return h('li', has ? 'has' : '', h('div', null, h('b', null, m.n), syms(h, m.c), m.e && h('em', null, `Assimilação ${m.e}`)), h('p', null, m.x),
        pend ? h('button', { class: 'rt-btn sm ' + (why ? 'ghost' : 'primary'), disabled: !!why, title: why, onclick: () => { const cur = now(c); T.putChar(c, A.buyMut(T.D, cur, k.id, i)); T.note(`${cur.name || 'Alguém'} mudou: ${m.n}. ${m.x}`, 'sys'); redo(); } }, has ? 'Na ficha' : 'Escolher')
          : give && c ? h('button', { class: 'rt-chip' + (has ? ' on' : ''), title: has ? 'Tirar da ficha' : 'Pôr na ficha', onclick: () => { const cur = now(c); T.putChar(c, { ...cur, mut: has ? cur.mut.filter((x) => !(x.c === k.id && x.i === i)) : [...cur.mut, { c: k.id, i }] }); redo(); } }, has ? 'Tirar' : 'Dar') : null);
    })));

  // ---- as mutações que a personagem tem
  hooks.mutList = (c, can) => {
    const d = now(c);
    if (!d.mut.length) return note('Nenhuma ainda. As mutações vêm quando a Determinação cai de nível.');
    return h('div', 'as-muts', d.mut.map((m) => {
      const k = cardOf(m.c), mu = A.isMut(T.D, m);
      if (!mu) return null;
      const gone = A.mutGone(mu, m);
      return h('div', { class: `as-mut t${ST[k.t]}${gone ? ' gone' : ''}` }, h('div', 'as-mut-h', h('b', null, mu.n), syms(h, mu.c), h('small', null, `${k.v} · ${k.n}`),
        can && btn('rt-ib', 'x', null, async () => { if (await window.askConfirm(`Tirar "${mu.n}" da ficha?`, { ok: 'Tirar', danger: true })) { const cur = now(c); T.putChar(c, { ...cur, mut: cur.mut.filter((x) => !(x.c === m.c && x.i === m.i)) }); redo(); } }, 'Tirar da ficha')),
      h('p', null, mu.x), m.k ? h('small', 'muted', gone ? 'Anulada pela Clareza de Propósito.' : `${m.k} de ${A.pressOf(mu.c)} Pressões anuladas.`) : null);
    }));
  };
  // Clareza de Propósito: o Assimilador entrega; a pessoa escolhe o ganho
  hooks.clareza = (c) => {
    const d = now(c);
    const inop = d.mut.filter((m) => m.c.startsWith('ino-') && A.isMut(T.D, m) && !A.mutGone(A.isMut(T.D, m), m));
    const m = T.modal('Clareza de Propósito', h('div', 'rt-wiz', h('p', null, 'Você agiu de acordo com um Propósito e isso custou caro. Escolha um ganho:'),
      h('button', { class: 'rt-misopt', disabled: !!d.pend, onclick: () => { const cur = now(c); T.putChar(c, { ...cur, dp: A.detOf(cur) }); T.note(`${cur.name || 'Alguém'} teve Clareza de Propósito e recuperou a Determinação.`, 'sys'); m.close(); redo(); } }, ic('flame'), h('span', null, h('b', null, 'Recuperar a Determinação'), h('small', null, d.pend ? 'Termine a mutação primeiro' : 'Enche o nível atual'))),
      inop.map((x) => h('button', { class: 'rt-misopt', onclick: () => { const cur = now(c); T.putChar(c, { ...cur, mut: cur.mut.map((y) => (y.c === x.c && y.i === x.i ? { ...y, k: (y.k || 0) + 1 } : y)) }); T.note(`${cur.name || 'Alguém'} teve Clareza de Propósito e segurou uma mutação: ${A.isMut(T.D, x).n}.`, 'sys'); m.close(); redo(); } }, sym('C'), h('span', null, h('b', null, `Anular uma Pressão de ${A.isMut(T.D, x).n}`), h('small', null, A.pressOf(A.isMut(T.D, x).c) - (x.k || 0) === 1 ? 'O efeito acaba' : 'O efeito acaba quando todas forem anuladas'))))));
  };

  // ---- aba Mutações
  hooks.renderGrimorio = (body) => {
    const f = (S.asC ||= { t: 'evo', q: '' });
    const c = T.isGm() ? T.charById(S.cid) || T.chars()[0] : T.myChar();
    const give = !!c && T.isGm();
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const list = h('div', 'as-deck');
    const draw = () => {
      const q = norm(f.q.trim());
      const l = T.D.cartas.filter((k) => (q ? norm([k.n, k.x, ...k.m.flatMap((m) => [m.n, m.x])].join(' ')).includes(q) : f.t === 'minhas' ? c?.d.mut.some((m) => m.c === k.id) : k.t === f.t));
      list.replaceChildren(...(l.length ? l.map((k) => cardView(k, c && now(c), { c, give })) : [note(q ? 'Nada encontrado.' : 'Nenhuma mutação na ficha ainda.')]));
    };
    draw();
    fill(body, h('div', 'as-page',
      h('header', 'as-ph', h('div', null, h('h2', null, 'Mutações'), h('p', 'muted', f.t === 'minhas' ? 'As cartas das mutações que você já tem.' : TIPO[f.t][2] + '.')),
        h('input', { class: 'rt-in as-q', type: 'search', placeholder: 'Procurar uma mutação', value: f.q, oninput: (e) => { f.q = e.target.value; draw(); } })),
      h('div', 'rt-row', h('div', 'rt-seg as-types', [...Object.entries(TIPO).map(([id, x]) => [id, x[0]]), ...(c ? [['minhas', give ? `De ${c.d.name || 'sem nome'}` : 'As minhas']] : [])].map(([id, n]) => h('button', { class: 'k' + (ST[id] || '') + (f.t === id ? ' on' : ''), onclick: () => { f.t = id; f.q = ''; T.renderTab(); } }, n))),
        give && h('label', 'rt-f inline', h('span', null, 'Dar para'), h('select', { class: 'rt-sel', onchange: (e) => { S.cid = e.target.value; T.renderTab(); } }, T.chars().map((x) => h('option', { value: x.id, selected: x.id === c.id }, x.d.name || 'Sem nome'))))),
      list));
  };
}
