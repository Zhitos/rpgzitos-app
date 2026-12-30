// Ordem 2: criar personagem em três passos (modo rápido do playtest gamma) e o quadro de progressão da ficha.
import * as O from './rules.js';
import * as P from './poderes.js';
import * as C from './criacao.js';

export function installCriacao(T, { put }) {
  const { h, api, btn, ic, S } = T;
  const skName = (k) => O.skillRows('mod').find((r) => r.key === k)?.n || k;
  const atLine = (at) => O.AT.map((a) => `${a.n} d${at[a.id]}`).join(' · ');
  const natTxt = (n) => `${n.n}: +${n.pv} PV e +${n.pd} PD por nível`;

  // ------------------------------------------------ criação em três passos
  function wizard() {
    if (!T.mayNewChar()) return T.renderTab();
    const st = { step: 0, name: '', perfil: '', voc: '', o: '', ocup: '' };
    const box = h('div', 'rt-wiz o2-cria');
    const m = T.modal('Criar personagem', box, { wide: true });
    const STEPS = ['Perfil', 'Vocação', 'Ocupação', 'Pronto'];
    const okStep = (i) => (i === 0 ? !!st.perfil : i === 1 ? !!st.voc && (!P.escolhas(st.voc) || !!st.o) : i === 2 ? !!st.ocup : true);
    const go = (i) => { st.step = i; draw(); m.el.querySelector('.rt-modal').scrollTop = 0; };
    const card = (on, title, sub, text, click) => h('button', { type: 'button', class: 'o2-perfil' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: click }, h('b', null, title), sub ? h('small', 'o2-cria-s', sub) : null, h('small', null, text));
    const rollBtn = (die, list, key) => btn('rt-btn ghost sm', 'dices', `Sortear (d${die})`, () => { st[key] = list[O.die(list.length) - 1].id; if (key === 'voc') st.o = ''; draw(); });
    const pasPerfil = { executor: 'impeto', analista: 'analise', vigilante: 'prontidao' };
    const prev = (extra = {}) => ({ lv: 1, hab: [P.habOf(st.voc || 'robusto', st.o ? { o: st.o } : {})], ...extra });
    function draw() {
      const parts = [];
      if (st.step === 0) {
        parts.push(h('p', 'muted', 'Como o seu personagem age diante do perigo. Cada perfil traz uma habilidade.'),
          h('div', 'o2-perfis', O.PERFIS.map((p) => card(st.perfil === p.id, p.n, P.POWER_BY[pasPerfil[p.id]].n, p.x, () => { st.perfil = p.id; draw(); }))),
          st.perfil ? h('div', 'o2-cria-r', h('b', null, P.POWER_BY[pasPerfil[st.perfil]].n), h('span', null, P.POWER_BY[pasPerfil[st.perfil]].x)) : null);
      } else if (st.step === 1) {
        const e = st.voc && P.escolhas(st.voc);
        parts.push(h('p', 'muted', 'Aquilo em que ele é melhor desde sempre. Combina com qualquer perfil e cresce nos níveis 3, 6 e 9.'),
          h('div', 'rt-row', rollBtn(10, P.VOCS, 'voc')),
          h('div', 'o2-perfis', P.VOCS.map((v) => card(st.voc === v.id, v.n, v.id === 'talentoso' ? 'um poder geral' : P.valeAgora({ lv: 1, hab: [] }, v.id).replace('em testes de Físico', 'num atributo'), v.x, () => { if (st.voc !== v.id) st.o = ''; st.voc = v.id; draw(); }))),
          e ? h('div', 'o2-cria-r', h('b', null, `${P.VOC_BY[st.voc].n}: escolha`), h('label', 'rt-f', h('span', null, e[0]), h('select', { class: 'rt-sel', onchange: (ev) => { st.o = ev.target.value; draw(); } }, h('option', { value: '' }, 'Escolha…'), e[1].map(([v, n]) => h('option', { value: v, selected: st.o === v }, n)))), st.o ? h('span', null, 'No 1º nível: ' + P.valeAgora(prev(), st.voc)) : null) : null);
      } else if (st.step === 2) {
        parts.push(h('p', 'muted', 'O que ele fazia antes de tudo isso. Define atributos, perícias, PV e PD.'),
          h('div', 'rt-row', rollBtn(12, C.OCUPS, 'ocup')),
          h('div', 'o2-perfis', C.OCUPS.map((c) => { const n = C.natOf(c.nat); return card(st.ocup === c.id, c.n, `${atLine(c.at)} · PV ${c.at.fis + n.pv} · PD ${c.at.emo + n.pd}`, `${c.x} Perícias: ${c.sk.map(skName).join(', ')}.`, () => { st.ocup = c.id; draw(); }); })));
      } else {
        const d = C.criar(st);
        parts.push(h('label', 'rt-f', h('span', null, 'Nome'), h('input', { class: 'rt-in', value: st.name, maxLength: 60, placeholder: 'Nome do personagem', oninput: (e) => (st.name = e.target.value) })),
          h('div', 'o2-cria-r', h('b', null, `${O.PERFIS.find((p) => p.id === d.perfil).n}, ${d.voc}, ${C.ocupOf(d.oc).n}`), h('span', null, atLine(d.at)), h('span', null, `PV ${d.pvMax} · PD ${d.pdMax} · Natureza ${natTxt(C.natOf(d.nat))}`),
            h('span', null, 'Perícias: ' + Object.entries(d.sk).map(([k, v]) => `${skName(k)} d${v}`).join(', ')), h('span', null, `Relações: ${C.pontosRel(d).total} pontos para distribuir`)),
          h('p', 'muted', 'Riqueza começa em Humilde. O equipamento, as relações e o pecado você preenche na ficha.'));
      }
      box.replaceChildren(h('ol', 'o2-steps', STEPS.map((t, i) => h('li', { class: i === st.step ? 'on' : i < st.step ? 'ok' : '' }, h('b', null, i + 1), t))), ...parts.filter(Boolean),
        h('div', 'rt-row o2-cria-f', st.step ? btn('rt-btn ghost', null, 'Voltar', () => go(st.step - 1)) : btn('rt-btn ghost', 'pencil', 'Ficha em branco', () => { m.close(); put(O.newChar('', 'mod')); }, 'Preencher tudo à mão, sem os passos'),
          st.step < 3 ? h('button', { class: 'rt-btn primary', disabled: !okStep(st.step), onclick: () => go(st.step + 1) }, 'Continuar') : btn('rt-btn primary', 'check', 'Criar ficha', () => { m.close(); put(C.criar({ ...st, name: st.name.trim() })); })));
    }
    draw();
  }

  // ------------------------------------------------ progressão (na ficha)
  function progresso(d, can, set) {
    if (d.set !== 'mod' || !d.novo) return null; // fichas de antes e as prontas ficam como estavam
    const tr = C.treino(d);
    const nat = C.natOf(d.nat);
    const next = Math.min(10, d.lv + 1);
    const g = C.ganhoDoNivel(d, next);
    const pat = O.PATAMARES[O.tierOf(d.lv)];
    const grow = O.tierOf(next) > O.tierOf(d.lv);
    const vocs = d.hab.filter((x) => P.VOC_BY[x.p]);
    const up = () => {
      const n = C.mudaNivel(d, 1);
      set(n);
      T.note(`${d.name || 'Alguém'} sobe para o nível ${n.lv}: +${n.pvMax - d.pvMax} PV e +${n.pdMax - d.pdMax} PD. ${C.NIVEIS[n.lv][1]}.`, 'sys');
    };
    const down = async () => {
      const b = C.mudaNivel(d, -1);
      if (await window.askConfirm(`Voltar para o nível ${b.lv}?\n\nTira ${d.pvMax - b.pvMax} PV e ${d.pdMax - b.pdMax} PD máximos. Poderes e passos de perícia você ajusta à mão.`, { ok: 'Voltar' })) set(b);
    };
    return h('section', 'o2-card o2-prog-c', h('h3', null, `Nível ${d.lv} `, h('small', 'muted', pat[1])),
      h('ol', 'o2-niv', C.NIVEIS.slice(1).map(([t, x], i) => h('li', { class: `t-${t}` + (i + 1 === d.lv ? ' on' : i + 1 < d.lv ? ' ok' : ''), title: `Nível ${i + 1}: ${x}` }, h('b', null, i + 1), h('small', null, { perfil: 'Início', poder: 'Poder', treino: 'Treino', esp: 'Espec.' }[t])))),
      d.lv < 10 ? h('div', 'o2-cria-r', h('b', null, `Nível ${next}: ${C.NIVEIS[next][1]}`), h('span', null, `+${g.pv} PV e +${g.pd} PD${nat ? ` (natureza ${nat.n.toLowerCase()})` : ''}.${grow ? ` Passa a ${O.PATAMARES[O.tierOf(next)][1]}: perícias até d${C.SK_MAX[O.tierOf(next)]} e a vocação melhora.` : ''}`)) : h('small', 'muted', 'Nível máximo.'),
      h('div', 'rt-row',
        h('label', 'rt-f inline', h('span', null, 'Natureza'), h('select', { class: 'rt-sel', disabled: !can, title: 'Quanto PV e PD você ganha por nível', onchange: (e) => set({ nat: e.target.value }) }, h('option', { value: '' }, 'Escolha…'), C.NATS.map((n) => h('option', { value: n.id, selected: d.nat === n.id }, `${n.n} (+${n.pv} PV, +${n.pd} PD)`)))),
        can && d.lv < 10 ? btn('rt-btn primary sm', 'arrow-up', `Subir para o nível ${next}`, () => (nat ? up() : api.toast('Escolha a natureza primeiro')), 'No fim de cada missão completada') : null,
        can && d.lv > 1 && nat ? btn('rt-btn ghost sm', 'rotate-ccw', 'Desfazer um nível', down) : null),
      vocs.map((x) => { const e = P.escolhas(x.p); return h('div', 'rt-row o2-vocl', h('span', null, h('b', null, x.n + ': '), P.valeAgora(d, x.p)), e ? h('select', { class: 'rt-sel', disabled: !can, title: e[0], 'aria-label': `${x.n}: ${e[0]}`, onchange: (ev) => set(C.trocaEscolha(d, x.p, ev.target.value)) }, h('option', { value: '' }, e[0] + '…'), e[1].map(([v, n]) => h('option', { value: v, selected: (x.o || (x.p === 'focado' ? 'fis' : '')) === v }, n))) : null); }),
      d.oc ? h('div', { class: 'o2-treino' + (tr.left < 0 || tr.over.length ? ' bad' : tr.left ? ' go' : '') }, h('b', null, `Passos de perícia: ${tr.used} de ${tr.total}`), h('small', null, tr.over.length ? `Acima do limite deste patamar (d${tr.max}): ${tr.over.map(skName).join(', ')}.` : tr.left > 0 ? `Faltam ${tr.left}. Suba as perícias logo abaixo, até d${tr.max}.` : tr.left < 0 ? `${-tr.left} a mais do que o nível dá.` : `Até d${tr.max} neste patamar.`)) : null,
      h('small', 'muted', 'Poderes gerais e especializações ainda não saíram no playtest. Combine com o Mestre e anote em "Poderes".'));
  }
  return { wizard, progresso };
}
