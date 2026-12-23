// Aba Grimório de Ordem Paranormal: pesquisa de rituais, poderes, habilidades de classe, trilhas e origens.
// O Mestre também enxerga e edita (mesmo depois de aprovado) tudo o que a mesa criou, em "Minhas criações", inclusive os elementos.
// Qualquer jogador pode propor um ritual ou poder novo; ele fica "pendente" até o Mestre aprovar. Quando é aprovado
// entra no sistema da campanha (aparece aqui, no Livro, na ficha e nas escolhas) e, se trouxe um elemento novo, o elemento também.
import * as O from './rules.js';

const KIND_LABEL = { item: 'Item', hab: 'Habilidade', geral: 'Poder geral', paranormal: 'Poder paranormal', combatente: 'Poder de combatente', especialista: 'Poder de especialista', ocultista: 'Poder de ocultista' };

export function installGrimorio(T, hooks, V, U) {
  const { h, api, S, ic, btn, me, fill } = T;
  const norm = O.norm;

  // ---------------------------------------------------------- criações dos jogadores -> dados da campanha
  const recs = () => T.recs('rpgh').filter((r) => !r.del && r.d && ['ritual', 'poder', 'hab', 'elem', 'item'].includes(r.t));
  const pending = () => recs().filter((r) => r.st === 'pend');
  const approved = () => recs().filter((r) => r.st === 'ok');
  const elOf = (r) => (r.d.nel?.n ? { id: O.elemId(r.d.nel.n), n: r.d.nel.n, c: r.d.nel.c, img: elImg(r.d.nel.sym, r.d.nel.symu || r.uid), ban: elImg(r.d.nel.ban, r.d.nel.banu || r.d.nel.symu || r.uid) } : null);

  // imagens de elementos criados na mesa: o arquivo chega pela rede, então o endereço entra no cadastro assim que existir
  const urls = new Map();
  const asking = new Set();
  const elImg = (sym, uid) => {
    if (!/^f:[a-z0-9]{6,40}$/i.test(sym || '')) return '';
    if (urls.has(sym)) return urls.get(sym);
    if (!asking.has(sym)) {
      asking.add(sym);
      api.fileUrl(sym, uid).then((u) => {
        asking.delete(sym);
        if (!u) return;
        urls.set(sym, u);
        hooks.sync();
        if (!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) T.renderTab?.();
      });
    }
    return '';
  };

  // recompõe as listas do livro: base + aprovados. Chamado a cada desenho de aba (barato) e quando chegam registros.
  hooks.sync = () => {
    const D = T.D;
    if (!D) return;
    const B = (D._b ||= { arm: D.equip.armas, prot: D.equip.protecoes, eqg: D.equip.geral, rituais: D.rituais, ger: D.poderesGerais, par: D.poderesParanormais, cls: Object.fromEntries(D.classes.map((c) => [c.id, c.pod || []])), hab: Object.fromEntries(D.classes.map((c) => [c.id, c.hab || []])), gen: Object.fromEntries(D.classes.map((c) => [c.id, c.gen || []])) });
    const ok = approved().sort((a, b) => (a.ts || 0) - (b.ts || 0));
    O.registerElements([...ok.filter((r) => r.t === 'elem').map((r) => ({ id: O.elemId(r.d.n), n: r.d.n, c: r.d.c, img: elImg(r.d.sym, r.d.symu || r.uid), ban: elImg(r.d.ban, r.d.banu || r.d.symu || r.uid) })), ...ok.map(elOf).filter(Boolean)]);
    const author = (r) => T.userName(r.uid);
    // homebrew do grupo: rituais e poderes entram nas listas da ficha, com a marca Homebrew
    const HB = hooks.homebrew?.() || {};
    const hbTag = (x) => ({ hbw: 1, fonte: x.fonte, autor: x.autor });
    const hbRit = (HB.rituais || []).map((r) => ({ ...r, ...hbTag(r), el: r.el || [] }));
    const hbPw = (HB.poderes || []).map((p) => ({ n: p.n, x: p.x, req: p.req || '', el: p.el || 'geral', ...hbTag(p) }));
    D.rituais = [...B.rituais, ...hbRit, ...ok.filter((r) => r.t === 'ritual').map((r) => ({ ...r.d, id: r.id, el: r.d.el || [], img: [], hb: 1, by: author(r), nel: undefined, sym: undefined, symf: /^f:[a-z0-9]{6,40}$/i.test(r.d.sym || '') ? r.d.sym : '', symu: r.d.symu || r.uid }))];
    const pw = ok.filter((r) => r.t === 'poder');
    D.poderesGerais = [...B.ger, ...hbPw.filter((p) => p.el === 'geral'), ...pw.filter((r) => r.d.cat === 'geral').map((r) => ({ n: r.d.n, x: r.d.x, req: r.d.req || '', hb: 1, by: author(r) }))];
    D.poderesParanormais = [...B.par, ...hbPw.filter((p) => p.el !== 'geral'), ...pw.filter((r) => r.d.cat === 'paranormal').map((r) => ({ n: r.d.n, x: r.d.x, req: r.d.req || '', el: r.d.el?.[0] || 'geral', hb: 1, by: author(r) }))];
    for (const c of D.classes) c.pod = [...(B.cls[c.id] || []), ...pw.filter((r) => r.d.cat === c.id).map((r) => ({ n: r.d.n, x: r.d.x, req: r.d.req || '', hb: 1, by: author(r) }))];
    // itens aprovados entram no equipamento (Livro, Grimório e "Adicionar do livro" na ficha); os do homebrew também
    const its = ok.filter((r) => r.t === 'item');
    const mesaTag = (r) => ({ hb: 1, by: author(r) });
    const hbIt = (HB.itens || []).map((i) => ({ n: i.n, cat: i.cat || '0', e: i.e ?? 1, x: i.x || '', df: i.df, tipo: i.tipo, ...hbTag(i) }));
    D.equip.armas = [...B.arm, ...its.filter((r) => r.d.k === 'a').map((r) => ({ n: r.d.n, cat: r.d.cat, d: r.d.d, c: r.d.c, a: r.d.a, t: r.d.t, e: r.d.e, g: r.d.g, p: r.d.p, h: r.d.h, x: r.d.x, ...mesaTag(r) }))];
    D.equip.protecoes = [...B.prot, ...its.filter((r) => r.d.k === 'p').map((r) => ({ n: r.d.n, df: r.d.df, cat: r.d.cat, e: r.d.e, x: r.d.x, ...mesaTag(r) })), ...hbIt.filter((i) => i.df != null)];
    const loose = its.filter((r) => r.d.k === 'i').map((r) => ({ n: r.d.n, cat: r.d.cat, e: r.d.e, x: r.d.x, ...mesaTag(r) }));
    D.equip.geral = [...B.eqg, ...(loose.length ? [{ g: 'Criados na mesa', it: loose }] : []), ...(hbIt.some((i) => i.df == null) ? [{ g: 'Homebrew', it: hbIt.filter((i) => i.df == null) }] : [])];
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
    const all = [...(B.rituais || D.rituais), ...(B.ger || D.poderesGerais), ...(B.par || D.poderesParanormais), ...Object.values(B.cls || {}).flat(), ...(B.arm || []), ...(B.prot || []), ...(B.eqg || []).flatMap((g) => g.it)].map((x) => norm(x.n));
    const other = recs().filter((r) => r.id !== selfId).map((r) => norm(r.d.n));
    return [...all, ...other].includes(norm(n));
  };

  // ---------------------------------------------------------- formulário de criação: ritual, habilidade ou poder
  const TYPES = [
    ['ritual', 'Ritual', 'sparkles', 'Círculo, elemento e símbolo'],
    ['hab', 'Habilidade', 'swords', 'De uma classe, ganha num NEX'],
    ['poder', 'Poder', 'flame', 'Geral, paranormal ou de classe'],
    ['item', 'Item', 'shirt', 'Arma, proteção ou equipamento'],
  ];
  const ITEM_KINDS = [['i', 'Equipamento'], ['a', 'Arma'], ['p', 'Proteção']];
  const CATS_IT = ['0', 'I', 'II', 'III', 'IV'];
  const EL_TYPE = ['elem', 'Elemento', 'palette', 'Nome, cor, imagem e banner'];
  const POWER_CATS = [['geral', 'Geral'], ['paranormal', 'Paranormal'], ['combatente', 'Combatente'], ['especialista', 'Especialista'], ['ocultista', 'Ocultista']];
  const EL_COLORS = ['#2f8f6b', '#3a6fb0', '#c2571a', '#7a4a2a', '#a01870', '#5b5b5b'];
  function form(rec) {
    const isGm = T.isGm();
    const d0 = rec?.d || {};
    const v = {
      t: rec?.t || S.opgNewType || 'ritual', n: d0.n || '', ci: d0.ci || 1, el: [...(d0.el || [])], nel: d0.nel ? { ...d0.nel } : null, newOpen: !!d0.nel,
      ex: d0.ex || 'padrão', al: d0.al || '', tg: d0.tg || '', du: d0.du || '', re: d0.re || '', x: d0.x || '', dis: d0.dis || 0, ver: d0.ver || 0,
      it: { k: d0.k || 'i', cat: d0.cat && CATS_IT.includes(String(d0.cat)) ? String(d0.cat) : '0', e: d0.e ?? 1, d: d0.d || '1d6', c: d0.c || 'x2', a: d0.a || '—', t: d0.t || 'C', g: d0.g || 'cc', p: d0.p || 's', h: d0.h || '1', df: d0.df ?? 2 },
      cat: (rec?.t === 'item' ? '' : d0.cat) || 'geral', req: d0.req || '', cls: d0.cls || 'combatente', nex: d0.nex ?? 5, u: d0.u || '', sym: /^f:[a-z0-9]{6,40}$/i.test(d0.sym || '') ? d0.sym : '', symu: d0.symu || rec?.uid || me.id, ban: /^f:[a-z0-9]{6,40}$/i.test(d0.ban || '') ? d0.ban : '', banu: d0.banu || rec?.uid || me.id, c: d0.c || d0.nel?.c || EL_COLORS[0],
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
            v.nel = n ? { ...v.nel, n, c: v.nel?.c || EL_COLORS[0] } : null;
            const id = v.nel ? O.elemId(v.nel.n) : '';
            v.el = v.el.filter((x) => x !== old);
            if (id && !v.el.includes(id)) v.el = multiEl() ? [...v.el, id] : [id];
          } }),
          h('div', 'op-swatches', EL_COLORS.map((c) => h('button', { type: 'button', class: 'op-sw' + ((v.nel?.c || EL_COLORS[0]) === c ? ' on' : ''), style: { background: c }, title: 'Cor do elemento', onclick: () => { v.nel = { ...v.nel, n: v.nel?.n || '', c }; draw(); } })),
            h('input', { type: 'color', class: 'op-sw', value: v.nel?.c || EL_COLORS[0], title: 'Outra cor', oninput: (e) => { v.nel = { ...v.nel, n: v.nel?.n || '', c: e.target.value }; } })),
          // imagem (etiquetas e símbolos) e banner (fundo do cartão das ameaças) do elemento novo
          v.nel?.n && h('div', 'op-newel-img',
            h('div', 'op-newel-pic', v.nel.sym ? V.fileImg(v.nel.sym, v.nel.symu || me.id, 'op-rsym', 'Imagem') : h('span', 'op-symnone', 'sem imagem'),),
            btn('rt-btn primary sm', 'image', v.nel.sym ? 'Trocar imagem' : 'Adicionar imagem', () => T.pickImage((id) => { v.nel = { ...v.nel, sym: id, symu: me.id }; draw(); }, 2), 'PNG, JPG ou WebP de até 2 MB'),
            v.nel.sym && btn('rt-chip', 'x', 'Tirar', () => { const { sym, symu, ...rest } = v.nel; v.nel = rest; draw(); })),
          v.nel?.n && h('div', 'op-newel-img',
            h('div', { class: 'op-banprev' + (v.nel.ban ? '' : ' none'), style: { '--bc': v.nel.c || EL_COLORS[0] } }, v.nel.ban ? V.fileImg(v.nel.ban, v.nel.banu || me.id, 'op-banimg', 'Banner') : h('span', 'op-symnone', 'sem banner')),
            btn('rt-btn primary sm', 'image', v.nel.ban ? 'Trocar banner' : 'Adicionar banner', () => T.pickImage((id) => { v.nel = { ...v.nel, ban: id, banu: me.id }; draw(); }, 2), 'Imagem larga, tipo 1200x300; fica no fundo do cartão das ameaças'),
            v.nel.ban && btn('rt-chip', 'x', 'Tirar', () => { const { ban, banu, ...rest } = v.nel; v.nel = rest; draw(); })),
          h('small', null, 'Se o Mestre aprovar, o elemento passa a existir na mesa e qualquer um pode usar.')));
    };
    // imagem do ritual ou do elemento: enviada por quem cria (como os símbolos desenhados do livro); sem ela vale o símbolo do elemento
    const isEl = () => v.t === 'elem';
    const symBox = () => h('div', 'op-fld op-symbox',
      h('span', null, isEl() ? 'Imagem do elemento (opcional)' : 'Imagem do ritual (opcional)'),
      h('div', 'op-symrow',
        h('div', 'op-symprev', v.sym ? V.fileImg(v.sym, v.symu || rec?.uid || me.id, 'op-rsym', 'Imagem') : isEl() ? h('span', { class: 'op-elsym glyph big', style: { background: v.c, color: O.textOn(v.c) } }, (v.n.trim()[0] || '?').toUpperCase()) : U.elSym(v.el[0], 56) || h('span', 'op-symnone', 'sem imagem')),
        h('div', 'op-symact',
          btn('rt-btn primary sm', 'image', v.sym ? 'Trocar imagem' : 'Adicionar imagem', () => T.pickImage((id) => { v.sym = id; v.symu = me.id; draw(); }, 2), 'PNG, JPG ou WebP de até 2 MB; fundo transparente fica melhor'),
          v.sym && btn('rt-chip', 'x', 'Tirar', () => { v.sym = ''; draw(); }),
          h('small', 'muted', isEl() ? 'Aparece nas etiquetas e símbolos desse elemento em toda a mesa.' : 'Quem aprovar o ritual aprova também a imagem. Aparece na ficha, no grimório e quando alguém conjura.'))));
    // banner do elemento: faixa de fundo do cartão das ameaças desse elemento
    const banBox = () => h('div', 'op-fld op-symbox',
      h('span', null, 'Banner das ameaças (opcional)'),
      h('div', 'op-symrow',
        h('div', { class: 'op-banprev' + (v.ban ? '' : ' none'), style: { '--bc': v.c } }, v.ban ? V.fileImg(v.ban, v.banu || rec?.uid || me.id, 'op-banimg', 'Banner') : h('span', 'op-symnone', 'sem banner')),
        h('div', 'op-symact',
          btn('rt-btn primary sm', 'image', v.ban ? 'Trocar banner' : 'Adicionar banner', () => T.pickImage((id) => { v.ban = id; v.banu = me.id; draw(); }, 2), 'Imagem larga, tipo 1200x300, PNG, JPG ou WebP de até 2 MB'),
          v.ban && btn('rt-chip', 'x', 'Tirar', () => { v.ban = ''; draw(); }),
          h('small', 'muted', 'Fica no fundo do cartão das ameaças desse elemento. Sem banner, o cartão usa o fundo neutro com a cor do elemento.'))));
    const seg = (items, cur, on) => h('div', 'op-seg', items.map(([id, l]) => h('button', { type: 'button', class: 'op-segb' + (cur === id ? ' on' : ''), onclick: () => on(id) }, l)));
    const draw = () => {
      const cls = D().classes.find((c) => c.id === v.cls) || D().classes[0];
      const surv = cls.id === 'sobrevivente';
      const whenOpts = surv ? [[0, 'Sempre (geral da classe)'], ...[1, 2, 3, 4, 5].map((n) => [n, `${n}º estágio`])] : [[0, 'Sempre (geral da classe)'], ...O.NEX_STEPS.map((n) => [n, `NEX ${n}%`])];
      if (!whenOpts.some(([n]) => n === +v.nex)) v.nex = whenOpts[1][0];
      const body =
        v.t === 'elem'
          ? [
            fld('Nome do elemento', h('input', { class: 'rt-in', value: v.n, maxLength: 20, placeholder: 'Ex.: Natureza', disabled: !!rec, oninput: (e) => { v.n = e.target.value; const g = box.querySelector('.op-symprev .op-elsym.glyph'); if (g) g.textContent = (v.n.trim()[0] || '?').toUpperCase(); } })),
            rec && h('small', 'op-note', 'O nome fica fixo depois de criado, para não desligar os rituais e poderes que já usam o elemento.'),
            h('div', 'op-fld', h('span', null, 'Cor da etiqueta'),
              h('div', 'op-swatches', EL_COLORS.map((c) => h('button', { type: 'button', class: 'op-sw' + (v.c === c ? ' on' : ''), style: { background: c }, title: 'Cor do elemento', onclick: () => { v.c = c; draw(); } })),
                h('input', { type: 'color', class: 'op-sw', value: v.c, title: 'Outra cor', onchange: (e) => { v.c = e.target.value; draw(); } }))),
            symBox(),
            banBox(),
          ]
          : v.t === 'ritual'
          ? [
            h('div', 'op-row2',
              fld('Nome do ritual', inp('n', 'Ex.: Chama Esmeralda', 60), 'grow'),
              h('div', 'op-fld', h('span', null, 'Círculo'), seg([1, 2, 3, 4].map((n) => [n, `${n}º`]), v.ci, (n) => { v.ci = n; draw(); }), h('small', 'op-cost', `Custo: ${O.CIRCLE_PE[v.ci]} PE`))),
            symBox(),
            elPicker(),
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
          : v.t === 'item'
            ? [
              fld('Nome do item', inp('n', 'Ex.: Lanterna de Sangue', 60)),
              h('div', 'op-fld', h('span', null, 'Tipo'), seg(ITEM_KINDS, v.it.k, (id) => { v.it.k = id; draw(); })),
              h('div', 'op-grid3',
                fld('Categoria', h('select', { class: 'rt-sel', onchange: (e) => (v.it.cat = e.target.value) }, CATS_IT.map((c) => h('option', { value: c, selected: v.it.cat === c }, c === '0' ? '0' : c)))),
                fld('Espaços', h('input', { class: 'rt-in', type: 'number', min: 0, max: 10, value: v.it.e, oninput: (e) => (v.it.e = O.clamp(+e.target.value || 0, 0, 10)) })),
                v.it.k === 'p' && fld('Defesa', h('input', { class: 'rt-in', type: 'number', min: 0, max: 20, value: v.it.df, oninput: (e) => (v.it.df = O.clamp(+e.target.value || 0, 0, 20)) }))),
              v.it.k === 'a' && h('div', 'op-ficha-tec',
                h('span', 'op-sub', 'Ficha da arma'),
                h('div', 'op-grid3',
                  fld('Dano', h('input', { class: 'rt-in', value: v.it.d, maxLength: 20, placeholder: '1d8', oninput: (e) => (v.it.d = e.target.value) })),
                  fld('Crítico', h('input', { class: 'rt-in', value: v.it.c, maxLength: 10, placeholder: 'x2 ou 19/x3', oninput: (e) => (v.it.c = e.target.value) })),
                  fld('Alcance', h('select', { class: 'rt-sel', onchange: (e) => (v.it.a = e.target.value) }, ['—', 'Curto', 'Médio', 'Longo', 'Extremo'].map((x) => h('option', { value: x, selected: v.it.a === x }, x === '—' ? 'Corpo a corpo (—)' : x)))),
                  fld('Tipo de dano', h('select', { class: 'rt-sel', onchange: (e) => (v.it.t = e.target.value) }, [['C', 'Corte'], ['I', 'Impacto'], ['P', 'Perfuração'], ['B', 'Balístico'], ['Fogo', 'Fogo']].map(([id, l]) => h('option', { value: id, selected: v.it.t === id }, l)))),
                  fld('Grupo', h('select', { class: 'rt-sel', onchange: (e) => (v.it.g = e.target.value) }, [['cc', 'Corpo a corpo'], ['disp', 'Disparo'], ['fogo', 'Arma de fogo']].map(([id, l]) => h('option', { value: id, selected: v.it.g === id }, l)))),
                  fld('Proficiência', h('select', { class: 'rt-sel', onchange: (e) => (v.it.p = e.target.value) }, [['s', 'Simples'], ['t', 'Tática'], ['p', 'Pesada']].map(([id, l]) => h('option', { value: id, selected: v.it.p === id }, l)))),
                  fld('Empunhadura', h('select', { class: 'rt-sel', onchange: (e) => (v.it.h = e.target.value) }, [['L', 'Leve'], ['1', 'Uma mão'], ['2', 'Duas mãos']].map(([id, l]) => h('option', { value: id, selected: v.it.h === id }, l)))))),
              fld('Descrição', h('textarea', { class: 'rt-in', rows: 6, maxLength: 3500, placeholder: 'O que é, como funciona, o que faz de especial…', oninput: upd('x') }, v.x)),
              h('small', 'op-note', 'Aprovado, ele entra no equipamento: aparece no Livro, aqui no Grimório e em "Adicionar do livro" na ficha.'),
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
          !rec && h('div', 'op-kinds', (isGm ? [...TYPES, EL_TYPE] : TYPES).map(([id, l, icn, sub]) => h('button', { type: 'button', class: 'op-kind' + (v.t === id ? ' on' : ''), onclick: () => { v.t = id; S.opgNewType = id; if (id !== 'ritual') v.el = v.el.slice(0, 1); draw(); } }, ic(icn), h('b', null, l), h('small', null, sub)))),
          h('p', 'op-intro', isGm ? (rec && rec.st === 'ok' ? 'Como Mestre, você pode alterar isto mesmo depois de aprovado: a mudança vale para toda a mesa.' : 'Como Mestre, o que você criar já entra aprovado na mesa.') : 'Sua criação fica pendente até o Mestre aprovar. Aprovada, ela vale para toda a mesa.'),
          body),
        h('div', 'op-hbfoot',
          rec && btn('rt-btn ghost danger', 'trash-2', 'Apagar', () => { m.close(); delRec(rec); }),
          h('span', 'grow'),
          btn('rt-btn ghost', 'x', 'Cancelar', () => m.close()),
          btn('rt-btn primary', 'check', rec ? 'Salvar' : isGm ? 'Criar' : 'Enviar ao Mestre', () => save())));
    };
    const D = () => T.D;
    const saveEl = () => {
      const n = v.n.trim().slice(0, 20);
      const id = O.elemId(n);
      if (n.length < 2 || !id) return api.toast('Dê um nome ao elemento');
      if (O.ELEM[id] && O.ELEM[id] !== O.UNIOES[id] && !(rec && O.elemId(rec.d.n) === id)) return api.toast('Já existe um elemento com esse nome');
      const d = { n, c: /^#[0-9a-f]{6}$/i.test(v.c) ? v.c : EL_COLORS[0] };
      if (v.sym) { d.sym = v.sym; d.symu = v.symu || rec?.uid || me.id; }
      if (v.ban) { d.ban = v.ban; d.banu = v.banu || rec?.uid || me.id; }
      const mine = rec && !rec.virtual;
      api.put({ k: 'rpgh', id: mine ? rec.id : 'rpgh:' + O.rid(12), cp: S.cp, uid: mine ? rec.uid : me.id, t: 'elem', st: 'ok', d, ts: mine ? rec.ts || Date.now() : Date.now() });
      m.close();
      api.toast(rec ? 'Elemento atualizado' : 'Elemento criado');
    };
    const save = () => {
      if (v.t === 'elem') return saveEl();
      const n = v.n.trim();
      if (n.length < 2) return api.toast('Dê um nome');
      if (v.x.trim().length < (v.t === 'item' ? 3 : 10)) return api.toast('Escreva a descrição');
      if (nameTaken(n, rec?.id)) return api.toast('Já existe algo com esse nome');
      const ownNel = !!(rec?.d?.nel && v.nel?.n && O.elemId(rec.d.nel.n) === O.elemId(v.nel.n)); // o elemento que esta própria criação trouxe continua nela ao editar
      const fid = (x) => (/^f:[a-z0-9]{6,40}$/i.test(x || '') ? x : '');
      const nel = v.nel?.n && (ownNel || !O.ELEM[O.elemId(v.nel.n)]) ? { n: v.nel.n.slice(0, 20), c: /^#[0-9a-f]{6}$/i.test(v.nel.c) ? v.nel.c : EL_COLORS[0] } : null;
      if (nel && fid(v.nel.sym)) { nel.sym = v.nel.sym; nel.symu = v.nel.symu || me.id; }
      if (nel && fid(v.nel.ban)) { nel.ban = v.nel.ban; nel.banu = v.nel.banu || me.id; }
      const el = v.el.filter((id) => O.ELEM[id] || (nel && id === O.elemId(nel.n)));
      if (nel && !el.includes(O.elemId(nel.n)) && (v.t === 'ritual' || v.cat === 'paranormal')) el.push(O.elemId(nel.n));
      let d;
      if (v.t === 'ritual') {
        if (!el.length) return api.toast('Escolha ao menos um elemento');
        d = { n, ci: v.ci, el, ex: v.ex.trim() || 'padrão', al: v.al.trim(), tg: v.tg.trim(), du: v.du.trim(), re: v.re.trim(), x: v.x.trim(), dis: v.dis || 0, ver: v.ver || 0 };
        if (v.sym) { d.sym = v.sym; d.symu = v.symu || rec?.uid || me.id; }
      } else if (v.t === 'hab') d = { n, cls: v.cls, nex: +v.nex || 0, u: v.u.trim(), x: v.x.trim() };
      else if (v.t === 'item') {
        const it = v.it;
        d = { n, k: it.k, cat: it.cat, e: O.clamp(+it.e || 0, 0, 10), x: v.x.trim() };
        if (it.k === 'a') {
          if (!O.parseDice(it.d)) return api.toast('Escreva o dano da arma, ex.: 1d8 ou 2d6');
          Object.assign(d, { d: it.d.trim().slice(0, 20), c: it.c.trim().slice(0, 10) || 'x2', a: it.a, t: it.t, g: it.g, p: it.p, h: it.h });
        }
        if (it.k === 'p') d.df = O.clamp(+it.df || 0, 0, 20);
      }
      else d = { n, cat: v.cat, req: v.req.trim(), x: v.x.trim(), el: v.cat === 'paranormal' ? el.slice(0, 1) : [] };
      if (nel && d.el?.includes?.(O.elemId(nel.n))) d.nel = nel;
      api.put({ k: 'rpgh', id: rec?.id || 'rpgh:' + O.rid(12), cp: S.cp, uid: rec?.uid || me.id, t: v.t, st: isGm ? 'ok' : 'pend', d, ts: rec?.ts || Date.now() });
      m.close();
      api.toast(isGm ? 'Criado e aprovado' : 'Enviado: o Mestre vai avaliar');
    };
    draw();
  }

  // ---------------------------------------------------------- aprovação (Grimório > Pendentes e Mestre)
  const clsName = (id) => T.D.classes.find((c) => c.id === id)?.n || id;
  const habWhen = (d) => (!(d.nex > 0) ? 'sempre' : d.cls === 'sobrevivente' ? `${d.nex}º estágio` : `NEX ${d.nex}%`);
  const elCard = (d, uid) => h('div', 'rt-entry op-entry op-elcard',
    h('div', 'op-elbig', /^f:[a-z0-9]{6,40}$/i.test(d.sym || '') ? V.fileImg(d.sym, d.symu || uid, 'op-rsym', d.n) : h('span', { class: 'op-elsym glyph', style: { background: d.c, color: O.textOn(d.c) } }, String(d.n).slice(0, 1).toUpperCase())),
    h('div', 'op-elinfo', h('b', null, d.n), h('span', { class: 'op-el', style: { background: d.c, color: O.textOn(d.c) } }, d.n), h('small', 'muted', 'Elemento da mesa')),
    /^f:[a-z0-9]{6,40}$/i.test(d.ban || '') && h('div', { class: 'op-banprev wide', style: { '--bc': d.c } }, V.fileImg(d.ban, d.banu || d.symu || uid, 'op-banimg', 'Banner')));
  const preview = (r) => (r.t === 'ritual' ? V.ritual({ ...r.d, img: [], hb: 1, el: r.d.el || [], symf: /^f:[a-z0-9]{6,40}$/i.test(r.d.sym || '') ? r.d.sym : '', symu: r.d.symu || r.uid })
    : r.t === 'elem' ? elCard(r.d, r.uid)
    : r.t === 'item' ? (r.d.k === 'a' ? V.arma({ ...r.d, hb: 1 }) : V.item({ ...r.d, hb: 1, tipo: r.d.k === 'p' ? 'Proteção' : 'Equipamento' }))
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
    h('div', 'op-pend-h', h('span', 'rt-tag', r.t === 'ritual' ? 'Ritual' : r.t === 'hab' ? 'Habilidade' : r.t === 'item' ? 'Item' : KIND_LABEL[r.d.cat] || 'Poder'), h('small', 'muted', `proposto por ${T.userName(r.uid)}`), r.d.nel && h('span', 'rt-tag hb', `Elemento novo: ${r.d.nel.n}`)),
    preview(r),
    h('div', 'rt-row',
      btn('rt-btn primary', 'check', 'Aprovar', () => decide(r, 'ok')),
      btn('rt-btn ghost', 'x', 'Recusar', () => decide(r, 'no')),
      btn('rt-chip', 'pencil', 'Editar', () => form(r))));
  // painel que a aba Mestre mostra
  hooks.pendingSection = () => {
    const p = pending();
    return h('section', 'rt-sec op-pending', h('h3', null, ic('sparkles'), 'Aprovações pendentes', p.length ? h('em', 'op-badge', p.length) : null),
      p.length ? p.map(pendCard) : h('p', 'muted', 'Nada esperando. Os jogadores criam rituais, habilidades, poderes e itens na aba Grimório; o que chegar aparece aqui.'));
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
    const trilhas = () => D.classes.flatMap((c) => (c.trilhas || []).map((t) => ({ ...t, _g: c.n, _cid: c.id })));
    return [
      ['rituais', 'Rituais', () => D.rituais, (r) => r.n, (r) => `${r.ci}º círculo · ${O.ritualElems(r)}${r.hb ? ' · da mesa' : ''}`, V.ritual],
      ['poderes', 'Poderes', powers, (p) => p.n, (p) => p._g + (p.req ? ' · ' + p.req : '') + (p.hb ? ' · da mesa' : ''), (p) => V.poder({ ...p, el: p._k === 'paranormal' ? p.el : '' })],
      ['habilidades', 'Habilidades de classe', habs, (a) => a.n, (a) => a._g + (a.hb ? ' · da mesa' : ''), (a) => h('div', 'rt-entry op-entry', h('div', 'rt-entry-h', h('b', null, a.n), h('span', 'rt-tag', a._g), a.hb && h('span', 'rt-tag hb', 'Criado na mesa')), T.prose(a.x))],
      ['trilhas', 'Trilhas', trilhas, (t) => t.n, (t) => t._g + (t.src === 'sh' ? ' · Sobrevivendo' : ''), (t) => h('div', 'rt-entry op-entry', h('div', 'rt-entry-h', h('b', null, t.n), h('span', 'rt-tag', t._g)), t.req && h('p', 'muted', 'Requisito: ' + t.req), V.trilha(t))],
      ['itens', 'Itens', () => [...D.equip.armas.filter((w) => w.hb || w.hbw).map((w) => ({ ...w, _a: 1 })), ...D.equip.protecoes.filter((p) => p.hb || p.hbw), ...D.equip.geral.flatMap((g) => g.it).filter((i) => i.hb || i.hbw)], (i) => i.n, (i) => [i._a ? 'Arma' : i.df != null ? 'Proteção' : i.tipo || 'Equipamento', i.hbw ? 'homebrew' : 'da mesa'].join(' · '), (i) => (i._a ? V.arma(i) : V.item(i))],
      ['origens', 'Origens', () => D.origens, (o) => o.n, (o) => `${o.sk.map(V.skName).join(' · ')}${o.src === 'sh' ? ' · Sobrevivendo' : ''}`, V.origem],
    ].map(([id, label, get, title, sub, view]) => ({ id, label, get, title, sub, view }));
  };

  // elementos que existem só dentro de um ritual ou poder aprovado (sem registro próprio): aparecem em "Minhas criações" para ganhar imagem
  const derivedEls = () => {
    const have = new Set(approved().filter((r) => r.t === 'elem').map((r) => O.elemId(r.d.n)));
    const seen = new Set();
    const out = [];
    for (const r of approved()) {
      const e = elOf(r);
      if (!e || have.has(e.id) || seen.has(e.id)) continue;
      seen.add(e.id);
      out.push({ virtual: true, k: 'rpgh', id: 'el:' + e.id, cp: S.cp, uid: r.uid, t: 'elem', st: 'ok', d: { n: e.n, c: e.c }, ts: r.ts });
    }
    return out;
  };
  const TYPE_ORDER = { elem: 0, ritual: 1, poder: 2, hab: 3, item: 4 };
  const TYPE_NAME = { elem: 'Elementos', ritual: 'Rituais', poder: 'Poderes', hab: 'Habilidades', item: 'Itens' };
  // o Mestre vê tudo o que a mesa criou (inclusive o que os jogadores propuseram e ele aprovou); o jogador só o que é dele
  const mineList = () => (T.isGm() ? [...recs(), ...derivedEls()] : recs().filter((r) => r.uid === me.id)).sort((a, b) => TYPE_ORDER[a.t] - TYPE_ORDER[b.t] || (a.ts || 0) - (b.ts || 0));
  // imagem rápida direto do cartão (ritual ou elemento), sem abrir o formulário
  const quickImg = (r, ban = false) => T.pickImage((id) => {
    const d = { ...r.d, ...(ban ? { ban: id, banu: me.id } : { sym: id, symu: me.id }) };
    if (r.virtual) api.put({ k: 'rpgh', id: 'rpgh:' + O.rid(12), cp: S.cp, uid: me.id, t: 'elem', st: 'ok', d, ts: Date.now() });
    else api.put({ ...r, d });
    api.toast(ban ? 'Banner salvo' : 'Imagem salva');
  }, 2);
  const myCard = (r) => {
    const gm = T.isGm();
    const canEdit = gm || r.st !== 'ok';
    const canImg = canEdit && (r.t === 'ritual' || r.t === 'elem');
    return h('div', 'op-pend',
      h('div', 'op-pend-h', h('span', 'rt-tag', r.t === 'ritual' ? 'Ritual' : r.t === 'elem' ? 'Elemento' : r.t === 'hab' ? 'Habilidade' : r.t === 'item' ? 'Item' : KIND_LABEL[r.d.cat] || 'Poder'),
        !r.virtual && h('span', { class: 'rt-tag ' + (r.st === 'ok' ? 'good' : r.st === 'no' ? 'bad' : '') }, { ok: 'Aprovado', no: 'Recusado', pend: 'Aguardando o Mestre' }[r.st]),
        r.uid && r.uid !== me.id && h('small', 'muted', `de ${T.userName(r.uid)}`),
        r.virtual && h('small', 'muted', 'veio de um ritual ou poder aprovado'),
        r.st === 'no' && r.nt && h('small', 'muted', 'Mestre: ' + r.nt)),
      preview(r),
      h('div', 'rt-row',
        canEdit && btn('rt-chip', 'pencil', 'Editar', () => form(r)),
        canImg && btn('rt-chip', 'image', r.d.sym ? 'Trocar imagem' : 'Adicionar imagem', () => quickImg(r)),
        canEdit && r.t === 'elem' && btn('rt-chip', 'image', r.d.ban ? 'Trocar banner' : 'Adicionar banner', () => quickImg(r, true)),
        !r.virtual && btn('rt-chip danger', 'trash-2', 'Apagar', () => delRec(r))));
  };

  hooks.renderGrimorio = (body) => {
    hooks.sync();
    const G = (S.opg ||= { cat: 'rituais', q: '', el: '', ci: 0, selKey: '', cls: '', pk: '' });
    const gm = T.isGm();
    const cats = CATS();
    const mine = mineList();
    const pend = pending();
    if (!cats.some((c) => c.id === G.cat) && !['minhas', 'pend'].includes(G.cat)) G.cat = 'rituais';
    const list = h('div', 'rt-pick-list');
    const detail = h('div', 'rt-pick-detail');
    const filters = h('div', 'op-gfil');
    const keyOf = (c, it) => `${c.id}|${c.title(it)}|${c.sub(it)}`;
    const D = T.D;
    const drawFilters = () => {
      const again = () => { draw(); drawFilters(); };
      fill(filters,
        ['rituais', 'poderes'].includes(G.cat) && h('div', 'op-elfil', h('button', { class: 'rt-chip' + (!G.el ? ' on' : ''), onclick: () => { G.el = ''; again(); } }, 'Todos'),
          Object.entries(O.ELEM).map(([id, e]) => h('button', { class: 'rt-chip op-elchip' + (G.el === id ? ' on' : ''), title: e.n, onclick: () => { G.el = G.el === id ? '' : id; if (G.el && G.pk === 'sem') G.pk = ''; again(); } }, U.elSym(id, 20), e.n))),
        G.cat === 'rituais' && h('div', 'op-elfil', [0, 1, 2, 3, 4].map((n) => h('button', { class: 'rt-chip' + (G.ci === n ? ' on' : ''), onclick: () => { G.ci = n; again(); } }, n ? `${n}º círculo` : 'Todos os círculos'))),
        G.cat === 'poderes' && h('div', 'op-elfil', [['', 'Todos os poderes'], ['sem', 'Sem os paranormais'], ['so', 'Só paranormais']].map(([id, l]) => h('button', { class: 'rt-chip' + (G.pk === id ? ' on' : ''), onclick: () => { G.pk = id; if (id === 'sem') G.el = ''; again(); } }, l))),
        ['habilidades', 'trilhas'].includes(G.cat) && h('div', 'op-elfil', h('button', { class: 'rt-chip' + (!G.cls ? ' on' : ''), onclick: () => { G.cls = ''; again(); } }, 'Todas as classes'),
          D.classes.map((c) => h('button', { class: 'rt-chip' + (G.cls === c.id ? ' on' : ''), onclick: () => { G.cls = G.cls === c.id ? '' : c.id; again(); } }, c.n))));
    };
    const elMatch = (c, it) => !G.el || (c.id === 'rituais' ? it.el.includes(G.el) : c.id === 'poderes' ? it.el === G.el : true);
    const classMatch = (c, it) => !G.cls || !['habilidades', 'trilhas'].includes(c.id) || (it._c?.id || it._cid) === G.cls;
    const powerMatch = (c, it) => c.id !== 'poderes' || !G.pk || (G.pk === 'sem' ? it._k !== 'paranormal' : it._k === 'paranormal');
    const draw = () => {
      if (G.cat === 'minhas' || G.cat === 'pend') {
        fill(list);
        if (G.cat === 'pend') return fill(detail, pend.length ? pend.map(pendCard) : h('div', 'rt-empty', 'Nenhuma proposta esperando.'));
        const kinds = [...new Set(mine.map((r) => r.t))];
        fill(detail, mine.length
          ? kinds.flatMap((t) => [h('h4', 'op-mine-h', `${TYPE_NAME[t]} (${mine.filter((r) => r.t === t).length})`), ...mine.filter((r) => r.t === t).map(myCard)])
          : h('div', 'rt-empty', gm ? 'A mesa ainda não criou nada. Use "Criar" para fazer um ritual, uma habilidade, um poder, um item ou um elemento.' : 'Você ainda não criou nada. Use "Criar" para propor um ritual, uma habilidade, um poder ou um item.'));
        return;
      }
      const c = cats.find((x) => x.id === G.cat);
      const nq = norm(G.q);
      const all = c.get();
      const res = all.filter((it) => elMatch(c, it) && classMatch(c, it) && powerMatch(c, it) && (c.id !== 'rituais' || !G.ci || it.ci === G.ci) && (!nq || norm(c.title(it)).includes(nq) || (nq.length > 3 && norm(it.x || '').includes(nq))));
      fill(list, ...res.slice(0, 300).map((it) => h('button', { class: 'rt-pick-i' + (G.selKey === keyOf(c, it) ? ' on' : ''), onclick: () => { G.selKey = keyOf(c, it); draw(); if (matchMedia('(max-width: 760px)').matches) { const sc = detail.closest('.op-grim'); sc?.scrollTo({ top: detail.offsetTop - 8, behavior: 'smooth' }); } } },
        c.id === 'rituais' && O.ritualImgs(it)[0] ? h('img', { class: 'op-thumb', src: O.ritualImgs(it)[0], alt: '', loading: 'lazy' }) : c.id === 'rituais' && it.symf ? V.fileImg(it.symf, it.symu, 'op-thumb', '') : c.id === 'rituais' ? U.elSym(it.el[0], 28) : null,
        h('span', 'op-pi-t', h('b', null, c.title(it)), h('small', null, c.sub(it))))), res.length > 300 ? h('div', 'muted', `Mais ${res.length - 300} itens: use a busca`) : null, !res.length ? h('div', 'muted', 'Nada encontrado.') : null);
      // as listas de poderes, habilidades e trilhas são remontadas a cada chamada: o item escolhido é achado pela chave, não pela identidade
      // e só fica aberto enquanto passa nos filtros: trocou de elemento, círculo ou busca e ele saiu da lista, o detalhe fecha
      const cur = G.selKey ? res.find((it) => keyOf(c, it) === G.selKey) : null;
      if (!cur) G.selKey = '';
      fill(detail, cur ? c.view(cur) : h('div', 'rt-empty', `${all.length} em ${c.label.toLowerCase()}. Escolha um item para ver os detalhes.`));
    };
    const top = h('div', 'op-gtop',
      h('div', 'rt-cats', [...cats.map((c) => [c.id, c.label, c.get().length]), ['minhas', 'Minhas criações', mine.length], ...(gm ? [['pend', 'Pendentes', pend.length]] : [])].map(([id, l, n]) => h('button', { class: 'rt-cat' + (G.cat === id ? ' on' : '') + (id === 'pend' && n ? ' alert' : ''), onclick: () => { G.cat = id; G.selKey = ''; T.renderTab(); } }, l, n ? h('em', null, n) : null))),
      h('div', 'rt-pick-top',
        h('input', { class: 'rt-in grow', placeholder: 'Buscar no grimório…', value: G.q, oninput: (e) => { G.q = e.target.value; draw(); } }),
        btn('rt-btn primary', 'plus', 'Criar', () => form())));
    fill(body, h('div', 'op-livro op-grim' + (['minhas', 'pend'].includes(G.cat) ? ' op-wide' : ''), top, !['minhas', 'pend'].includes(G.cat) && filters, h('div', 'rt-pick', h('div', 'rt-pick-body', list, detail))));
    drawFilters();
    draw();
  };

  hooks.pendingCount = () => pending().length;
}
