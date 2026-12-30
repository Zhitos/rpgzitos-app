// Assimilação: a ficha (Instintos, aptidões, Saúde, Cabo de Guerra, mutações, equipamento) e a criação passo a passo.
import * as A from './rules.js';
import { sym } from './simbolos.js';

const clone = (o) => JSON.parse(JSON.stringify(o));

export function installFicha(T, hooks) {
  const { h, api, S, ic, btn, me, fill } = T;
  const gm = () => T.isGm();
  const note = hooks.note;
  const now = (c) => T.charById(c.id)?.d || c.d;
  const redo = () => setTimeout(() => S.tab === 'ficha' && T.renderTab(), 30);
  const field = (n, el) => h('label', 'rt-f', h('span', null, n), el);

  // ---- caracteristicas: lista com requisito e preço
  const carList = (d, { xp, take, drop, all = false }) => {
    const box = h('div', 'as-cars');
    for (const cost of [1, 2, 3, 4, 5]) {
      const l = T.D.carac.filter((q) => q.c === cost && (all || !d.car.some((x) => x.id === q.id) || drop));
      if (l.length) box.append(h('h4', null, `${cost} ponto${cost > 1 ? 's' : ''}`), h('div', 'as-cargrid', l.map((q) => {
        const has = d.car.some((x) => x.id === q.id), ok = A.reqOk(T.D, d, q.r);
        const why = has ? '' : !ok ? `Pede ${A.reqText(q.r)}` : xp < q.c ? 'Faltam pontos de experiência' : '';
        return h('button', { class: 'as-car' + (has ? ' on' : ''), disabled: !!why, 'aria-pressed': String(has), title: why, onclick: () => (has ? drop?.(q) : take(q)) }, h('b', null, q.n), q.r && h('small', ok ? '' : 'bad', A.reqText(q.r)), h('span', null, q.x));
      })));
    }
    return box;
  };

  // ------------------------------------------------------------ criação passo a passo
  const STEPS = ['Quem é', 'Instintos', 'Aptidões', 'Experiência', 'Equipamento'];
  hooks.wizard = () => {
    if (!T.mayNewChar()) return T.renderTab();
    const d = A.newChar('');
    let step = 0, pack = 0;
    const extra = new Set();
    let art = -1;
    const xpApt = {}; // níveis comprados com experiência
    const box = h('div', 'rt-wiz as-wiz');
    const m = T.modal('Novo personagem', box, { wide: true });
    const baseApt = () => Object.fromEntries(Object.entries(d.apt).map(([k, v]) => [k, v - (xpApt[k] || 0)]));
    const left = () => ({ inst: A.PTS.inst - Object.values(d.inst).reduce((s, v) => s + v - 1, 0), apt: A.PTS.apt - Object.values(baseApt()).reduce((s, v) => s + v, 0) });
    const err = () => [
      () => (d.name.trim() ? '' : 'Dê um nome'),
      () => (left().inst ? `Faltam ${left().inst} ponto(s) de Instinto` : ''),
      () => (left().apt ? `Faltam ${left().apt} ponto(s)` : ''),
      () => '', () => '',
    ][step]();
    const line = (a, v, set, max, sub) => h('div', 'as-line', h('div', null, h('b', null, a.n), h('small', null, a.x)), sub, T.stepper(v, (n) => set(n)), h('span', 'as-dots', Array.from({ length: max }, (_, i) => h('i', i < v ? 'on' : ''))));
    const pane = [
      () => [
        h('div', 'as-g2', field('Nome', h('input', { class: 'rt-in', value: d.name, maxLength: 60, oninput: (e) => (d.name = e.target.value) })), field('Idade', h('input', { class: 'rt-in', value: d.idade, maxLength: 12, oninput: (e) => (d.idade = e.target.value) }))),
        h('div', 'rt-f', h('span', null, 'Geração'), h('div', 'as-opts', A.GER.map(([id, n, x]) => h('button', { class: 'as-opt' + (d.ger === id ? ' on' : ''), 'aria-pressed': String(d.ger === id), onclick: () => { d.ger = id; draw(); } }, h('b', null, n), h('small', null, x))))),
        field('Ocupação: o que fazia ou faz', h('input', { class: 'rt-in', value: d.oc, maxLength: 80, placeholder: 'Ex.: Enfermeira de plantão', oninput: (e) => (d.oc = e.target.value) })),
        field('Evento marcante: o que mudou a sua vida', h('textarea', { class: 'rt-in', rows: 2, maxLength: 300, placeholder: 'Ex.: Atravessou a represa a nado na noite em que ela rompeu', oninput: (e) => (d.ev = e.target.value) }, d.ev)),
        h('div', 'as-g2', field('Primeiro Propósito pessoal', h('input', { class: 'rt-in', value: d.prop[0], maxLength: 200, placeholder: 'O que você quer', oninput: (e) => (d.prop[0] = e.target.value) })), field('Segundo Propósito pessoal', h('input', { class: 'rt-in', value: d.prop[1], maxLength: 200, placeholder: 'O que você não abandona', oninput: (e) => (d.prop[1] = e.target.value) }))),
        field('Propósito do grupo', h('input', { class: 'rt-in', value: d.prop[2], maxLength: 200, placeholder: 'Combinem juntos', oninput: (e) => (d.prop[2] = e.target.value) })),
      ],
      () => [h('p', null, 'Todos começam em 1. Distribua 3 pontos, até 3 em cada Instinto. Eles rolam d6 e só sobem de novo depois de uma mutação.'), hooks.left(left().inst),
        ...A.INST.map((a) => line(a, d.inst[a.id], (v) => { v = A.clamp(v, 1, 3); if (v - d.inst[a.id] <= left().inst) d.inst[a.id] = v; draw(); }, 3))],
      () => [h('p', null, 'Distribua 7 pontos entre Conhecimentos e Práticas, até 2 em cada. Eles rolam d10.'), hooks.left(left().apt),
        h('div', 'as-g2', [['Conhecimentos', A.CON], ['Práticas', A.PRA]].map(([n, l]) => h('div', null, h('h4', null, n), l.map((a) => line(a, d.apt[a.id], (v) => { v = A.clamp(v, 0, 2); if (v - d.apt[a.id] <= left().apt) d.apt[a.id] = v; draw(); }, 2)))))],
      () => [h('p', null, 'Gaste até 7 pontos de experiência em características ou para subir um Conhecimento ou uma Prática. O que sobrar fica guardado.'), hooks.left(d.xp, 'de experiência'),
        h('h4', null, 'Subir uma aptidão'), h('div', 'rt-chips', A.APT.map((a) => { const cost = A.costUp(d, a.id); return h('button', { class: 'rt-chip' + (xpApt[a.id] ? ' on' : ''), disabled: !xpApt[a.id] && d.xp < cost, title: xpApt[a.id] ? 'Desfazer' : `Vai de ${d.apt[a.id]} para ${d.apt[a.id] + 1}`, onclick: () => { if (xpApt[a.id]) { d.xp += 2 * d.apt[a.id]; d.apt[a.id]--; delete xpApt[a.id]; } else { d.xp -= cost; d.apt[a.id]++; xpApt[a.id] = 1; } prune(); draw(); } }, `${a.n} ${d.apt[a.id]}`, xpApt[a.id] ? null : h('small', null, `custa ${cost}`)); })),
        carList(d, { xp: d.xp, all: true, take: (q) => { d.car.push({ id: q.id }); d.xp -= q.c; draw(); }, drop: (q) => { d.car = d.car.filter((x) => x.id !== q.id); d.xp += q.c; draw(); } })],
      () => [h('p', null, 'Escolha um pacote e mais até três itens comuns, ou troque os três por um artefato assimilado.'),
        h('div', 'as-opts', T.D.pacotes.map((p, i) => h('button', { class: 'as-opt' + (pack === i ? ' on' : ''), 'aria-pressed': String(pack === i), onclick: () => { pack = i; draw(); } }, h('b', null, p.n), h('small', null, p.i.join(', '))))),
        h('div', 'as-g2', field(`Itens comuns (${extra.size} de 3)`, h('select', { class: 'rt-sel', disabled: art >= 0 || extra.size >= 3, onchange: (e) => { if (e.target.value) extra.add(e.target.value); draw(); } }, h('option', { value: '' }, 'Escolher um item…'), T.D.itens.filter((i) => i.e <= 2 && !extra.has(i.n)).map((i) => h('option', { value: i.n }, i.n)))),
          field('Ou um artefato', h('select', { class: 'rt-sel', onchange: (e) => { art = +e.target.value; if (art >= 0) extra.clear(); draw(); } }, h('option', { value: -1 }, 'Nenhum'), T.D.artefatos.map((a, i) => h('option', { value: i, selected: i === art }, a.n))))),
        extra.size ? h('div', 'rt-chips', [...extra].map((n) => btn('rt-chip on', 'x', n, () => { extra.delete(n); draw(); }, 'Tirar'))) : null,
        art >= 0 ? note(T.D.artefatos[art].t.map((t) => T.D.tracos.find((x) => x.id === t)).filter(Boolean).map((t) => `${t.n}: ${t.x}`).join(' ')) : null],
    ];
    // mudar pontos pode quebrar o requisito de uma característica já comprada: devolve os pontos dela
    const prune = () => { for (const x of [...d.car]) { const q = T.D.carac.find((y) => y.id === x.id); if (q && !A.reqOk(T.D, d, q.r)) { d.car = d.car.filter((y) => y.id !== x.id); d.xp += q.c; } } };
    const create = () => {
      const itens = [...T.D.pacotes[pack].i, ...extra].map((n) => { const i = T.D.itens.find((x) => x.n === n); return A.toItem(n, i?.e ?? 2, i?.t || []); });
      if (art >= 0) { const a = T.D.artefatos[art]; itens.push(A.toItem(a.n, a.e, a.t, 'Artefato assimilado')); }
      d.inv = itens;
      d.sp = A.hpMax(T.D, d);
      if (d.car.some((x) => x.id === 'estagio-avancado')) Object.assign(d, { ass: 2, dp: 8, ap: 2, pend: { st: 'teste' } }); // já começa mudando
      m.close();
      hooks.putNew(A.cleanChar(d));
    };
    const draw = () => {
      prune();
      const e = err();
      const foot = h('div', 'as-foot', step ? btn('rt-btn ghost', null, 'Voltar', () => { step--; draw(); box.scrollTop = 0; }) : h('span'),
        h('span', 'muted', step ? e : ''), step < 4 ? h('button', { class: 'rt-btn primary', onclick: () => { const x = err(); if (x) return api.toast(x); step++; draw(); m.el.querySelector('.rt-modal').scrollTop = 0; } }, 'Continuar', ic('chevron-right')) : btn('rt-btn primary', 'check', 'Criar a ficha', create));
      box.replaceChildren(h('ol', 'as-steps', STEPS.map((n, i) => h('li', { class: i === step ? 'on' : i < step ? 'done' : '', 'aria-current': i === step ? 'step' : null }, n))), ...pane[step]().flat().filter(Boolean), foot);
    };
    draw();
  };
  hooks.left = (n, w = '') => h('div', 'as-left' + (n ? '' : ' ok'), h('b', null, n), ` ponto${Math.abs(n) === 1 ? '' : 's'} ${w ? w + ' ' : ''}para usar`);
  hooks.putNew = (d) => {
    if (!T.mayNewChar()) return T.renderTab();
    d.on = !T.myChars().some((x) => x.d.on);
    d.player = gm() ? '' : me.name;
    const id = 'rpgc:' + A.rid(12);
    api.put({ k: 'rpgc', id, cp: S.cp, uid: me.id, d });
    S.cid = id;
    setTimeout(() => T.renderTab(), 30);
  };
  hooks.setOwner = (c, uid) => {
    if (!c || uid === c.uid) return;
    const on = !T.isGmUid(uid) && !T.chars().some((x) => x.uid === uid && x.id !== c.id && x.d.on);
    api.put({ k: 'rpgc', id: c.id, cp: S.cp, uid, d: A.cleanChar({ ...now(c), on, player: T.isGmUid(uid) ? '' : T.userName(uid) }) });
    for (const t of T.recs('rpgk')) if (t.cid === c.id) api.put({ ...t, uid });
    T.renderTab();
  };

  // ------------------------------------------------------------ Saúde e Cabo de Guerra (ficha e mesa)
  hooks.healthBox = (c, can, compact = false) => {
    const d = now(c), per = A.perLevel(T.D, d), l = A.hpLevel(T.D, d);
    const put = (v) => { const n = A.clamp(v, 0, A.hpMax(T.D, now(c))); T.putChar(c, { ...now(c), sp: n }); redo(); };
    const st = A.HP.find((x) => x[0] === l);
    return h('div', 'as-hp', h('div', 'as-hp-h', h('b', null, 'Saúde'), h('span', { class: 'lv' + l }, st[1])),
      h('div', 'as-hprows', [6, 5, 4, 3, 2, 1].map((n) => h('div', { class: 'as-hpr lv' + n + (n === l ? ' cur' : ''), title: `${A.HP.find((x) => x[0] === n)[1]}: ${A.HP.find((x) => x[0] === n)[2]}` }, compact ? null : h('small', null, A.HP.find((x) => x[0] === n)[1]), h('span', null, Array.from({ length: per }, (_, i) => { const at = (n - 1) * per + i + 1; return h('button', { class: d.sp >= at ? 'on' : '', disabled: !can, 'aria-label': `Saúde ${at}`, onclick: () => put(d.sp === at ? at - 1 : at) }); }))))),
      compact ? null : h('p', 'muted', st[2]),
      can && h('div', 'rt-row', T.stepper(d.sp, put, 'Pontos de Saúde'), h('small', 'muted', `de ${A.hpMax(T.D, d)}`)));
  };
  hooks.tugBox = (c, can) => {
    const d = now(c), det = A.detOf(d);
    const put = (p) => { T.putChar(c, { ...now(c), ...p }); redo(); };
    return h('div', 'as-tug', h('div', 'as-tug-h', h('span', 'det', 'Determinação ', h('b', null, det)), h('span', 'ass', h('b', null, d.ass), ' Assimilação')),
      h('div', { class: 'as-rope', role: 'img', 'aria-label': `Determinação ${det}, Assimilação ${d.ass}` }, Array.from({ length: 10 }, (_, i) => h('i', i < det ? 'det' : 'ass'))),
      h('div', 'as-tugp', h('span', 'det' + (d.pend ? ' lock' : ''), Array.from({ length: det }, (_, i) => h('button', { class: i < d.dp ? 'on' : '', disabled: !can || !!d.pend, 'aria-label': `Determinação ${i + 1}`, onclick: () => put({ dp: d.dp === i + 1 ? i : i + 1 }) }))), h('span', 'ass', Array.from({ length: d.ass }, (_, i) => h('button', { class: i < d.ap ? 'on' : '', disabled: !can, 'aria-label': `Assimilação ${i + 1}`, onclick: () => put({ ap: d.ap === i + 1 ? i : i + 1 }) })))),
      h('div', 'rt-row', d.pend ? h('span', 'rt-tag bad', 'Mutação em andamento') : !d.dp && !d.lost ? h('span', 'rt-tag bad', 'Suscetível') : null,
        can && !d.lost && !d.pend && btn('rt-chip', 'minus', 'Perder 1', () => hooks.loseDet(c, 1), 'Perder 1 de Determinação. Sem pontos, a Assimilação sobe um nível'),
        can && btn('rt-chip', 'sparkles', 'Clareza de Propósito', () => hooks.clareza(c), 'Quando seguir um Propósito custar caro')));
  };

  // ------------------------------------------------------------ equipamento
  const invBox = (c, can) => {
    const d = now(c), load = A.loadOf(d);
    const upd = (fn) => { const inv = clone(now(c).inv); fn(inv); T.putChar(c, { ...now(c), inv }); redo(); };
    const pic = (f) => { const n = h('img', { alt: '', loading: 'lazy', draggable: false }); api.fileUrl(f, c.uid).then((u) => u || api.fileUrl(f, api.gm())).then((u) => u && (n.src = u)); return n; };
    const row = (it, i) => h('div', 'as-item', it.img ? h('span', 'as-ipic', pic(it.img)) : null, h('button', { class: 'as-in', title: 'Abrir o item', onclick: () => itemDialog(c, i, can) }, h('b', null, it.n), h('small', null, [(it.tr || []).map((t) => T.D.tracos.find((x) => x.id === t)?.n).filter(Boolean).join(', '), it.pr ? `desgaste ${it.pr} de ${A.wearNeed(it)}` : ''].filter(Boolean).join(' · '))),
      h('span', { class: 'as-ql q' + it.ql, title: 'Qualidade' }, A.QUAL[it.ql]),
      can && btn('rt-ib', 'arrow-down', null, () => upd((l) => { l[i] = A.wear(l[i]); }), 'Desgastar: uma Pressão no item'),
      can && btn('rt-ib', it.on ? 'tent' : 'shirt', null, () => upd((l) => { if (l[i].on) delete l[i].on; else l[i].on = 1; }), it.on ? 'Guardar na mochila' : 'Levar no corpo'),
      can && btn('rt-ib', 'x', null, () => upd((l) => l.splice(i, 1)), 'Tirar'));
    const part = (on, n, used, max) => h('div', null, h('h4', null, n, h('span', used > max ? 'bad' : '', ` ${used} de ${max}`)), h('div', 'as-items', d.inv.map((it, i) => (!!it.on === on ? row(it, i) : null))), !d.inv.some((x) => !!x.on === on) ? note(on ? 'Nada à mão.' : 'Mochila vazia.') : null);
    return h('section', 'as-card', h('h3', null, 'Equipamento', can && T.arsenalBtn?.(c)), part(true, 'No corpo', load.corpo, load.corpoMax), part(false, 'Na mochila', load.mochila, load.mochilaMax),
      can && h('div', 'rt-row', h('select', { class: 'rt-sel grow', 'aria-label': 'Adicionar um item da lista', onchange: (e) => { const [k, n] = [e.target.value[0], e.target.value.slice(1)]; if (!n) return; const a = k === 'a' && T.D.artefatos.find((x) => x.n === n); const i = T.D.itens.find((x) => x.n === n); upd((l) => l.push(a ? A.toItem(a.n, a.e, a.t, 'Artefato assimilado') : A.toItem(n, i?.e ?? 2, i?.t || []))); } }, h('option', { value: '' }, 'Adicionar da lista…'), h('optgroup', { label: 'Itens' }, T.D.itens.map((i) => h('option', { value: 'i' + i.n }, `${i.n} (${A.ESC[i.e].toLowerCase()})`))), h('optgroup', { label: 'Artefatos assimilados' }, T.D.artefatos.map((a) => h('option', { value: 'a' + a.n }, a.n)))),
        btn('rt-btn ghost sm', 'plus', 'Outro', () => { upd((l) => l.push(A.toItem('Item novo'))); setTimeout(() => itemDialog(c, now(c).inv.length - 1, true), 60); })));
  };
  const itemDialog = (c, i, can) => {
    const it = clone(now(c).inv[i] || {});
    if (!it.n) return;
    const was = it.n;
    const save = (patch) => { Object.assign(it, patch); const inv = clone(now(c).inv); if (inv[i]?.n !== was && inv[i]?.n !== it.n) return m.close(); inv[i] = A.cleanItem(it); T.putChar(c, { ...now(c), inv }); draw(); redo(); };
    const box = h('div', 'rt-wiz');
    const draw = () => box.replaceChildren(...[
      field('Nome', h('input', { class: 'rt-in', value: it.n, maxLength: 60, disabled: !can, onchange: (e) => e.target.value.trim() && save({ n: e.target.value.trim() }) })),
      h('div', 'as-g2', field('Qualidade', h('select', { class: 'rt-sel', disabled: !can, onchange: (e) => save({ ql: +e.target.value, pr: 0 }) }, A.QUAL.map((q, k) => h('option', { value: k, selected: it.ql === k }, q)))), field('Escassez', h('select', { class: 'rt-sel', disabled: !can, onchange: (e) => save({ es: +e.target.value }) }, A.ESC.map((q, k) => h('option', { value: k, selected: it.es === k }, q))))),
      it.ql > 3 ? note(`Qualidade ${A.QUAL[it.ql].toLowerCase()}: um Sucesso a mais em ${it.ql - 3} teste${it.ql > 4 ? 's' : ''} por sessão.`) : null,
      h('div', 'rt-f', h('span', null, 'Traços'), h('div', 'rt-chips', T.D.tracos.map((t) => { const on = it.tr?.includes(t.id); return h('button', { class: 'rt-chip' + (on ? ' on' : ''), disabled: !can, title: t.x, 'aria-pressed': String(!!on), onclick: () => save({ tr: on ? it.tr.filter((x) => x !== t.id) : [...(it.tr || []), t.id] }) }, t.n); }))),
      it.tr?.length ? h('div', null, it.tr.map((id) => T.D.tracos.find((t) => t.id === id)).filter(Boolean).map((t) => note(`${t.n}: ${t.x}`))) : null,
      field('Descrição', h('textarea', { class: 'rt-in', rows: 3, maxLength: 300, disabled: !can, onchange: (e) => save({ x: e.target.value }) }, it.x || '')),
      can && h('div', 'rt-row', btn('rt-btn ghost sm', 'image', it.img ? 'Trocar a imagem' : 'Pôr uma imagem', () => T.pickImage((img) => save({ img }), 8)), it.img && btn('rt-btn ghost sm', 'x', 'Tirar a imagem', () => save({ img: '' })), gm() && it.img && btn('rt-btn ghost sm', 'tv', 'Mostrar na tela', () => T.telaShow({ k: 'item', t: it.n, x: it.x || '', f: it.img, own: c.uid }))),
    ].filter(Boolean));
    const m = T.modal('Item', box);
    draw();
  };

  hooks.itemDialog = itemDialog;

  // ------------------------------------------------------------ experiência
  const xpDialog = (c) => {
    const box = h('div', 'rt-wiz');
    T.modal('Usar experiência', box, { wide: true });
    const up = (id) => { const d = clone(now(c)), cost = A.costUp(d, id); if (d.xp < cost) return; d.xp -= cost; const was = A.hpMax(T.D, d); (id in d.inst ? d.inst : d.apt)[id]++; d.sp += A.hpMax(T.D, d) - was; T.putChar(c, d); draw(); redo(); };
    const draw = () => {
      const d = now(c);
      const row = (l, off) => h('div', 'rt-chips', l.map((a) => { const cur = (d.inst[a.id] ?? d.apt[a.id]), cost = A.costUp(d, a.id); return h('button', { class: 'rt-chip', disabled: d.xp < cost || cur >= 5 || off, title: `Vai de ${cur} para ${cur + 1}`, onclick: () => up(a.id) }, `${a.n} ${cur}`, h('small', null, `custa ${cost}`)); }));
      box.replaceChildren(hooks.left(d.xp, 'de experiência'), h('h4', null, 'Conhecimentos'), row(A.CON), h('h4', null, 'Práticas'), row(A.PRA), h('h4', null, 'Instintos'), note(d.mut.length ? 'Os Instintos sobem depois de uma mutação. Confirme com o Assimilador.' : 'Só depois da primeira mutação.'), row(A.INST, !d.mut.length),
        h('h4', null, 'Características'), carList(d, { xp: d.xp, take: (q) => { const n = clone(now(c)); if (n.xp < q.c) return; n.xp -= q.c; n.car.push({ id: q.id }); T.putChar(c, n); draw(); redo(); } }));
    };
    draw();
  };
  hooks.xpDialog = xpDialog;

  // ------------------------------------------------------------ ficha
  hooks.renderFicha = (body) => {
    const mine = T.myChars();
    const list = gm() ? T.chars() : mine;
    let c = T.charById(S.cid);
    if (!c || !(gm() || c.uid === me.id)) c = T.myChar() || list[0] || null;
    S.cid = c?.id || '';
    const can = !!c && T.canEditChar(c);
    const head = h('div', 'rt-fhead as-fhead', c && T.portrait(c, 'md'),
      list.length ? h('select', { class: 'rt-sel', 'aria-label': 'Escolher a ficha', onchange: (e) => { S.cid = e.target.value; T.renderTab(); } }, list.map((x) => h('option', { value: x.id, selected: x.id === S.cid }, `${x.d.name || 'Sem nome'}${gm() ? ` (${T.isGmUid(x.uid) ? 'NPC' : T.userName(x.uid)})` : ''}${x.d.on ? ' · em jogo' : ''}`))) : null,
      T.canNewChar() && btn('rt-btn primary', 'plus', 'Novo personagem', hooks.wizard),
      can && btn('rt-btn ghost' + (S.asEd ? ' on' : ''), S.asEd ? 'check' : 'pencil', S.asEd ? 'Terminar a edição' : 'Editar', () => { S.asEd = !S.asEd; T.renderTab(); }, 'Mudar os níveis e os textos sem gastar experiência'),
      gm() && c && h('label', 'op-owner', h('span', null, 'Joga com'), h('select', { class: 'rt-sel', onchange: (e) => hooks.setOwner(c, e.target.value) }, h('option', { value: me.id, selected: T.isGmUid(c.uid) }, 'Assimilador (NPC)'), api.users().filter((u) => !T.isGmUid(u.id)).map((u) => h('option', { value: u.id, selected: c.uid === u.id }, u.name)))),
      can && c.uid === me.id && btn('rt-btn ghost', 'image', 'Imagem', () => T.charImageDialog(c)),
      c && btn('rt-btn ghost', 'download', 'Exportar', () => T.exportChar(c)),
      T.canNewChar() && btn('rt-btn ghost', 'upload', 'Importar', () => T.importCharFile()),
      c && c.uid === me.id && !c.d.on && btn('rt-btn ghost', 'check', 'Jogar com este', () => { for (const o of mine) if (o.d.on && o.id !== c.id) T.putChar(o, { ...o.d, on: false }); T.putChar(c, { ...now(c), on: true }); T.renderTab(); }),
      can && btn('rt-btn ghost danger', 'trash-2', 'Apagar', async () => {
        if (!(await window.askConfirm(`Apagar a ficha de ${c.d.name || 'sem nome'}?\n\nNão dá para desfazer.`, { ok: 'Apagar', danger: true }))) return;
        for (const t of T.recs('rpgk')) if (t.cid === c.id) api.put({ k: 'rpgk', id: t.id, del: true });
        api.put({ k: 'rpgc', id: c.id, cp: S.cp, uid: c.uid, del: true });
        S.cid = '';
        T.renderTab();
      }));
    if (!c) return fill(body, h('div', 'as-page', h('div', 'as-empty', sym('A', 'big'), h('b', null, 'Você ainda não tem um personagem.'), ...(T.canNewChar() ? [h('span', null, 'São cinco passos: quem é, Instintos, aptidões, experiência e equipamento. O app faz as contas.'), h('div', 'rt-row', btn('rt-btn primary', 'plus', 'Criar personagem', hooks.wizard), btn('rt-btn ghost', 'upload', 'Importar uma ficha', () => T.importCharFile()))] : [T.noCharBox()]))));
    const d = c.d, ed = can && S.asEd;
    const inf = T.infos().find((i) => i.char?.id === c.id) || null;
    const save = (patch) => { T.putChar(c, { ...now(c), ...patch }); };
    const mods = A.statMods(T.D, d);
    const inp = (v, set, ph, max) => h('input', { class: 'rt-in', value: v, placeholder: ph, maxLength: max, onchange: (e) => set(e.target.value) });
    const cell = (a, inst) => {
      const v = A.levelOf(T.D, d, a.id), raw = inst ? d.inst[a.id] : d.apt[a.id], k = inst ? 'inst' : 'apt';
      if (ed) return h('div', 'as-ap ed' + (inst ? '' : ' t10'), h('span', null, a.n), T.stepper(raw, (n) => { save({ [k]: { ...now(c)[k], [a.id]: A.clamp(n, 0, 6) } }); redo(); }));
      return h('button', { class: 'as-ap' + (inst ? '' : ' t10') + (v ? '' : ' zero'), title: `${a.x}. Toque para montar um teste`, disabled: !can, onclick: () => hooks.askTest(c, inst ? { inst: a.id } : { apt: a.id }, inf) }, h('span', null, a.n), h('span', 'as-dots', Array.from({ length: Math.max(v, 3) }, (_, i) => h('i', i < v ? 'on' : ''))), h('b', null, v), mods[a.id] ? h('em', null, `${mods[a.id] > 0 ? '+' : '−'}${Math.abs(mods[a.id])} mutação`) : null);
    };
    const id = h('section', 'as-card as-id', ed
      ? [h('div', 'as-g2', field('Nome', inp(d.name, (v) => save({ name: v }), 'Nome', 60)), field('Idade', inp(d.idade, (v) => save({ idade: v }), '', 12))), field('Geração', h('select', { class: 'rt-sel', onchange: (e) => save({ ger: e.target.value }) }, A.GER.map(([g, n]) => h('option', { value: g, selected: d.ger === g }, n)))), field('Ocupação', inp(d.oc, (v) => save({ oc: v }), '', 80)), field('Evento marcante', inp(d.ev, (v) => save({ ev: v }), '', 300)), ['Primeiro Propósito', 'Segundo Propósito', 'Propósito do grupo'].map((n, i) => field(n, inp(d.prop[i], (v) => save({ prop: now(c).prop.map((x, j) => (j === i ? v : x)) }), '', 200)))]
      : [h('div', null, h('h2', null, d.name || 'Sem nome'), h('p', 'muted', [A.GER.find((g) => g[0] === d.ger)[1], d.idade && `${d.idade}${/^\d+$/.test(d.idade) ? ' anos' : ''}`].filter(Boolean).join(' · '))),
        h('dl', 'as-dl', h('div', null, h('dt', null, 'Ocupação', d.us.oc ? h('em', null, 'usada') : null), h('dd', null, d.oc || 'Não definida')), h('div', null, h('dt', null, 'Evento marcante', d.us.ev ? h('em', null, 'usado') : null), h('dd', null, d.ev || 'Não definido')), h('div', 'wide', h('dt', null, 'Propósitos'), h('dd', null, d.prop.some(Boolean) ? h('ul', null, d.prop.map((p, i) => (p ? h('li', null, p, i === 2 ? h('small', null, ' (do grupo)') : null) : null))) : 'Não definidos'))),
        d.us.oc || d.us.ev ? (can ? btn('rt-chip', 'rotate-ccw', 'Nova sessão', () => { save({ us: { oc: 0, ev: 0 } }); redo(); }, 'Libera a Ocupação e o Evento marcante de novo') : null) : null]);
    const ap = h('section', 'as-card', h('h3', null, 'Instintos', h('small', null, 'rolam d6')), h('div', 'as-aps', A.INST.map((a) => cell(a, true))),
      h('h3', null, 'Conhecimentos', h('small', null, 'rolam d10')), h('div', 'as-aps', A.CON.map((a) => cell(a))), h('h3', null, 'Práticas', h('small', null, 'rolam d10')), h('div', 'as-aps', A.PRA.map((a) => cell(a))));
    const rests = can && h('div', 'rt-row', [['dia', 'Repouso completo', 'Um dia: Determinação volta, Assimilação enche e a Saúde melhora se você está bem'], ['semana', 'Uma semana', 'Recupera Laceração e Ferimentos'], ['trat', 'Tratamento', 'Recupera Debilitação e Incapacitação com ajuda médica']].map(([k, n, x]) => btn('rt-chip', k === 'dia' ? 'moon' : k === 'semana' ? 'tent' : 'heart', n, () => { const o = now(c), r = A.rest(T.D, o, k); T.putChar(c, r); const g = [r.dp - o.dp && `${r.dp - o.dp} de Determinação`, r.sp - o.sp && `${r.sp - o.sp} de Saúde`].filter(Boolean); T.note(`${o.name || 'Alguém'}: ${n.toLowerCase()}. ${g.length ? 'Recuperou ' + g.join(' e ') + '.' : 'Nada mudou.'}`, 'sys'); redo(); }, x)));
    const vit = h('section', 'as-card', hooks.healthBox(c, can), h('hr'), hooks.tugBox(c, can), rests);
    const cars = h('section', 'as-card', h('h3', null, 'Características', h('small', null, `${d.xp} de experiência`)),
      d.car.length ? h('div', 'as-carl', d.car.map((x) => { const q = T.D.carac.find((y) => y.id === x.id); return q && h('div', null, h('b', null, q.n), h('p', null, q.x), ed && btn('rt-ib', 'x', null, () => { save({ car: now(c).car.filter((y) => y.id !== x.id) }); redo(); }, 'Tirar')); })) : note('Nenhuma característica.'),
      can && h('div', 'rt-row', btn('rt-btn ghost sm', 'arrow-up', 'Usar experiência', () => xpDialog(c)), ed && h('label', 'rt-f inline', h('span', null, 'Experiência'), T.stepper(d.xp, (v) => { save({ xp: A.clamp(v, 0, 999) }); redo(); })), ed && h('label', 'rt-f inline', h('span', null, 'Nível de Assimilação'), T.stepper(d.ass, (v) => { const ass = A.clamp(v, 1, 10); const o = now(c); save({ ass, dp: Math.min(o.dp, 10 - ass), ap: Math.min(o.ap, ass) }); redo(); }))));
    const slot = h('div', 'as-slot');
    S.asSlot = { el: slot, cid: c.id };
    fill(body, h('div', 'as-page as-ficha', head, hooks.pendBox(c), slot,
      h('div', 'as-cols', h('div', 'as-col', id, ap, cars), h('div', 'as-col', vit, h('section', 'as-card', h('h3', null, 'Mutações', h('small', null, d.mut.length || '')), hooks.mutList(c, ed), btn('rt-btn ghost sm', 'book', 'Ver as cartas', () => T.go('grimorio'))), invBox(c, can),
        h('section', 'as-card', h('h3', null, 'Anotações'), h('textarea', { class: 'rt-in', rows: 6, maxLength: 6000, disabled: !can, placeholder: 'Pessoas, lugares, dívidas, sequelas', onchange: (e) => save({ notes: e.target.value }) }, d.notes))))));
    hooks.refreshSlot();
  };
  // a última rolagem da ficha aberta aparece ali mesmo, sem precisar ir à mesa
  hooks.refreshSlot = () => {
    const s = S.asSlot;
    if (!s?.el.isConnected) return;
    const r = [...T.recs('rpgr'), ...S.local].filter((x) => x.d?.cid === s.cid && (x.d.t === 'as' || x.d.t === 'asx') && Date.now() - x.ts < 10 * 60e3).sort((a, b) => b.ts - a.ts)[0];
    s.el.replaceChildren(...(r ? [hooks.logCard(r)] : []));
  };
}
