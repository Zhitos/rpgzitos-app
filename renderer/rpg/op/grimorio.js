// Aba Grimório de Ordem Paranormal: pesquisa de rituais, poderes, habilidades de classe, trilhas e origens (só consulta).
// Qualquer jogador pode propor um ritual ou poder novo; ele fica "pendente" até o Mestre aprovar. Quando é aprovado
// entra no sistema da campanha (aparece aqui, no Livro, na ficha e nas escolhas) e, se trouxe um elemento novo, o elemento também.
import * as O from './rules.js';

const KIND_LABEL = { hab: 'Habilidade', geral: 'Poder geral', paranormal: 'Poder paranormal', combatente: 'Poder de combatente', especialista: 'Poder de especialista', ocultista: 'Poder de ocultista' };

export function installGrimorio(T, hooks, V, U) {
  const { h, api, S, ic, btn, me, fill } = T;
  const norm = O.norm;

  // ---------------------------------------------------------- criações dos jogadores -> dados da campanha
  const recs = () => T.recs('rpgh').filter((r) => !r.del && r.d && ['ritual', 'poder', 'hab'].includes(r.t));
  const pending = () => recs().filter((r) => r.st === 'pend');
  const approved = () => recs().filter((r) => r.st === 'ok');
  const elOf = (r) => (r.d.nel?.n ? { id: O.elemId(r.d.nel.n), n: r.d.nel.n, c: r.d.nel.c } : null);

  // recompõe as listas do livro: base + aprovados. Chamado a cada desenho de aba (barato) e quando chegam registros.
  hooks.sync = () => {
    const D = T.D;
    if (!D) return;
    const B = (D._b ||= { rituais: D.rituais, ger: D.poderesGerais, par: D.poderesParanormais, cls: Object.fromEntries(D.classes.map((c) => [c.id, c.pod || []])), hab: Object.fromEntries(D.classes.map((c) => [c.id, c.hab || []])), gen: Object.fromEntries(D.classes.map((c) => [c.id, c.gen || []])) });
    const ok = approved().sort((a, b) => (a.ts || 0) - (b.ts || 0));
    O.registerElements(ok.map(elOf).filter(Boolean));
    const author = (r) => T.userName(r.uid);
    D.rituais = [...B.rituais, ...ok.filter((r) => r.t === 'ritual').map((r) => ({ ...r.d, id: r.id, el: r.d.el || [], img: [], hb: 1, by: author(r), nel: undefined, sym: undefined, symf: /^f:[a-z0-9]{6,40}$/i.test(r.d.sym || '') ? r.d.sym : '', symu: r.uid }))];
    const pw = ok.filter((r) => r.t === 'poder');
    D.poderesGerais = [...B.ger, ...pw.filter((r) => r.d.cat === 'geral').map((r) => ({ n: r.d.n, x: r.d.x, req: r.d.req || '', hb: 1, by: author(r) }))];
    D.poderesParanormais = [...B.par, ...pw.filter((r) => r.d.cat === 'paranormal').map((r) => ({ n: r.d.n, x: r.d.x, req: r.d.req || '', el: r.d.el?.[0] || 'geral', hb: 1, by: author(r) }))];
    for (const c of D.classes) c.pod = [...(B.cls[c.id] || []), ...pw.filter((r) => r.d.cat === c.id).map((r) => ({ n: r.d.n, x: r.d.x, req: r.d.req || '', hb: 1, by: author(r) }))];
    // habilidades aprovadas entram na classe: com NEX (ou estágio) a ficha dá ao chegar lá; sem, valem sempre ("geral")
    const hb = ok.filter((r) => r.t === 'hab');
    const habText = (r) => (r.d.u ? `${r.d.u}. ` : '') + r.d.x;
    for (const c of D.classes) {
      const mine = hb.filter((r) => r.d.cls === c.id);
      const timed = mine.filter((r) => r.d.nex > 0).sort((a, b) => a.d.nex - b.d.nex);
      c.hab = [...(B.hab[c.id] || []), ...timed.map((r) => (c.id === 'sobrevivente' ? [r.d.nex, r.d.n, habText(r)] : { n: r.d.n, x: habText(r), nex: r.d.nex, hb: 1, by: author(r) }))];
      c.gen = [...(B.gen[c.id] || []), ...mine.filter((r) => !(r.d.nex > 0)).map((r) => ({ n: r.d.n, x: habText(r), hb: 1, by: author(r) }))];
    }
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

  // ---------------------------------------------------------- formulário de criação: ritual, habilidade ou poder
  const TYPES = [
    ['ritual', 'Ritual', 'sparkles', 'Círculo, elemento e símbolo'],
    ['hab', 'Habilidade', 'swords', 'De uma classe, ganha num NEX'],
    ['poder', 'Poder', 'flame', 'Geral, paranormal ou de classe'],
  ];
  const POWER_CATS = [['geral', 'Geral'], ['paranormal', 'Paranormal'], ['combatente', 'Combatente'], ['especialista', 'Especialista'], ['ocultista', 'Ocultista']];
  const EL_COLORS = ['#2f8f6b', '#3a6fb0', '#c2571a', '#7a4a2a', '#a01870', '#5b5b5b'];
  function form(rec) {
    const isGm = T.isGm();
    const d0 = rec?.d || {};
    const v = {
      t: rec?.t || S.opgNewType || 'ritual', n: d0.n || '', ci: d0.ci || 1, el: [...(d0.el || [])], nel: d0.nel ? { ...d0.nel } : null, newOpen: !!d0.nel,
      ex: d0.ex || 'padrão', al: d0.al || '', tg: d0.tg || '', du: d0.du || '', re: d0.re || '', x: d0.x || '', dis: d0.dis || 0, ver: d0.ver || 0,
      cat: d0.cat || 'geral', req: d0.req || '', cls: d0.cls || 'combatente', nex: d0.nex ?? 5, u: d0.u || '', sym: /^f:[a-z0-9]{6,40}$/i.test(d0.sym || '') ? d0.sym : '',
    };
    const box = h('div', 'op-hbform');
    const m = T.modal(rec ? 'Editar proposta' : 'Nova criação', box, { wide: true });
    m.el.classList.add('op-hbov');
    const upd = (k) => (e) => (v[k] = e.target.value);
    const fld = (label, node, cls = '') => h('label', 'op-fld ' + cls, h('span', null, label), node);
    const inp = (key, ph = '', max = 80) => h('input', { class: 'rt-in', value: v[key], maxLength: max, placeholder: ph, oninput: upd(key) });
    const multiEl = () => v.t === 'ritual';
    const toggleEl = (id) => { v.el = multiEl() ? (v.el.includes(id) ? v.el.filter((x) => x !== id) : [...v.el, id]) : (v.el[0] === id ? [] : [id]); draw(); };
    const elPicker = () => {
      const newId = v.nel?.n ? O.elemId(v.nel.n) : '';
      return h('div', 'op-fld',
        h('span', null, multiEl() ? 'Elementos (um ou mais)' : 'Elemento'),
        h('div', 'op-elpick',
          Object.entries(O.ELEM).map(([id, e]) => h('button', { type: 'button', class: 'op-elbtn' + (v.el.includes(id) ? ' on' : ''), style: { '--c': e.c, '--tx': e.tx }, onclick: () => toggleEl(id) }, e.img ? h('img', { src: e.img, alt: '' }) : U.elSym(id, 18), e.n)),
          h('button', { type: 'button', class: 'op-elbtn add' + (v.newOpen ? ' on' : ''), onclick: () => { v.newOpen = !v.newOpen; if (!v.newOpen && v.nel) { v.el = v.el.filter((x) => x !== newId); v.nel = null; } draw(); } }, v.newOpen ? '✕ Sem elemento novo' : '+ Elemento novo')),
        v.newOpen && h('div', 'op-newel',
          h('input', { class: 'rt-in', maxLength: 20, placeholder: 'Nome do elemento novo', value: v.nel?.n || '', oninput: (e) => {
            const old = v.nel ? O.elemId(v.nel.n) : '';
            const n = e.target.value.trim();
            v.nel = n ? { n, c: v.nel?.c || EL_COLORS[0] } : null;
            const id = v.nel ? O.elemId(v.nel.n) : '';
            v.el = v.el.filter((x) => x !== old);
            if (id && !v.el.includes(id)) v.el = multiEl() ? [...v.el, id] : [id];
          } }),
          h('div', 'op-swatches', EL_COLORS.map((c) => h('button', { type: 'button', class: 'op-sw' + ((v.nel?.c || EL_COLORS[0]) === c ? ' on' : ''), style: { background: c }, title: 'Cor do elemento', onclick: () => { v.nel = { n: v.nel?.n || '', c }; draw(); } })),
            h('input', { type: 'color', class: 'op-sw', value: v.nel?.c || EL_COLORS[0], title: 'Outra cor', oninput: (e) => { v.nel = { n: v.nel?.n || '', c: e.target.value }; } })),
          h('small', null, 'Se o Mestre aprovar, o elemento passa a existir na mesa e qualquer um pode usar.')));
    };
    // símbolo do ritual: uma imagem enviada por quem cria (como os símbolos desenhados do livro); sem ela vale o símbolo do elemento
    const symBox = () => h('div', 'op-fld op-symbox',
      h('span', null, 'Símbolo do ritual (opcional)'),
      h('div', 'op-symrow',
        h('div', 'op-symprev', v.sym ? V.fileImg(v.sym, rec?.uid || me.id, 'op-rsym', 'Símbolo') : U.elSym(v.el[0], 56) || h('span', 'op-symnone', 'sem imagem')),
        h('div', 'op-symact',
          btn('rt-btn ghost sm', 'image', v.sym ? 'Trocar imagem' : 'Enviar imagem', () => T.pickImage((id) => { v.sym = id; draw(); }, 1), 'PNG, JPG ou WebP de até 1 MB; fundo transparente fica melhor'),
          v.sym && btn('rt-chip', 'x', 'Tirar', () => { v.sym = ''; draw(); }),
          h('small', 'muted', 'Quem aprovar o ritual aprova também a imagem. Aparece na ficha, no grimório e quando alguém conjura.'))));
    const seg = (items, cur, on) => h('div', 'op-seg', items.map(([id, l]) => h('button', { type: 'button', class: 'op-segb' + (cur === id ? ' on' : ''), onclick: () => on(id) }, l)));
    const draw = () => {
      const cls = D().classes.find((c) => c.id === v.cls) || D().classes[0];
      const surv = cls.id === 'sobrevivente';
      const whenOpts = surv ? [[0, 'Sempre (geral da classe)'], ...[1, 2, 3, 4, 5].map((n) => [n, `${n}º estágio`])] : [[0, 'Sempre (geral da classe)'], ...O.NEX_STEPS.map((n) => [n, `NEX ${n}%`])];
      if (!whenOpts.some(([n]) => n === +v.nex)) v.nex = whenOpts[1][0];
      const body =
        v.t === 'ritual'
          ? [
            h('div', 'op-row2',
              fld('Nome do ritual', inp('n', 'Ex.: Chama Esmeralda', 60), 'grow'),
              h('div', 'op-fld', h('span', null, 'Círculo'), seg([1, 2, 3, 4].map((n) => [n, `${n}º`]), v.ci, (n) => { v.ci = n; draw(); }), h('small', 'op-cost', `Custo: ${O.CIRCLE_PE[v.ci]} PE`))),
            elPicker(),
            symBox(),
            h('div', 'op-ficha-tec',
              h('span', 'op-sub', 'Ficha do ritual'),
              h('div', 'op-grid3',
                fld('Execução', inp('ex', 'padrão', 40)),
                fld('Alcance', inp('al', 'toque, curto…', 40)),
                fld('Duração', inp('du', 'cena, sustentada…', 40)),
                fld('Alvo / área / efeito', inp('tg', 'Alvo: 1 ser', 140), 'span2'),
                fld('Resistência', inp('re', 'Vontade anula', 60)),
                fld('Discente (+PE)', h('input', { class: 'rt-in', type: 'number', min: 0, max: 20, value: v.dis || '', placeholder: 'não tem', oninput: (e) => (v.dis = O.clamp(+e.target.value || 0, 0, 20)) })),
                fld('Verdadeiro (+PE)', h('input', { class: 'rt-in', type: 'number', min: 0, max: 20, value: v.ver || '', placeholder: 'não tem', oninput: (e) => (v.ver = O.clamp(+e.target.value || 0, 0, 20)) })))),
            fld('Descrição (com o que muda no discente e no verdadeiro)', h('textarea', { class: 'rt-in', rows: 6, maxLength: 3500, placeholder: 'O que o ritual faz…', oninput: upd('x') }, v.x)),
          ]
          : v.t === 'hab'
            ? [
              fld('Nome da habilidade', inp('n', 'Ex.: Reflexos de Caçador', 60)),
              h('div', 'op-grid3',
                fld('Classe', h('select', { class: 'rt-sel', onchange: (e) => { v.cls = e.target.value; draw(); } }, D().classes.map((c) => h('option', { value: c.id, selected: c.id === cls.id }, c.n)))),
                fld(surv ? 'Quando ganha' : 'Ganha em', h('select', { class: 'rt-sel', onchange: (e) => (v.nex = +e.target.value) }, whenOpts.map(([n, l]) => h('option', { value: n, selected: +v.nex === n }, l)))),
                fld('Custo / uso (opcional)', inp('u', '2 PE, ação de movimento', 60))),
              fld('Descrição', h('textarea', { class: 'rt-in', rows: 7, maxLength: 3500, placeholder: 'O que a habilidade faz…', oninput: upd('x') }, v.x)),
              h('small', 'op-note', 'Aprovada, ela entra na classe: todo agente dessa classe passa a tê-la ao chegar no NEX escolhido.'),
            ]
            : [
              fld('Nome do poder', inp('n', 'Ex.: Pele de Cinzas', 60)),
              h('div', 'op-fld', h('span', null, 'Tipo de poder'), seg(POWER_CATS, v.cat, (id) => { v.cat = id; if (id !== 'paranormal') { v.el = []; v.nel = null; v.newOpen = false; } draw(); })),
              v.cat === 'paranormal' && elPicker(),
              fld('Pré-requisito (opcional)', inp('req', 'Ex.: For 2, treinado em Luta, NEX 40%', 60)),
              fld('Descrição', h('textarea', { class: 'rt-in', rows: 7, maxLength: 3500, placeholder: 'O que o poder faz…', oninput: upd('x') }, v.x)),
              h('small', 'op-note', 'Aprovado, ele aparece na lista de poderes para escolher na ficha.'),
            ];
      fill(box,
        h('div', 'op-hbscroll',
          !rec && h('div', 'op-kinds', TYPES.map(([id, l, icn, sub]) => h('button', { type: 'button', class: 'op-kind' + (v.t === id ? ' on' : ''), onclick: () => { v.t = id; S.opgNewType = id; if (id !== 'ritual') v.el = v.el.slice(0, 1); draw(); } }, ic(icn), h('b', null, l), h('small', null, sub)))),
          h('p', 'op-intro', isGm ? 'Como Mestre, o que você criar já entra aprovado na mesa.' : 'Sua criação fica pendente até o Mestre aprovar. Aprovada, ela vale para toda a mesa.'),
          body),
        h('div', 'op-hbfoot',
          rec && btn('rt-btn ghost danger', 'trash-2', 'Apagar', () => { m.close(); delRec(rec); }),
          h('span', 'grow'),
          btn('rt-btn ghost', 'x', 'Cancelar', () => m.close()),
          btn('rt-btn primary', 'check', rec ? 'Salvar' : isGm ? 'Criar' : 'Enviar ao Mestre', () => save())));
    };
    const D = () => T.D;
    const save = () => {
      const n = v.n.trim();
      if (n.length < 2) return api.toast('Dê um nome');
      if (v.x.trim().length < 10) return api.toast('Escreva a descrição');
      if (nameTaken(n, rec?.id)) return api.toast('Já existe algo com esse nome');
      const nel = v.nel?.n && !O.ELEM[O.elemId(v.nel.n)] ? { n: v.nel.n.slice(0, 20), c: /^#[0-9a-f]{6}$/i.test(v.nel.c) ? v.nel.c : EL_COLORS[0] } : null;
      const el = v.el.filter((id) => O.ELEM[id] || (nel && id === O.elemId(nel.n)));
      if (nel && !el.includes(O.elemId(nel.n)) && (v.t === 'ritual' || v.cat === 'paranormal')) el.push(O.elemId(nel.n));
      let d;
      if (v.t === 'ritual') {
        if (!el.length) return api.toast('Escolha ao menos um elemento');
        d = { n, ci: v.ci, el, ex: v.ex.trim() || 'padrão', al: v.al.trim(), tg: v.tg.trim(), du: v.du.trim(), re: v.re.trim(), x: v.x.trim(), dis: v.dis || 0, ver: v.ver || 0 };
        if (v.sym) d.sym = v.sym;
      } else if (v.t === 'hab') d = { n, cls: v.cls, nex: +v.nex || 0, u: v.u.trim(), x: v.x.trim() };
      else d = { n, cat: v.cat, req: v.req.trim(), x: v.x.trim(), el: v.cat === 'paranormal' ? el.slice(0, 1) : [] };
      if (nel && d.el?.includes(O.elemId(nel.n))) d.nel = nel;
      api.put({ k: 'rpgh', id: rec?.id || 'rpgh:' + O.rid(12), cp: S.cp, uid: rec?.uid || me.id, t: v.t, st: isGm ? 'ok' : 'pend', d, ts: rec?.ts || Date.now() });
      m.close();
      api.toast(isGm ? 'Criado e aprovado' : 'Enviado: o Mestre vai avaliar');
    };
    draw();
  }

  // ---------------------------------------------------------- aprovação (Grimório > Pendentes e Mestre)
  const clsName = (id) => T.D.classes.find((c) => c.id === id)?.n || id;
  const habWhen = (d) => (!(d.nex > 0) ? 'sempre' : d.cls === 'sobrevivente' ? `${d.nex}º estágio` : `NEX ${d.nex}%`);
  const preview = (r) => (r.t === 'ritual' ? V.ritual({ ...r.d, img: [], hb: 1, el: r.d.el || [], symf: /^f:[a-z0-9]{6,40}$/i.test(r.d.sym || '') ? r.d.sym : '', symu: r.uid })
    : r.t === 'hab' ? h('div', 'rt-entry op-entry', h('div', 'rt-entry-h', h('b', null, r.d.n), h('span', 'rt-tag', `${clsName(r.d.cls)} · ${habWhen(r.d)}`), h('span', 'rt-tag hb', 'Criado na mesa')), r.d.u && h('p', 'op-lead', r.d.u), T.prose(r.d.x))
    : V.poder({ ...r.d, hb: 1, el: r.d.cat === 'paranormal' ? r.d.el?.[0] : '' }));
  const decide = (r, st) => {
    const done = (nt = '') => {
      api.put({ ...r, st, nt: String(nt).slice(0, 200) });
      T.note(`${st === 'ok' ? 'Aprovado' : 'Recusado'}: ${r.d.n} (${T.userName(r.uid)})${st === 'ok' && r.d.nel ? `, com o elemento novo ${r.d.nel.n}` : ''}`, 'sys');
    };
    if (st === 'no') askBox('Recusar', `Recusar "${r.d.n}"? O autor vê o motivo.`, done, { input: true, ok: 'Recusar' });
    else done();
  };
  const pendCard = (r) => h('div', 'op-pend',
    h('div', 'op-pend-h', h('span', 'rt-tag', r.t === 'ritual' ? 'Ritual' : r.t === 'hab' ? 'Habilidade' : KIND_LABEL[r.d.cat] || 'Poder'), h('small', 'muted', `proposto por ${T.userName(r.uid)}`), r.d.nel && h('span', 'rt-tag hb', `Elemento novo: ${r.d.nel.n}`)),
    preview(r),
    h('div', 'rt-row',
      btn('rt-btn primary', 'check', 'Aprovar', () => decide(r, 'ok')),
      btn('rt-btn ghost', 'x', 'Recusar', () => decide(r, 'no')),
      btn('rt-chip', 'pencil', 'Editar', () => form(r))));
  // painel que a aba Mestre mostra
  hooks.pendingSection = () => {
    const p = pending();
    return h('section', 'rt-sec op-pending', h('h3', null, ic('sparkles'), 'Aprovações pendentes', p.length ? h('em', 'op-badge', p.length) : null),
      p.length ? p.map(pendCard) : h('p', 'muted', 'Nada esperando. Os jogadores criam rituais, habilidades e poderes na aba Grimório; o que chegar aparece aqui.'));
  };

  // ---------------------------------------------------------- consulta
  const CATS = () => {
    const D = T.D;
    const powers = () => [
      ...D.poderesGerais.map((p) => ({ ...p, _g: p.comum ? 'Poder comum' : 'Poder geral', _k: 'geral' })),
      ...D.poderesParanormais.map((p) => ({ ...p, _g: `Paranormal · ${O.ELEM[p.el]?.n || 'Geral'}`, _k: 'paranormal' })),
      ...D.classes.flatMap((c) => (c.pod || []).map((p) => ({ ...p, _g: `Poder de ${c.n.toLowerCase()}`, _k: c.id }))),
    ];
    const habs = () => D.classes.flatMap((c) => [...(c.hab || []).map((a) => (Array.isArray(a) ? { n: a[1], x: a[2], _g: `${c.n} · ${a[0]}º estágio`, _c: c } : { n: a.n, x: a.x, hb: a.hb, _g: `${c.n} · NEX ${a.nex}%`, _c: c })), ...(c.gen || []).map((a) => ({ ...a, _g: `${c.n} · geral`, _c: c }))]);
    const trilhas = () => D.classes.flatMap((c) => (c.trilhas || []).map((t) => ({ ...t, _g: c.n })));
    return [
      ['rituais', 'Rituais', () => D.rituais, (r) => r.n, (r) => `${r.ci}º círculo · ${O.ritualElems(r)}${r.hb ? ' · da mesa' : ''}`, V.ritual],
      ['poderes', 'Poderes', powers, (p) => p.n, (p) => p._g + (p.req ? ' · ' + p.req : '') + (p.hb ? ' · da mesa' : ''), (p) => V.poder({ ...p, el: p._k === 'paranormal' ? p.el : '' })],
      ['habilidades', 'Habilidades de classe', habs, (a) => a.n, (a) => a._g + (a.hb ? ' · da mesa' : ''), (a) => h('div', 'rt-entry op-entry', h('div', 'rt-entry-h', h('b', null, a.n), h('span', 'rt-tag', a._g), a.hb && h('span', 'rt-tag hb', 'Criado na mesa')), T.prose(a.x))],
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
          h('div', 'rt-row', r.st !== 'ok' && btn('rt-chip', 'pencil', 'Editar', () => form(r)), btn('rt-chip danger', 'trash-2', 'Apagar', () => delRec(r)))))) : h('div', 'rt-empty', G.cat === 'pend' ? 'Nenhuma proposta esperando.' : 'Você ainda não criou nada. Use "Criar" para propor um ritual, uma habilidade ou um poder.'));
        return;
      }
      const c = cats.find((x) => x.id === G.cat);
      const nq = norm(G.q);
      const res = c.get().filter((it) => elMatch(c, it) && (c.id !== 'rituais' || !G.ci || it.ci === G.ci) && (!nq || norm(c.title(it)).includes(nq) || (nq.length > 3 && norm(it.x || '').includes(nq))));
      fill(list, ...res.slice(0, 300).map((it) => h('button', { class: 'rt-pick-i' + (G.sel === it ? ' on' : ''), onclick: () => { G.sel = it; G.selCat = c.id; draw(); if (matchMedia('(max-width: 760px)').matches) { const sc = detail.closest('.op-grim'); sc?.scrollTo({ top: detail.offsetTop - 8, behavior: 'smooth' }); } } },
        c.id === 'rituais' && it.img?.[0] ? h('img', { class: 'op-thumb', src: 'rpg-op/rituais/' + it.img[0], alt: '', loading: 'lazy' }) : c.id === 'rituais' && it.symf ? V.fileImg(it.symf, it.symu, 'op-thumb', '') : c.id === 'rituais' ? U.elSym(it.el[0], 28) : null,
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
