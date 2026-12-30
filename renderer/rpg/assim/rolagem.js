// Assimilação: montar um teste, rolar, escolher os dados mantidos, gastar os símbolos e o cartão do registro.
import * as A from './rules.js';
import { sym, face, syms } from './simbolos.js';

const clone = (o) => JSON.parse(JSON.stringify(o));

export function installRolagem(T, hooks) {
  const { h, api, S, ic, btn, me } = T;
  const gm = () => T.isGm();
  const note = (s) => h('p', 'muted', s);
  const st0 = () => (S.asT ||= { inst: 'per', apt: '', instinto: false, inst2: '', det: false, pers: false, oc: false, ev: false, tog: {}, dif: 1, kx: 0 });
  const fresh = (c) => T.charById(c.id)?.d || c.d;
  const idsOf = (o) => [o.inst, o.instinto ? o.inst2 : o.apt].filter(Boolean);
  // efeitos deste teste, com o que está ligado (automáticos ligados; o jogador liga os outros e pode desligar qualquer um)
  const fxOf = (d, o) => A.effectsFor(T.D, d, idsOf(o)).map((e) => ({ ...e, on: o.tog[e.key] ?? e.auto }));
  const plan = (d, o) => A.buildTest(T.D, d, { ...o, fx: fxOf(d, o).filter((e) => e.on) });
  // zera o que vale para um teste só
  const after = (o) => Object.assign(o, { det: false, pers: false, oc: false, ev: false, instinto: false, kx: 0, tog: {} });

  hooks.askTest = (c, preset = {}, inf = null, req = null, inv = null) => { // janela com o teste pronto para rolar
    Object.assign(after(st0()), preset);
    const box = h('div', 'rt-wiz as-testbox');
    const m = T.modal(inv?.titulo || `Teste de ${c.d.name || 'personagem'}`, box);
    const draw = () => box.replaceChildren(hooks.builder(c, inf, draw, { req, inv, done: m.close, mods: !inv }));
    draw();
  };

  // o painel do teste: Instinto + Conhecimento ou Prática, ajudas e efeitos das mutações
  hooks.builder = (c, inf, redraw, { req = null, inv = null, done = null, mods = false } = {}) => {
    const d = fresh(c), o = st0();
    const p = plan(d, o);
    const set = (patch) => { Object.assign(o, patch); redraw(); };
    const lv = (id) => A.levelOf(T.D, d, id);
    const pickI = (cur, key) => h('div', 'as-picks', A.INST.map((a) => h('button', { class: 'as-pick' + (cur === a.id ? ' on' : ''), title: a.x, 'aria-pressed': String(cur === a.id), onclick: () => set({ [key]: a.id }) }, h('span', null, a.n), h('b', null, lv(a.id)))));
    const pickA = (list) => h('div', 'as-picks', list.map((a) => h('button', { class: 'as-pick t10' + (o.apt === a.id ? ' on' : '') + (lv(a.id) ? '' : ' zero'), title: a.x, 'aria-pressed': String(o.apt === a.id), onclick: () => set({ apt: o.apt === a.id ? '' : a.id }) }, h('span', null, a.n), h('b', null, lv(a.id)))));
    const chip = (k, label, tip, off) => h('button', { class: 'rt-chip' + (o[k] ? ' on' : ''), disabled: !!off && !o[k], title: off || tip, 'aria-pressed': String(!!o[k]), onclick: () => set({ [k]: !o[k] }) }, label);
    const box = h('div', 'as-builder',
      h('div', 'as-bl', h('label', null, 'Instinto'), pickI(o.inst, 'inst')),
      o.instinto
        ? h('div', 'as-bl', h('label', null, 'Segundo Instinto'), pickI(o.inst2, 'inst2'))
        : [h('div', 'as-bl', h('label', null, 'Conhecimento'), pickA(A.CON)), h('div', 'as-bl', h('label', null, 'Prática'), pickA(A.PRA))],
      h('div', 'as-bl', h('label', null, 'Manter mais dados'), h('div', 'rt-chips',
        chip('oc', 'Ocupação', d.oc ? `${d.oc}: uma vez por sessão` : 'Uma vez por sessão, se o teste combinar com o que você fazia', d.us.oc ? 'Já usada nesta sessão' : ''),
        chip('ev', 'Evento marcante', d.ev || 'Uma vez por sessão, se o teste lembrar o que marcou você', d.us.ev ? 'Já usado nesta sessão' : ''),
        chip('det', '1 Determinação', 'Mantém mais um dado, uma vez por rodada', A.canSpendDet(d) ? '' : 'Sem Determinação disponível'),
        h('button', { class: 'rt-chip as-inst' + (o.instinto ? ' on' : ''), 'aria-pressed': String(o.instinto), title: 'Outro Instinto entra no lugar do Conhecimento ou da Prática, todos os dados viram d12 e você mantém mais um. As Adaptações não anulam Pressão', onclick: () => set({ instinto: !o.instinto, inst2: o.inst2 || o.inst }) }, 'Agir por instinto'),
        A.hpPenalty(T.D, d) || A.hpLevel(T.D, d) === 2 ? chip('pers', 'Perseverar', 'Gasta 1 Determinação e ignora a penalidade da Saúde', A.canSpendDet(d) ? '' : 'Sem Determinação disponível') : null)));
    const fx = fxOf(d, o);
    if (fx.length) box.append(h('div', 'as-bl', h('label', null, 'Mutações e características'), h('div', 'rt-chips', fx.map((e) => h('button', { class: 'rt-chip as-fx' + (e.on ? ' on' : ''), title: e.x, 'aria-pressed': String(!!e.on), onclick: () => { o.tog[e.key] = !e.on; redraw(); } }, h('b', null, e.n), h('small', null, A.fxLabel(e.ef) + (e.cost ? ` · ${e.cost.n} ${e.cost.k === 'e' ? 'Assimilação' : 'Determinação'}` : '')))))));
    if ((mods || gm()) && !inv) box.append(h('div', 'as-bl', h('label', null, 'Dificuldade'), h('div', 'rt-row', h('div', 'rt-seg', A.DIF.map(([v, n]) => h('button', { class: o.dif === v ? 'on' : '', title: `Precisa de ${v} Sucesso${v > 1 ? 's' : ''}`, onclick: () => set({ dif: v }) }, n))),
      h('label', 'rt-f inline', h('span', null, 'Dados mantidos a mais'), T.stepper(o.kx, (v) => set({ kx: A.clamp(v, -3, 3) }))))));
    const cost = [p.cost.d && `${p.cost.d} Determinação`, p.cost.e && `${p.cost.e} Assimilação`].filter(Boolean).join(' e ');
    const why = !p.pool.length ? 'Sem nenhum dado: escolha outra combinação' : p.cost.d && !A.canSpendDet(d, p.cost.d) ? 'Falta Determinação' : p.cost.e > d.ap ? 'Falta Assimilação' : '';
    box.append(h('div', 'as-go',
      h('button', { class: 'rt-btn primary', disabled: !!why, title: why, onclick: () => { roll(c, inf, req, inv); done?.(); inv ? inv.depois?.() : toLog(); } }, ic('dices'), `Rolar ${A.poolText(p.pool)}`),
      h('span', 'muted', why || `mantém ${p.keep}${cost ? ` · gasta ${cost}` : ''}${p.pen ? ` · Saúde: −${p.pen} Sucesso${p.pen > 1 ? 's' : ''}` : ''}`)));
    return box;
  };

  // no celular a mesa é uma coluna só: depois de rolar, leva até o resultado
  const toLog = () => setTimeout(() => { if (matchMedia('(max-width: 640px)').matches) document.querySelector('.rt[data-sys="assim"] .rt-side')?.scrollIntoView({ block: 'end' }); }, 80);

  // inv: teste da aba Investigação { titulo, dif, extra } (extra diz de qual pista ou ponto ele é; não entra no conflito)
  function roll(c, inf, req, inv = null) {
    const d = fresh(c), o = st0();
    const fx = fxOf(d, o).filter((e) => e.on);
    const p = plan(d, o);
    if (!p.pool.length || (p.cost.d && !A.canSpendDet(d, p.cost.d)) || p.cost.e > d.ap) return;
    const dice = A.rollPool(p.pool);
    const kept = A.bestKeep(dice, p.keep);
    T.putChar(c, { ...d, dp: d.dp - p.cost.d, ap: d.ap - p.cost.e, us: { oc: d.us.oc || (o.oc ? 1 : 0), ev: d.us.ev || (o.ev ? 1 : 0) } });
    const first = fx.some((e) => e.ef === 'inst=E') ? 'Assimilação' : A.nameOf(o.inst);
    const rec = {
      t: 'as', who: d.name || me.name, cid: c.id, ...(inf?.id ? { tok: inf.id } : {}), label: o.instinto ? 'Agiu por instinto' : o.apt ? A.nameOf(o.apt) : 'Só Instinto', sub: [first, o.instinto ? A.nameOf(o.inst2) : o.apt && A.nameOf(o.apt)].filter(Boolean).join(' + '),
      dice, kept, n: p.keep, m: p.mods, cv: p.conv, sp: p.spasm, ins: o.instinto ? 1 : 0, use: {}, dif: inv?.dif || req?.df || o.dif, ...(inv ? { em: inv.titulo, ...inv.extra } : {}),
      ...(fx.length ? { fx: fx.map((e) => e.n).slice(0, 12) } : {}), ...(p.pen ? { pen: p.pen } : {}), ...(req ? { req: req.id, ...(req.hide ? { hd: 1 } : {}) } : {}),
      cost: [p.cost.d && `${p.cost.d} Determinação`, p.cost.e && `${p.cost.e} Assimilação`].filter(Boolean).join(' e '),
    };
    const cf = T.state().ascf;
    if (cf && !inv) rec.cf = cf.id;
    settle(rec);
    after(o);
    T.log(rec, S.secret);
    T.renderDock();
    if (S.tab === 'ficha') T.renderTab();
  }
  // o resultado depois das escolhas; total = Sucessos (é o que o pedido de teste do Mestre mostra)
  const resOf = (d) => A.finish(d.dice, d.kept, { mods: d.m, conv: d.cv, spasm: d.sp, instinto: !!d.ins }, d.use);
  function settle(d) {
    const r = resOf(d);
    d.total = r.A;
    if (d.cf || d.hd) delete d.ok; else d.ok = r.A >= d.dif;
    return d;
  }
  const put = (rec, d) => { // grava no cartão (o autor ou o Mestre)
    if (rec.secret) { const l = S.local.find((x) => x.id === rec.id) || rec; l.d = d; rec.d = d; T.renderLog?.(); hooks.refreshSlot(); } else api.put({ ...api.get(rec.id), d });
  };
  const mine = (rec) => rec.uid === me.id || gm();

  // ------------------------------------------------------------ cartão
  const resRow = (r) => h('div', 'as-res', ['A', 'B', 'C'].map((k) => h('span', { class: 'as-rs s' + k + (r[k] ? '' : ' zero') }, sym(k), h('b', null, r[k]), h('small', null, A.SYM[k][r[k] === 1 ? 0 : 1]))));
  hooks.resRow = resRow;
  hooks.logCard = (rec) => {
    const d = rec.d;
    if (d.t === 'asx') return hooks.diceCard(rec);
    if (d.t !== 'as') return null;
    const r = resOf(d);
    const can = mine(rec) && !d.done;
    const change = (patch) => put(rec, settle({ ...clone(d), ...patch }));
    const cf = d.cf && T.state().ascf?.id === d.cf ? T.state().ascf : null;
    const card = h('div', { class: 'as-card roll' + (d.ok === true ? ' ok' : d.ok === false ? ' bad' : '') + (rec.secret ? ' secret' : '') },
      h('div', 'as-ch', h('b', null, d.who), h('span', null, d.label), rec.secret && h('em', null, 'secreta')),
      h('div', 'muted as-sub', d.em && `${d.em} · `, d.sub, d.cost ? ` · gastou ${d.cost}` : ''),
      h('div', 'as-dice', d.dice.map((x, i) => h('button', { class: 'as-db' + (d.kept.includes(i) ? ' kept' : ''), disabled: !can, 'aria-pressed': String(d.kept.includes(i)), title: can ? `Manter este dado (no máximo ${d.n})` : '', onclick: () => {
        const k = d.kept.includes(i) ? (d.kept.length > 1 ? d.kept.filter((y) => y !== i) : d.kept) : [...d.kept.slice(d.kept.length >= d.n ? 1 : 0), i];
        change({ kept: k, use: {} });
      } }, face(x)))),
      can && d.dice.length > d.n ? h('div', 'muted as-sub', `Toque nos dados para escolher quais manter (${d.kept.length} de ${d.n}).`) : null,
      resRow(r));
    const notes = [d.fx?.length && 'Efeitos: ' + d.fx.join(', '), d.pen && `Saúde: −${d.pen} Sucesso${d.pen > 1 ? 's' : ''}`].filter(Boolean);
    if (notes.length) card.append(h('div', 'muted as-sub', notes.join(' · ')));
    // trocas que cada teste permite
    const base = A.finish(d.dice, d.kept, { mods: d.m, conv: d.cv, spasm: d.sp, instinto: !!d.ins }, {});
    if (can && !cf) {
      const row = [];
      if (d.cv && base.B) row.push(h('label', 'rt-f inline', h('span', null, 'Adaptação vira Sucesso'), T.stepper(r.ba, (v) => change({ use: { ...d.use, ba: A.clamp(v, 0, base.B) } }))));
      if (!d.ins && base.C && base.B) row.push(h('label', 'rt-f inline', h('span', null, 'Adaptação anula Pressão'), T.stepper(r.bc, (v) => change({ use: { ...d.use, bc: A.clamp(v, 0, base.B) } }))));
      if (row.length) card.append(h('div', 'rt-row as-use', row));
    }
    if (cf) card.append(invest(rec, d, r, base, cf, can, change));
    else {
      if (d.ok != null) card.append(h('div', 'rt-eff strong', d.ok ? 'Conseguiu.' : d.hdt ? 'Não conseguiu desta vez.' : `Não conseguiu: precisava de ${d.dif} Sucesso${d.dif > 1 ? 's' : ''}.`));
      if (r.C) card.append(h('div', 'rt-eff as-press', h('b', null, A.PRESS[Math.min(6, r.C)] + '. '), d.pc ? 'A Pressão já foi usada.' : 'O Assimilador escolhe o que ela cobra.',
        gm() && !d.pc ? h('div', 'rt-chips', [['Consequência', 'O Assimilador cobra a Pressão na história.'], ['Determinação', ''], ['Desgaste', 'O item usado se desgasta.']].map(([n, x]) => btn('rt-chip', null, n, () => {
          const c = T.charById(d.cid);
          if (n === 'Determinação' && c) { hooks.loseDet(c, 1); } else T.note(`${d.who}: ${x}`, 'sys');
          put(rec, { ...clone(d), pc: 1 });
        }, n === 'Determinação' ? 'Tira 1 de Determinação do personagem' : x))) : null));
    }
    if (d.req) card.append(h('div', 'muted as-sub', 'Pedido do Assimilador'));
    return card;
  };

  // em conflito, o jogador distribui os Sucessos nos objetivos e gasta as Adaptações
  function invest(rec, d, r, base, cf, can, change) {
    const al = d.al || [];
    const goals = [...cf.ob.filter((g) => gm() || !g.hid), ...cf.am.filter((a) => !a.off).map((a) => ({ ...a, n: `Neutralizar ${a.n}` }))].filter((g) => g.v < A.goalCost(g, cf.np) || al.some((a) => a.o === g.id));
    const box = h('div', 'as-inv');
    const nm = (id) => goals.find((g) => g.id === id)?.n || [...cf.ob, ...cf.am].find((g) => g.id === id)?.n || 'objetivo';
    if (d.done) {
      const parts = al.filter((a) => a.n).map((a) => (a.k === 'mv' ? `moveu ${a.n} de ${nm(a.o)} para ${nm(a.o2)}` : `${a.n} em ${nm(a.o)}`));
      box.append(h('div', 'rt-eff strong', parts.length ? `Investiu: ${parts.join(', ')}.` : 'Não investiu Sucessos.'));
      if (r.C && gm() && !d.pc) box.append(btn('rt-chip', 'plus', `Levar ${r.C} Pressã${r.C > 1 ? 'ões' : 'o'} ao conflito`, () => { hooks.addPool({ C: r.C }); put(rec, { ...clone(d), pc: 1 }); }, 'Soma aos símbolos que o conflito usa nas ativações'));
      else if (r.C) box.append(h('div', 'muted as-sub', d.pc ? 'A Pressão foi para o conflito.' : `${r.C} Pressã${r.C > 1 ? 'ões' : 'o'} para o Assimilador.`));
      return box;
    }
    if (!can) return box.append(h('div', 'muted as-sub', 'Escolhendo onde investir…')), box;
    const used = al.filter((a) => a.k === 'ob').reduce((s, a) => s + a.n, 0);
    const mv = al.find((a) => a.k === 'mv');
    const u = d.use || {};
    const freeB = r.B - (u.gv || 0) - (mv?.n || 0);
    const setAl = (o, n) => change({ al: [...al.filter((a) => !(a.k === 'ob' && a.o === o)), ...(n > 0 ? [{ k: 'ob', o, n }] : [])] });
    box.append(h('div', 'as-invh', `Sucessos para investir: ${r.A - used} de ${r.A}`),
      ...goals.map((g) => { const cur = al.find((a) => a.k === 'ob' && a.o === g.id)?.n || 0; return h('div', 'as-invg', h('span', null, h('b', null, g.n), h('small', null, `${g.v} de ${A.goalCost(g, cf.np)}`)), T.stepper(cur, (v) => setAl(g.id, A.clamp(v, 0, r.A - used + cur)))); }));
    if (base.B || u.hb || u.hc) {
      const line = (label, cur, max, set, tip) => h('label', { class: 'rt-f inline', title: tip }, h('span', null, label), T.stepper(cur, (v) => set(A.clamp(v, 0, max))));
      box.append(h('div', 'as-invh', `Adaptações livres: ${freeB}`), h('div', 'as-bs',
        d.cv ? line('virar Sucesso', r.ba, Math.min(d.cv, base.B), (v) => change({ use: { ...u, ba: v }, al: [] }), 'Uma mutação ou característica permite') : null,
        line('ajudar ou apoiar um aliado', u.gv || 0, (u.gv || 0) + Math.max(0, freeB), (v) => change({ use: { ...u, gv: v } }), 'O aliado soma no cartão dele: uma Adaptação dele vira Sucesso, ou uma Pressão dele é anulada'),
        h('div', 'as-mv', h('span', null, 'mover Sucesso'), ['o', 'o2'].map((k) => h('select', { class: 'rt-sel', 'aria-label': k === 'o' ? 'De qual objetivo' : 'Para qual objetivo', disabled: !mv && freeB < 1, onchange: (e) => { const q = { k: 'mv', n: 1, o: '', o2: '', ...mv, [k]: e.target.value }; change({ al: [...al.filter((a) => a.k !== 'mv'), ...(q.o || q.o2 ? [q] : [])] }); } }, h('option', { value: '' }, k === 'o' ? 'de…' : 'para…'), goals.map((g) => h('option', { value: g.id, selected: mv?.[k] === g.id }, g.n)))))));
    }
    box.append(h('div', 'rt-row', btn('rt-btn primary sm', 'check', 'Investir', () => {
      const nd = settle({ ...clone(d), done: 1, al: al.filter((a) => a.n > 0 && a.o && (a.k !== 'mv' || (a.o2 && a.o2 !== a.o))) });
      put(rec, nd);
      if (nd.use?.gv) T.note(`${d.who} usou ${nd.use.gv} Adaptaç${nd.use.gv > 1 ? 'ões' : 'ão'} para ajudar um aliado.`, 'sys');
      setTimeout(hooks.sweep, 60);
    }, 'Confirma onde foram os Sucessos. Depois não dá para trocar'),
      h('span', 'as-help', h('small', 'muted', 'Recebeu ajuda?'),
        base.B - (u.ba || 0) > 0 || u.hb ? btn('rt-chip' + (u.hb ? ' on' : ''), null, 'Adaptação vira Sucesso', () => change({ use: { ...u, hb: u.hb ? 0 : 1 }, m: { ...d.m, A: A.int(d.m.A) + (u.hb ? -1 : 1), B: A.int(d.m.B) + (u.hb ? 1 : -1) }, al: [] }), 'Um aliado gastou uma Adaptação para ajudar você') : null,
        base.C || u.hc ? btn('rt-chip' + (u.hc ? ' on' : ''), null, 'Anular uma Pressão', () => change({ use: { ...u, hc: u.hc ? 0 : 1 }, m: { ...d.m, C: A.int(d.m.C) + (u.hc ? 1 : -1) } }), 'Um aliado gastou uma Adaptação para apoiar você') : null)));
    return box;
  }

  // o Mestre soma ao conflito o que cada um investiu (uma vez por rolagem)
  hooks.sweep = () => {
    if (!gm() || T.viewAsPlayer?.()) return;
    let cf = T.state().ascf;
    if (!cf) return;
    let changed = false;
    const done = [];
    for (const r of [...T.recs('rpgr'), ...S.local]) {
      if (r.d?.t !== 'as' || r.d.cf !== cf.id || !r.d.done || cf.ap?.includes(r.id)) continue;
      const x = A.applyInvest(cf, r.id, r.d.al);
      cf = x.cf;
      done.push(...x.done);
      changed = true;
    }
    if (!changed) return;
    T.putState({ ascf: cf });
    for (const g of done) T.note(Array.isArray(g.ob) ? `${g.n} foi neutralizada!` : `Objetivo cumprido: ${g.n}.`, 'sys');
  };

  // ------------------------------------------------------------ dados soltos: dano, conflito, sorteios e o Teste de Assimilação
  hooks.rollLoose = (label, dice, extra = {}, secret = S.secret) => T.log({ t: 'asx', who: extra.who || (gm() ? 'Assimilador' : me.name), label, dice, ...extra }, secret);
  hooks.diceCard = (rec) => {
    const d = rec.d;
    const r = A.count(d.dice);
    const card = h('div', 'as-card roll' + (rec.secret ? ' secret' : ''), h('div', 'as-ch', h('b', null, d.who), h('span', null, d.label), rec.secret && h('em', null, 'secreta')),
      h('div', 'as-dice', d.dice.map((x) => h('span', 'as-db kept', face(x)))), d.k === 'dano' ? null : resRow(r));
    for (const n of d.notes || []) card.append(h('div', 'rt-eff', n));
    if (d.k === 'dano') {
      card.append(h('div', 'rt-eff strong', `Dano: ${d.final}`));
      const t = d.tgt && api.get(d.tgt);
      if (d.ap) card.append(h('div', 'rt-eff', `Aplicado em ${d.tgtName}.`));
      else if (t && T.canCtl(t) && d.final > 0) card.append(h('div', 'rt-row', btn('rt-btn primary sm', 'heart-crack', `Aplicar ${d.final} em ${d.tgtName}`, () => hooks.applyDamage(rec))));
    }
    return card;
  };
  hooks.damage = (d6, d10, d12, target) => {
    const dice = A.rollD(d6, d10, d12);
    if (!dice.length) return;
    const n = A.symbols(dice);
    hooks.rollLoose('Dano', dice, { k: 'dano', final: n, total: n, ...(target ? { tgt: target.id, tgtName: target.name } : {}) });
  };
  hooks.applyDamage = (rec) => {
    const inf = T.info(api.get(rec.d.tgt));
    if (!inf) return api.toast('Esse alvo não está mais no mapa');
    hooks.hurt(inf, rec.d.final);
    put(rec, { ...clone(rec.d), ap: 1 });
  };
  hooks.syms = (c) => syms(h, c);

  // ------------------------------------------------------------ pedido de teste do Mestre
  hooks.reqOptions = () => [['Conhecimentos', A.CON.map((a) => [a.id, a.n])], ['Práticas', A.PRA.map((a) => [a.id, a.n])], ['Instintos', A.INST.map((a) => [a.id, a.n])]];
  hooks.renderReq = (box, q, c) => {
    const isI = A.INST.some((a) => a.id === q.sk);
    box.replaceChildren(h('span', null, ic('crown'), h('b', null, 'O Assimilador pediu: '), `teste de ${A.nameOf(q.sk)}${q.df && !q.hide ? ` (${(A.DIF.find((x) => x[0] === q.df) || A.DIF[2])[1].toLowerCase()})` : ''}`),
      c ? btn('rt-btn primary', 'dices', 'Montar o teste', () => hooks.askTest(c, isI ? { inst: q.sk } : { apt: q.sk }, T.infos().find((i) => i.char?.id === c.id), q)) : h('span', 'muted', T.noCharMsg('Crie sua ficha para rolar.')));
  };
  Object.assign(hooks, { note, asT: st0 });
}
