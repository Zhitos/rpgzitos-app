// Criação de ficha de Ordem Paranormal passo a passo, na ordem do livro: conceito, origem, classe, atributos,
// perícias, rituais (ocultistas) e equipamento, com o resumo no fim. Escolhas só viram ficha no último passo.
import * as O from './rules.js';

const STEPS = [
  ['Conceito', 'user', 'Quem é o seu agente?'],
  ['Origem', 'tent', 'De onde ele veio?'],
  ['Classe', 'swords', 'Como ele enfrenta o paranormal?'],
  ['Atributos', 'shield-check', 'No que ele é bom?'],
  ['Perícias', 'target', 'O que ele sabe fazer?'],
  ['Rituais', 'sparkles', 'O que o Outro Lado ensinou?'],
  ['Equipamento', 'shirt', 'O que ele leva na mochila?'],
  ['Resumo', 'check', 'Conferir e criar'],
];
const ATTR_HELP = {
  a: 'Defesa, Reflexos, Pontaria, Furtividade, Iniciativa e quem se mexe primeiro.',
  f: 'Luta, Atletismo, dano corpo a corpo e quanto peso a mochila aguenta.',
  i: 'Perícias de estudo e mais perícias treinadas; lembra rituais e técnicas.',
  p: 'Pontos de Esforço, Vontade e o poder dos rituais (a DT sobe com ela).',
  v: 'Pontos de Vida e Fortitude: aguenta golpes, venenos e o cansaço.',
};
const CLASS_HELP = {
  combatente: 'Linha de frente: armas, proteções e Ataque Especial. Muitos PV, poucos PE.',
  especialista: 'Muitas perícias, Perito para somar dados e Eclético para improvisar.',
  ocultista: 'Rituais e conhecimento do Outro Lado. Muita Sanidade, PV baixos.',
  sobrevivente: 'Gente comum no meio do horror (suplemento). Evolui por estágios e depois escolhe uma classe.',
};

export function installWizard(T, hooks, V, U) {
  const { h, api, S, ic, btn, me, fill } = T;

  hooks.wizard = (done) => {
    const D = T.D;
    const W = { step: 0, d: { name: '', player: T.userName?.(me.id) || me.name || '', apar: '', pers: '', hist: '', obj: '' }, orig: null, qo: [], cls: '', qg: [], free: [], at: { a: 1, f: 1, i: 1, p: 1, v: 1 }, rit: [], inv: [], oq: '', src: 'all' };
    const body = h('div', 'op-wiz-body');
    const nav = h('div', 'op-wiz-nav');
    const head = h('div', 'op-wiz-head');
    const m = T.modal('Novo agente', h('div', 'op-wiz', head, body, nav), { wide: true });
    m.el.classList.add('op-wiz-ov');

    const cls = () => D.classes.find((c) => c.id === W.cls);
    const survivor = () => W.cls === 'sobrevivente';
    const intelecto = () => W.at.i;
    // perícias que cada fonte dá
    const skillState = () => {
      const o = W.orig;
      const origin = [];
      let qi = 0;
      for (const s of o?.sk || []) origin.push(s === '?' ? W.qo[qi++] || '' : s);
      const c = cls();
      const sk = c?.sk || {};
      const fixed = typeof sk === 'string' ? [] : [...(sk.fixas || sk.fixed || [])];
      const groups = typeof sk === 'string' ? [] : sk.escolha || [];
      const chosen = groups.map((g, i) => (g.includes(W.qg[i]) ? W.qg[i] : ''));
      const livres = (typeof sk === 'string' ? O.int(/(\d+)/.exec(sk)?.[1], 1) : sk.livres || 0) + intelecto();
      const classSk = [...fixed, ...chosen.filter(Boolean)];
      const overlap = classSk.filter((s) => origin.includes(s)).length;
      const have = new Set([...origin, ...classSk].filter(Boolean));
      return { origin, fixed, groups, chosen, livres: livres + overlap, have, qIdx: (o?.sk || []).filter((s) => s === '?').length };
    };
    const draft = () => {
      const st = skillState();
      const k = O.CLS[W.cls] || O.CLS.combatente;
      const sk = {};
      for (const id of [...st.have, ...W.free]) if (id && O.SK_BY[id]) sk[id] = 1;
      const pod = [];
      if (W.orig?.p) pod.push({ n: W.orig.p, k: 'origem', x: W.orig.x || '' });
      return O.cleanChar({ ...O.newChar(W.d.name), ...W.d, race: W.orig?.n || '', cls: k.n, at: W.at, sk, rit: W.rit, inv: W.inv, pod, wiz: 1, pv: undefined, pm: undefined, san: undefined });
    };
    const right = (b) => O.attrBudget({ cls: W.cls ? O.CLS[W.cls].n : 'Combatente', at: W.at, ...b });

    // ---------------------------------------------------------- passos
    const field = (label, node, hint) => h('label', 'op-f', h('span', null, label), node, hint && h('small', 'muted', hint));
    const text = (key, props = {}) => h('textarea', { class: 'rt-in', rows: props.rows || 3, maxLength: 600, value: W.d[key], placeholder: props.ph, oninput: (e) => (W.d[key] = e.target.value) });

    const stepConceito = () => [
      h('p', 'op-intro', 'Todo agente começa como uma pessoa com um passado, um jeito e um motivo para enfrentar o paranormal. Nome e conceito: o resto você decide nos próximos passos.'),
      h('div', 'op-grid2',
        field('Nome do agente', h('input', { class: 'rt-in', value: W.d.name, maxLength: 60, placeholder: 'Ex.: Arthur Cervero', oninput: (e) => { W.d.name = e.target.value; refreshNav(); } })),
        field('Jogador', h('input', { class: 'rt-in', value: W.d.player, maxLength: 60, oninput: (e) => (W.d.player = e.target.value) }))),
      h('div', 'op-grid2',
        field('Aparência', text('apar', { ph: 'Como ele é visto à primeira vista?' })),
        field('Personalidade', text('pers', { ph: 'Como reage sob pressão?' }))),
      h('div', 'op-grid2',
        field('Histórico', text('hist', { ph: 'O que aconteceu antes de a Ordem aparecer?' })),
        field('Objetivo', text('obj', { ph: 'O que ele quer, além de sobreviver?' }))),
    ];

    const stepOrigem = () => {
      const list = D.origens.filter((o) => (W.src === 'all' || (W.src === 'sh') === (o.src === 'sh')) && (!W.oq || O.norm(o.n + ' ' + o.p).includes(O.norm(W.oq))));
      const grid = h('div', 'op-cards');
      for (const o of list) {
        grid.append(h('button', { class: 'op-card' + (W.orig?.n === o.n ? ' on' : ''), onclick: () => { W.orig = o; W.qo = []; render(); } },
          h('b', null, o.n), h('small', null, o.sk.map(V.skName).join(' · ')), h('em', null, o.p), o.src === 'sh' && h('span', 'op-badge', 'Sobrevivendo')));
      }
      const side = h('div', 'op-side');
      if (W.orig) {
        side.append(V.origem(W.orig));
        const q = (W.orig.sk || []).filter((s) => s === '?').length;
        if (q) {
          side.append(h('p', 'op-note', `Esta origem deixa ${q === 2 ? 'duas perícias' : 'uma perícia'} à sua escolha:`));
          for (let i = 0; i < q; i++)
            side.append(h('select', { class: 'rt-sel', onchange: (e) => { W.qo[i] = e.target.value; refreshNav(); } }, h('option', { value: '' }, 'Escolha a perícia…'), O.SK.map(([id, n]) => h('option', { value: id, selected: W.qo[i] === id, disabled: (W.orig.sk.includes(id)) || W.qo.some((x, j) => j !== i && x === id) }, n))));
        }
      } else side.append(h('div', 'rt-empty', 'Escolha uma origem na lista. Ela dá duas perícias treinadas e um poder.'));
      return [
        h('p', 'op-intro', 'A origem é o que seu agente fazia antes. Ela garante duas perícias treinadas e um poder próprio. Sem decidir? Sorteie uma.'),
        h('div', 'op-row',
          h('input', { class: 'rt-in grow', placeholder: 'Buscar origem…', value: W.oq, oninput: (e) => { W.oq = e.target.value; render(); } }),
          h('select', { class: 'rt-sel', onchange: (e) => { W.src = e.target.value; render(); } }, [['all', 'Todas'], ['base', 'Livro de Regras'], ['sh', 'Sobrevivendo ao Horror']].map(([v, l]) => h('option', { value: v, selected: W.src === v }, l))),
          btn('rt-btn ghost', 'dices', 'Sortear', () => { W.orig = D.origens[Math.floor(Math.random() * D.origens.length)]; W.qo = []; render(); })),
        h('div', 'op-split', grid, side),
      ];
    };

    const stepClasse = () => {
      const cards = D.classes.map((c) => {
        const k = O.CLS[c.id];
        const d = O.cleanChar({ ...O.newChar(), cls: k.n, at: W.at });
        return h('button', { class: 'op-class' + (W.cls === c.id ? ' on' : ''), onclick: () => { W.cls = c.id; W.qg = []; W.free = []; W.rit = []; render(); } },
          h('div', 'op-class-h', h('b', null, c.n), c.src === 'sh' && h('span', 'op-badge', 'Sobrevivendo')),
          h('p', null, CLASS_HELP[c.id]),
          h('div', 'op-class-v', h('span', 'pv', 'PV ', h('b', null, d.pvMax)), h('span', 'pe', 'PE ', h('b', null, d.pmMax)), h('span', 'san', 'SAN ', h('b', null, d.sanMax))));
      });
      const c = cls();
      return [
        h('p', 'op-intro', 'A classe define quanta vida, esforço e sanidade seu agente tem e o que ele aprende a cada avanço de NEX. Os valores abaixo já contam seus atributos atuais.'),
        h('div', 'op-classes', cards),
        c && h('div', 'op-side wide', V.classe(c)),
      ];
    };

    const stepAtributos = () => {
      const b = O.attrBudget({ cls: W.cls ? O.CLS[W.cls].n : 'Combatente', at: W.at });
      const set = (id, v) => {
        v = O.clamp(v, 0, 3);
        if (v === W.at[id]) return;
        const next = { ...W.at, [id]: v };
        if (Object.values(next).filter((x) => x === 0).length > 1) return api.toast('Só um atributo pode ficar em 0');
        if (v > W.at[id] && O.attrBudget({ cls: W.cls ? O.CLS[W.cls].n : 'Combatente', at: next }).left < 0) return api.toast('Sem pontos para gastar');
        W.at = next;
        render();
      };
      return [
        h('p', 'op-intro', `Todos os atributos começam em 1 e você distribui ${b.start} pontos (nenhum passa de 3 agora). Reduzir um atributo a 0 devolve 1 ponto, mas só um atributo pode ficar em 0 e ele rola dois dados e fica com o pior.`),
        h('div', 'op-split',
          h('div', 'op-center', U.pentagon({ at: W.at, edit: true, onChange: set }), h('div', 'op-points' + (b.left < 0 ? ' bad' : b.left === 0 ? ' ok' : ''), h('b', null, b.left), ' ponto(s) para distribuir')),
          h('div', 'op-side', O.AT.map((a) => h('div', { class: 'op-ahelp', style: { '--c': a.c } }, h('b', null, `${a.n} (${a.s}) ${W.at[a.id]}`), h('span', null, ATTR_HELP[a.id]))))),
      ];
    };

    const stepPericias = () => {
      const st = skillState();
      const parts = [];
      parts.push(h('p', 'op-intro', 'Perícias treinadas somam +5 e podem ser usadas mesmo as exclusivas de treinados. Origem e classe dão algumas; o resto é com você (quanto maior o Intelecto, mais perícias).'));
      parts.push(h('div', 'op-sk-sec', h('h4', null, 'Da origem'), h('div', 'op-chips', st.origin.map((s) => h('span', 'op-chip locked', s ? O.SK_BY[s].n : '—')))));
      if (W.cls) {
        if (st.fixed.length) parts.push(h('div', 'op-sk-sec', h('h4', null, 'Da classe'), h('div', 'op-chips', st.fixed.map((s) => h('span', 'op-chip locked', O.SK_BY[s]?.n || s)))));
        st.groups.forEach((g, i) => parts.push(h('div', 'op-sk-sec', h('h4', null, 'Escolha uma da classe'), h('div', 'op-chips', g.map((s) => h('button', { class: 'op-chip' + (W.qg[i] === s ? ' on' : ''), onclick: () => { W.qg[i] = s; W.free = W.free.filter((x) => x !== s); render(); } }, O.SK_BY[s]?.n || s))))));
      }
      const left = st.livres - W.free.length;
      parts.push(h('div', 'op-sk-sec', h('h4', null, `À sua escolha: ${W.free.length}/${st.livres}`, left < 0 ? ' (demais)' : ''),
        h('div', 'op-chips big', O.SK.map(([id, n, at, tr]) => {
          const locked = st.have.has(id);
          const on = W.free.includes(id);
          return h('button', { class: 'op-chip' + (on ? ' on' : '') + (locked ? ' locked' : ''), style: { '--c': O.AT_BY[at].c }, disabled: locked || (!on && left <= 0), title: tr ? 'Só treinados' : '', onclick: () => { W.free = on ? W.free.filter((x) => x !== id) : [...W.free, id]; render(); } }, h('i', null, O.AT_BY[at].s), n, tr ? h('sup', null, '★') : null);
        }))));
      parts.push(h('p', 'muted', '★ só pode ser usada por quem é treinado.'));
      return parts;
    };

    const ritualsNeeded = () => (W.cls === 'ocultista' ? 3 : 0);
    const stepRituais = () => {
      const need = ritualsNeeded();
      if (!need) return [h('div', 'rt-empty big', h('b', null, 'Sem rituais por enquanto'), h('span', null, W.cls === 'sobrevivente' ? 'Um sobrevivente esotérico aprende um ritual no estágio 4. Você poderá adicionar rituais na ficha quando ganhar o direito.' : 'Só ocultistas começam com rituais. Outras classes podem aprendê-los com poderes, mais tarde.'))];
      const all = D.rituais.filter((r) => r.ci === 1);
      let el = '';
      const listBox = h('div', 'op-cards');
      const draw = () => {
        fill(listBox, ...all.filter((r) => !el || r.el.includes(el)).map((r) => h('button', { class: 'op-card ritual' + (W.rit.includes(r.n) ? ' on' : ''), style: { '--c': O.ELEM[r.el[0]]?.c }, onclick: () => { W.rit = W.rit.includes(r.n) ? W.rit.filter((x) => x !== r.n) : W.rit.length < need ? [...W.rit, r.n] : W.rit; render(); } }, r.img?.[0] ? h('img', { class: 'op-card-sym', src: 'rpg-op/rituais/' + r.img[0], alt: '', loading: 'lazy' }) : null, h('b', null, r.n), h('small', null, `${O.ritualElems(r)} · ${r.ex || ''}`), h('em', null, r.x?.slice(0, 90) + (r.x?.length > 90 ? '…' : '')))));
      };
      draw();
      return [
        h('p', 'op-intro', `Um ocultista começa conhecendo ${need} rituais de 1º círculo (1 PE cada) e aprende mais a cada avanço de NEX. Escolhidos: ${W.rit.length}/${need}.`),
        h('div', 'op-row', h('select', { class: 'rt-sel', onchange: (e) => { el = e.target.value; draw(); } }, h('option', { value: '' }, 'Todos os elementos'), Object.entries(O.ELEM).map(([k, v]) => h('option', { value: k }, v.n)))),
        listBox,
      ];
    };

    const stepEquip = () => {
      const cat = U.catalog();
      const cnt = U.catCount(W.inv);
      const lim = O.PATENTES[0].it;
      const carga = W.inv.reduce((s, i) => s + (i.e || 0) * (i.q || 1), 0);
      let g = '';
      const box = h('div', 'op-cards small');
      const draw = () => fill(box, ...cat.filter((c) => !g || c.group === g).map((c) => h('button', { class: 'op-card', onclick: () => { const ex = W.inv.find((i) => i.n === c.n); if (ex && c.kind === 'i') ex.q++; else W.inv.push(U.toItem(c, { equip: c.kind !== 'i' })); render(); }, title: String(c.x || '') }, h('b', null, c.n), h('small', null, `Cat. ${c.cat ?? '—'} · ${c.sub}`))));
      draw();
      const groups = [...new Set(cat.map((c) => c.group))];
      return [
        h('p', 'op-intro', `Sua patente inicial (Recruta) permite carregar ${lim[0]} item(ns) de categoria I e nenhum de categorias maiores; itens de categoria 0 são livres. Cada item ocupa espaços: o limite é 5 x Força.`),
        h('div', 'op-split',
          h('div', null, h('div', 'op-row', h('select', { class: 'rt-sel', onchange: (e) => { g = e.target.value; draw(); } }, h('option', { value: '' }, 'Tudo'), groups.map((x) => h('option', { value: x }, x)))), box),
          h('div', 'op-side',
            h('h4', null, 'Mochila'),
            h('div', 'op-lims', ['I', 'II', 'III', 'IV'].map((c, i) => h('span', 'op-lim' + (cnt[i] > lim[i] ? ' bad' : cnt[i] ? ' ok' : ''), `Cat. ${c}: ${cnt[i]}/${lim[i]}`)), h('span', 'op-lim' + (carga > O.CARGA_LIMIT(W.at.f) ? ' bad' : ''), `Carga: ${carga}/${O.CARGA_LIMIT(W.at.f)}`)),
            W.inv.length ? W.inv.map((i, ix) => h('div', 'op-inv', h('b', null, i.n), h('small', null, `x${i.q} · Cat. ${i.cat || '—'}`), btn('rt-ib', 'x', null, () => { W.inv.splice(ix, 1); render(); }))) : h('div', 'muted', 'Nada ainda. Clique num item da lista.'))),
      ];
    };

    const stepResumo = () => {
      const d = draft();
      const der = O.derive(d);
      const k = O.CLS[W.cls];
      return [
        h('p', 'op-intro', 'Confira o dossiê. Depois de criar, tudo pode ser ajustado na ficha.'),
        h('div', 'op-dossie mini',
          h('div', 'op-dos-h', h('b', null, d.name || 'Sem nome'), h('span', null, `${d.race || '—'} · ${k?.n || '—'} · ${survivor() ? 'estágio 1' : 'NEX 5%'}`)),
          h('div', 'op-vit', h('span', 'pv', 'PV ', h('b', null, d.pvMax)), h('span', 'pe', 'PE ', h('b', null, d.pmMax)), h('span', 'san', 'SAN ', h('b', null, d.sanMax)), h('span', null, 'Defesa ', h('b', null, der.def)), h('span', null, 'Desloc. ', h('b', null, der.desl + ' m'))),
          h('div', 'op-attrs', O.AT.map((a) => h('span', { style: { '--c': a.c } }, a.s, ' ', h('b', null, d.at[a.id])))),
          h('div', 'op-chips', Object.keys(d.sk).map((s) => h('span', 'op-chip locked', O.SK_BY[s].n))),
          d.rit.length ? h('div', 'op-chips', d.rit.map((r) => h('span', 'op-chip locked', r))) : null,
          d.inv.length ? h('p', 'muted', 'Mochila: ' + d.inv.map((i) => i.n).join(', ')) : null)];
    };

    // ---------------------------------------------------------- navegação
    const valid = () => {
      switch (W.step) {
        case 0: return W.d.name.trim() ? '' : 'Dê um nome ao agente';
        case 1: return !W.orig ? 'Escolha uma origem' : W.orig.sk.filter((s) => s === '?').length !== W.qo.filter(Boolean).length ? 'Escolha a perícia livre da origem' : '';
        case 2: return W.cls ? '' : 'Escolha uma classe';
        case 3: return O.attrBudget({ cls: W.cls ? O.CLS[W.cls].n : 'Combatente', at: W.at }).left === 0 ? '' : 'Gaste todos os pontos de atributo';
        case 4: { const st = skillState(); return st.groups.some((_, i) => !st.chosen[i]) ? 'Escolha uma perícia em cada par da classe' : W.free.length !== st.livres ? `Escolha ${st.livres} perícia(s) à sua escolha (${W.free.length} agora)` : ''; }
        case 5: return W.rit.length !== ritualsNeeded() ? `Escolha ${ritualsNeeded()} rituais` : '';
        default: return '';
      }
    };
    const create = () => {
      const d = draft();
      d.on = !T.myChars().some((x) => x.d.on);
      const id = 'rpgc:' + O.rid(12);
      api.put({ k: 'rpgc', id, cp: S.cp, uid: me.id, d: O.cleanChar(d) });
      S.cid = id;
      m.close();
      api.toast(`${d.name} entrou para a Ordem`);
      done?.(id);
      T.go('ficha');
    };
    function refreshNav() {
      fill(nav, 
        btn('rt-btn ghost', 'corner-up-left', 'Voltar', () => { W.step = Math.max(0, W.step - 1); if (W.step === 5 && !ritualsNeeded()) W.step = 4; render(); }),
        h('span', 'op-err', valid()),
        W.step < STEPS.length - 1
          ? btn('rt-btn primary', 'chevron-right', 'Próximo', () => { const e = valid(); if (e) return api.toast(e); W.step++; if (W.step === 5 && !ritualsNeeded()) W.step = 6; render(); })
          : btn('rt-btn primary', 'check', 'Criar agente', create));
      nav.firstChild.disabled = W.step === 0;
    }
    function render() {
      const sc = body.scrollTop;
      fill(head, ...STEPS.map(([n, icn, sub], i) => h('button', { class: 'op-step' + (i === W.step ? ' on' : i < W.step ? ' done' : ''), title: sub, disabled: i > W.step, onclick: () => { W.step = i; render(); } }, h('span', 'op-step-n', i < W.step ? ic('check') : i + 1), h('span', 'op-step-t', n))));
      fill(body, h('div', 'op-wiz-title', ic(STEPS[W.step][1], 'md'), h('div', null, h('b', null, STEPS[W.step][0]), h('small', null, STEPS[W.step][2]))), ...[stepConceito, stepOrigem, stepClasse, stepAtributos, stepPericias, stepRituais, stepEquip, stepResumo][W.step]());
      refreshNav();
      body.scrollTop = sc;
    }
    render();
    return m;
  };
}
