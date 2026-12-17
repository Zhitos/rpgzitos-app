// Aba Grimório de Ordem Paranormal: pesquisa de rituais, poderes, habilidades de classe, trilhas e origens (só consulta).
// Qualquer jogador pode propor um ritual ou poder novo; ele fica "pendente" até o Mestre aprovar. Quando é aprovado
// entra no sistema da campanha (aparece aqui, no Livro, na ficha e nas escolhas) e, se trouxe um elemento novo, o elemento também.
import * as O from './rules.js';

const KIND_LABEL = { geral: 'Poder geral', paranormal: 'Poder paranormal', combatente: 'Poder de combatente', especialista: 'Poder de especialista', ocultista: 'Poder de ocultista' };

export function installGrimorio(T, hooks, V, U) {
  const { h, api, S, ic, btn, me, fill } = T;
  const norm = O.norm;

  // ---------------------------------------------------------- criações dos jogadores -> dados da campanha
  const recs = () => T.recs('rpgh').filter((r) => !r.del && r.d && (r.t === 'ritual' || r.t === 'poder'));
  const pending = () => recs().filter((r) => r.st === 'pend');
  const approved = () => recs().filter((r) => r.st === 'ok');
  const elOf = (r) => (r.d.nel?.n ? { id: O.elemId(r.d.nel.n), n: r.d.nel.n, c: r.d.nel.c } : null);

  // recompõe as listas do livro: base + aprovados. Chamado a cada desenho de aba (barato) e quando chegam registros.
  hooks.sync = () => {
    const D = T.D;
    if (!D) return;
    const B = (D._b ||= { rituais: D.rituais, ger: D.poderesGerais, par: D.poderesParanormais, cls: Object.fromEntries(D.classes.map((c) => [c.id, c.pod || []])) });
    const ok = approved().sort((a, b) => (a.ts || 0) - (b.ts || 0));
    O.registerElements(ok.map(elOf).filter(Boolean));
    const author = (r) => T.userName(r.uid);
    D.rituais = [...B.rituais, ...ok.filter((r) => r.t === 'ritual').map((r) => ({ ...r.d, id: r.id, el: r.d.el || [], img: [], hb: 1, by: author(r), nel: undefined }))];
    const pw = ok.filter((r) => r.t === 'poder');
    D.poderesGerais = [...B.ger, ...pw.filter((r) => r.d.cat === 'geral').map((r) => ({ n: r.d.n, x: r.d.x, req: r.d.req || '', hb: 1, by: author(r) }))];
    D.poderesParanormais = [...B.par, ...pw.filter((r) => r.d.cat === 'paranormal').map((r) => ({ n: r.d.n, x: r.d.x, req: r.d.req || '', el: r.d.el?.[0] || 'geral', hb: 1, by: author(r) }))];
    for (const c of D.classes) c.pod = [...(B.cls[c.id] || []), ...pw.filter((r) => r.d.cat === c.id).map((r) => ({ n: r.d.n, x: r.d.x, req: r.d.req || '', hb: 1, by: author(r) }))];
  };

  // confirmação e pergunta em janela do app (confirm/prompt do navegador não funcionam no Electron)
  const askBox = (title, text, onOk, { input = false, ok = 'Confirmar' } = {}) => {
    let val = '';
    const m = T.modal(title, h('div', 'rt-wiz', h('p', null, text), input && h('input', { class: 'rt-in', maxLength: 200, placeholder: 'Motivo (opcional)', oninput: (e) => (val = e.target.value) }), btn('rt-btn primary', 'check', ok, () => { m.close(); onOk(val); })));
  };
  const delRec = (r) => askBox('Apagar', `Apagar "${r.d.n}"?`, () => api.put({ k: 'rpgh', id: r.id, cp: S.cp, uid: r.uid, del: true, ts: Date.now() }), { ok: 'Apagar' });

  const nameTaken = (n, selfId) => {
    const D = T.D, B = D._b || {};
    const all = [...(B.rituais || D.rituais), ...(B.ger || D.poderesGerais), ...(B.par || D.poderesParanormais), ...Object.values(B.cls || {}).flat()].map((x) => norm(x.n));
    const other = recs().filter((r) => r.id !== selfId).map((r) => norm(r.d.n));
    return [...all, ...other].includes(norm(n));
  };

  // ---------------------------------------------------------- formulário de criação
  function form(rec) {
    const isGm = T.isGm();
    const kind = rec?.t || 'ritual';
    const d0 = rec?.d || {};
    const v = { t: kind, n: d0.n || '', ci: d0.ci || 1, el: [...(d0.el || [])], nel: d0.nel ? { ...d0.nel } : null, ex: d0.ex || 'padrão', al: d0.al || '', tg: d0.tg || '', du: d0.du || '', re: d0.re || '', x: d0.x || '', dis: d0.dis || 0, ver: d0.ver || 0, cat: d0.cat || 'geral', req: d0.req || '' };
    const box = h('div', 'rt-wiz op-hbform');
    const m = T.modal(rec ? 'Editar proposta' : 'Criar ritual ou habilidade', box, { wide: true });
    const draw = () => {
      const elChips = h('div', 'op-elpick', Object.entries(O.ELEM).map(([id, e]) => h('button', { type: 'button', class: 'op-el' + (id === 'medo' ? ' medo' : '') + (v.el.includes(id) ? ' on' : ' off'), style: { background: e.c, color: e.tx }, onclick: () => { v.t === 'ritual' ? (v.el = v.el.includes(id) ? v.el.filter((x) => x !== id) : [...v.el, id]) : (v.el = v.el[0] === id ? [] : [id]); draw(); } }, e.img ? h('img', { src: e.img, alt: '' }) : null, e.n)),
        v.nel?.n && !O.ELEM[O.elemId(v.nel.n)] ? h('button', { type: 'button', class: 'op-el on', style: { background: v.nel.c, color: O.textOn(v.nel.c) }, title: 'Elemento novo (entra se o Mestre aprovar)', onclick: () => { const id = O.elemId(v.nel.n); v.nel = null; v.el = v.el.filter((x) => x !== id); draw(); } }, `${v.nel.n} (novo) ✕`) : null);
      const newEl = h('div', 'op-newel',
        h('label', null, 'Elemento novo (opcional): ',
          h('input', { class: 'rt-in sm', maxLength: 20, placeholder: 'Nome do elemento', value: v.nel?.n || '', oninput: (e) => { const old = v.nel ? O.elemId(v.nel.n) : ''; v.nel = e.target.value.trim() ? { n: e.target.value.trim(), c: v.nel?.c || '#2f8f6b' } : null; const id = v.nel ? O.elemId(v.nel.n) : ''; v.el = v.el.filter((x) => x !== old); if (id && !v.el.includes(id)) v.el = v.t === 'ritual' ? [...v.el, id] : [id]; } }),
          h('input', { type: 'color', value: v.nel?.c || '#2f8f6b', title: 'Cor do elemento', oninput: (e) => { if (v.nel) v.nel.c = e.target.value; } })),
        h('small', 'muted', 'Se o Mestre aprovar, o elemento passa a existir na mesa e pode ser usado por todos.'));
      const f = (label, key, props = {}) => h('label', 'op-fld', h('span', null, label), h('input', { class: 'rt-in', value: v[key], maxLength: props.max || 80, placeholder: props.ph || '', oninput: (e) => (v[key] = e.target.value) }));
      fill(box,
        h('p', 'muted', isGm ? 'Como Mestre, o que você criar já entra aprovado.' : 'Sua proposta fica pendente até o Mestre aprovar. Depois de aprovada ela passa a valer para toda a mesa.'),
        !rec && h('div', 'op-seg', [['ritual', 'Ritual'], ['poder', 'Habilidade / poder']].map(([id, l]) => h('button', { type: 'button', class: 'rt-chip' + (v.t === id ? ' on' : ''), onclick: () => { v.t = id; if (id === 'poder') v.el = v.el.slice(0, 1); draw(); } }, l))),
        f('Nome', 'n', { max: 60 }),
        v.t === 'ritual'
          ? [
            h('div', 'op-fld', h('span', null, 'Círculo'), h('div', 'op-seg', [1, 2, 3, 4].map((n) => h('button', { type: 'button', class: 'rt-chip' + (v.ci === n ? ' on' : ''), onclick: () => { v.ci = n; draw(); } }, `${n}º`)))),
            h('div', 'op-fld', h('span', null, 'Elemento(s)'), elChips), newEl,
            h('div', 'op-grid2', f('Execução', 'ex', { ph: 'padrão' }), f('Alcance', 'al', { ph: 'toque, curto, médio…' })),
            f('Alvo / área / efeito', 'tg', { ph: 'Alvo: 1 pessoa', max: 140 }),
            h('div', 'op-grid2', f('Duração', 'du', { ph: 'instantânea, cena…' }), f('Resistência', 're', { ph: 'Vontade parcial' })),
            h('div', 'op-grid2',
              h('label', 'op-fld', h('span', null, 'Discente: PE a mais (0 = não tem)'), h('input', { class: 'rt-in', type: 'number', min: 0, max: 20, value: v.dis, oninput: (e) => (v.dis = O.clamp(+e.target.value || 0, 0, 20)) })),
              h('label', 'op-fld', h('span', null, 'Verdadeiro: PE a mais (0 = não tem)'), h('input', { class: 'rt-in', type: 'number', min: 0, max: 20, value: v.ver, oninput: (e) => (v.ver = O.clamp(+e.target.value || 0, 0, 20)) }))),
          ]
          : [
            h('label', 'op-fld', h('span', null, 'Tipo'), h('select', { class: 'rt-sel', onchange: (e) => { v.cat = e.target.value; draw(); } }, Object.entries(KIND_LABEL).map(([id, l]) => h('option', { value: id, selected: v.cat === id }, l)))),
            v.cat === 'paranormal' ? [h('div', 'op-fld', h('span', null, 'Elemento'), elChips), newEl] : null,
            f('Requisito', 'req', { ph: 'Ex.: For 2, treinado em Luta, NEX 40%', max: 60 }),
          ],
        h('label', 'op-fld', h('span', null, v.t === 'ritual' ? 'Descrição (inclua o texto do discente/verdadeiro, se houver)' : 'Descrição'), h('textarea', { class: 'rt-in', rows: 7, maxLength: 3500, oninput: (e) => (v.x = e.target.value) }, v.x)),
        btn('rt-btn primary', 'check', rec ? 'Salvar' : isGm ? 'Criar' : 'Enviar para o Mestre', () => save()),
        rec && btn('rt-btn ghost', 'trash-2', 'Apagar', () => { m.close(); delRec(rec); }));
    };
    const save = () => {
      const n = v.n.trim();
      if (n.length < 2) return api.toast('Dê um nome');
      if (v.x.trim().length < 10) return api.toast('Escreva a descrição');
      if (nameTaken(n, rec?.id)) return api.toast('Já existe algo com esse nome');
      const nel = v.nel?.n && !O.ELEM[O.elemId(v.nel.n)] ? { n: v.nel.n.slice(0, 20), c: /^#[0-9a-f]{6}$/i.test(v.nel.c) ? v.nel.c : '#2f8f6b' } : null;
      const el = v.el.filter((id) => O.ELEM[id] || (nel && id === O.elemId(nel.n)));
      if (nel && !el.includes(O.elemId(nel.n)) && (v.t === 'ritual' || v.cat === 'paranormal')) el.push(O.elemId(nel.n));
      let d;
      if (v.t === 'ritual') {
        if (!el.length) return api.toast('Escolha ao menos um elemento');
        d = { n, ci: v.ci, el, ex: v.ex.trim() || 'padrão', al: v.al.trim(), tg: v.tg.trim(), du: v.du.trim(), re: v.re.trim(), x: v.x.trim(), dis: v.dis || 0, ver: v.ver || 0 };
      } else d = { n, cat: v.cat, req: v.req.trim(), x: v.x.trim(), el: v.cat === 'paranormal' ? el.slice(0, 1) : [] };
      if (nel && d.el.includes(O.elemId(nel.n))) d.nel = nel;
      api.put({ k: 'rpgh', id: rec?.id || 'rpgh:' + O.rid(12), cp: S.cp, uid: rec?.uid || me.id, t: v.t, st: isGm ? 'ok' : 'pend', d, ts: rec?.ts || Date.now() });
      m.close();
      api.toast(isGm ? 'Criado e aprovado' : 'Enviado: o Mestre vai avaliar');
    };
    draw();
  }

  // ---------------------------------------------------------- aprovação (Grimório > Pendentes e Mestre)
  const preview = (r) => (r.t === 'ritual' ? V.ritual({ ...r.d, img: [], hb: 1, el: r.d.el || [] }) : V.poder({ ...r.d, hb: 1, el: r.d.cat === 'paranormal' ? r.d.el?.[0] : '' }));
  const decide = (r, st) => {
    const done = (nt = '') => {
      api.put({ ...r, st, nt: String(nt).slice(0, 200) });
      T.note(`${st === 'ok' ? 'Aprovado' : 'Recusado'}: ${r.d.n} (${T.userName(r.uid)})${st === 'ok' && r.d.nel ? `, com o elemento novo ${r.d.nel.n}` : ''}`, 'sys');
    };
    if (st === 'no') askBox('Recusar', `Recusar "${r.d.n}"? O autor vê o motivo.`, done, { input: true, ok: 'Recusar' });
    else done();
  };
  const pendCard = (r) => h('div', 'op-pend',
    h('div', 'op-pend-h', h('span', 'rt-tag', r.t === 'ritual' ? 'Ritual' : KIND_LABEL[r.d.cat] || 'Poder'), h('small', 'muted', `proposto por ${T.userName(r.uid)}`), r.d.nel && h('span', 'rt-tag hb', `Elemento novo: ${r.d.nel.n}`)),
    preview(r),
    h('div', 'rt-row',
      btn('rt-btn primary', 'check', 'Aprovar', () => decide(r, 'ok')),
      btn('rt-btn ghost', 'x', 'Recusar', () => decide(r, 'no')),
      btn('rt-chip', 'pencil', 'Editar', () => form(r))));
  // painel que a aba Mestre mostra
  hooks.pendingSection = () => {
    const p = pending();
    return h('section', 'rt-sec op-pending', h('h3', null, ic('sparkles'), 'Aprovações pendentes', p.length ? h('em', 'op-badge', p.length) : null),
      p.length ? p.map(pendCard) : h('p', 'muted', 'Nada esperando. Os jogadores criam rituais e poderes na aba Grimório; o que chegar aparece aqui.'));
  };

  // ---------------------------------------------------------- consulta
  const CATS = () => {
    const D = T.D;
    const powers = () => [
      ...D.poderesGerais.map((p) => ({ ...p, _g: p.comum ? 'Poder comum' : 'Poder geral', _k: 'geral' })),
      ...D.poderesParanormais.map((p) => ({ ...p, _g: `Paranormal · ${O.ELEM[p.el]?.n || 'Geral'}`, _k: 'paranormal' })),
      ...D.classes.flatMap((c) => (c.pod || []).map((p) => ({ ...p, _g: `Poder de ${c.n.toLowerCase()}`, _k: c.id }))),
    ];
    const habs = () => D.classes.flatMap((c) => [...(c.hab || []).map((a) => (Array.isArray(a) ? { n: a[1], x: a[2], _g: `${c.n} · ${a[0]}º estágio`, _c: c } : { n: a.n, x: a.x, _g: `${c.n} · NEX ${a.nex}%`, _c: c })), ...(c.gen || []).map((a) => ({ ...a, _g: `${c.n} · geral`, _c: c }))]);
    const trilhas = () => D.classes.flatMap((c) => (c.trilhas || []).map((t) => ({ ...t, _g: c.n })));
    return [
      ['rituais', 'Rituais', () => D.rituais, (r) => r.n, (r) => `${r.ci}º círculo · ${O.ritualElems(r)}${r.hb ? ' · da mesa' : ''}`, V.ritual],
      ['poderes', 'Poderes', powers, (p) => p.n, (p) => p._g + (p.req ? ' · ' + p.req : '') + (p.hb ? ' · da mesa' : ''), (p) => V.poder({ ...p, el: p._k === 'paranormal' ? p.el : '' })],
      ['habilidades', 'Habilidades de classe', habs, (a) => a.n, (a) => a._g, (a) => h('div', 'rt-entry op-entry', h('div', 'rt-entry-h', h('b', null, a.n), h('span', 'rt-tag', a._g)), T.prose(a.x))],
      ['trilhas', 'Trilhas', trilhas, (t) => t.n, (t) => t._g + (t.src === 'sh' ? ' · Sobrevivendo' : ''), (t) => h('div', 'rt-entry op-entry', h('div', 'rt-entry-h', h('b', null, t.n), h('span', 'rt-tag', t._g)), t.req && h('p', 'muted', 'Requisito: ' + t.req), V.trilha(t))],
      ['origens', 'Origens', () => D.origens, (o) => o.n, (o) => `${o.sk.map(V.skName).join(' · ')}${o.src === 'sh' ? ' · Sobrevivendo' : ''}`, V.origem],
    ].map(([id, label, get, title, sub, view]) => ({ id, label, get, title, sub, view }));
  };

  hooks.renderGrimorio = (body) => {
    hooks.sync();
    const G = (S.opg ||= { cat: 'rituais', q: '', el: '', ci: 0, sel: null, selCat: '', mine: false });
    const gm = T.isGm();
    const cats = CATS();
    const mineRecs = recs().filter((r) => r.uid === me.id);
    const pend = pending();
    if (!cats.some((c) => c.id === G.cat) && !['minhas', 'pend'].includes(G.cat)) G.cat = 'rituais';
    const list = h('div', 'rt-pick-list');
    const detail = h('div', 'rt-pick-detail');
    const filters = h('div', 'op-gfil');
    const drawFilters = () => fill(filters,
      h('div', 'op-elfil', h('button', { class: 'rt-chip' + (!G.el ? ' on' : ''), onclick: () => { G.el = ''; draw(); drawFilters(); } }, 'Todos'),
        Object.entries(O.ELEM).map(([id, e]) => h('button', { class: 'rt-chip op-elchip' + (G.el === id ? ' on' : ''), title: e.n, onclick: () => { G.el = G.el === id ? '' : id; draw(); drawFilters(); } }, U.elSym(id, 20), e.n))),
      G.cat === 'rituais' && h('div', 'op-elfil', [0, 1, 2, 3, 4].map((n) => h('button', { class: 'rt-chip' + (G.ci === n ? ' on' : ''), onclick: () => { G.ci = n; draw(); drawFilters(); } }, n ? `${n}º círculo` : 'Todos os círculos'))));
    const elMatch = (c, it) => !G.el || (c.id === 'rituais' ? it.el.includes(G.el) : c.id === 'poderes' ? it.el === G.el : false);
    const draw = () => {
      if (G.cat === 'minhas' || G.cat === 'pend') {
        const items = G.cat === 'pend' ? pend : mineRecs;
        fill(list);
        fill(detail, items.length ? items.map((r) => (G.cat === 'pend' ? pendCard(r) : h('div', 'op-pend', h('div', 'op-pend-h', h('b', null, r.d.n), h('span', { class: 'rt-tag ' + (r.st === 'ok' ? 'good' : r.st === 'no' ? 'bad' : '') }, { ok: 'Aprovado', no: 'Recusado', pend: 'Aguardando o Mestre' }[r.st]), r.st === 'no' && r.nt && h('small', 'muted', 'Mestre: ' + r.nt)), preview(r),
          h('div', 'rt-row', r.st !== 'ok' && btn('rt-chip', 'pencil', 'Editar', () => form(r)), btn('rt-chip danger', 'trash-2', 'Apagar', () => delRec(r)))))) : h('div', 'rt-empty', G.cat === 'pend' ? 'Nenhuma proposta esperando.' : 'Você ainda não criou nada. Use "Criar" para propor um ritual ou poder.'));
        return;
      }
      const c = cats.find((x) => x.id === G.cat);
      const nq = norm(G.q);
      const res = c.get().filter((it) => elMatch(c, it) && (c.id !== 'rituais' || !G.ci || it.ci === G.ci) && (!nq || norm(c.title(it)).includes(nq) || (nq.length > 3 && norm(it.x || '').includes(nq))));
      fill(list, ...res.slice(0, 300).map((it) => h('button', { class: 'rt-pick-i' + (G.sel === it ? ' on' : ''), onclick: () => { G.sel = it; G.selCat = c.id; draw(); if (matchMedia('(max-width: 760px)').matches) detail.scrollIntoView({ behavior: 'smooth', block: 'start' }); } },
        c.id === 'rituais' && it.img?.[0] ? h('img', { class: 'op-thumb', src: 'rpg-op/rituais/' + it.img[0], alt: '', loading: 'lazy' }) : c.id === 'rituais' ? U.elSym(it.el[0], 28) : null,
        h('span', 'op-pi-t', h('b', null, c.title(it)), h('small', null, c.sub(it))))), res.length > 300 ? h('div', 'muted', `Mais ${res.length - 300} itens: use a busca`) : null, !res.length ? h('div', 'muted', 'Nada encontrado.') : null);
      fill(detail, G.sel && G.selCat === c.id && c.get().includes(G.sel) ? c.view(G.sel) : h('div', 'rt-empty', `${c.get().length} em ${c.label.toLowerCase()}. Escolha um item para ver os detalhes.`));
    };
    const top = h('div', 'op-gtop',
      h('div', 'rt-cats', [...cats.map((c) => [c.id, c.label, c.get().length]), ['minhas', 'Minhas criações', mineRecs.length], ...(gm ? [['pend', 'Pendentes', pend.length]] : [])].map(([id, l, n]) => h('button', { class: 'rt-cat' + (G.cat === id ? ' on' : '') + (id === 'pend' && n ? ' alert' : ''), onclick: () => { G.cat = id; G.sel = null; G.selCat = ''; T.renderTab(); } }, l, n ? h('em', null, n) : null))),
      h('div', 'rt-pick-top',
        h('input', { class: 'rt-in grow', placeholder: 'Buscar no grimório…', value: G.q, oninput: (e) => { G.q = e.target.value; draw(); } }),
        btn('rt-btn primary', 'plus', 'Criar', () => form())));
    fill(body, h('div', 'op-livro op-grim', top, !['minhas', 'pend'].includes(G.cat) && filters, h('div', 'rt-pick', h('div', 'rt-pick-body', list, detail))));
    drawFilters();
    draw();
  };

  hooks.pendingCount = () => pending().length;
}
