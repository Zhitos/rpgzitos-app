// Peças comuns das telas de Ordem Paranormal: janela de escolha com busca e o catálogo de itens.
import * as O from './rules.js';

export function makeUtil(T) {
  const { h, btn, fill } = T;
  const U = {};

  // janela: lista com busca e filtros à esquerda, detalhes à direita
  U.picker = ({ title, items, label, sub, view, filters, onPick, pickLabel = 'Adicionar', keep = false, tag }) => {
    let q = '', f = filters?.[0]?.[0] ?? '', sel = null;
    const list = h('div', 'rt-pick-list');
    const detail = h('div', 'rt-pick-detail');
    const draw = () => {
      const nq = O.norm(q);
      const fn = filters?.find((x) => x[0] === f)?.[2];
      const res = items.filter((it) => (!fn || fn(it)) && (!nq || O.norm(label(it)).includes(nq) || (nq.length > 3 && O.norm(it.x || '').includes(nq))));
      fill(list, ...res.slice(0, 300).map((it) => h('button', { class: 'rt-pick-i' + (it === sel ? ' on' : ''), onclick: () => { sel = it; draw(); } }, h('b', null, label(it)), h('small', null, sub(it)))), res.length > 300 ? h('div', 'muted', `Mais ${res.length - 300} itens: use a busca`) : null, !res.length ? h('div', 'muted', 'Nada encontrado.') : null);
      fill(detail, ...(sel ? [view(sel), btn('rt-btn primary', 'plus', pickLabel, () => { onPick(sel, m); if (!keep) m.close(); })] : [h('div', 'rt-empty', 'Escolha um item da lista para ver os detalhes.')]));
    };
    const m = T.modal(title, h('div', 'rt-pick',
      h('div', 'rt-pick-top', h('input', { class: 'rt-in grow', placeholder: 'Buscar…', oninput: (e) => { q = e.target.value; draw(); } }), filters && h('select', { class: 'rt-sel', onchange: (e) => { f = e.target.value; draw(); } }, filters.map(([id, l]) => h('option', { value: id }, l)))),
      h('div', 'rt-pick-body', list, detail)), { wide: true });
    draw();
    m.el.querySelector('input').focus();
    return m;
  };

  // ---------------------------------------------------------- catálogo de itens (armas, proteções, equipamentos)
  U.catalog = () => {
    const E = T.D.equip;
    const out = [];
    for (const w of E.armas) out.push({ ...w, kind: 'a', group: 'Armas', sub: `${w.d} · crít. ${w.c} · ${w.e} esp.` });
    for (const p of E.protecoes) out.push({ ...p, kind: 'p', group: 'Proteções', sub: `Defesa +${p.df} · ${p.e} esp.` });
    for (const m of E.municao) out.push({ ...m, kind: 'i', group: 'Munição', x: '', sub: `${m.e} esp.` });
    for (const g of E.geral) for (const i of g.it) out.push({ ...i, kind: 'i', group: g.g, sub: `${i.e} esp.` });
    return out;
  };
  // item do catálogo -> item do inventário da ficha
  U.toItem = (c, { equip = false } = {}) => {
    const base = { n: c.n, q: 1, e: c.e ?? 1, cat: String(c.cat ?? ''), eq: equip ? 1 : 0, x: c.x ? String(c.x).slice(0, 160) : undefined };
    if (c.kind === 'a') return { ...base, k: 'a', g: c.g, d: c.d, c: c.c, al: c.a, t: c.t, pf: c.p, eq: 1 };
    if (c.kind === 'p') return { ...base, k: 'p', df: c.df, pesada: /pesada/i.test(c.n) ? 1 : 0, esc: /escudo/i.test(c.n) ? 1 : 0, eq: 1 };
    return { ...base, k: 'i' };
  };
  // quantos itens de cada categoria (I a IV) a ficha carrega, contra o limite da patente
  U.catCount = (inv) => {
    const n = [0, 0, 0, 0];
    for (const it of inv) {
      const i = ['I', 'II', 'III', 'IV'].indexOf(String(it.cat));
      if (i >= 0) n[i] += it.q || 1;
    }
    return n;
  };
  // pentágono dos atributos (como na ficha do livro): Agilidade no alto, Intelecto, Vigor, Presença e Força ao redor
  U.pentagon = ({ at, edit, onChange, onRoll, max = O.MAX_ATTR }) => {
    const W = 300, H = 280, cx = 150, cy = 142, R = 104;
    const order = ['a', 'i', 'v', 'p', 'f'];
    const pos = order.map((id, k) => ({ id, x: cx + R * Math.cos(((-90 + 72 * k) * Math.PI) / 180), y: cy + R * Math.sin(((-90 + 72 * k) * Math.PI) / 180) }));
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('class', 'op-pent-svg');
    const poly = (r, cls) => {
      const p = document.createElementNS(NS, 'polygon');
      p.setAttribute('points', order.map((_, k) => `${cx + r * Math.cos(((-90 + 72 * k) * Math.PI) / 180)},${cy + r * Math.sin(((-90 + 72 * k) * Math.PI) / 180)}`).join(' '));
      p.setAttribute('class', cls);
      svg.append(p);
    };
    poly(R, 'op-pent-o');
    poly(R * 0.66, 'op-pent-m');
    poly(R * 0.33, 'op-pent-m');
    const val = document.createElementNS(NS, 'polygon');
    val.setAttribute('class', 'op-pent-v');
    val.setAttribute('points', pos.map((p, k) => { const r = (R * Math.min(max, at[p.id])) / max; return `${cx + r * Math.cos(((-90 + 72 * k) * Math.PI) / 180)},${cy + r * Math.sin(((-90 + 72 * k) * Math.PI) / 180)}`; }).join(' '));
    svg.append(val);
    const box = h('div', 'op-pent', svg);
    for (const p of pos) {
      const a = O.AT_BY[p.id];
      box.append(h('div', { class: 'op-pnode', style: { left: p.x + 'px', top: p.y + 'px', '--c': a.c } },
        h('button', { class: 'op-pnum', title: onRoll ? `Teste de ${a.n}: ${Math.max(1, at[p.id])}d20${at[p.id] < 1 ? ' (pior de 2)' : ''}` : a.n, disabled: !onRoll, onclick: () => onRoll?.(p.id) }, at[p.id]),
        h('span', 'op-plab', a.s),
        edit && h('span', 'op-pbtn', btn('rt-ib', 'minus', null, () => onChange(p.id, at[p.id] - 1)), btn('rt-ib', 'plus', null, () => onChange(p.id, at[p.id] + 1)))));
    }
    return box;
  };
  return U;
}
