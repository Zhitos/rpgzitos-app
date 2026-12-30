// Assimilação: a aba Conflito. O Assimilador monta a cena (dados, ativações, objetivos e ameaças) e os jogadores veem os
// objetivos avançarem. O conflito aberto fica no estado da mesa (ascf); os guardados, em ascs.
import * as A from './rules.js';
import { sym, face } from './simbolos.js';

const clone = (o) => JSON.parse(JSON.stringify(o));
const KS = ['A', 'B', 'C'];

export function installConflito(T, hooks) {
  const { h, api, S, ic, btn, fill } = T;
  const gm = () => T.isGm();
  const note = hooks.note;
  const cur = () => T.state().ascf || null;
  const save = (cf) => { T.putState({ ascf: cf }); setTimeout(redraw, 30); };
  const redraw = () => { if (S.tab === 'desafio') T.renderTab(); };
  const edit = (fn) => { const cf = clone(cur()); if (!cf) return; fn(cf); save(cf); };
  const actorOf = (cf, id) => (id ? cf.am.find((a) => a.id === id) : cf);
  // o que sobra dos símbolos mantidos nesta rodada
  const poolOf = (a) => { const r = A.count((a.ro?.k || []).map((i) => a.ro.d[i])); for (const k of KS) r[k] = Math.max(0, r[k] + A.int(a.ro?.x?.[k]) - A.int(a.ro?.s?.[k])); return r; };
  hooks.desafioVisible = () => gm() || !!cur();
  hooks.desafioBadge = () => (cur() ? 'R' + cur().rd : '');
  hooks.addPool = (r) => edit((cf) => { cf.ro ||= { d: [], k: [] }; cf.ro.x ||= {}; for (const k of KS) if (r[k]) cf.ro.x[k] = A.int(cf.ro.x[k]) + r[k]; });

  const start = (m) => {
    const np = Math.max(1, new Set(T.chars().filter((c) => c.uid && !T.isGmUid(c.uid) && c.d.on).map((c) => c.id)).size || 3);
    const cf = { ...A.newConflict(m, np), dj: A.int(T.state().asdj) };
    save(cf);
    T.note(`Conflito: ${cf.n}. ${cf.x}`, 'narr');
  };
  // na missão, um bloco "Conflito" abre um dos conflitos prontos para todos
  hooks.desafioNome = 'Conflito';
  hooks.desafioTipos = [{ id: 'conf', n: 'Conflito por objetivos' }];
  hooks.desafioCampos = (b) => { b.p = { c: T.D.conflitos[0].n, ...b.p }; return [h('label', 'rt-f', h('span', null, 'Qual conflito'), h('select', { class: 'rt-sel', onchange: (e) => { b.p.c = e.target.value; e.target.dispatchEvent(new Event('input', { bubbles: true })); } }, T.D.conflitos.map((m) => h('option', { value: m.n, selected: m.n === b.p.c }, m.n))))]; };
  hooks.abrirDesafio = ({ p }) => {
    if (!gm()) return;
    const m = T.D.conflitos.find((x) => x.n === p?.c) || T.D.conflitos[0];
    if (cur() && cur().n !== m.n) return api.toast(`Encerre "${cur().n}" antes de abrir outro conflito`);
    if (!cur()) start(m);
    api.send({ t: 'goto', tab: 'desafio' });
    T.go('desafio');
  };
  hooks.startCombat = () => T.go('desafio');
  hooks.nextTurn = () => endRound();
  const endRound = () => {
    if (!cur()) return;
    const rd = cur().rd + 1;
    edit((cf) => { cf.rd = rd; for (const a of [cf, ...cf.am]) delete a.ro; });
    T.note(`Rodada ${rd}: agem os Infectados, depois o conflito e as ameaças.`, 'sys');
  };
  const finish = async () => {
    const cf = cur();
    if (!(await window.askConfirm(`Encerrar "${cf.n}"?\n\nOs objetivos e as ativações deste conflito somem.`, { ok: 'Encerrar', danger: true }))) return;
    T.putState({ ascf: null });
    T.note(`Fim do conflito: ${cf.n}.`, 'narr');
    setTimeout(() => (S.tab === 'desafio' ? T.renderTab() : null), 40);
  };

  // ---- barra de um objetivo
  const goal = (cf, g, threat) => {
    const need = A.goalCost(g, cf.np), ok = g.v >= need;
    const upd = (fn) => edit((c) => fn((threat ? c.am : c.ob).find((x) => x.id === g.id)));
    return h('div', { class: 'as-goal' + (ok ? ' ok' : '') + (g.p || threat ? ' main' : '') + (g.hid ? ' hid' : '') },
      h('div', 'as-goal-h', h('b', null, threat ? `Neutralizar ${g.n}` : g.n), h('span', null, sym('A', 'in'), `${Math.min(g.v, 99)} de ${need}`)),
      h('div', { class: 'as-track', role: 'progressbar', 'aria-valuenow': g.v, 'aria-valuemax': need, 'aria-label': g.n }, Array.from({ length: Math.min(need, 40) }, (_, i) => h('i', i < g.v ? 'on' : ''))),
      g.x && h('small', 'muted', g.x),
      gm() && h('div', 'rt-row as-gm', T.stepper(g.v, (v) => upd((x) => { x.v = A.clamp(v, 0, 99); }), 'Sucessos já investidos'),
        h('label', 'rt-f inline', h('span', null, 'custo'), T.stepper(need, (v) => upd((x) => { x.aj = A.clamp(A.int(x.aj) + v - need, -30, 30); }), 'Muda quantos Sucessos são precisos')),
        !threat && btn('rt-chip' + (g.hid ? ' on' : ''), g.hid ? 'eye-off' : 'eye', g.hid ? 'Escondido' : 'Visível', () => upd((x) => { if (x.hid) delete x.hid; else x.hid = 1; }), 'Os jogadores só veem os objetivos visíveis'),
        btn('rt-ib', 'x', null, () => edit((c) => { const k = threat ? 'am' : 'ob'; c[k] = c[k].filter((x) => x.id !== g.id); }), 'Tirar')));
  };

  // ---- dados e ativações do conflito ou de uma ameaça (só o Mestre)
  const engine = (cf, id) => {
    const a = actorOf(cf, id);
    const upd = (fn) => edit((c) => fn(actorOf(c, id), c));
    const p = poolOf(a);
    const total = a.d.reduce((s, x) => s + x, 0);
    const extra = id ? 0 : A.int(cf.dj);
    const spent = KS.some((k) => a.ro?.s?.[k]);
    const box = h('div', 'as-engine',
      h('div', 'rt-row as-dset', [6, 10, 12].map((s, i) => h('label', 'rt-f inline', h('span', null, 'd' + s), T.stepper(a.d[i], (v) => upd((x) => { x.d[i] = A.clamp(v, 0, 20); })))),
        btn('rt-btn primary sm', 'dices', a.ro?.d?.length ? 'Rolar de novo' : `Rolar ${A.poolText([...Array(a.d[0]).fill(6), ...Array(a.d[1]).fill(10), ...Array(a.d[2] + extra).fill(12)])}`, () => upd((x) => {
          const d = A.rollD(x.d[0], x.d[1], x.d[2] + extra);
          const k = d.map((y, i) => ({ i, n: y.f.length })).sort((q, w) => w.n - q.n).slice(0, total).map((y) => y.i);
          x.ro = { d, k, ...(x.ro?.x ? { x: x.ro.x } : {}) };
        }))));
    if (a.ro?.d?.length || a.ro?.x) {
      box.append(h('div', 'as-dice', (a.ro.d || []).map((x, i) => h('button', { class: 'as-db' + (a.ro.k.includes(i) ? ' kept' : ''), disabled: !extra || spent, title: extra ? `Fica com ${total} dos ${total + extra} dados` : '', onclick: () => upd((y) => { y.ro.k = y.ro.k.includes(i) ? y.ro.k.filter((q) => q !== i) : [...y.ro.k.slice(y.ro.k.length >= total ? 1 : 0), i]; }) }, face(x)))),
        h('div', 'as-inline', h('small', 'muted', 'Para gastar:'), hooks.resRow(p)));
    }
    const list = h('div', 'as-acts');
    a.at.forEach((q, i) => {
      const c = A.count([q.c || '']), g = q.g || {};
      const ready = A.atReady(q);
      const can = KS.some((k) => c[k] > (g[k] || 0) && p[k] > 0);
      list.append(h('div', 'as-act' + (ready ? ' ready' : ''),
        h('div', 'as-act-h', h('b', null, q.n), h('span', 'as-need', KS.filter((k) => c[k]).map((k) => h('span', { class: 's' + k, title: A.SYM[k][1] }, sym(k), `${Math.min(g[k] || 0, 99)}/${c[k]}`)))),
        q.x && h('p', null, q.x),
        h('div', 'rt-row', q.c ? [ready
          ? btn('rt-btn primary sm', 'flame', 'Ativar', () => { const nm = id ? `${a.n}: ${q.n}` : q.n; upd((x) => { x.at[i] = A.atPay(x.at[i]); }); T.note(`${nm}. ${q.x || ''}`, 'narr'); }, 'Conta aos jogadores e gasta os símbolos')
          : btn('rt-btn ghost sm', 'plus', 'Investir', () => upd((x) => { const t = x.at[i]; t.g ||= {}; x.ro.s ||= {}; for (const k of KS) { const n = Math.min(p[k], Math.max(0, c[k] - A.int(t.g[k]))); if (n) { t.g[k] = A.int(t.g[k]) + n; x.ro.s[k] = A.int(x.ro.s[k]) + n; } } }), can ? 'Põe os símbolos que faltam' : 'Sem símbolos deste tipo para gastar'),
          KS.some((k) => g[k]) && !ready ? btn('rt-chip', 'rotate-ccw', 'Devolver', () => upd((x) => { const t = x.at[i]; if (x.ro) { x.ro.x ||= {}; for (const k of KS) if (t.g?.[k]) x.ro.x[k] = A.int(x.ro.x[k]) + t.g[k]; } delete t.g; }), 'Tira os símbolos desta ativação') : null] : h('small', 'muted', 'Sempre vale'),
        q.us ? h('small', 'muted', `usada ${q.us}x`) : null, btn('rt-ib', 'pencil', null, () => actDialog(q, (n) => upd((x) => { if (n) x.at[i] = { ...x.at[i], ...n }; else x.at.splice(i, 1); })), 'Editar'))));
    });
    box.append(list, btn('rt-btn ghost sm', 'plus', 'Ativação', () => actDialog(null, (n) => n && upd((x) => x.at.push(n)))));
    return box;
  };
  const costPick = (v, set) => {
    const box = h('div', 'as-costp');
    const draw = () => { const c = A.count([v]); box.replaceChildren(...KS.map((k) => h('label', 'rt-f inline', sym(k), T.stepper(c[k], (n) => { c[k] = A.clamp(n, 0, 14); v = KS.map((q) => q.repeat(c[q])).join('').slice(0, 14); set(v); draw(); })))); };
    draw();
    return box;
  };
  const actDialog = (a, done) => {
    const n = { c: a?.c || 'C', n: a?.n || '', x: a?.x || '' };
    const m = T.modal(a ? 'Editar ativação' : 'Nova ativação', h('div', 'rt-wiz',
      h('label', 'rt-f', h('span', null, 'Nome'), h('input', { class: 'rt-in', value: n.n, maxLength: 60, placeholder: 'Ex.: O teto cede', oninput: (e) => (n.n = e.target.value) })),
      h('div', 'rt-f', h('span', null, 'Custo em símbolos'), costPick(n.c, (v) => (n.c = v))),
      h('label', 'rt-f', h('span', null, 'O que acontece'), h('textarea', { class: 'rt-in', rows: 3, maxLength: 300, placeholder: 'Ex.: 2d10 de dano em quem estiver perto da porta', oninput: (e) => (n.x = e.target.value) }, n.x)),
      h('div', 'rt-row', btn('rt-btn primary', 'check', 'Salvar', () => { if (!n.n.trim()) return api.toast('Dê um nome à ativação'); m.close(); done(n); }), a && btn('rt-btn ghost danger', 'trash-2', 'Tirar', () => { m.close(); done(null); }))));
  };
  const goalDialog = (threat) => {
    const n = { n: '', b: 4, i: 1, x: '', p: 1, d: [1, 1, 0] };
    const m = T.modal(threat ? 'Nova ameaça' : 'Novo objetivo', h('div', 'rt-wiz',
      h('label', 'rt-f', h('span', null, 'Nome'), h('input', { class: 'rt-in', maxLength: 60, placeholder: threat ? 'Ex.: Cão assimilado' : 'Ex.: Fechar a comporta', oninput: (e) => (n.n = e.target.value) })),
      h('div', 'rt-row', h('label', 'rt-f inline', h('span', null, 'Custo base'), T.stepper2(n, 'b', 1, 60)), h('label', 'rt-f inline', h('span', null, 'Mais por pessoa além da primeira'), T.stepper2(n, 'i', 0, 20))),
      threat ? h('div', 'rt-row', [6, 10, 12].map((s, i) => h('label', 'rt-f inline', h('span', null, 'd' + s), T.stepper2(n.d, i, 0, 20)))) : h('label', 'rt-check', h('input', { type: 'checkbox', checked: true, onchange: (e) => (n.p = e.target.checked ? 1 : 0) }), 'Objetivo principal (cumprir um deles encerra a cena)'),
      h('label', 'rt-f', h('span', null, 'Detalhe'), h('input', { class: 'rt-in', maxLength: 300, oninput: (e) => (n.x = e.target.value) })),
      btn('rt-btn primary', 'plus', 'Adicionar', () => {
        if (!n.n.trim()) return api.toast('Dê um nome');
        m.close();
        edit((c) => (threat ? c.am.push({ id: A.rid(5), n: n.n, x: n.x, d: n.d, ob: [n.b, n.i], v: 0, at: [{ c: 'CC', n: 'Ataque', x: '2d10 de dano em um alvo.' }] }) : c.ob.push({ id: A.rid(5), p: n.p, n: n.n, b: n.b, i: n.i, x: n.x, v: 0 })));
      })));
  };
  T.stepper2 = (o, k, lo, hi) => { const s = h('span', 'as-st2'); const draw = () => s.replaceChildren(T.stepper(o[k], (v) => { o[k] = A.clamp(v, lo, hi); draw(); })); draw(); return s; };

  const keep = (cf) => {
    const c = A.cleanConflict(cf);
    for (const x of [...c.ob, ...c.am]) x.v = 0;
    for (const a of [c, ...c.am]) { delete a.off; for (const q of a.at) { delete q.g; delete q.us; } }
    const l = [...(T.state().ascs || []).filter((x) => x.n !== c.n), c];
    if (JSON.stringify(l).length > 9000) return api.toast('A lista de conflitos guardados está cheia: tire um antes');
    T.putState({ ascs: l });
    api.toast('Conflito guardado na sua lista');
    setTimeout(redraw, 40);
  };
  const blank = { n: 'Conflito novo', x: '', d: [1, 1, 0], cond: [], at: [{ c: 'C', n: 'Complicação', x: 'Algo piora na cena.' }, { c: 'CCC', n: 'Golpe', x: '2d10 de dano em um alvo.' }], ob: [{ p: 1, n: 'Vencer', b: 4, i: 1, x: '' }, { p: 1, n: 'Fuga', b: 4, i: 1, x: '' }], am: [] };

  hooks.renderDesafio = (body) => {
    const cf = cur();
    if (!cf) {
      if (!gm()) return fill(body, h('div', 'as-page', h('div', 'as-empty', sym('C', 'big'), h('b', null, 'Nenhum conflito aberto.'), h('span', null, 'Quando o Assimilador abrir um, os objetivos aparecem aqui.'))));
      const saved = T.state().ascs || [];
      const cardOf = (m, mine) => h('article', 'as-card', h('h3', null, m.n, m.g && h('small', null, m.g)), h('p', null, m.x || 'Sem descrição.'),
        h('small', 'muted', `${A.poolText([...Array(m.d[0]).fill(6), ...Array(m.d[1]).fill(10), ...Array(m.d[2]).fill(12)])} · ${m.ob.length} objetivo${m.ob.length > 1 ? 's' : ''}${m.am?.length ? ` · ${m.am.map((a) => a.n).join(', ')}` : ''}`),
        h('div', 'rt-row', btn('rt-btn primary sm', 'swords', 'Abrir', () => start(m)), mine && btn('rt-ib', 'trash-2', null, () => { T.putState({ ascs: saved.filter((x) => x !== m) }); setTimeout(redraw, 40); }, 'Apagar da lista')));
      return fill(body, h('div', 'as-page',
        h('header', 'as-ph', h('div', null, h('h2', null, 'Conflitos'), h('p', 'muted', 'Uma cena de risco: os jogadores investem Sucessos nos objetivos enquanto os seus dados juntam símbolos para as ativações.')), btn('rt-btn primary', 'plus', 'Montar do zero', () => start(blank))),
        h('section', 'as-card', h('h3', null, 'Tamanho do desafio'), note('Cada d6 vale 1, d10 vale 2 e d12 vale 3. Some os dados do conflito até o valor da tabela.'),
          h('div', 'as-tw', h('table', 'as-t', h('thead', null, h('tr', null, ['Grupo', 'Valor dos dados', 'Com ameaças', 'Para 3 pessoas', 'Para 5 pessoas'].map((x) => h('th', null, x)))), h('tbody', null, A.NIVEL.map(([n, b, i, tb, ti]) => h('tr', null, [n, `${b} + ${i} por pessoa`, `${tb} + ${ti} por pessoa`, b + 3 * i, b + 5 * i].map((x) => h('td', null, x)))))))),
        saved.length ? [h('h3', 'as-sh', 'Guardados'), h('div', 'as-grid', saved.map((m) => cardOf(m, true)))] : null,
        h('h3', 'as-sh', 'Prontos para usar'), h('div', 'as-grid', T.D.conflitos.map((m) => cardOf(m)))));
    }
    const alive = cf.am.filter((a) => !a.off), out = cf.am.filter((a) => a.off);
    const mine = T.myChar();
    const goals = cf.ob.filter((g) => gm() || !g.hid);
    const lastRolls = h('section', 'as-card', h('h3', null, 'Rolagens desta cena'), rolls(cf));
    fill(body, h('div', 'as-page',
      h('header', 'as-ph as-cfh', h('div', null, h('small', 'as-kick', `Rodada ${cf.rd} · ${cf.np} pessoa${cf.np > 1 ? 's' : ''}`), h('h2', null, cf.n), cf.x && h('p', null, cf.x)),
        gm() && h('div', 'rt-row', btn('rt-btn primary', 'skip-forward', 'Próxima rodada', endRound), btn('rt-btn ghost', 'bookmark', 'Guardar', () => keep(cf), 'Guarda este conflito na sua lista, do começo'), btn('rt-btn ghost danger', 'x', 'Encerrar', () => finish()))),
      cf.cond.length ? h('div', 'as-conds', cf.cond.map((c) => h('div', null, h('b', null, c.n), h('span', null, c.x)))) : null,
      gm() && h('div', 'rt-row as-gmbar', h('label', 'rt-f inline', h('span', null, 'Pessoas'), T.stepper(cf.np, (v) => edit((c) => { c.np = A.clamp(v, 1, 20); }), 'O custo dos objetivos cresce por pessoa')),
        h('label', 'rt-f inline', h('span', null, 'Dificuldade'), h('select', { class: 'rt-sel', title: 'Dados d12 a mais que você rola e escolhe', onchange: (e) => edit((c) => { c.dj = +e.target.value; }) }, A.DIFJOGO.map(([n, v]) => h('option', { value: v, selected: v === cf.dj }, `${n}${v ? ` (+${v}d12)` : ''}`)))),
        btn('rt-btn ghost sm', 'pencil', 'Nome e condições', () => baseDialog(cf))),
      h('div', 'as-cols',
        h('div', 'as-col',
          h('section', 'as-card', h('h3', null, 'Objetivos'), h('div', 'as-goals', goals.map((g) => goal(cf, g))), !goals.length ? note('Nenhum objetivo à vista.') : null, gm() && btn('rt-btn ghost sm', 'plus', 'Objetivo', () => goalDialog(false))),
          h('section', 'as-card', h('h3', null, 'Ameaças'), alive.length || out.length ? h('div', 'as-goals', alive.map((a) => goal(cf, a, true)), out.map((a) => h('div', 'as-goal ok', h('div', 'as-goal-h', h('b', null, a.n), h('span', null, 'neutralizada')), gm() && btn('rt-chip', 'rotate-ccw', 'Voltar', () => edit((c) => { const x = c.am.find((q) => q.id === a.id); delete x.off; x.v = 0; }))))) : note('Nenhuma ameaça: o perigo é a própria cena.'), gm() && btn('rt-btn ghost sm', 'plus', 'Ameaça', () => goalDialog(true))),
          gm() ? lastRolls : null),
        gm() ? h('div', 'as-col', h('section', 'as-card', h('h3', null, 'Dados do conflito', h('small', null, 'só você vê')), engine(cf, '')), alive.map((a) => h('section', 'as-card', h('h3', null, a.n, h('small', null, 'ameaça')), a.x && h('p', null, a.x), engine(cf, a.id), btn('rt-btn ghost sm', 'plus', 'Pôr no mapa', () => hooks.placeNpc({ n: a.n, am: a.id })))))
          : h('div', 'as-col', mine ? h('section', 'as-card', h('h3', null, 'Sua ação'), hooks.builder(mine, T.infos().find((i) => i.char?.id === mine.id), () => T.renderTab())) : null, lastRolls))));
  };
  const rolls = (cf) => {
    const l = [...T.recs('rpgr'), ...S.local].filter((r) => r.d?.t === 'as' && r.d.cf === cf.id).sort((a, b) => b.ts - a.ts).slice(0, 8);
    return l.length ? h('div', 'as-rolls', l.map(hooks.logCard)) : note('Os testes feitos durante o conflito aparecem aqui, para escolher onde investir.');
  };
  const baseDialog = (cf) => {
    const n = { n: cf.n, x: cf.x, t: cf.cond.map((c) => `${c.n}: ${c.x}`).join('\n') };
    const m = T.modal('Nome e condições', h('div', 'rt-wiz',
      h('label', 'rt-f', h('span', null, 'Nome'), h('input', { class: 'rt-in', value: n.n, maxLength: 80, oninput: (e) => (n.n = e.target.value) })),
      h('label', 'rt-f', h('span', null, 'Cena'), h('textarea', { class: 'rt-in', rows: 3, maxLength: 600, oninput: (e) => (n.x = e.target.value) }, n.x)),
      h('label', 'rt-f', h('span', null, 'Condições, uma por linha'), h('textarea', { class: 'rt-in', rows: 5, placeholder: 'Escuridão: testes de Percepção perdem um Sucesso', oninput: (e) => (n.t = e.target.value) }, n.t)),
      btn('rt-btn primary', 'check', 'Salvar', () => { m.close(); edit((c) => { c.n = n.n.trim() || c.n; c.x = n.x; c.cond = n.t.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 10).map((l) => { const i = l.indexOf(':'); return i < 0 ? { n: l.slice(0, 60), x: '' } : { n: l.slice(0, i).slice(0, 60), x: l.slice(i + 1).trim().slice(0, 300) }; }); }); })));
  };

  // a faixa de cima da mesa
  hooks.renderInit = () => {
    const cf = cur();
    if (!cf) return [h('span', 'rt-init-t', ic('swords'), 'Fora de conflito'), gm() && btn('rt-btn primary', 'swords', 'Abrir um conflito', () => T.go('desafio'))].filter(Boolean);
    const goals = [...cf.ob.filter((g) => gm() || !g.hid), ...cf.am.filter((a) => !a.off)];
    return [h('span', 'rt-init-t on', ic('swords'), `Rodada ${cf.rd}`),
      h('div', 'as-strip', goals.map((g) => { const n = A.goalCost(g, cf.np); return h('span', { class: g.v >= n ? 'ok' : '', title: g.x || g.n }, h('b', null, g.n), h('i', { style: { '--p': `${Math.min(100, (100 * g.v) / n)}%` } }), `${g.v}/${n}`); })),
      h('div', 'rt-init-act', btn('rt-btn ghost', 'dices', 'Ver o conflito', () => T.go('desafio')), gm() && btn('rt-btn primary', 'skip-forward', 'Próxima rodada', endRound))];
  };
}
