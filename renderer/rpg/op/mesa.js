// Ordem Paranormal na mesa: o que um token é (PV, PE, SAN, Defesa), testes com d20, ataques contra a Defesa,
// rituais, iniciativa, condições e o painel de ações. A mesa genérica (mapa, névoa, cenas, diário) fica no table.js,
// que chama estas funções (T.sysx) quando a campanha usa este sistema.
import * as O from './rules.js';

export function installMesa(T) {
  const { h, api, S, ic, btn, me, add, fill } = T;
  const hooks = { id: 'op', surprise: 'surpreendido' };
  const gm = () => T.isGm();
  const whoOf = (inf) => (inf ? inf.name : T.myChar()?.d.name || me.name);
  const condById = (id) => (T.D?.condicoes || []).find((c) => c.id === id);

  // ------------------------------------------------------------ o que a mesa sabe de cada token
  hooks.info = (t, base) => {
    if (t.cid) {
      const c = T.charById(t.cid);
      if (!c) return { ...base, name: '(sem ficha)', color: '#666', conds: [], pv: 0, pvMax: 1, pm: 0, pmMax: 0, san: 0, sanMax: 0, npc: true, def: 10, rd: 0, at: {}, down: false, desl: 9 };
      const der = O.derive(c.d);
      return { ...base, side: t.side || 'a', name: c.d.name || T.userName(c.uid), color: api.user(c.uid)?.color || '#5b7bf0', conds: c.d.conds, pv: c.d.pv, pvMax: c.d.pvMax, pm: c.d.pm, pmMax: c.d.pmMax, san: c.d.san, sanMax: c.d.sanMax, npc: false, char: c, der, def: der.def, rd: der.rd, at: c.d.at, down: c.d.pv <= 0, desl: der.desl };
    }
    const n = t.npc || {};
    return { ...base, name: n.n || 'Ameaça', color: base.side === 'a' ? '#3c9d6b' : base.side === 'n' ? '#6b7280' : '#b8423f', conds: t.cond || [], pv: n.pv ?? 0, pvMax: n.pvMax || 1, pm: 0, pmMax: 0, san: 0, sanMax: 0, npc: true, def: n.df ?? 10, rd: n.rd || 0, at: n.at || {}, down: (n.pv ?? 0) <= 0, desl: n.ds || 9, mon: n };
  };
  hooks.condList = () => T.D?.condicoes || [];
  hooks.topBars = (c) => [
    ['pv', 'PV', c.d.pv, c.d.pvMax],
    ['pm', 'PE', c.d.pm, c.d.pmMax],
    ['san', 'SAN', c.d.san, c.d.sanMax],
  ];

  // PV, PE e SAN; as condições "morrendo", "machucado", "enlouquecendo" e "perturbado" seguem os números sozinhas
  hooks.setVital = (inf, key, val) => {
    if (inf.char) {
      const cur = T.charById(inf.char.id)?.d || inf.char.d;
      const d = { ...cur, [key]: O.clamp(val, 0, cur[key + 'Max']) };
      if (key === 'pv' || key === 'san') d.conds = O.autoConds(d.conds, d);
      T.putChar(inf.char, d);
    } else T.putTok(inf.tok, { npc: { ...inf.tok.npc, [key]: O.clamp(val, 0, inf.tok.npc[key + 'Max'] ?? 9999) } });
  };
  // dano de verdade: Mental vai para a Sanidade; o resto para os PV (já descontada a RD no cartão)
  hooks.afterDamage = (inf, dmg, type) => {
    const after = inf.pv - dmg;
    if (inf.char) {
      if (after <= 0) T.note(`${inf.name} está morrendo! (3 turnos: Medicina DT 20 estabiliza)`, 'sys');
      else if (dmg >= Math.ceil(inf.pvMax / 2)) T.note(`${inf.name} sofreu dano massivo (${dmg}): Fortitude DT ${O.dtMassivo(dmg)} ou cai a 0 PV.`, 'sys');
    } else if (after <= 0) T.note(`${inf.name} caiu!`, 'sys');
  };
  hooks.applyDamage = (entry) => {
    const inf = T.info(api.get(entry.d.tgt));
    if (!inf) return api.toast('Esse alvo não está mais no mapa');
    const mental = /mental/i.test(entry.d.dmg?.type || '');
    if (mental && inf.char) {
      hooks.setVital(inf, 'san', inf.san - entry.d.final);
      if (inf.san - entry.d.final <= 0) T.note(`${inf.name} está enlouquecendo! (3 turnos: Diplomacia DT 20 acalma)`, 'sys');
    } else {
      hooks.setVital(inf, 'pv', inf.pv - entry.d.final);
      hooks.afterDamage(inf, entry.d.final);
    }
    if (!entry.secret) api.put({ ...entry, d: { ...entry.d, ap: 1 } });
    else entry.d.ap = 1;
  };
  hooks.turnWarn = (inf) => {
    const w = [];
    if (inf.conds.includes('sangrando')) w.push('Sangrando: Fortitude DT 20 ou perde 1d6 PV');
    if (inf.conds.includes('emchamas')) w.push('Em chamas: 1d6 de dano de fogo');
    if (inf.conds.includes('morrendo')) w.push('Morrendo: conta mais um turno');
    if (inf.conds.includes('enlouquecendo')) w.push('Enlouquecendo: conta mais um turno');
    return w;
  };

  // ------------------------------------------------------------ teste d20
  // n d20 (o maior; atributo 0 ou menos: o pior de dois ou mais), mais bônus. Usa e zera os modificadores do painel.
  function roll20({ label, sub, n, parts = [], df, tok, kind = 'test', extra = {}, notes = [] }) {
    const mods = [];
    let dice = n + (extra.dice || 0);
    if (S.mod.dice) {
      dice += S.mod.dice;
      mods.push({ l: S.mod.dice > 0 ? 'Vantagem' : 'Desvantagem', d: S.mod.dice });
    }
    for (const m of extra.mods || []) mods.push(m);
    if (S.mod.flat) parts = [...parts, { l: 'Bônus', v: S.mod.flat }];
    const p = O.pool(dice);
    const total = p.keep + parts.reduce((a, x) => a + x.v, 0);
    const dif = df ?? (O.int(S.mod.df) || 0);
    const d = { t: kind, who: whoOf(tok), tok: tok?.id, label, sub: typeof sub === 'function' ? sub(p) : sub ?? `${Math.max(1, Math.abs(p.dice.length))}d20${p.worst ? ' (pior)' : ''}`, dice: p.dice, sides: 20, ki: p.idx, parts, total, mods, notes };
    if (dif) {
      d.df = dif;
      d.ok = total >= dif;
    }
    S.mod = { dice: 0, flat: 0, df: '' };
    return d;
  }
  hooks.roll20 = roll20;
  hooks.testAttr = (inf, attr) => {
    const a = O.AT_BY[attr];
    const d = roll20({ label: 'Teste de ' + a.n, n: inf?.at?.[attr] ?? 1, tok: inf });
    T.log(d, S.secret);
    T.renderDock();
  };
  hooks.testSkill = (c, id, inf, df) => {
    const sk = (c.der || O.derive(c.d)).sk[id];
    if (!sk) return;
    if (!sk.can && !gm()) return api.toast(`${sk.n} só pode ser usada por quem é treinado`);
    const attr = O.AT_BY[sk.at];
    const parts = [];
    if (sk.grau) parts.push({ l: O.GRAUS[sk.grau], v: O.grauBonus(sk.grau) });
    if (sk.pen) parts.push({ l: 'Carga', v: -sk.pen });
    const d = roll20({ label: sk.n, sub: (p) => `${attr.s} ${p.dice.length}d20${p.worst ? ' (pior)' : ''}`, n: sk.dice, parts, df, tok: inf, kind: id === 'iniciativa' ? 'init' : 'test' });
    T.log(d, S.secret && id !== 'iniciativa');
    T.renderDock();
    return d;
  };
  hooks.rollInit = (inf) => {
    if (inf.char) return hooks.testSkill(inf.char, 'iniciativa', inf);
    const [n, b] = inf.mon?.ini || [inf.at.a || 1, 0];
    T.log(roll20({ label: 'Iniciativa', n, parts: b ? [{ l: 'Bônus', v: b }] : [], tok: inf, kind: 'init' }));
  };
  hooks.npcInit = (inf) => {
    const [n, b] = inf.mon?.ini || [inf.at.a || 1, 0];
    return O.pool(n).keep + b;
  };
  // teste de uma ameaça: [dados, bônus]
  const npcTest = (inf, key, label) => {
    const [n, b] = inf.mon?.[key] || [1, 0];
    T.log(roll20({ label, n, parts: b ? [{ l: 'Bônus', v: b }] : [], tok: inf }), S.secret);
    T.renderDock();
  };

  // ------------------------------------------------------------ ataque
  // posição e condições: dados a mais ou a menos, Defesa do alvo e avisos
  function situation(att, tgt, all, w) {
    const s = { dice: 0, def: 0, notes: [], miss: 0 };
    const add = (k, v, note) => {
      s[k] += v;
      s.notes.push(note);
    };
    const adj = O.cellDist(att, tgt) <= 1;
    const melee = w.g === 'cc';
    const ac = att.conds || [];
    const tc = tgt.conds || [];
    if (ac.includes('caido')) add('dice', -2, 'Atacante caído: −2 dados');
    if (ac.includes('ofuscado')) add('dice', -1, 'Atacante ofuscado: −1 dado');
    if (ac.includes('cego')) add('miss', 50, 'Atacante cego: 50% de chance de errar');
    if (ac.includes('apavorado') || ac.includes('abalado')) s.notes.push('Medo: −1 dado em testes (veja a condição)');
    if (tc.includes('caido')) (melee ? add('def', -5, 'Alvo caído: Defesa −5 contra corpo a corpo') : add('def', 5, 'Alvo caído: Defesa +5 contra distância'));
    if (tc.includes('cego')) add('def', -5, 'Alvo cego: Defesa −5');
    if (tc.includes('desprevenido') || tc.includes('surpreendido')) add('def', -5, 'Alvo desprevenido: Defesa −5');
    if (tc.includes('indefeso') || tc.includes('inconsciente')) s.notes.push('Alvo indefeso: acerto é certo; golpe de misericórdia mata');
    if (!melee && adj) add('dice', -1, 'Ataque à distância contra alvo adjacente: −1 dado');
    if (melee && adj) {
      const fl = O.flankers(att, tgt, all);
      if (fl.length) add('dice', 1, `Flanqueando com ${fl[0].name || 'aliado'}: +1 dado`);
    }
    const o = S.opx || {};
    if (o.cob) add('def', 5, 'Alvo em cobertura: Defesa +5');
    if (o.cam) add('miss', o.cam, `Alvo com camuflagem: ${o.cam}% de chance de errar`);
    if (!adj && melee) s.notes.push(`Alvo a ${O.metersBetween(att, tgt).toLocaleString('pt-BR')} m: corpo a corpo só alcança quem está adjacente`);
    return s;
  }
  hooks.attack = (att, w, tgt) => {
    const all = T.infos();
    const o = S.opx || (S.opx = {});
    const parts = [];
    const notes = [];
    let atkDice, sub, mg, mult, dmgText, dmgFlat = 0, dd = 0, xd = '', type, label = w.n, bonus;
    if (att.char) {
      if (w.skill && !att.der.sk[w.skill].can) return api.toast('Sem treino nessa perícia');
      atkDice = w.dice;
      bonus = w.atk;
      const s = att.der.sk[w.skill];
      if (s.grau) parts.push({ l: O.GRAUS[s.grau], v: O.grauBonus(s.grau) });
      if (s.pen) parts.push({ l: 'Carga', v: -s.pen });
      if (w.atk - s.bonus) parts.push({ l: 'Arma', v: w.atk - s.bonus });
      mg = w.mg;
      mult = w.mult;
      dmgText = w.dmgText;
      dmgFlat = w.dmgFlat;
      dd = w.dd;
      xd = w.xd;
      type = w.type;
      notes.push(...w.notes);
      const pre = O.SK_BY[w.skill].n; sub = (p) => `${pre} · ${p.dice.length}d20${p.worst ? ' (pior)' : ''}`;
    } else {
      atkDice = w.a?.[0] || 1;
      bonus = w.a?.[1] || 0;
      if (bonus) parts.push({ l: 'Bônus', v: bonus });
      mg = w.cm || 20;
      mult = w.m || 2;
      dmgText = w.d;
      type = w.tp;
      const pre = w.t === 'dist' ? 'Distância' : 'Corpo a corpo'; sub = (p) => `${pre} · ${p.dice.length}d20${p.worst ? ' (pior)' : ''}`;
    }
    // membrana Arruinada: as criaturas de dentro dela ficam mais fortes
    const mem = !att.char ? T.mistFx?.(att, 'cri') : null;
    if (mem?.buff) {
      parts.push({ l: 'Membrana', v: 10 });
      dd += 2;
      notes.push('Membrana Arruinada: +10 no ataque e +2 dados de dano');
    }
    const sit = tgt ? situation(att, tgt, all, { g: att.char ? w.g : w.t === 'dist' ? 'disp' : 'cc' }) : { dice: 0, def: 0, notes: [], miss: 0 };
    notes.push(...sit.notes);
    // gastos de PE e bônus escolhidos no painel (Ataque Especial e afins)
    const pmNow = att.char ? (T.charById(att.char.id)?.d.pm ?? att.pm ?? 0) : 0;
    const peSpend = O.clamp(O.int(o.pe), 0, att.char ? pmNow : 99);
    if (att.char && peSpend) {
      const gain = 5 * Math.max(0, peSpend - 1);
      if (o.to === 'dmg') dmgFlat += gain;
      else parts.push({ l: 'PE', v: gain });
      notes.push(`Gastou ${peSpend} PE (+${gain} no ${o.to === 'dmg' ? 'dano' : 'ataque'})`);
    }
    if (O.int(o.dmgBonus)) dmgFlat += O.int(o.dmgBonus);
    const d = roll20({ label, sub, n: atkDice, parts, tok: att, kind: 'atk', extra: { dice: sit.dice }, notes });
    if (att.char && peSpend) {
      T.putChar(att.char, { ...T.charById(att.char.id).d, pm: Math.max(0, pmNow - peSpend) });
      d.cost = peSpend;
    }
    d.keep = d.dice[d.ki];
    const hitRoll = O.resolveAttack({ keep: d.keep }, d.total, (tgt?.def ?? 0) + sit.def, mg);
    d.crit = tgt ? (hitRoll.crit ? 'crit' : '') : d.keep >= mg ? 'crit' : '';
    if (tgt) {
      d.tgt = tgt.id;
      d.tgtName = tgt.name;
      d.df = tgt.def + sit.def;
      let hit = hitRoll.hit;
      if (hit && sit.miss) {
        const r = O.die(100);
        notes.push(`Chance de errar ${sit.miss}%: rolou ${r}${r <= sit.miss ? ' (errou)' : ' (passou)'}`);
        if (r <= sit.miss) hit = false;
      }
      d.out = hit ? 'hit' : 'miss';
      if (hit) {
        const mm = d.crit === 'crit' ? mult : 1;
        const r = O.rollDamage(dmgText, { mult: mm, flat: dmgFlat, extra: xd, plusDice: dd });
        const rd = O.PHYS.includes(cap(type)) || /balíst|corte|impacto|perfura/i.test(type) ? tgt.rd || 0 : 0;
        d.dmg = { rolls: [{ r: [...r.rolls, ...r.extra] }], raw: r.total, mult: mm, type: type || '', text: r.text };
        d.final = Math.max(0, r.total - rd);
        if (rd) d.rd = rd;
        // dano acima da metade dos PV do alvo de uma vez: aviso do dano massivo
        if (d.final >= Math.ceil(tgt.pvMax / 2) && tgt.char) d.eff = `Dano massivo: ${tgt.name} faz Fortitude DT ${O.dtMassivo(d.final)} ou cai a 0 PV`;
      }
      d.df = undefined;
      delete d.ok;
    } else if (d.crit) d.eff = 'Dado na margem de ameaça (acerta, se passar da Defesa)';
    S.opx = {};
    markUsed(att.id);
    T.log(d, S.secret);
    T.renderDock();
  };
  const cap = (s) => String(s || '').replace(/^./, (x) => x.toUpperCase());
  const markUsed = (id) => T.markUsed?.(id, 'std');

  // conjurar ritual: hooks.cast e hooks.castDialog ficam em rolls.js

  // ------------------------------------------------------------ pedido de teste do Mestre
  hooks.renderReq = (el, q, c) => {
    const sk = O.SK_BY[q.sk];
    const name = sk ? sk.n : O.AT_BY[q.sk]?.n || 'Teste';
    fill(el, 
      h('span', null, ic('crown'), h('b', null, 'O Mestre pediu: '), q.opp ? `teste de ${name} contra ${q.opp.n} (${q.opp.k})${q.df && !q.hide ? `: precisa de ${q.opp.atk === 'npc' ? q.df + 1 : q.df}` : ''}` : `teste de ${name}${q.df && !q.hide ? ` (DT ${q.df})` : ''}`),
      btn('rt-btn primary', 'dices', 'Rolar', () => {
        const inf = T.infos().find((i) => i.char?.id === c?.id);
        let d;
        if (sk && c) {
          const s = O.derive(c.d).sk[sk.id];
          const parts = [];
          if (s.bonus) parts.push({ l: 'Perícia', v: s.bonus });
          d = roll20({ label: sk.n, n: s.dice, parts, df: q.df || undefined, tok: inf });
        } else d = roll20({ label: 'Teste de ' + name, n: c?.d.at[q.sk] ?? 1, df: q.df || undefined, tok: inf });
        d.req = q.id;
        // teste oposto: não existe empate em Ordem Paranormal, quem age (ataca) vence o empate
        if (q.opp) {
          const agentsAct = q.opp.atk !== 'npc';
          d.ok = agentsAct ? d.total >= q.df : d.total > q.df;
          if (d.total === q.df) d.eff = agentsAct ? `Empatou com ${q.opp.n}: quem age vence, passou` : `Empatou com ${q.opp.n}: ${q.opp.n} age e vence o empate`;
          d.notes = [...(d.notes || []), `Teste oposto contra ${q.opp.n} (${q.opp.k}) · ${agentsAct ? 'os agentes agem' : q.opp.n + ' age'}`];
        }
        if (q.hide) {
          delete d.df;
          delete d.ok;
        }
        T.log(d);
      }),
    );
  };

  // ------------------------------------------------------------ painel de ações (embaixo do mapa)
  const specialMax = (d) => (d.nex >= 85 ? 5 : d.nex >= 55 ? 4 : d.nex >= 25 ? 3 : 2);
  hooks.renderDock = (dock) => {
    const infos = T.infos();
    const actor = infos.find((i) => i.id === S.actor);
    const target = infos.find((i) => i.id === S.target);
    const isGm = gm();
    const c = actor?.char || (!actor && T.myChar()) || null;
    const col1 = h('div', 'rt-dk actor');
    const col2 = h('div', 'rt-dk acts op-dk2');
    const col3 = h('div', 'rt-dk mods');
    const redraw = () => T.renderDock();
    const combat = T.combat();
    if (!actor && !c) add(col1, h('div', 'rt-empty', isGm ? 'Clique num token para agir com ele.' : 'Crie o seu agente na aba Ficha e peça para o Mestre colocar você no mapa.'), !isGm && btn('rt-btn primary', 'scroll', 'Abrir a ficha', () => T.go('ficha')));
    else {
      const name = actor?.name || c.d.name || 'Sem nome';
      const can = actor ? T.canCtl(actor.tok) : true;
      const st = actor || { pv: c.d.pv, pvMax: c.d.pvMax, pm: c.d.pm, pmMax: c.d.pmMax, san: c.d.san, sanMax: c.d.sanMax, conds: c.d.conds, char: c };
      const cd = c?.d;
      const der0 = actor ? null : cd ? O.derive(cd) : null;
      const defN = actor ? actor.def : der0?.def;
      const rdN = actor ? actor.rd : der0?.rd;
      const sub = cd ? (cd.cls === 'Sobrevivente' ? `Sobrevivente · estágio ${cd.est}` : `${cd.cls} · NEX ${cd.nex}%`) : actor?.mon ? `VD ${actor.mon.vd ?? '—'}` : '';
      col1.classList.add('op-dk1');
      col1.append(h('div', 'op-dk-id',
        h('div', 'op-dk-name', h('b', null, name), sub ? h('small', null, sub) : null),
        defN != null ? h('div', { class: 'op-dk-def', title: `Defesa ${defN}${rdN ? ' · RD ' + rdN : ''}` }, h('small', null, 'DEF'), h('b', null, defN)) : null,
        rdN ? h('div', { class: 'op-dk-def rd', title: `Redução de dano ${rdN}` }, h('small', null, 'RD'), h('b', null, rdN)) : null));
      const Uu = hooks.U;
      if (can) {
        const vit = h('div', 'op-dk-vit');
        vit.append(Uu.vitalMini('pv', st.pv, st.pvMax, (v) => hooks.setVital(actor || { char: c }, 'pv', v), { edit: true }));
        if (st.pmMax) vit.append(Uu.vitalMini('pm', st.pm, st.pmMax, (v) => hooks.setVital(actor || { char: c }, 'pm', v), { edit: true }));
        if (st.sanMax) vit.append(Uu.vitalMini('san', st.san, st.sanMax, (v) => hooks.setVital(actor || { char: c }, 'san', v), { edit: true }));
        col1.append(vit);
        if (!actor && c) col1.append(btn('rt-btn primary sm', 'plus', 'Pôr meu agente no mapa', () => T.placeChar(c)));
      } else col1.append(h('div', 'muted', 'Você não controla este token.'));
      const names = st.conds.map((id) => condById(id)?.n || id);
      const cbtn = h('button', { class: 'rt-chip', onclick: () => { const open = col1.querySelector('.rt-pop'); open ? open.remove() : col1.append(T.condPicker(actor || { char: c, conds: c.d.conds })); } }, ic('flame'), names.length ? names.join(', ') : 'Condições');
      if (can) col1.append(cbtn);
      if (combat.on && actor && T.curTok() === actor.id) {
        const u = S.turnUsed.tok === actor.id ? S.turnUsed : { std: false, mov: false, moved: 0 };
        col1.append(h('div', 'rt-turn', h('span', 'rt-tag ok', 'Seu turno'), h('span', 'rt-ae' + (u.std ? ' used' : ''), 'Padrão'), h('span', 'rt-ae' + (u.mov ? ' used' : ''), `Movimento${u.moved ? ' ' + u.moved + ' m' : ''} / ${actor.desl} m`)));
      }
      if (isGm && actor && !actor.char) {
        col1.append(h('div', 'rt-row',
          btn('rt-chip', actor.hid ? 'eye-off' : 'eye', actor.hid ? 'Escondido' : 'Visível', () => T.putTok(actor.tok, { hid: !actor.hid }), 'Jogadores só veem tokens visíveis'),
          h('select', { class: 'rt-sel', title: 'De que lado luta (conta para o flanco)', onchange: (e) => T.putTok(actor.tok, { side: e.target.value }) }, [['e', 'Inimigo'], ['a', 'Aliado'], ['n', 'Neutro']].map(([v, l]) => h('option', { value: v, selected: actor.side === v }, l))),
          h('select', { class: 'rt-sel', title: 'Tamanho no mapa', onchange: (e) => T.putTok(actor.tok, { sz: O.int(e.target.value, 1) }) }, [1, 2, 3, 4].map((v) => h('option', { value: v, selected: actor.sz === v }, v + 'x' + v))),
          btn('rt-chip', 'image', 'Sprite', () => T.pickImage((id) => T.putTok(api.get(actor.id), { img: id })), 'Trocar o desenho deste token por uma imagem sua'),
          btn('rt-chip danger', 'x', 'Tirar', () => api.put({ k: 'rpgk', id: actor.id, del: true })),
        ));
      } else if (actor && actor.char && can) col1.append(h('div', 'rt-row', btn('rt-chip danger', 'x', 'Tirar do mapa', () => T.unplaceTok(actor.tok), 'Tira o agente do mapa; dá para pôr de novo')));
    }

    // ações
    const src = actor || (c && { char: c, at: c.d.at, der: O.derive(c.d), id: '', name: c.d.name, conds: c.d.conds, x: 0, y: 0, npc: false });
    if (src) {
      const can = actor ? T.canCtl(actor.tok) : true;
      if (can) {
        const atkRow = h('div', 'rt-acts-row');
        const weapons = src.char ? O.weaponsOf(src.char.d, src.der) : (src.mon?.atk || []).map((a) => ({ ...a, npcAtk: true }));
        for (const w of weapons) {
          const dmg = src.char ? `${w.dmgText}${w.dmgFlat ? (w.dmgFlat > 0 ? '+' : '') + w.dmgFlat : ''}` : w.d;
          const hint = src.char ? `${O.SK_BY[w.skill].n}: ${Math.max(1, w.dice)}d20 ${w.atk >= 0 ? '+' : ''}${w.atk} · margem ${w.mg}${w.mg < 20 ? '–20' : ''} x${w.mult}` : `${w.a?.[0] || 1}d20 +${w.a?.[1] || 0} · margem ${w.cm || 20} x${w.m || 2}`;
          atkRow.append(h('button', { class: 'rt-act atk', title: (target ? `Atacar ${target.name}\n` : 'Sem alvo: só rola o ataque\n') + hint, onclick: () => hooks.attack(src, w, target) }, ic('swords'), h('span', null, h('b', null, w.n), h('small', null, `${dmg}${w.type || w.tp ? ' ' + (w.type || w.tp) : ''}`))));
        }
        if (!weapons.length) atkRow.append(h('span', 'muted', 'Sem ataques.'));
        col2.append(h('div', 'rt-dk-h', h('b', null, 'Atacar'), target ? h('span', 'rt-tgt', ic('target'), target.name, isGm || !target.npc ? ` · Defesa ${target.def}` : '') : h('span', 'muted', isGm ? 'botão direito num token para mirar' : 'clique num inimigo para mirar')), atkRow);
        const attrs = h('div', 'op-attrs');
        const tests = h('div', 'op-pick');
        for (const a of O.AT) attrs.append(h('button', { class: 'rt-act attr', style: { '--c': a.c }, title: `Teste de ${a.n}: ${Math.max(1, src.at?.[a.id] ?? 1)}d20`, onclick: () => hooks.testAttr(src, a.id) }, h('b', null, a.s), h('small', null, src.at?.[a.id] ?? '—')));
        if (src.char) {
          const der = src.der;
          const sel = h('select', { class: 'rt-sel', 'aria-label': 'Teste de perícia' }, h('option', { value: '' }, 'Perícia…'), O.SK.map(([id, n]) => { const s = der.sk[id]; return h('option', { value: id, disabled: !s.can && !isGm }, `${n} ${s.bonus >= 0 ? '+' : ''}${s.bonus} (${s.dice}d20)${s.can ? '' : ' · só treinados'}`); }));
          sel.onchange = () => {
            if (sel.value) hooks.testSkill(src.char, sel.value, actor);
            sel.value = '';
          };
          tests.append(sel);
          const rits = (src.char.d.rit || []).map((n) => (T.D.rituais || []).find((r) => r.n === n)).filter(Boolean);
          if (rits.length) {
            const rsel = h('select', { class: 'rt-sel', 'aria-label': 'Conjurar ritual', title: 'Conjurar um ritual: gasta PE' }, h('option', { value: '' }, 'Ritual…'), rits.map((r, i) => h('option', { value: i }, `${r.n} (${r.ci}º · ${O.ritualCost(r)} PE)`)), rits.some((r) => r.dis) && h('optgroup', { label: 'Discente' }, rits.filter((r) => r.dis).map((r) => h('option', { value: 'd' + rits.indexOf(r) }, `${r.n} — discente (${O.ritualCost(r, 'dis')} PE)`))), rits.some((r) => r.ver) && h('optgroup', { label: 'Verdadeiro' }, rits.filter((r) => r.ver).map((r) => h('option', { value: 'v' + rits.indexOf(r) }, `${r.n} — verdadeiro (${O.ritualCost(r, 'ver')} PE)`))));
            rsel.onchange = () => {
              const v = rsel.value;
              rsel.value = '';
              if (v === '') return;
              const form = v[0] === 'd' ? 'dis' : v[0] === 'v' ? 'ver' : '';
              hooks.castDialog(src.char, actor, rits[+(form ? v.slice(1) : v)], form);
            };
            tests.append(rsel);
          }
        } else {
          for (const [k, l] of [['perc', 'Percepção'], ['fort', 'Fortitude'], ['ref', 'Reflexos'], ['von', 'Vontade']]) tests.append(btn('rt-chip', 'dices', l, () => npcTest(src, k, l), `${src.mon?.[k]?.[0] || 1}d20 +${src.mon?.[k]?.[1] || 0}`));
        }
        col2.append(h('div', 'rt-dk-h', h('b', null, 'Testes')), attrs, tests);
        if (src.char) {
          const der = src.der;
          const re = h('div', 'rt-acts-row op-react');
          const ref = der.sk.reflexos, fort = der.sk.fortitude;
          re.append(
            btn('rt-chip', 'shield', `Esquiva (+${ref.bonus} Defesa)`, () => reaction(src, actor, 'reflexos', 'Esquiva', (d) => `Esquiva: soma ${d.total - d.dice[d.ki]} à Defesa contra um ataque (reação)`), ref.can ? 'Reação: Reflexos treinada. Soma o bônus de Reflexos à Defesa contra um ataque.' : 'Precisa de Reflexos treinada'),
            btn('rt-chip', 'shield', `Bloqueio (RD ${fort.bonus})`, () => reaction(src, actor, 'fortitude', 'Bloqueio', (d) => `Bloqueio: reduz em ${d.total - d.dice[d.ki]} o dano de um ataque corpo a corpo (reação)`), fort.can ? 'Reação: Fortitude treinada. RD igual ao bônus de Fortitude contra um ataque corpo a corpo.' : 'Precisa de Fortitude treinada'),
          );
          col2.append(re);
        }
        if (src.mon?.ab?.length) col2.append(h('div', 'rt-mabs', src.mon.ab.map((n) => h('button', { class: 'rt-chip', title: 'Anunciar a habilidade na mesa (o texto está no livro de regras)', onclick: () => T.note(`${src.name} usa ${n}.`, 'sys') }, n))));
      } else col2.append(h('div', 'muted', 'Token de outra pessoa.'));
    }

    // modificadores da próxima rolagem: vantagem/desvantagem (±1d20), bônus, DT, dano extra, cobertura e PE
    const m = S.mod;
    const o = (S.opx ||= {});
    const dirty = !!(m.dice || m.flat || m.df || o.dmgBonus || o.cob || o.cam || o.pe);
    const adv = h('div', { class: 'op-adv', role: 'group', 'aria-label': 'Vantagem ou desvantagem' }, [
      [-1, 'Desvantagem', '−1d20', 'Rola um d20 a menos nesta rolagem (fica o pior)'],
      [0, 'Normal', '', 'Sem dado a mais nem a menos'],
      [1, 'Vantagem', '+1d20', 'Rola um d20 a mais nesta rolagem (fica o melhor)'],
    ].map(([v, l, sub, tip]) => h('button', { type: 'button', class: 'op-adv-b ' + (v < 0 ? 'dis' : v > 0 ? 'vant' : 'nor') + (m.dice === v ? ' on' : ''), title: tip, 'aria-pressed': m.dice === v ? 'true' : 'false', onclick: () => { m.dice = v; redraw(); } },
      h('i', null, v < 0 ? '▼' : v > 0 ? '▲' : '●'), h('b', null, l), sub ? h('small', null, sub) : h('small', null, ' ')))) ;
    const fld = (label, node, cls = '') => h('div', 'op-nr-f ' + cls, h('label', null, label), node);
    col3.classList.add('op-nr');
    col3.append(
      h('div', 'op-nr-h', h('b', null, 'Próxima rolagem'),
        dirty && btn('rt-link', null, 'Limpar', () => { m.dice = 0; m.flat = 0; m.df = ''; o.dmgBonus = 0; o.cob = 0; o.cam = 0; o.pe = 0; redraw(); }, 'Zera tudo o que está marcado para a próxima rolagem')),
      adv,
      h('div', 'op-nr-grid',
        fld('Bônus', T.stepper(m.flat, (v) => { m.flat = O.clamp(v, -30, 60); redraw(); }, 'Soma no resultado')),
        fld('DT', h('input', { class: 'rt-in sm', type: 'number', min: 0, value: m.df, placeholder: '—', title: 'Dificuldade do teste (deixe vazio para só ver o total)', onchange: (e) => (m.df = e.target.value) })),
        fld('Dano +', T.stepper(O.int(o.dmgBonus), (v) => { o.dmgBonus = O.clamp(v, -20, 60); redraw(); }, 'Soma no dano do próximo ataque')),
        fld('Alvo', h('select', { class: 'rt-sel', title: 'Alvo atrás de cobertura ou camuflado', onchange: (e) => { const [cb, cm] = e.target.value.split(','); o.cob = +cb; o.cam = +cm; redraw(); } },
          [['0,0', 'Exposto'], ['1,0', 'Cobertura (+5 Def.)'], ['0,20', 'Camuflagem 20%'], ['0,50', 'Camuflagem 50%']].map(([v, l]) => h('option', { value: v, selected: v === `${o.cob ? 1 : 0},${o.cam || 0}` }, l))), 'wide')));
    const ch = (src?.char || c)?.d;
    if (ch?.cls === 'Combatente') {
      const max = specialMax(ch);
      col3.append(h('div', 'op-nr-f wide special', h('label', null, 'Ataque Especial'),
        h('div', 'op-nr-pair',
          h('select', { class: 'rt-sel', title: 'Gasta PE no próximo ataque: 2 PE = +5; cada PE a mais soma outro +5', onchange: (e) => { o.pe = O.int(e.target.value); redraw(); } }, h('option', { value: 0 }, '—'), Array.from({ length: max - 1 }, (_, i) => i + 2).map((p) => h('option', { value: p, selected: o.pe === p }, `${p} PE · +${(p - 1) * 5}`))),
          h('select', { class: 'rt-sel', onchange: (e) => { o.to = e.target.value; } }, [['atk', 'no ataque'], ['dmg', 'no dano']].map(([v, l]) => h('option', { value: v, selected: (o.to || 'atk') === v }, l))))));
    } else if (ch) col3.querySelector('.op-nr-grid').insertBefore(fld('Gastar PE', T.stepper(O.int(o.pe), (v) => { o.pe = O.clamp(v, 0, 20); redraw(); }, 'PE gastos no próximo ataque (+5 por PE acima do primeiro)')), col3.querySelector('.op-nr-grid').lastElementChild);
    if (actor && target) {
      const sit = situation(actor, target, infos, { g: actor.char ? 'cc' : 'cc' });
      col3.append(h('div', 'rt-sit', h('b', null, `${O.metersBetween(actor, target).toLocaleString('pt-BR')} m até ${target.name}`), sit.notes.map((n) => h('div', 'rt-mod', n))));
    }
    fill(dock, col1, col2, col3);
  };
  function reaction(src, actor, skillId, label, text) {
    const s = src.der.sk[skillId];
    if (!s.can && !gm()) return api.toast(`${label} exige ${s.n} treinada`);
    const d = roll20({ label, n: s.dice, parts: s.bonus ? [{ l: s.n, v: s.bonus }] : [], tok: actor, kind: 'react' });
    d.eff = text(d);
    T.log(d, S.secret);
    T.renderDock();
  }

  // ------------------------------------------------------------ ações rápidas de uma ameaça (menu ao lado do token)
  const QUICK_CONDS = ['caido', 'agarrado', 'desprevenido', 'atordoado', 'cego', 'enredado', 'lento', 'vulneravel', 'sangrando', 'emchamas'];
  hooks.tokQuick = (inf, close) => {
    const q = (S.quickUi ||= { n: '', all: false });
    const mon = inf.mon || {};
    const infos = T.infos();
    const tgt = infos.find((i) => i.id === S.target && i.id !== inf.id) || null;
    // alvos prováveis: quem está do outro lado (agentes contra inimigos), à vista e de pé
    const foes = infos.filter((i) => i.id !== inf.id && T.tokVisible(i.tok) && !i.down && (inf.side === 'e' ? i.side !== 'e' : i.side === 'e'))
      .sort((a, b) => O.metersBetween(inf, a) - O.metersBetween(inf, b)).slice(0, 8);
    const pick = (i) => { S.target = S.target === i.id ? '' : i.id; T.refreshSel(); };
    const num = h('input', { class: 'rt-in sm', type: 'number', min: 0, max: 9999, value: q.n, placeholder: '0', 'aria-label': 'Quantos pontos', oninput: (e) => (q.n = e.target.value) });
    const hit = (sign) => {
      const v = O.clamp(O.int(num.value), 0, 9999);
      if (!v) return api.toast('Escreva quantos pontos');
      const cur = T.info(api.get(inf.id));
      if (!cur) return close();
      hooks.setVital(cur, 'pv', cur.pv - sign * v);
      if (sign > 0) hooks.afterDamage(cur, v);
      T.note(sign > 0 ? `${cur.name} sofreu ${v} de dano.` : `${cur.name} recuperou ${v} PV.`, 'sys');
      q.n = '';
    };
    num.onkeydown = (e) => { if (e.key === 'Enter') hit(1); };
    const conds = T.condList().filter((c) => q.all || QUICK_CONDS.includes(c.id));
    return [
      h('div', 'rt-quick-h', h('b', null, inf.name), h('span', 'muted', `PV ${inf.pv}/${inf.pvMax} · Def ${inf.def}`), btn('rt-ib', 'x', null, close, 'Fechar')),
      h('div', 'rt-quick-bar', h('i', { style: { width: O.clamp((100 * inf.pv) / inf.pvMax, 0, 100) + '%' } })),
      h('div', 'rt-quick-row', num, btn('rt-btn primary sm', 'heart', 'Dano', () => hit(1), 'Tira estes PV (Enter também)'), btn('rt-btn ghost sm', 'plus', 'Curar', () => hit(-1), 'Devolve estes PV')),
      h('div', 'rt-quick-s', 'Atacar', tgt ? h('span', 'rt-tgt', ic('target'), `${tgt.name} · Def ${tgt.def}`) : h('span', 'muted', ' escolha o alvo')),
      foes.length ? h('div', 'rt-quick-chips', foes.map((i) => btn('rt-chip' + (i.id === S.target ? ' on' : ''), null, i.name, () => pick(i), `${O.metersBetween(inf, i).toLocaleString('pt-BR')} m`))) : null,
      (mon.atk || []).length ? h('div', 'rt-quick-atk', mon.atk.map((w) => h('button', { class: 'rt-act atk', disabled: !tgt, title: tgt ? `Atacar ${tgt.name}: ${w.a?.[0] || 1}d20 +${w.a?.[1] || 0}` : 'Escolha o alvo primeiro', onclick: () => hooks.attack(T.info(api.get(inf.id)) || inf, w, T.info(api.get(tgt.id)) || tgt) }, ic('swords'), h('span', null, h('b', null, w.n), h('small', null, `${w.d}${w.tp ? ' ' + w.tp : ''}`))))) : h('div', 'muted', 'Sem ataques na ficha.'),
      h('div', 'rt-quick-s', 'Condições', btn('rt-link', null, q.all ? 'menos' : 'todas', () => { q.all = !q.all; T.refreshSel(); })),
      h('div', 'rt-quick-chips', conds.map((c) => { const on = inf.conds.includes(c.id); return btn('rt-chip' + (on ? ' on' : ''), null, c.n, () => { const cur = T.info(api.get(inf.id)); if (cur) T.setConds(cur, on ? cur.conds.filter((x) => x !== c.id) : [...cur.conds, c.id]); }, (c.x || '').slice(0, 300)); })),
      h('div', 'rt-quick-s', 'Testes'),
      h('div', 'rt-quick-chips', [['perc', 'Percepção'], ['fort', 'Fortitude'], ['ref', 'Reflexos'], ['von', 'Vontade']].map(([k, l]) => btn('rt-chip', 'dices', l, () => npcTest(T.info(api.get(inf.id)) || inf, k, l), `${mon[k]?.[0] || 1}d20 +${mon[k]?.[1] || 0}`))),
    ];
  };

  // ------------------------------------------------------------ teste oposto: a ameaça rola primeiro e o total vira a DT do pedido
  hooks.oppChoices = (inf) => [['perc', 'Percepção'], ['ini', 'Iniciativa'], ['fort', 'Fortitude'], ['ref', 'Reflexos'], ['von', 'Vontade'], ...(inf?.mon?.per || []).map((p) => ['per:' + p.n, p.n])];
  hooks.oppRoll = (inf, key, secret) => {
    const label = hooks.oppChoices(inf).find(([k]) => k === key)?.[1] || 'Teste';
    const [n, b] = key.startsWith('per:') ? (inf.mon?.per || []).find((p) => 'per:' + p.n === key)?.a || [1, 0] : inf.mon?.[key] || [1, 0];
    const d = roll20({ label: `${label} (teste oposto)`, n, parts: b ? [{ l: 'Bônus', v: b }] : [], tok: inf });
    T.log(d, secret);
    return { total: d.total, label };
  };

  // ------------------------------------------------------------ colocar ameaças e personagens
  hooks.addThreat = (m, count = 1, hidden = false, name = '') => {
    const same = T.tokRaw().filter((t) => t.npc?.src === m.n).length;
    const sz = O.tokenSize(m);
    for (let i = 0; i < count; i++) {
      const num = same + i + 1;
      const npc = O.threatToNpc(m, same + count > 1 ? `${name || m.n} ${num}` : name || m.n);
      const spot = T.findFree((T.map().cols || 30) / 2, (T.map().rows || 20) / 2, sz) || { x: 0, y: 0 };
      // a imagem da criatura vira o token (do pacote ou a que o Mestre escolheu); sem imagem, fica o desenho de sempre
      const pic = hooks.threatImg?.(m);
      const look = pic?.src ? { simg: pic.src } : pic?.file ? { img: pic.file } : {};
      api.put({ k: 'rpgk', id: 'rpgk:' + O.rid(12), cp: S.cp, sc: T.scId(), uid: '', ...spot, sz, side: 'e', hid: hidden, cond: [], npc, ...look });
    }
  };
  return hooks;
}
