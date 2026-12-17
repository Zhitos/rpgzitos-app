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
  // ---------------------------------------------------------- diagrama de atributos da ficha do livro
  // círculo preto central com "ATRIBUTOS" e cinco hexágonos: AGI em cima, FOR e INT nas laterais, PRE e VIG embaixo,
  // com arcos finos e linhas de inscrições paranormais por trás. Devolve o SVG como texto.
  const HEX_KEY = { AGI: 'a', FOR: 'f', INT: 'i', PRE: 'p', VIG: 'v' };
  const HEX_NOME = { AGI: 'AGILIDADE', FOR: 'FORÇA', INT: 'INTELECTO', PRE: 'PRESENÇA', VIG: 'VIGOR' };
  U.hexSvg = (at, base) => {
    const W = 400, H = 378, cx = 200, cy = 190, R = 63;
    const POS = { AGI: [200, 72], FOR: [74, 150], INT: [326, 150], PRE: [110, 300], VIG: [290, 300] };
    const ATRS = ['AGI', 'FOR', 'INT', 'PRE', 'VIG'];
    let seed = 7;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const hexPts = (x, y, rr) => [...Array(6)].map((_, i) => { const a = (Math.PI / 180) * (60 * i - 90); return [x + rr * Math.cos(a), y + rr * Math.sin(a)]; });
    const glifo = (x, y, sz, ang) => {
      let d = '';
      const n = 2 + Math.floor(r() * 2);
      for (let k = 0; k < n; k++) {
        const t = r();
        if (t < 0.35) d += `M${-sz * 0.4 + r() * sz * 0.8},${-sz * 0.5}l${(r() - 0.5) * sz * 0.5},${sz}`;
        else if (t < 0.6) d += `M${-sz * 0.5},${(r() - 0.5) * sz * 0.8}l${sz},${(r() - 0.5) * sz * 0.4}`;
        else if (t < 0.8) d += `M${-sz * 0.4},${-sz * 0.4}l${sz * 0.4},${sz * 0.8}l${sz * 0.4},${-sz * 0.8}`;
        else d += `M${(r() - 0.5) * sz},${(r() - 0.5) * sz}m-${sz * 0.18},0a${sz * 0.18},${sz * 0.18} 0 1,0 ${sz * 0.36},0a${sz * 0.18},${sz * 0.18} 0 1,0 -${sz * 0.36},0`;
      }
      return `<path transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${ang.toFixed(1)})" d="${d}"/>`;
    };
    const inscr = (x1, y1, x2, y2, off) => {
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, ang = (Math.atan2(dy, dx) * 180) / Math.PI;
      let g = '';
      const n = Math.floor(L / 5.1);
      for (let i = 1; i < n; i++) { if (r() < 0.07) continue; const t = i / n; g += glifo(x1 + dx * t + nx * off, y1 + dy * t + ny * off, 4.2, ang); }
      return g;
    };
    const LADOS = { AGI: [[5, 0], [0, 1]], FOR: [[3, 4], [4, 5], [5, 0]], INT: [[0, 1], [1, 2], [2, 3]], PRE: [[2, 3], [3, 4], [4, 5]], VIG: [[1, 2], [2, 3], [3, 4]] };
    let ins = '';
    for (const a of ATRS) { const [x, y] = POS[a]; const p = hexPts(x, y, R); for (const [i, j] of LADOS[a]) ins += inscr(p[i][0], p[i][1], p[j][0], p[j][1], -10); }
    let arcos = '';
    [104, 112, 121].forEach((rr, k) => { arcos += `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="none" stroke="#111" stroke-width="${k === 1 ? 1.6 : 1}" stroke-dasharray="${k === 2 ? '38 10 6 10' : 'none'}"/>`; });
    for (const a of ATRS) {
      const [x, y] = POS[a];
      const ang = Math.atan2(y - cy, x - cx);
      for (const d of [-0.32, 0.32]) { const a1 = ang + d; arcos += `<path d="M${cx + 90 * Math.cos(a1)},${cy + 90 * Math.sin(a1)} Q${cx + 125 * Math.cos(a1 + d * 0.7)},${cy + 125 * Math.sin(a1 + d * 0.7)} ${cx + 150 * Math.cos(ang + d * 1.05)},${cy + 150 * Math.sin(ang + d * 1.05)}" fill="none" stroke="#111" stroke-width="1.3"/>`; }
    }
    const pts = (a, rr) => hexPts(...POS[a], rr).map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' ');
    const hexs = ATRS.map((a) => {
      const [x, y] = POS[a];
      const v = at[HEX_KEY[a]];
      const ed = base && base[HEX_KEY[a]] !== v;
      return `<g class="hexatr" data-atr="${HEX_KEY[a]}"><polygon points="${pts(a, R)}" fill="#fff" stroke="#111" stroke-width="5" stroke-linejoin="round"/>
  <polygon points="${pts(a, R - 7)}" fill="none" stroke="#111" stroke-width=".8" opacity=".35"/>
  <text x="${x}" y="${y - 6}" text-anchor="middle" font-family="Special Elite,Courier New,monospace" font-size="38" fill="${ed ? '#8b0d12' : '#111'}">${v}</text>
  <text x="${x}" y="${y + 16}" text-anchor="middle" font-family="Tenor Sans,Arial,sans-serif" font-size="8.5" font-weight="700" letter-spacing=".6" fill="#111">${HEX_NOME[a]}</text>
  <text x="${x}" y="${y + 38}" text-anchor="middle" font-family="Oswald,Impact,Arial Narrow,sans-serif" font-size="22" font-weight="700" letter-spacing="1" fill="#111" transform="translate(${x},0) scale(.86,1) translate(${-x},0)">${a}</text></g>`;
    }).join('');
    return `<svg class="hexsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Atributos">
 <defs><filter id="rug" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter></defs>
 ${arcos}<g fill="none" stroke="#111" stroke-width="1.15" stroke-linecap="round">${ins}</g>
 <circle cx="${cx}" cy="${cy}" r="94" fill="#141414" filter="url(#rug)"/><circle cx="${cx}" cy="${cy}" r="80" fill="none" stroke="#3a3a3a" stroke-width="1"/>
 <text x="${cx}" y="${cy + 9}" text-anchor="middle" font-family="Oswald,Impact,Arial Narrow,sans-serif" font-weight="700" font-size="24" fill="#fff" letter-spacing="1.5" transform="translate(${cx},0) scale(.9,1) translate(${-cx},0)">ATRIBUTOS</text>
 ${hexs}</svg>`;
  };
  // o diagrama pronto para a tela; edit = botões − e + logo abaixo; onRoll = tocar num hexágono rola o teste
  U.pentagon = ({ at, edit, onChange, onRoll, base }) => {
    const box = h('div', 'op-hexbox');
    box.innerHTML = U.hexSvg(at, base);
    if (onRoll) {
      box.classList.add('roll');
      box.querySelectorAll('.hexatr').forEach((g) => { g.onclick = () => onRoll(g.dataset.atr); g.setAttribute('role', 'button'); g.setAttribute('tabindex', '0'); g.onkeydown = (e) => e.key === 'Enter' && onRoll(g.dataset.atr); });
    }
    if (edit) box.append(h('div', 'op-atrctl', O.AT.map((a) => h('div', 'op-atrc', h('small', null, a.s), h('span', null, btn('rt-ib', 'minus', null, () => onChange(a.id, at[a.id] - 1)), btn('rt-ib', 'plus', null, () => onChange(a.id, at[a.id] + 1)))))));
    return box;
  };
  // ---------------------------------------------------------- Vida, Esforço e Sanidade (como na ficha do livro)
  // ícone em tinta dentro de um hexágono preto (o mesmo desenho dos atributos), barra riscada e o número grande
  const VIT_ICON = {
    pv: '<path d="M24 37s-12-7.6-12-16.2c0-4.3 3.2-7.3 6.9-7.3 2.4 0 4.3 1.2 5.1 3 .8-1.8 2.7-3 5.1-3 3.7 0 6.9 3 6.9 7.3C36 29.4 24 37 24 37z" fill="#fff"/><path d="M13 24h6l2.4-4.5 3.4 8.6 2.6-6 1.6 1.9H35" fill="none" stroke="#141414" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>',
    pm: '<path d="M27.5 9 15 26.5h8.4L20 39l13-18h-8.6z" fill="#fff" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>',
    san: '<path d="M10 24s5.5-8.5 14-8.5S38 24 38 24s-5.5 8.5-14 8.5S10 24 10 24z" fill="#fff"/><circle cx="24" cy="24" r="5.3" fill="#141414"/><path d="M24 24c.9-1 .4-2.3-.7-2.3-1.6 0-2.1 2.3-.8 3.4 1.8 1.5 4.4-.2 4.1-2.7" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/>',
  };
  const HEX48 = '24,2 43,13 43,35 24,46 5,35 5,13';
  const VIT = {
    pv: { n: 'Vida', s: 'PV', c: '#b5121b', low: (v, m) => (v <= 0 ? 'Morrendo' : v <= m / 2 ? 'Machucado' : '') },
    pm: { n: 'Esforço', s: 'PE', c: '#c99a12', low: (v) => (v <= 0 ? 'Esgotado' : '') },
    san: { n: 'Sanidade', s: 'SAN', c: '#2b6cb0', low: (v, m) => (v <= 0 ? 'Enlouquecendo' : v <= m / 2 ? 'Perturbado' : '') },
  };
  U.vitalIcon = (k, size = 44) => {
    const el = h('span', 'op-vc-ic');
    el.innerHTML = `<svg viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true"><polygon points="${HEX48}" fill="#141414" stroke="${VIT[k].c}" stroke-width="2.5" stroke-linejoin="round"/>${VIT_ICON[k]}</svg>`;
    return el;
  };
  U.vital = (k, cur, max, set, { edit = true } = {}) => {
    const v = VIT[k];
    const pct = Math.max(0, Math.min(100, (100 * cur) / Math.max(1, max)));
    const low = v.low(cur, max);
    return h('div', { class: 'op-vc ' + k + (low ? ' low' : ''), style: { '--c': v.c } },
      U.vitalIcon(k),
      h('div', 'op-vc-main',
        h('div', 'op-vc-top',
          h('span', 'op-vc-n', v.n, h('small', null, v.s)),
          low && h('em', 'op-vc-st', low),
          h('span', 'op-vc-num',
            edit ? h('input', { type: 'number', value: cur, 'aria-label': v.n, onchange: (e) => set(O.int(e.target.value, cur)) }) : h('b', null, cur),
            h('span', null, '/' + max))),
        h('div', 'op-vc-bar', h('i', { style: { width: pct + '%' } })),
        edit && h('div', 'op-vc-ctl',
          [-5, -1].map((n) => h('button', { type: 'button', onclick: () => set(cur + n), title: `${n} ${v.s}` }, String(n).replace('-', '−'))),
          h('span', 'grow'),
          [1, 5].map((n) => h('button', { type: 'button', onclick: () => set(cur + n), title: `+${n} ${v.s}` }, '+' + n)))));
  };
  // versão pequena para listas (agentes do grupo): ícone, número, barra e -1 / +1
  U.vitalMini = (k, cur, max, set, { edit = true } = {}) => {
    const v = VIT[k];
    const pct = Math.max(0, Math.min(100, (100 * cur) / Math.max(1, max)));
    const low = v.low(cur, max);
    return h('div', { class: 'op-vm ' + k + (low ? ' low' : ''), style: { '--c': v.c }, title: low ? `${v.n}: ${low}` : v.n },
      U.vitalIcon(k, 30),
      h('div', 'op-vm-main',
        h('div', 'op-vm-top', h('small', null, v.s), h('b', null, cur), h('span', null, '/' + max)),
        h('div', 'op-vm-bar', h('i', { style: { width: pct + '%' } }))),
      edit && h('div', 'op-vm-ctl',
        h('button', { type: 'button', title: `−1 ${v.s}`, onclick: () => set(cur - 1) }, '−'),
        h('button', { type: 'button', title: `+1 ${v.s}`, onclick: () => set(cur + 1) }, '+')));
  };
  // números da ficha em fichas de papel iguais
  U.statTile = (label, val, tip, bad) => h('div', { class: 'op-stat' + (bad ? ' bad' : ''), title: tip }, h('small', null, label), h('b', null, val));

  // ---------------------------------------------------------- símbolos e etiquetas de elemento
  U.asset = (p) => p; // os símbolos ficam em rpg-op/ ao lado do app (Electron e Android copiam a pasta)
  U.elTag = (id, { img = false } = {}) => {
    const e = O.ELEM[id];
    if (!e) return null;
    return h('span', { class: 'op-el' + (id === 'medo' ? ' medo' : ''), style: { background: e.c, color: e.tx }, title: e.n }, img && e.img ? h('img', { src: e.img, alt: '' }) : null, e.n);
  };
  U.elSym = (id, size = 22) => {
    const e = O.ELEM[id];
    if (!e) return null;
    return e.img
      ? h('img', { class: 'op-elsym', src: e.img, alt: e.n, title: e.n, style: { width: size + 'px', height: size + 'px' } })
      : h('span', { class: 'op-elsym glyph', title: e.n, style: { width: size + 'px', height: size + 'px', background: e.c, color: e.tx, fontSize: size * 0.55 + 'px' } }, e.n.slice(0, 1).toUpperCase());
  };
  return U;
}
