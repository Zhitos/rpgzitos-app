// Aba Mestre de Ordem Paranormal: ameaças (bestiário do livro e do suplemento), criador de ameaças pelo VD,
// equilíbrio do encontro, agentes do grupo, gerador de missões e pedido de testes. Sanidade e interlúdio ficam no menu da mesa.
import * as O from './rules.js';
import * as Mi from './missao.js';
import { temaId } from './temas.js';

export function installMaster(T, hooks, V, U) {
  const { h, api, S, ic, btn, me, fill } = T;
  const norm = O.norm;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  // opções do "Pedir teste": perícias e atributos do Ordem Paranormal
  hooks.reqOptions = () => [['Perícias', O.SK.map(([id, n]) => [id, n])], ['Atributos', O.AT.map((a) => [a.id, a.n])]];

  // ---------------------------------------------------------- sanidade e interlúdio (menu flutuante da mesa)
  // O Mestre escolhe todos os agentes ou só alguns. sel vazio = todos.
  hooks.restControls = () => {
    const D = T.D;
    const tl = (S.opTool ||= { conf: 1, sel: [] });
    tl.sel ||= [];
    const box = h('div', 'op-restctl');
    const note = (s) => h('p', 'muted', s);
    const draw = () => {
      const party = T.chars();
      tl.sel = tl.sel.filter((id) => party.some((c) => c.id === id));
      const chosen = () => (tl.sel.length ? party.filter((c) => tl.sel.includes(c.id)) : party);
      const names = () => (tl.sel.length ? chosen().map((c) => c.d.name || 'Agente').join(', ') : 'o grupo');
      const insanity = (secret) => {
        const list = tl.sel.length ? chosen() : [null];
        for (const c of list) {
          const i = O.die(20);
          const text = `Efeito de insanidade${c ? ' de ' + (c.d.name || 'Agente') : ''} (d20 = ${i}): ${D.insanidade[i - 1]}`;
          if (secret) S.local.push({ k: 'rpgr', id: 'rpgr:local' + O.rid(6), ts: Date.now(), uid: me.id, secret: true, d: { t: 'note', who: 'Mestre', text } });
          else T.note(text, 'narr');
        }
        if (secret) { api.toast('Sorteado só para você: veja nas rolagens'); T.renderTab(); }
      };
      const rest = (what) => {
        const mult = [0.5, 1, 2, 3][tl.conf] ?? 1;
        const list = chosen();
        for (const c of list) {
          const d = T.charById(c.id).d;
          const amt = Math.max(1, Math.floor(O.derive(d).lim * mult));
          if (what === 'sono') T.putChar(c, { ...d, pv: Math.min(d.pvMax, d.pv + amt), pm: Math.min(d.pmMax, d.pm + amt) });
          else T.putChar(c, { ...d, san: Math.min(d.sanMax, d.san + amt) });
        }
        T.note(`Interlúdio: ${names()} ${what === 'sono' ? (tl.sel.length === 1 ? 'dormiu e recuperou PV e PE' : 'dormiram e recuperaram PV e PE') : tl.sel.length === 1 ? 'relaxou e recuperou sanidade' : 'relaxaram e recuperaram sanidade'}.`.replace('o grupo dormiram e recuperaram', 'o grupo dormiu e recuperou').replace('o grupo relaxaram e recuperaram', 'o grupo relaxou e recuperou'), 'sys');
        api.toast(`${list.length} agente(s) atualizados`);
        draw();
      };
      box.replaceChildren(
        h('div', 'rt-fld', h('label', null, 'Quem'),
          party.length ? h('div', 'rt-chips', btn('rt-chip' + (!tl.sel.length ? ' on' : ''), 'users', 'Todos', () => { tl.sel = []; draw(); }),
            party.map((c) => btn('rt-chip' + (tl.sel.includes(c.id) ? ' on' : ''), null, `${c.d.name || 'Agente'} · SAN ${c.d.san}/${c.d.sanMax}`, () => { tl.sel = tl.sel.includes(c.id) ? tl.sel.filter((x) => x !== c.id) : [...tl.sel, c.id]; draw(); })))
            : note('Ninguém criou agente ainda.')),
        h('h4', null, 'Insanidade'),
        h('div', 'rt-row', btn('rt-btn primary', 'dices', 'Sortear efeito', () => insanity(false), 'Para quem ficou perturbado pela primeira vez na cena. O resultado aparece para todos.'),
          btn('rt-btn ghost', 'eye-off', 'Só para mim', () => insanity(true))),
        h('h4', null, 'Interlúdio'),
        note('Dormir devolve PV e PE iguais ao limite de PE de cada agente; relaxar devolve sanidade. O conforto do lugar muda a quantidade.'),
        h('div', 'rt-row', h('select', { class: 'rt-sel', onchange: (e) => (tl.conf = +e.target.value) }, ['Precário (½)', 'Normal (1x)', 'Confortável (2x)', 'Luxuoso (3x)'].map((l, i) => h('option', { value: i, selected: tl.conf === i }, l)))),
        h('div', 'rt-row', btn('rt-btn ghost', 'moon', tl.sel.length ? 'Dormir' : 'Todos dormem', () => rest('sono')), btn('rt-btn ghost', 'heart', tl.sel.length ? 'Relaxar' : 'Todos relaxam', () => rest('san'))));
    };
    draw();
    return box;
  };

  hooks.renderMestre = (body) => {
    const D = T.D;
    const st = T.state();
    const M = (S.opm ||= { q: '', el: '', src: '', vdMin: 0, vdMax: 999, hidden: false, enc: [], vets: false, cr: null });
    const scene = T.sceneSection();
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
      const res = D.ameacas.filter((m) => (!q || norm(m.n).includes(q)) && (!M.el || m.el === M.el) && (!M.src || (M.src === 'hb' ? !!m.hb : M.src === 'hbw' ? !!m.hbw : M.src === 'sh' ? m.src === 'sh' : !m.hb && !m.hbw && m.src !== 'sh')) && m.vd >= M.vdMin && m.vd <= M.vdMax).sort((a, b) => a.vd - b.vd || a.n.localeCompare(b.n));
      const card = (m) => {
        const b = O.threatBanner(m);
        const pic = hooks.threatImg?.(m);
        return h('div', { class: 'rt-mrow op-thc' + (b.custom ? ' cban' : ''), style: { '--bc': b.c, backgroundImage: `url(${b.img})` } },
          h('button', { class: 'op-thc-picb', title: 'Ver a ficha', onclick: () => T.modal(m.n, V.ameaca(m), { wide: true }) }, V.threatPic(m, 'op-thc-pic')),
          h('button', { class: 'rt-inv-n op-thc-info', onclick: () => T.modal(m.n, V.ameaca(m), { wide: true }) },
            h('b', null, m.n),
            h('small', null, `VD ${m.vd} · PV ${m.pv} · Def ${m.def}${m.atk[0] ? ' · ' + m.atk[0].n + ' ' + m.atk[0].d : ''}`),
            h('span', 'op-thc-tags', m.rel ? h('em', null, 'Relíquia') : null, m.hb ? h('em', null, 'da mesa') : null, m.hbw ? h('em', { class: 'hbw', title: m.fonte ? 'Homebrew · ' + m.fonte : 'Homebrew' }, 'Homebrew') : h('em', { class: 'src' }, m.hb ? 'Mesa' : m.src === 'sh' ? 'Sobrevivendo' : 'Livro'), O.ELEM[m.el] ? h('em', null, O.ELEM[m.el].n) : null)),
          h('div', 'op-thc-act',
            !pic?.src && btn('rt-chip', 'image', pic?.file ? null : 'Imagem', () => hooks.setThreatImg(m, () => T.renderTab()), pic?.file ? 'Trocar a imagem (vira o token no mapa)' : 'Escolher uma imagem para esta criatura: ela vira o token no mapa'),
            pic?.file && btn('rt-chip', 'x', null, () => hooks.clearThreatImg(m, () => T.renderTab()), 'Tirar a imagem escolhida'),
            btn('rt-chip', 'pencil', null, () => hooks.editThreat(m, m.hb ? m._rec : null), m.hb ? 'Editar esta ameaça da mesa' : 'Copiar para a mesa e ajustar PV, Defesa e ataques'),
            btn('rt-chip', 'plus', '1', () => hooks.addThreat(m, 1, M.hidden), 'Colocar no mapa'),
            btn('rt-chip', 'swords', 'encontro', () => { const ex = M.enc.find((x) => x.m === m); ex ? ex.q++ : M.enc.push({ m, q: 1 }); drawEnc(); }, 'Somar ao encontro')));
      };
      fill(mlist, ...res.slice(0, 80).map(card), res.length > 80 ? h('div', 'muted', `Mais ${res.length - 80} ameaças: refine a busca`) : null, !res.length ? h('div', 'muted', 'Nenhuma ameaça com esse filtro.') : null);
    };
    const best = h('section', 'rt-sec', h('h3', null, ic('flame'), 'Ameaças'),
      note(`${D.ameacas.length} ameaças (${D.ameacas.filter((m) => m.hbw).length} homebrew, ${D.ameacas.filter((m) => m.hb).length} da mesa), do VD ${Math.min(...D.ameacas.map((m) => m.vd))} ao ${Math.max(...D.ameacas.map((m) => m.vd))}. Os números do livro ficam como estão: o lápis copia a ameaça para a mesa, onde você muda PV, Defesa, ataques e habilidades.`),
      h('div', 'rt-row', btn('rt-btn primary sm', 'plus', 'Nova ameaça', () => hooks.editThreat(null), 'Montar uma criatura do zero ou a partir de uma do livro')),
      h('div', 'rt-row', h('input', { class: 'rt-in grow', placeholder: 'Buscar ameaça…', value: M.q, oninput: (e) => { M.q = e.target.value; drawM(); } }),
        h('select', { class: 'rt-sel', onchange: (e) => { M.el = e.target.value; drawM(); } }, h('option', { value: '' }, 'Elemento'), Object.entries(O.ELEM).map(([k, v]) => h('option', { value: k, selected: M.el === k }, v.n))),
        h('select', { class: 'rt-sel', onchange: (e) => { [M.vdMin, M.vdMax] = e.target.value.split(',').map(Number); drawM(); } }, [['0,999', 'Qualquer VD'], ['0,20', 'VD até 20'], ['21,40', 'VD 21–40'], ['41,60', 'VD 41–60'], ['61,100', 'VD 61–100'], ['101,999', 'VD 101+']].map(([v, l]) => h('option', { value: v, selected: v === `${M.vdMin},${M.vdMax}` }, l)))),
      h('div', 'rt-row', h('select', { class: 'rt-sel', onchange: (e) => { M.src = e.target.value; drawM(); } }, [['', 'Todas as ameaças'], ['base', 'Livro de Regras'], ['sh', 'Sobrevivendo ao Horror'], ['hbw', 'Homebrew (comunidade)'], ['hb', 'Criadas na mesa']].map(([v, l]) => h('option', { value: v, selected: M.src === v }, l))),
        h('label', 'rt-check', h('input', { type: 'checkbox', checked: M.hidden, onchange: (e) => (M.hidden = e.target.checked) }), 'Entrar escondido')),
      mlist, encBox);
    drawM();
    drawEnc();

    // ---------------------------------------------------------- agentes do grupo
    const advance = (c, dir = 1) => {
      const d = T.charById(c.id).d;
      const surv = O.clsId(d) === 'sobrevivente';
      const next = surv ? { est: O.clamp(d.est + dir, 1, 5) } : { nex: O.NEX_STEPS[O.clamp(O.nexIndex(d.nex) + dir, 0, 19)] };
      if ((surv && next.est === d.est) || (!surv && next.nex === d.nex)) return api.toast(`${d.name} já está no ${dir > 0 ? 'máximo' : 'mínimo'}`);
      const a = O.maxima(d), b = O.maxima({ ...d, ...next });
      T.putChar(c, { ...d, ...next, pv: d.pv + Math.max(0, b.pv - a.pv), pm: d.pm + Math.max(0, b.pe - a.pe), san: d.san + Math.max(0, b.san - a.san) });
      if (dir > 0) T.note(`${d.name || 'Agente'} avançou para ${surv ? 'o estágio ' + next.est : 'NEX ' + next.nex + '%'}!`, 'sys');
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
            btn('rt-chip', 'minus', null, () => advance(c, -1), surv ? 'Descer um estágio' : 'Descer 5% de NEX'), btn('rt-chip', 'sparkles', surv ? '+estágio' : '+5% NEX', () => advance(c), 'Avançar o agente'), btn('rt-chip', 'plus', 'PP', () => givePP(c), 'Dar ou tirar pontos de prestígio'),
            onMap ? h('span', 'op-onmap', h('span', 'rt-tag ok', 'no mapa'), btn('rt-chip danger', 'x', 'Tirar', () => T.unplaceTok(T.tokRaw().find((t) => t.cid === c.id)), 'Tirar do mapa')) : btn('rt-chip', 'plus', 'Pôr no mapa', () => { T.placeChar(c); T.renderTab(); }))));
    })) : h('div', 'rt-empty', 'Ninguém criou agente ainda.'));

    // ---------------------------------------------------------- gerador de missões
    // o elemento guia enredo, clima, pistas, ameaças e rituais (missao.js); começa no tema da campanha, se houver
    const elDaCampanha = temaId(T.cp()?.el);
    if (S.opMisCp !== S.cp) { S.opMisCp = S.cp; S.opMission = null; S.opMisTema = null; }
    if (S.opMisTema !== elDaCampanha) S.opMisEl = S.opMisTema = elDaCampanha; // trocou o tema: o gerador acompanha
    const genBox = h('div', 'op-mission');
    const roll = () => {
      S.opMission = Mi.sortearMissao({ D, el: S.opMisEl, nex: party.map((c) => (O.clsId(c.d) === 'sobrevivente' ? 0 : c.d.nex || 0)), antes: S.opMission });
      drawGen();
    };
    const daMesa = (a) => (a.id && D.ameacas.find((m) => m.id === a.id)) || D.ameacas.find((m) => m.n === a.n);
    const drawGen = () => {
      const x = S.opMission;
      if (!x) return fill(genBox, h('p', 'muted', 'Escolha um elemento e sorteie. O enredo, o clima, as pistas, as ameaças e os rituais seguem esse elemento. "Sem elemento" cria casos do mundo real com uma ligação paranormal.'));
      const ver = (n, open) => h('button', { type: 'button', class: 'rt-chip', title: 'Ver a ficha', onclick: open }, n);
      const ams = x.ameacas.map((a) => [a, daMesa(a)]).filter(([, m]) => m);
      const rts = x.rituais.map((r) => D.rituais.find((y) => y.n === r.n)).filter(Boolean);
      fill(genBox, h('div', 'op-mis',
        h('div', 'op-mis-t', h('b', null, x.titulo), O.ELEM[x.el] ? V.elems(x.el) : h('span', 'rt-tag', 'Mundo real')),
        Mi.partesDaMissao(x).slice(1).map(([a, b]) => h('div', null, h('b', null, a + ': '), b)),
        ams.length || rts.length ? h('div', 'rt-row', ams.map(([a, m]) => ver(m.n, () => T.modal(m.n, V.ameaca(m), { wide: true }))), rts.map((r) => ver(r.n, () => T.modal(r.n, V.ritual(r), { wide: true })))) : null,
        h('div', 'rt-row',
          btn('rt-btn ghost', 'pencil', 'Mandar para o Diário', () => {
            api.put({ k: 'rpgd', id: 'rpgd:' + O.rid(10), cp: S.cp, t: 'sessao', n: T.recs('rpgd').filter((e) => e.t === 'sessao').length + 1, title: `Missão: ${x.titulo}`.slice(0, 80), text: Mi.textoDaMissao(x).slice(0, 6000), rev: false, to: [], ts: Date.now() });
            api.toast('Missão salva no Diário como rascunho');
          }),
          ams.length ? btn('rt-btn ghost', 'plus', 'Montar o encontro', () => { M.enc = ams.map(([a, m]) => ({ m, q: a.q })); drawEnc(); encBox.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); api.toast('Ameaças da missão no encontro'); }, 'Troca o encontro em montagem pelas ameaças desta missão') : null)));
    };
    drawGen();
    const elSel = h('select', { class: 'rt-sel', 'aria-label': 'Elemento da missão', onchange: (e) => { S.opMisEl = e.target.value; } },
      [['', 'Sortear o elemento'], ...Object.entries(O.ELEM).map(([k, v]) => [k, v.n]), [Mi.REALIDADE, Mi.SEM_ELEMENTO]].map(([k, n]) => h('option', { value: k, selected: (S.opMisEl || '') === k }, n)));
    const gen = h('section', 'rt-sec', h('h3', null, ic('scroll'), 'Gerador de missões'), h('div', 'rt-row', elSel, btn('rt-btn primary', 'dices', 'Sortear missão', roll)), genBox);

    const sess = h('section', 'rt-sec', h('h3', null, 'Sessão'), h('p', 'muted', 'As fichas, o mapa e as rolagens ficam guardados no servidor. Encerrar só esconde a mesa dos jogadores; dá para abrir de novo quando quiser.'), btn('rt-btn ghost danger', 'x', 'Encerrar a sessão de RPG', () => api.endSession()));
    fill(body, h('div', 'rt-mestre op-mestre', h('div', 'rt-fcol', hooks.pendingSection(), scene, T.backupSection(), sess), h('div', 'rt-fcol', best, gen), h('div', 'rt-fcol', partyBox)));
  };
}
