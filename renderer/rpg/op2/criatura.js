// Ficha da criatura na mesa: só o Mestre abre. Mostra os números, os ataques e as habilidades, cada uma com os botões que
// rolam o que ela pede, e deixa editar tudo. Os dados ficam no token (criatura-dados.js).
import * as O from './rules.js';
import * as F from './criatura-dados.js';
import { dieSvg } from './dados.js';

export function installCriatura(T, hooks, { npcTest, setOf }) {
  const { h, api, S, ic, btn } = T;
  const gm = () => T.isGm();
  const field = (l, node) => h('label', 'rt-f', h('span', null, l), node);
  const copy = (x) => JSON.parse(JSON.stringify(x));
  const infoOf = (id) => { const t = api.get(id); return t && !t.del && t.npc ? T.info(t) : null; };
  const put = (id, patch) => { const t = api.get(id); if (t?.npc) T.putTok(t, { npc: { ...t.npc, ...patch } }); };

  // ------------------------------------------------------------ dano de habilidade no registro
  // { t:'o2dn', who, text, dice, final, emo, ap:[nomes] }: o Mestre escolhe em quem aplicar
  function rollDano(inf, a, r) {
    const dice = F.rolarDano(r.d, O.die);
    return T.log({ t: 'o2dn', who: inf.name, tok: inf.id, text: a.n + (r.l ? ` · ${r.l}` : ''), dice, final: dice.reduce((s, x) => s + x.v, 0), emo: r.emo ? 1 : 0 }, S.secret);
  }
  hooks.logCriatura = (rec) => {
    const d = rec.d;
    if (d.t !== 'o2dn') return null;
    const card = h('div', 'rt-roll o2-roll', h('div', 'o2-rh', h('b', null, d.who), h('span', null, d.text || '')),
      h('div', 'o2-dice', (d.dice || []).map((x) => h('span', 'o2-d', dieSvg(x.s, x.v), h('small', null, 'd' + x.s))), h('span', 'o2-total', '= ', h('b', null, d.final))),
      h('div', 'rt-eff strong', `Dano${d.emo ? ' emocional (PD)' : ''}: ${d.final}`));
    if (d.ap?.length) card.append(h('div', 'rt-eff', 'Aplicado: ' + d.ap.join(', ')));
    if (!gm()) return card;
    const l = T.infos().filter((i) => i.id !== d.tok);
    if (!l.length) return card;
    const sel = h('select', { class: 'rt-sel grow', 'aria-label': 'Em quem aplicar' }, l.map((i) => h('option', { value: i.id, selected: i.id === S.target }, i.name)));
    const hit = (n) => {
      const inf = T.info(api.get(sel.value));
      if (!inf) return api.toast('Esse alvo não está mais no mapa');
      const v = hooks.hurt(inf.id, n, !!d.emo);
      const nd = { ...d, ap: [...(d.ap || []), `${v} em ${inf.name}`].slice(-12) };
      if (rec.secret) { rec.d = nd; T.renderDock(); } else api.put({ ...rec, d: nd });
    };
    card.append(h('div', 'rt-row', sel, btn('rt-btn primary sm', 'heart', `Aplicar ${d.final}`, () => hit(d.final)), btn('rt-btn ghost sm', null, `Metade (${Math.floor(d.final / 2)})`, () => hit(Math.floor(d.final / 2)), 'Para quem passou no teste')));
    return card;
  };

  // ------------------------------------------------------------ a ficha
  T.fichaCriatura = (id, { edit = false } = {}) => {
    if (!gm() || !infoOf(id)) return;
    const box = h('div', 'rt-wiz o2-cri');
    const m = T.modal('Ficha da criatura', box, { wide: true });
    let last = null, ed = edit ? copy(infoOf(id).mon) : null;
    // rolagem secreta fica só neste aparelho (S.local): o cartão usa essa cópia, para nunca publicar
    const roll = (fn) => { const r = fn(); last = r ? S.local.find((x) => x.id === r.id) || r : null; draw(); };
    const again = () => setTimeout(draw, 40);
    const foto = (tok) => { const i = h('img', { class: 'o2-cri-img', alt: '', draggable: false }); if (tok.img) api.fileUrl(tok.img, T.me.id).then((u) => u && (i.src = u)); else i.hidden = true; return i; };

    function view(inf) {
      const n = inf.mon, fs = n.fs || [];
      const alvos = T.infos().filter((i) => i.id !== id);
      const alvo = alvos.find((i) => i.id === S.target);
      const attack = (w) => roll(() => hooks.attack(inf, w, alvo));
      const run = (a, r) => {
        if (r.t === 'dano') return btn('rt-btn primary sm', 'dices', `${r.l || 'Dano'} ${r.d}`, () => roll(() => rollDano(inf, a, r)));
        if (r.t === 'teste') return btn('rt-btn primary sm', 'dices', `Testar ${O.skillName(r.sk)}`, () => roll(() => npcTest(inf, r.sk, { label: a.n, vs: r.vs })), r.vs);
        const w = (n.atk || []).find((x) => x.n === r.n);
        return w ? btn('rt-btn primary sm', w.rg === 'dist' ? 'crosshair' : 'swords', alvo ? `Atacar ${alvo.name}` : 'Rolar o ataque', () => attack(w)) : null;
      };
      const linked = new Set((n.hab || []).flatMap((a) => (a.r || []).filter((r) => r.t === 'atk').map((r) => r.n)));
      const solto = (n.atk || []).filter((w) => !linked.has(w.n));
      const atkTxt = (w) => `d${w.a} + d${w.s} · dano RA${w.m ? (w.m > 0 ? ' +' : ' −') + Math.abs(w.m) : ''}`;
      return [
        h('header', 'o2-cri-h', foto(inf.tok), h('div', null, h('h2', null, inf.name),
          h('div', 'o2-cri-at', O.AT.map((a) => h('button', { style: { '--c': a.c }, title: `Rolar ${a.n}`, onclick: () => roll(() => hooks.testAttr(inf, a.id)) }, h('small', null, a.n), h('b', null, 'd' + (n.at?.[a.id] || 6)))),
            Object.entries(n.sk || {}).map(([k, v]) => h('button', { title: `Rolar ${O.skillName(k)}`, onclick: () => roll(() => npcTest(inf, k)) }, h('small', null, O.skillName(k)), h('b', null, 'd' + v)))),
          T.vital('PV', 'pv', n.pv, n.pvMax, (v) => { hooks.setVital(infoOf(id), 'pv', v); again(); }),
          h('div', 'rt-row', h('span', 'rt-tag', `RD ${n.rd || 0}`), n.rdx?.length ? h('small', null, `não vale contra ${n.rdx.map((t) => (O.DMG_TYPES.find((x) => x[0] === t)?.[1] || t).toLowerCase()).join(', ')}, a não ser de arma de fogo`) : null))),
        h('div', 'o2-cri-bar',
          fs.length ? h('div', { class: 'rt-seg', role: 'group', 'aria-label': 'Fase da luta' }, fs.map((x, i) => h('button', { class: (n.fi || 0) === i ? 'on' : '', title: x.d ? `+d${x.d} em todos os testes dela` : '', onclick: () => { put(id, { fi: i }); again(); } }, x.n + (x.d ? ` (+d${x.d})` : '')))) : null,
          h('label', 'rt-f inline', h('span', null, 'Alvo'), h('select', { class: 'rt-sel', onchange: (e) => { S.target = e.target.value; T.renderDock(); draw(); } }, h('option', { value: '' }, alvos.length ? 'Ninguém' : 'Ninguém nesta cena'), alvos.map((i) => h('option', { value: i.id, selected: i.id === S.target }, i.name))))),
        last ? h('section', { class: 'o2-cri-last', role: 'status', onclick: again }, hooks.logCard((!last.secret && api.get(last.id)) || last)) : null,
        solto.length ? h('section', null, h('h3', null, 'Ataques'), solto.map((w) => h('article', 'o2-cri-a', h('h4', null, w.n, h('small', null, atkTxt(w))), h('div', 'rt-row', btn('rt-btn primary sm', w.rg === 'dist' ? 'crosshair' : 'swords', alvo ? `Atacar ${alvo.name}` : 'Rolar o ataque', () => attack(w)))))) : null,
        F.QUANDO.map(([q, nome]) => {
          const l = (n.hab || []).filter((a) => a.f === q);
          return l.length ? h('section', null, h('h3', null, nome), l.map((a) => {
            const w = (n.atk || []).find((x) => (a.r || []).some((r) => r.t === 'atk' && r.n === x.n));
            return h('article', 'o2-cri-a', h('h4', null, a.n, w ? h('small', null, atkTxt(w)) : null), a.x ? h('p', null, a.x) : null, a.r?.length ? h('div', 'rt-row', a.r.map((r) => run(a, r))) : null);
          })) : null;
        }),
        n.ab && !n.hab?.length ? h('section', null, h('h3', null, 'Habilidades e notas'), h('p', null, n.ab)) : null,
        !n.hab?.length && !n.ab ? h('p', 'muted', 'Esta criatura ainda não tem habilidades. Use "Editar a ficha" para escrever.') : null,
        h('div', 'rt-row', btn('rt-btn ghost', 'pencil', 'Editar a ficha', () => { ed = copy(infoOf(id).mon); draw(); box.scrollTop = 0; }), h('small', 'muted', 'Só o Mestre abre esta ficha. As rolagens vão para o registro da mesa; com a rolagem secreta ligada, só para você.')),
      ];
    }

    function form() {
      const num = (k, l, a, b) => field(l, h('input', { class: 'rt-in', type: 'number', min: a, max: b, value: ed[k] || 0, oninput: (e) => (ed[k] = O.clamp(O.int(e.target.value), a, b)) }));
      const die = (cur, set, zero) => h('select', { class: 'rt-sel o2-die', onchange: (e) => set(+e.target.value) }, (zero ? [0, 4, 6, 8, 10, 12] : [4, 6, 8, 10, 12, 20]).map((v) => h('option', { value: v, selected: (+cur || 0) === v }, v ? 'd' + v : 'nenhum')));
      const rows = O.skillRows(setOf());
      const skSel = (cur, set) => h('select', { class: 'rt-sel', onchange: (e) => set(e.target.value) }, rows.map((r) => h('option', { value: r.key, selected: r.key === cur }, r.n)));
      const del = (l, i, t) => btn('rt-ib', 'x', null, () => { l.splice(i, 1); draw(); }, t);
      const hab = (ed.hab ||= []), atk = (ed.atk ||= []), fs = (ed.fs ||= []), rdx = (ed.rdx ||= []);
      const rolagem = (a, r, i) => h('div', 'rt-row',
        r.t === 'dano' ? [h('b', null, 'Dano'), h('input', { class: 'rt-in sm', value: r.d, placeholder: '2d8', 'aria-label': 'Dados', oninput: (e) => (r.d = e.target.value.trim().toLowerCase()) }), h('input', { class: 'rt-in', value: r.l || '', maxLength: 40, placeholder: 'Nome do botão', oninput: (e) => (r.l = e.target.value) }), h('label', 'rt-check', h('input', { type: 'checkbox', checked: !!r.emo, onchange: (e) => (r.emo = e.target.checked ? 1 : 0) }), 'Emocional')]
          : r.t === 'teste' ? [h('b', null, 'Teste'), skSel(r.sk, (v) => (r.sk = v)), h('input', { class: 'rt-in grow', value: r.vs || '', maxLength: 160, placeholder: 'Contra o quê? Ex.: oposto à Disciplina do alvo', oninput: (e) => (r.vs = e.target.value) })]
            : [h('b', null, 'Ataque'), h('select', { class: 'rt-sel', onchange: (e) => (r.n = e.target.value) }, atk.map((w) => h('option', { value: w.n, selected: w.n === r.n }, w.n)))],
        del(a.r, i, 'Tirar este botão'));
      const save = () => {
        const t = api.get(id);
        if (!t?.npc) return m.close();
        if (!ed.n.trim()) return api.toast('Dê um nome à criatura');
        if (hab.some((a) => (a.r || []).some((r) => r.t === 'dano' && !F.DADO.test(r.d)))) return api.toast('Escreva os dados de dano como 2d8 ou d6');
        const { hab: _h, fs: _f, fi: _i, rdx: _r, ...rest } = ed;
        const pvMax = Math.max(1, O.int(ed.pvMax, 1));
        // PV e fase valem os de agora: podem ter mudado enquanto a ficha estava aberta
        T.putTok(t, { npc: { ...t.npc, ...rest, n: ed.n.trim().slice(0, 60), pvMax, pv: t.npc.pv === t.npc.pvMax ? pvMax : Math.min(t.npc.pv, pvMax), hab: [], fs: [], rdx: [], ...F.cleanFicha({ ...ed, fi: t.npc.fi }) } });
        ed = null;
        again();
      };
      const act = () => h('div', 'rt-row o2-cri-save', btn('rt-btn primary', 'check', 'Salvar a ficha', save), btn('rt-btn ghost', 'x', 'Fechar sem salvar', () => { ed = null; draw(); }));
      return [act(),
        h('div', 'o2-grid3', field('Nome', h('input', { class: 'rt-in', value: ed.n, maxLength: 60, oninput: (e) => (ed.n = e.target.value) })), num('pvMax', 'PV', 1, 9999), num('rd', 'RD', 0, 99)),
        h('div', 'rt-row', O.AT.map((a) => h('label', 'rt-f inline', h('span', null, a.n), die(ed.at?.[a.id] || 6, (v) => (ed.at = { ...ed.at, [a.id]: v }))))),
        h('section', null, h('h3', null, 'Perícias'), h('div', 'rt-row', Object.entries((ed.sk ||= {})).map(([k, v]) => h('span', 'rt-row', O.skillName(k), die(v, (x) => (ed.sk[k] = x)), btn('rt-ib', 'x', null, () => { delete ed.sk[k]; draw(); }, 'Tirar'))),
          h('select', { class: 'rt-sel', 'aria-label': 'Adicionar perícia', onchange: (e) => { if (e.target.value) { ed.sk[e.target.value] = 8; draw(); } } }, h('option', { value: '' }, 'Adicionar perícia…'), rows.filter((r) => !ed.sk[r.key]).map((r) => h('option', { value: r.key }, r.n))))),
        h('section', null, h('h3', null, 'Fases da luta'), fs.map((x, i) => h('div', 'rt-row', h('input', { class: 'rt-in', value: x.n, maxLength: 40, oninput: (e) => (x.n = e.target.value) }), h('label', 'rt-f inline', h('span', null, 'Dado extra nos testes'), die(x.d, (v) => (x.d = v), true)), del(fs, i, 'Tirar a fase'))), fs.length < 6 ? btn('rt-btn ghost sm', 'plus', 'Fase', () => { fs.push({ n: `Fase ${fs.length + 1}`, d: 0 }); draw(); }) : null),
        h('section', null, h('h3', null, 'A RD não vale contra'), h('div', 'rt-chips', O.DMG_TYPES.filter((t) => t[0]).map(([t, l]) => btn('rt-chip' + (rdx.includes(t) ? ' on' : ''), null, l, () => { const i = rdx.indexOf(t); if (i >= 0) rdx.splice(i, 1); else rdx.push(t); draw(); })))),
        h('section', null, h('h3', null, 'Ataques'), atk.map((a, i) => h('div', 'rt-row',
          h('input', { class: 'rt-in', value: a.n, maxLength: 40, onchange: (e) => { const old = a.n; a.n = e.target.value.trim() || old; for (const x of hab) for (const r of x.r || []) if (r.t === 'atk' && r.n === old) r.n = a.n; draw(); } }),
          h('select', { class: 'rt-sel', onchange: (e) => (a.rg = e.target.value) }, [['cac', 'Corpo a corpo'], ['dist', 'À distância']].map(([v, l]) => h('option', { value: v, selected: a.rg === v }, l))),
          die(a.a, (v) => (a.a = v)), die(a.s, (v) => (a.s = v)), h('label', 'rt-f inline', h('span', null, 'RA +'), h('input', { class: 'rt-in sm', type: 'number', value: a.m || 0, oninput: (e) => (a.m = O.int(e.target.value)) })), del(atk, i, 'Tirar o ataque'))),
          atk.length < 8 ? btn('rt-btn ghost sm', 'plus', 'Ataque', () => { atk.push({ n: `Ataque ${atk.length + 1}`, a: ed.at?.fis || 6, s: ed.sk?.luta || 6, m: 0, rg: 'cac' }); draw(); }) : null),
        h('section', null, h('h3', null, 'Habilidades'), hab.map((a, i) => h('article', 'o2-cri-a', h('div', 'rt-row',
          h('input', { class: 'rt-in grow', value: a.n, maxLength: 60, placeholder: 'Nome da habilidade', oninput: (e) => (a.n = e.target.value) }),
          h('select', { class: 'rt-sel', 'aria-label': 'Quando usa', onchange: (e) => (a.f = e.target.value) }, F.QUANDO.map(([v, l]) => h('option', { value: v, selected: a.f === v }, l))), del(hab, i, 'Apagar a habilidade')),
          h('textarea', { class: 'rt-in', rows: 3, maxLength: 1500, placeholder: 'O que ela faz', oninput: (e) => (a.x = e.target.value) }, a.x || ''),
          (a.r ||= []).map((r, j) => rolagem(a, r, j)),
          a.r.length < 5 ? h('div', 'rt-row', btn('rt-chip', 'plus', 'Botão de dano', () => { a.r.push({ t: 'dano', d: 'd6', l: 'Dano' }); draw(); }), btn('rt-chip', 'plus', 'Botão de teste', () => { a.r.push({ t: 'teste', sk: rows[0].key, vs: '' }); draw(); }), atk.length ? btn('rt-chip', 'plus', 'Botão de ataque', () => { a.r.push({ t: 'atk', n: atk[0].n }); draw(); }) : null) : null)),
          hab.length < 30 ? btn('rt-btn ghost sm', 'plus', 'Habilidade', () => { hab.push({ n: '', f: 'pas', x: '', r: [] }); draw(); }) : null),
        field('Notas soltas', h('textarea', { class: 'rt-in', rows: 3, maxLength: 3000, oninput: (e) => (ed.ab = e.target.value) }, ed.ab || ''))];
    }
    function draw() {
      if (!m.el.isConnected) return;
      const inf = infoOf(id);
      if (!inf) return m.close();
      const top = box.scrollTop;
      T.fill(box, ...(ed ? form() : view(inf)));
      box.scrollTop = top;
    }
    draw();
  };
  // criaturas da campanha (uma por nome), para abrir a ficha sem procurar o token
  hooks.criaturas = () => [...new Map(T.recs('rpgk').filter((t) => !t.del && t.npc && !t.al).map((t) => [t.npc.src || t.npc.n, t])).values()].sort((a, b) => a.npc.n.localeCompare(b.npc.n, 'pt'));
}
