// Aba Mestre de Ordem Paranormal: ameaças (bestiário do livro e do suplemento), criador de ameaças pelo VD,
// equilíbrio do encontro, agentes do grupo, ferramentas de sanidade e interlúdio, gerador de missões e pedido de testes.
import * as O from './rules.js';

export function installMaster(T, hooks, V, U) {
  const { h, api, S, ic, btn, me, fill } = T;
  const norm = O.norm;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const DMG_TYPES = ['Balístico', 'Corte', 'Impacto', 'Perfuração', 'Fogo', 'Eletricidade', 'Frio', 'Químico', 'Mental', 'Sangue', 'Morte', 'Conhecimento', 'Energia'];

  hooks.renderMestre = (body) => {
    const D = T.D;
    const st = T.state();
    const M = (S.opm ||= { q: '', el: '', src: '', vdMin: 0, vdMax: 999, hidden: false, enc: [], vets: false, cr: null });
    const scene = T.sceneSection();
    const fog = T.fogSection();
    const note = (s) => h('p', 'muted', s);

    // ---------------------------------------------------------- ameaças
    const mlist = h('div', 'rt-mlist');
    const encBox = h('div', 'op-enc');
    const party = T.chars();
    const nexSum = party.reduce((s, c) => s + (O.clsId(c.d) === 'sobrevivente' ? 0 : c.d.nex), 0);
    const drawEnc = () => {
      const vd = M.enc.reduce((s, x) => s + x.m.vd * x.q, 0);
      const bal = O.balance(nexSum, vd, M.vets);
      fill(encBox, 
        h('h4', null, 'Encontro'),
        M.enc.length ? M.enc.map((x, i) => h('div', 'rt-encrow', h('b', null, x.m.n), h('small', null, `VD ${x.m.vd} · PV ${x.m.pv} · Def ${x.m.def}`), h('span', 'grow'), T.stepper(x.q, (v) => { if (v <= 0) M.enc.splice(i, 1); else x.q = O.clamp(v, 1, 30); drawEnc(); }, 'Quantidade'))) : h('p', 'muted', 'Use "+ encontro" nas ameaças para montar um encontro e ver se ele está equilibrado.'),
        h('div', 'rt-row',
          h('span', 'rt-tag ' + bal.cls, bal.label),
          h('small', 'muted', `VD ${vd} contra NEX ${nexSum} do grupo${nexSum ? ` (${(vd / nexSum).toFixed(2)}x)` : ''}`),
          h('label', 'rt-check', h('input', { type: 'checkbox', checked: M.vets, onchange: (e) => { M.vets = e.target.checked; drawEnc(); } }), 'Grupo de veteranos')),
        M.enc.length ? h('div', 'rt-row', btn('rt-btn primary', 'plus', 'Colocar no mapa', () => { for (const x of M.enc) hooks.addThreat(x.m, x.q, M.hidden); api.toast('Encontro no mapa'); }), btn('rt-btn ghost', 'x', 'Limpar', () => { M.enc = []; drawEnc(); })) : null);
    };
    const drawM = () => {
      const q = norm(M.q);
      const res = D.ameacas.filter((m) => (!q || norm(m.n).includes(q)) && (!M.el || m.el === M.el) && (!M.src || (M.src === 'hb' ? !!m.hb : M.src === 'sh' ? m.src === 'sh' : !m.hb && m.src !== 'sh')) && m.vd >= M.vdMin && m.vd <= M.vdMax).sort((a, b) => a.vd - b.vd || a.n.localeCompare(b.n));
      fill(mlist, ...res.slice(0, 80).map((m) => h('div', 'rt-mrow',
        h('button', { class: 'rt-inv-n', onclick: () => T.modal(m.n, V.ameaca(m)) }, h('b', null, m.n), h('small', null, `VD ${m.vd} · PV ${m.pv} · Def ${m.def}${m.atk[0] ? ' · ' + m.atk[0].n + ' ' + m.atk[0].d : ''}`)),
        m.hb && h('span', 'rt-tag hb', 'da mesa'),
        m.el && h('span', { class: 'op-dot', title: O.ELEM[m.el]?.n, style: { background: O.ELEM[m.el]?.c } }),
        btn('rt-chip', 'pencil', null, () => hooks.editThreat(m, m.hb ? m._rec : null), m.hb ? 'Editar esta ameaça da mesa' : 'Copiar para a mesa e ajustar PV, Defesa e ataques'),
        btn('rt-chip', 'plus', '1', () => hooks.addThreat(m, 1, M.hidden), 'Colocar no mapa'),
        btn('rt-chip', 'swords', 'encontro', () => { const ex = M.enc.find((x) => x.m === m); ex ? ex.q++ : M.enc.push({ m, q: 1 }); drawEnc(); }, 'Somar ao encontro'))), res.length > 80 ? h('div', 'muted', `Mais ${res.length - 80} ameaças: refine a busca`) : null, !res.length ? h('div', 'muted', 'Nenhuma ameaça com esse filtro.') : null);
    };
    const best = h('section', 'rt-sec', h('h3', null, ic('flame'), 'Ameaças'),
      note(`${D.ameacas.length} ameaças (${D.ameacas.filter((m) => m.hb).length} da mesa), do VD ${Math.min(...D.ameacas.map((m) => m.vd))} ao ${Math.max(...D.ameacas.map((m) => m.vd))}. Os números do livro ficam como estão: o lápis copia a ameaça para a mesa, onde você muda PV, Defesa, ataques e habilidades.`),
      h('div', 'rt-row', btn('rt-btn primary sm', 'plus', 'Nova ameaça', () => hooks.editThreat(null), 'Montar uma criatura do zero ou a partir de uma do livro')),
      h('div', 'rt-row', h('input', { class: 'rt-in grow', placeholder: 'Buscar ameaça…', value: M.q, oninput: (e) => { M.q = e.target.value; drawM(); } }),
        h('select', { class: 'rt-sel', onchange: (e) => { M.el = e.target.value; drawM(); } }, h('option', { value: '' }, 'Elemento'), Object.entries(O.ELEM).map(([k, v]) => h('option', { value: k, selected: M.el === k }, v.n))),
        h('select', { class: 'rt-sel', onchange: (e) => { [M.vdMin, M.vdMax] = e.target.value.split(',').map(Number); drawM(); } }, [['0,999', 'Qualquer VD'], ['0,20', 'VD até 20'], ['21,40', 'VD 21–40'], ['41,60', 'VD 41–60'], ['61,100', 'VD 61–100'], ['101,999', 'VD 101+']].map(([v, l]) => h('option', { value: v, selected: v === `${M.vdMin},${M.vdMax}` }, l)))),
      h('div', 'rt-row', h('select', { class: 'rt-sel', onchange: (e) => { M.src = e.target.value; drawM(); } }, [['', 'Todas as ameaças'], ['base', 'Livro de Regras'], ['sh', 'Sobrevivendo ao Horror'], ['hb', 'Criadas na mesa']].map(([v, l]) => h('option', { value: v, selected: M.src === v }, l))),
        h('label', 'rt-check', h('input', { type: 'checkbox', checked: M.hidden, onchange: (e) => (M.hidden = e.target.checked) }), 'Entrar escondido')),
      mlist, encBox);
    drawM();
    drawEnc();

    // ---------------------------------------------------------- criador de ameaças
    const cr = (M.cr ||= { n: '', vd: 40, el: 'sangue', tam: 'Médio', def: 15, pv: 60, atkDice: 2, atkBonus: 10, dmg: '2d6+4', tipo: 'Impacto', t: 'cc', cm: 20, m: 2, desl: 9, at: { a: 2, f: 2, i: 1, p: 1, v: 2 }, fort: 5, ref: 5, von: 0, ref0: '' });
    const crBox = h('div', 'op-creator');
    const num = (key, label, props = {}) => h('label', 'rt-f inline', h('span', null, label), h('input', { class: 'rt-in sm', type: 'number', value: cr[key], ...props, oninput: (e) => (cr[key] = +e.target.value || 0) }));
    const crThreat = () => { const a = cr.at; return { n: cr.n.trim(), el: cr.el, vd: cr.vd, def: cr.def, pv: Math.max(1, cr.pv), tam: cr.tam, desl: `${cr.desl}m`, at: { agi: a.a, for: a.f, int: a.i, pre: a.p, vig: a.v }, ini: [a.a, 0], perc: [a.p, 0], fort: [a.v, cr.fort], ref: [a.a, cr.ref], von: [a.p, cr.von], atk: [{ n: 'Ataque', t: cr.t, m: cr.m, cm: cr.cm, a: [cr.atkDice, cr.atkBonus], d: cr.dmg, tp: cr.tipo }] }; };
    const drawCr = () => {
      const sug = O.suggestThreat(D.ameacas, cr.vd);
      fill(crBox, 
        note('Informe o VD que você quer: o app sugere Defesa, PV, ataque e dano a partir das ameaças do livro com VD parecido. Ajuste o que quiser e coloque no mapa.'),
        h('div', 'rt-row', h('input', { class: 'rt-in grow', placeholder: 'Nome da ameaça', maxLength: 40, value: cr.n, oninput: (e) => (cr.n = e.target.value) }), num('vd', 'VD', { min: 5, max: 400, onchange: () => drawCr() }),
          h('select', { class: 'rt-sel', onchange: (e) => (cr.el = e.target.value) }, Object.entries(O.ELEM).map(([k, v]) => h('option', { value: k, selected: cr.el === k }, v.n)))),
        h('div', 'rt-row', btn('rt-btn primary', 'wand', 'Sugerir pelo VD', () => { if (sug) Object.assign(cr, { def: sug.def, pv: sug.pv, atkDice: sug.atkDice, atkBonus: sug.atkBonus, dmg: sug.dmg, fort: sug.fort, ref: sug.ref, von: sug.von }); drawCr(); }, sug ? `Baseado em: ${sug.refs.join(', ')}` : ''),
          h('select', { class: 'rt-sel grow', title: 'Copiar os números de uma ameaça do livro', onchange: (e) => { const m = D.ameacas.find((x) => x.id === e.target.value); if (m) Object.assign(cr, { n: cr.n || m.n + ' (variante)', vd: m.vd, el: m.el || cr.el, def: m.def, pv: m.pv, atkDice: m.atk[0]?.a[0] || 1, atkBonus: m.atk[0]?.a[1] || 0, dmg: m.atk[0]?.d || '1d6', tipo: m.atk[0]?.tp || 'Impacto', t: m.atk[0]?.t || 'cc', cm: m.atk[0]?.cm || 20, m: m.atk[0]?.m || 2, at: { a: m.at.agi, f: m.at.for, i: m.at.int, p: m.at.pre, v: m.at.vig }, fort: m.fort?.[1] || 0, ref: m.ref?.[1] || 0, von: m.von?.[1] || 0, desl: O.int(/\d+/.exec(m.desl)?.[0], 9), tam: m.tam || 'Médio' }); drawCr(); } },
            h('option', { value: '' }, 'Partir de uma ameaça do livro…'), D.ameacas.map((m) => h('option', { value: m.id }, `${m.n} (VD ${m.vd})`)))),
        h('div', 'rt-row', num('def', 'Defesa'), num('pv', 'PV'), num('desl', 'Desl. (m)'), h('select', { class: 'rt-sel', onchange: (e) => (cr.tam = e.target.value) }, ['Pequeno', 'Médio', 'Grande', 'Enorme', 'Colossal'].map((x) => h('option', { value: x, selected: cr.tam === x }, x)))),
        h('div', 'rt-row', ...O.AT.map((a) => h('label', 'rt-f inline', h('span', null, a.s), h('input', { class: 'rt-in sm', type: 'number', min: 0, max: 9, value: cr.at[a.id], oninput: (e) => (cr.at[a.id] = O.clamp(+e.target.value || 0, 0, 9)) })))),
        h('div', 'rt-row', num('atkDice', 'Dados de ataque', { min: 1, max: 10 }), num('atkBonus', 'Bônus'), h('input', { class: 'rt-in sm', value: cr.dmg, title: 'Dano, ex.: 2d8+6', oninput: (e) => (cr.dmg = e.target.value) }),
          h('select', { class: 'rt-sel', onchange: (e) => (cr.tipo = e.target.value) }, DMG_TYPES.map((x) => h('option', { value: x, selected: cr.tipo === x }, x))),
          h('select', { class: 'rt-sel', onchange: (e) => (cr.t = e.target.value) }, [['cc', 'Corpo a corpo'], ['dist', 'Distância']].map(([v, l]) => h('option', { value: v, selected: cr.t === v }, l)))),
        h('div', 'rt-row', num('cm', 'Margem', { min: 10, max: 20 }), num('m', 'Mult. crítico', { min: 2, max: 5 }), num('fort', 'Fort.'), num('ref', 'Reflexos'), num('von', 'Vontade')),
        h('div', 'rt-row', btn('rt-btn primary', 'plus', 'Colocar no mapa', () => {
          if (!cr.n.trim()) return api.toast('Dê um nome à ameaça');
          if (!O.parseDice(cr.dmg)) return api.toast('Dano inválido. Use algo como 2d6+4');
          const a = cr.at;
          const m = { n: cr.n.trim(), el: cr.el, vd: cr.vd, def: cr.def, pv: Math.max(1, cr.pv), mach: Math.floor(cr.pv / 2), tam: cr.tam, desl: `${cr.desl}m`, at: { agi: a.a, for: a.f, int: a.i, pre: a.p, vig: a.v }, ini: [a.a, 0], perc: [a.p, 0], fort: [a.v, cr.fort], ref: [a.a, cr.ref], von: [a.p, cr.von], pp: [0, ''], res: '', vul: '', imu: '', hab: [], atk: [{ n: 'Ataque', t: cr.t, m: cr.m, cm: cr.cm, a: [cr.atkDice, cr.atkBonus], d: cr.dmg, tp: cr.tipo }] };
          hooks.addThreat(m, 1, M.hidden);
          api.toast(`${m.n} no mapa`);
        }), btn('rt-btn ghost', 'scroll', 'Guardar na mesa', () => { if (hooks.saveThreat(crThreat())) { api.toast(`${cr.n.trim()} guardada nas ameaças da mesa`); T.renderTab(); } }, 'Salvar como criatura da mesa: fica na lista de ameaças e dá para editar depois'),
          btn('rt-btn ghost', 'plus', 'Somar ao encontro', () => { if (!cr.n.trim()) return api.toast('Dê um nome à ameaça'); const a = cr.at; M.enc.push({ q: 1, m: { n: cr.n.trim(), el: cr.el, vd: cr.vd, def: cr.def, pv: cr.pv, at: { agi: a.a, for: a.f, int: a.i, pre: a.p, vig: a.v }, atk: [{ n: 'Ataque', t: cr.t, m: cr.m, cm: cr.cm, a: [cr.atkDice, cr.atkBonus], d: cr.dmg, tp: cr.tipo }], tam: cr.tam, desl: `${cr.desl}m`, hab: [] } }); drawEnc(); })),
        sug ? h('p', 'muted', `Referência para VD ${cr.vd}: Defesa ~${sug.def}, PV ~${sug.pv}, ataque ${sug.atkDice}d20+${sug.atkBonus}, dano ~${sug.dmg}.`) : null);
    };
    drawCr();
    const creator = h('section', 'rt-sec', h('h3', null, ic('wand'), 'Criador de ameaças'), crBox);

    // ---------------------------------------------------------- pedir um teste
    const rq = (S.opReq ||= { sk: 'percepcao', df: 15, hide: false });
    const req = h('section', 'rt-sec', h('h3', null, 'Pedir um teste a todos'),
      h('div', 'rt-row', h('select', { class: 'rt-sel grow', onchange: (e) => (rq.sk = e.target.value) }, h('optgroup', { label: 'Perícias' }, O.SK.map(([id, n]) => h('option', { value: id, selected: id === rq.sk }, n))), h('optgroup', { label: 'Atributos' }, O.AT.map((a) => h('option', { value: a.id, selected: a.id === rq.sk }, a.n)))),
        h('label', 'rt-f inline', h('span', null, 'DT'), h('input', { class: 'rt-in sm', type: 'number', value: rq.df, oninput: (e) => (rq.df = O.int(e.target.value)) })),
        h('label', 'rt-check', h('input', { type: 'checkbox', checked: rq.hide, onchange: (e) => (rq.hide = e.target.checked) }), 'Esconder a DT')),
      h('div', 'rt-row', btn('rt-btn primary', 'dices', 'Pedir o teste', () => { T.putState({ req: { id: O.rid(8), sk: rq.sk, df: rq.df, hide: rq.hide, ts: Date.now() } }); api.toast('Pedido enviado: cada jogador vê um botão para rolar'); }),
        st.req && btn('rt-btn ghost', 'x', 'Cancelar pedido', () => { T.putState({ req: null }); T.renderTab(); })));

    // ---------------------------------------------------------- agentes do grupo
    const advance = (c) => {
      const d = T.charById(c.id).d;
      const surv = O.clsId(d) === 'sobrevivente';
      const next = surv ? { est: Math.min(5, d.est + 1) } : { nex: O.NEX_STEPS[Math.min(19, O.nexIndex(d.nex) + 1)] };
      if ((surv && next.est === d.est) || (!surv && next.nex === d.nex)) return api.toast(`${d.name} já está no máximo`);
      const a = O.maxima(d), b = O.maxima({ ...d, ...next });
      T.putChar(c, { ...d, ...next, pv: d.pv + Math.max(0, b.pv - a.pv), pm: d.pm + Math.max(0, b.pe - a.pe), san: d.san + Math.max(0, b.san - a.san) });
      T.note(`${d.name || 'Agente'} avançou para ${surv ? 'o estágio ' + next.est : 'NEX ' + next.nex + '%'}!`, 'sys');
      T.renderTab();
    };
    const givePP = (c) => {
      const input = h('input', { class: 'rt-in', type: 'number', value: 10 });
      const go = () => {
        const v = O.int(input.value);
        m.close();
        if (!v) return;
        const d = T.charById(c.id).d;
        T.putChar(c, { ...d, pp: Math.max(0, d.pp + v) });
        T.note(`${d.name} ${v > 0 ? 'ganhou' : 'perdeu'} ${Math.abs(v)} PP.`, 'sys');
        T.renderTab();
      };
      const m = T.modal(`Pontos de prestígio de ${c.d.name}`, h('div', 'rt-wiz', h('p', 'muted', 'Solução do caso +10, pista adicional +2, morte de inocente −2, morte de membro do grupo −5. Use negativo para tirar.'), input, btn('rt-btn primary', 'check', 'Confirmar', go)));
      input.onkeydown = (e) => { if (e.key === 'Enter') go(); };
      input.focus();
    };
    const partyBox = h('section', 'rt-sec', h('h3', null, 'Agentes da mesa', party.length ? h('small', 'muted', ` ${party.length}`) : null), party.length ? h('div', 'op-agents', party.map((c) => {
      const onMap = T.tokRaw().some((t) => t.cid === c.id);
      const der = O.derive(c.d);
      const surv = O.clsId(c.d) === 'sobrevivente';
      const set = (k) => (v) => { hooks.setVital({ char: T.charById(c.id) }, k, v); T.renderTab(); };
      const conds = c.d.conds.map((id) => D.condicoes.find((x) => x.id === id)?.n || id);
      return h('div', { class: 'op-agent' + (c.d.pv <= 0 ? ' down' : '') },
        h('div', 'op-ag-h',
          T.portrait(c, 'sm'),
          h('button', { class: 'op-ag-id', onclick: () => { S.cid = c.id; T.go('ficha'); } },
            h('b', null, c.d.name || 'Sem nome'),
            h('small', null, `${T.isGmUid(c.uid) ? 'NPC do Mestre' : T.userName(c.uid)} · ${c.d.race || '—'} · ${c.d.cls} ${surv ? 'estágio ' + c.d.est : 'NEX ' + c.d.nex + '%'}`)),
          h('span', { class: 'op-ag-def', title: 'Defesa' }, h('small', null, 'DEF'), h('b', null, der.def))),
        h('div', 'op-ag-vit', ['pv', 'pm', 'san'].map((k) => U.vitalMini(k, c.d[k], c.d[k + 'Max'], set(k)))),
        h('div', 'op-ag-foot',
          h('span', 'op-ag-tags', h('span', 'rt-tag', `${der.patente.n} · ${c.d.pp} PP`), conds.map((n) => h('span', 'rt-tag bad', n))),
          h('span', 'op-ag-btns',
            btn('rt-chip', 'sparkles', surv ? '+estágio' : '+5% NEX', () => advance(c), 'Avançar o agente'), btn('rt-chip', 'plus', 'PP', () => givePP(c), 'Dar ou tirar pontos de prestígio'),
            onMap ? h('span', 'op-onmap', h('span', 'rt-tag ok', 'no mapa'), btn('rt-chip danger', 'x', 'Tirar', () => T.unplaceTok(T.tokRaw().find((t) => t.cid === c.id)), 'Tirar do mapa')) : btn('rt-chip', 'plus', 'Pôr no mapa', () => { T.placeChar(c); T.renderTab(); }))));
    })) : h('div', 'rt-empty', 'Ninguém criou agente ainda.'));

    // ---------------------------------------------------------- sanidade e interlúdio
    const tl = (S.opTool ||= { conf: 1 });
    const rest = (what) => {
      const mult = [0.5, 1, 2, 3][tl.conf] ?? 1;
      let n = 0;
      for (const c of T.chars()) {
        const d = c.d;
        const lim = O.derive(d).lim;
        const amt = Math.max(1, Math.floor(lim * mult));
        if (what === 'sono') T.putChar(c, { ...d, pv: Math.min(d.pvMax, d.pv + amt), pm: Math.min(d.pmMax, d.pm + amt) });
        else T.putChar(c, { ...d, san: Math.min(d.sanMax, d.san + amt) });
        n++;
      }
      T.note(what === 'sono' ? 'Interlúdio: o grupo dormiu e recuperou PV e PE.' : 'Interlúdio: o grupo relaxou e recuperou sanidade.', 'sys');
      api.toast(`${n} agente(s) atualizados`);
      T.renderTab();
    };
    const tools = h('section', 'rt-sec', h('h3', null, ic('moon'), 'Sanidade e interlúdio'),
      h('div', 'rt-row', btn('rt-btn primary', 'dices', 'Sortear efeito de insanidade', () => { const i = O.die(20); T.note(`Efeito de insanidade (d20 = ${i}): ${D.insanidade[i - 1]}`, 'narr'); }, 'Para quem ficou perturbado pela primeira vez na cena. O resultado aparece para todos.'),
        btn('rt-btn ghost', 'eye-off', 'Só para mim', () => { const i = O.die(20); S.local.push({ k: 'rpgr', id: 'rpgr:local' + O.rid(6), ts: Date.now(), uid: me.id, secret: true, d: { t: 'note', who: 'Mestre', text: `Efeito de insanidade (d20 = ${i}): ${D.insanidade[i - 1]}` } }); T.renderTab(); })),
      note('Interlúdio: dormir devolve PV e PE iguais ao limite de PE de cada agente; relaxar devolve sanidade. O conforto do lugar muda a quantidade.'),
      h('div', 'rt-row', h('select', { class: 'rt-sel', onchange: (e) => (tl.conf = +e.target.value) }, ['Precário (½)', 'Normal (1x)', 'Confortável (2x)', 'Luxuoso (3x)'].map((l, i) => h('option', { value: i, selected: tl.conf === i }, l))),
        btn('rt-btn ghost', 'moon', 'Todos dormem', () => rest('sono')), btn('rt-btn ghost', 'heart', 'Todos relaxam', () => rest('san'))));

    // ---------------------------------------------------------- gerador de missões
    const G = D.gerador;
    const genBox = h('div', 'op-mission');
    const roll = () => {
      S.opMission = { lugar: pick(G.lugar), tema: pick(G.tema), el: pick(G.elemento), gancho: pick(G.gancho), vira: pick(G.reviravolta), cenas: [pick(G.cenas.slice(0, 3)), pick(G.cenas.slice(3, 5)), G.cenas[5], G.cenas[6]], vd: O.clamp(Math.round((nexSum || 20) * (0.8 + Math.random() * 0.6)), 5, 400) };
      drawGen();
    };
    const drawGen = () => {
      const x = S.opMission;
      fill(genBox, x ? h('div', 'op-mis',
        h('div', null, h('b', null, 'Lugar: '), x.lugar), h('div', null, h('b', null, 'Tema: '), x.tema), h('div', null, h('b', null, 'Elemento: '), O.ELEM[x.el]?.n || x.el),
        h('div', null, h('b', null, 'Gancho: '), x.gancho), h('div', null, h('b', null, 'Reviravolta: '), x.vira),
        h('div', null, h('b', null, 'Cenas: '), x.cenas.join(' → ')),
        h('div', null, h('b', null, 'VD sugerido para o conflito final: '), `${x.vd} (soma das ameaças)`),
        h('div', 'rt-row', btn('rt-chip', 'pencil', 'Mandar para o Diário', () => {
          const text = `Lugar: ${x.lugar}\nTema: ${x.tema}\nElemento: ${O.ELEM[x.el]?.n}\nGancho: ${x.gancho}\nReviravolta: ${x.vira}\nCenas: ${x.cenas.join(' → ')}\nVD sugerido: ${x.vd}`;
          api.put({ k: 'rpgd', id: 'rpgd:' + O.rid(10), cp: S.cp, t: 'sessao', n: T.recs('rpgd').filter((e) => e.t === 'sessao').length + 1, title: `Missão: ${x.tema}`.slice(0, 80), text, rev: false, to: [], ts: Date.now() });
          api.toast('Missão salva no Diário como rascunho');
        }))) : h('p', 'muted', 'Sorteie um esqueleto de missão: lugar, tema, elemento, gancho, reviravolta e cenas. É só um ponto de partida.'));
    };
    drawGen();
    const gen = h('section', 'rt-sec', h('h3', null, ic('scroll'), 'Gerador de missões'), genBox, h('div', 'rt-row', btn('rt-btn primary', 'dices', 'Sortear missão', roll)));

    const sess = h('section', 'rt-sec', h('h3', null, 'Sessão'), h('p', 'muted', 'As fichas, o mapa e as rolagens ficam guardados no servidor. Encerrar só esconde a mesa dos jogadores; dá para abrir de novo quando quiser.'), btn('rt-btn ghost danger', 'x', 'Encerrar a sessão de RPG', () => api.endSession()));
    fill(body, h('div', 'rt-mestre op-mestre', h('div', 'rt-fcol', hooks.pendingSection(), scene, fog, req, T.backupSection(), sess), h('div', 'rt-fcol', best, creator), h('div', 'rt-fcol', partyBox, tools, gen)));
  };
}
